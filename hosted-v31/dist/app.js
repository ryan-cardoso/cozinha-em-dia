import {dailyGoalProgress,verifiedGoal,fixedBillSuggestions,dayReviewTasks,recipePriceImpact} from './daily-tools.mjs?v=20261205-correcoes';
import {mountSupplier} from './supplier-view.mjs?v=20261205-correcoes';
import {supplierUnit} from './supplier-cost.mjs?v=20261204-validacao';
import {runningInAndroid,promptInstall,saveLocalFile} from './app-platform.mjs?v=20261204-validacao';
import {proOffer} from './offers.mjs?v=20261204-validacao';
import {proConfig} from './offers-config.mjs?v=20261204-validacao';
import {makePeriodReport,csvReport} from './period-report.mjs?v=20261205-correcoes';
import {visualSummary} from './visual-summary.mjs?v=20261205-correcoes';
import {reportWorkbook} from './spreadsheet.mjs?v=20261204-validacao';
import {currentPro,pendingPaymentId,captureCheckoutReturn,startProCheckout,recoverPro} from './pro-access.mjs?v=20261204-validacao';
import {cloud,cloudRequest,refreshCloud,signInHref} from './cloud.mjs?v=20261204-validacao';
import {defaultMenuRates,menuChannels,analyzeMenu,captureMenuReference} from './menu-margin.mjs?v=20261205-correcoes';
import {serverDraft,editedDraft,syncedDraft} from './team-local.mjs?v=20261205-correcoes';
import {orderSale,ordersOnDate} from './orders.mjs?v=20261205-correcoes';
import {parseSaleQuantity,saleAmount} from './sales-units.mjs?v=20261205-correcoes';
import {stockLevel,lowStockAlerts} from './stock-alerts.mjs?v=20261205-correcoes';
import {packageQuantity,editableQuantity} from './packages.mjs?v=20261205-correcoes';
import {dayReviewStatus,makeDayReview} from './day-review.mjs?v=20261205-correcoes';
import {expenseCategories,expenseCategoryKeys,suggestExpenseCategory,expenseBreakdown} from './categories.mjs?v=20261204-validacao';
import {dailySaleOverlap} from './sale-duplicates.mjs?v=20261204-validacao';
import {historyImpact} from './history-impact.mjs?v=20261204-validacao';
import {simulatePrice} from './pricing.mjs?v=20261204-validacao';
import {recordedPaymentDateError} from './payment-date.mjs?v=20261205-correcoes';
import {compareSales} from './comparison.mjs?v=20261205-correcoes';
import {filterMovements,duplicateDraft} from './movements.mjs?v=20261204-validacao';
import {suggestIngredient,learnReceiptMappings} from './receipt-matching.mjs?v=20261205-correcoes';
import {inspectBackupPayload,restoreValidatedBackup} from './restore.mjs?v=20261205-correcoes';
import {recognizeReceipt,prepareReceiptReader} from './receipt-ocr.mjs?v=20261204-validacao';
import {remainingGoal,unitsForRevenue,chooseGoal} from './planning.mjs?v=20261205-correcoes';
import {recipeConsumption,inventoryAt,bundleSnapshots} from './inventory.mjs?v=20261205-correcoes';
import {paymentsOf,totalPaid,remaining,paymentStatus,applyPayments,detailedResult,cashBalanceAt,cashForecast,isCancelled,saleRevenue,refundsOf,totalRefunded,cancelSale,addRefund,hasAdjustment,reductionsOf,availableRefund,correctRefund} from './finance.mjs?v=20261204-validacao';
import {makeBackupFile,openBackupFile} from './backup-file.mjs?v=20261204-validacao';
import {todayISO,parseDate,money,parseDecimal,dateText,periodBounds,shiftPeriod,periodLabel,summarize,goal,purchaseEstimate,parseQuantity,unitInfo,latestIngredientPrice,ingredientPriceTrends,recipeCost,receiptHints,receiptItems,productSalesSummary,capacity,addMonthsClamped,purchaseBasedResult} from './calculations.mjs?v=20261205-correcoes';
import {calendarGrid,calendarEvents} from './calendar.mjs?v=20261205-correcoes';
import {blankState,openDB,readState,writeState,validateState,makeId,localTeams,teamDraft} from './db.js?v=20261205-correcoes';

const $=s=>document.querySelector(s);
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs = {
  arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  back:'<path d="m15 6-6 6 6 6"/>',
  home:'<path d="m3 10 9-7 9 7v10H3zM10 20v-6h4v6"/>',
  moves:'<path d="M4 6h16M4 12h16M4 18h16"/><path d="M7 6h.01M7 12h.01M7 18h.01"/>',
  products:'<path d="M8 4h8v4l2 4v8H6v-8l2-4zm0 4h8M6 14h12"/>',
  box:'<path d="m3 8 9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5m-9 5v8m-4-16 9 5"/>',
  reports:'<path d="M4 4v16h16M8 16v-4m5 4V8m5 8V6"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  sale:'<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="2"/><path d="M6 13h.01M18 13h.01M6 4h12"/>',
  purchase:'<path d="M5 8h14l1 12H4L5 8Zm4 1V6a3 3 0 0 1 6 0v3"/>',
  expense:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',
  withdrawal:'<path d="M3 8h18v12H3zM8 3h8m-4 8v6m-3-3 3 3 3-3"/>',
  calendar:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h.01m4 0h.01m4 0h.01"/>',
  schedule:'<path d="M5 4h3a4 4 0 0 1 8 0h3v16H5zM9 4h6m-6 7h6m-6 4h4"/>',
  empty:'<path d="M3 12l3-7h12l3 7v7H3zM3 12h5l2 3h4l2-3h5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  camera:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3"/>',
  shield:'<path d="M12 3 5 6v5c0 4.5 2.8 7.8 7 10 4.2-2.2 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  repeat:'<path d="M6 7h12l-3-3m3 3-3 3M18 17H6l3 3m-3-3 3-3"/>',
  edit:'<path d="m4 20 4-1L20 7l-3-3L5 16l-1 4ZM15 6l3 3"/>',
  trash:'<path d="M3 6h18M9 6V4h6v2m-9 0 1 14h10l1-14m-8 4v6m4-6v6"/>'
};
function icon(name) {
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">${glyphs[name]??glyphs.empty}</svg>`;
}

const types={sale:{title:'Venda',verb:'Vendi',desc:'Venda registrada',icon:'sale'},purchase:{title:'Compra',verb:'Comprei',desc:'Compra registrada',icon:'purchase'},expense:{title:'Conta',verb:'Paguei uma conta',desc:'Conta registrada',icon:'expense'},withdrawal:{title:'Retirada',verb:'Retirei dinheiro',desc:'Retirada registrada',icon:'withdrawal'}};
const navs=[['inicio','Início','home'],['movimentos','Registros','moves'],['calendario','Calendário','calendar'],['encomendas','Encomendas','schedule'],['produtos','Produtos','products'],['estoque','Estoque','box'],['resumos','Resumos','reports'],['mais','Mais','more']];
let state=blankState(),route='inicio',period='day',anchor=todayISO(),calendarDate=todayISO(),saving=false,toastTimer;
let movementFilters={query:'',type:'',status:'',from:'',to:'',category:''},movementLimit=40,goalView='operation',orderFilter='open';
let reportMeasure='sales',planningChartOpen=false,goalDetailsOpen=false;
const displayPrefKey='cozinha-em-dia.aparencia';
const displayPrefs={contrast:false,reportFormat:'chart',palette:'musgo'};
const previousWebOrigin='https://cozinha-em-dia-sju25g.palemonk1.chatgpt.site';
const showAddressHelp=!runningInAndroid&&location.protocol==='https:'&&location.origin!==previousWebOrigin;
const recoveringPreviousSite=location.origin===previousWebOrigin&&new URLSearchParams(location.search).get('recuperar-dados')==='1';
try{
 const saved=JSON.parse(localStorage.getItem(displayPrefKey));
 displayPrefs.contrast=saved?.contrast===true;
 if(saved?.palette==='original')displayPrefs.palette='original';
 if(saved?.reportFormat==='table')displayPrefs.reportFormat='table';
}catch{}

function saveDisplayPrefs(){
 try{localStorage.setItem(displayPrefKey,JSON.stringify(displayPrefs));return true;}catch{return false;}
}
function notify(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200);}
let offlineState=runningInAndroid?'ready':'preparing';
function updateConnection(){
 const label=!navigator.onLine?'Sem internet':offlineState==='ready'?'Offline pronto':offlineState==='preparing'?'Preparando app':'Dados neste aparelho';
 const status=offlineState==='ready'?'Pronto para usar sem internet. Seus registros ficam neste aparelho.':
  offlineState==='preparing'?'Preparando o primeiro acesso sem internet…':'Abra o site conectado para preparar o uso sem internet.';
 const connection=$('#connection');
 connection.innerHTML=`<span class="status-dot" aria-hidden="true"></span><span>${label}</span>`;
 connection.dataset.state=navigator.onLine?offlineState:'offline';
 connection.title=status;
 for(const detail of document.querySelectorAll('[data-offline-status]'))detail.textContent=status;
}
async function prepareOffline(){
 if(runningInAndroid)return;
 if(!('serviceWorker' in navigator)||location.protocol==='file:'){offlineState='unavailable';updateConnection();return;}
 try{
  navigator.serviceWorker.addEventListener('controllerchange',()=>{offlineState='ready';updateConnection();});
  const registration=await navigator.serviceWorker.register('./sw.js');
  if(navigator.serviceWorker.controller){offlineState='ready';updateConnection();}
  const worker=registration.installing;
  if(worker)worker.addEventListener('statechange',()=>{
   if(worker.state==='redundant'&&!registration.active){offlineState='unavailable';updateConnection();}
  });
 }catch{offlineState='unavailable';updateConnection();}
}
function empty(title,copy){return `<div class="empty-state"><span class="empty-art">${icon('empty')}</span><strong>${e(title)}</strong><p>${e(copy)}</p></div>`;}
function pageHead(title,description,extra=''){return `<div class="page-head"><div><h1>${e(title)}</h1><p>${e(description)}</p></div>${extra}</div>`;}
function renderNav(){
 const desktop=$('#desktop-nav'),mobile=$('#mobile-nav');
 desktop.hidden=mobile.hidden=!state.settings.name||activeTeam?.role==='viewer';
 if(desktop.hidden)return;
 const links=navs.map(([id,label,ic])=>`<a href="#${id}" class="nav-link ${route===id||(id==='produtos'&&route==='conferir-precos')?'active':''}" ${route===id?'aria-current="page"':id==='produtos'&&route==='conferir-precos'?'aria-current="location"':''}>${icon(ic)}<span>${label}</span></a>`).join('');
 desktop.innerHTML=links;
 mobile.innerHTML=navs.filter(([id])=>!['produtos','estoque','encomendas'].includes(id)).map(([id,label,ic])=>`<a href="#${id}" class="mobile-link ${(route===id||(id==='mais'&&['produtos','estoque','conferir-precos','encomendas','planos','equipe','privacidade'].includes(route)))?'active':''}" ${route===id?'aria-current="page"':id==='mais'&&['produtos','estoque','conferir-precos','encomendas','planos','equipe','privacidade'].includes(route)?'aria-current="location"':''}>${icon(ic)}<span>${label}</span></a>`).join('');
}
function actualToday(){return summarize(state.entries,todayISO(),todayISO());}
const reportMeasures = [
 ['sales','Vendas','Pela data da venda, com os ajustes registrados.'],
 ['received','Recebimentos','Pela data em que o dinheiro entrou, após as taxas informadas.'],
 ['paid','Saídas','Pela data em que o dinheiro saiu, incluindo pagamentos, retiradas e devoluções.']
];

function financialBars(rows, {onDark=false}={}) {
 const highest=Math.max(0,...rows.map(row=>row.value??0));
 return `<ul class="financial-bars${onDark?' on-dark':''}">${rows.map(({label,value,tone,missing,note})=>{
  const percentage=highest>0&&value!==null?value/highest*100:0;
  return `<li><div class="financial-bar-label"><span>${e(label)}</span><strong>${e(value===null?missing||'Sem registro':money(value))}</strong></div>
   ${value!==null&&highest>0?`<div class="financial-bar-track" aria-hidden="true"><div class="financial-bar-fill" data-tone="${tone}" style="--bar-size:${percentage}%"></div></div>`:''}
   ${note?`<small>${e(note)}</small>`:''}</li>`;
 }).join('')}</ul>`;
}

function planningChart(target, remainingMonth, capacityInfo) {
 const today=todayISO(), bounds=periodBounds('month',today);
 const month=summarize(state.entries,bounds.start,today);
 const dailyTarget=remainingMonth ? remainingMonth.daily : target.daily;
 const caption=remainingMonth?'Por dia aberto restante':'Média por dia aberto';
 return `<details class="planning-chart" data-planning-chart ${planningChartOpen?'open':''}>
  <summary>Ver planejamento em gráfico</summary>
  <h3>Vendas do mês até hoje</h3>
  ${financialBars([
   {label:'Meta mensal estimada',value:target.monthly,tone:'goal'},
   {label:'Vendas registradas',value:month.salesCount?month.sales:null,tone:'sales',missing:'Sem vendas registradas'}
  ],{onDark:true})}
  ${capacityInfo&&dailyTarget!==null?`<h3>${caption}</h3>${financialBars([
   {label:'Meta de vendas',value:dailyTarget,tone:'goal'},
   {label:'Capacidade informada',value:capacityInfo.daily,tone:'received'}
  ],{onDark:true})}`:''}
 </details>`;
}

