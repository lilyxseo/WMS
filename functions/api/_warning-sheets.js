import {getGoogleAccessToken} from './_google-auth.js';
import {fetchKartuStokValues,parseKartuStokValues} from './sync/inventory/_kartu-stok-service.js';
import {fetchRplValues,parseRplValues} from './sync/inventory/_rpl-service.js';
import {fetchBulkyValues,parseBulkyValues} from './sync/inventory/_bulky-service.js';
import {fetchBarangMasukValues,parseBarangMasukValues} from './sync/inventory/_barang-masuk-service.js';
import {fetchBarangKeluarValues,parseBarangKeluarValues} from './sync/inventory/_barang-keluar-service.js';
import {evaluateInventoryWarnings,normalizeWarningSku,warningNumber} from './_inventory-warnings.js';
import {normalizeTransactionDate} from './_transaction-read.js';
import {normalizeMovementLocation as location} from './_movement-warning.js';

const sources = [
  ['kartuStok','kartu_stok','Kartu Stok',fetchKartuStokValues,parseKartuStokValues],
  ['rpl','rpl','RPL',fetchRplValues,parseRplValues],
  ['bulky','bulky','Bulky',fetchBulkyValues,parseBulkyValues],
  ['barangMasuk','barang_masuk','Barang Masuk',fetchBarangMasukValues,parseBarangMasukValues],
  ['barangKeluar','barang_keluar','Barang Keluar',fetchBarangKeluarValues,parseBarangKeluarValues],
];
const sku = row => normalizeWarningSku(row.sku);
const pair = (row, value) => JSON.stringify([sku(row), location(value)]);
const isMovement = row => ['INTERNAL STOCK TRANSFER','REPLENISHMENT'].includes(row.keterangan.toUpperCase()) || row.status.toUpperCase() === 'MOVEMENT';
const isPositive = row => warningNumber(row.qty) > 0;
const date = row => normalizeTransactionDate(row.tanggal).value;

function negativeContext(stock, incoming, outgoing) {
  const counts = new Map(), groups = new Map();
  for (const row of stock) {
    const key = pair(row,row.lokasi_bulky);
    counts.set(key,(counts.get(key) || 0) + 1);
    if (warningNumber(row.stok_akhir) < 0) groups.set(key,{deductions:[],latestIncoming:'',unknownIncoming:false});
  }
  for (const [rows, source] of [[incoming,'Barang Masuk'],[outgoing,'Barang Keluar']]) {
    for (const row of rows) {
      if (!isPositive(row)) continue;
      const eventDate = date(row);
      if (source === 'Barang Masuk') {
        const receipt = groups.get(pair(row,row.to_location));
        if (receipt && !eventDate) receipt.unknownIncoming = true;
        if (receipt && eventDate > receipt.latestIncoming) receipt.latestIncoming = eventDate;
        if (!isMovement(row)) continue;
      }
      const group = groups.get(pair(row,row.from_location));
      if (!group) continue;
      group.deductions.push({source,sku:row.sku,from:row.from_location,to:row.to_location,qty:row.qty,date:row.tanggal,eventDate,row:row.source_row_number});
    }
  }
  for (const {deductions} of groups.values()) {
    deductions.sort((a,b) => (b.eventDate || '').localeCompare(a.eventDate || '') || b.row - a.row);
  }
  return stock.filter(row => warningNumber(row.stok_akhir) < 0).map(row => {
    const key = pair(row,row.lokasi_bulky);
    const {deductions,latestIncoming,unknownIncoming} = groups.get(key);
    const earliest = deductions.findLast(item => item.eventDate)?.eventDate;
    return {
      sku:row.sku,location:row.lokasi_bulky,stockRow:row.source_row_number,stockRows:counts.get(key),
      opening:row.stok_awal ?? null,closing:row.stok_akhir,outgoing:row.pengeluaran ?? null,
      transfer:row.internal_stock_transfer ?? null,replenishment:row.replenishment ?? null,
      total:deductions.length,unknownDates:deductions.some(item => !item.eventDate),
      laterIncoming:unknownIncoming || (!!earliest && latestIncoming >= earliest),transactions:deductions.slice(0,50),
    };
  });
}

export function buildSheetWarningInputs(rows, verification) {
  const {kartuStok,rpl,bulky,barangMasuk,barangKeluar} = rows;
  const stock = [...kartuStok,...rpl,...bulky];
  const knownSkus = new Set([...stock,...barangMasuk].map(sku));
  const locations = new Set(kartuStok.map(row => location(row.lokasi_bulky)));
  const stockPairs = new Set(stock.map(row => pair(row,row.lokasi_bulky)));
  const inboundPairs = new Set(barangMasuk.map(row => pair(row,row.to_location)));
  const ledger = new Map(), outboundFrom = [];
  for (const row of barangKeluar) {
    const key = sku(row);
    if (!key || !isPositive(row)) continue;
    const from = location(row.from_location), fromPair = pair(row,from);
    const multiple = /[,;|/+&\r\n]/.test(row.from_location);
    if (!from) outboundFrom.push({...row,reason:'empty'});
    else {
      if (multiple || (!locations.has(from) && !/^[A-H](0[1-9]|1[0-9]|20)-[1-5]$/.test(from))) {
        outboundFrom.push({...row,reason:multiple ? 'multiple' : 'unknown'});
      }
      if (!inboundPairs.has(fromPair)) {
        outboundFrom.push({...row,reason:'missing_inbound'});
        if (!multiple && !stockPairs.has(fromPair)) outboundFrom.push({...row,reason:'missing_stock_location'});
      }
    }
    if (row.keterangan.toUpperCase() !== 'PENGELUARAN' || knownSkus.has(key)) continue;
    const previous = ledger.get(key);
    ledger.set(key,{...row,qty:row.qty + (previous?.qty || 0)});
  }
  return {
    rows,verification,unavailableSources:[],liveSheet:true,ledger:[...ledger.values()],ledgerReady:true,
    outboundFrom,outboundFromReady:true,movement:{movements:barangMasuk.filter(isMovement),activity:[]},movementReady:true,
    negativeContext:negativeContext(kartuStok,barangMasuk,barangKeluar),negativeContextReady:true,
  };
}

export async function loadSheetWarnings(env, options = {}, {token = getGoogleAccessToken, fetch:fetchFn = fetch} = {}) {
  const accessToken = await token(env);
  const results = await Promise.allSettled(sources.map(async ([key,source,label,read,parse]) => {
    const values = await read(env,{accessToken,fetch:fetchFn});
    const {rows} = await parse(values,{inspection:true});
    return {key,rows,verification:{source,label,ready:true,lastSuccess:new Date().toISOString()}};
  }));
  const failed = sources.filter((_,index) => results[index].status === 'rejected');
  if (failed.length) throw Error(`Google Sheets belum dapat dibaca untuk ${failed.map(([, ,label]) => label).join(', ')}. Coba Refresh.`);
  const rows = Object.fromEntries(results.map(({value}) => [value.key,value.rows]));
  const verification = results.map(({value}) => value.verification);
  return evaluateInventoryWarnings(buildSheetWarningInputs(rows,verification),options);
}
