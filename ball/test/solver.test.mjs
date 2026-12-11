import test from 'node:test';
import assert from 'node:assert/strict';
import { countSolutions, solveLogic, hint } from '../js/solver.js';
import { fly, isSolved } from '../js/rules.js';
import { P4, P6, P4U } from './fixtures.mjs';

test('countSolutions: eindeutige Rätsel', () => {
  assert.equal(countSolutions(P4), 1);
  assert.equal(countSolutions(P6), 1);
});

test('countSolutions: unbenutzter Spiegel gibt zwei Lösungen, limit bricht ab', () => {
  assert.equal(countSolutions(P4U), 2);
  assert.equal(countSolutions(P4U, 1), 1);
});

test('solveLogic löst P4 mit Tiefe 0', () => {
  const r = solveLogic(P4);
  assert.equal(r.solved, true);
  assert.equal(r.depth, 0);
  assert.equal(r.steps.length, P4.mirrors.length);
  for (const s of r.steps) assert.equal(s.value, P4.solution[s.mirror]);
});

test('solveLogic löst P6, Schritt über Ball 0', () => {
  const r = solveLogic(P6);
  assert.equal(r.solved, true);
  assert.deepEqual(r.steps, [{ mirror: 0, value: 1, depth: 0, ball: 0 }]);
});

test('solveLogic: unbenutzter Spiegel bleibt offen, zählt aber als gelöst', () => {
  const r = solveLogic(P4U);
  assert.equal(r.solved, true);
  assert.equal(r.steps.length, 2);
});

test('solveLogic ist unabhängig von der Ballreihenfolge', () => {
  const rev = { ...P6, balls: [...P6.balls].reverse() };
  const r = solveLogic(rev);
  assert.equal(r.solved, true);
  assert.equal(r.steps[0].value, 1);
});

test.todo('solveLogic: Fixture mit Tiefe 1 (Task 3)');
test.todo('hint auf 9×9 mit 14 Spiegeln < 100 ms (Task 3)');

test('hint(P6, start) kippt einen falschen Spiegel', () => {
  const h = hint(P6, P6.start);
  assert.equal(h.type, 'flip');
  assert.notEqual(P6.start[h.mirror], P6.solution[h.mirror]);
  assert.equal(h.value, P6.solution[h.mirror]);
});

test('hint wiederholt angewendet führt zur Lösung, ohne Richtiges zu kippen', () => {
  for (const [p, start] of [[P4, [0, 0]], [P4, [1, 1]], [P6, [0]]]) {
    const ori = [...start];
    let h;
    for (let guard = 0; (h = hint(p, ori)).type === 'flip' && guard < 20; guard++) {
      assert.notEqual(ori[h.mirror], p.solution[h.mirror]);
      ori[h.mirror] = h.value;
    }
    assert.equal(h.type, 'throw');
    assert.equal(isSolved(p, ori), true);
  }
});

test('hint(P6, solution) ist throw', () => {
  assert.equal(hint(P6, P6.solution).type, 'throw');
});

test('hint: unbenutzter Spiegel wird nie verlangt', () => {
  assert.equal(hint(P4U, [1, 0, 1]).type, 'throw');
  assert.equal(hint(P4U, [0, 0, 1]).mirror, 0);
});

test('hint: ghost gehört zum Ball des Schritts, endet am nächsten Spiegel', () => {
  const h = hint(P6, P6.start);
  const step = solveLogic(P6).steps[0];
  assert.deepEqual(h.ghost, fly(P6, [h.value], step.ball).cells);
  // Ball 0 mit '\' auf 14: runter 20, 26, 32 (Doggy), kein weiterer Spiegel
  assert.deepEqual(h.ghost, [12, 13, 14, 20, 26, 32]);
  const h4 = hint(P4, [0, 0]);
  // erster Schritt Spiegel 5 (Wert 1): Ball fliegt 4, 5, dann runter 9 (nächster Spiegel) und stoppt dort
  assert.equal(h4.mirror, 0);
  assert.deepEqual(h4.ghost, [4, 5, 9]);
});
