import test from 'node:test';import assert from 'node:assert/strict';
import {onRequestGet} from '../functions/api/inventory-warnings.js';
import {readWarningSnapshot} from '../functions/api/_warning-snapshot.js';
import {createHandler} from '../supabase/functions/warning-snapshot/handler.js';
const env={SUPABASE_URL:'https://db.test',SUPABASE_SECRET_KEY:'sb_secret_test',PREVIEW_BYPASS_LOGIN:'true'},rows=[{id:'1',sku:'A',namaBarang:'A',severity:'High',source:'Kartu Stok',category:'NEGATIVE_STOCK',categoryLabel:'Minus',evidence:'Stock -3',issue:'Minus'},{id:'2',sku:'B',namaBarang:'B',severity:'Low',source:'RPL',category:'EMPTY_NAME',categoryLabel:'Name',issue:'Missing name',evidence:'Name empty'}];
const snapshot={rows,summary:{total:2,high:1},verification:[{source:'kartu_stok',ready:true}],checkedAt:new Date().toISOString(),partial:false};
test('website warning API reads one stored snapshot and performs no inventory scans',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);let reads=0;globalThis.fetch=async url=>{reads++;assert.match(String(url),/inventory_warning_snapshot\?/);assert.doesNotMatch(String(url),/inventory_kartu_stok|inventory_sync_status|rpc/);return Response.json([{payload:snapshot,published_at:new Date().toISOString()}]);};const response=await onRequestGet({request:new Request('https://wms.test/api/inventory-warnings?severity=High',{headers:{'x-preview-bypass-login':'true'}}),env});const data=await response.json();assert.equal(data.total,1);assert.equal(data.summary.total,2);assert.equal(data.rows[0].sku,'A');assert.equal(data.mode,'stored_snapshot');assert.equal(reads,1);});
test('failed refresh exposes previous findings as stale rather than replacing them with zero',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);globalThis.fetch=async()=>Response.json([{payload:snapshot,published_at:'2026-01-01T00:00:00Z',last_error:'Latest attempt incomplete'}]);const result=await readWarningSnapshot(env);assert.equal(result.rows.length,2);assert.equal(result.snapshotStale,true);assert.equal(result.partial,true);assert.equal(result.checkedAt,snapshot.checkedAt);});
test('missing initial snapshot is unavailable rather than a false all-clear',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);globalThis.fetch=async()=>Response.json([{payload:null}]);await assert.rejects(()=>readWarningSnapshot(env),/belum tersedia/);});
const workerEnv={SUPABASE_URL:'https://db.test',WMS_WARNING_SNAPSHOT_DATA_KEY:'sb_secret_test',WMS_WARNING_SNAPSHOT_SECRET:'private'},request=()=>new Request('https://edge.test',{method:'POST',headers:{'X-WMS-Snapshot-Secret':'private'}});
test('scheduled worker requires its private secret and never calls WhatsApp',async()=>{let calls=0;const handler=createHandler(workerEnv,{fetchFn:async()=>{calls++;throw Error('Unexpected request');}});assert.equal((await handler(new Request('https://edge.test',{method:'POST'}))).status,401);assert.equal(calls,0);});
test('worker retries incomplete reads, publishes a full result and respects an active lease',async()=>{const names=[];let loads=0;const handler=createHandler(workerEnv,{pause:async()=>{},load:async()=>({...snapshot,partial:++loads<2,unavailableSources:loads<2?['pending']:[],verification:loads<2?snapshot.verification:Array.from({length:5},()=>({ready:true}))}),fetchFn:async(url,options)=>{const name=String(url).split('/').pop();names.push(name);assert.doesNotMatch(String(url),/fonnte/);if(name==='warning_snapshot_publish'){assert.equal(JSON.parse(options.body).p_payload.partial,false);return Response.json(true);}return Response.json(true);}});const result=await handler(request());assert.equal((await result.json()).status,'published');assert.equal(loads,2);assert.deepEqual(names,['warning_snapshot_claim','warning_snapshot_publish','dispatch_warning_notifications']);const busy=createHandler(workerEnv,{load:async()=>{throw Error('Should not evaluate');},fetchFn:async()=>Response.json(false)});assert.equal((await (await busy(request())).json()).status,'busy');});
test('worker records a failure without deleting stored results',async()=>{const names=[];const handler=createHandler(workerEnv,{load:async()=>{throw Error('Read failed');},fetchFn:async url=>{names.push(String(url).split('/').pop());return Response.json(true);}});assert.equal((await handler(request())).status,503);assert.deepEqual(names,['warning_snapshot_claim','warning_snapshot_fail']);});

