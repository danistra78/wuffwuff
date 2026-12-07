// Wurzel-Service-Worker (Scope "/"): hält nur die Übersicht offline bereit.
// Bis Version 28 lag WuffWuff in der Wurzel; dessen alte Caches (doggy-v…) und ältere start-v… werden hier gelöscht.
// Alles unter wuffwuff/ gehört dem Spiel-SW; hier nur das eigene Übersichtssymbol.
// Netz zuerst, damit installierte Symbole Änderungen bekommen; offline der Cache.
const CACHE = 'start-v3';
const FILES = ['./', './index.html', './start.css', './start.js', './wuffwuff/icons/icon-512.png'];
const GAME = new URL('wuffwuff/', self.registration.scope).pathname;
const GAME_BARE = GAME.slice(0, -1);
const OWN = new Set(FILES.map((f) => new URL(f, self.registration.scope).pathname));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys
      .filter((k) => k.startsWith('doggy-v') || (k.startsWith('start-v') && k !== CACHE))
      .map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
    // Fenster, die noch die alte Startseite zeigen, neu laden. Nicht in waitUntil warten:
    // navigate() endet erst nach der Navigation, deren fetch-Event diesen SW erst nach
    // der Aktivierung erreicht (Deadlock). Fenster im Spiel nicht neu laden; ein Fehler
    // bei einem Fenster stoppt die anderen nicht.
    .then(() => {
      self.clients.matchAll({ type: 'window' }).then((list) => {
        for (const c of list) {
          const p = new URL(c.url).pathname;
          if (p !== GAME_BARE && !p.startsWith(GAME)) c.navigate?.(c.url)?.catch?.(() => {});
        }
      });
    }),
));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const path = new URL(req.url).pathname;
  if (req.method !== 'GET') return;
  const inGame = path === GAME_BARE || path.startsWith(GAME);
  if (inGame ? !OWN.has(path) : !(OWN.has(path) || req.mode === 'navigate')) return;
  // Bei Navigation die Query ignorieren, damit "/?x=1" offline die Übersicht zeigt
  const opts = req.mode === 'navigate' ? { ignoreSearch: true } : undefined;
  e.respondWith(caches.open(CACHE).then((c) => fetch(req).then(
    // nur eigene Dateien, ohne Query; ein Fehler beim Speichern stört die Antwort nicht
    (res) => { if (res.ok && OWN.has(path)) c.put(path, res.clone()).catch(() => {}); return res; },
    () => c.match(req, opts),
  )));
});
