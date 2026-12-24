import { requireVerifiedDeveloper } from './_authz.js';
import { getSecretSupabaseConfig } from './_supabase-config.js';
import { supabaseRows, escapeLike } from './_transaction-read.js';
import { getAccessToken, escSheet } from './balikan-store/_utils.js';
import { parseBalikanSheet } from './balikan-store/_parse-sheet.js';
import { rejectSheet, rejectRow } from './_reject-entry.js';
import { analyzeSkuAudit, deterministicSummary, extractSkuFromQuestion } from './_ai-sku-audit.js';

// Developer-only AI assistant: find the requested SKU across every designated
// sheet and point at where the input error likely is. Read-only end to end;
// the model only summarizes deterministic findings computed from real rows.

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

const STOCK_COLUMNS = 'lokasi_bulky,sku,nama_barang,stok_awal,internal_stock_transfer,replenishment,pengeluaran,stok_akhir,source_row_number';
const TX_COLUMNS = 'tanggal,from_location,to_location,sku,nama_barang,qty,status,pic,keterangan,source_row_number';
const SUPABASE_SOURCES = [
  { name: 'Kartu Stok', kind: 'stock', table: 'inventory_kartu_stok', select: STOCK_COLUMNS },
  { name: 'RPL', kind: 'stock', table: 'inventory_rpl', select: STOCK_COLUMNS },
  { name: 'BULKY', kind: 'stock', table: 'inventory_bulky', select: STOCK_COLUMNS },
  { name: 'Barang Masuk', kind: 'in', table: 'inventory_barang_masuk', select: TX_COLUMNS },
  { name: 'Barang Keluar', kind: 'out', table: 'inventory_barang_keluar', select: TX_COLUMNS },
];
export const AI_SOURCE_NAMES = [...SUPABASE_SOURCES.map(s => s.name), 'Balikan Store (sheet TRIP)', 'Barang Reject'];

const rateLimit = new Map();
function rateLimited(userId) {
  const now = Date.now();
  const hits = (rateLimit.get(userId) || []).filter(t => now - t < 60000);
  if (hits.length >= 10) return true;
  hits.push(now);
  rateLimit.set(userId, hits);
  return false;
}

async function fetchSupabaseSource(config, source, sku) {
  const filter = `sku=ilike.${encodeURIComponent(escapeLike(sku))}`;
  const rows = [];
  for (let offset = 0; offset < 5000; offset += 1000) {
    const { payload } = await supabaseRows(config,
      `${source.table}?select=${source.select}&${filter}&order=source_row_number.asc&offset=${offset}&limit=1000`);
    rows.push(...payload);
    if (payload.length < 1000) break;
  }
  return { name: source.name, kind: source.kind, rows: rows.map(r => ({ ...r, rowNumber: r.source_row_number ?? null })) };
}

async function fetchSimilarSkus(config, sku) {
  const found = new Set();
  const pattern = encodeURIComponent(`*${escapeLike(sku)}*`);
  await Promise.all(SUPABASE_SOURCES.map(async source => {
    try {
      const { payload } = await supabaseRows(config,
        `${source.table}?select=sku&sku=ilike.${pattern}&limit=50`);
      for (const row of payload) {
        const value = String(row.sku || '').trim();
        if (value && value.toUpperCase() !== sku.toUpperCase()) found.add(value);
      }
    } catch { /* similar-SKU hint is best effort */ }
  }));
  return [...found].slice(0, 20);
}

async function fetchBalikan(env, sku) {
  const name = 'Balikan Store (sheet TRIP)';
  try {
    if (!env.SHEET_ID_INVENTORY) throw new Error('SHEET_ID_INVENTORY belum di-set');
    const token = await getAccessToken(env);
    const metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${env.SHEET_ID_INVENTORY}?fields=sheets.properties.title`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) });
    const meta = await metaRes.json().catch(() => ({}));
    if (!metaRes.ok) throw new Error(meta?.error?.message || 'Gagal membaca daftar sheet TRIP');
    const sheets = (meta.sheets || []).map(s => s?.properties?.title).filter(Boolean)
      .filter(title => String(title).toUpperCase().includes('TRIP')).slice(0, 150);
    const rows = [];
    const failures = [];
    for (let i = 0; i < sheets.length; i += 8) {
      const batch = sheets.slice(i, i + 8);
      const params = new URLSearchParams();
      batch.forEach(sheet => params.append('ranges', `${escSheet(sheet)}!A1:ZZ`));
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${env.SHEET_ID_INVENTORY}/values:batchGet?${params}`,
        { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.valueRanges)) { failures.push(...batch); continue; }
      batch.forEach((sheet, index) => {
        try {
          const parsed = parseBalikanSheet(data.valueRanges[index]?.values || []);
          for (const row of parsed.rows) {
            if (String(row.sku || '').trim().toUpperCase() === sku.toUpperCase()) {
              rows.push({ ...row, sheet, nama_barang: row.namaBarang });
            }
          }
        } catch { failures.push(sheet); }
      });
    }
    return { name, kind: 'balikan', rows, error: failures.length ? `${failures.length} sheet TRIP gagal dibaca` : null };
  } catch (error) {
    return { name, kind: 'balikan', rows: [], error: error?.message || 'Gagal membaca Balikan Store' };
  }
}

