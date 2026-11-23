import test from 'node:test';import assert from 'node:assert/strict';
import {purchaseEstimate,goalFromEntries,recipeCost,receiptHints,latestIngredientPrice,unitInfo} from '../dist/calculations.mjs';
const entry=(type,amount,date,rest={})=>({id:'x',type,amount,date,created:date,...rest});
test('estimativa usa compras e vendas lançadas no mês, sem inventar gasto ausente',()=>{
 const a=[entry('sale',100000,'2026-11-01'),entry('purchase',40000,'2026-11-02'),entry('purchase',5000,'2026-11-03',{estimateEligible:false}),entry('purchase',80000,'2026-10-31')];
 const m=purchaseEstimate(a,'2026-11-11');assert.equal(m.rate,4000);assert.equal(m.purchases,40000);
 const out=goalFromEntries({fixedMonthly:300000,days:25,variableRate:null,ownerGoal:null,profitGoal:null},a,'2026-11-11');assert.equal(out.source,'compras');assert.equal(out.goals.operation.monthly,500000);
 assert.equal(goalFromEntries({fixedMonthly:3,days:3,variableRate:null,ownerGoal:null,profitGoal:null},[entry('purchase',50,'2026-11-01')],'2026-11-11').goals,null);
});
test('compras maiores que vendas não geram meta irreal e taxa manual tem prioridade',()=>{
 const a=[entry('sale',10000,'2026-11-01'),entry('purchase',12000,'2026-11-02')];assert.equal(purchaseEstimate(a,'2026-11-11').usable,false);
 const out=goalFromEntries({fixedMonthly:10000,days:20,variableRate:5000,ownerGoal:null,profitGoal:null},a,'2026-11-11');assert.equal(out.source,'manual');assert.equal(out.goals.operation.monthly,20000);
});
test('receita usa o preço de compra mais recente, rendimento e perda informada',()=>{
 const ing=[{id:'tomate',name:'Tomate',kind:'weight',yieldRate:8000}];const p={cost:null,recipe:{yieldQty:25,components:[{ingredientId:'tomate',qtyBase:1000}]}};
 const a=[entry('purchase',6400,'2026-11-01',{ingredientId:'tomate',quantityBase:8000})];assert.equal(unitInfo.kg.factor,1000);assert.equal(recipeCost(p,ing,a).amount,40);
 const newer=[...a,entry('purchase',10000,'2026-11-02',{ingredientId:'tomate',quantityBase:10000})];assert.equal(latestIngredientPrice('tomate',newer).amount,10000);assert.equal(recipeCost(p,ing,newer).amount,50);
 assert.equal(recipeCost(p,ing,[]).amount,null);
});
test('leitura de nota usa apenas candidatos únicos e nunca escolhe valores ambíguos',()=>{
 assert.deepEqual(receiptHints('MERCADO\nSUBTOTAL 70,00\nTOTAL R$ 64,00\n11/11/2026'),{total:6400,date:'2026-11-11',ambiguous:false});
 assert.equal(receiptHints('TOTAL 10,00\nTOTAL 30,00').total,null);
});
import {calendarGrid,calendarEvents} from '../dist/calendar.mjs';
test('calendário inclui virada de mês e relaciona previsão e pagamento',()=>{
 const grid=calendarGrid('2026-11-11');assert.equal(grid[0].date,'2026-10-26');assert.equal(grid.length,42);
 const a=[entry('purchase',10000,'2026-11-01',{settled:false,settledDate:null,dueDate:'2026-11-05'})];assert.equal(calendarEvents(a,'2026-11-05')[0].kind,'previsao');
 a[0].settled=true;a[0].settledDate='2026-11-07';assert.equal(calendarEvents(a,'2026-11-05').length,0);assert.equal(calendarEvents(a,'2026-11-07')[0].kind,'liquidacao');
});
import {productSalesSummary} from '../dist/calculations.mjs';
test('custos das vendas usam valores congelados e indicam informação parcial',()=>{
 const a=[entry('sale',2500,'2026-11-01',{costSnapshot:1000}),entry('sale',1000,'2026-11-01')];const r=productSalesSummary(a,'2026-11-01','2026-11-30');assert.equal(r.trackedCost,1000);assert.equal(r.complete,false);assert.equal(r.withCostCount,1);
});
import {receiptItems} from '../dist/calculations.mjs';
test('itens da nota são sugestões separadas do total e preservam quantidade e preço',()=>{
 assert.deepEqual(receiptItems('MERCADO\nTOMATE 8 KG 8,00 64,00\nSUBTOTAL 64,00\nTOTAL 64,00'),[{name:'TOMATE',quantity:8,unit:'kg',amount:6400}]);
 assert.deepEqual(receiptItems('TOTAL 64,00\nTOMATE SEM QUANTIDADE'),[]);
});
test('itens de uma nota atualizam preço sem registrar uma segunda compra',()=>{
 const a=[entry('purchase',6400,'2026-11-01',{lines:[{name:'TOMATE',ingredientId:'t',quantityBase:8000,unitKind:'weight',amount:6400}]})];
 assert.equal(latestIngredientPrice('t',a,'2026-11-10').perBase,.8);assert.equal(latestIngredientPrice('t',a,'2026-10-31'),null);
});
test('no início do mês a meta pode usar o último período disponível e mostra sua origem',()=>{
 const entries=[entry('sale',100000,'2026-10-10'),entry('purchase',30000,'2026-10-12')];const r=goalFromEntries({fixedMonthly:70000,variableRate:null,days:20,ownerGoal:null,profitGoal:null},entries,'2026-11-02');assert.equal(r.source,'compras');assert.equal(r.estimate.start,'2026-10-01');assert.equal(r.rate,3000);assert.equal(r.goals.operation.monthly,100000);
});
test('despesas marcadas são somadas para a meta se não houver total informado',()=>{
 const a=[entry('sale',100000,'2026-11-01'),entry('purchase',40000,'2026-11-02'),entry('expense',20000,'2026-11-03',{fixedEligible:true}),entry('expense',10000,'2026-11-04',{fixedEligible:true})];
 const r=goalFromEntries({fixedMonthly:null,days:20,variableRate:null,ownerGoal:null,profitGoal:null},a,'2026-11-11');assert.equal(r.fixed,30000);assert.equal(r.fixedSource,'lancamentos');assert.equal(r.goals.operation.monthly,50000);
});
import {capacity} from '../dist/calculations.mjs';
test('capacidade é calculada apenas com unidades e preço conhecidos',()=>{
 assert.equal(capacity({capacityUnits:40,capacityPrice:2000}).daily,80000);assert.equal(capacity({capacityUnits:null,capacityPrice:2000}),null);
});
import {addMonthsClamped} from '../dist/calculations.mjs';
test('repetição mensal respeita meses mais curtos',()=>{assert.equal(addMonthsClamped('2026-01-31',1),'2026-02-28');assert.equal(addMonthsClamped('2026-01-31',2),'2026-03-31');assert.equal(addMonthsClamped('2024-01-31',1),'2024-02-29');});
import {purchaseBasedResult} from '../dist/calculations.mjs';
test('estimativa por compras exclui retiradas, conta compra só uma vez e revela falta de dados',()=>{
 const entries=[entry('sale',100000,'2026-11-01'),entry('purchase',40000,'2026-11-02',{lines:[{name:'Tomate',amount:40000}]}),entry('expense',30000,'2026-11-03'),entry('withdrawal',5000,'2026-11-04')];const r=purchaseBasedResult(entries,'2026-11-01','2026-11-30');assert.equal(r.value,30000);assert.equal(r.purchased,40000);assert.equal(purchaseBasedResult(entries.filter(x=>x.type!=='purchase'),'2026-11-01','2026-11-30'),null);
});
