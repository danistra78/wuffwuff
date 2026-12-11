import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTS } from '../js/texts.js';
import { checkTexts } from '../../shared/test/info-texts.mjs';

test('texts: Deutsch, Englisch und Chinesisch haben dieselbe Struktur', () => {
  checkTexts(TEXTS);
});

test('texts: Schweizer Schreibweise im Deutschen, englische Anführungszeichen im Englischen', () => {
  assert.doesNotMatch(JSON.stringify(TEXTS.de), /ß|„|“|”/);
  assert.doesNotMatch(JSON.stringify(TEXTS.en), /«|»/);
});
