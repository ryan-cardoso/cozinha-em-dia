import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const input=process.argv[2]||'cozinha-live-redesign/.sites-checkout/dist', output=process.argv[3]||'resultados-cozinha.json';
const imp=x=>import(pathToFileURL(resolve(input,x)));
const [C,F,D,S,P,I,K,R,A,V,M,Y,O,X]=await Promise.all(['calculations.mjs','finance.mjs','daily-tools.mjs','sales-units.mjs','packages.mjs','inventory.mjs','costing.mjs','receipt-matching.mjs','calendar.mjs','day-review.mjs','movements.mjs','db.js','restore.mjs','pricing.mjs'].map(imp));
const day='2026-12-05',prev='2026-12-04',next='2026-12-06';
const eq=assert.deepStrictEqual,yes=assert.ok;
const line=(id,type,date,amount,props={})=>({id,type,date,amount,description:id,settled:false,settledDate:null,...props});
const sale=(n,d=day)=>line('Venda teste','sale',d,n);
const buy=(p,q,d=day)=>line('Tomate compra','purchase',d,p,{ingredientId:'t',quantityBase:q,created:d+'T12:00:00Z'});
const bill=(id,d,dueDate=null,amount=70000)=>line(id,'expense',d,amount,{description:'Aluguel',fixedEligible:true,dueDate});
const pay=(e,amount,date=e.date,fee=0)=>F.applyPayments(e,[{id:'pg',amount,date,fee}]);
const two=v=>String(v).padStart(2,'0');
const addUTC=(s,n)=>new Date(Date.parse(s+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const ind={id:'t',name:'Tomate',kind:'weight',yieldRate:10000};
const options={reference:day};
const payload=(e)=>({format:'cozinha-em-dia-backup',version:1,data:{...Y.blankState(),entries:[e],ingredients:[ind]}});
const families=[
 ['Dinheiro: formatação brasileira e limiar de total',i=>{
   const units=(i+1)*19771, cents=i*47%100;
   const val=units.toLocaleString('pt-BR');
   eq(C.parseDecimal('R$ '+val+','+two(cents)),units*100+cents);
   eq(C.parseDecimal(val),units*100);
 }],
 ['Dinheiro: rejeição de separadores monetários impróprios',i=>{const n=1234+i;yes(Number.isNaN(C.parseDecimal(n+'.1.025,'+two(i%100))));yes(Number.isNaN(C.parseDecimal(n+',103')));}],
 ['Vendas: pesos, unidades e arredondamento inteiro',i=>{
   const p=92+i*13,q=(i*17%4999)+1,u=1+i%23,v=1037+i*7;
   eq(S.saleAmount([{price:p,quantity:q/1000,measure:'weight'},{price:v,quantity:u}]),Number((BigInt(p*q)+BigInt(v*u*1000)+500n)/1000n));
 }],
 ['Embalagens: conversão dimensional e quantidade reeditável',i=>{
   const t=[['kg','weight',1000],['l','volume',1000],['g','weight',1],['ml','volume',1],['un','unit',1]][i%5];
   const count=1+i,mm=1+i*213%4999;
   const expected=count*mm*t[2]/1000;const actual=P.packageQuantity(count,mm/1000,t[0],t[1]);
   eq(actual.quantityBase,expected);yes(P.validPackageInfo({count,size:mm/1000,unit:t[0]},expected,t[1]));
 }],
 ['Calendário: data válida e janela de semana em 5.000 dias',i=>{
   const ref=addUTC('1998-01-01',i*3), dow=new Date(ref+'T12:00:00Z').getUTCDay(), off=(dow+6)%7;
   const p=C.periodBounds('week',ref);eq(p,{start:addUTC(ref,-off),end:addUTC(ref,6-off)});
   eq(A.calendarGrid(ref).find(x=>x.date===ref)?.inMonth,true);
 }],
 ['Datas e pagamentos: cortes, vencimentos e casos inválidos',i=>{
   const ref=addUTC('2000-01-01',i), shift=i%20+1;
   yes(!C.parseDate(ref.slice(0,8)+String(32+i%60)));eq(C.shiftPeriod('day',ref,shift),addUTC(ref,shift));
   yes(!!C.parseDate(ref));
 }],
 ['Precificação: limite mínimo conferido em centavos',i=>{
   const cost=i*37+1, fee=i*29%4200, target=i*173%(10000-fee), p=X.simulatePrice(cost,cost+1000,fee,target);
   yes(!p.error);const works=n=>(BigInt(n-cost)-(BigInt(n)*BigInt(fee)+9999n)/10000n)*10000n>=BigInt(n)*BigInt(target);
   yes(works(p.suggested));if(p.suggested>1)yes(!works(p.suggested-1));
 }],
 ['Recebimentos: parcial, integral e taxa',i=>{
   const n=1000+i*73,q=1+(i*111% n), fee=i%Math.min(98,q);
   const e=pay(sale(n,prev),q,day,fee);
   eq(F.remaining(e),n-q);const period=C.summarize([e],day,day);
   eq([period.sales,period.received,period.knownFees],[0,q-fee,fee]);
 }],
 ['Ajustes: abatimento, devolução e conciliação',i=>{
   const gross=1000+i*41, partial=gross-i%60, credit=1+i%300, discount=gross-partial+credit;
   let e=F.cancelSale(pay(sale(gross,prev),partial),day,discount);
   eq(F.availableRefund(e),credit);
   e=F.addRefund(e,{id:'refund',date:next,amount:credit});eq(F.remaining(e),0);
   const p=C.summarize([e],prev,next);eq([p.sales,p.received-p.refunds],[partial-credit,partial-credit]);
 }],
 ['Previsão: distingue conta planejada de entrada efetiva',i=>{
   const ref=addUTC('2020-01-01',i), due=addUTC(ref,1+i%30), n=50+i*9, base=9000;
   const e={...sale(n,ref),dueDate:due};
   eq(F.cashForecast({openingBalance:base,openingDate:ref},[e],due,ref).value,base+n);
   eq(C.summarize([e],ref,due).received,0);
 }],
 ['Filtros: data, acentos, pendência e categoria',i=>{
   const names=['Pão de queijo','Açaí','Feijão','Macarrão','Água'];
   const key=names[i%5], e=line(key,'sale',addUTC('2000-01-01',i),i+500,{description:key});
   const search=key.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase();
   eq(M.filterMovements([e,pay({...e,id:'quitada'},e.amount),bill('outra',e.date)],{query:search,type:'sale',status:'open',from:e.date,to:e.date}).map(x=>x.id),[key]);
 }],
 ['Fechamento: atualização após recebimento de outra data',i=>{
   const d=addUTC('2000-01-01',i), later=addUTC(d,1+i%45), e=sale(100+i*125,d);
   const saved={[d]:V.makeDayReview([e],d,d+'T20:00:00Z')};
   eq(V.dayReviewStatus(saved,[e],d),'reviewed');eq(V.dayReviewStatus(saved,[pay(e,e.amount,later)],d),'changed');
 }],
 ['Meta: progresso por centavo, com oráculo inteiro',i=>{
   const n=1+i*1457,v=i*7625%8000000;
   const x=D.dailyGoalProgress(n,v);
   eq(x.percent,Number(100n*BigInt(Math.min(n,v))/BigInt(n)));eq(x.left-x.extra,n-v);
 }],
 ['Contas: competência e vencimento sem duplicar',i=>{
   const y=2000+Math.floor(i/20), a=y+'-10-04',b=y+'-11-04',c=y+'-12-04',due=(y+1)+'-01-'+two(i%20+1);
   const history=[bill('out',a),bill('nov',b)];eq(D.fixedBillSuggestions(history,c).length,1);
   eq(D.fixedBillSuggestions([...history,bill('registrada',c,due,60000+i)],c),[]);
 }],
 ['Contas: fevereiro comum e bissexto voltam ao fim de março',i=>{
   const y=1800+Math.floor(i/20), feb=new Date(Date.UTC(y,2,0)).getUTCDate();
   const dates=[bill('jan',y+'-01-31',null,1000+i),bill('fev',y+'-02-'+feb,null,1015+i*2)];
   eq(D.fixedBillSuggestions(dates,y+'-03-'+two(1+i%20))[0].dueDate,y+'-03-31');
 }],
 ['OCR textual: preço unitário com e sem total declarado',i=>{
   const units=2+i%37, price=1+i*3;
   const mark=['x','×','*','V. UN','preço por kg'][i%5], p='Tomate '+units+' KG '+mark+' R$ '+price+',50';
   eq(C.receiptItems(p),[]);
   const amount=units*(price*100+50), total=Math.floor(amount/100)+','+two(amount%100);
   eq(C.receiptItems(p+' TOTAL '+total)[0]?.amount,amount);
 }],
 ['Vínculos OCR: conflito e respeito à unidade',i=>{
   const name='Tomate código '+(1000+i), items=[ind,{...ind,id:'z',name:'Tomate italiano'}];
   const old=R.learnReceiptMappings([],[{name,ingredientId:'t'}]);
   eq(R.suggestIngredient({name,unit:'kg'},items,old),'t');eq(R.suggestIngredient({name,unit:'l'},items,old),'');
   eq(R.suggestIngredient({name},items,R.learnReceiptMappings(old,[{name,ingredientId:'t'},{name,ingredientId:'z'}])),'');
 }],
 ['Estoque: custo ponderado e saldo por lote em datas distintas',i=>{
   const n=1000+i*13,c=100+i*24,q=5+i*9,p=350+i*11;
   const a=[{id:'ct',kind:'count',ingredientId:'t',date:prev,qtyBase:n,totalCost:c}], e=[buy(p,q)];
   eq(I.inventoryAt('t',e,a,day).quantity,n+q);const w=K.weightedIngredientPrice('t',e,a,day);
   yes(Math.abs(w.perBase-(p+c)/(q+n))<1e-10);
 }],
 ['Restaurar: pagamento futuro não equivale a vencimento futuro',i=>{
   const f=addUTC(day,i+1),e={...sale(500+i*111),dueDate:f};
   eq(O.inspectBackupPayload(payload(e),options).entries,1);
   assert.throws(()=>O.inspectBackupPayload(payload(pay(e,e.amount,f)),options),/data futura/);
 }],
 ['Restaurar: uma compra não pode ter duas representações',i=>{
   const p=buy(200+i*19,100+i*22), lines=[{name:'Tomate',ingredientId:'t',unitKind:'weight',amount:p.amount,quantityBase:p.quantityBase}];
   eq(O.inspectBackupPayload(payload(p),options).entries,1);
   assert.throws(()=>O.inspectBackupPayload(payload({...p,lines}),options),/backup válido/);
 }]
];
const results=[];
for(const [idx,[name,check]] of families.entries()){
 let passed=0,fail=0;const examples=[];
 for(let i=0;i<5000;i++)try{check(i);passed++;}catch(e){fail++;if(examples.length<8)examples.push({caseId:(idx*5000)+i+1,i,error:String(e.message).slice(0,480)});}
 const row={name,executed:5000,passed,failed:fail,examples};results.push(row);
 console.log(JSON.stringify(row));
}
const sum=key=>results.reduce((n,x)=>n+x[key],0);
const out={project:'Cozinha em Dia',runtime:process.version,executed:sum('executed'),passed:sum('passed'),failed:sum('failed'),families:results};
assert.equal(out.executed,100000);fs.writeFileSync(output,JSON.stringify(out,null,2)+'\n');
process.exitCode=out.failed?1:0;
