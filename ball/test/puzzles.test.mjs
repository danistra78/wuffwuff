import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { canonical, transform } from '../js/generator.js';
import { fly, isSolved } from '../js/rules.js';
import { countSolutions, solveLogic } from '../js/solver.js';

const dir = new URL('../puzzles/', import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
// Datei: Grösse, Bälle, Spiegel, Tiefe, Anzahl
const files = {
  'tutorial.json': { n: 4, balls: [1, 1], mirrors: [1, 2], depth: [0, 0], count: 3 },
  '5.json': { n: 5, balls: [2, 2], mirrors: [4, 6], depth: [0, 0], count: 30 },
  '6.json': { n: 6, balls: [2, 3], mirrors: [6, 9], depth: [0, 3], count: 40, deepAt: 1 },
  '7.json': { n: 7, balls: [3, 3], mirrors: [8, 11], depth: [1, 3], count: 40 },
  '8.json': { n: 8, balls: [3, 4], mirrors: [10, 15], depth: [1, 3], count: 40 },
  '9.json': { n: 9, balls: [4, 4], mirrors: [13, 16], depth: [1, 3], count: 60, deepAt: 2 },
};
const within = (x, [lo, hi]) => x >= lo && x <= hi;

test('puzzles/: genau die erwarteten Dateien', () => {
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(files).sort());
});

for (const [file, spec] of Object.entries(files)) {
  test(`puzzles/${file}: ${spec.count} gültige Rätsel ${spec.n}×${spec.n}`, () => {
    const list = load(file);
    assert.equal(list.length, spec.count);
    const canon = new Set(), ids = new Set();
    let mirrors = 0;
    list.forEach((p) => {
      const m = p.mirrors.length;
      assert.equal(p.n, spec.n, p.id);
      assert.ok(within(p.balls.length, spec.balls), p.id);
      assert.ok(within(m, spec.mirrors), p.id);
      assert.ok(within(p.depth, spec.depth), p.id);
      assert.deepEqual(p.mirrors, [...p.mirrors].sort((a, b) => a - b), p.id);
      assert.equal(p.solution.length, m, p.id);
      assert.equal(p.start.length, m, p.id);
      assert.equal(new Set(p.balls.map((b) => `${b.side},${b.i}`)).size, p.balls.length, `${p.id} Werfer verschieden`);
      assert.equal(isSolved(p, p.solution), true, p.id);
      assert.equal(isSolved(p, p.start), false, p.id);
      assert.equal(countSolutions(p), 1, p.id);
      const r = solveLogic(p);
      assert.equal(r.solved, true, p.id);
      assert.equal(r.depth, p.depth, p.id);
      // jeder Ball trifft mindestens einen Spiegel
      p.balls.forEach((_, k) => assert.ok(fly(p, p.solution, k).cells.some((c) => p.mirrors.includes(c)), `${p.id} Ball ${k}`));
      // nach Spiegelzahl sortiert (gemischte Dateien: je Tiefe-Gruppe)
      if (!spec.deepAt) { assert.ok(m >= mirrors, `${p.id} nach Spiegelzahl sortiert`); mirrors = m; }
      ids.add(p.id);
      canon.add(canonical(p));
    });
    assert.equal(canon.size, list.length, 'keine Dubletten');
    assert.equal(ids.size, list.length, 'ids eindeutig');
  });
}

test('puzzles: Symmetrien erhalten Lösung, Tiefe und Sortierung', () => {
  for (const file of Object.keys(files)) {
    for (const p of load(file)) {
      for (let t = 0; t < 8; t++) {
        const q = transform(p, t);
        assert.deepEqual(q.mirrors, [...q.mirrors].sort((a, b) => a - b), `${p.id} t=${t}`);
        assert.equal(isSolved(q, q.solution), true, `${p.id} t=${t}`);
        assert.equal(isSolved(q, q.start), false, `${p.id} t=${t}`);
        const r = solveLogic(q);
        assert.equal(r.solved, true, `${p.id} t=${t}`);
        assert.equal(r.depth, p.depth, `${p.id} t=${t}`);
      }
    }
  }
});

// Gemischte Dateien: leichtere und schwerere Rätsel abwechselnd, je etwa die Hälfte,
// damit pickPuzzle (shared/progress.js, unterer Teil des Vorrats) beide Sorten zieht
for (const [file, spec] of Object.entries(files).filter(([, s]) => s.deepAt)) {
  test(`${file}: Tiefe < ${spec.deepAt} und >= ${spec.deepAt} abwechselnd, je etwa die Hälfte`, () => {
    const list = load(file);
    const isDeep = (p) => p.depth >= spec.deepAt;
    const deep = list.filter(isDeep).length;
    assert.ok(deep >= 0.45 * list.length && deep <= 0.55 * list.length, `${deep} von ${list.length}`);
    for (let i = 1; i < list.length; i++) assert.notEqual(isDeep(list[i]), isDeep(list[i - 1]), `abwechselnd bei ${i}`);
  });
}

test('tutorial: Rätsel 1 hat 1 Spiegel, Startstellung schickt den Ball in einen Busch', () => {
  const [t1, t2, t3] = load('tutorial.json');
  assert.equal(t1.mirrors.length, 1);
  assert.equal(fly(t1, t1.start, 0).end, 'bush');
  assert.equal(t2.mirrors.length, 2);
  assert.equal(t3.mirrors.length, 2);
});
