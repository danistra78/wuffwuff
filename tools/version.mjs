// Versions-Hash: erkennt Änderungen an gecachten Dateien (auch in shared/) ohne neue Version.
// Aufruf: npm run version – erhöht APP_VERSION, setzt INHALT und CACHE für jedes Spiel mit abweichendem Hash.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['shared', 'node_modules', '.git', '.superpowers']);

export function contentHash(appDir) {
  const root = path.resolve(appDir, '..');
  const sw = fs.readFileSync(path.join(appDir, 'sw.js'), 'utf8');
  const files = sw.match(/const FILES = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map((s) => s.slice(1, -1));
  const imports = [...sw.matchAll(/importScripts\('([^']+)'\)/g)].map((m) => m[1]);
  const rel = new Set();
  for (const f of [...files, ...imports]) {
    const abs = path.resolve(appDir, f === './' ? 'index.html' : f);
    if (abs === path.join(appDir, 'js/version.js') || abs === path.join(appDir, 'sw.js')) continue;
    rel.add(path.relative(root, abs).split(path.sep).join('/'));
  }
  const hash = crypto.createHash('sha256');
  for (const p of [...rel].sort()) {
    hash.update(p + '\0');
    hash.update(fs.readFileSync(path.join(root, p)));
  }
  return hash.digest('hex').slice(0, 12);
}

function bump(appDir, name) {
  const verFile = path.join(appDir, 'js/version.js');
  let ver = fs.readFileSync(verFile, 'utf8');
  const hash = contentHash(appDir);
  if (ver.match(/INHALT = '([0-9a-f]*)'/)?.[1] === hash) return null;
  const next = Number(ver.match(/APP_VERSION = (\d+)/)[1]) + 1;
  ver = ver.replace(/APP_VERSION = \d+/, `APP_VERSION = ${next}`);
  ver = /INHALT = '/.test(ver)
    ? ver.replace(/INHALT = '[0-9a-f]*'/, `INHALT = '${hash}'`)
    : ver.replace(/(export const APP_VERSION = \d+;\n?)/, `$1export const INHALT = '${hash}';\n`);
  fs.writeFileSync(verFile, ver);
  const swFile = path.join(appDir, 'sw.js');
  const cacheRe = /const CACHE = '([^']*)-v\d+'/;
  const sw = fs.readFileSync(swFile, 'utf8');
  if (!cacheRe.test(sw)) throw new Error(`${name}: CACHE in sw.js nicht gefunden`);
  fs.writeFileSync(swFile, sw.replace(cacheRe, `const CACHE = '$1-v${next}'`));
  return `${name}: Version ${next}, Inhalt ${hash}`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!d.isDirectory() || SKIP.has(d.name) || !fs.existsSync(path.join(ROOT, d.name, 'sw.js'))) continue;
    const line = bump(path.join(ROOT, d.name), d.name);
    if (line) console.log(line);
  }
}
