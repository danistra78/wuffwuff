// Fortschritt-Gerüst für alle Spiele: Schwierigkeitskurve und Speicherstand.
// Spielspezifisches (Schlüssel, Kurve, Migrationen) kommt über die Konfiguration.
import { read, write } from './storage.js';

// key: Speicherschlüssel, version: Save-Version, curve: Abschnitte { n, count, tutorial? },
// defaultSettings: Standard-Einstellungen, transform(puzzle, t): gedrehtes Rätsel für Endlos,
// extra: zusätzliche Felder im Standard-Save und nach jedem load(),
// migrate(data, mergedSettings) → Patch über data (darf mergedSettings ändern), vor der maxN-Prüfung,
// validCurrent(c): zusätzliche Prüfung des laufenden Rätsels (auch bei resume.current)
export function createProgress({ key, version, curve, defaultSettings, transform, extra = {}, migrate, validCurrent = () => true }) {
  // wählbare Höchstgrössen im Elternmenü (ohne Übung)
  const MAX_SIZES = curve.filter((c) => !c.tutorial).map((c) => c.n);
  // Abschnitt der Höchstgrösse; ohne gültige Grenze der letzte
  const capOf = (maxN) => { const i = curve.findIndex((c) => c.n === maxN && !c.tutorial); return i > 0 ? i : curve.length - 1; };

  // Standard-Save: frisch bei jedem Aufruf, damit nichts geteilt wird
  const defaultSave = () => ({
    version,
    section: 0,
    index: 0,
    totalSolved: 0,
    current: null,
    settings: { ...defaultSettings },
    ...extra,
  });

  // Rätsel für Abschnitt und Index. pools[n] ist das Array der Rätsel mit Grösse n.
  function pickPuzzle(pools, section, index) {
    const { n, count } = curve[section];
    const pool = pools[n];
    // Übung: Index auf den gültigen Bereich klemmen, damit nie ausserhalb des Pools gelesen wird
    if (curve[section].tutorial) return pool[Math.min(index, count - 1)];

    // Endlos: letzter Abschnitt, oder Höchstgrösse erreicht (Index über count)
    if (count === Infinity || index >= count) {
      const len = pool.length;
      // an der Höchstgrösse gleich gedreht beginnen, damit die eben gespielten Originale nicht wiederkommen
      const i = count === Infinity ? index : index - count + len;
      const t = Math.floor(i / len) % 8;
      const p = pool[i % len];
      return { ...transform(p, t), id: `${p.id}-t${t}` };
    }

    // Endlicher Abschnitt: gleichmässig über die unteren 70 % des Pools.
    // count === 1 umgehen, sonst Division durch 0.
    const len = pool.length;
    const k = count === 1 ? 0 : Math.round((index * (0.7 * (len - 1))) / (count - 1));
    return pool[k];
  }

  // Nächstes Rätsel: nächster Index, bzw. nächster Abschnitt am Ende; an der Höchstgrösse endlos weiter
  function advance(save) {
    const { section, index } = save;
    const { count } = curve[section];
    const last = count !== Infinity && index + 1 >= count;
    // Ende der wiederholten Übung: zurück zum gemerkten Stand
    if (last && save.resume) {
      const { resume, ...rest } = save;
      return { ...rest, ...resume, totalSolved: save.totalSolved + 1 };
    }

    const next = last && section < capOf(save.settings?.maxN);
    return {
      ...save,
      section: next ? section + 1 : section,
      index: next ? 0 : index + 1,
      totalSolved: save.totalSolved + 1,
      current: null,
    };
  }

  // Zurück zum Anfang des vorherigen Abschnitts, nie unter Abschnitt 1; in der Übung (0) wirkungslos
  function stepBack(save) {
    if (save.section === 0) return save;
    return {
      ...save,
      section: Math.max(1, save.section - 1),
      index: 0,
      current: null,
    };
  }

  // Übung von vorne; der bisherige Stand (samt laufendem Rätsel) wird gemerkt und folgt nach der Übung
  function repeatTutorial(save) {
    const resume = save.section === 0 ? save.resume
      : { section: save.section, index: save.index, current: save.current };
    return { ...save, section: 0, index: 0, current: null, ...(resume ? { resume } : {}) };
  }

  // Höchstgrösse setzen (undefined = alle); wer darüber steht, macht am Anfang der Höchstgrösse weiter
  function setMax(save, maxN) {
    const cap = capOf(maxN);
    const top = { section: cap, index: 0, current: null };
    return {
      ...save,
      settings: { ...save.settings, maxN },
      ...(save.section > cap ? top : {}),
      ...(save.resume?.section > cap ? { resume: top } : {}),
    };
  }

  const validPos = (section, index) =>
    Number.isInteger(section) && section >= 0 && section < curve.length && Number.isInteger(index) && index >= 0;

  // Prüft Abschnitt, Index und Zähler; sonst Standard
  function isValidFields(d) {
    const { section, index, totalSolved } = d;
    return validPos(section, index) && Number.isInteger(totalSolved) && totalSolved >= 0;
  }

  const isValidCurrent = (current) => current === null || (
    !!current && typeof current === 'object' &&
    current.puzzle !== undefined &&
    current.puzzle !== null &&
    validCurrent(current)
  );

  const isValidResume = (r) =>
    !!r && typeof r === 'object' && r.section > 0 && validPos(r.section, r.index) && isValidCurrent(r.current ?? null);

  // Lädt den Save; bei fehlendem, kaputtem oder fremdem Eintrag der Standard
  function load() {
    const data = read(key);
    if (!data || typeof data !== 'object' || data.version !== version) return defaultSave();
    if (!isValidFields(data)) return defaultSave();
    // kaputtes laufendes Rätsel oder kaputter Rücksprung: nur diese verwerfen, Fortschritt bleibt
    if (!isValidCurrent(data.current)) data.current = null;
    if ('resume' in data && !isValidResume(data.resume)) delete data.resume;

    const settings = data.settings && typeof data.settings === 'object' ? data.settings : {};
    const merged = { ...defaultSettings, ...settings };
    const patch = migrate ? migrate(data, merged) : {};
    // ungültige Höchstgrösse verwerfen; gültige auch auf den Stand anwenden
    if ('maxN' in merged && !MAX_SIZES.includes(merged.maxN)) delete merged.maxN;
    const out = {
      ...defaultSave(),
      ...data,
      ...patch,
      settings: merged,
      ...extra,
    };
    return 'maxN' in merged ? setMax(out, merged.maxN) : out;
  }

  // Speichert den Save; Rückgabe false bei Fehler (Quota, Privatmodus)
  const store = (save) => write(key, save);

  const reset = () => defaultSave();

  return { CURVE: curve, MAX_SIZES, pickPuzzle, advance, stepBack, repeatTutorial, setMax, load, store, reset };
}
