import test from 'node:test';
import assert from 'node:assert/strict';
import {packageQuantity,validPackageInfo} from '../dist/packages.mjs';
import {blankState,validateState} from '../dist/db.js';
import {latestIngredientPrice,recipeCost} from '../dist/calculations.mjs';

test('converte pacotes apenas quando o conteúdo e a unidade são conhecidos',()=>{
 assert.deepEqual(packageQuantity(3,500,'g','weight'),{quantityBase:1500,kind:'weight'});
 assert.deepEqual(packageQuantity(2,30,'un','unit'),{quantityBase:60,kind:'unit'});
 assert.deepEqual(packageQuantity(1.5,2,'l','volume'),{quantityBase:3000,kind:'volume'});
 assert.equal(packageQuantity(2,1,'l','weight'),null);
 assert.equal(packageQuantity(2,null,'kg','weight'),null);
 assert.equal(packageQuantity(0.001,0.001,'g','weight'),null);
 assert.equal(packageQuantity(1e7,1e7,'kg','weight'),null);
});
test('compra em pacotes alimenta preço por quilo e custo da receita',()=>{
 const ingredient={id:'t',name:'Tomate',kind:'weight',yieldRate:10000};
 const entry={id:'c',type:'purchase',description:'Tomate',date:'2026-11-12',amount:3000,settled:true,settledDate:'2026-11-12',ingredientId:'t',quantityBase:1500,packageInfo:{count:3,size:500,unit:'g'}};
 const product={recipe:{yieldQty:1,components:[{ingredientId:'t',qtyBase:50}]}};
 assert.equal(latestIngredientPrice('t',[entry],'2026-11-13').perBase,2);
 assert.equal(recipeCost(product,[ingredient],[entry],'2026-11-13').amount,100);
 const state=blankState();state.ingredients.push(ingredient);state.entries.push(entry);
 assert.equal(validateState(state),true);
 state.entries[0].quantityBase=1200;assert.equal(validateState(state),false);
 assert.equal(validPackageInfo({count:2,size:30,unit:'un'},60,'unit'),true);
 assert.equal(validPackageInfo({count:2,size:30,unit:'un'},60,'weight'),false);
});
test('item detalhado da nota conserva pacote e continua compatível com backup',()=>{
 const state=blankState();state.ingredients.push({id:'ovos',name:'Ovos',kind:'unit',yieldRate:null});
 state.entries.push({id:'n',type:'purchase',description:'Mercado',date:'2026-11-12',amount:6000,settled:false,settledDate:null,lines:[{name:'Ovos',ingredientId:'ovos',amount:6000,quantityBase:60,unitKind:'unit',packageInfo:{count:2,size:30,unit:'un'}}]});
 assert.equal(validateState(state),true);
 state.entries[0].lines[0].unitKind=null;assert.equal(validateState(state),false);
 state.entries[0].lines[0].unitKind='unit';
 state.entries[0].lines[0].packageInfo.unit='kg';assert.equal(validateState(state),false);
});
