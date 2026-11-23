import test from 'node:test';
import assert from 'node:assert/strict';
import {goalFromEntries} from '../dist/calculations.mjs';

test('meta inclui contas fixas já lançadas para o mês, mesmo ainda pendentes',()=>{
 const settings={fixedMonthly:null,variableRate:4000,days:20,ownerGoal:null,profitGoal:null};
 const entries=[{type:'expense',date:'2026-11-03',amount:200000,fixedEligible:true},
  {type:'expense',date:'2026-11-25',amount:100000,fixedEligible:true,settled:false},
  {type:'expense',date:'2026-12-01',amount:900000,fixedEligible:true},
  {type:'expense',date:'2026-11-20',amount:500000,fixedEligible:false}];
 const result=goalFromEntries(settings,entries,'2026-11-13');
 assert.equal(result.fixed,300000);assert.equal(result.goals.operation.monthly,500000);
 assert.equal(result.fixedRange.end,'2026-11-30');assert.equal(result.fixedRange.includesFuture,true);
});
test('valor mensal definido pela pessoa prevalece sobre as contas registradas',()=>{
 const settings={fixedMonthly:400000,variableRate:4000,days:20,ownerGoal:null,profitGoal:null};
 const result=goalFromEntries(settings,[{type:'expense',date:'2026-11-25',amount:100000,fixedEligible:true}],'2026-11-13');
 assert.equal(result.fixed,400000);assert.equal(result.fixedSource,'manual');
});
