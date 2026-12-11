// Tastatur (Desktop): Taste → Aktion als reine Funktionen (getestet in test/keys.test.mjs).
// Pfeile/WASD nach Lage (e.code), Buchstaben-Kürzel nach Beschriftung (e.key, QWERTZ: Z bleibt Z).
const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};

export function keyAction({ code, key = '', shiftKey, ctrlKey, metaKey, altKey }) {
  if (altKey) return null;
  const k = key.toLowerCase();
  if (k === 'z') return { act: shiftKey ? 'redo' : 'undo' };
  if (k === 'y') return { act: 'redo' };
  if (ctrlKey || metaKey) return null; // Browser-Kürzel (Ctrl+W, Cmd+A …) nicht abfangen
  const m = MOVES[code];
  if (m) return { act: shiftKey ? 'swipe' : 'move', dx: m[0], dy: m[1] };
  if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') return { act: 'primary' };
  if (k === 'h') return { act: 'hint' };
  if (code === 'Escape') return { act: 'home' };
  return null;
}

// Auswahl im n×n-Gitter verschieben, am Rand stehen bleiben
export function moveCursor(i, dx, dy, n) {
  const clamp = (v) => Math.max(0, Math.min(n - 1, v));
  return clamp(Math.floor(i / n) + dy) * n + clamp((i % n) + dx);
}
