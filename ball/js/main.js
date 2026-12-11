// Spielablauf: Start- und Spielbildschirm, Wurf, Speichern, Hinweise, Ton, Elternmenü
import { Game } from './state.js';
import { createBoard } from './board.js';
import { hint } from './solver.js';
import { CURVE, MAX_SIZES, advance, stepBack, repeatTutorial, setMax, load, store, reset } from './progress.js';
import { restoreGame } from './restore.js';
import { initSound, bark, testSound } from '../../shared/sound.js';
import { openMenu } from '../../shared/menu.js';
import { startTutorial, twoBallIntro } from './tutorial.js';
import { onHold } from '../../shared/hold.js';
import { TEXTS } from './texts.js';
import { openInfo, icon } from '../../shared/info.js';
import { count as beacon } from '../../shared/counter.js';
import { APP_VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const LONG_PRESS_MS = 1000;
const PULSE_MS = 1800; // 💡 bei richtiger Stellung: so lange hüpft ▶

const pools = {};
let save = load();
// Noch kein Rätsel gespeichert = erster Start auf diesem Gerät (buildGame speichert sofort eins)
// Schreiben klappt nur, wenn localStorage nutzbar ist: sonst kein Zählen
const firstStart = !save.current && store(save);

// Anonymer Zähler (siehe zaehler.php)
const count = (event) => beacon('ball', event);
let game = null, board = null, solved = false;
let previewBoard = null;
let stopTutorial = null, playing = false, intro = false;
let hintSeq = 0; // jede Änderung macht ein laufendes 💡 ungültig

// Übungsführung beenden (Brett wird ersetzt, Startbildschirm, Lösung)
function endTutorial() {
  stopTutorial?.stop();
  stopTutorial = null;
}

function maybeTutorial() {
  endTutorial();
  if (playing && !solved && CURVE[save.section].tutorial && save.index < 3) {
    // Den Sieg erkennt der Wurf-Knopf (onThrow), auch einen der Vorführung nicht.
    // Während der Vorführung bleibt nur 🏠 aktiv: Knöpfe gesperrt, Brett nimmt kein Tippen an
    const onDemo = (busy) => { setBusy(busy); $('board').classList.toggle('locked', busy); };
    stopTutorial = startTutorial(board, game, save.index, { throwButton: $('throw'), onDemo });
  }
}

// Erstes Rätsel mit zwei oder mehr Bällen: Paare einmal vorstellen, dann gemerkt
async function maybeTwoBallIntro() {
  if (!playing || solved || intro || save.settings.twoBallSeen || game.puzzle.balls.length < 2) return;
  intro = true;
  try { await twoBallIntro(board, game); } finally { intro = false; }
  save = { ...save, settings: { ...save.settings, twoBallSeen: true } };
  store(save);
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
  const size = CURVE[save.section].count;
  const endless = size === Infinity || save.index >= size;
  const total = endless ? 5 : size;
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

// Während des Flugs: nur 🏠 bleibt aktiv
function setBusy(busy) {
  for (const id of ['undo', 'redo', 'clear', 'hint', 'throw']) $(id).disabled = busy;
}

// Neues Game samt Brett für den aktuellen Save aufbauen (altes Brett zuerst abbauen)
function buildGame() {
  hintSeq++;
  endTutorial();
  board?.destroy();
  game = restoreGame(save, pools);
  solved = false;
  board = createBoard($('board'), game, { onCatch: () => bark('happy') });
  $('next').hidden = true;
  $('throw').hidden = false;
  $('throw').classList.remove('pulse');
  setBusy(false);
  $('board').classList.remove('locked');
  game.onChange(onChange);
  renderDots();
  persist();
  maybeTutorial();
}

// Nach jeder Änderung speichern (auch nach jedem Wurf); nach dem Sieg nicht mehr: der Save ist schon weitergezählt
function onChange() {
  hintSeq++;
  $('throw').classList.remove('pulse');
  if (solved) return;
  persist();
}

// ▶: alle Bälle fliegen lassen; gelöst wird nur hier erkannt (nie durch Kippen, nie durch die Vorführung der Übung)
async function onThrow() {
  if (solved) return;
  const g = game, b = board;
  const flights = g.throwBalls();
  if (!flights) return;
  hintSeq++;
  setBusy(true);
  try {
    await b.animateThrow(flights);
  } finally {
    g.endThrow();
    if (g === game) setBusy(false);
  }
  if (g === game && g.solved) await onSolved();
}

// Letzter gezählter Abschnitt: kein doppeltes Zählen, wenn derselbe Abschnitt nochmals geschafft wird
let counted = null;

async function onSolved() {
  const done = save.section;
  save = advance(save);
  if (save.section !== done && counted !== done) { counted = done; count(`abschnitt-${done}`); }
  store(save);
  solved = true;
  endTutorial();
  hintSeq++;
  // per 🏠 weg während des Flugs: gleich das nächste Rätsel vorbereiten
  if (!playing) { buildGame(); renderPreview(); return; }
  $('board').classList.add('locked');
  $('throw').hidden = true;
  const g = game;
  await board.celebrate();
  // «weiter» erst nach der Freude, sonst überspringt ein hämmerndes Kind sie
  if (g === game && solved) $('next').hidden = false;
}

// 💡: falscher Spiegel wackelt, Geisterball zeigt den Weg, dann kippt der Spiegel; alles richtig: ▶ hüpft
async function showHint() {
  if (solved || game.throwing || intro) return;
  const h = hint(game.puzzle, game.ori);
  if (!h) return;
  if (h.type === 'throw') {
    const t = $('throw');
    t.classList.remove('pulse');
    void t.offsetWidth; // Animation neu starten
    t.classList.add('pulse');
    setTimeout(() => t.classList.remove('pulse'), PULSE_MS);
    return;
  }
  const seq = ++hintSeq;
  const g = game;
  await board.showHint(h);
  if (seq === hintSeq && g === game && !solved && !g.throwing && g.ori[h.mirror] !== h.value) g.flip(h.mirror);
}

function renderPreview() {
  previewBoard?.destroy();
  previewBoard = createBoard($('preview'), new Game(game.puzzle, game.ori), { interactive: false });
}

function showStart() {
  hintSeq++;
  playing = false;
  endTutorial();
  board?.skip(); // laufender Flug endet sofort
  if (solved) buildGame();
  renderPreview();
  show('start');
}

function startPlaying() {
  playing = true;
  if (solved) buildGame();
  show('game');
  maybeTutorial();
  maybeTwoBallIntro();
}

function nextPuzzle() {
  buildGame();
  maybeTwoBallIntro();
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
    store(save);
    if (key === 'sound' && value) bark('happy'); // Probeton beim Einschalten
  };
  openMenu({
    version: APP_VERSION,
    rows: [
      { type: 'toggle', label: 'Ton', checked: !!save.settings.sound, onChange: (v) => toggle('sound', v) },
      { type: 'button', label: 'Ton testen 🔊', onClick: testSound },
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

// Fehlerfall: grosser 🔄-Knopf lädt neu, nie ein leerer Bildschirm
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
    $('throw').addEventListener('click', () => onThrow().catch(showFailure));
    $('next').addEventListener('click', () => {
      try { nextPuzzle(); } catch (e) { showFailure(e); }
    });
    for (const id of ['undo', 'redo', 'clear']) {
      $(id).addEventListener('click', () => { if (!solved) game[id](); });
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
