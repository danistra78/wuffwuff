import test from 'node:test';
import assert from 'node:assert/strict';
import { P4, P6 } from './fixtures.mjs';
import { entry, fly, isSolved } from '../js/rules.js';

// Mini 3×3: Spiegel in der Mitte (4), Ball 0 von links in Zeile 1, Ball 1 von unten über Spalte 2.
// Ball 0 trifft mit Spiegel '/' hoch (Zelle 1), mit '\' runter (Zelle 7).
const MINI = {
  n: 3,
  balls: [{ side: 0, i: 1, dog: 0 }, { side: 3, i: 2, dog: 8 }],
  mirrors: [4], bushes: [],
};

test('entry: Startpunkt ausserhalb mit Richtung', () => {
  assert.deepEqual(entry(5, { side: 0, i: 2 }), { r: 2, c: -1, d: 0 });
  assert.deepEqual(entry(5, { side: 1, i: 3 }), { r: -1, c: 3, d: 1 });
  assert.deepEqual(entry(5, { side: 2, i: 1 }), { r: 1, c: 5, d: 2 });
  assert.deepEqual(entry(5, { side: 3, i: 4 }), { r: 5, c: 4, d: 3 });
});

test('P4: Lösung bringt den Ball zum Doggy', () => {
  const f = fly(P4, P4.solution, 0);
  assert.equal(f.end, 'dog');
  assert.equal(f.at, 8);
  assert.deepEqual(f.cells, [4, 5, 9, 8]);
});

test('P4: erster Spiegel gekippt, Ball landet im Busch', () => {
  const f = fly(P4, [1 - P4.solution[0], P4.solution[1]], 0);
  assert.equal(f.end, 'bush');
  assert.equal(f.at, 1);
});

test('Reflexion: Richtung 0 an / geht hoch, an \\ runter', () => {
  assert.deepEqual(fly(MINI, [0], 0).cells, [3, 4, 1]);
  assert.deepEqual(fly(MINI, [1], 0).cells, [3, 4, 7]);
});

test('fremder Doggy: wrongDog mit dessen Zelle', () => {
  const p = { n: 3, balls: [{ side: 0, i: 1, dog: 0 }, { side: 3, i: 2, dog: 5 }], mirrors: [], bushes: [] };
  const f = fly(p, [], 0);
  assert.equal(f.end, 'wrongDog');
  assert.equal(f.at, 5);
});

test('P6: beide Bälle fangen, gemeinsamer Spiegel in beiden Flügen', () => {
  const a = fly(P6, P6.solution, 0), b = fly(P6, P6.solution, 1);
  assert.equal(a.end, 'dog');
  assert.equal(b.end, 'dog');
  assert.ok(a.cells.includes(14) && b.cells.includes(14));
  assert.equal(a.at, 32);
  assert.equal(b.at, 17);
});

test('Rand: Ball verlässt das Gitter neben einem anderen Werfer, zählt als out', () => {
  const f = fly(P6, [0], 0); // fliegt oben in Spalte 2 hinaus, dort steht Werfer 1
  assert.equal(f.end, 'out');
  assert.equal(f.at, null);
  assert.deepEqual(f.cells.slice(-1), [2]);
  assert.equal(f.d, 3); // letzte Flugrichtung: hoch hinaus
});

test('offener Spiegel: open mit Index des ersten offenen Spiegels', () => {
  const p = { n: 5, balls: [{ side: 0, i: 1, dog: 0 }], mirrors: [6, 16, 13], bushes: [] };
  const f = fly(p, [1, null, null], 0);
  assert.equal(f.end, 'open');
  assert.equal(f.mirror, 1);
  assert.equal(f.at, null);
});

test('isSolved', () => {
  assert.equal(isSolved(P6, P6.solution), true);
  assert.equal(isSolved(P6, P6.start), false);
  assert.equal(isSolved(P4, P4.solution), true);
  assert.equal(isSolved(P4, P4.start), false);
});

test('Schutzgrenze maxSteps greift', () => {
  assert.equal(fly(P6, P6.solution, 0, 2).end, 'out');
  assert.equal(fly(P6, P6.solution, 0).end, 'dog');
});
