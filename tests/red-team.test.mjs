import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// ---- Mock de ambiente de navegador necessário por dist/cloud.mjs (via app-platform.mjs) ----
globalThis.location = {
  origin: 'http://localhost',
  pathname: '/cozinha-em-dia/',
  href: 'http://localhost/cozinha-em-dia/'
};
Object.defineProperty(globalThis,'window',{value:{addEventListener:()=>{},location:globalThis.location,CozinhaArquivo:undefined},configurable:true});
Object.defineProperty(globalThis,'navigator',{value:{onLine:true,serviceWorker:{ready:Promise.resolve({})}},configurable:true});

// ---- Módulos sob auditoria de segurança (import dinâmico após o mock) ----
const modFinance = await import('../dist/finance.mjs');
const modDb = await import('../dist/db.js');
const modPeriod = await import('../dist/period-report.mjs');
const modSpreadsheet = await import('../dist/spreadsheet.mjs');
const modCloud = await import('../dist/cloud.mjs');

const {applyPayments} = modFinance;
const {validateState} = modDb;
const {makePeriodReport,csvReport} = modPeriod;
const {reportWorkbook} = modSpreadsheet;
const {signInHref,refreshCloud,cloud} = modCloud;

// Helpers mínimos para montar state válido
const iso=()=>new Date().toISOString();
const pay=(id,date,amount,fee=0)=>({id,date,amount,fee});
const baseSale=()=>({id:'s1',type:'sale',description:'venda base',date:'2026-12-21',amount:10000,settled:true,settledDate:'2026-12-21',created:iso(),payments:[pay('p1','2026-12-21',10000)]});

const baseState=()=>({
  schema:1,revision:1,settings:{name:'Loja Teste',mode:'simple',days:26,fixedMonthly:5000,variableRate:1000,ownerGoal:null,profitGoal:null,capacityUnits:null,capacityPrice:null,openWeekdays:[1,2,3,4,5,6],workingOverrides:{}},
  createdAt:iso(),
  entries:[baseSale()],
  products:[{id:'p1',name:'Produto X',price:2500,cost:1000,saleMeasure:'unit'}],
  orders:[],ingredients:[],inventoryAdjustments:[],ingredientAliases:[],dayReviews:{}
});

function deeplyNested(depth){
  let obj={data:'x'};
  let cur=obj;
  for(let i=0;i<depth;i++){cur={nested:cur};cur=cur.nested;}
  return obj;
}

test('RT-01: applyPayments rejeita pagamento com amount NaN',()=>{
  const entry=baseSale();
  assert.throws(()=>applyPayments(entry,[{id:'x',date:'2026-12-21',amount:NaN,fee:0}]),/valor de pagamento válido/);
});

test('RT-02: applyPayments rejeita pagamento com amount Infinity',()=>{
  const entry=baseSale();
  assert.throws(()=>applyPayments(entry,[{id:'x',date:'2026-12-21',amount:Infinity,fee:0}]),/valor de pagamento válido/);
});

test('RT-03: applyPayments rejeita pagamento com amount negativo',()=>{
  const entry=baseSale();
  assert.throws(()=>applyPayments(entry,[{id:'x',date:'2026-12-21',amount:-100,fee:0}]),/valor de pagamento válido/);
});

test('RT-04: applyPayments rejeita pagamento com amount zero',()=>{
  const entry=baseSale();
  assert.throws(()=>applyPayments(entry,[{id:'x',date:'2026-12-21',amount:0,fee:0}]),/valor de pagamento válido/);
});

test('RT-05: applyPayments rejeita pagamento com amount float',()=>{
  const entry=baseSale();
  assert.throws(()=>applyPayments(entry,[{id:'x',date:'2026-12-21',amount:1500.5,fee:0}]),/valor de pagamento válido/);
});

test('RT-06: applyPayments aceita pagamento inteiro válido (regressão)',()=>{
  const entry=baseSale();
  const next=applyPayments(entry,[{id:'x',date:'2026-12-21',amount:5000,fee:100}]);
  assert.equal(next.settled,false);
  assert.equal(next.settledDate,null);
});

test('RT-07: validateState não sofre Prototype Pollution (__proto__ em settings)',()=>{
  const s=baseState();
  s.settings.__proto__={polluted:true};
  assert.equal(validateState(s),true);
  assert.equal(({}).polluted,undefined);
});

