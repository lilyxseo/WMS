import {retryAudit} from './_audit-retry.js';

const drive='https://www.googleapis.com/drive/v3/files/';
const xlsx='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const maxBytes=12*1024*1024;
const downloadHosts=new Set(['docs.google.com','drive.google.com','sheets.googleapis.com','www.googleapis.com','content.googleapis.com','drive.usercontent.google.com']);
const allowedDownload=url=>url.protocol==='https:'&&!url.username&&!url.password&&!url.port
 &&(downloadHosts.has(url.hostname)||url.hostname.endsWith('.googleusercontent.com'));

export class RevisionUnavailable extends Error {}

const safeCode=value=>typeof value==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(value)?value:undefined;

async function driveFailure(response) {
 const payload=await response.json().catch(()=>null),error=payload?.error;
 const details=[...(Array.isArray(error?.errors)?error.errors:[]),...(Array.isArray(error?.details)?error.details:[])];
 const reasons=details.map(item=>safeCode(item?.reason)).filter(Boolean);
 return Object.assign(Error('Google Drive belum dapat membaca histori versi.'),{
  status:response.status,googleStatus:safeCode(error?.status),reason:reasons[0],reasons,
 });
}

async function readResponse(fetchFn,url,options){
 return retryAudit(async()=>{
  const response=await fetchFn(url,options());
  if([408,429].includes(response.status)||response.status>=500){
   await response.body?.cancel().catch(()=>{});
   throw Object.assign(Error('Google Drive belum dapat membaca histori versi.'),{status:response.status});
  }
  return response;
 });
}
const driveApiHosts=new Set(['www.googleapis.com','drive.googleapis.com']);

async function fetchDriveMetadata(fetchFn,url,token,method='GET'){
 const request=target=>fetchFn(target.href,{
  method,headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},signal:AbortSignal.timeout(15000),redirect:'manual',
 });
 let target=new URL(url),response;
 try{
  response=await request(target);
 }catch(error){
  if(!(error instanceof TypeError))throw error;
  target.hostname='drive.googleapis.com';
  try{response=await request(target);}catch(fallbackError){
   throw Object.assign(fallbackError,{reason:'DRIVE_METADATA_FETCH_FAILED'});
  }
 }
 for(let hop=0;[301,302,303,307,308].includes(response.status);hop++){
  const next=response.headers.get('location');
  await response.body?.cancel().catch(()=>{});
  if(!next||hop>=2||(method==='POST'&&![307,308].includes(response.status)))throw Object.assign(Error('Redirect metadata Drive tidak dapat diselesaikan.'),{status:response.status,reason:'DRIVE_METADATA_REDIRECT'});
  target=new URL(next,target);
  if(target.protocol!=='https:'||target.port||target.username||target.password||!driveApiHosts.has(target.hostname)||!/^\/drive\/v3\/(files|operations)\//.test(target.pathname)){
   throw Object.assign(Error('Redirect metadata Drive tidak didukung.'),{status:response.status,reason:'DRIVE_METADATA_REDIRECT'});
  }
  response=await request(target);
 }
 return response;
}

async function driveJson(fetchFn,url,token){
 const response=await retryAudit(async()=>{
  const result=await fetchDriveMetadata(fetchFn,url,token);
  if([408,429].includes(result.status)||result.status>=500)throw await driveFailure(result);
  return result;
 });
 if(response.status===401)throw new RevisionUnavailable('Google Drive menolak token akun WMS. Administrator perlu memeriksa koneksi OAuth Google WMS.');
 if(response.status===403){
  const failure=await driveFailure(response),{reasons}=failure;
  if(reasons.some(reason=>['rateLimitExceeded','userRateLimitExceeded','quotaExceeded'].includes(reason)))throw failure;
  if(reasons.includes('accessNotConfigured')||reasons.includes('SERVICE_DISABLED')){
   throw new RevisionUnavailable('Google Drive API belum aktif pada proyek Google Cloud yang dipakai OAuth WMS. Administrator perlu mengaktifkannya untuk membaca riwayat.');
  }
  if(reasons.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')){
   throw new RevisionUnavailable('Izin OAuth Google WMS belum mencakup Google Drive. Hubungkan ulang akun dengan izin Drive untuk membaca riwayat.');
  }
  throw new RevisionUnavailable('Akun Google WMS belum memiliki izin membaca daftar versi spreadsheet.');
 }
 if(response.status===404)throw new RevisionUnavailable('Spreadsheet atau versi ini tidak ditemukan oleh akun Google WMS.');
 if(!response.ok)throw await driveFailure(response);
 try{return await response.json();}catch{throw Object.assign(Error('Respons daftar revisi bukan JSON valid.'),{status:response.status,reason:'INVALID_JSON'});}
}