function reportVisuals() {
 const rows=visualSummary(state.entries,state.dayReviews,period,anchor,todayISO());
 const canOpenCalendar=activeTeam?.role!=='viewer';
 const measure=reportMeasures.find(([key])=>key===reportMeasure);
 const splitLabels={day:'Valores do dia',week:'Valores por dia',month:'Valores por semana do mês',year:'Valores por mês'};
 const missing=row=>row.upcoming?'Período futuro':'Sem registro';
 const shown=(row,key)=>row[key]===null?missing(row):money(row[key]);
 const choose=(id,label)=>`<button type="button" class="${displayPrefs.reportFormat===id?'active':''}" data-action="report-format" data-choice="${id}" aria-pressed="${displayPrefs.reportFormat===id}">${label}</button>`;
 const table=()=>`<div class="report-scroll history-scroll" tabindex="0" role="region" aria-label="Tabela do período. Deslize para ver todas as colunas em telas pequenas.">
  <table class="report-table history-table"><caption class="visually-hidden">${splitLabels[period]}</caption>
   <thead><tr><th scope="col">Data</th>${reportMeasures.map(([,label])=>`<th scope="col" class="report-number">${label}</th>`).join('')}</tr></thead>
   <tbody>${rows.map(row=>`<tr><th scope="row">${canOpenCalendar?`<button class="text-button" data-action="go-calendar" data-date="${row.start}" aria-label="Abrir calendário em ${e(dateText(row.start))}">${e(row.label)}</button>`:e(row.label)}</th>
    ${reportMeasures.map(([key])=>`<td class="report-number">${e(shown(row,key))}${key==='sales'&&row.noSales?'<small>Sem vendas (confirmado)</small>':''}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
 const chart=()=>{
  if(period==='day'){
   const [row]=rows;
   return financialBars(reportMeasures.map(([key,label])=>({label,value:row[key],tone:key,missing:missing(row),
    note:key==='sales'&&row.noSales?'Dia conferido sem vendas':''})));
  }
  return `<div class="segmented metric-control" role="group" aria-label="Indicador do gráfico">${reportMeasures.map(([key,label])=>`<button type="button" class="${reportMeasure===key?'active':''}" data-action="report-measure" data-choice="${key}" aria-pressed="${reportMeasure===key}">${label}</button>`).join('')}</div>
   <p class="subtle chart-note">${e(measure[2])}</p>
   ${financialBars(rows.map(row=>({label:row.label,value:row[reportMeasure],tone:reportMeasure,missing:missing(row),
    note:reportMeasure==='sales'&&row.noSales?'Dia conferido sem vendas':''})))}`;
 };
 return `<section class="section card visual-summary" aria-labelledby="visual-summary-heading">
  <div class="visual-summary-head"><div><h2 id="visual-summary-heading">Movimento do período</h2><p class="subtle">${splitLabels[period]}</p></div>
   <div class="segmented format-control" role="group" aria-label="Formato do resumo">${choose('chart','Gráfico')}${choose('table','Tabela')}</div>
  </div>
  ${displayPrefs.reportFormat==='table'?table():chart()}
  <p class="inline-note">Vendas usam a data do lançamento. Recebimentos e saídas usam a data em que o dinheiro entrou ou saiu. “Sem registro” indica que não há valor lançado.</p>
 </section>`;
}

function dailyUnitsHint(amount,periodText=''){
 const units=unitsForRevenue(amount,state.settings.capacityPrice);
 return units===null||units===0?'':`Pelo preço médio informado de ${money(state.settings.capacityPrice)}, isso corresponde a cerca de ${new Intl.NumberFormat('pt-BR').format(units)} ${units===1?'unidade':'unidades'}${periodText}.`;
}
function goalSelector(g,selected){
 const choices=[['operation','Cobrir custos',true],['owner','Com retirada',!!g.withOwner],['profit','Com lucro',!!g.withProfit]];
 return `<div class="goal-selector" role="group" aria-label="Escolha a meta">${choices.map(([key,label,enabled])=>`<button type="button" data-action="goal-view" data-goal="${key}" aria-pressed="${selected===key}" ${enabled?'':`disabled title="Informe esse objetivo nas metas"`}>${label}</button>`).join('')}</div>${!g.withOwner||!g.withProfit?'<p class="goal-selector-note">Para acompanhar retirada ou lucro, informe esses valores nas metas.</p>':''}`;
}
function metaCard(){
 const today=todayISO(), actual=actualToday(), manual=state.settings.dailySalesGoal;
 const calc=manual==null?verifiedGoal(state.settings,state.entries,today):null;
 const choice=calc?.goals?chooseGoal(calc,state.settings,goalView):null;
 if(choice)goalView=choice.choice;
 const remainingMonth=choice?remainingGoal(state.settings,state.entries,{...calc,fixed:choice.fixed},today):null;
 const closedToday=choice&&Array.isArray(state.settings.openWeekdays)&&
  !(state.settings.workingOverrides?.[today]??state.settings.openWeekdays.includes(parseDate(today).getDay()));
 const target=manual??(choice?choice.goal.daily:null);
 const monthlyHit=!!remainingMonth&&remainingMonth.remainingRevenue===0;
 const progress=closedToday||monthlyHit?null:dailyGoalProgress(target,actual.sales);
 const estimated=manual==null&&!!choice;
 const pending=manual==null&&!choice;
 const note=pending?'Defina um valor em reais ou use seus registros para estimar.':
  monthlyHit?'As vendas registradas já atingiram a estimativa do mês.':
  closedToday?'Hoje está marcado como fechado no calendário.':
  target===null?'Não há dias abertos restantes no calendário.':
  target===0?'Com os dados informados, não há valor a cobrir.':
  progress?.left?`Faltam ${money(progress.left)}`:progress?.extra?`Meta atingida. ${money(progress.extra)} acima da meta.`:'Meta atingida.';
 return `<section class="card daily-goal" aria-labelledby="daily-goal-title">
  <div class="section-title"><h2 id="daily-goal-title">${estimated?'Meta de vendas estimada':'Meta de vendas de hoje'}</h2><button class="text-button" type="button" data-action="daily-goal">${pending?'Definir meta':'Ajustar meta'}</button></div>
  ${progress?`<p class="daily-goal-total"><strong>${money(progress.sales)}</strong> de ${money(progress.target)}${estimated?' estimados para o dia':''}</p>
   <div class="progress-track" role="progressbar" aria-label="Progresso da meta de vendas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><div class="progress-fill" style="width:${progress.percent}%"></div></div>`:''}
  <p class="${progress?'daily-goal-status':'subtle'}">${e(note)}</p>
  ${progress?`<p class="inline-note">${estimated?'Considera vendas registradas, não recebimentos.':'Só vendas registradas hoje, não entradas no caixa.'}</p>`:''}
  ${estimated?`<details class="daily-goal-details" data-goal-details ${goalDetailsOpen?'open':''}><summary>Ver detalhes da estimativa</summary>${goalSelector(calc.goals,choice.choice)}
  <p>${remainingMonth?`Faltam ${money(remainingMonth.remainingRevenue)} em vendas no mês, com ${remainingMonth.remainingDays} dia(s) aberto(s), incluindo hoje se estiver aberto. O cálculo usa as vendas deste mês; o valor por dia aberto pode mudar.`:`Média planejada por dia aberto. Meta mensal estimada: ${money(choice.goal.monthly)}.`}</p>
  <p>${calc.source==='manual'?'Custos em cada R$ 100 informados por você.':(calc.detailFiltered?'Base parcial: só inclui vendas recebidas com custos e taxas conhecidos. O progresso ainda conta todas as vendas registradas.':'Base: custos das vendas e taxas registradas neste mês.')} ${calc.fixedSource==='lancamentos'?'Contas fixas aproveitadas dos registros; confira se não falta alguma.':''}</p>
  <button class="text-button" data-action="goals">Ajustar o cálculo</button><a href="#calendario">Ver calendário</a>
  ${planningChart(choice.goal,remainingMonth,capacity(state.settings))}</details>`:`<button type="button" class="text-button" data-action="goals">Me ajude a calcular</button>`}
 </section>`;
}
function dailyGoalDialog(){
 const hasGoal=state.settings.dailySalesGoal!=null;
 openDialog('Meta de vendas de hoje','Informe quanto quer vender por dia. O valor fica salvo até você mudar.',`<form data-form="daily-goal"><label class="field"><span>Quanto quer vender por dia? (R$)</span><input name="target" inputmode="decimal" placeholder="Ex.: 300,00" value="${e(val(state.settings.dailySalesGoal??null))}" required></label><p class="form-error" hidden></p><div class="dialog-actions">${hasGoal?'<button class="button secondary" type="button" data-action="clear-daily-goal">Tirar meta em reais</button>':''}<button class="button primary" type="submit">Salvar meta</button></div></form>`);
}
function fixedBillsCard(){
 const suggestions=fixedBillSuggestions(state.entries,todayISO());
 if(!suggestions.length)return '';
 return `<section class="card section"><div class="section-title"><h2>Contas fixas para conferir</h2></div><p class="subtle">Você lançou estas contas nos últimos dois meses. Confira o valor e o vencimento antes de salvar um novo registro.</p>
 <details class="daily-goal-details"><summary>Ver ${suggestions.length} ${suggestions.length===1?'sugestão':'sugestões'}</summary><div class="movement-list">${suggestions.map(bill=>`<div class="movement"><div class="movement-info"><strong>${e(bill.description)}</strong><small>Último valor: ${money(bill.amount)} · vencimento sugerido: ${e(dateText(bill.dueDate))}</small></div><button class="small-button" type="button" data-action="suggest-bill" data-id="${e(bill.id)}">Revisar conta</button></div>`).join('')}</div></details></section>`;
}
function quickButtons(date){
 const options=[['sale','Vendi'],['purchase','Comprei'],['expense','Paguei']];
 return `<div class="quick-grid">${options.map(([type,label])=>`
   <button class="quick-card" type="button" data-action="new" data-type="${type}" ${date?`data-date="${e(date)}"`:''}>
    <span class="quick-icon ${type}">${icon(types[type].icon)}</span>
    <strong>${label}</strong>
   </button>`).join('')}</div>`;
}
function sortEntries(entries){return [...entries].sort((a,b)=>b.date.localeCompare(a.date)||(b.created||'').localeCompare(a.created||''));}
function movementRow(entry, editable=false) {
 const t=types[entry.type],sale=entry.type==='sale',adjusted=hasAdjustment(entry),id=e(entry.id);
 const category=entry.type==='expense' && expenseCategories.find(([key])=>key===entry.category)?.[1];
 const labels={complete:sale?'Recebido':'Pago',partial:'Parcial',cancelled:'Cancelada',pending:sale?'A receber':'A pagar'};
 const info=[dateText(entry.date),labels[paymentStatus(entry)],adjusted&&!isCancelled(entry)?'Com abatimento':'',category].filter(Boolean).map(e).join(' · ');
 const amount=adjusted?saleRevenue(entry):entry.amount;
 const detail=adjusted?`Original ${money(entry.amount)}`:t.title;
 const actions=editable?`<div class="row-actions">
   <button class="small-button" data-action="manage-payments" data-id="${id}">${adjusted?'Ver acerto':sale?'Recebimentos':'Pagamentos'}</button>
   ${sale&&!adjusted?`<button class="text-button" data-action="cancel-sale" data-id="${id}">Ajustar venda</button>`:''}
   <button class="icon-button" aria-label="Repetir ${e(entry.description)}" data-action="duplicate-entry" data-id="${id}">${icon('repeat')}<span>Repetir</span></button>
   ${adjusted?'':`<button class="icon-button" aria-label="Editar ${e(entry.description)}" data-action="edit-entry" data-id="${id}">${icon('edit')}<span>Editar</span></button><button class="icon-button" aria-label="Excluir ${e(entry.description)}" data-action="delete-entry" data-id="${id}">${icon('trash')}<span>Excluir</span></button>`}</div>`:'';
 return `<div class="movement"><span class="quick-icon ${entry.type==='withdrawal'?'expense':entry.type}">${icon(t.icon)}</span><div class="movement-info"><strong>${e(entry.description||t.title)}</strong><small>${info}</small></div><div class="movement-value"><strong>${money(amount)}</strong><small>${e(detail)}</small></div>${actions}</div>`;
}

function recentPriceChanges(){
 const trends=ingredientPriceTrends(state.entries), changes=state.ingredients
  .map(ingredient=>({ingredient,trend:trends.get(ingredient.id)}))
  .filter(x=>x.trend&&Math.abs(x.trend.percent)>=0.05)
  .sort((a,b)=>b.trend.latest.date.localeCompare(a.trend.latest.date)||b.trend.latest.created.localeCompare(a.trend.latest.created)).slice(0,3);
 if(!changes.length)return '';
 return `<section class="section card"><div class="section-title"><h2>Mudanças nos preços dos ingredientes</h2><a href="#produtos">Ver ingredientes</a></div>
 <p class="subtle">Comparação entre as duas últimas compras. O impacto estima quanto mudaria a receita se você repusesse esse ingrediente ao novo preço. Não muda o custo do estoque nem o preço de venda.</p>
 <div class="price-impact-list">${changes.map(({ingredient,trend})=>{
  const factor=ingredient.kind==='unit'?1:1000,unit=ingredient.kind==='weight'?'kg':ingredient.kind==='volume'?'L':'unidade';
  const percent=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(trend.percent);
  const impact=recipePriceImpact(state.products,ingredient,trend);
  return `<div class="price-impact"><div class="distribution-row"><span>${e(ingredient.name)} · ${e(dateText(trend.latest.date))}</span><strong>${trend.percent>0?'+':''}${e(percent)}% · ${money(Math.round(trend.latest.perBase*factor))}/${unit}</strong></div>
  ${impact.length?`<details><summary>Ver impacto em ${impact.length} ${impact.length===1?'receita':'receitas'}</summary><ul>${impact.map(item=>`<li><button class="text-button" type="button" data-action="edit-recipe" data-id="${e(item.id)}">${e(item.name)}</button> <strong>${item.amount>0?'+':'−'}${money(Math.abs(item.amount))} por ${item.unit}</strong></li>`).join('')}</ul></details>`:''}</div>`;
 }).join('')}</div></section>`;
}
function lowStockCard(){
 const alerts=lowStockAlerts(state.ingredients,state.entries,state.inventoryAdjustments);
 if(!alerts.length)return '';
 return `<section class="section card"><div class="section-title"><h2>Confira seu estoque</h2><a href="#estoque">Ver estoque →</a></div><p class="subtle">Itens que chegaram ao limite informado. O saldo é uma estimativa e deve ser conferido.</p><div class="movement-list">${alerts.slice(0,3).map(({ingredient,stock,level})=>`<div class="movement"><span class="quick-icon purchase">${icon('products')}</span><div class="movement-info"><strong>${e(ingredient.name)}</strong><small>${level==='possibly-low'?'Saldo parcial; confira a quantidade.':'Saldo calculado'} · ${e(qtyText(stock.quantity,ingredient.kind))} · limite ${e(qtyText(ingredient.minStockBase,ingredient.kind))}</small></div><button class="small-button" data-action="${level==='possibly-low'?'stock-count':'buy-ingredient'}" data-id="${e(ingredient.id)}">${level==='possibly-low'?'Conferir':'Registrar compra'}</button></div>`).join('')}</div>${alerts.length>3?`<p class="inline-note">Mais ${alerts.length-3} item(ns) no estoque para conferir.</p>`:''}</section>`;
}
function dashboard(){
  const today=todayISO(), stats=actualToday(), review=dayReviewStatus(state.dayReviews,state.entries,today);
  const recent=sortEntries(state.entries).slice(0,4);
  const upcoming=state.entries.filter(entry=>entry.dueDate&&remaining(entry)>0)
    .sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,3);
  const date=dateText(today,{weekday:'long',day:'numeric',month:'long'});
  const reviewText={
    changed:'Os registros mudaram depois da conferência.',
    reviewed:'Dia conferido.',
    noSales:'Você confirmou que hoje não houve vendas.'
  };
  const boxes=[
    ['Faturamento',stats.salesCount||review==='noSales'?money(stats.sales):'—','Vendas registradas hoje','sales'],
    ['Entrou no caixa',stats.receivedGross?money(stats.received):'—','Recebimentos do dia','cash-in'],
    ['Saiu do caixa',stats.paid?money(stats.paid):'—','Pagamentos e devoluções do dia','cash-out']
  ];
  return `
    ${pageHead(state.settings.name,date)}
    <section class="quick-section" aria-label="Registrar entradas e saídas">${quickButtons()}<div class="daily-shortcuts"><a href="#encomendas">Ver encomendas</a><a href="#estoque">Ver estoque</a></div></section>
    <div class="dashboard-grid">
      <section class="card today-card">
        <div class="section-title"><h2>Hoje</h2><a href="#resumos">Ver resumos</a></div>
        <dl class="today-totals">
          ${boxes.map(([label,value,caption,kind])=>`<div data-cash-kind="${kind}"><dt>${label}<small>${caption}</small></dt><dd>${value}</dd></div>`).join('')}
        </dl>
        <div class="today-footer"><button class="button secondary" data-action="review-day" data-date="${today}">${icon('check')} Conferir o dia</button>
          ${reviewText[review]?`<p class="inline-note">${reviewText[review]}</p>`:''}</div>
      </section>
      ${metaCard()}
    </div>
    ${fixedBillsCard()}${marginAlert()}${orderHomeCard()}${lowStockCard()}${recentPriceChanges()}
    ${upcoming.length?`<section class="section card">
      <div class="section-title"><h2>Vencidos e próximos</h2><a href="#calendario">Ver calendário</a></div>
      ${upcoming.map(entry=>`<div class="movement">
        <span class="quick-icon expense">${icon('calendar')}</span>
        <div class="movement-info"><strong>${e(entry.description)}</strong><small>${entry.type==='sale'?'A receber':'A pagar'} · ${e(dateText(entry.dueDate))}${entry.dueDate<today?' · em atraso':''}</small></div>
        <div class="movement-value"><strong>${money(remaining(entry))}</strong></div>
        <button class="icon-button" data-action="go-calendar" data-date="${e(entry.dueDate)}" aria-label="Ver ${e(entry.description)} no calendário">${icon('chevron')}</button>
      </div>`).join('')}
    </section>`:''}
    <section class="section card">
      <div class="section-title"><h2>Últimos registros</h2><a href="#movimentos">Ver todos</a></div>
      ${recent.length?`<div class="movement-list">${recent.map(entry=>movementRow(entry)).join('')}</div>`:empty('Ainda não há registros','Use os botões acima para registrar uma venda, compra ou conta.')}
    </section>`;
}

function welcome(){return `<div class="welcome-layout"><section class="welcome-copy"><h1>Quanto preciso <span class="welcome-emphasis">vender hoje?</span></h1><p>Descubra quanto vender para pagar as contas da cozinha, fazer sua retirada e chegar ao lucro que você quer.</p><p class="welcome-example">Você pode anotar uma compra como “supermercado” ou detalhar a receita do hambúrguer até a última grama.</p></section><section class="card welcome-card"><h2>Configure seu negócio</h2><p>Comece com o essencial. Você pode mudar tudo depois.</p><form data-form="onboard"><label class="field"><span>Como se chama seu negócio?</span><input name="name" maxlength="80" placeholder="Ex.: Lanches da Ana" required autocomplete="organization"><small>Esse nome aparece somente para você neste aparelho.</small></label><details class="onboarding-mode"><summary>Escolher o nível de detalhe (opcional)</summary><p class="inline-note">O padrão é registrar vendas e gastos pelo total. Você pode mudar isso em Mais.</p><fieldset aria-label="Nível de detalhe"><div class="radio-cards"><label class="radio-card"><input type="radio" name="mode" value="simple" checked><span><strong>Simplificado</strong><small>Vendas e gastos pelo total.</small></span></label><label class="radio-card"><input type="radio" name="mode" value="detail"><span><strong>Detalhado</strong><small>Ingredientes, custos e receitas.</small></span></label></div></fieldset></details><p class="form-error" hidden></p><button class="button primary full" type="submit">Começar a organizar</button></form><div class="welcome-restore">${showAddressHelp?'<button class="text-button" type="button" data-action="address-help">Já usava o endereço anterior?</button>':''}${runningInAndroid?'':`<div class="welcome-links"><button type="button" class="text-button" data-action="install-app">${icon('phone')} Instalar app</button><a class="text-button" href="#planos">Ver planos</a><a class="text-button" href="#equipe">Equipe</a><a class="text-button" href="./conheca#compartilhar">Indicar o app</a></div>`}<button type="button" class="text-button" data-action="choose-restore">Já uso o aplicativo e tenho um backup</button><input type="file" id="restore-file" accept=".json,.ced,application/json,application/octet-stream" hidden></div></section></div>`;}
function movements(){const rows=sortEntries(filterMovements(state.entries,movementFilters)),visible=rows.slice(0,movementLimit),filtered=Object.values(movementFilters).some(Boolean);return `${pageHead('Registros','Vendas, compras, contas e retiradas. Vender não é o mesmo que receber.')}<div class="toolbar"><div class="subtle">${rows.length} de ${state.entries.length} movimento(s)${filtered?' encontrado(s)':' registrado(s)'}</div><button class="button secondary small" data-action="new" data-type="withdrawal">+ Retirada pessoal</button></div>${quickButtons()}<section class="section card"><div class="section-title"><h2>Seus registros</h2><span class="subtle">Pesquise, repita ou corrija um lançamento</span></div><form data-form="movement-filter" class="movement-filters"><label class="field"><span>Buscar</span><input name="query" maxlength="150" placeholder="Ex.: aluguel ou tomate" value="${e(movementFilters.query)}"></label><details class="movement-advanced" ${Object.entries(movementFilters).some(([k,v])=>k!=='query'&&v)?'open':''}><summary>Filtros avançados</summary><div class="movement-options"><label class="field"><span>Tipo</span><select name="type">${[['','Todos'],['sale','Vendas'],['purchase','Compras'],['expense','Contas'],['withdrawal','Retiradas']].map(([v,l])=>`<option value="${v}" ${movementFilters.type===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="field"><span>Situação</span><select name="status">${[['','Todas'],['open','Em aberto'],['partial','Parcial'],['complete','Concluídas'],['cancelled','Canceladas']].map(([v,l])=>`<option value="${v}" ${movementFilters.status===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="field"><span>Categoria da conta</span><select name="category">${[['','Todas'],['none','Sem categoria'],...expenseCategories].map(([v,l])=>`<option value="${v}" ${movementFilters.category===v?'selected':''}>${e(l)}</option>`).join('')}</select></label><label class="field"><span>De</span><input type="date" name="from" value="${e(movementFilters.from)}"></label><label class="field"><span>Até</span><input type="date" name="to" value="${e(movementFilters.to)}"></label></div></details><div class="filter-buttons"><button class="button primary small" type="submit">Buscar</button>${filtered?'<button class="button secondary small" type="button" data-action="clear-movement-filter">Limpar</button>':''}</div><p class="form-error" hidden></p></form>${rows.length?`<div class="movement-list">${visible.map(x=>movementRow(x,true)).join('')}</div>${rows.length>visible.length?`<button class="button secondary small" data-action="more-movements">Mostrar mais ${Math.min(40,rows.length-visible.length)} registros</button>`:''}`:empty(filtered?'Nenhum registro encontrado':'Tudo pronto para começar',filtered?'Experimente outros filtros.':'Você pode registrar uma venda, compra, conta ou retirada.')}</section>`;}

function supplierProductText(p){
 if(!p.recipe?.components?.some(c=>state.ingredients.some(i=>i.id===c.ingredientId&&i.supplierReference)))return '';
 const q=recipeCost(p,state.ingredients,state.entries,todayISO(),state.inventoryAdjustments,null,true);
 return q.usesReference?`<small class="reference-cost"><strong>Com preços da lista:</strong> ${q.amount==null?'faltam preços de outros ingredientes':`custo estimado de ${money(q.amount)} · sobra bruta de ${money(p.price-q.amount)}`}</small>`:'';
}
function supplierPage(){
 return `${pageHead('Conferir preços de fornecedores','Insumos e embalagens','<a class="button secondary" href="#produtos">Voltar para Produtos</a>')}<div data-supplier></div>`;
}
function productCostText(p){const c=recipeCost(p,state.ingredients,state.entries,todayISO(),state.inventoryAdjustments);if(c.amount===null)return c.missing?.length?`Falta preço: ${e(c.missing.join(', '))}`:'Custo ainda não informado';return `${c.source==='recipe'?'Itens da receita: ':'Custo aproximado: '}${money(c.amount)} por ${p.saleMeasure==='weight'?'kg':'unidade'}${c.assumedLoss?' · sem perda informada em algum ingrediente':''}${c.source==='recipe'&&c.usesLatest?' · algum preço usa a última compra':''}`;}
function products(){
 const p=state.products,ings=state.ingredients,trends=ingredientPriceTrends(state.entries);
 return `${pageHead('Produtos e ingredientes','Acompanhe preços e descubra quanto custa preparar cada produto.')}<div class="feature-callout"><div><strong>Insumos e fornecedores</strong><p>Compare a lista nova com a anterior e veja o impacto nas receitas antes de comprar.</p></div><a class="button secondary" href="#conferir-precos">Conferir preços</a></div><div class="info-banner"><span class="setup-icon">✦</span><div><strong>Você escolhe o nível de detalhe</strong>O custo aproximado não movimenta ingredientes. Para estimar o consumo e o custo por porção, monte a receita. O custo registrado considera o estoque quando há dados completos ou a última compra disponível.</div></div><div class="toolbar"><div class="subtle">${p.length} produto(s) · ${ings.length} ingrediente(s)</div><div><a href="#estoque" class="button secondary small">Ver estoque</a> <button class="button secondary small" data-action="new-ingredient">+ Ingrediente</button> <button class="button primary small" data-action="new-product">+ Produto</button></div></div><div class="cards-stack"><article class="card"><div class="section-title"><h2>Meus produtos</h2><span class="tag">preço e receita</span></div>${p.length?p.map(x=>`<div class="product-item"><div><strong>${e(x.name)}</strong><small>${productCostText(x)} · antes de taxas e contas fixas</small>${supplierProductText(x)}<div><button class="text-button" data-action="edit-recipe" data-id="${e(x.id)}">${x.recipe?.components?.length?'Ver / editar receita':'Adicionar receita'} →</button> <button class="text-button" data-action="simulate-price" data-id="${e(x.id)}">Simular preço →</button></div></div><div class="product-price">${money(x.price)}${x.saleMeasure==='weight'?'/kg':'/un.'}<div class="row-actions"><button class="icon-button" aria-label="Editar ${e(x.name)}" data-action="edit-product" data-id="${e(x.id)}">✎</button><button class="icon-button" aria-label="Excluir ${e(x.name)}" data-action="delete-product" data-id="${e(x.id)}">×</button></div></div></div>`).join(''):empty('Sua lista está vazia','Cadastre o primeiro produto para guardar seu preço.')}</article><article class="card"><div class="section-title"><h2>Ingredientes e embalagens</h2><button class="text-button" data-action="new-ingredient">+ Cadastrar</button></div>${ings.length?ings.map(i=>{const price=latestIngredientPrice(i.id,state.entries),trend=trends.get(i.id),base=i.kind==='weight'?'kg':i.kind==='volume'?'L':'un.',factor=i.kind==='unit'?1:1000,change=trend&&Math.abs(trend.percent)>=0.05?` · ${trend.percent>0?'subiu':'caiu'} ${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(Math.abs(trend.percent))}% em relação à compra anterior`:'';return `<div class="product-item"><div><strong>${e(i.name)}</strong><small>${i.supplierReference?`Referência do fornecedor: ${new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:6}).format(i.supplierReference.micros/1000000)}/${supplierUnit[i.supplierReference.unit].label} · ${e(dateText(i.supplierReference.date))}</small><small>`:''}${price?`Última compra: ${money(Math.round(price.perBase*factor))}/${base} · ${e(dateText(price.date))}${e(change)}`:'Registre uma compra com quantidade para calcular o preço.'}</small><div><button class="text-button" data-action="buy-ingredient" data-id="${e(i.id)}">Registrar compra →</button></div></div><div class="row-actions"><button class="icon-button" aria-label="Editar ingrediente ${e(i.name)}" data-action="edit-ingredient" data-id="${e(i.id)}">✎</button><button class="icon-button" aria-label="Excluir ingrediente ${e(i.name)}" data-action="delete-ingredient" data-id="${e(i.id)}">×</button></div></div>`}).join(''):empty('Nenhum ingrediente cadastrado','Adicione tomate, pão, embalagens e outros itens que utiliza.')}</article></div>`;
}
function qtyText(q,kind){if(!Number.isFinite(q))return '—';const negative=q<0,abs=Math.abs(q),large=kind!=='unit'&&abs>=1000,value=large?abs/1000:abs,unit=kind==='weight'?(large?'kg':'g'):kind==='volume'?(large?'L':'ml'):'un.';return `${negative?'−':''}${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}).format(value)} ${unit}`;}
function inventoryView(){
 const list=state.ingredients.map(i=>{
  const stock=inventoryAt(i.id,state.entries,state.inventoryAdjustments),level=stockLevel(i,stock);
  const label=stock.known?`${stock.unknownSales?'Saldo parcial':'Saldo calculado'}: ${qtyText(stock.quantity,i.kind)}`:`Sem contagem inicial · movimentação registrada: ${qtyText(stock.delta,i.kind)}`;
  const hint=stock.negative?'O saldo ficou negativo. Confira compras, vendas e contagens.':stock.unknownSales?`${stock.unknownSales} venda(s) sem receita podem ter consumido este ingrediente.`:stock.assumedLoss?'Uma ou mais receitas foram registradas sem perda medida.':'Compras e vendas com ingredientes vinculados atualizam esta estimativa.';
  const min=Number.isFinite(i.minStockBase)?qtyText(i.minStockBase,i.kind):null;
  const minimumText=level==='needs-count'?`Limite para aviso: ${min}. Informe uma contagem para acompanhar.`:level==='low'?`O saldo calculado atingiu o limite de ${min}. Confira antes de comprar.`:level==='possibly-low'?`O saldo parcial está no limite de ${min}. Faça uma contagem para confirmar.`:level==='incomplete'?`Limite para aviso: ${min}. O saldo é parcial; confira a contagem.`:level==='ok'?`Limite para aviso: ${min}.`:'';
  return `<article class="card stock-card"><div class="section-title"><h2>${e(i.name)}</h2><span class="tag">${stock.known&&!stock.unknownSales?'estimativa':'incompleto'}</span></div><strong class="stock-value">${e(label)}</strong><p class="subtle">${e(hint)}</p>${minimumText?`<div class="${level==='low'||level==='possibly-low'?'explain warning':'inline-note'}">${e(minimumText)}</div>`:''}<div class="inline-actions"><button class="button secondary small" data-action="stock-count" data-id="${e(i.id)}">Informar contagem</button><button class="button secondary small" data-action="stock-loss" data-id="${e(i.id)}">Registrar perda</button><button class="button secondary small" data-action="buy-ingredient" data-id="${e(i.id)}">Registrar compra</button><button class="text-button" data-action="edit-ingredient" data-id="${e(i.id)}">${min?'Ajustar limite':'Definir limite'} →</button></div></article>`;
 }).join('');
 const changes=[...state.inventoryAdjustments].sort((a,b)=>b.date.localeCompare(a.date)||(b.created||'').localeCompare(a.created||'')).slice(0,20);
 return `${pageHead('Estoque','Acompanhe quantidades e registre perdas ou contagens.')}<div class="info-banner"><span class="setup-icon">✦</span><div><strong>Comece contando o que existe</strong>Compras detalhadas aumentam o saldo; vendas com receita cadastrada descontam quantidades estimadas. Vendas gerais e perdas não registradas podem deixar o saldo incompleto.</div></div><div class="toolbar"><span class="subtle">${state.ingredients.length} ingrediente(s)</span><a class="button secondary small" href="#produtos">Gerenciar ingredientes</a></div><div class="cards-stack">${list||empty('Cadastre um ingrediente','Em Produtos, adicione os itens que você quer acompanhar.')}</div>${changes.length?`<section class="section card"><div class="section-title"><h2>Contagens e perdas</h2></div>${changes.map(a=>{const ing=state.ingredients.find(i=>i.id===a.ingredientId);return `<div class="movement"><div class="movement-info"><strong>${e(ing?.name||'Ingrediente')}</strong><small>${a.kind==='count'?'Contagem':'Perda extra'} · ${e(dateText(a.date))}${a.note?' · '+e(a.note):''}</small></div><div class="movement-value"><strong>${ing?e(qtyText(a.qtyBase,ing.kind)):'—'}</strong></div><button class="icon-button" data-action="edit-stock" data-id="${e(a.id)}" aria-label="Editar registro de estoque">✎</button><button class="icon-button" data-action="delete-stock" data-id="${e(a.id)}" aria-label="Excluir registro de estoque">×</button></div>`}).join('')}</section>`:''}`;
}
function stockDialog(ing,kind,existing=null){const options=ing.kind==='weight'?[['kg','kg'],['g','g']]:ing.kind==='volume'?[['l','L'],['ml','ml']]:[['un','unidades']],{unit:baseUnit,value}=editableQuantity(existing?.qtyBase,ing.kind);openDialog(kind==='count'?'Informar contagem':'Registrar perda extra',`${ing.name} · ${kind==='count'?'Quanto existe neste dia?':'Quanto foi perdido ou descartado?'}`,`<form data-form="stock" data-id="${e(existing?.id||'')}" data-ingredient="${e(ing.id)}" data-kind="${kind}"><div class="field-grid"><label class="field"><span>Quantidade</span><input name="qty" inputmode="decimal" placeholder="Ex.: 2,5" value="${e(value)}" required><small>${kind==='count'?'Pode informar zero.':'Registre apenas perdas extras, além das já consideradas nas receitas.'}</small></label><label class="field"><span>Unidade</span><select name="unit">${options.map(([v,l])=>`<option value="${v}" ${existing&&v===baseUnit?'selected':''}>${l}</option>`).join('')}</select></label></div>${kind==='count'?`<label class="field"><span>Valor total dos itens contados (R$) · opcional</span><input name="totalCost" inputmode="decimal" placeholder="Ex.: 30,00" value="${e(val(existing?.totalCost??null))}"><small>Ajuda a calcular a média das próximas compras. Isto não cria uma despesa.</small></label>`:''}<label class="field"><span>Data</span><input type="date" name="date" value="${e(existing?.date||todayISO())}" required></label><label class="field"><span>Observação · opcional</span><input name="note" maxlength="150" value="${e(existing?.note||'')}"></label><p class="form-error" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Cancelar</button><button type="submit" class="button primary">Salvar</button></div></form>`);}
function stat(label,value,note){return `<article class="card stat-card"><span class="stat-label">${e(label)}</span><strong class="stat-value">${e(value)}</strong><span class="stat-foot">${e(note)}</span></article>`;}
function expenseCategoryCard(bounds){
 const groups=expenseBreakdown(state.entries,bounds.start,bounds.end);
 if(!groups.length)return '';
 return `<section class="section card"><div class="section-title"><h2>Para onde vão as contas?</h2><span class="coming">valores lançados</span></div><p class="subtle">Contas pela data do registro, pagas ou não. Compras de insumos e retiradas aparecem separadamente.</p><div class="distribution">${groups.map(group=>`<button class="distribution-row" data-action="filter-category" data-category="${e(group.key)}"><span>${e(group.label)} · ${group.count} conta(s)</span><strong>${money(group.total)}</strong><span aria-hidden="true">›</span></button>`).join('')}</div></section>`;
}
function comparisonCard(){
 const comparison=compareSales(state.entries,period,anchor,todayISO(),state.dayReviews);
 if(!comparison)return `<section class="section card"><div class="section-title"><h2>Comparação de vendas</h2></div><p class="subtle">Este período ainda não começou.</p></section>`;
 const {now,before,days,percent}=comparison,range=x=>`${dateText(x.start)} a ${dateText(x.end)}`;
 const label=percent===null?(now.observed&&before.observed&&before.total===0?'O período anterior teve vendas confirmadas de R$ 0,00; não é possível calcular uma variação percentual.':'Ainda não há vendas registradas nos dois intervalos para calcular uma comparação.'):percent===0?'As vendas registradas foram iguais.':`As vendas registradas ${percent>0?'aumentaram':'diminuíram'} ${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(Math.abs(percent))}%.`;
 return `<section class="section card"><div class="section-title"><h2>Comparação de vendas</h2><span class="coming">mesma quantidade de dias</span></div><p class="subtle">${e(range(now))}: <strong>${now.count?money(now.total):now.observed?money(0)+' · ausência de vendas confirmada':'sem vendas registradas'}</strong> · ${e(range(before))}: <strong>${before.count?money(before.total):before.observed?money(0)+' · ausência de vendas confirmada':'sem vendas registradas'}</strong>.</p><div class="explain">${e(label)} Comparamos ${days} dia(s) de cada período, considerando somente as vendas lançadas. Nenhum registro pode significar informação incompleta.</div></section>`;
}
function reports(){
 const b=periodBounds(period,anchor),s=summarize(state.entries,b.start,b.end),result=detailedResult(state.entries,b.start,b.end),balance=cashBalanceAt(state.settings,state.entries,b.end),pl=periodLabel(period,anchor);
 const noSalesConfirmed=period==='day'&&dayReviewStatus(state.dayReviews,state.entries,b.start)==='noSales';
 const sales=s.salesCount?money(s.sales):noSalesConfirmed?money(0):'—',received=s.receivedGross?money(s.received):'—',paid=s.paid?money(s.paid):'—',costs=productSalesSummary(state.entries,b.start,b.end);
 const withdrawals=state.entries.filter(x=>x.type==='withdrawal').flatMap(paymentsOf).filter(p=>p.date>=b.start&&p.date<=b.end).reduce((n,p)=>n+p.amount,0);
 const purchases=state.entries.filter(x=>x.type==='purchase'&&x.estimateEligible!==false&&x.date>=b.start&&x.date<=b.end).reduce((n,x)=>n+x.amount,0),rough=purchaseBasedResult(state.entries,b.start,b.end);
 const costText=costs.withCostCount?`Nas ${costs.withCostCount} venda(s) com produto informado, o custo estimado registrado foi ${money(costs.trackedCost)}. Sobra antes de taxas e despesas: ${money(costs.trackedRevenue-costs.trackedCost)}.${costs.complete?'':' Outras vendas não têm custo informado.'}`:'Ainda não há custos por produto registrados nas vendas deste período.';
 return `${pageHead('Seus resumos','Números claros para acompanhar o seu negócio.')}<div class="toolbar"><div class="segmented" role="group" aria-label="Escolha o período">${[['day','Dia'],['week','Semana'],['month','Mês'],['year','Ano']].map(([k,l])=>`<button class="${period===k?'active':''}" data-action="period" data-period="${k}" aria-pressed="${period===k}">${l}</button>`).join('')}</div><div class="period-controls"><button aria-label="Período anterior" data-action="shift" data-shift="-1">‹</button><strong>${e(pl)}</strong><button aria-label="Próximo período" data-action="shift" data-shift="1">›</button><button aria-label="Voltar para o período atual" title="Período atual" data-action="current">•</button></div></div><p class="subtle">De ${e(dateText(b.start))} a ${e(dateText(b.end))} · semana de segunda a domingo</p><div class="stats-grid">${stat('Vendas no período',sales,s.salesCount?'pela data da venda':noSalesConfirmed?'ausência de vendas confirmada':'Nenhuma venda registrada')}${stat('Dinheiro recebido',received,s.unknownFees?'taxas não informadas em parte':'após taxas informadas')}${stat('Dinheiro pago',paid,'inclui compras, retiradas e devoluções')}${stat('A receber destas vendas',money(s.pendingSales),'situação atual dos registros do período')}${stat('A pagar destas contas',money(s.pendingExpenses),'situação atual dos registros do período')}</div><div style="margin-top:12px;display:flex;gap:18px;flex-wrap:wrap">${activeTeam?.role==='viewer'?'':'<button class="text-button" data-action="report-calendar">Ver data no calendário →</button>'}${activeTeam?.role!=='viewer'&&period==='day'&&anchor<=todayISO()?`<button class="text-button" data-action="review-day" data-date="${e(anchor)}">Conferir este dia →</button>`:''}<button class="button secondary small" data-action="open-report">Ver planilha e compartilhar</button></div>${reportVisuals()}<section class="section bottom-grid"><article class="card"><div class="section-title"><h2>Vendas e recebimentos</h2></div><p class="subtle">${s.salesCount?`Você registrou ${money(s.sales)} em vendas neste período.`:noSalesConfirmed?'Você confirmou que não houve vendas neste dia.':'Ainda não há vendas registradas neste período.'} ${s.pendingSales?`${money(s.pendingSales)} dessas vendas ainda estão marcados como a receber.`:''}</p><p class="subtle">${s.receivedGross?`${money(s.received)} foram recebidos neste período, inclusive por vendas feitas em outras datas.`:'Nenhum recebimento registrado neste período.'}</p>${s.refunds?`<p class="subtle">Devoluções registradas neste período: <strong>${money(s.refunds)}</strong>, incluídas no dinheiro pago.</p>`:''}<p class="inline-note">Vendas canceladas saem do total da data da venda, mesmo quando canceladas depois. Recebimentos e devoluções ficam nas datas em que aconteceram.</p><div class="explain">Vender e receber podem acontecer em dias diferentes. Por isso, esses valores nem sempre são iguais.</div></article><article class="card"><div class="section-title"><h2>O que sobra nas vendas?</h2><span class="coming">estimativa parcial</span></div><p class="subtle">${costText}</p>${purchases?`<p class="subtle">Compras de insumos registradas: <strong>${money(purchases)}</strong>. ${s.salesCount?`Vendas menos essas compras: <strong>${money(s.sales-purchases)}</strong>.`: 'Registre vendas para comparar.'}</p><p class="inline-note">Essa diferença é apenas uma comparação: parte das compras pode estar em estoque e há outras despesas e taxas a considerar.</p>`:''}<div class="explain warning">Esse valor ainda não inclui todas as taxas, despesas fixas ou impostos. Não é o lucro do período.</div></article></section>${rough?`<section class="section card"><div class="section-title"><h2>Estimativa pelas compras</h2><span class="coming">muito aproximada</span></div><p class="subtle">Vendas ${money(rough.revenue)} − compras de insumos ${money(rough.purchased)} − contas registradas ${money(rough.operating)} = <strong>${money(rough.value)}</strong>.</p><div class="explain warning">Esta é uma comparação dos lançamentos, não o lucro confirmado: parte da compra pode estar em estoque, e contas, taxas ou impostos podem estar faltando. Contas mensais aparecem integralmente na data em que foram lançadas. ${rough.expenseCount?'':'Nenhuma conta foi registrada neste período.'}</div></section>`:''}${result?`<section class="section card"><div class="section-title"><h2>Resultado pelos produtos vendidos</h2><span class="coming">estimativa</span></div>${result.value===null?`<p class="subtle">Falta o custo de ${result.missingCosts} venda(s); revise as receitas para estimar este resultado.</p>`:`<p class="subtle">Vendas ${money(result.revenue)} − custos dos produtos ${money(result.costs)} − despesas lançadas ${money(result.expenses)} − taxas informadas ${money(result.fees)} = <strong>${money(result.value)}</strong>.</p><div class="explain warning">Estimativa apenas com o que foi informado. ${result.unknownFees?'Há taxas desconhecidas ou recebimentos pendentes. ':''}${result.expenseCount?'':'Nenhuma despesa foi lançada no período. '}Impostos ou outras contas podem faltar. As contas aparecem na data do lançamento, sem rateio automático entre dias.</div>`}</section>`:''}${expenseCategoryCard(b)}${comparisonCard()}<section class="section card"><div class="section-title"><h2>Sobre estes números</h2></div>${withdrawals?`<p class="subtle">Retiradas pessoais pagas no período: <strong>${money(withdrawals)}</strong>. Elas são saídas do caixa, não contas do negócio.</p>`:''}${balance?`<p class="subtle">Saldo calculado até ${e(dateText(b.end))}: <strong>${money(balance.value)}</strong>, a partir do saldo informado em ${e(dateText(balance.start))}.${balance.unknownFees?' Há taxas não informadas.':''} Este valor depende dos lançamentos e não consulta bancos.</p>`:'<p class="subtle">Informe um saldo inicial para acompanhar o caixa calculado.</p>'}<button class="text-button" data-action="cash">${state.settings.openingDate?'Ajustar saldo inicial':'Informar saldo inicial'} →</button><p class="subtle">${(s.receivedGross||s.paid)?`Diferença entre recebimentos e pagamentos no período: ${money(s.received-s.paid)}. Não inclui saldo inicial e não é lucro. `:''}Compras e contas aparecem nos pagamentos quando marcadas como pagas. Valores a receber mostrados aqui representam a situação atual das vendas registradas no período. Sem dados não significa que o negócio não vendeu.</p></section>`;
}
function orderStatusText(order){return order.status==='cancelled'?'Cancelada':order.status==='done'?'Entregue':order.deliveryDate<todayISO()?'Entrega atrasada':'A entregar';}
function orderQuantityText(order){const sale=state.entries.find(x=>x.id===order.saleId),qty=order.productQty??sale?.productQty,measure=order.productMeasure??sale?.productMeasure;if(!Number.isFinite(qty))return '';const shown=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}).format(qty);return measure==='weight'?`${shown} kg`:`${shown} ${qty===1?'unidade':'unidades'}`;}
function orderCard(order){
 const sale=state.entries.find(x=>x.id===order.saleId),status=orderStatusText(order),quantity=orderQuantityText(order);
 const when=`${dateText(order.deliveryDate)}${order.time?' às '+order.time:''}`;
 return `<article class="card order-card"><div class="section-title"><div><h2>${e(order.description)}</h2><p class="subtle">${e(when)}${order.customer?' · '+e(order.customer):''}</p></div><span class="tag">${e(status)}</span></div>${quantity?`<p class="subtle"><strong>Quantidade:</strong> ${e(quantity)}</p>`:''}${order.completedDate?`<p class="subtle">Entrega realizada em ${e(dateText(order.completedDate))}.</p>`:''}${order.notes?`<p class="subtle">${e(order.notes)}</p>`:''}<div class="explain">${sale?`Venda vinculada: <strong>${money(saleRevenue(sale))}</strong>${hasAdjustment(sale)?` (original ${money(sale.amount)})`: '' } · recebido: <strong>${money(totalPaid(sale))}</strong> · falta receber: <strong>${money(remaining(sale))}</strong>.${isCancelled(sale)?`<br>Venda cancelada. Já devolvido: ${money(totalRefunded(sale))}; recebido ainda não devolvido: ${money(totalPaid(sale)-totalRefunded(sale))}.`:order.status==='cancelled'?'<br>Este pedido foi cancelado em uma versão anterior, mas a venda continua ativa. Confira se deve cancelá-la; revise também o estoque.':''}`:`${order.total?`Valor previsto: <strong>${money(order.total)}</strong>. `:''}Ainda não há venda vinculada; esta encomenda não entrou nos resumos financeiros.`}</div><div class="inline-actions">${order.status==='open'?`<button class="button secondary small" data-action="complete-order" data-id="${e(order.id)}">Marcar entregue</button>`:''}${!sale&&order.status!=='cancelled'?`<button class="button primary small" data-action="order-sale" data-id="${e(order.id)}">Registrar venda ou sinal</button>`:''}${sale?`<button class="button secondary small" data-action="manage-payments" data-id="${e(sale.id)}">${hasAdjustment(sale)?'Ver acerto':'Recebimentos'}</button>`:''}${sale&&order.status==='cancelled'&&!isCancelled(sale)?`<button class="button secondary small" data-action="cancel-sale" data-id="${e(sale.id)}">Revisar cancelamento da venda</button>`:''}<button class="text-button" data-action="edit-order" data-id="${e(order.id)}">Ver / editar</button></div><details class="order-more"><summary>Mais opções</summary><div class="inline-actions">${sale?`<button class="text-button" data-action="edit-entry" data-id="${e(sale.id)}">Abrir venda</button>`:''}${order.status!=='open'&&!isCancelled(sale||{})?`<button class="text-button" data-action="reopen-order" data-id="${e(order.id)}">Reabrir encomenda</button>`:''}${order.status!=='cancelled'?`<button class="text-button" data-action="cancel-order" data-id="${e(order.id)}">Cancelar encomenda</button>`:''}${!sale?`<button class="text-button" data-action="delete-order" data-id="${e(order.id)}">Excluir encomenda</button>`:''}</div></details></article>`;
}
function ordersPage(){
 const all=state.orders||[],counts={open:all.filter(x=>x.status==='open').length,done:all.filter(x=>x.status==='done').length,cancelled:all.filter(x=>x.status==='cancelled').length};
 const items=all.filter(x=>x.status===orderFilter).sort((a,b)=>(orderFilter==='open'?a.deliveryDate.localeCompare(b.deliveryDate):b.deliveryDate.localeCompare(a.deliveryDate))||(a.time||'').localeCompare(b.time||''));
 return `${pageHead('Encomendas','Acompanhe pedidos, entregas e sinais com calma.')}<div class="toolbar"><div class="segmented" role="group" aria-label="Situação das encomendas">${[['open','A entregar'],['done','Entregues'],['cancelled','Canceladas']].map(([id,label])=>`<button class="${orderFilter===id?'active':''}" data-action="orders-filter" data-status="${id}" aria-pressed="${orderFilter===id}">${label} · ${counts[id]}</button>`).join('')}</div><button class="button primary small" data-action="new-order">+ Encomenda</button></div><div class="info-banner"><span class="setup-icon">✦</span><div><strong>Pedido, venda e sinal são etapas diferentes</strong>Agendar não altera as vendas. Ao registrar a venda, você pode informar um sinal. Se houver receita, o consumo estimado é lançado quando marcar a entrega.</div></div><div class="cards-stack">${items.length?items.map(orderCard).join(''):empty(orderFilter==='open'?'Nenhuma encomenda para entregar':'Nenhuma encomenda nesta situação',orderFilter==='open'?'Você pode cadastrar um pedido quando precisar.':'Altere o filtro para ver outras encomendas.')}</div>`;
}
function orderHomeCard(){
 const list=(state.orders||[]).filter(o=>o.status==='open').sort((a,b)=>a.deliveryDate.localeCompare(b.deliveryDate)||(a.time||'').localeCompare(b.time||'')).slice(0,3);
 return `<section class="section card"><div class="section-title"><h2>Encomendas</h2><a href="#encomendas">Ver todas →</a></div>${list.length?`<div class="movement-list">${list.map(o=>`<div class="movement"><span class="quick-icon purchase">${icon('schedule')}</span><div class="movement-info"><strong>${e(o.description)}</strong><small>${e(dateText(o.deliveryDate))}${o.time?' · '+e(o.time):''}${orderQuantityText(o)?' · '+e(orderQuantityText(o)):''}${o.customer?' · '+e(o.customer):''}${o.deliveryDate<todayISO()?' · entrega atrasada':''}</small></div><button class="small-button" data-action="edit-order" data-id="${e(o.id)}">Abrir</button></div>`).join('')}</div>`:'<p class="subtle">Organize aqui pedidos e datas de entrega.</p>'}<button class="text-button" data-action="new-order">+ Registrar encomenda</button></section>`;
}
function orderDialog(order=null,date=todayISO()){
 const linked=!!order?.saleId,product=state.products.find(x=>x.id===order?.productId),amount=order?.total==null?'':val(order.total);
 openDialog(order?'Editar encomenda':'Nova encomenda','Preencha só o que já souber. A venda pode ser registrada depois.',`<form data-form="order" data-id="${e(order?.id||'')}"><label class="field"><span>O que foi encomendado?</span><input name="description" maxlength="150" placeholder="Ex.: Bolo de chocolate" value="${e(order?.description||'')}" required></label><label class="field"><span>Cliente · opcional</span><input name="customer" maxlength="100" placeholder="Ex.: Ana" value="${e(order?.customer||'')}"></label><div class="field-grid"><label class="field"><span>Data da entrega</span><input name="deliveryDate" type="date" value="${e(order?.deliveryDate||date)}" required></label><label class="field"><span>Horário · opcional</span><input name="time" type="time" value="${e(order?.time||'')}"></label></div><label class="field"><span>Valor combinado (R$) · opcional</span><input name="total" inputmode="decimal" placeholder="Ex.: 120,00" value="${e(amount)}" data-user-edited="${order?.total!=null?'true':''}" ${linked?'disabled':''}><small>${linked?'Para alterar o valor já registrado, abra a venda vinculada.':'Pode deixar vazio se ainda estiver combinando o preço.'}</small></label>${state.products.length?`<details class="receipt-lines-section" ${order?.productId?'open':''}><summary>Vincular produto · opcional</summary><p class="inline-note">Ajuda a calcular o custo e o consumo de ingredientes ao registrar a venda.</p><label class="field"><span>Produto</span><select name="orderProduct" ${linked?'disabled':''}><option value="">Não vincular agora</option>${state.products.map(p=>`<option value="${e(p.id)}" ${p.id===order?.productId?'selected':''}>${e(p.name)} · ${money(p.price)}/${p.saleMeasure==='weight'?'kg':'un.'}</option>`).join('')}</select></label><label class="field"><span data-order-quantity-label>${product?.saleMeasure==='weight'?'Quantidade em kg':'Quantidade de unidades'}</span><input name="orderQty" inputmode="decimal" value="${e(String(order?.productQty??1).replace('.',','))}" ${linked?'disabled':''}><small data-order-quantity-hint ${product?.saleMeasure==='weight'?'':'hidden'}>Ex.: 0,350 kg equivale a 350 g.</small></label></details>`:''}<label class="field"><span>Observações · opcional</span><textarea name="notes" maxlength="500" rows="2" placeholder="Ex.: sem cobertura">${e(order?.notes||'')}</textarea></label>${linked?'<p class="inline-note">Mudanças no pedido não alteram automaticamente o valor ou os produtos da venda vinculada.</p>':''}<p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar encomenda</button></div></form>`);
}
function updateOrderProduct(form){
 const product=state.products.find(p=>p.id===form.elements.orderProduct?.value),label=form.querySelector('[data-order-quantity-label]'),hint=form.querySelector('[data-order-quantity-hint]');
 if(!label||!hint)return;const weight=product?.saleMeasure==='weight';label.textContent=weight?'Quantidade em kg':'Quantidade de unidades';hint.hidden=!weight;
 if(!product)return;const input=form.elements.description;if(input.dataset.userEdited!=='true'&&(!input.value.trim()||input.value===input.dataset.autoValue)){input.value=product.name;input.dataset.autoValue=product.name;}
 const quantity=parseSaleQuantity(form.elements.orderQty.value,product.saleMeasure||'unit'),total=quantity===null?null:saleAmount([{price:product.price,quantity,measure:product.saleMeasure||'unit'}]);
 if(total!==null&&form.elements.total.dataset.userEdited!=='true')form.elements.total.value=val(total);
}
function orderSaleDialog(order){
 openDialog('Registrar venda da encomenda','O valor combinado entrará em Vendas na data informada.',`<form data-form="order-sale" data-id="${e(order.id)}"><div class="explain">${e(order.description)}${order.customer?' · '+e(order.customer):''}<br>${order.status==='done'?'A entrega já foi marcada; o estoque será atualizado na data informada para ela.':'O estoque com receita será atualizado quando a entrega for marcada.'}</div><label class="field"><span>Valor total da venda (R$)</span><input name="amount" inputmode="decimal" value="${e(val(order.total))}" placeholder="Ex.: 120,00" required></label><label class="field"><span>Data da venda</span><input name="date" type="date" value="${todayISO()}" required><small>A venda inteira aparece nos resumos nessa data.</small></label><label class="field"><span>Sinal já recebido (R$) · opcional</span><input name="deposit" inputmode="decimal" placeholder="Ex.: 40,00"><small>Se recebeu apenas uma parte, informe aqui. O restante fica a receber.</small></label><label class="field"><span>Data em que recebeu o sinal</span><input name="depositDate" type="date" value="${todayISO()}"><small>Preencha apenas se houve sinal; a data não pode ser futura.</small></label><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Registrar venda</button></div></form>`);
}
function orderCompleteDialog(order){openDialog('Marcar encomenda entregue','Informe quando a entrega aconteceu.',`<form data-form="order-delivered" data-id="${e(order.id)}"><div class="explain">${e(order.description)}${order.saleId?' · O consumo estimado de ingredientes será lançado na data da entrega.':' · Marcar a entrega não cria uma venda automaticamente.'}</div><label class="field"><span>Data da entrega realizada</span><input name="completedDate" type="date" value="${todayISO()}" required><small>Se informar uma data passada, confira as contagens e os custos desse período.</small></label><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Voltar</button><button class="button primary" type="submit">Confirmar entrega</button></div></form>`);}

function calendarView(){
 const days=calendarGrid(calendarDate),items=calendarEvents(state.entries,calendarDate),orderItems=ordersOnDate(state.orders,calendarDate),dateTitle=dateText(calendarDate,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const reviewStatus=dayReviewStatus(state.dayReviews,state.entries,calendarDate);
 const forecast=cashForecast(state.settings,state.entries,calendarDate,todayISO()),hasSchedule=Array.isArray(state.settings.openWeekdays)&&state.settings.openWeekdays.length>0,overrides=state.settings.workingOverrides||{},overridden=Object.hasOwn(overrides,calendarDate),isOpen=hasSchedule&&(overridden?overrides[calendarDate]:state.settings.openWeekdays.includes(parseDate(calendarDate).getDay()));
 const dayItems=items.length?items.map(({entry:x,kind,payment,refund,reduction})=>{let tag=kind==='cancelamento'?'Ajuste da venda':kind==='devolucao'?'Devolução ao cliente':kind==='previsao'?(x.type==='sale'?'Previsto para receber':'Vencimento'):kind==='liquidacao'?(x.type==='sale'?'Recebimento':'Pagamento'):types[x.type].title;return `<div class="movement"><span class="quick-icon ${x.type==='withdrawal'?'expense':x.type}">${icon(types[x.type].icon)}</span><div class="movement-info"><strong>${e(x.description)}</strong><small>${e(tag)} · ${kind==='liquidacao'||kind==='devolucao'?'Concluído':isCancelled(x)?'Cancelada':paymentStatus(x)==='complete'?'Concluído':paymentStatus(x)==='partial'?'Parcial':'Pendente'}</small></div><div class="movement-value"><strong>${money(kind==='cancelamento'?reduction.amount:kind==='devolucao'?refund.amount:kind==='liquidacao'?payment.amount:kind==='previsao'?remaining(x):saleRevenue(x))}</strong></div><button class="icon-button" data-action="edit-entry" data-id="${e(x.id)}" aria-label="Abrir ${e(x.description)}">›</button></div>`;}).join(''):(orderItems.length?'':empty('Nenhum movimento neste dia','Toque em uma ação abaixo para adicionar um registro.'));
 return `${pageHead('Calendário','Acompanhe encomendas, vendas, compras e contas por data.')}<div class="calendar-layout"><section class="card"><div class="toolbar"><div class="period-controls"><button aria-label="Mês anterior" data-action="cal-shift" data-shift="-1">‹</button><strong style="text-transform:capitalize">${e(periodLabel('month',calendarDate))}</strong><button aria-label="Próximo mês" data-action="cal-shift" data-shift="1">›</button></div><button class="button secondary small" data-action="cal-today">Hoje</button></div><div class="calendar-weekdays" aria-hidden="true">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>`<span>${x}</span>`).join('')}</div><div class="calendar-grid">${days.map(d=>{const events=calendarEvents(state.entries,d.date),dayOrders=ordersOnDate(state.orders,d.date),hasPending=events.some(x=>x.kind==='previsao'||(remaining(x.entry)>0&&x.entry.dueDate===d.date));return `<button class="calendar-day ${d.inMonth?'':'outside'} ${d.date===calendarDate?'selected':''} ${d.date===todayISO()?'today':''}" data-action="cal-day" data-date="${d.date}" aria-pressed="${d.date===calendarDate}" ${d.date===todayISO()?'aria-current="date"':''} aria-label="${e(dateText(d.date,{day:'numeric',month:'long',year:'numeric'}))}. ${events.length} movimento(s). ${dayOrders.length} encomenda(s).${hasPending?' Tem pendência de caixa.':''}"><span>${parseDate(d.date).getDate()}</span><span class="calendar-dots" aria-hidden="true">${events.length?'<i class="cal-marker movement-marker"></i>':''}${hasPending?'<i class="cal-marker pending-marker"></i>':''}${dayOrders.length?'<i class="cal-marker order-marker"></i>':''}</span></button>`}).join('')}</div><ul class="calendar-legend" aria-label="Legenda do calendário"><li><i class="cal-marker movement-marker" aria-hidden="true"></i> Movimentos</li><li><i class="cal-marker pending-marker" aria-hidden="true"></i> Pendências</li><li><i class="cal-marker order-marker" aria-hidden="true"></i> Encomendas</li></ul>
   <button class="button secondary small calendar-day-link" data-action="cal-detail">Ver detalhes de ${e(dateText(calendarDate,{day:'numeric',month:'short'}))}</button></section><aside class="card calendar-detail" id="calendar-detail" tabindex="-1"><div class="section-title"><h2>${e(dateTitle)}</h2></div>${hasSchedule?`<div class="explain"><strong>Funcionamento: ${isOpen?'aberto':'fechado'}</strong>${overridden?' · exceção para esta data':' · conforme sua semana'}<br><button class="text-button" data-action="toggle-workday">Marcar como ${isOpen?'fechado':'aberto'}</button>${overridden?'<button class="text-button" data-action="reset-workday">Voltar ao padrão semanal</button>':''}</div>`:`<div class="explain">Para calcular a meta pelos dias abertos, <button class="text-button" data-action="goals">configure sua semana</button>.</div>`}${forecast?`<div class="explain"><strong>Previsão de caixa até este dia: ${money(forecast.value)}</strong><br>Inclui ${forecast.pendingCount} pendência(s) com vencimento conhecido e pagamentos registrados. Pode faltar alguma conta${forecast.unknownFees?' ou taxa':''}.</div>`:''}${reviewStatus==='noSales'?'<p class="inline-note">Dia conferido: ausência de vendas confirmada.</p>':reviewStatus==='reviewed'?'<p class="inline-note">Dia marcado como conferido.</p>':reviewStatus==='changed'?'<p class="inline-note">Os registros mudaram após a conferência; confira novamente.</p>':''}<div class="movement-list">${orderItems.map(o=>`<div class="movement"><span class="quick-icon purchase">${icon('calendar')}</span><div class="movement-info"><strong>${e(o.description)}</strong><small>Encomenda · ${e(orderStatusText(o))}${o.time?' · '+e(o.time):''}${orderQuantityText(o)?' · '+e(orderQuantityText(o)):''}${o.customer?' · '+e(o.customer):''}</small></div><button class="icon-button" data-action="edit-order" data-id="${e(o.id)}" aria-label="Abrir encomenda ${e(o.description)}">›</button></div>`).join('')}${dayItems}</div><button class="text-button" data-action="new-order" data-date="${calendarDate}">+ Encomenda neste dia</button> <a href="#encomendas">Ver encomendas →</a><br><button class="text-button" data-action="cal-summary">Ver resumo deste dia →</button>${calendarDate<=todayISO()?` <button class="text-button" data-action="review-day" data-date="${calendarDate}">Conferir este dia →</button>`:''}${quickButtons(calendarDate)}</aside></div>`;
}
function settings(){const s=state.settings;return `${pageHead('Mais opções','Ajuste seu espaço e cuide dos seus dados.')}<div class="settings-grid"><article class="card settings-item"><h3>Produtos e receitas</h3><p>Cadastre ingredientes, preços e receitas para entender os custos.</p><a class="button secondary small" href="#produtos">Abrir produtos</a> <a class="button secondary small" href="#estoque">Ver estoque</a></article><article class="card settings-item"><h3>Encomendas</h3><p>Acompanhe pedidos, entregas e sinais.</p><a class="button secondary small" href="#encomendas">Abrir encomendas</a></article><article class="card settings-item"><h3>Meu negócio</h3><p>Nome: <strong>${e(s.name)}</strong><br>Modo atual: <strong>${s.mode==='simple'?'simplificado':'detalhado'}</strong></p><button class="button secondary small" data-action="settings">Editar informações</button></article><article class="card settings-item"><h3>Minhas metas</h3><p>Informe os custos e os dias de trabalho para receber uma estimativa de vendas.</p><button class="button secondary small" data-action="goals">Configurar metas</button></article><article class="card settings-item"><h3>Aparência</h3><p>Deixe os textos e contornos mais fortes para facilitar a leitura.</p>
 <label class="field palette-field"><span>Paleta de cores</span><select data-palette-select aria-describedby="palette-note">
  <option value="original" ${displayPrefs.palette==='original'?'selected':''}>Original</option>
  <option value="musgo" ${displayPrefs.palette==='musgo'?'selected':''}>Musgo e terracota</option>
 </select></label>
 <button type="button" class="button secondary" data-action="set-contrast" aria-pressed="${displayPrefs.contrast}">Contraste reforçado</button>
 <p class="preference-detail" id="palette-note">A paleta, o contraste e o formato dos resumos ficam neste navegador. A paleta não altera seus registros.</p></article><article class="card settings-item"><h3>Saldo do caixa</h3><p>${s.openingDate?`Saldo inicial: <strong>${money(s.openingBalance)}</strong> em ${e(dateText(s.openingDate))}, antes dos movimentos do dia.`:'Informe o saldo no começo de um dia para acompanhar entradas e saídas.'}</p><button class="button secondary small" data-action="cash">${s.openingDate?'Ajustar saldo inicial':'Informar saldo inicial'}</button></article>${securitySettings()}<article class="card settings-item"><h3>Como usar</h3><p>Veja um caminho simples para começar e entenda seus números.</p><button class="button secondary small" data-action="help">Abrir guia rápido</button>${runningInAndroid?'':'<a class="button secondary small" href="./conheca#compartilhar">Indicar o app</a>'}</article>${runningInAndroid?'':`<article class="card settings-item"><h3>Planos</h3><p>Conheça o aplicativo e as opções de atendimento.</p><a class="button secondary small" href="#planos">Ver planos</a> <a class="button secondary small" href="#equipe">Equipe</a> <a class="text-button" href="#privacidade">Privacidade e suporte</a></article>`}<article class="card settings-item"><h3>Usar sem internet</h3><p data-offline-status></p><p>${runningInAndroid?'O aplicativo está instalado.':'Adicione o Cozinha em Dia à tela inicial do celular.'}</p>${runningInAndroid?'':`<button type="button" class="button secondary small" data-action="install-app">${icon('phone')} Instalar app</button>`}${runningInAndroid?'<p>O leitor de fotos faz parte deste aplicativo.</p>':'<p>A leitura de fotos usa um pacote de cerca de 14 MB. Prepare-o enquanto estiver conectado.</p>'}<button type="button" class="button secondary small" data-action="prepare-ocr">Preparar leitura de fotos</button><p class="inline-note" role="status" data-offline-ocr></p></article></div>`;}
function securitySettings(){
 return `<article class="card settings-item security-card">
  <div class="security-heading"><span class="quick-icon sale">${icon('shield')}</span><div><h3>Segurança e backups</h3>
   <p>Guarde uma cópia antes de trocar de aparelho ou de endereço.</p></div></div>
  <div class="security-actions">
   <button class="button primary" type="button" data-action="backup-protected">Backup com senha</button>
   <button class="button secondary" type="button" data-action="choose-restore">Restaurar backup</button>
   <input type="file" id="restore-file" accept=".json,.ced,application/json,application/octet-stream" hidden>
  </div>
  <details class="security-more"><summary>Opções e privacidade</summary>
   <p>Uma cópia sem senha abre em qualquer leitor de arquivos compatível. Guarde-a em um local privado.</p>
   <button class="text-button" type="button" data-action="backup">Baixar cópia sem senha</button>
   ${showAddressHelp?'<button class="text-button" type="button" data-action="address-help">Recuperar dados do endereço anterior</button>':''}
   ${runningInAndroid?'':'<a class="text-button" href="#privacidade">Como seus dados são usados</a>'}
  </details>
 </article>`;
}

function addressHelpDialog(){
 openDialog('Recuperar dados do endereço anterior','Use o mesmo aparelho e navegador em que fez os lançamentos.',`
  <ol class="address-steps">
   <li><a href="${previousWebOrigin}/?recuperar-dados=1#mais" target="_blank" rel="noopener noreferrer">Abrir o endereço anterior</a>. Procure <strong>Mais → Segurança e backups</strong> e baixe uma cópia com senha.</li>
   <li>Volte a esta tela e restaure o arquivo que baixou.</li>
  </ol>
  <details class="security-more"><summary>O link voltou para este endereço?</summary><p class="subtle">Se o uso offline já estava pronto, desligue a conexão, reabra o endereço antigo no navegador e faça o backup. Ligue a conexão de novo para voltar aqui.</p></details>
  <div class="dialog-actions">
   <button type="button" class="button secondary" data-action="close-dialog">Fechar</button>
   <button type="button" class="button primary" data-action="address-restore">Restaurar meu backup</button>
  </div>`);
}

function installDialog(){
  openDialog('Instalar Cozinha em Dia','Depois do primeiro acesso, o controle diário também funciona sem internet.',`
    <div class="guide">
      <p><strong>Android</strong> · No Chrome, abra o menu ⋮ e procure “Instalar aplicativo” ou “Adicionar à tela inicial”.</p>
      <p><strong>iPhone</strong> · No Safari, toque em Compartilhar, escolha “Adicionar à Tela de Início” e confirme.</p>
      <p><strong>App Android em construção.</strong> Por enquanto, instale a versão web pelo navegador.</p>
      <p data-offline-status></p>
    </div>`);
  updateConnection();
}

let proPass=null;
function plansView(){
  const active=proPass&&proPass.until>Date.now();
 const payment=cloud.payments;
 const offer=payment?.offer??proOffer(proConfig);
 const canBuy=payment?.canBuy&&offer;
 const canRecover=payment?.canRecover&&cloud.signedIn;
  return `${pageHead('Planos','Escolha como usar o Cozinha em Dia.')}
    <div class="plan-grid">
      <section class="card plan-card">
        <span class="quick-icon sale">${icon('home')}</span>
        <h2>Cozinha em Dia</h2>
        <p class="plan-price">Grátis</p>
        <ul><li>Metas de vendas e controle de caixa</li><li>Receitas, ingredientes e estoque</li><li>Calendário, resumos e uso sem internet</li></ul>
        <a class="button primary" href="#inicio">Usar o aplicativo</a>
      </section>
      <section class="card plan-card">
        <span class="quick-icon expense">${icon('reports')}</span>
        <h2>Cozinha em Dia Pro</h2>
        ${active?`<p class="explain">Acesso ativo até ${e(new Date(proPass.until).toLocaleDateString('pt-BR'))}.</p>`:
          canBuy?`<p class="plan-price">${money(offer.amount)} <small>por 30 dias</small></p><p>Pagamento por 30 dias. Renovação manual.</p>${offer.promotion?`<p class="inline-note">Preço de lançamento até ${e(dateText(shiftPeriod('day',offer.end,-1)))}.</p>`:''}`:
          `<p class="inline-note">${payment?.started?'A compra está temporariamente indisponível.':'Pro em construção. As compras ainda estão fechadas.'}</p>`}
        <ul><li>Comparação do preço no balcão e no delivery</li><li>Cálculo da sobra com taxas por canal</li><li>Exportação da simulação em planilha CSV</li></ul>
        <div class="inline-actions">
          ${active&&state.settings.name&&activeTeam?.role!=='viewer'?'<button class="button primary" data-action="menu-watch">Acompanhar margens</button><button class="button secondary" data-action="pro-prices">Comparar preços</button>':''}
          <button class="button secondary" data-action="pro-example">Ver um exemplo</button>
          ${!active&&canBuy&&cloud.signedIn?`<button class="button primary" data-action="pro-checkout" data-amount="${offer.amount}">Comprar 30 dias</button>`:''}
        </div>
        ${!active&&(canBuy||payment?.canRecover)&&!cloud.signedIn?`<p><a class="button secondary" target="_top" href="${e(signInHref('#planos'))}">Entrar para comprar ou recuperar</a></p>`:''}
        ${canBuy&&payment?.test?'<p class="inline-note">Ambiente de teste do Mercado Pago.</p>':''}
        ${!active&&canRecover?'<button class="button secondary" data-action="pro-recover">Recuperar compra</button>':''}
        ${!active&&canRecover?`<form class="pro-confirm" data-form="pro-confirm">
          <label class="field"><span>Número do pagamento no Mercado Pago</span><input name="paymentId" inputmode="numeric" pattern="[0-9]{6,24}" maxlength="24" value="${e(pendingPaymentId())}" required></label>
          <p class="form-error" hidden></p>
          <button type="submit" class="button secondary">Confirmar pagamento</button>
        </form>`:''}
        <p class="form-error" data-pro-checkout-error hidden></p><p><a class="text-button" href="#privacidade">Privacidade e suporte</a></p>
      </section>
    </div>`;
}

function proPricingDialog(example=false){
  const products=state.products;
  if (!example&&!products.length) {
    openDialog('Comparar preços','Cadastre um produto com preço e custo para começar.',`<div class="dialog-actions"><a href="#produtos" class="button primary" data-action="close-dialog">Abrir produtos</a></div>`);
    return;
  }
  const picker=example?'<p class="explain">Exemplo · hambúrguer de R$ 25,00 com custo de R$ 10,00.</p>':
    `<label class="field"><span>Produto</span><select name="product">${products.map(x=>`<option value="${e(x.id)}">${e(x.name)}</option>`).join('')}</select></label>`;
  openDialog(example?'Balcão e delivery · exemplo':'Comparar preços por canal',
    'Veja quanto sobra de cada venda depois do custo e das taxas.',`
    <form data-form="pro-pricing" data-example="${example}">
      ${picker}<div class="field-grid">
        <label class="field"><span>Taxa no balcão (%)</span><input name="direct" inputmode="decimal" value="3" required></label>
        <label class="field"><span>Taxa no delivery (%)</span><input name="delivery" inputmode="decimal" value="20" required></label>
      </div>
      <label class="field"><span>Sobra desejada (%)</span><input name="target" inputmode="decimal" value="30" required></label>
      <div data-pro-price-result aria-live="polite"></div>
      <p class="inline-note">A sobra é calculada antes das despesas fixas, da retirada e de outras taxas.</p>
      <p class="form-error" hidden></p>
      <div class="dialog-actions">
        <button type="button" class="button secondary" data-action="close-dialog">Fechar</button>
        ${example?'':'<button type="submit" class="button primary">Exportar comparação CSV</button>'}
      </div>
    </form>`);
  updateProPricing($('#dialog form'));
}

function updateProPricing(form){
  const example=form.dataset.example==='true';
  const product=example?{id:'exemplo',name:'Hambúrguer',price:2500}:state.products.find(x=>x.id===form.elements.product.value);
  const result=form.querySelector('[data-pro-price-result]');
  const price=product?.price;
  const cost=example?1000:product?recipeCost(product,state.ingredients,state.entries,todayISO(),state.inventoryAdjustments).amount:null;
  const button=form.querySelector('[type=submit]');
  const target=parseDecimal(form.elements.target.value);
  const channels=[['Balcão',form.elements.direct.value],['Delivery',form.elements.delivery.value]];
  const output=channels.map(([channel,raw])=>({channel,...simulatePrice(cost,price,parseDecimal(raw),target)}));
  if (!price||cost===null||output.some(x=>x.error)){
    if(button)button.disabled=true;
    result.textContent=cost===null?'Informe o custo do produto em Produtos.':output.find(x=>x.error)?.error||'Confira o preço do produto.';
    return null;
  }
  if(button)button.disabled=false;
  result.innerHTML=`<p>Preço atual <strong>${money(price)}</strong> · custo <strong>${money(cost)}</strong></p>
    <table class="channel-table"><thead><tr><th scope="col">Canal</th><th scope="col">Sobra atual</th><th scope="col">Preço sugerido</th></tr></thead><tbody>
    ${output.map(item=>`<tr><th scope="row">${item.channel}</th><td>${money(item.currentRemaining)}</td><td>${money(item.suggested)}</td></tr>`).join('')}
    </tbody></table>`;
  return {product,price,cost,output};
}

const menuRatePercent=value=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(value/100);

function menuDialog(){
  const watch=state.settings.menuWatch, rates=watch?.rates??defaultMenuRates;
  const fields=[...menuChannels.map(([id,label])=>[id,'Taxa · '+label]),['target','Sobra desejada']];
  openDialog('Margens do cardápio','As taxas que você informa ficam salvas neste negócio.',`
    <form data-form="menu-watch"><div class="field-grid">
      ${fields.map(([id,label])=>`<label class="field"><span>${label} (%)</span><input name="${id}" value="${menuRatePercent(rates[id])}" inputmode="decimal" required></label>`).join('')}
    </div><p class="form-error" hidden></p>
    <div class="inline-actions"><button class="button primary" type="submit">Salvar taxas</button>
    <button class="button secondary" type="submit" value="reference">Salvar taxas e guardar margens de hoje</button></div></form>
    <p class="inline-note">A sobra de cada venda já desconta ingredientes e taxa do canal. As despesas fixas entram nos resumos do negócio.</p>
    ${menuRows(rates,watch?.references?.length??0)}`);
  $('#dialog').classList.add('wide-report');
}

function menuRows(rates,referenceCount){
  const rows=analyzeMenu(state,rates,todayISO());
  const affected=rows.filter(row=>row.fallen||row.below).length;
  if(!rows.length)return '<p class="explain">Cadastre produtos e seus custos em Produtos para ver as margens aqui.</p>';
  return `<p class="explain">${affected?affected+' produto(s) com sobra abaixo da meta ou da referência.':rows.some(row=>row.cost!==null)?'As margens calculadas estão dentro da meta.':'Informe os custos para acompanhar as margens.'}
    ${referenceCount?' A comparação usa as margens que você guardou.':' Guarde as margens de hoje para comparar quando os custos ou as taxas mudarem.'}</p>
    <div class="menu-cards">${rows.sort((a,b)=>Number(b.fallen||b.below)-Number(a.fallen||a.below)||a.product.name.localeCompare(b.product.name,'pt-BR')).map(row=>`
    <details class="menu-product"><summary><strong>${e(row.product.name)}</strong><span>${row.cost===null?'Falta informar o custo':row.fallen?'Sobra caiu':row.below?'Abaixo da meta':'Dentro da meta'}</span></summary>
    ${row.cost===null?'<p class="subtle">Informe um custo ou complete os ingredientes para calcular.</p>':`
      <p>Custo atual <strong>${money(row.cost)}</strong>${row.reference&&row.reference.cost!==row.cost?` · custo guardado ${money(row.reference.cost)}`:''}</p>
      <div class="report-scroll" tabindex="0" role="region" aria-label="Margens de ${e(row.product.name)}">
      <table class="channel-table"><thead><tr><th>Canal</th><th>Sobra por venda</th><th>Preço sugerido</th><th>Variação</th></tr></thead><tbody>
      ${row.channels.map(c=>`<tr><th scope="row">${c.label}<small>${money(c.price)} · ${menuRatePercent(c.fee)}%</small></th>
        ${c.error?`<td colspan="3">${e(c.error)}</td>`:`<td>${money(c.currentRemaining)}</td><td>${money(c.suggested)}</td>
        <td class="${c.change<0?'margin-down':''}">${c.change===null?'—':money(c.change)}</td>`}</tr>`).join('')}</tbody></table></div>`}
    </details>`).join('')}</div>`;
}

function marginAlert(){
  if(!proPass||proPass.until<=Date.now()||!state.settings.menuWatch?.references.length)return '';
  const watch=state.settings.menuWatch;
  const affected=analyzeMenu(state,watch.rates,todayISO()).filter(row=>row.fallen||row.below);
  if(!affected.length)return '';
  return `<section class="section card"><div class="section-title"><h2>Margens para conferir</h2><button class="text-button" data-action="menu-watch">Revisar cardápio</button></div>
    <p class="subtle">${e(affected.slice(0,3).map(row=>row.product.name).join(', '))}${affected.length>3?` e mais ${affected.length-3}`:''}. Confira as taxas ou o custo registrado.</p></section>`;
}


let activeTeam=null, roster=null, localRoster=[], teamFailure='', teamBusy=false, createTeamId=null;
const verifiedTeamRoles=new Map();
const roles={owner:'Proprietário',editor:'Pode editar',viewer:'Somente leitura'};

function teamBanner(){
  if(!activeTeam)return '';
  const note=activeTeam.role==='viewer'?'Consulta do sócio':activeTeam.dirty?'Há alterações salvas neste aparelho para enviar':'Cópia da equipe';
  return `<div class="team-banner"><strong>${e(activeTeam.name)} · ${note}</strong>
    <div class="inline-actions">
      ${activeTeam.role==='viewer'?'<a class="button secondary small" href="#resumos">Ver resumos</a>':'<button class="button secondary small" data-action="team-sync">Sincronizar</button>'}
      <a class="button secondary small" href="#equipe">Equipe</a><button class="text-button" data-action="team-exit">Meu negócio local</button>
    </div></div>`;
}

function teamView(){
  const online=cloud.available&&cloud.teams&&cloud.signedIn;
  const onlineById=new Map((roster??[]).map(team=>[team.id,team]));
  const teams=online?(roster??[]):localRoster.filter(team=>canOpenOfflineTeam(team.id));
  return `${pageHead('Equipe','Trabalhe com sócios usando uma cópia compartilhada do negócio.')}
  ${teamFailure?`<p class="explain warning" role="status">${e(teamFailure)}</p>`:''}
  <section class="card team-card">
    ${online?`<h2>Espaços compartilhados</h2><div class="inline-actions">
      ${state.settings.name&&!activeTeam?'<button class="button primary" data-action="team-create">Criar equipe com meus dados</button>':''}
      <button class="button secondary" data-action="team-join">Usar convite</button>
      <button class="button secondary" data-action="team-refresh">Atualizar</button></div>`:
      cloud.available&&cloud.teams?`<h2>Entre para acessar uma equipe</h2><a class="button primary" target="_top" href="${e(signInHref('#equipe'))}">Entrar com ChatGPT</a>`:
      '<p>Conecte-se para confirmar o acesso à equipe. Seu negócio local continua disponível sem internet.</p>'}
    <div class="movement-list">
    ${teams.map(team=>`<div class="movement team-row"><div class="movement-info">
      <strong>${e(team.name)}</strong><small>${roles[team.role]}${localRoster.some(row=>row.id===team.id&&row.dirty)?' · há alterações locais':''}</small>
      </div><div class="inline-actions">
      <button class="button secondary small" data-action="team-open" data-id="${e(team.id)}">${team.role==='viewer'?'Consultar':'Abrir'}</button>
      ${online&&onlineById.get(team.id)?.role==='owner'?`<button class="text-button" data-action="team-members" data-id="${e(team.id)}">Sócios e permissões</button>`:''}</div></div>`).join('')}
    </div></section>
  <p class="inline-note">A cópia compartilhada inclui os lançamentos, receitas, estoque e informações das encomendas. Para enviar apenas os totais, use o compartilhamento em Resumos.</p>
  ${activeTeam?.dirty?`<div class="inline-actions"><button class="button secondary" data-action="team-conflict">Conferir a cópia online</button></div>`:''}
  ${activeTeam?.savedDraft?'<div class="inline-actions"><button class="text-button" data-action="team-draft-download">Baixar rascunho preservado</button><button class="text-button" data-action="team-draft-clear">Liberar espaço do rascunho</button></div>':''}`;
}

async function loadTeamRoster(){
  localRoster=await localTeams();
  await refreshCloud();
  roster=null;
  if(!cloud.available)return;
  verifiedTeamRoles.clear();
  if(cloud.signedIn&&cloud.teams){
    try{roster=(await cloudRequest('./api/team/list')).teams;}
    catch(error){
      if(error.status===401&&activeTeam)await leaveTeam();
      throw error;
    }
    for(const team of roster)verifiedTeamRoles.set(team.id,team.role);
  }
  if(activeTeam&&(!verifiedTeamRoles.has(activeTeam.id)||verifiedTeamRoles.get(activeTeam.id)!==activeTeam.role)){
    await leaveTeam();
    notify('Confira a permissão atual antes de reabrir a equipe.');
  }
}

function canOpenOfflineTeam(id){
  if(cloud.available&&!cloud.signedIn)return false;
  const role=verifiedTeamRoles.get(id);
  return role==='owner'||role==='editor';
}

async function switchToTeam(team){
  verifiedTeamRoles.set(team.id,team.role);
  activeTeam=team;
  state=team.state;
  closeDialog();
  route=team.role==='viewer'?'resumos':'inicio';
  location.hash=route;
  render();
}

async function openTeam(id){
  let draft=await teamDraft(id);
  if(navigator.onLine){
    let remote;
    try {
      remote=await cloudRequest(`./api/team/${id}/snapshot`);
    }catch(error){
      if(error.status&&error.status<500){
        if(error.status===401)verifiedTeamRoles.clear();else verifiedTeamRoles.delete(id);
        throw error;
      }
      if(!draft||!canOpenOfflineTeam(id))throw error;
    }
    if(remote){
      if(remote.role==='viewer'){await switchToTeam(remote);return;}
      draft=await teamDraft(id,old=>old?.dirty?{...old,name:remote.name,role:remote.role}:serverDraft(remote,old));
      await switchToTeam(draft);return;
    }
  }
  if(!draft||!canOpenOfflineTeam(id))throw new Error('Conecte-se para confirmar seu acesso à equipe.');
  await switchToTeam({...draft,role:verifiedTeamRoles.get(id)});
}

async function syncTeam(){
  const id=activeTeam.id,draft=await teamDraft(id);
  if(!draft)throw new Error('Abra a equipe novamente.');
  const remote=await cloudRequest(`./api/team/${id}/snapshot`);
  if(remote.role==='viewer')throw new Error('Seu acesso foi alterado para somente leitura. Exporte sua cópia local antes de sair.');
  let updated;
  if(draft.dirty){
    if(remote.revision!==draft.revision && remote.revision!==draft.revision+1)
      throw new Error('Há mudanças online e neste aparelho. Confira as duas versões em Equipe.');
    const result=await cloudRequest(`./api/team/${id}/snapshot`,{base:draft.revision,mutation:draft.mutation,state:draft.state});
    updated=await teamDraft(id,current=>syncedDraft(current,draft,result));
  }else{
    updated=await teamDraft(id,current=>current.dirty?current:serverDraft(remote,current));
  }
  activeTeam=updated;
  state=updated.state;
  render();
  notify(updated.dirty?'Outra alteração local ainda precisa ser sincronizada.':'Equipe sincronizada.');
}

async function leaveTeam(){
  const personal=await readState();
  activeTeam=null;
  state=personal;
  closeDialog();
  route='equipe';location.hash=route;render();
}

function teamCreateDialog(){
  createTeamId??=makeId();
  openDialog('Criar equipe',state.settings.name,`<form data-form="team-create">
    <p class="explain">Você vai enviar uma cópia dos dados que estão neste aparelho. Sócios convidados poderão abrir essa cópia de acordo com a permissão escolhida.</p>
    <label class="checkbox"><input type="checkbox" required> Quero criar uma cópia compartilhada deste negócio</label>
    <p class="form-error" hidden></p><button class="button primary" type="submit">Criar equipe</button></form>`);
}

function teamJoinDialog(){
  openDialog('Usar convite','Entre com a conta vinculada ao e-mail que recebeu o código.',`<form data-form="team-join">
    <label class="field"><span>Código de convite</span><input name="code" maxlength="80" required autocomplete="off"></label>
    <p class="form-error" hidden></p><button class="button primary" type="submit">Entrar na equipe</button></form>`);
}

async function teamMembers(id){
  const {members,invites}=await cloudRequest(`./api/team/${id}/members`);
  closeDialog();
  openDialog('Sócios e permissões','Crie um convite para o e-mail usado na conta do sócio.',`
    <form data-form="team-invite" data-id="${e(id)}">
      <label class="field"><span>E-mail do sócio</span><input name="email" type="email" maxlength="180" required></label>
      <label class="field"><span>Permissão</span><select name="role"><option value="viewer">Somente leitura</option><option value="editor">Pode editar e sincronizar</option></select></label>
      <p class="form-error" hidden></p><button class="button primary" type="submit">Gerar convite</button>
    </form>
    <div class="movement-list section">${members.map(m=>`<div class="movement"><div class="movement-info"><strong>${e(m.email)}</strong><small>${roles[m.role]}</small></div>
      <button class="text-button" data-action="team-role" data-role="${m.role==='viewer'?'editor':'viewer'}" data-id="${e(id)}" data-member="${e(m.user)}">${m.role==='viewer'?'Permitir edição':'Somente leitura'}</button><button class="text-button" data-action="team-revoke" data-id="${e(id)}" data-member="${e(m.user)}">Revogar acesso</button></div>`).join('')}</div>
    ${invites.length?`<h3>Convites pendentes</h3><div class="movement-list">${invites.map(i=>`
      <div class="movement"><div class="movement-info"><strong>${e(i.email)}</strong><small>${roles[i.role]}</small></div>
        <button class="text-button" data-action="team-cancel-invite" data-id="${e(id)}" data-digest="${e(i.digest)}">Cancelar convite</button>
      </div>`).join('')}</div>`:''}`);
}

function showTeamCode(code,id){
  closeDialog();
  openDialog('Convite criado','Envie este código ao sócio. Ele expira em sete dias.',`
    <label class="field"><span>Código de convite</span><input data-team-code readonly value="${e(code)}"></label>
    <div class="inline-actions"><button class="button primary" data-action="team-copy">Copiar código</button>
    <button class="button secondary" data-action="team-members" data-id="${e(id)}">Voltar</button></div>`);
}

function teamConflictDialog(){
  openDialog('Conferir a cópia online','As alterações locais continuam disponíveis.',`
    <p class="explain">Você pode usar a versão online neste aparelho. A cópia com suas alterações será guardada como rascunho para baixar em Equipe.</p>
    <div class="dialog-actions"><button class="button secondary" data-action="close-dialog">Voltar</button>
    <button class="button primary" data-action="team-use-online">Guardar rascunho e abrir online</button></div>`);
}


async function handleTeamAction(action,target){
  if(teamBusy)return;
  if(action==='team-create'){teamCreateDialog();return;}
  if(action==='team-join'){teamJoinDialog();return;}
  if(action==='team-conflict'){teamConflictDialog();return;}
  if(action==='team-copy'){
    const field=$('[data-team-code]');
    try{await navigator.clipboard.writeText(field.value);notify('Convite copiado.');}
    catch{field.focus();field.select();}
    return;
  }
  const locksData=['team-open','team-exit','team-sync','team-use-online'].includes(action);
  if(locksData&&saving)return;
  teamBusy=true;
  if(locksData)saving=true;
  target.disabled=true;
  try{
    const id=target.dataset.id;
    teamFailure='';
    if(action==='team-open')await openTeam(id);
    if(action==='team-exit')await leaveTeam();
    if(action==='team-sync')await syncTeam();
    if(action==='team-refresh'){await loadTeamRoster();render();}
    if(action==='team-members')await teamMembers(id);
    if(action==='team-role'){
      await cloudRequest(`./api/team/${id}/role`,{user:target.dataset.member,role:target.dataset.role});
      closeDialog();await teamMembers(id);
    }
    if(action==='team-cancel-invite'){
      await cloudRequest(`./api/team/${id}/cancel-invite`,{digest:target.dataset.digest});
      closeDialog();await teamMembers(id);
    }
    if(action==='team-revoke'&&window.confirm('Revogar o acesso deste sócio à cópia online?')){
      await cloudRequest(`./api/team/${id}/revoke`,{user:target.dataset.member});
      closeDialog();await teamMembers(id);
    }
    if(action==='team-use-online'&&activeTeam){
      const remote=await cloudRequest(`./api/team/${activeTeam.id}/snapshot`);
      if(remote.role==='viewer')throw new Error('Seu acesso agora é de leitura. Faça o backup do rascunho antes de sair.');
      const updated=await teamDraft(remote.id,old=>serverDraft(remote,old));
      await switchToTeam(updated);
    }
    if(action==='team-draft-clear'&&activeTeam?.savedDraft&&window.confirm('Confirme que já guardou o rascunho baixado antes de liberar o espaço neste aparelho.')){
      const savedRevision=activeTeam.savedDraft.revision;
      activeTeam=await teamDraft(activeTeam.id,old=>old?.savedDraft?.revision===savedRevision?{...old,savedDraft:null}:old);render();
    }
    if(action==='team-draft-download'&&activeTeam?.savedDraft){
      backupPasswordDialog(activeTeam.savedDraft);
    }
  }catch(error){
    teamFailure=error.message||'Não foi possível acessar a equipe.';
    notify(teamFailure);
    if(route==='equipe')render();
  }finally{
    target.disabled=false;teamBusy=false;if(locksData)saving=false;
  }
}

async function submitTeamForm(form,data){
  if(teamBusy||saving)return;
  const button=form.querySelector('[type=submit]');
  teamBusy=true;saving=true;button.disabled=true;
  try {
    if(form.dataset.form==='team-invite'){
      const id=form.dataset.id;
      const {code}=await cloudRequest(`./api/team/${id}/invite`,{email:String(data.get('email')),role:String(data.get('role'))});
      showTeamCode(code,id);return;
    }
    if(form.dataset.form==='team-create'){
      const result=await cloudRequest('./api/team/create',{id:createTeamId,state});
      const remote=await cloudRequest(`./api/team/${result.id}/snapshot`);
      const draft=await teamDraft(result.id,old=>old??serverDraft(remote,null));
      createTeamId=null;
      await switchToTeam(draft);
      notify('Equipe criada.');
      return;
    }
    const team=await cloudRequest('./api/team/accept',{code:String(data.get('code')||'').trim().toLowerCase()});
    await openTeam(team.id);
  }finally{saving=false;teamBusy=false;button.disabled=false;}
}

function privacyView(){
  const payment=cloud.payments;
  return `${pageHead('Privacidade e suporte','Veja como seus dados são usados no Cozinha em Dia.')}
    <section class="card guide">
      <h2>Dados no aparelho</h2>
      <p>Os registros do negócio local ficam no navegador deste aparelho. O sistema processa as fotos de notas no aparelho. Proteja o acesso ao navegador com o bloqueio do seu dispositivo.</p>
      <p>Em <strong>Mais → Segurança e backups</strong>, você pode baixar uma cópia criptografada. Guarde a senha em local seguro para conseguir restaurar o arquivo.</p>
      <h2>Equipes</h2>
      <p>Ao criar ou sincronizar uma equipe, você envia a cópia do negócio ao servidor. O conteúdo fica disponível para o proprietário e para as contas convidadas, conforme as permissões. Ao reabrir o navegador, conecte-se para confirmar o acesso à equipe. Arquivos e cópias baixados antes de uma revogação continuam nos aparelhos de quem os recebeu.</p>
      <h2>Plano Pro</h2>
      <p>O Mercado Pago recebe os dados do pagamento em seu próprio ambiente. O Cozinha em Dia guarda a referência da compra, a confirmação e a vigência do Pro vinculadas à conta usada.</p>
      ${payment?.seller&&payment?.contact?`<h2>Fornecedor e atendimento</h2><p>${e(payment.seller)}</p>
       ${payment.sellerId?`<p>Documento ${e(payment.sellerId)}</p>`:''}
       ${payment.sellerAddress?`<p>${e(payment.sellerAddress)}</p>`:''}
       <p>Dúvidas sobre a compra, reembolso e dados pelo e-mail <a href="mailto:${e(payment.contact)}">${e(payment.contact)}</a>.</p>`:''}
      <a class="button secondary" href="#inicio">Voltar ao aplicativo</a>
    </section>`;
}


const views={inicio:dashboard,movimentos:movements,calendario:calendarView,encomendas:ordersPage,produtos:products,estoque:inventoryView,'conferir-precos':supplierPage,resumos:reports,mais:settings};
function selectedRoute(){
 const hash=location.hash.slice(1);
 if(activeTeam?.role==='viewer')return ['resumos','equipe','privacidade'].includes(hash)?hash:'resumos';
 return Object.hasOwn(views,hash)||(['planos','equipe','privacidade'].includes(hash)&&!runningInAndroid)?hash:'inicio';
}
function render(){
 const currentChart=$('[data-planning-chart]');
 if(currentChart)planningChartOpen=currentChart.open;
 const currentDetails=$('[data-goal-details]');if(currentDetails)goalDetailsOpen=currentDetails.open;
 document.documentElement.classList.toggle('contrast-plus',displayPrefs.contrast);
 if(displayPrefs.palette==='musgo')document.documentElement.dataset.palette='musgo';
 else delete document.documentElement.dataset.palette;
 renderNav();
 $('#top-business').textContent=state.settings.name||'Seu negócio';
 $('#avatar').textContent=(state.settings.name||'C').trim().charAt(0).toUpperCase()||'C';
 const extras={planos:plansView,equipe:teamView,privacidade:privacyView};
 const view=extras[route]??(state.settings.name?views[route]:welcome);
 const betaNotice=!runningInAndroid&&route==='inicio'
  ?'<aside class="explain beta-launch" aria-label="Disponibilidade">Beta web gratuito. <a href="#planos">Pro em construção</a> · <button class="text-button" type="button" data-action="install-app">App Android em construção</button></aside>':'';
 const previousNotice=recoveringPreviousSite?'<aside class="explain beta-launch" aria-label="Recuperação de dados">Endereço anterior. Em <strong>Mais → Segurança e backups</strong>, salve uma cópia antes de voltar ao endereço novo.</aside>':'';
 $('#content').innerHTML=teamBanner()+previousNotice+betaNotice+view();
 const supplier=$('[data-supplier]');if(supplier)mountSupplier(supplier,{getState:()=>state,commit,notify});
 updateConnection();
}
function renderControl(action, dataSelector=''){
 render();
 $(`[data-action="${action}"]${dataSelector}`)?.focus({preventScroll:true});
}
function openDialog(title,description,body){$('#dialog').classList.remove('wide-report');$('#dialog-content').innerHTML=`<div class="dialog-inner"><div class="dialog-head"><div><div class="eyebrow">COZINHA EM DIA</div><h2 id="dialog-title">${e(title)}</h2><p>${e(description)}</p></div><button class="close-dialog" type="button" data-action="close-dialog" aria-label="Fechar">${icon('close')}</button></div>${body}</div>`;$('#dialog').showModal();}
function historyWarning(before,after){const impact=historyImpact(before,after,state.entries);return impact.count?`${impact.count} venda(s) em data igual ou posterior têm custo de ingrediente guardado. Essa alteração não recalcula automaticamente os custos dessas vendas. Revise os registros se precisar corrigi-los. Deseja continuar?`:'';}
function formError(form,msg){const q=form.querySelector('.form-error');if(q){q.textContent=msg;q.hidden=false;q.tabIndex=-1;q.focus();q.scrollIntoView({block:'nearest'});}else notify(msg);}
const val=(v)=>v===null?'':(v/100).toFixed(2).replace('.',',');
function helpDialog(){openDialog('Guia rápido','Você pode completar os dados aos poucos.',`<div class="guide"><h3>1. Organize o básico</h3><p>Em Início, informe despesas fixas aproximadas, dias de funcionamento e, se souber, a parte das vendas usada em ingredientes e taxas.</p><h3>2. Registre o dia</h3><p>Use Vendi, Comprei e Paguei. Uma compra chamada “supermercado” e o total das vendas podem ajudar a formar uma estimativa provisória.</p><h3>3. Detalhe quando fizer sentido</h3><p>Em Produtos, cadastre ingredientes e receitas. Por exemplo, 8 kg de tomate a R$ 8 por kg formam uma compra de R$ 64. As quantidades usadas ajudam a calcular o custo do produto.</p><h3>4. Acompanhe o dinheiro</h3><p>O valor vendido pode ser recebido em outro dia. Em Movimentos, registre parcelas e taxas. Com saldo inicial, o resumo mostra o saldo e o calendário oferece uma previsão.</p><h3>5. Fotografe e confira</h3><p>Uma foto de conta ou nota pode sugerir dados. A leitura é experimental: revise os campos e prepare a leitura com conexão antes de usá-la offline.</p><h3>6. Guarde uma cópia</h3><p>Os dados ficam neste navegador. Faça backups regularmente e guarde a senha da cópia protegida. Os valores são estimativas baseadas no que você registrou.</p><div class="dialog-actions"><button class="button primary" type="button" data-action="close-dialog">Entendi</button></div></div>`);}
function cashDialog(){const s=state.settings;openDialog('Saldo inicial do caixa','Informe o valor que existia antes dos movimentos registrados no dia escolhido.',`<form data-form="cash"><label class="field"><span>Saldo no começo do dia (R$)</span><input name="openingBalance" inputmode="decimal" value="${e(val(s.openingBalance??null))}" placeholder="Ex.: 200,00" required><small>Lançamentos daquele dia serão somados ou subtraídos depois.</small></label><label class="field"><span>Data inicial</span><input type="date" name="openingDate" value="${e(s.openingDate||todayISO())}" required></label><p class="inline-note">Este é um saldo calculado pelos lançamentos, não uma consulta bancária.</p><p class="form-error" hidden></p><div class="dialog-actions">${s.openingDate?'<button class="button secondary" type="button" data-action="remove-opening">Remover saldo</button>':''}<button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar saldo</button></div></form>`);}
function settingsDialog(){const s=state.settings;openDialog('Meu negócio','Altere essas informações quando quiser.',`<form data-form="settings"><label class="field"><span>Nome do negócio</span><input name="name" maxlength="80" value="${e(s.name)}" required></label><fieldset style="border:0;padding:0;margin:0"><legend style="font-size:12px;font-weight:750;margin-bottom:8px">Modo de uso</legend><div class="radio-cards"><label class="radio-card"><input type="radio" name="mode" value="simple" ${s.mode==='simple'?'checked':''}><span><strong>Simplificado</strong><small>Um começo mais rápido.</small></span></label><label class="radio-card"><input type="radio" name="mode" value="detail" ${s.mode==='detail'?'checked':''}><span><strong>Detalhado</strong><small>Inclui seleção de produto na venda.</small></span></label></div></fieldset><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar alterações</button></div></form>`);}
function goalsDialog(){const s=state.settings,calculated=verifiedGoal(s,state.entries),g=calculated.goals,cap=capacity(s);let result='';if(g){result=`<div class="explain" style="margin-bottom:16px"><strong>Estimativa com os dados salvos</strong><br>Para cobrir a operação: ${money(g.operation.monthly)}/mês · média ${money(g.operation.daily)}/dia aberto.${g.withOwner?`<br>Incluindo retirada: ${money(g.withOwner.monthly)}/mês · média ${money(g.withOwner.daily)}/dia aberto.`:''}${g.withProfit?`<br>Incluindo retirada e lucro desejado: ${money(g.withProfit.monthly)}/mês · média ${money(g.withProfit.daily)}/dia aberto.`:''}${dailyUnitsHint((g.withProfit||g.withOwner||g.operation).daily,' por dia aberto')?`<br>${e(dailyUnitsHint((g.withProfit||g.withOwner||g.operation).daily,' por dia aberto'))} A conta considera o objetivo mais completo informado.`:''}<br>Uma média de planejamento. ${calculated.fixedSource==='lancamentos'?`Despesas fixas: ${money(calculated.fixed)} em contas marcadas de ${dateText(calculated.fixedRange.start)} a ${dateText(calculated.fixedRange.end)}${calculated.fixedRange.includesFuture?', incluindo contas previstas':''}; confira se não falta alguma. `:''}${calculated.source==='compras'?`Base provisória: ${money(calculated.estimate.purchases)} em compras ÷ ${money(calculated.estimate.sales)} em vendas de ${dateText(calculated.estimate.start)} a ${dateText(calculated.estimate.end)} (${(calculated.rate/100).toFixed(2).replace('.',',')}%). Pode haver estoque e taxas não incluídas.`:calculated.source==='detalhado'?`Base: custos das receitas e taxas registradas (${(calculated.rate/100).toFixed(2).replace('.',',')}%). ${calculated.detail.unknownFees?'Há taxas não informadas.':''}${calculated.detailFiltered?' Esta é uma amostra parcial de vendas recebidas, com custo e taxas conhecidos.':''}`:'Base: porcentagem informada por você.'} Custos e vendas reais podem variar.</div>`;}if(cap)result+=`<div class="explain" style="margin-bottom:16px"><strong>Capacidade informada:</strong> ${cap.units} unidades × ${money(cap.price)} = até ${money(cap.daily)} em vendas por dia, nessa combinação.</div>`;
 openDialog('Calcular uma meta de vendas','Use o que já registrou. Você também pode definir um valor em reais sem fazer este cálculo.',`${result}${!g?'<p class="explain">Para estimar, precisamos de contas fixas, dias abertos e custos e taxas de vendas registradas em pelo menos três dias neste mês. Se ainda não tiver dados suficientes, use uma meta em reais. Compras para estoque não substituem o custo do que você vendeu.</p>':''}${s.dailySalesGoal!=null?'<p class="inline-note">Seu painel mantém a meta em reais. Para usar o cálculo no painel, tire a meta em reais em Ajustar meta.</p>':''}<form data-form="goals"><label class="field"><span>Quanto são as despesas fixas por mês? (R$)</span><input name="fixed" inputmode="decimal" placeholder="Ex.: 5.500,00" value="${e(val(s.fixedMonthly))}"><small>Deixe vazio para usar contas marcadas como fixas. Não inclua a retirada abaixo duas vezes.</small></label><label class="field"><span>Quantos dias abre em um mês?</span><input name="days" type="number" inputmode="numeric" min="1" max="31" placeholder="Ex.: 26" value="${s.days??''}"><small>Opcional se marcar os dias da semana abaixo.</small></label><fieldset class="weekdays" style="border:0;padding:0;margin:0 0 16px"><legend style="font-size:12px;font-weight:750;margin-bottom:8px">Quais dias costuma abrir? · opcional</legend><div class="weekday-list">${[[1,'Seg'],[2,'Ter'],[3,'Qua'],[4,'Qui'],[5,'Sex'],[6,'Sáb'],[0,'Dom']].map(([n,label])=>`<label><input type="checkbox" name="weekday" value="${n}" ${s.openWeekdays?.includes(n)?'checked':''}> ${label}</label>`).join('')}</div><small class="inline-note">Ajustamos a meta restante conforme o calendário.</small></fieldset><div class="field-grid"><label class="field"><span>Retirada desejada (R$) · opcional</span><input name="owner" inputmode="decimal" placeholder="Ex.: 2.200,00" value="${e(val(s.ownerGoal))}"></label><label class="field"><span>Lucro adicional desejado (R$) · opcional</span><input name="profit" inputmode="decimal" placeholder="Ex.: 1.100,00" value="${e(val(s.profitGoal))}"><small>Informe também a retirada desejada; use zero se não houver.</small></label></div><div class="field-grid"><label class="field"><span>Capacidade por dia · opcional</span><input name="capacityUnits" type="number" min="1" max="100000" placeholder="Ex.: 40" value="${s.capacityUnits??''}"><small>Unidades produzidas ou vendidas por dia.</small></label><label class="field"><span>Preço médio por unidade (R$) · opcional</span><input name="capacityPrice" inputmode="decimal" placeholder="Ex.: 20,00" value="${e(val(s.capacityPrice??null))}"></label></div><details class="daily-goal-details" ${s.variableRate==null?'':'open'}><summary>Detalhes do cálculo · opcional</summary><label class="field"><span>A cada R$ 100 vendidos, quanto vai para ingredientes, embalagens e taxas? (R$)</span><input name="rate" inputmode="decimal" placeholder="Ex.: 45" value="${e(val(s.variableRate))}"><small>Deixe vazio para usar os custos e as taxas das vendas registradas. Compras para estoque não entram sozinhas nessa conta.</small></label></details><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar metas</button></div></form>`);
}
function productDialog(p=null){
 const used=!!p&&(!!p.recipe?.components?.length||state.entries.some(x=>x.productId===p.id||x.saleItems?.some(item=>item.productId===p.id))||(state.orders||[]).some(o=>o.productId===p.id));
 const measure=p?.saleMeasure||'unit';
 openDialog(p?'Editar produto':'Novo produto','Os valores podem ser ajustados depois.',`<form data-form="product" data-id="${e(p?.id||'')}"><label class="field"><span>Nome do produto</span><input name="name" maxlength="100" placeholder="Ex.: Hambúrguer da casa" value="${e(p?.name||'')}" required></label><label class="field"><span>Como você vende?</span><select name="saleMeasure" ${used?'disabled':''}><option value="unit" ${measure==='unit'?'selected':''}>Por unidade</option><option value="weight" ${measure==='weight'?'selected':''}>Por quilo (kg)</option></select><small>${used?'A forma de venda é mantida porque o produto já tem receita ou venda.':'Para alimentos pesados, cadastre o preço de 1 kg.'}</small></label><div class="field-grid"><label class="field"><span data-product-price-label>Preço de venda (R$)</span><input name="price" inputmode="decimal" placeholder="Ex.: 25,00" value="${e(val(p?.price??null))}" required></label><label class="field"><span data-product-cost-label>Custo aproximado (R$) · opcional</span><input name="cost" inputmode="decimal" placeholder="Ex.: 10,00" value="${e(val(p?.cost??null))}"><small>Antes de outras taxas e despesas.</small></label></div><details class="receipt-lines-section"><summary>Preços por canal · opcional</summary>
  <p class="inline-note">Informe o preço que você cobra em cada canal para comparar as margens. Os campos vazios usam o preço padrão.</p><div class="field-grid">${menuChannels.map(([id,label])=>`<label class="field"><span>${label} (R$)</span><input name="${id}Price" inputmode="decimal" value="${e(val(p?.channelPrices?.[id]??null))}"></label>`).join('')}</div></details><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar produto</button></div></form>`);
 updateProductLabels($('#dialog form[data-form="product"]'));
}
function updateProductLabels(form){if(!form)return;const weight=form.elements.saleMeasure.value==='weight';form.querySelector('[data-product-price-label]').textContent=weight?'Preço de venda por kg (R$)':'Preço de venda por unidade (R$)';form.querySelector('[data-product-cost-label]').textContent=weight?'Custo aproximado por kg (R$) · opcional':'Custo aproximado por unidade (R$) · opcional';}
function reviewDayDialog(date){
 if(!parseDate(date)||date>todayISO())return;
 const summary=summarize(state.entries,date,date),status=dayReviewStatus(state.dayReviews,state.entries,date),tasks=dayReviewTasks(state.entries,date);
 const reviewNote=status==='changed'?'Os registros ou as pendências deste dia mudaram após a última conferência. Revise os números.':status==='noSales'?'Você já confirmou que não houve vendas neste dia.':status==='reviewed'?'Você já marcou este dia como conferido.':'Confira o que foi registrado; você pode ajustar depois.';
 openDialog('Conferir o dia',dateText(date),`<div class="guide"><div class="explain">${e(reviewNote)}</div><p><strong>Vendas registradas:</strong> ${summary.salesCount?money(summary.sales):'nenhuma venda lançada'}<br><strong>Recebimentos registrados:</strong> ${money(summary.received)}<br><strong>Pagamentos registrados:</strong> ${money(summary.paid)}<br><strong>Vendas deste dia ainda a receber:</strong> ${money(summary.pendingSales)}</p><div class="review-task-list">${tasks.openSales?`<button type="button" class="button secondary small" data-action="review-task" data-task="sales" data-date="${e(date)}">${tasks.openSales} ${tasks.openSales===1?'venda a receber':'vendas a receber'}</button>`:''}${tasks.uncategorized?`<button type="button" class="button secondary small" data-action="review-task" data-task="category" data-date="${e(date)}">${tasks.uncategorized} ${tasks.uncategorized===1?'conta sem categoria':'contas sem categoria'}</button>`:''}</div><p class="inline-note">Esses números dependem do que foi lançado. Conferir não cria vendas nem altera o caixa.</p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Voltar</button><button type="button" class="button primary" data-action="save-day-review" data-date="${e(date)}" data-expected="${summary.salesCount?'reviewed':'noSales'}">${summary.salesCount?'Marcar dia como conferido':'Confirmar que não vendi neste dia'}</button></div></div>`);
}
function pricingDialog(product){
 const cost=recipeCost(product,state.ingredients,state.entries,todayISO(),state.inventoryAdjustments);
 if(cost.amount===null){openDialog(`Simular preço: ${product.name}`,'Para calcular, precisamos do custo do produto.',`<p class="subtle">${cost.missing?.length?`Falta informar o preço de: ${e(cost.missing.join(', '))}.`:'Informe um custo aproximado ao editar o produto ou crie uma receita com os ingredientes.'}</p><div class="dialog-actions"><button class="button primary" type="button" data-action="close-dialog">Entendi</button></div>`);return;}
 const notes=[cost.assumedLoss?'Perdas de algum ingrediente não foram informadas.':'',cost.usesLatest?'Algum custo usa o preço da última compra.':''].filter(Boolean).join(' ');
 openDialog(`Simular preço: ${product.name}`,'Compare o preço atual com uma sugestão baseada no que você informar.',`<form data-form="pricing" data-id="${e(product.id)}"><div class="explain">Preço atual: <strong>${money(product.price)}</strong> · custo por ${product.saleMeasure==='weight'?'kg':'unidade'}: <strong>${money(cost.amount)}</strong>. ${e(notes)} Confira se todos os ingredientes e embalagens estão incluídos.</div><label class="field"><span>Taxas sobre cada venda (%)</span><input name="feeRate" inputmode="decimal" placeholder="Ex.: 5" required><small>Some as taxas que se aplicam a este preço. Informe zero se não houver.</small></label><label class="field"><span>Quanto quer que sobre das vendas (%)?</span><input name="targetRate" inputmode="decimal" placeholder="Ex.: 30" required><small>Essa sobra paga contas fixas e pode gerar lucro. Informe zero se quiser apenas cobrir o custo e a taxa.</small></label><p class="form-error" hidden></p><div data-price-result aria-live="polite"></div><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Fechar</button><button class="button primary" type="submit">Calcular preço</button></div></form>`);
}
function ingredientDialog(ing=null){
 const used=ing&&(state.entries.some(x=>x.ingredientId===ing.id||x.lines?.some(l=>l.ingredientId===ing.id)||x.stockSnapshot?.items?.some(l=>l.ingredientId===ing.id))||state.inventoryAdjustments.some(x=>x.ingredientId===ing.id)||state.products.some(x=>x.recipe?.components?.some(c=>c.ingredientId===ing.id)));
 const loss=ing?.yieldRate==null?'':val(10000-ing.yieldRate),minimum=ing?.minStockBase;
 const {unit:minUnit,value:minValue}=editableQuantity(minimum,ing?.kind||'weight');
 openDialog(ing?'Editar ingrediente':'Novo ingrediente','Cadastre uma vez e reutilize em suas receitas.',`<form data-form="ingredient" data-id="${e(ing?.id||'')}"><label class="field"><span>Nome</span><input name="name" maxlength="100" placeholder="Ex.: Tomate" value="${e(ing?.name||'')}" required></label><label class="field"><span>Como é medido?</span><select name="kind" ${used?'disabled':''}><option value="weight" ${ing?.kind==='weight'?'selected':''}>Peso (kg ou g)</option><option value="volume" ${ing?.kind==='volume'?'selected':''}>Volume (L ou ml)</option><option value="unit" ${ing?.kind==='unit'?'selected':''}>Unidade</option></select>${used?'<small>A medida é mantida porque este ingrediente já foi usado.</small>':''}</label><label class="field"><span>Perda no preparo (%) · opcional</span><input name="loss" inputmode="decimal" placeholder="Ex.: 20" value="${e(loss)}"><small>Se não souber, deixe vazio. O cálculo usará a quantidade informada sem perda e avisará que ela não foi medida.</small></label><div class="field-grid"><label class="field"><span>Estoque mínimo para aviso · opcional</span><input name="minQty" inputmode="decimal" placeholder="Ex.: 2" value="${e(minValue)}"><small>Deixe vazio se não quiser acompanhar um limite.</small></label><label class="field"><span>Medida do limite</span><select name="minUnit">${packageUnitOptions(minUnit)}</select><small>Use uma medida do mesmo tipo do ingrediente.</small></label></div><p class="inline-note">Para receber um aviso, informe também uma contagem de estoque. Se as vendas não tiverem receita, o saldo poderá estar incompleto.</p>${ing?.supplierReference?`<button type="button" class="text-button" data-action="remove-supplier-reference" data-id="${e(ing.id)}">Remover custo de referência</button>`:''}<p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar ingrediente</button></div></form>`);
}
function recipeRow(component=null){
 const ing=state.ingredients.find(x=>x.id===component?.ingredientId),{unit,value:amount}=editableQuantity(component?.qtyBase,ing?.kind||'weight');
 return `<div class="recipe-row"><select name="recipeIngredient" aria-label="Ingrediente"><option value="">Escolha o ingrediente</option>${state.ingredients.map(i=>`<option value="${e(i.id)}" ${i.id===component?.ingredientId?'selected':''}>${e(i.name)}</option>`).join('')}</select><input name="recipeQty" inputmode="decimal" aria-label="Quantidade" placeholder="Qtd." value="${e(amount)}"><select name="recipeUnit" aria-label="Unidade">${packageUnitOptions(component?unit:'g')}</select><button type="button" class="icon-button" data-action="remove-recipe-row" aria-label="Remover ingrediente">×</button></div>`;
}
function recipeDialog(product){
 const recipe=product.recipe,rows=recipe?.components?.length?recipe.components:[null];
 let costPanel='';
 if(displayPrefs.palette==='musgo'&&recipe?.components?.length){
  const cost=recipeCost(product,state.ingredients,state.entries,todayISO(),state.inventoryAdjustments);
  const costUnit=product.saleMeasure==='weight'?'por kg':'por porção';
  const estimate=cost.amount===null?'Ainda faltam preços':money(cost.amount);
  costPanel=`<div class="recipe-cost-panel"><div><strong>Custo estimado ${costUnit}</strong><small>Receita salva · antes de taxas e despesas</small></div><strong>${estimate}</strong></div>`;
 }
 openDialog(`Receita: ${product.name}`,'Informe os ingredientes usados em uma receita ou lote.',`<form data-form="recipe" data-id="${e(product.id)}"><label class="field"><span>${product.saleMeasure==='weight'?'Quantos quilos prontos essa receita rende?':'Quantas unidades essa receita rende?'}</span><input name="yieldQty" inputmode="decimal" placeholder="${product.saleMeasure==='weight'?'Ex.: 2,5':'Ex.: 25'}" value="${e(recipe?.yieldQty??'1')}" required><small>${product.saleMeasure==='weight'?'Informe o peso final pronto em kg. Ex.: 2,5 para dois quilos e meio.':'Para custo por unidade, informe o rendimento total do lote.'}</small></label><div class="field"><span>Ingredientes e quantidades do lote</span><div data-recipe-rows>${rows.map(recipeRow).join('')}</div><button type="button" class="text-button" data-action="add-recipe-row">+ Adicionar ingrediente</button></div>${state.ingredients.length?'':'<div class="explain warning">Cadastre ingredientes primeiro na tela Produtos e ingredientes.</div>'}<p class="inline-note">Use quantidades prontas para uso; se informar perda no ingrediente, ela será considerada uma vez. Para embalagem, cadastre como unidade.</p>${costPanel}<p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Salvar receita</button></div></form>`);
}
function saleProductOptions(selectedId='',oldName='Produto removido'){const missing=selectedId&&!state.products.some(p=>p.id===selectedId);return `${missing?`<option value="${e(selectedId)}" selected>${e(oldName)} · removido</option>`:''}${state.products.map(p=>`<option value="${e(p.id)}" ${p.id===selectedId?'selected':''}>${e(p.name)} · ${money(p.price)}/${p.saleMeasure==='weight'?'kg':'un.'}</option>`).join('')}`;}
function saleExtraRow(item={}){return `<div class="receipt-line sale-extra" data-saved-measure="${e(item.measure||'unit')}"><div class="receipt-line-head"><label class="field"><span>Outro produto</span><select name="saleProduct"><option value="">Selecione o produto</option>${saleProductOptions(item.productId,item.name)}</select></label><button class="icon-button" type="button" data-action="remove-sale-line" aria-label="Remover produto">×</button></div><label class="field"><span data-sale-quantity-label>Quantidade</span><input name="saleQty" value="${e(String(item.quantity||1).replace('.',','))}" inputmode="decimal"><small data-sale-quantity-hint hidden>Ex.: 0,350 kg equivale a 350 g.</small></label></div>`;}
function refreshSaleLabels(form){
 if(!form.elements.quantity)return;
 const apply=(container,input,measure)=>{const weight=measure==='weight';container.querySelector('[data-sale-quantity-label]').textContent=weight?'Quantidade em kg':'Quantidade de unidades';container.querySelector('[data-sale-quantity-hint]').hidden=!weight;input.inputMode=weight?'decimal':'numeric';};
 const product=state.products.find(p=>p.id===form.elements.product?.value),main=form.elements.quantity;apply(main.closest('label'),main,product?(product.saleMeasure||'unit'):(main.dataset.savedMeasure||'unit'));
 for(const row of form.querySelectorAll('.sale-extra')){const p=state.products.find(x=>x.id===row.querySelector('[name="saleProduct"]').value);apply(row,row.querySelector('[name="saleQty"]'),p?(p.saleMeasure||'unit'):(row.dataset.savedMeasure||'unit'));}
}
function saleOverlapMessage(overlap){
 const amount=money(overlap.total);
 return overlap.existingTotal?`Já existe fechamento de vendas nesta data (${amount}). Se esta venda já estiver incluída, não lance novamente.`:`Já há ${overlap.count} venda(s) nesta data, somando ${amount}. Se este total inclui essas vendas, registre apenas a parte que falta.`;
}
function updateDailySaleHint(form){
 const note=form.querySelector('[data-daily-sale-hint]');if(!note)return;
 const overlap=dailySaleOverlap(state.entries,{id:form.dataset.id,date:form.elements.date?.value,description:form.elements.description?.value,declaredTotal:form.elements.dailyTotal?.checked});
 note.hidden=!overlap;if(overlap)note.textContent=saleOverlapMessage(overlap);
}
function updateSaleDraft(form){
 refreshSaleLabels(form);const main=state.products.find(x=>x.id===form.elements.product?.value);if(!main)return;
 const quantity=parseSaleQuantity(form.elements.quantity.value,main.saleMeasure||'unit');if(quantity===null)return;
 const items=[{p:main,q:quantity}];for(const row of form.querySelectorAll('.sale-extra')){const product=state.products.find(x=>x.id===row.querySelector('[name="saleProduct"]').value);if(!product)return;const q=parseSaleQuantity(row.querySelector('[name="saleQty"]').value,product.saleMeasure||'unit');if(q===null)return;items.push({p:product,q});}
 const total=saleAmount(items.map(({p,q})=>({price:p.price,quantity:q,measure:p.saleMeasure||'unit'})));if(total===null)return;
 form.elements.description.value=items.map(({p,q})=>p.name+(p.saleMeasure==='weight'?` · ${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}).format(q)} kg`:q>1?` × ${q}`:'')).join(' + ').slice(0,150);
 form.elements.amount.value=val(total);updateDailySaleHint(form);
}
function updateReceiptTotals(form){const note=form.querySelector('[data-lines-total]');if(!note)return;const inputs=[...form.querySelectorAll('[name="lineAmount"]')],values=inputs.map(x=>parseDecimal(x.value)),valid=values.filter(n=>n!==null&&!Number.isNaN(n)),total=parseDecimal(form.elements.amount?.value);if(!inputs.length){note.textContent='Os itens fazem parte do total desta compra.';return;}if(valid.length!==inputs.length){note.textContent='Confira o valor de cada item para comparar com o total da compra.';return;}const sum=valid.reduce((n,x)=>n+x,0);if(total===null||Number.isNaN(total)){note.textContent=`Itens: ${money(sum)}. Informe o total da compra para comparar.`;return;}const diff=total-sum;note.textContent=`Itens: ${money(sum)} · total da compra: ${money(total)}. ${diff===0?'Os valores conferem.':diff>0?`Faltam ${money(diff)} nos itens; pode haver frete ou itens não detalhados.`:`Os itens somam ${money(-diff)} a mais; pode haver desconto. Os preços dos itens não recebem esse desconto automaticamente.`}`;}
function packageUnitOptions(selected){return [['kg','kg'],['g','g'],['l','L'],['ml','ml'],['un','unidades']].map(([value,label])=>`<option value="${value}" ${selected===value?'selected':''}>${label}</option>`).join('');}
function defaultPackageUnit(ingredient){return ingredient?.kind==='weight'?'kg':ingredient?.kind==='volume'?'l':'un';}
function updateUnitSummary(form){
 const note=form.querySelector('[data-unit-summary]');if(!note)return;
 const qty=parseQuantity(form.elements.buyQty?.value),total=parseDecimal(form.elements.amount?.value),selected=form.elements.buyUnit?.value,unit=form.elements.buyUnit?.selectedOptions?.[0]?.textContent||'unidade';
 const fields=form.querySelector('[data-buy-package]'),label=form.querySelector('[data-buy-price-label]');if(fields)fields.hidden=selected!=='package';if(label)label.textContent=selected==='package'?'Preço por pacote ou caixa (R$) · opcional':'Preço por unidade de medida (R$) · opcional';if(form.elements.unitPrice)form.elements.unitPrice.placeholder=selected==='package'?'Ex.: 10,00 por pacote':'Ex.: 8,00';
 if(!qty||Number.isNaN(qty)||total===null||Number.isNaN(total)){note.textContent='';return;}
 let text=`Pelo total informado: aproximadamente ${money(Math.round(total/qty))} por ${selected==='package'?'pacote ou caixa':unit}.`;
 if(selected==='package'){
  const size=parseQuantity(form.elements.packageSize?.value),packageUnit=form.elements.packageUnit?.value,ingredient=state.ingredients.find(i=>i.id===form.elements.ingredient?.value),result=packageQuantity(qty,size,packageUnit,ingredient?.kind||null);
  if(result){const factor=result.kind==='unit'?1:1000,base=result.kind==='weight'?'kg':result.kind==='volume'?'L':'unidade';text+=` São ${qtyText(result.quantityBase,result.kind)} no total: aproximadamente ${money(Math.round(total/result.quantityBase*factor))} por ${base}.`;}
 }
 note.textContent=text;
}
function matchReceiptRow(row){
 const select=row?.querySelector('[name="lineIngredient"]'),name=row?.querySelector('[name="lineName"]');
 if(!select||!name||select.dataset.userEdited==='true')return;
 select.value=suggestIngredient({name:name.value},state.ingredients,state.ingredientAliases);
 updateReceiptLineUnit(row);
}
function updateReceiptLineUnit(row){
 const select=row?.querySelector('[name="lineIngredient"]'),unit=row?.querySelector('[name="lineUnit"]');
 const ingredient=state.ingredients.find(i=>i.id===select?.value);
 if(!ingredient||!unit)return;
 if(unit.value==='package'){const size=row.querySelector('[name="linePackageSize"]'),packUnit=row.querySelector('[name="linePackageUnit"]');if(size&&packUnit&&!size.value.trim()&&packUnit.dataset.userEdited!=='true')packUnit.value=defaultPackageUnit(ingredient);return;}
 if(unit.dataset.userEdited==='true'||unitInfo[unit.value]?.kind===ingredient.kind)return;
 unit.value=ingredient.kind==='weight'?'kg':ingredient.kind==='volume'?'l':'un';
}
function receiptLineRow(item={}){
 const matched=suggestIngredient(item,state.ingredients,state.ingredientAliases),ingredient=state.ingredients.find(i=>i.id===matched),pack=item.packageInfo;
 const saved=editableQuantity(item.quantityBase,item.unitKind);const unit=pack?'package':item.unit||saved.unit;const qty=pack?.count??(item.quantityBase!=null?saved.value:item.quantity??'');
 return `<div class="receipt-line"><div class="receipt-line-head"><label class="field"><span>Nome do item</span><input name="lineName" maxlength="100" value="${e(item.name||'')}" placeholder="Ex.: Tomate"></label><button type="button" class="icon-button" data-action="remove-receipt-line" aria-label="Remover item">×</button></div><label class="field"><span>Vincular ingrediente · opcional</span><select name="lineIngredient" data-user-edited="${Object.hasOwn(item,'ingredientId')?'true':''}"><option value="">Não vincular</option>${state.ingredients.map(i=>`<option value="${e(i.id)}" ${matched===i.id?'selected':''}>${e(i.name)}</option>`).join('')}</select></label><div class="receipt-line-values"><label class="field"><span>Quantidade</span><input name="lineQty" inputmode="decimal" value="${e(qty)}" placeholder="Ex.: 8"></label><label class="field"><span>Unidade</span><select name="lineUnit" data-user-edited="${item.unit||item.quantityBase!=null?'true':''}">${['kg','g','l','ml','un','package'].map(u=>`<option value="${u}" ${u===unit?'selected':''}>${u==='l'?'L':u==='un'?'un.':u==='package'?'pacotes':u}</option>`).join('')}</select></label><label class="field"><span>Total do item (R$)</span><input name="lineAmount" inputmode="decimal" value="${e(item.amount==null?'':val(item.amount))}" placeholder="Ex.: 64,00"></label></div><div class="field-grid" data-line-package ${pack?'':'hidden'}><label class="field"><span>Conteúdo de cada pacote</span><input name="linePackageSize" inputmode="decimal" placeholder="Ex.: 500" value="${e(pack?.size??'')}"></label><label class="field"><span>Medida do conteúdo</span><select name="linePackageUnit" data-user-edited="${pack?'true':''}">${packageUnitOptions(pack?.unit||defaultPackageUnit(ingredient))}</select></label><p class="inline-note">Informe o conteúdo de um pacote ou caixa. Não convertemos peso em volume ou unidades sem essa informação.</p></div></div>`;
}
function paymentDialog(entry){const paid=paymentsOf(entry),outstanding=remaining(entry),sale=entry.type==='sale';const history=paid.length?paid.map(p=>`<div class="movement"><div class="movement-info"><strong>${money(p.amount)} · ${e(dateText(p.date))}</strong><small>${sale?(p.fee===null?'Taxa não informada':`Taxa: ${money(p.fee)}`):'Pagamento registrado'}</small></div><button type="button" class="icon-button" data-action="remove-payment" data-id="${e(entry.id)}" data-payment="${e(p.id)}" aria-label="Excluir pagamento" ${hasAdjustment(entry)?'hidden':''}>×</button></div>`).join(''):'<p class="subtle">Nenhum recebimento ou pagamento registrado.</p>';openDialog(sale?'Recebimentos':'Pagamentos',`${entry.description} · Total ${money(saleRevenue(entry))} · Falta ${money(outstanding)}`,`<div class="movement-list">${history}</div>${outstanding>0?`<form data-form="payment" data-id="${e(entry.id)}"><div class="field-grid"><label class="field"><span>Valor ${sale?'recebido':'pago'} (R$)</span><input name="amount" inputmode="decimal" value="${e(val(outstanding))}" required></label><label class="field"><span>Data</span><input type="date" name="date" value="${e(todayISO())}" required></label></div>${sale?`<label class="field"><span>Taxa descontada neste recebimento (R$) · opcional</span><input name="fee" inputmode="decimal" placeholder="Ex.: 1,50"><small>Informe zero se não houve taxa. Deixe em branco se não souber.</small></label>`:''}<p class="form-error" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Fechar</button><button class="button primary" type="submit">Registrar ${sale?'recebimento':'pagamento'}</button></div></form>`:`<div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Fechar</button></div>`}`);}
function cancelSaleDialog(entry, wholeOrder=false) {
 const order=state.orders?.find(o=>o.id===entry.orderId);
 wholeOrder ||= order?.status==='cancelled';
 const choice=wholeOrder?'<input type="hidden" name="scope" value="full">':`<label class="field"><span>O que aconteceu?</span><select name="scope"><option value="part">Abater parte do valor</option><option value="full">Cancelar a venda inteira</option></select></label>`;
 openDialog(wholeOrder?'Cancelar encomenda':'Ajustar venda',entry.description,`<form data-form="cancel-sale" data-id="${e(entry.id)}">
   <p>Valor atual da venda <strong>${money(saleRevenue(entry))}</strong></p>${choice}
   <label class="field" data-reduction-field ${wholeOrder?'hidden':''}><span>Valor do abatimento (R$)</span><input name="reduction" inputmode="decimal" placeholder="Ex.: 20,00"></label>
   <p class="explain" data-adjustment-preview aria-live="polite"></p>
   <label class="field"><span>Data do ajuste</span><input type="date" name="date" max="${todayISO()}" value="${todayISO()}" required></label>
   ${totalPaid(entry)?`<label class="field"><span>Dinheiro já devolvido nessa data (R$) · opcional</span><input name="refund" inputmode="decimal" placeholder="0,00"><small>Se vai devolver depois, registre quando o dinheiro sair.</small></label>`:''}
   <p class="inline-note">O abatimento altera o faturamento da data original. ${order?'O abatimento em reais mantém a quantidade encomendada. O cancelamento integral encerra o pedido. ':''}O consumo de ingredientes já registrado é preservado.</p>
   <p class="form-error" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Voltar</button><button class="button primary" type="submit">${wholeOrder?'Confirmar cancelamento':'Confirmar ajuste'}</button></div></form>`);
 updateAdjustmentPreview($('#dialog form'));
}
function updateAdjustmentPreview(form) {
 const entry=state.entries.find(x=>x.id===form.dataset.id);
 if(!entry)return;
 const total=saleRevenue(entry),full=form.elements.scope.value==='full';
 const amount=full?total:parseDecimal(form.elements.reduction.value);
 form.querySelector('[data-reduction-field]').hidden=full;
 const output=form.querySelector('[data-adjustment-preview]');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>total||(!full&&amount===total)){
   output.textContent='Informe uma parte do valor ou escolha cancelar a venda inteira.';return;
 }
 const net=total-amount,received=totalPaid(entry)-totalRefunded(entry);
 output.textContent=`A venda passará a ${money(net)}. Falta receber ${money(Math.max(0,net-received))}. Você pode registrar até ${money(Math.max(0,received-net))} em devoluções.`;
}
function refundDialog(entry) {
 const id=e(entry.id),available=availableRefund(entry);
 const adjustments=reductionsOf(entry).map(r=>`<li>${e(dateText(r.date))} · ${money(r.amount)}</li>`).join('');
 const records=entry.cancellation.refunds.map(r=>{
   const history=(r.history||[]).map(h=>`<li>${e(dateText(h.changedOn))} · antes da correção: ${money(h.amount)} em ${e(dateText(h.date))}. Motivo: ${e(h.reason)}</li>`).join('');
   return `<div class="movement"><div class="movement-info"><strong>${r.amount?money(r.amount):'Registro anulado'}</strong><small>${e(dateText(r.date))}</small>
     ${history?`<details><summary>Histórico de correções</summary><ul>${history}</ul></details>`:''}</div><button type="button" class="text-button" data-action="correct-refund" data-id="${id}" data-refund="${e(r.id)}">Corrigir</button></div>`;
 }).join('');
 openDialog(isCancelled(entry)?'Venda cancelada':'Venda com abatimento',entry.description,`<div class="explain"><strong>Venda original ${money(entry.amount)} · valor atual ${money(saleRevenue(entry))}</strong><br>Recebido ${money(totalPaid(entry))} · devolvido ${money(totalRefunded(entry))}<br>Falta receber ${money(remaining(entry))} · crédito disponível para devolver ${money(available)}</div>
   <details><summary>Ver abatimentos</summary><ul>${adjustments}</ul></details>
   <div class="inline-actions">${remaining(entry)>0?`<button class="button secondary small" data-action="receive-adjusted" data-id="${id}">Registrar recebimento</button>`:''}
   ${!isCancelled(entry)?`<button class="text-button" data-action="cancel-sale" data-id="${id}">Fazer outro ajuste</button>`:''}</div>
   <h3>Devoluções</h3>${records||'<p class="subtle">Nenhuma devolução registrada.</p>'}
   ${available>0?`<form data-form="refund" data-id="${id}">
   <label class="field"><span>Dinheiro já devolvido (R$)</span><input name="amount" inputmode="decimal" required></label>
   <label class="field"><span>Data da devolução</span><input type="date" name="date" value="${todayISO()}" max="${todayISO()}" required></label><p class="form-error" hidden></p>
   <div class="dialog-actions"><button type="button" data-action="close-dialog" class="button secondary">Fechar</button><button type="submit" class="button primary">Registrar devolução</button></div></form>`:''}`);
}
function correctRefundDialog(entry, refund) {
 openDialog('Corrigir devolução',entry.description,`<form data-form="correct-refund" data-id="${e(entry.id)}" data-refund="${e(refund.id)}">
   <p class="explain">Registrado em ${e(dateText(refund.date))} por ${money(refund.amount)}. A correção recalcula o caixa nas datas afetadas e guarda o valor anterior.</p>
   <label class="field"><span>Valor correto (R$)</span><input name="amount" inputmode="decimal" value="${e(val(refund.amount))}" required><small>Informe zero se o registro foi feito por engano.</small></label>
   <label class="field"><span>Data correta da devolução</span><input type="date" name="date" value="${e(refund.date)}" max="${todayISO()}" required></label>
   <label class="field"><span>Motivo da correção</span><input name="reason" maxlength="150" required placeholder="Ex.: digitei 30 em vez de 20"></label>
   <p class="form-error" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="manage-payments" data-id="${e(entry.id)}">Voltar</button><button type="submit" class="button primary">Salvar correção</button></div></form>`);
}
function entryDialog(type,entry=null,defaultDate=todayISO(),ingredientId=null){
 if(hasAdjustment(entry)){refundDialog(entry);return;}
 const t=types[type];if(!t)return;const isExisting=!!entry?.id,isSale=type==='sale',isPurchase=type==='purchase',hasPayments=isExisting&&Array.isArray(entry.payments);const settled=entry?entry.settled:defaultDate<=todayISO();const desc=entry?.description||'';
 const productPicker=isSale&&state.settings.mode==='detail'&&(state.products.length||entry?.productId)?`<label class="field"><span>Produto · opcional</span><select name="product"><option value="">Informar venda manualmente</option>${saleProductOptions(entry?.productId,entry?.saleItems?.[0]?.name||entry?.description)}</select><small>Selecionar produtos preenche descrição e valor. O custo fica guardado nesta venda.${isExisting&&entry?.productId?' Ao editar, ele será preservado, a menos que você troque produtos ou quantidades.':''}</small></label><label class="field"><span data-sale-quantity-label>Quantidade de unidades</span><input name="quantity" value="${e(String(entry?.productQty||1).replace('.',','))}" data-saved-measure="${e(entry?.productMeasure||'unit')}" inputmode="decimal"><small data-sale-quantity-hint hidden>Ex.: 0,350 kg equivale a 350 g.</small></label><details class="receipt-lines-section" ${entry?.saleItems?.length>1?'open':''}><summary>Mais produtos nesta venda · opcional</summary><div data-sale-lines>${(entry?.saleItems||[]).slice(1).map(saleExtraRow).join('')}</div><button type="button" class="text-button" data-action="add-sale-line">+ Adicionar produto</button><p class="inline-note">Os produtos serão somados em uma única venda. Não registre também um total que inclua essas mesmas vendas.</p></details>`:'';
 const selectedId=entry?.ingredientId||ingredientId||'',selectedIng=state.ingredients.find(i=>i.id===selectedId),pack=entry?.packageInfo,saved=editableQuantity(entry?.quantityBase,selectedIng?.kind||'weight'),unit=pack?'package':saved.unit,displayQuantity=pack?.count??saved.value;
 const ingredientPicker=isPurchase&&state.ingredients.length?`<label class="field"><span>Ingrediente · opcional</span><select name="ingredient"><option value="">Compra geral, por exemplo supermercado</option>${state.ingredients.map(i=>`<option value="${e(i.id)}" ${i.id===selectedId?'selected':''}>${e(i.name)}</option>`).join('')}</select><small>Escolha um item individual se quiser atualizar o custo das receitas que o utilizam.</small></label><div class="field-grid"><label class="field"><span>Quantidade comprada</span><input name="buyQty" inputmode="decimal" placeholder="Ex.: 8" value="${e(displayQuantity)}"></label><label class="field"><span>Unidade</span><select name="buyUnit"><option value="kg" ${unit==='kg'?'selected':''}>kg</option><option value="g" ${unit==='g'&&entry?.ingredientId?'selected':''}>g</option><option value="l" ${unit==='l'?'selected':''}>L</option><option value="ml" ${unit==='ml'?'selected':''}>ml</option><option value="un" ${unit==='un'&&selectedIng?'selected':''}>unidade</option><option value="package" ${unit==='package'?'selected':''}>pacotes ou caixas</option></select></label></div><div class="field-grid" data-buy-package ${pack?'':'hidden'}><label class="field"><span>Conteúdo de cada pacote</span><input name="packageSize" inputmode="decimal" placeholder="Ex.: 500" value="${e(pack?.size??'')}"></label><label class="field"><span>Medida do conteúdo</span><select name="packageUnit" data-user-edited="${pack?'true':''}">${packageUnitOptions(pack?.unit||defaultPackageUnit(selectedIng))}</select></label><p class="inline-note">Ex.: uma caixa com 30 unidades ou um pacote de 500 g. Escolha também o ingrediente acima.</p></div><label class="field"><span data-buy-price-label>Preço por unidade de medida (R$) · opcional</span><input name="unitPrice" inputmode="decimal" placeholder="Ex.: 8,00 por kg"><small>Se informar a quantidade e este preço, calculamos o valor total.</small><small data-unit-summary aria-live="polite"></small></label>`:'';
 const selectedCategory=type==='expense'?(entry?.category||suggestExpenseCategory(desc)):'';
 const caption=entry&&!isExisting?'Confira os dados e salve como um novo registro.':type==='withdrawal'?'Registre a saída para você ou para despesas pessoais.':isSale?'O registro da venda é diferente do recebimento.':'Registre o valor e informe se já foi pago.';
 const saleDetails=isSale?`<details class="receipt-lines-section" ${entry?.channel||entry?.paymentMethod?'open':''}><summary>Canal e forma de pagamento · opcional</summary><div class="field-grid"><label class="field"><span>Onde foi a venda?</span><select name="channel">${[['','Não informado'],['direta','Venda direta'],['aplicativo','Aplicativo'],['entrega','Entrega própria'],['outro','Outro']].map(([v,l])=>`<option value="${v}" ${entry?.channel===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="field"><span>Forma combinada</span><select name="paymentMethod">${[['','Não informada'],['pix','Pix'],['dinheiro','Dinheiro'],['debito','Cartão de débito'],['credito','Cartão de crédito'],['outro','Outra']].map(([v,l])=>`<option value="${v}" ${entry?.paymentMethod===v?'selected':''}>${l}</option>`).join('')}</select><small>As taxas precisam ser informadas nos recebimentos.</small></label></div></details>`:'';
 const photo=(isPurchase||type==='expense')?`<div class="receipt-tools"><button type="button" class="button secondary small" data-action="choose-receipt">${icon('camera')} Ler uma nota por foto</button><input type="file" name="receiptFile" accept="image/*" capture="environment" hidden><p class="inline-note" data-ocr-status>A leitura é experimental e a foto fica neste aparelho. Confira todos os dados antes de salvar.</p><img data-ocr-image class="receipt-preview" alt="Foto da nota para conferência" hidden><details data-ocr-details hidden><summary>Ver texto lido da nota</summary><pre class="receipt-text" data-ocr-text></pre></details></div>`:'';
 openDialog(isExisting?'Editar '+t.title.toLowerCase():'Registrar '+t.title.toLowerCase(),caption,`<form data-form="entry" data-type="${type}" data-id="${e(entry?.id||'')}">${photo}${productPicker}${ingredientPicker}${saleDetails}${isPurchase?`<details class="receipt-lines-section" ${entry?.lines?.length?'open':''}><summary>Itens da compra · opcional</summary><p class="inline-note">Revise as sugestões e vincule aos ingredientes para atualizar suas receitas. Eles fazem parte desta compra, sem lançar o valor duas vezes. Quando você salva um vínculo, o site pode sugeri-lo nas próximas notas.</p><div data-receipt-lines>${(entry?.lines||[]).map(receiptLineRow).join('')}</div><button class="text-button" type="button" data-action="add-receipt-line">+ Adicionar item</button><p class="inline-note" data-lines-total aria-live="polite">Os itens fazem parte do total desta compra.</p></details>`:''}<label class="field"><span>${isSale?'Descrição da venda':isPurchase?'O que você comprou?':type==='withdrawal'?'Descrição da retirada':'Qual conta?'}</span><input name="description" maxlength="150" placeholder="${isSale?'Ex.: Vendas do dia':isPurchase?'Ex.: Supermercado':type==='withdrawal'?'Ex.: Retirada pessoal':'Ex.: Conta de energia'}" value="${e(desc||selectedIng?.name||'')}" required></label><div class="field-grid"><label class="field"><span>Valor total (R$)</span><input name="amount" inputmode="decimal" placeholder="Ex.: 150,00" value="${e(val(entry?.amount??null))}" required></label><label class="field"><span>Data ${isSale?'da venda':isPurchase?'da compra':type==='withdrawal'?'da retirada':'da conta'}</span><input type="date" name="date" value="${e(entry?.date||defaultDate)}" required></label></div>${isSale?`<label class="check-row"><input type="checkbox" name="dailyTotal" ${entry?.dailyTotal===true?'checked':''}> Este valor é o total vendido no dia</label><p class="inline-note">Se já registrou vendas individuais, confira para não somar o mesmo valor duas vezes.</p><div class="explain warning" data-daily-sale-hint hidden aria-live="polite"></div>`:''}${isPurchase?`<label class="check-row"><input type="checkbox" name="estimateEligible" ${entry?.estimateEligible===false?'':'checked'}> Compra de insumos, embalagens ou produtos para revenda</label><p class="inline-note">Compras marcadas podem ajudar na estimativa quando você não informa o custo de cada produto.</p>`:''}${type==='expense'?`<label class="field"><span>Categoria da conta · opcional</span><select name="category" data-user-edited="${entry?.category?'true':''}"><option value="">Não informada</option>${expenseCategories.map(([v,l])=>`<option value="${v}" ${selectedCategory===v?'selected':''}>${e(l)}</option>`).join('')}</select><small>Podemos sugerir uma categoria pelo nome; confira e altere se precisar.</small></label><label class="check-row"><input type="checkbox" name="fixedEligible" data-user-edited="${entry?'true':''}" ${entry?.fixedEligible?'checked':''}> Conta fixa mensal (por exemplo, aluguel ou equipe)</label><p class="inline-note">Pode ajudar a estimar os custos fixos se você não informar um total nas metas.</p>`:''}${hasPayments?`<div class="explain">${isSale?'Recebido':'Pago'}: ${money(totalPaid(entry))} · Falta: ${money(remaining(entry))}. <button type="button" class="text-button" data-action="manage-payments" data-id="${e(entry.id)}">Ver / ajustar</button></div>`:`<label class="check-row"><input type="checkbox" name="settled" ${settled?'checked':''}> ${isSale?'Já recebi este valor':'Já paguei / retirei este valor'}</label><div data-settled-field ${settled?'':'hidden'}><label class="field"><span>Data ${isSale?'do recebimento':'do pagamento'}</span><input type="date" name="settledDate" value="${e(entry?.settledDate||entry?.date||defaultDate)}"><small>Para uma data futura, deixe o registro pendente e informe a previsão abaixo.</small></label>${isSale?`<label class="field"><span>Taxa descontada (R$) · opcional</span><input name="initialFee" inputmode="decimal" placeholder="Ex.: 1,50"><small>Informe zero se não houve taxa. Se não souber, deixe vazio.</small></label>`:''}</div>`}<label class="field"><span>${isSale?'Previsão de recebimento':'Vencimento previsto'} · opcional</span><input type="date" name="dueDate" value="${e(entry?.dueDate||(!entry&&defaultDate>todayISO()?defaultDate:''))}"><small>Se estiver pendente, a data aparecerá no calendário.</small></label>${type==='expense'&&!isExisting?`<label class="field"><span>Repetir nos próximos meses · opcional</span><input type="number" name="repeatMonths" min="0" max="12" value="0"><small>As próximas contas serão criadas como pendentes. No máximo 12 meses.</small></label>`:''}<p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">${isExisting?'Salvar alterações':'Salvar registro'}</button></div></form>`);
 if(isPurchase){const form=$('#dialog form[data-form="entry"]');if(form){updateReceiptTotals(form);updateUnitSummary(form);}}
 if(isSale){const form=$('#dialog form[data-form="entry"]');if(form){refreshSaleLabels(form);updateDailySaleHint(form);}}
}
async function commit(mutator){
 if(saving)return false;
 if(activeTeam?.role==='viewer'){notify('Seu acesso à equipe é somente para consulta.');return false;}
 saving=true;
 try{
  const next=structuredClone(state),previous=state.revision??0;
  mutator(next);
  next.revision=previous+1;
  if(!validateState(next))throw new Error('Revise as informações e tente novamente.');
  if(activeTeam){
   activeTeam=await teamDraft(activeTeam.id,draft=>editedDraft(draft,next,previous,makeId()));
  }else await writeState(next,previous);
  state=next;return true;
 }catch(err){notify(`Não foi possível salvar: ${err.message||'tente novamente'}`);return false;}
 finally{saving=false;}
}
function clearDialogPrivacy(){
 pendingEncrypted=null;pendingRestore=null;pendingExportBackup=null;
 for(const field of $('#dialog').querySelectorAll('input[type="password"]'))field.value='';
 if(receiptImageUrl){URL.revokeObjectURL(receiptImageUrl);receiptImageUrl=null;}
 $('#dialog [data-ocr-image]')?.removeAttribute('src');
}
function closeDialog(){if($('#dialog').open)$('#dialog').close();clearDialogPrivacy();}
function parseOptional(input,label){const n=parseDecimal(input);if(Number.isNaN(n))throw new Error(`Confira o valor de ${label}. Use, por exemplo, 45,00.`);return n;}
async function submitForm(form,submitter){
 const data=new FormData(form),kind=form.dataset.form;
 try{
  if(kind.startsWith('team-')){await submitTeamForm(form,data);return;}
  if(kind==='menu-watch'){
   if(!await currentPro())throw new Error('Ative o Pro para acompanhar as margens.');
   const keys=[...menuChannels.map(([id])=>id),'target'];
   const rates=Object.fromEntries(keys.map(key=>[key,parseOptional(data.get(key),'porcentagem')]));
   if(keys.some(id=>!Number.isInteger(rates[id])||rates[id]<0||rates[id]>=10000)||menuChannels.some(([id])=>rates[id]+rates.target>=10000))
    throw new Error('Cada taxa somada à sobra desejada precisa ficar abaixo de 100%.');
   const previous=state.settings.menuWatch?.references??[];
   let references=previous;
   if(submitter?.value==='reference'){
    if(previous.length&&!window.confirm('Trocar as margens de referência pelas de hoje?'))return;
    references=captureMenuReference(analyzeMenu(state,rates,todayISO()));
    if(!references.length)throw new Error('Informe o custo de pelo menos um produto antes de guardar as margens.');
   }
   if(await commit(s=>{s.settings.menuWatch={rates,references};})){closeDialog();render();menuDialog();notify('Margens salvas.');}
   return;
  }
  if(kind==='pro-confirm'){
   const button=form.querySelector('[type=submit]');if(button.disabled)return;
   button.disabled=true;
   try{proPass=await recoverPro(String(data.get('paymentId')));if(!proPass)throw new Error('O pagamento ainda não dá acesso ao Pro.');render();notify('Pro recuperado nesta conta.');}
   finally{button.disabled=false;}
   return;
  }
  if(kind==='pro-pricing'){
   if(!await currentPro())throw new Error('Ative o Pro para exportar comparações.');
   const comparison=updateProPricing(form);if(!comparison)return;
   const {product,price,cost,output}=comparison;
   await downloadCSV(['Produto','Canal','Preço atual (R$)','Custo (R$)','Taxa atual (R$)','Sobra atual (R$)','Preço sugerido (R$)'],
    output.map(item=>[product.name,item.channel,csvMoney(price),csvMoney(cost),csvMoney(item.currentFee),csvMoney(item.currentRemaining),csvMoney(item.suggested)]),
    `cozinha-em-dia-precos-${todayISO()}.csv`);
   return;
  }

  if(kind==='order'){
   const id=form.dataset.id||makeId(),old=(state.orders||[]).find(o=>o.id===id),description=String(data.get('description')||'').trim(),customer=String(data.get('customer')||'').trim(),notes=String(data.get('notes')||'').trim(),deliveryDate=String(data.get('deliveryDate')||''),time=String(data.get('time')||'');
   if(!description)throw new Error('Conte o que foi encomendado.');if(!parseDate(deliveryDate))throw new Error('Informe uma data de entrega válida.');if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Confira o horário informado.');
   const linked=!!old?.saleId,total=linked?old.total:parseOptional(data.get('total'),'valor combinado');if(total!==null&&total<=0)throw new Error('Informe um valor maior que zero ou deixe o valor em branco.');
   const productId=linked?old.productId:String(data.get('orderProduct')||'')||null;let productQty=null,productMeasure=null;
   if(productId){const product=state.products.find(p=>p.id===productId);if(!product)throw new Error('O produto não está mais disponível.');productMeasure=linked?old.productMeasure:(product.saleMeasure||'unit');productQty=linked?old.productQty:parseSaleQuantity(data.get('orderQty'),productMeasure);if(productQty===null)throw new Error(productMeasure==='weight'?'Informe o peso em kg, com até três casas decimais.':'Informe a quantidade inteira de unidades.');}
   const order={id,description,customer,notes,deliveryDate,time,total,status:old?.status||'open',completedDate:old?.completedDate||null,completedAt:old?.completedAt||null,saleId:old?.saleId||null,productId,productQty,productMeasure,created:old?.created||new Date().toISOString()};
   const ok=await commit(s=>{s.orders||=[];const index=s.orders.findIndex(x=>x.id===id);if(index<0)s.orders.push(order);else s.orders[index]=order;if(old?.saleId&&old.deliveryDate!==deliveryDate){const sale=s.entries.find(x=>x.id===old.saleId);if(sale?.dueDate===old.deliveryDate)sale.dueDate=deliveryDate>=sale.date?deliveryDate:null;}});
   if(ok){if(!old)orderFilter='open';closeDialog();render();notify('Encomenda salva neste aparelho.');}return;
  }
  if(['cancel-sale','refund','correct-refund'].includes(kind)){
   const item=state.entries.find(x=>x.id===form.dataset.id);
   const date=String(data.get('date')||'');
   if(!item||!parseDate(date)||date>todayISO())throw new Error('Informe uma data válida que já aconteceu.');
   let next;
   if(kind==='cancel-sale'){
    const full=data.get('scope')==='full',amount=full?saleRevenue(item):parseOptional(data.get('reduction'),'abatimento');
    if(!full&&amount===saleRevenue(item))throw new Error('Para retirar todo o valor, escolha cancelar a venda inteira.');
    const order=state.orders?.find(o=>o.id===item.orderId);
    if(full&&order?.completedDate&&date<order.completedDate)throw new Error('O cancelamento deve ocorrer na entrega registrada ou depois dela.');
    next=cancelSale(item,date,amount);
    const refund=parseOptional(data.get('refund'),'devolução')??0;
    if(refund)next=addRefund(next,{id:makeId(),date,amount:refund});
   }else{
    const amount=parseOptional(data.get('amount'),'devolução');
    next=kind==='refund'?addRefund(item,{id:makeId(),date,amount}):correctRefund(item,form.dataset.refund,{date,amount,reason:String(data.get('reason')||''),changedOn:todayISO()});
   }
   const ok=await commit(s=>{
    const index=s.entries.findIndex(x=>x.id===item.id);
    if(index<0)throw new Error('Venda não encontrada.');
    s.entries[index]=next;
    if(kind==='cancel-sale'&&item.orderId&&isCancelled(next))s.orders.find(o=>o.id===item.orderId).status='cancelled';
   });
   if(ok){
    if(item.orderId&&isCancelled(next))orderFilter='cancelled';
    closeDialog();render();refundDialog(next);
   }
   return;
  }
  if(kind==='order-sale'){
   const order=(state.orders||[]).find(o=>o.id===form.dataset.id);if(!order)throw new Error('Encomenda não encontrada.');
   const amount=parseOptional(data.get('amount'),'venda'),deposit=parseOptional(data.get('deposit'),'sinal')??0,date=String(data.get('date')||''),depositDate=String(data.get('depositDate')||''),sale=orderSale(order,{id:makeId(),date,amount,deposit,depositDate,paymentId:makeId()},{products:state.products,ingredients:state.ingredients,entries:state.entries,adjustments:state.inventoryAdjustments});
   const overlap=dailySaleOverlap(state.entries,{date});if(overlap&&!window.confirm(saleOverlapMessage(overlap)+' Deseja registrar a venda da encomenda assim mesmo?'))return;
   const warning=historyWarning(null,sale);if(warning&&!window.confirm(warning))return;
   const ok=await commit(s=>{const item=s.orders.find(o=>o.id===order.id);if(!item||item.saleId||item.status==='cancelled')throw new Error('A encomenda mudou. Recarregue e confira.');s.entries.push(sale);item.saleId=sale.id;});
   if(ok){closeDialog();render();notify('Venda vinculada à encomenda.');}return;
  }
  if(kind==='order-delivered'){
   const order=(state.orders||[]).find(o=>o.id===form.dataset.id),completedDate=String(data.get('completedDate')||'');if(!order||order.status!=='open')throw new Error('Encomenda não encontrada ou já alterada.');if(!parseDate(completedDate)||completedDate>todayISO())throw new Error('Informe uma data de entrega que já aconteceu.');
   const completedAt=new Date().toISOString(),sale=state.entries.find(x=>x.id===order.saleId),nextSale=sale?{...sale,stockDate:completedDate,stockRecordedAt:completedAt}:null,warning=sale?historyWarning(sale,nextSale):'';if(warning&&!window.confirm(warning))return;
   const ok=await commit(s=>{const item=s.orders.find(o=>o.id===order.id);if(!item||item.status!=='open')throw new Error('A encomenda mudou.');item.status='done';item.completedDate=completedDate;item.completedAt=completedAt;if(item.saleId)Object.assign(s.entries.find(x=>x.id===item.saleId),{stockDate:completedDate,stockRecordedAt:completedAt});});
   if(ok){closeDialog();render();notify('Entrega registrada.');}return;
  }
  if(kind==='pricing'){
   const product=state.products.find(x=>x.id===form.dataset.id);if(!product)throw new Error('Produto não encontrado.');
   const cost=recipeCost(product,state.ingredients,state.entries,todayISO(),state.inventoryAdjustments),fee=parseOptional(data.get('feeRate'),'taxa'),desired=parseOptional(data.get('targetRate'),'sobra desejada');
   if(cost.amount===null)throw new Error('Falta custo para calcular o preço.');
   const result=simulatePrice(cost.amount,product.price,fee,desired);if(result.error)throw new Error(result.error);
   const resultBox=form.querySelector('[data-price-result]');form.querySelector('.form-error').hidden=true;
   resultBox.innerHTML=`<div class="explain"><strong>Preço mínimo estimado: ${money(result.suggested)}</strong><br>Nesse preço, sobra aproximadamente ${money(result.suggestedRemaining)} por ${product.saleMeasure==='weight'?'kg':'unidade'} depois dos custos e das taxas informadas.<br>No preço atual de ${money(product.price)}, sobram ${money(result.currentRemaining)} por ${product.saleMeasure==='weight'?'kg':'unidade'}.${result.currentRemaining<0?' O preço atual não cobre esses valores.':''}</div><p class="inline-note">A sobra ainda precisa cobrir contas fixas e outras despesas. Isto não é lucro líquido; impostos, perdas ou taxas não informadas podem alterar o resultado.</p><button class="button secondary small" type="button" data-action="apply-suggested-price" data-id="${e(product.id)}" data-price="${result.suggested}">Usar preço sugerido</button>`;return;
  }
  if(kind==='movement-filter'){const query=String(data.get('query')||'').trim().slice(0,150),type=String(data.get('type')||''),status=String(data.get('status')||''),from=String(data.get('from')||''),to=String(data.get('to')||''),category=String(data.get('category')||'');if(category&&category!=='none'&&!expenseCategoryKeys.has(category))throw new Error('Confira a categoria escolhida.');if((from&&!parseDate(from))||(to&&!parseDate(to))||(from&&to&&from>to))throw new Error('Confira as datas da busca.');movementFilters={query,type,status,from,to,category};movementLimit=40;render();return;}
  if(kind==='backup-encrypted'){const password=String(data.get('password')||''),confirmation=String(data.get('confirm')||'');if(password!==confirmation)throw new Error('As senhas não são iguais.');const result=await makeBackupFile(pendingExportBackup||backupPayload(),password);if(form.isConnected&&$('#dialog').open){await saveBackupFile(result,'-protegido');if(form.isConnected)closeDialog();}return;}
  if(kind==='backup-unlock'){if(!pendingEncrypted)throw new Error('Selecione o arquivo novamente.');const {payload}=await openBackupFile(pendingEncrypted,String(data.get('password')||''));if(form.isConnected)await restorePayload(payload);return;}
  if(kind==='onboard'||kind==='settings'){const name=String(data.get('name')||'').trim();const mode=String(data.get('mode')||'simple');if(!name)throw new Error('Informe o nome do seu negócio.');const ok=await commit(s=>{s.settings.name=name;s.settings.mode=mode});if(ok){closeDialog();render();notify('Informações salvas neste aparelho.');if(kind==='onboard'&&navigator.storage?.persist)navigator.storage.persist().catch(()=>{});}return;}
  if(kind==='daily-goal'){
   const target=parseOptional(data.get('target'),'meta de vendas');
   if(target===null||target<=0)throw new Error('Informe uma meta maior que zero.');
   const ok=await commit(s=>{s.settings.dailySalesGoal=target;});if(ok){closeDialog();render();notify('Meta de vendas salva.');}return;
  }
  if(kind==='goals'){
   const fixed=parseOptional(data.get('fixed'),'despesas fixas'),rate=parseOptional(data.get('rate'),'porcentagem'),owner=parseOptional(data.get('owner'),'retirada'),profit=parseOptional(data.get('profit'),'lucro desejado');
   const dayText=String(data.get('days')||'').trim(),days=dayText?Number(dayText):null;const capacityText=String(data.get('capacityUnits')||'').trim(),capacityUnits=capacityText?Number(capacityText):null,capacityPrice=parseOptional(data.get('capacityPrice'),'preço médio');if(capacityUnits!==null&&(!Number.isInteger(capacityUnits)||capacityUnits<1||capacityUnits>100000))throw new Error('Informe uma capacidade válida de unidades por dia.');if(capacityPrice!==null&&(capacityPrice<1||capacityPrice>100000000))throw new Error('Informe um preço médio maior que zero.');
   if(days!==null&&(!Number.isInteger(days)||days<1||days>31))throw new Error('Informe entre 1 e 31 dias de funcionamento.');
   if(rate!==null&&rate>=10000)throw new Error('O custo precisa ser menor que R$ 100 a cada R$ 100 vendidos.');
   const ok=await commit(s=>Object.assign(s.settings,{fixedMonthly:fixed,variableRate:rate,days,openWeekdays:data.getAll('weekday').length?data.getAll('weekday').map(Number):null,ownerGoal:owner,profitGoal:profit,capacityUnits,capacityPrice}));if(ok){closeDialog();render();notify('Metas salvas.');}return;
  }
  if(kind==='cash'){const openingBalance=parseOptional(data.get('openingBalance'),'saldo inicial'),openingDate=String(data.get('openingDate')||'');if(openingBalance===null||!parseDate(openingDate))throw new Error('Informe o saldo e uma data válida.');const ok=await commit(s=>{s.settings.openingBalance=openingBalance;s.settings.openingDate=openingDate;});if(ok){closeDialog();render();notify('Saldo inicial salvo.');}return;}
  if(kind==='stock'){const ing=state.ingredients.find(i=>i.id===form.dataset.ingredient),id=form.dataset.id||makeId(),action=form.dataset.kind,raw=String(data.get('qty')||'').trim(),qty=/^0+(?:[.,]0{1,3})?$/.test(raw)?0:parseQuantity(raw),unit=unitInfo[String(data.get('unit'))],date=String(data.get('date')||''),note=String(data.get('note')||'').trim();if(!ing||!unit||unit.kind!==ing.kind||qty===null||Number.isNaN(qty)||qty<0||(action==='loss'&&qty===0))throw new Error('Confira a quantidade e a unidade.');if(!parseDate(date))throw new Error('Informe uma data válida.');const totalCost=action==='count'?parseOptional(data.get('totalCost'),'valor do estoque'):null;if(totalCost!==null&&qty===0&&totalCost!==0)throw new Error('Uma contagem de zero deve ter valor zero ou ficar em branco.');const old=state.inventoryAdjustments.find(x=>x.id===id),item={id,ingredientId:ing.id,kind:action,date,qtyBase:Math.round(qty*unit.factor*1000)/1000,note,created:old?.created||new Date().toISOString()};if(totalCost!==null)item.totalCost=totalCost;const warning=historyWarning(old,item);if(warning&&!window.confirm(warning))return;const ok=await commit(s=>{const index=s.inventoryAdjustments.findIndex(x=>x.id===id);if(index<0)s.inventoryAdjustments.push(item);else s.inventoryAdjustments[index]=item});if(ok){closeDialog();render();notify('Estoque atualizado.');}return;}
  if(kind==='payment'){const id=form.dataset.id,item=state.entries.find(x=>x.id===id),amount=parseOptional(data.get('amount'),'valor'),date=String(data.get('date')||''),fee=item?.type==='sale'?parseOptional(data.get('fee'),'taxa'):0;if(!item)throw new Error('Lançamento não encontrado.');if(!amount||amount>remaining(item))throw new Error('O valor deve ser maior que zero e não pode ultrapassar o saldo pendente.');const dateError=recordedPaymentDateError(date,item.date);if(dateError)throw new Error(dateError);if(fee!==null&&fee>amount)throw new Error('A taxa não pode ser maior que o valor recebido.');const pay=[...paymentsOf(item),{id:makeId(),date,amount,fee}];const ok=await commit(s=>{const index=s.entries.findIndex(x=>x.id===id);s.entries[index]=applyPayments(s.entries[index],pay)});if(ok){closeDialog();render();notify(item.type==='sale'?'Recebimento registrado.':'Pagamento registrado.');}return;}
  if(kind==='product'){const name=String(data.get('name')||'').trim(),price=parseOptional(data.get('price'),'preço'),cost=parseOptional(data.get('cost'),'custo');if(!name)throw new Error('Informe o nome do produto.');if(price===null||price<=0)throw new Error('Informe um preço de venda maior que zero.');const id=form.dataset.id||makeId(),old=state.products.find(x=>x.id===id),measure=String(data.get('saleMeasure')||old?.saleMeasure||'unit');if(!['unit','weight'].includes(measure))throw new Error('Confira a forma de venda.');const used=old&&(old.recipe?.components?.length||state.entries.some(x=>x.productId===id||x.saleItems?.some(item=>item.productId===id))||(state.orders||[]).some(o=>o.productId===id));if(used&&measure!==(old.saleMeasure||'unit'))throw new Error('A forma de venda não pode mudar depois do uso.');
   const channelPrices={};
   for(const [key,label] of menuChannels){const amount=parseOptional(data.get(key+'Price'),label);if(amount!==null){if(!Number.isSafeInteger(amount)||amount<=0||amount>100000000000)throw new Error('Confira o preço em '+label+'.');channelPrices[key]=amount;}}
   const ok=await commit(s=>{const p={...(s.products.find(x=>x.id===id)||{}),id,name,price,cost,saleMeasure:measure};if(Object.keys(channelPrices).length)p.channelPrices=channelPrices;else delete p.channelPrices;const index=s.products.findIndex(x=>x.id===id);if(index<0)s.products.push(p);else s.products[index]=p;});if(ok){closeDialog();render();notify('Produto salvo.');}return;}
  if(kind==='ingredient'){
   const name=String(data.get('name')||'').trim(),id=form.dataset.id||makeId(),old=state.ingredients.find(i=>i.id===id),kindValue=String(data.get('kind')||old?.kind||''),loss=parseOptional(data.get('loss'),'perda');
   if(!name)throw new Error('Informe o nome do ingrediente.');if(!['weight','volume','unit'].includes(kindValue))throw new Error('Escolha como o ingrediente é medido.');if(loss!==null&&loss>=10000)throw new Error('A perda precisa ser menor que 100%.');
   const ing={...(old||{}),id,name,kind:kindValue,yieldRate:loss===null?null:10000-loss};if(old&&old.kind!==kindValue)delete ing.supplierReference;const minRaw=String(data.get('minQty')||'').trim();delete ing.minStockBase;if(minRaw){const min=/^0+(?:[.,]0{1,3})?$/.test(minRaw)?0:parseQuantity(minRaw),unit=unitInfo[String(data.get('minUnit')||'')];if(min===null||Number.isNaN(min)||!unit||unit.kind!==kindValue)throw new Error('Confira a quantidade mínima e escolha uma medida do mesmo tipo do ingrediente.');const base=Math.round(min*unit.factor*1000)/1000;if(!Number.isFinite(base)||base<0||base>1e10)throw new Error('Confira o limite de estoque informado.');ing.minStockBase=base;}const ok=await commit(s=>{const index=s.ingredients.findIndex(i=>i.id===id);if(index<0)s.ingredients.push(ing);else s.ingredients[index]=ing;});if(ok){closeDialog();render();notify('Ingrediente salvo.');}return;
  }
  if(kind==='recipe'){
   const id=form.dataset.id,yieldQty=parseQuantity(data.get('yieldQty'));if(!yieldQty||Number.isNaN(yieldQty)||yieldQty>100000)throw new Error('Informe um rendimento válido para a receita.');
   const ingredientIds=data.getAll('recipeIngredient'),quantities=data.getAll('recipeQty'),units=data.getAll('recipeUnit'),components=[];
   for(let j=0;j<ingredientIds.length;j++){const ing=state.ingredients.find(x=>x.id===ingredientIds[j]),qty=parseQuantity(quantities[j]),unit=unitInfo[String(units[j])];if(!ingredientIds[j]&&!quantities[j])continue;if(!ing||!qty||Number.isNaN(qty)||!unit||unit.kind!==ing.kind)throw new Error('Confira o ingrediente, a quantidade e a unidade de cada linha.');components.push({ingredientId:ing.id,qtyBase:Math.round(qty*unit.factor*1000)/1000});}
   if(!components.length)throw new Error('Adicione pelo menos um ingrediente à receita.');
   const ok=await commit(s=>{const product=s.products.find(x=>x.id===id);if(!product)throw new Error('Produto não encontrado.');product.recipe={yieldQty,components};});if(ok){closeDialog();render();notify('Receita salva.');}return;
  }
  if(kind==='entry'){
   const type=form.dataset.type,id=form.dataset.id||makeId(),existing=state.entries.find(x=>x.id===id);if(hasAdjustment(existing))throw new Error('Use Ver acerto para ajustar esta venda.');const hasPayments=Array.isArray(existing?.payments),description=String(data.get('description')||'').trim(),amount=parseOptional(data.get('amount'),'valor'),date=String(data.get('date')||''),settled=hasPayments?existing.settled:data.has('settled'),settledDate=settled?(hasPayments?existing.settledDate:String(data.get('settledDate')||'')):null,dueDate=String(data.get('dueDate')||'')||null;
   if(!description)throw new Error('Descreva este registro.');if(amount===null||amount<=0)throw new Error('Informe um valor maior que zero.');if(!parseDate(date))throw new Error('Informe uma data válida.');if(dueDate&&!parseDate(dueDate))throw new Error('Informe um vencimento válido.');if(settled&&!parseDate(settledDate))throw new Error('Informe a data do pagamento ou recebimento.');if(settled&&settledDate<date)throw new Error('A data do pagamento ou recebimento deve ser igual ou posterior à data do registro.');if(settled&&!hasPayments&&(!existing||existing.settledDate!==settledDate)){const dateError=recordedPaymentDateError(settledDate,date);if(dateError)throw new Error(dateError);}
   const old=existing,entry={...old,id,type,description,amount,date,settled,settledDate,dueDate,created:old?.created||new Date().toISOString()};if(hasPayments){if(totalPaid(old)>amount)throw new Error('O valor é menor do que os pagamentos já registrados. Ajuste os pagamentos primeiro.');if(old.payments.some(p=>p.date<date))throw new Error('A data não pode ser posterior a um pagamento já registrado.');Object.assign(entry,applyPayments(entry,old.payments));}else if(type==='sale'&&settled&&data.get('initialFee')){const fee=parseOptional(data.get('initialFee'),'taxa');if(fee>amount)throw new Error('A taxa não pode ser maior que o valor da venda.');Object.assign(entry,applyPayments(entry,[{id:makeId(),date:settledDate,amount,fee}]));}const repeatMonths=Number(data.get('repeatMonths')||0);if(!Number.isInteger(repeatMonths)||repeatMonths<0||repeatMonths>12)throw new Error('Escolha de 0 a 12 meses para repetir.');
   if(type==='expense'){entry.fixedEligible=data.has('fixedEligible');const category=String(data.get('category')||'');if(category&&!expenseCategoryKeys.has(category))throw new Error('Confira a categoria da conta.');if(category)entry.category=category;else delete entry.category;}
   if(type==='purchase'){delete entry.ingredientId;delete entry.quantityBase;delete entry.lines;delete entry.packageInfo;
    entry.estimateEligible=data.has('estimateEligible');const ingredientId=String(data.get('ingredient')||''),buyUnit=String(data.get('buyUnit')||'');
    if(buyUnit==='package'&&!ingredientId)throw new Error('Escolha o ingrediente da compra para informar pacotes ou caixas.');
    if(ingredientId){const ing=state.ingredients.find(x=>x.id===ingredientId),qty=parseQuantity(data.get('buyQty'));if(!ing||!qty||Number.isNaN(qty))throw new Error('Confira o ingrediente e a quantidade da compra.');entry.ingredientId=ingredientId;
     if(buyUnit==='package'){const size=parseQuantity(data.get('packageSize')),unit=String(data.get('packageUnit')||''),result=packageQuantity(qty,size,unit,ing.kind);if(!result)throw new Error('Confira a quantidade, o conteúdo e a medida de cada pacote. A medida precisa corresponder ao ingrediente.');entry.quantityBase=result.quantityBase;entry.packageInfo={count:qty,size,unit};}
     else {const unit=unitInfo[buyUnit];if(!unit||unit.kind!==ing.kind)throw new Error('Confira a unidade da compra: ela precisa corresponder ao ingrediente.');entry.quantityBase=Math.round(qty*unit.factor*1000)/1000;}
    }
    const names=data.getAll('lineName'),lineIngredients=data.getAll('lineIngredient'),lineQty=data.getAll('lineQty'),lineUnits=data.getAll('lineUnit'),lineAmounts=data.getAll('lineAmount'),packageSizes=data.getAll('linePackageSize'),packageUnits=data.getAll('linePackageUnit'),lines=[];
    for(let j=0;j<names.length;j++){
     const name=String(names[j]||'').trim(),ingredient=String(lineIngredients[j]||'')||null,qty=parseQuantity(lineQty[j]),unitName=String(lineUnits[j]||''),unit=unitInfo[unitName],lineAmount=parseOptional(lineAmounts[j],'valor do item');
     if(!name&&!ingredient&&!lineQty[j]&&lineAmount===null)continue;
     if(!name||lineAmount===null||lineAmount<=0)throw new Error('Informe o nome e o valor total de cada item da compra.');if(Number.isNaN(qty))throw new Error('Confira a quantidade de cada item.');
     const ing=ingredient?state.ingredients.find(i=>i.id===ingredient):null;if(ingredient&&!ing)throw new Error('Confira o ingrediente vinculado a cada item.');
     let quantityBase=null,unitKind=null,packageInfo;
     if(unitName==='package'){const size=parseQuantity(packageSizes[j]),packUnit=String(packageUnits[j]||''),result=packageQuantity(qty,size,packUnit,ing?.kind||null);if(!result)throw new Error('Confira quantos pacotes há, o conteúdo de cada um e a medida do item.');quantityBase=result.quantityBase;unitKind=result.kind;packageInfo={count:qty,size,unit:packUnit};}
     else {if(ingredient&&(!qty||!unit||unit.kind!==ing.kind))throw new Error('Para vincular um ingrediente, confira a quantidade e a unidade do item.');quantityBase=qty&&unit?Math.round(qty*unit.factor*1000)/1000:null;unitKind=qty&&unit?unit.kind:null;}
     const line={name,ingredientId:ingredient,amount:lineAmount,quantityBase,unitKind};if(packageInfo)line.packageInfo=packageInfo;lines.push(line);
    }
    if(lines.length&&ingredientId)throw new Error('Para evitar duplicação, escolha um ingrediente no início OU detalhe os itens da compra.');
    if(lines.reduce((n,l)=>n+l.amount,0)>amount&&!window.confirm('Os itens somam mais do que o total da compra. Os preços dos ingredientes serão calculados pelos valores de cada item, sem distribuir descontos. Deseja salvar assim?'))return;
    if(lines.length)entry.lines=lines;
   }
   if(type==='sale'){
    entry.channel=String(data.get('channel')||'');entry.paymentMethod=String(data.get('paymentMethod')||'');
    if(form.elements.product){
     const productId=String(data.get('product')||''),ids=data.getAll('saleProduct'),quantities=data.getAll('saleQty'),previous=old?.saleItems||((old?.productId)?[{productId:old.productId,quantity:old.productQty,measure:old.productMeasure||'unit'}]:[]),raw=[];
     if(productId)raw.push({productId,value:data.get('quantity')});
     for(let j=0;j<ids.length;j++){if(!ids[j])throw new Error('Escolha ou remova cada produto adicional.');raw.push({productId:String(ids[j]),value:quantities[j]});}
     if(!productId&&raw.length)throw new Error('Escolha primeiro o produto principal.');if(raw.length>100)throw new Error('Confira a quantidade de produtos.');
     const chosen=raw.map((item,index)=>{const product=state.products.find(p=>p.id===item.productId),prev=previous[index],measure=product?(product.saleMeasure||'unit'):(prev?.productId===item.productId?(prev.measure||'unit'):'unit'),quantity=parseSaleQuantity(item.value,measure);if(quantity===null)throw new Error(measure==='weight'?'Informe o peso em kg, com até três casas decimais.':'Informe uma quantidade inteira de unidades.');return {productId:item.productId,quantity,measure};});
     if(!chosen.length){delete entry.productId;delete entry.productQty;delete entry.productMeasure;delete entry.saleItems;delete entry.costSnapshot;delete entry.stockSnapshot;}
     else{const unchanged=previous.length===chosen.length&&chosen.every((x,i)=>x.productId===previous[i].productId&&x.quantity===previous[i].quantity&&x.measure===(previous[i].measure||'unit'));entry.productId=productId;entry.productQty=chosen[0].quantity;entry.productMeasure=chosen[0].measure;
      if(!unchanged){const products=chosen.map(x=>state.products.find(p=>p.id===x.productId));if(products.some(x=>!x))throw new Error('Um produto foi removido. Escolha produtos cadastrados para alterar esta venda.');const snapshots=bundleSnapshots(chosen,state.products,state.ingredients,state.entries.filter(x=>x.id!==id),state.inventoryAdjustments,date);entry.costSnapshot=snapshots.costSnapshot;entry.stockSnapshot=snapshots.stockSnapshot;if(entry.costSnapshot!==null&&entry.costSnapshot>100000000000)throw new Error('O custo da venda é muito alto.');entry.saleItems=chosen.map((x,i)=>({...x,name:products[i].name,unitPrice:products[i].price}));}if(chosen.length===1)delete entry.saleItems;
     }
    }
   }
   if(type==='sale'){const declaredTotal=data.has('dailyTotal');if(declaredTotal)entry.dailyTotal=true;else delete entry.dailyTotal;const overlap=dailySaleOverlap(state.entries,{id:old?.id,date,description,declaredTotal});const changed=!old||old.date!==date||old.amount!==amount||old.description!==description||declaredTotal!==(old.dailyTotal===true);if(overlap&&changed&&!window.confirm(saleOverlapMessage(overlap)+' Deseja salvar assim mesmo?'))return;}
   const historyNote=historyWarning(old,entry);if(historyNote&&!window.confirm(historyNote))return;
   if(type==='purchase'&&!old&&form.dataset.fromReceipt==='true'&&state.entries.some(x=>x.type==='purchase'&&x.date===date&&x.amount===amount)){if(!window.confirm('Já existe uma compra com o mesmo valor e data. Confira se esta nota já foi registrada. Salvar mesmo assim?'))return;}
   const ok=await commit(s=>{if(type==='purchase'&&entry.lines?.length)s.ingredientAliases=learnReceiptMappings(s.ingredientAliases,entry.lines);const index=s.entries.findIndex(x=>x.id===id);if(index<0){s.entries.push(entry);if(type==='expense')for(let k=1;k<=repeatMonths;k++){const nextDate=addMonthsClamped(date,k),nextDue=addMonthsClamped(dueDate||date,k);s.entries.push({...entry,id:makeId(),date:nextDate,dueDate:nextDue,settled:false,settledDate:null});}}else s.entries[index]=entry;});if(ok){closeDialog();render();notify(`${types[type].title} salva neste aparelho.`);}return;
  }

 }catch(err){formError(form,err.message||'Confira os dados e tente novamente.');}
}
let receiptImageUrl=null;
async function scanReceipt(file,form){
 if(!file)return;const status=form.querySelector('[data-ocr-status]'),button=form.querySelector('[data-action="choose-receipt"]'),preview=form.querySelector('[data-ocr-image]');
 try{
  if(!file.type.startsWith('image/')||file.size>12000000)throw new Error('Escolha uma imagem de até 12 MB.');
  if(!window.caches)throw new Error('A leitura de fotos precisa de um navegador com armazenamento local. Você pode registrar a compra manualmente.');
  if(receiptImageUrl)URL.revokeObjectURL(receiptImageUrl);receiptImageUrl=URL.createObjectURL(file);preview.src=receiptImageUrl;preview.hidden=false;button.disabled=true;
  const text=await recognizeReceipt(file,message=>{if(form.isConnected)status.textContent=message;});if(!form.isConnected)return;
  const hints=receiptHints(text),items=receiptItems(text),details=form.querySelector('[data-ocr-details]');form.dataset.fromReceipt='true';form.querySelector('[data-ocr-text]').textContent=text||'Nenhum texto reconhecido.';details.hidden=false;
  const updates=[];if(hints.total!==null&&!form.elements.amount.value.trim()){form.elements.amount.value=val(hints.total);updates.push('valor total');}
  if(hints.date&&!form.elements.date.dataset.userEdited){const prev=form.elements.date.value;form.elements.date.value=hints.date;if(form.elements.settledDate?.value===prev)form.elements.settledDate.value=hints.date;updates.push('data');}
  if(!form.elements.description.value.trim())form.elements.description.value=form.dataset.type==='expense'?'Conta por foto':'Compra por nota';
  const linesBox=form.querySelector('[data-receipt-lines]');if(linesBox&&items.length&&!linesBox.children.length){linesBox.innerHTML=items.map(receiptLineRow).join('');linesBox.closest('details').open=true;updateReceiptTotals(form);updates.push(`${items.length} item(ns) para revisão`);}
  if(form.dataset.type==='expense'&&!form.dataset.id&&!form.elements.settled.dataset.userEdited){form.elements.settled.checked=false;form.querySelector('[data-settled-field]').hidden=true;updates.push('situação de pagamento pendente');}
  status.textContent=updates.length?`Sugestão preenchida: ${updates.join(' e ')}. Confira a foto e todos os campos antes de salvar.`:'Não foi possível sugerir dados com segurança. Confira o texto e preencha os campos.';
 }catch(err){if(form.isConnected)status.textContent=`Não foi possível concluir a leitura. Confira a conexão na primeira preparação e registre manualmente. ${err.message||''}`;}
 finally{if(form.isConnected)button.disabled=false;}
}
function csvCell(value){let s=String(value??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
async function downloadCSV(headers,records,name){
 const data='\ufeff'+[headers,...records].map(row=>row.map(csvCell).join(';')).join('\r\n');
 try{if(await saveLocalFile(new Blob([data],{type:'text/csv;charset=utf-8'}),name))notify('Arquivo do período preparado.');}
 catch(err){notify(err.message);}
}
const csvMoney=value=>(value/100).toFixed(2).replace('.',',');
const REPORT_PAGE_SIZE=25;
let reportView=null;

function reportTable(sheet,rows){
  return `<div class="report-scroll" tabindex="0" role="region" aria-label="${e(sheet.name)} em planilha">
    <table class="report-table"><thead><tr>${sheet.headers.map(title=>`<th scope="col">${e(title)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row=>`<tr>${row.map(value=>typeof value==='number'?`<td class="report-number">${money(Math.round(value*100))}</td>`:`<td>${e(value??'')}</td>`).join('')}</tr>`).join('')}</tbody></table>
  </div>`;
}

function reportDialog(){
  reportView={bounds:periodBounds(period,anchor),page:0,report:null};
  openDialog('Planilha e compartilhamento',periodLabel(period,anchor),`
    <label class="field"><span>Quais dados quer mostrar?</span><select data-report-kind>
      <option value="summary">Resumo do período</option><option value="entries">Lançamentos</option><option value="cash">Entradas e saídas</option>
    </select></label>
    <label class="report-descriptions" data-report-descriptions hidden>
      <input type="checkbox"> Incluir as descrições dos lançamentos
    </label>
    <p class="inline-note">O resumo envia os totais. Nas listas, você escolhe se quer incluir as descrições antes de compartilhar.</p>
    <div class="report-preview" data-report-preview></div>
    <p class="inline-note" data-report-status role="status"></p>
    <div class="inline-actions report-buttons">
      <button type="button" class="button primary" data-action="share-report">Compartilhar</button>
      <button type="button" class="button secondary" data-action="copy-report">Copiar resumo</button>
      <button type="button" class="button secondary" data-action="download-report" data-format="xlsx">Excel (.xlsx)</button>
      <button type="button" class="button secondary" data-action="download-report" data-format="csv">CSV</button>
      ${runningInAndroid?'':'<button type="button" class="button secondary" data-action="print-report">Imprimir ou salvar PDF</button>'}
    </div>
    <div data-report-copy hidden><label class="field"><span>Resumo pronto para copiar</span><textarea readonly rows="5"></textarea></label></div>`);
  $('#dialog').classList.add('wide-report');
  updateReportDialog();
}

function updateReportDialog(){
  const kind=$('[data-report-kind]').value, choices=$('[data-report-descriptions]');
  choices.hidden=kind==='summary';
  reportView.report=makePeriodReport(state.entries,reportView.bounds,state.settings.name,kind,
    !choices.hidden&&choices.querySelector('input').checked);
  renderReportPreview();
}

function renderReportPreview(){
  const {report,page}=reportView, {sheet}=report;
  const first=page*REPORT_PAGE_SIZE, rows=sheet.rows.slice(first,first+REPORT_PAGE_SIZE);
  const controls=sheet.rows.length>REPORT_PAGE_SIZE?`<div class="report-page">
    <button type="button" class="button secondary small" data-action="report-page" data-step="-1" ${first?'':'disabled'}>Anterior</button>
    <span>${first+1} a ${first+rows.length} de ${sheet.rows.length}</span>
    <button type="button" class="button secondary small" data-action="report-page" data-step="1" ${first+rows.length<sheet.rows.length?'':'disabled'}>Próxima</button>
  </div>`:'';
  $('[data-report-preview]').innerHTML=`<p class="subtle">${e(report.period)}</p>${rows.length?reportTable(sheet,rows):'<p>Nenhum registro neste período.</p>'}${controls}`;
  $('[data-report-copy]').hidden=true;
  $('[data-report-status]').textContent='';
}

async function copyPeriodReport(report){
  try{
    await navigator.clipboard.writeText(report.message);
    $('[data-report-status]').textContent='Resumo copiado.';
  }catch{
    const panel=$('[data-report-copy]');
    if(!panel)return;
    panel.hidden=false;
    const field=panel.querySelector('textarea');
    field.value=report.message;
    field.focus();field.select();
  }
}

function printPeriodReport(report){
  const status=$('[data-report-status]');
  if(report.sheet.rows.length>400){
    status.textContent='Para mais de 400 linhas, baixe a planilha Excel ou CSV.';
    return;
  }
  $('#period-print')?.remove();
  const panel=document.createElement('section');
  panel.id='period-print';
  panel.innerHTML=`<h1>${e(report.name)}</h1><h2>${e(report.sheet.name)}</h2><p>${e(report.period)}</p>
    ${reportTable(report.sheet,report.sheet.rows)}<ul>${report.notes.map(note=>`<li>${e(note)}</li>`).join('')}</ul>`;
  document.body.append(panel);
  window.addEventListener('afterprint',()=>panel.remove(),{once:true});
  window.print();
}

async function sharePeriodReport(report){
  if(report.sheet===report.summary){
    if(navigator.share){await navigator.share({title:'Resumo do Cozinha em Dia',text:report.message});return;}
    await copyPeriodReport(report);return;
  }
  const blob=reportWorkbook(report);
  const filename=report.filename+'.xlsx';
  const files=[new File([blob],filename,{type:blob.type})];
  if(navigator.canShare?.({files})){await navigator.share({files,title:'Relatório do Cozinha em Dia'});return;}
  if(await saveLocalFile(blob,filename)){
    const status=$('[data-report-status]');
    if(status)status.textContent='Planilha pronta para enviar pelo aplicativo que preferir.';
  }
}


function backupPayload(data=state){return {format:'cozinha-em-dia-backup',version:1,exportedAt:new Date().toISOString(),data};}
async function saveBackupFile({blob,extension},suffix=''){
 if(await saveLocalFile(blob,`cozinha-em-dia-backup${suffix}-${todayISO()}.${extension}`))notify('Backup preparado.');
}
async function downloadBackup(button){button.disabled=true;try{await saveBackupFile(await makeBackupFile(backupPayload()));}catch(err){openDialog('Não foi possível criar a cópia','Seus registros continuam neste aparelho.',`<p class="explain warning">${e(err.message||'Tente novamente.')}</p><div class="dialog-actions"><button class="button primary" type="button" data-action="close-dialog">Entendi</button></div>`);}finally{button.disabled=false;}}
let pendingEncrypted=null,pendingRestore=null,pendingExportBackup=null;
function backupPasswordDialog(draft){
 pendingExportBackup=draft?backupPayload(draft):null;
 openDialog('Proteger backup com senha','Guarde a senha em local seguro. Sem ela, não será possível abrir a cópia.',`<form data-form="backup-encrypted"><label class="field"><span>Senha da cópia</span><input type="password" name="password" minlength="8" autocomplete="new-password" required><small>Use uma frase longa e exclusiva, com pelo menos 8 caracteres.</small></label><label class="field"><span>Repita a senha</span><input type="password" name="confirm" autocomplete="new-password" required></label><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Proteger e baixar</button></div></form>`);}
function unlockBackupDialog(){openDialog('Abrir backup protegido','Digite a senha usada quando criou a cópia.',`<form data-form="backup-unlock"><label class="field"><span>Senha da cópia</span><input type="password" name="password" autocomplete="current-password" required></label><p class="form-error" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Abrir cópia</button></div></form>`);}
async function restorePayload(obj){
 const info=inspectBackupPayload(obj);closeDialog();pendingRestore=obj;
 openDialog('Confirmar restauração','Confira a cópia antes de substituir os dados deste aparelho.',`<div class="explain warning"><strong>Os dados atuais deste navegador serão substituídos.</strong><br>Se precisar mantê-los, cancele e salve um backup antes de continuar.</div><p class="subtle"><strong>${e(info.name||'Negócio sem nome')}</strong><br>${info.entries} lançamento(s) · ${info.orders} encomenda(s) · ${info.products} produto(s) · ${info.ingredients} ingrediente(s).</p><p class="form-error" data-restore-error hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="button" data-action="confirm-restore">Restaurar esta cópia</button></div>`);return true;
}
async function confirmRestore(){
 if(!pendingRestore||saving)return;if(activeTeam){notify('Abra seu negócio local para restaurar uma cópia.');return;}saving=true;const payload=pendingRestore;
 try{const restored=await restoreValidatedBackup(payload,state.revision??0);state=restored;anchor=todayISO();route='inicio';location.hash='inicio';closeDialog();render();notify('Backup restaurado neste aparelho.');}
 catch(err){const error=$('[data-restore-error]');if(error){error.hidden=false;error.textContent=err.message||'Não foi possível restaurar a cópia.';}else notify('Não foi possível restaurar a cópia.');}
 finally{saving=false;}
}
async function restoreBackup(file){try{if(!file)return;const result=await openBackupFile(file);if(result.locked){pendingEncrypted=file;unlockBackupDialog();return;}await restorePayload(result.payload);}catch(err){openDialog('Não foi possível restaurar','Seus registros atuais não foram alterados.',`<p class="explain warning">${e(err.message||'Arquivo inválido.')}</p><div class="dialog-actions"><button class="button primary" type="button" data-action="close-dialog">Entendi</button></div>`);}}
document.addEventListener('submit',ev=>{const form=ev.target.closest('form[data-form]');if(!form)return;ev.preventDefault();submitForm(form,ev.submitter);});
document.addEventListener('change',ev=>{
 if(ev.target.matches('[data-palette-select]')){
  const palette=ev.target.value;
  if(palette!=='original'&&palette!=='musgo')return;
  displayPrefs.palette=palette;
  const persisted=saveDisplayPrefs();
  render();
  $('[data-palette-select]')?.focus({preventScroll:true});
  if(!persisted)notify('O navegador não permitiu guardar a paleta. Ela vale só nesta aba.');
  return;
 }
 if(ev.target.matches('[data-report-kind],[data-report-descriptions] input')){
  if(ev.target.matches('[data-report-kind]'))$('[data-report-descriptions] input').checked=false;
  reportView.page=0;updateReportDialog();return;
 }
 const proForm=ev.target.closest('form[data-form="pro-pricing"]');
 if(proForm){updateProPricing(proForm);return;}
 const adjustmentForm=ev.target.closest('form[data-form="cancel-sale"]');if(adjustmentForm){updateAdjustmentPreview(adjustmentForm);return;}
 const target=ev.target,form=target.closest('form');
 if(form?.dataset.form==='order'&&target.name==='orderProduct')updateOrderProduct(form);
 if(form?.dataset.form==='product'&&target.name==='saleMeasure')updateProductLabels(form);
 if(form?.dataset.form==='recipe'&&target.name==='recipeIngredient'){const row=target.closest('.recipe-row'),unit=row.querySelector('[name="recipeUnit"]'),ing=state.ingredients.find(x=>x.id===target.value);if(ing&&!row.querySelector('[name="recipeQty"]').value.trim()&&unitInfo[unit.value]?.kind!==ing.kind)unit.value=defaultPackageUnit(ing);}
 if(form?.dataset.form==='ingredient'&&target.name==='kind'&&!form.elements.minQty.value.trim())form.elements.minUnit.value=defaultPackageUnit({kind:target.value});
 if(target.id==='restore-file'){restoreBackup(target.files?.[0]);target.value='';return;}
 if(form?.dataset.form==='entry'&&target.name==='receiptFile'){scanReceipt(target.files?.[0],form);return;}
 if(form?.dataset.form==='entry'&&target.name==='date'){target.dataset.userEdited='true';if(form.elements.settledDate&&form.elements.settledDate.value<target.value)form.elements.settledDate.value=target.value;}
 if(form?.dataset.form==='entry'&&form.dataset.type==='sale'&&['date','dailyTotal'].includes(target.name))updateDailySaleHint(form);
 if(form?.dataset.form==='entry'&&target.name==='ingredient'){const ing=state.ingredients.find(i=>i.id===target.value);if(ing){if(!form.elements.description.value.trim())form.elements.description.value=ing.name;if(form.elements.buyUnit.value!=='package')form.elements.buyUnit.value=defaultPackageUnit(ing);else if(!form.elements.packageSize.value.trim()&&form.elements.packageUnit.dataset.userEdited!=='true')form.elements.packageUnit.value=defaultPackageUnit(ing);}updateUnitSummary(form);}
 if(form?.dataset.form==='entry'&&target.name==='lineIngredient'){target.dataset.userEdited='true';updateReceiptLineUnit(target.closest('.receipt-line'));}
 if(form?.dataset.form==='entry'&&target.name==='lineUnit'){target.dataset.userEdited='true';const row=target.closest('.receipt-line'),fields=row?.querySelector('[data-line-package]');if(fields)fields.hidden=target.value!=='package';if(target.value==='package'&&row&&!row.querySelector('[name="linePackageSize"]').value.trim()){const ing=state.ingredients.find(i=>i.id===row.querySelector('[name="lineIngredient"]').value);if(ing&&row.querySelector('[name="linePackageUnit"]').dataset.userEdited!=='true')row.querySelector('[name="linePackageUnit"]').value=defaultPackageUnit(ing);}}
 if(form?.dataset.form==='entry'&&target.name==='buyUnit'){if(target.value==='package'&&!form.elements.packageSize.value.trim()&&form.elements.packageUnit.dataset.userEdited!=='true'){const ing=state.ingredients.find(i=>i.id===form.elements.ingredient?.value);if(ing)form.elements.packageUnit.value=defaultPackageUnit(ing);}updateUnitSummary(form);}
 if(form?.dataset.form==='entry'&&target.name==='packageUnit'){target.dataset.userEdited='true';updateUnitSummary(form);}
 if(form?.dataset.form==='entry'&&target.name==='linePackageUnit')target.dataset.userEdited='true';
 if(form?.dataset.form==='entry'&&target.name==='fixedEligible')target.dataset.userEdited='true';
 if(form?.dataset.form==='entry'&&target.name==='category')target.dataset.userEdited='true';
 if(form?.dataset.form==='entry'&&target.name==='settled'){target.dataset.userEdited='true';const field=form.querySelector('[data-settled-field]');field.hidden=!target.checked;if(target.checked&&!form.elements.settledDate.value)form.elements.settledDate.value=form.elements.date.value||todayISO();}
 if(form?.dataset.form==='entry'&&['product','quantity','saleProduct','saleQty'].includes(target.name))updateSaleDraft(form);
});
document.addEventListener('input',ev=>{
 const proForm=ev.target.closest('form[data-form="pro-pricing"]');
 if(proForm){updateProPricing(proForm);return;}
 const adjustmentForm=ev.target.closest('form[data-form="cancel-sale"]');if(adjustmentForm){updateAdjustmentPreview(adjustmentForm);return;}
 const orderForm=ev.target.closest('form[data-form="order"]');if(orderForm){if(['total','description'].includes(ev.target.name))ev.target.dataset.userEdited='true';if(ev.target.name==='orderQty')updateOrderProduct(orderForm);return;}
 const pricingForm=ev.target.closest('form[data-form="pricing"]');if(pricingForm){pricingForm.querySelector('[data-price-result]').innerHTML='';return;}
 const form=ev.target.closest('form[data-form="entry"]');if(!form)return;
 if(form.dataset.type==='sale'&&['quantity','saleQty'].includes(ev.target.name))updateSaleDraft(form);
 if(form.dataset.type==='sale'&&ev.target.name==='description')updateDailySaleHint(form);
 if(form.dataset.type==='purchase'&&ev.target.name==='lineName')matchReceiptRow(ev.target.closest('.receipt-line'));
 if(form.dataset.type==='purchase'&&['lineAmount','amount'].includes(ev.target.name))updateReceiptTotals(form);
 if(form.dataset.type==='expense'&&ev.target.name==='description'&&form.elements.category&&!form.elements.category.dataset.userEdited)form.elements.category.value=suggestExpenseCategory(ev.target.value);
 if(form.dataset.type==='expense'&&ev.target.name==='description'&&form.elements.fixedEligible&&!form.elements.fixedEligible.dataset.userEdited){form.elements.fixedEligible.checked=/\b(aluguel|sal[aá]rio|funcion[aá]ri[oa]s?|internet)\b/i.test(ev.target.value);}
 if(['buyQty','unitPrice'].includes(ev.target.name)){const qty=parseQuantity(form.elements.buyQty?.value),unitPrice=parseDecimal(form.elements.unitPrice?.value);if(qty&&!Number.isNaN(qty)&&unitPrice!==null&&!Number.isNaN(unitPrice))form.elements.amount.value=val(Math.round(qty*unitPrice));}
 if(form.dataset.type==='purchase'&&['buyQty','unitPrice','amount','packageSize'].includes(ev.target.name)){updateReceiptTotals(form);updateUnitSummary(form);}
});
document.addEventListener('click',async ev=>{
 const target=ev.target.closest('[data-action]');if(!target)return;const a=target.dataset.action,id=target.dataset.id;
 if(a==='address-help')return addressHelpDialog();
 if(a==='address-restore'){
  closeDialog();
  if(activeTeam){notify('Abra seu negócio local para restaurar uma cópia.');return;}
  return $('#restore-file')?.click();
 }
 if(a==='skip-content'){ev.preventDefault();$('#main').focus();return;}
 if(a==='install-app'){
  try{if(await promptInstall()===null)installDialog();}
  catch{installDialog();}
  return;
 }
 if(a.startsWith('team-'))return handleTeamAction(a,target);
 if(a==='menu-watch'){
  proPass=await currentPro();if(!proPass){location.hash='planos';return;}
  if(activeTeam?.role==='viewer')return;
  return menuDialog();
 }
 if(a==='pro-recover'){
  target.disabled=true;
  try{
   proPass=await recoverPro();render();
   if(!proPass)throw new Error('Nenhuma compra válida encontrada para esta conta. Use o número do comprovante se acabou de pagar.');
   notify('Pro recuperado nesta conta.');
  }catch(error){const field=$('[data-pro-checkout-error]');if(field){field.hidden=false;field.textContent=error.message;}}
  finally{target.disabled=false;}
  return;
 }
 if(a==='pro-example')return proPricingDialog(true);
 if(a==='pro-prices'){
  proPass=await currentPro();
  if(proPass){proPricingDialog();return;}
  location.hash='planos';render();return;
 }
 if(a==='pro-checkout'){
  const error=$('[data-pro-checkout-error]');
  target.disabled=true;
  try{await startProCheckout(Number(target.dataset.amount));}catch(err){error.textContent=err.message;error.hidden=false;}
  finally{target.disabled=false;}
  return;
 }
 if(a==='close-dialog')return closeDialog();if(a==='confirm-restore')return confirmRestore();if(a==='help')return helpDialog();if(a==='cash')return cashDialog();if(a==='remove-opening'){const ok=await commit(s=>{s.settings.openingBalance=null;s.settings.openingDate=null;});if(ok){closeDialog();render();notify('Saldo inicial removido.');}return;}if(a==='settings')return settingsDialog();if(a==='goals')return goalsDialog();
 if(a==='daily-goal')return dailyGoalDialog();
 if(a==='clear-daily-goal'){if(await commit(s=>{s.settings.dailySalesGoal=null;})){closeDialog();render();notify('Meta em reais retirada. Seus registros foram mantidos.');}return;}
 if(a==='review-task'){
  const date=target.dataset.date, key=target.dataset.task;if(!parseDate(date)||date>todayISO()||!['sales','category'].includes(key))return;
  movementFilters={query:'',type:key==='sales'?'sale':'expense',status:key==='sales'?'open':'',from:date,to:date,category:key==='category'?'none':''};
  movementLimit=40;closeDialog();if(location.hash==='#movimentos')render();else location.hash='movimentos';return;
 }
 if(a==='suggest-bill'){
  const today=todayISO(),bill=fixedBillSuggestions(state.entries,today).find(x=>x.id===id),old=state.entries.find(x=>x.id===id);
  if(!bill||!old){render();notify('Esta sugestão não está mais disponível.');return;}
  entryDialog('expense',{description:bill.description,amount:bill.amount,category:old.category,fixedEligible:true,settled:false,date:today,dueDate:bill.dueDate});return;
 }if(a==='new')return entryDialog(target.dataset.type,null,target.dataset.date||todayISO());if(a==='edit-entry'){const item=state.entries.find(x=>x.id===id);if(item)entryDialog(item.type,item);return;}
 if(a==='orders-filter'){if(['open','done','cancelled'].includes(target.dataset.status)){orderFilter=target.dataset.status;render();}return;}
 if(a==='new-order')return orderDialog(null,target.dataset.date||todayISO());
 if(a==='edit-order'){const order=(state.orders||[]).find(o=>o.id===id);if(order)orderDialog(order);return;}
 if(a==='order-sale'){const order=(state.orders||[]).find(o=>o.id===id);if(order&&!order.saleId&&order.status!=='cancelled')orderSaleDialog(order);return;}
 if(a==='complete-order'){const order=(state.orders||[]).find(o=>o.id===id);if(order&&order.status==='open')orderCompleteDialog(order);return;}
 if(a==='reopen-order'||a==='cancel-order'){
  const order=(state.orders||[]).find(o=>o.id===id);if(!order)return;const isCancel=a==='cancel-order';if((isCancel&&order.status==='cancelled')||(!isCancel&&order.status==='open'))return;
  const sale=state.entries.find(x=>x.id===order.saleId);if(isCancel&&sale){cancelSaleDialog(sale,true);return;}if(!isCancel&&sale&&isCancelled(sale)){notify('Esta venda foi cancelada. Cadastre uma nova encomenda se precisar.');return;}
  const nextSale=sale?{...sale,stockDate:null}:null,warning=sale?historyWarning(sale,nextSale):'';
  const message=isCancel?`Cancelar a encomenda “${order.description}”?${order.completedDate?' A entrega registrada será preservada.':''}`:`Reabrir a encomenda “${order.description}”?${order.completedDate?' A entrega e a baixa estimada serão desfeitas até nova confirmação.':''}`;
  if(!window.confirm(message+(warning?'\n\n'+warning:'')))return;
  const ok=await commit(s=>{const item=s.orders.find(o=>o.id===id);item.status=isCancel?'cancelled':'open';if(!isCancel){item.completedDate=null;item.completedAt=null;if(item.saleId)Object.assign(s.entries.find(x=>x.id===item.saleId),{stockDate:null,stockRecordedAt:null});}});if(ok){orderFilter=isCancel?'cancelled':'open';render();notify(isCancel?'Encomenda cancelada.':'Encomenda reaberta.');}return;
 }
 if(a==='delete-order'){const order=(state.orders||[]).find(o=>o.id===id);if(!order||order.saleId)return;if(window.confirm(`Excluir a encomenda “${order.description}”?`)){const ok=await commit(s=>{s.orders=s.orders.filter(o=>o.id!==id)});if(ok){render();notify('Encomenda excluída.');}}return;}
 if(a==='review-day'){reviewDayDialog(target.dataset.date);return;}
 if(a==='save-day-review'){const date=target.dataset.date;if(!parseDate(date)||date>todayISO())return;const review=makeDayReview(state.entries,date);if(review.status!==target.dataset.expected){closeDialog();render();notify('Os registros mudaram. Confira o dia novamente.');return;}const ok=await commit(s=>{s.dayReviews||={};s.dayReviews[date]=review;});if(ok){closeDialog();render();notify(review.status==='noSales'?'Dia sem vendas confirmado.':'Dia marcado como conferido.');}return;}
 if(a==='goal-view'){
  const choice=target.dataset.goal;
  if(['operation','owner','profit'].includes(choice)){
   goalView=choice;
   renderControl(a,`[data-goal="${choice}"]`);
  }
  return;
 }
 if(a==='manage-payments'){const item=state.entries.find(x=>x.id===id);if(item){closeDialog();if(hasAdjustment(item))refundDialog(item);else paymentDialog(item);}return;}
 if(a==='cancel-sale'){const item=state.entries.find(x=>x.id===id);if(item&&!isCancelled(item)){closeDialog();cancelSaleDialog(item);}return;}
 if(a==='receive-adjusted'){const item=state.entries.find(x=>x.id===id);if(hasAdjustment(item)&&remaining(item)>0){closeDialog();paymentDialog(item);}return;}
 if(a==='correct-refund'){const item=state.entries.find(x=>x.id===id),refund=item?.cancellation?.refunds?.find(r=>r.id===target.dataset.refund);if(refund){closeDialog();correctRefundDialog(item,refund);}return;}
 if(a==='remove-payment'){const item=state.entries.find(x=>x.id===id);if(!item||hasAdjustment(item))return;if(window.confirm('Excluir este recebimento ou pagamento?')){const pay=paymentsOf(item).filter(p=>p.id!==target.dataset.payment),ok=await commit(s=>{const index=s.entries.findIndex(x=>x.id===id);s.entries[index]=applyPayments(s.entries[index],pay)});if(ok){closeDialog();render();paymentDialog(state.entries.find(x=>x.id===id));}}return;}
 if(a==='filter-category'){const category=target.dataset.category;if(category!=='none'&&!expenseCategoryKeys.has(category))return;const bounds=periodBounds(period,anchor);movementFilters={query:'',type:'expense',status:'',from:bounds.start,to:bounds.end,category};movementLimit=40;if(location.hash==='#movimentos')render();else location.hash='movimentos';return;}
 if(a==='clear-movement-filter'){movementFilters={query:'',type:'',status:'',from:'',to:'',category:''};movementLimit=40;render();return;}if(a==='more-movements'){movementLimit+=40;render();return;}
 if(a==='duplicate-entry'){const item=state.entries.find(x=>x.id===id);if(item)entryDialog(item.type,duplicateDraft(item,todayISO()));return;}
 if(a==='delete-entry'){const item=state.entries.find(x=>x.id===id);if(hasAdjustment(item)){notify('A venda ajustada mantém o histórico de recebimentos e devoluções.');return;}if(item&&window.confirm(`Excluir o registro “${item.description}”?${item.orderId?' A encomenda permanecerá, mas esta venda e seus recebimentos serão removidos.':''}${historyWarning(item,null)?'\n\n'+historyWarning(item,null):''}`)){const ok=await commit(s=>{s.entries=s.entries.filter(x=>x.id!==id);if(item.orderId){const order=(s.orders||[]).find(o=>o.id===item.orderId);if(order)order.saleId=null;}});if(ok){render();notify('Registro excluído.');}}return;}
 if(a==='stock-count'||a==='stock-loss'){const ing=state.ingredients.find(x=>x.id===id);if(ing)stockDialog(ing,a==='stock-count'?'count':'loss');return;}
 if(a==='edit-stock'){const item=state.inventoryAdjustments.find(x=>x.id===id),ing=state.ingredients.find(x=>x.id===item?.ingredientId);if(item&&ing)stockDialog(ing,item.kind,item);return;}
 if(a==='delete-stock'){const item=state.inventoryAdjustments.find(x=>x.id===id);if(item&&window.confirm(`Excluir esta contagem ou perda? O estoque será recalculado.${historyWarning(item,null)?'\n\n'+historyWarning(item,null):''}`)){const ok=await commit(s=>{s.inventoryAdjustments=s.inventoryAdjustments.filter(x=>x.id!==id)});if(ok){render();notify('Registro de estoque excluído.');}}return;}
 if(a==='remove-supplier-reference'){
  const ing=state.ingredients.find(x=>x.id===id);
  if(!ing?.supplierReference||!window.confirm('Remover a referência de '+ing.name+'? Isso não altera compras, estoque ou preços de venda.'))return;
  const ok=await commit(s=>{const current=s.ingredients.find(i=>i.id===id);if(current)delete current.supplierReference;});
  if(ok){closeDialog();render();notify('Referência removida.');}return;
 }
 if(a==='new-ingredient')return ingredientDialog();if(a==='edit-ingredient'){const ing=state.ingredients.find(i=>i.id===id);if(ing)ingredientDialog(ing);return;}
 if(a==='delete-ingredient'){const ing=state.ingredients.find(i=>i.id===id);if(!ing)return;if(state.products.some(p=>p.recipe?.components?.some(c=>c.ingredientId===id))||state.entries.some(x=>x.ingredientId===id||x.lines?.some(l=>l.ingredientId===id)||x.stockSnapshot?.items?.some(l=>l.ingredientId===id))||state.inventoryAdjustments.some(x=>x.ingredientId===id)){notify('Este ingrediente está em compras ou receitas. Edite os vínculos antes de excluí-lo.');return;}if(window.confirm(`Excluir o ingrediente “${ing.name}”?`)){const ok=await commit(s=>{s.ingredients=s.ingredients.filter(i=>i.id!==id);s.ingredientAliases=(s.ingredientAliases||[]).filter(x=>x.ingredientId!==id)});if(ok){render();notify('Ingrediente excluído.');}}return;}
 if(a==='buy-ingredient')return entryDialog('purchase',null,todayISO(),id);
 if(a==='edit-recipe'){const product=state.products.find(p=>p.id===id);if(product)recipeDialog(product);return;}
 if(a==='add-recipe-row'){target.closest('form').querySelector('[data-recipe-rows]').insertAdjacentHTML('beforeend',recipeRow());return;}if(a==='remove-recipe-row'){const row=target.closest('.recipe-row'),container=row.parentElement;if(container.children.length>1)row.remove();else{row.querySelectorAll('input').forEach(x=>x.value='');row.querySelectorAll('select').forEach(x=>x.selectedIndex=0);}return;}
 if(a==='add-sale-line'){target.closest('details').querySelector('[data-sale-lines]').insertAdjacentHTML('beforeend',saleExtraRow());return;}if(a==='remove-sale-line'){const form=target.closest('form');target.closest('.sale-extra').remove();updateSaleDraft(form);return;}
 if(a==='add-receipt-line'){const form=target.closest('form');target.closest('details').querySelector('[data-receipt-lines]').insertAdjacentHTML('beforeend',receiptLineRow());updateReceiptTotals(form);return;}if(a==='remove-receipt-line'){const form=target.closest('form');target.closest('.receipt-line').remove();updateReceiptTotals(form);return;}
 if(a==='choose-receipt'){target.closest('form').elements.receiptFile.click();return;}
 if(a==='simulate-price'){const p=state.products.find(x=>x.id===id);if(p)pricingDialog(p);return;}
 if(a==='apply-suggested-price'){const price=Number(target.dataset.price);if(!Number.isSafeInteger(price)||price<1||price>100000000000)return;const ok=await commit(s=>{const product=s.products.find(x=>x.id===id);if(!product)throw new Error('Produto não encontrado.');product.price=price;});if(ok){closeDialog();render();notify('Preço do produto atualizado para as próximas vendas.');}return;}
 if(a==='new-product')return productDialog();if(a==='edit-product'){const p=state.products.find(x=>x.id===id);if(p)productDialog(p);return;}
 if(a==='delete-product'){const p=state.products.find(x=>x.id===id);if((state.orders||[]).some(o=>o.productId===id&&!o.saleId&&o.status!=='cancelled')){notify('Este produto está em uma encomenda sem venda. Altere o pedido antes de excluí-lo.');return;}if(p&&window.confirm(`Excluir o produto “${p.name}”? Os movimentos já registrados continuam salvos.`)){const ok=await commit(s=>{s.products=s.products.filter(x=>x.id!==id);if(s.settings.menuWatch)s.settings.menuWatch.references=s.settings.menuWatch.references.filter(row=>row.id!==id);for(const order of (s.orders||[]))if(order.productId===id){order.productId=null;order.productQty=null;order.productMeasure=null;}});if(ok){render();notify('Produto excluído.');}}return;}
 if(a==='toggle-workday'||a==='reset-workday'){const weekdays=state.settings.openWeekdays||[];if(!weekdays.length)return;const overrides=state.settings.workingOverrides||{},current=Object.hasOwn(overrides,calendarDate)?overrides[calendarDate]:weekdays.includes(parseDate(calendarDate).getDay());const ok=await commit(s=>{s.settings.workingOverrides||={};if(a==='reset-workday')delete s.settings.workingOverrides[calendarDate];else s.settings.workingOverrides[calendarDate]=!current;});if(ok){render();notify('Dia de funcionamento atualizado.');}return;}
 if(a==='go-calendar'){calendarDate=target.dataset.date;location.hash='calendario';return;}if(a==='cal-day'){calendarDate=target.dataset.date;render();$(`[data-action="cal-day"][data-date="${calendarDate}"]`)?.focus({preventScroll:true});return;}
 if(a==='cal-detail'){const detail=$('#calendar-detail');detail.focus({preventScroll:true});detail.scrollIntoView({block:'start'});return;}if(a==='cal-shift'){calendarDate=shiftPeriod('month',calendarDate,Number(target.dataset.shift));render();$(`[data-action="cal-shift"][data-shift="${target.dataset.shift}"]`)?.focus({preventScroll:true});return;}if(a==='cal-today'){calendarDate=todayISO();render();$('[data-action="cal-today"]')?.focus({preventScroll:true});return;}if(a==='cal-summary'){anchor=calendarDate;period='day';location.hash='resumos';return;}if(a==='report-calendar'){calendarDate=anchor;location.hash='calendario';return;}
 if(a==='period'&&['day','week','month','year'].includes(target.dataset.period)){
  period=target.dataset.period;
  anchor=todayISO();
  renderControl(a,`[data-period="${period}"]`);
  return;
 }
 if(a==='shift'){
  const step=Number(target.dataset.shift);
  anchor=shiftPeriod(period,anchor,step);
  renderControl(a,`[data-shift="${step}"]`);
  return;
 }
 if(a==='current'){anchor=todayISO();renderControl(a);return;}
 if(a==='set-contrast'){
  displayPrefs.contrast=!displayPrefs.contrast;
  saveDisplayPrefs();
  renderControl(a);
  return;
 }
 if(a==='report-format'&&['chart','table'].includes(target.dataset.choice)){
  displayPrefs.reportFormat=target.dataset.choice;
  saveDisplayPrefs();
  renderControl(a,`[data-choice="${displayPrefs.reportFormat}"]`);
  return;
 }
 if(a==='report-measure'&&reportMeasures.some(([key])=>key===target.dataset.choice)){
  reportMeasure=target.dataset.choice;
  renderControl(a,`[data-choice="${reportMeasure}"]`);
  return;
 }
 if(a==='prepare-ocr'){
  const status=$('[data-offline-ocr]');target.disabled=true;
  try{await prepareReceiptReader(msg=>{status.textContent=msg;});status.textContent='Leitura de fotos pronta neste aparelho.';}
  catch{status.textContent='Não foi possível preparar a leitura. Confira sua conexão e tente novamente.';}
  finally{target.disabled=false;}return;
 }
 if(a==='open-report')return reportDialog();
 if(a==='report-page'){
  reportView.page+=Number(target.dataset.step);
  renderReportPreview();
  $(`[data-action="report-page"][data-step="${target.dataset.step}"]:not(:disabled)`)?.focus();
  return;
 }
 if(['copy-report','print-report','share-report','download-report'].includes(a)){
  const report=reportView?.report;
  if(!report)return;
  target.disabled=true;
  try{
   if(a==='copy-report')await copyPeriodReport(report);
   if(a==='print-report')printPeriodReport(report);
   if(a==='share-report')await sharePeriodReport(report);
   if(a==='download-report'){
    const excel=target.dataset.format==='xlsx';
    if(await saveLocalFile(excel?reportWorkbook(report):csvReport(report.sheet),report.filename+(excel?'.xlsx':'.csv')))notify('Relatório preparado.');
   }
  }catch(error){
   const status=$('[data-report-status]');
   if(status&&error.name!=='AbortError')status.textContent='Não deu para concluir. Use a opção de baixar o arquivo.';
  }finally{target.disabled=false;}
  return;
 }
if(a==='backup-protected')return backupPasswordDialog();if(a==='backup')return downloadBackup(target);if(a==='choose-restore'){if(activeTeam){notify('Abra seu negócio local para restaurar uma cópia.');return;}return $('#restore-file')?.click();}
});
async function refreshConnectedPage(checkReturn=false){
 const expected=route;
 if(!['planos','equipe','privacidade'].includes(expected)||runningInAndroid)return;
 try{
  if(expected==='equipe')await loadTeamRoster();else await refreshCloud();
  if(expected==='planos'&&cloud.signedIn&&cloud.payments?.canRecover){
   const paymentId=pendingPaymentId();
   proPass=await recoverPro(checkReturn&&paymentId?paymentId:null);
  }
  if(route===expected&&!teamBusy)render();
 }catch(error){
  if(route==='equipe'){teamFailure=error.message;render();}
  if(route==='planos'){
   render();const status=$('[data-pro-checkout-error]');
   if(status){status.textContent=error.message;status.hidden=false;}
  }
 }
}
window.addEventListener('hashchange',()=>{route=selectedRoute();render();window.scrollTo(0,0);$('#main').focus({preventScroll:true});void refreshConnectedPage();});
$('#dialog').addEventListener('cancel',clearDialogPrivacy);
window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);
(async()=>{try{await openDB();state=await readState();if(!validateState(state))throw new Error('Os dados existentes não puderam ser lidos com segurança.');const returned=captureCheckoutReturn(new URL(location.href));route=selectedRoute();proPass=await currentPro();render();void prepareOffline();void refreshConnectedPage(returned);
 }catch(err){$('#content').innerHTML=`<div class="card"><h1>Não foi possível abrir os dados</h1><p>${e(err.message||'Verifique o armazenamento do navegador e tente novamente.')}</p><p>Se tiver um backup, guarde-o em local seguro.</p></div>`;}})();
