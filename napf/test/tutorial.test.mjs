import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { demoPath, cutDemo, startTutorial, fillDemo } from '../js/tutorial.js';
import { Game } from '../js/state.js';

const tut = JSON.parse(readFileSync(new URL('../puzzles/tutorial.json', import.meta.url)));

test('demoPath: kürzester freier Weg vom Hund zum Napf, Kopie, keine fremden Endpunkte', () => {
  assert.deepEqual(demoPath(tut[0], 0), [0, 1, 2, 3]);
  assert.deepEqual(demoPath(tut[0], 1), [8, 9, 10, 11]);
  for (const p of tut) p.pairs.forEach(([dog, bowl], k) => {
    const d = demoPath(p, k);
    assert.equal(d[0], dog);
    assert.equal(d.at(-1), bowl);
    assert.ok(d.length <= p.solution[k].length);
    d.forEach((c, i) => {
      if (i) assert.equal(Math.abs((c % p.n) - (d[i - 1] % p.n)) + Math.abs(Math.floor(c / p.n) - Math.floor(d[i - 1] / p.n)), 1);
      const e = p.pairs.findIndex((q) => q.includes(c));
      assert.ok(e < 0 || e === k);
    });
  });
});

test('cutDemo: zweiter Weg endet auf einem Innenfeld des ersten', () => {
  const c = cutDemo(tut[1]);
  assert.deepEqual(c.first, [1, 5, 9, 13]);
  assert.deepEqual(c.second, [6, 5]);
  assert.equal(c.cutAt, 1);
  assert.equal(cutDemo(tut[0]), null); // gerade Wege kreuzen sich nicht
  for (const p of tut.slice(1)) {
    const d = cutDemo(p);
    assert.deepEqual(d.first, demoPath(p, 0));
    assert.equal(d.first[d.cutAt], d.second.at(-1));
    assert.ok(d.cutAt > 0 && d.cutAt < d.first.length - 1);
    assert.deepEqual(d.second.slice(0, -1), demoPath(p, 1).slice(0, d.second.length - 1));
    // kein früheres Feld von second grenzt an ein Innenfeld
    const adj = (a, b) => Math.abs((a % p.n) - (b % p.n)) + Math.abs(Math.floor(a / p.n) - Math.floor(b / p.n)) === 1;
    const inner = d.first.slice(1, -1);
    d.second.slice(0, -2).forEach((s) => assert.ok(!inner.some((i) => adj(s, i))));
  }
});

// Minimal-DOM: nur, was startTutorial am Overlay braucht
function fakeDoc() {
  const mk = (name) => {
    const e = { name, attrs: {}, children: [], parent: null, style: {}, textContent: '', removed: false };
    e.classList = { s: new Set(), add: (c) => e.classList.s.add(c), remove: (c) => e.classList.s.delete(c) };
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.append = (c) => { c.parent = e; e.children.push(c); };
    e.remove = () => { e.removed = true; e.parent?.children.splice(e.parent.children.indexOf(e), 1); e.parent = null; };
    e.replaceChildren = () => { e.children.forEach((c) => { c.parent = null; }); e.children = []; };
    return e;
  };
  const doc = { createElementNS: (_, n) => mk(n) };
  const overlay = mk('g');
  overlay.ownerDocument = doc;
  return overlay;
}

function setup(step) {
  mock.timers.enable({ apis: ['setTimeout'] });
  const overlay = fakeDoc();
  const board = { overlay, flash: () => {} };
  const puzzle = tut[step];
  const game = new Game(puzzle);
  const barks = [];
  return { overlay, board, game, barks, opts: { bark: () => barks.push(1), reduced: false } };
}

test('startTutorial Rätsel 1: Geister ändern game.paths nie, Hund bellt, stop() räumt auf', () => {
  const { overlay, board, game, barks, opts } = setup(0);
  const before = JSON.stringify(game.paths);
  const t = startTutorial(board, game, 0, opts);
  assert.ok(overlay.children.length > 0);
  mock.timers.tick(1000);
  assert.equal(JSON.stringify(game.paths), before);
  mock.timers.tick(2000);
  assert.equal(barks.length, 1);
  assert.equal(JSON.stringify(game.paths), before);
  t.stop();
  assert.equal(overlay.children.length, 0);
  mock.timers.tick(10000);
  assert.equal(barks.length, 1);
  mock.timers.reset();
});

test('stop() mittendrin bricht Timer ab', () => {
  const { overlay, board, game, barks, opts } = setup(0);
  const t = startTutorial(board, game, 0, opts);
  mock.timers.tick(300);
  t.stop();
  mock.timers.tick(10000);
  assert.equal(barks.length, 0);
  assert.equal(overlay.children.length, 0);
  mock.timers.reset();
});

test('erster Strich des Spielers beendet die Übung und ruft onStart', () => {
  const { overlay, board, game, opts } = setup(2);
  let started = 0;
  startTutorial(board, game, 2, { ...opts, onStart: () => { started++; } });
  assert.ok(overlay.children.length > 0);
  game.beginStroke(game.puzzle.pairs[0][0]);
  assert.equal(started, 1);
  assert.equal(overlay.children.length, 0);
  mock.timers.reset();
});

test('Rätsel 2: Schnitt zeigt gekürzten ersten Weg, ohne Ton, game.paths unverändert', () => {
  const { overlay, board, game, barks, opts } = setup(1);
  const t = startTutorial(board, game, 1, opts);
  mock.timers.tick(20000);
  assert.equal(barks.length, 0);
  assert.deepEqual(game.paths, [[], []]);
  t.stop();
  assert.equal(overlay.children.length, 0);
  mock.timers.reset();
});

test('fillDemo blinkt genau die leeren Felder', () => {
  const g = new Game(tut[0], [[0, 4], []]);
  let got;
  fillDemo({ flash: (c) => { got = c; } }, g);
  assert.deepEqual(got, [...Array(16).keys()].filter((i) => i !== 0 && i !== 4));
});
