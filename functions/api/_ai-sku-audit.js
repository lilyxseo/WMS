// Deterministic cross-sheet SKU audit for the developer-only AI assistant.
// The language model only summarizes these findings; every number and every
// suspected input error below is computed from the rows that were actually
// read, never invented.

const STOP_WORDS = new Set([
  'cek', 'check', 'cari', 'carikan', 'tolong', 'sku', 'kode', 'barang', 'item',
  'yang', 'ini', 'itu', 'di', 'ke', 'dari', 'dan', 'atau', 'mana', 'salah',
  'input', 'inputnya', 'kesalahan', 'dimana', 'di', 'mana', 'ada', 'tidak',
  'stok', 'stock', 'berapa', 'kenapa', 'mengapa', 'audit', 'periksa',
  'sheet', 'semua', 'tolong', 'please', 'untuk', 'dengan', 'nya',
]);

export function extractSkuFromQuestion(question) {
  const text = String(question || '').trim();
  if (!text) return '';
  // Explicit "sku: XXX" / "sku XXX" wins.
  const explicit = text.match(/\bsku\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9._\-/]*)/i);
  if (explicit) return explicit[1].replace(/[.,;:!?]+$/, '');
  const tokens = text.split(/\s+/).map(t => t.replace(/^[("'`]+|[)"'`,.;:!?]+$/g, '')).filter(Boolean);
  const candidates = tokens.filter(token => {
    const lower = token.toLowerCase();
    if (STOP_WORDS.has(lower)) return false;
    if (token.length < 3) return false;
    // A SKU almost always carries a digit or is shouted in upper case.
    return /\d/.test(token) || (token === token.toUpperCase() && /[A-Z]/.test(token));
  });
  if (candidates.length) return candidates.sort((a, b) => b.length - a.length)[0];
  // No plausible SKU: ask for clarification instead of searching a random word.
  return '';
}

const num = value => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(String(value).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};
const clean = value => String(value ?? '').trim();
const normSku = value => clean(value).toUpperCase();

function parseDate(value) {
  const text = clean(value);
  if (!text) return null;
  let match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (match) {
    // Source sheets mix MM/DD/YYYY; keep the same reading as the app.
    return `${match[3]}-${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}`;
  }
  return null;
}

export function analyzeSkuAudit({ sku, sources = [], similarSkus = [], today = new Date().toISOString().slice(0, 10) }) {
  const findings = [];
  const add = (severity, title, detail, source, rowNumber = null) =>
    findings.push({ severity, title, detail, source, rowNumber });

  const summary = sources.map(source => ({
    name: source.name,
    kind: source.kind,
    rows: source.rows?.length || 0,
    error: source.error || null,
    totalQty: (source.rows || []).reduce((sum, row) => sum + (num(row.qty) ?? num(row.stok_akhir) ?? 0), 0),
  }));

  const foundSources = summary.filter(s => s.rows > 0);
  if (!foundSources.length) {
    add('tinggi', 'SKU tidak ditemukan di sheet mana pun',
      `SKU "${sku}" tidak ada di ${summary.length} sumber yang dicari. Kemungkinan SKU salah ketik, belum pernah diinput, atau terdaftar dengan kode lain.`,
      '-');
  }
  for (const source of summary) {
    if (source.error) add('sedang', `Sumber ${source.name} gagal dibaca`, source.error, source.name);
  }
  if (similarSkus.length) {
    add('sedang', 'Ada SKU mirip (dugaan typo)',
      `SKU mirip yang terdaftar: ${similarSkus.slice(0, 10).join(', ')}. Periksa apakah salah satu adalah SKU yang dimaksud.`,
      '-');
  }

  const names = new Map();
  let totalIn = 0, totalOut = 0, totalStockEnd = 0, hasStock = false;

  for (const source of sources) {
    const rows = source.rows || [];
    const seen = new Map();
    for (const row of rows) {
      const rowNumber = row.rowNumber ?? row.source_row_number ?? null;
      const name = clean(row.nama_barang ?? row.namaBarang);
      if (name) {
        const key = name.toLowerCase();
        if (!names.has(key)) names.set(key, { name, sources: new Set() });
        names.get(key).sources.add(source.name);
      } else {
        add('rendah', 'Nama barang kosong', `Baris SKU ${sku} tanpa nama barang.`, source.name, rowNumber);
      }

      if (source.kind === 'stock') {
        hasStock = true;
        const end = num(row.stok_akhir);
        if (end !== null) {
          totalStockEnd += end;
          if (end < 0) add('tinggi', 'Stok akhir minus',
            `Stok akhir ${end} di lokasi ${clean(row.lokasi_bulky ?? row.lokasi) || '(tanpa lokasi)'}. Pengeluaran melebihi stok tercatat atau ada input masuk yang terlewat.`,
            source.name, rowNumber);
        }
        const awal = num(row.stok_awal), ist = num(row.internal_stock_transfer) ?? 0;
        const replenish = num(row.replenishment) ?? 0, out = num(row.pengeluaran) ?? 0;
        if (awal !== null && end !== null) {
          const expected = awal + ist + replenish - out;
          if (Math.abs(expected - end) > 0.001) {
            add('tinggi', 'Hitungan stok tidak cocok',
              `Stok awal ${awal} + transfer ${ist} + replenishment ${replenish} - pengeluaran ${out} = ${expected}, tetapi stok akhir tercatat ${end} (selisih ${end - expected}).`,
              source.name, rowNumber);
          }
        }
        const dupKey = `${normSku(row.sku)}|${clean(row.lokasi_bulky ?? row.lokasi).toUpperCase()}`;
        if (seen.has(dupKey)) {
          add('sedang', 'Baris stok duplikat di lokasi sama',
            `SKU dan lokasi yang sama muncul lagi (baris sebelumnya ${seen.get(dupKey)}). Stok bisa terhitung dobel.`,
            source.name, rowNumber);
        } else seen.set(dupKey, rowNumber);
        if (!clean(row.lokasi_bulky ?? row.lokasi)) {
          add('rendah', 'Lokasi stok kosong', 'Baris stok tanpa lokasi/rak.', source.name, rowNumber);
        }
      }

      if (['in', 'out', 'balikan', 'reject'].includes(source.kind)) {
        const qty = num(row.qty);
        if (qty === null) add('sedang', 'Qty kosong / bukan angka', `Qty tercatat "${clean(row.qty) || '(kosong)'}".`, source.name, rowNumber);
        else if (qty <= 0) add('sedang', 'Qty tidak wajar', `Qty tercatat ${qty}.`, source.name, rowNumber);
        else if (source.kind === 'in') totalIn += qty;
        else if (source.kind === 'out') totalOut += qty;

        if (source.kind !== 'balikan') {
          const date = parseDate(row.tanggal);
          if (!clean(row.tanggal)) add('rendah', 'Tanggal kosong', 'Transaksi tanpa tanggal.', source.name, rowNumber);
          else if (!date) add('sedang', 'Format tanggal tidak terbaca', `Tanggal tercatat "${clean(row.tanggal)}".`, source.name, rowNumber);
          else if (date > today) add('sedang', 'Tanggal di masa depan', `Tanggal transaksi ${date}, hari ini ${today}.`, source.name, rowNumber);
        }
        const dupKey = [clean(row.tanggal), qty, clean(row.from_location ?? row.from), clean(row.to_location ?? row.to), name.toLowerCase()].join('|');
        if (seen.has(dupKey)) {
          add('sedang', 'Transaksi tampak duplikat',
            `Tanggal, qty, asal, tujuan, dan nama sama persis dengan baris ${seen.get(dupKey)}. Periksa apakah input dobel.`,
            source.name, rowNumber);
        } else seen.set(dupKey, rowNumber);
      }

      if (source.kind === 'balikan') {
        if (!clean(row.rakTujuan ?? row.lokasi)) {
          add('rendah', 'Rak tujuan balikan kosong', 'Balikan store belum punya rak tujuan.', source.name, rowNumber);
        }
        if (!clean(row.status)) {
          add('rendah', 'Status balikan kosong', 'Balikan store tanpa status.', source.name, rowNumber);
        }
      }
    }
  }

  if (names.size > 1) {
    add('sedang', 'Nama barang tidak konsisten antar-sheet',
      [...names.values()].map(n => `"${n.name}" (${[...n.sources].join(', ')})`).join(' vs ') +
      '. Salah satu sheet kemungkinan salah input nama atau SKU tertukar.',
      '-');
  }

  const inSources = summary.filter(s => s.kind === 'in' && s.rows > 0).length;
  const outSources = summary.filter(s => s.kind === 'out' && s.rows > 0).length;
  if (outSources && !inSources) {
    add('tinggi', 'Ada barang keluar tanpa barang masuk',
      `SKU keluar total ${totalOut} tetapi tidak ada catatan barang masuk. Input masuk terlewat atau SKU masuk tercatat dengan kode lain.`, '-');
  }
  if (hasStock && (inSources || outSources)) {
    const movement = totalIn - totalOut;
    if (Math.abs(movement - totalStockEnd) > 0.001) {
      add('sedang', 'Stok akhir vs mutasi perlu dicek',
        `Total masuk ${totalIn} - keluar ${totalOut} = ${movement}, sedangkan total stok akhir di sheet stok ${totalStockEnd} (selisih ${totalStockEnd - movement}). Selisih bisa berasal dari stok awal, transfer internal, balikan, atau salah input — periksa baris yang ditandai di atas.`, '-');
    }
  }

  const order = { tinggi: 0, sedang: 1, rendah: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  return {
    sku,
    found: foundSources.length > 0,
    summary,
    totals: { totalIn, totalOut, totalStockEnd },
    findings,
  };
}

export function deterministicSummary(audit) {
  const lines = [];
  const found = audit.summary.filter(s => s.rows > 0);
  lines.push(audit.found
    ? `SKU ${audit.sku} ditemukan di ${found.length} sumber: ${found.map(s => `${s.name} (${s.rows} baris)`).join(', ')}.`
    : `SKU ${audit.sku} tidak ditemukan di sumber mana pun yang dicari.`);
  lines.push(`Total barang masuk ${audit.totals.totalIn}, keluar ${audit.totals.totalOut}, stok akhir tercatat ${audit.totals.totalStockEnd}.`);
  if (!audit.findings.length) lines.push('Tidak ada dugaan kesalahan input yang terdeteksi dari pemeriksaan otomatis.');
  else {
    lines.push(`Dugaan kesalahan input (${audit.findings.length}):`);
    for (const f of audit.findings.slice(0, 8)) {
      lines.push(`- [${f.severity}] ${f.title} — ${f.detail}${f.source !== '-' ? ` (${f.source}${f.rowNumber ? ` baris ${f.rowNumber}` : ''})` : ''}`);
    }
  }
  return lines.join('\n');
}
