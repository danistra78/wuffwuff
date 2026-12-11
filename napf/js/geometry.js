// Reine Geometrie ohne DOM: Pixel zu Feld und lückenlose Schritte

// Feld unter Pixel (x, y) bei Brettbreite size; -1 ausserhalb
export function cellAt(x, y, n, size) {
  if (!(x >= 0 && y >= 0 && x < size && y < size)) return -1;
  const s = size / n;
  return Math.floor(y / s) * n + Math.floor(x / s);
}

// Felder von `from` nach `to` (ohne from, mit to), nur waagrecht/senkrecht: erst entlang der Zeile, dann entlang der Spalte
export function stepCells(n, from, to) {
  if (from < 0 || to < 0 || from >= n * n || to >= n * n) return [];
  const out = [];
  let r = Math.floor(from / n), c = from % n;
  const tr = Math.floor(to / n), tc = to % n;
  while (c !== tc) { c += Math.sign(tc - c); out.push(r * n + c); }
  while (r !== tr) { r += Math.sign(tr - r); out.push(r * n + c); }
  return out;
}
