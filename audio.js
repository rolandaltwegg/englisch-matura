/* Vorlesen mit fertigen Tondateien. Jedes Paket (audio/*.bin) enthält viele kurze MP3-Stücke hintereinander,
   data/audio.json sagt, wo welches liegt: { "w3": { f: Datei, n: { Wort-ID: [Start, Länge] } } }, w = Wort, s = Satz.
   Web Audio kann jederzeit sofort stoppen und neu starten; darum verschluckt schnelles Tippen nichts. */
const Sound = (() => {
  const STORE = 'ton-englisch', packs = new Map(), clips = new Map();
  let want = () => true, idx = null, ctx = null, cur = null, no = 0, onUI = () => {};
  const where = ref => { if (!idx) return null; const [k, id] = ref.split(':'); for (const p in idx) if (p[0] === k && idx[p].n[id]) return [idx[p], idx[p].n[id]]; return null; };
  const open = async () => { try { return await caches.open(STORE); } catch (e) { return null; } };
  function pack(p) {                       // Paket aus dem Gerätespeicher, sonst aus dem Netz
    if (!packs.has(p.f)) packs.set(p.f, (async () => {
      const c = await open(); let r = c && await c.match(p.f);
      if (!r) { r = await fetch(p.f); if (!r.ok) throw Error('Ton ' + r.status); if (c) await c.put(p.f, r.clone()).catch(() => {}); }
      return r.blob();
    })().catch(e => { packs.delete(p.f); throw e; }));
    return packs.get(p.f);
  }
  function context() {                     // muss einmal durch einen Fingertipp geweckt werden
    if (!ctx || ctx.state === 'closed') {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ältere iPads */ }
      ctx = new C(); clips.clear();
    }
    return ctx;
  }
  const wake = () => { const c = context(); if (c && c.state !== 'running') c.resume().catch(() => {}); };
  for (const t of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(t, wake, { capture: true, passive: true });
  function clip(ref) {
    if (!clips.has(ref)) {
      const w = where(ref), c = context(); if (!w || !c) return Promise.reject(Error('kein Ton'));
      clips.set(ref, pack(w[0]).then(b => b.slice(w[1][0], w[1][0] + w[1][1]).arrayBuffer()).then(a => new Promise((y, n) => c.decodeAudioData(a, y, n))).catch(e => { clips.delete(ref); throw e; }));
      if (clips.size > 60) clips.delete(clips.keys().next().value);
    }
    return clips.get(ref);
  }
  function halt(c) {                       // weich ausblenden, damit es nicht knackt
    if (!c.src) return; c.src.onended = null;
    try { const t = ctx.currentTime; c.gain.gain.setValueAtTime(1, t); c.gain.gain.linearRampToValueAtTime(0, t + .02); c.src.stop(t + .03); } catch (e) { /* schon fertig */ }
  }
  function stop() { no++; const c = cur; cur = null; if (c) { clearTimeout(c.timer); halt(c); if (c.done) c.done(null); } onUI('', false); }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  async function play(ref) {               // true = zu Ende gespielt, false = nicht möglich, null = abgelöst
    if (cur && cur.ref === ref && performance.now() < cur.until) return null;   // dasselbe Wort läuft schon: ausreden lassen
    stop(); const me = no, mine = cur = { ref, until: performance.now() + 1500 }; onUI(ref, true);
    const end = ok => { if (me !== no) return null; clearTimeout(mine.timer); cur = null; onUI('', false); return ok; };
    try {
      for (let n = 0; n < 2; n++) {
        const b = await clip(ref); if (me !== no) return null;
        if (ctx.state !== 'running') { await Promise.race([ctx.resume(), pause(700)]); if (me !== no) return null; }
        if (ctx.state === 'running') {
          const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g); g.connect(ctx.destination);
          mine.src = s; mine.gain = g; mine.until = performance.now() + b.duration * 1000 + 200;
          const fin = new Promise(y => { mine.done = y; s.onended = () => y(true); mine.timer = setTimeout(() => y(true), b.duration * 1000 + 900); });
          s.start(); await Promise.race([fin, pause(350)]); if (me !== no) return null;
          if (ctx.currentTime > t) { const ok = await fin; return ok === null ? null : end(true); }
          clearTimeout(mine.timer);        // Uhr steht: nach App-Wechsel oder Anruf ist der Ausgang tot
        }
        const dead = ctx; ctx = null; clips.clear(); mine.src = null; try { dead.close().catch(() => {}); } catch (e) { /* egal */ }
      }
      return end(false);
    } catch (e) { return end(false); }
  }
  const files = () => idx ? Object.keys(idx).filter(want).map(k => idx[k].f) : [];
  async function progress() { const c = await open(), f = files(); if (!c) return [0, f.length]; const k = (await c.keys()).map(r => new URL(r.url).pathname); return [f.filter(x => k.some(y => y.endsWith('/' + x))).length, f.length]; }
  async function store(tell) {             // alle Pakete für den Offline-Betrieb laden, veraltete löschen
    const c = await open(); if (!c || !idx) return; const all = Object.values(idx).map(p => p.f);
    for (const r of await c.keys()) if (!all.some(x => new URL(r.url).pathname.endsWith('/' + x))) await c.delete(r);
    for (const f of files().sort((a, b) => a.includes('/s') - b.includes('/s'))) { if (!await c.match(f)) { try { await c.add(f); } catch (e) { return; } } if (tell) tell(); }
  }
  return { set index(x) { idx = x; }, set ui(f) { onUI = f; }, set want(f) { want = f; }, has: r => !!where(r), prime: r => { if (where(r)) clip(r).catch(() => {}); }, play, stop, store, progress, get state() { return ctx ? ctx.state : 'aus'; } };
})();
