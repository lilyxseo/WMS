import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('Asset Store finds combined terms in any order across the same row and respects column filters', async () => {
 const source=await readFile(new URL('../assets/js/main.js',import.meta.url),'utf8');
 const rows=[{Asset:'Amplifier',Section:'Ruang Meeting'},{Asset:'Kabel',Section:'Ruang Meeting'}];
 const state={selectedSheet:'',sheetList:[{key:'Asset Store Karawaci'},{key:'Asset Store Curug'}],cache:{
  'Asset Store Karawaci':{columns:['Asset','Section'],rows},
  'Asset Store Curug':{columns:['Asset','Section'],rows:[rows[0]]},
 },search:' KARAWACI  ampli meeting ',columnFilter:'all'};
 const context=vm.createContext({ASSET_STORE_STATE:state,ASSET_STORE_SOURCE_COLUMN:'Nama Sheet',clean:value=>String(value??'').trim().toLowerCase()});
 vm.runInContext(source.slice(source.indexOf('function getAssetStoreRows()'),source.indexOf('function renderAssetStoreTableOnly()')),context);
 const result=()=>JSON.parse(JSON.stringify(context.getAssetStoreRows().rows));
 assert.deepEqual(result().map(row=>row.__sheetName),['Asset Store Karawaci']);
 state.columnFilter='Asset';
 assert.equal(result().length,0);
 state.search='fier ampli';
 assert.equal(result().length,2);
 state.selectedSheet='Asset Store Curug';
 assert.deepEqual(result().map(row=>row.__sheetName),['Asset Store Curug']);
});

test('All Asset sheets load with bounded concurrency and a partial retry keeps successful results', async () => {
 const source=await readFile(new URL('../assets/js/main.js',import.meta.url),'utf8');
 const names=['A','B','C','D','E','F'];
 const state={sheetList:names.map(key=>({key})),cache:{},lastLoadedAt:{},failedSheets:[]};
 let outstanding=0,peak=0,fail=true;
 const requests=[];
 const context=vm.createContext({ASSET_STORE_STATE:state,AbortController,renderAssetStoreTableOnly(){},renderAssetStorePage(){},
  async fetchAssetStoreBatch(){throw Error('Batch temporarily unavailable');},
  async fetchAssetStoreSheetData(name){
   requests.push(name);
   peak=Math.max(peak,++outstanding);
   await Promise.resolve();
   outstanding--;
   if(name==='B'&&fail)throw Error('Rate limited');
   return {rows:[{name}]};
  },
 });
 vm.runInContext(source.slice(source.indexOf('async function selectAssetStoreSheet('),source.indexOf('async function saveAssetStoreRow(')),context);
 await context.selectAssetStoreSheet('');
 assert.equal(peak,3);
 assert.deepEqual([...state.failedSheets],['B']);
 assert.deepEqual(Object.keys(state.cache).sort(),['A','C','D','E','F']);
 assert.equal(state.dataError,'');
 requests.length=0;fail=false;
 await context.selectAssetStoreSheet('',{retryFailed:true});
 assert.deepEqual(requests,['B']);
 assert.deepEqual(Object.keys(state.cache).sort(),names);
 assert.equal(state.failedSheets.length,0);
});
