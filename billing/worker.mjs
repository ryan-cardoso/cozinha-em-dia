import {teamApi} from './team.mjs';
import {licensedApi,paymentStatusFor} from './licensed.mjs';
import {failure,json,siteIdentity} from './http.mjs';

export function makeHosted({assets,fetcher=fetch,clock=Date.now,identify=siteIdentity}={}){
  return {async fetch(request,env){
    const {pathname,origin}=new URL(request.url);
    if(!pathname.startsWith('/api/')){
      return assets?assets(request):env.ASSETS?.fetch(request)??new Response('Página indisponível.',{status:404});
    }
    try{
      const user=identify(request);
      const now=clock();
      if(pathname==='/api/ced/status'&&request.method==='GET'){
        let ready=false;
        if(env.DB){
          try{await env.DB.prepare('SELECT 1 FROM ced_team LIMIT 1').first();ready=true;}catch {}
        }
        return json({signedIn:Boolean(user),teams:ready,payments:paymentStatusFor(ready?env:{},origin,now)});
      }
      if(pathname.startsWith('/api/team/'))return await teamApi(request,env.DB,user,now);
      if(pathname.startsWith('/api/pro/'))return await licensedApi(request,env,user,fetcher,now);
      return failure('Endereço indisponível.',404);
    }catch(error){
      if(error instanceof SyntaxError||error instanceof RangeError)return failure('Confira os dados enviados.',400);
      return failure('Serviço temporariamente indisponível. Tente novamente.',503);
    }
  }};
}

export default makeHosted();
