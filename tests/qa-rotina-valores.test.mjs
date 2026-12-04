import test from 'node:test';
import assert from 'node:assert/strict';
import {goalFromEntries,parseQuantity,unitInfo} from '../dist/calculations.mjs';
import {remainingGoal} from '../dist/planning.mjs';
import {bundleSnapshots} from '../dist/inventory.mjs';
import * as packages from '../dist/packages.mjs';
import {reportWorkbook} from '../dist/spreadsheet.mjs';

const entry=(type,amount,date,rest={})=>({id:date,type,amount,date,...rest});
const purchase=(amount,date,rest)=>entry('purchase',amount,date,rest);
const sale=(amount,date,rest)=>entry('sale',amount,date,rest);
const cancelled=(amount,date)=>sale(amount,date,{cancellation:{date,refunds:[]}});
const settings={fixedMonthly:70000,variableRate:null,days:20,ownerGoal:null,profitGoal:null};
const oct=[sale(100000,'2026-10-10'),purchase(30000,'2026-10-12')];
test('mês com todas as vendas canceladas usa histórico útil para a meta',()=>{
 const result=goalFromEntries(settings,[...oct,cancelled(300000,'2026-11-02'),purchase(5000,'2026-11-03')],'2026-11-10');
 assert.equal(result.estimate.start,'2026-10-01');assert.equal(result.rate,3000);assert.equal(result.goals.operation.monthly,100000);
});
test('histórico pula mês sem taxa utilizável e busca outro dentro do limite',()=>{
 const result=goalFromEntries(settings,[...oct,sale(1000,'2026-11-10'),purchase(5000,'2026-11-11')],'2026-12-04');
 assert.equal(result.estimate.start,'2026-10-01');assert.equal(result.rate,3000);
});
test('estimativa não consulta além de três meses nem ignora taxa válida atual',()=>{
 assert.equal(goalFromEntries(settings,oct,'2027-02-04').rate,null);
 assert.equal(goalFromEntries(settings,[...oct,sale(100000,'2026-11-01'),purchase(20000,'2026-11-01')],'2026-11-02').rate,2000);
});
test('saldo de meta com margem fracionada usa receita total exigida sem arredondar contribuição para cima',()=>{
 const goal={fixed:100,rate:1000,goals:{operation:{monthly:112}}};
 const days={openWeekdays:[0,1,2,3,4,5,6]};
 const r=remainingGoal(days,[sale(111,'2026-12-04')],goal,'2026-12-04');
 assert.equal(r.remainingRevenue,1);assert.equal(r.contributed,99);assert.equal(r.progress,99);
 const reached=remainingGoal(days,[sale(112,'2026-12-04')],goal,'2026-12-04');
 assert.equal(reached.remainingRevenue,0);assert.equal(reached.progress,100);
});
test('custo de quatro porções arredonda no total, não em cada porção',()=>{
 const prod={id:'p',recipe:{yieldQty:2,components:[{ingredientId:'t',qtyBase:100}]}};
 const ing={id:'t',name:'Tomate',kind:'weight',yieldRate:10000};
 const buys=[purchase(15,'2026-12-01',{ingredientId:'t',quantityBase:100})];
 const get=qty=>bundleSnapshots([{productId:'p',quantity:qty}],[prod],[ing],buys,[],'2026-12-04').costSnapshot;
 assert.equal(get(1),8);assert.equal(get(4),30);
 assert.equal(get(0.5),4);
});
test('combinação soma custos subcentavo de diferentes itens antes de congelar',()=>{
 const prod=id=>({id,recipe:{yieldQty:3,components:[{ingredientId:'t',qtyBase:100}]}});
 const ing={id:'t',name:'Tempero',kind:'weight',yieldRate:10000};
 const result=bundleSnapshots([{productId:'p',quantity:1},{productId:'q',quantity:1}],[prod('p'),prod('q')],[ing],[purchase(1,'2026-12-01',{ingredientId:'t',quantityBase:100})],[],'2026-12-04');
 assert.equal(result.costSnapshot,1);
});
test('unidade de formulário mantém valores salvos sem superar a precisão ou limite do campo',()=>{
 for(const [base,kind,unit] of [[1000.001,'weight','g'],[1700.001,'volume','ml'],[1000,'weight','kg'],[1001,'volume','l'],[123000001,'weight','kg'],[12000000,'volume','l'],[10000,'unit','un'],[3.125,'unit','un']]){
  const form=packages.editableQuantity?.(base,kind);
  assert.equal(form?.unit,unit);
  assert.equal(Math.round(parseQuantity(form.value)*unitInfo[unit].factor*1000)/1000,base);
 }
 assert.deepEqual(packages.editableQuantity(undefined,'volume'),{unit:'l',value:''});
 assert.deepEqual(packages.editableQuantity(undefined,'unit'),{unit:'un',value:''});
 assert.deepEqual(packages.editableQuantity(0,'volume'),{unit:'ml',value:'0'});
});
test('exporta literalmente identificadores que parecem escapes OOXML',async()=>{
 const summary={name:'Resumo',headers:['Descrição'],rows:[['Código _x0041_ & <âncora>']]};
 const file=reportWorkbook({name:'Cozinha',period:'12/2026',notes:[],sheet:summary,summary});
 const content=await file.text();
 assert.match(content,/_x005F_x0041_ &amp; &lt;âncora&gt;/);
});

