import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://example.org/';

// Lädt die Wurzel-sw.js in einen Kontext mit kleinen Fakes; store: Cache-Name -> Map(URL -> Antwort)
function load(store, clientList = []) {
  const listeners = {};
  const spy = { unregister: 0, added: null, skipped: 0 };
  const ctx = {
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
        return { match: async (req, opt) => c.get(opt && opt.ignoreSearch ? req.url.split('?')[0] : req.url), addAll: async (files) => { spy.added = files; } };
      },
    },
    fetch: async () => { throw new Error('offline'); },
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
  const store = new Map(['doggy-v28', 'start-v0', 'start-v1', 'start-v2', 'wuffwuff-v30', 'game2-v3'].map((k) => [k, new Map()]));
  await fire(load(store).listeners.activate, {});
  assert.deepEqual([...store.keys()], ['start-v2', 'wuffwuff-v30', 'game2-v3']);
});

test('activate meldet sich nicht ab', async () => {
  const { listeners, spy } = load(new Map());
  await fire(listeners.activate, {});
  assert.equal(spy.unregister, 0);
});

test('activate lädt offene Fenster neu', async () => {
  const seen = [];
  const clients = [{ url: ORIGIN, navigate: async (u) => seen.push(u) }, { url: ORIGIN + 'index.html', navigate: async (u) => seen.push(u) }];
  await fire(load(new Map(), clients).listeners.activate, {});
  assert.deepEqual(seen, [ORIGIN, ORIGIN + 'index.html']);
});

test('fetch für «/» kommt offline aus start-v2', async () => {
  const store = new Map([['start-v2', new Map([[ORIGIN, 'start']])]]);
  const e = { request: { url: ORIGIN, method: 'GET' } };
  assert.equal(await fire(load(store).listeners.fetch, e), 'start');
});

test('fetch unter /wuffwuff/ wird nicht beantwortet', async () => {
  const store = new Map([['start-v2', new Map([[ORIGIN + 'wuffwuff/', 'falsch']])]]);
  const e = { request: { url: ORIGIN + 'wuffwuff/', method: 'GET' } };
  await fire(load(store).listeners.fetch, e);
  assert.notEqual(e.responded, true);
});

test('install legt genau die fünf Dateien ab und ruft skipWaiting', async () => {
  const { listeners, spy } = load(new Map());
  await fire(listeners.install, {});
  assert.deepEqual([...spy.added], ['./', './index.html', './start.css', './start.js', './wuffwuff/icons/icon-512.png']);
  assert.equal(spy.skipped, 1);
});

test('Navigation «/?x=1» kommt offline aus start-v2', async () => {
  const store = new Map([['start-v2', new Map([[ORIGIN, 'start']])]]);
  const e = { request: { url: ORIGIN + '?x=1', method: 'GET', mode: 'navigate' } };
  assert.equal(await fire(load(store).listeners.fetch, e), 'start');
});

test('fetch für /wuffwuff ohne Schrägstrich wird nicht beantwortet', async () => {
  const store = new Map([['start-v2', new Map([[ORIGIN + 'wuffwuff', 'falsch']])]]);
  const e = { request: { url: ORIGIN + 'wuffwuff', method: 'GET', mode: 'navigate' } };
  await fire(load(store).listeners.fetch, e);
  assert.notEqual(e.responded, true);
});
