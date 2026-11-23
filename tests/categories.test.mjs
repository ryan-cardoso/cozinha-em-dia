import test from 'node:test';
import assert from 'node:assert/strict';
import {expenseBreakdown,suggestExpenseCategory} from '../dist/categories.mjs';
import {filterMovements} from '../dist/movements.mjs';

test('sugere apenas categorias conhecidas sem presumir uma para nomes ambíguos',()=>{
 assert.equal(suggestExpenseCategory('Aluguel da loja'),'rent');
 assert.equal(suggestExpenseCategory('Conta de água'),'utilities');
 assert.equal(suggestExpenseCategory('Salário da equipe'),'team');
 assert.equal(suggestExpenseCategory('Pagamento fornecedor'),'');
});
test('agrupa contas pela data do lançamento sem incluir compra, venda ou retirada',()=>{
 const entries=[{type:'expense',date:'2026-11-01',amount:10000,category:'rent'},
  {type:'expense',date:'2026-11-02',amount:3000},
  {type:'expense',date:'2026-12-01',amount:9000,category:'rent'},
  {type:'purchase',date:'2026-11-01',amount:20000},
  {type:'withdrawal',date:'2026-11-02',amount:5000}];
 assert.deepEqual(expenseBreakdown(entries,'2026-11-01','2026-11-30'),[
  {key:'rent',count:1,total:10000,label:'Aluguel'}, {key:'none',count:1,total:3000,label:'Sem categoria'}]);
});
test('filtro encontra contas sem categoria e respeita as outras condições',()=>{
 const entries=[{type:'expense',date:'2026-11-01',description:'Aluguel',amount:100,category:'rent'},
  {type:'expense',date:'2026-11-01',description:'Conta',amount:100},
  {type:'sale',date:'2026-11-01',description:'Venda',amount:100}];
 assert.equal(filterMovements(entries,{category:'none'}).length,1);
 assert.equal(filterMovements(entries,{category:'rent',query:'aluguel'}).length,1);
 assert.equal(filterMovements(entries,{category:'rent',query:'telefone'}).length,0);
});
