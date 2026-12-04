import test from 'node:test';
import assert from 'node:assert/strict';
import {
 addMonthsClamped, goal, parseDecimal, parseQuantity, periodBounds,
 receiptHints, receiptItems, recipeCost, unitInfo
} from '../dist/calculations.mjs';
import {
 addRefund, cancelSale, cashBalanceAt, detailedResult,
 financialPeriod, remaining
} from '../dist/finance.mjs';
import {weightedIngredientPrice} from '../dist/costing.mjs';

const br=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const brPrice=c=>br.format(c/100);
const toParts=c=>[String(Math.floor(c/100)),String(c%100).padStart(2,'0')];
const approx=(a,b)=>assert.ok(Math.abs(a-b) <= 1e-9*Math.max(1,Math.abs(b)), `${a} != ${b}`);
const equivalent=(actual,expected)=>assert.deepEqual(actual,expected);

// 192 BR monetary cases: 24 distinct cent amounts × 8 accepted/rejected forms.
for(let i=0;i<24;i++){
 const cents=125001+(791921*i*i+3257*i)%70012000;
 const [whole,fraction]=toParts(cents);
 const cases=[
  ['milhares brasileiros',brPrice(cents),cents],
  ['vírgula sem agrupamento',whole+','+fraction,cents],
  ['ponto decimal',whole+'.'+fraction,cents],
  ['prefixo monetário e espaço não separável',' R$\u00a0'+brPrice(cents)+' ',cents],
  ['agrupamento quebrado',whole.slice(0,-1)+'.'+whole.slice(-1)+','+fraction,NaN],
  ['espaço entre dígitos',whole.slice(0,1)+' '+whole.slice(1)+','+fraction,NaN],
  ['precisão excedente',whole+','+fraction+'7',NaN],
  ['valor negativo','-'+whole+','+fraction,NaN]
 ];
 for(const [kind,input,expected] of cases) test(`monetário ${i+1}: ${kind} (${input})`,()=>{
  assert.equal(parseDecimal(input),expected);
 });
}

// 120 OCR cases: accept real prices, decline clipped suffixes and tax totals.
for(let i=0;i<30;i++){
 const cents=124356+1579*i;
 const valid=brPrice(cents);
 const broken=`${i+1}.5,${String(i+9).padStart(2,'0')}`;
 test(`nota OCR ${i+1}: preço completo, linha tributária e data de controle`,()=>{
  equivalent(receiptHints(`TOTAL DE TRIBUTOS 0,${String(i+10).padStart(2,'0')}\nTOTAL R$ ${valid}\n15/11/2026`),
   {total:cents,date:'2026-11-15',ambiguous:false});
 });
 test(`nota OCR ${i+1}: total mutilado ${broken} não vira valor menor`,()=>{
  assert.equal(receiptHints(`TOTAL R$ ${broken}`).total,null);
 });
 test(`nota OCR ${i+1}: item com total mutilado após preço válido pede revisão`,()=>{
  equivalent(receiptItems(`CAFÉ 2 KG 8,00 ${broken}`),[]);
 });
 test(`nota OCR ${i+1}: total negativo não vira recebimento positivo`,()=>{
  assert.equal(receiptHints(`TOTAL R$ - ${valid}`).total,null);
 });
}

// 144 Gregorian date cases: 36 month references × 4 calendar contracts.
const iso=d=>d.toISOString().slice(0,10);
const day=(y,m,d)=>new Date(Date.UTC(y,m,d));
const wholeMonth=(y,m)=>({start:iso(day(y,m,1)),end:iso(day(y,m+1,0))});
for(const year of [2024,2025,2026]) for(let month=0;month<12;month++){
 const last=day(year,month+1,0);
 const date=iso(last);
 test(`calendário ${date}: limites de mês, ano bissexto e virada`,()=>{
  equivalent(periodBounds('month',date),wholeMonth(year,month));
 });
 test(`calendário ${date}: semana de segunda a domingo`,()=>{
  const offset=(last.getUTCDay()+6)%7;
  equivalent(periodBounds('week',date),{start:iso(day(year,month,last.getUTCDate()-offset)),
   end:iso(day(year,month,last.getUTCDate()-offset+6))});
 });
 test(`calendário ${date}: ano civil completo`,()=>{
  equivalent(periodBounds('year',date),{start:`${year}-01-01`,end:`${year}-12-31`});
 });
 test(`calendário ${date}: recorrência no mês seguinte sem pular dias`,()=>{
  const target=day(year,month+2,0);
  const expected=iso(day(year,month+1,Math.min(last.getUTCDate(),target.getUTCDate())));
  assert.equal(addMonthsClamped(date,1),expected);
 });
}

