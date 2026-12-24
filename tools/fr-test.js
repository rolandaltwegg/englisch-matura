// Spielt Französisch im Browser durch: Sprachwahl, Lernen, Karten mit Akzenten und Artikeln, getrennte Stände, zweites Gerät.
// Aufruf wie person-test.js: db/local.sh <Ordner>, dann node tools/fr-test.js [Ordner für Bilder]
const { chromium } = require('playwright'), A = require('assert'), out = process.argv[2] || '/tmp', { srv, code } = require('./server.js');
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [], N = 'Ff-' + (process.pid * 7 + Date.now()).toString(36).slice(-5), PW = 'geheim-1234';
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block', ...o }), p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto(url); await p.waitForSelector('.login'); return p; };
  const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` }), synced = p => p.waitForFunction(() => inn && !me().dirty && me().rev > 0), cnt = p => p.evaluate(() => [LG, Object.keys(R.w).length, R.fr ? Object.keys(R.fr.w).length : 0]);
  const a = await open(); await a.click('[data-auth=new]'); await a.fill('#pn', N); await a.fill('#pw', PW); await a.fill('#pw2', PW); await a.fill('#code', code); await a.click('#addp .go'); await a.waitForSelector('.ov');
  await a.evaluate(() => { for (const w of W.slice(0, 3)) L.grade(S, 'w', w.id, true, today()); save(); show(); }); await shot(a, 'fr-en');
  await a.click('[data-lang=fr]'); A.deepEqual(await cnt(a), ['fr', 3, 0]); await shot(a, 'fr-home');
  // ganze Lerneinheit, jede fünfte Antwort falsch
  await a.click('.hero .go'); const seen = {};
  for (let n = 0; n < 200; n++) {
    const s = await a.evaluate(() => { const s = X && X.steps[X.i]; return s ? { k: s.k, w: s.w && { ...s.w, T: L.target(s.w) } } : null; }); if (!s) break; if (!seen[s.k]) { seen[s.k] = 1; await shot(a, 'fr-' + s.k); }
    A.equal(await a.locator('#step [lang=en]').count(), 0); const no = n % 5 === 4;
    if (s.k === 'intro') { await a.click('#nx'); continue; }
    if (s.k === 'pairs') { for (const i of await a.$$eval('.opts [data-k=en]', x => x.map(y => y.dataset.i))) { await a.click(`[data-k=en][data-i="${i}"]`); await a.click(`[data-k=de][data-i="${i}"]`); } await a.click('#nx'); continue; }
    const o = a.locator('.opts button'), t = (await o.allInnerTexts()).map(x => x.trim()), i = t.findIndex(x => (x === s.w.T) !== no); A.equal(new Set(t).size, t.length); await o.nth(i).click(); A.equal(!!await a.$('.fb.y'), !no); await a.click('#nx');
  }
  await a.click('#nx'); const c1 = await cnt(a); A.deepEqual(c1, ['fr', 3, 12]); console.log('OK Lerneinheit', Object.keys(seen).join(', '));
  // Karten und Eintippen
  const step = (en, k) => a.evaluate(([en, k]) => { if (X) quit(); const w = W.find(x => x.en === en); if (!S.w[w.id]) L.grade(S, 'w', w.id, true, today()); start([{ k, w, score: true }], { title: 'Karten', cards: true }); }, [en, k]), put = async t => { await a.fill('.type', t); await a.keyboard.press('Enter'); }, hint = () => a.innerText('#hint'), fb = async () => (await a.$('.fb.y')) ? 'y' : (await a.$('.fb.n')) ? 'n' : '';
  await step('un héritage', 'card'); await put('heritage'); A.match(await hint(), /Artikel/); await shot(a, 'fr-karte'); await a.fill('.type', 'un h'); await a.click('.keys button:has-text("é")'); A.equal(await a.inputValue('.type'), 'un hé'); A.equal(await a.evaluate(() => document.activeElement.className), 'type'); await a.keyboard.type('ritage'); await a.keyboard.press('Enter'); A.equal(await fb(), 'y');
  await step('un héritage', 'card'); await put('un heritage'); A.match(await hint(), /Akzente/); await put('un heritage'); A.equal(await fb(), 'n'); await step('une dispute', 'card'); await put('un dispute'); A.equal(await fb(), 'n'); A.match(await a.innerText('.fb'), /Geschlecht/); await shot(a, 'fr-geschlecht');
  await step('se réconcilier', 'card'); await put('réconcilier'); A.match(await hint(), /fehlt/); await put('se réconcilier'); A.equal(await fb(), 'y'); await step('élever', 'type'); await shot(a, 'fr-type'); await put('élever'); A.match(await hint(), /Form/); await put('eleve'); A.equal(await fb(), 'n'); await a.evaluate(() => quit()); console.log('OK Artikel, Akzente, Formen');
  for (const t of ['words', 'cards', 'gram', 'samp', 'plan']) { await a.click(`#nav [data-tab=${t}]`); await shot(a, 'fr-tab-' + t); A(!/Englisch|undefined|NaN/.test(await a.innerText('#main')), t); }
  A.equal(await a.evaluate(async () => { const r = await Sound.play('w:testf'); return r; }), true); console.log('OK Ansichten und Ton');
  // zweites Gerät, dann je Sprache löschen
  await synced(a); const h = await open({ viewport: { width: 390, height: 800 } }); await h.fill('#pn', N); await h.fill('#pw', PW); await h.click('#addp .go'); await h.waitForSelector('.ov'); const ca = await cnt(a); A.deepEqual((await cnt(h)).slice(1), ca.slice(1)); await h.click('[data-lang=fr]'); await shot(h, 'fr-handy'); await h.evaluate(() => { L.grade(S, 'w', W[100].id, true, today()); save(); }); await synced(h); await a.evaluate(() => Sync.sync(P.cur)); A.equal((await cnt(a))[2], ca[2] + 1);
  await a.reload(); await a.waitForSelector('.ov'); A.equal((await cnt(a))[0], 'fr'); await a.click('#nav [data-tab=plan]'); await a.click('[data-a=reset]'); await a.click('[data-a=reset]'); await synced(a); A.deepEqual(await cnt(a), ['fr', 3, 0]); await h.evaluate(() => Sync.sync(P.cur)); A.deepEqual((await cnt(h)).slice(1), [3, 0]);
  await a.evaluate(() => { L.grade(S, 'w', W[0].id, true, today()); save(); show('home'); }); await a.click('[data-lang=en]'); await a.click('#nav [data-tab=plan]'); await a.click('[data-a=reset]'); await a.click('[data-a=reset]'); await synced(a); A.deepEqual(await cnt(a), ['en', 0, 1]); console.log('OK Stände getrennt, auf beiden Geräten gleich');
  await a.click('#nav [data-tab=plan]'); await a.click('[data-a=delp]'); await a.click('[data-a=delp]'); await a.waitForSelector('.login'); A.deepEqual(errs, []); console.log('Alles bestanden'); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
