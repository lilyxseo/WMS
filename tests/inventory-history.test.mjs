import test from 'node:test';
import assert from 'node:assert/strict';
import {handleInventoryHistory} from '../functions/api/inventory-history.js';

const context=query=>({
 request:new Request(`https://example.test/api/inventory-history${query}`),
 env:{SHEET_ID_2026:'A'.repeat(32)}
});
const auth={authorize:async()=>true,getToken:async()=>'mock-google-token'};
const xlsx='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

test('inventory history requires authentication and validates dates and dataset',async()=>{
 const unexpected=async()=>assert.fail('Invalid requests must not read inventory');
 assert.equal((await handleInventoryHistory(context(''),{authorize:async()=>false,getToken:unexpected})).status,401);
 for(const query of ['?date=9999-01-01','?date=2026-02-29','?date=0000-01-01','?kind=current']){
  const response=await handleInventoryHistory(context(query),{authorize:async()=>true,getToken:unexpected});
  assert.equal(response.status,400);
 }
});

test('history selects the latest revision before midnight WIB and downloads only its export',async()=>{
 let calls=0;
 const response=await handleInventoryHistory(context('?date=2026-11-25&kind=outbound&q=0012&page=3'),{
  ...auth,fetchFn:async(input,options)=>{
   const url=new URL(input);calls++;
   if(url.pathname.endsWith('/revisions')){
    if(!url.searchParams.has('pageToken'))return Response.json({nextPageToken:'next',revisions:[
     {id:'too-new',modifiedTime:'2026-11-25T17:00:00Z'},{id:'older',modifiedTime:'2026-11-25T10:00:00Z'}]});
    return Response.json({revisions:[{id:'chosen',modifiedTime:'2026-11-25T16:59:59Z'}]});
   }
   if(url.pathname.endsWith('/revisions/chosen'))return Response.json({exportLinks:{[xlsx]:'https://docs.google.com/spreadsheets/export?revision=chosen'}});
   if(url.hostname==='docs.google.com')return new Response(null,{status:302,headers:{location:'https://download.googleusercontent.com/file'}});
   assert.equal(url.hostname,'download.googleusercontent.com');
   assert.equal(options.headers,undefined);
   return new Response(new Uint8Array([1,2,3]));
  },
  readWorkbook:async(bytes,opts)=>{
   assert.equal(bytes.byteLength,3);
   assert.deepEqual(opts,{kind:'outbound',query:'0012',page:3});
   return {rows:[{sku:'0012'}],total:110,sheet:'Barang Keluar'};
  }
 });
 const data=await response.json();
 assert.equal(response.status,200);
 assert.equal(calls,5);
 assert.equal(data.revisionAt,'2026-11-25T16:59:59Z');
 assert.equal(data.rows[0].sku,'0012');
 assert.equal(data.page,3);
});

test('when an old revision cannot be exported the endpoint returns unavailable without reading current Sheets',async()=>{
 const urls=[];
 const response=await handleInventoryHistory(context('?date=2026-11-25'),{
  ...auth,fetchFn:async input=>{
   const url=new URL(input);urls.push(url.pathname);
   return Response.json(url.pathname.endsWith('/revisions')?{revisions:[{id:'old',modifiedTime:'2026-11-24T12:00:00Z'}]}:{id:'old'});
  }
 });
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.revisionUnavailable,true);
 assert.match(data.message,/ID pemrosesan ekspor/);
 assert.deepEqual(urls.map(path=>path.split('/').at(-1)),['revisions','old','download']);
});

test('temporary Drive failure is retried and the same historical revision is read',async()=>{
 let lists=0, downloads=0;
 const response=await handleInventoryHistory(context('?date=2026-11-25'),{
  ...auth,fetchFn:async input=>{
   const url=new URL(input);
   if(url.pathname.endsWith('/revisions'))return ++lists===1
    ? new Response(null,{status:429})
    : Response.json({revisions:[{id:'old',modifiedTime:'2026-11-25T14:00:00Z'}]});
   if(url.pathname.endsWith('/revisions/old'))return Response.json({exportLinks:{[xlsx]:'https://docs.google.com/export?revision=old'}});
   assert.equal(url.searchParams.get('revision'),'old');
   return ++downloads===1?new Response(null,{status:503}):new Response(new Uint8Array([1,2,3]));
  },
  readWorkbook:async()=>({rows:[{sku:'0012'}],total:1,sheet:'Kartu Stock'}),
 });
 assert.equal(response.status,200);
 assert.equal((await response.json()).rows[0].sku,'0012');
 assert.equal(lists,2);
 assert.equal(downloads,2);
});

