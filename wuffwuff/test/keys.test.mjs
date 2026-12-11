import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyAction, moveCursor } from '../js/keys.js';

const k = (code, key = '', mods = {}) => keyAction({ code, key, ...mods });

test('Pfeile und WASD bewegen, mit Shift wischen', () => {
  for (const [arrow, wasd, dx, dy] of [['ArrowUp', 'KeyW', 0, -1], ['ArrowDown', 'KeyS', 0, 1], ['ArrowLeft', 'KeyA', -1, 0], ['ArrowRight', 'KeyD', 1, 0]]) {
    assert.deepEqual(k(arrow), { act: 'move', dx, dy });
    assert.deepEqual(k(wasd, 'x'), { act: 'move', dx, dy });
    assert.deepEqual(k(arrow, '', { shiftKey: true }), { act: 'swipe', dx, dy });
  }
});

test('Leertaste und Enter: Hauptaktion; H: Hinweis; Escape: Start', () => {
  for (const c of ['Space', 'Enter', 'NumpadEnter']) assert.deepEqual(k(c), { act: 'primary' });
  assert.deepEqual(k('KeyH', 'h'), { act: 'hint' });
  assert.deepEqual(k('Escape', 'Escape'), { act: 'home' });
});

test('Z/Y nach Beschriftung, auch mit Ctrl/Cmd; Shift+Z wiederholt', () => {
  assert.deepEqual(k('KeyY', 'z'), { act: 'undo' }); // QWERTZ: Taste mit Z liegt auf KeyY
  assert.deepEqual(k('KeyZ', 'z', { metaKey: true }), { act: 'undo' });
  assert.deepEqual(k('KeyZ', 'Z', { ctrlKey: true, shiftKey: true }), { act: 'redo' });
  assert.deepEqual(k('KeyZ', 'y', { ctrlKey: true }), { act: 'redo' });
});

test('Browser-Kürzel und fremde Tasten bleiben frei', () => {
  for (const [code, key, mods] of [['KeyW', 'w', { ctrlKey: true }], ['ArrowLeft', '', { metaKey: true }], ['KeyZ', 'z', { altKey: true }],
    ['Tab', 'Tab', {}], ['KeyM', 'm', {}], ['F5', 'F5', {}], ['Space', ' ', { ctrlKey: true }]]) {
    assert.equal(k(code, key, mods), null, `${code}`);
  }
});

test('moveCursor bleibt im Gitter', () => {
  assert.equal(moveCursor(0, 1, 0, 4), 1);
  assert.equal(moveCursor(0, 0, 1, 4), 4);
  assert.equal(moveCursor(0, -1, 0, 4), 0);
  assert.equal(moveCursor(0, 0, -1, 4), 0);
  assert.equal(moveCursor(3, 1, 0, 4), 3); // rechter Rand, kein Umbruch in die nächste Zeile
  assert.equal(moveCursor(15, 0, 1, 4), 15);
  assert.equal(moveCursor(5, -1, 1, 4), 8);
});
