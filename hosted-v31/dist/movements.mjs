import {paymentStatus} from './finance.mjs?v=20261204-validacao';
const normal=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function filterMovements(entries,{query='',type='',status='',from='',to='',category=''}={}){
 const search=normal(query.trim());return entries.filter(entry=>{
  if(type&&entry.type!==type)return false;
  if(category&&(entry.type!=='expense'||(category==='none'?!!entry.category:entry.category!==category)))return false;
  if(from&&entry.date<from||to&&entry.date>to)return false;
  const payment=paymentStatus(entry);if(status==='open'&&(payment==='complete'||payment==='cancelled')||status==='partial'&&payment!=='partial'||status==='complete'&&payment!=='complete'||status==='cancelled'&&payment!=='cancelled')return false;
  if(search&&!normal(`${entry.description} ${entry.date}`).includes(search))return false;
  return true;
 });
}
export function duplicateDraft(entry,date){const copy=structuredClone(entry);delete copy.id;delete copy.created;delete copy.payments;delete copy.cancellation;delete copy.stockSnapshot;delete copy.orderId;delete copy.stockDate;delete copy.stockRecordedAt;delete copy.costSnapshot;copy.date=date;copy.dueDate=null;copy.settled=false;copy.settledDate=null;return copy;}
