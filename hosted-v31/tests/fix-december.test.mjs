import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDecimal,receiptItems} from '../dist/calculations.mjs';
import {blankState,validateState} from '../dist/db.js';
import {learnReceiptMappings,suggestIngredient} from '../dist/receipt-matching.mjs';
import {inspectBackupPayload,restoreValidatedBackup} from '../dist/restore.mjs';
import {fixedBillSuggestions,verifiedGoal} from '../dist/daily-tools.mjs';
import {dayReviewStatus,daySignature,makeDayReview,validateDayReviews} from '../dist/day-review.mjs';
import {applyPayments} from '../dist/finance.mjs';
const d='2026-12-05',future='2026-12-06',options={reference:d};
const backup=entry=>({format:'cozinha-em-dia-backup',version:1,data:{...blankState(),entries:[entry]}});
const sale={id:'s',type:'sale',description:'Venda',date:d,amount:2000,settled:false,settledDate:null,dueDate:future};
test('backup rejeita pagamento futuro sem rejeitar vencimento ou lançamento planejado',async()=>{
 assert.equal(inspectBackupPayload(backup(sale),options).entries,1);
 assert.equal(inspectBackupPayload(backup({...sale,date:future}),options).entries,1);
 const paid={...sale,settled:true,settledDate:future};
 assert.ok(validateState(backup(paid).data)); // legacy storage can still open for clean-up
 for(const entry of [paid,{...sale,payments:[{id:'p',date:future,amount:1000,fee:0}]}]){
  assert.throws(()=>inspectBackupPayload(backup(entry),options),/data futura/);
  await assert.rejects(restoreValidatedBackup(backup(entry),0,()=>assert.fail('não pode escrever'),options),/data futura/);
 }
 assert.equal(inspectBackupPayload(backup({...paid,settledDate:d,payments:[{id:'p',date:d,amount:2000,fee:0}]}),options).entries,1);
});
test('backup rejeita duas representações da mesma compra e aceita cada uma separadamente',()=>{
 const p={...sale,type:'purchase',ingredientId:'t',quantityBase:1000};
 const lines=[{name:'Tomate',ingredientId:'t',unitKind:'weight',quantityBase:1000,amount:2000}];
 assert.equal(inspectBackupPayload(backup(p),options).entries,1);
 assert.equal(inspectBackupPayload(backup({...p,ingredientId:null,quantityBase:null,lines}),options).entries,1);
 assert.throws(()=>inspectBackupPayload(backup({...p,lines}),options),/backup válido/);
});
test('aceita milhar sem centavos e mantém formatos decimais',()=>{
 for(const [input,expected] of [['1.000',100000],['R$ 1.234.567',123456700],['1.25',125],['1.234,25',123425]]) assert.equal(parseDecimal(input),expected);
 for(const input of ['1.00.00','12.34.567','1...000','1.1234','1.000.000.001'])assert.ok(Number.isNaN(parseDecimal(input)));
});
test('OCR não trata preço unitário como total, mas aceita total explícito',()=>{
 for(const price of ['x 5,00','× R$ 5,00','V. UN 5,00','5,00/kg'])assert.deepEqual(receiptItems('TOMATE 2 KG '+price),[]);
 for(const suffix of ['x 5,00 10,00','x 5,00 TOTAL 10,00','5,00']) assert.equal(receiptItems('TOMATE 2 KG '+suffix)[0].amount,suffix==='5,00'?500:1000);
});
test('conflito descarta apenas o vínculo antigo do item ambíguo',()=>{
 const old=[{name:'item',ingredientId:'a'},{name:'outra',ingredientId:'b'}];
 const aliases=learnReceiptMappings(old,[{name:'ÍTEM',ingredientId:'a'},{name:'item',ingredientId:'b'}]);
 assert.deepEqual(aliases,[old[1]]);
 assert.equal(suggestIngredient({name:'ITEM'},[{id:'a',name:'Tomate'},{id:'b',name:'Cebola'}],aliases),'');
});
const expense=(id,date,dueDate=null)=>({id,date,dueDate,type:'expense',description:'Aluguel',fixedEligible:true,amount:65000});
test('registro ou vencimento no mês bloqueia sugestão repetida',()=>{
 const previous=[expense('out','2026-10-03'),expense('nov','2026-11-03')];
 assert.equal(fixedBillSuggestions(previous,'2026-12-01').length,1);
 assert.deepEqual(fixedBillSuggestions([...previous,expense('dez','2026-12-01','2027-01-06')],'2026-12-01'),[]);
 assert.deepEqual(fixedBillSuggestions([...previous,expense('agendada','2026-11-29','2026-12-03')],'2026-12-01'),[]);
});
test('fim de fevereiro preserva regra de fim de mês, não muda o vencimento comum',()=>{
 for(const [year,day] of [[2027,28],[2028,29]]){
  const ref=`${year}-03-03`,feb=expense('fev',`${year}-02-${day}`);
  assert.equal(fixedBillSuggestions([expense('jan',`${year}-01-31`),feb],ref)[0].dueDate,`${year}-03-31`);
  assert.equal(fixedBillSuggestions([expense('jan',`${year}-01-28`),feb],ref)[0].dueDate,`${year}-03-${day}`);
 }
});
const fullSale=(id,date,extra={})=>({...sale,id,date,amount:10000,costSnapshot:4000,...extra});
const paid=(s,date=s.date,fee=0)=>applyPayments(s,[{id:'p',date,amount:10000,fee}]);
test('venda a prazo, custo, taxa ou recebimento ausente não apagam amostra válida',()=>{
 const base=['01','02','03'].map(i=>paid(fullSale(i,`2026-12-${i}`)));
 const extra=[fullSale('pendente','2026-12-04'),paid(fullSale('custo','2026-12-04',{costSnapshot:null})),paid(fullSale('taxa','2026-12-04'),'2026-12-04',null),paid(fullSale('futuro',d),future)];
 const settings={days:20,fixedMonthly:120000,variableRate:null,ownerGoal:null,profitGoal:null};
 const clean=verifiedGoal(settings,base,d),partial=verifiedGoal(settings,[...base,...extra],d);
 assert.equal(clean.goals.operation.monthly,200000);
 assert.deepEqual(partial.goals,clean.goals);assert.equal(partial.detailFiltered,4);
 assert.equal(verifiedGoal(settings,[...base.slice(0,2),...extra],d).goals,null);
});
test('conferência nova detecta recebimento posterior e mantém leitura de conferência antiga',()=>{
 const date='2026-12-01',a=fullSale('v',date),b=paid(a,d);
 const fresh={[date]:makeDayReview([a],date,'2026-12-01T16:00:00Z')};
 assert.match(fresh[date].signature,/^v2-/);assert.equal(dayReviewStatus(fresh,[a],date),'reviewed');
 assert.equal(dayReviewStatus(fresh,[b],date),'changed');assert.equal(validateDayReviews(fresh),true);
 const old={[date]:{...fresh[date],signature:daySignature([a],date,1)}};
 assert.equal(validateDayReviews(old),true);assert.equal(dayReviewStatus(old,[a],date),'reviewed');
 assert.equal(dayReviewStatus(old,[{...a,amount:5000}],date),'changed');
});
