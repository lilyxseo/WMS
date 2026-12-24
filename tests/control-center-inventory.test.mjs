import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/control-center-inventory.js';

const token = 'a'.repeat(64);
const env = {
  CONTROL_CENTER_STATUS_TOKEN: token,
  SUPABASE_URL: 'https://example.invalid',
  SUPABASE_SECRET_KEY: 'sb_secret_test_only',
};
const invoke = (path = '?mode=search&q=kabel', method = 'GET', authorization = 'Bearer ' + token, config = env) => onRequest({
  request: new Request('https://example.test/api/control-center-inventory' + path, {
    method, headers: authorization ? { Authorization: authorization } : {},
  }), env: config,
});

test('read-only Control Center inventory endpoint rejects unauthorized requests before any upstream access', async t => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('must not contact upstream'));
  for (const [authorization, config] of [
    [null, env], ['Bearer wrong', env], ['Bearer ' + 'b'.repeat(64), env],
    ['Bearer ' + token, {}], ['Bearer ' + token, { ...env, CONTROL_CENTER_STATUS_TOKEN: '' }],
  ]) {
    assert.equal((await invoke('?mode=summary', 'GET', authorization, config)).status, 401);
    assert.equal((await invoke('?mode=search&q=kabel', 'GET', authorization, config)).status, 401);
  }
  assert.equal((await invoke('?mode=summary', 'POST')).status, 405);
  assert.equal((await invoke('?mode=search&q=kabel', 'DELETE')).status, 405);
});

test('unknown mode and invalid query are rejected generically without upstream access', async t => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('must not contact upstream'));
  let response = await invoke('?mode=bogus');
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { success: false, reason: 'INVALID_MODE' });
  for (const path of ['?mode=search', '?mode=search&q=', '?mode=search&q=a', '?mode=search&q=' + 'x'.repeat(101)]) {
    response = await invoke(path);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { success: false, reason: 'INVALID_QUERY' });
  }
});

test('authorized search (default mode) maps rows from all three stock tables and leaks no other fields', async t => {
  const byTable = {
    inventory_kartu_stok: [{ sku: 'SKU-1', nama_barang: 'Kabel HDMI', lokasi_bulky: 'A1', stok_akhir: 12, secret: 'omit', harga: 999 }],
    inventory_rpl: [{ sku: 'SKU-2', nama_barang: 'Kabel LAN', lokasi_bulky: null, stok_akhir: '3', secret: 'omit' }],
    inventory_bulky: [],
  };
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const parsed = new URL(url);
    const table = parsed.pathname.split('/').at(-1);
    seen.push(table);
    assert.equal(parsed.searchParams.get('select'), 'sku,nama_barang,lokasi_bulky,stok_akhir');
    assert.equal(parsed.searchParams.get('limit'), '20');
    assert.match(parsed.searchParams.get('or') || '', /sku\.ilike\.\*kabel\*/);
    assert.match(parsed.searchParams.get('or') || '', /nama_barang\.ilike\.\*kabel\*/);
    assert.match(parsed.searchParams.get('or') || '', /lokasi_bulky\.ilike\.\*kabel\*/);
    assert.equal(opts.headers.Authorization, 'Bearer sb_secret_test_only');
    assert.ok(opts.signal, 'upstream call must carry a timeout signal');
    return Response.json(byTable[table]);
  });
  const response = await invoke('?q=%20KABEL%20');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.success, true);
  assert.ok(body.checked_at);
  assert.equal(body.total, 2);
  assert.deepEqual(body.rows, [
    { sku: 'SKU-1', nama: 'Kabel HDMI', location: 'A1', qty: 12, source: 'Kartu Stock' },
    { sku: 'SKU-2', nama: 'Kabel LAN', location: null, qty: '3', source: 'RPL' },
  ]);
  assert.deepEqual(seen.sort(), ['inventory_bulky', 'inventory_kartu_stok', 'inventory_rpl']);
  assert.ok(!JSON.stringify(body).includes('omit'));
  assert.ok(!JSON.stringify(body).includes('sb_secret'));
});

test('authorized summary returns only the existing inventory counts', async t => {
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(opts.headers.Authorization, 'Bearer sb_secret_test_only');
    return new Response(JSON.stringify([{ sku: 'SKU-1' }]), {
      status: 200, headers: { 'content-range': '0-0/7' },
    });
  });
  const response = await invoke('?mode=summary');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.success, true);
  assert.ok(body.checked_at);
  assert.deepEqual(Object.keys(body.summary).sort(), [
    'barangKeluar', 'barangKeluarHariIni', 'barangMasuk', 'barangMasukHariIni',
    'bulky', 'businessDate', 'kartuStok', 'minusStock', 'rpl', 'today',
    'totalMovement', 'totalMovementHariIni',
  ]);
  for (const field of ['kartuStok', 'rpl', 'bulky', 'barangMasuk', 'barangKeluar', 'totalMovement',
    'barangMasukHariIni', 'barangKeluarHariIni', 'totalMovementHariIni', 'minusStock']) {
    assert.equal(body.summary[field], 7, field);
  }
  assert.match(body.summary.businessDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(body.summary.today, body.summary.businessDate);
  assert.ok(!JSON.stringify(body).includes('sb_secret'));
});

test('upstream failures report safe generic error', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('private error', { status: 503 }));
  let response = await invoke('?mode=search&q=kabel');
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { success: false, reason: 'UPSTREAM_ERROR' });

  mock.mock.mockImplementation(async () => { throw new Error('private'); });
  response = await invoke('?mode=search&q=kabel');
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { success: false, reason: 'UPSTREAM_UNAVAILABLE' });

  response = await invoke('?mode=summary');
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { success: false, reason: 'UPSTREAM_UNAVAILABLE' });
});

test('minus/low/top-movement/movement-summary modes are read-only allowlisted', async t => {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  t.mock.method(globalThis, 'fetch', async (url) => {
    const parsed = new URL(url);
    const table = parsed.pathname.split('/').at(-1);
    if (table === 'inventory_kartu_stok') {
      return Response.json([{ sku: 'SKU-MIN', nama_barang: 'Barang Minus', lokasi_bulky: 'A1', stok_akhir: -3, secret: 'omit' }]);
    }
    if (table === 'inventory_barang_keluar') {
      return Response.json([
        { sku: 'SKU-OUT', nama_barang: 'Barang Keluar', qty: 5, tanggal: today, from_location: 'B1', keterangan: 'Pengeluaran' },
        { sku: 'SKU-OUT', nama_barang: 'Barang Keluar', qty: 7, tanggal: today, from_location: 'B1', keterangan: 'Pengeluaran' },
      ]);
    }
    return Response.json([
      { sku: 'SKU-IN', nama_barang: 'Barang Masuk', qty: 4, status: 'Barang Masuk', tanggal: today, to_location: 'C1' },
      { sku: 'SKU-MOV', nama_barang: 'Movement', qty: 2, status: 'Movement', tanggal: today, to_location: 'C2' },
    ]);
  });
  let body = await (await invoke('?mode=minus')).json();
  assert.equal(body.rows[0].sku, 'SKU-MIN');
  assert.ok(!JSON.stringify(body).includes('omit'));
  body = await (await invoke('?mode=top-movement&direction=out&days=7')).json();
  assert.equal(body.rows[0].sku, 'SKU-OUT');
  assert.equal(body.rows[0].totalQty, 12);
  body = await (await invoke('?mode=movement-summary&days=7')).json();
  assert.equal(body.rows.at(-1).inbound, 1);
  assert.equal(body.rows.at(-1).outbound, 2);
  assert.match(body.note, /Return/);
});
