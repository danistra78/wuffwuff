import test from 'node:test';
import assert from 'node:assert/strict';
import { P4, P5 } from './fixtures.mjs';
import { emptyPaths, extend, isSolved, isConnected } from '../js/rules.js';
import { countCompletions, findCompletion, nextLogicStep, solveLogic, hint } from '../js/solver.js';

// Schritt von 💡 auf die Wege anwenden, wie es das Spiel täte
function apply(puzzle, paths, step) {
  const base = paths[step.k].length ? paths : paths.map((p, i) => (i === step.k ? [step.from] : p));
  const next = extend(puzzle, base, step.k, step.cell);
  assert.notEqual(next, base, 'Schritt muss zeichenbar sein');
  return next;
}

test('countCompletions: genau eine Lösung mit Füllregel', () => {
  assert.equal(countCompletions(P4), 1);
  assert.equal(countCompletions(P5), 1);
});

test('countCompletions: Budget überschritten gibt Infinity', () => {
  assert.equal(countCompletions(P5, 2, 3), Infinity);
});

test('countCompletions: zählt mehrere Lösungen bis zum Limit', () => {
  // 3×3, ein Paar Ecke → gegenüberliegende Ecke, Füllregel: mehrere Wege füllen alles
  const open = { id: 't', n: 3, pairs: [[0, 8]], solution: [[0, 1, 2, 5, 4, 3, 6, 7, 8]] };
  assert.equal(countCompletions(open, 10), 2);
  assert.equal(countCompletions(open, 1), 1);
});

test('findCompletion: leeres Brett, Präfix bleibt, null bei Blockade, undefined bei Budget', () => {
  const all = findCompletion(P5, emptyPaths(P5));
  all.forEach((p, k) => assert.ok(isConnected(P5, p, k)));
  assert.equal(new Set(all.flat()).size, all.flat().length);
  const detour = [[], [12, 7, 8], []];
  const f = findCompletion(P5, detour);
  assert.deepEqual(f[1].slice(0, 3), [12, 7, 8]);
  f.forEach((p, k) => assert.ok(isConnected(P5, p, k)));
  const blocked = [[10, 5, 0], [12, 11, 6, 7, 2], []];
  assert.equal(findCompletion(P5, blocked), null);
  assert.equal(findCompletion(P5, emptyPaths(P5), 1), undefined);
});

test('findCompletion: Weg ab dem Napf bleibt Präfix', () => {
  const f = findCompletion(P5, [[], [13, 8], []]);
  assert.deepEqual(f[1].slice(0, 2), [13, 8]);
  assert.ok(isConnected(P5, f[1], 1));
});

test('Regel 2: Ecke mit Kopf und einem leeren Nachbarn zieht den Kopf', () => {
  // Feld 15 (Ecke) hat nur Hund 14 und Feld 11 als Nachbarn
  assert.deepEqual(nextLogicStep(P4, emptyPaths(P4)), { k: 0, from: 14, cell: 15 });
});

test('Regel 1: Kopf mit einem einzigen Ausweg muss dorthin', () => {
  // Weg 0 steht bei 15, von dort geht es nur nach 11
  const paths = [[14, 15], []];
  assert.deepEqual(nextLogicStep(P4, paths), { k: 0, from: 15, cell: 11 });
});

test('nextLogicStep: Schritt nur am echten Wegende, auch ab dem Napf', () => {
  // Weg 0 steht am Napf 10; der Schritt muss dort ansetzen, nicht am Hund 14
  const s = nextLogicStep(P4, [[10], []]);
  assert.ok(s === null || s.k !== 0 || s.from === 10);
  // Weg 1 beginnt am Napf 6: 6 → 7 ist fest (Ecke 3 braucht 7), Anfang beim Napf
  const t = nextLogicStep(P4, [[], [6, 7, 3]]);
  assert.ok(t === null || t.k !== 1 || t.from === 3);
});

test('solveLogic löst die Fixtures; Probe-Schritte werden gezählt (Regel 3)', () => {
  assert.equal(solveLogic(P5).solved, true);
  const r = solveLogic(P4);
  assert.equal(r.solved, true);
  assert.ok(r.trials > 0, 'P4 braucht Regel 3');
});

