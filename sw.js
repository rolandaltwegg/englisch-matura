// Offline-Speicher. V wird von tools/build.py gesetzt: neuer Inhalt = neuer Speicher.
const V = '1a99fa8b9f';
const FILES = ['./', 'index.html', 'style.css', 'icons.js', 'logic.js', 'audio.js', 'sync-config.js', 'sync.js', 'app.js', 'manifest.webmanifest', 'data/words.json', 'data/grammar.json', 'data/audio.json', 'data/fr/words.json', 'data/fr/grammar.json', 'data/fr/audio.json', 'data/fr/verbs.json', 'fonts/figtree.woff2', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
const NAME = 'englisch-matura-' + V;
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('englisch-matura-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
