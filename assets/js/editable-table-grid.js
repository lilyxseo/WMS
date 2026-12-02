const CELL='td,th';
const gridRowCells=row=>[...row.cells].filter(cell=>!cell.hasAttribute('data-grid-row-label'));
const visibleGridRows=table=>[...(table.tBodies[0]?.rows||[])].filter(row=>!row.classList.contains('table-filter-hidden'));
export const GRID_LIMIT=1000;
export function gridBounds(selection){return {top:Math.min(selection.anchor.row,selection.active.row),bottom:Math.max(selection.anchor.row,selection.active.row),left:Math.min(selection.anchor.col,selection.active.col),right:Math.max(selection.anchor.col,selection.active.col)};}
export function parseGridPaste(text){return String(text).replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n').map(row=>row.split('\t'));}
const numericHeader = /^(?:(?:total )?(?:qty|quantity|jumlah|stok|stock|saldo|count|harga|nilai)(?: |$)|internal stock transfer$|replenishment$|pengeluaran$|penerimaan$)/i;
const formatSelectionNumber = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 12});

export function gridSelectionSum(matrix, bounds, headers = []) {
 let total = 0, count = 0;
 for (let row = bounds.top; row <= bounds.bottom; row++) {
  for (let col = bounds.left; col <= bounds.right; col++) {
   const target = matrix[row]?.[col];
   if (!target) continue;
   const label = headers[col]?.trim().replace(/[\s_-]+/g, ' ') || '';
   if (!target.number && !numericHeader.test(label)) continue;
   const text = String(target.value ?? '').trim().replace(/^−/, '-');
   const rawNumber = /^[+-]?\d+(?:\.\d+)?$/;
   const localized = /^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/;
   let value;
   if ((target.number || typeof target.value === 'number') && rawNumber.test(text)) value = Number(text);
   else if (localized.test(text)) value = Number(text.replace(/\./g, '').replace(',', '.'));
   else if (rawNumber.test(text)) value = Number(text);
   if (!Number.isFinite(value)) continue;
   total += value;
   count++;
  }
 }
 return count > 1 && Number.isFinite(total) ? total : null;
}

function verticalScrollPort(element) {
 const document=element.ownerDocument;
 for(let parent=element.parentElement;parent&&parent!==document.scrollingElement;parent=parent.parentElement){
  if(/^(auto|scroll|hidden|overlay)$/.test(document.defaultView.getComputedStyle(parent).overflowY))return parent;
 }
 return document.scrollingElement;
}

export function revealGridCell(cell) {
 if(!cell)return;
 cell.focus({preventScroll:true});
 cell.scrollIntoView({block:'nearest',inline:'nearest'});

 const document=cell.ownerDocument;
 const table=cell.closest('table');
 const tableHeader=table?.tHead?.querySelector('th');
 const appHeader=cell.closest('.content')?.querySelector(':scope > .header');
 for(const header of [tableHeader,appHeader]){
  if(!header||!['sticky','fixed'].includes(document.defaultView.getComputedStyle(header).position))continue;
  const rect=header.getBoundingClientRect();
  if(rect.height<=0)continue;
  const bottom=header===tableHeader?table.tHead.getBoundingClientRect().height+rect.top:rect.bottom;
  const offset=bottom-cell.getBoundingClientRect().top;
  const port=verticalScrollPort(header);
  if(offset>0&&port)port.scrollTop-=offset;
 }
}

