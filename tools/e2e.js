// Spielt die App im Browser durch: Einstufung, Lerneinheiten, Stichprobe, Spiele, Sicherung, Offline-Start.
const { webkit, chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = process.argv[2] || '/tmp';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const shot = n => p.screenshot({ path: `${out}/${n}.png` }), kinds = {};
  await p.addInitScript(() => localStorage.getItem('englisch-matura-personen') || localStorage.setItem('englisch-matura-personen', JSON.stringify({ cur: 1, t: Date.now(), list: [{ id: 1, n: 'Test', uid: 'x', pw: { s: 'x', h: 'x' } }] }))); await p.goto(url); await p.waitForSelector('.ov'); await shot('home0');
  const data = await p.evaluate(() => ({ W: [...W, ...BASE], G }));
  // Beantwortet den aktuellen Schritt; right=false antwortet absichtlich falsch
  async function answer(right) {
    const s = await p.evaluate(() => { const s = X && X.steps && X.steps[X.i]; return s ? { k: s.k, id: s.w && s.w.id, g: s.g && s.g.id, qi: s.qi } : null; }); if (!s) return false;
    const w = data.W.find(x => x.id === s.id), q = s.g && s.k === 'gq' && data.G.find(g => g.id === s.g).q[s.qi]; const key = s.k + (q ? ':' + q.t : ''); if (!kinds[key]) { kinds[key] = 1; await shot('k-' + key.replace(':', '-')); } else kinds[key]++;
    const tgt = w && w.ex.match(/\{(.+?)\}/)[1];
    const opt = async (sel, t) => { const el = p.locator(sel), n = await el.count(); for (let i = 0; i < n; i++) if (((await el.nth(i).innerText()).trim() === t) === right) return el.nth(i).click(); throw Error('Option fehlt ' + t); };
    if (s.k === 'intro' || s.k === 'rule') return p.click('#nx').then(() => true);
    if (s.k === 'pairs') { for (const i of await p.$$eval('.opts [data-k=en]', b => b.map(x => x.dataset.i))) { await p.click(`[data-k=en][data-i="${i}"]`); await p.click(`[data-k=de][data-i="${i}"]`); } return p.click('#nx').then(() => true); }
    if (s.k === 'gap' || (s.k === 'type' && await p.$('.opts'))) await opt('.opts button', tgt); else if (s.k === 'mean' || s.k === 'hear') await opt('.opts button', w.de);
    else if (s.k === 'type') { await p.fill('.type', right ? tgt : 'zzz'); await p.keyboard.press('Enter'); }
    else if (q.t === 'gap') await opt('.opts button', q.o[0]);
    else if (q.t === 'error') { const ok = await p.evaluate(({ q, right }) => { const at = q.s.search(new RegExp('(?<!\\w)' + q.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\w)')), n = q.s.slice(0, at).split(/\s+/).filter(Boolean).length, t = [...document.querySelectorAll('.tok')], c = q.w.split(' ').length; t[right ? n : (n > 0 ? 0 : n + c)].click(); return true; }, { q, right }); }
    else if (q.t === 'order') { const ps = right ? q.p : [...q.p].reverse(); for (const x of ps) await p.locator('#pool .chip').filter({ hasText: new RegExp('^' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first().click(); await p.click('#nx'); }
    else { await p.fill('.type', right ? q.a[0] : 'zzz'); await p.keyboard.press('Enter'); }
    const good = await p.$('.fb.y'); if (!!good !== right) throw Error(`Wertung falsch: ${key} ${JSON.stringify(q || w)}`);
    if (!kinds['fb' + key]) { kinds['fb' + key] = 1; await shot('f-' + key.replace(':', '-')); } await p.click('#nx'); return true;
  }
  const run = async f => { let n = 0; while (await answer(f(n))) if (++n > 900) throw Error('Endlosschleife'); return n; };
  await p.click('[data-a=place]'); console.log('Einstufung', await run(n => n % 5 !== 0)); await shot('place'); await p.click('#nx');
  await p.click('[data-a=learn]'); console.log('Lernen', await run(n => n % 7 !== 0)); await shot('done'); await p.click('#nx');
  const s1 = await p.evaluate(() => ({ d: S.days[today()], t: todo() })); console.log(JSON.stringify(s1)); if (s1.d.w !== 12 || s1.d.r !== 1 || s1.t.w || s1.t.r) throw Error('Tagesziel stimmt nicht');
  // Mehrere Tage simulieren: Uhr vorstellen
  for (let d = 1; d <= 9; d++) { await p.clock.setFixedTime(new Date(Date.now() + d * 864e5)); await p.evaluate(() => show('home')); await p.click('[data-a=learn]'); const n = await run(n => n % 9 !== 0); await p.click('#nx'); process.stdout.write(`Tag ${d + 1}: ${n}  `); }
  console.log(); await shot('home1'); console.log(await p.evaluate(() => [seenW().length, seenG().length, L.streak(S, today())]));
  for (const g of ['gap', 'pairs', 'type']) { await p.click('[data-tab=words]'); await p.click(`[data-game=${g}]`); await run(() => true); await p.click('#nx'); }
  await p.fill('#find', 'argument'); await shot('words'); await p.click('[data-theme-open="9"]'); await shot('theme');
  await p.click('[data-tab=gram]'); await shot('gram'); await p.click('[data-rule="6"]'); await shot('rule');
  // Karten: der Reihe nach, nur falsche, zufällig, Abbruch nach der Antwort
  const ks = () => p.evaluate(() => ({ r: Object.values(S.k).filter(x => x === 1).length, x: Object.values(S.k).filter(x => x === 0).length, d: Object.keys(S.kd).length, all: cardPool(-1).length }));
  const must = (c, t) => { if (!c) throw Error('Karten: ' + t); };
  const kart = async ok => { const en = await p.evaluate(() => X.steps[X.i] && X.steps[X.i].w.en); if (!en) return false; await p.fill('.kk .type', ok ? en : 'zzz'); await p.keyboard.press('Enter'); must(!!(await p.$('.fb.y')) === ok, 'Wertung ' + en); return true; };
  await p.click('#nav [data-tab=cards]'); await shot('cards0'); await p.click('[data-c=n][data-v="10"]'); await p.click('[data-a=cards]'); await p.click('#tip'); await shot('card');
  for (let i = 0; await kart(i % 3 !== 0); i++) { if (i < 2) await shot('card' + i); await p.click('#nx'); } let k = await ks(); must(k.r === 6 && k.x === 4 && k.d === 10, JSON.stringify(k)); await shot('cardsdone');
  await p.click('#again'); must(await p.evaluate(() => X.steps.length) === 4, 'nochmals'); await kart(true); await p.click('[data-a=quit]'); k = await ks(); must(k.r === 7 && k.x === 3 && k.d === 10, 'Abbruch ' + JSON.stringify(k)); await shot('cards');
  const seq = await p.evaluate(() => deck().slice(0, 3).map(w => w.id)); must(await p.evaluate(s => !s.some(i => S.kd[i]), seq), 'Fortsetzung');
  await p.click('[data-c=m][data-v=bad]'); await p.click('[data-a=cards]'); must(await p.evaluate(() => X.steps.length) === 3, 'Stapel falsch'); await p.click('#dk'); await p.click('#nx'); await p.fill('.kk .type', 'something else'); await p.keyboard.press('Enter'); await p.click('#ovr'); await shot('cardovr'); await p.click('#nx'); await kart(true); await p.click('#nx'); await p.click('#nx'); k = await ks(); must(k.r === 9 && k.x === 1, 'falsch ' + JSON.stringify(k));
  await p.click('[data-pile=x]'); await shot('pile'); await p.click('#main [data-tab=cards]'); await p.click('[data-c=m][data-v=seq]'); await p.click('[data-c=n][data-v="0"]'); await p.click('[data-a=cards]'); while (await kart(true)) await p.click('#nx'); await p.click('#nx'); k = await ks(); must(k.d === k.all && k.r + k.x === k.all, 'Durchgang ' + JSON.stringify(k)); must(/Neuer Durchgang/.test(await p.innerText('#main')), 'Neuer Durchgang');
  for (const [z, n] of [['d', 1], ['w', 7], ['m', 30]]) {
    await p.click(`[data-c=z][data-v=${z}]`); const [got, want] = await p.evaluate(([z, n]) => [cardPool().map(w => w.id), [...W, ...BASE].filter(w => { const e = S.w[w.id]; if (!e) return false; const d = today() - e[0]; return z === 'd' ? d === 1 : d < n; }).map(w => w.id)], [z, n]);
    must(got.length === want.length && got.length > 0, 'Zeitraum ' + z + ' ' + got.length); await shot('zeit-' + z); await p.click('[data-a=cards]'); await kart(true); await p.click('[data-a=quit]');
    must(await p.evaluate(z => Object.keys(S.kp[z]).length === 1 && deck().length === cardPool().length - 1, z), 'Durchgang ' + z); console.log('Zeitraum', z, got.length);
  }
  await p.click('[data-c=z][data-v=all]'); must((await ks()).d === k.all, 'Gesamtdurchgang unverändert');
  await p.click('[data-c=m][data-v=rnd]'); await p.click('[data-c=n][data-v="10"]'); await p.click('[data-a=cards]'); await kart(true); await p.click('[data-a=quit]'); console.log('Karten OK', JSON.stringify(await ks()));
  await p.click('[data-tab=samp]'); await shot('samp'); await p.click('[data-a=sample]'); console.log('Stichprobe', await run(n => n % 4 !== 1)); await shot('sampdone'); await p.click('#nx');
  await p.click('[data-tab=plan]'); await p.selectOption('#ex', '2027-08-12'); await shot('plan');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=export]')]); const f = out + '/sicherung.json'; await dl.saveAs(f);
  const before = await p.evaluate(() => JSON.stringify(S)); await p.click('[data-a=reset]'); await p.click('[data-a=reset]'); if (await p.evaluate(() => seenW().length)) throw Error('Reset');
  await p.click('[data-tab=plan]'); await p.setInputFiles('#file', f); await p.waitForFunction(() => /eingelesen/.test(document.querySelector('#msg').textContent)); if (await p.evaluate(() => JSON.stringify(S)) !== before) throw Error('Sicherung weicht ab');
  fs.writeFileSync(out + '/bad.json', '{"x":1}'); await p.setInputFiles('#file', out + '/bad.json'); await p.waitForFunction(() => /keine gültige/.test(document.querySelector('#msg').textContent));
  await p.click('[data-tab=words]'); await p.click('[data-game=blitz]'); await shot('blitz'); await p.click('[data-a=quit]');
  // alle 576 Grammatikaufgaben richtig beantworten
  await p.evaluate(() => { const st = G.flatMap(g => g.q.map((_, qi) => ({ k: 'gq', g, qi }))); start(st, { title: 'Test' }); }); console.log('Grammatikaufgaben', await run(() => true)); await p.click('#nx');
  await p.waitForFunction(() => navigator.serviceWorker.controller); await p.waitForTimeout(500); await c.setOffline(true); srv.closeAllConnections(); await new Promise(r => srv.close(r)); await p.reload(); await p.waitForSelector('.ov'); console.log('Offline-Start OK', await p.evaluate(() => seenW().length));
  await p.emulateMedia({ colorScheme: 'dark' }); await p.setViewportSize({ width: 820, height: 1180 }); await shot('dark'); await p.setViewportSize({ width: 390, height: 800 }); for (const t of ['home', 'words', 'cards', 'gram', 'samp', 'plan']) { await p.click(`#nav [data-tab=${t}]`); const o = await p.evaluate(() => document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth); if (o > 0) errs.push('Überlauf ' + t + ' ' + o); }
  console.log(kinds); console.log(errs.length ? errs : 'Keine Browserfehler'); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
