# Gemeinsame Grundlage (shared/) für die WuffWuff-Rätsel – Design

Stand: 2026-12-06 · Repo `danistra78/wuffwuff`, neues `main` · alter Stand auf Branch `v1`

**Schon erledigt in PR #27** (offen, nicht gemergt): WuffWuff in `wuffwuff/` mit eigenem Manifest, `sw.js`
(Cache `wuffwuff-v29`, löscht nur eigene Caches), Übersicht in der Wurzel, Wurzel-`sw.js` räumt den alten
SW (≤ v28, Scope `/`) auf und meldet sich ab, Tests unter `wuffwuff/test/`, `zaehler.php` unter `wuffwuff/`.
Diese Spec baut darauf auf.

## 1. Wozu

Daniels Sohn soll mehr Rätsel bekommen, die er ohne Lesen und trotz Rot-Grün-Schwäche spielen kann.
Seine Kindergarten-Freunde sollen mitspielen, ohne Werbung und ohne Tracking. Bevor das zweite Rätsel
entsteht, wird eine schlanke, geprüfte und sichere Grundlage gebaut. WuffWuff selbst wird als erstes Spiel
darauf umgebaut und ist damit der Prüfstein.

**Erfolg:** WuffWuff läuft auf wuffwuff.hanwavel.ch/wuffwuff/ genau wie heute (gleiche Rätsel, gleiche
Bedienung, gleicher Spielstand-Schlüssel), aber auf `shared/`. Ein zweites Spiel lässt sich anlegen, ohne
Code zu kopieren.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Ein Repo, ein `main`, ein Ordner pro Spiel, gemeinsamer Code in `shared/`.
- Jedes Spiel einzeln installierbar (eigenes Manifest, eigener Service Worker, eigener Cache, eigener Speicher).
- Kleiner, lesbarer Code nach der Ponytail-Leiter (Abschnitt 9), keine Abhängigkeiten, kein Build-Schritt.
- Sicherheit geprüft: CSP, keine externen Aufrufe, robuste Speicherstände, Review vor jedem Merge.

**Nicht-Ziele**
- Kein Spiel-Gerüst (Ansatz B): Brett, Regeln, Löser, Übung, Kurve und 💡-Ablauf bleiben im Spiel.
- Kein zweites Rätsel in diesem Schritt (eigene Spec).
- Keine Veröffentlichung auf wuffwuff.online in diesem Schritt; prod bleibt auf `v1`.

**Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)**
- WuffWuff spielt sich nach dem Umbau anders oder verliert Spielstände.
- Ein «Zurücksetzen» oder ein Cache-Aufräumen trifft ein anderes Spiel.
- Spekulative Abstraktionen in `shared/`, die nur ein Spiel nutzt.
- Irgendein Aufruf an einen fremden Server.

## 3. Entscheide (von Daniel)

| Thema | Entscheid |
|---|---|
| Repo | ein Repo `danistra78/wuffwuff`, ein Ordner pro Spiel |
| Branches | `main` = Neubau; `v1` = bisheriger Stand, nur Bugfixes, nur `v1` geht nach prod |
| WuffWuff | sofort als erstes Spiel auf die Grundlage umbauen |
| Gemeinsamer Code | Ansatz A «Werkzeugkasten»: nur, was sicher jedes Spiel braucht |
| Umgebungen | `deploy.sh <app> -sand\|-test\|-prod`; test = wuffwuff.hanwavel.ch (Repo-Wurzel = Website-Wurzel) |
| Code-Regeln | Ponytail-Leiter, ausser sie ist nachteilig |

## 4. Approaches (gemeinsamer Code)

- **A Werkzeugkasten – gewählt.** Kleine, unabhängige Module. Etwas wandert erst nach `shared/`, wenn ein
  zweites Spiel es genau gleich braucht (Ausnahme: der Umbau von WuffWuff jetzt, für die Teile in Abschnitt 6).
- **B Spiel-Gerüst – verworfen.** Weniger Code pro Spiel, aber aus nur einem Spiel abgeleitet; Spiel 2
  (z.B. Linien ziehen) passt oft nicht hinein. Kann nach Spiel 2 mit echtem Wissen nachgeholt werden.
- **Ein Repo pro Spiel – verworfen.** Ohne Build-Schritt nur mit Kopien, Submodulen oder npm-Paket teilbar.

## 5. Aufbau

