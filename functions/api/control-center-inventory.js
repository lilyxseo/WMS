import { getSecretSupabaseConfig } from './_supabase-config.js';
import { loadInventoryCounts, normalizeTransactionDate, businessDateKey } from './_inventory-analytics.js';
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

const clampInt = (value, fallback, min, max) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const num = (value) => {
  const n = Number(String(value ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};
const mapStockRow = (row, source) => ({
  sku: row?.sku ?? null, nama: row?.nama_barang ?? null,
  location: row?.lokasi_bulky ?? null, qty: row?.stok_akhir ?? null, source,
});

async function fetchTable(env, table, select, filter) {
  const { url, key } = getSecretSupabaseConfig(env);
  const response = await fetch(`${url}/rest/v1/${table}?select=${select}${filter}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('UPSTREAM_ERROR');
  const payload = await response.json();
  if (!Array.isArray(payload)) throw new Error('UPSTREAM_ERROR');
  return payload;
}

// Stok minus / rendah dari Kartu Stock (sumber stok akhir utama).
async function stockAlert(env, params, mode) {
  const limit = clampInt(params.get('limit'), 20, 1, 50);
  const threshold = clampInt(params.get('threshold'), 5, 0, 1000);
  const filter = mode === 'minus'
    ? `&stok_akhir=lt.0&order=stok_akhir.asc&limit=${limit}`
    : `&stok_akhir=gte.0&stok_akhir=lte.${threshold}&order=stok_akhir.asc&limit=${limit}`;
  try {
    const rows = await fetchTable(env, 'inventory_kartu_stok',
      'sku,nama_barang,lokasi_bulky,stok_akhir', filter);
    return json({
      success: true, checked_at: new Date().toISOString(), mode,
      ...(mode === 'low' ? { threshold } : {}),
      rows: rows.map(row => mapStockRow(row, 'Kartu Stock')), total: rows.length,
    });
  } catch {
    return json({ success: false, reason: 'UPSTREAM_UNAVAILABLE' }, 502);
  }
}

const MOVEMENT_SOURCES = {
  in: { table: 'inventory_barang_masuk', select: 'sku,nama_barang,qty,status,tanggal,to_location',
    keep: row => String(row.status || '').trim().toUpperCase() === 'BARANG MASUK', location: row => row.to_location ?? null },
  movement: { table: 'inventory_barang_masuk', select: 'sku,nama_barang,qty,status,tanggal,to_location',
    keep: row => String(row.status || '').toUpperCase().includes('MOVEMENT'), location: row => row.to_location ?? null },
  out: { table: 'inventory_barang_keluar', select: 'sku,nama_barang,qty,status,tanggal,from_location,keterangan',
    keep: row => String(row.keterangan || '').trim().toUpperCase() === 'PENGELUARAN', location: row => row.from_location ?? null },
};

async function loadMovement(env, direction, days) {
  const source = MOVEMENT_SOURCES[direction];
  const today = businessDateKey(new Date(), env.BUSINESS_TIME_ZONE || 'Asia/Jakarta');
  const cutoff = new Date(`${today}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - (days - 1));
  const cutoffKey = cutoff.toISOString().slice(0, 10);
  // Tanggal transaksi format campuran (ISO dan M/D/YYYY): saring di sini
  // setelah mengambil batch terbatas, bukan mengarang filter tanggal SQL.
  const rows = [];
  for (let offset = 0; offset < 5000; offset += 1000) {
    const batch = await fetchTable(env, source.table, source.select,
      `&offset=${offset}&limit=1000`);
    rows.push(...batch);
    if (batch.length < 1000) break;
  }
  return rows
    .filter(source.keep)
    .map(row => ({ ...row, date: normalizeTransactionDate(row.tanggal) }))
    .filter(row => row.date && row.date >= cutoffKey && row.date <= today)
    .map(row => ({
      sku: row.sku ?? null, nama: row.nama_barang ?? null, qty: num(row.qty),
      date: row.date, location: source.location(row),
    }));
}

// Barang paling banyak masuk/keluar/movement dalam N hari terakhir.
async function topMovement(env, params) {
  const direction = ['in', 'out', 'movement'].includes(params.get('direction'))
    ? params.get('direction') : 'out';
  const days = clampInt(params.get('days'), 7, 1, 30);
  const limit = clampInt(params.get('limit'), 10, 1, 25);
  try {
    const rows = await loadMovement(env, direction, days);
    const bySku = new Map();
    for (const row of rows) {
      const keySku = String(row.sku || row.nama || '-').trim().toUpperCase();
      const item = bySku.get(keySku) || { sku: row.sku, nama: row.nama, totalQty: 0, transactions: 0, lastDate: row.date };
      item.totalQty += Math.abs(row.qty);
      item.transactions++;
      if (row.date > item.lastDate) item.lastDate = row.date;
      bySku.set(keySku, item);
    }
    const top = [...bySku.values()]
      .sort((a, b) => b.totalQty - a.totalQty || b.transactions - a.transactions)
      .slice(0, limit);
    return json({
      success: true, checked_at: new Date().toISOString(), mode: 'top-movement',
      direction, days, transactions: rows.length, rows: top,
    });
  } catch {
    return json({ success: false, reason: 'UPSTREAM_UNAVAILABLE' }, 502);
  }
}

// Ringkasan movement per hari (masuk/keluar/movement) untuk perbandingan periode.
async function movementSummary(env, params) {
  const days = clampInt(params.get('days'), 7, 1, 30);
  try {
    const [inRows, outRows, moveRows] = await Promise.all([
      loadMovement(env, 'in', days), loadMovement(env, 'out', days), loadMovement(env, 'movement', days),
    ]);
    const perDay = new Map();
    const add = (rows, field) => {
      for (const row of rows) {
        const day = perDay.get(row.date) || { date: row.date, inbound: 0, outbound: 0, movement: 0, inboundQty: 0, outboundQty: 0 };
        day[field]++;
        if (field === 'inbound') day.inboundQty += Math.abs(row.qty);
        if (field === 'outbound') day.outboundQty += Math.abs(row.qty);
        perDay.set(row.date, day);
      }
    };
    add(inRows, 'inbound'); add(outRows, 'outbound'); add(moveRows, 'movement');
    return json({
      success: true, checked_at: new Date().toISOString(), mode: 'movement-summary', days,
      rows: [...perDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
      note: 'Return/retur tidak tersedia sebagai sumber terpisah yang terbukti.',
    });
  } catch {
    return json({ success: false, reason: 'UPSTREAM_UNAVAILABLE' }, 502);
  }
}


// Riwayat masuk/keluar per SKU/nama (untuk follow-up varian terpilih).
async function history(env, query) {
  const q = normalizeSearchQuery(query);
  if (q.length < 2 || q.length > 100) return json({ success: false, reason: 'INVALID_QUERY' }, 400);
  try {
    const filter = buildInventorySearchQuery(q, ['sku', 'nama_barang']);
    const [inRows, outRows] = await Promise.all([
      fetchTable(env, 'inventory_barang_masuk',
        'sku,nama_barang,qty,status,tanggal,to_location', `${filter}&limit=50`),
      fetchTable(env, 'inventory_barang_keluar',
        'sku,nama_barang,qty,status,tanggal,from_location,keterangan', `${filter}&limit=50`),
    ]);
    const rows = [
      ...inRows.map(row => ({ sku: row.sku ?? null, nama: row.nama_barang ?? null, qty: num(row.qty),
        type: String(row.status || '').toUpperCase().includes('MOVEMENT') ? 'movement' : 'inbound',
        date: normalizeTransactionDate(row.tanggal), location: row.to_location ?? null })),
      ...outRows.map(row => ({ sku: row.sku ?? null, nama: row.nama_barang ?? null, qty: num(row.qty),
        type: 'outbound', date: normalizeTransactionDate(row.tanggal), location: row.from_location ?? null })),
    ].filter(row => row.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
    return json({ success: true, checked_at: new Date().toISOString(), mode: 'history', q, rows, total: rows.length });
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
  if (mode === 'minus' || mode === 'low') return stockAlert(env, params, mode);
  if (mode === 'top-movement') return topMovement(env, params);
  if (mode === 'movement-summary') return movementSummary(env, params);
  if (mode === 'history') return history(env, params.get('q') || '');
  return json({ success: false, reason: 'INVALID_MODE' }, 400);
}
