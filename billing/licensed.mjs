import {PRO_PASS,proOffer,checkoutUrl,encode64,isPaymentId} from '../dist/offers.mjs';
import {proConfig} from '../dist/offers-config.mjs';
import {emailAddress,failure,json,readJson,sameOrigin,uuid,utf8} from './http.mjs';

const day=86400000;
const providerBase='https://api.mercadopago.com';

export function commercialStatus(env,now=Date.now()){
  const seller=typeof env.CED_SELLER_NAME==='string'?env.CED_SELLER_NAME.trim().slice(0,160):'';
  const contact=emailAddress(env.CED_SELLER_EMAIL)?env.CED_SELLER_EMAIL:null;
  const config={launchStart:env.CED_PRO_LAUNCH||proConfig.launchStart,
    regularAmount:env.CED_PRO_REGULAR_CENTS ? Number(env.CED_PRO_REGULAR_CENTS):proConfig.regularAmount};
  const offer=proOffer(config,now);
  const sellerId=typeof env.CED_SELLER_ID==='string'&&/^(?:\d{11}|\d{14})$/.test(env.CED_SELLER_ID)?env.CED_SELLER_ID:null;
  const sellerAddress=typeof env.CED_SELLER_ADDRESS==='string'?env.CED_SELLER_ADDRESS.trim().slice(0,240):'';
  return {offer,started:Boolean(config.launchStart),seller,contact,sellerId,sellerAddress};
}

function merchant(env,origin,now){
  const certificate=JSON.parse(env.CED_SIGNING_JWK||'null');
  const status=commercialStatus(env,now);
  const enabled=env.DB&&['test','live'].includes(env.CED_PAYMENT_MODE)&&env.CED_MP_TOKEN&&/^\d{6,24}$/.test(env.CED_MP_COLLECTOR||'')&&
    certificate?.kty==='EC'&&certificate.crv==='P-256'&&certificate.d&&certificate.x&&certificate.y;
  if(!enabled)return null;
  const test=env.CED_PAYMENT_MODE==='test';
  const {kty,crv,x,y}=certificate;
  return {...status,certificate,publicKey:{kty,crv,x,y},test,mode:env.CED_PAYMENT_MODE,origin,
    canBuy:Boolean(status.offer&&(test||(status.seller&&status.contact&&status.sellerId&&status.sellerAddress&&env.CED_MP_WEBHOOK_SECRET)))};
}

export function paymentStatusFor(env,origin,now){
  try {
    const config=merchant(env,origin,now);
    return {canBuy:config?.canBuy??false,canRecover:Boolean(config),publicKey:config?.publicKey??null,
      test:config?.test??false,...commercialStatus(env,now)};
  } catch {return {canBuy:false,canRecover:false,publicKey:null,test:false,...commercialStatus(env,now)};}
}

async function provider(env,fetcher,path,body){
  return await fetcher(providerBase+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
    headers:{Authorization:'Bearer '+env.CED_MP_TOKEN,'Content-Type':'application/json'},
    redirect:'error',signal:AbortSignal.timeout(8500)});
}

async function allowRequest(db,user,action,now,max){
  const hour=Math.floor(now/3600000);
  const result=await db.prepare(`INSERT INTO ced_rate(user,action,hour,hits) VALUES(?,?,?,1)
    ON CONFLICT(user,action) DO UPDATE SET hour=excluded.hour,
    hits=CASE WHEN hour=excluded.hour THEN hits+1 ELSE 1 END WHERE hour<>excluded.hour OR hits<?`)
    .bind(user,action,hour,max).run();
  return result.meta.changes>0;
}

async function checkout(env,config,fetcher,user,body,now){
  if(!config.canBuy||!config.offer)return failure('A venda do Pro ainda está em preparação.',503);
  if(body?.plan!==PRO_PASS.id||body.amount!==config.offer.amount)return failure('A oferta mudou. Atualize a página e confira o valor.',409);
  if(!await allowRequest(env.DB,user.id,'checkout',now,8))return failure('Já há tentativas demais. Tente novamente mais tarde.',429);
  const quote=crypto.randomUUID();
  await env.DB.prepare('INSERT INTO ced_quote(id,user,amount,created,mode) VALUES(?,?,?,?,?)')
    .bind(quote,user.id,config.offer.amount,now,config.mode).run();
  const back=config.origin+'/?ced_checkout=1';
  const result=await provider(env,fetcher,'/checkout/preferences',{
    items:[{id:PRO_PASS.id,title:'Cozinha em Dia Pro · 30 dias',quantity:1,currency_id:'BRL',unit_price:config.offer.amount/100}],
    external_reference:'ced-'+quote,
    back_urls:{success:back,pending:back,failure:back},
    auto_return:'approved',
    expires:true,
    expiration_date_from:new Date(now-60000).toISOString(),
    expiration_date_to:new Date(now+day).toISOString()
  });
  const data=result.ok?await result.json():null;
  const url=checkoutUrl(config.test?data?.sandbox_init_point:data?.init_point);
  return url&&new URL(url).hostname.startsWith('sandbox.')===config.test?json({url}):failure('O Mercado Pago está temporariamente indisponível.',503);
}

