// Abgleich mit dem gemeinsamen Speicher (db/schema.sql). Weiss nichts von der Oberfläche; app.js liefert Lesen und Schreiben.
const Sync = (() => {
  let H = null, timer = 0, run = {}, state = 'ok', last = 0;
  async function call(fn, body) {          // liefert die Antwort; ohne Verbindung wirft es «net»
    const c = new AbortController(), t = setTimeout(() => c.abort(), 15000), b = JSON.stringify(body);
    try {
      const r = await fetch(`${SYNC.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: SYNC.key }, body: b, signal: c.signal, cache: 'no-store', keepalive: b.length < 60000 });
      if (!r.ok) throw 0; const o = await r.json(); if (!o || typeof o !== 'object') throw 0; return o;
    } catch (e) { throw Error('net'); } finally { clearTimeout(t); }
  }
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Ein Durchgang: eigenen Stand senden; hat ein anderes Gerät inzwischen gespeichert, zusammenführen und nochmals senden.
  async function once(id) {
    for (let i = 0; i < 8; i++) {
      const p = H.person(id); if (!p || !p.tok) return 'out';
      const tok = p.tok, mine = H.read(id), sent = JSON.stringify(mine), rev = p.rev || 0, body = { token: tok, rev }, ask = p.open;   // open: eine Sendung ohne Antwort; zuerst fragen, ob sie ankam
      if (!ask && (p.dirty || !rev)) body.state = H.stamp(id, mine);
      const r = await call('lern_sync', body), q = H.person(id); if (!q || q.tok !== tok) return 'out';   // inzwischen neu angemeldet: Antwort verwerfen
      if (r.err === 'session') { H.expired(id); return 'out'; } if (r.err) throw Error(r.err);
      if (r.name && r.name !== q.n) H.renamed(id, r.name);
      if (r.state) {                         // anderer Stand auf dem Server
        const now = H.read(id), j = L.join(H.base(id, r.state), now, r.state), d = !L.equal(j, r.state);
        H.write(id, j, r.state, r.rev, d); if (!d) return 'ok'; continue;
      }
      if (ask) { H.settled(id); continue; }
      if (body.state) { const still = JSON.stringify(H.read(id)) !== sent; H.write(id, null, body.state, r.rev, still); if (still) continue; }
      return 'ok';
    }
    return 'ok';
  }
  function sync(id) {                        // je Person läuft höchstens ein Abgleich, ein Wunsch währenddessen hängt einen an
    if (run[id]) { run[id].again = true; return run[id].p; }
    const o = run[id] = { again: false };
    o.p = (async () => { let r; try { do { o.again = false; r = await once(id); } while (o.again); if (r === 'ok') { state = 'ok'; last = Date.now(); } } catch (e) { state = r = e.message === 'net' ? 'net' : 'err'; if (r === 'err') console.error('Abgleich:', e.message); } finally { delete run[id]; } H.status(); return r; })();
    return o.p;
  }
  const soon = id => { clearTimeout(timer); timer = setTimeout(() => sync(id), 1500); };
  return { call, sync, soon, init(h) { H = h; }, get state() { return state; }, get last() { return last; } };
})();