import {atomicWarningSource} from '../functions/api/_warning-data.js';
test('atomic database snapshot accepts a matching last-success fingerprint during a sync but rejects partial writes',()=>{const hash='a'.repeat(64),sync=[{source:'kartu_stok',status:'syncing',locked_at:'2026-10-21T01:00:00Z',last_success_at:'2026-10-21T00:00:00Z',source_version:hash}];assert.equal(atomicWarningSource(sync,[{source:'kartu_stok',content_version:hash,row_count:100}],'kartu_stok').ready,true);assert.equal(atomicWarningSource(sync,[{source:'kartu_stok',content_version:'b'.repeat(64),row_count:100}],'kartu_stok').ready,false);assert.equal(atomicWarningSource([{...sync[0],last_success_at:null}],[{source:'kartu_stok',content_version:hash,row_count:100}],'kartu_stok').ready,false);});

test('fresh checksum-proven atomic data remains notification-ready during background sync',()=>{
 const version='c'.repeat(64),source={source:'barang_keluar',status:'syncing',locked_at:new Date().toISOString(),last_success_at:new Date(Date.now()-60000).toISOString(),source_version:version},proof=[{source:'barang_keluar',content_version:version,row_count:500}];
 assert.equal(atomicWarningSource([source],proof,'barang_keluar').stale,false);
 assert.equal(atomicWarningSource([{...source,status:'error'}],proof,'barang_keluar').stale,true);
 assert.equal(atomicWarningSource([{...source,last_success_at:new Date(Date.now()-16*60000).toISOString()}],proof,'barang_keluar').stale,true);
 assert.equal(atomicWarningSource([{...source,status:'success',locked_at:null,last_success_at:new Date(Date.now()-16*60000).toISOString()}],proof,'barang_keluar').stale,true);
 assert.equal(atomicWarningSource([source],[{...proof[0],content_version:'d'.repeat(64)}],'barang_keluar').ready,false);
});

test('website and notifications read newer verified positive observations',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);const latest={...snapshot,partial:true,rows:[{...snapshot.rows[0],sku:'NEW'}]};globalThis.fetch=async()=>Response.json([{payload:snapshot,published_at:new Date(Date.now()-60000).toISOString(),last_error:'Latest attempt incomplete',observed_payload:latest,observed_at:new Date().toISOString()}]);const web=await readWarningSnapshot(env),bot=await readWarningSnapshot(env,{full:true,notifications:true});assert.equal(web.rows.length,1);assert.equal(web.rows[0].sku,'NEW');assert.equal(web.partialObservation,true);assert.equal(web.snapshotStale,false);assert.equal(bot.rows.length,1);assert.equal(bot.rows[0].sku,'NEW');assert.equal(bot.snapshotStale,false);assert.equal(bot.partial,true);});


test('fresh positive observations can notify before a complete UI baseline exists',async t=>{const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);globalThis.fetch=async()=>Response.json([{payload:null,published_at:null,observed_payload:{...snapshot,partial:true},observed_at:new Date().toISOString()}]);assert.equal((await readWarningSnapshot(env,{notifications:true})).rows.length,2);assert.equal((await readWarningSnapshot(env)).partialObservation,true);});
test('notification dispatch failure does not erase a published warning snapshot',async()=>{let calls=[];const handler=createHandler(workerEnv,{pause:async()=>{},load:async()=>({...snapshot,partial:false,unavailableSources:[],verification:Array.from({length:5},()=>({ready:true}))}),fetchFn:async url=>{const name=url.split('/').at(-1);calls.push(name);if(name==='dispatch_warning_notifications')return Response.json({}, {status:503});return Response.json(true);}});const result=await(await handler(request())).json();assert.equal(result.status,'published');assert.equal(result.notificationDispatch,'failed');assert.ok(!calls.includes('warning_snapshot_fail'));});

test('worker publishes checksum-verified data on the first read even when sync freshness marks it partial',async()=>{
 let loads=0;
 const verification=Array.from({length:5},(_,index)=>({ready:true,stale:index===0}));
 const handler=createHandler(workerEnv,{
  pause:async()=>assert.fail('Verified data should not be re-read'),
  load:async()=>{loads++;return {...snapshot,partial:true,unavailableSources:[],verification};},
  fetchFn:async(url,options)=>{
   if(String(url).endsWith('warning_snapshot_publish'))assert.equal(JSON.parse(options.body).p_payload.partial,true);
   return Response.json(true);
  }
 });
 const result=await (await handler(request())).json();
 assert.equal(result.status,'published');
 assert.equal(result.partial,true);
 assert.equal(loads,1);
});