test('solveLogic: nicht logisch lösbar gibt solved false', () => {
  // 3×3 mit mehreren Füll-Lösungen kann nicht eindeutig gelöst werden
  const open = { id: 't', n: 3, pairs: [[0, 8]], solution: [[0, 1, 2, 5, 4, 3, 6, 7, 8]] };
  assert.equal(solveLogic(open).solved, false);
});

test('hint: falscher Weg mit Füllregel gibt error mit gemeinsamem Präfix', () => {
  const paths = [[10, 15, 16], [], []];
  assert.deepEqual(hint(P5, paths, true, [0]), { type: 'error', k: 0, keep: 2 });
  const rev = [[], [], [18, 17, 12]]; // Napf-Seite, weicht bei 12 ab
  assert.deepEqual(hint(P5, rev, true, [2]), { type: 'error', k: 2, keep: 2 });
});

test('hint: Umkehrung der Lösung ist kein Fehler', () => {
  const paths = [[], [13, 8], []];
  const h = hint(P5, paths, true, [1]);
  assert.equal(h.type, 'step');
});

test('hint: erstes abweichendes k in order', () => {
  const paths = [[10, 11], [12, 11], []];
  assert.equal(hint(P5, paths, true, [1, 0]).k, 1);
  assert.equal(hint(P5, paths, true, [0, 1]).k, 0);
});

test('hint: gültiger Umweg ohne Füllregel bleibt Präfix', () => {
  const paths = [[], [12, 7, 8], []];
  const h = hint(P5, paths, false, [1]);
  assert.equal(h.type, 'step');
  assert.equal(h.k, 1);
  assert.equal(h.from, 8);
  const next = apply(P5, paths, h);
  assert.deepEqual(next[1].slice(0, 3), [12, 7, 8]);
  assert.ok(findCompletion(P5, next));
});

test('hint: blockierter Stand ohne Füllregel gibt error beim jüngsten Weg', () => {
  const paths = [[10, 5, 0], [12, 11, 6, 7, 2], []];
  // Dog 1 ist eingeschlossen; Kürzen von Weg 0 auf [10] löst es
  assert.deepEqual(hint(P5, paths, false, [0, 1]), { type: 'error', k: 0, keep: 1 });
  // Ist Weg 1 der jüngste, hilft sein Kürzen nicht; Fallback = Lösungspräfix
  assert.deepEqual(hint(P5, paths, false, [1, 0]), { type: 'error', k: 1, keep: 1 });
});

test('hint: gelöstes Brett gibt null', () => {
  assert.equal(hint(P5, P5.solution, true, []), null);
  assert.equal(hint(P5, P5.solution, false, []), null);
  const alt = [[10, 15, 20, 21, 22, 23, 24, 19, 14], [12, 7, 2, 3, 4, 9, 8, 13], [1, 0, 5, 6, 11, 16, 17, 18]];
  assert.ok(isSolved(P5, alt, true));
});

test('hint: wiederholt angewendet löst das Brett (beide Modi)', () => {
  for (const fill of [true, false]) {
    for (const p of [P4, P5]) {
      let paths = emptyPaths(p);
      for (let i = 0; i < 100 && !isSolved(p, paths, fill); i++) {
        const h = hint(p, paths, fill, [...p.pairs.keys()].reverse());
        assert.equal(h.type, 'step');
        paths = apply(p, paths, h);
      }
      assert.ok(isSolved(p, paths, fill));
    }
  }
});

test('hint: wiederholt von einem falschen Weg aus, error wird behoben', () => {
  let paths = [[10, 15, 16, 17], [], []];
  const h = hint(P5, paths, true, [0]);
  assert.equal(h.type, 'error');
  paths = paths.map((p, i) => (i === h.k ? p.slice(0, h.keep) : p));
  assert.equal(hint(P5, paths, true, [0]).type, 'step');
});

// Fixture kommt mit Task 6 (Generator)
test.todo('hint auf 9×9 mit 8 Paaren < 200 ms, lösbar und blockiert');
