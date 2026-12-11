// Löser und 💡 für Napf. Zellindex i = row*n + col.
// Zwei Werkzeuge: eine Suche mit Knotenbudget (Zählen, Vervollständigen)
// und ein logischer Löser mit zwei Köpfen pro Paar (Regeln 1–3).
import { isConnected, isSolved, emptyPaths, ownerOf, endpointOf } from './rules.js';

const nbCache = new Map();
function neighbours(n) {
  if (!nbCache.has(n)) {
    const nb = [];
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n), c = i % n, l = [];
      if (r > 0) l.push(i - n);
      if (c > 0) l.push(i - 1);
      if (c < n - 1) l.push(i + 1);
      if (r < n - 1) l.push(i + n);
      nb.push(l);
    }
    nbCache.set(n, nb);
  }
  return nbCache.get(n);
}

// Kürzester orthogonaler Weg from → to (BFS); free(c) sagt, ob ein Zwischenfeld oder das Ziel betretbar ist; null = keiner
export function shortestPath(n, from, to, free) {
  const nb = neighbours(n), prev = new Map([[from, -1]]), queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const x = queue[i];
    if (x === to) {
      const out = [];
      for (let c = to; c >= 0; c = prev.get(c)) out.unshift(c);
      return out;
    }
    for (const d of nb[x]) if (!prev.has(d) && free(d)) { prev.set(d, x); queue.push(d); }
  }
  return null;
}

// ---------- Suche mit einem Kopf pro Paar ----------

// fill: Füllregel; limit: nach so vielen Lösungen aufhören; wantSolution: erste Lösung merken
// Ergebnis { count, over, solution }; over = Budget überschritten
function search(puzzle, paths, fill, limit, budget, wantSolution) {
  const { n, pairs } = puzzle, N = n * n, P = pairs.length, nb = neighbours(n);
  const owner = new Int8Array(N).fill(-1);
  const head = new Int16Array(P), target = new Int16Array(P), done = new Array(P).fill(false);
  const path = [];
  let remaining = 0, emptyCount = N;
  pairs.forEach(([a, b], k) => { owner[a] = k; owner[b] = k; });
  for (let k = 0; k < P; k++) {
    const [a, b] = pairs[k], p = paths[k] || [];
    p.forEach((c) => { owner[c] = k; });
    if (isConnected(puzzle, p, k)) { done[k] = true; path.push(p.slice()); continue; }
    const start = p.length ? p[0] : a;
    path.push(p.length ? p.slice() : [a]);
    head[k] = path[k][path[k].length - 1];
    target[k] = start === a ? b : a;
    remaining++;
  }
  emptyCount = owner.reduce((s, o) => s + (o === -1 ? 1 : 0), 0);

  const hAt = new Int8Array(N), tAt = new Int8Array(N), seen = new Uint8Array(N), stack = new Int16Array(N);
  // false = Zustand kann nicht mehr zur Lösung führen
  function feasible() {
    hAt.fill(-1); tAt.fill(-1); seen.fill(0);
    for (let k = 0; k < P; k++) if (!done[k]) { hAt[head[k]] = k; tAt[target[k]] = k; }
    let both = 0;
    for (let s = 0; s < N; s++) {
      if (owner[s] !== -1 || seen[s]) continue;
      let sp = 0, hm = 0, tm = 0;
      stack[sp++] = s; seen[s] = 1;
      while (sp) {
        const x = stack[--sp];
        let usable = 0;
        for (const d of nb[x]) {
          if (owner[d] === -1) {
            usable++;
            if (!seen[d]) { seen[d] = 1; stack[sp++] = d; }
          } else {
            if (hAt[d] >= 0) { hm |= 1 << hAt[d]; usable++; }
            if (tAt[d] >= 0) { tm |= 1 << tAt[d]; usable++; }
          }
        }
        if (fill && usable < 2) return false;
      }
      if (fill && hm === 0) return false;
      both |= hm & tm;
    }
    for (let k = 0; k < P; k++) {
      if (!done[k] && !nb[head[k]].includes(target[k]) && !((both >> k) & 1)) return false;
    }
    return true;
  }

  let nodes = 0, count = 0, over = false, solution = null;
  const dist = (a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n));
  function dfs() {
    if (++nodes > budget) { over = true; return; }
    if (remaining === 0) {
      if (!fill || emptyCount === 0) {
        count++;
        if (wantSolution && !solution) solution = path.map((p) => p.slice());
      }
      return;
    }
    let bk = -1, bo = null;
    for (let k = 0; k < P; k++) {
      if (done[k]) continue;
      const o = nb[head[k]].filter((c) => owner[c] === -1 || c === target[k]);
      if (!o.length) return;
      if (!bo || o.length < bo.length) { bk = k; bo = o; }
    }
    if (!fill) bo.sort((x, y) => dist(x, target[bk]) - dist(y, target[bk]));
    const k = bk, prev = head[k];
    for (const c of bo) {
      const fin = c === target[k];
      path[k].push(c);
      if (fin) { done[k] = true; remaining--; } else { owner[c] = k; emptyCount--; head[k] = c; }
      if (feasible()) dfs();
      path[k].pop();
      if (fin) { done[k] = false; remaining++; } else { owner[c] = -1; emptyCount++; head[k] = prev; }
      if (over || count >= limit) return;
    }
  }
  if (feasible()) dfs();
  return { count, over, solution };
}

