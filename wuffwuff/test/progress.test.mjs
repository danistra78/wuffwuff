import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURVE, MAX_SIZES, pickPuzzle, advance, stepBack, repeatTutorial, setMax, load, store, reset } from '../js/progress.js';
import { transform } from '../js/generator.js';

const pull = f => JSON.parse(readFileSync(new URL(`../puzzles/${f}`, import.meta.url), 'utf8'));
const pools = {
  4: pull('tutorial.json'),
  5: pull('5.json'),
  6: pull('6.json'),
  7: pull('7.json'),
  8: pull('8.json'),
  9: pull('9.json'),
  10: pull('10.json'),
  11: pull('11.json'),
  12: pull('12.json'),
};

const KEY = 'doggyBattle.v1';

// Fake-localStorage auf einem Map; ersetzt globalThis.localStorage, nach jedem Test zurückgesetzt
const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
});
function setStorage(ls) {
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true, writable: true });
}
function memStorage(over = {}) {
  const m = new Map();
  const s = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    raw: m,
    ...over,
  };
  setStorage(s);
  return s;
}

// Schwierigkeit als Vergleichsschlüssel (lexikografisch)
const cmpDiff = (a, b) => {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
};

const defaultSettings = { sound: true, autoMark: false };
const baseSave = (over = {}) => ({
  version: 1,
  section: 0,
  index: 0,
  totalSolved: 0,
  current: null,
  settings: { ...defaultSettings },
  settingsRev: 2,
  curveRev: 2,
  ...over,
});

// Gültige Lösung: eine Spalte je Zeile, keine zwei Doggys in Spalte oder Nachbarschaft
function isValidSolution(p) {
  const { n, solution } = p;
  if (solution.length !== n) return false;
  if (new Set(solution).size !== n) return false;
  for (let r = 1; r < n; r++) {
    if (Math.abs(solution[r] - solution[r - 1]) <= 1) return false;
  }
  return true;
}

