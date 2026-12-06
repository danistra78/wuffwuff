# Gemeinsame Grundlage (shared/) – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** WuffWuff läuft unverändert unter `/wuffwuff/`, aber mit gemeinsamem Code aus `shared/`, sicherem Service Worker, CSP und gemeinsamem Zähler.

**Architecture:** Statische Site, Repo-Wurzel = Website-Wurzel. `shared/` ist ein Werkzeugkasten (ES-Module, CSS, Schrift, SW-Basis per `importScripts`). Jedes Spiel hat Manifest, SW, Cache und Speicher-Schlüssel für sich. Wurzel-SW bedient «/» (Weiterleitung im Vollbild, sonst Übersicht).

**Tech Stack:** Vanilla JS (ES-Module), keine Abhängigkeiten, kein Build, `node --test` (Node 22), PHP nur für `zaehler.php`.

**Spec:** `/mnt/project-files/specs/2026-12-06-gemeinsame-grundlage-design.md`

**Ausgangspunkt:** Branch `feat/ordner-pro-spiel` (PR #27). Arbeit auf `feat/shared` von dort aus; PR gegen `main`, nachdem #27 gemergt ist (sonst Basis #27).

## Global Constraints

- Keine npm-Abhängigkeiten, kein Build-Schritt; Safari auf iPadOS 17+ ist Zielplattform.
- Ponytail-Leiter (Spec §9): kein Modul in `shared/`, das nicht in Spec §6 steht.
- Spielstand-Schlüssel WuffWuff bleibt `doggyBattle.v1`; Format des Saves unverändert.
- Cache-Name `wuffwuff-v<APP_VERSION>`; Aufräumen nur `^wuffwuff-v\d+$`.
- CSP (Spec §10) wörtlich: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`.
- Kommentare/Texte Deutsch mit «ss» (nie «ß»), Code-Namen englisch.
- Jeder Task endet mit `npm test` grün. Kein Commit von Spec/Plan.

## Review Focus

1. **Altes Icon offline:** iPad mit WuffWuff ≤ v28 (start_url «/»), Flugmodus nach einmaligem Online-Start → landet in WuffWuff mit Spielstand, keine Fehlerseite. (Task 2, Test `root-sw`.)
2. **Kaputter oder fehlender Speicher:** `localStorage` wirft (Privatmodus) oder enthält Müll → Spiel startet frisch, kein Absturz. (Task 3, Test `storage`.)
3. **Zwei Spiele, gleiche shared-Datei, verschiedene Versionen:** SW liefert nur aus eigenem Cache. (Task 1, Test `sw-base` mit fremdem Cache.)
4. **Ton unter CSP auf dem iPad:** Glocken/Wuff/Knurren hörbar. (Task 6, manueller Schritt.)
5. **Update ohne Versionssprung:** Datei in `shared/` geändert, `APP_VERSION` gleich → Test schlägt fehl. (Task 5.)

---

### Task 1: `shared/sw-base.js` – nur eigener Cache

**Files:**
- Create: `shared/sw-base.js`, `shared/test/sw-base.test.mjs`
- Modify: `wuffwuff/sw.js` (Handler raus, `importScripts`), `wuffwuff/test/sw.test.mjs` (Einträge mit `../shared/` erlauben, Import-Verfolgung über Ordnergrenze)

**Interfaces:**
- Produces: klassisches Skript; erwartet globale `CACHE` (string), `APP` (string), `FILES` (string[]) vor `importScripts('../shared/sw-base.js')`. Registriert install/activate/fetch.
- Produces: `wuffwuff/sw.js` = `const APP='wuffwuff'; const CACHE='wuffwuff-v<N>'; const FILES=[…, '../shared/…']; importScripts('../shared/sw-base.js');`

- [ ] **Step 1: Failing tests** in `shared/test/sw-base.test.mjs`. Lädt `sw-base.js` mit `node:vm` in einen Kontext mit Fake-`self` (sammelt Listener), Fake-`caches` (Map von Name → Map URL→Response) und `fetch`-Stub.
  - `activate löscht nur eigene alte Caches`: Caches `wuffwuff-v28`, `wuffwuff-v29` (aktuell), `wuffwuff-memo-v1`, `game2-v3`, `doggy-v28` → danach bleiben `wuffwuff-v29`, `wuffwuff-memo-v1`, `game2-v3`, `doggy-v28`.
  - `fetch nutzt nur eigenen Cache`: `game2-v3` enthält `/shared/hold.js` = "alt", eigener Cache nicht → Antwort kommt aus `fetch`-Stub, nicht "alt".
  - `Navigation ignoriert Query`: Request `./?x=1`, mode `navigate`, eigener Cache hat `./` → Treffer.
  - `nicht-GET wird nicht beantwortet`: `respondWith` nie aufgerufen.
- [ ] **Step 2:** `npm test` → FAIL (Datei fehlt).
- [ ] **Step 3:** `sw-base.js` schreiben. Muster `new RegExp(\`^${APP}-v\\d+$\`)`; fetch: `caches.open(CACHE).then((c) => c.match(req, { ignoreSearch }))`, sonst `fetch(req)`. install wie bisher (`cache: 'reload'`, `skipWaiting`), activate mit `clients.claim()`.
- [ ] **Step 4:** `wuffwuff/sw.js` umstellen, `APP_VERSION` → 30, Cache `wuffwuff-v30`. `sw.test.mjs`: Einträge beginnen mit `./` oder `../shared/`, alle existieren.
- [ ] **Step 5:** `npm test` → PASS. Commit `SW-Basis in shared/: nur eigener Cache, exakter Präfix`.

### Task 2: Wurzel – Weiterleitung, Übersicht, Wurzel-SW

**Files:**
- Create: `start.css`, `start.js`, `test/root-sw.test.mjs`
- Modify: `index.html` (Wurzel), `sw.js` (Wurzel)

**Interfaces:**
- Produces: Wurzel-SW mit `CACHE='start-v1'`, Dateien `./`, `./index.html`, `./start.css`, `./start.js`, `./wuffwuff/icons/icon-512.png`.

- [ ] **Step 1: Failing tests** (`node:vm`, Fakes wie Task 1) in `test/root-sw.test.mjs`:
  - `activate löscht doggy-v* und alte start-v*, behält wuffwuff-v*`.
  - `activate meldet sich nicht ab` (`registration.unregister` nie aufgerufen).
  - `activate lädt offene Fenster neu`: jeder Client aus `clients.matchAll({ type: 'window' })` bekommt `navigate(client.url)`.
  - `fetch für «/» kommt offline aus start-v1`.
  - `fetch unter /wuffwuff/ wird nicht beantwortet` (gehört dem Spiel-SW).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Wurzel-`sw.js` neu (eigener Code, nicht sw-base: andere Aufräumregel, Scope-Ausnahme). `start.js`: `if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) location.replace('wuffwuff/');` plus SW-Registrierung (`updateViaCache: 'none'`). `<style>` aus `index.html` nach `start.css`; `index.html` lädt beides, kein Inline-Code.
- [ ] **Step 4:** PASS. Commit `Wurzel: Vollbild leitet nach wuffwuff/, Übersicht offline`.

### Task 3: `shared/storage.js`

**Files:**
- Create: `shared/storage.js`, `shared/test/storage.test.mjs`
- Modify: `wuffwuff/js/progress.js` (`load`/`store` nutzen `read`/`write`), `wuffwuff/js/main.js:17-18` (eigener `storage`-Zugriff entfällt)

**Interfaces:**
- Produces: `read(key: string): object|null`, `write(key: string, obj: object): boolean`. Greifen selbst auf `globalThis.localStorage` zu, jeder Zugriff in `try`.
- Produces: `progress.load(): Save`, `progress.store(save): boolean` (ohne `storage`-Parameter). `reset()` unverändert.

- [ ] **Step 1: Failing tests:** `read` → `null` bei fehlendem Schlüssel, kaputtem JSON, `localStorage` wirft beim Zugriff, `localStorage` undefiniert; `read` liefert Objekt bei gültigem JSON; `write` → `false` wenn `setItem` wirft (Quota), sonst `true`; `write` berührt keine anderen Schlüssel.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementieren; `progress.js` behält Version-, Feld- und Migrationsprüfung. `progress.test.mjs` auf Fake-`globalThis.localStorage` umstellen.
- [ ] **Step 4:** PASS. Commit `shared/storage.js: robustes Lesen/Schreiben`.

### Task 4: hold, sound, wav, menu, counter nach `shared/`

**Files:**
- Move: `wuffwuff/js/{hold,sound,wav}.js` → `shared/`; zugehörige Tests → `shared/test/`
- Move+Modify: `wuffwuff/js/menu.js` → `shared/menu.js`
- Create: `shared/counter.js`, `shared/test/counter.test.mjs`
- Modify: `wuffwuff/js/main.js` (Imports, Menü-Zeilen, `count`), `wuffwuff/sw.js` (FILES)

**Interfaces:**
- Produces: `openMenu({ version: number, rows: Array<{ type: 'toggle', label, checked, onChange } | { type: 'button', label, onClick, close?: boolean } | { type: 'reset', onConfirm } | { type: 'text', label }> }): HTMLDialogElement`. Kein Import aus dem Spiel.
- Produces: `count(app: string, event: string): void` → `navigator.sendBeacon(new URL('../zaehler.php', import.meta.url), \`${app}-${event}\`)`, Fehler still.

- [ ] **Step 1: Failing tests:** `counter`: URL endet auf `/zaehler.php` relativ zu `shared/` (Stub `navigator.sendBeacon`), Body `wuffwuff-start`; wirft nicht ohne `navigator`. `menu`: bestehende Menü-Erwartungen falls vorhanden; sonst Test, dass `menu.js` nichts ausserhalb `shared/` importiert.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Verschieben (`git mv`), Imports `../../shared/…`; `main.js` baut die bisherigen Zeilen (Ton, Ton testen, Automatische Pfoten, Übung wiederholen, Eine Grösse zurück, Fortschritt zurücksetzen, Gelöste Rätsel) mit gleichen Texten in gleicher Reihenfolge. `count('wuffwuff', …)`.
- [ ] **Step 4:** PASS, App-Verhalten im Browser (sand) unverändert. Commit `hold, sound, menu, counter nach shared/`.

### Task 5: Versions-Hash

**Files:**
- Create: `tools/version.mjs` (Hash-Funktion + CLI), `test/version.test.mjs`, `.gitattributes` (`* text=auto eol=lf`)
- Modify: `wuffwuff/js/version.js` (`export const INHALT = '<sha256, 12 Zeichen>'`), `package.json` (`"version": "node tools/version.mjs"`)

**Interfaces:**
- Produces: `contentHash(appDir: string): string` – liest `FILES` aus `<appDir>/sw.js`, sortiert, sha256 über Pfad+Inhalt, ohne `js/version.js`, erste 12 Hex-Zeichen.
- CLI: `npm run version` erhöht für jedes Spiel mit abweichendem Hash `APP_VERSION` um 1, setzt `INHALT` und `CACHE` in `sw.js`.

- [ ] **Step 1: Failing tests:** `INHALT stimmt für jedes Spiel` (alle Ordner mit `sw.js` ausser Wurzel); Temp-Kopie: Datei in `shared/` ändern → `contentHash` anders; `version.js` ändern → gleich.
- [ ] **Step 2:** FAIL. **Step 3:** Implementieren, `npm run version` einmal laufen lassen. **Step 4:** PASS. Commit `Versions-Hash: Änderung ohne neue Version fällt auf`.

### Task 6: Basis-CSS, Schrift, CSP, keine fremden Server

**Files:**
- Move: `wuffwuff/fonts/*` → `shared/fonts/`; allgemeiner Teil von `wuffwuff/css/app.css` → `shared/base.css`
- Modify: `wuffwuff/index.html` (CSP-`<meta>` nach `charset`, `base.css` + `app.css`, Inline-`style` am `<svg>` → CSS, og:url `https://wuffwuff.online/wuffwuff/`, og:image `…/wuffwuff/icons/icon-512.png`), `index.html` (Wurzel, CSP), `wuffwuff/sw.js` (FILES)
- Create: `test/site.test.mjs`

- [ ] **Step 1: Failing tests** in `test/site.test.mjs` über alle ausgelieferten `.html/.js/.css/.webmanifest` (ohne `test/`, `tools/`, `dev/`, `docs/`):
  - jede `.html` hat als erstes `<meta>` nach `charset` die CSP aus Global Constraints, wörtlich;
  - kein `<script>` mit Inhalt, kein `style=`, kein `<style>`;
  - kein `http(s)://` ausser `www.w3.org`, `github.com/danistra78/wuffwuff`, `wuffwuff.online` in `og:`-Meta;
  - Speicher-Schlüssel (Regex `KEY = '…'`) über alle Spiele eindeutig.
- [ ] **Step 2:** FAIL. **Step 3:** Umsetzen; `@font-face` in `base.css` mit `url(fonts/fredoka.woff2)`. **Step 4:** PASS.
- [ ] **Step 5 (manuell, sand + iPad):** `./deploy.sh wuffwuff -sand --branch feat/shared`; auf dem iPad: Ton (lösen, knurren), Muster, Elternmenü, ℹ️, offline. Keine CSP-Meldung in der Konsole. Commit `Basis-CSS, Schrift und CSP`.

### Task 7: Zähler in der Wurzel

**Files:**
- Move+Modify: `wuffwuff/zaehler.php` → `zaehler.php`
- Create: `test/zaehler.test.mjs`

- [ ] **Step 1: Failing test:** liest Regex aus `zaehler.php` (`preg_match('/…/'`), kompiliert in JS; akzeptiert `wuffwuff-neu`, `wuffwuff-start`, `wuffwuff-abschnitt-12`, `neu`, `start`, `abschnitt-3`; lehnt ab `game2-start` (unbekannt), `wuffwuff-abschnitt-123`, `../x`, leer. Prüft, dass der Log-Pfad `dirname(__DIR__, 2) . '/zaehler/zaehler.log'` lautet.
- [ ] **Step 2:** FAIL. **Step 3:** Regex `^(?:(wuffwuff)-)?(neu|start|abschnitt-[0-9]{1,2})$`; ohne Präfix gilt `wuffwuff`; Zeile `"$tag $app-$event\n"`; Deckel 10 MB wie bisher. **Step 4:** PASS. Commit `Zähler: eine Datei, Ereignisse pro Spiel`.
- [ ] **Step 5 (separat, /mnt/docker/stacks, nach Daniels OK):** `zaehlen.sh` liest `zaehler/zaehler.log` und zählt pro `<app>-<event>`; `deploy.sh` ergänzt `.htaccess` um `Header set Content-Security-Policy "frame-ancestors 'none'"`, `X-Content-Type-Options nosniff`, `Referrer-Policy no-referrer`, `Permissions-Policy "camera=(), microphone=(), geolocation=()"`; gleiche Header im Caddy-Snippet `(static)`.

### Task 8: Regeln und Texte

**Files:**
- Create: `CLAUDE.md` (Spec §9 wörtlich)
- Modify: `README.md` (github.io-Kopie entfernt, Aufbau mit Ordnern, DE/EN), `wuffwuff/js/info.js` (Hosting-Absatz ohne github.io, DE/EN/中文), `wuffwuff/test/info.test.mjs` falls Texte geprüft
- Verify: `npm test` PASS. Commit `CLAUDE.md, README und ℹ️ ohne github.io`.

### Abschluss

- [ ] Ganzer Branch: `npm test`, Code-Review und Sicherheits-Review (Skills), Befunde beheben.
- [ ] PR `feat/shared` → `main` (nach Merge von #27). Merge, `-test`-Deploy nur nach Daniels OK.
