import test from 'node:test';
import assert from 'node:assert/strict';
import {makeControlCenterSyncHandler} from '../functions/api/_control-center-sync-run.mjs';
const token='a'.repeat(64), statusToken='b'.repeat(64), cronToken='c'.repeat(64);
const env={CONTROL_CENTER_SYNC_TOKEN:token,CONTROL_CENTER_STATUS_TOKEN:statusToken,INVENTORY_SYNC_SECRET:cronToken};
const url='https://example.test/api/control-center-sync-run';
const request=(body,auth=token,method='POST',suffix='',type='application/json')=>new Request(url+suffix,{method,headers:{Authorization:'Bearer '+auth,'Content-Type':type},...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});
const sources=['kartu_stok','barang_masuk','barang_keluar','bulky','netsuite','rpl'];
test('rejects legacy tokens, malformed credentials and absent configuration without calling services',async()=>{
 const handler=makeControlCenterSyncHandler({kartu_stok:()=>assert.fail('called')});
 for(const auth of ['',statusToken,cronToken,'bad','d'.repeat(64)])assert.equal((await handler({request:request({source:'kartu_stok'},auth),env})).status,401);
 for(const config of [{},{...env,CONTROL_CENTER_SYNC_TOKEN:statusToken},{...env,CONTROL_CENTER_SYNC_TOKEN:cronToken}]){
   const auth=config.CONTROL_CENTER_SYNC_TOKEN||token;
   assert.equal((await handler({request:request({source:'kartu_stok'},auth),env:config})).status,401);
 }
 assert.equal((await handler({request:request({},token,'GET'),env})).status,405);
});
test('requires exactly one allowlisted source and forbids query overrides or oversized requests',async()=>{
 const handler=makeControlCenterSyncHandler({kartu_stok:()=>assert.fail('called'),constructor:()=>assert.fail('called')});
 for(const body of [null,[],{}, {source:'constructor'}, {source:'all'}, {source:'kartu_stok',forceFull:true}, '{', 'x'.repeat(513)]){
   assert.equal((await handler({request:request(body),env})).status,400);
 }
 assert.equal((await handler({request:request({source:'kartu_stok'},token,'POST','?full=1'),env})).status,400);
 assert.equal((await handler({request:request({source:'kartu_stok'},token,'POST','','text/plain'),env})).status,400);
});
test('invokes only the selected WMS service and returns allowlisted metrics',async()=>{
 const calls=[];const handler=makeControlCenterSyncHandler(Object.fromEntries(sources.map(source=>[source,(actualEnv,options)=>{calls.push(source);assert.equal(actualEnv,env);assert.deepEqual(options,{forceFull:false,automatic:false});return {success:true,inserted:2,deleted:0,durationMs:5,invalidRowDiagnostics:[{secret:'no'}],sourceVersion:'private'};}])));
 for(const source of sources){
   const r=await handler({request:request({source}),env});assert.equal(r.status,200);assert.deepEqual(await r.json(),{success:true,source,noChanges:false,inserted:2,deleted:0,durationMs:5});assert.equal(r.headers.get('cache-control'),'no-store');
 }
 assert.deepEqual(calls,sources);
});
test('returns lock conflicts and sanitized failures',async()=>{
 const handler=makeControlCenterSyncHandler({kartu_stok:()=>({success:false,skipped:true}),bulky:()=>{throw Error('private');},rpl:()=>({success:false,reason:'private'})});
 for(const [source,status,reason] of [['kartu_stok',409,'SYNC_ALREADY_RUNNING'],['bulky',502,'SYNC_FAILED'],['rpl',502,'SYNC_FAILED']]){
 const r=await handler({request:request({source}),env});assert.equal(r.status,status);assert.deepEqual(await r.json(),{success:false,source,reason});
 }
});
