import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDate,todayISO,summarize,recipeCost} from '../dist/calculations.mjs';
import {saleAmount} from '../dist/sales-units.mjs';
import {packageQuantity,validPackageInfo,editableQuantity} from '../dist/packages.mjs';
import {simulatePrice} from '../dist/pricing.mjs';
import {calendarGrid,calendarEvents} from '../dist/calendar.mjs';
import {cancelSale,addRefund,applyPayments,availableRefund,remaining,saleRevenue} from '../dist/finance.mjs';
import {inventoryAt,bundleSnapshots} from '../dist/inventory.mjs';
import {weightedIngredientPrice} from '../dist/costing.mjs';
import {dayReviewStatus,makeDayReview} from '../dist/day-review.mjs';
import {filterMovements} from '../dist/movements.mjs';
import {suggestIngredient,learnReceiptMappings} from '../dist/receipt-matching.mjs';
import {blankState,validateState} from '../dist/db.js';
import {makeBackupFile,openBackupFile} from '../dist/backup-file.mjs';
import {restoreValidatedBackup} from '../dist/restore.mjs';
const d='2026-12-05', prev='2026-12-04', next='2026-12-06';
let seed=693173;
const r=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;};
const s=(amount,date=d,id='v')=>({id,description:'Marmita '+id,type:'sale',amount,date,settled:false,settledDate:null});
const buy=(value,qty,date=d,id='c')=>({id,description:'Tomate',type:'purchase',amount:value,date,quantityBase:qty,ingredientId:'t'});
const verify=(checks,label)=>assert.ok(checks.every(x=>x===true),label);

await test('01 | Venda mista: 1.200 carrinhos comparados com aritmética exata',()=>{
 for(let i=0;i<1200;i++){
  let cents=0n;const cart=Array.from({length:1+r(12)},()=>{
   const measure=r(2)?'weight':'unit', m=measure==='unit'?(1+r(70))*1000:1+r(7000),price=1+r(48000);
   cents+=BigInt(m)*BigInt(price);return {price,measure,quantity:m/1000};
  });
  assert.equal(saleAmount(cart),Number((cents+500n)/1000n));
 }
});

await test('02 | Embalagens: 1.000 conversões e nova edição sem perda',()=>{
 const units=[['g','weight',1],['kg','weight',1000],['ml','volume',1],['l','volume',1000],['un','unit',1]];
 for(let i=0;i<1000;i++){
  const [unit,kind,factor]=units[r(units.length)],count=1+r(200),small=1+r(5000),size=small/1000;
  const p=packageQuantity(count,size,unit,kind),exact=count*small*factor/1000;
  assert.equal(p.quantityBase,exact);
  assert.ok(validPackageInfo({count,size,unit},exact,kind));
  const edit=editableQuantity(exact,kind);
  const rebuild=Number(edit.value.replace(',','.'))*(edit.unit==='l'||edit.unit==='kg'?1000:1);
  assert.ok(Math.abs(rebuild-exact)<1e-6);
  assert.equal(packageQuantity(count,size,unit,kind==='weight'?'volume':'weight'),null);
 }
});

await test('03 | Preço mínimo: 1.000 orçamentos, centavo anterior não pode atingir a sobra',()=>{
 for(let i=0;i<1000;i++){
  const cost=1+r(100000),fee=r(4200),target=r(10000-fee),price=1+r(120000);
  const m=simulatePrice(cost,price,fee,target),passes=p=>(BigInt(p-cost)-((BigInt(p)*BigInt(fee)+9999n)/10000n))*10000n>=BigInt(target)*BigInt(p);
  assert.equal(m.error,undefined);
  assert.ok(passes(m.suggested));
  assert.ok(m.suggested===1||!passes(m.suggested-1));
 }
});

await test('04 | Calendário: 480 meses e a passagem de fevereiro bissexto',()=>{
 for(let y=2000;y<2040;y++)for(let mo=1;mo<=12;mo++){
  const grid=calendarGrid(y+'-'+String(mo).padStart(2,'0')+'-01');
  assert.equal(grid.length,42);
  assert.equal(grid.filter(x=>x.inMonth).length,new Date(y,mo,0,12).getDate());
  assert.equal(parseDate(grid[0].date).getDay(),1);
  for(let i=1;i<grid.length;i++){
   const x=parseDate(grid[i-1].date);x.setDate(x.getDate()+1);
   assert.equal(grid[i].date,todayISO(x));
  }
 }
});

await test('05 | Pagamento, abatimento e devolução: 700 cadeias com conciliação independente',()=>{
 for(let i=0;i<700;i++){
  const amount=10+r(50000),paid=2+r(amount-2),credit=1+r(paid),discount=amount-paid+credit;
  const paidEntry=applyPayments(s(amount,prev),[{id:'p',date:prev,amount:paid,fee:0}]);
  const cancelled=cancelSale(paidEntry,d,discount);
  const result=addRefund(cancelled,{id:'r',date:next,amount:credit});
  assert.equal(availableRefund(cancelled),credit);
  assert.equal(availableRefund(result),0);
  assert.equal(remaining(result),0);
  assert.equal(saleRevenue(result),paid-credit);
  const sum=summarize([result],prev,next);
  assert.equal(sum.received-sum.refunds,paid-credit);
  assert.deepEqual(calendarEvents([result],d).map(x=>x.kind),['cancelamento']);
  assert.deepEqual(calendarEvents([result],next).map(x=>x.kind),['devolucao']);
 }
});

