import {getRequestRole} from './_authz.js';
import {getGoogleAccessToken} from './_google-auth.js';

const spreadsheetId = '1GqeWq3ITXOxuaaui2ZHRfGz8WWZyse0qFqiJEZEJokM';
const sheetId = 1279356815;
const title = 'ORDERAN GT KST';
const headers = ['TANGGAL REQUEST','SKU CODE','NAMA BARANG','QTY REQUEST','QTY REVISI','LOKASI RAK','CUSTOMER','NO ISELLER','NOTE','STATUS'];
const keys = ['date','sku','name','requested','revised','location','customer','iseller','note','status'];
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});

export function readHistoryGt(sheet){
 const grid=sheet.data?.[0], rows=grid?.rowData||[], startColumn=grid?.startColumn??1, startRow=grid?.startRow??0;
 const text=(row,col)=>rows[row]?.values?.[col]?.formattedValue?.trim()||'';
 const normalize=value=>value.toUpperCase().replace(/[^A-Z0-9]/g,'');
 const expected=headers.map(normalize);
 const headerRow=rows.slice(0,20).findIndex(row=>expected.every(header=>row.values?.some(cell=>normalize(cell.formattedValue||'')===header)));
 if(headerRow<0)throw Error('Header tab ORDERAN GT KST tidak sesuai.');
 const columns=expected.map(header=>rows[headerRow].values.findIndex(cell=>normalize(cell.formattedValue||'')===header));
 const customerColumn=columns[keys.indexOf('customer')];
 const customers=new Map();
 for(const merge of sheet.merges||[]){
  if(merge.startColumnIndex!==startColumn+customerColumn||merge.endColumnIndex!==merge.startColumnIndex+1)continue;
  const customer=text(merge.startRowIndex-startRow,customerColumn);
  if(!customer)continue;
  for(let row=Math.max(headerRow+1,merge.startRowIndex-startRow);row<Math.min(rows.length,merge.endRowIndex-startRow);row++)customers.set(row,customer);
 }
 const result=[];
 for(let row=rows.length-1;row>headerRow;row--){
  const entry=Object.fromEntries(keys.map((key,index)=>[key,text(row,columns[index])]));
  if(!entry.sku)continue;
  entry.customer ||= customers.get(row)||'';
  result.push(entry);
 }
 return result;
}

export async function handleHistoryGt({request,env},{authorize=getRequestRole,getToken=getGoogleAccessToken,fetchFn=fetch}={}){
 if(!await authorize(request,env))return json({success:false,message:'Silakan login kembali.'},401);
 try{
  const id=String(env.GT_HISTORY_SPREADSHEET_ID||spreadsheetId).trim();
  if(!/^[\w-]{20,}$/.test(id))return json({success:false,message:'Spreadsheet History GT belum dikonfigurasi.'},503);
  const token=await getToken(env);
  const params=new URLSearchParams({ranges:`'${title}'!B:K`,fields:'sheets(properties(sheetId),merges,data(startRow,startColumn,rowData(values(formattedValue))))'});
  const response=await fetchFn(`https://sheets.googleapis.com/v4/spreadsheets/${id}?${params}`,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(20000)});
  if(response.status===403)return json({success:false,code:'HISTORY_GT_ACCESS_DENIED',message:'Google menolak akses WMS ke spreadsheet History GT. Periksa izin berbagi untuk akun Google WMS.'},503);
  if(response.status===404)return json({success:false,code:'HISTORY_GT_WORKBOOK_NOT_FOUND',message:'Spreadsheet History GT tidak ditemukan oleh akun Google WMS. Periksa tautan spreadsheet dan izin berbagi.'},503);
  if(response.status===400)return json({success:false,code:'HISTORY_GT_RANGE_INVALID',message:'Tab ORDERAN GT KST atau rentang kolom B:K tidak dapat dibaca. Periksa nama tab.'},503);
  if(!response.ok)throw Error('Google Sheets gagal membaca tab ORDERAN GT KST.');
  const book=await response.json();
  const sheet=book.sheets?.find(item=>item.properties?.sheetId===sheetId);
  if(!sheet)return json({success:false,message:'Tab ORDERAN GT KST (gid 1279356815) tidak ditemukan.'},503);
  return json({success:true,rows:readHistoryGt(sheet)});
 }catch(error){
  const message=error.message==='Header tab ORDERAN GT KST tidak sesuai.'?error.message:'History GT belum bisa dimuat. Coba lagi.';
  return json({success:false,message},503);
 }
}
export const onRequestGet=context=>handleHistoryGt(context);
