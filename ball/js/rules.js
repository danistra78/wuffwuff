// Regeln: Zelle i = row*n + col; Richtung d: 0 rechts, 1 runter, 2 links, 3 hoch.
// Spiegelstellung: 0 = '/', 1 = '\'. Rein funktional, ohne DOM.

// Schritt je Richtung und Ablenkung an '/' bzw. '\' (auch für board.js und generator.js)
export const DR = [0, 1, 0, -1];
export const DC = [1, 0, -1, 0];
export const SLASH = [3, 2, 1, 0];
export const BACKSLASH = [1, 0, 3, 2];

// Startpunkt des Werfers ausserhalb des Gitters, mit Wurfrichtung
export function entry(n, ball) {
  const { side: d, i } = ball;
  if (d === 0) return { r: i, c: -1, d };
  if (d === 1) return { r: -1, c: i, d };
  if (d === 2) return { r: i, c: n, d };
  return { r: n, c: i, d };
}

// Flug von Ball k. ori[j] = 0, 1 oder null (offen, nur für den Löser).
// end: 'dog' | 'wrongDog' | 'bush' | 'out' | 'open'; at = Zelle von Doggy/Busch; mirror = Index des offenen Spiegels;
// d = letzte Flugrichtung (bei 'out' die, mit der der Ball das Gitter verlässt).
export function fly(puzzle, ori, k, maxSteps = 4 * puzzle.n * puzzle.n) {
  const { n, balls, mirrors, bushes } = puzzle;
  let { r, c, d } = entry(n, balls[k]);
  const cells = [];
  const done = (end, at = null, mirror = null) => ({ cells, end, at, mirror, d });
  for (let step = 0; step < maxSteps; step++) {
    r += DR[d];
    c += DC[d];
    if (r < 0 || c < 0 || r >= n || c >= n) return done('out');
    const cell = r * n + c;
    cells.push(cell);
    const dogOf = balls.findIndex((b) => b.dog === cell);
    if (dogOf >= 0) return done(dogOf === k ? 'dog' : 'wrongDog', cell);
    if (bushes.includes(cell)) return done('bush', cell);
    const j = mirrors.indexOf(cell);
    if (j >= 0) {
      if (ori[j] === null || ori[j] === undefined) return done('open', null, j);
      d = (ori[j] === 0 ? SLASH : BACKSLASH)[d];
    }
  }
  return done('out'); // Schutzgrenze
}

export function isSolved(puzzle, ori) {
  return puzzle.balls.every((_, k) => fly(puzzle, ori, k).end === 'dog');
}
