// SVG-Brett von Ball: Darstellung, Tippen auf Spiegel, Flug-Animation. Spielzustand liegt im Game.
// Koordinaten: viewBox (n+1)*CELL im Quadrat, Gitter ab CELL/2; der Rand-Ring (halbe Feldbreite) trägt die Werfer.
import { PALETTE, PATTERNS, PATTERN_SVG } from '../../shared/palette.js';
import { entry } from './rules.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const O = CELL / 2; // Breite des Rand-Rings
const LINE = '#4a4a4a';
const GAP = 8; // Lücke zwischen den Kacheln
const TILE_R = 14;
const SPEED = 8; // Felder pro Sekunde
const FLIP_MS = 150;
const END_MS = 600; // Endanimation eines Balls
const SHORT_MS = 150; // Endanimation nach Überspringen
const QUIET_MS = 350; // nach Überspringen kein Kippen (Doppeltippen)
// Strichart je Ball (Rot-Grün-Schwäche); Lücken grösser als die Strichbreite, sonst laufen runde Enden zusammen
const DASHES = ['none', '30 26', '1 30', '44 24 1 24', '12 26', '70 28'];
// Spiegel lenken ab wie in rules.js: '/' bzw. '\' je Richtung
const SLASH = [3, 2, 1, 0];
const BACKSLASH = [1, 0, 3, 2];
const DR = [0, 1, 0, -1];
const DC = [1, 0, -1, 0];