test('a retained baseline stays visible when the later partial observation is empty, old, or unverified',async t=>{
 const original=globalThis.fetch;
 t.after(()=>globalThis.fetch=original);
 const published_at=new Date(Date.now()-60*60*1000).toISOString();
 for(const [patch,age] of [[{rows:[]},0],[{},16*60*1000],[{verification:[{source:'kartu_stok',ready:false}]},0]]){
  globalThis.fetch=async()=>Response.json([{payload:snapshot,published_at,last_error:'Incomplete',observed_payload:{...snapshot,partial:true,...patch},observed_at:new Date(Date.now()-age).toISOString()}]);
  const result=await readWarningSnapshot(env);
  assert.equal(result.partialObservation,false);
  assert.equal(result.snapshotPublishedAt,published_at);
  assert.equal(result.rows.length,2);
 }
});

test('retained results disclose which sources and checks blocked the latest publication',async t=>{
 const original=globalThis.fetch;
 t.after(()=>globalThis.fetch=original);
 const blocked={source:'barang_keluar',ready:false,lastSuccess:'2026-11-25T00:00:00Z',reason:'Checksum data berbeda dari sinkronisasi terakhir.'};
 globalThis.fetch=async()=>Response.json([{
  payload:snapshot,published_at:new Date(Date.now()-60*60*1000).toISOString(),last_error:'Incomplete',
  observed_payload:{...snapshot,rows:[],partial:true,verification:[blocked],unavailableSources:['barang_keluar','movement_impact']},
  observed_at:new Date().toISOString()
 }]);
 const result=await readWarningSnapshot(env);
 assert.equal(result.rows.length,snapshot.rows.length);
 assert.deepEqual(result.incompleteSources,[{source:blocked.source,lastSuccess:blocked.lastSuccess,reason:blocked.reason}]);
 assert.deepEqual(result.incompleteChecks,['movement_impact']);
});

test('stored snapshots show the strongest outbound warning once per SKU and transaction before filtering',async t=>{
 const original=globalThis.fetch;
 t.after(()=>globalThis.fetch=original);
 const outbound={...rows[0],severity:'Medium',source:'Barang Keluar',sourceRow:17500};
 const findings=[
  {...outbound,id:'ledger',category:'OUTBOUND_WITHOUT_INBOUND'},
  {...outbound,id:'inbound',category:'OUTBOUND_LOCATION_WITHOUT_INBOUND'},
  {...outbound,id:'location',category:'OUTBOUND_UNKNOWN_STOCK_LOCATION'},
  {...outbound,id:'other-row',sourceRow:17501,category:'OUTBOUND_LOCATION_WITHOUT_INBOUND'},
  {...outbound,id:'invalid-from',category:'INVALID_OUTBOUND_FROM'}
 ];
 globalThis.fetch=async()=>Response.json([{payload:{...snapshot,rows:findings},published_at:new Date().toISOString()}]);
 const result=await readWarningSnapshot(env,{full:true});
 assert.deepEqual(result.rows.map(row=>row.id).sort(),['invalid-from','location','other-row']);
 assert.equal(result.summary.total,3);
 assert.equal(result.summary.byCategory.OUTBOUND_WITHOUT_INBOUND,0);
 const filtered=await readWarningSnapshot(env,{category:'OUTBOUND_LOCATION_WITHOUT_INBOUND'});
 assert.deepEqual(filtered.rows.map(row=>row.id),['other-row']);
});

test('scheduled Warning refresh reads inventory once and preserves verified partial findings', async () => {
 let loads = 0;
 const partial = {...snapshot, partial:true, unavailableSources:['barang_keluar']};
 const handler = createHandler(workerEnv,{
  load:async()=>{loads++;return partial;},
  pause:async()=>assert.fail('Scheduled refresh must wait for the next cron run'),
  fetchFn:async(url,options)=>{
   if(url.endsWith('/warning_snapshot_publish')){
    assert.deepEqual(JSON.parse(options.body).p_payload,partial);
    return Response.json(false);
   }
   return Response.json(true);
  },
 });
 const response = await handler(new Request(request(),{body:JSON.stringify({scheduled:true})}));
 assert.equal((await response.json()).status,'retained');
 assert.equal(loads,1);
});

test('complete Warning remains current between scheduled scans without extending the notification window',async t=>{
 const original=globalThis.fetch;
 t.after(()=>globalThis.fetch=original);
 const record={payload:snapshot,published_at:new Date(Date.now()-31*60000).toISOString()};
 globalThis.fetch=async()=>Response.json([record]);
 assert.equal((await readWarningSnapshot(env)).snapshotStale,false);
 assert.equal((await readWarningSnapshot(env,{notifications:true})).snapshotStale,true);
 record.published_at=new Date(Date.now()-36*60000).toISOString();
 assert.equal((await readWarningSnapshot(env)).snapshotStale,true);
});