test('CURVE: Abschnitte 4×4 bis 12×12, Tutorial zuerst, nur letzter unendlich', () => {
  assert.deepEqual(CURVE.map(s => s.n), [4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.equal(CURVE[0].tutorial, true);
  assert.equal(CURVE[0].count, 3);
  assert.equal(CURVE[6].count, 10);
  assert.equal(CURVE[7].count, 10);
  assert.equal(CURVE[8].count, Infinity);
});

test('pickPuzzle: erster Index jedes Abschnitts ist das leichteste Rätsel', () => {
  CURVE.forEach((s, section) => {
    const first = pickPuzzle(pools, section, 0);
    assert.deepEqual(first.difficulty, pools[s.n][0].difficulty, `Abschnitt ${section}`);
  });
});

test('pickPuzzle: Schwierigkeit steigt nicht fallend über Indizes (endliche Abschnitte)', () => {
  CURVE.slice(0, -1).forEach((s, section) => {
    let prev = null;
    for (let i = 0; i < s.count; i++) {
      const p = pickPuzzle(pools, section, i);
      if (prev) assert.ok(cmpDiff(prev.difficulty, p.difficulty) <= 0, `Abschnitt ${section}, Index ${i}`);
      prev = p;
    }
  });
});

test('pickPuzzle: Tutorial liefert tutorial[index] unverändert', () => {
  [0, 1, 2].forEach(i => {
    assert.equal(pickPuzzle(pools, 0, i).id, pools[4][i].id);
  });
});

test('pickPuzzle: endlicher Abschnitt gibt ein Original aus dem Pool zurück', () => {
  const p = pickPuzzle(pools, 2, 7);
  assert.ok(pools[6].some(q => q.id === p.id && q.regions === p.regions));
});

test('pickPuzzle: 12×12 bei Index len und len+1 liefert gültige, verschiedene, transformierte Rätsel', () => {
  const pool = pools[12];
  const len = pool.length;
  const a = pickPuzzle(pools, 8, len);
  const b = pickPuzzle(pools, 8, len + 1);

  // Index len → pool[0] mit t = floor(len/len) % 8 = 1
  assert.equal(a.id, `${pool[0].id}-t1`);
  assert.deepEqual(a, { ...transform(pool[0], 1), id: `${pool[0].id}-t1` });
  assert.equal(b.id, `${pool[1].id}-t1`);

  for (const p of [a, b]) {
    assert.equal(p.n, 12);
    assert.equal(p.regions.length, 144);
    assert.ok(isValidSolution(p));
  }
  assert.notEqual(a.regions, b.regions);
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.regions, pool[0].regions);
});

test('advance: nach letztem 5×5 → Abschnitt 6×6, Index 0, Zähler und current zurückgesetzt', () => {
  const save = baseSave({ section: 1, index: CURVE[1].count - 1, totalSolved: 4, current: { puzzle: {}, cells: [] } });
  const next = advance(save);
  assert.equal(next.section, 2);
  assert.equal(next.index, 0);
  assert.equal(next.totalSolved, 5);
  assert.equal(next.current, null);
});

test('advance: innerhalb eines Abschnitts nur Index + 1', () => {
  const next = advance(baseSave({ section: 3, index: 4, totalSolved: 10 }));
  assert.equal(next.section, 3);
  assert.equal(next.index, 5);
  assert.equal(next.totalSolved, 11);
});

test('advance: nach letztem 10×10 → 11×11, nach letztem 11×11 → 12×12', () => {
  assert.deepEqual([advance(baseSave({ section: 6, index: 9 }))].map(s => [s.section, s.index]), [[7, 0]]);
  assert.deepEqual([advance(baseSave({ section: 7, index: 9 }))].map(s => [s.section, s.index]), [[8, 0]]);
});

test('advance: 12×12 verlässt den Abschnitt nie', () => {
  let s = baseSave({ section: 8, index: 299 });
  s = advance(s);
  assert.equal(s.section, 8);
  assert.equal(s.index, 300);
  s = advance(s);
  assert.equal(s.index, 301);
});

test('load: fehlender Eintrag → Standard-Save', () => {
  memStorage();
  const d = load();
  assert.deepEqual(d, baseSave());
});

test('load: kaputtes JSON → Standard-Save', () => {
  const s = memStorage();
  s.setItem(KEY, '{kaputt');
  assert.deepEqual(load(), baseSave());
});

test('load: falsche version → Standard-Save', () => {
  const s = memStorage();
  s.setItem(KEY, JSON.stringify(baseSave({ version: 2, section: 4, totalSolved: 99 })));
  assert.deepEqual(load(), baseSave());
});

test('load: getItem wirft → kein Throw, Standard-Save', () => {
  memStorage({ getItem: () => { throw new Error('denied'); } });
  assert.doesNotThrow(() => load());
  assert.deepEqual(load(), baseSave());
});

test('load: fehlende settings-Schlüssel werden mit Standard gefüllt', () => {
  const s = memStorage();
  s.setItem(KEY, JSON.stringify(baseSave({ settings: { sound: false } })));
  assert.deepEqual(load().settings, { sound: false, autoMark: false });
});

test('store/load: current bleibt erhalten, auch wenn pools später andere Rätsel enthalten', () => {
  const mutablePools = { ...pools, 5: [...pools[5]] };
  const puzzle = mutablePools[5][3];
  const save = baseSave({
    section: 1,
    index: 2,
    totalSolved: 7,
    current: { puzzle, cells: [0, 5, 10, 15, 20] },
  });
  const s = memStorage();
  assert.equal(store(save), true);

  // Pool nachträglich verändern
  mutablePools[5][3] = mutablePools[5][4];
  mutablePools[5][4] = puzzle;

  assert.deepEqual(load(), save);
});

test('store: setItem wirft → kein Throw, Rückgabe false', () => {
  memStorage({ setItem: () => { throw new Error('QuotaExceeded'); } });
  assert.doesNotThrow(() => store(baseSave()));
  assert.equal(store(baseSave()), false);
});

test('store: schreibt unter doggyBattle.v1, Rückgabe true', () => {
  const s = memStorage();
  assert.equal(store(baseSave({ totalSolved: 3 })), true);
  assert.equal(JSON.parse(s.raw.get(KEY)).totalSolved, 3);
});

test('stepBack: aus Abschnitt 1 bleibt in 1, Index 0', () => {
  const back = stepBack(baseSave({ section: 1, index: 3, totalSolved: 2, current: { puzzle: {}, cells: [] } }));
  assert.equal(back.section, 1);
  assert.equal(back.index, 0);
  assert.equal(back.current, null);
  assert.equal(back.totalSolved, 2);
});

test('stepBack: aus Abschnitt 3 → Abschnitt 2, Index 0', () => {
  const back = stepBack(baseSave({ section: 3, index: 4 }));
  assert.equal(back.section, 2);
  assert.equal(back.index, 0);
  assert.equal(back.current, null);
});

test('stepBack: in der Übung (Abschnitt 0) unverändert', () => {
  const save = baseSave({ section: 0, index: 2, current: { puzzle: {}, cells: [] } });
  assert.deepEqual(stepBack(save), save);
});

test('reset: liefert frischen Standard-Save', () => {
  assert.deepEqual(reset(), baseSave());
});

// Ungültige Felder: load fällt auf den vollständigen Standard-Save zurück
const badSaves = {
  'section 99 (ausserhalb CURVE)': { section: 99 },
  'section -1': { section: -1 },
  'section 1.5': { section: 1.5 },
  'section als String': { section: '1' },
  'index -1': { index: -1 },
  'index 1.5': { index: 1.5 },
  'index als String': { index: '2' },
  'totalSolved -1': { totalSolved: -1 },
  'totalSolved als String': { totalSolved: '3' },
};

for (const [name, bad] of Object.entries(badSaves)) {
  test(`load: ungültig (${name}) → Standard-Save`, () => {
    const s = memStorage();
    s.setItem(KEY, JSON.stringify({ ...baseSave({ section: 2, index: 3, totalSolved: 4 }), ...bad }));
    assert.deepEqual(load(), baseSave());
  });
}

// Kaputtes laufendes Rätsel: nur current verwerfen, Fortschritt und Einstellungen bleiben
const badCurrents = {
  'current als Zahl': 5,
  'current ohne puzzle': { cells: [] },
  'current ohne cells': { puzzle: {} },
  'current mit cells als String': { puzzle: {}, cells: 'x' },
};
for (const [name, current] of Object.entries(badCurrents)) {
  test(`load: ${name} → nur current null, Fortschritt bleibt`, () => {
    const s = memStorage();
    const kept = baseSave({ section: 2, index: 3, totalSolved: 4, settings: { sound: false, autoMark: true } });
    s.setItem(KEY, JSON.stringify({ ...kept, current }));
    assert.deepEqual(load(), kept);
  });
}

test('Übung wiederholen: Stand wird gemerkt, nach der Übung geht es dort weiter', () => {
  const current = { puzzle: { n: 8 }, cells: [1] };
  let s = repeatTutorial(baseSave({ section: 4, index: 6, totalSolved: 40, current }));
  assert.equal(s.section, 0);
  assert.equal(s.index, 0);
  assert.equal(s.current, null);
  s = repeatTutorial(s); // nochmals mitten in der Übung: Rücksprung bleibt
  for (let k = 0; k < CURVE[0].count; k++) s = advance(s);
  assert.equal(s.section, 4);
  assert.equal(s.index, 6);
  assert.deepEqual(s.current, current);
  assert.equal(s.totalSolved, 43);
  assert.ok(!('resume' in s));
});

test('Übung wiederholen aus der ersten Übung: kein Rücksprung', () => {
  const s = repeatTutorial(baseSave({ section: 0, index: 2 }));
  assert.ok(!('resume' in s));
  assert.equal(advance(advance(advance(s))).section, 1);
});

test('load: Rücksprung bleibt erhalten, kaputter wird verworfen', () => {
  const s = memStorage();
  const resume = { section: 3, index: 2, current: null };
  s.setItem(KEY, JSON.stringify(baseSave({ resume })));
  assert.deepEqual(load().resume, resume);
  for (const bad of [{ section: 99, index: 0 }, { section: 0, index: 0 }, { section: 2, index: -1 }, 'x']) {
    s.setItem(KEY, JSON.stringify(baseSave({ resume: bad })));
    assert.ok(!('resume' in load()), JSON.stringify(bad));
  }
});

test('load/store ohne Speicher (localStorage gesperrt): Standard und false', () => {
  setStorage(undefined);
  assert.deepEqual(load(), baseSave());
  assert.equal(store(baseSave()), false);
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('denied'); }, configurable: true });
  assert.deepEqual(load(), baseSave());
  assert.equal(store(baseSave()), false);
});

