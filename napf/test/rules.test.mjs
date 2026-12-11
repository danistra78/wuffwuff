import test from 'node:test';
import assert from 'node:assert/strict';
import { P4, P5 } from './fixtures.mjs';
import {
  ownerMap, emptyPaths, endpointOf, ownerOf, adjacent, isConnected, startAt, extend, isSolved,
} from '../js/rules.js';

// P4: Paar 0 = 14 → 10, Paar 1 = 0 → 6

test('Fixtures: Lösung deckt jedes Feld genau einmal und verbindet', () => {
  for (const p of [P4, P5]) {
    assert.deepEqual([...p.solution.flat()].sort((a, b) => a - b), [...Array(p.n * p.n).keys()]);
    p.solution.forEach((path, k) => assert.ok(isConnected(p, path, k)));
    assert.ok(isSolved(p, p.solution, true));
  }
});

test('ownerMap, endpointOf, ownerOf, adjacent', () => {
  assert.equal(ownerMap(P4)[5], 1);
  assert.equal(ownerMap(P4)[15], 0);
  assert.equal(endpointOf(P4, 10), 0);
  assert.equal(endpointOf(P4, 0), 1);
  assert.equal(endpointOf(P4, 5), -1);
  assert.equal(ownerOf([[14, 15], [0]], 15), 0);
  assert.equal(ownerOf([[14, 15], [0]], 3), -1);
  assert.ok(adjacent(4, 3, 7) && adjacent(4, 5, 6));
  assert.ok(!adjacent(4, 3, 4) && !adjacent(4, 0, 5) && !adjacent(4, 0, 2));
});

test('extend: verlängert, nur an benachbarte Felder', () => {
  const s = startAt(P4, emptyPaths(P4), 14);
  assert.deepEqual(s.paths[0], [14]);
  assert.deepEqual(extend(P4, s.paths, 0, 15)[0], [14, 15]);
  assert.equal(extend(P4, s.paths, 0, 11), s.paths); // schräg
  assert.equal(extend(P4, s.paths, 0, 3), s.paths); // weit weg
  assert.equal(extend(P4, emptyPaths(P4), 0, 15).length, 2); // leerer Weg: unverändert
});

test('extend: schneidet fremden Weg vor dem Feld ab', () => {
  const paths = [[14], [0, 4, 8, 12, 13, 9]];
  const out = extend(P4, paths, 0, 13);
  assert.deepEqual(out[0], [14, 13]);
  assert.deepEqual(out[1], [0, 4, 8, 12]);
  assert.deepEqual(paths, [[14], [0, 4, 8, 12, 13, 9]]); // Eingabe unverändert
});

test('extend: Schnitt am zweiten Feld lässt vom Fremdweg nur den Endpunkt', () => {
  const out = extend(P4, [[8], [0, 4]], 0, 4);
  assert.deepEqual(out[0], [8, 4]);
  assert.deepEqual(out[1], [0]);
});

test('extend: fremde Hunde und Näpfe sind gesperrt', () => {
  const p1 = [[14, 15, 11, 7], []];
  assert.equal(extend(P4, p1, 0, 6), p1); // Napf von Paar 1
  const p2 = [[10, 9, 8, 4], [0]];
  assert.equal(extend(P4, p2, 0, 0), p2); // Hund von Paar 1
  // eigenen Napf darf der Weg erreichen
  const q = [[14], [0, 4, 8, 12, 13, 9, 5, 1, 2, 3, 7]];
  assert.equal(extend(P4, q, 1, 6)[1].at(-1), 6);
});

test('extend: Verbinden, danach stoppt der Weg', () => {
  const paths = [[14, 15, 11], []];
  const done = extend(P4, paths, 0, 10);
  assert.deepEqual(done[0], [14, 15, 11, 10]);
  assert.ok(isConnected(P4, done[0], 0));
  assert.equal(extend(P4, done, 0, 9), done); // über den Napf hinaus
  assert.equal(extend(P4, done, 0, 6), done);
});

test('extend: Rückwischen kürzt, auch auf verbundenem Weg', () => {
  assert.deepEqual(extend(P4, [[14, 15, 11], []], 0, 15)[0], [14, 15]);
  const done = [[14, 15, 11, 10], []];
  assert.deepEqual(extend(P4, done, 0, 11)[0], [14, 15, 11]);
});

test('Start am Napf wie am Hund', () => {
  const s = startAt(P4, emptyPaths(P4), 10);
  assert.equal(s.k, 0);
  assert.deepEqual(s.paths[0], [10]);
  let p = extend(P4, s.paths, 0, 11);
  p = extend(P4, p, 0, 15);
  p = extend(P4, p, 0, 14);
  assert.deepEqual(p[0], [10, 11, 15, 14]);
  assert.ok(isConnected(P4, p[0], 0));
  assert.ok(!isConnected(P4, [14], 0));
  assert.ok(!isConnected(P4, [14, 15], 0));
});

test('startAt: Vorrang Ende, Wegfeld, Endpunkt, sonst null', () => {
  const done = [[14, 15, 11, 10], [0, 4]];
  const a = startAt(P4, done, 10); // Ende des verbundenen Wegs: nichts ändert sich
  assert.equal(a.paths, done);
  assert.equal(a.k, 0);
  const b = startAt(P4, done, 15); // Wegfeld: kürzen
  assert.deepEqual(b.paths[0], [14, 15]);
  assert.equal(b.k, 0);
  assert.deepEqual(b.paths[1], [0, 4]);
  const c = startAt(P4, [[], []], 6); // Endpunkt
  assert.deepEqual(c.paths[1], [6]);
  assert.equal(startAt(P4, done, 3), null);
  assert.equal(startAt(P4, [[], []], 3), null);
});

test('isSolved: Lösung, Lücke, unverbunden', () => {
  assert.equal(isSolved(P4, P4.solution, true), true);
  assert.equal(isSolved(P4, P4.solution, false), true);
  const gap = [[14, 15, 11, 10], [0, 1, 2, 3, 7, 6]];
  assert.equal(isSolved(P4, gap, false), true);
  assert.equal(isSolved(P4, gap, true), false);
  assert.equal(isSolved(P4, [P4.solution[0], P4.solution[1].slice(0, 5)], false), false);
  assert.equal(isSolved(P4, emptyPaths(P4), false), false);
});

test('P5: Lösung wird Schritt für Schritt gezeichnet', () => {
  let paths = emptyPaths(P5);
  P5.solution.forEach((sol, k) => {
    const s = startAt(P5, paths, sol[0]);
    paths = s.paths;
    for (const c of sol.slice(1)) paths = extend(P5, paths, k, c);
  });
  assert.deepEqual(paths, P5.solution);
  assert.ok(isSolved(P5, paths, true));
});
