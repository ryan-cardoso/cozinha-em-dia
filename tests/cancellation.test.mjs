import test from 'node:test';
import assert from 'node:assert/strict';
import {cancelSale,addRefund,financialPeriod,remaining,paymentStatus,cashBalanceAt,cashForecast,detailedResult,applyPayments} from '../dist/finance.mjs';
import {purchaseEstimate,productSalesSummary,purchaseBasedResult} from '../dist/calculations.mjs';
import {remainingGoal} from '../dist/planning.mjs';
import {compareSales} from '../dist/comparison.mjs';
import {calendarEvents} from '../dist/calendar.mjs';
import {makeDayReview,dayReviewStatus} from '../dist/day-review.mjs';
import {dailySaleOverlap} from '../dist/sale-duplicates.mjs';
import {duplicateDraft,filterMovements} from '../dist/movements.mjs';
import {blankState,validateState} from '../dist/db.js';
import {inventoryAt} from '../dist/inventory.mjs';
import {restoreValidatedBackup} from '../dist/restore.mjs';

const sale=()=>({id:'v',type:'sale',description:'Pedido',amount:10000,date:'2020-01-02',settled:false,settledDate:null,dueDate:'2020-01-10',payments:[{id:'p',date:'2020-01-03',amount:4000,fee:200}],costSnapshot:3000,stockSnapshot:{incomplete:false,assumedLoss:false,items:[{ingredientId:'i',qtyBase:500}]}});
const refund=(entry,id,date,amount)=>addRefund(entry,{id,date,amount});

