import {inventoryAt} from './inventory.mjs?v=20261204-validacao';

/** O limite só é comparado com saldo quando há uma contagem inicial. */
export function stockLevel(ingredient,stock){
 const minimum=ingredient?.minStockBase;
 if(!Number.isFinite(minimum)||minimum<0)return 'not-set';
 if(!stock?.known)return 'needs-count';
 if(stock.quantity<=minimum)return stock.unknownSales?'possibly-low':'low';
 return stock.unknownSales?'incomplete':'ok';
}
export function lowStockAlerts(ingredients,entries,adjustments=[],asOf){
 return ingredients.filter(i=>Number.isFinite(i.minStockBase)&&i.minStockBase>=0).map(ingredient=>{
  const stock=inventoryAt(ingredient.id,entries,adjustments,asOf),level=stockLevel(ingredient,stock);
  return {ingredient,stock,level};
 }).filter(x=>x.level==='low'||x.level==='possibly-low').sort((a,b)=>{
  if(a.level!==b.level)return a.level==='low'?-1:1;
  return (a.stock.quantity-a.ingredient.minStockBase)-(b.stock.quantity-b.ingredient.minStockBase)||a.ingredient.name.localeCompare(b.ingredient.name,'pt-BR');
 });
}
