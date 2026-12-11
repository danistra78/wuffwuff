import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createProgress } from '../progress.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
});
function memStorage() {
  const m = new Map();
  const s = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, raw: m };
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true, writable: true });
  return s;
}

const curve = [{ n: 4, count: 2, tutorial: true }, { n: 5, count: 2 }, { n: 6, count: Infinity }];
const make = (key = 'a.v1', over = {}) => createProgress({
  key, version: 1, curve, defaultSettings: { sound: true },
  transform: (p, t) => ({ ...p, t }), ...over,
});
const pools = { 4: [{ id: 'a' }, { id: 'b' }], 5: [{ id: 'c' }, { id: 'd' }], 6: [{ id: 'e' }, { id: 'f' }] };

test('Vorrücken über die Abschnittsgrenze', () => {
  const p = make();
  let s = p.reset();
  s = p.advance(s); assert.deepEqual([s.section, s.index], [0, 1]);
  s = p.advance(s); assert.deepEqual([s.section, s.index, s.totalSolved], [1, 0, 2]);
});

test('Endlos im letzten Abschnitt', () => {
  const p = make();
  let s = { ...p.reset(), section: 2, index: 5 };
  s = p.advance(s);
  assert.deepEqual([s.section, s.index], [2, 6]);
  assert.equal(p.pickPuzzle(pools, 2, 3).id, 'f-t1');
});

test('stepBack nie unter Abschnitt 1, in der Übung wirkungslos', () => {
  const p = make();
  const s0 = p.reset();
  assert.equal(p.stepBack(s0), s0);
  assert.equal(p.stepBack({ ...s0, section: 1, index: 1 }).section, 1);
  assert.equal(p.stepBack({ ...s0, section: 2 }).section, 1);
});

test('repeatTutorial merkt den Stand und kehrt danach zurück', () => {
  const p = make();
  let s = { ...p.reset(), section: 1, index: 1, totalSolved: 5 };
  s = p.repeatTutorial(s);
  assert.deepEqual([s.section, s.index], [0, 0]);
  assert.deepEqual(s.resume, { section: 1, index: 1, current: null });
  s = p.advance(s); s = p.advance(s);
  assert.deepEqual([s.section, s.index, s.totalSolved], [1, 1, 7]);
  assert.equal('resume' in s, false);
});

test('kaputtes JSON liefert den Standard', () => {
  const ls = memStorage();
  ls.raw.set('a.v1', '{kaputt');
  assert.deepEqual(make().load(), make().reset());
});

test('extra, migrate und validCurrent', () => {
  const ls = memStorage();
  const p = make('a.v1', {
    extra: { rev: 2 },
    migrate: (d, merged) => { if (d.rev !== 2) merged.sound = false; return { index: 1 }; },
    validCurrent: c => Array.isArray(c.cells),
  });
  assert.equal(p.reset().rev, 2);
  ls.raw.set('a.v1', JSON.stringify({ ...p.reset(), rev: 1, current: { puzzle: {}, cells: 3 } }));
  const s = p.load();
  assert.equal(s.rev, 2);
  assert.equal(s.settings.sound, false);
  assert.equal(s.index, 1);
  assert.equal(s.current, null);
});

test('zwei Instanzen mit eigenem Schlüssel stören sich nicht', () => {
  const ls = memStorage();
  const a = make('a.v1'), b = make('b.v1');
  b.store({ ...b.reset(), totalSolved: 7 });
  const before = ls.raw.get('b.v1');
  a.store({ ...a.reset(), totalSolved: 3 });
  assert.equal(ls.raw.get('b.v1'), before);
  assert.equal(b.load().totalSolved, 7);
  assert.equal(a.load().totalSolved, 3);
  a.reset();
  assert.equal(ls.raw.get('b.v1'), before);
});
