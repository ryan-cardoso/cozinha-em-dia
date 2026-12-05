import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const base = new URL(process.env.CED_DIST || '../dist/', import.meta.url);
const load = name => import(new URL(name,base));
const [C,F,D,S,P,I,K,R,A,V,M,Y,B,O,G,PD,DU,CMP,ST,X]=await Promise.all(['calculations.mjs','finance.mjs','daily-tools.mjs','sales-units.mjs','packages.mjs','inventory.mjs','costing.mjs','receipt-matching.mjs','calendar.mjs','day-review.mjs','movements.mjs','db.js','backup-file.mjs','orders.mjs','planning.mjs','payment-date.mjs','sale-duplicates.mjs','comparison.mjs','stock-alerts.mjs','pricing.mjs'].map(load));
const {inspectBackupPayload}=await load('restore.mjs');
const d='2026-12-05',before='2026-12-04',after='2026-12-06',ff='2026-12-01';
const rows=[];let ix=0, family=0,seed=972173;
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
const eq=assert.deepStrictEqual, ok=assert.ok;
const ymd=(y,m,v)=>[String(y).padStart(4,'0'),String(m).padStart(2,'0'),String(v).padStart(2,'0')].join('-');
const entry=(type,amount,date=d,id='e',more={})=>({id,type,description:'Tomate '+id,amount,date,settled:false,settledDate:null,...more});
const bill=(id,date,more={})=>entry('expense',75000,date,id,{description:'Aluguel',fixedEligible:true,...more});
const sale=(amount,date=d,id='s')=>entry('sale',amount,date,id);
const pay=(s,amount,date=s.date,fee=0)=>F.applyPayments(s,[{id:'p',date,amount,fee}]);
const ing={id:'t',name:'Tomate',kind:'weight',yieldRate:10000};
const buy=(amount,quantityBase,date=d,id='b')=>entry('purchase',amount,date,id,{ingredientId:'t',quantityBase});
const recipe=(qty=1000,yieldQty=10)=>({id:'pr',name:'Molho',price:2000,cost:null,recipe:{yieldQty,components:[{ingredientId:'t',qtyBase:qty}]}});
const cfg=more=>({...Y.blankState().settings,fixedMonthly:120000,days:20,...more});
const synth=(records=[])=>({format:'cozinha-em-dia-backup',version:1,data:{...Y.blankState(),entries:records}});
const med=(a,b,tol=1e-6)=>ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const nums=Object.fromEntries([['Dinheiro',1],['Vendas e preços',11],['Calendário',21],['Pagamentos',31],['Metas e recorrência',41],['Estoque',51],['Notas e ingredientes',61],['Fechamento e busca',71],['Encomendas e relatórios',81],['Backup',91]]);
let group='';
const section=name=>{group=name;eq(family+1,nums[name])};
async function q(label,n,fn,kind='padrão'){
 const id=++family;
 for(let variation=0;variation<10;variation++){
  const failures=[];let passed=0, first='';
  const indices=Array.from({length:n},(_,i)=>i).filter(i=>i%10===variation);
  ok(indices.length,label);
  for(const k of indices){
   try{await fn(k);passed++;}catch(error){failures.push(k);if(!first)first=String(error.message||error).slice(0,350);}
  }
  rows.push({id:++ix,family:id,variation:variation+1,group,label,n:indices.length,passed,failed:failures.length,first,kind});
  console.log(`${failures.length?'FALHOU':'PASSOU'} ${String(ix).padStart(4,'0')} | ${label} [variação ${variation+1}] | ${passed}/${indices.length}`);
 }
}
section('Dinheiro');
await q('Centavos simples',300,i=>eq(C.parseDecimal(String(i)),i*100));
await q('Vírgula com um dígito',300,i=>eq(C.parseDecimal(i+',5'),i*100+50));
await q('Milhares com centavos',300,i=>eq(C.parseDecimal('R$ '+(1+i)+'.456,78'),(1+i)*100000+45678));
await q('Ponto decimal em integração',300,i=>eq(C.parseDecimal(i+'.09'),i*100+9));
await q('Espaço antes/depois do símbolo',100,i=>eq(C.parseDecimal('   R$\u00a0'+i+',07  '),i*100+7));
await q('Lixo depois do dinheiro',200,i=>ok(Number.isNaN(C.parseDecimal(i+',01 kg'))));
await q('Acentos não viram dígitos',100,i=>ok(Number.isNaN(C.parseDecimal(i+'é'))));
await q('Três casas decimais não são dinheiro',200,i=>ok(Number.isNaN(C.parseDecimal(i+',001'))));
await q('Valores no limite e fora da faixa',120,i=>{const n=100000000000+i-60,x=Math.floor(n/100)+','+String(n%100).padStart(2,'0');if(i<=60)eq(C.parseDecimal(x),n);else ok(Number.isNaN(C.parseDecimal(x)));});
await q('Milhar brasileiro sem centavos',100,i=>eq(C.parseDecimal((1+i)+'.000'),(i+1)*100000),'conhecida');

