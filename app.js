'use strict';
const LANGS = [['en', 'Englisch'], ['fr', 'Französisch']];
const THEMES_EN = ['Menschen und Beziehungen', 'Gefühle und Charakter', 'Alltag, Wohnen, Gesundheit', 'Schule, Arbeit, Zukunft', 'Gesellschaft und Politik', 'Medien und Technik', 'Umwelt und Reisen', 'Kultur, Geschichte, Identität', 'Literatur: Figuren, Stil, Motive', 'Meinung und Argumentation', 'Phrasal verbs und Wendungen', 'Kollokationen, Wortfamilien, false friends', 'Führung und Strategie', 'Sitzung, Verhandlung, Korrespondenz', 'Banking und Anlagen', 'Finanzzahlen, Risiko, Regulierung'];
const THEMES_FR = [...THEMES_EN.slice(0, 10), 'Verben mit Präposition, Wendungen', 'Wortfamilien, Kollokationen, falsche Freunde'];
let LG = 'en', THEMES = THEMES_EN; const DATA = {}, lang = () => LANGS.find(l => l[0] === LG)[1];
const LOOK = [['users', '#d6246e'], ['heart', '#d92d3a'], ['soup', '#c2500a'], ['briefcase', '#9a6700'], ['landmark', '#2563c9'], ['smartphone', '#6d3be0'], ['leaf', '#1c8048'], ['globe', '#0b7f88'], ['feather', '#8f2bc9'], ['message-circle', '#1f6fb5'], ['zap', '#b8450f'], ['puzzle', '#4a4fd0'], ['target', '#a3275f'], ['handshake', '#0b7285'], ['piggy-bank', '#1c7a4a'], ['chart-line', '#3b4bc8']];
const tile = (n, c) => `<span class="tile" style="--c:${c}">${icon(n)}</span>`;
const TABS = [['home', 'Übersicht', 'house'], ['words', 'Wörter', 'book-open'], ['cards', 'Karten', 'layers'], ['gram', 'Grammatik', 'pencil-ruler'], ['samp', 'Stichprobe', 'shuffle'], ['plan', 'Plan', 'calendar-days']];
const EXAMS = [['2027-08-12', 'Sommer 2027, ab 12. August'], ['2028-02-14', 'Winter 2028, ab 14. Februar']];
const KEY = 'englisch-matura', REVIEW_MAX = 60;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const map = (a, f) => a.map(f).join('');
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const today = () => L.dayOf(new Date());
const fdate = n => L.dateOf(n).toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });
let R = L.fresh(), S = R, ALL = [], W = [], BASE = [], G = [], byId = {}, rule = {}, tab = 'home', saveOk = true, lastDay = today();

