import test from 'node:test';
import assert from 'node:assert/strict';
import {ingredientPriceChange,ingredientPriceHistory,ingredientPriceTrends,latestIngredientPrice} from '../dist/calculations.mjs';

test('compara preços com unidades equivalentes e ignora compras futuras',()=>{
 const entries=[{id:'a',type:'purchase',date:'2026-11-01',amount:6400,ingredientId:'t',quantityBase:8000},
  {id:'b',type:'purchase',date:'2026-11-10',amount:5000,ingredientId:'t',quantityBase:5000},
  {id:'c',type:'purchase',date:'2026-12-01',amount:2000,ingredientId:'t',quantityBase:1000}];
 const result=ingredientPriceChange('t',entries,'2026-11-12');assert.ok(Math.abs(result.percent-25)<1e-9);
 assert.ok(Math.abs(ingredientPriceTrends(entries,'2026-11-12').get('t').percent-25)<1e-9);
 assert.equal(latestIngredientPrice('t',entries,'2026-11-12').perBase,1);
 assert.equal(ingredientPriceChange('t',entries,'2026-11-05'),null);
});
test('itens repetidos do mesmo ingrediente na mesma nota formam uma única compra',()=>{
 const entries=[{id:'a',type:'purchase',date:'2026-11-01',lines:[
  {ingredientId:'t',amount:2000,quantityBase:2000},{ingredientId:'t',amount:1200,quantityBase:1000},
  {ingredientId:'outro',amount:100,quantityBase:100}]}];
 const history=ingredientPriceHistory('t',entries,'2026-11-12');
 assert.equal(history.length,1);assert.equal(history[0].amount,3200);assert.equal(history[0].quantityBase,3000);
 assert.equal(ingredientPriceChange('t',entries,'2026-11-12'),null);
 assert.equal(ingredientPriceTrends(entries,'2026-11-12').has('t'),false);
});
