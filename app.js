'use strict';
const THEMES = ['Menschen und Beziehungen', 'Gefühle und Charakter', 'Alltag, Wohnen, Gesundheit', 'Schule, Arbeit, Zukunft', 'Gesellschaft und Politik', 'Medien und Technik', 'Umwelt und Reisen', 'Kultur, Geschichte, Identität', 'Literatur: Figuren, Stil, Motive', 'Meinung und Argumentation', 'Phrasal verbs und Wendungen', 'Kollokationen, Wortfamilien, false friends'];
const LOOK = [['users', '#d6246e'], ['heart', '#d92d3a'], ['soup', '#c2500a'], ['briefcase', '#9a6700'], ['landmark', '#2563c9'], ['smartphone', '#6d3be0'], ['leaf', '#1c8048'], ['globe', '#0b7f88'], ['feather', '#8f2bc9'], ['message-circle', '#1f6fb5'], ['zap', '#b8450f'], ['puzzle', '#4a4fd0']];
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
let S = L.fresh(), W = [], BASE = [], G = [], byId = {}, rule = {}, tab = 'home', saveOk = true, lastDay = today();

/* ---------- Speichern ---------- */
// Personen: Liste unter KEY-personen, je Person ein eigener Lernstand. Person 1 nutzt den Schlüssel von früher, so bleibt der bisherige Stand erhalten.
let P = { cur: 1, list: [] }; const LISTE = KEY + '-personen', keyOf = id => id === 1 ? KEY : `${KEY}-p${id}`, me = () => P.list.find(p => p.id === P.cur);
const peek = id => { try { const o = JSON.parse(localStorage.getItem(keyOf(id))); return L.valid(o) ? o : null; } catch (e) { return null; } };
function persons() { try { const o = JSON.parse(localStorage.getItem(LISTE)); if (o && Array.isArray(o.list) && o.list.length && o.list.every(p => Number.isInteger(p.id) && p.id > 0 && typeof p.n === 'string' && p.n)) P = { cur: o.list.some(p => p.id === o.cur) ? o.cur : o.list[0].id, list: o.list }; } catch (e) { /* neu fragen */ } }
const saveP = () => { try { localStorage.setItem(LISTE, JSON.stringify(P)); saveOk = true; } catch (e) { saveOk = false; } return saveOk; };
function load() {
  S = L.fresh(); const k = keyOf(P.cur);
  try { const o = JSON.parse(localStorage.getItem(k)); if (L.valid(o)) S = merge(o); else if (o) localStorage.setItem(k + '-defekt', JSON.stringify(o)); } catch (e) { /* neuer Start */ }
}
function enter(id) { P.cur = id; saveP(); load(); V.o = { ...V.o0 }; V.c = { ...V.c0 }; lastDay = today(); show('home'); }
function addPerson(name) {               // liefert eine Fehlermeldung oder nichts
  const n = name.replace(/\s+/g, ' ').trim(); if (!n) return 'Bitte einen Namen eingeben.'; if (P.list.some(p => p.n.toLowerCase() === n.toLowerCase())) return `«${n}» gibt es schon.`;
  let id = 1; if (P.list.length) while (P.list.some(p => p.id === id) || localStorage.getItem(keyOf(id))) id++;
  P.list.push({ id, n }); if (P.list.length === 1) P.cur = id; if (!saveP()) { P.list.pop(); return 'Der Name konnte nicht gespeichert werden.'; }
}
const merge = o => { const f = L.fresh(); return { ...f, ...o, set: { ...f.set, ...o.set }, late: { ...f.late, ...o.late }, k: { ...o.k }, kd: { ...o.kd }, kp: { ...o.kp } }; };
function save() { try { localStorage.setItem(keyOf(P.cur), JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; } }

/* ---------- Ton: fertige Aufnahmen, siehe audio.js ---------- */
const W_ = w => 'w:' + w.id, S_ = w => 's:' + w.id;
Sound.ui = (ref, on) => $$('[data-say]').forEach(b => b.classList.toggle('on', on && b.dataset.say === ref));
async function sndUI() { const p = $('#snd'); if (!p) return; const [a, b] = await Sound.progress(); p.textContent = a < b ? `Aufnahmen für offline: ${a} von ${b} Paketen geladen.` : 'Alle Aufnahmen sind auf diesem iPad gespeichert und gehen auch offline.'; }
const auto = ref => { if (S.set.sound) Sound.play(ref); };
const ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>';
const ear = t => Sound.has(t) ? `<button class="ic" data-say="${esc(t)}" aria-label="Anhören">${ICO}</button>` : '';
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.stopPropagation(); Sound.play(b.dataset.say).then(ok => { if (ok === false) toast(navigator.onLine ? 'Der Ton ist nicht gestartet. Tippe nochmals auf den Lautsprecher.' : 'Diese Aufnahme ist noch nicht geladen. Dafür braucht es einmal Internet.'); }); } });

function toast(t) { let d = $('#toast'); if (!d) { d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); document.body.append(d); } d.textContent = t; d.hidden = false; clearTimeout(d.timer); d.timer = setTimeout(() => { d.hidden = true; }, 6000); }

