// Prüfseite Übung: ?step=0..2 wählt die Übung (tutorial.json), ?two=1 zeigt die Zwei-Bälle-Einführung (erstes 2-Ball-Rätsel aus 6.json).
import { Game } from '../js/state.js';
import { createBoard } from '../js/board.js';
import { startTutorial, twoBallIntro } from '../js/tutorial.js';

const q = new URLSearchParams(location.search);
const two = q.get('two');
const list = await (await fetch(two ? '../puzzles/6.json' : '../puzzles/tutorial.json')).json();
const puzzle = two ? list.find((p) => p.balls.length === 2) : list[Number(q.get('step') || 0)];
const game = new Game(puzzle);
const board = createBoard(document.getElementById('board'), game);
const throwButton = document.getElementById('throw');
window.game = game;
window.done = 0;

throwButton.addEventListener('click', async () => {
  const flights = game.throwBalls();
  if (!flights) return;
  try { await board.animateThrow(flights); } finally { game.endThrow(); }
  if (game.solved) await board.celebrate();
});

if (two) { await twoBallIntro(board, game); document.title = 'intro-fertig'; }
else window.tut = startTutorial(board, game, Number(q.get('step') || 0), { throwButton, onDone: () => { window.done++; } });
