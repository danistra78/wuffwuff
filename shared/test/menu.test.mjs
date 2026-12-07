import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('menu.js importiert nichts ausserhalb von shared/', () => {
  const src = readFileSync(new URL('../menu.js', import.meta.url), 'utf8');
  const specs = [...src.matchAll(/(?:^|\n)\s*(?:import|export)\b[^;]*?\bfrom\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]/g)]
    .map((m) => m[1] ?? m[2]);
  for (const s of specs) assert.match(s, /^\.\/[^/]+$/, `Import ausserhalb: ${s}`);
  for (const s of specs) assert.ok(existsSync(new URL(s, new URL('../menu.js', import.meta.url))), `fehlt in shared/: ${s}`);
});
