import test from 'node:test';
import assert from 'node:assert/strict';
import {stockLevel,lowStockAlerts} from '../dist/stock-alerts.mjs';
import {blankState,validateState} from '../dist/db.js';

const tomato={id:'t',name:'Tomate',kind:'weight',yieldRate:null,minStockBase:2000};
test('alerta depende de contagem, respeita limite e informa quando o saldo é parcial',()=>{
 assert.equal(stockLevel(tomato,{known:false}),'needs-count');
 assert.equal(stockLevel(tomato,{known:true,quantity:2500,unknownSales:0}),'ok');
 assert.equal(stockLevel(tomato,{known:true,quantity:2000,unknownSales:0}),'low');
 assert.equal(stockLevel(tomato,{known:true,quantity:1000,unknownSales:2}),'possibly-low');
 assert.equal(stockLevel(tomato,{known:true,quantity:3000,unknownSales:2}),'incomplete');
 assert.equal(stockLevel({...tomato,minStockBase:undefined},{known:true,quantity:0}),'not-set');
});
test('compra em pacote atualiza estoque e alerta sem contar compra duas vezes',()=>{
 const entries=[{id:'p',type:'purchase',date:'2026-11-12',amount:3000,ingredientId:'t',quantityBase:1500,packageInfo:{count:3,size:500,unit:'g'}}];
 const counts=[{id:'a',ingredientId:'t',kind:'count',date:'2026-11-01',qtyBase:0}];
 const [alert]=lowStockAlerts([tomato],entries,counts,'2026-11-13');
 assert.equal(alert.level,'low');assert.equal(alert.stock.quantity,1500);
 assert.equal(lowStockAlerts([tomato],entries,[],'2026-11-13').length,0);
});
test('limite mínimo é opcional e validado ao salvar ou restaurar',()=>{
 const state=blankState();state.ingredients.push(tomato);assert.equal(validateState(state),true);
 state.ingredients[0]={...tomato,minStockBase:0};assert.equal(validateState(state),true);
 state.ingredients[0]={...tomato,minStockBase:-1};assert.equal(validateState(state),false);
 delete state.ingredients[0].minStockBase;assert.equal(validateState(state),true);
});
