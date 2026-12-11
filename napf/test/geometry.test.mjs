import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAt, stepCells } from '../js/geometry.js';

test('stepCells: erst waagrecht, dann senkrecht, ohne Startfeld', () => {
  assert.deepEqual(stepCells(5, 0, 12), [1, 2, 7, 12]);
  assert.deepEqual(stepCells(5, 12, 12), []);
  assert.deepEqual(stepCells(5, 12, 0), [11, 10, 5, 0]);
});

test('stepCells: Sprung ueber 3 Felder in einer Zeile liefert alle', () => {
  assert.deepEqual(stepCells(6, 6, 10), [7, 8, 9, 10]);
  assert.deepEqual(stepCells(6, 1, 25), [7, 13, 19, 25]);
});

test('stepCells: ungueltige Zellen geben nichts', () => {
  assert.deepEqual(stepCells(5, -1, 3), []);
  assert.deepEqual(stepCells(5, 3, -1), []);
});

test('cellAt: Pixel zu Feld, ausserhalb -1', () => {
  assert.equal(cellAt(0, 0, 5, 500), 0);
  assert.equal(cellAt(499, 499, 5, 500), 24);
  assert.equal(cellAt(250, 150, 5, 500), 7);
  assert.equal(cellAt(-1, 10, 5, 500), -1);
  assert.equal(cellAt(500, 10, 5, 500), -1);
  assert.equal(cellAt(10, 500, 5, 500), -1);
});
