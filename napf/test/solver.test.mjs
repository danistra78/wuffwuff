import test from 'node:test';
import assert from 'node:assert/strict';
import { P4, P5 } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
import { rng } from '../../wuffwuff/js/generator.js';
import { emptyPaths, extend, isSolved, isConnected, adjacent } from '../js/rules.js';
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
  assert.deepEqual(nextLogicStep(P4, [[10], []]), { k: 0, from: 10, cell: 11 });
  // Weg 1 beginnt am Napf 6: 6 → 7 ist fest (Ecke 3 braucht 7), Anfang beim Napf
  assert.deepEqual(nextLogicStep(P4, [[], [6, 7, 3]]), { k: 1, from: 3, cell: 2 });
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

test('hint ohne Füllregel: leeres Brett, gerade Strecke statt Schlange (t-1)', () => {
  const t1 = JSON.parse(readFileSync(new URL('../puzzles/tutorial.json', import.meta.url)))[0];
  let paths = emptyPaths(t1);
  const walked = [];
  for (let i = 0; i < 3; i++) {
    const h = hint(t1, paths, false, []);
    assert.equal(h.type, 'step');
    assert.equal(h.k, 0);
    walked.push(h.cell);
    paths = apply(t1, paths, h);
  }
  assert.deepEqual(walked, [1, 2, 3]);
  assert.deepEqual(paths[0], [0, 1, 2, 3]);
});

test('hint ohne Füllregel: kürzester Weg nur, wenn das Brett lösbar bleibt', () => {
  const h = hint(P5, emptyPaths(P5), false, []);
  assert.equal(h.type, 'step');
  const next = apply(P5, emptyPaths(P5), h);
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
  // Andere Verbindung, die nicht alle Felder füllt: gilt nur ohne Füllregel als gelöst
  const alt = [[10, 15, 20, 21, 22, 23, 24, 19, 14], [12, 13], [1, 2, 3, 8, 7, 6, 11, 16, 17, 18]];
  assert.notDeepEqual(alt, P5.solution);
  assert.ok(isSolved(P5, alt, false));
  assert.ok(!isSolved(P5, alt, true));
  assert.equal(hint(P5, alt, false, []), null);
  assert.equal(hint(P5, alt, true, []).type, 'error');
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

test('hint: Budget aufgebraucht gibt zuerst einen Schritt auf der Lösung, ohne Weg zu kürzen', () => {
  // Weg 1 ist ein gültiger Umweg; Paar 0 ist offen und leer, sein erster Lösungsschritt ist frei
  const paths = [[], [12, 7, 8], []];
  assert.equal(findCompletion(P5, paths, 1), undefined);
  assert.deepEqual(hint(P5, paths, false, [1], 1), { type: 'step', k: 0, from: 10, cell: 15 });
  // Weg 0 ist Präfix der Lösung und hat Vorrang vor leeren Wegen weiter hinten in order
  const next = hint(P5, [[10, 15], [12, 7, 8], []], false, [1, 0], 1);
  assert.deepEqual(next, { type: 'step', k: 0, from: 15, cell: 20 });
});

test('hint: Budget aufgebraucht und kein Weg auf der Lösung: Weg auf das Lösungspräfix kürzen', () => {
  const paths = [[10, 5], [12, 11], [1, 6]];
  assert.deepEqual(hint(P5, paths, false, [1], 1), { type: 'error', k: 1, keep: 1 });
});

// Zustände auf einem 9×9-Rätsel: zufälliger Fehlweg eines Paars, lösbar oder blockiert
function wrongWalks(puzzle, seed, tries) {
  const { n } = puzzle, rand = rng(seed), out = { solvable: [], blocked: [] };
  const nbs = (c) => [c - n, c - 1, c + 1, c + n].filter((d) => d >= 0 && d < n * n && adjacent(n, c, d));
  for (let t = 0; t < tries; t++) {
    const k = Math.floor(rand() * puzzle.pairs.length);
    const paths = emptyPaths(puzzle);
    paths[k] = [puzzle.pairs[k][0]];
    for (let s = 2 + Math.floor(rand() * 6); s > 0; s--) {
      const used = paths.flat();
      const o = nbs(paths[k].at(-1)).filter((c) => !used.includes(c) && !puzzle.pairs.flat().includes(c));
      if (!o.length) break;
      paths[k] = [...paths[k], o[Math.floor(rand() * o.length)]];
    }
    const f = findCompletion(puzzle, paths);
    if (f) out.solvable.push({ k, paths });
    else if (f === null) out.blocked.push({ k, paths });
  }
  return out;
}

test('hint auf 9×9 mit 8 Paaren < 200 ms, lösbar und blockiert (ohne Füllregel)', () => {
  const list = JSON.parse(readFileSync(new URL('../puzzles/9.json', import.meta.url), 'utf8'));
  let solvable = 0, blocked = 0;
  for (const i of [0, 25, 35, 50, 60, 90]) {
    const p = list[Math.min(i, list.length - 1)];
    const w = wrongWalks(p, 5, 30);
    for (const [kind, states] of [['lösbar', w.solvable], ['blockiert', w.blocked]]) {
      for (const { k, paths } of states.slice(0, 3)) {
        const t0 = performance.now();
        const h = hint(p, paths, false, [k]);
        const ms = performance.now() - t0;
        assert.ok(ms < 200, `${p.id} ${kind}: ${ms.toFixed(0)} ms`);
        assert.ok(h && (h.type === 'step' || h.type === 'error'));
        if (kind === 'lösbar') solvable++; else blocked++;
      }
    }
  }
  assert.ok(solvable > 0 && blocked > 0, `lösbar ${solvable}, blockiert ${blocked}`);
});
