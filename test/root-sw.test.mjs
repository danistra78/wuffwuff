import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://example.org/';

// Lädt die Wurzel-sw.js in einen Kontext mit kleinen Fakes; store: Cache-Name -> Map(URL -> Antwort)
function load(store, clientList = [], net) {
  const listeners = {};
  const spy = { unregister: 0, added: null, skipped: 0, put: [] };
  const ctx = {
    Request: class { constructor(url, init) { this.url = url; this.init = init; } },
    self: {
      addEventListener: (t, fn) => { listeners[t] = fn; },
      skipWaiting() { spy.skipped++; },
      registration: { scope: ORIGIN, unregister: async () => { spy.unregister++; } },
      clients: { claim: async () => {}, matchAll: async () => clientList },
    },
    caches: {
      keys: async () => [...store.keys()],
      delete: async (k) => store.delete(k),
      open: async (name) => {
        if (!store.has(name)) store.set(name, new Map());
        const c = store.get(name);
        return {
          match: async (req, opt) => c.get(opt && opt.ignoreSearch ? req.url.split('?')[0] : req.url),
          put: async (req, res) => { const u = typeof req === 'string' ? new URL(req, ORIGIN).href : req.url; c.set(u, res); spy.put.push(u); },
          addAll: async (files) => { spy.added = files; },
        };
      },
    },
    fetch: net || (async () => { throw new Error('offline'); }),
    URL,
  };
  vm.runInNewContext(src, ctx);
  return { listeners, spy };
}

// Ruft einen Listener auf und liefert, was an waitUntil/respondWith übergeben wurde
async function fire(fn, event) {
  let pending;
  fn({ ...event, waitUntil: (p) => { pending = p; }, respondWith: (p) => { pending = p; event.responded = true; } });
  return pending;
}

test('activate löscht doggy-v* und alte start-v*, behält wuffwuff-v*', async () => {
  const store = new Map(['doggy-v28', 'start-v0', 'start-v1', 'start-v3', 'start-v4', 'wuffwuff-v30', 'game2-v3'].map((k) => [k, new Map()]));
  await fire(load(store).listeners.activate, {});
  assert.deepEqual([...store.keys()], ['start-v4', 'wuffwuff-v30', 'game2-v3']);
});

test('activate meldet sich nicht ab', async () => {
  const { listeners, spy } = load(new Map());
  await fire(listeners.activate, {});
  assert.equal(spy.unregister, 0);
});

// Store mit altem Cache aus der Zeit, als WuffWuff in der Wurzel lag
const moved = () => new Map([['doggy-v28', new Map()]]);

test('activate ohne Umzug lädt kein Fenster neu (bricht sonst die Navigation ins Spiel ab)', async () => {
  const seen = [];
  const clients = [{ url: ORIGIN, navigate: async (u) => seen.push(u) }];
  await fire(load(new Map([['start-v3', new Map()]]), clients).listeners.activate, {});
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, []);
});

test('activate lädt nach dem Umzug (doggy-v gelöscht) offene Fenster neu', async () => {
  const seen = [];
  const clients = [{ url: ORIGIN, navigate: async (u) => seen.push(u) }, { url: ORIGIN + 'index.html', navigate: async (u) => seen.push(u) }];
  await fire(load(moved(), clients).listeners.activate, {});
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, [ORIGIN, ORIGIN + 'index.html']);
});

test('fetch für «/» kommt offline aus start-v4', async () => {
  const store = new Map([['start-v4', new Map([[ORIGIN, 'start']])]]);
  const e = { request: { url: ORIGIN, method: 'GET' } };
  assert.equal(await fire(load(store).listeners.fetch, e), 'start');
});

test('fetch unter /wuffwuff/ wird nicht beantwortet', async () => {
  const store = new Map([['start-v4', new Map([[ORIGIN + 'wuffwuff/', 'falsch']])]]);
  const e = { request: { url: ORIGIN + 'wuffwuff/', method: 'GET' } };
  await fire(load(store).listeners.fetch, e);
  assert.notEqual(e.responded, true);
});

test('install legt genau die Übersichtsdateien ab und ruft skipWaiting', async () => {
  const { listeners, spy } = load(new Map());
  await fire(listeners.install, {});
  assert.deepEqual([...spy.added].map((r) => r.url), ['./', './index.html', './start.css', './start.js', './shared/fonts/fredoka.woff2',
    './img/wuffwuff.webp', './img/napf.webp', './img/ball.webp', './wuffwuff/icons/icon-512.png', './napf/icons/icon-512.png', './ball/icons/icon-512.png']);
  assert.ok([...spy.added].every((r) => r.init && r.init.cache === 'reload'));
  assert.equal(spy.skipped, 1);
});

test('Navigation «/?x=1» kommt offline aus start-v4', async () => {
  const store = new Map([['start-v4', new Map([[ORIGIN, 'start']])]]);
  const e = { request: { url: ORIGIN + '?x=1', method: 'GET', mode: 'navigate' } };
  assert.equal(await fire(load(store).listeners.fetch, e), 'start');
});

test('fetch für /wuffwuff ohne Schrägstrich wird nicht beantwortet', async () => {
  const store = new Map([['start-v4', new Map([[ORIGIN + 'wuffwuff', 'falsch']])]]);
  const e = { request: { url: ORIGIN + 'wuffwuff', method: 'GET', mode: 'navigate' } };
  await fire(load(store).listeners.fetch, e);
  assert.notEqual(e.responded, true);
});

