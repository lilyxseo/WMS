import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../assets/js/main.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../assets/css/pages.css',import.meta.url),'utf8');
const shortcuts=source.slice(source.indexOf('function isKeyboardTypingTarget'),source.indexOf('\nfunction resetBalikanSearch()'));
const globalShortcut=source.slice(source.indexOf('function handleSearchShortcuts(e)'),source.indexOf('\nfunction openSearchModal'));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const row={sku:'00123',sheetName:'TRIP 2',rowNumber:8,checked:'FALSE'};
class Element {
 constructor(tag='div',options={}){Object.assign(this,{tag,type:'',value:'',disabled:false,editing:false,focusVisible:false},options);}
 matches(selector){return selector==='input'?this.tag==='input':selector===':focus-visible'?this.focusVisible:false;}
 closest(selector){
  if(selector.startsWith('#balikanEntryApp'))return this.blocked?this:null;
  if(selector.startsWith('input, textarea'))return ['input','textarea'].includes(this.tag)||this.editing?this:null;
  if(selector==='select')return this.tag==='select'?this:null;
  if(selector.startsWith('button, a'))return ['button','a'].includes(this.tag)?this:null;
  if(selector.startsWith('input, button'))return ['input','button','a','select'].includes(this.tag)?this:null;
  if(selector.startsWith('#balikanTable tr'))return this.row||null;
  return null;
 }
}
function harness(rows=[{...row}],save=async()=>{}){
 const search=new Element('input',{type:'search',value:'00123'}),button={style:{}},listeners=new Map(),calls=[],notices=[],locations=[],dialogState={open:false},current={page:'balikan-store'};
 let resets=0,focuses=0,selects=0,globalSearches=0,scannerCloses=0;
 const data={rows},state={shortcutCheckPending:false},locationButtons=['A01-1','B02-2'].map(location=>({dataset:{sheetName:'TRIP 2',rowNumber:'8',location}}));
 const document={
  activeElement:search,
  getElementById:()=>button,
  querySelector:()=>search,
  querySelectorAll:selector=>selector.startsWith('[role="dialog"]')?(dialogState.open?[{getClientRects:()=>[{}]}]:[]):locationButtons,
  addEventListener(type,handler,capture){listeners.set(type,{handler,capture});},
  removeEventListener(type,handler,capture){assert.equal(listeners.get(type)?.handler,handler);assert.equal(listeners.get(type)?.capture,capture);listeners.delete(type);}
 };
 search.focus=()=>{focuses++;document.activeElement=search;};search.select=()=>{selects++;};
 const ctx=vm.createContext({document,Element,Event:class{constructor(type){this.type=type;}},window:{currentTripSheet:'TRIP 2',balikanSearchKeyword:'00123',toggleBalikanCheck:(...args)=>{calls.push(args);return save(...args);}},balikanSearchInput:search,BALIKAN_STATE:state,PAGE_DATA_LOADS:new Map(),authRequestGeneration:1,getActivePage:()=>current.page,getPermissions:()=>({canUpdate:true}),getBalikanVisibleRows:()=>({rows:data.rows}),isCheckedValue:value=>value==='TRUE',getBalikanActiveSheetName:r=>r.sheetName,getBalikanLocationCardRow:rows=>rows.length===1?rows[0]:null,getBalikanSkuLocationOptions:()=>locationButtons.map(b=>({rawLocation:b.dataset.location})),normalizeBalikanLocation:v=>v||'',handleBalikanLocationSelect:b=>locations.push(b),resetBalikanSearch(){resets++;search.value='';ctx.window.balikanSearchKeyword='';search.focus();},toast:(...args)=>notices.push(args),showToast:(...args)=>notices.push(args),SCANNER_STATE:{session:null},closeScannerModal(){scannerCloses++;},searchModalOpen:false,openSearchModal(){globalSearches++;},closeSearchModal(){}});
 vm.runInContext(shortcuts+'\n'+globalShortcut,ctx);
 const event=(key,target=new Element(),overrides={})=>({key,target,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.stopped=true;},...overrides});
 const dispatch=async(key,target,options={})=>{const e=event(key,target,options);document.activeElement=e.target;ctx.handleBalikanShortcutKeydown(e);await tick();return e;};
 return {ctx,search,button,document,listeners,calls,notices,locations,locationButtons,state,data,current,dialogState,event,dispatch,resets:()=>resets,focuses:()=>focuses,selects:()=>selects,globalSearches:()=>globalSearches,scannerCloses:()=>scannerCloses};
}
test('one capture-phase shortcut listener is installed only on Balikan route and removed on exit',()=>{
 assert.match(source,/function showPage\(page\)\{syncBalikanShortcutListeners\(page==="balikan-store"\)/);
 assert.match(source,/function showLoginView\(\)\{\nsyncBalikanShortcutListeners\(false\)/);
 const h=harness();h.ctx.syncBalikanShortcutListeners(true);h.ctx.syncBalikanShortcutListeners(true);
 assert.equal(h.listeners.size,1);assert.equal(h.listeners.get('keydown').capture,true);
 h.ctx.syncBalikanShortcutListeners(false);assert.equal(h.listeners.size,0);
 h.ctx.syncBalikanShortcutListeners(true);assert.equal(h.listeners.size,1);
});
test('slash focuses search after a table click, checklist, toggle, button or select',async()=>{
 const h=harness();
 for(const target of [new Element(),new Element('input',{type:'checkbox'}),new Element('input',{type:'radio'}),new Element('button'),new Element('select')]){
  const e=await h.dispatch('/',target);assert.equal(e.defaultPrevented,true);assert.equal(e.stopped,true);assert.equal(h.document.activeElement,h.search);
 }
 assert.equal(h.selects(),5);
});
test('slash remains a literal while typing search and never interrupts inline text editors',async()=>{
 const h=harness();
 for(const target of [h.search,new Element('input',{type:'text'}),new Element('textarea'),new Element('div',{editing:true})]){
  const e=await h.dispatch('/',target);assert.equal(e.defaultPrevented,undefined);
 }
 h.search.value='';assert.equal((await h.dispatch('/',h.search)).defaultPrevented,true);
});
test('Ctrl/Cmd+K consumes propagation and never opens the global search while on Balikan',async()=>{
 const h=harness();
 for(const flags of [{ctrlKey:true},{metaKey:true}]){
  const e=await h.dispatch('k',new Element('input',{type:'checkbox'}),flags);assert.equal(e.stopped,true);
  h.ctx.handleSearchShortcuts(e);assert.equal(h.globalSearches(),0);
 }
 h.ctx.handleSearchShortcuts(h.event('k',new Element('input',{type:'text'}),{ctrlKey:true}));assert.equal(h.globalSearches(),0);
 h.current.page='dashboard';h.ctx.handleSearchShortcuts(h.event('k',new Element(),{ctrlKey:true}));assert.equal(h.globalSearches(),1);
});
test('Enter and Alt backquote check a single result from search, checkbox, clicked button or table',async()=>{
 for(const [key,options] of [['Enter',{}],['`',{altKey:true,code:'Backquote'}]]){
  for(const target of [new Element(),new Element('input',{type:'checkbox'}),new Element('button')]){
   const h=harness();const e=await h.dispatch(key,target,options);
   assert.equal(e.defaultPrevented,true);assert.deepEqual(h.calls,[['TRIP 2',8,true]]);assert.equal(h.resets(),1);
  }
  const h=harness();await h.dispatch(key,h.search,options);assert.deepEqual(h.calls,[['TRIP 2',8,true]]);
 }
});
test('native keyboard activation and inline editor shortcuts are preserved',async()=>{
 const h=harness();
 for(const target of [new Element('input',{type:'text'}),new Element('textarea'),new Element('div',{editing:true}),new Element('button',{blocked:true}),new Element('select'),new Element('button',{focusVisible:true})]){
  const e=await h.dispatch('Enter',target);assert.equal(e.defaultPrevented,undefined);
 }
 for(const flags of [{repeat:true},{isComposing:true},{keyCode:229},{shiftKey:true},{ctrlKey:true},{metaKey:true}]){
  const e=await h.dispatch('Enter',new Element(),flags);assert.equal(e.defaultPrevented,undefined);
 }
 assert.equal(h.calls.length,0);
});
test('modal blocks background shortcuts; Escape still closes scanner through the global handler',async()=>{
 const h=harness();h.dialogState.open=true;h.ctx.SCANNER_STATE.session={};
 for(const [key,flags] of [['Enter',{}],['/',{}],['Escape',{}],['2',{altKey:true,code:'Digit2'}]]){
  const e=await h.dispatch(key,new Element(),flags);assert.equal(e.defaultPrevented,undefined);
  if(key==='Escape')h.ctx.handleSearchShortcuts(e);
 }
 assert.equal(h.calls.length,0);assert.equal(h.locations.length,0);assert.equal(h.resets(),0);assert.equal(h.scannerCloses(),1);
});
test('single-result button hides duplicate rows and rejects checked/read-only/loading results',()=>{
 const h=harness();h.ctx.syncBalikanSingleCheckShortcut([row]);assert.equal(h.button.hidden,false);assert.equal(h.button.disabled,false);
 h.ctx.syncBalikanSingleCheckShortcut([row,{...row,sheetName:'TRIP 3'}]);assert.equal(h.button.hidden,true);
 h.ctx.syncBalikanSingleCheckShortcut([{...row,checked:'TRUE'}]);assert.equal(h.button.disabled,true);
 h.ctx.getPermissions=()=>({canUpdate:false});h.ctx.syncBalikanSingleCheckShortcut([row]);assert.equal(h.button.hidden,true);
 h.ctx.getPermissions=()=>({canUpdate:true});h.ctx.PAGE_DATA_LOADS.set('balikan-store',{loading:true});h.ctx.syncBalikanSingleCheckShortcut([row]);assert.equal(h.button.disabled,true);
});
test('quick check serializes duplicates, rejects multiple results and retains search on failed save',async()=>{
 let reject;const h=harness([{...row}],()=>new Promise((_,r)=>{reject=r;}));
 const pending=h.ctx.autoCheckSingleBalikanResult();await h.ctx.autoCheckSingleBalikanResult();
 assert.equal(h.calls.length,1);assert.equal(h.button.disabled,true);assert.match(h.notices[0][0],/sedang disimpan/);
 reject(Error('offline'));await pending;assert.equal(h.resets(),0);assert.equal(h.button.disabled,false);
 h.data.rows=[row,{...row,sheetName:'TRIP 3'}];await h.ctx.autoCheckSingleBalikanResult();assert.equal(h.calls.length,1);
 h.data.rows=[row];h.ctx.getPermissions=()=>({canUpdate:false});await h.ctx.autoCheckSingleBalikanResult();assert.equal(h.calls.length,1);
});
test('late check response does not erase a newly typed SKU or switch focus after leaving page/sheet',async()=>{
 for(const mutate of [h=>{h.search.value='00234';h.ctx.window.balikanSearchKeyword='00234';},h=>{h.current.page='dashboard';},h=>{h.ctx.window.currentTripSheet='TRIP 3';},h=>{h.document.activeElement=new Element('textarea');}]){
  let done;const h=harness([{...row}],()=>new Promise(r=>done=r));const pending=h.ctx.autoCheckSingleBalikanResult();
  mutate(h);done();await pending;assert.equal(h.resets(),0);assert.equal(h.state.shortcutCheckPending,false);
 }
});
test('Alt digits work after checklist or click but reject stale, disabled, composing and editor targets',async()=>{
 const h=harness();
 for(const target of [h.search,new Element('input',{type:'checkbox'}),new Element('button'),new Element('select')]){
  const e=await h.dispatch('2',target,{altKey:true,code:'Digit2'});assert.equal(e.defaultPrevented,true);assert.equal(h.locations.at(-1),h.locationButtons[1]);
 }
 const count=h.locations.length;
 for(const options of [{repeat:true},{isComposing:true},{ctrlKey:true},{keyCode:229}]){
  await h.dispatch('2',new Element(),{altKey:true,code:'Digit2',...options});
 }
 await h.dispatch('2',new Element('textarea'),{altKey:true,code:'Digit2'});
 h.locationButtons[1].disabled=true;await h.dispatch('2',new Element(),{altKey:true,code:'Digit2'});
 h.locationButtons[1].disabled=false;h.data.rows=[{...row,rowNumber:9}];await h.dispatch('2',new Element(),{altKey:true,code:'Digit2'});
 assert.equal(h.locations.length,count);
});
test('Escape resets search from checkbox without hijacking edits and Space toggles only a focused row',async()=>{
 const h=harness();const checkbox=new Element('input',{type:'checkbox',checked:false,dispatchEvent:e=>assert.equal(e.type,'change')});
 await h.dispatch('Escape',checkbox);assert.equal(h.resets(),1);
 await h.dispatch('Escape',new Element('textarea'));assert.equal(h.resets(),1);
 const tr=new Element('tr');tr.querySelector=()=>checkbox;tr.row=tr;checkbox.row=tr;
 const e=await h.dispatch(' ',tr);assert.equal(e.defaultPrevented,true);assert.equal(checkbox.checked,true);
 const native=await h.dispatch(' ',checkbox);assert.equal(native.defaultPrevented,undefined);assert.equal(checkbox.checked,true);
});
test('search exposes shortcut help and keyboard focus styling',()=>{
 assert.match(html,/id="balikanShortcutHint"[^>]*><kbd>\//);
 assert.match(html,/aria-describedby="balikanShortcutHint"/);
 assert.match(css,/balikan-table tbody tr:focus/);
 assert.match(source,/tr\.tabIndex=0/);
});
