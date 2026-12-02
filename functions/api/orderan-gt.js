import {getRequestRole} from './_authz.js';
import {getGoogleAccessToken} from './_google-auth.js';

const SPREADSHEET_ID = '1fHt6hcDZ2VaLwtElz9CuASfEB7SByEX_VIMup0-EQfo';
const SHEET_TITLE = 'PERMINTAAN GT';
const SHEET_ID = 1863892024;
const required = {
  date:['tanggal'], orderNumber:['noorder'], customer:['namacustomer'], sku:['sku'],
  product:['namabarang'], requested:['qtyorder'], picked:['qtypicked'], status:['status'],
  payment:['payment'], pickingStatus:['hasilkerja'],
};
const optional = {stockKst:['stokkst'], stockNetsuite:['stokns','stoknetsuite','stockns','stocknetsuite'], remark:['remark','keterangan','ket']};
const normalize = value => String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
const closed = new Set(['close','closed']);
const inactive = new Set([...closed,'stokkosong','stockkosong','tunggukonfirmasi','selesai','done','terkirim','sudahkirim','sudahdikirim','shipped','delivered','complete','completed','batal','cancel','cancelled','canceled']);
function isActiveOrder(items) {
  return !items.some(item => closed.has(normalize(item.status)) || closed.has(normalize(item.pickingStatus)))
    && items.some(item => {
      const status = normalize(item.status);
      return status && !inactive.has(status) && !inactive.has(normalize(item.pickingStatus));
    });
}
const json = (data, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'private, no-store'}});
const quantity = cell => {
  if (!cell?.formattedValue?.trim()) return null;
  const value = cell.effectiveValue?.numberValue ?? Number(cell.formattedValue);
  return Number.isFinite(value) ? value : null;
};
const sheetEpoch = Date.UTC(1899,11,30);
const dayMs = 86400000;
function orderDate(cell) {
  const serial = cell?.effectiveValue?.numberValue;
  if (Number.isFinite(serial)) return sheetEpoch + Math.floor(serial)*dayMs;
  const label = cell?.formattedValue?.trim();
  if (!label) return 0;
  const normalized = label.replace(/\b(?:des|okt|agu|mei)\b/gi,
    month => ({des:'Dec',okt:'Oct',agu:'Aug',mei:'May'})[month.toLowerCase()]);
  return Date.parse(normalized) || 0;
}

export function readGtOrders(sheet) {
  const grid = sheet.data?.[0];
  const rows = grid?.rowData ?? [];
  const offset = grid?.startRow ?? 0;
  const headers = rows.slice(0,10).map(row => (row.values || []).map(cell => normalize(cell.formattedValue)));
  const header = headers.find(row => Object.values(required).every(labels => labels.some(label => row.includes(label))));
  if (!header) throw Object.assign(Error('Header PERMINTAAN GT tidak sesuai.'),{code:'GT_INVALID_HEADERS'});
  const columns = Object.fromEntries(Object.entries({...required,...optional})
    .map(([key,labels]) => [key,header.findIndex(label => labels.includes(label))]));
  const orders = new Map();
  for (let index = headers.indexOf(header)+1; index < rows.length; index++) {
    const cells = rows[index].values ?? [];
    const cell = field => cells[columns[field]];
    const text = field => cell(field)?.formattedValue?.trim() ?? '';
    const sku = text('sku');
    if (!sku) continue;
    const orderNumber = text('orderNumber');
    const row = offset + index + 1;
    const key = orderNumber ? `order:${orderNumber.toUpperCase()}` : `row:${row}`;
    const item = {
      sku, product:text('product'), requested:quantity(cell('requested')), picked:quantity(cell('picked')),
      status:text('status'), payment:text('payment'), pickingStatus:text('pickingStatus'),
      stockKst:quantity(cell('stockKst')), stockNetsuite:quantity(cell('stockNetsuite')), remark:text('remark'),
    };
    const day = orderDate(cell('date'));
    if (!orders.has(key)) orders.set(key,{key, orderNumber, customer:text('customer'), date:text('date'), day, row, items:[]});
    const order = orders.get(key);
    if (!order.customer) order.customer = text('customer');
    if (day > order.day || !order.date) {
      order.date = text('date');
      order.day = day;
    }
    order.row = row;
    order.items.push(item);
  }
  return [...orders.values()].sort((left,right) => right.day-left.day || right.row-left.row)
    .map(({day,row,...order}) => ({...order, active:isActiveOrder(order.items)}));
}

