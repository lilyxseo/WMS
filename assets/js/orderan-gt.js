const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const number = new Intl.NumberFormat('id-ID');
const date = new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'});
const qty = value => value == null ? '—' : number.format(value);
const cell = value => escape(value || '—');
const PAGE_SIZE = 15;
const badgeColors = new Map([
  ['baru','info'],['fullfil','success'],['fulfill','success'],['fulfilled','success'],['belum','danger'],['free','success'],['top','info'],['permintaan baru','info'],['proses','info'],['packing','warning'],
  ['siap kirim','success'],['terkirim','success'],['selesai','success'],['done','success'],
  ['close','muted'],['closed','muted'],['sudah dipicking','success'],
  ['masih kurang','warning'],['belum dipicking','danger'],
  ['req ecom','danger'],['gausah req','success'],['gak usah req','success']
]);
const normalizeStatus = value => String(value ?? '').trim().toLowerCase().replace(/\s+/g,' ');
const statusColor = value => badgeColors.get(normalizeStatus(value)) || 'muted';
const statusOrder = new Map([
  ['baru',0],['fullfil',4],['fulfill',4],['fulfilled',4],['permintaan baru',0],['proses',1],['packing',2],['siap kirim',3],
  ['stok kosong',5],['terkirim',6],['selesai',6],['done',6],['close',7],['closed',7]
]);
const statusRank = status => statusOrder.get(normalizeStatus(status)) ?? 4;
const matchesStatusGroup = (order, status) => !['baru','permintaan baru'].includes(normalizeStatus(status))
  || !order.items.some(item => [item.status,item.pickingStatus].some(value => ['close','closed'].includes(normalizeStatus(value))));
function statusBadge(value) {
  if (!value) return '—';
  return `<span class="gt-badge gt-badge--${statusColor(value)}">${escape(value)}</span>`;
}

