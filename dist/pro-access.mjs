import {PRO_PASS,checkoutUrl,isInstallation,isPaymentId,verifyPass} from './offers.mjs?v=20261221a';
import {runningInAndroid} from './app-platform.mjs?v=20261221a';
import {cloud,cloudRequest} from './cloud.mjs?v=20261221a';

const storageName='cozinha-em-dia-pro';
function read() {
  try {return JSON.parse(localStorage.getItem(storageName)||'{}')||{};}
  catch {return {};}
}
function save(update) {
  const data={...read(),...update};
  localStorage.setItem(storageName,JSON.stringify(data));
  return data;
}
function installation() {
  const existing=read().installation;
  return isInstallation(existing)?existing:save({installation:crypto.randomUUID()}).installation;
}

export async function currentPro() {
  const saved=read();
  return runningInAndroid?null:verifyPass(saved.token,saved.publicKey,saved.installation);
}

export function pendingPaymentId() {return read().paymentId||'';}

export function captureCheckoutReturn(url) {
  if(runningInAndroid||url.searchParams.get('ced_checkout')!=='1')return false;
  const paymentId=url.searchParams.get('payment_id')||url.searchParams.get('collection_id');
  if(isPaymentId(paymentId))save({paymentId});
  url.search='';
  url.hash='planos';
  history.replaceState(null,'',url.pathname+url.hash);
  return true;
}

export async function startProCheckout(amount) {
  if(!cloud.payments?.canBuy||!cloud.signedIn)throw new Error('Entre com a sua conta para comprar.');
  const {url}=await cloudRequest('./api/pro/checkout',{plan:PRO_PASS.id,amount});
  const approved=checkoutUrl(url);
  if(!approved)throw new Error('Não foi possível abrir o Mercado Pago.');
  save({paymentId:''});
  location.assign(approved);
}

export async function recoverPro(paymentId=null) {
  const key=cloud.payments?.publicKey;
  if(!cloud.signedIn||!key)throw new Error('Entre com a conta usada no pagamento.');
  if(paymentId!==null&&!isPaymentId(paymentId))throw new Error('Confira o número no comprovante.');
  const device=installation();
  const payload={installation:device,...(paymentId!==null?{paymentId}:{})};
  const {token}=await cloudRequest(paymentId?'./api/pro/confirm':'./api/pro/recover',payload);
  if(!token){save({token:null,publicKey:key});return null;}
  const pass=await verifyPass(token,key,device);
  if(!pass)throw new Error('Ainda não foi possível ativar o Pro.');
  save({token,publicKey:key,paymentId:''});
  return pass;
}
