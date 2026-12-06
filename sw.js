// Wurzel-Service-Worker (Scope "/"): hält nur die Übersicht offline bereit.
// Bis Version 28 lag WuffWuff in der Wurzel; dessen alte Caches (doggy-v…) und ältere start-v… werden hier gelöscht.
// Alles unter wuffwuff/ gehört dem Spiel-SW und wird hier nicht beantwortet.
const CACHE = 'start-v2';
const FILES = ['./', './index.html', './start.css', './start.js', './wuffwuff/icons/icon-512.png'];
const GAME = new URL('wuffwuff/', self.registration.scope).pathname;
const GAME_BARE = GAME.slice(0, -1);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys
      .filter((k) => k.startsWith('doggy-v') || (k.startsWith('start-v') && k !== CACHE))
      .map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
    // Fenster, die noch die alte Startseite zeigen, neu laden
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((list) => Promise.all(list.map((c) => c.navigate(c.url)))),
));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const path = new URL(req.url).pathname;
  if (req.method !== 'GET' || path === GAME_BARE || path.startsWith(GAME)) return;
  // Bei Navigation die Query ignorieren, damit "/?x=1" offline die Übersicht zeigt
  const opts = req.mode === 'navigate' ? { ignoreSearch: true } : undefined;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(req, opts))
    .then((hit) => hit || fetch(req)));
});
