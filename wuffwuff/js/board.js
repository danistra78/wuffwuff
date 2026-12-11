// SVG-Gitter: Darstellung und Touch-Eingabe. Zeichnet nur; Spielzustand liegt in Game.
import { PALETTE, PATTERNS, assignColors } from './palette.js';
import { regionMap } from './rules.js';
import { cellAt, classifyGesture } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const LINE = '#4a4a4a';
const GAP = 8; // Lücke zwischen den Kacheln
const TILE_R = 14; // Eckenradius der Kacheln (Bereichsrand 18 minus halbe Lücke)

const el = (name, attrs = {}, parent) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
};

// Muster: dezente, graue, durchscheinende Striche über der Pastellfläche; gezeichnet in 24x24, als Kachel 25x25
const S = 'stroke="#4a4a4a" stroke-opacity="0.28" stroke-width="2.5" stroke-linecap="round" fill="none"';
const PATTERN_SVG = {
  dots: '<circle cx="6" cy="6" r="2.6" fill="#4a4a4a" fill-opacity="0.28"/><circle cx="18" cy="18" r="2.6" fill="#4a4a4a" fill-opacity="0.28"/>',
  stripes: `<path d="M0 6H24M0 18H24" ${S}/>`,
  checks: '<rect x="0" y="0" width="12" height="12" fill="#4a4a4a" fill-opacity="0.16"/><rect x="12" y="12" width="12" height="12" fill="#4a4a4a" fill-opacity="0.16"/>',
  waves: `<path d="M0 8Q6 2 12 8T24 8M0 20Q6 14 12 20T24 20" ${S}/>`,
  cross: `<path d="M6 2V10M2 6H10M18 14V22M14 18H22" ${S}/>`,
  diag: `<path d="M0 24L24 0M-6 6L6 -6M18 30L30 18" ${S}/>`,
  rings: `<circle cx="12" cy="12" r="6" ${S}/>`,
  zigzag: `<path d="M0 8L6 2L12 8L18 2L24 8M0 20L6 14L12 20L18 14L24 20" ${S}/>`,
  grid: `<path d="M0 12H24M12 0V24" ${S}/>`,
  none: '',
  vstripes: `<path d="M6 0V24M18 0V24" ${S}/>`,
  antidiag: `<path d="M0 0L24 24M18 -6L30 6M-6 18L6 30" ${S}/>`,
  squares: `<rect x="7" y="7" width="10" height="10" rx="1.5" ${S}/>`,
  bigdot: '<circle cx="12" cy="12" r="4.5" fill="#4a4a4a" fill-opacity="0.24"/>',
  dashes: `<path d="M3 6H9M15 18H21" ${S}/>`,
  triangles: `<path d="M12 6L18 17H6Z" ${S} stroke-linejoin="round"/>`,
};

