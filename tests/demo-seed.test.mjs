import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDemoState} from '../dist/demo-seed.mjs';
import {validateState} from '../dist/db.js';
import {goalFromEntries,ingredientPriceTrends} from '../dist/calculations.mjs';
import {lowStockAlerts} from '../dist/stock-alerts.mjs';
import {inspectBackupPayload,restoreValidatedBackup} from '../dist/restore.mjs';

const REFERENCE = '2026-12-21';

test('o negócio exemplo é aceito pelo validador estrito do aplicativo',()=>{
 assert.equal(validateState(buildDemoState(REFERENCE)),true);
 assert.equal(validateState(buildDemoState()),true);
 assert.equal(buildDemoState(REFERENCE).settings.name,'Lanches da Ana');
 assert.equal(buildDemoState(REFERENCE).schema,1);
});

test('o exemplo é determinístico para a mesma data de referência',()=>{
 assert.deepEqual(buildDemoState(REFERENCE),buildDemoState(REFERENCE));
 assert.notDeepEqual(buildDemoState(REFERENCE),buildDemoState('2026-11-15'));
});

test('o conteúdo mínimo da demonstração está presente',()=>{
 const state=buildDemoState(REFERENCE);
 assert.ok(state.ingredients.length>=8,'insumos');
 assert.ok(state.products.length>=4,'produtos');
 assert.ok(state.products.filter(p=>p.recipe?.components?.length>=3).length>=3,'produtos com ficha técnica');
 assert.ok(state.ingredients.some(i=>Number.isFinite(i.yieldRate)),'perda de aproveitamento');
 assert.ok(state.orders.some(o=>o.status==='open'),'encomenda aberta');
 assert.ok(state.entries.length>=15,'lançamentos');
 const types=new Set(state.entries.map(x=>x.type));
 assert.deepEqual([...types].sort(),['expense','purchase','sale','withdrawal']);
 assert.ok(state.entries.some(x=>x.type==='sale'&&x.settled&&x.settledDate!==null),'quitadas');
 assert.ok(state.entries.some(x=>x.type==='sale'&&!x.settled&&x.dueDate),'a receber/fiado');
 assert.ok(state.entries.some(x=>x.type==='purchase'&&x.ingredientId),'compras de insumos');
 assert.ok(state.entries.some(x=>x.type==='withdrawal'),'retiradas');
 assert.ok(state.entries.some(x=>x.type==='sale'&&x.payments?.length),'recebimento parcial');
});

test('o painel acende: meta, tendência de alta e estoque baixo',()=>{
 const state=buildDemoState(REFERENCE);
 const goals=goalFromEntries(state.settings,state.entries,REFERENCE).goals;
 assert.ok(goals,'meta calculada');
 assert.ok(goals.operation&&goals.withOwner&&goals.withProfit,'opção de retirada e lucro');
 const trends=ingredientPriceTrends(state.entries,REFERENCE);
 const rising=state.ingredients.filter(i=>{const t=trends.get(i.id);return t&&t.percent>=0.05;});
 assert.ok(rising.length>=1,'pelo menos um insumo com reajuste recente');
 const alerts=lowStockAlerts(state.ingredients,state.entries,state.inventoryAdjustments,REFERENCE);
 assert.ok(alerts.length>=1,'card de estoque para conferir');
});

test('a cópia do exemplo pode ser exportada e restaurada',async()=>{
 const state=buildDemoState(REFERENCE);
 const payload={format:'cozinha-em-dia-backup',version:1,exportedAt:'2026-12-21T12:00:00.000Z',data:state};
 const info=inspectBackupPayload(payload);
 assert.equal(info.name,'Lanches da Ana');
 assert.ok(info.entries>=15);
 let written=null,expected=null;
 const restored=await restoreValidatedBackup(payload,4,async(value,revision)=>{written=value;expected=revision;});
 assert.equal(expected,4);
 assert.equal(written.revision,5);
 assert.equal(restored.settings.name,'Lanches da Ana');
});

test('os valores seguem as regras de centavos e recebimento',()=>{
 const state=buildDemoState(REFERENCE);
 for(const entry of state.entries){
  assert.ok(Number.isSafeInteger(entry.amount)&&entry.amount>0,entry.id);
  if(entry.settled){assert.ok(typeof entry.settledDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(entry.settledDate),entry.id);}
  if(entry.payments){
   const paid=entry.payments.reduce((n,p)=>n+p.amount,0);
   assert.equal(entry.settled,paid===entry.amount,entry.id);
  }
 }
 const sale=state.entries.find(x=>x.id==='demo-v1');
 assert.equal(sale.saleItems[0].productId,sale.productId);
 assert.equal(sale.saleItems[0].quantity,sale.productQty);
});