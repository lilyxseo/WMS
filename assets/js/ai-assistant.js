// Developer-only AI assistant panel. The menu stays hidden until the server
// confirms a verified Developer profile via /api/ai-assistant; the endpoint
// itself re-checks on every request, so hiding here is only presentation.
import { getAuthHeaders } from './supabase.js?v=__APP_VERSION__';
const fmtDate=value=>{const m=String(value||'').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m)return value;const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return Number.isNaN(d.getTime())?value:new Intl.DateTimeFormat('id-ID',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'}).format(d);};

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

let verified = false;
let aiConfigured = false;
let checking = false;

async function api(path, init = {}) {
  const headers = await getAuthHeaders().catch(() => ({}));
  if (!headers.Authorization) return { status: 401, data: null };
  const res = await fetch(path, {
    ...init,
    headers: { ...headers, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

function renderPanel() {
  const root = document.getElementById('aiAssistantApp');
  if (!root || root.dataset.rendered) return;
  root.dataset.rendered = '1';
  root.innerHTML = `
    <div class="ai-head">
      <div>
        <p class="workspace-eyebrow">DEVELOPER ONLY</p>
        <h3 class="page-title">Asisten AI WMS</h3>
        <p class="ai-sub">Cari SKU di semua sheet yang ditentukan — Kartu Stok, RPL, BULKY, Barang Masuk, Barang Keluar, Balikan Store, Barang Reject — lalu tunjukkan di mana dugaan kesalahan inputnya. AI hanya membaca, tidak mengubah data.</p>
      </div>
      <span class="ai-badge ${aiConfigured ? 'is-on' : 'is-off'}">${aiConfigured ? 'AI aktif' : 'AI belum terkonfigurasi'}</span>
    </div>
    ${aiConfigured ? '' : `<div class="ai-notice">Pencarian SKU dan deteksi salah input tetap jalan. Ringkasan bahasa natural butuh <code>GROQ_API_KEY</code> di environment Cloudflare Pages (project <b>wms</b> → Settings → Environment variables), lalu redeploy.</div>`}
    <form id="aiAskForm" class="ai-form">
      <label class="sr-only" for="aiQuestion">Pertanyaan untuk Asisten AI</label>
      <textarea id="aiQuestion" rows="2" maxlength="500" placeholder="Contoh: Cek SKU ABC-123, salah inputnya di mana?"></textarea>
      <button type="submit" class="btn-primary ai-submit">Periksa SKU</button>
    </form>
    <div class="ai-chips">
      <button type="button" data-ai-example="Cek SKU ini, salah inputnya di mana? SKU: ">Cek salah input SKU…</button>
      <button type="button" data-ai-example="Kenapa stok SKU ini minus? SKU: ">Kenapa stok minus…</button>
      <button type="button" data-ai-example="SKU ini ada di sheet mana saja? SKU: ">SKU ada di sheet mana…</button>
    </div>
    <div id="aiResult" class="ai-result" aria-live="polite"></div>`;

  const form = root.querySelector('#aiAskForm');
  const input = root.querySelector('#aiQuestion');
  const result = root.querySelector('#aiResult');
  root.querySelectorAll('[data-ai-example]').forEach(chip => {
    chip.addEventListener('click', () => { input.value = chip.dataset.aiExample; input.focus(); });
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) { input.focus(); return; }
    const button = form.querySelector('.ai-submit');
    button.disabled = true;
    button.textContent = 'Memeriksa semua sheet…';
    result.innerHTML = '<div class="ai-loading">Mencari SKU di semua sheet dan memeriksa dugaan salah input…</div>';
    try {
      const { status, data } = await api('/api/ai-assistant', {
        method: 'POST', body: JSON.stringify({ question }),
      });
      if (status !== 200 || !data?.success) {
        result.innerHTML = `<div class="ai-error">${esc(data?.message || 'Pemeriksaan gagal. Coba lagi.')}</div>`;
        return;
      }
      result.innerHTML = renderResult(data);
    } catch {
      result.innerHTML = '<div class="ai-error">Koneksi bermasalah. Coba lagi.</div>';
    } finally {
      button.disabled = false;
      button.textContent = 'Periksa SKU';
    }
  });
}

function renderResult(data) {
  const findings = data.audit?.findings || [];
  const sources = data.sources || [];
  const findingHtml = findings.length
    ? findings.map(f => `
      <li class="ai-finding sev-${esc(f.severity)}">
        <strong>${esc(f.title)}</strong>
        <span>${esc(f.detail)}</span>
        ${f.source && f.source !== '-' ? `<small>${esc(f.source)}${f.rowNumber ? ` · baris ${esc(f.rowNumber)}` : ''}</small>` : ''}
      </li>`).join('')
    : '<li class="ai-finding sev-ok"><strong>Tidak ada dugaan salah input</strong><span>Pemeriksaan otomatis tidak menemukan ketidakcocokan untuk SKU ini.</span></li>';
  const sourceHtml = sources.map(source => `
    <details class="ai-source" ${source.rows.length ? 'open' : ''}>
      <summary>${esc(source.name)} — ${source.rows.length} baris${source.truncated ? ' (ditampilkan 100 pertama)' : ''}${source.error ? ` · gagal: ${esc(source.error)}` : ''}</summary>
      ${source.rows.length ? `<div class="ai-table-wrap"><table class="ai-table"><tbody>${source.rows.slice(0, 20).map(row => `
        <tr><td>${esc(row.sheet || source.name)}${row.rowNumber ? ` #${esc(row.rowNumber)}` : ''}</td>
        <td>${esc(fmtDate(row.tanggal) || row.lokasi_bulky || row.lokasi || row.rakTujuan || '')}</td>
        <td>${esc(row.nama_barang || row.namaBarang || '')}</td>
        <td class="ai-num">${esc(row.qty ?? row.stok_akhir ?? '')}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </details>`).join('');
  return `
    <section class="ai-card">
      <h4>SKU ${esc(data.sku)}</h4>
      ${data.aiSummary ? `<div class="ai-summary">${esc(data.aiSummary).replace(/\n/g, '<br>')}</div>` : ''}
      ${!data.aiSummary ? `<div class="ai-summary">${esc(data.summary).replace(/\n/g, '<br>')}</div>` : ''}
      ${data.aiError ? `<p class="ai-note">Ringkasan AI gagal (${esc(data.aiError)}); hasil pemeriksaan di bawah tetap dari data nyata.</p>` : ''}
      <h5>Dugaan kesalahan input (${findings.length})</h5>
      <ul class="ai-findings">${findingHtml}</ul>
      <h5>Temuan per sheet</h5>
      ${sourceHtml}
    </section>`;
}

async function checkDeveloperAccess() {
  if (verified || checking) return;
  checking = true;
  try {
    const { status, data } = await api('/api/ai-assistant');
    if (status === 200 && data?.developer) {
      verified = true;
      aiConfigured = data.aiConfigured === true;
      window.__aiAssistantDeveloper = true;
      const menu = document.querySelector('[data-page="ai-assistant"]');
      if (menu) menu.hidden = false;
      renderPanel();
    }
  } catch { /* stay hidden */ } finally { checking = false; }
}

checkDeveloperAccess();
setInterval(checkDeveloperAccess, 5000);
window.addEventListener('focus', checkDeveloperAccess);