/* ---------- Bestand ---------- */
const seenW = () => W.filter(w => S.w[w.id]), seenG = () => G.filter(g => S.g[g.id]);
const newWords = t => { const l = new Set(S.late.w), r = W.filter(w => !S.w[w.id]), k = w => (l.has(w.lv) ? 100 : 0) + (w.t - (t || S.theme) + 12) % 12; return r.map((w, i) => [k(w), i, w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); };
const newRules = () => { const l = new Set(S.late.g); return G.filter(g => !S.g[g.id]).sort((a, b) => (l.has(a.level) - l.has(b.level)) || a.level - b.level || a.id - b.id); };
const baseLeft = () => S.base ? BASE.filter(w => !S.w[w.id]) : [];
const ex = (w, blank) => blank ? esc(w.ex).replace(/\{(.+?)\}/, '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>') : esc(w.ex).replace(/\{(.+?)\}/, '<em>$1</em>');
const plain = w => w.ex.replace(/[{}]/g, '');
function todo() {
  const t = today(), d = S.days[t] || { w: 0, r: 0 };
  return { w: Math.max(0, Math.min(S.set.w - d.w, newWords().length)), r: Math.max(0, Math.min(S.set.r - d.r, newRules().length)), dw: L.due(S, 'w', t).filter(i => byId[i]), dg: L.due(S, 'g', t).filter(i => rule[i]) };
}

/* ---------- Ansichten ---------- */
const ring = (n, t, z, l) => `<div class="ring"><svg viewBox="0 0 200 200" role="img" aria-label="${n} von ${t} ${l} abgefragt, ${z} sitzen"><g fill="none" stroke-width="16" transform="rotate(-90 100 100)"><circle cx="100" cy="100" r="86" stroke="var(--line)"/>${n ? `<circle cx="100" cy="100" r="86" pathLength="100" stroke="var(--acc)" stroke-dasharray="${n / t * 100} 100"/>` : ''}</g><text x="100" y="107" text-anchor="middle" style="font:800 50px Figtree,sans-serif" fill="var(--ink)">${n}</text><text x="100" y="132" text-anchor="middle" font-size="17" fill="var(--soft)">von ${t}</text></svg><div><strong>${l} abgefragt</strong><small>${z} sitzen</small></div></div>`;
const bar = (a, s, n) => `<span class="bar"><i style="width:${a / n * 100}%"></i><i style="width:${s / n * 100}%"></i></span>`;
const themeBtns = () => map(THEMES, (n, i) => { const a = W.filter(w => w.t === i + 1), s = a.filter(w => S.w[w.id]).length; return `<button data-theme-open="${i + 1}">${tile(...LOOK[i])}<span>${n} <small>${s} von ${a.length}</small></span>${bar(s, a.filter(w => L.safe(S.w[w.id])).length, a.length || 1)}</button>`; });
const face = p => `<span class="face" style="--c:${LOOK[(p.id * 5 + 1) % 12][1]}" aria-hidden="true">${esc([...p.n][0].toUpperCase())}</span>`;
const V = {
  who() {
    const o = P.list.length ? null : peek(1), n = o ? Object.keys(o.w).length : 0;
    const form = (l, b) => `<form id="addp" class="box"><label for="pn">${l}</label><div class="row" style="margin-top:8px"><input type="text" id="pn" maxlength="20" placeholder="Vorname" autocomplete="off" autocorrect="off" spellcheck="false"><button class="go">${b}</button></div><p id="pmsg" class="err" role="alert" style="margin:10px 0 0"></p></form>`;
    if (!P.list.length) return n ? `<h1>Wem gehört der bisherige Lernstand?</h1><p>Neu können mehrere Personen mit der App lernen. Auf diesem Gerät sind schon ${pl(n, 'Wort', 'Wörter')} abgefragt. Sie bleiben bei der Person, die du jetzt einträgst. Weitere Personen kommen danach.</p>${form('Vorname dieser Person', 'Weiter')}` : `<h1>Wer lernt mit dieser App?</h1><p>Jede Person hat ihren eigenen Lernstand. Weitere Personen kommen danach.</p>${form('Vorname der ersten Person', 'Weiter')}`;
    return `<h1>Wer lernt?</h1><div class="who">${map(P.list, p => { const s = peek(p.id), k = s ? Object.keys(s.w).filter(i => byId[i] && byId[i].t).length : 0; return `<button data-person="${p.id}">${face(p)}<b>${esc(p.n)}</b><small>${pl(k, 'Wort', 'Wörter')} abgefragt</small><small>${s && L.learned(s.days[today()]) ? 'heute schon gelernt' : 'heute noch nicht gelernt'}</small></button>`; })}</div><h2>Weitere Person</h2>${form('Vorname', 'Hinzufügen')}`;
  },
  home() {
    const t = todo(), n = t.w + t.r, rv = t.dw.length + t.dg.length, d = today(), wd = (L.dateOf(d).getDay() + 6) % 7, sw = seenW(), sg = seenG(), st = L.streak(S, d), bl = baseLeft().length;
    const ios = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, inst = !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
    return `${saveOk ? '' : '<p class="err">Der Lernstand konnte nicht gespeichert werden. Bitte im Plan eine Sicherung erstellen.</p>'}
    ${ios && inst ? '<div class="note"><h3>Zuerst installieren</h3><p>In Safari auf «Teilen» tippen, dann «Zum Home-Bildschirm». Danach immer über das neue Symbol starten, denn der Lernstand im Browser wird nicht in die installierte App übernommen.</p></div>' : ''}
    ${S.placed ? '' : `<div class="note"><h3>Einstufungstest</h3><p>48 kurze Fragen, etwa 5 Minuten. Danach weiss die App, womit sie beginnen soll.</p><button class="go" data-a="place">Test starten</button></div>`}
    <button class="pill me" data-tab="who">${face(me())}${esc(me().n)}, Person wechseln</button>
    <section class="hero"><div><h1>Hallo ${esc(me().n)}</h1><p>${n || rv ? 'Heute: ' + [t.w && pl(t.w, 'neues Wort', 'neue Wörter'), t.r && pl(t.r, 'neue Regel', 'neue Regeln'), rv && pl(rv, 'Wiederholung', 'Wiederholungen'), t.w && bl && 'dazu Basiswörter'].filter(Boolean).join(', ') : 'Tagesziel erreicht. Sehr gut!'}</p>
    <button class="go" data-a="${n || rv ? 'learn' : 'more'}">${n || rv ? 'Lernen' : '5 Wörter mehr'}</button></div>
    <div><div class="serie">${st ? `${icon('flame')} Serie: ${pl(st, 'Lerntag', 'Lerntage')}` : 'Diese Woche'}</div>
    <div class="wk">${map(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], (x, i) => { const k = L.learned(S.days[d - wd + i]); return `<span class="${k ? 'd' : ''}" aria-label="${x}${k ? ', gelernt' : ''}">${x}</span>`; })}</div></div></section>
    <div class="ov">${ring(sw.length, W.length, sw.filter(w => L.safe(S.w[w.id])).length, 'Wörter')}${ring(sg.length, G.length, sg.filter(g => L.safe(S.g[g.id])).length, 'Regeln')}</div>
    <h2>Themen</h2><div class="th">${themeBtns()}</div>`;
  },
  words() {
    const n = seenW().length;
    return `<h1>Wörter</h1><p>${n < 8 ? 'Sobald 8 Wörter abgefragt sind, stehen hier alle Spiele bereit.' : 'Freies Üben mit Wörtern, die schon abgefragt wurden.'}</p>
    <div class="games">${map([['gap', 'Lücke im Satz', 'Welches Wort passt?', 'text-cursor-input', '#6d3be0'], ['pairs', 'Paare finden', 'Englisch und Deutsch verbinden', 'copy-check', '#0b7f88'], ['type', 'Eintippen', 'Wort selbst schreiben', 'keyboard', '#d6246e'], ['hear', 'Hören', 'Gehörtes Wort erkennen', 'ear', '#2563c9'], ['blitz', 'Blitzrunde', S.blitz ? `60 Sekunden, Rekord ${S.blitz}` : '60 Sekunden auf Zeit', 'zap', '#c2500a']], g => `<button data-game="${g[0]}" ${n < 8 ? 'disabled' : ''}>${tile(g[3], g[4])}<span><b>${g[1]}</b><small>${g[2]}</small></span></button>`)}</div>
    <h2>Wort suchen</h2><input type="search" id="find" placeholder="Englisch oder Deutsch" aria-label="Wort suchen" autocomplete="off"><ul class="list" id="found"></ul>
    <h2>Themen</h2><p>Neue Wörter kommen zurzeit aus «${THEMES[S.theme - 1]}».</p><div class="th">${themeBtns()}</div>`;
  },
  cards() {
    const c = V.c, all = cardPool(-1, 'all'), a = cardPool(), n = p => all.filter(w => pile(w) === p).length, dk = deck(), left = a.filter(w => !pass(c.z)[w.id]).length;
    if (!all.length) return '<h1>Karten</h1><p>Hier entsteht für jedes abgefragte Wort eine Karte. Starte dafür mit der ersten Lerneinheit.</p><button class="go" data-a="learn">Lernen</button>';
    const pill = (k, x) => map(x, ([v, t]) => `<button class="pill" data-c="${k}" data-v="${v}" aria-pressed="${String(c[k]) === String(v)}">${t}</button>`);
    return `<h1>Karten</h1><p>Die Karte zeigt das deutsche Wort, du schreibst das englische.</p>
    <div class="piles">${map([['x', 'Falsch', n('x')], ['o', 'Noch offen', n('o')], ['r', 'Richtig', n('r')]], ([k, t, m]) => `<button class="pile ${k}" data-pile="${k}" ${m ? '' : 'disabled'} aria-label="Stapel ${t}: ${pl(m, 'Karte', 'Karten')}"><b>${m}</b><span>${t}</span></button>`)}</div>
    <div class="box"><fieldset><legend>Welche Karten?</legend><div class="row">${pill('m', [['seq', 'Der Reihe nach'], ['rnd', 'Zufällig'], ['bad', 'Nur Stapel «Falsch»']])}</div></fieldset>
    <fieldset><legend>Wann gelernt?</legend><div class="row">${pill('z', ZEIT.map(([v, t]) => [v, v === 'all' ? t : `${t} (${cardPool(c.th, v).length})`]))}</div></fieldset>
    <fieldset><legend>Thema</legend><select id="cth" aria-label="Thema">${map([['-1', 'Alle Themen'], ...THEMES.map((t, i) => [i + 1, t]), ['0', 'Basiswörter']], ([v, t]) => { const m = cardPool(+v).length; return m || +v === c.th ? `<option value="${v}" ${+v === c.th ? 'selected' : ''}>${t} (${m})</option>` : ''; })}</select></fieldset>
    <fieldset><legend>Wie viele?</legend><div class="row">${pill('n', [[10, 10], [20, 20], [50, 50], [0, 'Alle']])}</div></fieldset>
    <div class="row"><button class="go" data-a="cards" ${dk.length ? '' : 'disabled'}>Karten starten</button><span class="sm">${!a.length ? 'Für diese Auswahl gibt es keine Karten.' : c.m === 'bad' ? (dk.length ? `${pl(dk.length, 'Karte', 'Karten')} auf dem Stapel «Falsch»` : 'Auf dem Stapel «Falsch» liegt nichts.') : c.m === 'rnd' ? `${pl(a.length, 'Karte', 'Karten')} zur Auswahl` : left && left < a.length ? `Weiter im Durchgang: noch ${left} von ${pl(a.length, 'Karte', 'Karten')}` : `Neuer Durchgang mit ${pl(a.length, 'Karte', 'Karten')}`}</span></div></div>`;
  },
  gram() {
    let h = '<h1>Grammatik</h1><p>Jede Regel lässt sich jederzeit nachlesen und üben.</p>';
    for (const a of [...new Set(G.map(g => g.area))]) { const r = G.filter(g => g.area === a); h += `<h2>${esc(a)} <small>${r.filter(g => S.g[g.id]).length}/${r.length}</small></h2><ul class="list">${map(r, g => `<li><button data-rule="${g.id}"><span class="dot ${dot(S.g[g.id])}"></span><span class="g">${esc(g.title)}</span><small>${state(S.g[g.id])}</small></button></li>`)}</ul>`; }
    return h;
  },
  samp() {
    const o = V.o, pool = sampPool(), pill = (k, a) => map(a, ([v, t]) => `<button class="pill" data-o="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${t}</button>`);
    return `<h1>Stichprobe</h1><p>Zufällige Fragen aus allem, was schon abgefragt wurde. Fehler kommen am nächsten Tag wieder.</p><div class="box">
    <fieldset><legend>Was?</legend><div class="row">${pill('what', [['both', 'Beides'], ['w', 'Wörter'], ['g', 'Grammatik']])}</div></fieldset>
    <fieldset><legend>Woraus?</legend><div class="row">${pill('from', [['all', 'Alles Abgefragte'], ['weak', 'Schwachstellen'], ['old', 'Lange nicht gesehen']])}</div></fieldset>
    ${o.what === 'g' ? '' : `<fieldset><legend>Thema</legend><select id="sth" aria-label="Thema">${map(['Alle Themen', ...THEMES], (t, i) => `<option value="${i}" ${o.th === i ? 'selected' : ''}>${t}</option>`)}</select></fieldset>`}
    <fieldset><legend>Wie viele?</legend><div class="row">${pill('n', [[10, 10], [20, 20], [50, 50]])}</div></fieldset>
    <div class="row"><button class="go" data-a="sample" ${pool.length ? '' : 'disabled'}>Stichprobe starten</button><span class="sm">${pool.length ? `${pl(pool.length, 'Eintrag', 'Einträge')} zur Auswahl` : 'Dafür ist noch nichts abgefragt worden.'}</span></div></div>
    ${S.samples.length ? `<h2>Letzte Stichproben</h2><ul class="list">${map(S.samples.slice(-8).reverse(), s => `<li class="row sp" style="padding:10px 0"><span>${fdate(s[0])}</span><strong>${s[1]} von ${s[2]} richtig</strong></li>`)}</ul>` : ''}`;
  },
  plan() {
    const s = S.set, own = !EXAMS.some(e => e[0] === s.exam);
    return `<h1>Tagesplan von ${esc(me().n)}</h1><div class="two box"><div>${map([['w', 'Neue Wörter pro Tag', 3, 40], ['r', 'Neue Regeln pro Tag', 1, 5], ['d', 'Lerntage pro Woche', 3, 7]], ([k, t, a, b]) => `<label for="s${k}">${t}: <output id="o${k}">${s[k]}</output></label><input type="range" id="s${k}" data-set="${k}" min="${a}" max="${b}" value="${s[k]}">`)}</div>
    <div><label for="ex">Prüfungstermin</label><select id="ex" style="margin:8px 0 12px">${map(EXAMS, e => `<option value="${e[0]}" ${e[0] === s.exam ? 'selected' : ''}>${e[1]}</option>`)}<option value="own" ${own ? 'selected' : ''}>Anderes Datum</option></select>
    <input type="date" id="exd" aria-label="Eigenes Prüfungsdatum" value="${s.exam}" ${own ? '' : 'hidden'} style="margin-bottom:12px"><div class="note" id="fc" aria-live="polite">${forecast()}</div></div></div>
    <h2>Aussprache</h2><button class="pill" data-a="sound" aria-pressed="${s.sound}">${s.sound ? 'Wörter werden vorgelesen' : 'Automatisches Vorlesen ist aus'}</button> <button class="pill" data-a="tone">Ton testen</button><p id="tone" class="sm" role="status" style="margin-top:10px"></p><p id="snd" class="sm"></p>
    <h2>Sicherung</h2><p>Der Lernstand von ${esc(me().n)} liegt nur auf diesem Gerät. Jede Person sichert ihren eigenen. Eine Sicherung pro Monat genügt.</p>
    <div class="row"><button class="pill" data-a="export">Sicherung erstellen</button><button class="pill" data-a="import">Sicherung einlesen</button><input type="file" id="file" accept=".json,application/json" hidden></div><p id="msg" class="sm" role="status" style="margin-top:10px"></p>
    <h2>Neu beginnen</h2><div class="row"><button class="pill" data-a="place">Einstufungstest ${S.placed ? 'wiederholen' : 'starten'}</button><button class="pill" data-a="reset">Lernstand von ${esc(me().n)} löschen</button></div>
    <h2>Person</h2><form id="renp" class="row"><input type="text" id="rn" maxlength="20" aria-label="Vorname" value="${esc(me().n)}" autocomplete="off" autocorrect="off" spellcheck="false"><button class="pill">Name ändern</button></form><p id="rmsg" class="sm" role="status" style="margin:10px 0"></p><div class="row"><button class="pill" data-tab="who">Person wechseln</button>${P.list.length > 1 ? `<button class="pill" data-a="delp">${esc(me().n)} entfernen</button>` : ''}</div>`;
  },
  o0: { what: 'both', from: 'all', n: 10, th: 0 }, c0: { m: 'seq', n: 20, th: -1, z: 'all' }
};
V.o = { ...V.o0 }; V.c = { ...V.c0 };
const dot = e => !e ? '' : L.safe(e) ? 's' : L.weak(e) ? 'x' : 'a', state = e => !e ? 'neu' : L.safe(e) ? 'sitzt' : L.weak(e) ? 'Schwachstelle' : 'abgefragt';
function forecast() {
  const nw = W.length - seenW().length, ng = G.length - seenG().length, p = L.plan(S, nw, ng, today()), s = S.set, left = p.ex - today();
  if (!nw && !ng) return '<p>Alles ist mindestens einmal abgefragt. Jetzt zählen Wiederholungen und Stichproben.</p>';
  const ok = p.weeks >= 4;
  return `<p>Alles ist einmal abgefragt am</p><p class="big">${fdate(p.end)}</p><p>${left < 0 ? 'Der Prüfungstermin liegt in der Vergangenheit.' : ok ? `Danach bleiben ${p.weeks} Wochen zum Wiederholen.` : p.needW ? `<strong class="err">Zu knapp.</strong> Mit ${pl(Math.max(1, p.needW), 'Wort', 'Wörtern')} und ${pl(Math.max(1, p.needR), 'Regel', 'Regeln')} pro Tag bleiben 4 Wochen Reserve.` : `<strong class="err">Zu knapp.</strong> Die Prüfung ist in ${pl(left, 'Tag', 'Tagen')}. Am besten Schwachstellen wiederholen.`}</p><p class="sm">Aufwand pro Lerntag: grob ${Math.max(5, Math.round((s.w + s.r * 4) / 5) * 5)} Minuten mit Wiederholungen.</p>`;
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
const cardPool = (th = V.c.th, z = V.c.z) => [...W, ...BASE].filter(w => S.w[w.id] && (th < 0 || w.t === th) && inTime(w, z));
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
const wrow = w => `<li class="w"><span class="dot ${dot(S.w[w.id])}" title="${state(S.w[w.id])}"></span><strong lang="en">${esc(w.en)}</strong><span>${esc(w.de)}</span>${ear(W_(w)) || '<span></span>'}<p lang="en">${ex(w)}</p></li>`;
const nav = () => { $('#nav').hidden = tab === 'who'; if (tab !== 'who') $('#nav').innerHTML = `<button class="mine" data-tab="who" aria-label="${esc(me().n)}, Person wechseln">${face(me())}<em>${esc(me().n)}</em></button>` + map(TABS, ([k, t, i]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}><span>${icon(i)}</span>${t}</button>`); };
function show(t = tab, keep) { if (t === 'who' && P.list.length && tab !== 'who') save(); tab = t; const m = $('#main'), y = m.scrollTop; m.innerHTML = V[t](); m.scrollTop = keep ? y : 0; nav(); sndUI(); }
function openTheme(t) {
  const a = W.filter(w => w.t === t), n = a.filter(w => !S.w[w.id]).length;
  $('#main').innerHTML = `<button class="link" data-tab="${tab}">Zurück</button><h1 class="row">${tile(...LOOK[t - 1])}${THEMES[t - 1]}</h1><div class="row" style="margin-bottom:18px">${n ? `<button class="go" data-learn-theme="${t}">Neue Wörter aus diesem Thema lernen</button>` : '<strong>Alle Wörter abgefragt.</strong>'}</div><ul class="list">${map(a, wrow)}</ul>`; $('#main').scrollTop = 0;
}
const ruleHTML = g => `<h1 style="margin:0">${esc(g.title)}</h1><p style="margin:0">${esc(g.rule)}</p><p class="form" style="margin:0">${esc(g.form)}</p><ul class="ex2">${map(g.ex, e => `<li><strong lang="en">${esc(e.en)}</strong><span>${esc(e.de)}</span></li>`)}</ul><div class="note" style="margin:0"><h3>Typischer Fehler</h3><p style="margin:6px 0 0"><span class="wr" lang="en">${esc(g.err.wrong)}</span><br><span class="ri" lang="en">${esc(g.err.right)}</span></p><p>${esc(g.err.why)}</p></div><p style="margin:0"><strong>Merkhilfe:</strong> ${esc(g.tip)}</p>`;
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
  const rev = L.shuffle([...t.dw.slice(0, REVIEW_MAX).map(i => [wordStep(byId[i])]), ...t.dg.slice(0, 6).map(i => ruleSteps(rule[i], 2))]).flat();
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
  const pick = (a, n) => L.shuffle(a).slice(0, n), q = [...pick(BASE, 12).map(w => [w, 'b']), ...[1, 2, 3].flatMap(l => pick(W.filter(w => w.lv === l), 9).map(w => [w, 'w' + l]))];
  const st = q.map(([w, b]) => ({ k: 'mean', w, place: b })), gs = pick(G.filter(g => g.level === 1), 9).map(g => ({ k: 'gq', g, qi: g.q.findIndex(x => x.t === 'gap'), place: 'g1' }));
  start([...st, ...gs], { title: 'Einstufung', place: { b: [0, 0], w1: [0, 0], w2: [0, 0], w3: [0, 0], g1: [0, 0] } });
}
function start(steps, opt) { X = { steps, i: 0, res: [], retry: new Set(), ...opt }; $('#sess').hidden = false; $('#main').inert = $('#nav').inert = true; frame(); step(); }
function frame() { $('#sess').innerHTML = `<div class="top"><button class="pill" data-a="quit">Beenden</button><span class="bar"><i id="pg"></i></span><span class="sm" id="pc"></span></div><div id="step" tabindex="-1"></div><div class="foot" id="foot"></div>`; }
function quit() { if (X && X.pend) X.pend(); clearInterval(X && X.timer); X = null; $('#sess').hidden = true; $('#main').inert = $('#nav').inert = false; Sound.stop(); save(); show(tab); }
const foot = (label, fn, left = '') => { $('#foot').innerHTML = `${left ? `<span class="l">${left}</span>` : ''}<button class="go" id="nx">${label}</button>`; $('#nx').onclick = fn; };
const next = () => { X.i++; step(); };
function step() {
  const s = X.steps[X.i]; $('#pg').style.width = X.i / X.steps.length * 100 + '%'; $('#pc').textContent = s ? `${X.i + 1}/${X.steps.length}` : '';
  X.pend = null; if (!s) return finish(); $('#foot').innerHTML = ''; $('#step').scrollTop = 0;
  for (const q of X.steps.slice(X.i, X.i + 3)) if (q.w && !q.place) { Sound.prime(W_(q.w)); Sound.prime(S_(q.w)); }   // vorladen
  STEP[s.k](s, $('#step'));
}
function result(s, ok, html, over) {        // Antwort werten und Rückmeldung zeigen
  const settle = v => {
    if (s.place) { const p = X.place[s.place]; p[1]++; if (v) p[0]++; return; }
    if (s.w && s.score) { L.grade(S, 'w', s.w.id, v, today(), s.known); X.res.push(['w', s.w.id, v]); }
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
const about = w => `<p><strong lang="en">${esc(w.en)}</strong> = ${esc(w.de)}</p><p lang="en">${ex(w)}</p>${w.n ? `<p class="sm">${esc(w.n)}</p>` : ''}`;
function options(list, right, cb, lang) {   // list = Texte, right = richtiger Text
  const b = document.createElement('div'); b.className = 'opts'; if (lang) b.lang = lang; b.innerHTML = map(list, x => `<button>${esc(x)}</button>`); $('#step').append(b);
  $$('button', b).forEach((x, i) => x.onclick = () => { $$('button', b).forEach((y, j) => { y.disabled = true; if (list[j] === right) y.classList.add('r'); }); if (list[i] !== right) x.classList.add('f'); cb(list[i] === right); });
}
const dunno = cb => { $('#foot').innerHTML = '<button class="pill" id="dk">Weiss ich nicht</button>'; $('#dk').onclick = () => { $$('#step .opts button').forEach(b => b.disabled = true); cb(); }; };
const cap = (t, on) => on ? t[0].toUpperCase() + t.slice(1) : t;
const STEP = {
  intro(s, e) {
    const w = s.w; e.innerHTML = `<p class="sm" style="margin:0">${w.t ? 'Neues Wort' : 'Basiswort'}</p><div class="card"${w.t ? ` style="--c:${LOOK[w.t - 1][1]}"` : ''}><div class="en" lang="en">${esc(w.en)}</div>${ear(W_(w))}<p class="de">${esc(w.de)}</p><p class="ex" lang="en">${ex(w)}</p>${w.n ? `<p class="sm">${esc(w.n)}</p>` : ''}</div>`; auto(W_(w));
    foot('Weiter', next, '<button class="pill" id="kn">Kenne ich schon</button>');
    $('#kn').onclick = () => { X.steps = X.steps.filter((x, i) => i <= X.i || x.w !== w).map(x => x.k === 'pairs' && x.ws.includes(w) && X.steps.indexOf(x) > X.i ? { ...x, ws: x.ws.filter(y => y !== w) } : x).filter((x, i) => i <= X.i || x.k !== 'pairs' || x.ws.length > 1); X.steps.splice(X.i + 1, 0, { k: 'type', w, score: true, known: true }); next(); };
  },
  gap(s, e) {
    const w = s.w, T = L.target(w), c = /^\{/.test(w.ex) && T[0] !== T[0].toLowerCase(); e.innerHTML = `<p class="sm" style="margin:0">Lücke im Satz</p><p class="q" lang="en">${ex(w, true)}</p><p style="margin:0">Gesucht: <strong>${esc(w.de)}</strong></p>`;
    options(L.shuffle([T, ...L.others(w, [...W, ...BASE], 3, true).map(x => cap(L.target(x), c))]), T, ok => { result(s, ok, about(w)); auto(S_(w)); }, 'en');
  },
  mean(s, e) {
    const w = s.w; e.innerHTML = `<p class="sm" style="margin:0">Was bedeutet das?</p><div class="row"><p class="q" lang="en">${esc(w.en)}</p>${s.place ? '' : ear(W_(w))}</div>`;
    const r = ok => s.place ? (result(s, ok, `<p><strong lang="en">${esc(w.en)}</strong> = ${esc(w.de)}</p>`)) : result(s, ok, about(w));
    options(L.shuffle([w.de, ...L.others(w, s.place === 'b' ? BASE : W, 3).map(x => x.de)]), w.de, r); if (s.place) dunno(() => r(false)); else auto(W_(w));
  },
  hear(s, e) {
    const w = s.w; if (!Sound.has(W_(w))) return STEP.mean(s, e); e.innerHTML = `<p class="sm" style="margin:0">Hören und erkennen</p><div class="row"><button class="go" data-say="${W_(w)}">Nochmals anhören</button></div>`; Sound.play(W_(w));
    options(L.shuffle([w.de, ...L.others(w, W, 3).map(x => x.de)]), w.de, ok => result(s, ok, about(w)));
  },
  type(s, e) {
    if (/\b(sb|sth|someone|somebody|something|one['’]s|someone['’]s|your|oneself)\b/.test(s.w.en)) return STEP.gap(s, e);   // Satz enthält ein nicht erratbares Pronomen
    const w = s.w, T = L.target(w); let tries = 0;
    e.innerHTML = `<p class="sm" style="margin:0">Eintippen</p><p class="q" lang="en">${ex(w, true)}</p><p style="margin:0">Gesucht: <strong>${esc(w.de)}</strong>, beginnt mit «${esc(T[0])}»${T.includes(' ') ? `, ${T.split(' ').length} Wörter` : ''}</p><form><input class="type" type="text" lang="en" aria-label="Antwort" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form><p id="hint" role="status" style="margin:0"></p>`;
    const f = $('form', e), i = $('input', e), end = ok => { i.disabled = true; result(s, ok, about(w)); auto(S_(w)); };
    const check = () => { const r = L.typed(i.value, T, w.en); if (r === 'ok') return end(true); const syn = r === 'no' && [...W, ...BASE].some(x => x !== w && L.clash(x, w) && [x.en.replace(/^to /, ''), L.target(x)].some(y => L.same(y, i.value))); if (syn) { $('#hint').textContent = 'Bedeutet Ähnliches. Gesucht ist aber ein anderes Wort.'; i.select(); return; } if ((r === 'form' || r === 'near') && !tries++) { $('#hint').textContent = r === 'form' ? 'Richtiges Wort. Welche Form braucht der Satz?' : 'Fast. Bitte die Schreibweise prüfen.'; return i.focus(); } if (i.value.trim()) end(false); };
    f.onsubmit = v => { v.preventDefault(); if (!i.disabled) check(); }; foot('Prüfen', () => check(), '<button class="pill" id="dk">Weiss ich nicht</button>'); $('#dk').onclick = () => end(false); i.focus();
  },
  card(s, e) {
    const w = s.w, all = cardPool(-1, 'all').filter(x => x !== w); X.count = { x: 0, r: 0 }; for (const x of all) X.count[pile(x)]++;
    e.innerHTML = `<div class="card kk"${w.t ? ` style="--c:${LOOK[w.t - 1][1]}"` : ''}><div class="en">${esc(w.de)}</div><form><input class="type" type="text" lang="en" aria-label="Englisches Wort" placeholder="Englisch" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form><p id="hint" role="status" class="sm" style="margin:0"></p></div><div class="mini" id="mini">${map(['x', 'r'], p => `<span class="${p}"><b>${X.count[p]}</b> ${PILE[p]}</span>`)}</div>`;
    const i = $('input', e), hint = $('#hint');
    const end = (ok, near) => { i.disabled = true; hint.textContent = ''; const me = i.value.trim(); result(s, ok, (!ok && me ? `<p>${near ? 'Fast. ' : ''}Geschrieben: <span class="wr" lang="en">${esc(me)}</span></p>` : '') + about(w), !!me && !near); toPile(s, ok); auto(W_(w)); };
    const check = () => {
      if (i.disabled || !i.value.trim()) return i.focus(); const r = L.card(i.value, w.en); if (r === 'ok') return end(true);
      if ([...W, ...BASE].some(x => x !== w && L.clash(x, w) && L.card(i.value, x.en) === 'ok')) { hint.textContent = `«${i.value.trim()}» bedeutet Ähnliches. Gesucht ist ein anderes Wort.`; return i.select(); }
      end(false, r === 'near');
    };
    $('form', e).onsubmit = v => { v.preventDefault(); check(); };
    foot('Prüfen', check, '<button class="pill" id="dk">Weiss ich nicht</button> <button class="pill" id="tip">Tipp</button>'); $('#dk').onclick = () => { i.value = ''; end(false); };
    $('#tip').onclick = () => { hint.innerHTML = `<span lang="en">${ex(w, true)}</span>`; i.focus(); }; i.focus();
  },
  pairs(s, e) {
    const ws = distinct(s.ws, 6); e.innerHTML = '<p class="sm" style="margin:0">Paare finden</p><p class="q">Was gehört zusammen?</p><div class="opts"></div>';
    const b = $('.opts', e), a = L.shuffle(ws), d = L.shuffle(ws), hits = new Set(); let sel = null;
    b.innerHTML = map(a, (w, i) => `<button lang="en" data-k="en" data-i="${w.id}">${esc(w.en)}</button><button data-k="de" data-i="${d[i].id}">${esc(d[i].de)}</button>`);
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
      e.innerHTML = head('Was passt in die Lücke?') + `<p class="q" lang="en">${esc(q.s).replace('___', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}${q.h ? ` <small>(${esc(q.h)})</small>` : ''}</p>`;
      const r = ok => { $('#help') && $('#help').remove(); result(s, ok, (ok ? '' : `<p lang="en"><strong>${esc(q.s.replace('___', q.o[0] === '–' ? '' : q.o[0]).replace(/\s+/g, ' '))}</strong></p>`) + x); };
      options(L.shuffle(q.o), q.o[0], r, 'en'); if (s.place) dunno(() => r(false)); pre();
    } else if (q.t === 'error') {
      const at = q.s.search(new RegExp('(?<![\\p{L}\\p{N}_])' + q.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_])', 'u')), to = at + q.w.length; let p = 0;
      const tk = q.s.split(/(\s+)/).map(t => { const o = { t, bad: p < to && p + t.length > at && t.trim() }; p += t.length; return o; }).filter(t => t.t.trim());
      e.innerHTML = head('Wo steckt der Fehler? Tippe auf das falsche Wort.') + `<p class="q" lang="en">${map(tk, t => `<button class="tok">${esc(t.t)}</button>`)}</p>`;
      $$('.tok', e).forEach((b, i) => b.onclick = () => { $('#help') && $('#help').remove(); $$('.tok', e).forEach((y, j) => { y.disabled = true; if (tk[j].bad) y.classList.add('r'); }); if (!tk[i].bad) b.classList.add('f'); result(s, !!tk[i].bad, `<p lang="en"><strong>${esc(q.s.slice(0, at) + q.c + q.s.slice(to))}</strong></p>` + x); }); pre();
    } else if (q.t === 'order') {
      const sol = q.p.join(' '), ok = [sol, ...(q.alt || [])]; let mix = L.shuffle(q.p.map((t, i) => [t, i])), pick = []; if (mix.map(m => m[0]).join(' ') === sol) mix.reverse();
      e.innerHTML = head('Bring die Teile in die richtige Reihenfolge.') + '<div class="zone" id="z" lang="en"></div><div class="row" id="pool" lang="en"></div>';
      const draw = () => { $('#z').innerHTML = map(pick, m => `<button class="chip" data-i="${m[1]}">${esc(m[0])}</button>`); $('#pool').innerHTML = map(mix.filter(m => !pick.includes(m)), m => `<button class="chip" data-i="${m[1]}">${esc(m[0])}</button>`); const n = $('#nx'); if (n) n.disabled = pick.length !== mix.length; };
      let end = false; const tap = (v, f) => { const b = v.target.closest('button'); if (b && !end) { f(mix.find(m => m[1] === +b.dataset.i)); draw(); } };
      $('#pool').onclick = v => tap(v, m => pick.push(m)); $('#z').onclick = v => tap(v, m => pick = pick.filter(y => y !== m));
      foot('Prüfen', () => { end = true; $('#help') && $('#help').remove(); const a = pick.map(m => m[0]).join(' '); result(s, ok.some(o => L.same(o, a)), `<p lang="en"><strong>${esc(cap(sol, true))}</strong></p>` + x, true); }); draw(); pre();
    } else {
      e.innerHTML = head(esc(q.i)) + `<p class="q" lang="en">${esc(q.s)}</p><form><input class="type" type="text" lang="en" aria-label="Umgeformter Satz" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></form>`;
      const i = $('input', e), chk = force => { if (i.disabled || (!force && !i.value.trim())) return; i.disabled = true; $('#help') && $('#help').remove(); result(s, !force && q.a.some(a => L.same(a, i.value)), `<p lang="en"><strong>${esc(q.a[0])}</strong></p>` + x, !force); };
      $('form', e).onsubmit = v => { v.preventDefault(); chk(); }; foot('Prüfen', () => chk(), '<button class="pill" id="dk">Weiss ich nicht</button>'); $('#dk').onclick = () => chk(true); pre(); i.focus();
    }
  }
};
function finish() {
  const e = $('#step'), r = X.res, ok = r.filter(x => x[2]).length, bad = r.filter(x => !x[2]); let h;
  if (X.place) {
    const p = X.place, pc = k => p[k][1] ? p[k][0] / p[k][1] : 0; S.placed = today(); S.base = pc('b') < .8; S.late = { w: pc('w1') >= .85 ? (pc('w2') >= .85 ? [1, 2] : [1]) : [], g: pc('g1') >= .85 ? [1] : [] };
    const names = { b: 'Basiswortschatz', w1: 'Wörter B1', w2: 'Wörter B2', w3: 'Wörter C1', g1: 'Grammatik B1' };
    h = `<h1>Ergebnis</h1><ul class="list">${map(Object.keys(names), k => `<li class="row sp" style="padding:10px 0"><span>${names[k]}</span><strong>${p[k][0]} von ${p[k][1]}</strong></li>`)}</ul><p>${S.base ? 'Im Basiswortschatz gibt es Lücken. Die App mischt deshalb 60 Basiswörter dazu.' : 'Der Basiswortschatz sitzt.'} ${S.late.w.length ? `Die Wörter auf Stufe ${S.late.w.length > 1 ? 'B1 und B2 sind' : 'B1 sind'} weitgehend bekannt und kommen erst am Schluss.` : 'Es geht mit den B1-Wörtern los.'} ${S.late.g.length ? 'Auch die einfacheren Grammatikregeln kommen später.' : ''}</p>`;
  } else {
    if (X.sample) { S.samples.push([today(), ok, r.length]); S.samples = S.samples.slice(-50); }
    const t = todo(), all = !t.w && !t.r;
    h = `<h1>${X.cards ? 'Runde beendet' : X.sample ? 'Stichprobe ausgewertet' : all ? 'Tagesziel erreicht' : 'Geschafft'}</h1>${r.length ? `<p class="big">${ok} von ${r.length} richtig</p>` : ''}${X.rest ? '<p>Es warten noch weitere Wiederholungen.</p>' : ''}${bad.length ? `<h2>${X.cards ? 'Auf dem Stapel «Falsch»' : 'Das kommt morgen wieder'}</h2><ul class="list">${map([...new Map(bad.map(b => [b[0] + b[1], b])).values()], b => b[0] === 'w' ? wrow(byId[b[1]]) : `<li style="padding:12px 0"><strong>${esc(rule[b[1]].title)}</strong></li>`)}</ul>` : ''}`;
  }
  $('#pg').style.width = '100%'; save(); e.innerHTML = h; e.scrollTop = 0; foot('Fertig', quit, X.cards && bad.length ? '<button class="pill" id="again">Falsche nochmals</button>' : ''); if ($('#again')) $('#again').onclick = () => cards(bad.map(b => byId[b[1]])); $('#nx').focus();
}
function blitz() {
  X = { res: [], n: 0 }; $('#sess').hidden = false; $('#main').inert = $('#nav').inert = true; frame(); const pool = seenW(), end = Date.now() + 60000; let cur;
  const ask = () => { const w = L.shuffle(pool.filter(x => x !== cur))[0], o = L.others(w, pool, 1)[0] || L.others(w, W, 1)[0]; cur = w; $('#step').innerHTML = `<p class="sm" style="margin:0">Blitzrunde</p><p class="q" lang="en">${esc(w.en)}</p><div class="opts">${map(L.shuffle([w, o]), x => `<button data-i="${x.id}">${esc(x.de)}</button>`)}</div>`; $$('.opts button').forEach(b => b.onclick = () => { const ok = b.dataset.i === w.id; if (ok) X.n++; $$('.opts button').forEach(y => { y.disabled = true; if (y.dataset.i === w.id) y.classList.add('r'); }); if (!ok) b.classList.add('f'); const me = X; setTimeout(() => X === me && Date.now() < end && ask(), ok ? 250 : 1100); }); };
  const tick = () => { const s = Math.max(0, end - Date.now()); $('#pg').style.width = s / 600 + '%'; $('#pc').textContent = `${Math.ceil(s / 1000)} s, ${X.n} richtig`; if (!s) { clearInterval(X.timer); const rec = X.n > S.blitz; if (rec) S.blitz = X.n; save(); $('#step').innerHTML = `<h1>${rec ? 'Neuer Rekord' : 'Zeit ist um'}</h1><p class="big">${X.n} richtig in 60 Sekunden</p><p>Rekord: ${S.blitz}</p>`; foot('Fertig', quit); } };
  X.timer = setInterval(tick, 200); tick(); ask();
}

/* ---------- Bedienung ---------- */
function confirmBtn(b, text, fn) { if (b.dataset.sure) return fn(); const o = b.textContent; b.dataset.sure = 1; b.textContent = text; b.classList.add('err'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = o; b.classList.remove('err'); } }, 4000); }
const ACT = {
  learn: () => learn(), more: () => learn(0, 5), place: placement, sample, cards: () => cards(), quit,
  sound() { S.set.sound = !S.set.sound; save(); show(tab, true); },
  async tone() {
    const m = $('#tone'); m.textContent = 'Spricht …'; const ok = await Sound.play('w:test'); if (!m.isConnected || ok === null) return;
    m.textContent = ok ? 'Die Aufnahme wurde abgespielt. Nichts gehört? Dann lauter stellen, den Stummmodus ausschalten und prüfen, ob Kopfhörer verbunden sind.' : navigator.onLine ? 'Der Ton ist nicht gestartet. Tippe nochmals. Hilft das nicht, die App ganz schliessen und neu öffnen.' : 'Die Aufnahmen sind noch nicht geladen. Dafür braucht es einmal Internet.';
  },
  async export() {
    const name = `englisch-sicherung-${me().n.replace(/[^\p{L}\p{N}]+/gu, '-')}-${new Date().toLocaleDateString('sv')}.json`, file = new File([JSON.stringify({ ...S, person: me().n })], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } $('#msg').textContent = 'Sicherung erstellt.'; } catch (e) { $('#msg').textContent = e.name === 'AbortError' ? 'Abgebrochen.' : 'Die Sicherung konnte nicht erstellt werden.'; }
  },
  import() { $('#file').click(); },
  reset(b) { confirmBtn(b, 'Wirklich alles löschen?', () => { S = L.fresh(); save(); show('home'); }); },
  delp(b) { confirmBtn(b, 'Mit Lernstand löschen?', () => { const id = P.cur; P.list = P.list.filter(p => p.id !== id); P.cur = P.list[0].id; if (!saveP()) return; localStorage.removeItem(keyOf(id)); load(); tab = 'who'; show('who'); }); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.a) ACT[d.a](b); else if (d.person) enter(+d.person); else if (d.tab) show(d.tab); else if (d.themeOpen) openTheme(+d.themeOpen); else if (d.learnTheme) learn(+d.learnTheme); else if (d.game) game(d.game); else if (d.rule) openRule(d.rule);
  else if (d.practise) start(ruleSteps(rule[d.practise], 6, true), { title: 'Üben' });
  else if (d.pile) openPile(d.pile);
  else if (d.c) { V.c[d.c] = d.c === 'n' ? +d.v : d.v; show(tab, true); }
  else if (d.o) { V.o[d.o] = d.o === 'n' ? +d.v : d.v; show(tab, true); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'addp') { e.preventDefault(); const m = addPerson($('#pn').value); if (m) { $('#pmsg').textContent = m; $('#pn').focus(); } else { if (P.list.length === 1) load(); show('who'); } }
  if (e.target.id === 'renp') { e.preventDefault(); const n = $('#rn').value.replace(/\s+/g, ' ').trim(), dup = P.list.some(p => p.id !== P.cur && p.n.toLowerCase() === n.toLowerCase()); if (!n || dup) { $('#rmsg').textContent = n ? `«${n}» gibt es schon.` : 'Bitte einen Namen eingeben.'; return; } me().n = n; saveP(); show('plan', true); $('#rmsg').textContent = 'Name geändert.'; }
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
  if (t.id === 'file' && t.files[0]) { try { const o = JSON.parse(await t.files[0].text()); if (!L.valid(o)) throw 0; const n = Object.keys(o.w).length, von = typeof o.person === 'string' ? o.person : '', take = () => { const { person, ...rest } = o; S = merge(rest); save(); show('plan', true); $('#msg').textContent = `Sicherung eingelesen: ${pl(n, 'Wort', 'Wörter')}.`; };
    if (von && von.toLowerCase() !== me().n.toLowerCase()) { $('#msg').innerHTML = `<span class="err">Diese Sicherung gehört ${esc(von)}. Sie würde den Lernstand von ${esc(me().n)} ersetzen.</span> <button class="pill" id="takeit">Trotzdem einlesen</button>`; $('#takeit').onclick = take; } else take(); } catch (x) { $('#msg').textContent = 'Diese Datei ist keine gültige Sicherung. Der Lernstand wurde nicht verändert.'; } t.value = ''; }
});
if (window.visualViewport) visualViewport.addEventListener('resize', () => { $('#sess').style.bottom = Math.max(0, innerHeight - visualViewport.height) + 'px'; });   // Bildschirmtastatur
let away = Date.now();   // nach einer halben Stunde Pause wieder fragen, wer lernt
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { away = Date.now(); if (P.list.length) save(); Sound.stop(); } else if (!X && P.list.length && (lastDay !== today() || Date.now() - away > 18e5)) { lastDay = today(); show(P.list.length > 1 ? 'who' : tab); } });

(async () => {
  try {
    const [w, g, snd] = await Promise.all(['data/words.json', 'data/grammar.json', 'data/audio.json'].map(u => fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r.json(); })));
    const o = w.map(([id, pos, en, de, lv, ex, n, t]) => ({ id, pos, en, de, lv, ex, n, t })); W = o.filter(x => x.t); BASE = o.filter(x => !x.t); G = g;
    for (const x of o) byId[x.id] = x; for (const x of g) rule[x.id] = x;
    Sound.index = snd; persons(); if (P.list.length) load(); show(P.list.length === 1 ? 'home' : 'who');
  } catch (e) { $('#main').innerHTML = '<p class="load">Die Lerninhalte konnten nicht geladen werden. Bitte beim ersten Start mit dem Internet verbinden und neu öffnen.</p>'; console.error(e); return; }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  const st = () => setTimeout(() => Sound.store(sndUI), 1500); st(); addEventListener('online', st);   // Aufnahmen für offline laden
})();
