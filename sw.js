// Wurzel-Service-Worker (Scope "/"): hält nur die Übersicht offline bereit.
// Bis Version 28 lag WuffWuff in der Wurzel; dessen alte Caches (doggy-v…) und ältere start-v… werden hier gelöscht.
// Alles unter wuffwuff/, napf/ und ball/ gehört dem Spiel-SW; hier nur die eigenen Übersichtssymbole.
// Netz zuerst, damit installierte Symbole Änderungen bekommen; offline der Cache.
const CACHE = 'start-v4';
const FILES = ['./', './index.html', './start.css', './start.js', './shared/fonts/fredoka.woff2', './img/wuffwuff.webp', './img/napf.webp', './img/ball.webp',
  './wuffwuff/icons/icon-512.png', './napf/icons/icon-512.png', './ball/icons/icon-512.png'];
const GAMES = ['wuffwuff/', 'napf/', 'ball/'].map((g) => new URL(g, self.registration.scope).pathname);
const inGame = (p) => GAMES.some((g) => p === g.slice(0, -1) || p.startsWith(g));
const OWN = new Set(FILES.map((f) => new URL(f, self.registration.scope).pathname));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => {
      const old = keys.filter((k) => k.startsWith('doggy-v') || (k.startsWith('start-v') && k !== CACHE));
      return Promise.all(old.map((k) => caches.delete(k))).then(() => old.some((k) => k.startsWith('doggy-v')));
    })
    .then((moved) => self.clients.claim().then(() => moved))
    // Nur beim Umzug vom alten Spiel in der Wurzel (doggy-v… gelöscht): Fenster mit der alten
    // Startseite neu laden. Sonst nie, weil navigate() eine laufende Navigation ins Spiel abbricht
    // (Kind tippt beim ersten Besuch sofort auf ein Spiel). Nicht in waitUntil warten:
    // navigate() endet erst nach der Navigation, deren fetch-Event diesen SW erst nach
    // der Aktivierung erreicht (Deadlock). Fenster im Spiel nicht neu laden; ein Fehler
    // bei einem Fenster stoppt die anderen nicht.
    .then((moved) => {
      if (!moved) return;
      self.clients.matchAll({ type: 'window' }).then((list) => {
        for (const c of list) {
          const p = new URL(c.url).pathname;
          if (!inGame(p)) c.navigate?.(c.url)?.catch?.(() => {});
        }
      });
    }),
));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const path = new URL(req.url).pathname;
  if (req.method !== 'GET') return;
  if (inGame(path) ? !OWN.has(path) : !(OWN.has(path) || req.mode === 'navigate')) return;
  // Bei Navigation die Query ignorieren, damit "/?x=1" offline die Übersicht zeigt
  const opts = req.mode === 'navigate' ? { ignoreSearch: true } : undefined;
  e.respondWith(caches.open(CACHE).then((c) => fetch(req).then(
    // nur eigene Dateien, ohne Query; ein Fehler beim Speichern stört die Antwort nicht
    (res) => { if (res.ok && OWN.has(path)) c.put(path, res.clone()).catch(() => {}); return res; },
    () => c.match(req, opts),
  )));
});
