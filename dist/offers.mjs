export const PRO_PASS = {id:'pro-30', amount:1000, days:30};
const validPrice = price => Number.isInteger(price) && price>0 && price<=10000000;
const offerDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});

export function proOffer(config, time=Date.now()) {
  const start=config.launchStart;
  if (typeof start!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  const date=new Date(start+'T12:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==start) return null;
  const year=date.getUTCFullYear(), month=date.getUTCMonth()+6;
  const maxDay=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const end=new Date(Date.UTC(year,month,Math.min(maxDay,date.getUTCDate()))).toISOString().slice(0,10);
  const today=offerDate.format(time);
  if (today<start) return null;
  if (today<end) return {amount:PRO_PASS.amount,end,promotion:true};
  return validPrice(config.regularAmount)?{amount:config.regularAmount,end,promotion:false}:null;
}
const checkoutOrigins = new Set(['https://www.mercadopago.com.br','https://sandbox.mercadopago.com.br']);
const installationPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isInstallation = id => typeof id==='string' && installationPattern.test(id);
export const isPaymentId = value => typeof value==='string' && /^\d{6,24}$/.test(value);

export function checkoutUrl(value) {
  try {
    const url = new URL(value);
    return checkoutOrigins.has(url.origin) && !url.username && !url.password &&
      url.pathname.startsWith('/checkout/') ? url.href : null;
  } catch {return null;}
}

export function encode64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

export function decode64(value) {
  if (!/^[\w-]+$/.test(value)) throw new Error('Código inválido.');
  return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
}

export async function verifyPass(token, publicKey, installation, now=Date.now()) {
  if (!publicKey || !isInstallation(installation) || typeof token!=='string' || token.length>1800) return null;
  try {
    const [payload,signature,extra]=token.split('.');
    if (!payload || !signature || extra!==undefined) return null;
    const bytes=decode64(payload);
    const key=await crypto.subtle.importKey('jwk',publicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if (!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode64(signature),bytes)) return null;
    const pass=JSON.parse(new TextDecoder().decode(bytes));
    if (pass.plan!==PRO_PASS.id || pass.installation!==installation || !Number.isSafeInteger(pass.until) || pass.until<=now) return null;
    return pass;
  } catch {return null;}
}