// 160 recipe/cost cases: 20 prices × 8 combinations of measure, yield, and portion.
const recipeScenarios=[
 ['gramas em receita inteira','g',125,10000,1],['kg com vírgula e quatro porções','kg',.125,10000,4],
 ['mL após perda de metade','ml',200,5000,8],['litros com rendimento de 80%','l',.400,8000,10],
 ['unidades sem perda','un',24,10000,12],['gramas com rendimento de 25%','g',140,2500,7],
 ['kg em três porções','kg',.150,10000,3],['litros com desperdício de metade','l',.105,5000,3]
];
const factor={g:1,kg:1000,ml:1,l:1000,un:1};
for(let i=0;i<20;i++) for(const [kind,unit,quantity,yieldRate,portions] of recipeScenarios){
 test(`receita ${i+1}: ${kind}`,()=>{
  const amount=2+3*i, milli=Math.round(quantity*1000)*factor[unit];
  assert.equal(unitInfo[unit].factor,factor[unit]);
  const entered=parseQuantity(String(quantity).replace('.',','));
  approx(entered*unitInfo[unit].factor,milli/1000);
  const ingredients=[{id:'x',name:'Ingrediente',yieldRate},{id:'y',name:'Embalagem',yieldRate:10000}];
  const product={recipe:{yieldQty:portions,components:[{ingredientId:'x',qtyBase:entered*unitInfo[unit].factor},{ingredientId:'y',qtyBase:portions}]}};
  const purchases=[{id:'p',ingredientId:'x',type:'purchase',date:'2026-11-10',amount:1000*amount,quantityBase:1000},
   {id:'b',ingredientId:'y',type:'purchase',date:'2026-11-10',amount:3*portions,quantityBase:portions}];
  const numerator=BigInt(milli)*BigInt(amount)*10000n, denominator=BigInt(1000*yieldRate*portions);
  const independent=Number((numerator*2n+denominator)/(denominator*2n))+3;
  const got=recipeCost(product,ingredients,purchases,'2026-11-10');
  assert.equal(got.amount,independent);
  assert.equal(got.usesLatest,true);
 });
}

// 192 transaction cases: 24 amounts × 8 financial behaviors, with scoped dates.
const opened='2026-11-01', sold='2026-11-02', settled='2026-11-03', refunded='2026-11-04';
for(let i=0;i<24;i++){
 const sale=1000+173*i, portion=125+3*i, cost=100+5*i, fee=10+i;
 const pay={id:'t',date:settled,amount:sale,fee};
 const saleRow={id:'s',date:sold,amount:sale,type:'sale',costSnapshot:cost,payments:[pay]};
 const part={...saleRow,payments:[{...pay,amount:portion}]};
 const cancel=cancelSale(saleRow,refunded);
 const refund=addRefund(cancel,{id:'r',date:refunded,amount:portion});
 test(`caixa ${i+1}: venda e recebimento independentes`,()=>{
  const day1=financialPeriod([saleRow],sold,sold),day2=financialPeriod([saleRow],settled,settled);
  assert.equal(day1.sales,sale);assert.equal(day1.received,0);assert.equal(day2.sales,0);
  assert.equal(day2.receivedGross,sale);assert.equal(day2.received,sale-fee);
 });
 test(`caixa ${i+1}: recebimento parcial não reduz faturamento`,()=>{
  assert.equal(remaining(part),sale-portion);
  assert.equal(financialPeriod([part],opened,settled).sales,sale);
 });
 test(`caixa ${i+1}: reembolso só debita na data informada`,()=>{
  const before=financialPeriod([refund],opened,settled);
  const after=financialPeriod([refund],refunded,refunded);
  assert.equal(before.refunds,0);assert.equal(before.received,sale-fee);
  assert.equal(after.paid,portion);assert.equal(after.refunds,portion);
 });
 test(`caixa ${i+1}: cancelamento após produção mantém custo e taxa`,()=>{
  const result=detailedResult([refund],opened,refunded);
  assert.equal(result.revenue,0);assert.equal(result.costs,cost);assert.equal(result.value,-cost-fee);
 });
 test(`caixa ${i+1}: pedido não produzido, depois cancelado, não entra em custo de receita`,()=>{
  const unmade={...refund,orderId:'pedido',stockDate:null};
  const result=detailedResult([unmade],opened,refunded);
  assert.equal(result.costs,0);assert.equal(result.value,-fee);
 });
 test(`caixa ${i+1}: saldo de abertura, despesas e reembolso no período`,()=>{
  const expense={type:'expense',id:'despesa',amount:cost,date:sold,payments:[{date:refunded,amount:cost,fee:0}]};
  const initial=500+i;
  assert.equal(cashBalanceAt({openingDate:opened,openingBalance:initial},[refund,expense],refunded).value,
   initial+sale-fee-cost-portion);
 });
 test(`caixa ${i+1}: saldo impede reembolso maior que o crédito`,()=>{
  assert.throws(()=>addRefund(refund,{id:'extra',date:refunded,amount:sale-portion+1}));
 });
 test(`caixa ${i+1}: meta usa teto exato após taxa e despesas`,()=>{
  const days=11+i%15,rate=2400+5*i,fixed=45001+21*i;
  const target=goal({fixedMonthly:fixed,days,variableRate:rate,ownerGoal:portion,profitGoal:cost});
  const ceil=(a,b)=>(a+b-1n)/b;
  const total=ceil(BigInt(fixed+portion+cost)*10000n,10000n-BigInt(rate));
  assert.equal(target.withProfit.monthly,Number(total));
  assert.equal(target.withProfit.daily,Number(ceil(total,BigInt(days))));
 });
}

