// Spielstand wiederherstellen: gespeichertes Rätsel nur verwenden, wenn es brauchbar ist
import { Game } from './state.js';
import { pickPuzzle } from './progress.js';
import { startAt, extend } from './rules.js';

const inRange = (n, c) => Number.isInteger(c) && c >= 0 && c < n * n;

function usable(puzzle) {
  const n = puzzle?.n;
  return Number.isInteger(n) && n > 0
    && Array.isArray(puzzle.pairs) && puzzle.pairs.length > 0
    && puzzle.pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every((c) => inRange(n, c)))
    && Array.isArray(puzzle.solution) && puzzle.solution.length === puzzle.pairs.length
    && puzzle.solution.every((s) => Array.isArray(s) && s.every((c) => inRange(n, c)));
}

// Weg für Weg mit den echten Regeln nachspielen; null, wenn ein Zug nicht erlaubt ist
function replay(puzzle, saved) {
  if (!Array.isArray(saved) || saved.length !== puzzle.pairs.length) return null;
  let paths = saved.map(() => []);
  for (let k = 0; k < saved.length; k++) {
    const path = saved[k];
    if (!Array.isArray(path) || !path.every((c) => inRange(puzzle.n, c))) return null;
    for (let i = 0; i < path.length; i++) {
      let next;
      if (i === 0) {
        const s = startAt(puzzle, paths, path[0]);
        next = s?.k === k ? s.paths : null;
      } else {
        next = extend(puzzle, paths, k, path[i]);
        if (next === paths || next[k].length !== i + 1) next = null;
      }
      if (!next) return null;
      paths = next;
    }
  }
  const same = paths.every((p, k) => p.length === saved[k].length && p.every((c, i) => c === saved[k][i]));
  return same ? paths : null;
}

export function restoreGame(save, pools) {
  const { current, settings } = save;
  if (current && usable(current.puzzle)) {
    const paths = replay(current.puzzle, current.paths);
    if (paths) return new Game(current.puzzle, paths, settings.fillAll);
  }
  return new Game(pickPuzzle(pools, save.section, save.index), undefined, settings.fillAll);
}
