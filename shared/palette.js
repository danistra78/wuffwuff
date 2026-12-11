// Gemeinsame Farbpalette (Rot-Grün-tauglich) mit Mustern; Farbsimulation und Abstände
// Weiche Pastelle: Ausgangswerte aus einer früheren Zufallssuche, danach um ca. 20 % Sättigung verstärkt (Luma-Mischung).
// Stand: L* 72-94, C* 30-45 (CIELab); Farbtöne rund ums Farbrad (max. 2 pro 40°-Fenster bei den ersten 10, max. 3 bei allen 16),
// Paar-ΔE >= 10 normal/deutan/protan, Kontrast >= 3:1 zu #4a4a4a, Nachbar-ΔE >= 20 bei eindeutiger Einfärbung aller Rätsel.
// Farben 11-16 (ab 11×11) per Zufallssuche gegen dieselben Kriterien ergänzt.
export const PALETTE = ['#eeaf6d', '#77b5ff', '#bdfdc6', '#efa9cf', '#77ecff', '#f09eab', '#ffeea1', '#93ffe1', '#84ffff', '#e5a58e',
  '#9694bb', '#e4eb7d', '#83c4ef', '#cfd998', '#8f94d9', '#d3817f'];
export const PATTERNS = ['dots', 'stripes', 'checks', 'waves', 'cross', 'diag', 'rings', 'zigzag', 'grid', 'none',
  'vstripes', 'antidiag', 'squares', 'bigdot', 'dashes', 'triangles'];

const MATRIX = {
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
};

const toLinear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const fromLinear = (v) => {
  v = Math.min(1, Math.max(0, v));
  return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
};
const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Machado 2009, Schweregrad 1.0, in linearem RGB; gibt [r,g,b] 0..255 zurück
export function simulate(hex, type) {
  const m = MATRIX[type];
  if (!m) throw new Error(`Unbekannter Typ: ${type}`);
  const lin = parse(hex).map(toLinear);
  return m.map((row) => Math.round(fromLinear(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])));
}

function lab(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

// CIE76; Argumente sind Hex-Strings oder [r,g,b]
export function deltaE(a, b) {
  const la = lab(typeof a === 'string' ? parse(a) : a);
  const lb = lab(typeof b === 'string' ? parse(b) : b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

// Paar-Abstand: kleinstes ΔE unter deutan und protan
export function simDistance(a, b) {
  return Math.min(deltaE(simulate(a, 'deutan'), simulate(b, 'deutan')), deltaE(simulate(a, 'protan'), simulate(b, 'protan')));
}

// Muster: dezente, graue, durchscheinende Striche über der Pastellfläche; gezeichnet in 24x24, als Kachel 25x25
const S = 'stroke="#4a4a4a" stroke-opacity="0.28" stroke-width="2.5" stroke-linecap="round" fill="none"';
export const PATTERN_SVG = {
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
