-- Gemeinsamer Speicher der Lernstände (Supabase/Postgres). Die App ruft nur die Funktionen lern_* auf,
-- die Tabellen liegen in einem Schema, das von aussen nicht erreichbar ist.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists lern;
revoke all on schema lern from public;

create table if not exists lern.person (
  id uuid primary key default gen_random_uuid(), name text not null, pw text not null, state jsonb, rev int not null default 0,
  fails int not null default 0, locked timestamptz, created timestamptz not null default now(), changed timestamptz not null default now());
create unique index if not exists person_name on lern.person (lower(name));
create table if not exists lern.session (hash text primary key, person uuid not null references lern.person on delete cascade, used timestamptz not null default now());
create index if not exists session_person on lern.session (person);
create table if not exists lern.daily (person uuid not null references lern.person on delete cascade, day date not null, state jsonb not null, primary key (person, day));
create table if not exists lern.code (one boolean primary key default true check (one), hash text not null);
alter table lern.person enable row level security; alter table lern.session enable row level security;
alter table lern.daily enable row level security; alter table lern.code enable row level security;

create or replace function lern.clean(t text) returns text language sql immutable set search_path = '' as $$ select btrim(regexp_replace(normalize(coalesce(t, ''), NFC), '\s+', ' ', 'g')) $$;
create or replace function lern.sha(t text) returns text language sql immutable set search_path = '' as $$ select encode(extensions.digest(convert_to(t, 'UTF8'), 'sha256'), 'hex') $$;
create or replace function lern.mk(t text) returns text language sql volatile set search_path = '' as $$ select extensions.crypt(lern.sha(normalize(t, NFC)), extensions.gen_salt('bf', 10)) $$;
create or replace function lern.ok(t text, h text) returns boolean language sql stable set search_path = '' as $$ select extensions.crypt(lern.sha(normalize(coalesce(t, ''), NFC)), h) = h $$;
create or replace function lern.code_ok(t text) returns boolean language sql stable set search_path = '' as $$ select coalesce((select lern.ok(lower(regexp_replace(coalesce(t, ''), '[^a-zA-Z0-9]', '', 'g')), hash) from lern.code), false) $$;
create or replace function lern.who(token text) returns uuid language sql stable set search_path = '' as $$ select person from lern.session where hash = lern.sha(coalesce(token, '')) and used > now() - interval '180 days' $$;
create or replace function lern.enter(p uuid) returns jsonb language plpgsql volatile set search_path = '' as $$
declare k text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from lern.session where used < now() - interval '180 days';
  insert into lern.session (hash, person) values (lern.sha(k), p);
  return (select jsonb_build_object('token', k, 'id', id, 'name', name, 'rev', rev, 'state', state) from lern.person where id = p);
end $$;

