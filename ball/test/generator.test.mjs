import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../../wuffwuff/js/generator.js';
import { generate, transform, canonical } from '../js/generator.js';
import { fly, isSolved } from '../js/rules.js';
import { countSolutions, solveLogic } from '../js/solver.js';
import { P4, P6 } from './fixtures.mjs';

const OPTS5 = { mirrorsMin: 2, mirrorsMax: 3, minDepth: 0, maxDepth: 0 };

function generated(n, balls, opts, seed) {
  const rand = rng(seed);
  for (let i = 0; i < 10000; i++) {
    const p = generate(n, balls, opts, rand);
    if (p) return p;
  }
  throw new Error('kein Rätsel erzeugt');
}

// Jeder Spiegel liegt auf dem Weg mindestens eines Balls, jeder Ball trifft einen Spiegel
function assertAllHit(p) {
  const hit = new Set();
  p.balls.forEach((_, k) => {
    const cells = fly(p, p.solution, k).cells.filter((c) => p.mirrors.includes(c));
    assert.ok(cells.length > 0, `Ball ${k} trifft einen Spiegel`);
    cells.forEach((c) => hit.add(c));
  });
  assert.equal(hit.size, p.mirrors.length);
}

test('generate 5×5/1: eindeutig, alle Spiegel getroffen, Start ungelöst', () => {
  const p = generated(5, 1, OPTS5, 1);
  assert.equal(p.n, 5);
  assert.equal(p.balls.length, 1);
  assert.ok(p.mirrors.length >= 2 && p.mirrors.length <= 3);
  assert.deepEqual(p.mirrors, [...p.mirrors].sort((a, b) => a - b));
  assert.equal(countSolutions(p), 1);
  assert.equal(isSolved(p, p.solution), true);
  assert.equal(isSolved(p, p.start), false);
  assert.equal(solveLogic(p).depth, 0);
  assert.equal(p.depth, 0);
  assertAllHit(p);
});

test('generate 7×7/3 mit Tiefe ≥ 1', () => {
  const p = generated(7, 3, { mirrorsMin: 6, mirrorsMax: 8, minDepth: 1, maxDepth: 3 }, 2);
  assert.ok(p.depth >= 1);
  assert.equal(solveLogic(p).depth, p.depth);
  assert.equal(countSolutions(p), 1);
  assertAllHit(p);
  const throwers = new Set(p.balls.map((b) => `${b.side},${b.i}`));
  assert.equal(throwers.size, 3);
});

test('generate ist bei gleichem Seed reproduzierbar', () => {
  assert.deepEqual(generated(6, 2, { mirrorsMin: 4, mirrorsMax: 5, minDepth: 0, maxDepth: 3 }, 7),
    generated(6, 2, { mirrorsMin: 4, mirrorsMax: 5, minDepth: 0, maxDepth: 3 }, 7));
});

test('transform: alle 8 Lagen gelöst/ungelöst/eindeutig, canonical gleich', () => {
  const g = generated(6, 2, { mirrorsMin: 4, mirrorsMax: 5, minDepth: 0, maxDepth: 3 }, 3);
  for (const base of [P4, P6, g]) {
    const seen = new Set();
    for (let t = 0; t < 8; t++) {
      const q = transform(base, t);
      assert.equal(isSolved(q, q.solution), true, `t=${t}`);
      assert.equal(isSolved(q, q.start), false, `t=${t}`);
      assert.equal(countSolutions(q), 1, `t=${t}`);
      assert.deepEqual(q.mirrors, [...q.mirrors].sort((a, b) => a - b));
      assert.equal(canonical(q), canonical(base));
      seen.add(JSON.stringify([q.balls, q.mirrors]));
    }
    assert.ok(seen.size > 1);
  }
});

test('transform: t = 0 ändert nichts', () => {
  assert.deepEqual(transform(P4, 0), P4);
  assert.deepEqual(transform(P6, 0), P6);
});

test('transform t = 1 (90°): Werfer side 0, i 1 -> side 1, Spalte 2; Stellungen gekippt', () => {
  const q = transform(P4, 1);
  // Zelle (r, c) -> (c, n-1-r)
  const rot = (c) => (c % 4) * 4 + (3 - Math.floor(c / 4));
  assert.deepEqual(q.balls, [{ side: 1, i: 2, dog: rot(8) }]);
  // 5 -> 6, 9 -> 5: aufsteigend [5, 6] = [alt 9, alt 5], Stellungen gekippt
  assert.deepEqual(q.mirrors, [5, 6]);
  assert.deepEqual(q.solution, [1 - P4.solution[1], 1 - P4.solution[0]]);
  assert.deepEqual(q.start, [1 - P4.start[1], 1 - P4.start[0]]);
  assert.deepEqual(q.bushes, [rot(1)]);
});

test('transform t = 4 (nur Spiegelung): side 0 -> side 2, Stellungen gekippt', () => {
  const q = transform(P4, 4);
  assert.deepEqual(q.balls, [{ side: 2, i: 1, dog: 11 }]);
  assert.deepEqual(q.mirrors, [6, 10]);
  assert.deepEqual(q.solution, [0, 1]);
});

test('transform t = 2 (180°): Stellungen bleiben, Ballreihenfolge rotiert', () => {
  const q = transform(P6, 2);
  const rot2 = (c) => 35 - c;
  // 2 Bälle, um 2 rotiert: gleiche Reihenfolge
  assert.deepEqual(q.balls, [{ side: 2, i: 3, dog: rot2(32) }, { side: 3, i: 3, dog: rot2(17) }]);
  assert.deepEqual(q.solution, P6.solution);
  const q1 = transform(P6, 1);
  assert.equal(q1.balls[0].dog, (17 % 6) * 6 + (5 - Math.floor(17 / 6)));
});

test('canonical unterscheidet verschiedene Rätsel', () => {
  assert.notEqual(canonical(P4), canonical(P6));
});
