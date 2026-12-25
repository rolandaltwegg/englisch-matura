// Prüft «Nur Verben»: Schalter nur beim freigegebenen Konto, beide Sprachen, übriger Stand ruht, zweites Gerät. Aufruf wie person-test.js
const { chromium } = require('playwright'), A = require('assert'), out = process.argv[2] || '/tmp', { srv, code } = require('./server.js');
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [], N = 'Vb-' + (process.pid * 7 + Date.now()).toString(36).slice(-5), PW = 'geheim-1234';
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block', ...o }), p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto(url); await p.waitForSelector('.login'); return p; };
  const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` }), free = p => p.evaluate(() => { NV.push(me().uid); usePack(); show('home'); }), synced = p => p.waitForFunction(() => inn && !me().dirty && me().rev > 0);
  const a = await open(); await a.click('[data-auth=new]'); await a.fill('#pn', N); await a.fill('#pw', PW); await a.fill('#pw2', PW); await a.fill('#code', code); await a.click('#addp .go'); await a.waitForSelector('.ov');

  // anderes Konto: kein Schalter, auch ein Eintrag im Stand wirkt nicht
  A.equal(await a.locator('[data-nv]').count(), 0); await a.evaluate(() => { R.set.nv = true; usePack(); show('home'); }); A.equal(await a.evaluate(() => W.length), 3000); A.equal(await a.locator('[data-nv]').count(), 0); await a.evaluate(() => { delete R.set.nv; });
  console.log('OK nur für das freigegebene Konto');

  // Stand mit Nomen, Verben und Regeln, alles fällig
  await free(a); const due = () => { for (const l of ['fr', 'en']) { setLang(l); setState(R); const t = today(), n = W.filter(w => !w.verb).slice(0, 6), v = W.filter(w => w.verb).slice(0, 4); for (const w of [...n, ...v]) { L.grade(S, 'w', w.id, true, t - 5); } L.grade(S, 'g', G[0].id, true, t - 5); } save(); show('home'); };
  await a.evaluate(due); A.deepEqual(await a.evaluate(() => [todo().dw.length, todo().dg.length]), [10, 1]);
  for (const l of ['en', 'fr']) {
    if (l === 'fr') await a.click('[data-lang=fr]'); const all = await a.evaluate(() => JSON.stringify([S.w, S.g]));
    if (l === 'en') { A.equal(await a.locator('[data-nv="1"]').getAttribute('aria-pressed'), 'false'); await a.click('[data-nv="1"]'); }
    A.equal(await a.locator('[data-nv="1"]').getAttribute('aria-pressed'), 'true'); await shot(a, 'nv-home-' + l);
    const r = await a.evaluate(() => ({ n: W.length, v: W.every(w => w.verb), t: themes().length, dw: todo().dw.length, dg: todo().dg.length, r: todo().r, cards: cardPool(-1, 'all').length, bad: W.filter(w => LG === 'en' && !/^to /.test(w.en)).length })); console.log(l, r);
    A(r.n > 900 && r.v && !r.bad && r.t === 12); A.deepEqual([r.dw, r.dg, r.r, r.cards], [4, 0, 0, 4]); A.equal(await a.evaluate(() => JSON.stringify([S.w, S.g])), all, 'übriger Stand unverändert');
    A.match(await a.innerText('.hero'), /neue Verben/); A.doesNotMatch(await a.innerText('.hero'), /Regel/); A.equal(await a.locator('.ring').count(), 1);
    for (const t of ['words', 'cards', 'gram', 'samp', 'plan']) { await a.click(`#nav [data-tab=${t}]`); await shot(a, `nv-${t}-${l}`); if (t === 'samp') A(!await a.locator('[data-o=what]').first().isVisible()); if (t === 'plan') A.equal(await a.locator('#sr').count(), 0); }
    // ganze Lerneinheit: nur Verben
    await a.click('#nav [data-tab=home]'); await a.click('.hero .go'); let n = 0;
    A(await a.evaluate(() => X.steps.every(s => (s.w ? s.w.verb : s.k === 'pairs' ? s.ws.every(w => w.verb) : s.k === 'verb'))));
    for (; n < 150; n++) {
      const s = await a.evaluate(() => { const s = X && X.steps[X.i]; return s ? { k: s.k, T: s.w && L.target(s.w), de: s.w && s.w.de } : null; }); if (!s) break;
      if (s.k === 'intro') { await a.click('#nx'); continue; }
      if (s.k === 'pairs') { for (const i of await a.$$eval('.opts [data-k=en]', x => x.map(y => y.dataset.i))) { await a.click(`[data-k=en][data-i="${i}"]`); await a.click(`[data-k=de][data-i="${i}"]`); } await a.click('#nx'); continue; }
      const t = (await a.locator('.opts button').allInnerTexts()).map(x => x.trim()); await a.locator('.opts button').nth(t.findIndex(x => x === (s.k === 'gap' ? s.T : s.de))).click(); A(await a.$('.fb.y')); await a.click('#nx');
    }
    A(n > 20); await a.click('#nx'); A.match(await a.innerText('.hero'), /Tagesziel erreicht/); await a.click('.hero .go'); A(await a.evaluate(() => X.steps.length > 5 && X.steps.every(s => (s.ws || [s.w]).every(w => w.verb)))); await a.click('[data-a=quit]');
    for (const g of ['gap', 'mean']) { await a.evaluate(g => start(L.shuffle(seenW()).slice(0, 3).map(w => ({ k: g, w })), {}), g); await a.click('[data-a=quit]'); }
  }
  await a.click('.lang [data-a=verbs]'); A.equal(await a.evaluate(() => X.steps[0].k), 'verb'); await a.click('[data-a=quit]'); console.log('OK Lerneinheiten in beiden Sprachen, Verbformen');

  // zweites Gerät, dann zurück auf «Alles»
  await synced(a); const h = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }); await h.fill('#pn', N); await h.fill('#pw', PW); await h.click('#addp .go'); await h.waitForSelector('.ov'); await free(h); A(await h.evaluate(() => nv() && W.every(w => w.verb))); await shot(h, 'nv-handy');
  A(await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await a.click('[data-nv=""]'); A.deepEqual(await a.evaluate(() => [W.length, todo().dw.length, todo().dg.length]), [3000, 6, 1]); await a.click('[data-lang=en]'); A.deepEqual(await a.evaluate(() => [W.length, todo().dw.length, todo().dg.length]), [3000, 6, 1]);
  await synced(a); await h.evaluate(() => Sync.sync(P.cur)); await h.waitForFunction(() => W.length === 3000); console.log('OK zweites Gerät, zurück auf Alles: ruhende Wörter und Regeln sind wieder da');
  A.deepEqual(errs, []); console.log('Alles bestanden'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
