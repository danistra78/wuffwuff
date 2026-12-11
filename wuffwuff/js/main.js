// Spielablauf: Start- und Spielbildschirm, Speichern, Hinweise, Ton, Elternmenü
import { Game } from './state.js';
import { createBoard } from './board.js';
import { hint } from './solver.js';
import { CURVE, MAX_SIZES, advance, stepBack, repeatTutorial, setMax, load, store, reset } from './progress.js';
import { restoreGame } from './restore.js';
import { initSound, bark, testSound } from '../../shared/sound.js';
import { openMenu } from '../../shared/menu.js';
import { startTutorial } from './tutorial.js';
import { onHold } from '../../shared/hold.js';
import { TEXTS } from './info.js';
import { openInfo, icon } from '../../shared/info.js';
import { count as beacon } from '../../shared/counter.js';
import { APP_VERSION } from './version.js';
import { keyAction, moveCursor } from './keys.js';

const $ = (id) => document.getElementById(id);
const LONG_PRESS_MS = 1000;
const HINT_DELAY_MS = 1100;

const pools = {};
let save = load();
// Noch kein Rätsel gespeichert = erster Start auf diesem Gerät (buildGame speichert sofort eins)
// Schreiben klappt nur, wenn localStorage nutzbar ist: sonst kein Zählen
const firstStart = !save.current && store(save);

// Anonymer Zähler (siehe zaehler.php)
const count = (event) => beacon('wuffwuff', event);
let game = null, board = null, prevBad = new Set(), solved = false, hintTimer = 0;
let previewBoard = null;
let stopTutorial = null, playing = false, introSeen = null; // introSeen: Rätsel-ID, dessen Regel-Animation lief
let cursor = -1, keySwipe = false; // Tastatur: ausgewähltes Feld (-1 = noch keine Taste), Shift-Wisch offen

// Übungsführung beenden (Brett wird ersetzt, Startbildschirm, Lösung)
function endTutorial() {
  stopTutorial?.();
  stopTutorial = null;
}

function maybeTutorial() {
  endTutorial();
  if (playing && !solved && CURVE[save.section].tutorial && save.index < 3) {
    const id = game.puzzle.id;
    stopTutorial = startTutorial(board, game, save.index, { skipIntro: introSeen === id });
    introSeen = id;
  }
}

async function loadPools() {
  const files = { 4: 'puzzles/tutorial.json', 5: 'puzzles/5.json', 6: 'puzzles/6.json', 7: 'puzzles/7.json', 8: 'puzzles/8.json', 9: 'puzzles/9.json', 10: 'puzzles/10.json', 11: 'puzzles/11.json', 12: 'puzzles/12.json' };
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

// Punkte: Fortschritt im Abschnitt; endlos (12x12 oder Höchstgrösse erreicht) zeigt je 5 Rätsel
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
  introSeen = null;
  board?.destroy();
  game = restoreGame(save, pools);
  solved = false;
  prevBad = game.conflicts();
  board = createBoard($('board'), game);
  keySwipe = false;
  if (cursor >= 0) { cursor = Math.min(cursor, game.puzzle.n ** 2 - 1); board.setCursor(cursor); }
  $('next').hidden = true;
  $('board').classList.remove('locked');
  game.onChange(onChange);
  renderDots();
  persist();
  maybeTutorial();
}

function onChange() {
  if (solved) return;
  persist();
  const bad = game.conflicts();
  const fresh = [...bad].filter((i) => !prevBad.has(i));
  prevBad = bad;
  if (fresh.length) {
    board.wiggle(fresh);
    bark('grumble');
  }
  if (game.solved()) onSolved();
}

function onSolved() {
  solved = true;
  endTutorial();
  clearTimeout(hintTimer);
  const done = save.section;
  save = advance(save);
  if (save.section !== done) count(`abschnitt-${done}`);
  store(save);
  $('board').classList.add('locked');
  board.celebrate();
  bark('happy');
  setTimeout(() => { if (solved) $('next').hidden = false; }, 900);
}

