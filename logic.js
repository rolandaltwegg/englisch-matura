// Reine Lernlogik ohne Oberfläche (wird auch von tools/test.js geprüft).
const L = (() => {
  const INT = [1, 3, 7, 16, 35, 60];      // Tage bis zur nächsten Wiederholung
  const SAFE = 3;                          // «sitzt» = an 3 verschiedenen Tagen richtig
  const dayOf = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const dateOf = n => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
  const fresh = () => ({ v: 1, set: { w: 12, r: 1, d: 6, exam: '2028-02-14', sound: true, pack: 'm' }, w: {}, g: {}, days: {}, theme: 1, late: { w: [], g: [] }, base: false, placed: 0, samples: [], blitz: 0, qi: {}, k: {}, kd: {}, kp: {} });
  // Eintrag: [erster Tag, Stufe, fällig, zuletzt, Fehler]
  function grade(S, kind, id, ok, today, known) {
    if (!S[kind]) S[kind] = {}; let e = S[kind][id]; const isNew = !e;   // kind: w Wort, g Regel, vb Verbform «venir|sub»
    if (isNew) e = S[kind][id] = [today, 0, today, -1, 0];
    const due = e[2] <= today && e[3] !== today;
    if (ok) {
      if (known && isNew) { e[1] = SAFE; e[2] = today + INT[3]; }
      else if (isNew || due) { e[1] = Math.min(6, e[1] + 1); e[2] = today + INT[e[1] - 1]; }
    } else { e[1] = Math.max(0, e[1] - 2); e[2] = today + 1; e[4]++; }
    e[3] = today;
    const t = S.days[today] = S.days[today] || { w: 0, r: 0, rep: 0, q: 0, ok: 0 };
    t.q++; if (ok) t.ok++;
    if (isNew && kind !== 'vb') { if (!String(id).startsWith('b_')) kind === 'w' ? t.w++ : t.r++; } else t.rep++;
    return isNew;
  }
  const safe = e => !!e && e[1] >= SAFE;
  const weak = e => !!e && e[4] > 0 && e[1] < SAFE;
  const due = (S, kind, today) => Object.keys(S[kind] || {}).filter(i => S[kind][i][2] <= today && S[kind][i][3] !== today).sort((a, b) => S[kind][a][2] - S[kind][b][2]);
  const learned = d => !!d && d.q >= 10;
  function streak(S, today) {
    const gap = 8 - S.set.d; let n = 0, last = null;
    for (const k of Object.keys(S.days).map(Number).filter(k => k <= today && learned(S.days[k])).sort((a, b) => b - a)) {
      if ((last === null ? today - k : last - k) > gap) break; n++; last = k;
    }
    return n;
  }
  function plan(S, nw, ng, today) {   // nw, ng = noch nie abgefragte Wörter und Regeln
    const { w, r, d, exam } = S.set, days = Math.max(Math.ceil(nw / w), Math.ceil(ng / r));
    const end = today + Math.ceil(days * 7 / d), [y, m, t] = exam.split('-').map(Number), ex = dayOf(new Date(y, m - 1, t));
    const avail = Math.floor((ex - 28 - today) * d / 7);
    return { end, ex, weeks: Math.floor((ex - end) / 7), needW: avail > 0 ? Math.ceil(nw / avail) : null, needR: avail > 0 ? Math.ceil(ng / avail) : null };
  }
  const tidy = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/[’‘`´]/g, "'").replace(/[.,!?;:"“”«»…]/g, ' ').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim();
  const open = s => ' ' + tidy(s).replace(/\bcan't\b|\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/\bshan't\b/g, 'shall not').replace(/n't\b/g, ' not').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/\bi'm\b/g, 'i am').replace(/\blet's\b/g, 'let us') + ' ';
  function same(a, b) {               // vergleicht Sätze, Kurzformen gelten als gleich
    const A = open(a), B = open(b); if (A === B) return true;
    const v = s => ["'s", " is", " has"].flatMap(x => ["'d", " had", " would"].map(y => s.replace(/'s\b/g, x).replace(/'d\b/g, y)));
    return v(A).some(x => v(B).includes(x));
  }
  function dist(a, b) {
    const p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { let o = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, o + (a[i - 1] !== b[j - 1])); o = t; } }
    return p[b.length];
  }
  // Französisch: Artikel gehören zum Nomen, Akzente zählen, «s'» = «se»
  const bare = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ART = /^(une|un|les|le|la|des|l'(?=\S))\s*/;
  const parts = s => { const g = /\((m|f)\)/.exec(s), t = tidy(s.replace(/\([^)]*\)/g, '')), a = ART.exec(t); return { t: t.replace(ART, '').replace(/^s'/, 'se '), a: a ? a[1] : '', g: g ? g[1] : a ? { un: 'm', le: 'm', une: 'f', la: 'f' }[a[1]] || '' : '' }; };
  function carte(input, fr, noun) {   // 'ok' | 'acc' Akzent | 'art' Artikel fehlt | 'gen' falsches Geschlecht | 'part' unvollständig | 'near' | 'no'
    const x = noun ? parts(input) : { ...parts('x ' + input), t: tidy(input).replace(/^s'/, 'se ') }, y = noun ? parts(fr) : { t: tidy(fr).replace(/^s'/, 'se '), g: '' }, a = x.t, b = y.t;
    if (!a) return 'no';
    if (bare(a) === bare(b)) return noun && !x.a ? 'art' : noun && x.g && y.g && x.g !== y.g ? 'gen' : a === b ? 'ok' : 'acc';
    if (a.length > 2 && (bare(b).startsWith(bare(a) + ' ') || bare(b).endsWith(' ' + bare(a)))) return 'part';
    return b.length > 3 && dist(a, b) <= (b.length > 9 ? 2 : 1) ? 'near' : 'no';
  }
  function saisi(input, target, base) {   // wie typed, für Französisch
    const a = tidy(input), t = tidy(target), b = parts(base).t; if (a === t) return 'ok'; if (!a) return 'no'; if (bare(a) === bare(t)) return 'acc';
    if (a === b || a === b.replace(/^se /, '') || a.replace(/^s'/, 'se ') === b) return 'form'; return t.length > 4 && dist(a, t) <= (t.length > 9 ? 2 : 1) ? 'near' : 'no';
  }
  function typed(input, target, base) {  // 'ok' | 'form' (richtiges Wort, falsche Form) | 'near' | 'no'
    const a = tidy(input), t = tidy(target), b = tidy(base).replace(/^to /, '');
    if (same(a, t)) return 'ok'; if (!a) return 'no'; if (a === b || a === 'to ' + b) return 'form';
    return t.length > 4 && dist(a, t) <= (t.length > 9 ? 2 : 1) ? 'near' : 'no';
  }
  // Karten: ganzer englischer Eintrag. «to» und Artikel sind freigestellt, amerikanische Schreibung zählt auch.
  const NOIZE = 'noi|rai|compromi|surpri|brui|revi|supervi|promi|enterpri|adverti|crui|upri|conci|disgui|likewi|practi|advi|exerci|preci|ri|wi';
  const canon = s => tidy(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(someone|somebody)\b/g, 'sb').replace(/\bsomething\b/g, 'sth').replace(/\b(one's|my|his|her|their|our)\b/g, 'your').replace(/\b(your|my|him|her)self\b|\bthemselves\b/g, 'oneself')
    .replace(new RegExp(`\\b(?!(?:${NOIZE})s)(\\w+)is(e|ed|es|ing|er|ers|ation|ations)\\b`, 'g'), '$1iz$2').replace(/yse(d|s)?\b/g, 'yze$1').replace(/\b(?!dev|downp)(\w{3,})our(s|ed|ing|hood|able|ite|y)?\b/g, '$1or$2').replace(/\b(cent|met|theat|lit)re\b/g, '$1er').replace(/^(to|the|an?) /, '');
  function card(input, en) { const a = canon(input), b = canon(en); return !a ? 'no' : a === b ? 'ok' : b.length > 3 && dist(a, b) <= (b.length > 9 ? 2 : 1) ? 'near' : 'no'; }
  const mean = s => s.toLowerCase().replace(/\([^)]*\)/g, '').split(',').map(x => x.trim()).filter(Boolean);
  const clash = (a, b) => { const y = mean(b.de); return tidy(a.en) === tidy(b.en) || mean(a.de).some(x => y.includes(x)); };
  const target = w => w.ex.match(/\{(.+?)\}/)[1];
  const forme = w => { const t = tidy(target(w)), f = t.split(' ')[0], vowel = /^[aeiouhy]/.test(bare(f)) ? 'v' : 'c'; return vowel + (w.pos === 'n' ? parts(w.en).g : '') + (/(er|ir|re)$/.test(f) && w.pos === 'v' ? 'inf' : /(é|i|u|t|s)(e?s?)$/.test(f) && w.pos === 'v' ? 'pp' : /s$/.test(f) ? 's' : ''); };
  const shape = s => { const f = s.trim().split(' ')[0].toLowerCase(); return /ing$/.test(f) ? 'ing' : /ed$/.test(f) ? 'ed' : /[^s]s$/.test(f) ? 's' : ''; };
  const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function others(w, all, n, byForm) {   // Ablenker: gleiche Wortart, keine überlappende Bedeutung
    const sh = x => w.l === 'fr' ? forme(x) : shape(target(x)), T = sh(w), long = w.en.split(' ').length > 2, out = [];
    const pool = shuffle(all.filter(x => x.id !== w.id)).map(x => [(x.pos === w.pos ? 0 : 20) + (byForm && sh(x) !== T ? 4 : 0) + (Math.abs(x.lv - w.lv)) + ((x.en.split(' ').length > 2) !== long ? 2 : 0), x]).sort((a, b) => a[0] - b[0]);
    for (const [, x] of pool) {
      if (clash(x, w) || out.some(o => clash(o, x)) || (byForm && [w, ...out].some(o => tidy(target(o)) === tidy(target(x))))) continue;
      out.push(x); if (out.length === n) break;
    }
    return out;
  }
  // Verbform: Pronomen darf mitgetippt werden, bei être zählt jede passende Angleichung
  function verbe(input, form, i) {
    const n = s => tidy(s).replace(/^(que |qu')/, '').replace(/^(je |j'|tu |ils? |elles? |on |nous |vous )/, '').replace(/ssaie/, 'ssaye'), a = n(input), b = n(form), m = /^((?:suis|es|est|sommes|êtes|sont) .+?)s?$/.exec(form);
    const ok = m ? (i === 4 ? ['', 'e', 's', 'es'] : i > 2 ? ['s', 'es'] : ['', 'e']).map(x => n(m[1] + (/s$/.test(m[1]) && x[0] === 's' ? '' : x))) : [b];
    return !a ? 'no' : ok.includes(a) ? 'ok' : ok.some(x => bare(x) === bare(a)) ? 'acc' : 'no';
  }
  function valid(o) {
    return !!o && o.v === 1 && o.set && typeof o.set.exam === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.set.exam) && ['w', 'r', 'd'].every(k => Number.isFinite(o.set[k]) && o.set[k] > 0) &&
      ['w', 'g', ...(o.vb ? ['vb'] : [])].every(k => o[k] && typeof o[k] === 'object' && Object.values(o[k]).every(e => Array.isArray(e) && e.length === 5 && e.every(Number.isFinite))) && !!o.days && typeof o.days === 'object' && (!o.fr || valid(o.fr));
  }
  // Zwei Geräte, ein Lernstand: b = letzter gemeinsamer Stand, m = dieses Gerät, t = Server. Was nur eine Seite geändert hat, gilt; Zähler werden zusammengezählt.
  const equal = (a, b) => { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && equal(a[x], b[x])); };
  function join(b0, m, t) {
    const b = b0 || fresh(), pick = (x, y, z, f) => equal(y, x) ? z : equal(z, x) ? y : f(x, y, z);   // auch gleiche Werte können zwei verschiedene Änderungen sein (je ein Wort gelernt)
    const both = (x, y, z, f) => { const o = {}; x = x || {}; y = y || {}; z = z || {}; for (const k of new Set([...Object.keys(z), ...Object.keys(y)])) { const v = pick(x[k], y[k], z[k], (p, q, r) => q === undefined ? r : r === undefined ? q : f(p, q, r)); if (v !== undefined) o[k] = v; } return o; };
    const mine = (x, y, z) => b0 ? y : z;                       // beide geändert: dieses Gerät gilt, beim allerersten Abgleich der Server
    const entry = (x, y, z) => { if (!b0 && equal(y, z)) return y; const e = y[3] > z[3] || (y[3] === z[3] && y[1] <= z[1]) ? y : z; return [Math.min(y[0], z[0]), e[1], e[2], Math.max(y[3], z[3]), Math.max(0, y[4] + z[4] - (x ? x[4] : 0))]; };
    const day = (x, y, z) => { if (!b0 && equal(y, z)) return y; const o = {}; for (const k of ['w', 'r', 'rep', 'q', 'ok']) o[k] = Math.max(0, ((y && y[k]) || 0) + ((z && z[k]) || 0) - ((x && x[k]) || 0)); return o; };
    const key = s => JSON.stringify(s), minus = (a, c) => { c = c.map(key); return a.filter(s => { const i = c.indexOf(key(s)); if (i < 0) return true; c.splice(i, 1); return false; }); };
    const B = b.samples || [], M = m.samples || [], T = t.samples || [], o = { ...t, ...both(b, m, t, mine) };
    o.set = both(b.set, m.set, t.set, mine); o.w = both(b.w, m.w, t.w, entry); o.g = both(b.g, m.g, t.g, entry); if (m.vb || t.vb) o.vb = both(b.vb, m.vb, t.vb, entry); o.days = both(b.days, m.days, t.days, day);
    for (const k of ['k', 'kd', 'qi', 'late']) o[k] = both(b[k], m[k], t[k], mine);
    o.kp = {}; for (const z of new Set([...Object.keys(t.kp || {}), ...Object.keys(m.kp || {})])) o.kp[z] = both((b.kp || {})[z], (m.kp || {})[z], (t.kp || {})[z], mine);
    o.blitz = pick(b.blitz, m.blitz, t.blitz, (x, y, z) => Math.max(y, z)); o.placed = pick(b.placed, m.placed, t.placed, (x, y, z) => Math.max(y, z));
    if (m.fr || t.fr) o.fr = m.fr && t.fr ? join(b0 ? b.fr || fresh() : null, m.fr, t.fr) : m.fr || t.fr;   // Französisch: eigener Lernstand im selben Konto
    if (t.dv || m.dv) o.dv = { ...t.dv }; for (const k in m.dv || {}) o.dv[k] = Math.max(o.dv[k] || 0, m.dv[k]);   // welche Sendung welches Geräts enthalten ist
    o.samples = [...minus(T, minus(B, M)), ...minus(minus(M, B), minus(T, B))].sort((x, y) => x[0] - y[0]).slice(-50);
    return o;
  }
  return { join, equal, INT, SAFE, dayOf, dateOf, fresh, grade, safe, weak, due, learned, streak, plan, tidy, same, typed, card, verbe, bare, carte, saisi, parts, target, shape, shuffle, others, clash, valid };
})();
if (typeof module !== 'undefined') module.exports = L;
