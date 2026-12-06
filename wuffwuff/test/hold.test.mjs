import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { onHold } from '../js/hold.js';

// Minimales Element: EventTarget plus classList/style/setPointerCapture
function fakeEl() {
  const el = new EventTarget();
  const cls = new Set();
  el.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) };
  el.style = { setProperty() {} };
  el.setPointerCapture = () => {};
  return el;
}
const fire = (el, type, props = {}) => {
  const e = new Event(type, { cancelable: true });
  Object.assign(e, { button: 0, pointerId: 1, ...props });
  el.dispatchEvent(e);
};

function setup() {
  mock.timers.enable({ apis: ['setTimeout'] });
  const el = fakeEl(), calls = [];
  onHold(el, { ms: 1000, onTap: () => calls.push('tap'), onLong: () => calls.push('long') });
  return { el, calls };
}

test('kurzer Tipp → onTap', (t) => {
  t.after(() => mock.timers.reset());
  const { el, calls } = setup();
  fire(el, 'pointerdown');
  assert.ok(el.classList.contains('holding'));
  mock.timers.tick(300);
  fire(el, 'pointerup');
  assert.deepEqual(calls, ['tap']);
  assert.ok(!el.classList.contains('holding'));
});

test('gehalten → nur onLong, Loslassen danach löst kein onTap aus', (t) => {
  t.after(() => mock.timers.reset());
  const { el, calls } = setup();
  fire(el, 'pointerdown');
  mock.timers.tick(1000);
  fire(el, 'pointerup');
  assert.deepEqual(calls, ['long']);
});

test('pointercancel → nichts', (t) => {
  t.after(() => mock.timers.reset());
  const { el, calls } = setup();
  fire(el, 'pointerdown');
  fire(el, 'pointercancel');
  mock.timers.tick(2000);
  fire(el, 'pointerup');
  assert.deepEqual(calls, []);
});

test('Tastatur: Wiederholungen starten nicht neu, gehalten → onLong', (t) => {
  t.after(() => mock.timers.reset());
  const { el, calls } = setup();
  fire(el, 'keydown', { key: 'Enter' });
  mock.timers.tick(600);
  fire(el, 'keydown', { key: 'Enter', repeat: true });
  mock.timers.tick(400);
  fire(el, 'keyup', { key: 'Enter' });
  assert.deepEqual(calls, ['long']);
});

test('rechte Maustaste wird ignoriert', (t) => {
  t.after(() => mock.timers.reset());
  const { el, calls } = setup();
  fire(el, 'pointerdown', { button: 2 });
  mock.timers.tick(2000);
  assert.deepEqual(calls, []);
});
