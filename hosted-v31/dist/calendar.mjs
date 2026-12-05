import {paymentsOf,remaining,refundsOf,reductionsOf} from './finance.mjs?v=20261204-validacao';
import {parseDate,todayISO} from './calculations.mjs?v=20261205-correcoes';
export function calendarGrid(iso){
 const d=parseDate(iso);if(!d)throw new Error('Data inválida');const year=d.getFullYear(),month=d.getMonth();
 const first=new Date(year,month,1,12),offset=(first.getDay()+6)%7,start=new Date(first);start.setDate(1-offset);
 return Array.from({length:42},(_,index)=>{const x=new Date(start);x.setDate(start.getDate()+index);return {date:todayISO(x),inMonth:x.getMonth()===month};});
}
export function calendarEvents(entries,date){
 const out=[];
 for(const entry of entries){
  if(entry.date===date)out.push({entry,kind:'ocorrencia'});
  for(const p of paymentsOf(entry))if(p.date===date&&(entry.date!==date||Array.isArray(entry.payments)))out.push({entry,kind:'liquidacao',payment:p});
  for(const reduction of reductionsOf(entry))if(reduction.date===date)out.push({entry,kind:'cancelamento',reduction});
  for(const refund of refundsOf(entry))if(refund.date===date)out.push({entry,kind:'devolucao',refund});
  if(remaining(entry)>0&&entry.dueDate===date&&entry.date!==date)out.push({entry,kind:'previsao'});
 }
 return out;
}