// Lösungen mit Füllregel ab leerem Brett; Infinity = Budget überschritten
export function countCompletions(puzzle, limit = 2, budget = 2e6) {
  const r = search(puzzle, emptyPaths(puzzle), true, limit, budget, false);
  return r.over ? Infinity : r.count;
}

// Eine Verbindung aller Paare ohne Füllregel, vorhandene Wege bleiben Präfix.
// null = keine, undefined = Budget überschritten
export function findCompletion(puzzle, paths, budget = 1e4) {
  const r = search(puzzle, paths, false, 1, budget, true);
  if (r.solution) return r.solution;
  return r.over ? undefined : null;
}

// ---------- Logik mit zwei Köpfen pro Paar ----------
// Kopf h = 2k + Seite (0 = Hund, 1 = Napf); heads[h] = Feld oder -1, wenn das Paar fertig ist.

function logicState(puzzle, paths) {
  const { n, pairs } = puzzle, N = n * n, P = pairs.length;
  const owner = new Int8Array(N).fill(-1), heads = new Int16Array(2 * P).fill(-1), real = new Uint8Array(2 * P);
  pairs.forEach(([a, b], k) => { owner[a] = k; owner[b] = k; });
  pairs.forEach(([a, b], k) => {
    const p = paths[k] || [];
    p.forEach((c) => { owner[c] = k; });
    if (isConnected(puzzle, p, k)) return;
    if (!p.length) { heads[2 * k] = a; heads[2 * k + 1] = b; real[2 * k] = real[2 * k + 1] = 1; return; }
    const s = p[0] === a ? 0 : 1;
    heads[2 * k + s] = p[p.length - 1]; real[2 * k + s] = 1;
    heads[2 * k + 1 - s] = s === 0 ? b : a;
  });
  return { N, P, nb: neighbours(n), owner, heads, real };
}

const cloneState = (st) => ({ ...st, owner: st.owner.slice(), heads: st.heads.slice() });

// Zug eines Kopfes auf sein Feld; trifft er den Gegenkopf, ist das Paar fertig
function applyMove(st, h, to) {
  if (to === st.heads[h ^ 1]) { st.heads[h] = -1; st.heads[h ^ 1] = -1; return; }
  st.owner[to] = h >> 1;
  st.heads[h] = to;
}

// Beim Zusammentreffen zieht der echte Kopf (der Weg ist derselbe)
function norm(st, h, to) {
  if (to === st.heads[h ^ 1] && !st.real[h] && st.real[h ^ 1]) return { h: h ^ 1, to: st.heads[h] };
  return { h, to };
}

const usableFrom = (st, h) => st.nb[st.heads[h]].filter((c) => st.owner[c] === -1 || c === st.heads[h ^ 1]);

