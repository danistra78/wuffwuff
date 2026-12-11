// SVG-Brett: Darstellung und Wisch-Eingabe. Zeichnet nur; Spielzustand liegt im Game.
// game = { puzzle, paths, beginStroke(cell), moveStroke(cell), endStroke(), strokeEnd(), onChange(fn) }
import { PALETTE, PATTERNS, PATTERN_SVG } from '../../shared/palette.js';
import { cellAt, stepCells } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const LINE = '#4a4a4a';
const GAP = 8; // Lücke zwischen den Kacheln
const TILE_R = 14;

const el = (name, attrs = {}, parent) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
};

export function createBoard(svgEl, game, opts = {}) {
  const interactive = opts.interactive !== false;
  const ac = new AbortController();
  const { signal } = ac;
  let destroyed = false;
  const { puzzle } = game;
  const { n, pairs } = puzzle;
  const size = n * CELL;
  const uid = `b${Math.random().toString(36).slice(2, 7)}`;
  const center = (i) => ({ x: (i % n) * CELL + CELL / 2, y: Math.floor(i / n) * CELL + CELL / 2 });

  svgEl.replaceChildren();
  svgEl.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svgEl.setAttribute('role', 'img');
  svgEl.setAttribute('aria-label', 'Spielbrett');
  svgEl.classList.add('board');

  // Muster-Kachel 25 (ab 8×8 grösser, 50), teilt CELL: jede Kachel beginnt mit derselben Musterlage
  const ps = n >= 8 ? 50 : 25;
  const defs = el('defs', {}, svgEl);
  pairs.forEach((_, k) => {
    if (PATTERNS[k] === 'none') return;
    const p = el('pattern', { id: `${uid}-p${k}`, width: ps, height: ps, patternUnits: 'userSpaceOnUse' }, defs);
    p.innerHTML = `<g transform="scale(${ps / 24})">${PATTERN_SVG[PATTERNS[k]]}</g>`;
  });

  // Kacheln: leer weiss, belegt in Paarfarbe plus Muster
  const tileG = el('g', {}, svgEl);
  const tiles = [], bases = [], pats = [];
  for (let i = 0; i < n * n; i++) {
    const g = el('g', { class: 'tile' }, tileG);
    const r = { x: (i % n) * CELL + GAP / 2, y: Math.floor(i / n) * CELL + GAP / 2, width: CELL - GAP, height: CELL - GAP, rx: TILE_R };
    bases.push(el('rect', { ...r, fill: '#fff' }, g));
    pats.push(el('rect', { ...r, fill: 'none' }, g));
    tiles.push(g);
  }

  // Mittellinien je Paar, darüber die Endpunkte (statisch)
  const lineG = el('g', { fill: 'none', 'pointer-events': 'none' }, svgEl);
  const lines = pairs.map(() => el('path', {
    stroke: LINE, 'stroke-opacity': 0.55, 'stroke-width': CELL * 0.16, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, lineG));
  const endG = el('g', { 'text-anchor': 'middle', 'pointer-events': 'none' }, svgEl);
  const dogs = [];
  pairs.forEach(([dog, bowl], k) => {
    [[dog, '🐶'], [bowl, '🥣']].forEach(([cell, emoji], j) => {
      const { x, y } = center(cell);
      const g = el('g', { class: j === 0 ? 'cell dog' : 'cell' }, endG);
      g.style.transformOrigin = `${x}px ${y}px`;
      const base = { cx: x, cy: y, r: CELL * 0.42 };
      el('circle', { ...base, fill: PALETTE[k] }, g);
      if (PATTERNS[k] !== 'none') el('circle', { ...base, fill: `url(#${uid}-p${k})` }, g);
      el('circle', { ...base, fill: 'none', stroke: LINE, 'stroke-width': 5 }, g);
      const t = el('text', { x, y, dy: '0.35em', 'font-size': CELL * 0.5 }, g);
      t.textContent = emoji;
      if (j === 0) dogs.push(g);
    });
  });

  // Finger-Hinweis (Übung) und Overlay über allem; render() fasst beide nie an
  const fingerEl = el('text', { 'font-size': CELL * 0.5, 'text-anchor': 'middle', display: 'none', 'pointer-events': 'none' }, svgEl);
  fingerEl.textContent = '👆';
  const overlay = el('g', { class: 'overlay', 'pointer-events': 'none' }, svgEl);
  function setFinger(cell) {
    fingerEl.setAttribute('display', cell < 0 ? 'none' : 'inline');
    if (cell >= 0) {
      const { x, y } = center(cell);
      fingerEl.setAttribute('x', x + CELL * 0.15);
      fingerEl.setAttribute('y', y + CELL * 0.45);
    }
  }

  function render() {
    const owner = new Array(n * n).fill(-1);
    game.paths.forEach((p, k) => p.forEach((c) => { owner[c] = k; }));
    for (let i = 0; i < n * n; i++) {
      const k = owner[i];
      bases[i].setAttribute('fill', k < 0 ? '#fff' : PALETTE[k]);
      pats[i].setAttribute('fill', k >= 0 && PATTERNS[k] !== 'none' ? `url(#${uid}-p${k})` : 'none');
    }
    game.paths.forEach((p, k) => {
      lines[k].setAttribute('d', p.length < 2 ? '' : p.map((c, j) => { const { x, y } = center(c); return `${j ? 'L' : 'M'}${x} ${y}`; }).join(' '));
    });
  }

  const flashTimers = new Map();
  function flash(cells) {
    for (const i of cells) {
      const g = tiles[i];
      if (!g) continue;
      clearTimeout(flashTimers.get(i));
      g.classList.remove('flash');
      void g.getBoundingClientRect(); // Animation neu starten
      g.classList.add('flash');
      flashTimers.set(i, setTimeout(() => g.classList.remove('flash'), 1500));
    }
  }

  let celebrateTimer = 0;
  function celebrate() {
    dogs.forEach((g, k) => { g.style.animationDelay = `${k * 120}ms`; });
    svgEl.classList.add('celebrate');
    clearTimeout(celebrateTimer);
    celebrateTimer = setTimeout(() => {
      svgEl.classList.remove('celebrate');
      dogs.forEach((g) => { g.style.animationDelay = ''; });
    }, 2700 + dogs.length * 120);
  }

  // Eingabe: ab dem aktuellen Wegende lückenlos zur Zelle unter dem Finger
  let pid = null;
  const cellOf = (e) => {
    const r = svgEl.getBoundingClientRect();
    return cellAt(e.clientX - r.left, e.clientY - r.top, n, r.width);
  };
  const follow = (cell) => {
    const end = game.strokeEnd();
    if (end < 0 || cell < 0) return;
    for (const c of stepCells(n, end, cell)) game.moveStroke(c);
  };
  const finish = () => {
    if (pid === null) return;
    pid = null;
    game.endStroke();
  };

  if (interactive) {
    svgEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (pid !== null) {
        if (!e.isPrimary) return;
        finish(); // verwaiste Geste (verpasstes pointerup) abschliessen
      }
      const cell = cellOf(e);
      if (cell < 0) return;
      e.preventDefault();
      if (!game.beginStroke(cell)) return;
      pid = e.pointerId;
      try { svgEl.setPointerCapture(pid); } catch { /* Pointer schon weg */ }
    }, { signal });
    svgEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const evs = e.getCoalescedEvents?.() ?? [];
      for (const ev of evs.length ? evs : [e]) follow(cellOf(ev));
    }, { signal });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      svgEl.addEventListener(type, (e) => { if (e.pointerId === pid) finish(); }, { signal });
    }
    svgEl.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  const off = game.onChange(() => { if (!destroyed) render(); });
  function destroy() {
    destroyed = true;
    finish(); // offenen Strich abschliessen, bevor die Listener weg sind
    ac.abort();
    off?.();
    clearTimeout(celebrateTimer);
    flashTimers.forEach(clearTimeout);
    svgEl.classList.remove('celebrate', 'board');
    svgEl.replaceChildren();
    svgEl.removeAttribute('viewBox');
  }

  render();
  return { render, flash, celebrate, overlay, setFinger, destroy };
}
