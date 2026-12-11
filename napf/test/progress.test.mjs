import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CURVE, MAX_SIZES, advance, setMax, load, store, reset } from '../js/progress.js';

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
  assert.equal(CURVE[0].tutorial, true);
  assert.equal(CURVE[5].count, Infinity);
  assert.deepEqual(MAX_SIZES, [5, 6, 7, 8, 9]);
  const s = reset();
  assert.deepEqual(s.settings, { sound: true, fillAll: false, fillDemoSeen: false });
  assert.equal(s.version, 1);
});

test('store schreibt unter napf.v1 und load liest zurück', () => {
  const ls = memStorage();
  const save = { ...reset(), section: 2, index: 3, totalSolved: 7 };
  assert.equal(store(save), true);
  assert.ok(ls.raw.has('napf.v1'));
  assert.equal(load().section, 2);
});

test('Review 5: reset/store/load fassen doggyBattle.v1 nicht an', () => {
  const ls = memStorage();
  ls.raw.set('doggyBattle.v1', 'unberührt');
  const touched = [];
  const setItem = ls.setItem;
  ls.setItem = (k, v) => { touched.push(k); setItem(k, v); };
  reset(); store(reset()); load();
  assert.deepEqual(touched, ['napf.v1']);
  assert.equal(ls.raw.get('doggyBattle.v1'), 'unberührt');
});

test('kaputtes current (ohne paths) wird verworfen, Fortschritt bleibt', () => {
  const ls = memStorage();
  ls.raw.set('napf.v1', JSON.stringify({ ...reset(), section: 2, index: 4, totalSolved: 9, current: { puzzle: {}, paths: 'x' } }));
  const s = load();
  assert.equal(s.current, null);
  assert.equal(s.section, 2); assert.equal(s.index, 4); assert.equal(s.totalSolved, 9);
});

test('advance und setMax laufen mit der Napf-Kurve', () => {
  let s = { ...reset(), section: 1, index: 4 };
  s = advance(s);
  assert.equal(s.section, 2); assert.equal(s.index, 0);
  s = setMax({ ...reset(), section: 5 }, 7);
  assert.equal(s.section, 3);
});
