import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatePrice} from '../dist/pricing.mjs';
import {chooseGoal} from '../dist/planning.mjs';

test('simulação respeita custo, taxas, sobra desejada e arredondamento de centavos',()=>{
 const result=simulatePrice(1000, 2500, 500, 3000);
 assert.equal(result.suggested,1539);
 assert.equal(result.suggestedFee,77);
 assert.equal(result.suggestedRemaining,462);
 assert.ok(result.suggestedRemaining*10000>=3000*result.suggested);
 assert.equal(result.currentFee,125);
 assert.equal(result.currentRemaining,1375);
});
test('simulação não inventa taxas e rejeita percentuais que não deixam espaço para o custo',()=>{
 assert.ok(simulatePrice(null, 2500, 500, 3000).error);
 assert.ok(simulatePrice(1000, 2500, null, 3000).error);
 assert.ok(simulatePrice(1000, 2500, 7000, 3000).error);
 assert.equal(simulatePrice(1000, 2500, 0, 5000).suggested,2000);
 assert.ok(simulatePrice(100000000000,2500,9999,0).error);
});
test('seleção de meta inclui retirada e lucro sem misturar opções não configuradas',()=>{
 const info={fixed:10000,goals:{operation:{daily:100},withOwner:{daily:150},withProfit:{daily:200}}};
 const settings={ownerGoal:5000,profitGoal:3000};
 assert.deepEqual(chooseGoal(info,settings,'operation'),{choice:'operation',goal:{daily:100},fixed:10000});
 assert.deepEqual(chooseGoal(info,settings,'owner'),{choice:'owner',goal:{daily:150},fixed:15000});
 assert.deepEqual(chooseGoal(info,settings,'profit'),{choice:'profit',goal:{daily:200},fixed:18000});
 assert.equal(chooseGoal({...info,goals:{...info.goals,withProfit:null}},settings,'profit').choice,'operation');
});