export function createBoard(svgEl, game, opts = {}) {
  const interactive = opts.interactive !== false;
  const ac = new AbortController();
  const { signal } = ac;
  let destroyed = false;
  const { puzzle } = game;
  const n = puzzle.n;
  const size = n * CELL;
  const regions = regionMap(puzzle);
  const colors = assignColors(puzzle);
  const big = n >= 9; // grosse Gitter: gröbere, kräftigere Muster und Pfoten
  const uid = `b${Math.random().toString(36).slice(2, 7)}`;

  svgEl.replaceChildren();
  svgEl.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svgEl.setAttribute('role', 'img');
  svgEl.setAttribute('aria-label', 'Spielbrett');
  svgEl.classList.add('board');

  const defs = el('defs', {}, svgEl);
  PATTERNS.forEach((name, c) => {
    if (name === 'none') return;
    // 25 bzw. 50 teilt CELL: jede Kachel beginnt mit derselben Musterlage
    const t = big ? 50 : 25;
    const p = el('pattern', { id: `${uid}-p${c}`, width: t, height: t, patternUnits: 'userSpaceOnUse' }, defs);
    // gross: gröbere Kachel und rund 40 % kräftigere Deckkraft
    const svg = big ? PATTERN_SVG[name].replace(/opacity="([\d.]+)"/g, (_, o) => `opacity="${o * 1.4}"`) : PATTERN_SVG[name];
    p.innerHTML = `<g transform="scale(${t / 24})">${svg}</g>`;
  });

  const cellsOf = colors.map(() => []);
  regions.forEach((r, i) => cellsOf[r].push(i));

  // Kacheln: pro Feld ein abgerundetes Quadrat; die Lücken zeigen den Hintergrund
  const fills = el('g', {}, svgEl);
  colors.forEach((c, r) => {
    for (const i of cellsOf[r]) {
      const tile = { x: (i % n) * CELL + GAP / 2, y: Math.floor(i / n) * CELL + GAP / 2, width: CELL - GAP, height: CELL - GAP, rx: TILE_R };
      el('rect', { ...tile, fill: PALETTE[c] }, fills);
      if (PATTERNS[c] !== 'none') el('rect', { ...tile, fill: `url(#${uid}-p${c})` }, fills);
    }
  });

  const symbols = el('g', { 'text-anchor': 'middle', 'pointer-events': 'none' }, svgEl);
  const groups = [], texts = [], badges = [];
  for (let i = 0; i < n * n; i++) {
    const cx = (i % n) * CELL + CELL / 2, cy = Math.floor(i / n) * CELL + CELL / 2;
    const g = el('g', { class: 'cell' }, symbols);
    g.style.transformOrigin = `${cx}px ${cy}px`;
    el('circle', { class: 'ring', cx, cy, r: CELL * 0.4, fill: 'none', stroke: LINE, 'stroke-width': 5, opacity: 0 }, g);
    const t = el('text', { x: cx, y: cy, dy: '0.35em', 'font-size': CELL * 0.56 }, g);
    const b = el('text', { x: cx + CELL * 0.27, y: cy - CELL * 0.2, dy: '0.35em', 'font-size': CELL * 0.3, display: 'none' }, g);
    b.textContent = '⚠️';
    groups.push(g); texts.push(t); badges.push(b);
  }

  // Tastatur-Auswahl: dicker Rahmen ums Feld, erst nach der ersten Taste sichtbar
  const cursorEl = el('rect', { class: 'cursor', width: CELL - 4, height: CELL - 4, rx: TILE_R + 2, fill: 'none', stroke: LINE, 'stroke-width': 7, display: 'none', 'pointer-events': 'none' }, svgEl);
  function setCursor(i) {
    cursorEl.setAttribute('display', i < 0 ? 'none' : 'inline');
    if (i >= 0) { cursorEl.setAttribute('x', (i % n) * CELL + 2); cursorEl.setAttribute('y', Math.floor(i / n) * CELL + 2); }
  }

  // Overlay über allem (Rahmen, Symbole); render() fasst es nie an
  const overlay = el('g', { class: 'overlay', 'pointer-events': 'none' }, svgEl);
  const cellCenter = (i) => ({ x: (i % n) * CELL + CELL / 2, y: Math.floor(i / n) * CELL + CELL / 2 });

  const SYMBOL = { dog: ['🐶', 1], mark: ['🐾', 1], auto: ['🐾', big ? 0.55 : 0.4], empty: ['', 1] };
  function render() {
    const bad = game.conflicts();
    for (let i = 0; i < n * n; i++) {
      const v = game.view(i);
      const [ch, op] = SYMBOL[v];
      texts[i].textContent = ch;
      texts[i].setAttribute('opacity', op);
      texts[i].setAttribute('font-size', v === 'dog' ? CELL * 0.62 : CELL * (big ? 0.56 : 0.46));
      groups[i].classList.toggle('dog', v === 'dog');
      badges[i].setAttribute('display', v === 'dog' && bad.has(i) ? 'inline' : 'none');
    }
  }

  const playTimers = new Map(); // "i:cls" -> Timer; ein Neustart löscht den alten
  const play = (cells, cls, ms) => {
    for (const i of cells) {
      const g = groups[i];
      if (!g) continue;
      const key = `${i}:${cls}`;
      clearTimeout(playTimers.get(key));
      g.classList.remove(cls);
      void g.getBoundingClientRect(); // Animation neu starten
      g.classList.add(cls);
      playTimers.set(key, setTimeout(() => g.classList.remove(cls), ms));
    }
  };
  const wiggle = (cells) => play(cells, 'wiggle', 600);
  const pulse = (cells) => play(cells, 'pulse', 1500);
  let celebrateTimer = 0, confettiLayer = null, confettiTimer = 0;
  function clearConfetti() {
    clearTimeout(confettiTimer);
    confettiLayer?.remove();
    confettiLayer = null;
  }
  // Kurzer Pastell-Konfettiregen (SVG, kein Emoji, keine Pointer-Ereignisse); bei reduzierter Bewegung nur wenige, still einblendend
  function confetti() {
    clearConfetti();
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = calm ? 12 : 48;
    const layer = el('g', { class: 'confetti', 'pointer-events': 'none' }, svgEl);
    confettiLayer = layer;
    for (let k = 0; k < count; k++) {
      const x = Math.random() * size, y0 = calm ? Math.random() * size * 0.8 : -40 - Math.random() * size * 0.25;
      const r = 8 + Math.random() * 8;
      const common = { fill: PALETTE[k % PALETTE.length], stroke: LINE, 'stroke-opacity': 0.45, 'stroke-width': 2 };
      const kind = k % 3;
      const shape = kind === 0 ? el('circle', { ...common, cx: 0, cy: 0, r: r * 0.7 }, layer)
        : kind === 1 ? el('rect', { ...common, x: -r, y: -r * 0.5, width: r * 2, height: r, rx: 3 }, layer)
        : el('polygon', { ...common, points: `0,${-r} ${r * 0.9},${r * 0.7} ${-r * 0.9},${r * 0.7}`, 'stroke-linejoin': 'round' }, layer);
      if (typeof shape.animate !== 'function') continue;
      const drift = (Math.random() - 0.5) * 160, spin = (Math.random() - 0.5) * 720;
      const dur = calm ? 1800 : 1800 + Math.random() * 1400;
      const frames = calm
        ? [{ opacity: 0, transform: `translate(${x}px, ${y0}px)` }, { opacity: 1, offset: 0.3, transform: `translate(${x}px, ${y0}px)` }, { opacity: 0, transform: `translate(${x}px, ${y0}px)` }]
        : [{ opacity: 1, transform: `translate(${x}px, ${y0}px) rotate(0deg)` },
          { opacity: 1, offset: 0.8, transform: `translate(${x + drift * 0.8}px, ${y0 + (size + 80) * 0.8}px) rotate(${spin * 0.8}deg)` },
          { opacity: 0, transform: `translate(${x + drift}px, ${y0 + size + 80}px) rotate(${spin}deg)` }];
      shape.style.opacity = '0';
      shape.animate(frames, { duration: dur, delay: calm ? 0 : Math.random() * 500, easing: 'ease-in', fill: 'both' });
    }
    confettiTimer = setTimeout(clearConfetti, 4200);
  }
  function celebrate() {
    let k = 0;
    groups.forEach((g) => { if (g.classList.contains('dog')) g.style.animationDelay = `${(k++) * 120}ms`; });
    svgEl.classList.add('celebrate');
    clearTimeout(celebrateTimer);
    // 3 × 0,9 s (css celebrate) plus Verzögerung des letzten Doggys
    celebrateTimer = setTimeout(() => {
      svgEl.classList.remove('celebrate');
      groups.forEach((g) => { g.style.animationDelay = ''; });
    }, 2700 + k * 120);
    confetti();
  }

  // Eingabe
  let pid = null, points = [], swiping = false, done = 0;
  const local = (e) => {
    const r = svgEl.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const boardSize = () => svgEl.getBoundingClientRect().width;
  const reset = () => { pid = null; points = []; swiping = false; done = 0; };

  // Geste beenden; fehlendes pointerup/-cancel darf das Brett nie sperren
  const finish = (cancelled) => {
    if (swiping) game.endSwipe();
    else if (!cancelled && points.length) {
      const g = classifyGesture(points, n, boardSize());
      if (g.kind === 'swipe') {
        // erst beim Loslassen als Wisch erkannt: wie beim Bewegen anwenden
        game.beginSwipe();
        for (const c of g.cells) game.swipeOver(c);
        game.endSwipe();
      } else if (g.cell >= 0) game.tap(g.cell);
    }
    reset();
  };

  if (interactive) {
    svgEl.addEventListener('pointerdown', (e) => {
      if (pid !== null) {
        if (!e.isPrimary) return;
        finish(true); // verwaiste Geste (verpasstes pointerup) abbrechen
      }
      e.preventDefault();
      pid = e.pointerId;
      points = [local(e)];
      try { svgEl.setPointerCapture(pid); } catch { /* Pointer schon weg */ }
    }, { signal });
    svgEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      points.push(local(e));
      const g = classifyGesture(points, n, boardSize());
      if (g.kind !== 'swipe') return;
      if (!swiping) { swiping = true; game.beginSwipe(); }
      for (; done < g.cells.length; done++) game.swipeOver(g.cells[done]);
    }, { signal });
    svgEl.addEventListener('pointerup', (e) => {
      if (e.pointerId !== pid) return;
      points.push(local(e));
      finish(false);
    }, { signal });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      svgEl.addEventListener(type, (e) => {
        if (e.pointerId !== pid) return;
        finish(true);
      }, { signal });
    }

    svgEl.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  function destroy() {
    destroyed = true;
    ac.abort();
    clearTimeout(celebrateTimer);
    playTimers.forEach(clearTimeout);
    clearConfetti();
    svgEl.classList.remove('celebrate', 'board');
    svgEl.replaceChildren();
    svgEl.removeAttribute('viewBox');
  }

  game.onChange(() => { if (!destroyed) render(); });
  render();
  return { render, wiggle, pulse, celebrate, destroy, cellCenter, overlay, setCursor };
}
