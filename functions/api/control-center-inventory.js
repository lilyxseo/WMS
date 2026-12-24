import { getSecretSupabaseConfig } from './_supabase-config.js';
import { loadInventoryCounts } from './_inventory-analytics.js';
import { buildInventorySearchQuery, normalizeSearchQuery } from './_inventory-search.js';

const SEARCH_SOURCES = [
  { table: 'inventory_kartu_stok', source: 'Kartu Stock' },
  { table: 'inventory_rpl', source: 'RPL' },
  { table: 'inventory_bulky', source: 'BULKY' },
];

// Only the fields loadInventoryCounts already returns; never spread blindly.
const SUMMARY_FIELDS = [
  'kartuStok', 'rpl', 'bulky', 'barangMasuk', 'barangKeluar', 'totalMovement',
  'barangMasukHariIni', 'barangKeluarHariIni', 'totalMovementHariIni',
  'minusStock', 'businessDate', 'today',
];

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// Dedicated read-only service credential; never accepts app-user or cron tokens.
// Same pattern as control-center-sync-status.js.
async function authorized(request, env) {
  const expected = env?.CONTROL_CENTER_STATUS_TOKEN;
  const match = /^Bearer ([A-Za-z0-9_-]{32,128})$/i.exec(request.headers.get('authorization') || '');
  if (typeof expected !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(expected) || !match) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([expected, match[1]].map(async token => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token)))));
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

async function summary(env) {
  try {
    const counts = await loadInventoryCounts(env);
    const picked = {};
    for (const field of SUMMARY_FIELDS) picked[field] = counts?.[field] ?? null;
    return json({ success: true, checked_at: new Date().toISOString(), summary: picked });
  } catch {
    return json({ success: false, reason: 'UPSTREAM_UNAVAILABLE' }, 502);
  }
}

async function search(env, query) {
  const q = normalizeSearchQuery(query);
  if (q.length < 2 || q.length > 100) return json({ success: false, reason: 'INVALID_QUERY' }, 400);
  try {
    const { url, key } = getSecretSupabaseConfig(env);
    const filter = buildInventorySearchQuery(q, ['sku', 'nama_barang', 'lokasi_bulky']);
    const responses = await Promise.all(SEARCH_SOURCES.map(({ table }) => fetch(
      `${url}/rest/v1/${table}?select=sku,nama_barang,lokasi_bulky,stok_akhir${filter}&order=sku.asc&limit=20`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(9000),
      },
    )));
    if (responses.some(response => !response.ok)) {
      return json({ success: false, reason: 'UPSTREAM_ERROR' }, 502);
    }
    const payloads = await Promise.all(responses.map(response => response.json()));
    if (payloads.some(payload => !Array.isArray(payload))) {
      return json({ success: false, reason: 'UPSTREAM_ERROR' }, 502);
    }
    const rows = payloads.flatMap((payload, index) => payload.map(row => ({
      sku: row?.sku ?? null,
      nama: row?.nama_barang ?? null,
      location: row?.lokasi_bulky ?? null,
      qty: row?.stok_akhir ?? null,
      source: SEARCH_SOURCES[index].source,
    })));
    return json({ success: true, checked_at: new Date().toISOString(), rows, total: rows.length });
  } catch {
    return json({ success: false, reason: 'UPSTREAM_UNAVAILABLE' }, 502);
  }
}

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') return json({ success: false, reason: 'METHOD_NOT_ALLOWED' }, 405);
  if (!(await authorized(request, env))) return json({ success: false, reason: 'UNAUTHORIZED' }, 401);
  const params = new URL(request.url).searchParams;
  const mode = (params.get('mode') || 'search').trim().toLowerCase();
  if (mode === 'summary') return summary(env);
  if (mode === 'search') return search(env, params.get('q') || '');
  return json({ success: false, reason: 'INVALID_MODE' }, 400);
}
