import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sw-base.js', import.meta.url), 'utf8');

// Lädt sw-base.js in einen Kontext mit kleinen Fakes; store: Cache-Name -> Map(URL -> Antwort)
function load(store, CACHE = 'wuffwuff-v29') {
  const listeners = {};
  const caches = {
    keys: async () => [...store.keys()],
    delete: async (k) => store.delete(k),
    open: async (name) => {
      if (!store.has(name)) store.set(name, new Map());
      const c = store.get(name);
      return {
        match: async (req, opts = {}) => c.get(opts.ignoreSearch ? req.url.split('?')[0] : req.url),
        addAll: async () => {},
      };
    },
  };
  const ctx = {
    self: { addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting() {}, clients: { claim: async () => {} } },
    caches,
    fetch: async () => 'netz',
    Request: class { constructor(url) { this.url = url; } },
    APP: 'wuffwuff',
    CACHE,
    FILES: [],
  };
  vm.runInNewContext(src, ctx);
  return listeners;
}

// Ruft einen Listener auf und liefert, was an waitUntil/respondWith übergeben wurde
async function fire(fn, event) {
  let pending;
  fn({ ...event, waitUntil: (p) => { pending = p; }, respondWith: (p) => { pending = p; event.responded = true; } });
  return pending;
}

test('activate löscht nur eigene alte Caches', async () => {
  const store = new Map(['wuffwuff-v28', 'wuffwuff-v29', 'wuffwuff-memo-v1', 'game2-v3', 'doggy-v28'].map((k) => [k, new Map()]));
  await fire(load(store).activate, {});
  assert.deepEqual([...store.keys()], ['wuffwuff-v29', 'wuffwuff-memo-v1', 'game2-v3', 'doggy-v28']);
});

test('fetch nutzt nur eigenen Cache', async () => {
  const store = new Map([['game2-v3', new Map([['/shared/hold.js', 'alt']])], ['wuffwuff-v29', new Map()]]);
  const res = await fire(load(store).fetch, { request: { url: '/shared/hold.js', method: 'GET', mode: 'cors' } });
  assert.equal(res, 'netz');
});

test('fetch liefert Treffer aus eigenem Cache', async () => {
  const store = new Map([['wuffwuff-v29', new Map([['/a.js', 'cache']])]]);
  assert.equal(await fire(load(store).fetch, { request: { url: '/a.js', method: 'GET', mode: 'cors' } }), 'cache');
});

test('Navigation ignoriert Query', async () => {
  const store = new Map([['wuffwuff-v29', new Map([['./', 'seite']])]]);
  const res = await fire(load(store).fetch, { request: { url: './?x=1', method: 'GET', mode: 'navigate' } });
  assert.equal(res, 'seite');
});

test('nicht-GET wird nicht beantwortet', async () => {
  const event = { request: { url: './', method: 'POST', mode: 'cors' } };
  await fire(load(new Map()).fetch, event);
  assert.ok(!event.responded);
});
