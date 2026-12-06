// Alte Symbole auf dem iPad starten "/" im Vollbild: dort direkt ins Spiel; im Browser bleibt die Übersicht.
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) location.replace('wuffwuff/');
else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
