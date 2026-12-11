// Schwierigkeitskurve und Speicherstand von WuffWuff; das Gerüst steckt in shared/progress.js
import { transform } from './generator.js';
import { createProgress } from '../../shared/progress.js';

export const CURVE = [
  { n: 4, count: 3, tutorial: true },
  { n: 5, count: 5 },
  { n: 6, count: 8 },
  { n: 7, count: 10 },
  { n: 8, count: 10 },
  { n: 9, count: 10 },
  { n: 10, count: 10 },
  { n: 11, count: 10 },
  { n: 12, count: Infinity },
];

const KEY = 'doggyBattle.v1';
// Stand der Einstellungs-Standards; ältere Saves bekommen einmalig die neuen Standards
const SETTINGS_REV = 2;
// Stand der Kurve; Rev 2: 10×10 nicht mehr endlos, danach 11×11 und endlos 12×12
const CURVE_REV = 2;

const progress = createProgress({
  key: KEY,
  version: 1,
  curve: CURVE,
  defaultSettings: { sound: true, autoMark: false },
  transform,
  extra: { settingsRev: SETTINGS_REV, curveRev: CURVE_REV },
  // Rev 2: Auto-Pfoten standardmässig aus (Spiel war damit zu einfach).
  // Curve-Rev 2: wer im alten Endlos-10×10 schon 10 gelöst hat, steht beim letzten 10×10 (laufendes Rätsel bleibt)
  migrate(data, merged) {
    if (data.settingsRev !== SETTINGS_REV) merged.autoMark = false;
    return data.curveRev !== CURVE_REV && data.section === 6 && data.index >= 10 ? { index: 9 } : {};
  },
  validCurrent: (c) => Array.isArray(c.cells),
});

export const { MAX_SIZES, pickPuzzle, advance, stepBack, repeatTutorial, setMax, load, store, reset } = progress;
