import test from 'node:test';
import assert from 'node:assert/strict';
import {readGtOrders,handleGtOrders} from '../functions/api/orderan-gt.js';
import {filterGtOrders,gtOrderStatusCounts} from '../assets/js/orderan-gt.js';

const row = (...values) => ({values:values.map(value=>typeof value==='number'
  ? {formattedValue:String(value),effectiveValue:{numberValue:value}}
  : {formattedValue:value})});
const makeSheet = (...rows) => ({
  properties:{sheetId:1863892024,title:'PERMINTAAN GT'},
  data:[{rowData:[
    row('','Cari No_Order:','','','Semua data ditampilkan'),
    row('Tanggal','No_Order','Nama_Customer','SKU','Nama_Barang','Qty_Order','Qty_Picked','Status','Payment','Hasil Kerja','Stok KST','Stok NS','Remark'),
    ...rows,
  ]}],
});
const sheet = makeSheet(
  row('2-Dec-2026','SO100','Customer A','0012','Produk A',6,2,'BARU','BELUM','',0,3,'Cek stok'),
  row('1-Dec-2026','SO101','Customer A','GT-03','Produk C',1,1,'FULLFIL','FREE','TERKIRIM'),
  row('2-Dec-2026','SO100','Customer A','GT-02','Produk B',5,5,'FULLFIL','DONE','PACKING'),
  row('3-Dec-2026','SO102','Customer B','','Produk D',9,'','BARU'),
  row('30-Nov-2026','SO098','Customer A','GT-04','Produk E',1,'','BARU'),
);

test('PERMINTAAN GT uses the second-row headers, groups by No_Order and sorts newest dates first',()=>{
  const orders=readGtOrders(sheet);
  assert.deepEqual(orders.map(order=>[order.orderNumber,order.date,order.active]),[
    ['SO100','2-Dec-2026',true],['SO101','1-Dec-2026',false],['SO098','30-Nov-2026',true],
  ]);
  assert.deepEqual(orders[0].items.map(item=>item.sku),['0012','GT-02']);
  assert.equal(orders[0].items[0].stockKst,0);
  assert.equal(orders[0].items[0].stockNetsuite,3);
  assert.equal(orders[0].items[0].remark,'Cek stok');
  assert.equal(orders[2].items[0].picked,null);
  assert.deepEqual(filterGtOrders(orders,'active','so100 customer a gt-02').map(order=>order.orderNumber),['SO100']);
  assert.equal(filterGtOrders(orders,'active','',{status:'FULLFIL',pickingStatus:'PACKING'}).length,1);
  assert.equal(filterGtOrders(orders,'active','',{status:'BARU',pickingStatus:'PACKING'}).length,0);
});

test('GT endpoint requires a session and resolves and verifies the target tab across known spreadsheets',async()=>{
  const context={request:new Request('https://wms.example/api/orderan-gt'),env:{GT_ORDER_SPREADSHEET_ID:'A'.repeat(35),SHEET_ID_2026:'B'.repeat(35)}};
  const getToken=async()=>{throw Error('Unexpected token call');};
  assert.equal((await handleGtOrders(context,{authorize:async()=>false,getToken})).status,401);
  const response=await handleGtOrders(context,{authorize:async()=>true,getToken:async()=>'mock',fetchFn:async (input,options)=>{
    const url=new URL(input);
    assert.equal(url.hostname,'sheets.googleapis.com');
    assert.equal(options.method,undefined);
    if(url.pathname.endsWith(context.env.GT_ORDER_SPREADSHEET_ID))return new Response(null,{status:404});
    assert.equal(url.pathname,`/v4/spreadsheets/${context.env.SHEET_ID_2026}`);
    const ranges=url.searchParams.get('ranges');
    const target={properties:{...sheet.properties,title:'PERMINTAAN GT  '}};
    if(!ranges)return Response.json({sheets:[target]});
    assert.equal(ranges,"'PERMINTAAN GT  '!A:Z");
    return Response.json({sheets:[{...sheet,...target}]});
  }});
  assert.equal(response.status,200);
  const payload=await response.json();
  assert.deepEqual(payload.source,{sheetId:1863892024,title:'PERMINTAAN GT'});
  assert.equal(payload.orders[0].items[0].sku,'0012');
  const wrong=await handleGtOrders(context,{authorize:async()=>true,getToken:async()=>'mock',fetchFn:async()=>Response.json({sheets:[{...sheet,properties:{sheetId:784945780,title:'LIST GT ORDER'}}]})});
  assert.equal(wrong.status,503);
  assert.equal((await wrong.json()).code,'GT_TAB_NOT_FOUND');
  const denied=await handleGtOrders(context,{authorize:async()=>true,getToken:async()=>'mock',fetchFn:async()=>new Response(null,{status:403})});
  assert.equal((await denied.json()).code,'GT_SHEET_ACCESS');
  const invalid=await handleGtOrders(context,{authorize:async()=>true,getToken:async()=>'mock',fetchFn:async()=>Response.json({sheets:[{properties:sheet.properties}]})});
  assert.equal((await invalid.json()).code,'GT_INVALID_HEADERS');
});

test('order activity respects sheet status and shipping, with Close overriding mixed orders',()=>{
  const source=makeSheet(
    row('2-Dec-2026','SO-CLOSED','Gabungan','GT-A','Produk A',2,1,'Close'),
    row('2-Dec-2026','SO-CLOSED','Gabungan','GT-B','Produk B',2,1,'BARU'),
    row('2-Dec-2026','SO-STOCK','Kosong','GT-C','Produk C',3,0,'Stock Kosong'),
    row('2-Dec-2026','SO-SHIPPED','Terkirim','GT-D','Produk D',2,2,'FULLFIL','DONE','Terkirim'),
    row('2-Dec-2026','SO-PACK','Packing','GT-E','Produk E',3,3,'FULLFIL','DONE','PACKING'),
    row('2-Dec-2026','SO-WAIT','Konfirmasi','GT-F','Produk F',1,1,'Tunggu Konfirmasi'),
    row('2-Dec-2026','SO-BLANK','Tanpa status','GT-G','Produk G',1,0,''),
    row('2-Dec-2026','SO-NEW','Baru','GT-H','Produk H',2,'','BARU'),
    row('2-Dec-2026','SO-NEW','Baru','GT-I','Produk I',1,'','BARU'),
  );
  const orders=readGtOrders(source);
  assert.deepEqual(filterGtOrders(orders,'active','').map(order=>order.orderNumber),['SO-NEW','SO-PACK']);
  assert.deepEqual(filterGtOrders(orders,'all','',{status:'BARU'}).map(order=>order.orderNumber),['SO-NEW']);
  assert.equal(new Map(gtOrderStatusCounts(orders)).get('BARU'),1);
  assert.equal(new Map(gtOrderStatusCounts(orders)).get('FULLFIL'),2);
  assert.equal(filterGtOrders(orders,'all','',{status:'Close'}).length,1);
});

test('SKU searches return only matching items while order searches retain full details',()=>{
  const orders=readGtOrders(sheet);
  const [match]=filterGtOrders(orders,'all','SO100 gt-02');
  assert.deepEqual(match.items.map(item=>item.sku),['GT-02']);
  assert.deepEqual(filterGtOrders(orders,'all','gt-02',{status:'BARU'}),[]);
  assert.deepEqual(filterGtOrders(orders,'all','0012 GT-02'),[]);
  assert.deepEqual(filterGtOrders(orders,'all','SO100')[0].items.map(item=>item.sku),['0012','GT-02']);
  assert.equal(orders[0].items.length,2);
});
