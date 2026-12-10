import {readFile,appendFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const project=process.env.SUPABASE_PROJECT_REF,token=process.env.SUPABASE_ACCESS_TOKEN;if(!project||!token)throw Error('Snapshot deployment configuration unavailable');
const base=`https://api.supabase.com/v1/projects/${project}`;
async function manage(path,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error(`Snapshot management operation failed (${response.status})`);const text=await response.text();return text.trim()?JSON.parse(text):[];}
const sql=query=>manage('/database/query',{query}),literal=value=>"'"+String(value).replaceAll("'","''")+"'";
const output=async(name,value)=>{if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,name+'='+JSON.stringify(value)+'\n');};
const migration=(await Promise.all(['20261021000000_warning_snapshot.sql','20261030010000_warning_observations.sql','20261030020000_outbound_from_warning.sql','20261030030000_negative_stock_deduction_trace.sql','20261103000000_outbound_location_inbound_review.sql','20261127000000_warning_outbound_missing_stock_location.sql'].map(file=>readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8')))).join('\n');
const stateTests=`begin;delete from public.inventory_warning_snapshot;insert into public.inventory_warning_snapshot(id) values(true);
do $$declare owner uuid:=gen_random_uuid();other uuid:=gen_random_uuid();sample jsonb;begin
 if not public.warning_snapshot_claim(owner) or public.warning_snapshot_claim(other) then raise exception 'Concurrent claim';end if;
 sample:=jsonb_build_object('rows','[{"sku":"TEST"}]'::jsonb,'verification','[{"ready":true}]'::jsonb,'partial',true,'checkedAt',now());
 if not public.warning_snapshot_publish(owner,sample) then raise exception 'Initial verified partial snapshot unavailable';end if;
 if not public.warning_snapshot_claim(other) then raise exception 'Lease release';end if;
 if public.warning_snapshot_publish(other,jsonb_set(sample,'{rows}','[]')) then raise exception 'Partial replaced existing snapshot';end if;
 if (select jsonb_array_length(payload->'rows') from public.inventory_warning_snapshot where id)<>1 then raise exception 'Previous snapshot lost';end if;
 if not public.warning_snapshot_claim(other) then raise exception 'Lease release after partial';end if;
 sample:=sample||jsonb_build_object('partial',false,'verification',
  (select jsonb_agg(jsonb_build_object('ready',true)) from generate_series(1,5)));
 if not public.warning_snapshot_publish(other,sample) then raise exception 'Complete snapshot unavailable';end if;
 if exists(select 1 from public.inventory_warning_snapshot where id and (payload is distinct from sample or observed_payload is not null))
 then raise exception 'Complete snapshot payload duplicated';end if;
end$$;rollback;`;
if(process.argv.includes('--inspect')){
 await sql('begin;'+migration+'rollback;');
 // Install only the service-only read RPC for source verification; no data writes.
 await sql(migration.slice(migration.indexOf('create or replace function public.inventory_warning_detection_data()')));
 const {loadInventoryWarnings}=await import('../functions/api/_inventory-warnings.js');
 const keys=await manage('/api-keys?reveal=true'),key=keys.find(item=>item.api_key?.startsWith('sb_secret_'))?.api_key;if(!key)throw Error('Snapshot data credential unavailable');
 const result=await loadInventoryWarnings({SUPABASE_URL:`https://${project}.supabase.co`,SUPABASE_SECRET_KEY:key,WMS_WARNING_ATOMIC_READ:'true'},{full:true});
 const health=await sql("select source,status,last_success_at,locked_at,source_version is not null as has_version from public.inventory_sync_status where source in ('kartu_stok','rpl','bulky','barang_masuk','barang_keluar') order by source");
 const proof=await fetch(`https://${project}.supabase.co/rest/v1/rpc/inventory_warning_snapshot_signatures`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:'{}'});
 const signatures=await proof.json().catch(()=>[]);
 await output('health',{sync:health,proofStatus:proof.status,proofSources:Array.isArray(signatures)?signatures.map(item=>({source:item.source,rowCount:item.row_count,hasHash:!!item.content_version})):[]});
 await output('result',{mode:'inspect',ready:result.verification.filter(item=>item.ready).length,total:result.summary.total,nameConflicts:result.summary.byCategory.NAME_MISMATCH,partial:result.partial,sources:result.verification.map(item=>({source:item.source,ready:item.ready,readCode:item.readCode,reason:item.reason}))});
 console.log('Read-only snapshot detection inspected; schema changes rolled back.');
}else if(process.argv.includes('--configure')){
 await sql(migration);await sql(stateTests);
 const existing=await sql("select decrypted_secret from vault.decrypted_secrets where name='wms_warning_snapshot_secret' limit 1"),secret=existing[0]?.decrypted_secret||randomBytes(32).toString('hex');
 if(!existing.length)await sql(`select vault.create_secret(${literal(secret)},'wms_warning_snapshot_secret')`);
 const endpoint=`https://${project}.supabase.co/functions/v1/warning-snapshot`;
 await sql(`do $$
 declare endpoint_id uuid;
 begin
  select id into endpoint_id from vault.secrets where name='wms_warning_snapshot_url';
  if endpoint_id is null then
   perform vault.create_secret(${literal(endpoint)},'wms_warning_snapshot_url');
  else
   perform vault.update_secret(endpoint_id,new_secret := ${literal(endpoint)});
  end if;
 end$$`);
 const keys=await manage('/api-keys?reveal=true'),key=keys.find(item=>item.api_key?.startsWith('sb_secret_'))?.api_key;if(!key)throw Error('Snapshot data credential unavailable');
 await manage('/secrets',[{name:'WMS_WARNING_SNAPSHOT_SECRET',value:secret},{name:'WMS_WARNING_SNAPSHOT_DATA_KEY',value:key}]);
 console.log('Private snapshot schema and retention tests ready. No inventory data or notifications modified.');
}else{
 const secret=(await sql("select decrypted_secret from vault.decrypted_secrets where name='wms_warning_snapshot_secret' limit 1"))[0]?.decrypted_secret;if(!secret)throw Error('Snapshot authentication unavailable');
 const endpoint=`https://${project}.supabase.co/functions/v1/warning-snapshot`,denied=await fetch(endpoint,{method:'POST'});if(denied.status!==401)throw Error('Snapshot worker must reject anonymous calls');
 const before=(await sql('select published_at from public.inventory_warning_snapshot where id'))[0]?.published_at;
 // Repair or install the schedule before the verification call. A failed
 // immediate refresh must not leave the scheduled worker disabled.
 await sql("do $$declare existing_job bigint; begin select jobid into existing_job from cron.job where jobname='wms-warning-snapshot'; if existing_job is null then perform cron.schedule('wms-warning-snapshot','2,32 0-10 * * *','select public.dispatch_warning_snapshot()'); else perform cron.alter_job(existing_job,schedule:='2,32 0-10 * * *',command:='select public.dispatch_warning_snapshot()',active:=true); end if; end$$");
 const readState=async()=>(await sql("select jsonb_build_object('stored',payload is not null,'publishedAt',published_at,'attemptedAt',last_attempt_at,'rows',jsonb_array_length(payload->'rows'),'nameConflicts',payload->'summary'->'byCategory'->'NAME_MISMATCH','sameNameDifferentSku',payload->'summary'->'byCategory'->'SAME_NAME_DIFFERENT_SKU','ready',(select count(*) from jsonb_array_elements(payload->'verification') v where v->>'ready'='true'),'partial',payload->'partial','schedule',(select schedule from cron.job where jobname='wms-warning-snapshot' and active),'last_error',last_error) as state from public.inventory_warning_snapshot where id"))[0]?.state;
 let state;
 for(let attempt=0;attempt<3;attempt++){
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-WMS-Snapshot-Secret':secret},body:'{}',signal:AbortSignal.timeout(120000)}).catch(()=>null);
  const result=response ? await response.json().catch(()=>({})) : {code:'WORKER_REQUEST_UNAVAILABLE'};
  state=await readState();
  if(state?.stored&&state?.schedule&&state.publishedAt&&(!before||Date.parse(state.publishedAt)>Date.parse(before)))break;
  console.warn('Snapshot publication not yet verified',JSON.stringify({http:response?.status,status:result.status||result.code,ready:result.ready,unavailableSources:result.unavailableSources,attemptedAt:state?.attemptedAt,lastError:state?.last_error}));
  if(response&&!response.ok&&response.status!==503)break;
  if(attempt<2)await new Promise(resolve=>setTimeout(resolve,15000));
 }
 await output('result',state);
 if(!state?.stored||!state?.schedule||!state.publishedAt||(before&&Date.parse(state.publishedAt)<=Date.parse(before)))throw Error('A new warning snapshot was not published; inspect the refresh diagnostics.');
 console.log('A newer server warning snapshot was published and its schedule is active.');
}
