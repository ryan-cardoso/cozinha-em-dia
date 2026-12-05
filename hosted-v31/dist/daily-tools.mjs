import {goalFromEntries, addMonthsClamped, parseDate, roundRecipeCents} from './calculations.mjs?v=20261204-validacao';
import {remaining,saleRevenue} from './finance.mjs?v=20261204-validacao';

export function dailyGoalProgress(target,sales) {
 if(!Number.isSafeInteger(target)||target<=0||!Number.isSafeInteger(sales)||sales<0)return null;
 return {target,sales,left:Math.max(0,target-sales),extra:Math.max(0,sales-target),percent:sales>=target?100:Math.floor(sales/target*100)};
}

export function verifiedGoal(settings,entries,ref){
 const info=goalFromEntries(settings,entries,ref);
 // Purchases can be stock for another month; never promote that ratio to a target.
 if(info.source!=='manual'){
  const days=new Set(entries.filter(x=>x.type==='sale'&&x.date>=info.detail?.start&&x.date<=info.detail?.end&&saleRevenue(x)>0).map(x=>x.date));
  if(info.source!=='detalhado'||info.detail?.unknownFees||days.size<3)return {...info,goals:null};
 }
 return info;
}

const norm=value=>String(value??'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
export function fixedBillSuggestions(entries,today){
 if(!parseDate(today))return [];
 const month=today.slice(0,7),year=Number(month.slice(0,4)),n=Number(month.slice(5,7)),current=year*12+n-1;
 const groups=new Map(),currentNames=new Set();
 for(const entry of entries){
  if(entry.type!=='expense')continue;
  const date=entry.dueDate||entry.date,name=norm(entry.description);
  if(!parseDate(date)||!name)continue;
  const key=date.slice(0,7),index=Number(key.slice(0,4))*12+Number(key.slice(5,7))-1;
  if(key===month)currentNames.add(name);
  if(!entry.fixedEligible||date>today||index>=current||current-index>6)continue;
  const history=groups.get(name)||new Map(),previous=history.get(key);
  if(!previous||date>previous.date||(date===previous.date&&(entry.created||'')>(previous.entry.created||'')))history.set(key,{date,index,entry});
  groups.set(name,history);
 }
 const out=[];
 for(const [name,history] of groups){
  if(currentNames.has(name))continue;
  const last=[...history.values()].sort((a,b)=>b.index-a.index);
  if(last.length<2||last[0].index!==current-1||last[1].index!==current-2)continue;
  const {date,entry}=last[0],dueDate=addMonthsClamped(date,1);
  if(dueDate)out.push({id:entry.id,description:entry.description,amount:entry.amount,dueDate});
 }
 return out.sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.description.localeCompare(b.description,'pt-BR'));
}

export function dayReviewTasks(entries,date){
 const tasks={openSales:0,uncategorized:0};
 for(const entry of entries){
  if(entry.date!==date)continue;
  if(entry.type==='sale'&&remaining(entry)>0)tasks.openSales++;
  if(entry.type==='expense'&&!entry.category)tasks.uncategorized++;
 }
 return tasks;
}

// Isolate the cost of replacing one ingredient, not the cost of the stock on hand.
export function recipePriceImpact(products,ingredient,trend){
 const delta=(trend?.latest?.perBase??NaN)-(trend?.previous?.perBase??NaN),yieldRatio=ingredient?.yieldRate==null?1:ingredient.yieldRate/10000;
 if(!ingredient||!Number.isFinite(delta)||delta===0||!(yieldRatio>0))return [];
 const out=[];
 for(const product of products){
  const recipe=product.recipe;
  if(!recipe?.components?.length||!Number.isFinite(recipe.yieldQty)||recipe.yieldQty<=0)continue;
  const quantity=recipe.components.filter(c=>c.ingredientId===ingredient.id).reduce((sum,c)=>sum+c.qtyBase,0);
  const amount=Math.sign(delta)*roundRecipeCents(Math.abs(delta)*quantity/yieldRatio/recipe.yieldQty);
  if(Number.isSafeInteger(amount)&&amount!==0)out.push({id:product.id,name:product.name,amount,unit:product.saleMeasure==='weight'?'kg':'porção'});
 }
 return out.sort((a,b)=>Math.abs(b.amount)-Math.abs(a.amount)||a.name.localeCompare(b.name,'pt-BR'));
}
