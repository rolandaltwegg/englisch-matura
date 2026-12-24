#!/bin/bash
# Startet ein lokales Postgres mit dem Schema, nur für Tests. Aufruf: db/local.sh <leerer Ordner>  (Port 54329, Familiencode «test-code»)
set -e
D=$1; B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); R=""; [ "$(id -u)" = 0 ] && { chown postgres "$D"; R="setpriv --reuid=postgres --regid=postgres --clear-groups"; }
cd /; $R $B/initdb -D "$D/pg" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
$R $B/pg_ctl -D "$D/pg" -o "-p 54329 -k $D -c listen_addresses=127.0.0.1 -c fsync=off" -l "$D/log" -w start >/dev/null
P="psql -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U postgres"
$P -c "create role anon login"; $P -f "$OLDPWD/db/schema.sql"; $P -f "$OLDPWD/db/schema.sql"; $P -c "insert into lern.code (hash) values (lern.mk('testcode'))"
