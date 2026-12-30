import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {normalizeScanValue} from '../assets/js/utils/scan-value.js';
import {handleBarcodeLookupRequest} from '../functions/api/barcode-lookup.js';
const main=fs.readFileSync(new URL('../assets/js/main.js',import.meta.url),'utf8');
const env={SUPABASE_URL:'https://db.test',SUPABASE_SECRET_KEY:'sb_secret_test',PREVIEW_BYPASS_LOGIN:'true'};
const request=value=>new Request('https://wms.test/api/barcode-lookup?barcode='+encodeURIComponent(value),{headers:{'x-preview-bypass-login':'true'}});
test('scan normalization preserves complete alphanumeric SKUs, zeroes and recognized QR wrappers',()=>{
 for(const [input,output] of [['GT-682200001520-BL','GT-682200001520-BL'],[' 0000123456789\r\n','0000123456789'],[']C1GT-LRRK-B','GT-LRRK-B'],['SKU: GT-LRRK-B','GT-LRRK-B'],['https://gotoliving.app/sku/GT-LRRK-B','GT-LRRK-B'],['https://gotoliving.app/item?sku=GT-LRRK-B','GT-LRRK-B'],['{"sku":"000123"}','000123']])assert.equal(normalizeScanValue(input),output);
});
test('direct SKU lookup is exact, preserves leading zeroes and accepts canonical letter SKUs',async t=>{
 const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);const calls=[];
 globalThis.fetch=async input=>{const url=new URL(input);calls.push(url);return Response.json(url.pathname.endsWith('inventory_kartu_stok')&&url.searchParams.get('sku')==='eq.GT-682200001520-BL'?[{sku:'GT-682200001520-BL'}]:url.pathname.endsWith('inventory_rpl')&&url.searchParams.get('sku')==='eq.000123'?[{sku:'000123'}]:[]);};
 for(const sku of ['GT-682200001520-BL','000123','gt-682200001520-bl']){const response=await handleBarcodeLookupRequest({request:request(sku),env});assert.equal(response.status,200);assert.equal((await response.json()).sku,sku.toUpperCase());}
 assert.ok(calls.some(url=>url.searchParams.get('sku')==='eq.000123'));assert.ok(!calls.some(url=>url.searchParams.get('sku')==='eq.123'));
});
test('ambiguous product barcode refuses to choose an arbitrary SKU',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);globalThis.fetch=async()=>Response.json([{sku:'A'},{sku:'B'}]);const response=await handleBarcodeLookupRequest({request:request('8991234567890'),env});assert.equal(response.status,409);assert.equal((await response.json()).error,'BARCODE_AMBIGUOUS');});
test('a confirmed exact SKU remains usable when another inventory source fails',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);globalThis.fetch=async input=>{const url=new URL(input);if(url.pathname.endsWith('inventory_kartu_stok'))return Response.json([{sku:'GT-LRRK-B'}]);if(url.pathname.endsWith('inventory_rpl'))return Response.json({error:'Unavailable'},{status:503});return Response.json([]);};const response=await handleBarcodeLookupRequest({request:request('GT-LRRK-B'),env});assert.equal(response.status,200);assert.equal((await response.json()).sku,'GT-LRRK-B');});
test('shared frontend resolver uses authenticated canonical mapping and exact TRIP-only SKUs',async()=>{
 let payload={success:true,found:true,sku:'GT-LRRK-B'},requested;const context=vm.createContext({normalizeScanValue,getAuthHeaders:async()=>({Authorization:'Bearer verified'}),AbortSignal,window:{BALIKAN_ROWS:[{sku:'TRIP-ONLY'}]},nativeFetch:async(url,options)=>{requested={url,options};return Response.json(payload);}});
 vm.runInContext(main.slice(main.indexOf('function cleanScannedSku'),main.indexOf('function triggerSearchSku')),context);
 assert.equal((await context.resolveScannedSku('8991234567890')).sku,'GT-LRRK-B');assert.equal(requested.options.headers.Authorization,'Bearer verified');payload={success:true,found:false};assert.equal((await context.resolveScannedSku('TRIP-ONLY')).mapped,true);assert.equal((await context.resolveScannedSku('UNKNOWN')).mapped,false);await context.resolveScannedSku('GT-682200001520-BL');assert.ok(requested.url.endsWith('GT-682200001520-BL'));
});
test('search scan opens the mapped SKU, never the raw product barcode',async()=>{
 const visits=[],input={};const context=vm.createContext({resolveScannedSku:async()=>({scanned:'8991234567890',sku:'GT-LRRK-B',mapped:true}),normalizeScannedSku:normalizeScanValue,SCANNER_STATE:{lastSearchSku:'',lastSearchNavigationAt:0},SEARCH_SCAN_NAVIGATION_LOCK_MS:750,document:{getElementById:()=>input},navigateTo:url=>visits.push(url),currentUserIdentity:()=>({}),logActivity:async()=>{},toast(){}});
 vm.runInContext(main.slice(main.indexOf('async function handleSearchScanResult'),main.indexOf('async function openBarcodeScanner')),context);await context.handleSearchScanResult('8991234567890');assert.deepEqual(visits,['/sku/GT-LRRK-B']);assert.equal(input.value,'GT-LRRK-B');await context.handleSearchScanResult('8991234567890');assert.equal(visits.length,1);
});
test('scanner constructor receives symbologies including Code39 and broad one-dimensional framing',()=>{
 const supported={QR_CODE:0,CODE_128:1,CODE_39:2,CODE_93:3,ITF:4,EAN_13:5};const context=vm.createContext({window:{Html5QrcodeSupportedFormats:supported}});vm.runInContext(main.slice(main.indexOf('function getScannerConfig'),main.indexOf('function playScanSuccessFeedback')),context);const config=context.getScannerConfig();assert.ok(config.formatsToSupport.includes(supported.CODE_39));assert.ok(config.formatsToSupport.includes(supported.ITF));const box=config.qrbox(400,300);assert.equal(box.width,360);assert.ok(box.height<box.width);assert.match(main,/new window.Html5Qrcode\(readerId,\{formatsToSupport:config.formatsToSupport/);assert.match(main,/experimentalFeatures:\{useBarCodeDetectorIfSupported:false\}/);
});

test('Movement scanner searches the canonical SKU returned by the shared resolver',async()=>{
 let renders=0;const input={};const state={};const context=vm.createContext({resolveScannedSku:async()=>({scanned:'8991234567890',sku:'GT-LRRK-B',mapped:true}),MOVEMENT_STATE:state,document:{getElementById:()=>input},renderMovementSearchResults:()=>renders++,showToast(){},console});
 vm.runInContext(main.slice(main.indexOf('async function handleMovementScanSearchResult'),main.indexOf('function openMovementScanner')),context);await context.handleMovementScanSearchResult('8991234567890');assert.equal(state.search,'GT-LRRK-B');assert.equal(input.value,'GT-LRRK-B');assert.equal(renders,1);
});
test('Balikan scanner finds and checks only the exact resolved SKU row',async()=>{
 const checked=[],input={},row={sku:'GT-LRRK-B',rowNumber:12};const context=vm.createContext({navigator:{},resolveScannedSku:async()=>({scanned:'8991234567890',sku:'GT-LRRK-B',mapped:true}),window:{BALIKAN_ROWS:[row],setTimeout(){}},BALIKAN_STATE:{autoCheckOnScan:true},document:{querySelector:()=>input},saveBalikanSearchHistory(){},getBalikanActiveSheetName:()=> 'TRIP 7',renderBalikanTable(){},toggleBalikanCheck:async(...args)=>checked.push(args),showToast(){},toast(){},setTimeout(){},console});
 vm.runInContext(main.slice(main.indexOf('async function handleBalikanScanResult'),main.indexOf('\n',main.indexOf('async function handleBalikanScanResult'))),context);await context.handleBalikanScanResult('8991234567890');assert.equal(input.value,'GT-LRRK-B');assert.deepEqual(checked,[['TRIP 7',12,true]]);
});
function scannerHarness(Scanner,{camera=true,page='search'}={}){
 const status={textContent:'',classList:{toggle(){}}},modal={hidden:true},retry={hidden:true},readers=[];
 const host={appendChild(reader){readers.push(reader);}};
 const state={generation:0,session:null,isScannerRunning:false,isClosing:false,hasScanned:false};
 const received=[],notices=[];
 state.resultHandler=value=>received.push(value);
 const current={page};
 const document={
  getElementById(id){return ({scannerModal:modal,'barcode-reader':host,scannerStatus:status,scannerRetryBtn:retry})[id]||null;},
  createElement(){return {id:'',classList:{add(){}},querySelector(){return null;},querySelectorAll(){return [];},remove(){this.removed=true;}};},
  body:{classList:{add(){},remove(){}}}
 };
 const context=vm.createContext({window:{Html5Qrcode:Scanner},SCANNER_STATE:state,ensureScannerLibrary:async()=>{},navigator:{mediaDevices:camera?{getUserMedia(){}}:undefined},document,getActivePage:()=>current.page,getScannerConfig:()=>({formatsToSupport:[0,1]}),toast:(...args)=>notices.push(args),playScanSuccessFeedback(){},console});
 vm.runInContext(main.slice(main.indexOf('function scannerStatus'),main.indexOf('function pickQuickResult')),context);
 return {context,state,modal,received,notices,readers,status,retry,current};
}
test('closing during camera startup releases late camera without accepting old results',async()=>{
 let start,stops=0,clears=0;
 class Scanner{start(_camera,_config,callback){this.callback=callback;return new Promise(resolve=>start=resolve);}async stop(){stops++;}clear(){clears++;}}
 const h=scannerHarness(Scanner),opening=h.context.openScannerModal();
 await new Promise(resolve=>setImmediate(resolve));const instance=h.state.instance;
 await h.context.closeScannerModal();start();await opening;await instance.callback('GT-LRRK-B');
 assert.deepEqual(h.received,[]);assert.equal(h.modal.hidden,true);assert.ok(stops>=1);assert.ok(clears>=1);assert.ok(h.readers[0].removed);
});
test('unsupported autofocus does not stop a working rear camera; a match is handled once',async()=>{
 let scanner,stops=0;
 class Scanner{constructor(){scanner=this;}async start(_camera,config,callback){this.callback=callback;this.config=config;}getRunningTrackCapabilities(){throw Error('getCapabilities unsupported');}async stop(){stops++;}clear(){}}
 const h=scannerHarness(Scanner);await h.context.openScannerModal();
 assert.equal(h.modal.hidden,false);assert.equal(h.state.isScannerRunning,true);
 assert.equal(scanner.config.videoConstraints.facingMode.ideal,'environment');
 scanner.callback('000123');scanner.callback('000123');await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(h.received,['000123']);assert.equal(stops,1);assert.equal(h.modal.hidden,true);
});
test('overconstrained camera falls back to an unconstrained stream',async()=>{
 const attempts=[];
 class Scanner{async start(_camera,config){attempts.push(config);if(attempts.length===1)throw Error('OverconstrainedError');}async stop(){}clear(){}}
 const h=scannerHarness(Scanner);await h.context.openScannerModal();
 assert.equal(attempts.length,2);assert.equal(Object.keys(attempts[1].videoConstraints).length,0);
 assert.equal(h.state.isScannerRunning,true);await h.context.closeScannerModal();
});
test('permission denial is actionable, does not re-request permissions, and allows image scan',async()=>{
 let attempts=0;
 class Scanner{async start(){attempts++;throw Error('NotAllowedError: Permission denied');}async scanFile(){return 'GT-LRRK-B';}async stop(){}clear(){}}
 const h=scannerHarness(Scanner);await h.context.openScannerModal();
 assert.equal(attempts,1);assert.equal(h.modal.hidden,false);assert.equal(h.retry.hidden,false);
 assert.match(h.status.textContent,/Izin kamera ditolak/);
 await h.context.openScannerModal({name:'barcode.png'});assert.deepEqual(h.received,['GT-LRRK-B']);assert.equal(h.modal.hidden,true);
});
test('file scanning works without mediaDevices and does not start camera',async()=>{
 class Scanner{async start(){assert.fail('camera should not start');}async scanFile(){return '0000123';}async stop(){}clear(){}}
 const h=scannerHarness(Scanner,{camera:false});await h.context.openScannerModal();
 assert.match(h.status.textContent,/Kamera tidak tersedia/);assert.equal(h.modal.hidden,false);
 await h.context.openScannerModal({name:'barcode.png'});assert.deepEqual(h.received,['0000123']);
});
test('a code detected during startup is processed after startup and camera cleanup',async()=>{
 let stops=0;
 class Scanner{async start(_camera,_config,callback){callback('EARLY-SKU');}async stop(){stops++;}clear(){}}
 const h=scannerHarness(Scanner);await h.context.openScannerModal();
 assert.deepEqual(h.received,['EARLY-SKU']);assert.equal(stops,1);assert.equal(h.modal.hidden,true);
});
test('closing and reopening while a permission request is pending keeps new camera alive',async()=>{
 const pending=[],instances=[];
 class Scanner{constructor(id){this.id=id;instances.push(this);}start(_camera,_config,callback){this.callback=callback;return new Promise(resolve=>pending.push(resolve));}async stop(){this.stopped=true;}clear(){this.cleared=true;}}
 const h=scannerHarness(Scanner);const first=h.context.openScannerModal();await new Promise(resolve=>setImmediate(resolve));await h.context.closeScannerModal();
 const second=h.context.openScannerModal();await new Promise(resolve=>setImmediate(resolve));
 assert.notEqual(instances[0].id,instances[1].id);pending[1]();await second;pending[0]();await first;
 assert.equal(instances[0].stopped,true);assert.equal(instances[1].stopped,undefined);assert.equal(h.state.instance,instances[1]);assert.equal(h.modal.hidden,false);
 await h.context.closeScannerModal();
});
test('a same-page rerender does not close the Movement or Balikan scanner',()=>{
 const source=main.slice(main.indexOf('function showPage(page)'),main.indexOf('function showPage(page)')+1600);
 assert.match(source,/SCANNER_STATE.session.ownerPage!==page/);
 assert.doesNotMatch(source,/if\(page!==["']search["']\)closeScannerModal/);
});
