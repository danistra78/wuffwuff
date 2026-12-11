// Strukturprüfung für Info-Texte {de, en, zh}: gleiche Abschnitte und Items, Pflichtfelder
import assert from 'node:assert/strict';

export function checkTexts(TEXTS) {
  const { de, en, zh } = TEXTS;
  for (const o of [en, zh]) {
    assert.equal(o.sections.length, de.sections.length);
    de.sections.forEach((s, i) => assert.equal(o.sections[i].items.length, s.items.length, `Abschnitt ${i}`));
  }
  for (const t of [de, en, zh]) {
    for (const k of ['title', 'subtitle', 'close', 'footer', 'source']) assert.ok(t[k], k);
    assert.match(t.source, /GitHub/);
  }
}