function showHint() {
  if (solved) return;
  const h = hint(game);
  if (!h) return;
  clearTimeout(hintTimer);
  if (h.kind === 'error') {
    board.wiggle([h.cell]);
    board.pulse([h.cell]);
    return;
  }
  const { step } = h;
  board.pulse([...new Set([...step.unit, step.cell])]);
  const g = game;
  hintTimer = setTimeout(() => { if (g === game && !solved) game.set(step.cell, step.value); }, HINT_DELAY_MS);
}

function showStart() {
  clearTimeout(hintTimer);
  playing = false;
  endTutorial();
  if (solved) buildGame();
  previewBoard?.destroy();
  previewBoard = createBoard($('preview'), new Game(game.puzzle, Uint8Array.from(game.cells), game.autoMark), { interactive: false });
  show('start');
}

function startPlaying() {
  playing = true;
  show('game');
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

function openParentMenu() {
  const apply = (next) => { save = { ...next, settings: save.settings }; };
  const rebuild = () => { buildGame(); showStart(); };
  const toggle = (key, value) => {
    save = { ...save, settings: { ...save.settings, [key]: value } };
    if (key === 'autoMark') {
      game.autoMark = value;
      board.render();
      if (!$('start').hidden) showStart(); // Vorschau ist eine Kopie mit dem alten Wert
    }
    store(save);
    if (key === 'sound' && value) bark('happy'); // Probeton beim Einschalten
  };
  openMenu({
    version: APP_VERSION,
    rows: [
      { type: 'toggle', label: 'Ton', checked: !!save.settings.sound, onChange: (v) => toggle('sound', v) },
      { type: 'button', label: 'Ton testen 🔊', onClick: testSound },
      { type: 'toggle', label: 'Automatische Pfoten', checked: !!save.settings.autoMark, onChange: (v) => toggle('autoMark', v) },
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

// Tastatur (Desktop): ruft dieselben Funktionen wie Touch und die Knöpfe auf.
// Offener <dialog> oder Eingabefeld: Tasten gehören ihnen. Knopf mit Fokus: Enter/Leertaste bleiben beim Knopf.
function endKeySwipe() {
  if (keySwipe) game.endSwipe();
  keySwipe = false;
}

function onKey(e) {
  if (e.defaultPrevented || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const a = keyAction(e);
  if (!a) return;
  const onButton = !!e.target.closest?.('button');
  if (a.act === 'primary' && onButton) return;
  const moving = a.act === 'move' || a.act === 'swipe';
  if (e.repeat && !moving) { e.preventDefault(); return; }
  if (!$('start').hidden) {
    if (a.act !== 'primary') return;
    e.preventDefault();
    $('play').click();
    return;
  }
  if ($('game').hidden) return;
  e.preventDefault();
  if (!moving) endKeySwipe();
  if (a.act === 'home') return showStart();
  if (solved) { if (a.act === 'primary' && !$('next').hidden) $('next').click(); return; }
  if (stopTutorial?.skip()) return;
  if (a.act === 'undo' || a.act === 'redo' || a.act === 'hint') return $(a.act).click();
  if (moving && onButton) e.target.blur(); // Pfeil holt die Bedienung aufs Brett
  const n = game.puzzle.n;
  if (cursor < 0) cursor = 0; // erste Taste zeigt nur den Rahmen
  else if (a.act === 'primary') game.tap(cursor);
  else {
    if (a.act === 'swipe' && !keySwipe) { game.endSwipe(); game.beginSwipe(); game.swipeOver(cursor); keySwipe = true; }
    if (a.act === 'move') endKeySwipe();
    cursor = moveCursor(cursor, a.dx, a.dy, n);
    if (keySwipe) game.swipeOver(cursor);
  }
  board.setCursor(cursor);
}
document.addEventListener('keydown', onKey);
document.addEventListener('keyup', (e) => { if (e.key === 'Shift' && game) endKeySwipe(); });
window.addEventListener('blur', () => { if (game) endKeySwipe(); });

// Kein Pinch-Zoom (Safari-Gesten); das Elternmenü-<dialog> bleibt bedienbar (Tippen, keine Gesten nötig)
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault());
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('Service Worker:', e));
}

init();
