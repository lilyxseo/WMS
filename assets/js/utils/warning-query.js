import {normalizeTransactionDate} from './transaction-date.js';

const rank={High:1,Medium:2,Low:3};
const text=value=>String(value??'').trim();

export function queryInventoryWarnings(allRows,options={}){
 const severity=text(options.severity),category=text(options.category),source=text(options.source),terms=text(options.search).toLocaleLowerCase('id-ID').split(/\s+/).filter(Boolean);
 let rows=allRows.filter(row=>(!severity||severity==='all'||row.severity===severity)&&(!category||category==='all'||row.category===category)&&(!source||source==='all'||row.source.split(' / ').includes(source))&&terms.every(term=>`${row.sku} ${(row.relatedSkus||[]).join(' ')} ${row.namaBarang} ${row.issue} ${row.location} ${row.evidence} ${(row.occurrences||[]).map(item=>item.evidence).join(' ')}`.toLocaleLowerCase('id-ID').includes(term)));
 const collator=new Intl.Collator('id-ID',{sensitivity:'base',numeric:true});
 const latest=row=>{const candidates=(row.occurrences||[row]).flatMap(item=>{
  const trace=item.deductionTrace;
  return trace?[...(trace.transactions||[]),...(trace.primary?[trace.primary]:[])]:[{eventDate:item.eventDate,row:item.sourceRow,source:row.source}];
 });return candidates.map(item=>({...item,date:normalizeTransactionDate(item.eventDate||item.date).value||''})).filter(item=>item.date).sort((a,b)=>b.date.localeCompare(a.date)||(a.source===b.source?(Number(b.row)||0)-(Number(a.row)||0):0))[0]||{date:'',row:0};};
 const dated=new Map(rows.map(row=>[row,latest(row)]));const date=row=>dated.get(row).date;
 const comparators={sku:(a,b)=>collator.compare(a.sku,b.sku),name:(a,b)=>collator.compare(a.namaBarang,b.namaBarang),category:(a,b)=>collator.compare(a.categoryLabel,b.categoryLabel),newest:(a,b)=>date(b).localeCompare(date(a))||(dated.get(a).source===dated.get(b).source?(Number(dated.get(b).row)||0)-(Number(dated.get(a).row)||0):0),severity:(a,b)=>(rank[a.severity]||9)-(rank[b.severity]||9)};
 const compare=comparators[options.sort]||comparators.severity;rows.sort((a,b)=>compare(a,b)||collator.compare(a.sku,b.sku)||collator.compare(a.id,b.id));
 const total=rows.length,limit=Math.min(100,Math.max(1,parseInt(options.limit,10)||25)),page=Math.min(Math.max(1,Math.ceil(total/limit)),Math.max(1,parseInt(options.page,10)||1));
 return {rows:options.full===true?rows:rows.slice((page-1)*limit,page*limit),total,page,limit};
}