```
/index.html              Übersicht: Bild-Knöpfe zu den Spielen, kein Text, CSS in Datei (CSP)
/sw.js                   Wurzel-SW, siehe 7 (bleibt dauerhaft im Repo)
/zaehler.php             gemeinsamer Zähler, siehe 8 (zieht aus wuffwuff/ in die Wurzel)
/shared/                 Werkzeugkasten, siehe 6; Tests in /shared/test/
/wuffwuff/               index.html, manifest, sw.js, js/, css/, puzzles/, icons/, test/, tools/ (wie PR #27)
CLAUDE.md                Arbeitsregeln (Abschnitt 9)
```

- Spiel-Module importieren relativ (`../../shared/hold.js`), der Spiel-SW mit `importScripts('../shared/sw-base.js')`.
- Generatoren bleiben pro Spiel in `<app>/tools/` (spielspezifisch). `npm test` läuft über alle `test/`-Ordner.
- `dev/` wird nicht deployt (Ausschluss in deploy.sh besteht schon).
- Deploy immer der ganzen Site, nie nur eines Spiels: sonst läuft Spiel B mit ungetestetem neuem `shared/`.

## 6. Module in `shared/`

Nur, was WuffWuff jetzt schon unverändert teilen kann. Alles andere wandert erst mit Spiel 2:

| Modul | Herkunft | Schnittstelle (Richtwert) |
|---|---|---|
| `hold.js` | js/hold.js | unverändert `onHold(el, { ms, onTap, onLong })` |
| `sound.js`, `wav.js` | js/sound.js, js/wav.js | unverändert (Doggy ist in allen Spielen) |
| `storage.js` | load/store aus js/progress.js | `read(key)` → geparstes Objekt oder `null` (fehlendes localStorage, kaputtes JSON); `write(key, obj)` → `true/false`. Version, Prüfung, Migration bleiben im Spiel |
| `menu.js` | js/menu.js | Gerüst `openMenu({ version, rows })`; Zeilen und Version übergibt das Spiel |
| `counter.js` | count() aus main.js | `count(app, event)` → `sendBeacon(new URL('../zaehler.php', import.meta.url), '<app>-<event>')`, scheitert still |
| `base.css`, `fonts/` | css/app.css (allgemeiner Teil), fredoka.woff2 + OFL.txt | Farben, Knöpfe, Halten-Anzeige, Dialoge, Schrift |
| `sw-base.js` | wuffwuff/sw.js | installieren, nur eigene Caches löschen, cache-first **nur aus dem eigenen Cache**, Navigation ignoriert `?…` |

Bleibt vorerst im Spiel: Undo/Redo (in state.js verwoben, ~20 Zeilen), info.js (Hinweis-Block erst mit
Spiel 2 teilen), Knopf-Symbole inline in index.html (externes `<use>` auf iOS offline unsicher).

## 7. Service Worker, Caches, Speicher

- Cache-Name `<app>-v<APP_VERSION>`. Jeder SW löscht nur Caches, die genau auf `^<app>-v\d+$` passen
  (nicht per `startsWith`, sonst trifft `wuffwuff-` auch ein künftiges `wuffwuff-memo-v1`).
- `fetch` antwortet mit `caches.open(CACHE).then(c => c.match(req, …))`, nicht mit globalem `caches.match()`:
  sonst bekommt Spiel B eine alte `shared/`-Datei aus dem Cache von Spiel A.
- Spiel-SW: Scope `/<app>/`, listet eigene Dateien **und** die genutzten `shared/`-Dateien (Caching ausserhalb
  des Scopes funktioniert). `updateViaCache: 'none'` bei der Registrierung bleibt Pflicht.
- **Versions-Test:** Hash (`node:crypto`) über alle Dateien eines Spiel-SW ausser `version.js`, verglichen mit
  `INHALT` in `version.js`. Ändert sich eine Datei (auch in `shared/`) ohne neue Version, schlägt er fehl.
  `npm run version` erhöht alle Spiele mit abweichendem Hash. `.gitattributes`: `* text=auto eol=lf`.
  Test und Skript teilen die Hash-Funktion. Der bestehende Test «APP_VERSION passt zu CACHE» bleibt.
- Speicher: WuffWuff behält `doggyBattle.v1`, neue Spiele `<app>.v1`, ein Test prüft Eindeutigkeit.
  **iOS:** Jedes Home-Screen-Icon hat einen eigenen Speicher, getrennt von Safari und anderen Icons.
  Nur das bestehende Icon (start_url «/») behält den Spielstand; eine Neuinstallation unter `/wuffwuff/` beginnt bei null.
- Wurzel-`/sw.js`: räumt alte `doggy-v*`-Caches weg, lädt offene Seiten neu (`client.navigate`) und bleibt
  danach aktiv, um «/» offline zu cachen (Übersicht oder Weiterleitung, siehe 12). Sonst zeigt das alte Icon
  offline eine Fehlerseite.

