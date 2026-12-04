import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dailySaleOverlap} from '../dist/sale-duplicates.mjs';
import {blankState,validateState} from '../dist/db.js';
import {inspectBackupPayload,restoreValidatedBackup} from '../dist/restore.mjs';
import {financialPeriod} from '../dist/finance.mjs';

const date='2026-11-12',row=(description,other={})=>({type:'sale',id:'one',amount:40000,date,description,settled:false,settledDate:null,...other});
const stateOf=entry=>({...blankState(),entries:[entry]});
const payload=entry=>({format:'cozinha-em-dia-backup',version:1,data:stateOf(entry)});
const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
test('caixa agregado marcado em descrição livre aciona aviso nas novas vendas individuais',()=>{
 const entries=[row('Comandas',{dailyTotal:true}),row('Quatro salgados',{id:'two',amount:1000})];
 assert.deepEqual(dailySaleOverlap(entries,{date,description:'Uma marmita'}),{count:1,total:40000,existingTotal:true});
});
test('fechamentos antigos reconhecíveis também protegem venda individual posterior',()=>{
 assert.deepEqual(dailySaleOverlap([row('Fechamento diário')],{date,description:'Um café'}),{count:1,total:40000,existingTotal:true});
});
test('edição do próprio fechamento, dias distintos e cancelamentos não geram aviso',()=>{
 const daily=row('Fechamento diário',{dailyTotal:true});
 assert.equal(dailySaleOverlap([daily],{id:'one',date,description:'Fechamento diário',declaredTotal:true}),null);
 assert.equal(dailySaleOverlap([daily],{date:'2026-11-13'}),null);
 assert.equal(dailySaleOverlap([{...daily,cancellation:{date,refunds:[]}}],{date}),null);
 assert.equal(dailySaleOverlap([row('Três pratos')],{date,description:'Uma marmita'}),null);
 assert.equal(dailySaleOverlap([row('Caixa de 12 doces do dia')],{date,description:'Uma marmita'}),null);
});
test('cópia de segurança preserva marca de venda, recusando marca não booleana ou em compra',async()=>{
 assert.equal((await restoreValidatedBackup(payload(row('Resumo',{dailyTotal:true})),1,async()=>{})).entries[0].dailyTotal,true);
 assert.equal(validateState(stateOf(row('Resumo',{dailyTotal:'sim'}))),false);
 assert.equal(validateState(stateOf(row('Resumo',{type:'purchase',dailyTotal:true}))),false);
 assert.equal(validateState(stateOf(row('Resumo'))),true);
});
test('data em array em backup interrompe com mensagem clara e não tenta gravar',async()=>{
 const bad=payload(row('Venda',{date:[date]}));
 assert.throws(()=>inspectBackupPayload(bad),/não é um backup válido/);
 await assert.rejects(restoreValidatedBackup(bad,1,async()=>assert.fail('não escrever backup inválido')),/não é um backup válido/);
});
test('venda com taxa igual ao bruto preserva zero como fato recebido no resumo',()=>{
 const sale=row('Venda',{payments:[{id:'p',date,amount:40000,fee:40000}]});
 const totals=financialPeriod([sale],date,date);
 assert.equal(totals.received,0);assert.equal(totals.receivedGross,40000);
 assert.match(app,/stats\.receivedGross\?money\(stats\.received\)/);
 assert.match(app,/s\.receivedGross\?money\(s\.received\)/);
 assert.match(app,/s\.receivedGross\?[^:]*foram recebidos neste período/);
});
test('interfaces persistem marca no formulário e verificam possível colisão de encomenda',()=>{
 assert.match(app,/name="dailyTotal" \$\{entry\?\.dailyTotal===true\?'checked'/);
 assert.match(app,/if\(declaredTotal\)entry\.dailyTotal=true;else delete entry\.dailyTotal/);
 const orders=app.slice(app.indexOf("if(kind==='order-sale')"),app.indexOf("if(kind==='order-delivered')"));
 assert.match(orders,/dailySaleOverlap\(state\.entries,\{date\}\)/);
});
