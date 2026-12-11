// Spielablauf: Start- und Spielbildschirm, Speichern, Hinweise, Ton, Elternmenü
import { Game } from './state.js';
import { createBoard } from './board.js';
import { hint } from './solver.js';
import { CURVE, MAX_SIZES, advance, stepBack, repeatTutorial, setMax, load, store, reset } from './progress.js';
import { restoreGame } from './restore.js';
import { initSound, bark, testSound } from '../../shared/sound.js';
import { openMenu } from '../../shared/menu.js';
import { startTutorial, fillDemo } from './tutorial.js';
import { onHold } from '../../shared/hold.js';
import { TEXTS } from './texts.js';
import { openInfo, icon } from '../../shared/info.js';
import { count as beacon } from '../../shared/counter.js';
import { APP_VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const LONG_PRESS_MS = 1000;
const HINT_DELAY_MS = 1100;

const pools = {};
let save = load();
// Noch kein Rätsel gespeichert = erster Start auf diesem Gerät (buildGame speichert sofort eins)
// Schreiben klappt nur, wenn localStorage nutzbar ist: sonst kein Zählen
const firstStart = !save.current && store(save);

// Anonymer Zähler (siehe zaehler.php)
const count = (event) => beacon('napf', event);
let game = null, board = null, solved = false, beforeSolve = null, hintTimer = 0;
let previewBoard = null, previewGame = null;
let stopTutorial = null, playing = false;

// Übungsführung beenden (Brett wird ersetzt, Startbildschirm, Lösung)
function endTutorial() {
  stopTutorial?.stop();
  stopTutorial = null;
}

function maybeTutorial() {
  endTutorial();
  if (playing && !solved && CURVE[save.section].tutorial && save.index < 3) {
    // onStart (jede Änderung am Spiel, auch ↩️/🧹): Spieler hat begonnen, die Übung hat sich selbst beendet
    stopTutorial = startTutorial(board, game, save.index, { bark: () => bark('happy'), onStart: () => { stopTutorial = null; } });
  }
}

async function loadPools() {
  const files = { 4: 'puzzles/tutorial.json', 5: 'puzzles/5.json', 6: 'puzzles/6.json', 7: 'puzzles/7.json', 8: 'puzzles/8.json', 9: 'puzzles/9.json' };
  await Promise.all(Object.entries(files).map(async ([n, url]) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    pools[n] = await res.json();
  }));
}

function persist() {
  save = { ...save, current: game.toJSON() };
  store(save);
}

// Punkte: Fortschritt im Abschnitt; endlos (9x9 oder Höchstgrösse erreicht) zeigt je 5 Rätsel
function renderDots() {
  const { count } = CURVE[save.section];
  const endless = count === Infinity || save.index >= count;
  const total = endless ? 5 : count;
  const filled = endless ? save.index % 5 : save.index;
  const dots = $('dots');
  dots.replaceChildren();
  // höchstens 5 Punkte pro Reihe, also bei 8 oder 10 zwei gleichmässige Reihen
  dots.style.setProperty('--cols', String(total > 5 ? Math.ceil(total / 2) : total));
  for (let i = 0; i < total; i++) {
    const d = document.createElement('span');
    d.className = i < filled ? 'dot on' : 'dot';
    dots.append(d);
  }
}

function show(screen) {
  $('start').hidden = screen !== 'start';
  $('game').hidden = screen !== 'game';
}

// Neues Game samt Brett für den aktuellen Save aufbauen (altes Brett zuerst abbauen)
function buildGame() {
  clearTimeout(hintTimer);
  endTutorial();
  board?.destroy();
  game = restoreGame(save, pools);
  solved = false;
  beforeSolve = null;
  board = createBoard($('board'), game);
  $('next').hidden = true;
  $('board').classList.remove('locked');
  game.onChange(onChange);
  game.onConnect(() => { if (!game.solved) bark('happy'); });
  renderDots();
  persist();
  // Schon gelöst gespeichert (z.B. Schalter geändert): sofort als gelöst behandeln, nie hängen bleiben
  if (game.solved) onSolved();
  maybeTutorial();
}

