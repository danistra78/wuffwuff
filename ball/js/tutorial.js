// Übung ohne Text: ein Geister-Finger 👆 zeigt, was zu tun ist. Schritt 0 spielt die Regel einmal echt vor
// (▶, Busch, Spiegel kippen, ▶, Treffer), setzt danach auf den Start zurück; das Kind löst selbst.
// Schritte 1 und 2: Hand auf dem ersten falschen Spiegel (aus hint()), nach dem Kippen auf ▶.
import { hint } from './solver.js';

// opts.throwButton: DOM-Knopf ▶ (liegt in main.js); opts.onDemo(busy): Vorführung läuft (true) bzw. vorbei (false)
// opts.speed: Zeitfaktor (Standard 1, bei reduzierter Bewegung 0.3)
// opts.bark, opts.onDone (Hund bellt, Rätsel gelöst): nur die Tests nutzen sie, main.js erkennt den Sieg selbst
export function startTutorial(board, game, step, opts = {}) {
  const { throwButton } = opts;
  const reduced = opts.reduced ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const speed = opts.speed ?? (reduced ? 0.3 : 1);
  let stopped = false;
  let demoing = false; // eigene Änderungen der Vorführung sind keine Eingabe des Kindes
  let busy = false; // Sperre gemeldet: genau ein onDemo(false) je onDemo(true)
  const setBusy = (b) => { if (busy !== b) { busy = b; opts.onDemo?.(b); } };
  let finger = null;
  let wake = null;

  const wait = (ms) => new Promise((resolve) => {
    const t = setTimeout(() => { wake = null; resolve(); }, ms * speed);
    wake = () => { clearTimeout(t); resolve(); };
  });

  // 👆 über dem Wurf-Knopf; nicht im SVG, der Knopf liegt ausserhalb des Bretts
  function showThrowFinger() {
    if (finger || !throwButton) return;
    const r = throwButton.getBoundingClientRect();
    finger = throwButton.ownerDocument.createElement('div');
    finger.textContent = '👆';
    finger.setAttribute('aria-hidden', 'true');
    Object.assign(finger.style, {
      position: 'fixed', left: `${r.left + r.width / 2}px`, top: `${r.top + r.height * 0.6}px`,
      fontSize: `${Math.round(r.height * 0.9)}px`, pointerEvents: 'none', zIndex: '10',
      transform: 'translateX(-45%)',
    });
    throwButton.ownerDocument.body.append(finger);
    if (!reduced) finger.animate?.([{ transform: 'translateX(-45%)' }, { transform: 'translateX(-45%) translateY(-12%) scale(1.15)' }, { transform: 'translateX(-45%)' }], { duration: 1000, iterations: Infinity });
  }
  function hideThrowFinger() { finger?.remove(); finger = null; }

  // Hand nach Stand der Stellung: erster falscher Spiegel, sonst ▶
  function point() {
    hideThrowFinger();
    const h = hint(game.puzzle, game.ori);
    if (h?.type === 'flip') board.pointAt('mirror', h.mirror);
    else showThrowFinger();
  }

  async function demoThrow() {
    const flights = game.throwBalls();
    if (!flights) return null;
    await board.animateThrow(flights);
    game.endThrow();
    return flights;
  }

  async function demo() {
    demoing = true;
    setBusy(true);
    try {
      // Spiegel und Zielwert kommen aus hint(), nicht fest verdrahtet
      const h = hint(game.puzzle, game.ori);
      showThrowFinger(); await wait(1200); hideThrowFinger();
      if (stopped) return;
      await demoThrow(); await wait(500);
      if (stopped) return;
      if (h?.type === 'flip') {
        board.pointAt('mirror', h.mirror); await wait(1200);
        if (stopped) return;
        // absoluter Wert statt Umkippen: ein Tippen des Kindes zwischendurch kann ihn nicht umdrehen
        game.set(game.ori.map((v, i) => (i === h.mirror ? h.value : v)), true); await wait(600);
        if (stopped) return;
      }
      showThrowFinger(); await wait(1200); hideThrowFinger();
      if (stopped) return;
      await demoThrow();
      if (stopped) return;
      if (game.solved) { opts.bark?.(); await board.celebrate?.(); }
    } finally {
      // auch bei stop() mitten in der Demo: zurück auf Start, Stapel leer (das Kind löst selbst)
      game.set([...game.puzzle.start], false);
      game.undoStack = [];
      game.redoStack = [];
      demoing = false;
      setBusy(false);
    }
    if (!stopped) point();
  }

  const off = game.onChange(() => {
    if (stopped || demoing) return;
    if (game.solved) { stop(); opts.onDone?.(); return; }
    point();
  });
  const onTap = () => hideThrowFinger();
  throwButton?.addEventListener('click', onTap);

  function stop() {
    if (stopped) return;
    stopped = true;
    off?.();
    throwButton?.removeEventListener('click', onTap);
    hideThrowFinger();
    wake?.();
    setBusy(false); // sofort frei, nicht erst nach dem nächsten Warten der Vorführung
  }

  if (step === 0) demo();
  else point();
  return { stop };
}

// Erstes Rätsel mit zwei Bällen: Werfer und Doggy blinken paarweise nacheinander (main.js merkt sich twoBallSeen)
export async function twoBallIntro(board, game) {
  for (let k = 0; k < game.puzzle.balls.length; k++) await board.blinkPair(k);
}
