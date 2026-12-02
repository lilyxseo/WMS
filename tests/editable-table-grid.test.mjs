import test from 'node:test';
import assert from 'node:assert/strict';
import {gridMove,gridBounds,gridSelectionSum,revealGridCell,parseGridPaste,planGridPaste} from '../assets/js/editable-table-grid.js';
const target=(value,editable=true)=>({value,editable});
test('spreadsheet arrows skip protected cells and Ctrl arrows stop at data boundaries',()=>{
 const row=[target('SKU',false),target('A'),target('B'),target(''),target('D')];
 assert.deepEqual(gridMove([row],{row:0,col:1},'ArrowLeft'),{row:0,col:1});
 assert.deepEqual(gridMove([row],{row:0,col:1},'ArrowRight',{jump:true}),{row:0,col:2});
 assert.deepEqual(gridMove([row],{row:0,col:2},'ArrowRight',{jump:true}),{row:0,col:4});
 assert.deepEqual(gridMove([row],{row:0,col:4},'ArrowRight'),{row:0,col:4});
});
test('range bounds work when selecting backwards and TSV keeps empty cells',()=>{
 assert.deepEqual(gridBounds({anchor:{row:3,col:4},active:{row:1,col:2}}),{top:1,bottom:3,left:2,right:4});
 assert.deepEqual(parseGridPaste('A\t\r\nB\tC\r\n'),[['A',''],['B','C']]);
});
test('paste rejects protected cells and page overflow before any writes',()=>{
 const matrix=[[target('a'),target('locked',false)],[target('b'),target('c')]];
 assert.throws(()=>planGridPaste(matrix,{row:0,col:0},[['new','bad']]),/tidak dapat diedit/);
 assert.equal(matrix[0][0].value,'a');
 assert.throws(()=>planGridPaste(matrix,{row:1,col:0},[['a'],['b']]),/melewati/);
 assert.throws(()=>planGridPaste(matrix,{row:0,col:0},[Array(1001).fill('x')]),/1000/);
 const patches=planGridPaste(matrix,{row:1,col:0},[['2','3']]);assert.deepEqual(patches.map(p=>p.value),['2','3']);
});

test('selectable readonly cells support arrow navigation while paste still rejects their modification',()=>{const matrix=[[{value:'45',editable:false,selectable:true},{value:'SKU-A',editable:false,selectable:true},{value:'Item',editable:false,selectable:true},{value:'A10-1',editable:true}]];assert.deepEqual(gridMove(matrix,{row:0,col:3},'ArrowLeft'),{row:0,col:2});assert.deepEqual(gridMove(matrix,{row:0,col:0},'ArrowRight'),{row:0,col:1});assert.throws(()=>planGridPaste(matrix,{row:0,col:0},[['46','NEW','New name']]),/tidak dapat diedit/);assert.equal(matrix[0][0].value,'45');});

test('selection totals count quantities and ignore SKU, blanks, and nonnumeric values', () => {
 const matrix = [
  [{value:'682200002979'}, {value:'38',number:true}, {value:'Barang Masuk'}],
  [{value:'682200002979'}, {value:'222',number:true}, {value:'Movement'}],
  [{value:'682200002979'}, {value:'223',number:true}, {value:'Movement'}],
  [{value:'682200002979'}, {value:'—',number:true}, {value:''}],
 ];
 const headers = ['SKU', 'Qty', 'Status'];
 const bounds = gridBounds({anchor:{row:3,col:2},active:{row:0,col:0}});
 assert.equal(gridSelectionSum(matrix,bounds,headers),483);
 assert.equal(gridSelectionSum(matrix,{...bounds,bottom:0},headers),null);
 assert.equal(gridSelectionSum(matrix,{...bounds,right:0},headers),null);
});

test('read-only stock totals accept Indonesian grouping, decimal amounts, negatives and zero', () => {
 const matrix = [
  [{value:'1.250,5'}, {value:'0'}],
  [{value:'−250,5'}, {value:'-1.000'}],
 ];
 const bounds = {top:0,bottom:1,left:0,right:1};
 assert.equal(gridSelectionSum(matrix,bounds,['Stok Awal', 'Stok Akhir']),0);
 assert.equal(gridSelectionSum(matrix,{...bounds,right:0},['Stok Awal', 'Stok Akhir']),1000);
});

test('keyboard navigation clears both the sticky table header and the app header', () => {
 const viewport = {scrollTop:100};
 const document = {
  scrollingElement:viewport,
  defaultView:{getComputedStyle:element=>element.style||{}},
 };
 const scrollPort = {scrollTop:80,parentElement:viewport,style:{overflowY:'auto'}};
 const tableHeader = {
  ownerDocument:document,parentElement:scrollPort,style:{position:'sticky'},
  getBoundingClientRect:()=>({top:20,bottom:50,height:30}),
 };
 const appHeader = {
  ownerDocument:document,parentElement:viewport,style:{position:'sticky'},
  getBoundingClientRect:()=>({top:0,bottom:62,height:62}),
 };
 const table = {tHead:{querySelector:()=>tableHeader,getBoundingClientRect:()=>({height:30})}};
 let focused, scrolled;
 const cell = {
  ownerDocument:document,
  focus:options=>{focused=options;},
  scrollIntoView:options=>{scrolled=options;},
  closest:selector=>selector==='table'?table:{querySelector:()=>appHeader},
  getBoundingClientRect:()=>({top:28+80-scrollPort.scrollTop+100-viewport.scrollTop}),
 };
 revealGridCell(cell);
 assert.deepEqual(focused,{preventScroll:true});
 assert.deepEqual(scrolled,{block:'nearest',inline:'nearest'});
 assert.equal(scrollPort.scrollTop,58);
 assert.equal(viewport.scrollTop,88);
 assert.equal(cell.getBoundingClientRect().top,62);
 revealGridCell(cell);
 assert.equal(scrollPort.scrollTop,58);
 assert.equal(viewport.scrollTop,88);
});
