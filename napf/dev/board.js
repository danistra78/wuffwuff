// Prüfseite: kleines Game aus rules.js; ?n=5..9 wählt die Rätselgrösse, ?i=Nummer das Rätsel
import { startAt, extend } from '../js/rules.js';
import { createBoard } from '../js/board.js';

const q = new URLSearchParams(location.search);
const list = await (await fetch(`../puzzles/${q.get('n') || 6}.json`)).json();
const puzzle = list[Number(q.get('i') || 0)];
const subs = new Set();
const game = {
  puzzle, paths: puzzle.pairs.map(() => []), k: -1,
  beginStroke(cell) {
    const s = startAt(puzzle, game.paths, cell);
    if (!s) return false;
    game.paths = s.paths; game.k = s.k; game.changed();
    return true;
  },
  moveStroke(cell) { if (game.k >= 0) { game.paths = extend(puzzle, game.paths, game.k, cell); game.changed(); } },
  endStroke() { game.k = -1; },
  strokeEnd() { return game.k < 0 ? -1 : game.paths[game.k].at(-1); },
  changed() { subs.forEach((f) => f()); },
  onChange(fn) { subs.add(fn); return () => subs.delete(fn); },
};
const board = createBoard(document.getElementById('board'), game);
window.game = game; window.board = board;
