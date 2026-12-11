// Rätsel erzeugen und umformen. Zelle i = row*n + col; Richtung d: 0 rechts, 1 runter, 2 links, 3 hoch.
// generate() läuft nur im Werkzeug (ball/tools/generate.mjs); transform() und canonical() braucht auch das Spiel.
import { entry, isSolved, fly } from './rules.js';
import { countSolutions, solveLogic } from './solver.js';

const DR = [0, 1, 0, -1];
const DC = [1, 0, -1, 0];
const SLASH = [3, 2, 1, 0];
const BACKSLASH = [1, 0, 3, 2];

// Punkt (r, c) und Richtung d nach Drehung (t & 3 mal 90°) und Spiegelung (t >> 2); gilt auch ausserhalb des Gitters
function mapPoint(n, r, c, d, t) {
  for (let i = 0; i < (t & 3); i++) [r, c, d] = [c, n - 1 - r, (d + 1) % 4];
  if (t & 4) [c, d] = [n - 1 - c, d % 2 ? d : 2 - d];
  return { r, c, d };
}

const mapCell = (n, cell, t) => {
  const { r, c } = mapPoint(n, Math.floor(cell / n), cell % n, 0, t);
  return r * n + c;
};

// Werfer nach Umformung: Startpunkt mitdrehen, i aus der neuen Seite ablesen
function mapBall(n, ball, t) {
  const e = entry(n, ball);
  const { r, c, d } = mapPoint(n, e.r, e.c, e.d, t);
  return { side: d, i: d % 2 ? c : r, dog: mapCell(n, ball.dog, t) };
}

// Drehen/Spiegeln (t = 0..7); Ball-Reihenfolge um t rotiert (Farbtausch).
// Bei ungerader Anzahl Drehungen+Spiegelungen tauschen '/' und '\'.
export function transform(puzzle, t) {
  const { n } = puzzle, B = puzzle.balls.length;
  const flip = ((t & 3) + (t >> 2)) % 2;
  const cells = puzzle.mirrors.map((c) => mapCell(n, c, t));
  // mirrors aufsteigend, solution/start mit derselben Permutation
  const order = cells.map((_, j) => j).sort((a, b) => cells[a] - cells[b]);
  const ori = (list) => order.map((j) => list[j] ^ flip);
  return {
    ...puzzle,
    balls: puzzle.balls.map((_, k) => mapBall(n, puzzle.balls[(k + t) % B], t)),
    mirrors: order.map((j) => cells[j]),
    bushes: puzzle.bushes.map((c) => mapCell(n, c, t)).sort((a, b) => a - b),
    solution: ori(puzzle.solution),
    start: ori(puzzle.start),
  };
}

// Gleiche Zeichenkette für Rätsel, die durch Drehen, Spiegeln oder Farbtausch auseinander hervorgehen
export function canonical(puzzle) {
  let best = null;
  for (let t = 0; t < 8; t++) {
    const q = transform(puzzle, t);
    const s = [q.balls.map((b) => `${b.side},${b.i},${b.dog}`).sort().join(' '), q.mirrors.join(','),
      q.bushes.join(',')].join('|');
    if (best === null || s < best) best = s;
  }
  return best;
}

const pick = (rand, max) => Math.floor(rand() * max);

// Ein Versuch: Rätsel mit genau einer Lösung, logisch lösbar mit Tiefe in [minDepth, maxDepth], sonst null.
// id wird vom Werkzeug vergeben.
export function generate(n, ballCount, { mirrorsMin, mirrorsMax, minDepth, maxDepth }, rand) {
  // Büsche zuerst: sie ändern die Tiefe
  const bushes = new Set();
  const bushCount = 1 + pick(rand, Math.floor(n / 2));
  while (bushes.size < bushCount) bushes.add(pick(rand, n * n));
  const mirrorAt = new Map();   // Zelle -> Stellung
  const used = new Set(bushes); // Felder auf einem Weg, Doggys, Büsche
  const dogs = new Set();
  const balls = [];
  const target = mirrorsMin + pick(rand, mirrorsMax - mirrorsMin + 1);
  for (let k = 0; k < ballCount; k++) {
    let side, i;
    do { side = pick(rand, 4); i = pick(rand, n); } while (balls.some((b) => b.side === side && b.i === i));
    // Zielzahl Kurven: Rest gleichmässig auf die übrigen Bälle verteilen, mindestens 1
    const turns = Math.max(1, Math.ceil((target - mirrorAt.size) / (ballCount - k)));
    let { r, c, d } = entry(n, { side, i });
    let hits = 0, dog = -1;
    for (let step = 0; step < 4 * n * n && dog < 0; step++) {
      r += DR[d]; c += DC[d];
      if (r < 0 || c < 0 || r >= n || c >= n) return null;
      const cell = r * n + c;
      if (bushes.has(cell) || dogs.has(cell)) return null;
      if (mirrorAt.has(cell)) {
        d = (mirrorAt.get(cell) ? BACKSLASH : SLASH)[d];
        hits++;
      } else if (!used.has(cell) && hits < turns && rand() < 0.4) {
        const o = pick(rand, 2);
        mirrorAt.set(cell, o);
        d = (o ? BACKSLASH : SLASH)[d];
        hits++;
      } else if (!used.has(cell) && hits >= turns && rand() < 0.35) {
        dog = cell;
        dogs.add(cell);
      }
      used.add(cell);
    }
    if (dog < 0) return null;
    balls.push({ side, i, dog });
  }
  const mirrors = [...mirrorAt.keys()].sort((a, b) => a - b);
  if (mirrors.length < mirrorsMin || mirrors.length > mirrorsMax) return null;
  const solution = mirrors.map((c) => mirrorAt.get(c));
  const puzzle = { id: '', n, balls, mirrors, bushes: [...bushes].sort((a, b) => a - b), solution, start: [], depth: 0 };
  // jeder Spiegel getroffen, jeder Ball trifft einen Spiegel
  const hit = new Set();
  for (let k = 0; k < ballCount; k++) {
    const own = fly(puzzle, solution, k).cells.filter((cell) => mirrorAt.has(cell));
    if (!own.length) return null;
    own.forEach((cell) => hit.add(cell));
  }
  if (hit.size !== mirrors.length || !isSolved(puzzle, solution)) return null;
  if (countSolutions(puzzle) !== 1) return null;
  const r = solveLogic(puzzle);
  if (!r.solved || r.depth < minDepth || r.depth > maxDepth) return null;
  puzzle.depth = r.depth;
  do puzzle.start = mirrors.map(() => pick(rand, 2)); while (isSolved(puzzle, puzzle.start));
  return puzzle;
}
