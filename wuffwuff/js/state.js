// Spielzustand: Tippzyklus, Wischen, Rückgängig/Wiederholen, Leeren
import { EMPTY, MARK, DOG, autoMarks, conflicts, isSolved } from './rules.js';

export class Game {
  constructor(puzzle, cells, autoMark = true) {
    this.puzzle = puzzle;
    this.cells = cells ?? new Uint8Array(puzzle.n * puzzle.n);
    this.autoMark = autoMark;
    this.undoStack = []; // Einträge: [[i, alt, neu], ...]
    this.redoStack = [];
    this.listeners = [];
    this.swipe = null;
    this._auto = null; // Cache von autoMarks, bei Änderung verworfen
  }

  _autoSet() {
    return (this._auto ??= autoMarks(this.puzzle, this.cells));
  }

  _changed() {
    this._auto = null;
    for (const fn of this.listeners) fn();
  }

  // liefert eine Abmeldefunktion
  onChange(fn) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter((f) => f !== fn); };
  }

  view(i) {
    const v = this.cells[i];
    if (v === DOG) return 'dog';
    if (v === MARK) return 'mark';
    return this.autoMark && this._autoSet().has(i) ? 'auto' : 'empty';
  }

  tap(i) {
    const v = this.view(i);
    const next = v === 'empty' ? MARK : v === 'dog' ? EMPTY : DOG;
    this.set(i, next);
  }

  set(i, value) {
    this.endSwipe();
    const old = this.cells[i];
    if (old === value) return;
    this.cells[i] = value;
    this._push([[i, old, value]]);
    this._changed();
  }

  beginSwipe() { this.swipe = []; }

  swipeOver(i) {
    if (!this.swipe || this.view(i) !== 'empty') return;
    this.swipe.push([i, EMPTY, MARK]);
    this.cells[i] = MARK;
    this._changed();
  }

  // schliesst einen offenen Wisch als eigenen Zug ab (auch vor jedem anderen Zug)
  endSwipe() {
    if (this.swipe && this.swipe.length) this._push(this.swipe);
    this.swipe = null;
  }

  // neuer Zug: Wiederholen verfällt
  _push(entry) {
    this.undoStack.push(entry);
    this.redoStack = [];
  }

  // alle 🐾 und 🐶 weg, als ein Zug (↩️ holt alles zurück)
  clear() {
    this.endSwipe();
    const entry = [];
    this.cells.forEach((v, i) => { if (v !== EMPTY) entry.push([i, v, EMPTY]); });
    if (!entry.length) return false;
    for (const [i] of entry) this.cells[i] = EMPTY;
    this._push(entry);
    this._changed();
    return true;
  }

  undo() {
    this.endSwipe();
    const entry = this.undoStack.pop();
    if (!entry) return false;
    for (let k = entry.length - 1; k >= 0; k--) this.cells[entry[k][0]] = entry[k][1];
    this.redoStack.push(entry);
    this._changed();
    return true;
  }

  redo() {
    this.endSwipe();
    const entry = this.redoStack.pop();
    if (!entry) return false;
    for (const [i, , v] of entry) this.cells[i] = v;
    this.undoStack.push(entry);
    this._changed();
    return true;
  }

  conflicts() { return conflicts(this.puzzle, this.cells); }
  solved() { return isSolved(this.puzzle, this.cells); }
  toJSON() { return { puzzle: this.puzzle, cells: Array.from(this.cells) }; }
}
