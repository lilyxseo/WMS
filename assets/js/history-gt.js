const columns=[['Tanggal Request','date'],['SKU Code','sku'],['Nama Barang','name'],['Qty Request','requested'],['Qty Revisi','revised'],['Lokasi Rak','location'],['Customer','customer'],['No iSeller','iseller'],['Note','note'],['Status','status']];
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pageSize=50;

export function mountHistoryGt(root,{read}){
 let rows=[],page=1,controller;
 root.innerHTML=`<header class="inventory-history-heading"><h1>History GT</h1><p>Riwayat permintaan dari tab ORDERAN GT KST.</p></header>
 <div class="inventory-history-workspace"><div class="inventory-history-controls">
 <label>Cari data <input type="search" placeholder="SKU, barang, customer, atau No iSeller…" data-gt-search></label>
 <label>Status <select data-gt-status><option value="">Semua status</option></select></label>
 <button type="button" class="btn-ghost" data-gt-refresh>Perbarui data</button>
 </div></div>
 <section class="inventory-history-results" aria-label="Data History GT">
 <header class="inventory-history-results-header"><p class="inventory-history-feedback" role="status" data-gt-feedback></p></header>
 <div data-gt-content></div></section>
 <footer class="inventory-history-pager" data-gt-pager hidden><span data-gt-count></span><button type="button" class="btn-ghost" data-gt-prev>Sebelumnya</button><button type="button" class="btn-ghost" data-gt-next>Berikutnya</button></footer>`;
 const el=key=>root.querySelector(`[data-gt-${key}]`);
 function render(){
  const terms=el('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean),status=el('status').value;
  const matches=rows.filter(row=>(!status||row.status===status)&&terms.every(term=>Object.values(row).some(value=>value.toLowerCase().includes(term))));
  page=Math.min(page,Math.max(1,Math.ceil(matches.length/pageSize)));
  const start=(page-1)*pageSize;
  el('feedback').textContent=`${matches.length.toLocaleString('id-ID')} item`;
  el('content').innerHTML=matches.length?`<div class="inventory-history-table table-wrap" tabindex="0" role="region" aria-label="Tabel History GT"><table>
  <thead><tr>${columns.map(([label])=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
  <tbody>${matches.slice(start,start+pageSize).map(row=>`<tr>${columns.map(([label,key])=>`<td data-label="${label}" data-field="${key}">${escape(row[key]||'—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="inventory-history-empty">Tidak ada data yang cocok.</div>';
  el('pager').hidden=!matches.length;
  el('count').textContent=`${start+1}–${Math.min(start+pageSize,matches.length)} dari ${matches.length}`;
  el('prev').disabled=page===1;
  el('next').disabled=start+pageSize>=matches.length;
 }
 async function refresh(){
  controller?.abort();
  const request=new AbortController();
  controller=request;
  el('refresh').disabled=true;
  el('feedback').textContent='Memuat History GT…';
  try{
   const result=await read(request.signal);
   if(request.signal.aborted)return;
   rows=result.rows;
   const select=el('status'), selected=select.value;
   const statuses=[...new Set(rows.map(row=>row.status).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'));
   select.replaceChildren(new Option('Semua status',''),...statuses.map(status=>new Option(status,status)));
   select.value=statuses.includes(selected)?selected:'';
   render();
  }catch(error){
   if(!request.signal.aborted)el('feedback').textContent=error.message||'Gagal memuat History GT.';
  }finally{
   if(!request.signal.aborted)el('refresh').disabled=false;
  }
 }
 el('search').oninput=el('status').onchange=()=>{page=1;render();};
 el('refresh').onclick=refresh;
 el('prev').onclick=()=>{page--;render();};
 el('next').onclick=()=>{page++;render();};
 void refresh();
 return {refresh,dispose(){controller?.abort();root.replaceChildren();}};
}
