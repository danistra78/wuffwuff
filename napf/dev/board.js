// Prüfseite: echtes Game; ?n=5..9 wählt die Rätselgrösse, ?i=Nummer das Rätsel
import { Game } from '../js/state.js';
import { createBoard } from '../js/board.js';

const q = new URLSearchParams(location.search);
const list = await (await fetch(`../puzzles/${q.get('n') || 6}.json`)).json();
const game = new Game(list[Number(q.get('i') || 0)]);
const board = createBoard(document.getElementById('board'), game);
window.game = game; window.board = board;
