// Regeln: Zellindex i = row*n + col; Weg k = Zellfolge, beginnt an einem Endpunkt von Paar k

// Feld → Paar (aus der Lösung)
export function ownerMap(puzzle) {
  const m = new Array(puzzle.n * puzzle.n).fill(-1);
  puzzle.solution.forEach((path, k) => path.forEach((c) => { m[c] = k; }));
  return m;
}

export function emptyPaths(puzzle) {
  return puzzle.pairs.map(() => []);
}

// Paar, zu dem das Feld als Hund oder Napf gehört
export function endpointOf(puzzle, cell) {
  return puzzle.pairs.findIndex(([a, b]) => a === cell || b === cell);
}

// Weg, der das Feld belegt
export function ownerOf(paths, cell) {
  return paths.findIndex((p) => p.includes(cell));
}

export function adjacent(n, a, b) {
  const dr = Math.abs(Math.floor(a / n) - Math.floor(b / n)), dc = Math.abs((a % n) - (b % n));
  return dr + dc === 1;
}

export function isConnected(puzzle, path, k) {
  if (path.length < 2) return false;
  const [a, b] = puzzle.pairs[k];
  const s = path[0], e = path[path.length - 1];
  return (s === a && e === b) || (s === b && e === a);
}

function withPath(paths, k, path) {
  return paths.map((p, i) => (i === k ? path : p));
}

// Weg anfangen oder wieder aufnehmen; null = Feld taugt nicht als Start
export function startAt(puzzle, paths, cell) {
  const last = paths.findIndex((p) => p[p.length - 1] === cell);
  if (last >= 0) return { paths, k: last };
  const own = ownerOf(paths, cell);
  if (own >= 0) return { paths: withPath(paths, own, paths[own].slice(0, paths[own].indexOf(cell) + 1)), k: own };
  const k = endpointOf(puzzle, cell);
  return k >= 0 ? { paths: withPath(paths, k, [cell]), k } : null;
}

// Weg k um ein Feld verlängern; ungültiger Zug gibt dasselbe Objekt zurück
export function extend(puzzle, paths, k, cell) {
  const path = paths[k];
  if (!path.length || !adjacent(puzzle.n, path[path.length - 1], cell)) return paths;
  const i = path.indexOf(cell);
  if (i >= 0) return withPath(paths, k, path.slice(0, i + 1));
  if (isConnected(puzzle, path, k)) return paths;
  const e = endpointOf(puzzle, cell);
  if (e >= 0 && e !== k) return paths;
  const j = ownerOf(paths, cell);
  const next = j >= 0 ? withPath(paths, j, paths[j].slice(0, paths[j].indexOf(cell))) : paths;
  return withPath(next, k, [...path, cell]);
}

export function isSolved(puzzle, paths, fillAll) {
  if (!puzzle.pairs.every((_, k) => isConnected(puzzle, paths[k], k))) return false;
  return !fillAll || new Set(paths.flat()).size === puzzle.n * puzzle.n;
}
