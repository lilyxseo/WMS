import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../assets/js/main.js', import.meta.url), 'utf8');

test('pre-auth preparation touches only static shell metadata and a route module', () => {
  const section = source.slice(source.indexOf('function preparePublicShell'), source.indexOf('async function hydrateAllDataOnInit'));
  assert.doesNotMatch(section, /fetch\(|\/api\//);
  assert.match(section, /requestIdleCallback/);
});

test('startup leaves inventory reads to the open route and checks only version metadata', () => {
  const init = source.slice(source.indexOf('async function initAppData'), source.indexOf('await hydrateModuleCachesFromDb()'));
  assert.match(init, /startInventoryVersionWatcher\(\)/);
  assert.doesNotMatch(init, /prefetch|hydrateAllDataOnInit|mode=full/);
  assert.doesNotMatch(source, /startInitialPrefetch|prefetchTransactionSecondPage|refreshDataInBackground|startAutoSync/);
});

test('logout aborts metadata polling and clears user-scoped route caches', () => {
  const logout = source.slice(source.indexOf('window.addEventListener("auth:logout"'), source.indexOf('function bindLoginView'));
  assert.match(logout, /INVENTORY_VERSION_STATE\.controller\?\.abort\(\)/);
  assert.match(logout, /TRANSACTION_PAGE_CACHE\.clearSource\('barang_masuk'\)/);
  assert.match(logout, /LOCATION_STATE\.pageCache\.clear\(\)/);
});
