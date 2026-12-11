// Schwierigkeitskurve und Speicherstand von Ball; das Gerüst steckt in shared/progress.js
import { transform } from './generator.js';
import { createProgress } from '../../shared/progress.js';

export const CURVE = [
  { n: 4, count: 3, tutorial: true },
  { n: 5, count: 5 },
  { n: 6, count: 8 },
  { n: 7, count: 10 },
  { n: 8, count: 10 },
  { n: 9, count: Infinity },
];

const KEY = 'ball.v1';

const progress = createProgress({
  key: KEY,
  version: 1,
  curve: CURVE,
  defaultSettings: { sound: true, twoBallSeen: false },
  transform,
  validCurrent: (c) => Array.isArray(c.ori),
});

export const { MAX_SIZES, pickPuzzle, advance, stepBack, repeatTutorial, setMax, load, store, reset } = progress;
