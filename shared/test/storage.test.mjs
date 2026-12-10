import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { read, write } from '../storage.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
});

// Fake-Speicher auf einem Map; ersetzt globalThis.localStorage
function fake(over = {}) {
  const m = new Map();
  const ls = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    ...over,
  };
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true, writable: true });
  return m;
}

test('read: fehlender Schlüssel → null', () => {
  fake();
  assert.equal(read('x'), null);
});

test('read: kaputtes JSON → null', () => {
  const m = fake();
  m.set('x', '{kaputt');
  assert.equal(read('x'), null);
});

test('read: localStorage wirft beim Zugriff → null', () => {
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('denied'); }, configurable: true });
  assert.equal(read('x'), null);
});

test('read: localStorage undefiniert → null', () => {
  Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true, writable: true });
  assert.equal(read('x'), null);
});

test('read: gültiges JSON → Objekt', () => {
  const m = fake();
  m.set('x', '{"a":1}');
  assert.deepEqual(read('x'), { a: 1 });
});

test('write: setItem wirft (Quota) → false', () => {
  fake({ setItem() { throw new Error('QuotaExceeded'); } });
  assert.equal(write('x', { a: 1 }), false);
});

test('write: Erfolg → true, JSON unter dem Schlüssel', () => {
  const m = fake();
  assert.equal(write('x', { a: 1 }), true);
  assert.equal(m.get('x'), '{"a":1}');
});

test('write: berührt keine anderen Schlüssel', () => {
  const m = fake();
  m.set('other', 'keep');
  write('x', { a: 1 });
  assert.deepEqual([...m.keys()].sort(), ['other', 'x']);
  assert.equal(m.get('other'), 'keep');
});

test('Import wirft nicht, wenn navigator.storage fehlt', async () => {
  await assert.doesNotReject(import('../storage.js?ohne-storage'));
});
