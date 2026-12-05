import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dailyGoalProgress,verifiedGoal,fixedBillSuggestions,dayReviewTasks,recipePriceImpact} from '../dist/daily-tools.mjs';
import {blankState,validateState} from '../dist/db.js';
import {filterMovements} from '../dist/movements.mjs';

test('trata meta exata, excedida, centavo faltante e inválida',()=>{
 assert.deepEqual(dailyGoalProgress(30000,18000),{target:30000,sales:18000,left:12000,extra:0,percent:60});
 assert.equal(dailyGoalProgress(30000,30000).percent,100);
 assert.equal(dailyGoalProgress(30000,33500).extra,3500);
 assert.equal(dailyGoalProgress(30000,29999).percent,99);
 for(const v of [0,-1,null,1.25,NaN,Infinity,'30000'])assert.equal(dailyGoalProgress(v,0),null);
});
test('meta nova passa no backup e formatos antigos continuam válidos',()=>{
 const state=blankState();delete state.settings.dailySalesGoal;assert.equal(validateState(state),true);
 for(const v of [null,1,30000,100000000000]){state.settings.dailySalesGoal=v;assert.equal(validateState(state),true);}
 for(const v of [-1,0,0.1,'300',100000000001]){state.settings.dailySalesGoal=v;assert.equal(validateState(state),false);}
});
const cfg={...blankState().settings,fixedMonthly:120000,days:20}, ref='2026-12-09';
const sale=(date,amount=10000,fee=0)=>({type:'sale',date,amount,costSnapshot:4000,payments:[{date,amount,fee}]});
test('uma compra para estoque não aparece como meta e taxa manual válida continua funcionando',()=>{
 const data=[{type:'purchase',date:ref,amount:8000},{type:'sale',date:ref,amount:10000}];
 const automatic=verifiedGoal(cfg,data,ref);
 assert.equal(automatic.source,'compras');assert.equal(automatic.goals,null);
 assert.equal(verifiedGoal({...cfg,variableRate:4000},data,ref).goals.operation.daily,10000);
});
test('cálculo automático precisa de três dias e taxas conhecidas',()=>{
 const entries=['01','03','09'].map(d=>sale('2026-12-'+d));
 assert.equal(verifiedGoal(cfg,entries.slice(0,2),ref).goals,null);
 assert.equal(verifiedGoal(cfg,entries,ref).goals.operation.monthly,200000);
 assert.equal(verifiedGoal(cfg,[...entries.slice(0,2),sale(ref,10000,null)],ref).goals,null);
 assert.equal(verifiedGoal(cfg,[...entries.slice(0,2),sale('2026-12-10')],ref).goals,null);
});
const bill=(id,date,description='Aluguel',extra={})=>({id,type:'expense',date,description,fixedEligible:true,amount:60000,...extra});
test('sugere só contas recorrentes recentes e não duplica o mês atual',()=>{
 const entries=[bill('a','2026-10-12','  ÁLUGUEL '),bill('b','2026-11-12','Aluguel',{amount:64500}),bill('c','2026-11-05','Conta avulsa')];
 assert.deepEqual(fixedBillSuggestions(entries,'2026-12-06'),[{id:'b',description:'Aluguel',amount:64500,dueDate:'2026-12-12'}]);
 assert.deepEqual(fixedBillSuggestions([...entries,bill('d','2026-12-12','aluguel',{fixedEligible:false})],'2026-12-06'),[]);
 assert.deepEqual(fixedBillSuggestions(entries,'2027-01-06'),[]);
 assert.deepEqual(fixedBillSuggestions([bill('a','2026-10-30'),bill('b','2026-10-31')],'2026-11-02'),[]);
});
test('vencimento em fevereiro é ajustado e conta agendada em outro mês não duplifica',()=>{
 const e=[bill('a','2026-12-31'),bill('b','2027-01-31')];
 assert.equal(fixedBillSuggestions(e,'2027-02-01')[0].dueDate,'2027-02-28');
 assert.equal(fixedBillSuggestions([...e,bill('c','2027-01-31','Aluguel',{dueDate:'2027-02-28'})],'2027-02-01').length,0);
});
test('atalhos do fechamento batem com os filtros reais, inclusive parcial e cancelada',()=>{
 const date=ref, entries=[
  {id:'pendente',type:'sale',date,amount:5000},{id:'parcial',type:'sale',date,amount:5000,payments:[{amount:3000}]},
  {id:'quitada',type:'sale',date,amount:5000,payments:[{amount:5000}]},
  {id:'cancelada',type:'sale',date,amount:5000,cancellation:{date}},
  bill('sem',date),bill('com',date,'Luz',{category:'utilities'}),
  {id:'compra',type:'purchase',date,amount:5000},{id:'outro dia',type:'sale',date:'2026-12-08',amount:5000}
 ];
 assert.deepEqual(dayReviewTasks(entries,date),{openSales:2,uncategorized:1});
 assert.deepEqual(filterMovements(entries,{type:'sale',status:'open',from:date,to:date}).map(x=>x.id),['pendente','parcial']);
 assert.deepEqual(filterMovements(entries,{type:'expense',category:'none',from:date,to:date}).map(x=>x.id),['sem']);
});
test('impacto por porção ou kg considera rendimento e perde só o custo do ingrediente afetado',()=>{
 const ingredient={id:'arroz',yieldRate:8000},trend={latest:{perBase:.95},previous:{perBase:.55}};
 const products=[
  {id:'p',name:'Marmita',recipe:{yieldQty:10,components:[{ingredientId:'arroz',qtyBase:1000},{ingredientId:'feijao',qtyBase:2000}]}},
  {id:'q',name:'Bandeja',saleMeasure:'weight',recipe:{yieldQty:2,components:[{ingredientId:'arroz',qtyBase:400}]}},
  {id:'r',name:'Pastel',recipe:{yieldQty:8,components:[{ingredientId:'oleo',qtyBase:300}]}}
 ];
 assert.deepEqual(recipePriceImpact(products,ingredient,trend),[
  {id:'q',name:'Bandeja',amount:100,unit:'kg'},
  {id:'p',name:'Marmita',amount:50,unit:'porção'}
 ]);
 assert.equal(recipePriceImpact(products,ingredient,{latest:trend.previous,previous:trend.latest})[0].amount,-100);
 assert.deepEqual(recipePriceImpact(products,ingredient,{latest:{perBase:.950001},previous:{perBase:.95}}),[]);
});
