import test from 'node:test';
import assert from 'node:assert/strict';
import {PRO_PASS,checkoutUrl,proOffer,verifyPass} from '../dist/offers.mjs';
import {makeHosted} from '../billing/worker.mjs';
import {simulationDatabase} from '../scripts/simulate-d1.mjs';

const origin='https://cozinha.test',now=Date.UTC(2026,10,23,15),day=86400000;
const {publicKey,privateKey}=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const verifyKey=await crypto.subtle.exportKey('jwk',publicKey);
const signing=JSON.stringify(await crypto.subtle.exportKey('jwk',privateKey));
const installation=crypto.randomUUID();
const owner={id:'owner',email:'owner@example.test'}, other={id:'other',email:'other@example.test'};

function fixture(){
 const env={DB:simulationDatabase(),CED_MP_COLLECTOR:'400000123',CED_MP_TOKEN:'ficticio',CED_PAYMENT_MODE:'test',
   CED_SIGNING_JWK:signing,CED_MP_WEBHOOK_SECRET:'teste-assinatura',CED_PRO_LAUNCH:'2026-05-24',CED_PRO_REGULAR_CENTS:'2500'};
 let clock=now,preference,payment,lookups=0;
 const fakeProvider=async(url,options)=>{
  assert.equal(options.headers.Authorization,'Bearer ficticio');
  if(url.endsWith('/checkout/preferences')){
   preference=JSON.parse(options.body);
   payment={id:12345678,status:'approved',currency_id:'BRL',transaction_amount:10,transaction_amount_refunded:0,
    external_reference:preference.external_reference,collector_id:400000123,live_mode:false,date_approved:new Date(clock).toISOString()};
   return Response.json({sandbox_init_point:'https://sandbox.mercadopago.com.br/checkout/v1/redirect?pref_id=example'});
  }
  assert.equal(url,'https://api.mercadopago.com/v1/payments/12345678');
  lookups++;
  return Response.json(payment);
 };
 const service=makeHosted({fetcher:fakeProvider,clock:()=>clock});
 function post(endpoint,data,account=owner,from=origin){
   const headers={'Content-Type':'application/json',Origin:from};
   if(account)Object.assign(headers,{'oai-authenticated-user-id':account.id,'oai-authenticated-user-email':account.email});
   return service.fetch(new Request(origin+'/api/pro/'+endpoint,{method:'POST',headers,body:JSON.stringify(data)}),env);
 }
 async function webHook(valid){
   const path='/api/pro/webhook?type=payment&data.id=12345678';
   const ts=String(clock), id='teste-1', key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.CED_MP_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
   const h=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`id:12345678;request-id:${id};ts:${ts};`));
   const hex=valid?Buffer.from(h).toString('hex'):'0'.repeat(64);
   return service.fetch(new Request(origin+path,{method:'POST',headers:{'x-request-id':id,'x-signature':`ts=${ts},v1=${hex}`}}),env);
 }
 return {post,webHook,env,start:()=>post('checkout',{plan:PRO_PASS.id,amount:1000}),preference:()=>preference,
   set:(patch)=>Object.assign(payment,patch),clock:(value)=>{clock=value;},lookups:()=>lookups};
}

test('checkout vincula a compra de R$ 10 por 30 dias à conta e recupera em outro navegador',async()=>{
 const f=fixture();
 const start=await f.start();
 assert.equal(start.status,200);
 assert.match((await start.json()).url,/sandbox\.mercadopago/);
 assert.equal(f.preference().items[0].unit_price,10);
 assert.equal(f.preference().back_urls.success,origin+'/?ced_checkout=1');
 const payment={installation,paymentId:'12345678'};
 assert.equal((await f.post('confirm',payment,other)).status,404);
 const first=await f.post('confirm',payment);
 assert.equal(first.status,200);
 const token=(await first.json()).token;
 const pass=await verifyPass(token,verifyKey,installation,now);
 assert.equal(pass.until,now+30*day);
 const renewed=await f.post('confirm',payment);
 assert.equal((await verifyPass((await renewed.json()).token,verifyKey,installation,now)).until,pass.until);
 const newDevice=crypto.randomUUID(),recover=await f.post('recover',{installation:newDevice});
 assert.equal((await verifyPass((await recover.json()).token,verifyKey,newDevice,now)).until,pass.until);
 assert.equal((await(await f.post('recover',{installation:newDevice},other)).json()).token,null);
 assert.equal(await verifyPass(token,verifyKey,newDevice,now),null);
 assert.equal(await verifyPass(token+'a',verifyKey,installation,now),null);
 assert.equal(await verifyPass(token,verifyKey,installation,pass.until),null);
});
test('rejeita compra sem login, sem origem e com preço divergente',async()=>{
 const f=fixture();
 assert.equal((await f.post('checkout',{plan:PRO_PASS.id,amount:1000},null)).status,401);
 assert.equal((await f.post('checkout',{plan:PRO_PASS.id,amount:1000},owner,'https://outra.test')).status,403);
 assert.equal((await f.post('checkout',{plan:PRO_PASS.id,amount:999})).status,409);
 assert.equal(checkoutUrl('https://mercadopago.com.br.exemplo.org/checkout/teste'),null);
});
test('a mudança de preço não invalida a compra feita na oferta',async()=>{
 const f=fixture();
 assert.equal((await f.start()).status,200);
 f.clock(now+day);
 assert.equal((await f.start()).status,409);
 const confirmed=await f.post('confirm',{installation,paymentId:'12345678'});
 assert.equal(confirmed.status,200);
 assert.equal((await verifyPass((await confirmed.json()).token,verifyKey,installation,now+day)).until,now+30*day);
});
test('bloqueia valores, recebedores, modos, moedas e referências divergentes',async()=>{
 for(const patch of [{transaction_amount:19.90},{collector_id:40009999},{live_mode:true},{currency_id:'USD'},{external_reference:'ced-'+crypto.randomUUID()}]){
   const f=fixture();await f.start();f.set(patch);
   assert.equal((await f.post('confirm',{installation,paymentId:'12345678',status:'approved'})).status,404);
   assert.equal((await(await f.post('recover',{installation})).json()).token,null);
 }
});
test('Pix pendente não libera acesso; webhook assinado confirma e estorno revoga',async()=>{
 const f=fixture();await f.start();
 f.set({status:'pending'});
 assert.equal((await f.post('confirm',{installation,paymentId:'12345678'})).status,409);
 assert.equal((await f.webHook(false)).status,403);
 assert.equal(f.lookups(),1);
 f.set({status:'approved'});
 assert.equal((await f.webHook(true)).status,204);
 assert.ok((await(await f.post('recover',{installation})).json()).token);
 f.set({status:'refunded',transaction_amount_refunded:10});
 assert.equal((await f.webHook(true)).status,204);
 assert.equal((await(await f.post('recover',{installation})).json()).token,null);
});
test('preço de lançamento usa seis meses de calendário em São Paulo',()=>{
 const cfg={launchStart:'2026-11-30',regularAmount:null};
 assert.equal(proOffer(cfg,Date.parse('2026-11-30T02:59:59Z')),null);
 assert.deepEqual(proOffer(cfg,Date.parse('2026-11-30T03:00:00Z')),{amount:1000,end:'2027-05-30',promotion:true});
 assert.equal(proOffer(cfg,Date.parse('2027-05-30T03:00:00Z')),null);
 assert.deepEqual(proOffer({...cfg,regularAmount:2500},Date.parse('2027-05-30T03:00:00Z')),{amount:2500,end:'2027-05-30',promotion:false});
});
