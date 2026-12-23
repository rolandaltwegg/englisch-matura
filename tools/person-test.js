// Prüft mehrere Personen: Übernahme des alten Stands, Trennung, Wechsel, Sicherung, Entfernen. Aufruf: node tools/person-test.js [Ordner für Bilder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = require('assert'), root = path.join(__dirname, '..'), out = process.argv[2] || '/tmp', L = require('../logic.js');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block', ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
  const add = async (p, n) => { await p.fill('#pn', n); await p.keyboard.press('Enter'); }, pick = (p, n) => p.locator('[data-person]').filter({ hasText: n }).click(), shot = (p, n) => p.screenshot({ path: `${out}/${n}.png` });
  const p = await open(), ids = JSON.parse(fs.readFileSync(root + '/data/words.json')).filter(w => w[7]).slice(0, 40).map(w => w[0]);
  // alter Stand aus der Zeit vor den Personen (ohne neue Felder)
  const old = L.fresh(), t = L.dayOf(new Date()); for (const i of ids) L.grade(old, 'w', i, true, t - 1); old.placed = t - 1; delete old.kp; delete old.k; delete old.kd;
  await p.addInitScript(o => { if (!localStorage.length) localStorage.setItem('englisch-matura', o); }, JSON.stringify(old));
  await p.goto(url); await p.waitForSelector('#addp'); A(/bisherige Lernstand/.test(await p.innerText('h1'))); A(await p.isHidden('#nav')); await shot(p, 'p-alt');
  await add(p, '  '); A(/Bitte/.test(await p.innerText('#pmsg'))); await add(p, 'Anna'); await add(p, 'anna'); A(/gibt es schon/.test(await p.innerText('#pmsg'))); await add(p, 'Ben'); await add(p, '<b>Zoé</b>'); A.equal(await p.locator('[data-person]').count(), 3); A.equal(await p.locator('.who b b').count(), 0); await shot(p, 'p-wahl');
  const seen = () => p.evaluate(() => [me().n, seenW().length, Object.values(S.k).length, S.set.w, S.set.exam]);
  await pick(p, 'Anna'); A.deepEqual((await seen()).slice(0, 2), ['Anna', 40]); console.log('OK alter Stand bleibt bei der ersten Person');
  await p.click('#nav [data-tab=cards]'); await p.click('[data-a=cards]'); await p.fill('.kk .type', await p.evaluate(() => X.steps[0].w.en)); await p.keyboard.press('Enter'); await p.click('[data-a=quit]'); await p.click('[data-c=z][data-v=d]');
  await p.click('.mine'); await pick(p, 'Ben'); A.deepEqual((await seen()).slice(0, 3), ['Ben', 0, 0]); A.equal(await p.evaluate(() => V.c.z), 'all'); await shot(p, 'p-home');
  await p.click('#nav [data-tab=plan]'); await p.selectOption('#ex', '2027-08-12'); await p.evaluate(() => { const r = document.querySelector('#sw'); r.value = 25; r.dispatchEvent(new Event('input', { bubbles: true })); S.w[W[99].id] = [today(), 1, today() + 1, today(), 0]; save(); });
  await p.click('.mine'); await pick(p, 'Anna'); let s = await seen(); A.equal(s[1], 40); A.equal(s[2], 1); A.equal(s[3], 12); A.equal(s[4], '2028-02-14');
  await p.reload(); await p.waitForSelector('.who'); await pick(p, 'Ben'); s = await seen(); A.deepEqual([s[1], s[3], s[4]], [1, 25, '2027-08-12']); console.log('OK Stand, Stapel und Plan getrennt, auch nach Neustart');
  // Sicherung einer anderen Person
  await p.click('.mine'); await pick(p, 'Anna'); await p.click('#nav [data-tab=plan]'); await shot(p, 'p-plan'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=export]')]); A(/Anna/.test(dl.suggestedFilename())); const f = out + '/anna.json'; await dl.saveAs(f);
  await p.click('.mine'); await pick(p, 'Ben'); await p.click('#nav [data-tab=plan]'); await p.setInputFiles('#file', f); await p.waitForSelector('#takeit'); A.equal((await seen())[1], 1, 'noch nicht ersetzt'); await shot(p, 'p-warn'); console.log('OK Warnung bei fremder Sicherung');
  await p.fill('#rn', 'Benno'); await p.click('#renp button'); A(/Hallo Benno/.test(await (await p.click('#nav [data-tab=home]'), p.innerText('.hero h1'))));
  // Entfernen löscht nur diese Person, eine neue beginnt leer
  await p.click('#nav [data-tab=plan]'); await p.click('[data-a=delp]'); await p.click('[data-a=delp]'); await p.waitForSelector('.who'); A.equal(await p.locator('[data-person]').count(), 2); await add(p, 'Cleo'); await pick(p, 'Cleo'); A.equal((await seen())[1], 0); await p.click('.mine'); await pick(p, 'Anna'); A.equal((await seen())[1], 40); console.log('OK Entfernen und neue Person');
  // Rückkehr nach einer Pause fragt nach der Person
  await p.evaluate(() => { away = Date.now() - 2e6; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('.who'); await p.reload(); await p.waitForSelector('.who'); console.log('OK Frage nach Pause');
  // Neues Gerät mit einer Person, Handy
  const q = await open({ viewport: { width: 390, height: 800 } }); await q.goto(url); await q.waitForSelector('#addp'); A(/Wer lernt mit/.test(await q.innerText('h1'))); await add(q, 'Maximilian-Alexander'); await shot(q, 'p-ph1'); await pick(q, 'Max'); await shot(q, 'p-ph2'); A(await q.evaluate(() => document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth)); await q.reload(); await q.waitForSelector('.ov'); await q.click('.me'); await q.waitForSelector('.who'); console.log('OK eine Person startet direkt');
  A.deepEqual(errs, []); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