test('Overview-Icon unter /wuffwuff/ kommt offline aus dem Wurzel-Cache', async () => {
  const url = ORIGIN + 'wuffwuff/icons/icon-512.png';
  const store = new Map([['start-v4', new Map([[url, 'icon']])]]);
  assert.equal(await fire(load(store).listeners.fetch, { request: { url, method: 'GET' } }), 'icon');
});

test('anderes unter /wuffwuff/icons/ bleibt unbeantwortet', async () => {
  const e = { request: { url: ORIGIN + 'wuffwuff/icons/icon.svg', method: 'GET' } };
  await fire(load(new Map()).listeners.fetch, e);
  assert.notEqual(e.responded, true);
});

test('online: Netzantwort wird geliefert und der Cache aktualisiert', async () => {
  const store = new Map([['start-v4', new Map([[ORIGIN + 'start.css', 'alt']])]]);
  const res = { ok: true, clone() { return 'kopie'; } };
  const { listeners, spy } = load(store, [], async () => res);
  assert.equal(await fire(listeners.fetch, { request: { url: ORIGIN + 'start.css', method: 'GET' } }), res);
  assert.deepEqual(spy.put, [ORIGIN + 'start.css']);
  assert.equal(store.get('start-v4').get(ORIGIN + 'start.css'), 'kopie');
});

test('online mit Fehlerstatus: nicht cachen', async () => {
  const res = { ok: false, clone() { return 'x'; } };
  const { listeners, spy } = load(new Map(), [], async () => res);
  assert.equal(await fire(listeners.fetch, { request: { url: ORIGIN + 'start.css', method: 'GET' } }), res);
  assert.deepEqual(spy.put, []);
});

test('fremde Pfade werden nicht beantwortet', async () => {
  const e = { request: { url: ORIGIN + 'zaehler.php', method: 'GET' } };
  await fire(load(new Map()).listeners.fetch, e);
  assert.notEqual(e.responded, true);
});

test('activate navigiert keine Fenster unter /wuffwuff/ und übersteht Fehler', async () => {
  const seen = [];
  const clients = [
    { url: ORIGIN + 'wuffwuff/', navigate: async (u) => seen.push(u) },
    { url: ORIGIN + 'wuffwuff/index.html', navigate: async (u) => seen.push(u) },
    { url: ORIGIN, navigate: async () => { throw new Error('nein'); } },
    { url: ORIGIN + 'index.html', navigate: async (u) => seen.push(u) },
    { url: ORIGIN + 'start.js' },
  ];
  await fire(load(moved(), clients).listeners.activate, {});
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, [ORIGIN + 'index.html']);
});

test('activate navigiert keine Fenster unter /napf/', async () => {
  const seen = [];
  const clients = [
    { url: ORIGIN + 'napf/', navigate: async (u) => seen.push(u) },
    { url: ORIGIN + 'napf/index.html', navigate: async (u) => seen.push(u) },
    { url: ORIGIN + 'index.html', navigate: async (u) => seen.push(u) },
  ];
  await fire(load(moved(), clients).listeners.activate, {});
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, [ORIGIN + 'index.html']);
});

test('Navigation unter /napf/ und /napf ohne Schrägstrich wird nicht beantwortet', async () => {
  for (const u of ['napf/', 'napf', 'napf/index.html']) {
    const store = new Map([['start-v4', new Map([[ORIGIN + u, 'falsch']])]]);
    const e = { request: { url: ORIGIN + u, method: 'GET', mode: 'navigate' } };
    await fire(load(store).listeners.fetch, e);
    assert.notEqual(e.responded, true, u);
  }
});

test('Overview-Icon unter /napf/ kommt offline aus dem Wurzel-Cache', async () => {
  const url = ORIGIN + 'napf/icons/icon-512.png';
  const store = new Map([['start-v4', new Map([[url, 'icon']])]]);
  assert.equal(await fire(load(store).listeners.fetch, { request: { url, method: 'GET' } }), 'icon');
});

test('activate navigiert keine Fenster unter /ball/', async () => {
  const seen = [];
  const clients = [
    { url: ORIGIN + 'ball/', navigate: async (u) => seen.push(u) },
    { url: ORIGIN + 'ball/index.html', navigate: async (u) => seen.push(u) },
    { url: ORIGIN + 'index.html', navigate: async (u) => seen.push(u) },
  ];
  await fire(load(moved(), clients).listeners.activate, {});
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, [ORIGIN + 'index.html']);
});

test('Navigation unter /ball/ und /ball ohne Schrägstrich wird nicht beantwortet', async () => {
  for (const u of ['ball/', 'ball', 'ball/index.html']) {
    const store = new Map([['start-v4', new Map([[ORIGIN + u, 'falsch']])]]);
    const e = { request: { url: ORIGIN + u, method: 'GET', mode: 'navigate' } };
    await fire(load(store).listeners.fetch, e);
    assert.notEqual(e.responded, true, u);
  }
});

test('Overview-Icon unter /ball/ kommt offline aus dem Wurzel-Cache', async () => {
  const url = ORIGIN + 'ball/icons/icon-512.png';
  const store = new Map([['start-v4', new Map([[url, 'icon']])]]);
  assert.equal(await fire(load(store).listeners.fetch, { request: { url, method: 'GET' } }), 'icon');
});

test('activate wartet nicht auf navigate (sonst Deadlock bei der Aktivierung)', async () => {
  let called = 0;
  const clients = [{ url: ORIGIN, navigate: () => { called++; return new Promise(() => {}); } }];
  const pending = fire(load(moved(), clients).listeners.activate, {});
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('waitUntil hängt')), 200));
  await Promise.race([pending, timeout]);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(called, 1);
});
