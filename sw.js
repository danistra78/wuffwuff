// Bis Version 28 lag WuffWuff in der Wurzel, sein Service Worker (Scope "/") liefert die alte Startseite aus dem Cache.
// Dieser Ersatz löscht nur dessen Caches (doggy-v…) und meldet sich ab; die Spiele in den Ordnern haben eigene.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('doggy-')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister()),
));
