import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState,validateState} from '../dist/db.js';
import {analyzeMenu,captureMenuReference} from '../dist/menu-margin.mjs';

const settings={direct:0,message:300,delivery:2200,target:3000};
test('compra mais cara ou nova taxa mostra a perda por canal e recalcula preço',()=>{
 const state=blankState();
 state.ingredients=[{id:'t',name:'Tomate',kind:'weight',yieldRate:10000}];
 state.products=[{id:'h',name:'Hambúrguer',price:2500,cost:null,channelPrices:{delivery:2700},recipe:{yieldQty:1,components:[{ingredientId:'t',qtyBase:1000}]}}];
 state.entries=[{id:'c',type:'purchase',date:'2026-11-22',amount:1000,ingredientId:'t',quantityBase:1000}];
 const before=analyzeMenu(state,settings,'2026-11-22');
 assert.equal(before[0].cost,1000);
 state.settings.menuWatch={rates:settings,references:captureMenuReference(before)};
 state.entries.push({id:'d',type:'purchase',date:'2026-11-23',amount:1300,ingredientId:'t',quantityBase:1000});
 const [row]=analyzeMenu(state,{...settings,delivery:3000},'2026-11-23');
 assert.equal(row.cost,1300);assert.equal(row.fallen,true);
 assert.equal(row.channels[0].change,-300);
 assert.equal(row.channels[2].change,-516);
 assert.equal(row.channels[2].suggested,3250);
 assert.equal(row.channels[2].below,true);
});
test('backup preserva preferências e rejeita taxa maior e referências duplicadas',()=>{
 const state=blankState();
 state.products=[{id:'h',name:'Hambúrguer',price:2500,cost:1100,channelPrices:{delivery:2800}}];
 state.settings.menuWatch={rates:settings,references:captureMenuReference(analyzeMenu(state,settings,'2026-11-22'))};
 assert.equal(validateState(state),true);
 state.settings.menuWatch.references.push({...state.settings.menuWatch.references[0]});
 assert.equal(validateState(state),false);
});
