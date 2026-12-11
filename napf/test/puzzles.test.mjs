import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { canonical, selfTouches } from '../js/generator.js';
import { adjacent } from '../js/rules.js';
import { countCompletions, solveLogic } from '../js/solver.js';

const dir = new URL('../puzzles/', import.meta.url);
// Datei: [Grösse, Paare, Mindestzahl]
const files = { 'tutorial.json': [4, 2, 3], '5.json': [5, 3, 20], '6.json': [6, 4, 30], '7.json': [7, 5, 40],
  '8.json': [8, 6, 40], '9.json': [9, 8, 100] };

test('puzzles/: genau die erwarteten Dateien', () => {
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(files).sort());
});

for (const [file, [n, pairs, min]] of Object.entries(files)) {
  test(`puzzles/${file}: mindestens ${min} gültige Rätsel ${n}×${n} mit ${pairs} Paaren`, () => {
    const list = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    assert.ok(list.length >= min);
    const canon = new Set(), ids = new Set();
    let trials = -1;
    list.forEach((p) => {
      assert.equal(p.n, n);
      assert.equal(p.pairs.length, pairs, p.id);
      assert.equal(p.solution.length, pairs, p.id);
      ids.add(p.id);
      // Lösung deckt jedes Feld genau einmal ab, Wege lückenlos von Hund zu Napf
      assert.equal(new Set(p.solution.flat()).size, n * n, p.id);
      assert.equal(p.solution.flat().length, n * n, p.id);
      p.solution.forEach((path, k) => {
        assert.deepEqual([path[0], path[path.length - 1]], p.pairs[k], p.id);
        for (let i = 1; i < path.length; i++) assert.ok(adjacent(n, path[i - 1], path[i]), p.id);
      });
      assert.equal(countCompletions(p), 1, p.id);
      const r = solveLogic(p);
      assert.equal(r.solved, true, p.id);
      if (file !== 'tutorial.json') {
        assert.equal(selfTouches(p), 0, p.id);
        assert.ok(r.trials >= trials, `nach trials sortiert: ${p.id}`);
        trials = r.trials;
      }
      canon.add(canonical(p));
    });
    assert.equal(canon.size, list.length, 'keine Dubletten');
    assert.equal(ids.size, list.length, 'ids eindeutig');
  });
}
