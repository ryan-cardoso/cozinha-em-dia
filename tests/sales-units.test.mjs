import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSaleQuantity,saleAmount} from '../dist/sales-units.mjs';
import {recipeCost} from '../dist/calculations.mjs';
import {bundleSnapshots,inventoryAt} from '../dist/inventory.mjs';
import {blankState,validateState} from '../dist/db.js';

test('aceita até gramas em kg e exige unidade inteira para produto vendido por unidade',()=>{
 assert.equal(parseSaleQuantity('0,350','weight'),0.35);
 assert.equal(parseSaleQuantity('0,350','unit'),null);
 assert.equal(parseSaleQuantity('0,0001','weight'),null);
 assert.equal(parseSaleQuantity('2','unit'),2);
 assert.equal(saleAmount([{price:5990,quantity:0.35,measure:'weight'}]),2097);
 assert.equal(saleAmount([{price:5990,quantity:0.35,measure:'weight'},{price:500,quantity:2,measure:'unit'}]),3097);
 assert.equal(saleAmount([{price:1,quantity:0.001,measure:'weight'}]),null);
});
test('venda por peso alimenta custo, ingredientes e estoque proporcionalmente',()=>{
 const ingredient={id:'farinha',name:'Farinha',kind:'weight',yieldRate:10000};
 const product={id:'bolo',name:'Bolo',price:5990,cost:null,saleMeasure:'weight',recipe:{yieldQty:2,components:[{ingredientId:'farinha',qtyBase:1000}]}};
 const count={id:'contagem',ingredientId:'farinha',kind:'count',date:'2026-11-10',qtyBase:2000,totalCost:2000};
 assert.equal(recipeCost(product,[ingredient],[],'2026-11-13',[count]).amount,500);
 const snapshot=bundleSnapshots([{productId:'bolo',quantity:0.35}],[product],[ingredient],[],[count],'2026-11-13');
 assert.equal(snapshot.costSnapshot,175);
 assert.equal(snapshot.stockSnapshot.items[0].qtyBase,175);
 const sale={id:'venda',type:'sale',date:'2026-11-13',stockSnapshot:snapshot.stockSnapshot};
 assert.equal(inventoryAt('farinha',[sale],[count],'2026-11-13').quantity,1825);
});
test('cópias antigas e novas são aceitas; unidade fracionada e medidas incoerentes não',()=>{
 const s=blankState();s.products=[{id:'p',name:'Bolo',price:5990,cost:1000,saleMeasure:'weight'},{id:'u',name:'Suco',price:500,cost:100}];
 s.entries=[{id:'e',type:'sale',description:'Bolo e suco',date:'2026-11-13',amount:3097,settled:false,settledDate:null,productId:'p',productQty:0.35,productMeasure:'weight',saleItems:[{productId:'p',name:'Bolo',quantity:0.35,measure:'weight',unitPrice:5990},{productId:'u',name:'Suco',quantity:2,measure:'unit',unitPrice:500}]}];
 assert.equal(validateState(s),true);
 s.entries[0].saleItems[1].quantity=0.5;assert.equal(validateState(s),false);
 s.entries[0].saleItems[1].quantity=2;s.entries[0].productMeasure='unit';assert.equal(validateState(s),false);
 s.entries=[{id:'old',type:'sale',description:'Suco',date:'2026-11-13',amount:500,settled:false,settledDate:null,productId:'u',productQty:1}];
 assert.equal(validateState(s),true);
});
test('custos fracionados são arredondados apenas no fim da venda',()=>{
 const products=[{id:'a',cost:1},{id:'b',cost:1}];
 const snap=bundleSnapshots([{productId:'a',quantity:0.5},{productId:'b',quantity:0.5}],products,[],[],[],'2026-11-13');
 assert.equal(snap.costSnapshot,1);
});
