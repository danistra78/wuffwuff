// Rätselvorrat erzeugen: node ball/tools/generate.mjs [--seed 1]
// Reproduzierbar: jede Datei hat einen festen Seed. tutorial.json ist von Hand geschrieben.
import { writeFileSync, mkdirSync } from 'node:fs';
import { rng } from '../../wuffwuff/js/generator.js';
import { generate, canonical } from '../js/generator.js';

// deep: Anzahl mit Tiefe ≥ 1, Rest Tiefe 0
const FILES = [
  { n: 5, balls: [1, 1], mirrorsMin: 2, mirrorsMax: 3, minDepth: 0, maxDepth: 0, count: 30, deep: 0 },
  { n: 6, balls: [2, 2], mirrorsMin: 4, mirrorsMax: 5, minDepth: 0, maxDepth: 3, count: 40, deep: null },
  { n: 7, balls: [2, 3], mirrorsMin: 6, mirrorsMax: 8, minDepth: 0, maxDepth: 3, count: 40, deep: 24 },
  { n: 8, balls: [3, 3], mirrorsMin: 8, mirrorsMax: 11, minDepth: 1, maxDepth: 3, count: 40, deep: 40 },
  { n: 9, balls: [3, 4], mirrorsMin: 10, mirrorsMax: 14, minDepth: 1, maxDepth: 3, count: 60, deep: 60 },
];
const MAX_TRIES = 50_000_000;

const args = process.argv.slice(2);
const si = args.indexOf('--seed');
const seed = si >= 0 ? Number(args[si + 1]) : 1;
if (!Number.isInteger(seed)) { console.error('--seed braucht eine ganze Zahl'); process.exit(1); }
const outDir = new URL('../puzzles/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const byMirrors = (a, b) => a.mirrors.length - b.mirrors.length; // stabil: Reihenfolge der Funde

for (const spec of FILES) {
  const t0 = performance.now();
  const rand = rng(seed * 1000 + spec.n);
  const canon = new Set();
  const shallow = [], deep = [];
  // deep === null: Tiefe egal, alles landet in shallow
  const wantDeep = spec.deep ?? 0, wantShallow = spec.count - wantDeep;
  let tries = 0;
  while (shallow.length < wantShallow || deep.length < wantDeep) {
    if (++tries > MAX_TRIES) { console.error(`n=${spec.n}: zu wenige Rätsel`); process.exit(1); }
    const balls = spec.balls[0] + Math.floor(rand() * (spec.balls[1] - spec.balls[0] + 1));
    const p = generate(spec.n, balls, spec, rand);
    if (!p) continue;
    const bucket = spec.deep !== null && p.depth >= 1 ? deep : shallow;
    if (bucket.length >= (bucket === deep ? wantDeep : wantShallow)) continue;
    const c = canonical(p);
    if (canon.has(c)) continue;
    canon.add(c);
    bucket.push(p);
  }
  shallow.sort(byMirrors);
  deep.sort(byMirrors);
  // Tiefe 0 und ≥ 1 abwechselnd, damit pickPuzzle auch im unteren Teil des Vorrats Tiefe ≥ 1 zieht
  const list = [];
  while (shallow.length || deep.length) {
    if (shallow.length) list.push(shallow.shift());
    if (deep.length) list.push(deep.shift());
  }
  const out = list.map((p, i) => ({ ...p, id: `${spec.n}-${String(i + 1).padStart(3, '0')}` }));
  writeFileSync(new URL(`${spec.n}.json`, outDir), '[\n' + out.map((p) => JSON.stringify(p)).join(',\n') + '\n]\n');
  const s = ((performance.now() - t0) / 1000).toFixed(1);
  const d1 = out.filter((p) => p.depth >= 1).length;
  console.log(`${spec.n}×${spec.n}: ${out.length} Rätsel (${d1} mit Tiefe ≥ 1) in ${s} s, ${tries} Versuche -> ${spec.n}.json`);
}