await test('06 | Estoque e receitas: 800 lotes com preço ponderado e snapshot congelado',()=>{
 const ingredient={id:'t',name:'Tomate',kind:'weight',yieldRate:10000};
 for(let i=0;i<800;i++){
  const count=1+r(40000),balance=1+r(45000),qty=1+r(11000),value=1+r(100000);
  const adjustment={kind:'count',ingredientId:'t',date:prev,id:'i',qtyBase:count,totalCost:balance};
  const purchase=buy(value,qty),product={id:'pr',name:'Marmita',recipe:{yieldQty:10,components:[{ingredientId:'t',qtyBase:1000}]}};
  const expected=(value+balance)/(qty+count);
  assert.ok(Math.abs(weightedIngredientPrice('t',[purchase],[adjustment],d).perBase-expected)<1e-9);
  const snap=bundleSnapshots([{productId:'pr',quantity:2}],[product],[ingredient],[purchase],[adjustment],d);
  const rows=[purchase,{...s(100,d,'z'),stockSnapshot:snap.stockSnapshot,stockRecordedAt:d+'T22:00:00Z'}];
  assert.equal(inventoryAt('t',rows,[adjustment],d).quantity,qty+count-200);
  assert.equal(snap.costSnapshot,Math.round(expected*200));
  assert.equal(recipeCost(product,[ingredient],[],d,[]).amount,null);
 }
});

await test('07 | Filtros: 1.000 buscas combinadas por descrição, data, tipo e pagamento',()=>{
 const words=['Pão de queijo','Feijão tropeiro','Água','Doce'];
 const simple=str=>str.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 for(let i=0;i<1000;i++){
  const records=Array.from({length:18},(_,j)=>{
   const amount=100+r(1000),status=r(3),date=r(2)?d:prev, description=words[r(4)];
   const entry={...s(amount,date,String(j)),description};
   return {entry:status===0?entry:applyPayments(entry,[{id:'p',date,amount:status===1?amount-1:amount,fee:0}]),status};
  });
  const status=r(2)?'open':'complete',query=['pao','FEIJAO','agua','doce'][r(4)];
  const wanted=records.filter(x=>x.entry.date===d&&simple(x.entry.description).includes(simple(query))&&(status==='open'?x.status<2:x.status===2)).map(x=>x.entry.id);
  assert.deepEqual(filterMovements(records.map(x=>x.entry),{query,type:'sale',status,from:d,to:d}).map(x=>x.id),wanted);
 }
});

await test('08 | Conferência passada: 400 alterações de valor, ordem e quitação em dia posterior',()=>{
 let missed=0;
 for(let i=0;i<400;i++){
  const original=s(100+r(22000),prev), before=makeDayReview([original],prev),state={[prev]:before};
  assert.equal(dayReviewStatus(state,[{...original,amount:original.amount+1}],prev),'changed');
  const paid=applyPayments(original,[{id:'p',date:d,amount:original.amount,fee:0}]);
  assert.equal(summarize([original],prev,prev).pendingSales,original.amount);
  assert.equal(summarize([paid],prev,prev).pendingSales,0);
  if(dayReviewStatus(state,[paid],prev)!=='changed')missed++;
 }
 assert.equal(missed,0,`pendência mudou, mas o dia continuou marcado como conferido: ${missed}/400`);
});

await test('09 | Nota fiscal: 300 colisões de nomes de itens e confirmação ambígua',()=>{
 let stale=0;
 for(let i=0;i<300;i++){
  const code=1000+i,name='Tomate cód. '+code, ingredients=[{id:'1',name:'Tomate cereja',kind:'weight'},{id:'2',name:'Tomate italiano',kind:'weight'}];
  const alias=learnReceiptMappings([],[{name,ingredientId:'1'}]);
  assert.equal(suggestIngredient({name,unit:'kg'},ingredients,alias),'1');
  assert.equal(suggestIngredient({name,unit:'l'},ingredients,alias),'');
  const nextAlias=learnReceiptMappings(alias,[{name,ingredientId:'1'},{name,ingredientId:'2'}]);
  if(suggestIngredient({name,unit:'kg'},ingredients,nextAlias)!=='')stale++;
 }
 assert.equal(stale,0,`a sugestão antiga continua aparecendo em ${stale}/300 nomes já confirmados como ambíguos`);
});

await test('10 | Backups reais em memória: 16 restaurações com acentos, meta e revisão',async()=>{
 for(let i=0;i<16;i++){
  const state=blankState();state.settings.name='Cozinha ç こんにちは 🍅 '+i;state.settings.dailySalesGoal=50000+i;
  state.entries=Array.from({length:1+i*7},(_,j)=>({...s(100+j,d,'v'+j),description:'Marmita “\u00a0'+j+'” \n edição'}));
  state.dayReviews[d]=makeDayReview(state.entries,d);state.revision=100+i;
  assert.ok(validateState(state));
  const payload={format:'cozinha-em-dia-backup',version:1,data:state};
  const password=i%4===0?'frase fictícia 🍲':null;
  const {blob}=await makeBackupFile(payload,password);
  if(password){assert.deepEqual(await openBackupFile(blob),{locked:true});await assert.rejects(openBackupFile(blob,'outra-password'));}
  const out=(await openBackupFile(blob,password)).payload;
  let saves=0;
  const restore=await restoreValidatedBackup(out,8,async (saved,seen)=>{saves++;assert.equal(saved.revision,9);assert.equal(seen,8);});
  assert.equal(restore.settings.dailySalesGoal,50000+i);
  assert.equal(saves,1);assert.deepEqual(restore.entries,state.entries);assert.deepEqual(restore.dayReviews,state.dayReviews);
 }
});
