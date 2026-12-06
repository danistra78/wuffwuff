import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTS, defaultLang } from '../js/info.js';

test('info: Deutsch, Englisch und Chinesisch haben dieselbe Struktur', () => {
  const { de, en, zh } = TEXTS;
  for (const o of [en, zh]) {
    assert.equal(o.sections.length, de.sections.length);
    de.sections.forEach((s, i) => assert.equal(o.sections[i].items.length, s.items.length, `Abschnitt ${i}`));
  }
  for (const t of [de, en, zh]) {
    for (const k of ['title', 'subtitle', 'close', 'footer', 'source']) assert.ok(t[k], k);
    assert.match(t.source, /GitHub/);
  }
});

test('defaultLang: erste passende Sprache (de, zh), sonst en', () => {
  assert.equal(defaultLang(['zh-CN', 'en']), 'zh');
  assert.equal(defaultLang(['zh-Hans-CH', 'de-CH']), 'zh');
  assert.equal(defaultLang(['en-US', 'ZH-tw']), 'zh');
  assert.equal(defaultLang(['de-CH', 'en']), 'de');
  assert.equal(defaultLang(['en-US', 'de']), 'de');
  assert.equal(defaultLang(['en-US']), 'en');
  assert.equal(defaultLang(['fr-CH']), 'en');
  assert.equal(defaultLang([]), 'en');
});

test('info: Schweizer Schreibweise im Deutschen, englische Anführungszeichen im Englischen', () => {
  assert.doesNotMatch(JSON.stringify(TEXTS.de), /ß|„|“|”/);
  assert.doesNotMatch(JSON.stringify(TEXTS.en), /«|»/);
});
