// Prüfseite: echtes Game; ?n=5..9 wählt die Rätselgrösse, ?i=Nummer das Rätsel,
// ?tut=0..2 zeigt Übungsschritt (Übungsrätsel 1..3) mit Geistern und Hand
import { Game } from '../js/state.js';
import { createBoard } from '../js/board.js';
import { startTutorial } from '../js/tutorial.js';

const q = new URLSearchParams(location.search);
const tut = q.get('tut');
const list = await (await fetch(tut === null ? `../puzzles/${q.get('n') || 6}.json` : '../puzzles/tutorial.json')).json();
const game = new Game(list[tut === null ? Number(q.get('i') || 0) : Number(tut)]);
const board = createBoard(document.getElementById('board'), game);
window.game = game; window.board = board;
if (tut !== null) window.tutorial = startTutorial(board, game, Number(tut), { bark: () => { document.title = 'wau'; } });
