// Spielzustand von Ball: Spiegelstellung, ↩️/↪️, Wurf, Sieg. Die Regeln liegen in rules.js.
import { fly } from './rules.js';

export class Game {
  constructor(puzzle, ori) {
    this.puzzle = puzzle;
    this.ori = [...(ori ?? puzzle.start)];
    this.undoStack = [];
    this.redoStack = [];
    this.throwing = false;
    this.solvedFlag = false;
    this.lastFlights = null; // Spur des letzten Wurfs, bis zur nächsten Änderung
    this.changeSubs = new Set();
  }

  // nur durch einen Wurf gesetzt, nie durch Kippen
  get solved() { return this.solvedFlag; }

  // Einzige Stelle, die die Stellung ändert; sperrt während des Flugs
  set(next, record) {
    if (this.throwing || next.every((v, i) => v === this.ori[i])) return;
    if (record) { this.undoStack.push(this.ori); this.redoStack = []; }
    this.ori = next;
    this.lastFlights = null;
    this.solvedFlag = false;
    this.changeSubs.forEach((f) => f());
  }

  flip(j) { this.set(this.ori.map((v, i) => (i === j ? 1 - v : v)), true); }

  clear() { this.set([...this.puzzle.start], true); }

  undo() {
    if (this.throwing || !this.undoStack.length) return;
    this.redoStack.push(this.ori);
    this.set(this.undoStack.pop());
  }

  redo() {
    if (this.throwing || !this.redoStack.length) return;
    this.undoStack.push(this.ori);
    this.set(this.redoStack.pop());
  }

  // Alle Bälle fliegen lassen; während eines Flugs nichts tun (null)
  throwBalls() {
    if (this.throwing) return null;
    this.throwing = true;
    this.lastFlights = this.puzzle.balls.map((_, k) => fly(this.puzzle, this.ori, k));
    return this.lastFlights;
  }

  endThrow() {
    if (!this.throwing) return;
    this.throwing = false;
    this.solvedFlag = this.lastFlights.every((f) => f.end === 'dog');
    this.changeSubs.forEach((f) => f());
  }

  onChange(fn) { this.changeSubs.add(fn); return () => this.changeSubs.delete(fn); }

  toJSON() { return { puzzle: this.puzzle, ori: this.ori }; }
}