export function filterGtOrders(orders, view, search, {status='', pickingStatus=''}={}) {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return orders.flatMap(order => {
    if (view === 'active' && !order.active) return [];
    if (!matchesStatusGroup(order,status)) return [];
    const orderText = [order.orderNumber,order.date,order.customer].join(' ').toLowerCase();
    const itemTerms = terms.filter(term => !orderText.includes(term));
    const matchesStatus = item => (!status || item.status === status) && (!pickingStatus || item.pickingStatus === pickingStatus);
    if (!itemTerms.length) return order.items.some(matchesStatus) ? [order] : [];
    const items = order.items.filter(item => {
      if (!matchesStatus(item)) return false;
      const itemText = [item.sku,item.product,item.status,item.pickingStatus,item.payment].join(' ').toLowerCase();
      return itemTerms.every(term => itemText.includes(term));
    });
    return items.length ? [{...order,items}] : [];
  });
}
export function gtOrderStatusCounts(orders) {
  const counts = new Map();
  for (const order of orders) {
    const statuses = new Set(order.items.map(item=>item.status).filter(Boolean));
    for (const status of statuses) counts.set(status,(counts.get(status)??0)+Number(matchesStatusGroup(order,status)));
  }
  return [...counts].sort(([left],[right])=>statusRank(left)-statusRank(right)||left.localeCompare(right,'id'));
}
function orderMarkup(order) {
  const statuses = [...new Set(order.items.map(item => item.status).filter(Boolean))];
  const skus = [...new Set(order.items.map(item => item.sku).filter(Boolean))];
  const totalQty = field => order.items.some(item=>item[field] != null)
    ? order.items.reduce((total,item)=>total+(item[field] ?? 0),0)
    : null;
  const requested = totalQty('requested'), picked = totalQty('picked');
  const progress = requested > 0 && order.items.every(item=>item.requested != null)
    ? Math.max(0,Math.min(requested,picked ?? 0))
    : null;
  const fields = [
    ['Nama Barang','product'],['Qty Order','requested',qty],['Qty Picked','picked',qty],
    ['Status','status',statusBadge],['Payment','payment',statusBadge],['Hasil Kerja','pickingStatus',statusBadge],
    ['Stok KST','stockKst',qty],['Stok NetSuite','stockNetsuite',qty],['Remark','remark']
  ];
  return `<details class="gt-order" data-gt-order="${escape(order.key)}">
    <summary>
      <span class="gt-order-summary">
        <strong>${escape(order.customer || 'Customer belum tercatat')}</strong>
        <small>${[order.orderNumber,order.date].filter(Boolean).map(escape).join(' · ') || 'Nomor order belum tercatat'}</small>
        <small>${number.format(order.items.length)} item · ${number.format(skus.length)} SKU</small>
      </span>
      <span class="gt-order-picking">
        <small>Picking</small>
        <strong>${qty(picked)} / ${qty(requested)}</strong>
        ${progress === null ? '' : `<progress class="gt-progress" max="${requested}" value="${progress}" aria-label="Progres picking"></progress>`}
      </span>
      <span class="gt-order-status">
        ${(statuses.length ? statuses : ['Status belum diisi']).map(statusBadge).join('')}
      </span>
    </summary>
    <div class="gt-table" tabindex="0" role="region" aria-label="Item order ${escape(order.customer || 'tanpa customer')}">
      <table role="table"><thead role="rowgroup"><tr role="row">${['SKU',...fields.map(([label])=>label)].map(label=>`<th scope="col" role="columnheader">${label}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${order.items.map(item => `<tr role="row">
        <td role="cell" class="gt-sku" data-label="SKU"><a href="/sku/${encodeURIComponent(item.sku)}">${escape(item.sku)}</a></td>
        ${fields.map(([label,key,format=cell])=>`<td role="cell" data-label="${label}">${format(item[key])}</td>`).join('')}
      </tr>`).join('')}</tbody></table>
    </div>
  </details>`;
}

export function mountGtOrders(root, {read,navigate}) {
  let orders = [], view = 'active', status = '', page = 1, controller, loaded = false;
  root.innerHTML = `<header class="gt-heading">
    <div><h1 id="orderan-gt-title">Orderan GT</h1><p>Sumber PERMINTAAN GT · Pantau status order dan progres picking.</p></div>
    <button class="btn-ghost" type="button" data-gt-refresh>Perbarui data</button>
  </header>
  <div class="gt-metrics" data-gt-metrics hidden></div>
  <div class="gt-workspace">
    <div class="gt-controls" data-gt-controls hidden>
      <div class="gt-search-row">
        <label><span>Cari order</span><input type="search" data-gt-search placeholder="No. order, customer, SKU, atau produk…"></label>
        <label><span>Tampilkan</span><select data-gt-view aria-label="Tampilkan"><option value="active">Order berjalan</option><option value="all">Semua order</option></select></label>
        <label><span>Hasil Kerja</span><select data-gt-picking aria-label="Hasil Kerja"><option value="">Semua hasil kerja</option></select></label>
      </div>
      <button class="btn-ghost gt-reset" type="button" data-gt-reset hidden>Reset filter</button>
    </div>
    <section class="gt-status-summary" aria-labelledby="gt-status-title" data-gt-status-summary hidden>
      <div class="gt-status-heading">
        <h2 id="gt-status-title">Order per status</h2>
        <button type="button" class="gt-status-clear" data-gt-clear-status hidden>Hapus filter status</button>
      </div>
      <div class="gt-status-cards" data-gt-status-cards></div>
    </section>
    <div class="gt-list">
      <p class="gt-feedback" data-gt-feedback role="status"></p>
      <div class="gt-results" data-gt-results hidden>
        <h2>Daftar order</h2>
        <p data-gt-results-count role="status"></p>
      </div>
      <div class="gt-loading" data-gt-loading aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="gt-orders" data-gt-orders></div>
      <footer class="gt-pager" data-gt-pager hidden><span data-gt-count></span><button class="btn-ghost" type="button" data-gt-prev>Sebelumnya</button><button class="btn-ghost" type="button" data-gt-next>Berikutnya</button></footer>
    </div>
  </div>`;
  const el = name => root.querySelector(`[data-gt-${name}]`);
  function render() {
    const search = el('search').value;
    const pickingStatus = el('picking').value;
    el('clear-status').hidden = !status;
    for (const card of el('status-cards').children) card.setAttribute('aria-pressed',String(card.dataset.status===status));
    el('reset').hidden = !search && view === 'active' && !status && !pickingStatus;
    const matches = filterGtOrders(orders,view,search,{status,pickingStatus});
    const activeFilters = [view==='active'?'Order berjalan':'Semua order',status && `Status: ${status}`,pickingStatus && `Hasil Kerja: ${pickingStatus}`,search.trim() && `Cari: ${search.trim()}`].filter(Boolean);
    el('results').hidden = false;
    el('results-count').textContent = `${number.format(matches.length)} order · ${activeFilters.join(' · ')}`;
    page = Math.min(page, Math.max(1, Math.ceil(matches.length/PAGE_SIZE)));
    const offset = (page-1)*PAGE_SIZE;
    el('orders').innerHTML = matches.slice(offset,offset+PAGE_SIZE).map(orderMarkup).join('') || `<div class="gt-empty"><strong>${orders.length?'Tidak ada order yang cocok.':'Belum ada order di PERMINTAAN GT.'}</strong>${orders.length?'<p>Coba ubah pencarian atau filter.</p>':''}</div>`;
    el('pager').hidden = !matches.length;
    el('count').textContent = `${number.format(offset+1)}–${number.format(Math.min(offset+PAGE_SIZE,matches.length))} dari ${number.format(matches.length)} order · tanggal terbaru dulu`;
    el('prev').disabled = page===1;
    el('next').disabled = offset+PAGE_SIZE>=matches.length;
  }
  async function refresh() {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    el('refresh').disabled = true;
    el('loading').hidden = loaded;
    const expanded = new Set([...el('orders').querySelectorAll('details[open]')].map(order=>order.dataset.gtOrder));
    el('feedback').textContent = 'Memuat PERMINTAAN GT…';
    try {
      const data = await read(request.signal);
      if (request.signal.aborted) return;
      orders = data.orders;
      const picking = el('picking');
      const selected = picking.value;
      const values = [...new Set(orders.flatMap(order=>order.items.map(item=>item.pickingStatus)).filter(Boolean))];
      if (selected && !values.includes(selected)) values.push(selected);
      values.sort((left,right)=>left.localeCompare(right,'id'));
      picking.replaceChildren(new Option('Semua hasil kerja',''),...values.map(value=>new Option(value,value)));
      picking.value = selected;
      const active = orders.filter(order=>order.active);
      el('metrics').innerHTML = [[active.length,'Order berjalan'],[active.reduce((total,order)=>total+order.items.length,0),'Item pada order berjalan']].map(([value,label])=>`<div class="metric"><span class="k">${label}</span><strong class="v">${number.format(value)}</strong></div>`).join('');
      const statusCounts = gtOrderStatusCounts(orders);
      if (!statusCounts.some(([value])=>value===status)) status = '';
      el('status-summary').hidden = !statusCounts.length;
      el('status-cards').innerHTML = statusCounts.map(([status,count])=>`<button class="gt-status-card gt-badge--${statusColor(status)}" type="button" data-status="${escape(status)}" aria-pressed="false"><span class="gt-status-card-label">${escape(status)}</span><span class="gt-status-card-count"><strong>${number.format(count)}</strong> order</span><span class="gt-status-card-check" aria-hidden="true"></span></button>`).join('');
      el('metrics').hidden = el('controls').hidden = false;
      el('feedback').textContent = `Terakhir dibaca ${date.format(new Date(data.lastReadAt))} WIB`;
      loaded = true;
      render();
      for (const order of el('orders').querySelectorAll('details')) order.open = expanded.has(order.dataset.gtOrder);
    } catch (error) {
      if (!request.signal.aborted) el('feedback').textContent = (error.message || 'Gagal memuat Orderan GT.') + (loaded ? ' Data sebelumnya masih ditampilkan.' : '');
    } finally {
      if (!request.signal.aborted) {
        el('refresh').disabled = false;
        el('loading').hidden = true;
      }
    }
  }
  el('orders').onclick = event => {
    const link = event.target.closest('.gt-sku a');
    if (!link || !navigate || event.defaultPrevented || event.button !== 0
      || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  };
  el('refresh').onclick = refresh;
  el('search').oninput = () => { page=1;render(); };
  el('view').onchange = event => { view=event.target.value;page=1;render(); };
  el('picking').onchange = () => { page=1;render(); };
  el('clear-status').onclick = () => {
    const selectedCard = el('status-cards').querySelector('[aria-pressed="true"]');
    status = '';
    page=1;
    render();
    (selectedCard || el('search')).focus();
  };
  el('status-cards').onclick = event => {
    const card = event.target.closest('button[data-status]');
    if (!card) return;
    status = status === card.dataset.status ? '' : card.dataset.status;
    el('view').value = view = 'all';
    page=1;
    render();
  };
  el('reset').onclick = () => {
    view = 'active';
    el('view').value = view;
    status = '';
    for (const name of ['search','picking']) el(name).value = '';
    page=1;
    render();
    el('search').focus();
  };
  el('prev').onclick = () => {page--;render();};
  el('next').onclick = () => {page++;render();};
  void refresh();
  return {refresh,dispose(){controller?.abort();root.replaceChildren();}};
}