// Regeln 1 und 2: erzwungene Züge sammeln; bad = Widerspruch
function scan(st) {
  const { N, nb, owner, heads, real } = st, moves = [];
  const headAt = new Int8Array(N).fill(-1);
  heads.forEach((c, h) => { if (c >= 0) headAt[c] = h; });
  for (let h = 0; h < heads.length; h++) {
    if (heads[h] < 0) continue;
    const u = usableFrom(st, h);
    if (u.length === 0) return { bad: true };
    if (u.length === 1) moves.push(norm(st, h, u[0]));
  }
  for (let c = 0; c < N; c++) {
    if (owner[c] !== -1) continue;
    let cnt = 0;
    const hs = [];
    for (const d of nb[c]) {
      if (owner[d] === -1) cnt++;
      else if (headAt[d] >= 0) { cnt++; hs.push(headAt[d]); }
    }
    if (cnt < 2) return { bad: true };
    if (cnt !== 2 || !hs.length) continue;
    if (hs.length === 1) moves.push(norm(st, hs[0], c));
    else if ((hs[0] >> 1) === (hs[1] >> 1)) moves.push(norm(st, real[hs[0]] ? hs[0] : hs[1], c));
    else return { bad: true };
  }
  return { bad: false, moves };
}

// Widerspruch ohne erzwungenen Zug: Paar getrennt oder leeres Feld ohne Kopf in Reichweite
function floodBad(st) {
  const { N, P, nb, owner, heads } = st;
  const headAt = new Int8Array(N).fill(-1), seen = new Uint8Array(N), masks = [];
  heads.forEach((c, h) => { if (c >= 0) headAt[c] = h; });
  for (let s = 0; s < N; s++) {
    if (owner[s] !== -1 || seen[s]) continue;
    const stack = [s];
    let m = 0;
    seen[s] = 1;
    while (stack.length) {
      const x = stack.pop();
      for (const d of nb[x]) {
        if (owner[d] === -1) { if (!seen[d]) { seen[d] = 1; stack.push(d); } } else if (headAt[d] >= 0) m |= 1 << headAt[d];
      }
    }
    if (m === 0) return true;
    masks.push(m);
  }
  for (let k = 0; k < P; k++) {
    if (heads[2 * k] < 0 || nb[heads[2 * k]].includes(heads[2 * k + 1])) continue;
    const both = (1 << (2 * k)) | (1 << (2 * k + 1));
    if (!masks.some((m) => (m & both) === both)) return true;
  }
  return false;
}

// Regeln 1–2 bis Stillstand; false = Widerspruch
function propagate(st) {
  for (;;) {
    const r = scan(st);
    if (r.bad) return false;
    if (!r.moves.length) return !floodBad(st);
    applyMove(st, r.moves[0].h, r.moves[0].to);
  }
}

// Regel 3: jeden Zug jedes Kopfes probeweise annehmen; null = Widerspruch, sonst erzwungene Züge
function probe(st) {
  const forced = [];
  for (let h = 0; h < st.heads.length; h++) {
    if (st.heads[h] < 0) continue;
    const options = usableFrom(st, h);
    const ok = options.filter((c) => {
      const t = cloneState(st);
      applyMove(t, h, c);
      return propagate(t);
    });
    if (!ok.length) return null;
    if (ok.length === 1 && options.length > 1) forced.push(norm(st, h, ok[0]));
  }
  return forced;
}

// Nächster erzwungener Zug an einem echten Kopf; unechte Köpfe werden nur intern bewegt
function logicStep(st) {
  let probed = false;
  for (;;) {
    const r = scan(st);
    if (r.bad) return null;
    let moves = r.moves;
    if (!moves.length) {
      if (floodBad(st)) return null;
      moves = probe(st);
      if (!moves || !moves.length) return null;
      probed = true;
    }
    const m = moves.find((x) => st.real[x.h]);
    if (m) return { move: m, probed };
    applyMove(st, moves[0].h, moves[0].to);
  }
}

export function nextLogicStep(puzzle, paths) {
  const st = logicState(puzzle, paths);
  const r = logicStep(st);
  return r ? { k: r.move.h >> 1, from: st.heads[r.move.h], cell: r.move.to } : null;
}