test('load: gültiger Save mit current-Objekt bleibt erhalten', () => {
  const s = memStorage();
  const save = baseSave({ section: 2, index: 3, totalSolved: 4, current: { puzzle: {}, cells: [1, 2] } });
  s.setItem(KEY, JSON.stringify(save));
  assert.deepEqual(load(), save);
});

test('pickPuzzle: Übung klemmt Index über count auf count-1', () => {
  assert.deepEqual(pickPuzzle(pools, 0, 99), pickPuzzle(pools, 0, 2));
});

test('pickPuzzle: endlicher Abschnitt über count (Höchstgrösse) liefert gedrehte, verschiedene Rätsel', () => {
  const a = pickPuzzle(pools, 5, 10), b = pickPuzzle(pools, 5, 11);
  assert.equal(a.n, 9);
  assert.match(a.id, /-t1$/);
  assert.notEqual(a.regions, b.regions);
});

test('load: alter Save ohne settingsRev bekommt Auto-Pfoten aus, Rest bleibt', () => {
  const s = memStorage();
  const old = baseSave({ section: 3, index: 2, totalSolved: 9, settings: { sound: false, autoMark: true } });
  delete old.settingsRev;
  s.setItem(KEY, JSON.stringify(old));
  const got = load();
  assert.deepEqual(got.settings, { sound: false, autoMark: false });
  assert.equal(got.settingsRev, 2);
  assert.equal(got.section, 3);
  assert.equal(got.totalSolved, 9);
});

