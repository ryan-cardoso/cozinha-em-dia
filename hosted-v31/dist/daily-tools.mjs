import {goal,goalFromEntries,addMonthsClamped,parseDate,periodBounds,roundRecipeCents,todayISO} from './calculations.mjs?v=20261205-correcoes';
import {remaining,saleRevenue,effectiveSaleCost,paymentsOf} from './finance.mjs?v=20261204-validacao';

export function dailyGoalProgress(target,sales) {
 if(!Number.isSafeInteger(target)||target<=0||!Number.isSafeInteger(sales)||sales<0)return null;
 return {target,sales,left:Math.max(0,target-sales),extra:Math.max(0,sales-target),percent:sales>=target?100:Math.floor(sales/target*100)};
}

export function verifiedGoal(settings,entries,ref=todayISO()){
 const info=goalFromEntries(settings,entries,ref);
 if(info.source==='manual')return {...info,detailFiltered:0};
 // Não trate estoque comprado como custo vendido nem presuma taxa zero.
 const {start}=periodBounds('month',ref), dates=new Set();
 let revenue=0,costs=0,fees=0,detailFiltered=0;
 for(const entry of entries){
  if(entry.type!=='sale'||entry.date<start||entry.date>ref)continue;
  const amount=saleRevenue(entry),cost=effectiveSaleCost(entry),payments=paymentsOf(entry);
  if(amount<=0||!Number.isSafeInteger(cost)||cost<0||remaining(entry)>0||!payments.length||
     payments.some(p=>p.date>ref||!Number.isSafeInteger(p.fee)||p.fee<0)){
   detailFiltered++;continue;
  }
  revenue+=amount;costs+=cost;fees+=payments.reduce((total,p)=>total+p.fee,0);dates.add(entry.date);
 }
 const rate=revenue>0?Math.round((costs+fees)/revenue*10000):null;
 if(dates.size<3||!Number.isSafeInteger(rate)||rate<0||rate>=10000)return {...info,goals:null,detailFiltered};
 const detail={start,end:ref,revenue,costs,fees,rate,unknownFees:false,usable:true};
 const days=info.scheduledDays===null?settings.days:info.scheduledDays;
 return {...info,source:'detalhado',detail,detailFiltered,rate,goals:goal({...settings,days,fixedMonthly:info.fixed,variableRate:rate})};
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
  if(key===month||entry.date?.slice(0,7)===month)currentNames.add(name);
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
  const {date,entry}=last[0];
  const endOfMonth=value=>periodBounds('month',value).end===value;
  // Se já venceu sempre no fim do mês, fevereiro não desloca os próximos.
  const endAligned=endOfMonth(date)&&endOfMonth(last[1].date)&&[date,last[1].date].some(value=>value.endsWith('-31'));
  const next=addMonthsClamped(date,1),dueDate=endAligned?periodBounds('month',next).end:next;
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
