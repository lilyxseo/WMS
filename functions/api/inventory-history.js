import {getRequestRole} from './_authz.js';
import {getGoogleAccessToken} from './_google-auth.js';
import {businessDateKey} from './_inventory-analytics.js';
import {downloadInventoryRevision,findInventoryRevision,RevisionUnavailable} from './_inventory-drive-revisions.js';
import {readInventoryRevision} from './_inventory-revision-xlsx.js';

const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const datasets=new Set(['stock','rpl','bulky','inbound','outbound']);
const dayMs=86400000;

function validDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000'))return false;
 const parsed=new Date(value+'T00:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}

export async function handleInventoryHistory({request,env},{
 authorize=getRequestRole,getToken=getGoogleAccessToken,fetchFn=fetch,readWorkbook=readInventoryRevision
}={}){
 if(!await authorize(request,env))return json({success:false,message:'Silakan login kembali.'},401);
 const params=new URL(request.url).searchParams,today=businessDateKey();
 const day=params.get('date')??today,kind=params.get('kind')||'stock';
 if(!validDate(day)||day>today||!datasets.has(kind))return json({success:false,message:'Tanggal atau sumber riwayat tidak valid.'},400);
 const sheetId=String(env.SHEET_ID_2026||env.GOOGLE_SHEET_ID||'').trim();
 if(!/^[\w-]{20,}$/.test(sheetId))return json({success:false,message:'Spreadsheet gudang belum dikonfigurasi.'},503);
 const page=Math.max(1,Math.min(100000,Number.parseInt(params.get('page'),10)||1));
 const query=(params.get('q')||'').trim().slice(0,120);
 const unavailable=message=>json({success:true,date:day,latestDate:today,revisionUnavailable:true,message,rows:[],total:0,page:1});
 let stage='google_auth';
 try{
  const token=await getToken(env);
  const cutoff=Date.parse(day+'T00:00:00+07:00')+dayMs;
  stage='revision_list';
  const revision=await findInventoryRevision(fetchFn,sheetId,token,cutoff);
  if(!revision)return unavailable('Tidak ada versi Google Sheets yang tersedia sampai akhir tanggal ini.');
  stage='revision_download';
  const workbook=await downloadInventoryRevision(fetchFn,sheetId,revision.id,token);
  stage='workbook_read';
  const result=await readWorkbook(workbook,{kind,query,page});
  if(!result)return unavailable('Tab atau header sumber tidak ditemukan pada versi spreadsheet ini.');
  return json({success:true,date:day,latestDate:today,revisionAt:revision.modifiedTime,page,...result});
 }catch(error){
  if(error instanceof RevisionUnavailable)return unavailable(error.message);
  const messages={
   google_auth:'Koneksi akun Google WMS gagal. Coba lagi atau hubungi admin WMS.',
   revision_list:'Google Drive belum berhasil memuat daftar versi spreadsheet. Coba lagi sebentar.',
   revision_download:'Versi spreadsheet ditemukan, tetapi unduhannya gagal. Coba lagi sebentar.',
   workbook_read:'Versi spreadsheet sudah diunduh, tetapi file XLSX-nya belum dapat dibaca.',
  };
  console.log('[InventoryHistory] Revision read failed',{kind,stage,status:error?.status,googleStatus:error?.googleStatus,reason:error?.reason,errorType:error?.name,operationCode:error?.operationCode});
  const exportDetails=stage==='revision_download'
   ?[error?.status&&`HTTP ${error.status}`,error?.googleStatus,error?.reason,error?.operationCode&&`RPC ${error.operationCode}`].filter(Boolean)
   :[];
  const message=exportDetails.length?`${messages[stage]} (${exportDetails.join(' / ')})`:messages[stage];
  return json({success:false,code:stage,message},503);
 }
}
export const onRequestGet=context=>handleInventoryHistory(context);