/* ---------- Speichern ---------- */
// Personen: Liste unter KEY-personen, je Person ein eigener Lernstand. Person 1 nutzt den Schlüssel von früher, so bleibt der bisherige Stand erhalten.
let P = { cur: 1, list: [], t: 0 }, inn = false, auth = { m: 'in', n: '' }; const PAUSE = 18e5; const LISTE = KEY + '-personen', keyOf = id => id === 1 ? KEY : `${KEY}-p${id}`, me = () => P.list.find(p => p.id === P.cur);
const peek = id => { try { const o = JSON.parse(localStorage.getItem(keyOf(id))); return L.valid(o) ? o : null; } catch (e) { return null; } };
function persons() { try { const o = JSON.parse(localStorage.getItem(LISTE)); if (o && Array.isArray(o.list) && o.list.length && o.list.every(p => Number.isInteger(p.id) && p.id > 0 && typeof p.n === 'string' && p.n)) { P = { cur: o.list.some(p => p.id === o.cur) ? o.cur : o.list[0].id, list: o.list, t: +o.t || 0, dev: o.dev }; inn = !!me().uid && !!me().pw && Math.abs(Date.now() - P.t) < PAUSE; auth.n = me().n; } } catch (e) { /* neu fragen */ } }
const saveP = () => { try { localStorage.setItem(LISTE, JSON.stringify(P)); saveOk = true; } catch (e) { saveOk = false; } return saveOk; };
function load() {
  let r = L.fresh(); const k = keyOf(P.cur);
  try { const o = JSON.parse(localStorage.getItem(k)); if (L.valid(o)) r = merge(o); else if (o) localStorage.setItem(k + '-defekt', JSON.stringify(o)); } catch (e) { /* neuer Start */ }
  setLang(me() && me().l); setState(r); written = JSON.stringify(R);
}
// R = ganzer Stand der Person, S = Teil der gewählten Sprache. Englisch liegt wie bisher zuoberst, Französisch unter R.fr.
function setState(r) { R = r; S = LG === 'fr' ? R.fr = R.fr || L.fresh() : R; usePack(); }
function setLang(l) { LG = l === 'fr' ? 'fr' : 'en'; THEMES = LG === 'fr' ? THEMES_FR : THEMES_EN; ({ ALL, BASE, G, byId, rule } = DATA[LG]); }
const card = (i, w) => LG === 'fr' ? L.carte(i, w.en, w.pos === 'n') : L.card(i, w.en), typed = (i, T, w) => LG === 'fr' ? L.saisi(i, T, w.en) : L.typed(i, T, w.en);
// Wortschatz je Person: m = Matura, mb = Matura und Business, b = nur Business (Themen 13 bis 16)
const PACKS = [['m', 'Matura'], ['mb', 'Matura und Business'], ['b', 'Nur Business']], packOf = o => PACKS.some(p => p[0] === (o && o.set.pack)) ? o.set.pack : 'm';
// «Nur Verben»: Schalter für einzelne Konten (Anfang der Kontonummer), gilt für beide Sprachen und liegt im Lernstand unter R.set.nv
const NV = ['17dc6f0a'], nvMay = () => { const p = me(); return !!p && !!p.uid && NV.some(x => p.uid.startsWith(x)); }, nv = () => !!R.set.nv && nvMay();
const isVerb = (l, pos, x) => pos === 'v' || (pos === 'phr' && (l === 'fr' ? /^(s'en |se |s'|en (?=avoir|venir))?[^\s'-]+(er|ir|re)( |$)/ : /^to /).test(x));   // auch «to look after», «avoir besoin de»
const rules = () => nv() ? [] : G;
function usePack() { const k = S.set.pack = LG === 'fr' ? 'm' : packOf(S), v = nv(); W = ALL.filter(w => w.t && (w.t > 12 ? k !== 'm' : k !== 'b') && (!v || w.verb)); if (W.length && !W.some(w => w.t === S.theme)) S.theme = W[0].t; }
const inPack = w => !!w && (w.verb || !nv()) && (!w.t || (w.t > 12 ? S.set.pack !== 'm' : S.set.pack !== 'b')), themes = () => THEMES.map((n, i) => [i + 1, n]).filter(x => W.some(w => w.t === x[0]));
Sound.want = f => f[1] === 'f' ? P.list.some(p => p.fr) : +f.slice(1) < 13 || P.list.some(p => packOf(p.id === P.cur ? R : peek(p.id)) !== 'm');   // Business und Französisch nur laden, wenn sie jemand braucht
// Passwort: nur als Prüfwert (PBKDF2 mit Zufallswert) auf dem Gerät. Es ordnet Lernstände zu, ein Tresor ist es nicht.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function digest(pw, salt) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 120000 }, k, 256)); }
async function lock(p, pw) { const s = hex(crypto.getRandomValues(new Uint8Array(16))); p.pw = { s, h: await digest(pw, s) }; }
const badPw = (a, b) => a.length < 8 ? 'Das Passwort braucht mindestens 8 Zeichen.' : a !== b ? 'Die beiden Passwörter sind nicht gleich.' : '';
const clean = n => n.normalize('NFC').replace(/\s+/g, ' ').trim(), byName = n => P.list.find(p => p.n.toLowerCase() === clean(n).toLowerCase());
function logout() { if (inn) { save(); Sync.sync(P.cur); } inn = false; P.t = 0; saveP(); auth = { m: 'in', n: me().n }; Sound.stop(); show('who'); }
const ERR = { wrong: 'Name oder Passwort stimmt nicht. Noch kein Konto? Dann unten auf «Neue Person» tippen.', locked: 'Zu viele Versuche. Bitte in 10 Minuten nochmals.', code: 'Der Familiencode stimmt nicht.', taken: 'Diesen Namen gibt es schon. Bitte anmelden oder einen anderen Namen wählen.', name: 'Der Name darf höchstens 20 Zeichen haben.', short: 'Das Passwort braucht mindestens 8 Zeichen.', unknown: 'Diesen Namen gibt es noch nicht.', session: 'Bitte zuerst ab- und wieder anmelden.' };
const NONET = 'Keine Verbindung. Bitte das Internet prüfen und nochmals versuchen.';
async function submitAuth() {
  const n = clean($('#pn').value), a = $('#pw').value, b = $('#pw2') ? $('#pw2').value : a, code = $('#code') ? $('#code').value : '', go = $('#addp .go'), m = auth.m;
  const say = t => { if ($('#pmsg')) $('#pmsg').textContent = t; go.disabled = false; };
  if (!n) { say('Bitte den Namen eingeben.'); return $('#pn').focus(); }
  if (m !== 'in') { const e = badPw(a, b); if (e) return say(e); if (!code.trim()) { say('Bitte den Familiencode eingeben.'); return $('#code').focus(); } }
  go.disabled = true; $('#pmsg').textContent = ''; const p = byName(n), known = async () => !!p && !!p.pw && await digest(a, p.pw.s) === p.pw.h; let r;
  try { r = await Sync.call({ in: 'lern_login', new: 'lern_signup', forgot: 'lern_reset' }[m], m === 'in' ? { name: n, pw: a } : { name: n, pw: a, code }); }
  catch (e) {                               // ohne Internet: nur wer sich auf diesem Gerät schon einmal angemeldet hat
    if (m !== 'in' || !p || !p.uid) return say(m === 'in' ? 'Keine Verbindung. Die erste Anmeldung auf einem Gerät braucht Internet.' : NONET);
    if (!await known()) return say(ERR.wrong); return enter(p.id);
  }
  if (r.err) {
    if (r.err === 'wrong' && m === 'in' && p && !p.uid && (!p.pw || await known())) { auth = { m: 'new', n: p.n, old: true }; return show('who'); }   // Person aus der Zeit vor dem gemeinsamen Speicher
    if (r.err === 'unknown') { auth = { m: 'new', n, old: !!p && !p.uid }; show('who'); $('#pw').value = $('#pw2').value = a; $('#code').value = code; $('#pmsg').textContent = `«${n}» hat noch kein Konto. Stimmt der Name? Dann hier auf «Konto erstellen» tippen.`; return; }
    say(ERR[r.err] || NONET); if (r.err === 'wrong') { $('#pw').value = ''; $('#pw').focus(); } return;
  }
  await signedIn(r, a);
}
async function signedIn(r, pw) {            // Konto auf dem Gerät eintragen, Stand holen, erst dann zeigen
  let p = P.list.find(x => x.uid === r.id) || P.list.find(x => !x.uid && x.n.toLowerCase() === r.name.toLowerCase());
  if (!p) { const x = byName(r.name); if (x) x.n = `${x.n} (alt)`.slice(-20); const e = addPerson(r.name); if (e) { $('#pmsg').textContent = e; return; } p = byName(r.name); }
  p.uid = r.id; p.n = r.name; p.tok = r.token; await lock(p, pw); if (!r.rev) p.rev = 0; saveP();
  if (r.rev && r.state && r.rev !== p.rev) { const j = L.join(DB.base(p.id, r.state), readOf(p.id), r.state); DB.write(p.id, j, r.state, r.rev, !L.equal(j, r.state), true); }
  enter(p.id);
}
// Zugriff des Abgleichs auf die Stände. «-basis» ist der letzte gemeinsame Stand, daran erkennt L.join, wer was geändert hat.
const active = id => inn && id === P.cur, baseOf = id => { try { const o = JSON.parse(localStorage.getItem(keyOf(id) + '-basis')); return L.valid(o) ? o : null; } catch (e) { return null; } };
const readOf = id => active(id) ? R : merge(peek(id) || L.fresh());
const DB = {
  person: id => P.list.find(p => p.id === id), read: readOf,
  // Jede Sendung trägt die Nummer dieses Geräts. Kam sie an, aber die Antwort nicht zurück, ist sie der gemeinsame Stand; sonst würde doppelt gezählt.
  stamp(id, o) { const p = DB.person(id); if (!P.dev) P.dev = hex(crypto.getRandomValues(new Uint8Array(4))); p.sn = (p.sn || 0) + 1; p.open = true; o = JSON.parse(JSON.stringify({ ...o, dv: { ...o.dv, [P.dev]: p.sn } })); localStorage.setItem(keyOf(id) + '-gesendet', JSON.stringify([...DB.sent(id), o].slice(-2))); saveP(); return o; },
  sent(id) { try { const a = JSON.parse(localStorage.getItem(keyOf(id) + '-gesendet')); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
  base(id, theirs) { const n = theirs.dv && theirs.dv[P.dev]; return (n && DB.sent(id).find(o => o.dv[P.dev] === n)) || baseOf(id); },
  write(id, st, base, rev, dirty, keep) {
    const p = DB.person(id); if (!p) return;
    if (st) { st = merge(st); if (active(id)) setState(st); localStorage.setItem(keyOf(id), JSON.stringify(st)); }
    localStorage.setItem(keyOf(id) + '-basis', JSON.stringify(base)); if (!keep) { localStorage.removeItem(keyOf(id) + '-gesendet'); p.open = false; } p.rev = rev; p.dirty = dirty; saveP();
    if (st && active(id)) { written = JSON.stringify(R); if (!X && document.activeElement.tagName !== 'INPUT') show(tab, true); }
  },
  settled(id) { DB.person(id).open = false; saveP(); },
  renamed(id, n) { const o = byName(n); if (o && o.id !== id) return; DB.person(id).n = n; saveP(); if (active(id) && !X) show(tab, true); },
  expired(id) { const p = DB.person(id); delete p.tok; delete p.pw; saveP(); if (active(id)) { const f = () => { logout(); $('#pmsg').textContent = 'Das Passwort wurde geändert oder die Anmeldung ist abgelaufen. Bitte neu anmelden, der Lernstand bleibt erhalten.'; }; X ? (X.after = f) : f(); } },
  status() { const e = $('#sync'); if (e) e.textContent = syncText(); }
};
const syncText = () => { const p = me(); return !p || !p.uid ? '' : p.dirty ? (Sync.state === 'ok' ? 'Wird gespeichert …' : 'Noch nicht abgeglichen. Das holt die App nach, sobald sie wieder Verbindung hat.') : `Für alle Geräte gespeichert${Sync.last ? ', zuletzt geprüft um ' + new Date(Sync.last).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : ''}.`; };
Sync.init(DB);
const syncAll = () => { for (const p of P.list) if (p.tok && (p.dirty || active(p.id))) Sync.sync(p.id); };
setInterval(() => { if (inn && document.visibilityState === 'visible') syncAll(); }, 30000); addEventListener('online', syncAll);
let written = '';
function enter(id) { inn = true; P.cur = id; P.t = Date.now(); auth = { m: 'in', n: me().n }; saveP(); Sound.store(sndUI); load(); V.o = { ...V.o0 }; V.c = { ...V.c0 }; lastDay = today(); show('home'); syncAll(); }
function addPerson(name) {               // liefert eine Fehlermeldung oder nichts
  const n = name.replace(/\s+/g, ' ').trim(); if (!n) return 'Bitte einen Namen eingeben.'; if (P.list.some(p => p.n.toLowerCase() === n.toLowerCase())) return `«${n}» gibt es schon.`;
  let id = 1; if (P.list.length) while (P.list.some(p => p.id === id) || localStorage.getItem(keyOf(id))) id++;
  P.list.push({ id, n }); if (P.list.length === 1) P.cur = id; if (!saveP()) { P.list.pop(); return 'Der Name konnte nicht gespeichert werden.'; }
}
const merge = o => { const f = L.fresh(), fr = o.fr ? { fr: merge(o.fr) } : {}; return { ...f, ...o, set: { ...f.set, ...o.set }, late: { ...f.late, ...o.late }, k: { ...o.k }, kd: { ...o.kd }, kp: { ...o.kp }, ...fr }; };
function save() { try { if (inn && Date.now() - P.t > 6e4) { P.t = Date.now(); localStorage.setItem(LISTE, JSON.stringify(P)); } const j = JSON.stringify(R); if (j === written && saveOk) return; localStorage.setItem(keyOf(P.cur), j); written = j; if (!me().dirty) { me().dirty = true; localStorage.setItem(LISTE, JSON.stringify(P)); } saveOk = true; Sync.soon(P.cur); DB.status(); } catch (e) { saveOk = false; } }

/* ---------- Ton: fertige Aufnahmen, siehe audio.js ---------- */
const W_ = w => 'w:' + w.id, S_ = w => 's:' + w.id;
Sound.ui = (ref, on) => $$('[data-say]').forEach(b => b.classList.toggle('on', on && b.dataset.say === ref));
async function sndUI() { const p = $('#snd'); if (!p) return; const [a, b] = await Sound.progress(); p.textContent = a < b ? `Aufnahmen für offline: ${a} von ${b} Paketen geladen.` : 'Alle Aufnahmen sind auf diesem Gerät gespeichert und gehen auch offline.'; }
const auto = ref => { if (S.set.sound) Sound.play(ref); };
const ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>';
const ear = t => Sound.has(t) ? `<button class="ic" data-say="${esc(t)}" aria-label="Anhören">${ICO}</button>` : '';
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.stopPropagation(); Sound.play(b.dataset.say).then(ok => { if (ok === false) toast(navigator.onLine ? 'Der Ton ist nicht gestartet. Tippe nochmals auf den Lautsprecher.' : 'Diese Aufnahme ist noch nicht geladen. Dafür braucht es einmal Internet.'); }); } });

function toast(t) { let d = $('#toast'); if (!d) { d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); document.body.append(d); } d.textContent = t; d.hidden = false; clearTimeout(d.timer); d.timer = setTimeout(() => { d.hidden = true; }, 6000); }

/* ---------- Bestand ---------- */
const seenW = () => W.filter(w => S.w[w.id]), seenG = () => rules().filter(g => S.g[g.id]);
const newWords = t => { const l = new Set(S.late.w), n = THEMES.length, r = W.filter(w => !S.w[w.id]), k = w => (l.has(w.lv) && w.t < 13 ? 100 : 0) + (w.t - (t || S.theme) + n) % n; return r.map((w, i) => [k(w), i, w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); };
const newRules = () => { const l = new Set(S.late.g); return rules().filter(g => !S.g[g.id]).sort((a, b) => (l.has(a.level) - l.has(b.level)) || a.level - b.level || a.id - b.id); };
const baseLeft = () => S.base && S.set.pack !== 'b' ? BASE.filter(w => !S.w[w.id] && inPack(w)) : [];
const ex = (w, blank) => blank ? esc(w.ex).replace(/\{(.+?)\}/, '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>') : esc(w.ex).replace(/\{(.+?)\}/, '<em>$1</em>');
const plain = w => w.ex.replace(/[{}]/g, '');
function todo() {
  const t = today(), d = S.days[t] || { w: 0, r: 0 };
  return { w: Math.max(0, Math.min(S.set.w - d.w, newWords().length)), r: Math.max(0, Math.min(S.set.r - d.r, newRules().length)), dw: L.due(S, 'w', t).filter(i => inPack(byId[i])), dg: nv() ? [] : L.due(S, 'g', t).filter(i => rule[i]), dv: vDue() };
}

/* ---------- Ansichten ---------- */
const ring = (n, t, z, l) => `<div class="ring"><svg viewBox="0 0 200 200" role="img" aria-label="${n} von ${t} ${l} abgefragt, ${z} sitzen"><g fill="none" stroke-width="16" transform="rotate(-90 100 100)"><circle cx="100" cy="100" r="86" stroke="var(--line)"/>${n ? `<circle cx="100" cy="100" r="86" pathLength="100" stroke="var(--acc)" stroke-dasharray="${n / t * 100} 100"/>` : ''}</g><text x="100" y="107" text-anchor="middle" style="font:800 50px Figtree,sans-serif" fill="var(--ink)">${n}</text><text x="100" y="132" text-anchor="middle" font-size="17" fill="var(--soft)">von ${t}</text></svg><div><strong>${l} abgefragt</strong><small>${z} sitzen</small></div></div>`;
const bar = (a, s, n) => `<span class="bar"><i style="width:${a / n * 100}%"></i><i style="width:${s / n * 100}%"></i></span>`;
const themeBtns = () => map(themes(), ([t, n]) => { const i = t - 1, a = W.filter(w => w.t === t), s = a.filter(w => S.w[w.id]).length; return `<button data-theme-open="${i + 1}">${tile(...LOOK[i])}<span>${n} <small>${s} von ${a.length}</small></span>${bar(s, a.filter(w => L.safe(S.w[w.id])).length, a.length || 1)}</button>`; });
const face = p => `<span class="face" style="--c:${LOOK[(p.id * 5 + 1) % 12][1]}" aria-hidden="true">${esc([...p.n][0].toUpperCase())}</span>`;
const V = {
  who() {
    const m = auth.m, two = m !== 'in', o = P.list.length ? null : peek(1), c = o ? Object.keys(o.w).length : 0;
    const txt = { in: ['Anmelden', P.list.length ? '' : 'Mit deinem Namen und Passwort hast du auf jedem Gerät deinen aktuellen Lernstand.'], new: auth.old ? ['Für alle Geräte einrichten', `${esc(auth.n)} braucht einmal ein neues Passwort. Danach ist der Lernstand auf jedem Gerät verfügbar. Alles bisher Gelernte bleibt.`] : ['Neue Person', 'Name und Passwort gelten danach auf jedem Gerät.'], forgot: ['Neues Passwort setzen', 'Der Lernstand bleibt erhalten. Andere Geräte verlangen danach das neue Passwort.'] }[m];
    const pw = (id, l, ac) => `<label for="${id}">${l}</label><input type="password" id="${id}" autocomplete="${ac}" autocapitalize="off" autocorrect="off">`;
    return `<div class="login"><h1>${txt[0]}</h1>${txt[1] ? `<p>${txt[1]}</p>` : ''}${c ? `<p>Auf diesem Gerät sind schon ${pl(c, 'Wort', 'Wörter')} abgefragt. Sie gehen an die Person, die sich jetzt als Erste anmeldet.</p>` : ''}
    ${m === 'in' && P.list.length ? `<div class="who">${map(P.list, p => `<button data-person="${p.id}" aria-pressed="${p.n === auth.n}">${face(p)}<b>${esc(p.n)}</b></button>`)}</div>` : ''}
    <form id="addp" class="box"><label for="pn">Name</label><input type="text" id="pn" maxlength="20" autocomplete="username" autocorrect="off" spellcheck="false" value="${esc(auth.n)}">
    ${pw('pw', two ? 'Neues Passwort (mindestens 8 Zeichen)' : 'Passwort', two ? 'new-password' : 'current-password')}${two ? pw('pw2', 'Passwort wiederholen', 'new-password') + '<label for="code">Familiencode</label><input type="text" id="code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">' : ''}
    <p id="pmsg" class="err" role="alert"></p><button class="go">${m === 'in' ? 'Anmelden' : m === 'new' ? 'Konto erstellen' : 'Speichern und anmelden'}</button></form>
    <div class="row">${m === 'in' ? '<button class="link" data-auth="new">Neue Person</button><button class="link" data-auth="forgot">Passwort vergessen?</button>' : '<button class="link" data-auth="in">Zurück zur Anmeldung</button>'}</div></div>`;
  },
  home() {
    const t = todo(), n = t.w + t.r, rv = t.dw.length + t.dg.length + t.dv.length, d = today(), wd = (L.dateOf(d).getDay() + 6) % 7, sw = seenW(), sg = seenG(), st = L.streak(S, d), bl = baseLeft().length;
    const ios = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, inst = !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
    return `${saveOk ? '' : '<p class="err">Der Lernstand konnte nicht gespeichert werden. Bitte im Plan eine Sicherung erstellen.</p>'}
    ${ios && inst ? '<div class="note"><h3>Zuerst installieren</h3><p>In Safari auf «Teilen» tippen, dann «Zum Home-Bildschirm». Danach immer über das neue Symbol starten, denn der Lernstand im Browser wird nicht in die installierte App übernommen.</p></div>' : ''}
    ${S.placed || S.set.pack === 'b' || !BASE.length ? '' : `<div class="note"><h3>Einstufungstest</h3><p>48 kurze Fragen, etwa 5 Minuten. Danach weiss die App, womit sie beginnen soll.</p><button class="go" data-a="place">Test starten</button></div>`}
    <button class="pill me" data-a="out">${face(me())}${esc(me().n)}, abmelden</button>
    <div class="row lang" role="group" aria-label="Sprache">${map(LANGS, ([v, t]) => `<button class="pill" data-lang="${v}" aria-pressed="${LG === v}">${t}</button>`)}</div>
    ${nvMay() ? `<div class="row lang" role="group" aria-label="Was lernen?">${map([['', 'Alles'], ['1', 'Nur Verben']], ([v, t]) => `<button class="pill" data-nv="${v}" aria-pressed="${nv() === !!v}">${t}</button>`)}${nv() && LG === 'fr' ? '<button class="pill" data-a="verbs">Verbformen üben</button>' : ''}</div>` : ''}
    ${LG === 'fr' && ALL.length < 2000 ? `<div class="note"><h3>Französisch im Aufbau</h3><p>Zum Ausprobieren gibt es das erste Thema mit ${W.length} Wörtern. Die übrigen Themen und die Grammatik folgen. Was du jetzt lernst, bleibt erhalten.</p></div>` : ''}
    <section class="hero"><div><h1>Hallo ${esc(me().n)}</h1><p>${n || rv ? 'Heute: ' + [t.w && (nv() ? pl(t.w, 'neues Verb', 'neue Verben') : pl(t.w, 'neues Wort', 'neue Wörter')), t.r && pl(t.r, 'neue Regel', 'neue Regeln'), rv && pl(rv, 'Wiederholung', 'Wiederholungen'), t.w && bl && 'dazu Basiswörter'].filter(Boolean).join(', ') : 'Tagesziel erreicht. Sehr gut!'}</p>
    <button class="go" data-a="${n || rv ? 'learn' : 'more'}">${n || rv ? 'Lernen' : nv() ? '5 Verben mehr' : '5 Wörter mehr'}</button></div>
    <div><div class="serie">${st ? `${icon('flame')} Serie: ${pl(st, 'Lerntag', 'Lerntage')}` : 'Diese Woche'}</div>
    <div class="wk">${map(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], (x, i) => { const k = L.learned(S.days[d - wd + i]); return `<span class="${k ? 'd' : ''}" aria-label="${x}${k ? ', gelernt' : ''}">${x}</span>`; })}</div></div></section>
    <div class="ov">${ring(sw.length, W.length, sw.filter(w => L.safe(S.w[w.id])).length, nv() ? 'Verben' : 'Wörter')}${rules().length ? ring(sg.length, G.length, sg.filter(g => L.safe(S.g[g.id])).length, 'Regeln') : ''}</div>
    <h2>Themen</h2><div class="th">${themeBtns()}</div>`;
  },
  words() {
    const n = seenW().length;
    return `<h1>Wörter</h1><p>${n < 8 ? 'Sobald 8 Wörter abgefragt sind, stehen hier alle Spiele bereit.' : 'Freies Üben mit Wörtern, die schon abgefragt wurden.'}</p>
    <div class="games">${map([['gap', 'Lücke im Satz', 'Welches Wort passt?', 'text-cursor-input', '#6d3be0'], ['pairs', 'Paare finden', `${lang()} und Deutsch verbinden`, 'copy-check', '#0b7f88'], ['type', 'Eintippen', 'Wort selbst schreiben', 'keyboard', '#d6246e'], ['hear', 'Hören', 'Gehörtes Wort erkennen', 'ear', '#2563c9'], ['blitz', 'Blitzrunde', S.blitz ? `60 Sekunden, Rekord ${S.blitz}` : '60 Sekunden auf Zeit', 'zap', '#c2500a']], g => `<button data-game="${g[0]}" ${n < 8 ? 'disabled' : ''}>${tile(g[3], g[4])}<span><b>${g[1]}</b><small>${g[2]}</small></span></button>`)}</div>
    <h2>Wort suchen</h2><input type="search" id="find" placeholder="${lang()} oder Deutsch" aria-label="Wort suchen" autocomplete="off"><ul class="list" id="found"></ul>
    <h2>Themen</h2><p>Neue Wörter kommen zurzeit aus «${THEMES[S.theme - 1]}».</p><div class="th">${themeBtns()}</div>`;
  },
  cards() {
    const c = V.c, all = cardPool(-1, 'all'), a = cardPool(), n = p => all.filter(w => pile(w) === p).length, dk = deck(), left = a.filter(w => !pass(c.z)[w.id]).length;
    if (!all.length) return '<h1>Karten</h1><p>Hier entsteht für jedes abgefragte Wort eine Karte. Starte dafür mit der ersten Lerneinheit.</p><button class="go" data-a="learn">Lernen</button>';
    const pill = (k, x) => map(x, ([v, t]) => `<button class="pill" data-c="${k}" data-v="${v}" aria-pressed="${String(c[k]) === String(v)}">${t}</button>`);
    return `<h1>Karten</h1><p>Die Karte zeigt das deutsche Wort, du schreibst das ${LG === 'fr' ? 'französische, Nomen immer mit Artikel' : 'englische'}.</p>
    <div class="piles">${map([['x', 'Falsch', n('x')], ['o', 'Noch offen', n('o')], ['r', 'Richtig', n('r')]], ([k, t, m]) => `<button class="pile ${k}" data-pile="${k}" ${m ? '' : 'disabled'} aria-label="Stapel ${t}: ${pl(m, 'Karte', 'Karten')}"><b>${m}</b><span>${t}</span></button>`)}</div>
    <div class="box"><fieldset><legend>Welche Karten?</legend><div class="row">${pill('m', [['seq', 'Der Reihe nach'], ['rnd', 'Zufällig'], ['bad', 'Nur Stapel «Falsch»']])}</div></fieldset>
    <fieldset><legend>Wann gelernt?</legend><div class="row">${pill('z', ZEIT.map(([v, t]) => [v, v === 'all' ? t : `${t} (${cardPool(c.th, v).length})`]))}</div></fieldset>
    <fieldset><legend>Thema</legend><select id="cth" aria-label="Thema">${map([['-1', 'Alle Themen'], ...themes(), ['0', 'Basiswörter']], ([v, t]) => { const m = cardPool(+v).length; return m || +v === c.th ? `<option value="${v}" ${+v === c.th ? 'selected' : ''}>${t} (${m})</option>` : ''; })}</select></fieldset>
    <fieldset><legend>Wie viele?</legend><div class="row">${pill('n', [[10, 10], [20, 20], [50, 50], [0, 'Alle']])}</div></fieldset>
    <div class="row"><button class="go" data-a="cards" ${dk.length ? '' : 'disabled'}>Karten starten</button><span class="sm">${!a.length ? 'Für diese Auswahl gibt es keine Karten.' : c.m === 'bad' ? (dk.length ? `${pl(dk.length, 'Karte', 'Karten')} auf dem Stapel «Falsch»` : 'Auf dem Stapel «Falsch» liegt nichts.') : c.m === 'rnd' ? `${pl(a.length, 'Karte', 'Karten')} zur Auswahl` : left && left < a.length ? `Weiter im Durchgang: noch ${left} von ${pl(a.length, 'Karte', 'Karten')}` : `Neuer Durchgang mit ${pl(a.length, 'Karte', 'Karten')}`}</span></div></div>`;
  },
  gram() {
    if (!G.length) return '<h1>Grammatik</h1>' + verbBox(); let h = '<h1>Grammatik</h1><p>Jede Regel lässt sich jederzeit nachlesen und üben.</p>' + (LG === 'fr' ? verbBox() : '');
    for (const a of [...new Set(G.map(g => g.area))]) { const r = G.filter(g => g.area === a); h += `<h2>${esc(a)} <small>${r.filter(g => S.g[g.id]).length}/${r.length}</small></h2><ul class="list">${map(r, g => `<li><button data-rule="${g.id}"><span class="dot ${dot(S.g[g.id])}"></span><span class="g">${esc(g.title)}</span><small>${state(S.g[g.id])}</small></button></li>`)}</ul>`; }
    return h;
  },
  samp() {
    const o = V.o, pool = sampPool(), pill = (k, a) => map(a, ([v, t]) => `<button class="pill" data-o="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${t}</button>`);
    return `<h1>Stichprobe</h1><p>Zufällige Fragen aus allem, was schon abgefragt wurde. Fehler kommen am nächsten Tag wieder.</p><div class="box">
    <fieldset ${nv() ? 'hidden' : ''}><legend>Was?</legend><div class="row">${pill('what', [['both', 'Beides'], ['w', 'Wörter'], ['g', 'Grammatik']])}</div></fieldset>
    <fieldset><legend>Woraus?</legend><div class="row">${pill('from', [['all', 'Alles Abgefragte'], ['weak', 'Schwachstellen'], ['old', 'Lange nicht gesehen']])}</div></fieldset>
    ${o.what === 'g' ? '' : `<fieldset><legend>Thema</legend><select id="sth" aria-label="Thema">${map([[0, 'Alle Themen'], ...themes()], ([i, t]) => `<option value="${i}" ${o.th === i ? 'selected' : ''}>${t}</option>`)}</select></fieldset>`}
    <fieldset><legend>Wie viele?</legend><div class="row">${pill('n', [[10, 10], [20, 20], [50, 50]])}</div></fieldset>
    <div class="row"><button class="go" data-a="sample" ${pool.length ? '' : 'disabled'}>Stichprobe starten</button><span class="sm">${pool.length ? `${pl(pool.length, 'Eintrag', 'Einträge')} zur Auswahl` : 'Dafür ist noch nichts abgefragt worden.'}</span></div></div>
    ${S.samples.length ? `<h2>Letzte Stichproben</h2><ul class="list">${map(S.samples.slice(-8).reverse(), s => `<li class="row sp" style="padding:10px 0"><span>${fdate(s[0])}</span><strong>${s[1]} von ${s[2]} richtig</strong></li>`)}</ul>` : ''}`;
  },
  plan() {
    const s = S.set, own = !EXAMS.some(e => e[0] === s.exam);
    return `<h1>Tagesplan ${lang()} von ${esc(me().n)}</h1><div class="two box"><div>${map([['w', 'Neue Wörter pro Tag', 3, 40], ['r', 'Neue Regeln pro Tag', 1, 5], ['d', 'Lerntage pro Woche', 3, 7]].filter(x => x[0] !== 'r' || !nv()), ([k, t, a, b]) => `<label for="s${k}">${t}: <output id="o${k}">${s[k]}</output></label><input type="range" id="s${k}" data-set="${k}" min="${a}" max="${b}" value="${s[k]}">`)}</div>
    <div><label for="ex">Prüfungstermin</label><select id="ex" style="margin:8px 0 12px">${map(EXAMS, e => `<option value="${e[0]}" ${e[0] === s.exam ? 'selected' : ''}>${e[1]}</option>`)}<option value="own" ${own ? 'selected' : ''}>Anderes Datum</option></select>
    <input type="date" id="exd" aria-label="Eigenes Prüfungsdatum" value="${s.exam}" ${own ? '' : 'hidden'} style="margin-bottom:12px"><div class="note" id="fc" aria-live="polite">${forecast()}</div></div></div>
    ${LG === 'fr' ? '' : `<h2>Wortschatz</h2><p>Business und Banking umfasst ${ALL.filter(w => w.t > 12).length} zusätzliche Wörter in vier Themen. Die Wahl gilt nur für ${esc(me().n)}.</p><div class="row">${map(PACKS, ([v, t]) => `<button class="pill" data-pack="${v}" aria-pressed="${s.pack === v}">${t}</button>`)}</div>`}
    <h2>Aussprache</h2><button class="pill" data-a="sound" aria-pressed="${s.sound}">${s.sound ? 'Wörter werden vorgelesen' : 'Automatisches Vorlesen ist aus'}</button> <button class="pill" data-a="tone">Ton testen</button><p id="tone" class="sm" role="status" style="margin-top:10px"></p><p id="snd" class="sm"></p>${LG === 'fr' ? '<p class="sm">Französische Stimme: Piper, Datensatz SIWIS der Universität Edinburgh, Lizenz CC BY 4.0.</p>' : ''}
    <h2>Lernstand</h2><p>Der Lernstand von ${esc(me().n)} ist auf jedem Gerät verfügbar, auf dem ${esc(me().n)} sich anmeldet. <span id="sync">${syncText()}</span></p><p>Zusätzlich lässt sich der Stand als Datei sichern.</p>
    <div class="row"><button class="pill" data-a="export">Sicherung erstellen</button><button class="pill" data-a="import">Sicherung einlesen</button><input type="file" id="file" accept=".json,application/json" hidden></div><p id="msg" class="sm" role="status" style="margin-top:10px"></p>
    <h2>Neu beginnen</h2><div class="row">${BASE.length ? `<button class="pill" data-a="place">Einstufungstest ${S.placed ? 'wiederholen' : 'starten'}</button>` : ''}<button class="pill" data-a="reset">Lernstand ${lang()} von ${esc(me().n)} löschen</button></div>
    <h2>Anmeldung</h2><p>Angemeldet ist ${esc(me().n)}.</p><form id="renp" class="row"><input type="text" id="rn" maxlength="20" aria-label="Vorname" value="${esc(me().n)}" autocomplete="off" autocorrect="off" spellcheck="false"><button class="pill">Name ändern</button></form><form id="pwp" class="row" style="margin-top:12px"><input type="password" id="op" aria-label="Bisheriges Passwort" placeholder="Bisheriges Passwort" autocomplete="current-password"><input type="password" id="np" aria-label="Neues Passwort" placeholder="Neues Passwort" autocomplete="new-password"><input type="password" id="np2" aria-label="Neues Passwort wiederholen" placeholder="Wiederholen" autocomplete="new-password"><button class="pill">Passwort ändern</button></form><p id="rmsg" class="sm" role="status" style="margin:10px 0"></p><div class="row"><button class="pill" data-a="out">Abmelden</button><button class="pill" data-a="offp">Von diesem Gerät entfernen</button><button class="pill" data-a="delp">Konto löschen</button></div>`;
  },
  o0: { what: 'both', from: 'all', n: 10, th: 0 }, c0: { m: 'seq', n: 20, th: -1, z: 'all' }
};
V.o = { ...V.o0 }; V.c = { ...V.c0 };
const dot = e => !e ? '' : L.safe(e) ? 's' : L.weak(e) ? 'x' : 'a', state = e => !e ? 'neu' : L.safe(e) ? 'sitzt' : L.weak(e) ? 'Schwachstelle' : 'abgefragt';
function forecast() {
  const nw = W.length - seenW().length, ng = rules().length - seenG().length, p = L.plan(S, nw, ng, today()), s = S.set, left = p.ex - today();
  if (!nw && !ng) return '<p>Alles ist mindestens einmal abgefragt. Jetzt zählen Wiederholungen und Stichproben.</p>';
  const ok = p.weeks >= 4;
  return `<p>Alles ist einmal abgefragt am</p><p class="big">${fdate(p.end)}</p><p>${left < 0 ? 'Der Prüfungstermin liegt in der Vergangenheit.' : ok ? `Danach bleiben ${p.weeks} Wochen zum Wiederholen.` : p.needW ? `<strong class="err">Zu knapp.</strong> Mit ${pl(Math.max(1, p.needW), 'Wort', 'Wörtern')}${ng ? ` und ${pl(Math.max(1, p.needR), 'Regel', 'Regeln')}` : ''} pro Tag bleiben 4 Wochen Reserve.` : `<strong class="err">Zu knapp.</strong> Die Prüfung ist in ${pl(left, 'Tag', 'Tagen')}. Am besten Schwachstellen wiederholen.`}</p><p class="sm">Aufwand pro Lerntag: grob ${Math.max(5, Math.round((s.w + (nv() ? 0 : s.r * 4)) / 5) * 5)} Minuten mit Wiederholungen.</p>`;
}
function sampPool() {
  const o = V.o; let a = [];
  if (o.what !== 'g') a.push(...seenW().filter(w => !o.th || w.t === o.th).map(w => ['w', w.id, S.w[w.id]]));
  if (o.what !== 'w') a.push(...seenG().map(g => ['g', g.id, S.g[g.id]]));
  if (o.from === 'weak') a = a.filter(x => L.weak(x[2]));
  if (o.from === 'old') a = a.sort((x, y) => x[2][3] - y[2][3]).slice(0, Math.max(o.n * 2, Math.ceil(a.length / 3)));
  return a;
}
/* Karten: S.k = Stapel je Wort (1 richtig, 0 falsch), S.kd = im laufenden Durchgang schon gezeigt, S.kp = dasselbe je Zeitraum */
const ZEIT = [['all', 'Alle'], ['d', 'Gestern'], ['w', 'Letzte 7 Tage'], ['m', 'Letzte 30 Tage']];
const inTime = (w, z) => { const d = today() - S.w[w.id][0]; return z === 'd' ? d === 1 : z === 'w' ? d < 7 : z === 'm' ? d < 30 : true; };   // Tag, an dem das Wort neu dazukam
const pass = z => z === 'all' ? S.kd : S.kp[z] = S.kp[z] || {};
const pile = w => S.k[w.id] === 1 ? 'r' : S.k[w.id] === 0 ? 'x' : 'o';
const cardPool = (th = V.c.th, z = V.c.z) => [...W, ...BASE].filter(w => S.w[w.id] && inPack(w) && (th < 0 || w.t === th) && inTime(w, z));
function deck() {
  const a = cardPool(), m = V.c.m; if (m === 'bad') return a.filter(w => pile(w) === 'x'); if (m === 'rnd') return a;
  const r = a.filter(w => !pass(V.c.z)[w.id]); return r.length ? r : a;
}
function cards(list) {
  const c = V.c, dn = pass(c.z); let a = list || deck(); if (!a.length) return;
  if (!list && c.m === 'seq' && a.every(w => dn[w.id])) for (const w of a) delete dn[w.id];   // neuer Durchgang
  if (!list && c.m !== 'seq') a = L.shuffle(a); if (!list && c.n) a = a.slice(0, c.n);
  start(a.map(w => ({ k: 'card', w, score: true, seq: !list && c.m === 'seq' && c.z })), { title: 'Karten', cards: true });
}
const PILE = { x: 'Falsch', o: 'Noch offen', r: 'Richtig' };
function openPile(p) { const a = cardPool(-1, 'all').filter(w => pile(w) === p); $('#main').innerHTML = `<button class="link" data-tab="cards">Zurück</button><h1>Stapel «${PILE[p]}»</h1><p>${pl(a.length, 'Karte', 'Karten')}</p><ul class="list">${map(a, wrow)}</ul>`; $('#main').scrollTop = 0; }
const wrow = w => `<li class="w"><span class="dot ${dot(S.w[w.id])}" title="${state(S.w[w.id])}"></span><strong lang="${LG}">${esc(w.en)}</strong><span>${esc(w.de)}</span>${ear(W_(w)) || '<span></span>'}<p lang="${LG}">${ex(w)}</p></li>`;
const nav = () => { $('#nav').hidden = tab === 'who'; if (tab !== 'who') $('#nav').innerHTML = `<button class="mine" data-a="out" aria-label="${esc(me().n)} abmelden">${face(me())}<em>${esc(me().n)}</em><small>Abmelden</small></button>` + map(TABS, ([k, t, i]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}><span>${icon(i)}</span>${t}</button>`); };
function show(t = tab, keep) { if (!inn) t = 'who'; else if (t === 'who') t = 'home'; tab = t; const m = $('#main'), y = m.scrollTop; m.innerHTML = V[t](); m.scrollTop = keep ? y : 0; nav(); sndUI(); }
function openTheme(t) {
  const a = W.filter(w => w.t === t), n = a.filter(w => !S.w[w.id]).length;
  $('#main').innerHTML = `<button class="link" data-tab="${tab}">Zurück</button><h1 class="row">${tile(...LOOK[t - 1])}${THEMES[t - 1]}</h1><div class="row" style="margin-bottom:18px">${n ? `<button class="go" data-learn-theme="${t}">Neue Wörter aus diesem Thema lernen</button>` : '<strong>Alle Wörter abgefragt.</strong>'}</div><ul class="list">${map(a, wrow)}</ul>`; $('#main').scrollTop = 0;
}
const ruleHTML = g => `<h1 style="margin:0">${esc(g.title)}</h1><p style="margin:0">${esc(g.rule)}</p><p class="form" style="margin:0">${esc(g.form)}</p><ul class="ex2">${map(g.ex, e => `<li><strong lang="${LG}">${esc(e.en)}</strong><span>${esc(e.de)}</span></li>`)}</ul><div class="note" style="margin:0"><h3>Typischer Fehler</h3><p style="margin:6px 0 0"><span class="wr" lang="${LG}">${esc(g.err.wrong)}</span><br><span class="ri" lang="${LG}">${esc(g.err.right)}</span></p><p>${esc(g.err.why)}</p></div><p style="margin:0"><strong>Merkhilfe:</strong> ${esc(g.tip)}</p>`;
function openRule(id) { const g = rule[id]; $('#main').innerHTML = `<button class="link" data-tab="gram">Zurück</button><div class="box" style="display:grid;gap:16px">${ruleHTML(g)}<div><button class="go" data-practise="${id}">Regel üben</button></div></div>`; $('#main').scrollTop = 0; }

/* ---------- Lerneinheit ---------- */
let X = null;
const nextQ = g => { const i = S.qi[g.id] || 0; S.qi[g.id] = (i + 1) % g.q.length; return i; };
function ruleSteps(g, n, first) { const grp = { id: g.id, left: n, bad: 0, allow: first ? 1 : 0 }; return Array.from({ length: n }, () => ({ k: 'gq', g, qi: nextQ(g), grp })); }
const wordStep = w => { const e = S.w[w.id], s = e ? e[1] : 0; return { k: s < 1 ? 'gap' : s === 1 ? (Sound.has(W_(w)) && Math.random() < .4 ? 'hear' : 'mean') : Math.random() < .75 ? 'type' : 'gap', w, score: true }; };
function newBlock(words) {
  const out = [];
  for (let i = 0; i < words.length; i += 4) { let c = words.slice(i, i + 4); out.push(...c.map(w => ({ k: 'intro', w }))); if (c.length > 2) out.push({ k: 'pairs', ws: c }); out.push(...L.shuffle(c).map(w => ({ k: 'gap', w, score: true }))); }
  return out;
}
function learn(theme, extra) {
  if (theme) S.theme = theme;
  const t = todo(), n = extra || t.w || (theme ? 5 : 0), st = [];
  const rev = L.shuffle([...t.dw.slice(0, REVIEW_MAX).map(i => [wordStep(byId[i])]), ...t.dg.slice(0, 6).map(i => ruleSteps(rule[i], 2)), ...t.dv.slice(0, 10).map(k => [vStep(k)])]).flat();
  st.push(...rev);
  if (n) st.push(...newBlock(baseLeft().slice(0, 5)), ...newBlock(newWords().slice(0, n)));
  if (!extra) for (const g of newRules().slice(0, t.r)) st.push({ k: 'rule', g }, ...ruleSteps(g, 4, true));
  if (st.length) start(st, { title: 'Lernen', rest: t.dw.length + t.dg.length > REVIEW_MAX });
}
function sample() {
  const o = V.o, p = L.shuffle(sampPool()).slice(0, o.n);
  start(p.map(([k, id]) => k === 'w' ? { ...wordStep(byId[id]), k: L.shuffle(['gap', 'mean', 'type'])[0] } : ruleSteps(rule[id], 1)[0]), { title: 'Stichprobe', sample: true });
}
function game(g) {
  const p = L.shuffle(seenW()); if (p.length < 8) return;
  if (g === 'blitz') return blitz();
  start(g === 'pairs' ? [0, 1, 2].map(i => ({ k: 'pairs', ws: distinct(p.slice(i * 6 % (p.length - 4)), 5) })) : p.slice(0, 12).map(w => ({ k: g, w, score: true })), { title: 'Üben' });
}
const distinct = (a, n) => a.reduce((o, w) => o.length < n && !o.some(x => L.clash(x, w)) ? [...o, w] : o, []);
function placement() {
  const pick = (a, n) => L.shuffle(a).slice(0, n), q = [...pick(BASE, 12).map(w => [w, 'b']), ...[1, 2, 3].flatMap(l => pick(ALL.filter(w => w.t && w.t < 13 && w.lv === l), 9).map(w => [w, 'w' + l]))];
  const st = q.map(([w, b]) => ({ k: 'mean', w, place: b })), gs = pick(G.filter(g => g.level === 1), 9).map(g => ({ k: 'gq', g, qi: g.q.findIndex(x => x.t === 'gap'), place: 'g1' }));
  start([...st, ...gs], { title: 'Einstufung', place: { b: [0, 0], w1: [0, 0], w2: [0, 0], w3: [0, 0], g1: [0, 0] } });
}
function start(steps, opt) { X = { steps, i: 0, res: [], retry: new Set(), ...opt }; $('#sess').hidden = false; $('#main').inert = $('#nav').inert = true; frame(); step(); }
function frame() { $('#sess').innerHTML = `<div class="top"><button class="pill" data-a="quit">Beenden</button><span class="bar"><i id="pg"></i></span><span class="sm" id="pc"></span><span class="nm">${face(me())}<b>${esc(me().n)}</b></span></div><div id="step" tabindex="-1"></div><div class="foot" id="foot"></div>`; }
function quit() { if (X && X.pend) X.pend(); clearInterval(X && X.timer); const after = X && X.after; X = null; $('#sess').hidden = true; $('#main').inert = $('#nav').inert = false; Sound.stop(); save(); show(tab); if (after) after(); }
const foot = (label, fn, left = '') => { $('#foot').innerHTML = `${left ? `<span class="l">${left}</span>` : ''}<button class="go" id="nx">${label}</button>`; $('#nx').onclick = fn; };
const next = () => { X.i++; step(); };
function step() {
  const s = X.steps[X.i]; $('#pg').style.width = X.i / X.steps.length * 100 + '%'; $('#pc').textContent = s ? `${X.i + 1}/${X.steps.length}` : '';
  X.pend = null; if (!s) return finish(); $('#foot').innerHTML = ''; $('#step').scrollTop = 0;
  for (const q of X.steps.slice(X.i, X.i + 3)) if (q.w && !q.place) { Sound.prime(W_(q.w)); Sound.prime(S_(q.w)); }   // vorladen
  STEP[s.k](s, $('#step')); keysUI();
}
function result(s, ok, html, over) {        // Antwort werten und Rückmeldung zeigen
  const settle = v => {
    if (s.place) { const p = X.place[s.place]; p[1]++; if (v) p[0]++; return; }
    if (s.w && s.score) { L.grade(S, 'w', s.w.id, v, today(), s.known); X.res.push(['w', s.w.id, v]); }
    if (s.k === 'verb' && !s.again) { L.grade(S, 'vb', s.key, v, today()); X.res.push(['v', s.key, v]); }
    if (!v && s.k === 'verb' && !s.again) X.steps.push({ ...s, again: true });
    if (s.k === 'card') { S.k[s.w.id] = v ? 1 : 0; if (s.seq) pass(s.seq)[s.w.id] = 1; }
    if (s.grp) { s.grp.left--; if (!v) s.grp.bad++; if (!s.grp.left) { const good = s.grp.bad <= s.grp.allow; L.grade(S, 'g', s.g.id, good, today()); X.res.push(['g', s.g.id, good]); } }
    if (!v && s.w && !X.sample && !X.cards) X.steps.push({ k: s.k === 'type' ? 'gap' : s.k, w: s.w });
    save();
  };
  const d = document.createElement('div'); d.className = 'fb ' + (ok ? 'y' : 'n'); d.setAttribute('role', 'status');
  d.innerHTML = `<h3>${ok ? L.shuffle(['Richtig!', 'Genau!', 'Stimmt!'])[0] : 'Noch nicht.'}</h3>${html}`; $('#step').append(d);
  let v = ok, done = false; const put = () => { if (!done) { done = true; settle(v); } }, go = () => { if (!done) { put(); next(); } }; X.pend = put;   // auch bei «Beenden» werten
  foot('Weiter', go, `${s.g ? '<button class="pill" id="hlp">Regel und Beispiele</button> ' : ''}${!ok && over ? '<button class="pill" id="ovr">Meine Lösung stimmt auch</button>' : ''}`);
  if (s.g) $('#hlp').onclick = () => help(s.g);
  if ($('#ovr')) $('#ovr').onclick = () => { v = true; d.className = 'fb y'; $('h3', d).textContent = 'Zählt als richtig.'; $('#ovr').remove(); if (s.k === 'card') toPile(s, true); };
  $('#nx').focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest' });
}
function help(g) { const o = $('#help'); if (o) return o.remove(); const d = document.createElement('div'); d.id = 'help'; d.className = 'note'; d.style.cssText = 'display:grid;gap:12px;margin:0;background:var(--card);border:2px solid var(--line)'; d.innerHTML = ruleHTML(g); $('#step').append(d); d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
// Zeigt, auf welchen Stapel die Karte fällt
function toPile(s, ok) { const n = p => X.count[p] + (p === (ok ? 'r' : 'x') ? 1 : 0); $('#mini').innerHTML = map(['x', 'r'], p => `<span class="${p}${p === (ok ? 'r' : 'x') ? ' hit' : ''}"><b>${n(p)}</b> ${PILE[p]}</span>`); }
const about = w => `<p><strong lang="${LG}">${esc(w.en)}</strong> = ${esc(w.de)}</p><p lang="${LG}">${ex(w)}</p>${w.n ? `<p class="sm">${esc(w.n)}</p>` : ''}`;
function options(list, right, cb, lang) {   // list = Texte, right = richtiger Text
  const b = document.createElement('div'); b.className = 'opts'; if (lang) b.lang = lang; b.innerHTML = map(list, x => `<button>${esc(x)}</button>`); $('#step').append(b);
  $$('button', b).forEach((x, i) => x.onclick = () => { $$('button', b).forEach((y, j) => { y.disabled = true; if (list[j] === right) y.classList.add('r'); }); if (list[i] !== right) x.classList.add('f'); cb(list[i] === right); });
}
const dunno = cb => { $('#foot').innerHTML = '<button class="pill" id="dk">Weiss ich nicht</button>'; $('#dk').onclick = () => { $$('#step .opts button').forEach(b => b.disabled = true); cb(); }; };
const cap = (t, on) => on ? t[0].toUpperCase() + t.slice(1) : t;
/* Verbtrainer (Französisch): S.vb = «Infinitiv|Zeit», S.set.vt = gewählte Zeiten */
const TENSES = [['pr', 'Présent'], ['imp', 'Imparfait'], ['pc', 'Passé composé'], ['fut', 'Futur simple'], ['con', 'Conditionnel présent'], ['sub', 'Subjonctif présent'], ['ps', 'Passé simple']], PRON = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
const tense = t => TENSES.find(x => x[0] === t)[1], tOn = () => (S.set.vt || 'pr,imp,pc,fut,con,sub').split(',').filter(t => TENSES.some(x => x[0] === t)), verb = k => DATA.fr.VERBS.find(v => v[0] === k.split('|')[0]);
const pron = (f, i, t) => { const p = i === 0 && /^[aeiouyéèêàâîôû]/i.test(f) ? "j'" : PRON[i] + ' '; return t === 'sub' ? (/^i/.test(p) ? "qu'" : 'que ') + p : p; };
const vDue = () => LG === 'fr' ? L.due(S, 'vb', today()).filter(k => verb(k) && tOn().includes(k.split('|')[1])) : [];
const vStep = k => { const [inf, t] = k.split('|'), F = verb(k)[3][t], i = L.shuffle([0, 1, 2, 3, 4, 5].filter(i => F[i]))[0]; return { k: 'verb', key: k, t, i, f: F[i], v: verb(k) }; };
function verbs(n = 12) {
  const on = tOn(), due = L.shuffle(vDue()).slice(0, n), fresh = L.shuffle(DATA.fr.VERBS.flatMap(v => on.map(t => [v[2] * 2 + TENSES.findIndex(x => x[0] === t), `${v[0]}|${t}`]))).filter(x => !(S.vb || {})[x[1]]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, n - due.length);
  let a = [...due, ...fresh]; if (a.length < n) a = [...a, ...L.shuffle(Object.keys(S.vb || {}).filter(k => !a.includes(k) && verb(k) && on.includes(k.split('|')[1]))).slice(0, n - a.length)]; if (a.length) start(L.shuffle(a).map(vStep), { title: 'Verben' });
}
const vTable = (v, ts) => `<div class="vt">${map(ts, t => `<div><h3>${tense(t)}</h3><p lang="fr">${v[3][t].map((f, i) => f && `${pron(f, i, t)}<b>${f}</b>`).filter(Boolean).join('<br>')}</p></div>`)}</div>`;
function openVerbs() { $('#main').innerHTML = `<button class="link" data-tab="gram">Zurück</button><h1>Verben nachschlagen</h1><ul class="list">${map(DATA.fr.VERBS, v => `<li><button data-verb="${v[0]}"><span class="dot ${dot(best(v[0]))}"></span><span class="g"><b lang="fr">${v[0]}</b> ${esc(v[1])}</span></button></li>`)}</ul>`; $('#main').scrollTop = 0; }
const best = inf => TENSES.map(t => (S.vb || {})[`${inf}|${t[0]}`]).filter(Boolean).sort((a, b) => a[1] - b[1])[0];
function openVerb(inf) { const v = verb(inf); $('#main').innerHTML = `<button class="link" data-a="verblist">Zurück</button><h1 lang="fr">${v[0]}</h1><p>${esc(v[1])}</p><div class="box">${vTable(v, TENSES.map(t => t[0]))}</div>`; $('#main').scrollTop = 0; }
function verbBox() {
  const on = tOn(), n = DATA.fr.VERBS.length * on.length, k = Object.keys(S.vb || {}).filter(x => on.includes(x.split('|')[1])), d = vDue().length;
  return `<div class="box vb"><h2 style="margin-top:0">Verbtrainer</h2><p>${k.length} von ${n} Kombinationen aus Verb und Zeit abgefragt, ${k.filter(x => L.safe(S.vb[x])).length} sitzen.${d ? ` Heute ${pl(d, 'Wiederholung', 'Wiederholungen')}.` : ''}</p><div class="row" role="group" aria-label="Zeiten">${map(TENSES, ([v, t]) => `<button class="pill" data-tense="${v}" aria-pressed="${on.includes(v)}">${t}</button>`)}</div><div class="row" style="margin-top:14px"><button class="go" data-a="verbs">Verben üben</button><button class="pill" data-a="verblist">Verben nachschlagen</button></div></div>`;
}
const HINT = { acc: 'Fast richtig. Achte auf die Akzente.', art: 'Das Wort stimmt. Schreibe es mit dem Artikel.', part: 'Fast. Es fehlt noch ein Teil.' };
// Akzenttasten für Französisch; der Fokus bleibt im Eingabefeld
const KEYS = 'éèêëàâçîïôùûœ'; const keysUI = () => { const i = $('#step input.type'); if (LG !== 'fr' || !i) return; const d = document.createElement('div'); d.className = 'keys'; d.innerHTML = map([...KEYS], c => `<button type="button" tabindex="-1" aria-label="${c}">${c}</button>`); i.closest('form').after(d); d.onpointerdown = v => v.preventDefault(); d.onclick = v => { const b = v.target.closest('button'); if (!b || i.disabled) return; i.setRangeText(b.textContent, i.selectionStart, i.selectionEnd, 'end'); i.focus(); }; };
const STEP = {
  verb(s, e) {
    let tries = 0; e.innerHTML = `<p class="sm" style="margin:0">Verbtrainer</p><p class="q"><span lang="fr">${s.v[0]}</span> <small>${esc(s.v[1])}</small></p><p style="margin:0"><strong>${tense(s.t)}</strong></p><form class="vf"><label for="vi" lang="fr">${pron(s.f, s.i, s.t)}</label><input id="vi" class="type" type="text" lang="fr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form><p id="hint" role="status" style="margin:0"></p>`;
    const i = $('input', e), end = ok => { i.disabled = true; $('#hint').textContent = ''; const me = i.value.trim(); result(s, ok, `${!ok && me ? `<p>Geschrieben: <span class="wr" lang="fr">${esc(me)}</span></p>` : ''}<p lang="fr">${pron(s.f, s.i, s.t)}<strong>${s.f}</strong></p>${vTable(s.v, [s.t])}`); };
    const check = () => { if (i.disabled || !i.value.trim()) return i.focus(); const r = L.verbe(i.value, s.f, s.i); if (r === 'acc' && !tries++) { $('#hint').textContent = HINT.acc; return i.focus(); } end(r === 'ok'); };
    $('form', e).onsubmit = v => { v.preventDefault(); check(); }; foot('Prüfen', check, '<button class="pill" id="dk">Weiss ich nicht</button>'); $('#dk').onclick = () => { i.value = ''; end(false); }; i.focus();
  },
  intro(s, e) {
    const w = s.w; e.innerHTML = `<p class="sm" style="margin:0">${w.t ? 'Neues Wort' : 'Basiswort'}</p><div class="card"${w.t ? ` style="--c:${LOOK[w.t - 1][1]}"` : ''}><div class="en" lang="${LG}">${esc(w.en)}</div>${ear(W_(w))}<p class="de">${esc(w.de)}</p><p class="ex" lang="${LG}">${ex(w)}</p>${w.n ? `<p class="sm">${esc(w.n)}</p>` : ''}</div>`; auto(W_(w));
    foot('Weiter', next, '<button class="pill" id="kn">Kenne ich schon</button>');
    $('#kn').onclick = () => { X.steps = X.steps.filter((x, i) => i <= X.i || x.w !== w).map(x => x.k === 'pairs' && x.ws.includes(w) && X.steps.indexOf(x) > X.i ? { ...x, ws: x.ws.filter(y => y !== w) } : x).filter((x, i) => i <= X.i || x.k !== 'pairs' || x.ws.length > 1); X.steps.splice(X.i + 1, 0, { k: 'type', w, score: true, known: true }); next(); };
  },
  gap(s, e) {
    const w = s.w, T = L.target(w), c = /^\{/.test(w.ex) && T[0] !== T[0].toLowerCase(); e.innerHTML = `<p class="sm" style="margin:0">Lücke im Satz</p><p class="q" lang="${LG}">${ex(w, true)}</p><p style="margin:0">Gesucht: <strong>${esc(w.de)}</strong></p>`;
    options(L.shuffle([T, ...L.others(w, [...W, ...BASE], 3, true).map(x => cap(L.target(x), c))]), T, ok => { result(s, ok, about(w)); auto(S_(w)); }, LG);
  },
  mean(s, e) {
    const w = s.w; e.innerHTML = `<p class="sm" style="margin:0">Was bedeutet das?</p><div class="row"><p class="q" lang="${LG}">${esc(w.en)}</p>${s.place ? '' : ear(W_(w))}</div>`;
    const r = ok => s.place ? (result(s, ok, `<p><strong lang="${LG}">${esc(w.en)}</strong> = ${esc(w.de)}</p>`)) : result(s, ok, about(w));
    options(L.shuffle([w.de, ...L.others(w, s.place === 'b' ? BASE : W, 3).map(x => x.de)]), w.de, r); if (s.place) dunno(() => r(false)); else auto(W_(w));
  },
  hear(s, e) {
    const w = s.w; if (!Sound.has(W_(w))) return STEP.mean(s, e); e.innerHTML = `<p class="sm" style="margin:0">Hören und erkennen</p><div class="row"><button class="go" data-say="${W_(w)}">Nochmals anhören</button></div>`; Sound.play(W_(w));
    options(L.shuffle([w.de, ...L.others(w, W, 3).map(x => x.de)]), w.de, ok => result(s, ok, about(w)));
  },
  type(s, e) {
    if (/\b(sb|sth|someone|somebody|something|one['’]s|someone['’]s|your|oneself)\b/.test(s.w.en)) return STEP.gap(s, e);   // Satz enthält ein nicht erratbares Pronomen
    const w = s.w, T = L.target(w); let tries = 0;
    e.innerHTML = `<p class="sm" style="margin:0">Eintippen</p><p class="q" lang="${LG}">${ex(w, true)}</p><p style="margin:0">Gesucht: <strong>${esc(w.de)}</strong>, beginnt mit «${esc(T[0])}»${T.includes(' ') ? `, ${T.split(' ').length} Wörter` : ''}</p><form><input class="type" type="text" lang="${LG}" aria-label="Antwort" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form><p id="hint" role="status" style="margin:0"></p>`;
    const f = $('form', e), i = $('input', e), end = ok => { i.disabled = true; result(s, ok, about(w)); auto(S_(w)); };
    const check = () => { const r = typed(i.value, T, w); if (r === 'ok') return end(true); const syn = r === 'no' && [...W, ...BASE].some(x => x !== w && L.clash(x, w) && [LG === 'fr' ? L.parts(x.en).t : x.en.replace(/^to /, ''), L.target(x)].some(y => L.same(y, i.value))); if (syn) { $('#hint').textContent = 'Bedeutet Ähnliches. Gesucht ist aber ein anderes Wort.'; i.select(); return; } if ((r === 'form' || r === 'near' || r === 'acc') && !tries++) { $('#hint').textContent = r === 'form' ? 'Richtiges Wort. Welche Form braucht der Satz?' : r === 'acc' ? HINT.acc : 'Fast. Bitte die Schreibweise prüfen.'; return i.focus(); } if (i.value.trim()) end(false); };
    f.onsubmit = v => { v.preventDefault(); if (!i.disabled) check(); }; foot('Prüfen', () => check(), '<button class="pill" id="dk">Weiss ich nicht</button>'); $('#dk').onclick = () => end(false); i.focus();
  },
  card(s, e) {
    const w = s.w, all = cardPool(-1, 'all').filter(x => x !== w); X.count = { x: 0, r: 0 }; for (const x of all) X.count[pile(x)]++;
    e.innerHTML = `<div class="card kk"${w.t ? ` style="--c:${LOOK[w.t - 1][1]}"` : ''}><div class="en">${esc(w.de)}</div><form><input class="type" type="text" lang="${LG}" aria-label="${lang()}" placeholder="${lang()}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form><p id="hint" role="status" class="sm" style="margin:0"></p></div><div class="mini" id="mini">${map(['x', 'r'], p => `<span class="${p}"><b>${X.count[p]}</b> ${PILE[p]}</span>`)}</div>`;
    const i = $('input', e), hint = $('#hint'); let tries = 0;
    const end = (ok, near, why) => { i.disabled = true; hint.textContent = ''; const me = i.value.trim(); result(s, ok, (!ok && me ? `<p>${why || (near ? 'Fast. ' : '')}Geschrieben: <span class="wr" lang="${LG}">${esc(me)}</span></p>` : '') + about(w), !!me && !near); toPile(s, ok); auto(W_(w)); };
    const check = () => {
      if (i.disabled || !i.value.trim()) return i.focus(); const r = card(i.value, w); if (r === 'ok') return end(true);
      if ([...W, ...BASE].some(x => x !== w && L.clash(x, w) && card(i.value, x) === 'ok')) { hint.textContent = `«${i.value.trim()}» bedeutet Ähnliches. Gesucht ist ein anderes Wort.`; return i.select(); }
      if (HINT[r] && !tries++) { hint.textContent = HINT[r]; return i.focus(); }
      end(false, r !== 'no', r === 'gen' ? 'Das Wort stimmt, das Geschlecht nicht. ' : '');
    };
    $('form', e).onsubmit = v => { v.preventDefault(); check(); };
    foot('Prüfen', check, '<button class="pill" id="dk">Weiss ich nicht</button> <button class="pill" id="tip">Tipp</button>'); $('#dk').onclick = () => { i.value = ''; end(false); };
    $('#tip').onclick = () => { hint.innerHTML = `<span lang="${LG}">${ex(w, true)}</span>`; i.focus(); }; i.focus();
  },
  pairs(s, e) {
    const ws = distinct(s.ws, 6); e.innerHTML = '<p class="sm" style="margin:0">Paare finden</p><p class="q">Was gehört zusammen?</p><div class="opts"></div>';
    const b = $('.opts', e), a = L.shuffle(ws), d = L.shuffle(ws), hits = new Set(); let sel = null;
    b.innerHTML = map(a, (w, i) => `<button lang="${LG}" data-k="en" data-i="${w.id}">${esc(w.en)}</button><button data-k="de" data-i="${d[i].id}">${esc(d[i].de)}</button>`);
    if (ws.length < 2) return next();
    b.onclick = v => {
      const x = v.target.closest('button'); if (!x || x.disabled) return; $$('.f', b).forEach(y => y.classList.remove('f'));
      if (!sel || sel.dataset.k === x.dataset.k) { if (sel) sel.classList.remove('sel'); sel = x; x.classList.add('sel'); if (x.dataset.k === 'en') auto(W_(byId[x.dataset.i])); return; }
      sel.classList.remove('sel');
      if (sel.dataset.i === x.dataset.i) { for (const y of [sel, x]) { y.disabled = true; y.classList.add('gone'); } hits.add(x.dataset.i); if (hits.size === ws.length) foot('Weiter', next), $('#nx').focus(); } else { sel.classList.add('f'); x.classList.add('f'); }
      sel = null;
    };
  },
  rule(s, e) { e.innerHTML = `<p class="sm" style="margin:0">Neue Regel</p>${ruleHTML(s.g)}`; foot('Üben', next); },
  gq(s, e) {
    const q = s.g.q[s.qi], x = `<p>${esc(q.x)}</p>`, head = t => `<p class="sm" style="margin:0">${esc(s.place ? 'Grammatik' : s.g.title)}</p><p style="margin:0">${t}</p>`;
    const pre = () => { if (s.place) return; $('#foot').insertAdjacentHTML('afterbegin', '<button class="pill l" id="hlp">Regel und Beispiele</button>'); $('#hlp').onclick = () => help(s.g); };
    if (q.t === 'gap') {
      e.innerHTML = head('Was passt in die Lücke?') + `<p class="q" lang="${LG}">${esc(q.s).replace('___', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}${q.h ? ` <small>(${esc(q.h)})</small>` : ''}</p>`;
      const r = ok => { $('#help') && $('#help').remove(); result(s, ok, (ok ? '' : `<p lang="${LG}"><strong>${esc(q.s.replace('___', q.o[0] === '–' ? '' : q.o[0]).replace(/\s+/g, ' '))}</strong></p>`) + x); };
      options(L.shuffle(q.o), q.o[0], r, LG); if (s.place) dunno(() => r(false)); pre();
    } else if (q.t === 'error') {
      const at = q.s.search(new RegExp('(?<![\\p{L}\\p{N}_])' + q.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_])', 'u')), to = at + q.w.length; let p = 0;
      const tk = q.s.split(/( +)/).map(t => { const o = { t, bad: p < to && p + t.length > at && t.trim() }; p += t.length; return o; }).filter(t => t.t.trim());
      e.innerHTML = head('Wo steckt der Fehler? Tippe auf das falsche Wort.') + `<p class="q" lang="${LG}">${map(tk, t => `<button class="tok">${esc(t.t)}</button>`)}</p>`;
      $$('.tok', e).forEach((b, i) => b.onclick = () => { $('#help') && $('#help').remove(); $$('.tok', e).forEach((y, j) => { y.disabled = true; if (tk[j].bad) y.classList.add('r'); }); if (!tk[i].bad) b.classList.add('f'); result(s, !!tk[i].bad, `<p lang="${LG}"><strong>${esc(q.s.slice(0, at) + q.c + q.s.slice(to))}</strong></p>` + x); }); pre();
    } else if (q.t === 'order') {
      const sol = q.p.join(' '), ok = [sol, ...(q.alt || [])]; let mix = L.shuffle(q.p.map((t, i) => [t, i])), pick = []; if (mix.map(m => m[0]).join(' ') === sol) mix.reverse();
      e.innerHTML = head('Bring die Teile in die richtige Reihenfolge.') + `<div class="zone" id="z" lang="${LG}"></div><div class="row" id="pool" lang="${LG}"></div>`;
      const draw = () => { $('#z').innerHTML = map(pick, m => `<button class="chip" data-i="${m[1]}">${esc(m[0])}</button>`); $('#pool').innerHTML = map(mix.filter(m => !pick.includes(m)), m => `<button class="chip" data-i="${m[1]}">${esc(m[0])}</button>`); const n = $('#nx'); if (n) n.disabled = pick.length !== mix.length; };
      let end = false; const tap = (v, f) => { const b = v.target.closest('button'); if (b && !end) { f(mix.find(m => m[1] === +b.dataset.i)); draw(); } };
      $('#pool').onclick = v => tap(v, m => pick.push(m)); $('#z').onclick = v => tap(v, m => pick = pick.filter(y => y !== m));
      foot('Prüfen', () => { end = true; $('#help') && $('#help').remove(); const a = pick.map(m => m[0]).join(' '); result(s, ok.some(o => L.same(o, a)), `<p lang="${LG}"><strong>${esc(cap(sol, true))}</strong></p>` + x, true); }); draw(); pre();
    } else {
      e.innerHTML = head(esc(q.i)) + `<p class="q" lang="${LG}">${esc(q.s)}</p><form><input class="type" type="text" lang="${LG}" aria-label="Umgeformter Satz" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form><p id="hint" role="status" style="margin:0"></p>`; let acc = false;
      const i = $('input', e), chk = force => { if (i.disabled || (!force && !i.value.trim())) return; const no = !force && !q.a.some(a => L.same(a, i.value)); if (LG === 'fr' && no && !acc && q.a.some(a => L.same(L.bare(a), L.bare(i.value)))) { acc = true; $('#hint').textContent = HINT.acc; return i.focus(); } i.disabled = true; $('#hint').textContent = ''; $('#help') && $('#help').remove(); result(s, !force && q.a.some(a => L.same(a, i.value)), `<p lang="${LG}"><strong>${esc(q.a[0])}</strong></p>` + x, !force); };
      $('form', e).onsubmit = v => { v.preventDefault(); chk(); }; foot('Prüfen', () => chk(), '<button class="pill" id="dk">Weiss ich nicht</button>'); $('#dk').onclick = () => chk(true); pre(); i.focus();
    }
  }
};
function finish() {
  const e = $('#step'), r = X.res, ok = r.filter(x => x[2]).length, bad = r.filter(x => !x[2]); let h;
  if (X.place) {
    const p = X.place, pc = k => p[k][1] ? p[k][0] / p[k][1] : 0; S.placed = today(); S.base = pc('b') < .8; S.late = { w: pc('w1') >= .85 ? (pc('w2') >= .85 ? [1, 2] : [1]) : [], g: pc('g1') >= .85 ? [1] : [] };
    const names = { b: 'Basiswortschatz', w1: 'Wörter B1', w2: 'Wörter B2', w3: 'Wörter C1', g1: 'Grammatik B1' };
    h = `<h1>Ergebnis</h1><ul class="list">${map(Object.keys(names), k => `<li class="row sp" style="padding:10px 0"><span>${names[k]}</span><strong>${p[k][0]} von ${p[k][1]}</strong></li>`)}</ul><p>${S.base ? 'Im Basiswortschatz gibt es Lücken. Die App mischt deshalb ${BASE.length} Basiswörter dazu.' : 'Der Basiswortschatz sitzt.'} ${S.late.w.length ? `Die Wörter auf Stufe ${S.late.w.length > 1 ? 'B1 und B2 sind' : 'B1 sind'} weitgehend bekannt und kommen erst am Schluss.` : 'Es geht mit den B1-Wörtern los.'} ${S.late.g.length ? 'Auch die einfacheren Grammatikregeln kommen später.' : ''}</p>`;
  } else {
    if (X.sample) { S.samples.push([today(), ok, r.length]); S.samples = S.samples.slice(-50); }
    const t = todo(), all = !t.w && !t.r;
    h = `<h1>${X.cards ? 'Runde beendet' : X.sample ? 'Stichprobe ausgewertet' : all ? 'Tagesziel erreicht' : 'Geschafft'}</h1>${r.length ? `<p class="big">${ok} von ${r.length} richtig</p>` : ''}${X.rest ? '<p>Es warten noch weitere Wiederholungen.</p>' : ''}${bad.length ? `<h2>${X.cards ? 'Auf dem Stapel «Falsch»' : 'Das kommt morgen wieder'}</h2><ul class="list">${map([...new Map(bad.map(b => [b[0] + b[1], b])).values()], b => b[0] === 'w' ? wrow(byId[b[1]]) : `<li style="padding:12px 0"><strong>${b[0] === 'v' ? `<span lang="fr">${b[1].split('|')[0]}</span>, ${tense(b[1].split('|')[1])}` : esc(rule[b[1]].title)}</strong></li>`)}</ul>` : ''}`;
  }
  $('#pg').style.width = '100%'; save(); e.innerHTML = h; e.scrollTop = 0; foot('Fertig', quit, X.cards && bad.length ? '<button class="pill" id="again">Falsche nochmals</button>' : ''); if ($('#again')) $('#again').onclick = () => cards(bad.map(b => byId[b[1]])); $('#nx').focus();
}
function blitz() {
  X = { res: [], n: 0 }; $('#sess').hidden = false; $('#main').inert = $('#nav').inert = true; frame(); const pool = seenW(), end = Date.now() + 60000; let cur;
  const ask = () => { const w = L.shuffle(pool.filter(x => x !== cur))[0], o = L.others(w, pool, 1)[0] || L.others(w, W, 1)[0]; cur = w; $('#step').innerHTML = `<p class="sm" style="margin:0">Blitzrunde</p><p class="q" lang="${LG}">${esc(w.en)}</p><div class="opts">${map(L.shuffle([w, o]), x => `<button data-i="${x.id}">${esc(x.de)}</button>`)}</div>`; $$('.opts button').forEach(b => b.onclick = () => { const ok = b.dataset.i === w.id; if (ok) X.n++; $$('.opts button').forEach(y => { y.disabled = true; if (y.dataset.i === w.id) y.classList.add('r'); }); if (!ok) b.classList.add('f'); const me = X; setTimeout(() => X === me && Date.now() < end && ask(), ok ? 250 : 1100); }); };
  const tick = () => { const s = Math.max(0, end - Date.now()); $('#pg').style.width = s / 600 + '%'; $('#pc').textContent = `${Math.ceil(s / 1000)} s, ${X.n} richtig`; if (!s) { clearInterval(X.timer); const rec = X.n > S.blitz; if (rec) S.blitz = X.n; save(); $('#step').innerHTML = `<h1>${rec ? 'Neuer Rekord' : 'Zeit ist um'}</h1><p class="big">${X.n} richtig in 60 Sekunden</p><p>Rekord: ${S.blitz}</p>`; foot('Fertig', quit); } };
  X.timer = setInterval(tick, 200); tick(); ask();
}

/* ---------- Bedienung ---------- */
function confirmBtn(b, text, fn) { if (b.dataset.sure) return fn(); const o = b.textContent; b.dataset.sure = 1; b.textContent = text; b.classList.add('err'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = o; b.classList.remove('err'); } }, 4000); }
function dropLocal(id) { P.list = P.list.filter(p => p.id !== id); inn = false; P.t = 0; P.cur = P.list.length ? P.list[0].id : 1; for (const x of ['', '-basis', '-gesendet', '-defekt']) localStorage.removeItem(keyOf(id) + x); if (P.list.length) saveP(); else localStorage.removeItem(LISTE); setLang('en'); setState(L.fresh()); if (P.list.length) load(); auth = { m: 'in', n: '' }; show('who'); }
const ACT = {
  verbs: () => verbs(), verblist: openVerbs, learn: () => learn(), more: () => learn(0, 5), place: placement, sample, cards: () => cards(), quit,
  sound() { S.set.sound = !S.set.sound; save(); show(tab, true); },
  async tone() {
    const m = $('#tone'); m.textContent = 'Spricht …'; const ok = await Sound.play(LG === 'fr' ? 'w:testf' : 'w:test'); if (!m.isConnected || ok === null) return;
    m.textContent = ok ? 'Die Aufnahme wurde abgespielt. Nichts gehört? Dann lauter stellen, den Stummmodus ausschalten und prüfen, ob Kopfhörer verbunden sind.' : navigator.onLine ? 'Der Ton ist nicht gestartet. Tippe nochmals. Hilft das nicht, die App ganz schliessen und neu öffnen.' : 'Die Aufnahmen sind noch nicht geladen. Dafür braucht es einmal Internet.';
  },
  async export() {
    const name = `matura-sicherung-${me().n.replace(/[^\p{L}\p{N}]+/gu, '-')}-${new Date().toLocaleDateString('sv')}.json`, file = new File([JSON.stringify({ ...R, person: me().n })], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } $('#msg').textContent = 'Sicherung erstellt.'; } catch (e) { $('#msg').textContent = e.name === 'AbortError' ? 'Abgebrochen.' : 'Die Sicherung konnte nicht erstellt werden.'; }
  },
  import() { $('#file').click(); },
  reset(b) { confirmBtn(b, 'Wirklich alles löschen?', () => { const f = L.fresh(); if (LG === 'fr') R.fr = f; else { if (R.fr) f.fr = R.fr; if (R.set.nv) f.set.nv = true; } setState(LG === 'fr' ? R : f); save(); show('home'); }); },
  out: logout,
offp(b) { confirmBtn(b, 'Wirklich entfernen?', async () => { const r = me().dirty ? await Sync.sync(P.cur) : 'ok'; if (r !== 'ok') { $('#rmsg').textContent = 'Der letzte Stand ist noch nicht abgeglichen. Bitte mit Internet nochmals versuchen.'; return; } dropLocal(P.cur); }); },
  delp(b) { confirmBtn(b, 'Auf allen Geräten löschen?', async () => { let r; try { r = await Sync.call('lern_delete', { token: me().tok }); } catch (e) { $('#rmsg').textContent = NONET; return; } if (r.err) { $('#rmsg').textContent = ERR[r.err] || NONET; return; } dropLocal(P.cur); }); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.a) ACT[d.a](b);
  else if (d.person) { auth.n = P.list.find(p => p.id === +d.person).n; $('#pn').value = auth.n; $$('[data-person]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#pw').focus(); }
  else if (d.tense) { const on = tOn(), a = on.includes(d.tense) ? on.filter(t => t !== d.tense) : [...on, d.tense]; if (a.length) { S.set.vt = TENSES.map(t => t[0]).filter(t => a.includes(t)).join(','); save(); show(tab, true); } }
  else if (d.verb) openVerb(d.verb);
  else if (d.lang) { if (d.lang === LG) return; save(); me().l = d.lang; if (d.lang === 'fr') me().fr = true; saveP(); setLang(d.lang); setState(R); V.o = { ...V.o0 }; V.c = { ...V.c0 }; show('home'); Sound.store(sndUI); }
  else if (d.nv !== undefined) { if (nvMay()) { R.set.nv = !!d.nv; usePack(); V.o = { ...V.o0 }; V.c = { ...V.c0 }; save(); show('home', true); } }
  else if (d.auth) { auth = { m: d.auth, n: $('#pn').value }; show('who'); }
  else if (d.pack) { S.set.pack = d.pack; if (d.pack !== 'm' && S.theme < 13) S.theme = 13; usePack(); V.o = { ...V.o0 }; V.c = { ...V.c0 }; save(); show('plan', true); Sound.store(sndUI); } else if (d.tab) show(d.tab); else if (d.themeOpen) openTheme(+d.themeOpen); else if (d.learnTheme) learn(+d.learnTheme); else if (d.game) game(d.game); else if (d.rule) openRule(d.rule);
  else if (d.practise) start(ruleSteps(rule[d.practise], 6, true), { title: 'Üben' });
  else if (d.pile) openPile(d.pile);
  else if (d.c) { V.c[d.c] = d.c === 'n' ? +d.v : d.v; show(tab, true); }
  else if (d.o) { V.o[d.o] = d.o === 'n' ? +d.v : d.v; show(tab, true); }
});
let busy = false;
document.addEventListener('submit', async e => {
  const id = e.target.id; if (!['addp', 'renp', 'pwp'].includes(id)) return; e.preventDefault(); if (busy) return; busy = true;
  try {
    if (id === 'addp') await submitAuth();
    const net = async (fn, o) => { try { return await Sync.call(fn, { token: me().tok || '', ...o }); } catch (x) { return { err: 'net' }; } }, tell = m => { $('#rmsg').textContent = m; };
    if (id === 'renp') { const n = clean($('#rn').value), o = byName(n); if (!n || (o && o !== me())) tell(n ? `«${n}» gibt es schon.` : 'Bitte einen Namen eingeben.'); else { const r = await net('lern_rename', { name: n }); if (r.err) tell(ERR[r.err] || NONET); else { me().n = r.name; saveP(); show('plan', true); tell('Name geändert.'); } } }
    if (id === 'pwp') { const n = $('#np').value, m = badPw(n, $('#np2').value); if (m) tell(m); else { const r = await net('lern_password', { old: $('#op').value, pw: n }); if (r.err) tell(r.err === 'wrong' ? 'Das bisherige Passwort stimmt nicht.' : ERR[r.err] || NONET); else { await lock(me(), n); saveP(); e.target.reset(); tell('Passwort geändert. Andere Geräte verlangen es beim nächsten Abgleich.'); } } }
  } catch (x) { console.error(x); toast('Das hat nicht geklappt. Bitte nochmals versuchen.'); } finally { busy = false; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.set) { S.set[t.dataset.set] = +t.value; $('#o' + t.dataset.set).textContent = t.value; $('#fc').innerHTML = forecast(); save(); }
  if (t.id === 'find') { const q = L.tidy(t.value); $('#found').innerHTML = q.length < 2 ? '' : map(W.filter(w => L.tidy(w.en).includes(q) || w.de.toLowerCase().includes(q)).slice(0, 25), wrow) || '<li style="padding:12px 0">Kein Treffer.</li>'; }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'sth') { V.o.th = +t.value; show(tab, true); }
  if (t.id === 'cth') { V.c.th = +t.value; show(tab, true); }
  if (t.id === 'ex') { if (t.value === 'own') { $('#exd').hidden = false; $('#exd').focus(); return; } S.set.exam = t.value; $('#exd').hidden = true; $('#exd').value = t.value; save(); $('#fc').innerHTML = forecast(); }
  if (t.id === 'exd' && t.value) { S.set.exam = t.value; save(); $('#fc').innerHTML = forecast(); }
  if (t.id === 'file' && t.files[0]) { try { const o = JSON.parse(await t.files[0].text()); if (!L.valid(o)) throw 0; const n = Object.keys(o.w).length + (o.fr ? Object.keys(o.fr.w).length : 0), von = typeof o.person === 'string' ? o.person : '', take = () => { const { person, ...rest } = o; if (!rest.fr && R.fr) rest.fr = R.fr; setState(merge(rest)); save(); show('plan', true); $('#msg').textContent = `Sicherung eingelesen: ${pl(n, 'Wort', 'Wörter')}.`; };
    if (von && von.toLowerCase() !== me().n.toLowerCase()) { $('#msg').innerHTML = `<span class="err">Diese Sicherung gehört ${esc(von)}. Sie würde den Lernstand von ${esc(me().n)} ersetzen.</span> <button class="pill" id="takeit">Trotzdem einlesen</button>`; $('#takeit').onclick = take; } else take(); } catch (x) { $('#msg').textContent = 'Diese Datei ist keine gültige Sicherung. Der Lernstand wurde nicht verändert.'; } t.value = ''; }
});
if (window.visualViewport) visualViewport.addEventListener('resize', () => { $('#sess').style.bottom = Math.max(0, innerHeight - visualViewport.height) + 'px'; });   // Bildschirmtastatur
let away = Date.now();   // nach einer halben Stunde Pause wieder anmelden
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { away = Date.now(); if (inn) { P.t = away; saveP(); save(); syncAll(); } Sound.stop(); } else if (!X && inn) { if (Date.now() - away > PAUSE) logout(); else { syncAll(); if (lastDay !== today()) { lastDay = today(); show(tab); } } } else syncAll(); });

