import {getRequestRole} from './_authz.js';
import {loadSheetWarnings} from './_warning-sheets.js';
import {consolidateOutboundWarnings,groupRepeatedWarnings,queryInventoryWarnings,summarizeInventoryWarnings} from './_inventory-warnings.js';

const headers = {'Cache-Control':'private, no-store'};

export async function onRequestGet({request,env}) {
  if (!(await getRequestRole(request,env))) {
    return Response.json({success:false,message:'Sesi tidak valid'},{status:401,headers});
  }
  try {
    const options = Object.fromEntries(new URL(request.url).searchParams);
    const result = await loadSheetWarnings(env,{full:true});
    const rows = groupRepeatedWarnings(consolidateOutboundWarnings(result.rows));
    return Response.json({
      ...result,...queryInventoryWarnings(rows,{...options,full:options.full === 'true'}),
      success:true,source:'google_sheets',summary:summarizeInventoryWarnings(rows),
    },{headers});
  } catch (error) {
    console.warn('[InventoryWarnings]',error.message);
    return Response.json({success:false,message:'Pemeriksaan Google Sheets gagal. '+error.message},{status:502,headers});
  }
}
