import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const IDS = ['play', 'home', 'restart', 'gear', 'info', 'undo', 'redo', 'clear', 'hint', 'yes', 'no', 'throw'].map((n) => `i-${n}`);
const sprite = readFileSync(join(root, 'shared/icons.svg'), 'utf8');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.git', '.superpowers', 'docs', 'test'].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(root);

test('icons.svg enthält genau die 12 Symbole', () => {
  const ids = [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.sort(), [...IDS].sort());
  assert.match(sprite, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg">/);
  assert.doesNotMatch(sprite.match(/<svg[^>]*>/)[0], /width|height/);
});

test('keine .html enthält noch ein <symbol', () => {
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /<symbol/, relative(root, f));
  }
});

test('jeder Verweis auf icons.svg#i-x zeigt auf ein vorhandenes Symbol', () => {
  let found = 0;
  for (const f of files.filter((x) => /\.(html|js)$/.test(x))) {
    for (const m of readFileSync(f, 'utf8').matchAll(/icons\.svg#(i-[\w-]+)/g)) {
      found++;
      assert.ok(IDS.includes(m[1]), `${relative(root, f)}: ${m[1]}`);
    }
  }
  assert.ok(found > 0);
});