const el = (name, attrs = {}, parent) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
};
const emoji = (parent, x, y, size, ch) => {
  const t = el('text', { x, y, dy: '0.35em', 'font-size': size, 'text-anchor': 'middle' }, parent);
  t.textContent = ch;
  return t;
};
// Gruppe dreht/skaliert um ihre eigene Mitte (für Web Animations)
const centered = (g) => { g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center'; return g; };

export function createBoard(svgEl, game, opts = {}) {
  const interactive = opts.interactive !== false;
  const reduced = opts.reduced ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const ac = new AbortController();
  const { signal } = ac;
  let destroyed = false;
  const { puzzle } = game;
  const { n, balls, mirrors, bushes } = puzzle;
  const size = (n + 1) * CELL;
  const uid = `b${Math.random().toString(36).slice(2, 7)}`;
  // Mitte von Zeile r, Spalte c; auch ausserhalb (-1 oder n) für den Rand-Ring, dort halb so weit
  const pos = (r, c) => ({
    x: c < 0 ? O / 2 : c >= n ? size - O / 2 : O + c * CELL + CELL / 2,
    y: r < 0 ? O / 2 : r >= n ? size - O / 2 : O + r * CELL + CELL / 2,
  });
  const center = (i) => pos(Math.floor(i / n), i % n);

  svgEl.replaceChildren();
  svgEl.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svgEl.setAttribute('role', 'img');
  svgEl.setAttribute('aria-label', 'Spielbrett');
  svgEl.classList.add('board');

  // Muster-Kachel 25 (ab 8×8 grösser, 50), teilt CELL und O
  const ps = n >= 8 ? 50 : 25;
  const defs = el('defs', {}, svgEl);
  balls.forEach((_, k) => {
    if (PATTERNS[k] === 'none') return;
    const p = el('pattern', { id: `${uid}-p${k}`, width: ps, height: ps, patternUnits: 'userSpaceOnUse' }, defs);
    p.innerHTML = `<g transform="scale(${ps / 24})">${PATTERN_SVG[PATTERNS[k]]}</g>`;
  });
  // Kreis in Farbe plus Muster plus Rand
  const disc = (parent, k, cx, cy, r, sw = 5) => {
    el('circle', { cx, cy, r, fill: PALETTE[k] }, parent);
    if (PATTERNS[k] !== 'none') el('circle', { cx, cy, r, fill: `url(#${uid}-p${k})` }, parent);
    el('circle', { cx, cy, r, fill: 'none', stroke: LINE, 'stroke-width': sw }, parent);
  };

  // Kacheln (Trefferfläche, Klasse cell); darüber Spuren, dann Inhalt, Geist, Bälle, Hand
  const tileG = el('g', {}, svgEl);
  const tiles = [];
  for (let i = 0; i < n * n; i++) {
    const { x, y } = center(i);
    const g = el('g', { class: 'cell' }, tileG);
    el('rect', { x: x - CELL / 2 + GAP / 2, y: y - CELL / 2 + GAP / 2, width: CELL - GAP, height: CELL - GAP, rx: TILE_R, fill: '#fff' }, g);
    tiles.push(g);
  }
  const trailG = el('g', { fill: 'none', 'pointer-events': 'none' }, svgEl);
  const itemG = el('g', { 'pointer-events': 'none' }, svgEl);

  // Spiegel: dickes dunkles Brettchen, gedreht per CSS-Transform; Winkel wächst immer um 90° (dreht stets gleich herum)
  const plank = (parent, x, y) => el('rect', {
    x: x - CELL * 0.44, y: y - CELL * 0.07, width: CELL * 0.88, height: CELL * 0.14, rx: CELL * 0.07, fill: LINE,
  }, parent);
  const angleOf = (v) => (v === 0 ? -45 : 45);
  const planks = mirrors.map((cell, j) => {
    const { x, y } = center(cell);
    const g = el('g', {}, itemG);
    g.style.transformBox = 'view-box';
    g.style.transformOrigin = `${x}px ${y}px`;
    plank(g, x, y);
    return { g, angle: angleOf(game.ori[j]), shown: game.ori[j] };
  });
  planks.forEach((p) => { p.g.style.transform = `rotate(${p.angle}deg)`; });

  bushes.forEach((cell) => { const { x, y } = center(cell); emoji(itemG, x, y, CELL * 0.62, '🌳'); });

  // Doggys und Werfer, je Ball gleiche Farbe und Muster
  const dogs = balls.map((b, k) => {
    const { x, y } = center(b.dog);
    const g = centered(el('g', { class: 'dog' }, itemG));
    disc(g, k, x, y, CELL * 0.42);
    emoji(g, x, y, CELL * 0.5, '🐶');
    tiles[b.dog].classList.add('dog');
    return g;
  });
  const starts = balls.map((b) => entry(n, b));
  const throwers = [];
  starts.forEach((s, k) => {
    const { x, y } = pos(s.r, s.c);
    const g = centered(el('g', {}, itemG));
    throwers.push(g);
    // Pfeil vom Kreis ins Gitter (in Wurfrichtung)
    const dx = DC[s.d], dy = DR[s.d];
    // Kreis ragt etwas über den Ring hinaus (Ring nur halbe Feldbreite), Pfeilspitze bis in den Kachelrand
    const tip = O / 2 + O * 0.75, base = O / 2 + O * 0.45, w = O * 0.28;
    el('path', {
      d: `M${x + dx * tip} ${y + dy * tip}L${x + dx * base - dy * w} ${y + dy * base + dx * w}L${x + dx * base + dy * w} ${y + dy * base - dx * w}Z`,
      fill: LINE,
    }, g);
    disc(g, k, x, y, O * 0.56, 3);
    emoji(g, x, y, O * 0.66, '🎾');
  });

  const ghostG = el('g', { 'pointer-events': 'none' }, svgEl);
  const ballG = el('g', { 'pointer-events': 'none' }, svgEl);
  const fingerEl = el('text', { 'font-size': CELL * 0.55, 'text-anchor': 'middle', display: 'none', 'pointer-events': 'none' }, svgEl);
  fingerEl.textContent = '👆';
  centered(fingerEl);

  // Flugweg als Punkte: Werfer, Zellen, bei 'out' der Rand-Ring dahinter
  function route(k, f) {
    const s = starts[k];
    const pts = [pos(s.r, s.c), ...f.cells.map(center)];
    if (f.end === 'out') {
      const last = f.cells[f.cells.length - 1];
      const prev = f.cells.length > 1 ? f.cells[f.cells.length - 2] : null;
      const lr = Math.floor(last / n), lc = last % n;
      let d = prev === null ? s.d : DR.findIndex((dr, i) => dr === lr - Math.floor(prev / n) && DC[i] === lc - (prev % n));
      const j = mirrors.indexOf(last);
      if (j >= 0) d = (game.ori[j] === 0 ? SLASH : BACKSLASH)[d];
      pts.push(pos(lr + DR[d], lc + DC[d]));
    }
    return pts;
  }
  const pathD = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

  // Blasse Spur in Paarfarbe, darin eine dünne dunkle Linie: helle Pastelle wären auf Weiss sonst kaum sichtbar
  function showTrail(k, pts) {
    const dash = { d: pathD(pts), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': DASHES[k % DASHES.length] };
    el('path', { ...dash, stroke: PALETTE[k], 'stroke-opacity': 0.35, 'stroke-width': CELL * 0.16 }, trailG);
    el('path', { ...dash, stroke: LINE, 'stroke-opacity': 0.35, 'stroke-width': CELL * 0.04 }, trailG);
  }

  // Warten mit Timer; endet früher bei skip() oder destroy()
  let wakers = new Set();
  const sleep = (ms) => new Promise((resolve) => {
    if (destroyed || ms <= 0) { resolve(); return; }
    const done = () => { clearTimeout(t); wakers.delete(done); resolve(); };
    const t = setTimeout(done, ms);
    wakers.add(done);
  });
  const wakeAll = () => { const w = wakers; wakers = new Set(); w.forEach((f) => f()); };
  const anims = new Set();
  const play = (target, frames, options) => {
    if (destroyed || !target.animate) return;
    const a = target.animate(frames, options);
    anims.add(a);
    a.onfinish = () => anims.delete(a);
  };

  let flying = false;
  let skipped = false;
  let quietUntil = 0;
  let raf = 0;

  // Endanimation eines Balls; der Ball verschwindet danach
  function finish(k, f, ballEl, inner, ms) {
    if (f.end === 'dog') {
      opts.onCatch?.(k); // main.js: Bellen
      play(dogs[k], [{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.15)' }, { transform: 'none' }], { duration: ms });
      play(inner, [{ transform: 'none' }, { transform: 'scale(0)' }], { duration: ms / 3, fill: 'forwards' });
    } else {
      if (f.end === 'wrongDog') {
        const g = dogs[balls.findIndex((b) => b.dog === f.at)];
        play(g, [{ transform: 'none' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-12deg)' }, { transform: 'none' }], { duration: ms });
      }
      play(inner, [{ transform: 'none' }, { transform: 'translateY(30%) scale(0)' }], { duration: ms, fill: 'forwards' });
    }
    setTimeout(() => ballEl.remove(), ms);
  }

  async function animateThrow(flights) {
    if (flying || destroyed || !flights) return;
    flying = true;
    skipped = false;
    trailG.replaceChildren();
    clearHint();
    const segMs = 1000 / SPEED / (reduced ? 4 : 1);
    try {
      for (let k = 0; k < flights.length && !destroyed; k++) {
        const f = flights[k];
        const pts = route(k, f);
        const ballEl = el('g', {}, ballG);
        const inner = centered(el('g', {}, ballEl));
        disc(inner, k, 0, 0, CELL * 0.2, 4);
        const place = (p) => ballEl.setAttribute('transform', `translate(${p.x} ${p.y})`);
        place(pts[0]);
        const total = (pts.length - 1) * segMs;
        if (!skipped) {
          const t0 = performance.now();
          const step = () => {
            const t = Math.min((performance.now() - t0) / segMs, pts.length - 1);
            const i = Math.min(Math.floor(t), pts.length - 2), u = t - i;
            place({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * u, y: pts[i].y + (pts[i + 1].y - pts[i].y) * u });
            raf = requestAnimationFrame(step);
          };
          raf = requestAnimationFrame(step);
          await sleep(total); // Timer statt rAF: läuft auch im Hintergrund zu Ende
          cancelAnimationFrame(raf);
        }
        if (destroyed) break;
        place(pts[pts.length - 1]);
        const ms = skipped || reduced ? SHORT_MS : END_MS;
        finish(k, f, ballEl, inner, ms);
        if (!skipped) await sleep(ms);
        showTrail(k, pts);
      }
      if (skipped) await sleep(SHORT_MS);
    } finally {
      cancelAnimationFrame(raf);
      flying = false;
      if (!destroyed && !game.lastFlights) trailG.replaceChildren();
    }
  }

  function skip() {
    if (!flying || skipped) return;
    skipped = true;
    quietUntil = performance.now() + QUIET_MS;
    wakeAll();
  }

  // 💡: Geisterweg und Brettchen in Zielstellung; bleibt bis zur nächsten Änderung
  function clearHint() {
    ghostG.replaceChildren();
    fingerEl.setAttribute('display', 'none');
  }
  async function showHint(h) {
    clearHint();
    if (!h || h.type !== 'flip' || destroyed) return;
    const pts = h.ghost.map(center);
    el('path', {
      d: pathD(pts), fill: 'none', stroke: LINE, 'stroke-opacity': 0.45, 'stroke-width': CELL * 0.1,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '2 18',
    }, ghostG);
    const { x, y } = center(mirrors[h.mirror]);
    const g = el('g', { opacity: 0.4 }, ghostG);
    plank(g, x, y).setAttribute('transform', `rotate(${angleOf(h.value)} ${x} ${y})`);
    pointAt('mirror', h.mirror);
    const ms = reduced ? 300 : 1200;
    play(tiles[mirrors[h.mirror]], [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: ms / 3, iterations: 3 });
    await sleep(ms);
  }

  // 👆 über Spiegel j, bis zur nächsten Änderung; den Wurf-Knopf zeigt main.js
  function pointAt(target, j) {
    if (target !== 'mirror' || destroyed) { if (!target) fingerEl.setAttribute('display', 'none'); return; }
    const { x, y } = center(mirrors[j]);
    fingerEl.setAttribute('x', x + CELL * 0.15);
    fingerEl.setAttribute('y', y + CELL * 0.5);
    fingerEl.setAttribute('display', 'inline');
    play(fingerEl, [{ transform: 'none' }, { transform: 'translateY(-10%) scale(1.15)' }, { transform: 'none' }], { duration: 1000, iterations: reduced ? 1 : 3 });
  }

  // Werfer und Doggy von Ball k hüpfen gemeinsam (Einführung bei zwei Bällen)
  async function blinkPair(k) {
    const ms = reduced ? 300 : 500;
    const times = reduced ? 1 : 2;
    const frames = [{ transform: 'none' }, { transform: 'scale(1.3)' }, { transform: 'none' }];
    [throwers[k], dogs[k]].forEach((g) => play(g, frames, { duration: ms, iterations: times, easing: 'ease-in-out' }));
    await sleep(ms * times + 150);
  }

  async function celebrate() {
    const ms = reduced ? 300 : 900;
    const times = reduced ? 1 : 3;
    dogs.forEach((g, k) => play(g, [{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.12)' }, { transform: 'none' }],
      { duration: ms, iterations: times, delay: k * 120, easing: 'ease-in-out' }));
    await sleep(ms * times + dogs.length * 120);
  }

  function render() {
    planks.forEach((p, j) => {
      if (p.shown === game.ori[j]) return;
      p.shown = game.ori[j];
      p.angle += 90;
      p.g.style.transition = reduced ? '' : `transform ${FLIP_MS}ms ease-out`;
      p.g.style.transform = `rotate(${p.angle}deg)`;
    });
    if (!game.lastFlights && !flying) trailG.replaceChildren();
  }

  if (interactive) {
    svgEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      if (flying) { skip(); return; }
      if (game.throwing || performance.now() < quietUntil) return;
      const r = svgEl.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * size - O;
      const y = ((e.clientY - r.top) / r.height) * size - O;
      const c = Math.floor(x / CELL), row = Math.floor(y / CELL);
      if (c < 0 || row < 0 || c >= n || row >= n) return;
      const j = mirrors.indexOf(row * n + c);
      if (j >= 0) game.flip(j);
    }, { signal });
    svgEl.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }
  // App im Hintergrund: Flug sofort beenden, damit animateThrow auflöst
  document.addEventListener('visibilitychange', () => { if (document.hidden) skip(); }, { signal });

  const off = game.onChange(() => {
    if (destroyed) return;
    clearHint();
    render();
  });

  function destroy() {
    destroyed = true;
    ac.abort();
    off?.();
    cancelAnimationFrame(raf);
    wakeAll();
    anims.forEach((a) => a.cancel());
    svgEl.classList.remove('board');
    svgEl.replaceChildren();
    svgEl.removeAttribute('viewBox');
  }

  return { animateThrow, skip, showHint, celebrate, pointAt, blinkPair, destroy };
}