section('Vendas e preços');
await q('Balança: 1 a 100 g',100,i=>eq(S.parseSaleQuantity('0,'+String(i+1).padStart(3,'0'),'weight'),(i+1)/1000));
await q('Unidade não aceita fração',100,i=>eq(S.parseSaleQuantity((i+1)+',2','unit'),null));
await q('Valores de balança somam antes de arredondar',300,i=>{const a=i+1;eq(S.saleAmount([{price:500,quantity:a/1000,measure:'weight'},{price:500,quantity:a/1000,measure:'weight'}]),a);});
await q('Quantidades no limite por unidade',100,i=>eq(S.saleAmount([{price:23,quantity:9901+i}]),23*(9901+i)));
await q('Valor zero de venda não vira registro',100,i=>eq(S.saleAmount([{price:1+i,quantity:.001,measure:'weight'}]),null));
await q('Venda além do limite preserva precisão',100,i=>eq(S.saleAmount([{price:100000000000-i,quantity:100}]),null));
await q('Preço sem taxa nem sobra é custo',300,i=>eq(X.simulatePrice(i+1,300,0,0).suggested,i+1));
await q('Preço cobre custo, taxa e sobra',300,i=>{const cost=i*3+1,fee=random(6000),target=random(10000-fee);const p=X.simulatePrice(cost,4000,fee,target);ok((p.suggested-cost-Math.ceil(p.suggested*fee/10000))*10000>=p.suggested*target);});
await q('Sobra e taxa não podem somar 100%',300,i=>ok(X.simulatePrice(300,1400,i+1,9999-i).error));
await q('Vendas independentes não disparam aviso de duplicidade',200,i=>eq(DU.dailySaleOverlap([sale(500,d,'x')],{date:d,description:'Pedido '+i}),null));

section('Calendário');
await q('Dias impossíveis rejeitados',240,i=>eq(C.parseDate(ymd(2000+Math.floor(i/12),i%12+1,32)),null));
await q('Fevereiro bissexto secular',12,i=>{const yr=[1800,1896,1900,1912,1996,2000,2024,2080,2100,2200,2300,2400][i];eq(!!C.parseDate(ymd(yr,2,29)),yr%4===0&&(yr%100!==0||yr%400===0));});
await q('Início de semana é segunda e fim é domingo',480,i=>{const t=ymd(2000+Math.floor(i/12),i%12+1,15),p=C.periodBounds('week',t);eq(C.parseDate(p.start).getDay(),1);eq(C.parseDate(p.end).getDay(),0);ok(p.start<=t&&p.end>=t);});
await q('Mudança de mês preserva referência mensal',240,i=>{const y=2000+Math.floor(i/12),m=i%12+1;eq(C.shiftPeriod('month',ymd(y,m,24),1),ymd(m===12?y+1:y,m===12?1:m+1,1));});
await q('Todo mês tem uma grade com 42 datas únicas',480,i=>{const a=A.calendarGrid(ymd(2000+Math.floor(i/12),i%12+1,1));eq(new Set(a.map(x=>x.date)).size,42);});
await q('Dia civil cruza o ano sem virar 30/12',80,i=>eq(C.shiftPeriod('day',ymd(1980+i,12,31),1),ymd(1981+i,1,1)));
await q('Vencimento de janeiro ajustado em fevereiro',80,i=>{const yr=1980+i;eq(C.addMonthsClamped(ymd(yr,1,31),1),ymd(yr,2,new Date(yr,2,0,12).getDate()));});
await q('Pagamento antes do lançamento é recusado',120,i=>ok(PD.recordedPaymentDateError(C.shiftPeriod('day',d,-i-1),d,d)));
await q('Pagamento futuro não se confunde com vencimento',120,i=>ok(PD.recordedPaymentDateError(C.shiftPeriod('day',d,i+1),before,d)));
await q('Calendário mostra vencimento pendente em outro dia',120,i=>{const e=entry('expense',100+i,before,'x',{dueDate:d});eq(A.calendarEvents([e],d).map(x=>x.kind),['previsao']);});

