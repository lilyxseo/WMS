import {getGoogleAccessToken} from '../_google-auth.js';
import {getNoteIdentity} from '../_note-identity.js';
import {json} from '../_work-store.js';
import {ASSET_ID,columnName} from './rows.js';
import {retryAudit} from '../_audit-retry.js';
const assetRange=title=>"'" + title.replaceAll("'","''") + "'!A1:ZZ";
export async function handleAssetRead({request,env},{identity=getNoteIdentity,getToken=getGoogleAccessToken,fetchFn=fetch}={}){try{
 if(request.method!=='GET')return json({success:false},405);
 if(!await identity(request,env))return json({success:false,message:'Silakan login kembali.'},401);
 const params=new URL(request.url).searchParams;
 const batch=[...new Set(params.getAll('sheetBatch'))];
 const sheet=params.get('sheet');if(sheet!==null&&(!sheet.trim()||sheet.length>100||!sheet.toLowerCase().includes('asset')))return json({success:false,message:'Sheet Asset tidak valid.'},400);
 if(batch.length>12||batch.some(name=>!name.trim()||name.length>100))return json({success:false,message:'Daftar sheet Asset tidak valid.'},400);
 const token=await getToken(env),base=`https://sheets.googleapis.com/v4/spreadsheets/${ASSET_ID}`;
 const read=path=>retryAudit(async()=>{const response=await fetchFn(base+path,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(20000)});if(!response.ok){const error=Error([403,404].includes(response.status)?'Spreadsheet Asset Store belum dapat diakses oleh Gmail WMS. Bagikan spreadsheet ke akun Gmail WMS.':'Data Asset Store belum dapat dibaca dari Google Sheets. Coba kembali nanti.');error.status=response.status;throw error;}return response.json();});
 const meta=await read('?fields=sheets.properties.title'),sheets=(meta.sheets||[]).filter(item=>String(item.properties?.title||'').toLowerCase().includes('asset'));
 if(batch.length){
  const available=new Set(sheets.map(item=>item.properties.title));
  const titles=batch.filter(title=>available.has(title));
  if(!titles.length)return json({success:true,sheets:[]});
  const ranges=new URLSearchParams(titles.map(title=>['ranges',assetRange(title)]));
  const result=await read('/values:batchGet?'+ranges);
  const values=result.valueRanges;
  if(!Array.isArray(values)||values.length!==titles.length)throw Error('Respons batch Asset Store belum lengkap.');
  return json({success:true,sheets:titles.flatMap((name,index)=>values[index]?.range?[{name,values:values[index].values||[]}]:[])});
 }
 if(sheet===null)return json({success:true,sheets});
 if(!sheets.some(item=>item.properties.title===sheet))return json({success:false,message:'Sheet Asset tidak ditemukan.'},404);
 const range=assetRange(sheet),data=await read('/values/'+encodeURIComponent(range));
 const values=Array.isArray(data.values)?data.values:[];
 const sectionIndex=(values[0]||[]).findIndex(name=>/^section$/i.test(String(name).trim()));
 let sectionOptions=[];
 if(sectionIndex>=0){
  sectionOptions=values.slice(1).map(row=>row[sectionIndex]||'');
  try{
   const column=columnName(sectionIndex),quoted="'"+sheet.replaceAll("'","''")+"'";
   const rules=await read('?'+new URLSearchParams({ranges:`${quoted}!${column}2:${column}100`,fields:'sheets.data.rowData.values.dataValidation'}));
   const condition=rules.sheets?.flatMap(item=>item.data||[]).flatMap(item=>item.rowData||[]).flatMap(item=>item.values||[]).map(item=>item.dataValidation?.condition).find(item=>['ONE_OF_LIST','ONE_OF_RANGE'].includes(item?.type));
   if(condition?.type==='ONE_OF_LIST')sectionOptions=(condition.values||[]).map(item=>item.userEnteredValue||'');
   else if(condition?.type==='ONE_OF_RANGE'){
    const reference=String(condition.values?.[0]?.userEnteredValue||'').replace(/^=/,'');
    if(reference){const options=await read('/values/'+encodeURIComponent(reference));sectionOptions=(options.values||[]).flat();}
   }
  }catch{/* Section suggestions are optional; keep the sheet rows available. */}
  sectionOptions=[...new Set(sectionOptions.map(String).map(value=>value.trim()).filter(Boolean))];
 }
 return json({success:true,values,sectionOptions});
}catch(error){return json({success:false,message:error.message||'Data Asset Store belum dapat dimuat.'},503);}}
export const onRequest=context=>handleAssetRead(context);
