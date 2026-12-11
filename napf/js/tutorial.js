// Übung ohne Text: Geister im Overlay zeigen die Regel, danach Hand 👆. Geister ändern game.paths nie.
// Der erste Strich des Spielers (game.onChange) beendet die Übung; opts.onStart wird dann einmal gerufen.
import { PALETTE } from '../../shared/palette.js';
import { shortestPath } from './solver.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;

// ---- reine Helfer (getestet in test/tutorial.test.mjs) ----

// Kürzester freier Weg von Paar k, beginnend am Hund; fremde Hunde und Näpfe sind gesperrt (Rückfall: Lösungsweg)
export function demoPath(puzzle, k) {
  const [dog, bowl] = puzzle.pairs[k];
  const own = new Set(puzzle.pairs[k]);
  const other = new Set(puzzle.pairs.flat().filter((c) => !own.has(c)));
  const way = shortestPath(puzzle.n, dog, bowl, (c) => !other.has(c));
  if (way) return way;
  const p = [...puzzle.solution[k]];
  return p[0] === dog ? p : p.reverse();
}

const adj = (n, a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;

// Paar 1 läuft in den Weg von Paar 0: second geht bis zum ersten Feld, das an ein Innenfeld von first grenzt, und dann auf dieses Innenfeld
export function cutDemo(puzzle) {
  const first = demoPath(puzzle, 0);
  const second = demoPath(puzzle, 1);
  const inner = (c) => first.slice(1, -1).findIndex((f) => adj(puzzle.n, c, f)) + 1;
  const at = second.findIndex((c) => inner(c) > 0);
  if (at < 0) return null;
  const cutAt = inner(second[at]);
  return { first, second: [...second.slice(0, at + 1), first[cutAt]], cutAt };
}

// ---- Zeichnen ----

// leere Felder blinken (3×, macht board.flash); Aufrufer merkt sich settings.fillDemoSeen
export function fillDemo(board, game) {
  const used = new Set(game.paths.flat());
  board.flash([...Array(game.puzzle.n ** 2).keys()].filter((i) => !used.has(i)));
}

// opts.bark: Hund bellt; opts.onStart: Spieler hat begonnen; opts.reduced: Bewegung kürzen (Standard: Systemeinstellung)
export function startTutorial(board, game, step, opts = {}) {
  const { overlay } = board;
  const doc = overlay.ownerDocument;
  const { puzzle } = game;
  const { n } = puzzle;
  const reduced = opts.reduced ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const speed = reduced ? 0.15 : 1; // Zeitfaktor
  let stopped = false;
  let timers = [];

  const el = (name, attrs = {}, parent = layer) => {
    const e = doc.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    parent.append(e);
    return e;
  };
  const layer = doc.createElementNS(NS, 'g');
  layer.setAttribute('class', 'tut-layer');
  overlay.append(layer);

  const at = (ms, fn) => timers.push(setTimeout(() => { if (!stopped) fn(); }, ms * speed));
  const center = (i) => ({ x: (i % n) * CELL + CELL / 2, y: Math.floor(i / n) * CELL + CELL / 2 });
  const d = (cells) => cells.map((c, j) => { const { x, y } = center(c); return `${j ? 'L' : 'M'}${x} ${y}`; }).join(' ');

  const ghostPath = (k, cells) => el('path', {
    d: d(cells), fill: 'none', stroke: PALETTE[k], 'stroke-opacity': 0.75, 'stroke-width': CELL * 0.3,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'tut-ghost',
  });

  // Hand 👆, Spitze auf der Zelle; pulse = Antippen-Bewegung (CSS)
  let hand = null;
  function placeHand(cell, pulse) {
    if (!hand) {
      hand = el('g', { class: 'tut-hand' });
      hand.inner = el('g', {}, hand);
      const t = el('text', { x: CELL * 0.15, y: CELL * 0.45, 'font-size': CELL * 0.5, 'text-anchor': 'middle' }, hand.inner);
      t.textContent = '👆';
    }
    const { x, y } = center(cell);
    hand.setAttribute('transform', `translate(${x - CELL * 0.15} ${y - CELL * 0.45 + CELL * 0.45})`);
    hand.inner.setAttribute('class', pulse ? 'tut-pulse' : '');
  }

  // Geisterweg wächst Zelle für Zelle ab t0 in dur ms; Hand läuft mit. Gibt das Ende (ms) zurück.
  function drawPath(k, cells, t0, dur, done) {
    let path;
    const per = dur / Math.max(1, cells.length - 1);
    cells.forEach((_, j) => at(t0 + j * per, () => {
      if (j === 0) path = ghostPath(k, cells.slice(0, 1));
      else path.setAttribute('d', d(cells.slice(0, j + 1)));
      placeHand(cells[j], false);
    }));
    at(t0 + dur + 50, () => done(path));
    return t0 + dur + 50;
  }

  function cleanGhosts() { Array.from(layer.children).forEach((c) => { if (c !== hand) c.remove(); }); }

  function intro() {
    const dog = puzzle.pairs[0][0];
    if (step === 0) {
      const end = drawPath(0, demoPath(puzzle, 0), 400, 1500, () => opts.bark?.());
      at(end + 700, () => { cleanGhosts(); placeHand(dog, true); });
    } else if (step === 1) {
      const cut = cutDemo(puzzle);
      let firstPath;
      at(300, () => { firstPath = ghostPath(0, cut.first); });
      const end = drawPath(1, cut.second, 900, 1000, () => {
        firstPath.setAttribute('d', d(cut.first.slice(0, cut.cutAt)));
        firstPath.setAttribute('class', 'tut-ghost tut-wiggle');
      });
      at(end + 1000, () => { cleanGhosts(); hand?.remove(); hand = null; });
    } else {
      placeHand(dog, true);
    }
  }

  const off = game.onChange(() => { stop(); opts.onStart?.(); });
  function stop() {
    if (stopped) return;
    stopped = true;
    off?.();
    timers.forEach(clearTimeout);
    timers = [];
    layer.remove();
  }

  intro();
  return { stop };
}