export function solveLogic(puzzle) {
  const st = logicState(puzzle, emptyPaths(puzzle));
  let trials = 0;
  for (;;) {
    const r = logicStep(st);
    if (!r) break;
    if (r.probed) trials++;
    applyMove(st, r.move.h, r.move.to);
  }
  return { solved: st.heads.every((c) => c < 0) && st.owner.every((o) => o >= 0), trials };
}

// ---------- 💡 ----------

// Lösung (oder Umkehrung), die den Weg als Präfix hat; null = Weg weicht ab
function orient(sol, path) {
  if (path.length > sol.length) return null;
  const rev = sol.slice().reverse();
  return [sol, rev].find((s) => path.every((c, i) => c === s[i])) || null;
}

function commonPrefix(sol, path) {
  const len = (s) => { let i = 0; while (i < path.length && path[i] === s[i]) i++; return i; };
  return Math.max(len(sol), len(sol.slice().reverse()));
}

// Schritt auf dem Weg s (Zellfolge ab Endpunkt), der path als Präfix hat
function nextOf(s, k, path) {
  return path.length ? { type: 'step', k, from: path[path.length - 1], cell: s[path.length] }
    : { type: 'step', k, from: s[0], cell: s[1] };
}

// budget: Knotenbudget der Suche (nur zum Testen anders als der Standard)
export function hint(puzzle, paths, fillAll, order = [], budget = undefined) {
  if (isSolved(puzzle, paths, fillAll)) return null;
  const P = puzzle.pairs.length;
  const ord = [...new Set([...order, ...puzzle.pairs.keys()])].filter((k) => k < P);
  const open = ord.filter((k) => !isConnected(puzzle, paths[k], k));
  const dev = ord.filter((k) => !orient(puzzle.solution[k], paths[k]));
  // Schritt entlang der Lösung für ein offenes Paar, dessen Weg Präfix ist und dessen nächstes Feld frei ist
  const fromSolution = () => {
    for (const k of open) {
      const s = orient(puzzle.solution[k], paths[k]);
      if (!s) continue;
      const step = nextOf(s, k, paths[k]);
      if (ownerOf(paths, step.cell) < 0) return step;
    }
    return null;
  };
  // Ohne Füllregel: kürzester freier Weg vom Wegende zum Napf, wenn danach noch alles verbindbar ist
  const shortStep = (budget) => {
    for (const k of open) {
      const [dog, bowl] = puzzle.pairs[k], p = paths[k];
      const start = p.length ? p[0] : dog, end = p.length ? p.at(-1) : dog, target = start === dog ? bowl : dog;
      const way = shortestPath(puzzle.n, end, target, (c) => c === target || (ownerOf(paths, c) < 0 && endpointOf(puzzle, c) < 0));
      if (!way || way.length < 2) continue;
      const full = paths.map((q, i) => (i === k ? [...(p.length ? p : [dog]), ...way.slice(1)] : q));
      if (findCompletion(puzzle, full, budget)) return { type: 'step', k, from: end, cell: way[1] };
    }
    return null;
  };
  const error = (k, keep) => ({ type: 'error', k, keep });
  if (fillAll) {
    if (dev.length) return error(dev[0], commonPrefix(puzzle.solution[dev[0]], paths[dev[0]]));
    const s = nextLogicStep(puzzle, paths);
    return s ? { type: 'step', ...s } : fromSolution();
  }
  if (!dev.length) return shortStep(budget) || fromSolution();
  const found = findCompletion(puzzle, paths, budget);
  if (found) {
    const k = open[0];
    return nextOf(found[k], k, paths[k]);
  }
  const k = dev[0], path = paths[k], fallback = error(k, commonPrefix(puzzle.solution[k], path));
  // Budget aufgebraucht: lieber ein sicherer Schritt auf der Lösung, erst dann den Weg kürzen
  if (found === undefined) return fromSolution() || fallback;
  // Die Vervollständigbarkeit nimmt mit der Länge ab: grösstes Präfix finden, das noch geht
  const cut = (keep) => findCompletion(puzzle, paths.map((p, i) => (i === k ? p.slice(0, keep) : p)), budget);
  let lo = 0, hi = path.length - 1;
  if (!cut(0)) return fallback;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2), r = cut(mid);
    if (r === undefined) return fallback;
    if (r) lo = mid; else hi = mid - 1;
  }
  return error(k, lo);
}
