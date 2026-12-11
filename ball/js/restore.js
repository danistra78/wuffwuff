// Spielstand wiederherstellen: gespeichertes Rätsel nur verwenden, wenn es brauchbar ist
import { Game } from './state.js';
import { pickPuzzle } from './progress.js';

const inRange = (n, c) => Number.isInteger(c) && c >= 0 && c < n * n;
const bits = (a, len) => Array.isArray(a) && a.length === len && a.every((v) => v === 0 || v === 1);

function usable(puzzle) {
  const n = puzzle?.n;
  if (!Number.isInteger(n) || n <= 0) return false;
  const cells = (a) => Array.isArray(a) && a.every((c) => inRange(n, c));
  return Array.isArray(puzzle.balls) && puzzle.balls.length > 0
    && puzzle.balls.every((b) => b && Number.isInteger(b.side) && b.side >= 0 && b.side <= 3
      && Number.isInteger(b.i) && b.i >= 0 && b.i < n && inRange(n, b.dog))
    && cells(puzzle.mirrors) && cells(puzzle.bushes)
    && bits(puzzle.solution, puzzle.mirrors.length)
    && bits(puzzle.start, puzzle.mirrors.length);
}

export function restoreGame(save, pools) {
  const { current } = save;
  if (current && usable(current.puzzle) && bits(current.ori, current.puzzle.mirrors.length)) {
    return new Game(current.puzzle, current.ori);
  }
  return new Game(pickPuzzle(pools, save.section, save.index));
}