async function recordPayment(env,config,fetcher,id,now,user=null){
  const response=await provider(env,fetcher,'/v1/payments/'+id);
  if(response.status===404)return failure('Pagamento ainda indisponível. Tente novamente em instantes.',404);
  if(!response.ok)return failure('A confirmação está temporariamente indisponível.',503);
  const payment=await response.json();
  const reference=typeof payment.external_reference==='string'&&payment.external_reference.startsWith('ced-')?payment.external_reference.slice(4):null;
  if(String(payment.id)!==id||!uuid(reference)||String(payment.collector_id)!==String(env.CED_MP_COLLECTOR)||
    payment.currency_id!=='BRL'||payment.live_mode!==!config.test)return failure('Pagamento indisponível para esta compra.',404);
  const quote=await env.DB.prepare('SELECT user,amount,created FROM ced_quote WHERE id=? AND mode=?').bind(reference,config.mode).first();
  if(!quote||user&&quote.user!==user.id||payment.transaction_amount!==quote.amount/100)return failure('Pagamento indisponível para esta compra.',404);
  if(['refunded','charged_back','cancelled'].includes(payment.status)||(payment.transaction_amount_refunded??0)>0){
    await env.DB.prepare('UPDATE ced_payment SET revoked=1 WHERE id=? AND mode=?').bind(id,config.mode).run();
    return failure('O pagamento foi cancelado ou devolvido.',409);
  }
  if(payment.status!=='approved')return failure('Pagamento pendente. Confira novamente após a aprovação.',409);
  const approved=Date.parse(payment.date_approved);
  if(!Number.isSafeInteger(approved)||approved<quote.created-120000||approved>now+120000)return failure('Confira a data de aprovação.',409);
  await env.DB.prepare(`INSERT OR IGNORE INTO ced_payment(id,user,quote,approved,expires,mode)
    VALUES(?,?,?,?,?,?)`).bind(id,quote.user,reference,approved,approved+PRO_PASS.days*day,config.mode).run();
  return json({ok:true});
}

async function currentAccess(env,config,user,installation,now){
  const {results}=await env.DB.prepare(`SELECT approved FROM ced_payment
    WHERE user=? AND mode=? AND revoked=0 AND approved<=? ORDER BY approved,id`).bind(user.id,config.mode,now+120000).all();
  let until=0;
  for(const row of results)until=Math.max(until,row.approved)+PRO_PASS.days*day;
  if(until<=now)return json({token:null});
  const key=await crypto.subtle.importKey('jwk',config.certificate,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const bytes=utf8.encode(JSON.stringify({plan:PRO_PASS.id,installation,until}));
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes);
  return json({token:encode64(bytes)+'.'+encode64(signature)});
}

// Mercado Pago sends the payment ID in the query string and signs this exact manifest.
async function trustedWebhook(request,secret,now){
  if(!secret)return null;
  const url=new URL(request.url),id=url.searchParams.get('data.id');
  if(!isPaymentId(id)||url.searchParams.get('type')!=='payment')return null;
  const requestId=request.headers.get('x-request-id')||'';
  const parts=(request.headers.get('x-signature')||'').split(',').map(part=>part.trim().split('='));
  const ts=parts.filter(([key])=>key==='ts'),hash=parts.filter(([key])=>key==='v1');
  if(!/^[A-Za-z0-9_-]{3,140}$/.test(requestId)||ts.length!==1||hash.length!==1||
    !/^(\d{10}|\d{13})$/.test(ts[0][1])||!/^[a-fA-F0-9]{64}$/.test(hash[0][1]))return null;
  const raw=ts[0][1],time=Number(raw)*(raw.length===10?1000:1);
  if(Math.abs(now-time)>20*60000)return null;
  const signature=Uint8Array.from(hash[0][1].match(/../g),hex=>parseInt(hex,16));
  const key=await crypto.subtle.importKey('raw',utf8.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('HMAC',key,signature,utf8.encode(`id:${id};request-id:${requestId};ts:${raw};`))?id:null;
}

export async function licensedApi(request,env,user,fetcher=fetch,now=Date.now()){
  const url=new URL(request.url),action=url.pathname.slice('/api/pro/'.length);
  if(request.method!=='POST')return failure('Use o formulário de pagamento.',405);
  const config=merchant(env,url.origin,now);
  if(!config)return failure('Ativação do Pro em preparação.',503);
  if(action==='webhook'){
    const id=await trustedWebhook(request,env.CED_MP_WEBHOOK_SECRET,now);
    if(!id)return failure('Notificação inválida.',403);
    const result=await recordPayment(env,config,fetcher,id,now);
    if(result.status===503)return result;
    return new Response(null,{status:204});
  }
  if(!sameOrigin(request))return failure('Abra o aplicativo no endereço original.',403);
  if(!user)return failure('Entre com a conta usada na compra.',401);
  const body=await readJson(request);
  if(action==='checkout')return await checkout(env,config,fetcher,user,body,now);
  if(!uuid(body?.installation))return failure('Abra novamente a tela de planos.',400);
  if(action==='recover')return await currentAccess(env,config,user,body.installation,now);
  if(action==='confirm'){
    if(!isPaymentId(body.paymentId))return failure('Confira o número no comprovante do Mercado Pago.',400);
    if(!await allowRequest(env.DB,user.id,'confirm',now,18))return failure('Tente novamente mais tarde.',429);
    const result=await recordPayment(env,config,fetcher,body.paymentId,now,user);
    return result.ok?await currentAccess(env,config,user,body.installation,now):result;
  }
  return failure('Endereço indisponível.',404);
}
