// Rauchtest im echten Browser (Chromium über Playwright), nicht Teil von `npm test`.
// Lokal (statischer Server auf der Repo-Wurzel):  node tools/rauchtest.mjs
// Gegen Sand oder Test:                         node tools/rauchtest.mjs https://wuffwuff-sand.hanwavel.ch
// Playwright ist keine Abhängigkeit des Repos: es wird lokal oder global (npm install -g playwright) gesucht.
// Ergebnis: Zusammenfassung, ein Screenshot pro Gerät in rauchtest-bilder/, Exit-Code 0 (ok) oder 1.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SHOTS = join(ROOT, 'rauchtest-bilder');
const SAVE_KEY = 'doggyBattle.v1'; // Spielstand-Schlüssel (wuffwuff/js/progress.js)
const NAPF_KEY = 'napf.v1'; // Spielstand-Schlüssel (napf/js/progress.js)
const BALL_KEY = 'ball.v1'; // Spielstand-Schlüssel (ball/js/progress.js)
const DEVICES = ['iPhone 15', 'iPad Pro 11 landscape'];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain',
};

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* nicht lokal installiert */ }
  try {
    const root = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return createRequire(join(root, '/'))('playwright');
  } catch {
    console.error('Rauchtest: Playwright fehlt. Installieren mit «npm install -g playwright» und «playwright install chromium».');
    process.exit(1);
  }
}

// Wie auf dem Hosting: Repo-Wurzel = Website-Wurzel; zaehler.php (PHP) wird mit 204 beantwortet
function serveLocal() {
  const srv = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
    if (path === '/zaehler.php') return res.writeHead(204).end();
    try {
      if (path.split('/').some((p) => p.startsWith('.'))) throw new Error('versteckt');
      const body = readFileSync(join(ROOT, path)); // zuerst lesen: bei Fehler ist noch kein Header gesendet
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

async function run(browser, devices, base, name) {
  const fails = [];
  const ctx = await browser.newContext({ ...devices[name] });
  const page = await ctx.newPage();
  const { host } = new URL(base);
  page.on('console', (m) => { if (m.type() === 'error') fails.push(`Konsole: ${m.text()}`); }); // auch CSP-Verstösse
  page.on('pageerror', (e) => fails.push(`Seitenfehler: ${e.message}`));
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== host) fails.push(`fremder Host: ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400) fails.push(`HTTP ${r.status()}: ${r.url()}`); });
  const check = async (label, fn) => { try { await fn(); } catch (e) { fails.push(`${label}: ${e.message.split('\n')[0]}`); } };
  const cells = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.current?.cells.join(''), SAVE_KEY);

  try {
    await check('Übersicht lädt', () => page.goto(base + '/', { waitUntil: 'load' }));
    await check('Spiel lädt', async () => {
      await page.goto(base + '/wuffwuff/', { waitUntil: 'load' });
      await page.waitForSelector('#start:not([hidden])', { timeout: 10000 });
    });
    await check('Service Worker', async () => {
      const scope = await page.evaluate(() => Promise.race([
        navigator.serviceWorker.ready.then((r) => r.scope),
        new Promise((_, no) => setTimeout(() => no(new Error('nicht bereit nach 10 s')), 10000)),
      ]));
      if (!scope.endsWith('/wuffwuff/')) throw new Error(`Scope ${scope}`);
    });
    await check('Spiel startet (▶️ antippen)', async () => {
      await page.tap('#play');
      await page.waitForSelector('#game:not([hidden]) #board .cell', { timeout: 5000 });
    });
    // Zuerst Tastatur: die erste Taste überspringt die Übungs-Animation, die einen Tipp schlucken würde
    await check('Tastatur ändert den Spielstand', async () => {
      const before = await cells();
      for (const k of ['ArrowRight', 'ArrowRight', 'Space']) await page.keyboard.press(k);
      if ((await cells()) === before) throw new Error('keine Änderung');
    });
    await check('Antippen ändert den Spielstand', async () => {
      const before = await cells();
      const box = await page.locator('#board').boundingBox();
      await page.touchscreen.tap(box.x + box.width * 0.9, box.y + box.height * 0.9); // Feld unten rechts
      await page.waitForTimeout(300);
      if ((await cells()) === before) throw new Error('keine Änderung');
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(SHOTS, `${name.replace(/\W+/g, '-')}.png`) });
  } finally {
    await ctx.close();
  }
  return fails;
}

// Napf: kein Tastenspiel, ein Weg wird mit der Maus (Drag) vom Hund ein Feld weiter gezogen
async function runNapf(browser, devices, base, name) {
  const fails = [];
  const ctx = await browser.newContext({ ...devices[name] });
  const page = await ctx.newPage();
  const { host } = new URL(base);
  page.on('console', (m) => { if (m.type() === 'error') fails.push(`Konsole: ${m.text()}`); });
  page.on('pageerror', (e) => fails.push(`Seitenfehler: ${e.message}`));
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== host) fails.push(`fremder Host: ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400) fails.push(`HTTP ${r.status()}: ${r.url()}`); });
  const check = async (label, fn) => { try { await fn(); } catch (e) { fails.push(`${label}: ${e.message.split('\n')[0]}`); } };
  const covered = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.current?.paths.flat().length ?? 0, NAPF_KEY);

  try {
    await check('Napf lädt', async () => {
      await page.goto(base + '/napf/', { waitUntil: 'load' });
      await page.waitForSelector('#start:not([hidden])', { timeout: 10000 });
    });
    await check('Napf Service Worker', async () => {
      const scope = await page.evaluate(() => Promise.race([
        navigator.serviceWorker.ready.then((r) => r.scope),
        new Promise((_, no) => setTimeout(() => no(new Error('nicht bereit nach 10 s')), 10000)),
      ]));
      if (!scope.endsWith('/napf/')) throw new Error(`Scope ${scope}`);
    });
    await check('Napf startet (▶️ antippen)', async () => {
      await page.tap('#play');
      await page.waitForSelector('#game:not([hidden]) #board .cell', { timeout: 5000 });
    });
    await check('Weg ziehen ändert den Spielstand', async () => {
      await page.waitForTimeout(500);
      const before = await covered();
      const board = await page.locator('#board').boundingBox();
      const dog = await page.locator('#board .cell.dog').first().boundingBox();
      const x = dog.x + dog.width / 2;
      const y = dog.y + dog.height / 2;
      const step = board.width / 4; // Brett 4×4 (Übung): ein Feld weiter, zur Mitte hin
      const dx = x < board.x + board.width / 2 ? step : -step;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx / 2, y, { steps: 4 });
      await page.mouse.move(x + dx, y, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      if ((await covered()) <= before) throw new Error('keine Änderung');
    });
    await page.screenshot({ path: join(SHOTS, `napf-${name.replace(/\W+/g, '-')}.png`) });
  } finally {
    await ctx.close();
  }
  return fails;
}

