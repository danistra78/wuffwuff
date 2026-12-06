import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { contentHash } from '../tools/version.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['shared', 'node_modules', '.git', '.superpowers']);
const games = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !SKIP.has(d.name) && fs.existsSync(path.join(ROOT, d.name, 'sw.js')))
  .map((d) => d.name);

function tempCopy(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-version-'));
  fs.cpSync(path.join(ROOT, 'wuffwuff'), path.join(tmp, 'wuffwuff'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'shared'), path.join(tmp, 'shared'), { recursive: true });
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  return tmp;
}

test('es gibt mindestens ein Spiel', () => assert.ok(games.length > 0));

for (const g of games) {
  test(`INHALT stimmt für ${g}`, () => {
    const src = fs.readFileSync(path.join(ROOT, g, 'js/version.js'), 'utf8');
    const inhalt = src.match(/export const INHALT = '([0-9a-f]{12})';/)?.[1];
    assert.equal(inhalt, contentHash(path.join(ROOT, g)), `${g}: Inhalt geändert, aber nicht "npm run version" ausgeführt`);
  });
}

test('Änderung in shared/ ändert den Hash', (t) => {
  const tmp = tempCopy(t);
  const before = contentHash(path.join(tmp, 'wuffwuff'));
  fs.appendFileSync(path.join(tmp, 'shared/storage.js'), '\n// x\n');
  assert.notEqual(contentHash(path.join(tmp, 'wuffwuff')), before);
});

test('Änderung an js/version.js ändert den Hash nicht', (t) => {
  const tmp = tempCopy(t);
  const before = contentHash(path.join(tmp, 'wuffwuff'));
  fs.appendFileSync(path.join(tmp, 'wuffwuff/js/version.js'), '\n// x\n');
  assert.equal(contentHash(path.join(tmp, 'wuffwuff')), before);
});

test('CLI erhöht APP_VERSION, INHALT und CACHE konsistent', (t) => {
  const tmp = tempCopy(t);
  fs.mkdirSync(path.join(tmp, 'tools'));
  fs.copyFileSync(path.join(ROOT, 'tools/version.mjs'), path.join(tmp, 'tools/version.mjs'));
  const app = path.join(tmp, 'wuffwuff');
  const v = Number(fs.readFileSync(path.join(app, 'js/version.js'), 'utf8').match(/APP_VERSION = (\d+)/)[1]);
  fs.appendFileSync(path.join(tmp, 'shared/storage.js'), '\n// x\n');
  const out = execFileSync('node', [path.join(tmp, 'tools/version.mjs')], { encoding: 'utf8' });
  assert.match(out, /wuffwuff/);
  const ver = fs.readFileSync(path.join(app, 'js/version.js'), 'utf8');
  assert.equal(Number(ver.match(/APP_VERSION = (\d+)/)[1]), v + 1);
  assert.equal(ver.match(/INHALT = '([0-9a-f]{12})'/)[1], contentHash(app));
  assert.match(fs.readFileSync(path.join(app, 'sw.js'), 'utf8'), new RegExp(`const CACHE = 'wuffwuff-v${v + 1}';`));
  assert.equal(execFileSync('node', [path.join(tmp, 'tools/version.mjs')], { encoding: 'utf8' }), '');
});
