# WuffWuff: Arbeitsregeln

## Aufbau
- Wurzel: `index.html`, `start.js`, `start.css`, `sw.js` (Übersicht), `zaehler.php`, `tools/`, `test/`.
- `shared/`: gemeinsame Werkzeugkiste für alle Spiele.
- `<app>/` (z.B. `wuffwuff/`): ein Ordner pro Spiel, für sich installierbar, eigener Speicherschlüssel.
- Befehle: `npm test` (alle Tests), `npm run version` (Versions-Hash und Cache hochzählen), `npm run rauchtest [URL]` (Browser-Rauchtest, braucht Playwright, nicht Teil von `npm test`).
- Nach jeder Änderung an einer Datei, die ein Spiel cacht (auch in `shared/`): `npm run version`, dann `npm test`.

## Ponytail-Leiter
Von oben nach unten, beim ersten Treffer stoppen; nicht anwenden, wo sie schadet
(Lesbarkeit, Sicherheit, Kinderbedienung gehen vor):
1. Wird es jetzt gebraucht? (YAGNI)
2. Gibt es das schon im Repo?
3. Standardbibliothek?
4. Browser/iOS-Bordmittel (`<dialog>`, Pointer Events, ES-Module, Web Audio, CSS)?
5. Vorhandene Abhängigkeit? (es gibt keine)
6. Einzeiler?
7. Erst dann eigener Code, strikt minimal.

## Dazu
- Deutsch (ss statt ß) in Kommentaren und Texten, Code-Namen englisch.
- Integration nur per PR.
- Mergen, deployen, veröffentlichen nur nach Daniels OK.
- Specs und Pläne nicht ungefragt committen.
- Jedes neue Spiel erfüllt die Kinder-Anforderungen: ohne Lesen, Muster zu Farben, Übung, 💡, Doggy, iPad, offline.
