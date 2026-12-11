// Prüfseite: echtes Game; ?n=5..9 wählt die Rätselgrösse, ?i=Nummer das Rätsel.
// 🏠 baut das Brett ab (auch mitten im Flug), ▶ wirft, 💡 zeigt den Hinweis.
import { Game } from '../js/state.js';
import { createBoard } from '../js/board.js';
import { hint } from '../js/solver.js';

const q = new URLSearchParams(location.search);
const list = await (await fetch(`../puzzles/${q.get('n') || 6}.json`)).json();
const game = new Game(list[Number(q.get('i') || 0)]);
const svg = document.getElementById('board');
let board = createBoard(svg, game);
window.game = game; window.board = board; window.throws = 0;

document.getElementById('throw').addEventListener('click', async () => {
  const flights = game.throwBalls();
  if (!flights) return;
  window.throws++;
  try { await board?.animateThrow(flights); } finally { game.endThrow(); }
  if (game.solved) await board?.celebrate();
});
document.getElementById('hint').addEventListener('click', () => {
  if (!game.throwing) board?.showHint(hint(game.puzzle, game.ori));
});
document.getElementById('home').addEventListener('click', () => {
  board?.destroy();
  board = null;
  window.board = null;
  document.title = 'home';
});
