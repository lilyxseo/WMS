import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest as apiMiddleware } from '../functions/api/_middleware.js';
import { onRequestGet as inventoryVersion } from '../functions/api/inventory-version.js';
import { onRequestGet as balikanStore } from '../functions/api/balikan-store/index.js';

const VERSIONS = Object.fromEntries(
  ['barangMasukVersion', 'barangKeluarVersion', 'kartuStokVersion', 'rplVersion', 'bulkyVersion', 'netsuiteVersion']
    .map(key => [key, 'hash']),
);

test('API middleware turns an uncaught handler failure into JSON 503, never HTML', async () => {
  const response = await apiMiddleware({
    request: new Request('https://wms.test/api/inventory-version'),
    env: {},
    data: {},
    next: async () => { throw new TypeError('upstream stalled'); },
  });
  assert.equal(response.status, 503);
  assert.match(response.headers.get('Content-Type'), /application\/json/);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.retryable, true);
});

test('API middleware does not mark a failed mutation as safely retryable', async () => {
  const response = await apiMiddleware({
    request: new Request('https://wms.test/api/unknown-mutation', { method: 'PATCH' }),
    env: {},
    data: {},
    next: async () => { throw new TypeError('upstream stalled'); },
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).retryable, false);
});

test('inventory-version answers JSON 503 instead of 401 when Supabase auth stalls', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('fetch failed'); });
  const response = await inventoryVersion({
    request: new Request('https://wms.test/api/inventory-version', { headers: { Authorization: 'Bearer user-token' } }),
    env: {
      SUPABASE_URL: 'https://auth-stall.example',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      SUPABASE_SECRET_KEY: 'sb_secret_test',
    },
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, 'AUTH_UPSTREAM_UNAVAILABLE');
  assert.equal(body.retryable, true);
});

test('inventory-version polling reuses a short-lived cache instead of repeating the RPC', async t => {
  let rpcCalls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(String(url).endsWith('/rpc/inventory_client_versions'));
    rpcCalls++;
    return Response.json(VERSIONS);
  });
  const context = () => ({
    request: new Request('https://wms.test/api/inventory-version', { headers: { 'x-developer-user': 'true' } }),
    env: { SUPABASE_URL: 'https://version-cache.example', SUPABASE_SECRET_KEY: 'sb_secret_test' },
  });
  assert.equal((await inventoryVersion(context())).status, 200);
  const second = await inventoryVersion(context());
  assert.equal(second.status, 200);
  assert.equal(second.headers.get('X-WMS-Version-Cache'), 'hit');
  assert.equal(rpcCalls, 1);
});

test('balikan-store answers JSON 503 when Google Sheets stalls', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/app-google-auth')) return Response.json({ access_token: 'gmail-access' });
    throw new TypeError('fetch failed');
  });
  const response = await balikanStore({
    request: new Request('https://wms.test/api/balikan-store?sheetName=PRS%20TRIP%201'),
    env: {
      SUPABASE_URL: 'https://balikan-stall.example',
      SUPABASE_SECRET_KEY: 'sb_secret_test',
      SHEET_ID_INVENTORY: 'inventory-sheet',
    },
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, 'SHEETS_UPSTREAM_UNAVAILABLE');
  assert.equal(body.retryable, true);
});
