import {replacementPrice} from './supplier-cost.mjs?v=20261204-validacao';
import {weightedIngredientPrice} from './costing.mjs?v=20261204-validacao';
import {financialPeriod,paymentsOf,remaining,saleRevenue,effectiveSaleCost} from './finance.mjs?v=20261204-validacao';
export function todayISO(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y,m,d] = value.split('-').map(Number); const result = new Date(y,m-1,d,12);
  if (result.getFullYear() !== y || result.getMonth() !== m-1 || result.getDate() !== d) return null;
  return result;
}
export function money(cents) {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return '—';
  return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents / 100);
}
export function parseDecimal(input) {
  let s=String(input ?? '').trim().replace(/^R\$\s*/i,'');
  if(!s)return null;
  if(s.includes(',')){
   // Só retire pontos de um agrupamento de milhares completo.
   if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(s))return NaN;
   s=s.replace(/\./g,'').replace(',','.');
  }else if(/^\d{1,3}(?:\.\d{3})+$/.test(s)){
   s=s.replace(/\./g,'');
  }
  if(!/^\d+(?:\.\d{1,2})?$/.test(s))return NaN;
  const [whole,fraction='']=s.split('.');
  const cents=Number(whole)*100+Number((fraction+'00').slice(0,2));
  return Number.isSafeInteger(cents)&&cents<=100000000000?cents:NaN;
}
export function dateText(iso, opts={day:'2-digit',month:'short',year:'numeric'}) {
  const d=parseDate(iso); return d ? new Intl.DateTimeFormat('pt-BR',opts).format(d).replace(/\.$/,'') : '';
}
export function periodBounds(kind, iso) {
  const anchor = parseDate(iso); if(!anchor) throw new Error('Data inválida');
  const start=new Date(anchor), end=new Date(anchor);
  if(kind==='week') {const offset=(anchor.getDay()+6)%7; start.setDate(anchor.getDate()-offset); end.setTime(start.getTime()); end.setDate(start.getDate()+6);}
  else if(kind==='month') {start.setDate(1); end.setMonth(end.getMonth()+1,0);}
  else if(kind==='year') {start.setMonth(0,1);end.setMonth(11,31);}
  else if(kind!=='day') throw new Error('Período inválido');
  return {start:todayISO(start),end:todayISO(end)};
}
export function shiftPeriod(kind,iso,amount){
 const d=parseDate(iso);if(!d)throw new Error('Data inválida');
 if(kind==='day')d.setDate(d.getDate()+amount); else if(kind==='week')d.setDate(d.getDate()+amount*7);else if(kind==='month'){d.setDate(1);d.setMonth(d.getMonth()+amount);}else if(kind==='year'){d.setMonth(0,1);d.setFullYear(d.getFullYear()+amount);}return todayISO(d);
}
export function periodLabel(kind,iso){
 const {start,end}=periodBounds(kind,iso);
 if(kind==='day')return dateText(start,{day:'2-digit',month:'short',year:'numeric'});
 if(kind==='week')return `${dateText(start,{day:'2-digit',month:'short'})} – ${dateText(end,{day:'2-digit',month:'short',year:'numeric'})}`;
 if(kind==='month')return new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(parseDate(start));
 return String(parseDate(start).getFullYear());
}
const inRange=(v,a,b)=>typeof v==='string'&&v>=a&&v<=b;
export function summarize(entries,start,end){return financialPeriod(entries,start,end);}

export function goal(settings){
 const fixed=settings.fixedMonthly, bps=settings.variableRate, days=settings.days;
 if(!Number.isSafeInteger(fixed)||fixed<0||!Number.isSafeInteger(bps)||bps<0||bps>=10000||!Number.isInteger(days)||days<1||days>31)return null;
 const target = amount => ({monthly:Math.ceil(amount*10000/(10000-bps)),daily:Math.ceil(Math.ceil(amount*10000/(10000-bps))/days)});
 const operation=target(fixed);
 const withOwner=settings.ownerGoal===null?null:target(fixed+settings.ownerGoal);
 const withProfit=settings.ownerGoal===null||settings.profitGoal===null?null:target(fixed+settings.ownerGoal+settings.profitGoal);
 return {operation,withOwner,withProfit};
}

