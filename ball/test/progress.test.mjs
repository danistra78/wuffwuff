import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURVE, MAX_SIZES, pickPuzzle, advance, setMax, load, store, reset } from '../js/progress.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
});
function memStorage() {
  const m = new Map();
  const s = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, raw: m };
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true, writable: true });
  return s;
}

test('CURVE und Standard-Save', () => {
  assert.deepEqual(CURVE.map((s) => s.n), [4, 5, 6, 7, 8, 9]);
  assert.deepEqual(CURVE.map((s) => s.count), [3, 5, 8, 10, 10, Infinity]);
  assert.equal(CURVE[0].tutorial, true);
  assert.deepEqual(MAX_SIZES, [5, 6, 7, 8, 9]);
  const s = reset();
  assert.deepEqual(s.settings, { sound: true, twoBallSeen: false });
  assert.equal(s.version, 1);
});

test('store schreibt unter ball.v1 und load liest zurück', () => {
  const ls = memStorage();
  assert.equal(store({ ...reset(), section: 2, index: 3, totalSolved: 7 }), true);
  assert.ok(ls.raw.has('ball.v1'));
  assert.equal(load().section, 2);
});

test('reset/store/load fassen doggyBattle.v1 und napf.v1 nicht an', () => {
  const ls = memStorage();
  ls.raw.set('doggyBattle.v1', 'unberührt');
  ls.raw.set('napf.v1', 'unberührt');
  const touched = [];
  const setItem = ls.setItem;
  ls.setItem = (k, v) => { touched.push(k); setItem(k, v); };
  reset(); store(reset()); load();
  assert.deepEqual(touched, ['ball.v1']);
  assert.equal(ls.raw.get('doggyBattle.v1'), 'unberührt');
  assert.equal(ls.raw.get('napf.v1'), 'unberührt');
});

test('kaputtes current (ohne ori) wird verworfen, Fortschritt bleibt', () => {
  const ls = memStorage();
  ls.raw.set('ball.v1', JSON.stringify({ ...reset(), section: 2, index: 4, totalSolved: 9, current: { puzzle: {}, ori: 'x' } }));
  const s = load();
  assert.equal(s.current, null);
  assert.equal(s.section, 2); assert.equal(s.index, 4); assert.equal(s.totalSolved, 9);
});

test('advance und setMax laufen mit der Ball-Kurve', () => {
  let s = advance({ ...reset(), section: 1, index: 4 });
  assert.equal(s.section, 2); assert.equal(s.index, 0);
  s = setMax({ ...reset(), section: 5 }, 7);
  assert.equal(s.section, 3);
});

// Schwierigkeit der echten Pools entlang der Kurve
const pull = (f) => JSON.parse(readFileSync(new URL(`../puzzles/${f}`, import.meta.url), 'utf8'));
const pools = { 4: pull('tutorial.json') };
for (const n of [5, 6, 7, 8, 9]) pools[n] = pull(`${n}.json`);
const depths = (section, count) => Array.from({ length: count }, (_, i) => pickPuzzle(pools, section, i).depth);

test('Kurve: Übung und Abschnitt 1 nur Tiefe 0', () => {
  assert.ok(depths(0, 3).every((d) => d === 0));
  assert.ok(depths(1, 5).every((d) => d === 0));
});

test('Kurve: Abschnitt 2 (6x6) mindestens 40 % Tiefe >= 1', () => {
  const d = depths(2, 8);
  assert.ok(d.filter((x) => x >= 1).length / d.length >= 0.4, d.join());
});

test('Kurve: ab Abschnitt 3 nur Tiefe >= 1, 9x9 zur Hälfte Tiefe >= 2', () => {
  for (const s of [3, 4]) assert.ok(depths(s, 10).every((d) => d >= 1), depths(s, 10).join());
  const d = depths(5, 20);
  assert.ok(d.every((x) => x >= 1), d.join());
  assert.ok(d.filter((x) => x >= 2).length >= 8, d.join());
});
