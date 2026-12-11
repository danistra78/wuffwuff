// Rätselvorrat erzeugen: node napf/tools/generate.mjs [--seed 1] [--size 9]
// Verteilt einzelne Starts auf worker_threads. Reproduzierbar: Start k einer Grösse n hat
// einen festen Seed, Ergebnisse werden in Reihenfolge von k ausgewertet.
// tutorial.json ist von Hand geschrieben und wird nicht erzeugt.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync, mkdirSync } from 'node:fs';
import { rng } from '../../wuffwuff/js/generator.js';
import { generate, canonical, difficulty } from '../js/generator.js';
import { solveLogic } from '../js/solver.js';

// [n, Paare, Anzahl]
const SIZES = [[5, 3, 20], [6, 4, 30], [7, 5, 40], [8, 6, 40], [9, 8, 100]];
const MAX_JOBS = 200_000;

// Seed für Start k bei Grösse n
function jobSeed(seed, n, k) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n, 0xc2b2ae35) ^ Math.imul(k + 1, 0x27d4eb2f);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return h >>> 0;
}

if (!isMainThread) {
  parentPort.on('message', ({ n, pairs, k, seed }) => {
    const p = generate(n, pairs, rng(jobSeed(seed, n, k)));
    parentPort.postMessage({ k, p, trials: p ? solveLogic(p).trials : 0 });
  });
} else {
  const args = process.argv.slice(2);
  const si = args.indexOf('--seed');
  const seed = si >= 0 ? Number(args[si + 1]) : 1;
  if (!Number.isInteger(seed)) { console.error('--seed braucht eine ganze Zahl'); process.exit(1); }
  const zi = args.indexOf('--size');
  const only = zi >= 0 ? Number(args[zi + 1]) : null;
  if (only !== null && !SIZES.some(([n]) => n === only)) { console.error(`--size: unbekannte Grösse ${args[zi + 1]}`); process.exit(1); }
  const outDir = new URL('../puzzles/', import.meta.url);
  mkdirSync(outDir, { recursive: true });
  const workers = Array.from({ length: Math.max(1, availableParallelism() - 1) },
    () => new Worker(new URL(import.meta.url)));

  const runSize = (n, pairs, count) => new Promise((resolve, reject) => {
    const results = new Map();   // k -> { p, trials }
    const canon = new Set();
    const chosen = [];
    let next = 0, done = 0, inFlight = 0, finished = false, okStarts = 0;
    const feed = (w) => {
      if (finished || next >= MAX_JOBS) return false;
      w.postMessage({ n, pairs, k: next++, seed }); inFlight++;
      return true;
    };
    for (const w of workers) {
      w.removeAllListeners('message');
      w.on('message', ({ k, p, trials }) => {
        inFlight--;
        results.set(k, { p, trials });
        // Ergebnisse streng in Reihenfolge von k übernehmen
        while (!finished && results.has(done)) {
          const q = results.get(done); results.delete(done); done++;
          if (!q.p) continue;
          okStarts++;
          const c = canonical(q.p);
          if (canon.has(c)) continue;
          canon.add(c); chosen.push(q);
          if (chosen.length === count) finished = true;
        }
        if (!finished) {
          if (!feed(w) && inFlight === 0) reject(new Error(`n=${n}: nur ${chosen.length} von ${count}`));
        } else if (inFlight === 0) resolve({ chosen, starts: done, okStarts });
      });
    }
    for (const w of workers) feed(w);
  });

  for (const [n, pairs, count] of SIZES) {
    if (only !== null && n !== only) continue;
    const t0 = performance.now();
    const { chosen, starts, okStarts } = await runSize(n, pairs, count);
    chosen.sort((a, b) => difficulty(a.p) - difficulty(b.p)); // stabil: Reihenfolge der Starts
    const out = chosen.map(({ p }, i) => ({
      id: `${n}-${String(i + 1).padStart(3, '0')}`, n, pairs: p.pairs, solution: p.solution,
    }));
    writeFileSync(new URL(`${n}.json`, outDir), '[\n' + out.map((p) => JSON.stringify(p)).join(',\n') + '\n]\n');
    const s = ((performance.now() - t0) / 1000).toFixed(1);
    console.log(`${n}×${n}/${pairs}: ${count} Rätsel in ${s} s (${starts} Starts, ${okStarts} eindeutig) -> ${n}.json`);
  }
  for (const w of workers) await w.terminate();
}
