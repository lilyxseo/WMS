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