create or replace function public.lern_login(name text, pw text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p lern.person;
begin
  select * into p from lern.person x where lower(x.name) = lower(lern.clean(lern_login.name)) for update;
  if p.id is null then return '{"err":"wrong"}'; end if;
  if p.locked > now() then return '{"err":"locked"}'; end if;
  if not lern.ok(lern_login.pw, p.pw) then
    update lern.person set fails = case when p.fails >= 7 then 0 else p.fails + 1 end, locked = case when p.fails >= 7 then now() + interval '10 minutes' end where id = p.id;
    return '{"err":"wrong"}';
  end if;
  update lern.person set fails = 0, locked = null where id = p.id;
  return lern.enter(p.id);
end $$;

create or replace function public.lern_signup(name text, pw text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text := lern.clean(lern_signup.name); i uuid;
begin
  if not lern.code_ok(code) then return '{"err":"code"}'; end if;
  if char_length(n) not between 1 and 20 then return '{"err":"name"}'; end if;
  if char_length(coalesce(pw, '')) not between 8 and 200 then return '{"err":"short"}'; end if;
  insert into lern.person (name, pw) values (n, lern.mk(lern_signup.pw)) on conflict do nothing returning id into i;
  if i is null then return '{"err":"taken"}'; end if;
  return lern.enter(i);
end $$;

create or replace function public.lern_reset(name text, pw text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  if not lern.code_ok(code) then return '{"err":"code"}'; end if;
  if char_length(coalesce(pw, '')) not between 8 and 200 then return '{"err":"short"}'; end if;
  update lern.person x set pw = lern.mk(lern_reset.pw), fails = 0, locked = null where lower(x.name) = lower(lern.clean(lern_reset.name)) returning x.id into i;
  if i is null then return '{"err":"unknown"}'; end if;
  delete from lern.session where person = i;
  return lern.enter(i);
end $$;

-- Abgleich: ohne state nur holen, mit state speichern. Hat inzwischen ein anderes Gerät gespeichert, kommt dessen Stand zurück und die App führt zusammen.
create or replace function public.lern_sync(token text, rev int, state jsonb default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := lern.who(token); p lern.person;
begin
  if i is null then return '{"err":"session"}'; end if;
  update lern.session set used = now() where hash = lern.sha(token) and used < now() - interval '1 hour';
  if state is null then
    select * into p from lern.person where id = i;
  else
    select * into p from lern.person where id = i for update;
    if p.rev = lern_sync.rev then
      if jsonb_typeof(state) <> 'object' or state->>'v' is distinct from '1' or jsonb_typeof(state->'w') is distinct from 'object' or octet_length(state::text) > 1500000 then return '{"err":"state"}'; end if;
      if p.state is not null then
        insert into lern.daily values (i, (now() at time zone 'Europe/Zurich')::date, p.state) on conflict do nothing;
        delete from lern.daily where person = i and day < current_date - 14;
      end if;
      update lern.person x set state = lern_sync.state, rev = x.rev + 1, changed = now() where id = i;
      return jsonb_build_object('rev', p.rev + 1, 'name', p.name);
    end if;
  end if;
  if p.rev = lern_sync.rev then return jsonb_build_object('rev', p.rev, 'name', p.name); end if;
  return jsonb_build_object('rev', p.rev, 'name', p.name, 'state', p.state);
end $$;

create or replace function public.lern_rename(token text, name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := lern.who(token); n text := lern.clean(lern_rename.name);
begin
  if i is null then return '{"err":"session"}'; end if;
  if char_length(n) not between 1 and 20 then return '{"err":"name"}'; end if;
  update lern.person x set name = n where id = i; return jsonb_build_object('name', n);
exception when unique_violation then return '{"err":"taken"}';
end $$;

create or replace function public.lern_password(token text, old text, pw text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := lern.who(token); p lern.person;
begin
  if i is null then return '{"err":"session"}'; end if;
  if char_length(coalesce(pw, '')) not between 8 and 200 then return '{"err":"short"}'; end if;
  select * into p from lern.person where id = i;
  if not lern.ok(old, p.pw) then return '{"err":"wrong"}'; end if;
  update lern.person x set pw = lern.mk(lern_password.pw) where id = i;
  delete from lern.session where person = i and hash <> lern.sha(token);   -- andere Geräte müssen sich neu anmelden
  return '{"ok":true}';
end $$;

create or replace function public.lern_delete(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := lern.who(token);
begin
  if i is null then return '{"err":"session"}'; end if;
  delete from lern.person where id = i; return '{"ok":true}';
end $$;

revoke execute on all functions in schema lern from public;
do $$ declare f text; begin
  foreach f in array array['lern_login(text,text)', 'lern_signup(text,text,text)', 'lern_reset(text,text,text)', 'lern_sync(text,int,jsonb)', 'lern_rename(text,text)', 'lern_password(text,text,text)', 'lern_delete(text)'] loop
    execute format('revoke execute on function public.%s from public', f); if exists (select from pg_roles where rolname = 'authenticated') then execute format('revoke execute on function public.%s from authenticated', f); end if; execute format('grant execute on function public.%s to anon', f);
  end loop; end $$;
-- Familiencode setzen (nur hier in der Datenbank, nie im Repository): insert into lern.code (hash) values (lern.mk('…')) on conflict (one) do update set hash = excluded.hash;
