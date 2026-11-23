/** Identifica custos congelados em vendas que uma alteração anterior pode influenciar. */
export function historyImpact(before, after, entries){
 const sources = record => {
  if(!record)return [];
  if(record.type==='purchase'){
   const own=record.ingredientId?[{ingredientId:record.ingredientId,date:record.date,created:record.created||'',amount:record.amount,qty:record.quantityBase}]:[];
   return own.concat((record.lines||[]).filter(x=>x.ingredientId).map(x=>({ingredientId:x.ingredientId,date:record.date,created:record.created||'',amount:x.amount,qty:x.quantityBase})));
  }
  if(record.type==='sale'){const date=record.stockDate===undefined?record.date:record.stockDate;return date?(record.stockSnapshot?.items||[]).map(x=>({ingredientId:x.ingredientId,date,created:record.stockRecordedAt||record.created||'',qty:x.qtyBase})):[];}
  if((record.kind==='count'||record.kind==='loss')&&record.ingredientId)return [{ingredientId:record.ingredientId,date:record.date,created:record.created||'',kind:record.kind,qty:record.qtyBase,value:record.totalCost??null}];
  return [];
 };
 const previous=sources(before),next=sources(after);
 const fingerprint=records=>JSON.stringify(records.map(x=>JSON.stringify(x)).sort());
 if(fingerprint(previous)===fingerprint(next))return {count:0};
 const earliest=new Map();for(const item of [...previous,...next]){
  if(!item.ingredientId||!item.date)continue;
  const current=earliest.get(item.ingredientId);
  if(!current||item.date<current.date||(item.date===current.date&&(!item.created||(current.created&&item.created<current.created))))earliest.set(item.ingredientId,{date:item.date,created:item.created});
 }
 const excluded=new Set([before?.type==='sale'?before.id:null,after?.type==='sale'?after.id:null]);
 const affected=entries.filter(entry=>entry.type==='sale'&&!excluded.has(entry.id)&&Number.isSafeInteger(entry.costSnapshot)&&
  (entry.stockSnapshot?.items||[]).some(item=>{const source=earliest.get(item.ingredientId);return source&&(entry.date>source.date||entry.date===source.date&&(!entry.created||!source.created||entry.created>=source.created));}));
 return {count:affected.length,first:affected.map(x=>x.date).sort()[0]||null};
}