## 8. Zähler

- `zaehler.php` in der Wurzel nimmt `^(wuffwuff|<weitere>)-(neu|start|abschnitt-[0-9]{1,2})$` und die alten
  Namen ohne Präfix (`v1`-Clients, gelten als wuffwuff) an.
- Eine Log-Datei `~/zaehler/zaehler.log` mit `<datum> <app>-<event>`, ein Deckel, kein Dateiname aus der Eingabe.
  Pfad zum Log beim Umzug prüfen (`dirname(__DIR__, 2)` in der Wurzel).
- `zaehlen.sh` im games-Stack auf die neue Datei umstellen (eigener Schritt in /mnt/docker/stacks).

## 9. Arbeitsregeln (`CLAUDE.md`)

Ponytail-Leiter, von oben nach unten, beim ersten Treffer stoppen; nicht anwenden, wo sie schadet
(Lesbarkeit, Sicherheit, Kinderbedienung gehen vor):
1. Wird es jetzt gebraucht? (YAGNI) 2. Gibt es das schon im Repo? 3. Standardbibliothek? 4. Browser/iOS-Bordmittel
(`<dialog>`, Pointer Events, ES-Module, Web Audio, CSS) 5. Vorhandene Abhängigkeit? (es gibt keine) 6. Einzeiler?
7. Erst dann eigener Code, strikt minimal.

Dazu: Deutsch (ss statt ß) in Kommentaren und Texten, Code-Namen englisch; Integration nur per PR; mergen,
deployen, veröffentlichen nur nach Daniels OK; Specs/Pläne nicht ungefragt committen; jedes neue Spiel erfüllt
die Kinder-Anforderungen (ohne Lesen, Muster zu Farben, Übung, 💡, Doggy, iPad, offline).

## 10. Sicherheit

- CSP per `<meta>` direkt nach `charset` in jeder ausgelieferten Seite:
  `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src blob:;
  connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`.
  `media-src blob:` ist nötig, weil der Ton als WAV-Blob über `<audio>` läuft. Inline-`style` im `<svg>` und
  der `<style>`-Block der Übersicht kommen in CSS-Dateien. Auf dem iPad prüfen (Ton, Muster, Dialoge).
- Header auf prod (`.htaccess` aus deploy.sh) und test (Caddy): `Content-Security-Policy: frame-ancestors 'none'`
  (wirkt im `<meta>` nicht), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy` ohne Kamera/Mikrofon/Ort.
- Kein `innerHTML` mit veränderlichen Daten (board.js setzt Muster aus Konstanten: erlaubt).
- Test «keine fremden Server»: sucht `http(s)://` in ausgelieferten `.html/.js/.css/.webmanifest`; Ausnahmen
  `www.w3.org` (SVG-Namensraum), Quellcode-Link im ℹ️, og-Angaben (beim Umzug auf `/wuffwuff/icons/` korrigieren).
- Speicherstände: jedes Feld geprüft, Kaputtes verworfen, Fortschritt bleibt wo möglich (wie heute).
- Jeder PR: `npm test` grün, Code-Review und Sicherheits-Review vor dem Merge.

## 11. Tests (node --test)

Bestehende WuffWuff-Tests bleiben grün. Neu: storage (kaputt/fehlend/kein localStorage), sw-base (nur eigener
Cache, Muster `^<app>-v\d+$`), SW-Dateilisten pro Spiel inkl. `../shared/…` (der Import-Test folgt über die
Ordnergrenze), Versions-Hash, eindeutige Speicher-Schlüssel, keine fremden Server, Ereignis-Regex des Zählers.

## 12. Offen / dem Builder überlassen

- Genaue Namen und Signaturen in Abschnitt 6 (Richtwerte).
- Aussehen der Übersicht: Bild-Knöpfe, Doggy, kein Text; bis Spiel 2 existiert, ein Knopf.
- **Entschieden (Daniel):** «/» leitet im Vollbild-Modus (`matchMedia('(display-mode: standalone)')`, externes
  Skript wegen CSP) direkt nach `wuffwuff/` weiter, im Browser zeigt es die Übersicht. Der Wurzel-SW cached «/»
  und das Skript. So behält das alte Icon Spielstand und Offline-Betrieb.
- **Entschieden (Daniel):** Die Kopie auf github.io wird eingestellt (gemeinsamer localStorage aller Pages-Projekte,
  keine Header). README und ℹ️-Hinweistext (info.js, Hosting-Absatz) entsprechend anpassen.
