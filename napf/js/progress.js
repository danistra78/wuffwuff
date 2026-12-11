// Schwierigkeitskurve und Speicherstand von Napf; das Gerüst steckt in shared/progress.js
import { transform } from './generator.js';
import { createProgress } from '../../shared/progress.js';

// Paare je Grösse (Task 6): 4→2, 5→3, 6→4, 7→5, 8→6, 9→8
export const CURVE = [
  { n: 4, count: 3, tutorial: true },
  { n: 5, count: 5 },
  { n: 6, count: 8 },
  { n: 7, count: 10 },
  { n: 8, count: 10 },
  { n: 9, count: Infinity },
];

const KEY = 'napf.v1';

const progress = createProgress({
  key: KEY,
  version: 1,
  curve: CURVE,
  defaultSettings: { sound: true, fillAll: false, fillDemoSeen: false },
  transform,
  validCurrent: (c) => Array.isArray(c.paths),
});

export const { MAX_SIZES, pickPuzzle, advance, stepBack, repeatTutorial, setMax, load, store, reset } = progress;
