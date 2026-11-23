import {runningInAndroid} from './app-platform.mjs?v=20261123f';

export const cloud={available:false,signedIn:false,teams:false,payments:null};

export class CloudError extends Error {
  constructor(message,status){super(message);this.status=status;}
}
export async function cloudRequest(path,body){
  if(runningInAndroid||!navigator.onLine)throw new CloudError('Conecte-se para usar este recurso.',0);
  const response=await fetch(path,{method:body===undefined?'GET':'POST',
    headers:body===undefined?{}:{'Content-Type':'application/json'},
    body:body===undefined?undefined:JSON.stringify(body),
    credentials:'same-origin',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
  const value=await response.json().catch(()=>null);
  if(!response.ok||!value)throw new CloudError(value?.error||'O serviço está temporariamente indisponível.',response.status);
  return value;
}

export async function refreshCloud(){
  try {Object.assign(cloud,await cloudRequest('./api/ced/status'),{available:true});}
  catch {cloud.available=false;cloud.signedIn=false;}
  return cloud;
}

export function signInHref(returnHash){
  return '/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+returnHash);
}