section('Pagamentos');
await q('Saldo aberto desce após recebimento parcial',300,i=>eq(F.remaining(pay(sale(1000+i),500)),500+i));
await q('Recebimento integral zera pendência',300,i=>eq(F.paymentStatus(pay(sale(400+i),400+i)),'complete'));
await q('Saldo vencido não é caixa recebido',300,i=>eq(C.summarize([sale(200+i)],d,d).received,0));
await q('Taxa conhecida reduz líquido e não faturamento',300,i=>{const t=C.summarize([pay(sale(980+i),980+i,d,75)],d,d);eq([t.sales,t.received,t.knownFees],[980+i,905+i,75]);});
await q('Venda anterior recebida hoje conta só no caixa de hoje',300,i=>{const t=C.summarize([pay(sale(200+i,before),200+i,d)],d,d);eq([t.sales,t.received],[0,200+i]);});
await q('Abatimento não gera dinheiro devolvido sozinho',300,i=>{const e=F.cancelSale(pay(sale(600+i,before),600+i),d,100);eq(F.availableRefund(e),100);eq(C.summarize([e],d,d).refunds,0);});
await q('Devolução acima do crédito é recusada',200,i=>{const e=F.cancelSale(pay(sale(200+i,before),200+i),d,50);assert.throws(()=>F.addRefund(e,{id:'r',date:after,amount:51}));});
await q('Devolução anterior ao abatimento é recusada',200,i=>{const e=F.cancelSale(pay(sale(200+i,before),200+i),d,50);assert.throws(()=>F.addRefund(e,{id:'r',date:before,amount:50}));});
await q('Devolução posterior entra no dia certo',200,i=>{const e=F.addRefund(F.cancelSale(pay(sale(200+i,before),200+i),d,50),{id:'r',date:after,amount:50});eq([C.summarize([e],d,d).refunds,C.summarize([e],after,after).refunds],[0,50]);});
await q('Projeção mostra aberto com vencimento incluso uma vez',300,i=>{const e={...sale(200+i),dueDate:after};eq(F.cashForecast({openingBalance:100,openingDate:ff},[e],after,d).value,300+i);});

section('Metas e recorrência');
await q('Progresso conserva centavos restantes',300,i=>eq(D.dailyGoalProgress(1200+i,1200).left,i));
await q('Alvo atingido exibe somente o excesso correto',300,i=>eq(D.dailyGoalProgress(1500,1500+i).extra,i));
await q('Meta sem faturamento não tem 100%',200,i=>eq(D.dailyGoalProgress(1+i,0).percent,0));
await q('Compras antecipadas nunca viram alvo automático',240,i=>eq(D.verifiedGoal(cfg(),[buy(700+i,1000),sale(2500)],d).goals,null));
await q('Alvo manual de custos não depende de compra',240,i=>eq(D.verifiedGoal(cfg({variableRate:i}),[],d).goals.operation.monthly,Math.ceil(120000*10000/(10000-i))));
await q('Feriado no calendário reduz dias abertos',120,i=>{const ref=ymd(2020+Math.floor(i/12),i%12+1,5),settings=cfg({openWeekdays:[0,1,2,3,4,5,6],workingOverrides:{[ref]:false}});eq(C.scheduledDaysInMonth(settings,ref),new Date(2020+Math.floor(i/12),i%12+1,0,12).getDate()-1);});
await q('Meta estimada permanece quando entra venda a prazo',160,i=>{const old=['01','02','03'].map(x=>({...pay(sale(10000,'2026-12-'+x,x),10000),costSnapshot:4000}));ok(D.verifiedGoal(cfg(),old,d).goals);ok(D.verifiedGoal(cfg(),[...old,{...sale(6000+i),costSnapshot:2400}],d).goals);},'conhecida');
await q('Conta com vencimento no mês seguinte já consta da competência',100,i=>eq(D.fixedBillSuggestions([bill('a','2026-10-01'),bill('b','2026-11-01'),bill('c',ff,{amount:75000+i,dueDate:'2027-01-02'})],d),[]),'conhecida');
await q('Próximo vencimento recupera último dia após fevereiro',40,i=>{const y=2000+i,days=new Date(y,2,0,12).getDate();eq(D.fixedBillSuggestions([bill('a',ymd(y,1,31)),bill('b',ymd(y,2,days))],ymd(y,3,1))[0].dueDate,ymd(y,3,31));},'conhecida');
await q('Conta já cadastrada no mesmo mês não aparece de novo',120,i=>eq(D.fixedBillSuggestions([bill('a','2026-10-01'),bill('b','2026-11-01'),bill('c',ff,{description:' ÁLUGUEL ',amount:i+100})],d),[]));

