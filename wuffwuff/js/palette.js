// Rot-Grün-taugliche Pastellpalette: Farbe + Muster je Bereich
import { regionMap } from './rules.js';
import { PALETTE, PATTERNS, simulate, deltaE, simDistance } from '../../shared/palette.js';

export { PALETTE, PATTERNS, simulate, deltaE, simDistance };

// Nachbarbereiche je Bereich (4er-Nachbarschaft der Zellen)
function adjacency(puzzle) {
  const { n } = puzzle;
  const m = regionMap(puzzle);
  const count = Math.max(...m) + 1;
  const adj = Array.from({ length: count }, () => new Set());
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const a = m[r * n + c];
      if (c + 1 < n && m[r * n + c + 1] !== a) { adj[a].add(m[r * n + c + 1]); adj[m[r * n + c + 1]].add(a); }
      if (r + 1 < n && m[(r + 1) * n + c] !== a) { adj[a].add(m[(r + 1) * n + c]); adj[m[(r + 1) * n + c]].add(a); }
    }
  }
  return adj;
}

// Paarweiser simulierter Abstand der Palettenfarben (zwischengespeichert)
let distKey = '', DIST = [];
function distances() {
  const key = PALETTE.join();
  if (key !== distKey) { DIST = PALETTE.map((a) => PALETTE.map((b) => simDistance(a, b))); distKey = key; }
  return DIST;
}

// Eindeutige Farben: jeder Bereich bekommt einen eigenen Palettenindex (n <= 16).
// Bis 10 Bereiche nur die ersten 10 Farben, damit bestehende Rätsel gleich aussehen.
// Deterministisches Backtracking (Bereiche nach Nachbarzahl absteigend, Farben nach Index);
// die Schwelle für das minimale Nachbar-ΔE sinkt von 40 in Schritten von 5 bis 0,
// die erste lösbare Schwelle gewinnt.
export function assignColors(puzzle) {
  const DIST = distances();
  const adj = adjacency(puzzle).map((s) => [...s]);
  const k = adj.length;
  if (k > PALETTE.length) throw new Error('Mehr Bereiche als Farben');
  const m = Math.max(10, k);
  const order = adj.map((_, i) => i).sort((a, b) => adj[b].length - adj[a].length || a - b);
  for (let min = 40; min >= 0; min -= 5) {
    const out = new Array(k).fill(-1);
    const used = new Array(m).fill(false);
    const go = (pos) => {
      if (pos === k) return true;
      const reg = order[pos];
      for (let c = 0; c < m; c++) {
        if (used[c] || adj[reg].some((nb) => out[nb] >= 0 && DIST[c][out[nb]] < min)) continue;
        out[reg] = c; used[c] = true;
        if (go(pos + 1)) return true;
        out[reg] = -1; used[c] = false;
      }
      return false;
    };
    if (go(0)) return out;
  }
  throw new Error('Keine Farbzuordnung gefunden');
}