// 192 weighted inventory cases: 24 independent stock levels × 8 event patterns.
for(let i=0;i<24;i++){
 const qty=100+11*i, price=3+i, incoming=30+i, buying=9+i;
 const date='2026-11-05';
 const count={ingredientId:'x',date:'2026-11-01',kind:'count',qtyBase:qty,totalCost:qty*price,id:'count'};
 const buy={id:'buy',ingredientId:'x',date:'2026-11-02',type:'purchase',quantityBase:incoming,amount:incoming*buying};
 const loss={id:'loss',ingredientId:'x',date:'2026-11-03',kind:'loss',qtyBase:10+i};
 const unknown={id:'unknown',type:'sale',date:'2026-11-03',stockSnapshot:{incomplete:true,items:[]}};
 const base=(entries=[],adjustments=[count],asOf=date)=>weightedIngredientPrice('x',entries,adjustments,asOf);
 test(`estoque ${i+1}: contagem com custo conhecido`,()=>{
  const x=base();assert.equal(x.quantityBase,qty);assert.equal(x.perBase,price);
 });
 test(`estoque ${i+1}: compra acrescenta valor e volume à média`,()=>{
  const x=base([buy]);assert.equal(x.quantityBase,qty+incoming);approx(x.perBase,(qty*price+incoming*buying)/(qty+incoming));
 });
 test(`estoque ${i+1}: preço por item de nota e ingrediente correto`,()=>{
  const receipt={...buy,ingredientId:null,lines:[
   {ingredientId:'x',quantityBase:incoming,amount:incoming*buying},{ingredientId:'z',quantityBase:50,amount:250}
  ]};
  const x=base([receipt]);assert.equal(x.quantityBase,qty+incoming);approx(x.perBase,(qty*price+incoming*buying)/(qty+incoming));
 });
 test(`estoque ${i+1}: perda preserva média unitária e reduz quantidade`,()=>{
  const x=base([buy],[count,loss]);assert.equal(x.quantityBase,qty+incoming-loss.qtyBase);approx(x.perBase,(qty*price+incoming*buying)/(qty+incoming));
 });
 test(`estoque ${i+1}: perda maior que o saldo exige nova base`,()=>{
  assert.equal(base([buy],[count,{...loss,qtyBase:qty+incoming+1}]),null);
 });
 test(`estoque ${i+1}: data de compra posterior não altera o histórico`,()=>{
  const x=base([buy],[count],'2026-11-01');assert.equal(x.quantityBase,qty);assert.equal(x.perBase,price);
 });
 test(`estoque ${i+1}: movimento incompleto invalida média, sem inventar valor`,()=>{
  assert.equal(base([buy,unknown]),null);
 });
 test(`estoque ${i+1}: recontagem após falha recompõe valor de partida`,()=>{
  const restart={...count,id:'new',date:'2026-11-04',qtyBase:incoming,totalCost:incoming*(buying+1)};
  const x=base([buy,unknown],[count,restart]);assert.equal(x.quantityBase,incoming);assert.equal(x.perBase,buying+1);
 });
}

test('nota OCR: total legítimo de item ainda funciona após preço unitário',()=>{
 equivalent(receiptItems('CAFÉ 3 KG 5,75 17,25'),[{name:'CAFÉ',quantity:3,unit:'kg',amount:1725}]);
});
test('nota OCR: valor com sinal contábil não vira positivo',()=>{
 assert.equal(receiptHints('TOTAL (R$ 12,00)').total,null);
 assert.equal(receiptHints('TOTAL 12,00-').total,null);
});
