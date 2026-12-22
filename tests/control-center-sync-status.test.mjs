import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/control-center-sync-status.js';

const token = 'a'.repeat(64);
const env = {
  CONTROL_CENTER_STATUS_TOKEN: token,
  SUPABASE_URL: 'https://example.invalid',
  SUPABASE_SECRET_KEY: 'sb_secret_test_only',
};
const invoke = (method='GET', authorization, config=env) => onRequest({
  request: new Request('https://example.test/api/control-center-sync-status', {
    method, headers: authorization ? { Authorization: authorization } : {},
  }), env: config,
});

test('read-only Control Center endpoint rejects unauthorized requests before any upstream access', async t => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('must not contact upstream'));
  for (const [authorization, config] of [
    [undefined, env], ['Bearer wrong', env], ['Bearer '+ 'b'.repeat(64), env],
    ['Bearer '+ token, {}], ['Bearer '+ token, {...env, CONTROL_CENTER_STATUS_TOKEN:''}],
  ]) {
    assert.equal((await invoke('GET', authorization, config)).status, 401);
  }
  assert.equal((await invoke('POST', 'Bearer '+token)).status, 405);
});

test('authorized call exposes only sync metadata, not the upstream response or secret', async t => {
  const row = { source:'kartu_stok', status:'success', last_success_at:'2026-12-22T00:00:00Z', locked_at:null, secret:'omit' };
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, 'https://example.invalid/rest/v1/inventory_sync_status?select=source,status,last_success_at,locked_at&order=source.asc');
    assert.equal(opts.headers.Authorization, 'Bearer sb_secret_test_only');
    return Response.json([row]);
  });
  const response = await invoke('GET', 'Bearer '+token);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const { secret, ...expected } = row;
  assert.deepEqual((await response.json()).sources,[expected]);
});

test('upstream failures report safe generic error', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('private error', {status:503}));
  let response = await invoke('GET', 'Bearer '+token);
  assert.equal(response.status,502);
  assert.deepEqual(await response.json(),{success:false,reason:'UPSTREAM_ERROR'});
  mock.mock.mockImplementation(async () => { throw new Error('private'); });
  response = await invoke('GET','Bearer '+token);
  assert.equal(response.status,502);
  assert.deepEqual(await response.json(),{success:false,reason:'UPSTREAM_UNAVAILABLE'});
});
