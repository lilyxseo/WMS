import { getSecretSupabaseConfig } from './_supabase-config.js';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// Dedicated read-only service credential; never accepts app-user or cron tokens.
async function authorized(request, env) {
  const expected = env?.CONTROL_CENTER_STATUS_TOKEN;
  const match = /^Bearer ([A-Za-z0-9_-]{32,128})$/i.exec(request.headers.get('authorization') || '');
  if (typeof expected !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(expected) || !match) return false;
  const encoder = new TextEncoder();
  const [a,b] = await Promise.all([expected, match[1]].map(async token => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token)))));
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') return json({ success: false, reason: 'METHOD_NOT_ALLOWED' }, 405);
  if (!(await authorized(request, env))) return json({ success: false, reason: 'UNAUTHORIZED' }, 401);
  try {
    const { url, key } = getSecretSupabaseConfig(env);
    const response = await fetch(`${url}/rest/v1/inventory_sync_status?select=source,status,last_success_at,locked_at&order=source.asc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return json({ success: false, reason: 'UPSTREAM_ERROR' }, 502);
    const rows = await response.json();
    if (!Array.isArray(rows)) return json({ success: false, reason: 'INVALID_RESPONSE' }, 502);
    return json({ success: true, checked_at: new Date().toISOString(), sources: rows.map(({source,status,last_success_at,locked_at}) => ({
      source, status, last_success_at, locked_at,
    })) });
  } catch {
    return json({ success: false, reason: 'UPSTREAM_UNAVAILABLE' }, 502);
  }
}