// Ball: ein Spiegel wird angetippt und dreht sich, der Spielstand ändert sich
async function runBall(browser, devices, base, name) {
  const fails = [];
  const ctx = await browser.newContext({ ...devices[name] });
  const page = await ctx.newPage();
  const { host } = new URL(base);
  page.on('console', (m) => { if (m.type() === 'error') fails.push(`Konsole: ${m.text()}`); });
  page.on('pageerror', (e) => fails.push(`Seitenfehler: ${e.message}`));
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== host) fails.push(`fremder Host: ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400) fails.push(`HTTP ${r.status()}: ${r.url()}`); });
  const check = async (label, fn) => { try { await fn(); } catch (e) { fails.push(`${label}: ${e.message.split('\n')[0]}`); } };
  const ori = () => page.evaluate((k) => JSON.stringify(JSON.parse(localStorage.getItem(k))?.current?.ori), BALL_KEY);

  try {
    await check('Ball lädt', async () => {
      await page.goto(base + '/ball/', { waitUntil: 'load' });
      await page.waitForSelector('#start:not([hidden])', { timeout: 10000 });
    });
    await check('Ball Service Worker', async () => {
      const scope = await page.evaluate(() => Promise.race([
        navigator.serviceWorker.ready.then((r) => r.scope),
        new Promise((_, no) => setTimeout(() => no(new Error('nicht bereit nach 10 s')), 10000)),
      ]));
      if (!scope.endsWith('/ball/')) throw new Error(`Scope ${scope}`);
    });
    await check('Ball startet (▶️ antippen)', async () => {
      await page.tap('#play');
      await page.waitForSelector('#game:not([hidden]) #board .cell', { timeout: 5000 });
    });
    await check('Übung: Vorführung sperrt ▶ und Brett', async () => {
      const locked = await page.evaluate(() => document.getElementById('throw').disabled && document.getElementById('board').classList.contains('locked'));
      if (!locked) throw new Error('Eingaben während der Vorführung offen');
      // Vorführung vorbei: ▶ wieder frei, Brett nimmt Tippen an (Stellung ist dann wieder der Start)
      await page.waitForFunction(() => !document.getElementById('throw').disabled && !document.getElementById('board').classList.contains('locked'), null, { timeout: 15000 });
    });
    await check('Spiegel antippen ändert den Spielstand', async () => {
      // Jedes Feld einmal antippen: nur ein Spiegel ändert die Stellung, die Vorführung ist schon vorbei
      const before = await ori();
      const cells = page.locator('#board .cell:not(.dog)');
      for (let i = 0, c = await cells.count(); i < c && (await ori()) === before; i++) {
        const box = await cells.nth(i).boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(100);
      }
      if ((await ori()) === before) throw new Error('keine Änderung');
    });
    await page.screenshot({ path: join(SHOTS, `ball-${name.replace(/\W+/g, '-')}.png`) });
  } finally {
    await ctx.close();
  }
  return fails;
}

const { chromium, devices } = await loadPlaywright();
const arg = process.argv[2];
const srv = arg ? null : await serveLocal();
const base = (arg ?? `http://127.0.0.1:${srv.address().port}`).replace(/\/$/, '');
mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch();
let failed = 0;
try {
  for (const name of DEVICES) {
    for (const [label, fn] of [['WuffWuff', run], ['Napf', runNapf], ['Ball', runBall]]) {
      const fails = await fn(browser, devices, base, name);
      failed += fails.length;
      console.log(fails.length ? `✗ ${label} ${name}\n  - ${fails.join('\n  - ')}` : `✓ ${label} ${name}`);
    }
  }
} finally {
  await browser.close();
  srv?.close();
}
console.log(`Rauchtest gegen ${base}: ${failed ? `${failed} Fehler` : 'ok'} (Bilder: rauchtest-bilder/)`);
process.exit(failed ? 1 : 0);
