// Prüft Anmeldung und Personen: Übernahme alter Stände, Passwort, Trennung, Business-Wortschatz, Sicherung, Entfernen. Aufruf: node tools/person-test.js [Ordner für Bilder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = require('assert'), root = path.join(__dirname, '..'), out = process.argv[2] || '/tmp', L = require('../logic.js');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [], data = JSON.parse(fs.readFileSync(root + '/data/words.json'));
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block', ...o }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); return p; };
  const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` }), go = p => p.click('#addp .go'), msg = (p, re) => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#pmsg').textContent), re), tab = (p, t) => p.click(`#nav [data-tab=${t}]`);
  const reg = async (p, n, w, w2 = w) => { await p.fill('#pn', n); await p.fill('#pw', w); await p.fill('#pw2', w2); await go(p); }, login = async (p, n, w) => { await p.fill('#pn', n); await p.fill('#pw', w); await go(p); }, inside = p => p.waitForSelector('.ov'), off = async p => { await p.click('.mine'); await p.waitForSelector('.login'); };
  const seen = p => p.evaluate(() => [me().n, seenW().length, Object.values(S.k).length, S.set.w, S.set.exam]);
  const t = L.dayOf(new Date()), old = L.fresh(); for (const w of data.filter(w => w[7]).slice(0, 40)) L.grade(old, 'w', w[0], true, t - 1); old.placed = t - 1; delete old.kp; delete old.k; delete old.kd; delete old.set.pack;

  // 1. Stand aus der Zeit vor den Personen
  let p = await open(); await p.addInitScript(o => { if (!localStorage.length) localStorage.setItem('englisch-matura', o); }, JSON.stringify(old));
  await p.goto(url); await p.waitForSelector('#addp'); A(/bisherige Lernstand/.test(await p.innerText('h1'))); A(await p.isHidden('#nav')); await shot(p, 'p-alt');
  await reg(p, 'Anna', 'abc'); await msg(p, 'mindestens 4'); await reg(p, 'Anna', 'anna1', 'anna2'); await msg(p, 'nicht gleich'); await reg(p, 'Anna', 'anna1'); await inside(p); A.deepEqual((await seen(p)).slice(0, 2), ['Anna', 40]);
  A(!/anna1/.test(await p.evaluate(() => JSON.stringify({ ...localStorage }))), 'Passwort steht nirgends im Klartext'); console.log('OK alter Stand übernommen');
  await off(p); await p.click('[data-auth=new]'); await reg(p, 'anna', 'xxxx'); await msg(p, 'gibt es schon'); await reg(p, 'Ben', 'ben12'); await inside(p); A.equal((await seen(p))[1], 0); await shot(p, 'p-home');
  await off(p); await p.click('[data-person="1"]'); A.equal(await p.inputValue('#pn'), 'Anna'); await shot(p, 'p-login'); await p.fill('#pw', 'ben12'); await go(p); await msg(p, 'stimmt nicht'); A(await p.isHidden('#nav')); A.equal(await p.evaluate(() => { show('plan'); return tab; }), 'who', 'ohne Anmeldung nichts sichtbar');
  await login(p, 'Clara', 'x'); await msg(p, 'gibt es auf diesem'); await login(p, ' ANNA ', 'anna1'); await inside(p); console.log('OK Anmeldung und falsches Passwort');
  await tab(p, 'cards'); await p.click('[data-a=cards]'); A.equal(await p.innerText('.nm b'), 'Anna'); await p.fill('.kk .type', await p.evaluate(() => X.steps[0].w.en)); await p.keyboard.press('Enter'); await shot(p, 'p-karte'); await p.click('[data-a=quit]');

  // 2. Business-Wortschatz nur für Ben
  await off(p); await login(p, 'Ben', 'ben12'); await inside(p); A.equal(await p.evaluate(() => W.length), 3000); A(await p.evaluate(async () => !(await Sound.progress())[1] === false && (await Sound.progress())[1] === 26));
  await tab(p, 'plan'); await p.click('[data-pack=mb]'); await shot(p, 'p-plan'); const nz = data.filter(w => w[7] > 12).length; A.equal(await p.evaluate(() => W.length), 3000 + nz); A.equal(await p.evaluate(async () => (await Sound.progress())[1]), Object.keys(JSON.parse(fs.readFileSync(root + '/data/audio.json'))).length); A(await p.evaluate(() => newWords().slice(0, 12).every(w => w.t === 13)));
  await tab(p, 'words'); await shot(p, 'p-biz'); A.equal(await p.locator('[data-theme-open]').count(), 16); await p.click('[data-theme-open="15"]'); await shot(p, 'p-thema');
  await tab(p, 'home'); await p.click('[data-a=learn]'); await p.waitForSelector('.card .en'); A(await p.evaluate(() => X.steps[0].w.t === 13)); await p.click('#nx'); await p.click('[data-a=quit]');
  await p.evaluate(() => { for (const w of W.filter(w => w.t > 12).slice(0, 9)) L.grade(S, 'w', w.id, true, today() - 1); L.grade(S, 'w', W[0].id, true, today() - 1); save(); show('home'); }); A.equal(await p.evaluate(() => todo().dw.length), 10);
  await tab(p, 'plan'); await p.click('[data-pack=b]'); A.deepEqual(await p.evaluate(() => [W.length, seenW().length, todo().dw.length, themes().length]), [nz, 9, 9, 4]); await tab(p, 'samp'); A.equal(await p.locator('#sth option').count(), 5);
  await tab(p, 'plan'); await p.click('[data-pack=mb]'); A.equal(await p.evaluate(() => seenW().length), 10, 'nichts geht beim Umschalten verloren');
  await p.evaluate(() => { const r = document.querySelector('#sw'); r.value = 25; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await off(p); await login(p, 'Anna', 'anna1'); await inside(p); let s = await seen(p); A.deepEqual(s, ['Anna', 40, 1, 12, '2028-02-14']); A.equal(await p.evaluate(() => W.length), 3000); console.log('OK Business nur bei der gewählten Person');

  // 3. Neustart: kurz danach noch angemeldet, nach langer Pause nicht mehr
  await p.reload(); await inside(p); A.equal((await seen(p))[0], 'Anna'); await p.evaluate(() => { away = Date.now() - 2e6; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('.login'); await p.reload(); await p.waitForSelector('.login');
  await login(p, 'Anna', 'anna1'); await inside(p); await p.evaluate(() => { P.t = Date.now() - 2e6; saveP(); P = { cur: 1, list: [], t: 0 }; inn = false; }); await p.reload(); await p.waitForSelector('.login'); console.log('OK Abmeldung nach Pause');

  // 4. Passwort vergessen und ändern
  await p.fill('#pn', 'Anna'); await p.click('[data-auth=forgot]'); await p.fill('#pw', 'neu99'); await p.fill('#pw2', 'neu99'); await go(p); await inside(p); A.equal((await seen(p))[1], 40); await tab(p, 'plan'); await p.fill('#np', 'dritt'); await p.fill('#np2', 'dritt'); await p.click('#pwp button'); await p.waitForFunction(() => /Passwort geändert/.test(document.querySelector('#rmsg').textContent)); await off(p); await login(p, 'Anna', 'neu99'); await msg(p, 'stimmt nicht'); await login(p, 'Anna', 'dritt'); await inside(p); console.log('OK Passwort neu gesetzt und geändert');

  // 5. Sicherung einer anderen Person, Umbenennen, Entfernen
  await tab(p, 'plan'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=export]')]); A(/Anna/.test(dl.suggestedFilename())); const f = out + '/anna.json'; await dl.saveAs(f); A(!/"pw"/.test(fs.readFileSync(f, 'utf8')));
  await off(p); await login(p, 'Ben', 'ben12'); await inside(p); await tab(p, 'plan'); await p.setInputFiles('#file', f); await p.waitForSelector('#takeit'); A.equal((await seen(p))[1], 10, 'noch nicht ersetzt');
  await p.fill('#rn', 'Benno'); await p.click('#renp button'); await p.waitForFunction(() => /Name geändert/.test(document.querySelector('#rmsg').textContent)); await tab(p, 'home'); A(/Hallo Benno/.test(await p.innerText('.hero h1')));
  await tab(p, 'plan'); await p.click('[data-a=delp]'); await p.click('[data-a=delp]'); await p.waitForSelector('.login'); A.equal(await p.locator('[data-person]').count(), 1); await p.click('[data-auth=new]'); await reg(p, '<b>Cleo</b>', 'cleo1'); await inside(p); A.equal((await seen(p))[1], 0); await off(p); A.equal(await p.locator('.who b b').count(), 0); await login(p, 'Anna', 'dritt'); await inside(p); A.equal((await seen(p))[1], 40); console.log('OK Sicherung, Name, Entfernen');

  // 6. Personen aus der letzten Version (ohne Passwort), Handy
  p = await open({ viewport: { width: 390, height: 800 } }); await p.addInitScript(o => { if (!localStorage.length) { localStorage.setItem('englisch-matura-personen', '{"cur":2,"list":[{"id":1,"n":"Eva"},{"id":2,"n":"Max"}]}'); localStorage.setItem('englisch-matura', o); } }, JSON.stringify(old));
  await p.goto(url); await p.waitForSelector('.login'); await shot(p, 'p-ph1'); await go(p); await p.waitForSelector('#pw2'); A(/^Max/.test(await p.innerText('.login p'))); await p.click('[data-auth=in]'); await p.click('[data-person="1"]'); await p.waitForSelector('#pw2'); A(/Passwort festlegen/.test(await p.innerText('h1'))); await shot(p, 'p-ph2'); await p.fill('#pw', 'eva11'); await p.fill('#pw2', 'eva11'); await go(p); await inside(p); A.deepEqual((await seen(p)).slice(0, 2), ['Eva', 40]); await shot(p, 'p-ph3');
  for (const x of ['words', 'cards', 'plan']) { await tab(p, x); A(await p.evaluate(() => document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth), 'Überlauf ' + x); } await tab(p, 'home'); await p.click('.me'); await p.waitForSelector('.login'); console.log('OK Personen ohne Passwort legen eines fest');
  A.deepEqual(errs, []); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