(async () => {
  try {
    const [w, g, snd, wf, gf, sf, vf] = await Promise.all(['data/words.json', 'data/grammar.json', 'data/audio.json', 'data/fr/words.json', 'data/fr/grammar.json', 'data/fr/audio.json', 'data/fr/verbs.json'].map(u => fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r.json(); })));
    for (const [l, w0, g0] of [['en', w, g], ['fr', wf, gf]]) {
      const o = w0.map(([id, pos, en, de, lv, ex, n, t]) => ({ id, pos, en, de, lv, ex, n, t, l, verb: isVerb(l, pos, en) })); DATA[l] = { ALL: o, BASE: o.filter(x => !x.t), G: g0, byId: Object.fromEntries(o.map(x => [x.id, x])), rule: Object.fromEntries(g0.map(x => [x.id, x])) };
    }
    DATA.fr.VERBS = vf; setLang('en'); setState(R);
    Sound.index = { ...snd, ...sf }; persons(); if (P.list.length) load(); show('home'); syncAll();
  } catch (e) { $('#main').innerHTML = '<p class="load">Die Lerninhalte konnten nicht geladen werden. Bitte beim ersten Start mit dem Internet verbinden und neu öffnen.</p>'; console.error(e); return; }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  const st = () => setTimeout(() => Sound.store(sndUI), 1500); st(); addEventListener('online', st);   // Aufnahmen für offline laden
})();
