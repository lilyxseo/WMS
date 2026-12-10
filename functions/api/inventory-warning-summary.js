import {onRequestGet as readWarnings} from './inventory-warnings.js';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  url.search = '?limit=1';
  const response = await readWarnings({...context,request:new Request(url,context.request)});
  if (!response.ok) return response;
  const {source,summary,partial,checkedAt} = await response.json();
  return Response.json({success:true,source,summary:{...summary,warningCount:summary.total},partial,checkedAt},{headers:response.headers});
}
