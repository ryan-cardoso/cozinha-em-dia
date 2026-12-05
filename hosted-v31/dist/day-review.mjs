import {parseDate} from './calculations.mjs?v=20261205-correcoes';
import {paymentsOf,refundsOf,reductionsOf,remaining} from './finance.mjs?v=20261204-validacao';

// Um resumo curto detecta mudanças após a conferência; não é mecanismo de segurança.
export function daySignature(entries,date,version=2){
 const rows=[];
 for(const item of entries){
  if(item.date===date)rows.push(JSON.stringify(['entry',item.id,item.type,item.description,item.amount,item.category??'',item.dueDate??'']));
  if(version===2&&item.date===date&&item.type==='sale')rows.push(JSON.stringify(['pendingSale',item.id,remaining(item)]));
  if(item.cancellation?.parts){for(const part of reductionsOf(item))if(item.date===date||part.date===date)rows.push(JSON.stringify(['abatimento',item.id,part.date,part.amount]));}
  else if(item.cancellation&&(item.date===date||item.cancellation.date===date))rows.push(JSON.stringify(['cancellation',item.id,item.cancellation.date]));
  for(const p of paymentsOf(item))if(p.date===date)rows.push(JSON.stringify(['payment',item.id,p.id,p.amount,p.fee]));
  for(const p of refundsOf(item))if(p.date===date)rows.push(JSON.stringify(['refund',item.id,p.id,p.amount]));
 }
 const text=rows.sort().join('\n');let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<text.length;i++){const code=text.charCodeAt(i);a=Math.imul(a^code,16777619);b=Math.imul(b^code,2246822519);}
 return `v${version}-${(a>>>0).toString(16).padStart(8,'0')}${(b>>>0).toString(16).padStart(8,'0')}`;
}
export function dayReviewStatus(reviews,entries,date){
 const saved=reviews?.[date];if(!saved)return 'unreviewed';
 if(saved.signature!==daySignature(entries,date,saved.signature?.startsWith('v1-')?1:2)||(saved.status==='noSales'&&entries.some(x=>x.type==='sale'&&x.date===date)))return 'changed';
 return saved.status;
}
export function makeDayReview(entries,date,closedAt=new Date().toISOString()){
 if(!parseDate(date))throw new Error('Data inválida.');
 return {status:entries.some(x=>x.type==='sale'&&x.date===date)?'reviewed':'noSales',signature:daySignature(entries,date),closedAt};
}
export function validateDayReviews(reviews){
 if(reviews===undefined)return true;
 if(!reviews||typeof reviews!=='object'||Array.isArray(reviews)||Object.keys(reviews).length>10000)return false;
 return Object.entries(reviews).every(([date,review])=>parseDate(date)&&review&&['reviewed','noSales'].includes(review.status)&&
  typeof review.signature==='string'&&/^v[12]-[0-9a-f]{16}$/.test(review.signature)&&typeof review.closedAt==='string'&&review.closedAt.length<=80&&Number.isFinite(Date.parse(review.closedAt)));
}
