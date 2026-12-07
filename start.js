// Alte Symbole auf dem iPad starten "/" im Vollbild: dort direkt ins Spiel; im Browser bleibt die Übersicht.
// Der SW wird in beiden Fällen registriert (iOS trennt den Speicher je Symbol), damit "/" offline verfügbar ist.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) location.replace('wuffwuff/');
