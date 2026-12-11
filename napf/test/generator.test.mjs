import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../../wuffwuff/js/generator.js';
import { generate, transform, canonical, selfTouches } from '../js/generator.js';
import { adjacent } from '../js/rules.js';
import { countCompletions, solveLogic } from '../js/solver.js';
import { P4, P5 } from './fixtures.mjs';

// Gültig: jedes Feld genau einmal, Wege zusammenhängend von Hund zu Napf
function assertValid(p) {
  const all = p.solution.flat();
  assert.equal(new Set(all).size, p.n * p.n);
  assert.equal(all.length, p.n * p.n);
  p.solution.forEach((path, k) => {
    assert.equal(path[0], p.pairs[k][0]);
    assert.equal(path[path.length - 1], p.pairs[k][1]);
    for (let i = 1; i < path.length; i++) assert.ok(adjacent(p.n, path[i - 1], path[i]));
  });
}

function generated(n, pairs, seed) {
  for (let s = seed; s < seed + 500; s++) {
    const p = generate(n, pairs, rng(s));
    if (p) return p;
  }
  throw new Error('kein Rätsel erzeugt');
}

test('generate 5×5/3: gültig, ohne Selbstberührung, eindeutig, logisch lösbar', () => {
  const p = generated(5, 3, 1);
  assert.equal(p.pairs.length, 3);
  assertValid(p);
  assert.equal(selfTouches(p), 0);
  assert.equal(countCompletions(p), 1);
  assert.equal(solveLogic(p).solved, true);
  p.solution.forEach((path) => assert.ok(path.length >= 3));
});

test('generate ist bei gleichem Seed reproduzierbar', () => {
  assert.deepEqual(generate(5, 3, rng(7)), generate(5, 3, rng(7)));
});

test('selfTouches zählt nur Berührungen nicht aufeinanderfolgender Felder', () => {
  assert.equal(selfTouches({ n: 3, solution: [[0, 1, 2], [3, 4, 5], [6, 7, 8]] }), 0);
  assert.equal(selfTouches(P5), 4);
  // 2×2-Schleife 0-1-3-2: nur die Felder 0 und 2 berühren sich ohne aufeinanderfolgend zu sein
  const loop = { n: 2, solution: [[0, 1, 3, 2]] };
  assert.equal(selfTouches(loop), 1);
});

test('transform: alle 8 Lagen sind gültig und eindeutig', () => {
  const p = generated(5, 3, 3);
  for (const base of [p, P4, P5]) {
    const seen = new Set();
    for (let t = 0; t < 8; t++) {
      const q = transform(base, t);
      assertValid(q);
      assert.equal(countCompletions(q), 1);
      seen.add(JSON.stringify(q.pairs));
      assert.equal(canonical(q), canonical(base));
    }
    assert.ok(seen.size > 1);
  }
});

test('transform: t = 0 ändert nichts, Paar-Reihenfolge wird um t rotiert', () => {
  assert.deepEqual(transform(P5, 0), P5);
  const q = transform(P5, 1);
  assert.equal(q.pairs.length, 3);
  // Paar 0 von q ist das um 90° gedrehte Paar 1 von P5: Zelle (r, c) -> (c, n-1-r)
  const rot = (c) => (c % P5.n) * P5.n + (P5.n - 1 - Math.floor(c / P5.n));
  assert.deepEqual(q.pairs[0], P5.pairs[1].map(rot));
  assert.deepEqual(q.solution[0], P5.solution[1].map(rot));
  assert.deepEqual(q.pairs[2], P5.pairs[0].map(rot));
});

test('canonical unterscheidet verschiedene Rätsel', () => {
  assert.notEqual(canonical(P4), canonical(P5));
});