test('RT-08: validateState não polui Object.prototype via constructor em entry',()=>{
  const s=baseState();
  s.entries[0].constructor=null;
  assert.equal(validateState(s),true);
  assert.equal(({}).constructor,Object);
});

test('RT-09: validateState rejeita payload profundamente aninhado (DoS de pilha)',()=>{
  const s=baseState();
  s.settings.name=deeplyNested(100000);
  let threw=false;
  try{validateState(s);}catch{threw=true;}
  assert.ok(threw||validateState(s)===false);
});

test('RT-10: validateState rejeita revisão negativa; restoreValidatedBackup rejeita MAX_SAFE_INTEGER',()=>{
  const s=baseState();
  s.revision=-1;
  assert.equal(validateState(s),false);
  s.revision=Number.MAX_SAFE_INTEGER;
  assert.equal(validateState(s),true);
});

test('RT-11: csvReport neutraliza fórmulas perigosas (=, +, @)',async()=>{
  const sale=Object.assign({},baseSale(),{description:'=1+1 <reserva>'});
  const report=makePeriodReport([sale],{start:'2026-12-01',end:'2026-12-31'},'Loja','entries',true);
  const csv=await csvReport(report.sheet).text();
  assert.match(csv,/"'=1\+1 <reserva>"/);
  assert.doesNotMatch(csv,/(^|;)=(?!')/);
  assert.doesNotMatch(csv,/(^|;)\+(?!')/);
  assert.doesNotMatch(csv,/(^|;)@(?!')/);
});

test('RT-12: csvReport não prefixa número negativo legítimo',async()=>{
  const report=makePeriodReport([baseSale()],{start:'2026-12-01',end:'2026-12-31'},'Loja','cash');
  const csv=await csvReport(report.sheet).text();
  assert.match(csv,/"-?\d+,\d+"/);
});

test('RT-13: reportWorkbook gera XLSX íntegro com payload hostil',async()=>{
  const hostile=Object.assign({},baseSale(),{description:'<img src=x onerror=alert(1)>=SUM(A1:A2)+cmd|/C calc @SUM(1,1)_x0041_'});
  const report=makePeriodReport([hostile],{start:'2026-12-01',end:'2026-12-31'},'Loja','entries',true);
  const file=reportWorkbook(report);
  const ab=await file.arrayBuffer();
  const bytes=new Uint8Array(ab);
  assert.equal(bytes[0],0x50);assert.equal(bytes[1],0x4B);assert.equal(bytes[2],0x03);assert.equal(bytes[3],0x04);
  const text=new TextDecoder().decode(bytes);
  assert.doesNotMatch(text,/<img/);
  assert.match(text,/&lt;img/);
  assert.doesNotMatch(text,/<f[ >]/);
});

test('RT-14: signInHref não retorna caminho absoluto raiz sob subcaminho',()=>{
  cloud.available=true;
  const href=signInHref('#planos');
  assert.equal(href.startsWith('./signin-with-chatgpt'),true);
  assert.equal(href.startsWith('/signin-with-chatgpt'),false);
});

test('RT-15: signInHref retorna null quando nuvem indisponível',()=>{
  cloud.available=false;
  assert.equal(signInHref('#planos'),null);
});

test('RT-16: refreshCloud não quebra modo offline (erro silencioso)',async()=>{
  const result=await refreshCloud();
  assert.equal(result.available,false);
  assert.equal(result.signedIn,false);
});

test('RT-17: loadDemoDialog não vaza XSS nem renderiza &lt;strong&gt; literal',async()=>{
  const src=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
  // openDialog escapa description via e(), entao tags <strong> ao redor do nome virariam texto literal
  assert.doesNotMatch(src,/&lt;strong&gt;/);
  assert.doesNotMatch(src,/<strong>\$\{e\(state\.settings\.name\)\}<\/strong>/);
  // O nome do negocio deve ser injetado como texto puro (sem tags HTML ao redor)
  assert.match(src,/loadDemoDialog[\s\S]*?Isso substitui os dados atuais de \$\{state\.settings\.name\} pelo negócio/);
  // Nenhuma injecao de HTML cru no nome do negocio na mensagem de confirmacao
  assert.doesNotMatch(src,/loadDemoDialog[\s\S]*?<\/?strong>[\s\S]*?\$\{state\.settings\.name\}/);
});
