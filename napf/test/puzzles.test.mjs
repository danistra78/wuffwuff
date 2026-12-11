import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { canonical, selfTouches, difficulty } from '../js/generator.js';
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
    let prev = -1;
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
        // gleichmässig ansteigend: nach Schwierigkeit sortiert (Daniel 2026-12-11)
        const d = difficulty(p);
        assert.ok(d >= prev, `nach Schwierigkeit sortiert: ${p.id}`);
        prev = d;
      }
      canon.add(canonical(p));
    });
    assert.equal(canon.size, list.length, 'keine Dubletten');
    assert.equal(ids.size, list.length, 'ids eindeutig');
  });
}

// Gerade Verbindung zweier Felder in einer Zeile oder Spalte (sonst null)
function straight(n, a, b) {
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  if (Math.floor(a / n) === Math.floor(b / n)) return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  if (a % n === b % n) return Array.from({ length: (hi - lo) / n + 1 }, (_, i) => lo + i * n);
  return null;
}
// Kürzeste Verbindung mit genau einer Kurve (zwei Möglichkeiten)
function bends(n, a, b) {
  const corners = [Math.floor(a / n) * n + (b % n), Math.floor(b / n) * n + (a % n)];
  return corners.map((c) => [...new Set([...straight(n, a, c), ...straight(n, c, b)])]);
}
const free = (cells, p, k) => !cells.some((c) => p.pairs.some((q, j) => j !== k && q.includes(c)));

test('tutorial: Rätsel 1 und 2 haben zwei kurze, gerade, getrennte Wege', () => {
  const [t1, t2] = JSON.parse(readFileSync(new URL('tutorial.json', dir), 'utf8'));
  for (const p of [t1, t2]) {
    const lines = p.pairs.map(([a, b]) => straight(p.n, a, b));
    lines.forEach((l, k) => { assert.ok(l, `${p.id} Paar ${k} gerade`); assert.ok(free(l, p, k), p.id); });
    assert.ok(!lines[0].some((c) => lines[1].includes(c)), `${p.id} getrennt`);
  }
  // Rätsel 1 waagrecht, Rätsel 2 senkrecht
  assert.equal(Math.floor(t1.pairs[0][0] / 4), Math.floor(t1.pairs[0][1] / 4));
  assert.equal(t2.pairs[0][0] % 4, t2.pairs[0][1] % 4);
});

test('tutorial: Rätsel 2 erlaubt die Schnitt-Vorführung (Weg 1 grenzt an ein inneres Feld von Weg 0)', () => {
  const t2 = JSON.parse(readFileSync(new URL('tutorial.json', dir), 'utf8'))[1];
  const inner = t2.solution[0].slice(1, -1);
  assert.ok(t2.solution[1].some((c) => inner.some((i) => adjacent(4, c, i))));
});

test('tutorial: Rätsel 3 hat eine Gerade und eine Verbindung mit genau einer Kurve', () => {
  const t3 = JSON.parse(readFileSync(new URL('tutorial.json', dir), 'utf8'))[2];
  const line = straight(4, ...t3.pairs[0]);
  assert.ok(line && free(line, t3, 0));
  const [a, b] = t3.pairs[1];
  assert.equal(straight(4, a, b), null);
  const ok = bends(4, a, b).filter((l) => free(l, t3, 1) && !l.some((c) => line.includes(c)));
  assert.ok(ok.length > 0);
});