async function fetchReject(env, sku) {
  const name = 'Barang Reject';
  try {
    const token = await getAccessToken(env);
    const spreadsheetId = rejectSheet(env);
    const read = async (sheet, kind) => {
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(`${sheet}!A:N`)}?valueRenderOption=UNFORMATTED_VALUE`,
        { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Gagal membaca ${sheet}`);
      const values = Array.isArray(data.values) ? data.values : [];
      const start = values.length && String(values[0].join('|')).toLowerCase().includes('sku') ? 1 : 0;
      return values.slice(start).map((cells, i) => ({ ...rejectRow(cells, kind), rowNumber: start + i + 1, sheet }))
        .filter(row => String(row.sku || '').trim().toUpperCase() === sku.toUpperCase())
        .map(row => ({ ...row, nama_barang: row.namaBarang, from_location: row.from, to_location: row.to }));
    };
    const [masuk, keluar] = await Promise.all([read('Barang Masuk', 'masuk'), read('Barang Keluar', 'keluar')]);
    return { name, kind: 'reject', rows: [...masuk, ...keluar] };
  } catch (error) {
    return { name, kind: 'reject', rows: [], error: error?.message || 'Gagal membaca Barang Reject' };
  }
}

const AI_BASE_KNOWLEDGE = [
  'Kamu asisten AI WMS gudang untuk developer. Bahasa Indonesia jelas dan ringkas.',
  'Tugasmu: merangkum hasil pencarian SKU lintas sheet (Kartu Stok, RPL, BULKY, Barang Masuk, Barang Keluar, Balikan Store, Barang Reject) dan menunjukkan di mana dugaan kesalahan inputnya.',
  'Gunakan HANYA angka dan temuan dari data yang diberikan; jangan mengarang baris, qty, atau tanggal. Bila temuan kosong, katakan tidak ada dugaan salah input.',
  'Sebut sheet dan nomor baris untuk tiap dugaan. Akhiri dengan saran pengecekan manual yang konkret. Kamu read-only: jangan menyarankan mengubah data secara otomatis.',
].join(' ');

async function summarizeWithGroq(env, question, audit) {
  const key = String(env?.GROQ_API_KEY || '').trim();
  if (!key) return null;
  const compact = {
    sku: audit.sku, found: audit.found, totals: audit.totals,
    summary: audit.summary, findings: audit.findings.slice(0, 20),
  };
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b', temperature: 0.2, max_tokens: 800,
      messages: [
        { role: 'system', content: AI_BASE_KNOWLEDGE },
        { role: 'user', content: `Pertanyaan developer: ${question}\n\nHasil pemeriksaan deterministik (JSON):\n${JSON.stringify(compact)}` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
  const data = await res.json().catch(() => null);
  const text = String(data?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error('Groq mengembalikan jawaban kosong');
  return text;
}

export async function handleAiAssistantStatus({ request, env }) {
  const gate = await requireVerifiedDeveloper(request, env);
  if (!gate.ok) return gate.response;
  return json({
    success: true,
    developer: true,
    aiConfigured: Boolean(String(env?.GROQ_API_KEY || '').trim()),
    sources: AI_SOURCE_NAMES,
  });
}

export async function handleAiAssistantAsk({ request, env }) {
  const gate = await requireVerifiedDeveloper(request, env);
  if (!gate.ok) return gate.response;
  if (rateLimited(gate.user.id)) {
    return json({ success: false, message: 'Terlalu banyak pertanyaan dalam semenit. Tunggu sebentar.' }, 429);
  }
  const body = await request.json().catch(() => ({}));
  const question = String(body?.question || '').trim().slice(0, 500);
  const sku = String(body?.sku || '').trim() || extractSkuFromQuestion(question);
  if (!sku) {
    return json({ success: false, message: 'Sebutkan SKU yang mau dicari, contoh: "Cek SKU ABC-123, salah inputnya di mana?"' }, 400);
  }
  try {
    const config = getSecretSupabaseConfig(env);
    const [supabaseSources, balikan, reject, similarSkus] = await Promise.all([
      Promise.all(SUPABASE_SOURCES.map(source =>
        fetchSupabaseSource(config, source, sku)
          .catch(error => ({ name: source.name, kind: source.kind, rows: [], error: error?.message || 'Gagal dibaca' })))),
      fetchBalikan(env, sku),
      fetchReject(env, sku),
      fetchSimilarSkus(config, sku),
    ]);
    const sources = [...supabaseSources, balikan, reject];
    const audit = analyzeSkuAudit({ sku, sources, similarSkus });
    let aiSummary = null, aiError = null;
    try { aiSummary = await summarizeWithGroq(env, question || `Cek SKU ${sku}`, audit); }
    catch (error) { aiError = error?.message || 'AI gagal merangkum'; }
    return json({
      success: true,
      sku,
      question,
      aiConfigured: Boolean(String(env?.GROQ_API_KEY || '').trim()),
      aiSummary,
      aiError,
      summary: deterministicSummary(audit),
      audit: { found: audit.found, totals: audit.totals, summary: audit.summary, findings: audit.findings },
      sources: sources.map(source => ({
        name: source.name, kind: source.kind, error: source.error || null,
        rows: source.rows.slice(0, 100),
        truncated: source.rows.length > 100,
      })),
    });
  } catch (error) {
    console.error('[AiAssistantAPI]', error?.message || error);
    return json({ success: false, message: 'Gagal menjalankan pemeriksaan SKU. Coba lagi.' }, 502);
  }
}

export function onRequestGet(context) { return handleAiAssistantStatus(context); }
export function onRequestPost(context) { return handleAiAssistantAsk(context); }
