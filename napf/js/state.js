// Spielzustand von Napf: Wege, ↩️/↪️, Sieg, 💡-Reihenfolge. Die Regeln liegen in rules.js.
import { startAt, extend, emptyPaths, isConnected, isSolved } from './rules.js';

const same = (a, b) => a.length === b.length && a.every((p, k) => p.length === b[k].length && p.every((c, i) => c === b[k][i]));

export class Game {
  constructor(puzzle, paths, fillAll = false) {
    this.puzzle = puzzle;
    this.paths = paths ? paths.map((p) => [...p]) : emptyPaths(puzzle);
    this.fillAll = fillAll;
    this.order = [...puzzle.pairs.keys()];
    this.undoStack = [];
    this.redoStack = [];
    this.k = -1; // Paar des laufenden Strokes
    this.before = null; // Wege vor dem Stroke
    this.changeSubs = new Set();
    this.connectSubs = new Set();
    this.connected = this.connectedSet();
  }

  get solved() { return isSolved(this.puzzle, this.paths, this.fillAll); }

  connectedSet() {
    return new Set([...this.puzzle.pairs.keys()].filter((k) => isConnected(this.puzzle, this.paths[k], k)));
  }

  // Einzige Stelle, die Wege ändert: Reihenfolge, Verbindungs-Meldung, Änderungs-Meldung
  set(next) {
    if (next === this.paths) return;
    const prev = this.paths;
    const changed = next.map((_, k) => k).filter((k) => !same([prev[k]], [next[k]]));
    this.order = [...changed.reverse(), ...this.order.filter((k) => !changed.includes(k))];
    this.paths = next;
    const now = this.connectedSet();
    const fresh = [...now].filter((k) => !this.connected.has(k));
    this.connected = now;
    this.changeSubs.forEach((f) => f());
    fresh.forEach((k) => this.connectSubs.forEach((f) => f(k)));
  }

  beginStroke(cell) {
    const s = startAt(this.puzzle, this.paths, cell);
    if (!s) return false;
    this.before = this.paths;
    this.k = s.k;
    this.set(s.paths);
    return true;
  }

  moveStroke(cell) {
    if (this.k >= 0) this.set(extend(this.puzzle, this.paths, this.k, cell));
  }

  endStroke() {
    if (this.k >= 0 && !same(this.before, this.paths)) this.push(this.before);
    this.k = -1;
    this.before = null;
  }

  strokeEnd() { return this.k < 0 ? -1 : (this.paths[this.k].at(-1) ?? -1); }

  push(before) {
    this.undoStack.push(before);
    this.redoStack = [];
  }

  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(this.paths);
    this.set(this.undoStack.pop());
  }

  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(this.paths);
    this.set(this.redoStack.pop());
  }

  // ein Schritt für ↩️; leeres Brett bleibt ohne Eintrag
  apply(next) {
    if (same(this.paths, next)) return;
    this.push(this.paths);
    this.set(next);
  }

  clear() { this.apply(emptyPaths(this.puzzle)); }

  // Sieg wird bei jedem Zugriff neu berechnet; die Meldung hilft der Oberfläche
  setFillAll(v) {
    this.fillAll = v;
    this.changeSubs.forEach((f) => f());
  }

  applyHint(h) {
    if (!h) return;
    if (h.type === 'error') {
      this.apply(this.paths.map((p, k) => (k === h.k ? p.slice(0, h.keep) : p)));
      return;
    }
    let paths = this.paths;
    if (!paths[h.k].length) paths = startAt(this.puzzle, paths, h.from)?.paths ?? paths;
    this.apply(extend(this.puzzle, paths, h.k, h.cell));
  }

  onChange(fn) { this.changeSubs.add(fn); return () => this.changeSubs.delete(fn); }

  onConnect(fn) { this.connectSubs.add(fn); return () => this.connectSubs.delete(fn); }

  toJSON() { return { puzzle: this.puzzle, paths: this.paths }; }
}
