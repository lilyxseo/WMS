import { getRequestRole } from './_authz.js';
import { getSecretSupabaseConfig } from './_supabase-config.js';

const SOURCES = Object.freeze({
  barangMasukVersion: 'inventory_barang_masuk',
  barangKeluarVersion: 'inventory_barang_keluar',
  kartuStokVersion: 'inventory_kartu_stok',
  rplVersion: 'inventory_rpl',
  bulkyVersion: 'inventory_bulky',
  netsuiteVersion: 'netsuite',
});

// Every open tab polls this endpoint each minute during work hours. Serving a
// short-lived in-isolate cache keeps that polling from stacking extra RPC
// calls onto Supabase exactly when it is busiest, and a slightly stale copy
// is still correct enough to decide whether a refresh is needed.
const CACHE_TTL_MS = 20 * 1000;
const STALE_IF_ERROR_MS = 5 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 6000;
let cachedVersions = null;

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', ...extraHeaders },
  });
}

async function fetchVersions(config) {
  const headers = { apikey: config.key, Authorization: `Bearer ${config.key}` };
  const response = await fetch(`${config.url}/rest/v1/rpc/inventory_client_versions`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  let versions = await response.json().catch(() => null);
  let usedFallback = false;
  if (!response.ok && versions?.code === 'PGRST202') {
    usedFallback = true;
    const fallback = await fetch(`${config.url}/rest/v1/inventory_sync_status?select=source,source_version`, {
      headers,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const rows = await fallback.json().catch(() => null);
    if (!fallback.ok || !Array.isArray(rows)) throw new Error('Version metadata unavailable');
    const names = {
      barangMasukVersion: 'barang_masuk',
      barangKeluarVersion: 'barang_keluar',
      kartuStokVersion: 'kartu_stok',
      rplVersion: 'rpl',
      bulkyVersion: 'bulky',
      netsuiteVersion: 'netsuite',
    };
    versions = {
      ...Object.fromEntries(Object.entries(names).map(([key, source]) => [key, rows.find(row => row.source === source)?.source_version || 'unsynced'])),
      updatedAt: new Date().toISOString(),
    };
  }
  if (!response.ok && !usedFallback) throw new Error('Inventory versions unavailable');
  if (!versions || Array.isArray(versions) || Object.keys(SOURCES).some(key => typeof versions[key] !== 'string')) {
    throw new Error('Inventory versions unavailable');
  }
  return versions;
}

export async function handleInventoryVersionRequest({ request, env }) {
  try {
    if (!(await getRequestRole(request, env))) return json({ success: false, message: 'Sesi tidak valid' }, 401);
    const config = getSecretSupabaseConfig(env);
    const now = Date.now();
    if (cachedVersions?.url === config.url && now - cachedVersions.at < CACHE_TTL_MS) {
      return json(cachedVersions.versions, 200, { 'X-WMS-Version-Cache': 'hit' });
    }
    try {
      const versions = await fetchVersions(config);
      cachedVersions = { url: config.url, at: now, versions };
      return json(versions);
    } catch (error) {
      if (cachedVersions?.url === config.url && now - cachedVersions.at < STALE_IF_ERROR_MS) {
        console.warn('[InventoryVersion] Serving stale versions:', error?.message || error);
        return json(cachedVersions.versions, 200, { 'X-WMS-Version-Cache': 'stale' });
      }
      throw error;
    }
  } catch (error) {
    console.error('[InventoryVersion]', error?.message || error);
    if (error?.retryable === true) {
      return json({ success: false, code: error.code || 'AUTH_UPSTREAM_UNAVAILABLE', retryable: true, message: error.message }, 503, { 'Retry-After': '2' });
    }
    return json({ success: false, code: 'INVENTORY_VERSION_UNAVAILABLE', retryable: true, message: 'Gagal memuat versi inventory.' }, 502, { 'Retry-After': '2' });
  }
}

export function onRequestGet(context) {
  return handleInventoryVersionRequest(context);
}
