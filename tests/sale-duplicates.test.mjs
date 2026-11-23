import test from 'node:test';
import assert from 'node:assert/strict';
import {dailySaleOverlap} from '../dist/sale-duplicates.mjs';

const entries=[{id:'a',type:'sale',date:'2026-11-12',amount:2500},{id:'b',type:'sale',date:'2026-11-12',amount:7500},{id:'c',type:'sale',date:'2026-11-13',amount:2000}];
test('total de vendas é comparado somente às demais vendas da mesma data',()=>{
 assert.deepEqual(dailySaleOverlap(entries,{date:'2026-11-12',description:'Vendas do dia'}),{count:2,total:10000});
 assert.deepEqual(dailySaleOverlap(entries,{id:'a',date:'2026-11-12',description:'Fechamento diário'}),{count:1,total:7500});
 assert.equal(dailySaleOverlap(entries,{date:'2026-11-11',description:'Vendas do dia'}),null);
});
test('venda individual não provoca aviso, mas o total indicado manualmente provoca',()=>{
 assert.equal(dailySaleOverlap(entries,{date:'2026-11-12',description:'Dois hambúrgueres'}),null);
 assert.deepEqual(dailySaleOverlap(entries,{date:'2026-11-12',description:'Resumo',declaredTotal:true}),{count:2,total:10000});
 assert.deepEqual(dailySaleOverlap(entries,{date:'2026-11-12',description:'Total de vendas'}),{count:2,total:10000});
});
