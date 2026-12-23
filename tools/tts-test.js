// Prüft das Vorlesen gegen eine nachgebildete, launische iPad-Sprachausgabe.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = require('assert'), root = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const fake = o => {
  window.heard = []; let cur = null, tc = -1e9, t0 = performance.now();
  const V = [{ name: 'Siri', lang: 'en-GB', voiceURI: 's', localService: true }, { name: 'Daniel', lang: 'en-GB', voiceURI: 'd', localService: true }, { name: 'Samantha', lang: 'en-US', voiceURI: 'u', localService: true }, { name: 'Anna', lang: 'de-DE', voiceURI: 'a', localService: true }];
  const tts = { paused: !!o.paused, pending: false, get speaking() { return !!cur; }, getVoices: () => performance.now() - t0 < (o.late || 0) ? [] : V, resume() { this.paused = false; }, addEventListener() {},
    cancel() { const c = cur; cur = null; tc = performance.now(); if (c) setTimeout(() => c.onerror && c.onerror({ error: 'interrupted' }), 5); },
    speak(u) { if (performance.now() - tc < 100 || this.paused || o.dead) return; if (u.voice && (o.silent || []).includes(u.voice.voiceURI)) { cur = u; return; } cur = u; setTimeout(() => { if (cur !== u) return; u.onstart && u.onstart(); window.heard.push([u.text, u.voice ? u.voice.name : null]); setTimeout(() => { if (cur === u) { cur = null; u.onend && u.onend(); } }, 300); }, 40); } };
  Object.defineProperty(window, 'speechSynthesis', { value: tts }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
};
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  const run = async (name, opt, fn) => { const c = await b.newContext({ serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => { console.error(e); process.exit(1); }); await p.addInitScript(fake, opt); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForSelector('.ov'); await fn(p); console.log('OK', name); await c.close(); };
  const talk = (p, ...w) => p.evaluate(async w => { for (const x of w) { say(x); await new Promise(r => setTimeout(r, 60)); } }, w), heard = p => p.evaluate(() => heard);
  await Promise.all([
    run('einzelnes Wort, gute Stimme', {}, async p => { await talk(p, 'to blame'); await p.waitForTimeout(500); A.deepStrictEqual(await heard(p), [['to blame', 'Daniel']]); }),
    run('schnell hintereinander: das letzte Wort kommt', {}, async p => { await talk(p, 'one', 'two', 'three'); await p.waitForTimeout(900); A.equal((await heard(p)).at(-1)[0], 'three'); }),
    run('zehnmal schnell tippen', {}, async p => { await talk(p, ...Array(10).fill('again')); await p.waitForTimeout(900); A((await heard(p)).length >= 1); await talk(p, 'last'); await p.waitForTimeout(700); A.equal((await heard(p)).at(-1)[0], 'last'); }),
    run('stumme Stimme wird ersetzt', { silent: ['d'] }, async p => { await talk(p, 'word'); await p.waitForTimeout(6500); A.equal((await heard(p)).length, 1); A.notEqual((await heard(p))[0][1], 'Daniel'); await talk(p, 'next'); await p.waitForTimeout(500); A.equal((await heard(p)).at(-1)[0], 'next'); }),
    run('Stimmen kommen verspätet, Knopf ist trotzdem da', { late: 1200 }, async p => { await p.click('[data-tab=words]'); await p.fill('#find', 'argument'); await p.locator('[data-say]').first().click(); await p.waitForTimeout(700); A.equal((await heard(p)).length, 1); }),
    run('angehaltene Ausgabe läuft weiter', { paused: true }, async p => { await talk(p, 'word'); await p.waitForTimeout(500); A.equal((await heard(p)).length, 1); }),
    run('gar kein Ton: Hinweis erscheint', { dead: true }, async p => { await p.click('[data-tab=plan]'); await p.click('[data-a=tone]'); await p.waitForFunction(() => /startet nicht/.test(document.querySelector('#tone').textContent), null, { timeout: 9000 }); })
  ]);
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
