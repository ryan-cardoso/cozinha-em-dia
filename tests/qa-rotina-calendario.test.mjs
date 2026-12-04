import test from 'node:test';
import assert from 'node:assert/strict';
import {ordersOnDate} from '../dist/orders.mjs';
import {compareSales} from '../dist/comparison.mjs';
import {makeDayReview} from '../dist/day-review.mjs';

const date='2026-11-12';
const order=(id,time,description,{deliveryDate=date,status='open'}={})=>({id,time,description,deliveryDate,status});
const sale=(id,date,amount)=>({id,type:'sale',date,amount,description:'Venda de teste'});
const confirmed=(entries,days)=>Object.fromEntries(days.map(date=>[date,makeDayReview(entries,date,'2026-11-13T09:00:00Z')]));
const isoDays=(from,n)=>Array.from({length:n},(_,i)=>new Date(Date.parse(from+'T12:00:00Z')+i*864e5).toISOString().slice(0,10));

test('entregas com hora explícita aparecem antes das encomendas ainda sem horário',()=>{
 const rows=[
  order('s-1','','Almoço'),order('s-2',null,'Bolo'),
  order('fim','18:30','Combo'),order('meio','12:00','Mesa'),
  order('meianoite','00:00','Reserva'),order('manhã','08:00','Pães'),
  order('cancelada','07:00','Não incluir',{status:'cancelled'}),
  order('amanhã','07:00','Não incluir',{deliveryDate:'2026-11-13'})
 ];
 const before=rows.map(o=>o.id);
 assert.deepEqual(ordersOnDate(rows,date).map(o=>o.id),['meianoite','manhã','meio','fim','s-1','s-2']);
 assert.deepEqual(rows.map(o=>o.id),before);
});

test('encomendas com a mesma hora e sem horário mantêm desempate pelo nome',()=>{
 const rows=[order('t-z','08:00','Zebra'),order('s-z','','Zebra'),order('s-a','','Água'),order('t-a','08:00','Água')];
 assert.deepEqual(ordersOnDate(rows,date).map(o=>o.id),['t-a','t-z','s-a','s-z']);
});

test('todos os dias sem venda conferidos permitem queda de 100% na semana',()=>{
 const rows=[sale('anterior','2026-11-02',4200)];
 const reviews=confirmed(rows,isoDays('2026-11-09',4));
 const result=compareSales(rows,'week',date,date,reviews);
 assert.equal(result.days,4);
 assert.equal(result.now.count,0);
 assert.equal(result.now.total,0);
 assert.equal(result.now.observed,true);
 assert.equal(result.percent,-100);
});

test('uma conferência ausente mantém a comparação semanal pendente',()=>{
 const rows=[sale('anterior','2026-11-02',4200)];
 const reviews=confirmed(rows,['2026-11-09','2026-11-11','2026-11-12']);
 const result=compareSales(rows,'week',date,date,reviews);
 assert.equal(result.now.observed,false);
 assert.equal(result.percent,null);
});

test('mudança de movimento invalida o zero conferido do período até nova revisão',()=>{
 const original=[sale('anterior','2026-11-02',4200)];
 const reviews=confirmed(original,isoDays('2026-11-09',4));
 const moved=[...original,{id:'compra',type:'purchase',date:'2026-11-11',amount:300,description:'Farinha'}];
 assert.equal(compareSales(moved,'week',date,date,reviews).now.observed,false);
 reviews['2026-11-11']=makeDayReview(moved,'2026-11-11');
 assert.equal(compareSales(moved,'week',date,date,reviews).percent,-100);
});

test('mês anterior só exige a conferência dos dias equivalentes e não divide por zero',()=>{
 const sales=[sale('atual','2026-11-12',10700)];
 const reviews=confirmed(sales,isoDays('2026-10-01',12));
 const result=compareSales(sales,'month',date,date,reviews);
 assert.equal(result.before.end,'2026-10-12');
 assert.equal(result.before.observed,true);
 assert.equal(result.before.total,0);
 assert.equal(result.percent,null);
});

test('fim do maior ano de quatro dígitos não consome datas do ano seguinte',()=>{
 const sales=[sale('anterior','9999-12-30',3500)];
 const reviews=confirmed(sales,['9999-12-31']);
 const result=compareSales(sales,'day','9999-12-31','9999-12-31',reviews);
 assert.equal(result.now.end,'9999-12-31');
 assert.equal(result.days,1);
 assert.equal(result.percent,-100);
});
