// Gemeinsame Service-Worker-Logik. Erwartet vor importScripts die Globals APP, CACHE, FILES.
// Jede App hat genau einen eigenen Cache (<APP>-v<N>); fremde Caches bleiben unberührt.
const OWN_CACHE = new RegExp(`^${APP}-v\\d+$`);

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => OWN_CACHE.test(k) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Navigation mit ?… (z.B. Start-URL mit Parametern): offline trotzdem die App-Seite
  const ignoreSearch = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch })).then((hit) => hit || fetch(e.request)));
});
