// Rätsel erzeugen und umformen. Zellindex i = row*n + col.
// generate() läuft nur im Werkzeug (napf/tools/generate.mjs); transform() und canonical() braucht auch das Spiel.
import { countCompletions, solveLogic } from './solver.js';

// Zelle nach Drehung (t & 3 mal 90°) und Spiegelung (t >> 2)
function mapCell(n, c, t) {
  let r = Math.floor(c / n), q = c % n;
  for (let i = 0; i < (t & 3); i++) [r, q] = [q, n - 1 - r];
  if (t & 4) q = n - 1 - q;
  return r * n + q;
}

// Drehen/Spiegeln (t = 0..7); die Paar-Reihenfolge wird um t rotiert (Farbtausch)
export function transform(puzzle, t) {
  const { n } = puzzle, P = puzzle.pairs.length;
  const m = (c) => mapCell(n, c, t);
  const at = (k) => (k + t) % P;
  return {
    ...puzzle,
    pairs: puzzle.pairs.map((_, k) => puzzle.pairs[at(k)].map(m)),
    solution: puzzle.solution.map((_, k) => puzzle.solution[at(k)].map(m)),
  };
}

// Gleiche Zeichenkette für Rätsel, die durch Drehen, Spiegeln oder Farbtausch auseinander hervorgehen
export function canonical(puzzle) {
  let best = null;
  for (let t = 0; t < 8; t++) {
    const s = puzzle.pairs.map((p) => p.map((c) => mapCell(puzzle.n, c, t)).join('-')).sort().join(' ');
    if (best === null || s < best) best = s;
  }
  return best;
}

// Anzahl benachbarter, nicht aufeinanderfolgender Felder innerhalb desselben Wegs
export function selfTouches(puzzle) {
  const { n } = puzzle;
  let count = 0;
  for (const path of puzzle.solution) {
    const idx = new Map(path.map((c, i) => [c, i]));
    path.forEach((c, i) => {
      const r = Math.floor(c / n), q = c % n;
      for (const d of [q < n - 1 ? c + 1 : -1, r < n - 1 ? c + n : -1]) {
        const j = idx.get(d);
        if (d >= 0 && j !== undefined && Math.abs(j - i) !== 1) count++;
      }
    });
  }
  return count;
}

function neighbours(n, c) {
  const r = Math.floor(c / n), q = c % n, l = [];
  if (r > 0) l.push(c - n);
  if (q > 0) l.push(c - 1);
  if (q < n - 1) l.push(c + 1);
  if (r < n - 1) l.push(c + n);
  return l;
}

// Backbite: ein Ende des Wegs an ein anderes Feld des Wegs hängen, Teilstück umdrehen.
// Ergebnis hat dieselben Felder; null, wenn das Ende keinen Nachbarn weiter hinten im Weg hat.
function backbite(path, n, rand) {
  const flip = rand() < 0.5, p = flip ? path.slice().reverse() : path;
  const opts = neighbours(n, p[0]).map((c) => p.indexOf(c)).filter((j) => j > 1);
  if (!opts.length) return null;
  const j = opts[Math.floor(rand() * opts.length)];
  const q = [...p.slice(0, j).reverse(), ...p.slice(j)];
  return flip ? q.reverse() : q;
}

// Zufälliger Hamilton-Weg: Schlange, dann viele Backbite-Schritte
function hamiltonPath(n, rand) {
  let path = [];
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) path.push(r * n + (r % 2 ? n - 1 - q : q));
  for (let i = 0; i < n * n * 10; i++) path = backbite(path, n, rand) || path;
  return path;
}

// Zufällige Längen, Summe total, jede mindestens 3
function lengths(total, count, rand) {
  const len = new Array(count).fill(3);
  for (let i = 0; i < total - 3 * count; i++) len[Math.floor(rand() * count)]++;
  return len;
}

const touches = (n, paths) => selfTouches({ n, solution: paths });

// Ein Zug: Endfeld an ein benachbartes Ende eines anderen Wegs hängen, oder Backbite im Weg
function neighbourMove(n, paths, rand) {
  const k = Math.floor(rand() * paths.length);
  if (rand() < 0.3) {
    const b = backbite(paths[k], n, rand);
    return b && paths.map((p, i) => (i === k ? b : p));
  }
  if (paths[k].length <= 3) return null;
  const fromEnd = rand() < 0.5, p = fromEnd ? paths[k].slice().reverse() : paths[k];
  const cell = p[0];
  const targets = [];
  paths.forEach((o, j) => {
    if (j === k) return;
    for (const atEnd of [false, true]) {
      if (neighbours(n, cell).includes(o[atEnd ? o.length - 1 : 0])) targets.push([j, atEnd]);
    }
  });
  if (!targets.length) return null;
  const [j, atEnd] = targets[Math.floor(rand() * targets.length)];
  return paths.map((o, i) => {
    if (i === k) return fromEnd ? p.slice(1).reverse() : p.slice(1);
    if (i === j) return atEnd ? [...o, cell] : [cell, ...o];
    return o;
  });
}

// Rätsel mit eindeutiger Lösung (Füllregel, logisch lösbar) oder null; id wird vom Werkzeug vergeben
export function generate(n, pairCount, rand) {
  const hp = hamiltonPath(n, rand);
  let paths = [], at = 0;
  for (const l of lengths(n * n, pairCount, rand)) { paths.push(hp.slice(at, at + l)); at += l; }
  let cost = touches(n, paths), idle = 0;
  while (cost > 0) {
    if (++idle > n * n * 50) return null;
    const next = neighbourMove(n, paths, rand);
    if (!next) continue;
    const c = touches(n, next);
    if (c > cost) continue;
    if (c < cost) idle = 0;
    paths = next; cost = c;
  }
  const puzzle = { id: '', n, pairs: paths.map((p) => [p[0], p[p.length - 1]]), solution: paths };
  if (countCompletions(puzzle) !== 1 || !solveLogic(puzzle).solved) return null;
  return puzzle;
}

// Schwierigkeit für die Reihenfolge im Vorrat: zuerst der längste Umweg eines Wegs (Wege, die weit
// aussen herum müssen, sind für Menschen am schwersten), dann Probe-Schritte des Lösers, dann alle Umwege zusammen
export function difficulty(puzzle) {
  const { n } = puzzle;
  const detours = puzzle.solution.map((s) => {
    const a = s[0], b = s[s.length - 1];
    return s.length - 1 - (Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)));
  });
  return Math.max(...detours) * 10000 + solveLogic(puzzle).trials * 100 + detours.reduce((x, y) => x + y, 0);
}