section('Estoque');
await q('Caixas em kg convertem para gramas',300,i=>eq(P.packageQuantity(i+1,.250,'kg','weight').quantityBase,250*(i+1)));
await q('Lítros não passam como ingrediente de peso',120,i=>eq(P.packageQuantity(i+1,.250,'l','weight'),null));
await q('Conversão de pacote permanece estável na edição',240,i=>{const original=1500+i*17,v=P.editableQuantity(original,'volume');med(Number(v.value.replace(',','.'))*(v.unit==='l'?1000:1),original);});
await q('Sem contagem física o saldo não é declarado conhecido',240,i=>eq(I.inventoryAt('t',[buy(1000,300+i)],[],d).known,false));
await q('Compra depois da contagem aumenta estoque conhecido',240,i=>eq(I.inventoryAt('t',[buy(1200,100+i)],[{id:'a',ingredientId:'t',date:before,kind:'count',qtyBase:600}],d).quantity,700+i));
await q('Venda com receita baixa quantidade e não usa unidades como kg',240,i=>{const p=I.recipeConsumption(recipe(250+i,5),2,[ing]);med(p.items[0].qtyBase,(250+i)*.4);});
await q('Aumento de compra não altera snapshot já gravado',240,i=>{const p=recipe(600+i,5),snap=I.bundleSnapshots([{productId:'pr',quantity:1}],[p],[ing],[buy(800,1000,before)],[],before),record={...sale(1500,before),...snap};const newer=[buy(900,1000,d),record];eq(record.costSnapshot,snap.costSnapshot);ok(C.recipeCost(p,[ing],newer,d).amount>=record.costSnapshot);});
await q('Custo desconhecido não aparece como preço zero',200,i=>eq(C.recipeCost(recipe(300+i),[ing],[],d).amount,null));
await q('Contagem baixa sem baixas desconhecidas gera alerta firme',200,i=>eq(ST.stockLevel({...ing,minStockBase:200},{known:true,quantity:i,unknownSales:0}),'low'));
await q('Preço ponderado não inclui compras futuras',240,i=>{const x=K.weightedIngredientPrice('t',[buy(1100+i,1000,after)],[{id:'ct',kind:'count',ingredientId:'t',date:before,qtyBase:1000,totalCost:800}],d);eq(x.perBase,.8);});

section('Notas e ingredientes');
await q('Somente rótulo de total com data em nota simples',160,i=>eq(C.receiptHints(`DATA 05/12/2026\nVALOR TOTAL R$ ${i+11},55\nTROCO R$ 0,10`).total,(i+11)*100+55));
await q('Dois totais diferentes geram ambiguidades',160,i=>eq(C.receiptHints(`TOTAL R$ ${i+1},20\nTOTAL R$ ${i+2},20`).ambiguous,true));
await q('Metadados da nota não entram como ingredientes',160,i=>eq(C.receiptItems(`CNPJ 02 KG ${i+9},00\nTROCO 2 KG 2,00`),[]));
await q('Último valor explícito da linha é total do item',160,i=>eq(C.receiptItems(`TOMATE 2 KG x ${i+1},00 ${2*i+2},00`)[0]?.amount,(2*i+2)*100));
await q('Preço unitário precedido por x não é total da linha',160,i=>eq(C.receiptItems(`TOMATE 2 KG x ${i+1},00`).length,0),'candidata');
await q('Normalização ignora acento e caixa',160,i=>eq(R.normalizeReceiptName('CAFÉ  TORRÁDO  '+i),'cafetorrado'+i));
await q('Unidade insuficiente não resolve homônimo',160,i=>eq(R.suggestIngredient({name:'Tomate '+i},[{...ing,id:'a',name:'Tomate '+i},{...ing,id:'b',name:'Tomate '+i,kind:'unit'}]),''));
await q('Vínculo manual que ficou em branco não reaparece no rascunho',160,i=>eq(R.suggestIngredient({name:'Tomate '+i,ingredientId:null},[{...ing,name:'Tomate '+i}]),''));
await q('Ambiguidade nova suspende vínculo antigo de nota',160,i=>{const name='Tomate código '+i,v=R.learnReceiptMappings([{name:R.normalizeReceiptName(name),ingredientId:'t'}],[{name,ingredientId:'t'},{name,ingredientId:'b'}]);eq(R.suggestIngredient({name},[ing,{...ing,id:'b'}],v),'');},'conhecida');
await q('Revisão de vínculo inequívoco substitui o anterior',160,i=>{const name='Tomate código '+i,v=R.learnReceiptMappings([{name:R.normalizeReceiptName(name),ingredientId:'t'}],[{name,ingredientId:'b'}]);eq(v[0].ingredientId,'b');});

