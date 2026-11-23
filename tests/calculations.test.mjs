import test from 'node:test';
import assert from 'node:assert/strict';
import {goal,parseDecimal,periodBounds,shiftPeriod,summarize} from '../dist/calculations.mjs';

test('metas consideram custo variável, retirada e lucro sem duplicar',()=>{
 const result=goal({fixedMonthly:550000,variableRate:4500,days:26,ownerGoal:220000,profitGoal:110000});
 assert.equal(result.operation.monthly,1000000);
 assert.equal(result.withOwner.monthly,1400000);
 assert.equal(result.withProfit.monthly,1600000);
 assert.equal(result.operation.daily,38462);
});
test('custos ausentes e margem igual a zero não produzem uma meta',()=>{
 assert.equal(goal({fixedMonthly:null,variableRate:4500,days:26}),null);
 assert.equal(goal({fixedMonthly:500000,variableRate:10000,days:26}),null);
 assert.equal(goal({fixedMonthly:500000,variableRate:null,days:26}),null);
});
test('venda e recebimento em datas diferentes afetam períodos distintos',()=>{
 const entries=[{type:'sale',amount:50000,date:'2026-11-01',settled:true,settledDate:'2026-11-03'}, {type:'purchase',amount:18000,date:'2026-11-03',settled:true,settledDate:'2026-11-03'}, {type:'sale',amount:15000,date:'2026-11-03',settled:false,settledDate:null}];
 const a=summarize(entries,'2026-11-01','2026-11-01'); assert.equal(a.sales,50000);assert.equal(a.received,0);
 const b=summarize(entries,'2026-11-03','2026-11-03'); assert.equal(b.sales,15000);assert.equal(b.received,50000);assert.equal(b.paid,18000);assert.equal(b.pendingSales,15000);
});
test('semana cruza mês e ano sem perder datas',()=>{
 assert.deepEqual(periodBounds('week','2026-01-01'),{start:'2025-12-29',end:'2026-01-04'});
 assert.deepEqual(periodBounds('month','2024-02-29'),{start:'2024-02-01',end:'2024-02-29'});
 assert.equal(shiftPeriod('month','2026-03-31',-1),'2026-02-01');
});
test('valores brasileiros preservam centavos e entradas inválidas são recusadas',()=>{
 assert.equal(parseDecimal('5.500,50'),550050);assert.equal(parseDecimal('25,00'),2500);assert.equal(parseDecimal(''),null);assert.ok(Number.isNaN(parseDecimal('-5')));assert.ok(Number.isNaN(parseDecimal('1,234')));
});
