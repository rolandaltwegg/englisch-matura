// Testserver: liefert die App aus und leitet /rest/v1/rpc/* wie Supabase als Rolle anon an ein Postgres weiter (db/local.sh).
const http = require('http'), fs = require('fs'), path = require('path'), { execFile } = require('child_process'), root = path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const sql = (user, q) => new Promise((ok, no) => { const p = execFile('psql', ['-At', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', '54329', '-U', user, 'postgres'], { maxBuffer: 1e8 }, (e, o, x) => e ? no(Error(x)) : ok(o.trim())); p.stdin.end(q); });
const remote = process.env.LERN_URL && { url: process.env.LERN_URL, key: process.env.LERN_KEY };   // statt Postgres den echten Speicher prüfen
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], m = u.match(/^\/rest\/v1\/rpc\/(lern_\w+)$/);
  if (m) { let b = ''; q.setEncoding('utf8'); q.on('data', d => b += d); q.on('end', async () => { const send = (c, t) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(t); }; try {
    if (remote) { const x = await fetch(remote.url + u, { method: 'POST', headers: { 'content-type': 'application/json', apikey: remote.key }, body: b }); return send(x.status, await x.text()); }
    const lag = +process.env.LERN_LAG || 0, nap = () => new Promise(r => setTimeout(r, Math.random() * lag)); await nap(); const o = JSON.parse(b), s = v => v === null ? 'null' : typeof v === 'number' ? String(v) : `$q$${typeof v === 'object' ? JSON.stringify(v) : v}$q$`;
    const res = await sql('anon', `select public.${m[1]}(${Object.entries(o).map(([k, v]) => `${k} => ${s(v)}`).join(', ')});`); await nap(); send(200, res); } catch (e) { console.error(e.message); send(500, '{}'); } }); return; }
  if (u === '/sync-config.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end("const SYNC = { url: '', key: 'test' };"); }
  let f = path.join(root, u); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
module.exports = { srv, sql, code: process.env.LERN_CODE || 'test-code' };
