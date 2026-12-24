const L = require('../logic.js'), A = require('assert'), fs = require('fs'), D = f => JSON.parse(fs.readFileSync(__dirname + '/../data/' + f));
let S = L.fresh(), t = 20000;
L.grade(S, 'w', 'a', true, t); A.deepStrictEqual(S.w.a, [t, 1, t + 1, t, 0]);
L.grade(S, 'w', 'a', true, t); A.equal(S.w.a[1], 1, 'gleicher Tag zählt nur einmal');
L.grade(S, 'w', 'a', true, t + 1); L.grade(S, 'w', 'a', true, t + 2); A.equal(S.w.a[1], 2, 'zu früh richtig ändert die Stufe nicht');
L.grade(S, 'w', 'a', true, t + 4); A(L.safe(S.w.a)); A.equal(S.w.a[2], t + 11);
L.grade(S, 'w', 'a', false, t + 5); A(!L.safe(S.w.a) && L.weak(S.w.a)); A.deepStrictEqual(L.due(S, 'w', t + 6), ['a']); A.deepStrictEqual(L.due(S, 'w', t + 5), []);
L.grade(S, 'w', 'k', true, t, true); A(L.safe(S.w.k)); A.equal(S.days[t].w, 2); L.grade(S, 'w', 'b_x', true, t); A.equal(S.days[t].w, 2, 'Basiswörter zählen nicht zum Tagesziel');
S = L.fresh(); for (const d of [0, 1, 2, 4, 5]) S.days[t + d] = { q: 12 }; A.equal(L.streak(S, t + 5), 5, 'ein Ruhetag erlaubt'); A.equal(L.streak(S, t + 9), 0); S.days[t + 8] = { q: 12 }; A.equal(L.streak(S, t + 8), 1);
A.equal(L.dayOf(L.dateOf(t)), t); A.equal(L.dayOf(new Date(2027, 2, 28, 23, 59)) + 1, L.dayOf(new Date(2027, 2, 29, 0, 1)), 'Sommerzeit');
const p = L.plan(L.fresh(), 3000, 96, L.dayOf(new Date(2027, 0, 4))); A.equal(L.dateOf(p.end).toLocaleDateString('sv'), '2027-10-23'); A.equal(p.weeks, 16);
A(L.same("He's gone.", 'he has gone')); A(L.same("I don't know", 'I do not know!')); A(L.same('She’d go', 'she would go')); A(!L.same('he is gone', 'he was gone'));
A.equal(L.typed('blame', 'blamed', 'to blame'), 'form'); A.equal(L.typed('recieve', 'receive', 'to receive'), 'no'); A.equal(L.typed('Blamed ', 'blamed', 'to blame'), 'ok'); A.equal(L.typed('blamd', 'blamed', 'to blame'), 'near');
for (const [i, e, r] of [['apologise', 'to apologise', 'ok'], ['To apologize', 'to apologise', 'ok'], ['neighbor', 'neighbour', 'ok'], ['surprize', 'surprise', 'near'], ['encorage', 'to encourage', 'near'], ['elderly', 'the elderly', 'ok'], ['change my mind', 'to change your mind', 'ok'], ['remind someone of', 'to remind sb of', 'ok'], ['cliche', 'cliché', 'ok'], ['blame', 'blamed', 'near'], ['house', 'dog', 'no'], ['', 'dog', 'no'], ['to', 'to win', 'no']]) A.equal(L.card(i, e), r, i + ' / ' + e);
A(L.valid(L.fresh())); A(!L.valid({ v: 1 })); A(!L.valid({ ...L.fresh(), w: { a: '<b>' } }));
const all = D('words.json').map(([id, pos, en, de, lv, ex, n, t]) => ({ id, pos, en, de, lv, ex, n, t })), W = all.filter(w => w.t && w.t < 13), Z = all.filter(w => w.t > 12), B = all.filter(w => !w.t), G = D('grammar.json');
A.equal(W.length, 3000); for (let i = 1; i < 13; i++) A.equal(W.filter(w => w.t === i).length, 250, 'Thema ' + i); A.equal(new Set(all.map(w => w.id)).size, all.length); A.equal(G.length, 96); A.equal(G.reduce((a, g) => a + g.q.length, 0), 576);
for (const w of all) A.equal(L.card(w.en, w.en), 'ok', w.en);
for (const w of W) { A.equal(L.others(w, W, 3, true).length, 3, w.en); A.equal(L.others(w, W, 3).length, 3, w.en); } for (const w of Z) for (const p of [Z, [...W, ...Z]]) { A.equal(L.others(w, p, 3, true).length, 3, w.en); A.equal(L.others(w, p, 3).length, 3, w.en); } for (let i = 13; i < 17; i++) A(Z.filter(w => w.t === i).length > 70, 'Thema ' + i); for (const w of B) A.equal(L.others(w, B, 3).length, 3, w.en);
const snd = D('audio.json'), fs2 = require('fs'), pth = require('path');
for (const p in snd) { const f = pth.join(__dirname, '..', snd[p].f), z = fs2.statSync(f).size, v = Object.values(snd[p].n); A.equal(v.reduce((a, x) => a + x[1], 0), z, f); for (const [o, l] of v) A(l > 1500 && o + l <= z); }
for (const w of all) for (const k of ['w', 's']) A(snd[k + w.t].n[w.id], `Tonaufnahme fehlt: ${k} ${w.en} (tools/audio.py)`);
// Zusammenführen zweier Geräte
{ const c = o => JSON.parse(JSON.stringify(o)), b = L.fresh(); for (const w of W.slice(0, 5)) L.grade(b, 'w', w.id, true, 100); b.k[W[0].id] = 0; b.samples = [[100, 1, 2]];
  const x = c(b), y = c(b); L.grade(x, 'w', W[0].id, true, 101); L.grade(x, 'w', W[9].id, true, 101); x.set.w = 20; x.k[W[0].id] = 1; x.samples.push([101, 3, 4]);
  L.grade(y, 'w', W[1].id, false, 101); L.grade(y, 'w', W[0].id, false, 102); L.grade(y, 'g', G[0].id, true, 101); y.set.r = 3; y.samples.push([102, 5, 6]); y.blitz = 7;
  for (const s of [x, y, b]) { A(L.equal(L.join(b, c(b), s), s)); A(L.equal(L.join(b, s, c(b)), s)); A(L.equal(L.join(s, s, c(s)), s)); A(L.equal(L.join(null, s, c(s)), s)); }
  { const p = c(b), q = c(b); L.grade(p, 'w', W[20].id, true, 101); L.grade(q, 'w', W[21].id, true, 101); A.equal(L.join(b, p, q).days[101].q, 2, 'je ein Wort zählt zweimal'); }
  const j = L.join(b, x, y); A.equal(Object.keys(j.w).length, 6); A(j.g[G[0].id]); A.equal(j.w[W[0].id][3], 102); A.equal(j.w[W[0].id][4], 1); A.equal(j.w[W[1].id][4], 1); A.equal(j.set.w, 20); A.equal(j.set.r, 3); A.equal(j.k[W[0].id], 1); A.equal(j.blitz, 7); A.deepEqual(j.samples.map(s => s[0]), [100, 101, 102]); A.equal(j.days[101].q, 4); A.equal(j.days[100].q, 5); A(L.valid(j));
  A(L.equal(L.join(b, L.fresh(), c(b)), L.fresh()), 'Löschen kommt an'); const n = L.join(null, L.fresh(), y); A(L.equal(n, y), 'neues Gerät übernimmt den Server'); const o = L.join(null, x, L.fresh()); A(L.equal(o, x)); }
console.log('Alle Prüfungen bestanden:', W.length, 'Wörter,', Z.length, 'Business-Wörter,', G.length, 'Regeln');
