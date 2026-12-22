// Dedicated Control Center command API; no access to arbitrary tables or URLs.
const SOURCES = new Set(['kartu_stok','barang_masuk','barang_keluar','bulky','netsuite','rpl']);
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function authorized(request,env){
  const expected=env?.CONTROL_CENTER_SYNC_TOKEN;
  const provided=/^Bearer ([A-Za-z0-9_-]{32,128})$/i.exec(request.headers.get('authorization')||'')?.[1];
  if(typeof expected!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(expected)||!provided||expected===env?.CONTROL_CENTER_STATUS_TOKEN||expected===env?.INVENTORY_SYNC_SECRET) return false;
  const encoder=new TextEncoder();
  const [a,b]=await Promise.all([expected,provided].map(async val=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(val)))));
  let mismatch=0; for(let i=0;i<a.length;i++) mismatch|=a[i]^b[i];
  return mismatch===0;
}
async function readBody(req){
  const reader=req.body?.getReader(); if(!reader)throw new Error('empty');
  const decoder=new TextDecoder(); let bytes=0,text='';
  try {
    for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>512){await reader.cancel();throw new Error('large');}text+=decoder.decode(value,{stream:true});}
    return JSON.parse(text+decoder.decode());
  }finally{reader.releaseLock();}
}
export function makeControlCenterSyncHandler(services){
  return async ({request,env})=>{
    if(request.method!=='POST')return json({success:false,reason:'METHOD_NOT_ALLOWED'},405);
    if(!await authorized(request,env))return json({success:false,reason:'UNAUTHORIZED'},401);
    if(new URL(request.url).search||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json({success:false,reason:'INVALID_REQUEST'},400);
    let body;try{body=await readBody(request);}catch{return json({success:false,reason:'INVALID_REQUEST'},400);}
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!SOURCES.has(body.source)||!Object.hasOwn(services,body.source)||typeof services[body.source]!=='function')return json({success:false,reason:'INVALID_SOURCE'},400);
    const source=body.source;
    try{
      // Preserve WMS engine's DB lock, size guard and standard mirror behaviour.
      // Never expose full reconciliation flags or source data to this caller.
      const result=await services[source](env,{forceFull:false,automatic:false});
      if(result?.skipped===true)return json({success:false,source,reason:'SYNC_ALREADY_RUNNING'},409);
      if(result?.success!==true)return json({success:false,source,reason:'SYNC_FAILED'},502);
      const output={success:true,source,noChanges:result.noChanges===true};
      for(const key of ['sourceRows','inserted','updated','deleted','unchanged','invalidRows','durationMs']){
        if(Number.isSafeInteger(result[key])&&result[key]>=0)output[key]=result[key];
      }
      return json(output);
    }catch{return json({success:false,source,reason:'SYNC_FAILED'},502);}
  };
}
