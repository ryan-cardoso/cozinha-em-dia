import {validSupplierReference} from './supplier-cost.mjs?v=20261204-validacao';
import {menuChannels,validateMenuWatch} from './menu-margin.mjs?v=20261205-correcoes';
import {validPackageInfo} from './packages.mjs?v=20261205-correcoes';
import {validSaleQuantity} from './sales-units.mjs?v=20261205-correcoes';
import {validateDayReviews} from './day-review.mjs?v=20261205-correcoes';
import {expenseCategoryKeys} from './categories.mjs?v=20261204-validacao';
import { parseDate, todayISO } from './calculations.mjs?v=20261205-correcoes';
import {validAdjustment,isCancelled,reductionsOf} from './finance.mjs?v=20261204-validacao';
const DB_NAME='cozinha-em-dia-local', STORE='app', KEY='state', VERSION=1;
export const blankState=()=>({schema:1,revision:0,settings:{name:'',mode:'simple',dailySalesGoal:null,days:null,fixedMonthly:null,variableRate:null,ownerGoal:null,profitGoal:null,capacityUnits:null,capacityPrice:null},entries:[],products:[],orders:[],ingredients:[],inventoryAdjustments:[],ingredientAliases:[],dayReviews:{},createdAt:new Date().toISOString()});
let db;
export async function openDB(){
 db=await new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,VERSION);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Feche outras abas do aplicativo e tente novamente.'))});
 db.onversionchange=()=>db.close();
 return db;
}
export function readState(){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly');const q=tx.objectStore(STORE).get(KEY);q.onsuccess=()=>{const v=q.result||blankState();if(v.revision===undefined)v.revision=0;if(!v.orders)v.orders=[];if(!v.ingredients)v.ingredients=[];if(!v.inventoryAdjustments)v.inventoryAdjustments=[];if(!v.ingredientAliases)v.ingredientAliases=[];if(!v.dayReviews)v.dayReviews={};resolve(v)};q.onerror=()=>reject(q.error);});}
export function writeState(state,expectedRevision){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),req=store.get(KEY);let conflict=false;req.onsuccess=()=>{const storedRevision=req.result?.revision??0;if(storedRevision!==expectedRevision){conflict=true;tx.abort();return;}store.put(state,KEY);};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(conflict?new Error('Os dados foram alterados em outra aba. Recarregue e confira antes de salvar.'):tx.error||new Error('Não foi possível salvar.'));});}
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const optionalInt=(n,min,max)=>n===null||integer(n,min,max);
const short=(v,max=150)=>typeof v==='string'&&v.length<=max;
export function validateState(value,{reference=todayISO(),strictRestore=false}={}){
 if(strictRestore&&!parseDate(reference))return false;
 const futurePayment=date=>strictRestore&&date>reference;
 if(!value||typeof value!=='object'||value.schema!==1||(value.revision!==undefined&&!integer(value.revision,0,Number.MAX_SAFE_INTEGER))||!value.settings||!Array.isArray(value.entries)||!Array.isArray(value.products))return false;
 if(!validateDayReviews(value.dayReviews))return false;
 const s=value.settings;if(!short(s.name,80)||!['simple','detail'].includes(s.mode)||!optionalInt(s.days,1,31)||!optionalInt(s.fixedMonthly,0,100000000000)||!optionalInt(s.variableRate,0,9999)||!optionalInt(s.ownerGoal,0,100000000000)||!optionalInt(s.profitGoal,0,100000000000))return false;
 if(s.dailySalesGoal!=null&&!integer(s.dailySalesGoal,1,100000000000))return false;
 if(s.openWeekdays!==undefined&&s.openWeekdays!==null&&(!Array.isArray(s.openWeekdays)||s.openWeekdays.length<1||s.openWeekdays.length>7||new Set(s.openWeekdays).size!==s.openWeekdays.length||s.openWeekdays.some(x=>!Number.isInteger(x)||x<0||x>6)))return false;
 if(s.workingOverrides!==undefined){if(!s.workingOverrides||typeof s.workingOverrides!=='object'||Array.isArray(s.workingOverrides)||Object.keys(s.workingOverrides).length>10000)return false;for(const [d,v] of Object.entries(s.workingOverrides))if(!parseDate(d)||typeof v!=='boolean')return false;}
 if(s.openingBalance!=null&&!integer(s.openingBalance,0,100000000000))return false;if((s.openingBalance==null)!==(s.openingDate==null)||(s.openingDate!=null&&!parseDate(s.openingDate)))return false;
 if((s.capacityUnits!==undefined&&!optionalInt(s.capacityUnits,1,100000))||(s.capacityPrice!==undefined&&!optionalInt(s.capacityPrice,1,100000000)))return false;
 if(value.entries.length>50000||value.products.length>10000||(value.ingredients!==undefined&&(!Array.isArray(value.ingredients)||value.ingredients.length>10000)))return false;
 const ingredientKinds=new Map((value.ingredients||[]).map(i=>[i?.id,i?.kind]));
 const ids=new Set();for(const e of value.entries){if(!e||!short(e.id,100)||!e.id||ids.has(e.id)||!['sale','purchase','expense','withdrawal'].includes(e.type)||!short(e.description,150)||!e.description.trim()||(e.created!==undefined&&!short(e.created,80))||!integer(e.amount,1,100000000000)||!parseDate(e.date)||typeof e.settled!=='boolean'||(e.settled&&(!parseDate(e.settledDate)||futurePayment(e.settledDate)))||(!e.settled&&e.settledDate!==null)||(e.dueDate!=null&&!parseDate(e.dueDate))||(e.estimateEligible!==undefined&&typeof e.estimateEligible!=='boolean')||(e.fixedEligible!==undefined&&typeof e.fixedEligible!=='boolean')||(e.ingredientId!=null&&!short(e.ingredientId,100))||(e.quantityBase!=null&&(!Number.isFinite(e.quantityBase)||e.quantityBase<=0||e.quantityBase>1e10))||(e.costSnapshot!=null&&!integer(e.costSnapshot,0,100000000000))||(e.productId!=null&&!short(e.productId,100))||(e.productQty!=null&&!validSaleQuantity(e.productQty,e.productMeasure||'unit')))return false;if(e.channel!==undefined&&!['','direta','aplicativo','entrega','outro'].includes(e.channel))return false;if(e.paymentMethod!==undefined&&!['','pix','dinheiro','debito','credito','outro'].includes(e.paymentMethod))return false;
 if(e.dailyTotal!==undefined&&(e.type!=='sale'||typeof e.dailyTotal!=='boolean'))return false;
 if(e.productMeasure!==undefined&&(e.type!=='sale'||!e.productId||!['unit','weight'].includes(e.productMeasure)))return false;
 if(e.orderId!==undefined&&(e.type!=='sale'||!short(e.orderId,100)||!e.orderId))return false;if(e.stockDate!==undefined&&(e.type!=='sale'||!e.orderId||(e.stockDate!==null&&!parseDate(e.stockDate))))return false;if(e.stockRecordedAt!==undefined&&e.stockRecordedAt!==null&&(e.type!=='sale'||!e.orderId||!e.stockDate||!short(e.stockRecordedAt,80)))return false;
 if(e.category!==undefined&&(e.type!=='expense'||!expenseCategoryKeys.has(e.category)))return false;
 if(e.packageInfo!==undefined&&(e.type!=='purchase'||!e.ingredientId||!ingredientKinds.has(e.ingredientId)||!validPackageInfo(e.packageInfo,e.quantityBase,ingredientKinds.get(e.ingredientId))))return false;
 if(e.saleItems!==undefined){if(e.type!=='sale'||!Array.isArray(e.saleItems)||e.saleItems.length<2||e.saleItems.length>100)return false;for(const item of e.saleItems)if(!item||!short(item.productId,100)||!item.productId||!short(item.name,100)||!item.name.trim()||!validSaleQuantity(item.quantity,item.measure||'unit')||(item.measure!==undefined&&!['unit','weight'].includes(item.measure))||!integer(item.unitPrice,1,100000000000))return false;if(e.productId!==e.saleItems[0].productId||e.productQty!==e.saleItems[0].quantity||(e.productMeasure||'unit')!==(e.saleItems[0].measure||'unit'))return false;}
 if(e.stockSnapshot!=null){if(typeof e.stockSnapshot.assumedLoss!=='boolean'||(e.stockSnapshot.incomplete!==undefined&&typeof e.stockSnapshot.incomplete!=='boolean')||!Array.isArray(e.stockSnapshot.items)||e.stockSnapshot.items.length>100)return false;for(const i of e.stockSnapshot.items)if(!i||!short(i.ingredientId,100)||!i.ingredientId||!Number.isFinite(i.qtyBase)||i.qtyBase<=0||i.qtyBase>1e10)return false;}
 if(e.payments!==undefined){if(!Array.isArray(e.payments)||e.payments.length>500)return false;let paid=0;const paymentIds=new Set();for(const p of e.payments){if(!p||!short(p.id,100)||!p.id||paymentIds.has(p.id)||!parseDate(p.date)||p.date<e.date||futurePayment(p.date)||!integer(p.amount,1,100000000000)||(p.fee!==null&&!integer(p.fee,0,p.amount)))return false;paymentIds.add(p.id);paid+=p.amount;}const complete=paid===e.amount;if(paid>e.amount||e.settled!==complete||(complete&&e.settledDate!==e.payments.map(p=>p.date).sort().at(-1))||(!complete&&e.settledDate!==null))return false;}
 if(!validAdjustment(e))return false;
 if(e.lines!==undefined){if(!Array.isArray(e.lines)||e.lines.length>100||(e.type==='purchase'&&e.ingredientId&&e.lines.length))return false;for(const l of e.lines){if(!l||!short(l.name,100)||!l.name.trim()||!integer(l.amount,1,100000000000)||(l.ingredientId!==null&&!short(l.ingredientId,100))||(l.quantityBase!==null&&(!Number.isFinite(l.quantityBase)||l.quantityBase<=0||l.quantityBase>1e10))||(l.unitKind!==null&&!['weight','volume','unit'].includes(l.unitKind)))return false;if(l.packageInfo!==undefined&&(!['weight','volume','unit'].includes(l.unitKind)||!validPackageInfo(l.packageInfo,l.quantityBase,l.unitKind)||(l.ingredientId&&ingredientKinds.get(l.ingredientId)!==l.unitKind)))return false;}}ids.add(e.id);}
 const pids=new Set();for(const p of value.products){if(!p||!short(p.id,100)||!p.id||pids.has(p.id)||!short(p.name,100)||!p.name.trim()||!integer(p.price,1,100000000000)||!optionalInt(p.cost,0,100000000000)||(p.saleMeasure!==undefined&&!['unit','weight'].includes(p.saleMeasure)))return false;if(p.recipe!==undefined&&p.recipe!==null){if(!Number.isFinite(p.recipe.yieldQty)||p.recipe.yieldQty<=0||p.recipe.yieldQty>100000||!Array.isArray(p.recipe.components)||p.recipe.components.length>100)return false;for(const c of p.recipe.components){if(!c||!short(c.ingredientId,100)||!c.ingredientId||!Number.isFinite(c.qtyBase)||c.qtyBase<=0||c.qtyBase>1e10)return false;}}pids.add(p.id);}
 if(!validateMenuWatch(s.menuWatch,pids))return false;
 for(const p of value.products)if(p.channelPrices!==undefined&&(
  !p.channelPrices||typeof p.channelPrices!=='object'||Array.isArray(p.channelPrices)||
  Object.entries(p.channelPrices).some(([key,amount])=>!menuChannels.some(([id])=>id===key)||!integer(amount,1,100000000000))
 ))return false;
 const productMap=new Map(value.products.map(p=>[p.id,p]));
 if(value.orders!==undefined){
  if(!Array.isArray(value.orders)||value.orders.length>50000)return false;
  const orderIds=new Set(),saleIds=new Set(),sales=new Map(value.entries.map(x=>[x.id,x]));
  for(const o of value.orders){
   if(!o||!short(o.id,100)||!o.id||orderIds.has(o.id)||!short(o.description,150)||!o.description.trim()||!short(o.customer,100)||!short(o.notes,500)||!parseDate(o.deliveryDate)||!short(o.time,5)||(o.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(o.time))||!['open','done','cancelled'].includes(o.status)||(o.status==='done'?!parseDate(o.completedDate):o.status==='open'?o.completedDate!==null:o.completedDate!==null&&!parseDate(o.completedDate))||(o.total!==null&&!integer(o.total,1,100000000000))||(o.created!==undefined&&!short(o.created,80))||(o.completedAt!=null&&(!o.completedDate||!short(o.completedAt,80))))return false;
   if(o.productId!==null&&(!short(o.productId,100)||!pids.has(o.productId)||!['unit','weight'].includes(o.productMeasure)||o.productMeasure!==(productMap.get(o.productId)?.saleMeasure||'unit')||!validSaleQuantity(o.productQty,o.productMeasure)))return false;
   if(o.productId===null&&(o.productQty!==null||o.productMeasure!==null))return false;
   if(o.saleId!==null){const sale=sales.get(o.saleId);if(!sale||sale.type!=='sale'||sale.orderId!==o.id||sale.stockDate!==(o.completedDate||null)||(o.completedAt!=null&&sale.stockRecordedAt!==o.completedAt)||(!o.completedDate&&sale.stockRecordedAt!=null)||(isCancelled(sale)&&(o.status!=='cancelled'||o.completedDate&&reductionsOf(sale).at(-1).date<o.completedDate))||saleIds.has(o.saleId))return false;saleIds.add(o.saleId);}
   orderIds.add(o.id);
  }
  for(const entry of value.entries)if(entry.orderId!==undefined&&(!orderIds.has(entry.orderId)||!saleIds.has(entry.id)))return false;
 }else if(value.entries.some(entry=>entry.orderId!==undefined))return false;
 const iids=new Set();for(const i of (value.ingredients||[])){if(!i||!short(i.id,100)||!i.id||iids.has(i.id)||!short(i.name,100)||!i.name.trim()||!['weight','volume','unit'].includes(i.kind)||!optionalInt(i.yieldRate,1,10000)||(i.minStockBase!==undefined&&(!Number.isFinite(i.minStockBase)||i.minStockBase<0||i.minStockBase>1e10)))return false;if(i.supplierReference!==undefined&&(!validSupplierReference(i.supplierReference,i.kind)||!parseDate(i.supplierReference.date)))return false;iids.add(i.id);}
 if(value.ingredientAliases!==undefined){if(!Array.isArray(value.ingredientAliases)||value.ingredientAliases.length>10000)return false;const names=new Set();for(const a of value.ingredientAliases){if(!a||!short(a.name,100)||!a.name||names.has(a.name)||!short(a.ingredientId,100)||!iids.has(a.ingredientId))return false;names.add(a.name);}}
 if(value.inventoryAdjustments!==undefined){if(!Array.isArray(value.inventoryAdjustments)||value.inventoryAdjustments.length>50000)return false;const adjIds=new Set();for(const a of value.inventoryAdjustments){if(!a||!short(a.id,100)||!a.id||adjIds.has(a.id)||!short(a.ingredientId,100)||!a.ingredientId||!['count','loss'].includes(a.kind)||!parseDate(a.date)||!Number.isFinite(a.qtyBase)||a.qtyBase<0||a.qtyBase>1e10||(a.totalCost!==undefined&&(!integer(a.totalCost,0,100000000000)||a.kind!=='count'||(a.qtyBase===0&&a.totalCost!==0)))||(a.kind==='loss'&&a.qtyBase===0)||(a.note!==undefined&&!short(a.note,150))||(a.created!==undefined&&!short(a.created,80)))return false;adjIds.add(a.id);}}
 return true;
}
export const makeId=()=>globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const teamKey=id=>'team:'+id;

export function localTeams(){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readonly');
    const req=tx.objectStore(STORE).openCursor(IDBKeyRange.bound('team:','team:\uffff'));
    const teams=[];
    req.onsuccess=()=>{
      const cursor=req.result;
      if(!cursor){resolve(teams);return;}
      const {id,name,role,dirty,revision,updated,savedDraft}=cursor.value;
      teams.push({id,name,role,dirty,revision,updated,hasSavedDraft:!!savedDraft});
      cursor.continue();
    };
    req.onerror=()=>reject(req.error);
  });
}

// Each operation reads and writes the draft in a single IndexedDB transaction.
export function teamDraft(id,transform){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,transform?'readwrite':'readonly'),store=tx.objectStore(STORE);
    const req=store.get(teamKey(id));
    let value,error;
    req.onsuccess=()=>{
      value=req.result??null;
      if(!transform)return;
      try{
        value=transform(value);
        if(value===null)store.delete(teamKey(id));else store.put(value,teamKey(id));
      }catch(err){error=err;tx.abort();}
    };
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(error??tx.error??new Error('A cópia da equipe não pôde ser gravada.'));
    tx.onerror=()=>reject(tx.error);
  });
}
