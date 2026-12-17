// Prüft alle ausgelieferten Dateien: CSP, keine Inline-Skripte/-Styles, keine fremden Server, eindeutige Speicher-Schlüssel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SKIP = new Set(['test', 'tools', 'dev', 'docs', 'node_modules', '.git', '.superpowers']);
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(join(dir, e.name), out); }
    else if (/\.(html|js|mjs|css|webmanifest)$/.test(e.name)) out.push(join(dir, e.name));
  }
  return out;
}
const files = walk(ROOT).map((f) => ({ path: relative(ROOT, f).split(sep).join('/'), text: readFileSync(f, 'utf8') }));
const html = files.filter((f) => f.path.endsWith('.html'));

test('es gibt ausgelieferte Dateien', () => {
  assert.ok(html.length >= 2);
  assert.ok(files.length > 10);
});

test('jede .html hat die CSP direkt nach charset', () => {
  for (const f of html) {
    const m = f.text.match(/<meta charset="utf-8">\s*<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
    assert.ok(m, `${f.path}: CSP-Meta fehlt oder steht nicht direkt nach charset`);
    assert.equal(m[1], CSP, f.path);
  }
});

test('kein Inline-Skript, kein style-Attribut, kein <style> in .html', () => {
  for (const f of html) {
    assert.ok(!/<style[\s>]/i.test(f.text), `${f.path}: <style>`);
    assert.ok(!/\sstyle\s*=/i.test(f.text), `${f.path}: style=`);
    for (const m of f.text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      assert.equal(m[2].trim(), '', `${f.path}: Inline-<script>`);
    }
  }
});

test('JS setzt kein style-Attribut (CSP blockiert das)', () => {
  for (const f of files.filter((x) => x.path.endsWith('.js'))) {
    assert.ok(!/setAttribute\(\s*['"]style['"]/.test(f.text), `${f.path}: setAttribute('style')`);
    assert.ok(!/\bstyle:\s*[`'"]/.test(f.text), `${f.path}: style: '…' als Attribut`);
    assert.ok(!/<[a-z][^>]*\sstyle=/i.test(f.text), `${f.path}: style= im Markup`);
  }
});

test('keine fremden Server', () => {
  for (const f of files) {
    for (const m of f.text.matchAll(/https?:\/\/[^\s"'`)<>]*/g)) {
      const url = m[0];
      if (url.startsWith('http://www.w3.org/')) continue;
      if (url.startsWith('https://github.com/danistra78/wuffwuff')) continue;
      // Links (nur <a>, lädt der Browser nicht von sich aus) auf die anderen Kinderspiele
      if (/^https:\/\/(spinnengarten|puzzlezeit)\.ch\/$/.test(url) && f.text.slice(m.index - 9, m.index) === '<a href="') continue;
      if (url.startsWith('https://wuffwuff.online/')) {
        const line = f.text.slice(f.text.lastIndexOf('\n', m.index) + 1, m.index);
        if (/<meta property="og:[a-z:]+" content="$|<link rel="canonical" href="$/.test(line)) continue;
      }
      assert.fail(`${f.path}: fremde URL ${url}`);
    }
  }
});

test('Speicher-Schlüssel sind über alle Spiele eindeutig', () => {
  const keys = [];
  for (const f of files.filter((x) => x.path.endsWith('.js'))) {
    for (const m of f.text.matchAll(/\bKEY = '([^']+)'/g)) keys.push(m[1]);
  }
  assert.ok(keys.length >= 1);
  assert.equal(new Set(keys).size, keys.length, `doppelt: ${keys}`);
});