export async function handleGtOrders({request,env},{authorize=getRequestRole,getToken=getGoogleAccessToken,fetchFn=fetch}={}) {
  if (!await authorize(request,env)) return json({success:false,message:'Silakan login kembali.'},401);
  let token;
  try {
    token = await getToken(env);
  } catch {
    return json({success:false,code:'GT_GOOGLE_AUTH',message:'Koneksi akun Google WMS gagal. Coba lagi atau hubungi admin.'},503);
  }

  const spreadsheets = [...new Set([env.GT_ORDER_SPREADSHEET_ID,env.SHEET_ID_2026,SPREADSHEET_ID,env.GOOGLE_SHEET_ID]
    .map(value => String(value ?? '').trim()).filter(value => /^[\w-]{20,}$/.test(value)))];
  const read = (id,params) => fetchFn(`https://sheets.googleapis.com/v4/spreadsheets/${id}?${new URLSearchParams(params)}`,{
    headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(6000),
  });
  const failures = new Set();
  try {
    for (const id of spreadsheets) {
      const metadata = await read(id,{fields:'sheets(properties(sheetId,title))'});
      if (!metadata.ok) {
        failures.add(metadata.status);
        if ([403,404].includes(metadata.status)) continue;
        break;
      }
      const book = await metadata.json();
      const tab = book.sheets?.find(({properties}) => properties?.sheetId === SHEET_ID && properties.title?.trim() === SHEET_TITLE);
      if (!tab) {
        failures.add('missing_tab');
        continue;
      }
      const title = tab.properties.title;
      const response = await read(id,{
        ranges:`'${title.replaceAll("'", "''")}'!A:Z`,
        fields:'sheets(properties(sheetId,title),data(startRow,rowData(values(formattedValue,effectiveValue(numberValue)))))',
      });
      if (!response.ok) {
        failures.add(response.status);
        break;
      }
      const data = await response.json();
      const sheet = data.sheets?.find(({properties}) => properties?.sheetId === SHEET_ID);
      if (!sheet) {
        failures.add('missing_tab');
        continue;
      }
      return json({
        success:true,source:{sheetId:SHEET_ID,title:SHEET_TITLE},
        orders:readGtOrders(sheet),lastReadAt:new Date().toISOString(),
      });
    }
  } catch(error) {
    if (error.code === 'GT_INVALID_HEADERS') {
      return json({success:false,code:error.code,message:'Tab PERMINTAAN GT ditemukan, tetapi header order belum sesuai. Periksa No_Order, SKU, Qty_Order, Status, dan Hasil Kerja.'},503);
    }
    failures.add('read_error');
  }
  console.warn('[Orderan GT] Sheet read failed',...failures);
  if (failures.has(401) || failures.has(403)) {
    return json({success:false,code:'GT_SHEET_ACCESS',message:'Google menolak akses ke spreadsheet PERMINTAAN GT. Periksa izin berbagi untuk akun Google WMS.'},503);
  }
  if (failures.has('missing_tab') || failures.has(404)) {
    return json({success:false,code:'GT_TAB_NOT_FOUND',message:'Tab PERMINTAAN GT (gid 1863892024) belum ditemukan di spreadsheet yang bisa dibaca WMS.'},503);
  }
  return json({success:false,code:'GT_READ_FAILED',message:'Google Sheets belum berhasil mengirim data PERMINTAAN GT. Coba lagi sebentar.'},503);
}
export const onRequestGet = context => handleGtOrders(context);