test('HTML export is reported as an unavailable revision before attempting to parse XLSX',async()=>{
 const response=await handleInventoryHistory(context('?date=2026-11-25'),{
  ...auth,fetchFn:async input=>{
   const url=new URL(input);
   if(url.pathname.endsWith('/revisions'))return Response.json({revisions:[{id:'old',modifiedTime:'2026-11-25T14:00:00Z'}]});
   if(url.pathname.endsWith('/revisions/old'))return Response.json({exportLinks:{[xlsx]:'https://docs.google.com/export?revision=old'}});
   return new Response('<html>Sign in</html>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
  },
  readWorkbook:async()=>assert.fail('HTML is not a workbook'),
 });
 const data=await response.json();
 assert.equal(data.revisionUnavailable,true);
 assert.match(data.message,/halaman web/);
});

test('history explains a disabled Google Drive API and avoids retrying a configuration error',async()=>{
 let calls=0;
 const response=await handleInventoryHistory(context('?date=2026-12-08'),{
  ...auth,fetchFn:async()=>{
   calls++;
   return Response.json({error:{errors:[{reason:'accessNotConfigured'}]}},{status:403});
  },
 });
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.revisionUnavailable,true);
 assert.match(data.message,/Google Drive API belum aktif/);
 assert.equal(calls,1);
});

test('revision export requests XLSX for the selected revision when exportLinks is empty',async()=>{
 const {downloadInventoryRevision}=await import('../functions/api/_inventory-drive-revisions.js');
 const requests=[],delays=[];
 const result=await downloadInventoryRevision(async(input,options)=>{
  const url=new URL(input);
  requests.push(url.pathname);
  if(url.pathname.endsWith('/revisions/old'))return Response.json({id:'old'});
  if(url.pathname.endsWith('/download')){
   assert.equal(options.method,'POST');
   assert.equal(url.searchParams.get('revisionId'),'old');
   assert.equal(url.searchParams.get('mimeType'),xlsx);
   return Response.json({name:'operation-id'});
  }
  if(url.pathname.endsWith('/operations/operation-id'))return Response.json({
   done:true,response:{downloadUri:'https://drive.usercontent.google.com/export'},
  });
  if(url.pathname==='/export')return new Response(new Uint8Array([1,2,3]));
  assert.fail('Unexpected Drive request');
 },'sheet','old','token',{pause:async delay=>delays.push(delay)});
 assert.deepEqual([...new Uint8Array(result)],[1,2,3]);
 assert.deepEqual(requests,['/drive/v3/files/sheet/revisions/old','/drive/v3/files/sheet/download','/drive/v3/operations/operation-id','/export']);
 assert.deepEqual(delays,[1000]);
});

test('revision export follows a Google API 307 while preserving POST',async()=>{
 const {downloadInventoryRevision}=await import('../functions/api/_inventory-drive-revisions.js');
 const bytes=await downloadInventoryRevision(async(input,{method,redirect})=>{
  const url=new URL(input);
  if(url.pathname.endsWith('/revisions/old'))return Response.json({id:'old'});
  if(url.pathname.endsWith('/download')){
   assert.equal(method,'POST');
   assert.equal(redirect,'manual');
   assert.equal(url.searchParams.get('revisionId'),'old');
   if(url.hostname==='www.googleapis.com'){
    url.hostname='drive.googleapis.com';
    return new Response(null,{status:307,headers:{location:url.href}});
   }
   return Response.json({done:true,response:{downloadUri:'https://docs.google.com/export'}});
  }
  assert.equal(url.pathname,'/export');
  return new Response(new Uint8Array([1,2,3]));
 },'sheet','old','token');
 assert.deepEqual([...new Uint8Array(bytes)],[1,2,3]);
});