section('Fechamento e busca');
await q('Ordem física dos registros não muda assinatura',200,i=>{const a=[sale(100+i,d,'1'),bill('2',d)];eq(V.daySignature(a,d),V.daySignature(a.toReversed(),d));});
await q('Variação de um centavo quebra conferência anterior',200,i=>{const a=sale(100+i),rv={[d]:V.makeDayReview([a],d)};eq(V.dayReviewStatus(rv,[{...a,amount:a.amount+1}],d),'changed');});
await q('Conferência sem vendas vira desatualizada com nova venda',200,i=>eq(V.dayReviewStatus({[d]:V.makeDayReview([],d)},[sale(1+i)],d),'changed'));
await q('Alterar vencimento aparece na próxima conferência',160,i=>{const a=bill('a',d),b={...a,dueDate:after,amount:200+i};eq(V.dayReviewStatus({[d]:V.makeDayReview([a],d)},[b],d),'changed');});
await q('Quitação posterior sinaliza mudança na pendência exibida',160,i=>{const a=sale(200+i,before),b=pay(a,200+i,d);eq(V.dayReviewStatus({[before]:V.makeDayReview([a],before)},[b],before),'changed');},'conhecida');
await q('Filtrar por caixa e acento encontra o mesmo nome',240,i=>eq(M.filterMovements([{...sale(200+i),description:'Pão de queijo'}],{query:'PAO'}).length,1));
await q('Busca de intervalo inclui ambas as pontas',240,i=>eq(M.filterMovements([sale(100+i,before,'a'),sale(120+i,d,'b'),sale(130+i,after,'c')],{from:before,to:d}).map(x=>x.id),['a','b']));
await q('Filtro não confunde conta com venda aberta',240,i=>eq(M.filterMovements([sale(100+i),bill('b',d)],{type:'expense',status:'open'}).map(x=>x.id),['b']));
await q('Cópia de lançamento não leva pagamento nem identificador',160,i=>{const x=M.duplicateDraft(pay(sale(i+100),i+100),after);eq([x.id,x.settled,x.payments,x.date],[undefined,false,undefined,after]);});
await q('Total diário reconhece lançamento parcial e avisa sem somar automaticamente',160,i=>eq(DU.dailySaleOverlap([sale(100+i,d,'a')],{date:d,description:'Vendas do dia'}),{count:1,total:100+i}));

section('Encomendas e relatórios');
const order=(extra={})=>({id:'o',description:'Marmitas',customer:'Cliente fictício',deliveryDate:d,status:'open',...extra});
const day0='2024-01-10';
await q('Registrar encomenda a prazo mantém total distinto do sinal',200,i=>{const e=O.orderSale(order(),{id:'s',date:day0,amount:1111+i,deposit:300,paymentId:'p'});eq([e.amount,F.totalPaid(e),F.remaining(e)],[1111+i,300,811+i]);});
await q('Sinal acima do total é rejeitado',160,i=>assert.throws(()=>O.orderSale(order(),{id:'s',date:day0,amount:200+i,deposit:201+i,paymentId:'p'})));
await q('Encomenda cancelada não vira venda',160,i=>assert.throws(()=>O.orderSale(order({status:'cancelled'}),{id:'s',date:day0,amount:200+i})));
await q('Encomenda já vendida não vira segunda venda',160,i=>assert.throws(()=>O.orderSale(order({saleId:'antiga'}),{id:'s',date:day0,amount:200+i})));
await q('Encomendas sem horário ficam depois das agendadas',160,i=>eq(O.ordersOnDate([order({id:'a',description:'A'+i,time:''}),order({id:'b',time:'08:00'})],d).map(x=>x.id),['b','a']));
await q('Encomendas canceladas ficam fora da agenda',160,i=>eq(O.ordersOnDate([order({id:'o'+i,status:'cancelled'})],d),[]));
await q('Comparação não toma dia sem lançamento como vendas zero',160,i=>eq(CMP.compareSales([sale(67+i,before)],'day',d,d).percent,null));
await q('Dia confirmado sem vendas aceita comparação com base positiva',160,i=>{const e=[sale(67+i,before)];eq(CMP.compareSales(e,'day',d,d,{[d]:V.makeDayReview(e,d)}).percent,-100);});
await q('Duas janelas mensais têm a mesma duração',160,i=>{const y=2000+Math.floor(i/12),m=i%12+1,ref=ymd(y,m,20);eq(CMP.compareSales([],'month',ref,ref).days,20);});
await q('Venda grande não contamina comparação de outro período',160,i=>{const e=[sale(100+i,before,'a'),sale(200+i,d,'b'),sale(999999,after,'c')];const j=CMP.compareSales(e,'day',d,d);eq([j.before.total,j.now.total],[100+i,200+i]);});

