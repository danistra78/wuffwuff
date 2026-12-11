// Löser und 💡 für Ball. Rein funktional, ohne DOM.
// ori[j] = 0, 1 oder null (offen), je Spiegel in der Reihenfolge von puzzle.mirrors.
import { fly, isSolved } from './rules.js';

// Brute-Force über alle 2^m Stellungen; bricht bei limit Lösungen ab
export function countSolutions(puzzle, limit = 2) {
  const m = puzzle.mirrors.length;
  let count = 0;
  for (let bits = 0; bits < 1 << m; bits++) {
    const ori = puzzle.mirrors.map((_, j) => (bits >> j) & 1);
    if (isSolved(puzzle, ori) && ++count >= limit) break;
  }
  return count;
}

// Widerspruch: ein Ball endet falsch; bei d > 0 auch, wenn für irgendeinen offenen Spiegel
// beide Stellungen in einen Widerspruch (Tiefe d-1) führen.
function contradiction(puzzle, ori, d) {
  const open = new Set();
  for (let k = 0; k < puzzle.balls.length; k++) {
    const f = fly(puzzle, ori, k);
    if (f.end === 'wrongDog' || f.end === 'bush' || f.end === 'out') return true;
    if (f.end === 'open') open.add(f.mirror);
  }
  if (d === 0) return false;
  for (const j of open) {
    if ([0, 1].every((v) => contradiction(puzzle, withValue(ori, j, v), d - 1))) return true;
  }
  return false;
}

function withValue(ori, j, v) {
  const o = ori.slice();
  o[j] = v;
  return o;
}

export function solveLogic(puzzle, maxDepth = 3) {
  const ori = puzzle.mirrors.map(() => null);
  const steps = [];
  let found = true;
  while (found && ori.includes(null)) {
    found = false;
    for (let d = 0; d <= maxDepth && !found; d++) {
      for (let k = 0; k < puzzle.balls.length && !found; k++) {
        const f = fly(puzzle, ori, k);
        if (f.end !== 'open') continue;
        const j = f.mirror;
        const bad = [0, 1].map((v) => contradiction(puzzle, withValue(ori, j, v), d));
        if (bad[0] === bad[1]) continue;
        const value = bad[0] ? 1 : 0;
        ori[j] = value;
        steps.push({ mirror: j, value, depth: d, ball: k });
        found = true;
      }
    }
  }
  return { solved: isSolved(puzzle, ori), steps, depth: Math.max(0, ...steps.map((s) => s.depth)) };
}

// 💡: erster Löser-Schritt, den die Stellung noch nicht erfüllt; ghost = Weg des Schritt-Balls
// mit korrigiertem Spiegel, bis einschliesslich des nächsten Spiegels danach.
export function hint(puzzle, ori) {
  const { solved, steps } = solveLogic(puzzle);
  if (!solved) return null;
  const step = steps.find((s) => ori[s.mirror] !== s.value);
  if (!step) return { type: 'throw' };
  const cells = fly(puzzle, withValue(ori, step.mirror, step.value), step.ball).cells;
  const at = cells.indexOf(puzzle.mirrors[step.mirror]);
  const next = cells.findIndex((c, i) => i > at && puzzle.mirrors.includes(c));
  return { type: 'flip', mirror: step.mirror, value: step.value, ghost: next < 0 ? cells : cells.slice(0, next + 1) };
}
