import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startTutorial, twoBallIntro } from '../js/tutorial.js';
import { Game } from '../js/state.js';
import { hint } from '../js/solver.js';
import { fly } from '../js/rules.js';

const tut = JSON.parse(readFileSync(new URL('../puzzles/tutorial.json', import.meta.url)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('hint: in allen drei Übungen ist der erste Schritt ein Spiegel, in Übung 1 Spiegel 0', () => {
  tut.forEach((p) => assert.equal(hint(p, p.start).type, 'flip'));
  assert.equal(hint(tut[0], tut[0].start).mirror, 0);
  // Übung 1: Start schickt den Ball in den Busch
  assert.equal(fly(tut[0], tut[0].start, 0).end, 'bush');
});

// Minimal-DOM für den Wurf-Knopf und den Geister-Finger
function fakeButton() {
  const doc = {
    body: { children: [], append(c) { c.parent = this; this.children.push(c); } },
    createElement: () => {
      const e = { style: {}, textContent: '', classList: { add() {} }, attrs: {}, setAttribute(k, v) { e.attrs[k] = v; } };
      e.remove = () => { e.removed = true; const b = doc.body.children; const i = b.indexOf(e); if (i >= 0) b.splice(i, 1); };
      return e;
    },
  };
  const listeners = {};
  return {
    ownerDocument: doc,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 40, height: 40 }),
    addEventListener: (t, f) => { listeners[t] = f; },
    removeEventListener: (t) => { delete listeners[t]; },
    listeners,
    fingers: () => doc.body.children,
  };
}

function setup(step) {
  const game = new Game(tut[step]);
  const log = [];
  const board = {
    animateThrow: async (fl) => { log.push(['throw', fl.map((f) => f.end).join()]); await sleep(1); },
    celebrate: async () => { log.push(['celebrate']); },
    pointAt: (t, j) => log.push(['point', t, j]),
  };
  const throwButton = fakeButton();
  const barks = [];
  let done = 0;
  const opts = { throwButton, bark: () => barks.push(1), onDone: () => { done++; }, speed: 0 };
  return { game, board, log, throwButton, barks, opts, done: () => done };
}

// Kind tippt ▶ und wartet auf den Flug
async function childThrow(game, board) {
  const fl = game.throwBalls();
  await board.animateThrow(fl);
  game.endThrow();
}

test('Schritt 0: Demo wirft in den Busch, kippt, trifft, bellt; danach wieder Start, Hand auf Spiegel', async () => {
  const { game, board, log, barks, opts, throwButton } = setup(0);
  const t = startTutorial(board, game, 0, opts);
  await sleep(60);
  assert.deepEqual(log.filter((l) => l[0] === 'throw').map((l) => l[1]), ['bush', 'dog']);
  assert.equal(barks.length, 1);
  assert.deepEqual(game.ori, tut[0].start);
  assert.equal(game.solved, false);
  assert.deepEqual(log.at(-1), ['point', 'mirror', 0]);
  assert.equal(game.throwing, false);
  t.stop();
  assert.equal(throwButton.fingers().length, 0);
});

test('Schritt 0: Kind löst danach selbst, onDone einmal', async () => {
  const { game, board, opts } = setup(0);
  let done = 0;
  startTutorial(board, game, 0, { ...opts, onDone: () => { done++; } });
  await sleep(60);
  game.flip(0);
  await childThrow(game, board);
  assert.equal(game.solved, true);
  assert.equal(done, 1);
});

test('Schritt 1: Hand auf erstem falschen Spiegel, nach dem Kippen Finger über ▶', async () => {
  const { game, board, log, throwButton, opts } = setup(1);
  const t = startTutorial(board, game, 1, opts);
  const h = hint(tut[1], tut[1].start);
  assert.deepEqual(log[0], ['point', 'mirror', h.mirror]);
  assert.equal(throwButton.fingers().length, 0);
  game.flip(h.mirror);
  assert.equal(throwButton.fingers().length, 1);
  const f = throwButton.fingers()[0];
  assert.equal(f.textContent, '👆');
  assert.equal(f.style.left, '30px'); // Mitte des Knopfs
  throwButton.listeners.click(); // Kind tippt ▶: Finger weg
  assert.equal(throwButton.fingers().length, 0);
  t.stop();
});