/** A current-period proxy, not cost of goods sold: purchases may build inventory. */
export function purchaseEstimate(entries, referenceDate=todayISO()){
 const {start,end}=periodBounds('month',referenceDate);const until=referenceDate<end?referenceDate:end;
 let sales=0,purchases=0,salesCount=0,purchaseCount=0;
 for(const item of entries){if(!inRange(item.date,start,until))continue;
  if(item.type==='sale'){sales+=saleRevenue(item);salesCount++;}
  if(item.type==='purchase'&&item.estimateEligible!==false){purchases+=item.amount;purchaseCount++;}
 }
 const rate=sales>0&&purchaseCount?Math.round(purchases*10000/sales):null;
 return {start,end:until,sales,purchases,salesCount,purchaseCount,rate,usable:Number.isSafeInteger(rate)&&rate>=0&&rate<10000};
}
export function detailedSalesRate(entries,ref=todayISO()){
 const {start,end}=periodBounds('month',ref),until=ref<end?ref:end;
 const sales=entries.filter(x=>x.type==='sale'&&inRange(x.date,start,until));
 // Cancelar a receita não desfaz custo/recebimento já ocorrido. Uma encomenda
 // cancelada sem produzir é tratada como custo zero, igual ao resultado detalhado.
 const effectiveCosts=sales.map(effectiveSaleCost);
 if(!sales.length||effectiveCosts.some(cost=>!Number.isSafeInteger(cost)||cost<0))return null;
 const revenue=sales.reduce((n,x)=>n+saleRevenue(x),0),costs=effectiveCosts.reduce((n,cost)=>n+cost,0);
 const payments=sales.flatMap(paymentsOf),fees=payments.reduce((n,p)=>n+(p.fee??0),0);
 const unknownFees=payments.some(p=>p.fee==null)||sales.some(x=>remaining(x)>0);
 const rate=revenue>0?Math.round((costs+fees)*10000/revenue):null;
 return {start,end:until,revenue,costs,fees,rate,unknownFees,usable:Number.isSafeInteger(rate)&&rate>=0&&rate<10000};
}
export function scheduledDaysInMonth(settings,ref=todayISO()){const days=settings.openWeekdays;if(!Array.isArray(days)||!days.length)return null;const b=periodBounds('month',ref),first=parseDate(b.start),last=parseDate(b.end),overrides=settings.workingOverrides||{};let count=0;for(let d=new Date(first);d<=last;d.setDate(d.getDate()+1)){const key=todayISO(d),open=Object.hasOwn(overrides,key)?overrides[key]:days.includes(d.getDay());if(open)count++;}return count;}
export function goalFromEntries(settings,entries,ref=todayISO()){
 let estimate=purchaseEstimate(entries,ref);
 if(!estimate.usable){
  for(let offset=1;offset<=3;offset++){const start=shiftPeriod('month',ref,-offset),bounds=periodBounds('month',start),prior=purchaseEstimate(entries,bounds.end);if(prior.usable){estimate=prior;break;}}
 }
 const manual=settings.variableRate,detail=detailedSalesRate(entries,ref);
 const rate=manual!==null&&manual!==undefined?manual:(detail?.usable?detail.rate:estimate.usable?estimate.rate:null);
 let fixed=settings.fixedMonthly,fixedSource=fixed!==null&&fixed!==undefined?'manual':'indisponivel',fixedRange=null;
 if(fixedSource==='indisponivel'){
  for(let offset=0;offset<=3;offset++){const first=offset?shiftPeriod('month',ref,-offset):ref,bounds=periodBounds('month',first),until=bounds.end;
   const marked=entries.filter(x=>x.type==='expense'&&x.fixedEligible===true&&inRange(x.date,bounds.start,until));
   if(marked.length){fixed=marked.reduce((n,x)=>n+x.amount,0);fixedSource='lancamentos';fixedRange={start:bounds.start,end:until,count:marked.length,includesFuture:offset===0&&marked.some(x=>x.date>ref)};break;}
  }
 }
 const scheduled=scheduledDaysInMonth(settings,ref),days=scheduled===null?settings.days:scheduled;return {goals:goal({...settings,days,fixedMonthly:fixed,variableRate:rate}),scheduledDays:scheduled,source:manual!==null&&manual!==undefined?'manual':detail?.usable?'detalhado':estimate.usable?'compras':'indisponivel',estimate,detail,rate,fixed,fixedSource,fixedRange};
}
export const unitInfo={g:{kind:'weight',factor:1,label:'g'},kg:{kind:'weight',factor:1000,label:'kg'},ml:{kind:'volume',factor:1,label:'ml'},l:{kind:'volume',factor:1000,label:'L'},un:{kind:'unit',factor:1,label:'un.'}};
export function parseQuantity(input){
 const s=String(input??'').trim().replace(',','.');if(!s)return null;
 if(!/^\d+(?:\.\d{1,3})?$/.test(s))return NaN;
 const n=Number(s);return Number.isFinite(n)&&n>0&&n<=10000000?n:NaN;
}
export function ingredientPriceHistory(ingredientId,entries,asOf=todayISO()){
 const matches=[];
 for(const x of entries){if(x.type!=='purchase'||x.date>asOf)continue;
  let amount=0,quantityBase=0;
  if(x.ingredientId===ingredientId&&Number.isFinite(x.quantityBase)&&x.quantityBase>0){amount+=x.amount;quantityBase+=x.quantityBase;}
  for(const line of x.lines||[]){if(line.ingredientId===ingredientId&&Number.isFinite(line.quantityBase)&&line.quantityBase>0){amount+=line.amount;quantityBase+=line.quantityBase;}}
  if(quantityBase>0)matches.push({id:x.id||'',date:x.date,created:x.created||'',amount,quantityBase,perBase:amount/quantityBase});
 }
 return matches.sort((a,b)=>b.date.localeCompare(a.date)||b.created.localeCompare(a.created)||b.id.localeCompare(a.id));
}
export function latestIngredientPrice(ingredientId,entries,asOf=todayISO()){
 const last=ingredientPriceHistory(ingredientId,entries,asOf)[0];
 return last?{perBase:last.perBase,date:last.date,amount:last.amount,quantityBase:last.quantityBase}:null;
}
export function ingredientPriceChange(ingredientId,entries,asOf=todayISO()){
 const [latest,previous]=ingredientPriceHistory(ingredientId,entries,asOf);
 if(!latest||!previous||previous.perBase<=0)return null;
 return {latest,previous,percent:(latest.perBase-previous.perBase)*100/previous.perBase};
}
export function ingredientPriceTrends(entries,asOf=todayISO()){
 const histories=new Map();
 for(const entry of entries){
  if(entry.type!=='purchase'||entry.date>asOf)continue;
  const parts=new Map(),add=(id,amount,quantityBase)=>{
   if(!id||!Number.isFinite(quantityBase)||quantityBase<=0)return;
   const old=parts.get(id)||{amount:0,quantityBase:0};old.amount+=amount;old.quantityBase+=quantityBase;parts.set(id,old);
  };
  add(entry.ingredientId,entry.amount,entry.quantityBase);
  for(const line of entry.lines||[])add(line.ingredientId,line.amount,line.quantityBase);
  for(const [id,value] of parts){
   const record={id:entry.id||'',date:entry.date,created:entry.created||'',...value,perBase:value.amount/value.quantityBase};
   const history=histories.get(id)||[];history.push(record);
   history.sort((a,b)=>b.date.localeCompare(a.date)||b.created.localeCompare(a.created)||b.id.localeCompare(a.id));
   if(history.length>2)history.pop();histories.set(id,history);
  }
 }
 const trends=new Map();for(const [id,[latest,previous]] of histories)if(previous&&previous.perBase>0)trends.set(id,{latest,previous,percent:(latest.perBase-previous.perBase)*100/previous.perBase});
 return trends;
}
// Custos de receita podem vir de razões fracionárias. Trate a vizinhança
// imediata de meio centavo como o próprio empate, não como um centavo a menos.
export function roundRecipeCents(value){
 const half=Math.floor(value)+0.5;
 return value<half&&half-value<=Number.EPSILON*Math.max(1,value)?Math.ceil(half):Math.round(value);
}
export function recipeCost(product,ingredients,entries,asOf=todayISO(),adjustments=[],costCache=null,useReference=false,precise=false){
 if(!product.recipe||!product.recipe.components?.length||!(product.recipe.yieldQty>0))return {amount:product.cost??null,source:product.cost==null?'missing':'manual',missing:[]};
 let total=0;const missing=[];let assumedLoss=false,usesLatest=false,usesReference=false;
 for(const c of product.recipe.components){
  let source=costCache?.get(c.ingredientId);
  if(!source){
   const ing=ingredients.find(x=>x.id===c.ingredientId),average=ing&&weightedIngredientPrice(ing.id,entries,adjustments,asOf);
   const reference=useReference&&replacementPrice(ing,asOf);
   source={ing,average,reference,price:reference||average||(ing&&latestIngredientPrice(ing.id,entries,asOf))};
   costCache?.set(c.ingredientId,source);
  }
  const {ing,average,price,reference}=source;
  if(reference)usesReference=true;
  else if(!average&&price)usesLatest=true;
  if(!ing||!price){missing.push(ing?.name||'Ingrediente removido');continue;}
  const yieldRatio=ing.yieldRate==null?1:ing.yieldRate/10000;
  if(ing.yieldRate==null)assumedLoss=true;
  total+=(c.qtyBase/yieldRatio)*price.perBase;
 }
 if(missing.length)return {amount:null,source:'recipe',missing,assumedLoss,...(useReference?{usesReference}:{})};
 const perUnit=total/product.recipe.yieldQty;
 return {amount:precise?perUnit:roundRecipeCents(perUnit),source:'recipe',missing,assumedLoss,usesLatest,...(useReference?{usesReference}:{})};
}
// Leia o token monetário inteiro antes de validar. Uma parte ilegível do total
// não pode ser tratada como preço, nem substituída pelo preço unitário anterior.
function lastReceiptAmount(text,{item=false}={}){
 const tokens=[...text.matchAll(/(?<![\p{L}\p{N}.,+−-])(?:R\$\s*)?([+−-]?\s*\d[\d.,]*[.,]\d+)(?![\p{L}\p{N}]|[.,]\d)/giu)];
 const last=tokens.at(-1);
 if(!last||!/[.,]\d{2}$/.test(last[1]))return null;
 const before=text.slice(0,last.index),after=text.slice(last.index+last[0].length);
 if(/\(\s*(?:R\$\s*)?$/i.test(before)&&/^\s*\)/.test(after))return null;
 if(/^\s*[+−-](?:\s|$)/.test(after))return null;
 if(item&&(/(?:^|\s)(?:x|×|\*|v(?:alor|\.)?\s*un(?:it(?:[áa]rio)?)?\.?|pre[cç]o\s+por\s+(?:kg|g|l|ml|un))\s*[:=]?\s*(?:R\$\s*)?$/iu.test(before)||/^\s*\/\s*(?:kg|g|ml|l|un)\b/iu.test(after)))return null;
 const amount=parseDecimal(last[1]);
 return amount>0?amount:null;
}
export function receiptHints(text){
 const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const candidates=[];
 for(const line of lines){
  if(/\b(?:sub[ -]?total|troco|descontos?|tribut(?:os?)?|impost(?:os?)?|pago|pagamentos?|dinheiro|cr[eé]dito|d[eé]bito)\b/i.test(line))continue;
  if(/\btotal\b/i.test(line)){const parsed=lastReceiptAmount(line);if(parsed!==null)candidates.push(parsed);}
 }
 const dates=[...String(text||'').matchAll(/\b(\d{2})[\/.-](\d{2})[\/.-](\d{4})\b/g)].map(m=>`${m[3]}-${m[2]}-${m[1]}`).filter(x=>parseDate(x));
 const amounts=[...new Set(candidates)],uniqueDates=[...new Set(dates)];
 return {total:amounts.length===1?amounts[0]:null,date:uniqueDates.length===1?uniqueDates[0]:null,ambiguous:amounts.length>1||uniqueDates.length>1};
}
export function productSalesSummary(entries,start,end){
 const sales=entries.filter(x=>x.type==='sale'&&inRange(x.date,start,end));
 const withCost=sales.filter(x=>Number.isSafeInteger(effectiveSaleCost(x))&&effectiveSaleCost(x)>=0);
 return {salesCount:sales.length,withCostCount:withCost.length,trackedRevenue:withCost.reduce((n,x)=>n+saleRevenue(x),0),trackedCost:withCost.reduce((n,x)=>n+effectiveSaleCost(x),0),complete:sales.length>0&&sales.length===withCost.length};
}
export function receiptItems(text){
 const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),out=[];
 for(const line of lines){
  if(/\b(?:subtotal|sub-total|descontos?|troco|tribut(?:os?)?|impost(?:os?)?|data|c[nm]pj|cpf|pagamentos?|dinheiro|cr[eé]dito|d[eé]bito)\b/i.test(line))continue;
  const match=line.match(/^(.+?)\s+(\d+(?:[.,]\d{1,3})?)\s*(KG|G|ML|L|UN(?:ID(?:ADE)?)?\.?)(?:\s|$)(.*)$/i);if(!match)continue;
  const name=match[1].trim().replace(/^\d+\s+/,'');const quantity=parseQuantity(match[2]);const unit=match[3].toLowerCase().startsWith('un')?'un':match[3].toLowerCase();
  if(!name||/\btotal\b/i.test(name)||!quantity||Number.isNaN(quantity)||!unitInfo[unit])continue;
  const amount=lastReceiptAmount(match[4],{item:true});if(amount===null)continue;
  out.push({name:name.slice(0,100),quantity,unit,amount});if(out.length>=50)break;
 }
 return out;
}
export function capacity(settings){
 const units=settings.capacityUnits,price=settings.capacityPrice;
 if(!Number.isInteger(units)||units<1||units>100000||!Number.isSafeInteger(price)||price<1||price>100000000)return null;
 return {units,price,daily:units*price};
}
export function addMonthsClamped(iso,months){
 const date=parseDate(iso);if(!date||!Number.isInteger(months))throw new Error('Data inválida');
 const day=date.getDate(),target=new Date(date.getFullYear(),date.getMonth()+months,1,12),last=new Date(target.getFullYear(),target.getMonth()+1,0,12).getDate();target.setDate(Math.min(day,last));return todayISO(target);
}
export function purchaseBasedResult(entries,start,end){
 const relevant=entries.filter(x=>inRange(x.date,start,end));const sales=relevant.filter(x=>x.type==='sale');const purchases=relevant.filter(x=>x.type==='purchase'&&x.estimateEligible!==false);const expenses=relevant.filter(x=>x.type==='expense');
 if(!sales.length||!purchases.length)return null;
 const revenue=sales.reduce((n,x)=>n+saleRevenue(x),0),purchased=purchases.reduce((n,x)=>n+x.amount,0),operating=expenses.reduce((n,x)=>n+x.amount,0);
 return {revenue,purchased,operating,value:revenue-purchased-operating,expenseCount:expenses.length};
}
