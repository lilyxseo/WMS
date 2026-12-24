import { temporaryAuditFailure } from './_audit-retry.js';
import { beginOperation, finishOperation, recoverOperation } from './_operation-audit.js';
import { mutationSyncSources, requestInventoryRefresh } from './_sync-refresh.js';

// API clients parse JSON. An uncaught handler/upstream failure must become a
// JSON 503 here; rethrowing makes Cloudflare serve its HTML error page,
// which the client reports as "API returned non JSON ... HTTP 503 text/html".
function apiFailureResponse(request, error) {
  const status = [502, 503, 504].includes(error?.status) ? error.status : 503;
  const safeMethod = ['GET', 'HEAD'].includes(request.method);
  console.error('[ApiMiddleware]', request.method, new URL(request.url).pathname, error?.code || error?.name || 'Error', error?.message || '');
  return Response.json({
    success: false,
    code: typeof error?.code === 'string' ? error.code : 'API_TEMPORARILY_UNAVAILABLE',
    retryable: safeMethod,
    message: status === 503 && error?.retryable === true && error?.message
      ? error.message
      : safeMethod
        ? 'Layanan sementara tidak tersedia. Coba lagi.'
        : 'Layanan sementara tidak tersedia. Periksa status transaksi sebelum mengulang.',
  }, { status, headers: { 'Retry-After': '2', 'Cache-Control': 'private, no-store' } });
}

export async function onRequest(context) {
  let operation;
  try {
    operation = await beginOperation(context);
  } catch (error) {
    const stage = error.auditStage || 'validation';
    const messages = {
      identity: 'Verifikasi akun sedang bermasalah.',
      register: 'Pencatatan transaksi sedang bermasalah.',
      snapshot: 'Nilai sebelum perubahan belum dapat diverifikasi.',
      checkpoint: 'Rincian perubahan belum dapat dicatat.',
      validation: 'Permintaan perubahan belum dapat diverifikasi.',
    };
    return Response.json({
      success: false,
      code: 'AUDIT_PRECHECK_FAILED',
      stage,
      retryable: temporaryAuditFailure(error),
      dataNotSent: true,
      message: messages[stage] + ' Data belum diubah. ' + (temporaryAuditFailure(error) ? 'Coba simpan kembali.' : 'Periksa data atau konfigurasi pencatatan.'),
    }, { status: 503, headers: { 'Retry-After': '2' } });
  }
  context.data ||= {};
  if (operation) {
    context.data.operationAudit = operation.record;
    context.data.operationSnapshot = operation.snapshot;
  }
  let response;
  try {
    response = await context.next();
  } catch (error) {
    if (operation) await finishOperation(context.env, operation, new Response(null, { status: 500 }), {}).catch(() => {});
    if (new URL(context.request.url).pathname.startsWith('/api/')) return apiFailureResponse(context.request, error);
    throw error;
  }
  if (operation) {
    const body = await response.clone().json().catch(() => null);
    await finishOperation(context.env, operation, response, body).catch(() => console.warn('[OperationAudit] Final result not confirmed'));
    const headers = new Headers(response.headers);
    headers.set('X-WMS-Operation-ID', operation.id);
    response = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  if (!operation) await recoverOperation(context, response).catch(() => {});
  try {
    const sources = mutationSyncSources(context.request);
    if (response.ok && sources.length) {
      const result = await response.clone().json().catch(() => null);
      if (result?.success === true) {
        const task = requestInventoryRefresh(context.env, sources);
        if (context.waitUntil) context.waitUntil(task);
        else await task;
      }
    }
  } catch (_err) {
    console.warn('[InventoryRefresh] Deferred to scheduled synchronization');
  }
  return response;
}
