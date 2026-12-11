import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultLang } from '../info.js';
import { checkTexts } from './info-texts.mjs';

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

const t = (items) => ({
  title: 'T', subtitle: 'S', close: 'C', footer: 'F', source: 'Quellcode auf GitHub',
  sections: [{ h: 'H', items }],
});

test('checkTexts: gleiche Struktur in de/en/zh besteht', () => {
  checkTexts({ de: t(['a', 'b']), en: t(['a', 'b']), zh: t(['a', 'b']) });
});

test('checkTexts wirft bei fehlendem zh-Item', () => {
  assert.throws(() => checkTexts({ de: t(['a', 'b']), en: t(['a', 'b']), zh: t(['a']) }));
});

test('checkTexts wirft bei fehlendem Pflichtfeld', () => {
  const zh = t(['a']);
  delete zh.subtitle;
  assert.throws(() => checkTexts({ de: t(['a']), en: t(['a']), zh }));
});