test('Fehlwurf: Hand zeigt nach dem Wurf wieder auf einen falschen Spiegel', async () => {
  const { game, board, log, opts } = setup(2);
  startTutorial(board, game, 2, opts);
  // Übung 3: Start [0,1]; nur Spiegel 0 kippen -> [1,1], Ball fliegt hinaus
  game.flip(0);
  log.length = 0;
  await childThrow(game, board);
  assert.equal(game.solved, false);
  assert.equal(game.lastFlights[0].end, 'out');
  assert.deepEqual(log.filter((l) => l[0] === 'point'), [['point', 'mirror', hint(tut[2], game.ori).mirror]]);
  assert.equal(hint(tut[2], game.ori).mirror, 1);
});

// main.js sperrt bei onDemo(true) alle Eingaben ausser 🏠 (Knöpfe disabled, Brett .locked)
test('Schritt 0: onDemo sperrt von Anfang bis Ende der Vorführung', async () => {
  const { game, board, log, opts } = setup(0);
  const calls = [];
  startTutorial(board, game, 0, { ...opts, onDemo: (b) => calls.push([b, log.length]) });
  assert.deepEqual(calls, [[true, 0]]); // gesperrt vor dem ersten Wurf
  await sleep(60);
  assert.equal(calls.length, 2);
  assert.equal(calls[1][0], false);
  assert.ok(calls[1][1] >= 3, 'erst nach beiden Würfen und dem Jubel frei');
  assert.deepEqual(game.ori, tut[0].start);
});

test('Schritt 0: stop() mitten in der Demo gibt sofort frei, nur einmal', async () => {
  const { game, board, opts } = setup(0);
  const calls = [];
  const t = startTutorial(board, game, 0, { ...opts, speed: 1, onDemo: (b) => calls.push(b) });
  await sleep(10);
  t.stop();
  assert.deepEqual(calls, [true, false]);
  await sleep(50);
  assert.deepEqual(calls, [true, false]);
});

test('Schritte 1 und 2: keine Sperre', () => {
  const { game, board, opts } = setup(1);
  const calls = [];
  startTutorial(board, game, 1, { ...opts, onDemo: (b) => calls.push(b) }).stop();
  assert.deepEqual(calls, []);
});

test('stop() mitten in der Demo: Brett wieder auf Start, Stapel leer', async () => {
  const { game, board, opts } = setup(0);
  const t = startTutorial(board, game, 0, { ...opts, speed: 1 });
  await sleep(1900); // nach dem ersten Wurf, vor dem Kippen
  t.stop();
  await sleep(2500);
  assert.deepEqual(game.ori, tut[0].start);
  assert.equal(game.undoStack.length, 0);
  assert.equal(game.redoStack.length, 0);
});

test('stop() mitten in der Demo: nichts mehr, Zustand ruhig', async () => {
  const { game, board, log, barks, opts, throwButton } = setup(0);
  const t = startTutorial(board, game, 0, { ...opts, speed: 1 });
  await sleep(10);
  t.stop();
  const n = log.length;
  await sleep(2500);
  assert.equal(log.length, n);
  assert.equal(barks.length, 0);
  assert.equal(throwButton.fingers().length, 0);
  assert.equal(game.throwing, false);
});

test('twoBallIntro: Paare blinken nacheinander, jedes einmal', async () => {
  const order = [];
  const two = { puzzle: { balls: [{}, {}] } };
  await twoBallIntro({ blinkPair: async (k) => { order.push(`start${k}`); await sleep(2); order.push(`end${k}`); } }, two);
  assert.deepEqual(order, ['start0', 'end0', 'start1', 'end1']);
});
