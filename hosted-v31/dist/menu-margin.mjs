import {recipeCost} from './calculations.mjs?v=20261205-correcoes';
import {simulatePrice} from './pricing.mjs?v=20261204-validacao';

export const menuChannels=[['direct','Balcão'],['message','WhatsApp'],['delivery','Delivery']];
export const defaultMenuRates={direct:0,message:0,delivery:0,target:3000};

export function validateMenuWatch(value,productIds){
  if(value===undefined)return true;
  if(!value||typeof value!=='object'||Array.isArray(value)||!value.rates||!Array.isArray(value.references)||value.references.length>10000)return false;
  if([...menuChannels.map(([id])=>id),'target'].some(id=>!Number.isInteger(value.rates[id])||value.rates[id]<0||value.rates[id]>=10000))return false;
  if(menuChannels.some(([id])=>value.rates[id]+value.rates.target>=10000))return false;
  const seen=new Set();
  for(const row of value.references){
    if(!row||typeof row.id!=='string'||!productIds.has(row.id)||seen.has(row.id)||
      !Number.isSafeInteger(row.cost)||row.cost<0||row.cost>100000000000||
      !Number.isSafeInteger(row.price)||row.price<1||row.price>100000000000)return false;
    seen.add(row.id);
    if(menuChannels.some(([id])=>!Number.isSafeInteger(row[id])||Math.abs(row[id])>100000000000))return false;
  }
  return true;
}

export function analyzeMenu(state,rates,asOf){
  const previous=new Map((state.settings.menuWatch?.references||[]).map(row=>[row.id,row]));
  const costCache=new Map();
  return state.products.map(product=>{
    const cost=recipeCost(product,state.ingredients,state.entries,asOf,state.inventoryAdjustments,costCache);
    const reference=previous.get(product.id);
    const channels=menuChannels.map(([id,label])=>{
      const price=product.channelPrices?.[id]??product.price;
      if(cost.amount===null)return {id,label,price,fee:rates[id]};
      const calculation=simulatePrice(cost.amount,price,rates[id],rates.target);
      const change=reference?calculation.currentRemaining-reference[id]:null;
      return {id,label,price,fee:rates[id],...calculation,change,
        below:!calculation.error&&calculation.currentRemaining*10000<rates.target*price};
    });
    return {product,cost:cost.amount,reference,channels,fallen:channels.some(c=>c.change<0),below:channels.some(c=>c.below)};
  });
}

export function captureMenuReference(rows){
  return rows.filter(row=>row.cost!==null&&row.channels.every(c=>!c.error)).map(row=>({
    id:row.product.id,cost:row.cost,price:row.product.price,...Object.fromEntries(row.channels.map(c=>[c.id,c.currentRemaining]))
  }));
}