export function gridMove(matrix,position,key,{jump=false}={}){
 const dr=key==='ArrowUp'?-1:key==='ArrowDown'?1:0,dc=key==='ArrowLeft'?-1:key==='ArrowRight'?1:0;
 if(!dr&&!dc)return position;
 const inside=(r,c)=>r>=0&&r<matrix.length&&c>=0&&c<(matrix[r]?.length||0);
 let r=position.row,c=position.col,last={...position};
 if(jump){const filled=(r,c)=>String(matrix[r]?.[c]?.value??'').trim()!=='';let nr=r+dr,nc=c+dc;if(!inside(nr,nc))return last;const contiguous=filled(r,c)&&filled(nr,nc);while(inside(nr,nc)){if(contiguous&&!filled(nr,nc))break;if(matrix[nr][nc]?.editable||matrix[nr][nc]?.selectable)last={row:nr,col:nc};if(contiguous){if(!filled(nr,nc))break;const rr=nr+dr,cc=nc+dc;if(!inside(rr,cc)||!filled(rr,cc))break;}else if(filled(nr,nc))break;nr+=dr;nc+=dc;}return last;}
 do{r+=dr;c+=dc;if(!inside(r,c))return last;if(matrix[r][c]?.editable||matrix[r][c]?.selectable)return {row:r,col:c};}while(inside(r,c));return last;
}
export function planGridPaste(matrix,start,block){
 if(!block.length||block.length* Math.max(...block.map(row=>row.length))>GRID_LIMIT)throw Error('Maksimal 1000 sel per perubahan.');
 const patches=[];block.forEach((row,dr)=>row.forEach((value,dc)=>{const target=matrix[start.row+dr]?.[start.col+dc];if(!target)throw Error('Rentang melewati data pada halaman ini.');if(!target.editable)throw Error('Rentang berisi kolom yang tidak dapat diedit.');patches.push({target,value});}));return patches;
}
export function mountEditableTables({root,describe,save,canEdit,notify=()=>{},confirm,owner=()=>'',actionScope=()=>null,immediateDraft=()=>false,applyDraft=()=>{},autoSave=()=>false}){
 if(!root)return {dispose(){}};
 const states=new Map(),listeners=[],pendingNodes=new Set();let selection=null,editor=null,frame=0,dragging=false;
 const listen=(node,type,fn,options)=>{node.addEventListener(type,fn,options);listeners.push(()=>node.removeEventListener(type,fn,options));};
 const stateFor=scope=>{if(!states.has(scope))states.set(scope,{scope,pending:new Map(),undo:[],redo:[],busy:false,message:'',owner:owner()});return states.get(scope);};
 const descriptor=cell=>{const d=describe(cell);return d?{...d,value:String(d.value??''),editable:d.editable!==false,cell}:null;};
 function matrix(table){return visibleGridRows(table).map(row=>gridRowCells(row).map(cell=>{const d=descriptor(cell),state=d?stateFor(d.scope):null,pending=d&&state.pending.get(d.key);return d?{...d,value:pending?.value??d.value}:{cell,value:cell.textContent||'',editable:false};}));}
 function find(cell){const table=cell?.closest('table');if(!table||table.closest('#stockEntryApp,#rejectEntryApp')||!root.contains(table))return null;const rows=visibleGridRows(table),row=rows.indexOf(cell.parentElement),col=(cell.parentElement?gridRowCells(cell.parentElement):[]).indexOf(cell);if(row<0||col<0)return null;return {table,row,col};}
 function currentState(table){for(const cell of table.querySelectorAll('tbody td')){const d=descriptor(cell);if(d)return stateFor(d.scope);}return null;}
 function writeView(cell,value){const input=cell.querySelector('input:not([data-grid-editor]),textarea:not([data-grid-editor])');if(input){if(input.value!==value)input.value=value;let display=cell.querySelector('.sheet-cell-value');if(!display){display=document.createElement('span');display.className='sheet-cell-value';cell.append(display);}input.dataset.gridNative='1';input.hidden=true;input.tabIndex=-1;input.setAttribute('aria-hidden','true');const text=value||'—';if(display.textContent!==text)display.textContent=text;display.classList.toggle('is-empty',value==='');}else if(cell.textContent!==value)cell.textContent=value;}
 const summary=document.createElement('div');
 summary.className='sheet-grid-selection-summary';
 summary.setAttribute('role','status');
 summary.hidden=true;
 root.append(summary);
 let summaryTable=null;
 function clearSelectionSummary(){summary.hidden=true;summaryTable=null;}
 function showSelectionSummary(table, rows, bounds, toolbar){
  const header=table.tHead?.rows[0];
  const labels=header?gridRowCells(header).map(cell=>cell.textContent):[];
  const total=gridSelectionSum(rows,bounds,labels);
  summaryTable=table;
  summary.hidden=total===null;
  if(total===null)return;
  const host=toolbar?.isConnected?toolbar:root;
  if(summary.parentElement!==host){
   host.insertBefore(summary,host===toolbar?toolbar.querySelector('.sheet-grid-help'):null);
  }
  const text=`Jumlah: ${formatSelectionNumber.format(total)}`;
  if(summary.textContent!==text)summary.textContent=text;
 }
 function paint(table){if(!table?.isConnected)return;const m=matrix(table),state=currentState(table);if(!state)return;
  const bounds=selection?.table===table?gridBounds(selection):null;
  for(let r=0;r<m.length;r++)for(let c=0;c<m[r].length;c++){const target=m[r][c],cell=target.cell;if(target.editable||target.selectable){cell.tabIndex=0;cell.setAttribute('aria-readonly',String(!target.editable));cell.classList.add('sheet-cell');const pending=state.pending.get(target.key);if(pending){pending.cell=cell;if(target.rowRef)pending.rowRef=target.rowRef;}cell.classList.toggle('sheet-cell-dirty',!!pending&&!immediateDraft(state.scope));if(editor?.cell!==cell&&(pending||cell.querySelector('input:not([data-grid-editor]),textarea:not([data-grid-editor])')))writeView(cell,pending?.value??target.value);}
   const selected=bounds&&r>=bounds.top&&r<=bounds.bottom&&c>=bounds.left&&c<=bounds.right;cell.classList.toggle('sheet-cell-selected',selected);cell.setAttribute('aria-selected',String(!!selected));cell.classList.toggle('sheet-cell-active',selection?.table===table&&selection.active.row===r&&selection.active.col===c);
  }
  if(bounds)showSelectionSummary(table,m,bounds,state.toolbar);
  const toolbar=state.toolbar;if(toolbar?.isConnected){const editingChanged=editor?.state===state&&editor.input.value!==(state.pending.get(editor.target.key)?.value??editor.target.value),changed=state.pending.size||editingChanged;toolbar.querySelector('[data-grid-status]').textContent=state.message||(state.pending.size?`${state.pending.size} sel belum disimpan`:'Arrow: berpindah • Enter/F2: edit');const button=toolbar.querySelector('[data-grid-save]');button.textContent=state.busy?'Menyimpan…':`${state.scope.endsWith('-session')||state.scope==='pdf-draft'?'Terapkan':'Simpan'}${state.pending.size?' '+state.pending.size+' perubahan':''}`;button.disabled=state.busy||!changed;toolbar.querySelector('[data-grid-cancel]').disabled=state.busy||!changed;toolbar.classList.toggle('has-changes',!!changed);toolbar.setAttribute('aria-busy',String(state.busy));}
 }
 function paintScope(state){if(state.table?.isConnected)paint(state.table);}
 function select(table,position,extend=false){if(editor)finishEditor();const old=selection?.table;const previous=extend&&selection?.table===table?selection:null,m=matrix(table);selection=previous?.mode==='row'?{table,mode:'row',cursor:position,anchor:{row:previous.anchor.row,col:0},active:{row:position.row,col:Math.max(0,...m.map(row=>row.length-1))}}:previous?.mode==='column'?{table,mode:'column',cursor:position,anchor:{row:0,col:previous.anchor.col},active:{row:m.length-1,col:position.col}}:{table,anchor:previous?previous.anchor:position,active:position};if(old&&old!==table)paint(old);paint(table);const cell=matrix(table)[position.row]?.[position.col]?.cell;revealGridCell(cell);}
 function queueAutoSave(state){if(!autoSave(state.scope))return;clearTimeout(state.autoSaveTimer);state.autoSaveTimer=setTimeout(()=>{state.autoSaveTimer=null;if(editor?.state===state||state.busy||!state.pending.size)return;void commit(state);},350);}
 function record(state,patches){if(state.busy)throw Error('Tunggu penyimpanan selesai.');if(state.owner!==owner())throw Error('Sesi berubah. Muat ulang halaman.');if(patches.length>GRID_LIMIT)throw Error('Maksimal 1000 sel per perubahan.');for(const {target,value} of patches){if(!target.editable)throw Error('Kolom tidak dapat diedit.');target.validate?.(String(value));}
  if(immediateDraft(state.scope)){state.draftInvalid=false;const changes=patches.filter(({target,value})=>String(value)!==String(describe(target.cell)?.value??''));if(!changes.length)return;const before=changes.map(({target})=>({target,value:String(describe(target.cell)?.value??'')}));applyDraft(state.scope,changes);state.undo.push(before);if(state.undo.length>100)state.undo.shift();state.redo=[];paintScope(state);return;}
  const before=new Map(state.pending);for(const {target,value} of patches){const old=state.pending.get(target.key),base=old?.before??String(describe(target.cell)?.value??'');if(String(value)===base)state.pending.delete(target.key);else state.pending.set(target.key,{...target,before:base,value:String(value)});}
  if(state.pending.size>GRID_LIMIT){state.pending=before;throw Error('Maksimal 1000 perubahan yang belum disimpan.');}
  if(state.pending.size===before.size&&[...state.pending].every(([key,patch])=>before.get(key)?.value===patch.value))return;
  state.undo.push(before);if(state.undo.length>100)state.undo.shift();state.redo=[];state.message='';paintScope(state);queueAutoSave(state);
 }
 function finishEditor(cancel=false){if(!editor)return true;const edit=editor;editor=null;edit.input.remove();edit.cell.classList.remove('sheet-cell-editing');if(!cancel){try{record(edit.state,[{target:edit.target,value:edit.input.value}]);}catch(error){if(immediateDraft(edit.state.scope))edit.state.draftInvalid=true;notify(error.message,'error');paintScope(edit.state);return false;}}paintScope(edit.state);queueAutoSave(edit.state);return true;}
 function startEditor(cell,initial){const info=find(cell),target=descriptor(cell);if(!info||!target?.editable||!canEdit())return;const state=stateFor(target.scope);if(state.busy)return;if(editor?.cell===cell)return;finishEditor();const input=document.createElement('input');input.dataset.gridEditor='1';input.className='sheet-cell-editor';input.value=initial??state.pending.get(target.key)?.value??target.value;cell.classList.add('sheet-cell-editing');cell.append(input);editor={cell,input,target,state};input.focus();if(initial===undefined)input.select();input.addEventListener('input',()=>{if(state.toolbar?.isConnected){state.toolbar.querySelector('[data-grid-save]').disabled=false;state.toolbar.querySelector('[data-grid-cancel]').disabled=false;state.toolbar.querySelector('[data-grid-status]').textContent='Sel sedang diedit. Enter untuk selesai.';}});input.addEventListener('blur',()=>finishEditor());}
 function selectedTargets(){if(!selection)return [];const m=matrix(selection.table),b=gridBounds(selection),targets=[];for(let r=b.top;r<=b.bottom;r++)for(let c=b.left;c<=b.right;c++)if(m[r]?.[c]?.editable)targets.push(m[r][c]);return targets;}
 async function commit(state){if(!finishEditor()||immediateDraft(state.scope))return;if(state.busy||!state.pending.size)return;if(state.owner!==owner()){notify('Sesi berubah. Muat ulang halaman.','error');return;}if(!canEdit()){notify('Akses edit tidak tersedia.','error');return;}clearTimeout(state.autoSaveTimer);state.autoSaveTimer=null;state.busy=true;state.message='Menyimpan perubahan…';paintScope(state);const acknowledged=[];
  try{await save(state.scope,[...state.pending.values()],patch=>{acknowledged.push(patch);state.pending.delete(patch.key);if(patch.cell?.isConnected)writeView(patch.cell,String(describe(patch.cell)?.value??patch.value));});state.message=state.scope.endsWith('-session')?'Diterapkan ke sesi. Gunakan Konfirmasi & Kirim untuk menyimpan transaksi.':state.scope==='pdf-draft'?'Diterapkan ke preview. Data belum diimpor.':'Perubahan berhasil disimpan.';state.undo=[];state.redo=[];if(!state.toolbar?.isConnected)notify(state.message,'success');}
  catch(error){state.message=`${error.message} ${acknowledged.length?acknowledged.length+' perubahan sudah tersimpan. ':''}Periksa data sebelum mencoba lagi.`;notify(state.message,'error');if(acknowledged.length){state.undo=[];state.redo=[];}}
  finally{state.busy=false;paintScope(state);}
 }
 function discard(state){if(state.busy)return;finishEditor(true);clearTimeout(state.autoSaveTimer);state.autoSaveTimer=null;for(const patch of state.pending.values())if(patch.cell?.isConnected)writeView(patch.cell,String(describe(patch.cell)?.value??patch.before));state.pending.clear();state.undo=[];state.redo=[];state.message='Perubahan dibatalkan.';paintScope(state);}
 function decorate(table){if(!canEdit())return;if(!table?.tBodies[0]||table.closest('#stockEntryApp,#rejectEntryApp'))return;const state=currentState(table);if(!state)return;state.table=table;table.classList.add('sheet-editable-table');
  if(immediateDraft(state.scope)||table.closest('#page-balikan-store')){state.toolbar?.remove();state.toolbar=null;paint(table);return;}
  if(!state.toolbar?.isConnected){const bar=document.createElement('div');bar.className='sheet-grid-toolbar';bar.innerHTML='<span data-grid-status role="status" aria-live="polite"></span><details class="sheet-grid-help"><summary>Shortcut</summary><p>Arrow / Tab: pindah sel<br>Shift + Arrow: pilih rentang<br>Shift + Spasi: pilih baris<br>Ctrl + Spasi: pilih kolom<br>Ctrl + Arrow: lompat data<br>Ctrl + C / X / V: salin / potong / tempel<br>Ctrl + D / R: isi bawah / kanan<br>Delete: kosongkan pilihan<br>Ctrl + Z / Y: undo / redo draf<br>Enter atau F2: edit • Escape: batal</p></details><button type="button" class="btn-ghost" data-grid-cancel>Batalkan</button><button type="button" class="btn-primary" data-grid-save>Simpan</button>';
   const wrapper=table.closest('.table-wrap,.table-wrap-full,.balikan-table-wrapper,.table-scroll,.cc-table-wrap,.archive-table-wrap')||table;wrapper.before(bar);state.toolbar=bar;bar.querySelector('[data-grid-save]').onclick=()=>commit(state);bar.querySelector('[data-grid-cancel]').onclick=()=>confirm?confirm({title:'Batalkan perubahan?',message:'Perubahan sel yang belum disimpan akan dibatalkan.',confirmText:'Batalkan perubahan',cancelText:'Kembali',onConfirm:()=>discard(state)}):discard(state);
  }paint(table);
 }

 listen(root,'pointerdown',event=>{const header=event.target.closest('[data-grid-select-column],[data-grid-select-row]');if(!header||event.button!==0||!canEdit())return;const table=header.closest('table'),m=matrix(table);if(!m.length||!currentState(table))return;event.preventDefault();event.stopImmediatePropagation();finishEditor();const isRow=header.hasAttribute('data-grid-select-row'),r=isRow?visibleGridRows(table).indexOf(header.closest('tr')):0,c=isRow?0:[...table.tHead.rows[0].cells].indexOf(header.closest('th'))-1;if(r<0||c<0)return;const previous=event.shiftKey&&selection?.table===table&&selection.mode===(isRow?'row':'column')?selection:null;select(table,{row:r,col:c},event.shiftKey);selection={table,mode:isRow?'row':'column',cursor:{row:r,col:c},anchor:{row:isRow?(previous?.anchor.row??r):0,col:isRow?0:(previous?.anchor.col??c)},active:{row:isRow?r:m.length-1,col:isRow?m[r].length-1:c}};paint(table);},true);
 // Read-only tables use the same selection shortcuts without intercepting their actions.
 let readSelection=null;
 function readPaint(){
  root.querySelectorAll('.sheet-read-selected').forEach(cell=>{cell.classList.remove('sheet-read-selected');cell.removeAttribute('aria-selected');});
  if(!readSelection)return;
  const {table,...range}=readSelection,bounds=gridBounds(range);
  const rows=visibleGridRows(table).map(row=>gridRowCells(row).map(cell=>({value:cell.textContent,cell})));
  for(let row=bounds.top;row<=bounds.bottom;row++)for(let col=bounds.left;col<=bounds.right;col++){
   const cell=rows[row]?.[col]?.cell;
   cell?.classList.add('sheet-read-selected');
   cell?.setAttribute('aria-selected','true');
  }
  showSelectionSummary(table,rows,bounds);
 }
 function scan(node){if(node.nodeType!==1)return;const tables=new Set([node.closest?.('table'),...node.querySelectorAll?.('table')||[]]);for(const table of tables){if(!table||table.closest('#stockEntryApp,#rejectEntryApp'))continue;decorate(table);if(!table.classList.contains('sheet-editable-table'))for(const cell of table.querySelectorAll('tbody td'))if(!cell.hasAttribute('tabindex'))cell.tabIndex=0;}if(readSelection&&!readSelection.table.isConnected){readSelection=null;readPaint();}}
 listen(root,'click',event=>{const cell=event.target.closest('td'),info=cell&&find(cell);if(!info||info.table.classList.contains('sheet-editable-table')||event.target.closest('button,a,input,select,textarea,[contenteditable="true"]'))return;readSelection={table:info.table,anchor:{row:info.row,col:info.col},active:{row:info.row,col:info.col}};readPaint();cell.focus({preventScroll:true});});
 listen(root,'keydown',event=>{const cell=event.target.closest('td'),info=cell&&find(cell),mod=event.ctrlKey||event.metaKey;if(!info||info.table.classList.contains('sheet-editable-table')||event.isComposing||event.altKey||event.target.closest('input,textarea,select,button,a,[contenteditable="true"]'))return;if(event.key.startsWith('Arrow')&&readSelection?.table===info.table){event.preventDefault();event.stopImmediatePropagation();const m=visibleGridRows(info.table).map(row=>gridRowCells(row).map(cell=>({cell,value:cell.textContent,editable:true}))),position=gridMove(m,readSelection.cursor||{row:info.row,col:info.col},event.key,{jump:mod}),previous=readSelection;readSelection=event.shiftKey&&previous.mode==='row'?{table:info.table,mode:'row',cursor:position,anchor:{row:previous.anchor.row,col:0},active:{row:position.row,col:Math.max(0,...m.map(row=>row.length-1))}}:event.shiftKey&&previous.mode==='column'?{table:info.table,mode:'column',cursor:position,anchor:{row:0,col:previous.anchor.col},active:{row:m.length-1,col:position.col}}:{table:info.table,cursor:position,anchor:event.shiftKey?previous.anchor:position,active:position};readPaint();revealGridCell(m[position.row]?.[position.col]?.cell);return;}if((event.code!=='Space'&&event.key!==' ')||(!event.shiftKey&&!mod))return;event.preventDefault();event.stopImmediatePropagation();const rows=visibleGridRows(info.table),b=readSelection?.table===info.table?gridBounds(readSelection):{top:info.row,bottom:info.row,left:info.col,right:info.col};readSelection={table:info.table,mode:event.shiftKey&&mod?'all':mod?'column':'row',cursor:{row:info.row,col:info.col},anchor:{row:mod?0:b.top,col:event.shiftKey?0:b.left},active:{row:mod?rows.length-1:b.bottom,col:event.shiftKey?Math.max(0,...rows.map(row=>gridRowCells(row).length-1)):b.right}};readPaint();},true);
 listen(root,'copy',event=>{if(!readSelection||!readSelection.table.contains(event.target)||event.target.closest('input,textarea,[contenteditable="true"]'))return;const b=gridBounds(readSelection);event.preventDefault();event.clipboardData.setData('text/plain',visibleGridRows(readSelection.table).slice(b.top,b.bottom+1).map(row=>gridRowCells(row).slice(b.left,b.right+1).map(cell=>(cell.textContent||'').replace(/[\t\r\n]/g,' ')).join('\t')).join('\n'));},true);
 listen(root,'pointerdown',event=>{if(event.button!==0||event.target.closest('.sheet-grid-toolbar,[data-grid-editor],[data-grid-action]'))return;const cell=event.target.closest(CELL),d=cell&&descriptor(cell),info=cell&&find(cell);if(!d||!info||!canEdit())return;event.preventDefault();event.stopImmediatePropagation();select(info.table,{row:info.row,col:info.col},event.shiftKey);dragging=true;},true);
 listen(root,'pointerover',event=>{if(!dragging||!selection||!(event.buttons&1))return;const cell=event.target.closest(CELL),info=cell&&find(cell);if(info?.table===selection.table)select(info.table,{row:info.row,col:info.col},true);},true);
 listen(document,'pointerup',()=>dragging=false);
 listen(root,'click',event=>{const cell=event.target.closest(CELL);if(cell&&descriptor(cell)&&canEdit()&&!event.target.closest('[data-grid-editor],[data-grid-action]')){event.preventDefault();event.stopImmediatePropagation();const info=find(cell);if(info&&selection?.table!==info.table)select(info.table,{row:info.row,col:info.col});}},true);
 listen(root,'dblclick',event=>{const cell=event.target.closest(CELL);if(cell&&descriptor(cell)&&canEdit()){event.preventDefault();event.stopImmediatePropagation();startEditor(cell);}},true);
 listen(root,'keydown',event=>{
  if(event.target.closest('[data-grid-action]'))return;const inEditor=event.target.matches('[data-grid-editor]'),cell=event.target.closest(CELL),info=cell&&find(cell);if(!info||!descriptor(cell)||!canEdit()||event.isComposing)return;
  const state=currentState(info.table),mod=event.ctrlKey||event.metaKey,key=event.key.toLowerCase();if(state.busy){event.preventDefault();event.stopImmediatePropagation();return;}
  const spaceShortcut=!inEditor&&!event.altKey&&(event.code==='Space'||event.key===' ')&&(event.shiftKey||mod);
  if(spaceShortcut){event.preventDefault();event.stopImmediatePropagation();const m=matrix(info.table),b=selection?.table===info.table?gridBounds(selection):{top:info.row,bottom:info.row,left:info.col,right:info.col};selection={table:info.table,mode:event.shiftKey&&mod?'all':mod?'column':'row',cursor:{row:info.row,col:info.col},anchor:{row:mod?0:b.top,col:event.shiftKey?0:b.left},active:{row:mod?m.length-1:b.bottom,col:event.shiftKey?Math.max(0,...m.map(row=>row.length-1)):b.right}};paint(info.table);return;}
  if(inEditor&&!mod&&!['Enter','Tab','Escape','ArrowUp','ArrowDown'].includes(event.key)){const selecting=event.shiftKey&&event.key.startsWith('Arrow'),atEdge=['ArrowLeft','ArrowRight'].includes(event.key)&&(event.target.selectionStart===0&&event.target.selectionEnd===event.target.value.length||event.key==='ArrowLeft'&&event.target.selectionStart===0||event.key==='ArrowRight'&&event.target.selectionEnd===event.target.value.length);if(!selecting&&!atEdge){event.stopPropagation();return;}}
  if(inEditor&&mod&&!['s','z','y','d','r','enter','arrowup','arrowdown','arrowleft','arrowright','home','end'].includes(key)){event.stopPropagation();return;}
  if(event.altKey)return;
  if(!selection||selection.table!==info.table)selection={table:info.table,anchor:{row:info.row,col:info.col},active:{row:info.row,col:info.col}};
  const handled=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab','Enter','F2','Escape','Backspace','Delete','Home','End'].includes(event.key)||(mod&&['a','d','r','z','y','s'].includes(key))||(!mod&&event.key.length===1);
  if(!handled)return;event.preventDefault();event.stopImmediatePropagation();
  try{
   if(mod&&event.key==='Enter'&&editor){const value=editor.input.value;finishEditor(true);record(state,selectedTargets().map(target=>({target,value})));return;}
   if(['Home','End'].includes(event.key)){finishEditor();const m=matrix(info.table),r=mod?(event.key==='Home'?0:m.length-1):selection.active.row,candidates=m[r].map((target,col)=>({target,col})).filter(({target})=>target.editable);if(candidates.length)select(info.table,{row:r,col:event.key==='Home'?candidates[0].col:candidates.at(-1).col},event.shiftKey);return;}
   if(event.key==='Escape'){finishEditor(true);select(info.table,{row:info.row,col:info.col});return;}
   if(mod&&key==='s'){void commit(state);return;}
   if(mod&&['z','y'].includes(key)){if(!finishEditor())return;const redo=key==='y'||event.shiftKey,from=redo?state.redo:state.undo,to=redo?state.undo:state.redo;if(from.length){if(immediateDraft(state.scope)){const patches=from.at(-1),inverse=patches.map(({target})=>({target,value:String(target.rowRef?.[target.field]??'')}));applyDraft(state.scope,patches);state.draftInvalid=false;from.pop();to.push(inverse);paint(info.table);return;}const old=state.pending;to.push(new Map(old));state.pending=from.pop();for(const patch of old.values())if(!state.pending.has(patch.key)&&patch.cell.isConnected)writeView(patch.cell,String(describe(patch.cell)?.value??patch.before));state.message='';paint(info.table);queueAutoSave(state);}return;}
   if(mod&&key==='a'){const m=matrix(info.table);selection={table:info.table,anchor:{row:0,col:0},active:{row:m.length-1,col:Math.max(0,...m.map(row=>row.length-1))}};paint(info.table);return;}
   if(mod&&['d','r'].includes(key)){finishEditor();const m=matrix(info.table),b=gridBounds(selection),patches=[];for(let r=b.top;r<=b.bottom;r++)for(let c=b.left;c<=b.right;c++){const target=m[r]?.[c];if(!target?.editable)continue;const sr=key==='d'?(b.top===b.bottom?r-1:b.top):r,sc=key==='r'?(b.left===b.right?c-1:b.left):c;if(sr<0||sc<0||(key==='d'&&b.top!==b.bottom&&r===b.top)||(key==='r'&&b.left!==b.right&&c===b.left))continue;const source=m[sr]?.[sc];if(source)patches.push({target,value:source.value});}record(state,patches);return;}
   if(['Backspace','Delete'].includes(event.key)){record(state,selectedTargets().map(target=>({target,value:''})));return;}
   if(event.key==='F2'||(event.key==='Enter'&&!inEditor&&descriptor(cell)?.editable)){startEditor(cell);return;}
   if(['Tab','Enter'].includes(event.key)){finishEditor();const m=matrix(info.table);let dest=gridMove(m,selection.active,event.key==='Enter'?(event.shiftKey?'ArrowUp':'ArrowDown'):(event.shiftKey?'ArrowLeft':'ArrowRight'));if(event.key==='Tab'&&dest.row===selection.active.row&&dest.col===selection.active.col){const r=dest.row+(event.shiftKey?-1:1);if(m[r]){const candidates=m[r].map((t,c)=>({t,c})).filter(({t})=>t.editable);if(candidates.length)dest={row:r,col:event.shiftKey?candidates.at(-1).c:candidates[0].c};}}select(info.table,dest);return;}
   if(event.key.startsWith('Arrow')){finishEditor();select(info.table,gridMove(matrix(info.table),selection.cursor||selection.active,event.key,{jump:mod}),event.shiftKey);return;}
   if(!mod&&event.key.length===1)startEditor(cell,event.key);
  }catch(error){notify(error.message,'error');}
 },true);
 const copySelection=(event,cut=false)=>{if(editor||!selection||!selection.table.contains(event.target))return;const m=matrix(selection.table),b=gridBounds(selection),text=m.slice(b.top,b.bottom+1).map(row=>row.slice(b.left,b.right+1).map(t=>t.value.replace(/[\t\r\n]/g,' ')).join('\t')).join('\n');event.preventDefault();event.clipboardData.setData('text/plain',text);if(cut&&canEdit())try{record(currentState(selection.table),selectedTargets().map(target=>({target,value:''})));}catch(error){notify(error.message,'error');}};
 listen(root,'copy',event=>copySelection(event),true);listen(root,'cut',event=>copySelection(event,true),true);
 listen(root,'paste',event=>{const cell=event.target.closest(CELL),info=cell&&find(cell);if(!info||!descriptor(cell)||!canEdit())return;const text=event.clipboardData.getData('text/plain');if(editor&&!/[\t\r\n]/.test(text))return;event.preventDefault();event.stopImmediatePropagation();finishEditor();try{const block=parseGridPaste(text),bounds=selection?.table===info.table?gridBounds(selection):null,start={row:bounds?.top??info.row,col:bounds?.left??info.col};const patches=planGridPaste(matrix(info.table),start,block);record(currentState(info.table),patches);selection={table:info.table,anchor:start,active:start};select(info.table,{row:start.row+block.length-1,col:start.col+Math.max(...block.map(row=>row.length))-1},true);}catch(error){notify(error.message,'error');}},true);
 listen(root,'click',event=>{const scope=actionScope(event.target);if(!scope)return;const state=states.get(scope);if(immediateDraft(scope)){if(!finishEditor()||state?.draftInvalid){event.preventDefault();event.stopImmediatePropagation();notify('Perbaiki nilai sel sebelum mengirim transaksi.','warning');}return;}if(state?.pending.size||state?.busy||(editor?.state===state)){event.preventDefault();event.stopImmediatePropagation();notify('Simpan atau terapkan perubahan sel terlebih dahulu.','warning');}},true);
 listen(window,'beforeunload',event=>{finishEditor();if([...states.values()].some(state=>state.pending.size)){event.preventDefault();event.returnValue='';}});
 const observer=new MutationObserver(records=>{if(summaryTable&&(!summaryTable.isConnected||!summaryTable.querySelector('.sheet-cell-selected,.sheet-read-selected')))clearSelectionSummary();for(const record of records)if(record.addedNodes.length)pendingNodes.add(record.target);if(frame||!pendingNodes.size)return;frame=requestAnimationFrame(()=>{frame=0;const nodes=[...pendingNodes],tables=new Set();pendingNodes.clear();for(const node of nodes){if(node.nodeType!==1||!node.isConnected)continue;const parent=node.closest?.('table');if(parent)tables.add(parent);for(const table of node.querySelectorAll?.('table')||[])tables.add(table);}tables.forEach(scan);});});observer.observe(root,{childList:true,subtree:true});scan(root);
 listen(document,'pointerdown',event=>{if(summaryTable&&!summaryTable.contains(event.target)&&!summary.closest('.sheet-grid-toolbar')?.contains(event.target))clearSelectionSummary();},true);
 listen(window,'popstate',clearSelectionSummary);
 listen(root,'table:filter-view-change',event=>{clearSelectionSummary();selection=null;readSelection=null;event.target.querySelectorAll('.sheet-cell-selected,.sheet-cell-active,.sheet-read-selected').forEach(cell=>{cell.classList.remove('sheet-cell-selected','sheet-cell-active','sheet-read-selected');cell.removeAttribute('aria-selected');});});
 const reset=()=>{finishEditor(true);clearSelectionSummary();selection=null;readSelection=null;readPaint();states.forEach(state=>{discard(state);state.toolbar?.remove();});states.clear();root.querySelectorAll('.sheet-cell-selected,.sheet-cell-active,.sheet-cell-dirty').forEach(cell=>{cell.classList.remove('sheet-cell-selected','sheet-cell-active','sheet-cell-dirty');cell.removeAttribute('aria-selected');});};
 return {reset,isEditing:()=>!!editor,hasChanges:scope=>[...states.values()].some(state=>(!scope||state.scope===scope)&&(state.pending.size||state.busy||(editor?.state===state&&editor.input.value!==(state.pending.get(editor.target.key)?.value??editor.target.value)))),dispose(){observer.disconnect();cancelAnimationFrame(frame);finishEditor(true);listeners.forEach(fn=>fn());summary.remove();states.forEach(state=>{clearTimeout(state.autoSaveTimer);state.toolbar?.remove();});states.clear();}};
}
