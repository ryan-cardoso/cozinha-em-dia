import {parseQuantity} from './calculations.mjs?v=20261205-correcoes';

// O peso é informado em kg, com até três casas decimais (um grama).
export function validSaleQuantity(quantity, measure='unit'){
 if(!['unit','weight'].includes(measure)||!Number.isFinite(quantity)||quantity<=0||quantity>10000)return false;
 return measure==='unit'?Number.isInteger(quantity):Math.abs(quantity*1000-Math.round(quantity*1000))<1e-6;
}
export function parseSaleQuantity(raw,measure='unit'){
 const quantity=parseQuantity(raw);
 return validSaleQuantity(quantity,measure)?quantity:null;
}
// Soma antes de arredondar para não perder frações de centavo em uma venda mista.
export function saleAmount(items){
 if(!Array.isArray(items)||!items.length)return null;
 let totalMilliCents=0n;
 for(const item of items){if(!Number.isSafeInteger(item.price)||item.price<=0||!validSaleQuantity(item.quantity,item.measure||'unit'))return null;totalMilliCents+=BigInt(item.price)*BigInt(Math.round(item.quantity*1000));}
 const rounded=(totalMilliCents+500n)/1000n;
 return rounded>0n&&rounded<=100000000000n?Number(rounded):null;
}