export async function findInventoryRevision(fetchFn,id,token,cutoff){
 const url=new URL(drive+encodeURIComponent(id)+'/revisions');
 url.searchParams.set('fields','nextPageToken,revisions(id,modifiedTime)');
 url.searchParams.set('pageSize','200');
 let chosen=null;
 for(let page=0;page<50;page++){
  const data=await driveJson(fetchFn,url.href,token);
  if(!Array.isArray(data.revisions)&&data.revisions!==undefined)throw Error('Daftar versi Google Drive tidak valid.');
  for(const revision of data.revisions||[]){
   const modified=Date.parse(revision.modifiedTime);
   if(typeof revision.id==='string'&&Number.isFinite(modified)&&modified<cutoff
    &&(!chosen||modified>Date.parse(chosen.modifiedTime)))chosen=revision;
  }
  if(!data.nextPageToken)return chosen;
  url.searchParams.set('pageToken',data.nextPageToken);
 }
 throw new RevisionUnavailable('Daftar versi terlalu panjang untuk memastikan versi yang sesuai.');
}

async function requestRevisionExport(fetchFn,id,revision,token,pause){
 const url=new URL(drive+encodeURIComponent(id)+'/download');
 url.searchParams.set('mimeType',xlsx);
 url.searchParams.set('revisionId',revision);
 const response=await fetchDriveMetadata(fetchFn,url.href,token,'POST');
 if(!response.ok)throw await driveFailure(response);
 let operation=await response.json();
 for(const delay of [1000,2000,4000]){
  if(operation?.done||operation?.error)break;
  const name=String(operation?.name||'').replace(/^operations\//,'');
  if(!/^[\w.-]{1,300}$/.test(name)||name==='.'||name==='..'){
   throw new RevisionUnavailable('Google Drive tidak mengirim ID pemrosesan ekspor yang valid.');
  }
  await pause(delay);
  operation=await driveJson(fetchFn,'https://www.googleapis.com/drive/v3/operations/'+encodeURIComponent(name),token);
 }
 if(operation?.error)throw Object.assign(Error('Google Drive gagal menyiapkan ekspor versi.'),{
  reason:'DRIVE_REVISION_EXPORT_FAILED',googleStatus:safeCode(operation.error.status),operationCode:Number.isInteger(operation.error.code)?operation.error.code:undefined,
 });
 if(!operation?.done)throw new RevisionUnavailable('Google Drive masih memproses ekspor versi ini. Coba lagi sebentar.');
 if(typeof operation.response?.downloadUri!=='string'||!operation.response.downloadUri){
  throw new RevisionUnavailable('Google Drive tidak mengirim tautan unduhan untuk versi spreadsheet ini.');
 }
 return operation.response.downloadUri;
}

export async function downloadInventoryRevision(fetchFn,id,revision,token,{pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const url=new URL(drive+encodeURIComponent(id)+'/revisions/'+encodeURIComponent(revision));
 url.searchParams.set('fields','id,exportLinks');
 const data=await driveJson(fetchFn,url.href,token);
 const downloadUri=data.exportLinks?.[xlsx]||await requestRevisionExport(fetchFn,id,revision,token,pause);
 let target=new URL(downloadUri),response;
 for(let hop=0;hop<=4;hop++){
  if(!allowedDownload(target))throw new RevisionUnavailable('Tautan ekspor versi Google Drive tidak didukung.');
  response=await readResponse(fetchFn,target.href,()=>({
   headers:downloadHosts.has(target.hostname)?{Authorization:`Bearer ${token}`}:undefined,
   redirect:'manual',signal:AbortSignal.timeout(20000)
  }));
  if(![301,302,303,307,308].includes(response.status))break;
  const location=response.headers.get('location');
  await response.body?.cancel().catch(()=>{});
  if(!location||hop===4)throw new RevisionUnavailable('Unduhan versi spreadsheet tidak dapat diselesaikan.');
  target=new URL(location,target);
 }
 if(!response.ok||!response.body)throw new RevisionUnavailable('Versi spreadsheet ditemukan tetapi Google Drive belum mengizinkan unduhan.');
 if(/^text\/html\b/i.test(response.headers.get('content-type')||'')){
  await response.body.cancel().catch(()=>{});
  throw new RevisionUnavailable('Google Drive mengembalikan halaman web saat mengunduh versi ini. Periksa akses ekspor XLSX akun WMS.');
 }
 if(Number(response.headers.get('content-length'))>maxBytes){
  await response.body.cancel().catch(()=>{});
  throw new RevisionUnavailable('Ukuran revisi melebihi batas unduhan.');
 }
 const reader=response.body.getReader(),chunks=[];
 let size=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.length;
   if(size>maxBytes)throw new RevisionUnavailable('Ukuran revisi melebihi batas unduhan.');
   chunks.push(value);
  }
 }finally{
  await reader.cancel().catch(()=>{});
  reader.releaseLock();
 }
 const bytes=new Uint8Array(size);
 let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 return bytes.buffer;
}