// Siegprüfung nach jeder Änderung, auch wenn «Alle Felder füllen» umgestellt wird
// Nach dem Sieg wird nichts mehr gespeichert: der Save ist schon weitergezählt und ohne laufendes Rätsel
function onChange() {
  clearTimeout(hintTimer); // ein wartendes 💡 gilt nicht mehr, sobald der Spieler etwas ändert
  if (solved) {
    if (!game.solved) onUnsolved();
    return;
  }
  persist();
  if (game.solved) onSolved();
}

function showSolved() {
  solved = true;
  endTutorial();
  clearTimeout(hintTimer);
  game.endStroke();
  $('board').classList.add('locked');
  setTimeout(() => { if (solved) $('next').hidden = false; }, 900);
}

// Letzter gezählter Abschnitt: Sieg zurücknehmen und neu lösen zählt nicht doppelt
let counted = null;

function onSolved() {
  beforeSolve = save;
  const done = save.section;
  save = advance(save);
  if (save.section !== done && counted !== done) { counted = done; count(`abschnitt-${done}`); }
  store(save);
  showSolved();
  board.celebrate();
  bark('happy');
}

// Schalter «Alle Felder füllen» an: das volle Brett fehlt noch, der Sieg war zu früh
function onUnsolved() {
  solved = false;
  if (beforeSolve) save = { ...beforeSolve, settings: save.settings, current: game.toJSON() };
  beforeSolve = null;
  store(save);
  $('next').hidden = true;
  $('board').classList.remove('locked');
}

function showHint() {
  if (solved) return;
  const h = hint(game.puzzle, game.paths, game.fillAll, game.order);
  if (!h) return;
  clearTimeout(hintTimer);
  if (h.type === 'error') {
    const bad = game.paths[h.k].slice(h.keep);
    board.flash(bad.length ? bad : game.paths[h.k].slice(-1));
  } else {
    board.flash([h.from, h.cell]);
  }
  const g = game;
  hintTimer = setTimeout(() => { if (g === game && !solved) game.applyHint(h); }, HINT_DELAY_MS);
}

function showStart() {
  clearTimeout(hintTimer);
  playing = false;
  endTutorial();
  if (solved) buildGame();
  previewBoard?.destroy();
  previewGame = new Game(game.puzzle, game.paths, game.fillAll);
  previewBoard = createBoard($('preview'), previewGame, { interactive: false });
  show('start');
}

function startPlaying() {
  playing = true;
  show('game');
  if (!solved && game.solved) onSolved();
  maybeTutorial();
}

// 🏠 im Spiel: kurzer Druck = Startbildschirm, 1 s = Elternmenü; ⚙️ unten am Start: 1 s = Elternmenü
function setupHome() {
  onHold($('home'), { ms: LONG_PRESS_MS, onTap: showStart, onLong: openParentMenu });
  onHold($('start-home'), { ms: LONG_PRESS_MS, onLong: openParentMenu });
}

// 🔄 am Start: ganz von vorne (zurück zur Übung), nur nach ✅; Einstellungen bleiben
function setupRestart() {
  $('restart').addEventListener('click', () => {
    confirmRestart(resetProgress);
  });
}

// Alles zurück auf Anfang, Einstellungen bleiben (🔄 am Start und Elternmenü)
function resetProgress() {
  save = { ...reset(), settings: save.settings };
  buildGame();
  showStart();
}

