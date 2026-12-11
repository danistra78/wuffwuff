# WuffWuff 汪汪 🐶

**Deutsch** · [English](#english)

[![Tests](https://github.com/danistra78/wuffwuff/actions/workflows/test.yml/badge.svg)](https://github.com/danistra78/wuffwuff/actions/workflows/test.yml)

<img src="docs/screenshot.png" alt="Spielbrett 6×6 mit Doggys und Pfoten / 6×6 board with doggies and paws" width="360">

Logikrätsel mit Hunden für Kinder ab etwa 6 Jahren, gemacht fürs iPad. Spielbar ohne Lesen,
mit Mustern zusätzlich zu den Farben, damit es auch bei Rot-Grün-Schwäche geht.

👉 **Spielen:** https://wuffwuff.online/ (das Spiel liegt unter `/wuffwuff/`; bereits installierte Symbole werden dorthin weitergeleitet)

## So wird gespielt

- In jeder Zeile, jeder Spalte und jedem Farbbereich sitzt genau ein 🐶.
- Zwei Doggys berühren sich nie, auch nicht schräg an der Ecke.
- Antippen: leer → 🐾 (hier ist sicher kein Doggy) → 🐶 → leer. Über mehrere leere Felder wischen setzt dort überall 🐾.
- ↩️ nimmt den letzten Zug zurück, ↪️ holt ihn wieder. 🧹 leert das ganze Brett (↩️ holt alles zurück). 💡 zeigt einen Fehler an oder lässt den nächsten logischen Schritt kurz blinken und setzt ihn dann selbst.
- Verstösst ein Doggy gegen eine Regel, wackelt er und knurrt.
- Am Computer geht es auch mit der Tastatur: Pfeile oder WASD wählen ein Feld (mit Shift wischen), Leertaste/Enter tippt an, Z/Y = ↩️/↪️, H = 💡, Escape = 🏠.
- Nach jedem gelösten Rätsel startet ▶️ das nächste. Das Gitter wächst nach und nach von 4×4 bis 12×12; ab 12×12 geht es endlos weiter.

## Für Eltern

- 🏠 im Spiel führt zum Start. ⚙️ am Start oder 🏠 im Spiel **1 Sekunde halten** öffnet das Elternmenü (auf Deutsch): Ton; automatische Pfoten
  (Felder, die ein Doggy ausschliesst, bekommen selbst 🐾, das macht es leichter); Übung wiederholen (danach geht es beim bisherigen Rätsel weiter);
  eine Grösse zurück (zum Anfang der vorherigen Gittergrösse); Fortschritt zurücksetzen.
- Das Spiel hat keine Zeitbegrenzung; wann Pause ist, bestimmen Sie.
- 🔄 auf dem Startbildschirm beginnt ganz von vorne (mit Rückfrage).
- ℹ️ auf dem Startbildschirm zeigt Anleitung und Hinweise auf Deutsch, Englisch oder Chinesisch.

## Napf 🥣

Zweites Spiel im selben Haus: Wegerätsel, bei dem jeder Hund zu seinem Napf geführt wird. Ohne Lesen spielbar, Farben mit Mustern.

👉 **Spielen:** https://wuffwuff.online/napf/

- Mit dem Finger einen Weg vom Hund zum Napf der gleichen Farbe ziehen; Wege laufen nur gerade (nicht schräg) und kreuzen sich nie.
- Ein neuer Weg, der einen anderen Weg quert, kürzt diesen; fremde Hunde und Näpfe sind im Weg.
- Gelöst ist das Rätsel, wenn alle Paare verbunden sind (mit «Alle Felder füllen» zusätzlich jedes Feld belegt). 💡 zeigt einen Fehler oder den nächsten Schritt.
- Elternmenü (⚙️ oder 🏠 1 Sekunde halten): Ton, **Alle Felder füllen** (Standard aus), Übung wiederholen, eine Grösse zurück, Fortschritt zurücksetzen. Napf hat einen eigenen Spielstand, WuffWuff bleibt unberührt.

## Ball 🎾

Drittes Spiel im selben Haus: Spiegelrätsel, bei dem jeder Ball zu seinem Hund fliegen soll. Ohne Lesen spielbar, Farben mit Mustern.

👉 **Spielen:** https://wuffwuff.online/ball/

- Spiegel antippen, damit sie sich drehen (`/` oder `\`); dann ▶ drücken, die Bälle fliegen los. Büsche sind im Weg, ▶ geht beliebig oft.
- Gelöst ist das Rätsel, wenn jeder Ball bei seinem Hund ankommt. 💡 zeigt einen Fehler oder den nächsten Schritt.
- Elternmenü (⚙️ oder 🏠 1 Sekunde halten): Ton, Übung wiederholen, eine Grösse zurück, Fortschritt zurücksetzen. Ball hat einen eigenen Spielstand, die anderen Spiele bleiben unberührt.

## Auf dem iPad installieren

Seite in Safari öffnen, Teilen → «Zum Home-Bildschirm». Danach startet das Spiel im Vollbild und läuft auch offline.

## Hinweise

- Privates, kostenloses Hobbyprojekt: keine Werbung, keine Käufe, kein Konto.
- Anonyme Zählung: Die App meldet per `zaehler.php` die Ereignisse `<app>-neu` (erster Start auf dem Gerät), `<app>-start` und
  `<app>-abschnitt-N` (Abschnitt geschafft), z.B. `wuffwuff-start`. Gespeichert werden nur Datum und Ereignis, keine IP-Adresse, kein Cookie.
- Der Spielstand liegt nur im Browser des Geräts (localStorage);
  wer die Browserdaten löscht, setzt ihn zurück.
- wuffwuff.online liegt bei 1aHosting. Beim Abrufen der Seite und ihrer Updates verarbeitet
  der Hosting-Dienst technisch nötige Zugriffsdaten (z.B. die IP-Adresse).
- Ohne Gewähr: keine Garantie für Fehlerfreiheit oder Verfügbarkeit, Nutzung auf eigene Verantwortung.
- Das Spielprinzip folgt dem bekannten Rätseltyp «Star Battle»; keine Verbindung zu dessen Urhebern oder Verlagen.
  Die Emoji stammen aus der Systemschrift des jeweiligen Geräts.
- © 2026 Daniel Strathemeier. Lizenz: [GNU GPL 3.0 oder später](LICENSE). Weiterverwenden und verändern ist erlaubt;
  wer eine veränderte Version weitergibt, muss sie unter derselben Lizenz mit offenem Quellcode weitergeben.
- Der Name «WuffWuff / 汪汪» und das Logo sind nicht Teil der GPL-Lizenz. Veränderte Versionen müssen einen anderen Namen tragen.

---

## English

A logic puzzle with dogs for children aged about 6 and up, made for the iPad. Playable without reading,
with patterns in addition to colours so it also works with red-green colour vision deficiency.

👉 **Play:** https://wuffwuff.online/ (the game lives under `/wuffwuff/`; already installed icons are redirected there)

### How to play

- Every row, every column and every colour region holds exactly one 🐶.
- Two doggies never touch, not even diagonally at a corner.
- Tap a square: empty → 🐾 (definitely no doggy here) → 🐶 → empty. Swipe across several empty squares to put 🐾 on all of them.
- ↩️ undoes the last move, ↪️ redoes it. 🧹 clears the whole board (↩️ brings it all back). 💡 points out a mistake, or briefly highlights the next logical step and then makes it for you.
- A doggy that breaks a rule wiggles and growls.
- On a computer you can also use the keyboard: arrows or WASD pick a cell (hold Shift to swipe), Space/Enter taps, Z/Y = ↩️/↪️, H = 💡, Escape = 🏠.
- After each solved puzzle, ▶️ starts the next one. The grid grows step by step from 4×4 to 12×12; from 12×12 on it continues endlessly.

### For parents

- 🏠 during a game goes back to the start screen. **Hold ⚙️ on the start screen or 🏠 during a game for 1 second** to open the parent menu: sound; automatic paws
  (squares a doggy rules out get 🐾 automatically, which makes it easier); repeat the tutorial (afterwards you continue where you left off);
  one size back (to the start of the previous grid size); reset progress.
- The game has no time limit; you decide when to take a break.
- 🔄 on the start screen starts over from the very beginning (asks first).
- ℹ️ on the start screen shows the instructions and notes in German, English or Chinese.
- The parent menu itself is in German.

### Napf 🥣

A second game under the same roof: a path puzzle where every doggy is led to its bowl. Playable without reading, colours come with patterns.

👉 **Play:** https://wuffwuff.online/napf/

- Draw a path with your finger from the doggy to the bowl of the same colour; paths run straight (never diagonally) and never cross.
- A new path that crosses another one shortens that one; other doggies and bowls are in the way.
- The puzzle is solved when all pairs are connected (with “Fill all squares” also every square is used). 💡 points out a mistake or the next step.
- Parent menu (⚙️ or hold 🏠 for 1 second): sound, **Fill all squares** (off by default), repeat the tutorial, one size back, reset progress. Napf has its own save, WuffWuff stays untouched.

### Ball 🎾

A third game under the same roof: a mirror puzzle where every ball should fly to its doggy. Playable without reading, colours come with patterns.

👉 **Play:** https://wuffwuff.online/ball/

- Tap mirrors to turn them (`/` or `\`), then press ▶ and the balls fly. Bushes are in the way; ▶ can be pressed as often as you like.
- The puzzle is solved when every ball reaches its doggy. 💡 points out a mistake or the next step.
- Parent menu (⚙️ or hold 🏠 for 1 second): sound, repeat the tutorial, one size back, reset progress. Ball has its own save, the other games stay untouched.

### Install on the iPad

Open the page in Safari, Share → “Add to Home Screen”. The game then starts full screen and also works offline.

### Disclaimer

- Private, free hobby project: no ads, no purchases, no account.
- Anonymous counting: via `zaehler.php` the app reports the events `<app>-neu` (first start on the device), `<app>-start` and
  `<app>-abschnitt-N` (section completed), e.g. `wuffwuff-start`. Only the date and the event are stored: no IP address, no cookie.
- Progress is stored only in the device’s browser (localStorage);
  clearing the browser data resets it.
- wuffwuff.online is hosted by 1aHosting; the hosting service processes technically necessary access data
  (such as the IP address) when the page and its updates are fetched.
- Provided “as is”, without any warranty of correctness or availability; use at your own risk.
- The game follows the well-known puzzle type “Star Battle”; it is not affiliated with its creators or publishers.
  Emoji come from each device’s system font.
- © 2026 Daniel Strathemeier. Licence: [GNU GPL 3.0 or later](LICENSE). You may reuse and modify it;
  anyone who distributes a modified version must do so under the same licence, with the source code.
- The name “WuffWuff / 汪汪” and the logo are not covered by the GPL. Modified versions must use a different name.

---

## Entwicklung / Development

Design: [docs/superpowers/specs/2026-11-27-doggy-battle-design.md](docs/superpowers/specs/2026-11-27-doggy-battle-design.md)

```
python3 -m http.server   # dann/then http://localhost:8000/
npm test
```

**Aufbau / Structure:** ein Ordner pro Spiel (`wuffwuff/`, `napf/`, `ball/`), gemeinsame Werkzeugkiste in `shared/`, Übersicht im Wurzelordner.
Jedes Spiel ist für sich installierbar und hat seinen eigenen Speicherschlüssel.
One folder per game (`wuffwuff/`, `napf/`, `ball/`), a shared toolbox in `shared/`, an overview at the root. Each game is installable on its own and has its own storage key.

**Wichtig beim Ändern / When changing shipped files:** nach jeder Änderung an einer Datei, die ein Spiel cacht, `npm run version`
ausführen (erhöht `APP_VERSION` und `CACHE` zusammen); neue Dateien zusätzlich in `FILES` der `sw.js` eintragen. `npm test` prüft beides.
After changing any file a game caches, run `npm run version` (bumps `APP_VERSION` and `CACHE` together); list new files in `FILES` in `sw.js`. `npm test` checks both.