test('cancelamento integral encerra o saldo e devoluções afetam o caixa nas suas datas',()=>{
 const cancelled=cancelSale(sale(),'2020-01-04'),first=refund(cancelled,'r1','2020-01-05',1000),final=refund(first,'r2','2020-01-07',1500);
 assert.equal(paymentStatus(final),'cancelled');assert.equal(remaining(final),0);
 assert.equal(financialPeriod([final],'2020-01-02','2020-01-02').sales,0);
 assert.deepEqual([financialPeriod([final],'2020-01-03','2020-01-03').received,financialPeriod([final],'2020-01-05','2020-01-05').refunds],[3800,1000]);
 assert.equal(cashBalanceAt({openingBalance:0,openingDate:'2020-01-01'},[final],'2020-01-06').value,2800);
 assert.equal(cashBalanceAt({openingBalance:0,openingDate:'2020-01-01'},[final],'2020-01-07').value,1300);
 assert.equal(cashForecast({openingBalance:0,openingDate:'2020-01-01'},[final],'2020-01-10','2020-01-06').value,1300);
 assert.equal(financialPeriod([final],'2020-01-01','2020-01-31').pendingSales,0);
 assert.equal(detailedResult([final],'2020-01-01','2020-01-31').value,-3200);
});
test('impede devolução em excesso, datas inválidas, duplicidade e novos recebimentos',()=>{
 const initial=cancelSale(sale(),'2020-01-04');
 assert.throws(()=>cancelSale(sale(),'2020-01-02'));assert.throws(()=>cancelSale(initial,'2020-01-04'));
 assert.throws(()=>refund(initial,'r','2020-01-03',100));assert.throws(()=>refund(initial,'r','2020-01-05',4001));
 const next=refund(initial,'r','2020-01-05',1000);
 assert.throws(()=>refund(next,'r','2020-01-06',100));assert.throws(()=>refund(next,'r2','2020-01-06',3001));
 assert.throws(()=>applyPayments(next,[]));
});
test('metas, comparações e relatórios excluem a venda cancelada do faturamento',()=>{
 const cancelled=cancelSale(sale(),'2020-01-04'),active={...sale(),id:'v2',amount:8000,payments:[],costSnapshot:2000},purchase={id:'c',type:'purchase',date:'2020-01-02',amount:1000};
 const rows=[cancelled,active,purchase];assert.equal(purchaseEstimate(rows,'2020-01-10').sales,8000);
 assert.equal(purchaseBasedResult(rows,'2020-01-01','2020-01-31').revenue,8000);
 assert.equal(productSalesSummary(rows,'2020-01-01','2020-01-31').trackedRevenue,8000);
 assert.equal(compareSales(rows,'month','2020-01-10','2020-01-10').now.total,8000);
 assert.equal(remainingGoal({openWeekdays:[1,2,3,4,5]},[],{},'2020-01-10'),null); // sem metas configuradas
 assert.equal(remainingGoal({openWeekdays:[1,2,3,4,5]},rows,{goals:{},rate:3000,fixed:10000},'2020-01-10').sales,8000);
 assert.equal(dailySaleOverlap([cancelled],{date:'2020-01-02',declaredTotal:true}),null);
 assert.equal(filterMovements(rows,{status:'cancelled'}).length,1);assert.equal(filterMovements(rows,{status:'open'}).length,2);
 assert.equal(duplicateDraft(cancelled,'2020-01-05').cancellation,undefined);
});
test('calendário e conferência refletem cancelamento e devolução',()=>{
 const before=sale(),review=makeDayReview([before],'2020-01-02'),cancelled=refund(cancelSale(before,'2020-01-04'),'r','2020-01-05',4000);
 assert.equal(dayReviewStatus({'2020-01-02':review},[cancelled],'2020-01-02'),'changed');
 assert.equal(calendarEvents([cancelled],'2020-01-04').some(x=>x.kind==='cancelamento'),true);
 assert.equal(calendarEvents([cancelled],'2020-01-05').find(x=>x.kind==='devolucao').refund.amount,4000);
 assert.equal(calendarEvents([cancelled],'2020-01-10').some(x=>x.kind==='previsao'),false);
});
test('backup valida cancelamento e conserva estoque de encomenda já entregue',async()=>{
 const state=blankState(),base=sale();state.ingredients=[{id:'i',name:'Farinha',kind:'weight',yieldRate:10000}];
 state.inventoryAdjustments=[{id:'a',ingredientId:'i',kind:'count',date:'2020-01-01',qtyBase:2000}];
 const original={...base,orderId:'o',stockDate:'2020-01-04',stockRecordedAt:'2020-01-04T12:00:00Z'};
 state.entries=[refund(cancelSale(original,'2020-01-05'),'r','2020-01-06',2000)];
 state.orders=[{id:'o',description:'Pedido',customer:'Ana',notes:'',deliveryDate:'2020-01-04',time:'',total:10000,status:'cancelled',completedDate:'2020-01-04',completedAt:'2020-01-04T12:00:00Z',saleId:'v',productId:null,productQty:null,productMeasure:null}];
 assert.equal(validateState(state),true);assert.equal(inventoryAt('i',state.entries,state.inventoryAdjustments,'2020-01-07').quantity,1500);
 const restored=await restoreValidatedBackup({format:'cozinha-em-dia-backup',version:1,data:state},1,async()=>{});assert.equal(restored.entries[0].cancellation.refunds[0].amount,2000);
 state.entries[0].cancellation.refunds[0].amount=4001;assert.equal(validateState(state),false);
 state.entries[0].cancellation.refunds[0].amount=2000;state.orders[0].status='done';assert.equal(validateState(state),false);
});
test('cancelamento antes da entrega não inventa custo nem baixa de estoque',()=>{
 const state=blankState(),pending={...sale(),orderId:'o',stockDate:null,stockRecordedAt:null};
 const cancelled=cancelSale(pending,'2020-01-04');
 assert.equal(detailedResult([cancelled],'2020-01-01','2020-01-31').costs,0);
 state.entries=[cancelled];state.orders=[{id:'o',description:'Pedido',customer:'',notes:'',deliveryDate:'2020-01-05',time:'',total:10000,status:'cancelled',completedDate:null,completedAt:null,saleId:'v',productId:null,productQty:null,productMeasure:null}];
 assert.equal(validateState(state),true);
 assert.equal(inventoryAt('i',[cancelled],[{id:'c',ingredientId:'i',kind:'count',date:'2020-01-01',qtyBase:2000}],'2020-01-10').quantity,2000);
});
