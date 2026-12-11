import test from 'node:test';
import assert from 'node:assert/strict';
import { P4 } from './fixtures.mjs';
import { Game } from '../js/state.js';
import { restoreGame } from '../js/restore.js';
import { reset, pickPuzzle } from '../js/progress.js';
import { hint } from '../js/solver.js';
import { readFileSync } from 'node:fs';

// P4: Paar 0 = 14 → 10, Paar 1 = 0 → 6; Lösung: [14,15,11,10], [0,4,8,12,13,9,5,1,2,3,7,6]
const stroke = (g, cells) => { assert.ok(g.beginStroke(cells[0])); cells.slice(1).forEach((c) => g.moveStroke(c)); g.endStroke(); };

test('Stroke ist ein ↩️-Schritt, ↪️ stellt wieder her', () => {
  const g = new Game(P4);
  stroke(g, [14, 15, 11]);
  stroke(g, [11, 10]);
  assert.deepEqual(g.paths[0], [14, 15, 11, 10]);
  g.undo();
  assert.deepEqual(g.paths[0], [14, 15, 11]);
  g.undo();
  assert.deepEqual(g.paths[0], []);
  g.redo();
  assert.deepEqual(g.paths[0], [14, 15, 11]);
  stroke(g, [11, 10]);
  g.redo(); // neuer Zug leert ↪️
  assert.deepEqual(g.paths[0], [14, 15, 11, 10]);
});

test('Stroke ohne Änderung: kein Eintrag; Start auf leerem Feld: false', () => {
  const g = new Game(P4);
  assert.equal(g.beginStroke(5), false);
  stroke(g, [14, 15]);
  stroke(g, [15]); // wieder aufnehmen, nichts bewegt
  g.undo();
  assert.deepEqual(g.paths[0], []);
});

test('strokeEnd und onChange/unsubscribe', () => {
  const g = new Game(P4);
  let n = 0;
  const off = g.onChange(() => { n++; });
  assert.equal(g.strokeEnd(), -1);
  g.beginStroke(14); g.moveStroke(15);
  assert.equal(g.strokeEnd(), 15);
  g.endStroke();
  assert.equal(g.strokeEnd(), -1);
  assert.ok(n > 0);
  off(); const m = n;
  g.undo();
  assert.equal(n, m);
});

test('clear ist ein ↩️-Schritt', () => {
  const g = new Game(P4);
  stroke(g, [14, 15, 11, 10]);
  g.clear();
  assert.deepEqual(g.paths, [[], []]);
  g.undo();
  assert.deepEqual(g.paths[0], [14, 15, 11, 10]);
  g.clear(); g.clear(); g.undo(); g.undo(); // zweites clear ändert nichts
  assert.deepEqual(g.paths[0], []);
});

test('Review 4: setFillAll prüft Sieg neu', () => {
  const g = new Game(P4);
  stroke(g, [14, 15, 11, 10]);
  stroke(g, [0, 4, 5, 6]); // verbunden, aber Lücken
  assert.equal(g.solved, true);
  g.setFillAll(true);
  assert.equal(g.solved, false);
  g.setFillAll(false);
  assert.equal(g.solved, true);
});

test('onConnect: Stroke, Hint, Redo; nicht beim Lösen eines Weges', () => {
  const g = new Game(P4);
  const got = [];
  g.onConnect((k) => got.push(k));
  stroke(g, [14, 15, 11, 10]);
  assert.deepEqual(got, [0]);
  g.undo(); g.redo();
  assert.deepEqual(got, [0, 0]);
  g.apply(g.paths); // nichts
  assert.deepEqual(got, [0, 0]);
});

test('order: jüngstes Paar zuerst, alle Paare einmal', () => {
  const g = new Game(P4);
  assert.deepEqual(g.order, [0, 1]);
  stroke(g, [0, 4]);
  assert.deepEqual(g.order, [1, 0]);
  stroke(g, [14, 15]);
  assert.deepEqual(g.order, [0, 1]);
});

test('applyHint: step auf leerem Weg, step verlängert, error kürzt; je ein ↩️-Schritt', () => {
  const g = new Game(P4);
  g.applyHint({ type: 'step', k: 0, from: 14, cell: 15 });
  assert.deepEqual(g.paths[0], [14, 15]);
  g.applyHint({ type: 'step', k: 0, from: 15, cell: 11 });
  assert.deepEqual(g.paths[0], [14, 15, 11]);
  g.applyHint({ type: 'error', k: 0, keep: 1 });
  assert.deepEqual(g.paths[0], [14]);
  g.undo(); assert.deepEqual(g.paths[0], [14, 15, 11]);
  g.undo(); assert.deepEqual(g.paths[0], [14, 15]);
  g.undo(); assert.deepEqual(g.paths[0], []);
});

test('hint → applyHint löst das Rätsel', () => {
  const g = new Game(P4, undefined, true);
  for (let i = 0; i < 40 && !g.solved; i++) g.applyHint(hint(g.puzzle, g.paths, g.fillAll, g.order));
  assert.ok(g.solved);
});

test('toJSON: puzzle und paths', () => {
  const g = new Game(P4);
  stroke(g, [14, 15]);
  assert.deepEqual(JSON.parse(JSON.stringify(g)), { puzzle: P4, paths: [[14, 15], []] });
});

// restore
const pull = (f) => JSON.parse(readFileSync(new URL(`../puzzles/${f}`, import.meta.url), 'utf8'));
const pools = { 4: pull('tutorial.json'), 5: pull('5.json') };
const p5 = pools[5][0];

test('restore: ohne current frisches Rätsel; gültiges current wird übernommen', () => {
  const g0 = restoreGame(reset(), pools);
  assert.equal(g0.puzzle, pools[4][0]);
  const save = { ...reset(), section: 1, index: 2, settings: { sound: true, fillAll: true },
    current: { puzzle: p5, paths: [p5.solution[0], [], []] } };
  const g = restoreGame(save, pools);
  assert.equal(g.puzzle, p5);
  assert.deepEqual(g.paths[0], p5.solution[0]);
  assert.equal(g.fillAll, true);
});

test('Review 3: kaputtes current → neues Rätsel, Abschnitt/Index bleiben', () => {
  const [a, b] = p5.pairs;
  const bad = [
    [[99, 0], [], []],                      // Zelle ausserhalb
    [[], []],                               // falsche Paarzahl
    [[a[0], p5.solution[1][0]], [], []],    // Weg durch fremden Hund (Nachbarfeld nur, wenn benachbart)
    [[a[0], a[0]], [], []],                 // Wiederholung
    [[a[0], 'x'], [], []],
    [[a[0], p5.solution[0][2]], [], []],    // Sprung
    'kaputt',
  ];
  // echter Weg durch fremden Hund: Weg 0 läuft über den Start von Paar 1
  const through = [...p5.solution[0].slice(0, 2), b[0]];
  bad.push([through, [], []]);
  for (const paths of bad) {
    const save = { ...reset(), section: 1, index: 3, current: { puzzle: p5, paths } };
    const g = restoreGame(save, pools);
    assert.equal(g.puzzle, pickPuzzle(pools, 1, 3), JSON.stringify(paths));
    assert.deepEqual(g.paths, [[], [], []]);
    assert.equal(save.section, 1); assert.equal(save.index, 3);
  }
  const noPuzzle = { ...reset(), current: { puzzle: { n: 5 }, paths: [] } };
  assert.equal(restoreGame(noPuzzle, pools).puzzle, pools[4][0]);
});
