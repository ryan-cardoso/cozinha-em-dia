import test from 'node:test';
import assert from 'node:assert/strict';
import {detailedSalesRate,goalFromEntries,parseDecimal} from '../dist/calculations.mjs';

test('valores br preservam agrupamento correto e recusam separadores deslocados',()=>{
  for(const raw of ['1.5,00','12.34,50','1..234,50','1. 234,50','1 2,34','1,2 3','1,2.3','1.234.56,78']){
    assert.ok(Number.isNaN(parseDecimal(raw)),`não deve reinterpretar ${raw}`);
  }
  assert.equal(parseDecimal(' \tR$\xa01.234,5  '),123450);
  assert.equal(parseDecimal('1234.50'),123450);
  assert.equal(parseDecimal('R$ 0,01'),1);
  assert.equal(parseDecimal('R$ 1.000.000.000,00'),100000000000);
  assert.ok(Number.isNaN(parseDecimal('1.000.000.000,01')));
  assert.equal(parseDecimal('R$'),null);
});

test('500 valores gerados em centavos mantêm contagem exata nas formas de entrada aceitas',()=>{
  const format=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  let seed=12583;
  for(let i=0;i<500;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const cents=seed*21;
    assert.equal(parseDecimal(format.format(cents/100)),cents);
    assert.equal(parseDecimal((cents/100).toFixed(2)),cents);
  }
});

const paidSale={type:'sale',date:'2026-11-10',amount:10000,costSnapshot:4000,payments:[{id:'pay',date:'2026-11-10',amount:10000,fee:0}]};
const cancelled={type:'sale',date:'2026-11-11',amount:3000,costSnapshot:1500,payments:[{id:'paid-cancel',date:'2026-11-11',amount:3000,fee:200}],cancellation:{date:'2026-11-12',parts:[{date:'2026-11-12',amount:3000}],refunds:[{id:'refund',date:'2026-11-12',amount:3000}]}};

test('uma venda cancelada após consumo mantém custo e taxa na projeção mensal',()=>{
  const result=detailedSalesRate([paidSale,cancelled],'2026-11-13');
  assert.equal(result.revenue,10000);
  assert.equal(result.costs,5500);
  assert.equal(result.fees,200);
  assert.equal(result.rate,5700);
  const goals=goalFromEntries({fixedMonthly:50000,days:25,variableRate:null,ownerGoal:null,profitGoal:null},[paidSale,cancelled],'2026-11-13');
  assert.equal(goals.source,'detalhado');
  assert.equal(goals.goals.operation.monthly,116280);
});

test('uma encomenda cancelada antes da produção não acrescenta custo ou impede estimativa',()=>{
  const unmade={...cancelled,orderId:'ped',stockDate:null,costSnapshot:null,payments:[],cancellation:{...cancelled.cancellation,refunds:[]}};
  const out=detailedSalesRate([paidSale,unmade],'2026-11-13');
  assert.equal(out.costs,4000);
  assert.equal(out.rate,4000);
  assert.equal(out.unknownFees,false);
});

test('cancelamento com custo desconhecido após produção impede uma estimativa detalhada falsa',()=>{
  assert.equal(detailedSalesRate([paidSale,{...cancelled,costSnapshot:null}],'2026-11-13'),null);
});

test('sem vendas líquidas não há percentual detalhado aproveitável',()=>{
  const out=detailedSalesRate([cancelled],'2026-11-13');
  assert.equal(out.revenue,0);
  assert.equal(out.rate,null);
  assert.equal(out.usable,false);
});