function confirmRestart(onYes) {
  const dlg = document.createElement('dialog');
  dlg.className = 'ask';
  dlg.setAttribute('aria-label', 'Ganz von vorne anfangen?');
  const q = document.createElement('div');
  q.className = 'ask-q';
  const txt = document.createElement('p');
  txt.className = 'ask-text';
  txt.textContent = 'Ganz von vorne anfangen? Alle gelösten Rätsel werden gelöscht.';
  q.append(icon('restart'), txt);
  const row = document.createElement('div');
  row.className = 'ask-row';
  const mk = (label, aria, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn big ${label}`;
    b.append(icon(label));
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => { dlg.close(); fn?.(); });
    return b;
  };
  const no = mk('no', 'Nein');
  // Fokus auf die sichere Wahl: ein versehentliches Enter löscht nichts
  no.autofocus = true;
  row.append(mk('yes', 'Ja, von vorne', onYes), no);
  dlg.append(q, row);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// «Alle Felder füllen» umgestellt: speichern, Spiel informieren (prüft den Sieg neu), beim ersten Mal die leeren Felder blinken lassen
function setFillAll(value) {
  const first = value && !save.settings.fillDemoSeen;
  save = { ...save, settings: { ...save.settings, fillAll: value, fillDemoSeen: save.settings.fillDemoSeen || first } };
  store(save);
  // Nur bei sichtbarem Spiel sofort neu prüfen; auf dem Startbild still umstellen (startPlaying prüft beim Öffnen)
  if ($('start').hidden) game.setFillAll(value);
  else { game.fillAll = value; previewGame.fillAll = value; }
  if (first) {
    if ($('start').hidden) { if (!solved) fillDemo(board, game); } else fillDemo(previewBoard, previewGame);
  }
}

function openParentMenu() {
  const apply = (next) => { save = { ...next, settings: save.settings }; };
  const rebuild = () => { buildGame(); showStart(); };
  const toggle = (key, value) => {
    save = { ...save, settings: { ...save.settings, [key]: value } };
    store(save);
    if (key === 'sound' && value) bark('happy'); // Probeton beim Einschalten
  };
  openMenu({
    version: APP_VERSION,
    rows: [
      { type: 'toggle', label: 'Ton', checked: !!save.settings.sound, onChange: (v) => toggle('sound', v) },
      { type: 'button', label: 'Ton testen 🔊', onClick: testSound },
      { type: 'toggle', label: 'Alle Felder füllen', checked: !!save.settings.fillAll, onChange: setFillAll },
      { type: 'button', label: 'Übung wiederholen', close: true, onClick() { apply(repeatTutorial(save)); rebuild(); } },
      { type: 'button', label: 'Eine Grösse zurück', close: true, onClick() { if (save.section === 0) return; apply(stepBack(save)); rebuild(); } },
      { type: 'select', label: 'Grösste Grösse', value: String(save.settings.maxN ?? ''),
        options: [['', 'Alle'], ...MAX_SIZES.slice(0, -1).map((n) => [String(n), `${n}×${n}`])],
        onChange(v) {
          const before = save.section;
          save = setMax(save, v ? Number(v) : undefined);
          store(save);
          if (save.section !== before) rebuild();
        } },
      { type: 'reset', onConfirm: resetProgress },
      { type: 'text', label: `Gelöste Rätsel: ${save.totalSolved}` },
    ],
  });
}

// Fehlerfall: grosser ▶️/🔄-Knopf lädt neu, nie ein leerer Bildschirm
function showFailure(e) {
  console.error(e);
  $('start').hidden = true;
  $('game').hidden = true;
  if ($('retry')) return;
  const b = document.createElement('button');
  b.id = 'retry';
  b.className = 'btn big retry';
  b.setAttribute('aria-label', 'Neu laden');
  b.append(icon('restart'));
  b.addEventListener('click', () => location.reload());
  document.body.append(b);
}

async function init() {
  try {
    initSound(() => save.settings.sound);
    await loadPools();
    buildGame();
    if (firstStart) count('neu');
    count('start');
    setupHome();
    setupRestart();
    $('info').addEventListener('click', () => openInfo({ texts: TEXTS }));
    $('play').addEventListener('click', startPlaying);
    $('next').addEventListener('click', () => {
      try { buildGame(); } catch (e) { showFailure(e); }
    });
    for (const id of ['undo', 'redo', 'clear']) {
      $(id).addEventListener('click', () => { if (!solved) { clearTimeout(hintTimer); game[id](); } });
    }
    $('hint').addEventListener('click', showHint);
    showStart();
  } catch (e) {
    showFailure(e);
  }
}

// Kein Pinch-Zoom (Safari-Gesten); das Elternmenü-<dialog> bleibt bedienbar (Tippen, keine Gesten nötig)
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault());
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('Service Worker:', e));
}

init();
