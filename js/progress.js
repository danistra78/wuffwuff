// Schwierigkeitskurve und Speicherstand
import { transform } from './generator.js';
// Bittet einmal um dauerhaften Speicher (iOS: v.a. installierte Web-App), still und ohne Folgen bei Ablehnung
globalThis.navigator?.storage?.persist?.().catch(() => {});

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
const VERSION = 1;
const DEFAULT_SETTINGS = { sound: true, autoMark: false };
// Stand der Einstellungs-Standards; ältere Saves bekommen einmalig die neuen Standards
const SETTINGS_REV = 2;
// Stand der Kurve; Rev 2: 10×10 nicht mehr endlos, danach 11×11 und endlos 12×12
const CURVE_REV = 2;

// Standard-Save: frisch bei jedem Aufruf, damit nichts geteilt wird
function defaultSave() {
  return {
    version: VERSION,
    section: 0,
    index: 0,
    totalSolved: 0,
    current: null,
    settings: { ...DEFAULT_SETTINGS },
    settingsRev: SETTINGS_REV,
    curveRev: CURVE_REV,
  };
}

// Rätsel für Abschnitt und Index. pools[n] ist das Array der Rätsel mit Grösse n.
export function pickPuzzle(pools, section, index) {
  const { n, count } = CURVE[section];
  const pool = pools[n];
  // Index auf den gültigen Bereich klemmen, damit nie ausserhalb des Pools gelesen wird
  const last = count === Infinity ? Infinity : count - 1;
  const i = Math.min(index, last);

  if (CURVE[section].tutorial) return pool[i];

  if (count === Infinity) {
    const len = pool.length;
    const t = Math.floor(i / len) % 8;
    const p = pool[i % len];
    return { ...transform(p, t), id: `${p.id}-t${t}` };
  }

  // Endlicher Abschnitt: gleichmässig über die unteren 70 % des Pools.
  // count === 1 umgehen, sonst Division durch 0.
  const len = pool.length;
  const k = count === 1 ? 0 : Math.round((i * (0.7 * (len - 1))) / (count - 1));
  return pool[k];
}

// Nächstes Rätsel: nächster Index, bzw. nächster Abschnitt am Ende
export function advance(save) {
  const { section, index } = save;
  const { count } = CURVE[section];
  const last = count !== Infinity && index + 1 >= count;
  // Ende der wiederholten Übung: zurück zum gemerkten Stand
  if (last && save.resume) {
    const { resume, ...rest } = save;
    return { ...rest, ...resume, totalSolved: save.totalSolved + 1 };
  }

  return {
    ...save,
    section: last ? section + 1 : section,
    index: last ? 0 : index + 1,
    totalSolved: save.totalSolved + 1,
    current: null,
  };
}

// Zurück zum Anfang des vorherigen Abschnitts, nie unter Abschnitt 1; in der Übung (0) wirkungslos
export function stepBack(save) {
  if (save.section === 0) return save;
  return {
    ...save,
    section: Math.max(1, save.section - 1),
    index: 0,
    current: null,
  };
}

// Übung von vorne; der bisherige Stand (samt laufendem Rätsel) wird gemerkt und folgt nach der Übung
export function repeatTutorial(save) {
  const resume = save.section === 0 ? save.resume
    : { section: save.section, index: save.index, current: save.current };
  return { ...save, section: 0, index: 0, current: null, ...(resume ? { resume } : {}) };
}

// Lädt den Save; bei fehlendem, kaputtem oder fremdem Eintrag der Standard
export function load(storage) {
  let raw;
  try {
    raw = storage.getItem(KEY);
  } catch {
    return defaultSave();
  }
  if (raw == null) return defaultSave();

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return defaultSave();
  }
  if (!data || typeof data !== 'object' || data.version !== VERSION) return defaultSave();
  if (!isValidFields(data)) return defaultSave();
  // kaputtes laufendes Rätsel oder kaputter Rücksprung: nur diese verwerfen, Fortschritt bleibt
  if (!isValidCurrent(data.current)) data.current = null;
  if ('resume' in data && !isValidResume(data.resume)) delete data.resume;

  const base = defaultSave();
  const settings = data.settings && typeof data.settings === 'object' ? data.settings : {};
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  // Rev 2: Auto-Pfoten standardmässig aus (Spiel war damit zu einfach)
  if (data.settingsRev !== SETTINGS_REV) merged.autoMark = false;
  // Curve-Rev 2: wer im alten Endlos-10×10 schon 10 gelöst hat, steht beim letzten 10×10 (laufendes Rätsel bleibt)
  const moved = data.curveRev !== CURVE_REV && data.section === 6 && data.index >= 10 ? { index: 9 } : {};
  return {
    ...base,
    ...data,
    ...moved,
    settings: merged,
    settingsRev: SETTINGS_REV,
    curveRev: CURVE_REV,
  };
}

const validPos = (section, index) =>
  Number.isInteger(section) && section >= 0 && section < CURVE.length && Number.isInteger(index) && index >= 0;

// Prüft Abschnitt, Index und Zähler; sonst Standard
function isValidFields(d) {
  const { section, index, totalSolved } = d;
  return validPos(section, index) && Number.isInteger(totalSolved) && totalSolved >= 0;
}

function isValidCurrent(current) {
  return current === null || (
    !!current && typeof current === 'object' &&
    current.puzzle !== undefined &&
    current.puzzle !== null &&
    Array.isArray(current.cells)
  );
}

function isValidResume(r) {
  return !!r && typeof r === 'object' && r.section > 0 && validPos(r.section, r.index) && isValidCurrent(r.current ?? null);
}

// Speichert den Save; Rückgabe false bei Fehler (Quota, Privatmodus)
export function store(storage, save) {
  try {
    storage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function reset() {
  return defaultSave();
}
