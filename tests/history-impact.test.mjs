import test from 'node:test';
import assert from 'node:assert/strict';
import {historyImpact} from '../dist/history-impact.mjs';

const sale=(id,date,ingredient='tomate')=>({id,type:'sale',date,costSnapshot:100,stockSnapshot:{items:[{ingredientId:ingredient,qtyBase:50}]}});
const purchase=(date,amount=6400)=>({id:'purchase',type:'purchase',date,amount,ingredientId:'tomate',quantityBase:8000});
test('compra retroativa identifica custos guardados e não modifica vendas',()=>{
 const entries=[sale('a','2026-11-10'),sale('b','2026-11-11','queijo'),sale('c','2026-11-01')];
 const before=structuredClone(entries),result=historyImpact(null,purchase('2026-11-05'),entries);
 assert.deepEqual(result,{count:1,first:'2026-11-10'});assert.deepEqual(entries,before);
 assert.deepEqual(historyImpact(null,purchase('2026-11-12'),entries),{count:0,first:null});
});
test('edição que só muda descrição não causa alerta; alterar ou apagar preço pode causar',()=>{
 const old=purchase('2026-11-01');const entries=[sale('a','2026-11-10')];
 assert.deepEqual(historyImpact(old,{...old,description:'Fornecedor'},entries),{count:0});
 assert.equal(historyImpact(old,{...old,amount:7000},entries).count,1);
 assert.equal(historyImpact(old,null,entries).count,1);
});
test('contagem e venda retroativas consideram ingredientes ligados e ignoram a própria venda',()=>{
 const first=sale('a','2026-11-01'),next=sale('b','2026-11-12');
 assert.equal(historyImpact(null,first,[first,next]).count,1);
 assert.equal(historyImpact(null,{kind:'count',date:'2026-11-04',ingredientId:'tomate',qtyBase:300},[first,next]).count,1);
 assert.equal(historyImpact(null,{kind:'loss',date:'2026-11-04',ingredientId:'cebola',qtyBase:300},[first,next]).count,0);
});
test('novas compras depois de uma venda do mesmo dia não criam alerta retroativo',()=>{
 const prior={...sale('a','2026-11-12'),created:'2026-11-12T10:00:00Z'};
 const later={...purchase('2026-11-12'),created:'2026-11-12T12:00:00Z'};
 assert.equal(historyImpact(null,later,[prior]).count,0);
 assert.equal(historyImpact(null,{...later,created:'2026-11-12T09:00:00Z'},[prior]).count,1);
 assert.equal(historyImpact(null,{...later,created:undefined},[prior]).count,1);
});
