import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { P4, P6 } from './fixtures.mjs';
import { Game } from '../js/state.js';
import { restoreGame } from '../js/restore.js';
import { reset, pickPuzzle } from '../js/progress.js';

// P4: Lösung [1, 0], Start [0, 0]

test('flip, undo, redo', () => {
  const g = new Game(P4);
  assert.deepEqual(g.ori, [0, 0]);
  g.flip(0);
  assert.deepEqual(g.ori, [1, 0]);
  g.flip(1);
  g.undo();
  assert.deepEqual(g.ori, [1, 0]);
  g.undo();
  assert.deepEqual(g.ori, [0, 0]);
  g.undo(); // nichts mehr
  assert.deepEqual(g.ori, [0, 0]);
  g.redo();
  assert.deepEqual(g.ori, [1, 0]);
  g.flip(1); // neuer Zug leert redo
  g.redo();
  assert.deepEqual(g.ori, [1, 1]);
});

test('ori ist eine Kopie, Standard ist start', () => {
  const o = [1, 1];
  const g = new Game(P4, o);
  g.flip(0);
  assert.deepEqual(o, [1, 1]);
  assert.deepEqual(P4.start, [0, 0]);
});

test('clear ist ein ↩️-Schritt zurück zu start', () => {
  const g = new Game(P4);
  g.flip(0); g.flip(1);
  g.clear();
  assert.deepEqual(g.ori, [0, 0]);
  g.undo();
  assert.deepEqual(g.ori, [1, 1]);
  g.clear(); g.clear(); // zweites clear ändert nichts
  g.undo(); g.undo();
  assert.deepEqual(g.ori, [1, 0]);
});

test('solved nur durch Wurf, nicht durch Kippen', () => {
  const g = new Game(P4);
  g.flip(0);
  assert.deepEqual(g.ori, P4.solution);
  assert.equal(g.solved, false);
  const f = g.throwBalls();
  assert.equal(g.throwing, true);
  assert.equal(f.length, 1);
  assert.equal(f[0].end, 'dog');
  assert.equal(g.solved, false);
  g.endThrow();
  assert.equal(g.throwing, false);
  assert.equal(g.solved, true);
  g.endThrow(); // idempotent
  assert.equal(g.solved, true);
});

test('Fehlwurf: solved bleibt false', () => {
  const g = new Game(P4);
  g.throwBalls(); g.endThrow();
  assert.equal(g.solved, false);
  assert.equal(g.throwing, false);
});

test('zwei Bälle: solved nur wenn alle im Hund', () => {
  const g = new Game(P6);
  g.throwBalls(); g.endThrow();
  assert.equal(g.solved, false);
  g.flip(0);
  g.throwBalls(); g.endThrow();
  assert.equal(g.solved, true);
});

test('lastFlights: null nach flip/undo/redo/clear', () => {
  const g = new Game(P4);
  assert.equal(g.lastFlights, null);
  g.flip(0);
  g.throwBalls(); g.endThrow();
  assert.equal(g.lastFlights.length, 1);
  g.flip(1); assert.equal(g.lastFlights, null);
  g.throwBalls(); g.endThrow();
  g.undo(); assert.equal(g.lastFlights, null);
  g.throwBalls(); g.endThrow();
  g.redo(); assert.equal(g.lastFlights, null);
  g.throwBalls(); g.endThrow();
  g.clear(); assert.equal(g.lastFlights, null);
});

test('Review 3: während throwing ändert nichts den Zustand', () => {
  const g = new Game(P4);
  g.flip(0);
  g.flip(1);
  const flights = g.throwBalls();
  let n = 0;
  g.onChange(() => { n++; });
  g.flip(0); g.undo(); g.redo(); g.clear();
  assert.equal(g.throwBalls(), null);
  assert.deepEqual(g.ori, [1, 1]);
  assert.equal(g.lastFlights, flights);
  assert.equal(n, 0);
  g.endThrow();
  g.undo();
  assert.deepEqual(g.ori, [1, 0]);
});

test('onChange und unsubscribe', () => {
  const g = new Game(P4);
  let n = 0;
  const off = g.onChange(() => { n++; });
  g.flip(0);
  assert.equal(n, 1);
  off();
  g.flip(0);
  assert.equal(n, 1);
});

// restore
const pull = (f) => JSON.parse(readFileSync(new URL(`../puzzles/${f}`, import.meta.url), 'utf8'));
const pools = { 4: pull('tutorial.json'), 5: pull('5.json') };
const p5 = pools[5][0];

test('restore: ohne current frisches Rätsel; gültiges current wird übernommen', () => {
  assert.equal(restoreGame(reset(), pools).puzzle, pools[4][0]);
  const ori = p5.solution.map((v) => 1 - v);
  const g = restoreGame({ ...reset(), section: 1, index: 2, current: { puzzle: p5, ori } }, pools);
  assert.equal(g.puzzle, p5);
  assert.deepEqual(g.ori, ori);
});

test('Review 2: kaputtes current → neues Rätsel, Abschnitt/Index bleiben', () => {
  const m = p5.mirrors.length;
  const mut = (f) => { const p = structuredClone(p5); f(p); return p; };
  const cases = [
    { puzzle: p5, ori: new Array(m + 1).fill(0) },
    { puzzle: p5, ori: new Array(m - 1).fill(0) },
    { puzzle: p5, ori: Array.from({ length: m }, (_, i) => (i ? 0 : 2)) },
    { puzzle: p5, ori: 'x' },
    { puzzle: p5 },
    { puzzle: mut((p) => { p.balls = []; }), ori: p5.start },
    { puzzle: mut((p) => { p.mirrors[0] = 99; }), ori: p5.start },
    { puzzle: mut((p) => { p.bushes[0] = 25; }), ori: p5.start },
    { puzzle: mut((p) => { p.balls[0].dog = -1; }), ori: p5.start },
    { puzzle: mut((p) => { p.balls[0].side = 4; }), ori: p5.start },
    { puzzle: mut((p) => { p.balls[0].i = 5; }), ori: p5.start },
    { puzzle: mut((p) => { p.solution.pop(); }), ori: p5.start },
    { puzzle: mut((p) => { p.start[0] = 2; }), ori: p5.start },
    { puzzle: { n: 5 }, ori: [] },
  ];
  for (const current of cases) {
    const save = { ...reset(), section: 1, index: 3, current };
    const g = restoreGame(save, pools);
    assert.equal(g.puzzle, pickPuzzle(pools, 1, 3), JSON.stringify(current));
    assert.deepEqual(g.ori, g.puzzle.start);
    assert.equal(save.section, 1); assert.equal(save.index, 3);
  }
});
