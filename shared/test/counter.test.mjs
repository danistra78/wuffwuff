import { test } from 'node:test';
import assert from 'node:assert/strict';
import { count } from '../counter.js';

const withNavigator = (nav, fn) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true, writable: true });
  try { fn(); } finally {
    if (had) Object.defineProperty(globalThis, 'navigator', had); else delete globalThis.navigator;
  }
};

test('count: sendet app-event an zaehler.php im Elternordner von shared/', () => {
  const calls = [];
  withNavigator({ sendBeacon: (url, body) => calls.push([String(url), body]) }, () => count('wuffwuff', 'start'));
  assert.equal(calls.length, 1);
  assert.ok(calls[0][0].endsWith('/zaehler.php'));
  assert.equal(calls[0][0], new URL('../zaehler.php', new URL('../counter.js', import.meta.url)).href);
  assert.equal(calls[0][1], 'wuffwuff-start');
});

test('count: wirft nicht ohne navigator, ohne sendBeacon oder bei Fehler', () => {
  withNavigator(undefined, () => count('wuffwuff', 'start'));
  withNavigator({}, () => count('wuffwuff', 'start'));
  withNavigator({ sendBeacon() { throw new Error('x'); } }, () => count('wuffwuff', 'start'));
});
