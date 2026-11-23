import test from 'node:test';
import assert from 'node:assert/strict';
import {cancelSale,addRefund,correctRefund,remaining,availableRefund,saleRevenue,paymentStatus,applyPayments,financialPeriod,cashForecast,validAdjustment,isCancelled,detailedResult} from '../dist/finance.mjs';
import {calendarEvents} from '../dist/calendar.mjs';
import {makeDayReview,dayReviewStatus} from '../dist/day-review.mjs';
import {detailedSalesRate} from '../dist/calculations.mjs';
import {dailySaleOverlap} from '../dist/sale-duplicates.mjs';
import {blankState,validateState} from '../dist/db.js';
import {restoreValidatedBackup} from '../dist/restore.mjs';
const sale=(paid=8000)=>({id:'v',type:'sale',description:'Almoço',date:'2026-01-29',amount:10000,settled:false,settledDate:null,dueDate:'2026-02-04',costSnapshot:2800,payments:[{id:'p',date:'2026-01-30',amount:paid,fee:100}]});
const partial=(paid=8000)=>cancelSale(sale(paid),'2026-01-31',3000);
const february=entry=>financialPeriod([entry],'2026-02-01','2026-02-28');
const corrected=(entry,date,amount)=>correctRefund(entry,'r',{date,amount,reason:'Conferência',changedOn:'2026-02-08'});

test('abatimento reduz faturamento e meta sem inventar uma saída de caixa',()=>{
 const entry=partial(),bounds=['2026-01-01','2026-01-31'];
 assert.equal(isCancelled(entry),false);assert.equal(saleRevenue(entry),7000);
 assert.equal(availableRefund(entry),1000);assert.equal(remaining(entry),0);
 const report=financialPeriod([entry],...bounds);
 assert.equal(report.sales,7000);assert.equal(report.received,7900);assert.equal(report.refunds,0);
 assert.equal(detailedResult([entry],...bounds).value,4100);
 assert.equal(detailedSalesRate([entry],'2026-01-31').revenue,7000);
 assert.equal(dailySaleOverlap([entry],{date:entry.date,declaredTotal:true}).total,7000);
});
test('saldo parcial recebe somente o valor restante e preserva recebimentos anteriores',()=>{
 const entry=partial(4000),extra={id:'q',amount:3000,date:'2026-02-04',fee:0};
 assert.equal(remaining(entry),3000);assert.equal(availableRefund(entry),0);
 assert.equal(cashForecast({openingBalance:0,openingDate:'2026-01-01'},[entry],extra.date,'2026-01-31').value,6900);
 const done=applyPayments(entry,[...entry.payments,extra]);
 assert.equal(paymentStatus(done),'complete');assert.equal(remaining(done),0);assert.equal(february(done).received,3000);
 assert.throws(()=>applyPayments(entry,[extra]));assert.throws(()=>applyPayments(entry,[...entry.payments,{...extra,amount:3001}]));
 assert.throws(()=>applyPayments(entry,[...entry.payments,{...extra,date:'2026-01-30'}]));
});
test('corrigir, mover e anular devoluções recalcula o caixa e pede nova conferência nos dias afetados',()=>{
 const base=partial(),first=addRefund(base,{id:'r',date:'2026-01-31',amount:800});
 const dates=['2026-01-31','2026-02-01'],reviews=Object.fromEntries(dates.map(d=>[d,makeDayReview([first],d)]));
 const next=corrected(first,'2026-02-01',350);
 assert.equal(availableRefund(next),650);assert.equal(february(next).refunds,350);
 assert.equal(financialPeriod([next],dates[0],dates[0]).refunds,0);
 for(const date of dates)assert.equal(dayReviewStatus(reviews,[next],date),'changed');
 assert.equal(calendarEvents([next],dates[0]).find(x=>x.kind==='cancelamento').reduction.amount,3000);
 assert.equal(calendarEvents([next],dates[1]).find(x=>x.kind==='devolucao').refund.amount,350);
 assert.equal(next.cancellation.refunds[0].history[0].amount,800);
 const voided=corrected(next,'2026-02-01',0);
 assert.equal(availableRefund(voided),1000);assert.equal(february(voided).refunds,0);assert.equal(voided.cancellation.refunds[0].history.length,2);
 assert.equal(calendarEvents([voided],dates[1]).some(x=>x.kind==='devolucao'),false);
 assert.throws(()=>corrected(voided,'2026-02-01',1001));
});
test('novo abatimento libera crédito apenas a partir da sua data e só o último encerra a venda',()=>{
 const a=partial(),b=cancelSale(a,'2026-02-03',2000),c=addRefund(b,{id:'r',date:'2026-02-04',amount:2500});
 assert.throws(()=>corrected(c,'2026-02-01',2500));assert.throws(()=>cancelSale(b,'2026-02-02',1));
 assert.throws(()=>cancelSale(b,'2026-02-03',5001));assert.throws(()=>cancelSale(a,'2026-01-32',5));
 const final=cancelSale(c,'2026-02-06');
 assert.equal(saleRevenue(final),0);assert.equal(availableRefund(final),5500);assert.equal(paymentStatus(final),'cancelled');
 assert.deepEqual(final.cancellation.parts.map(x=>x.amount),[3000,2000,5000]);
});
test('encomenda aberta com abatimento e backup 0.9 com cancelamento integral continuam válidos',async()=>{
 const state=blankState(),order={id:'o',description:'Almoço',customer:'',notes:'',deliveryDate:'2026-02-02',time:'',total:10000,status:'open',completedDate:null,saleId:'v',productId:null,productQty:null,productMeasure:null};
 state.entries=[{...partial(),orderId:'o',stockDate:null}];state.orders=[order];
 assert.equal(validateState(state),true);
 const legacy={...sale(),cancellation:{date:'2026-02-02',refunds:[{id:'r',date:'2026-02-03',amount:500}]}};
 state.entries=[legacy];state.orders=[];
 const restored=await restoreValidatedBackup({format:'cozinha-em-dia-backup',version:1,data:state},0,async()=>{});
 assert.equal(isCancelled(restored.entries[0]),true);
 assert.equal(validAdjustment(corrected(restored.entries[0],'2026-02-04',100)),true);
});
test('rejeita histórico de correção inválido e identificadores de devolução repetidos',()=>{
 const prior=addRefund(partial(),{id:'r',date:'2026-02-01',amount:500});
 assert.throws(()=>addRefund(prior,{id:'r',date:'2026-02-02',amount:100}));
 const next=corrected(prior,'2026-02-02',400);
 next.cancellation.refunds[0].history[0].reason=' ';
 assert.equal(validAdjustment(next),false);
});
