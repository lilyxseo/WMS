import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSkuAudit, extractSkuFromQuestion } from '../functions/api/_ai-sku-audit.js';
import { handleAiAssistantStatus, handleAiAssistantAsk } from '../functions/api/ai-assistant.js';

const ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
};

function mockSupabase(role) {
  const original = globalThis.fetch;
  globalThis.fetch = async url => {
    const href = String(url);
    if (href.includes('/auth/v1/user')) {
      return Response.json({ id: 'user-1', email: 'dev@example.com' });
    }
    if (href.includes('/rest/v1/users')) {
      return Response.json([{ id: 'user-1', email: 'dev@example.com', role }]);
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  return () => { globalThis.fetch = original; };
}

test('extracts SKU from natural questions', () => {
  assert.equal(extractSkuFromQuestion('Cek SKU ABC-123, salah inputnya di mana?'), 'ABC-123');
  assert.equal(extractSkuFromQuestion('kenapa stok 89912345 minus?'), '89912345');
  assert.equal(extractSkuFromQuestion('tolong cari sku: XYZ.9 di semua sheet'), 'XYZ.9');
});

test('audit flags stock arithmetic, negative stock, duplicates, missing inbound', () => {
  const audit = analyzeSkuAudit({
    sku: 'ABC-123',
    today: '2026-12-24',
    similarSkus: ['ABC-124'],
    sources: [
      { name: 'Kartu Stok', kind: 'stock', rows: [
        { sku: 'ABC-123', nama_barang: 'Barang A', lokasi_bulky: 'A1', stok_awal: 10, internal_stock_transfer: 0, replenishment: 0, pengeluaran: 4, stok_akhir: -2, rowNumber: 5 },
        { sku: 'ABC-123', nama_barang: 'Barang A', lokasi_bulky: 'A1', stok_awal: 0, pengeluaran: 0, stok_akhir: 0, rowNumber: 6 },
      ] },
      { name: 'Barang Keluar', kind: 'out', rows: [
        { sku: 'ABC-123', nama_barang: 'Barang B', tanggal: '2026-12-30', qty: 4, from_location: 'A1', to_location: 'STORE', rowNumber: 9 },
        { sku: 'ABC-123', nama_barang: 'Barang B', tanggal: '2026-12-30', qty: 4, from_location: 'A1', to_location: 'STORE', rowNumber: 10 },
      ] },
      { name: 'Balikan Store (sheet TRIP)', kind: 'balikan', rows: [
        { sku: 'ABC-123', namaBarang: 'Barang A', qty: '', rakTujuan: '', status: '', rowNumber: 3 },
      ] },
    ],
  });
  const titles = audit.findings.map(f => f.title);
  assert.ok(titles.includes('Stok akhir minus'));
  assert.ok(titles.includes('Hitungan stok tidak cocok'));
  assert.ok(titles.includes('Baris stok duplikat di lokasi sama'));
  assert.ok(titles.includes('Transaksi tampak duplikat'));
  assert.ok(titles.includes('Tanggal di masa depan'));
  assert.ok(titles.includes('Ada barang keluar tanpa barang masuk'));
  assert.ok(titles.includes('Nama barang tidak konsisten antar-sheet'));
  assert.ok(titles.includes('Ada SKU mirip (dugaan typo)'));
  assert.equal(audit.totals.totalOut, 8);
});

test('anonymous and cookie-developer requests are rejected', async () => {
  const anon = await handleAiAssistantStatus({ request: new Request('https://x/api/ai-assistant'), env: ENV });
  assert.equal(anon.status, 401);
  const cookie = await handleAiAssistantStatus({
    request: new Request('https://x/api/ai-assistant', { headers: { cookie: 'developer=true', 'x-developer-user': 'true', 'x-preview-bypass-login': 'true' } }),
    env: { ...ENV, PREVIEW_BYPASS_LOGIN: 'true' },
  });
  assert.equal(cookie.status, 401);
});

test('verified non-developer is forbidden, verified developer passes', async () => {
  let restore = mockSupabase('PIC Picker');
  try {
    const res = await handleAiAssistantStatus({
      request: new Request('https://x/api/ai-assistant', { headers: { authorization: 'Bearer token' } }), env: ENV,
    });
    assert.equal(res.status, 403);
  } finally { restore(); }

  restore = mockSupabase('PIC Inventory');
  try {
    const res = await handleAiAssistantStatus({
      request: new Request('https://x/api/ai-assistant', { headers: { authorization: 'Bearer token' } }), env: ENV,
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.developer, true);
    assert.equal(data.aiConfigured, false);
    assert.ok(data.sources.includes('Balikan Store (sheet TRIP)'));
  } finally { restore(); }
});

test('ask without SKU asks for clarification instead of guessing', async () => {
  const restore = mockSupabase('Developer');
  try {
    const res = await handleAiAssistantAsk({
      request: new Request('https://x/api/ai-assistant', {
        method: 'POST', headers: { authorization: 'Bearer token', 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'cek dong' }),
      }),
      env: ENV,
    });
    assert.equal(res.status, 400);
  } finally { restore(); }
});
