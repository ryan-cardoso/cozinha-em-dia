import test from 'node:test';
import assert from 'node:assert/strict';
import {orderSale,ordersOnDate} from '../dist/orders.mjs';
import {financialPeriod,remaining} from '../dist/finance.mjs';
import {inventoryAt} from '../dist/inventory.mjs';
import {weightedIngredientPrice} from '../dist/costing.mjs';
import {blankState,validateState} from '../dist/db.js';
import {duplicateDraft} from '../dist/movements.mjs';
import {restoreValidatedBackup} from '../dist/restore.mjs';
import {historyImpact} from '../dist/history-impact.mjs';

const ingredient={id:'i',name:'Farinha',kind:'weight',yieldRate:10000};
const product={id:'p',name:'Bolo',price:10000,cost:null,saleMeasure:'unit',recipe:{yieldQty:1,components:[{ingredientId:'i',qtyBase:500}]}};
const count={id:'c',ingredientId:'i',kind:'count',date:'2020-01-01',qtyBase:2000,totalCost:2000};
const order={id:'o',description:'Bolo',customer:'Ana',notes:'',deliveryDate:'2020-01-05',time:'15:30',total:10000,status:'open',completedDate:null,saleId:null,productId:'p',productQty:1,productMeasure:'unit'};

test('pedido não vira venda até confirmação; sinal é recebimento parcial da mesma venda',()=>{
 assert.equal(financialPeriod([], '2020-01-01','2020-01-31').sales,0);
 const sale=orderSale(order,{id:'v',date:'2020-01-02',amount:10000,deposit:2000,paymentId:'pag'},{products:[product],ingredients:[ingredient],adjustments:[count]});
 assert.equal(sale.orderId,'o');assert.equal(sale.stockDate,null);assert.equal(remaining(sale),8000);
 const sums=financialPeriod([sale],'2020-01-01','2020-01-31');assert.equal(sums.sales,10000);assert.equal(sums.received,2000);assert.equal(sums.pendingSales,8000);
 assert.throws(()=>orderSale({...order,saleId:'v'},{id:'v2',date:'2020-01-02',amount:10000}));
 assert.throws(()=>orderSale(order,{id:'v',date:'2020-01-02',amount:10000,deposit:10001,paymentId:'pag'}));
});
test('estoque só diminui na data em que a encomenda foi entregue',()=>{
 const sale=orderSale(order,{id:'v',date:'2020-01-02',amount:10000},{products:[product],ingredients:[ingredient],adjustments:[count]});
 assert.equal(inventoryAt('i',[sale],[count],'2020-01-06').quantity,2000);
 assert.equal(weightedIngredientPrice('i',[sale],[count],'2020-01-06').quantityBase,2000);
 sale.stockDate='2020-01-05';
 assert.equal(inventoryAt('i',[sale],[count],'2020-01-04').quantity,2000);
 assert.equal(inventoryAt('i',[sale],[count],'2020-01-05').quantity,1500);
 assert.equal(weightedIngredientPrice('i',[sale],[count],'2020-01-05').quantityBase,1500);
});
test('backup valida vínculo único, pedido entregue e compatibilidade com dados antigos',()=>{
 const sale=orderSale(order,{id:'v',date:'2020-01-02',amount:10000},{products:[product],ingredients:[ingredient],adjustments:[count]});
 const state=blankState();state.products=[product];state.ingredients=[ingredient];state.inventoryAdjustments=[count];state.entries=[sale];state.orders=[{...order,saleId:'v'}];
 assert.equal(validateState(state),true);
 state.orders[0].status='done';state.orders[0].completedDate='2020-01-05';assert.equal(validateState(state),false);
 state.entries[0].stockDate='2020-01-05';assert.equal(validateState(state),true);
 state.orders[0].completedAt='2020-01-05T12:00:00.000Z';assert.equal(validateState(state),false);
 state.entries[0].stockRecordedAt=state.orders[0].completedAt;assert.equal(validateState(state),true);
 state.orders[0].productMeasure='weight';assert.equal(validateState(state),false);
 state.orders[0].productMeasure='unit';assert.equal(validateState(state),true);
 state.orders[0].saleId='inexistente';assert.equal(validateState(state),false);
 delete state.orders;state.entries=[];assert.equal(validateState(state),true);
});
test('calendário ignora canceladas e repetição não mantém vínculo de encomenda',()=>{
 const data=[order,{...order,id:'x',status:'cancelled'}];assert.equal(ordersOnDate(data,'2020-01-05').length,1);
 const copy=duplicateDraft({id:'v',type:'sale',orderId:'o',stockDate:null,date:'2020-01-02'},'2020-01-03');
 assert.equal(copy.orderId,undefined);assert.equal(copy.stockDate,undefined);
 assert.equal(copy.stockRecordedAt,undefined);
});
test('pedido com venda cancelado preserva recebimento e não consome estoque',()=>{
 const sale=orderSale(order,{id:'v',date:'2020-01-02',amount:10000,deposit:2000,paymentId:'pag'},{products:[product],ingredients:[ingredient],adjustments:[count]});
 const state=blankState();state.products=[product];state.ingredients=[ingredient];state.entries=[sale];state.orders=[{...order,status:'cancelled',saleId:'v'}];
 assert.equal(validateState(state),true);assert.equal(inventoryAt('i',[sale],[count],'2020-01-06').quantity,2000);assert.equal(remaining(sale),8000);
 assert.throws(()=>orderSale(state.orders[0],{id:'v2',date:'2020-01-02',amount:10000}));
});
test('entrega retroativa identifica vendas posteriores sem alterar seus custos',()=>{
 const pending=orderSale(order,{id:'v',date:'2020-01-02',amount:10000},{products:[product],ingredients:[ingredient],adjustments:[count]});
 const later={id:'v2',type:'sale',date:'2020-01-10',costSnapshot:500,stockSnapshot:{items:[{ingredientId:'i',qtyBase:500}]}};
 const impacted=historyImpact(pending,{...pending,stockDate:'2020-01-05'},[pending,later]);
 assert.equal(impacted.count,1);assert.equal(later.costSnapshot,500);
});
test('restauração conserva encomenda, vínculo e sinal sem criar nova venda',async()=>{
 const sale=orderSale(order,{id:'v',date:'2020-01-02',amount:10000,deposit:2000,paymentId:'pag'},{products:[product],ingredients:[ingredient],adjustments:[count]});
 const state=blankState();state.products=[product];state.ingredients=[ingredient];state.entries=[sale];state.orders=[{...order,saleId:'v'}];
 const restored=await restoreValidatedBackup({format:'cozinha-em-dia-backup',version:1,data:state},1,async()=>{});
 assert.equal(restored.orders[0].saleId,'v');assert.equal(restored.entries.length,1);assert.equal(remaining(restored.entries[0]),8000);
});
test('contagem feita antes da entrega no mesmo dia precede o consumo da encomenda',()=>{
 const sale=orderSale(order,{id:'v',date:'2020-01-02',amount:10000},{products:[product],ingredients:[ingredient],adjustments:[count]});
 sale.created='2020-01-02T08:00:00.000Z';sale.stockDate='2020-01-05';sale.stockRecordedAt='2020-01-05T15:00:00.000Z';
 const morning={...count,id:'c2',date:'2020-01-05',created:'2020-01-05T10:00:00.000Z',qtyBase:1000,totalCost:1000};
 assert.equal(inventoryAt('i',[sale],[count,morning],'2020-01-05').quantity,500);
 assert.equal(weightedIngredientPrice('i',[sale],[count,morning],'2020-01-05').quantityBase,500);
});