section('Backup');
await q('Restaurar lançamento normal conserva estado válido',24,async i=>{const p=synth([sale(100+i)]),file=await B.makeBackupFile(p);eq((await B.openBackupFile(file.blob)).payload,p);});
await q('Unicode, quebra de linha e metas salvas nas cópias',24,async i=>{const p=synth([sale(100+i)]);p.data.settings.name='Açaí 🍧 '+i;p.data.settings.dailySalesGoal=50000+i;p.data.entries[0].description='Linha 1\nLinha 2 🍅';const s=await B.makeBackupFile(p);eq((await B.openBackupFile(s.blob)).payload.data,p.data);});
await q('JSON interrompido não passa pela leitura',24,async i=>{const file=await B.makeBackupFile(synth([sale(100+i)]));await assert.rejects(()=>B.openBackupFile(file.blob.slice(0,-2-i%7)));});
await q('Backup aceita versão antiga sem meta manual',120,i=>{const p=synth([sale(100+i)]);delete p.data.settings.dailySalesGoal;ok(Y.validateState(p.data));});
await q('Duplicidade de identificador é recusada',120,i=>eq(Y.validateState(synth([sale(100+i),sale(200+i)]).data),false));
await q('Pagamentos acima da venda são inválidos',120,i=>{const e=sale(100+i);e.payments=[{id:'x',date:d,amount:101+i,fee:0}];eq(Y.validateState(synth([e]).data),false);});
await q('Pagamento em data futura não deveria virar fato em backup',16,i=>{const e=pay(sale(200+i,'2026-01-01'),200+i,'2099-01-01');assert.throws(()=>inspectBackupPayload(synth([e]),{reference:d}),/data futura/);},'corrigida');
await q('Compra duplicada no mesmo documento não passa na restauração',120,i=>{const p=synth([buy(500+i,1000)]);p.data.ingredients=[ing];p.data.entries[0].lines=[{name:'Tomate',ingredientId:'t',quantityBase:1000,unitKind:'weight',amount:500+i}];eq(Y.validateState(p.data),false);},'candidata');
await q('Cópia com senha não abre com senha divergente',10,async i=>{const {blob}=await B.makeBackupFile(synth([sale(300+i)]),'frase fictícia '+i);eq(await B.openBackupFile(blob),{locked:true});await assert.rejects(()=>B.openBackupFile(blob,'outra senha'));});
await q('Cópia com senha abre com senha correta e conserva centavos',10,async i=>{const p=synth([sale(305+i)]),password='frase fictícia '+i,{blob}=await B.makeBackupFile(p,password);eq((await B.openBackupFile(blob,password)).payload,p);});

assert.equal(rows.length,1000);
await writeFile(new URL(process.env.CED_REPORT || './resultado.json',import.meta.url),JSON.stringify(rows,null,2)+'\n');
const bad=rows.filter(x=>x.failed), count=rows.reduce((a,x)=>a+x.n,0);
console.log(JSON.stringify({baterias:rows.length,passaram:rows.length-bad.length,falharam:bad.length,cenarios:count,erros:bad.reduce((a,x)=>a+x.failed,0),ids:bad.map(x=>x.id)}));
process.exitCode=bad.length?1:0;
