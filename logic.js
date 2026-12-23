// Reine Lernlogik ohne Oberfläche (wird auch von tools/test.js geprüft).
const L = (() => {
  const INT = [1, 3, 7, 16, 35, 60];      // Tage bis zur nächsten Wiederholung
  const SAFE = 3;                          // «sitzt» = an 3 verschiedenen Tagen richtig
  const dayOf = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const dateOf = n => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
  const fresh = () => ({ v: 1, set: { w: 12, r: 1, d: 6, exam: '2028-02-14', sound: true, pack: 'm' }, w: {}, g: {}, days: {}, theme: 1, late: { w: [], g: [] }, base: false, placed: 0, samples: [], blitz: 0, qi: {}, k: {}, kd: {}, kp: {} });
  // Eintrag: [erster Tag, Stufe, fällig, zuletzt, Fehler]
  function grade(S, kind, id, ok, today, known) {
    let e = S[kind][id]; const isNew = !e;
    if (isNew) e = S[kind][id] = [today, 0, today, -1, 0];
    const due = e[2] <= today && e[3] !== today;
    if (ok) {
      if (known && isNew) { e[1] = SAFE; e[2] = today + INT[3]; }
      else if (isNew || due) { e[1] = Math.min(6, e[1] + 1); e[2] = today + INT[e[1] - 1]; }
    } else { e[1] = Math.max(0, e[1] - 2); e[2] = today + 1; e[4]++; }
    e[3] = today;
    const t = S.days[today] = S.days[today] || { w: 0, r: 0, rep: 0, q: 0, ok: 0 };
    t.q++; if (ok) t.ok++;
    if (isNew) { if (!String(id).startsWith('b_')) kind === 'w' ? t.w++ : t.r++; } else t.rep++;
    return isNew;
  }
  const safe = e => !!e && e[1] >= SAFE;
  const weak = e => !!e && e[4] > 0 && e[1] < SAFE;
  const due = (S, kind, today) => Object.keys(S[kind]).filter(i => S[kind][i][2] <= today && S[kind][i][3] !== today).sort((a, b) => S[kind][a][2] - S[kind][b][2]);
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
  const tidy = s => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.,!?;:"“”«»…]/g, ' ').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim();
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
  const shape = s => { const f = s.trim().split(' ')[0].toLowerCase(); return /ing$/.test(f) ? 'ing' : /ed$/.test(f) ? 'ed' : /[^s]s$/.test(f) ? 's' : ''; };
  const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function others(w, all, n, byForm) {   // Ablenker: gleiche Wortart, keine überlappende Bedeutung
    const T = shape(target(w)), long = w.en.split(' ').length > 2, out = [];
    const pool = shuffle(all.filter(x => x.id !== w.id)).map(x => [(x.pos === w.pos ? 0 : 20) + (byForm && shape(target(x)) !== T ? 4 : 0) + (Math.abs(x.lv - w.lv)) + ((x.en.split(' ').length > 2) !== long ? 2 : 0), x]).sort((a, b) => a[0] - b[0]);
    for (const [, x] of pool) {
      if (clash(x, w) || out.some(o => clash(o, x)) || (byForm && [w, ...out].some(o => tidy(target(o)) === tidy(target(x))))) continue;
      out.push(x); if (out.length === n) break;
    }
    return out;
  }
  function valid(o) {
    return !!o && o.v === 1 && o.set && typeof o.set.exam === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.set.exam) && ['w', 'r', 'd'].every(k => Number.isFinite(o.set[k]) && o.set[k] > 0) &&
      ['w', 'g'].every(k => o[k] && typeof o[k] === 'object' && Object.values(o[k]).every(e => Array.isArray(e) && e.length === 5 && e.every(Number.isFinite))) && !!o.days && typeof o.days === 'object';
  }
  return { INT, SAFE, dayOf, dateOf, fresh, grade, safe, weak, due, learned, streak, plan, tidy, same, typed, card, target, shape, shuffle, others, clash, valid };
})();
if (typeof module !== 'undefined') module.exports = L;
