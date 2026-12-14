import test from 'node:test';
import assert from 'node:assert/strict';
import {handleHistoryGt,readHistoryGt} from '../functions/api/history-gt.js';

const row=(...values)=>({values:values.map(formattedValue=>({formattedValue}))});
const sheet={
 properties:{sheetId:1279356815},
 merges:[{startRowIndex:1,endRowIndex:3,startColumnIndex:7,endColumnIndex:8}],
 data:[{startColumn:1,rowData:[
  row('TANGGAL REQUEST','SKU CODE','NAMA BARANG','QTY\nREQUEST','QTY REVISI','LOKASI RAK','CUSTOMER','NO ISELLER','NOTE','STATUS'),
  row('8-Dec-2026','0012','Kettle','94','','D10-1','Customer A','#T1','','Close'),
  row('8-Dec-2026','GT-A','Fan','15','0','INBOUND','','#T1','Revisi',''),
  row('','','Footer'),
 ]}],
};

test('History GT preserves formatted SKUs, resolves merged customers, and omits blank SKU rows',()=>{
 const rows=readHistoryGt(sheet);
 assert.deepEqual(rows.map(({sku,customer})=>[sku,customer]),[['GT-A','Customer A'],['0012','Customer A']]);
 assert.equal(rows[0].revised,'0');
 assert.equal(rows[1].status,'Close');
});

test('History GT requires authentication and checks the configured source tab ID',async()=>{
 const context={request:new Request('https://wms.test/api/history-gt'),env:{GT_HISTORY_SPREADSHEET_ID:'A'.repeat(40)}};
 assert.equal((await handleHistoryGt(context,{authorize:async()=>false})).status,401);
 const deps={authorize:async()=>true,getToken:async()=>'mock',fetchFn:async input=>{
  const url=new URL(input);
  assert.ok(url.pathname.endsWith(context.env.GT_HISTORY_SPREADSHEET_ID));
  assert.equal(url.searchParams.get('ranges'),"'ORDERAN GT KST'!B:K");
  return Response.json({sheets:[sheet]});
 }};
 assert.equal((await (await handleHistoryGt(context,deps)).json()).rows.length,2);
 const wrong=await handleHistoryGt(context,{...deps,fetchFn:async()=>Response.json({sheets:[{...sheet,properties:{sheetId:1}}]})});
 assert.equal(wrong.status,503);
});