test('load: mit settingsRev 2 bleibt eine bewusste Wahl Auto-Pfoten an erhalten', () => {
  const s = memStorage();
  s.setItem(KEY, JSON.stringify(baseSave({ settings: { sound: true, autoMark: true } })));
  assert.equal(load().settings.autoMark, true);
});

test('load: alter Save (ohne curveRev) im Endlos-10×10 ab 10 gelösten steht beim letzten 10×10, current bleibt', () => {
  const st = memStorage();
  const current = { puzzle: { n: 10 }, cells: [] };
  const old = baseSave({ section: 6, index: 57, totalSolved: 120, current });
  delete old.curveRev;
  st.setItem(KEY, JSON.stringify(old));
  const got = load();
  assert.equal(got.section, 6);
  assert.equal(got.index, 9);
  assert.equal(got.totalSolved, 120);
  assert.deepEqual(got.current, current);
  assert.equal(got.curveRev, 2);
  assert.deepEqual([advance(got)].map(s => [s.section, s.index]), [[7, 0]]);
});

test('load: alter Save unter 10 im 10×10 oder in anderem Abschnitt bleibt unverändert', () => {
  for (const over of [{ section: 6, index: 4 }, { section: 3, index: 12 }]) {
    const st = memStorage();
    const old = baseSave(over);
    delete old.curveRev;
    st.setItem(KEY, JSON.stringify(old));
    const got = load();
    assert.equal(got.section, over.section);
    assert.equal(got.index, over.index);
  }
});

test('load: Save mit curveRev 2 wird nicht migriert', () => {
  const st = memStorage();
  st.setItem(KEY, JSON.stringify(baseSave({ section: 6, index: 12 })));
  assert.equal(load().index, 12);
});

test('MAX_SIZES: 5 bis 12', () => {
  assert.deepEqual(MAX_SIZES, [5, 6, 7, 8, 9, 10, 11, 12]);
});

test('advance: an der Höchstgrösse 9×9 bleibt der Abschnitt, Index läuft weiter', () => {
  let s = baseSave({ section: 5, index: 9, settings: { sound: true, autoMark: false, maxN: 9 } });
  s = advance(s);
  assert.deepEqual([s.section, s.index], [5, 10]);
  s = advance(s);
  assert.deepEqual([s.section, s.index], [5, 11]);
});

test('advance: unter der Höchstgrösse normal weiter', () => {
  const s = advance(baseSave({ section: 4, index: 9, settings: { sound: true, autoMark: false, maxN: 9 } }));
  assert.deepEqual([s.section, s.index], [5, 0]);
});

test('setMax: über der Grenze → Anfang der Höchstgrösse, current weg', () => {
  const s = setMax(baseSave({ section: 7, index: 4, current: { puzzle: {}, cells: [] } }), 9);
  assert.deepEqual([s.section, s.index, s.current, s.settings.maxN], [5, 0, null, 9]);
});

test('setMax: unter oder auf der Grenze bleibt der Stand', () => {
  const save = baseSave({ section: 5, index: 3, current: { puzzle: {}, cells: [] } });
  const s = setMax(save, 9);
  assert.deepEqual([s.section, s.index, s.current], [5, 3, save.current]);
});

test('setMax: Grenze aufheben, dann geht es nach der Höchstgrösse weiter', () => {
  let s = setMax(baseSave({ section: 5, index: 14 }), 9);
  s = advance(setMax(s, undefined));
  assert.deepEqual([s.section, s.index], [6, 0]);
});

test('setMax: gemerkter Rücksprung über der Grenze wird mitbegrenzt', () => {
  const s = setMax(baseSave({ section: 0, index: 1, resume: { section: 7, index: 3, current: null } }), 9);
  assert.deepEqual(s.resume, { section: 5, index: 0, current: null });
});

test('load: Höchstgrösse bleibt, ungültige wird verworfen, Stand darüber wird begrenzt', () => {
  const s = memStorage();
  s.setItem(KEY, JSON.stringify(baseSave({ section: 7, index: 2, settings: { sound: true, autoMark: false, maxN: 9 } })));
  assert.deepEqual([load().section, load().settings.maxN], [5, 9]);
  s.setItem(KEY, JSON.stringify(baseSave({ section: 7, index: 2, settings: { sound: true, autoMark: false, maxN: 4 } })));
  assert.equal(load().section, 7);
  assert.ok(!('maxN' in load().settings));
});
