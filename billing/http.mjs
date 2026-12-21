export const utf8 = new TextEncoder();
export const uuid = value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
export const emailAddress=value=>typeof value==='string'&&value.length<=180&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

export function json(value,status=200){
  return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}
export const failure=(error,status)=>json({error},status);

export async function readJson(request,maxBytes=4096){
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json') throw new Error('Formato inválido.');
  const reader=request.body?.getReader();
  if(!reader)throw new Error('Conteúdo ausente.');
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let text='',size=0;
  try {
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>maxBytes)throw new RangeError('Conteúdo maior do que o limite.');
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  } finally {await reader.cancel().catch(()=>{});reader.releaseLock();}
}

export function sameOrigin(request,origin=new URL(request.url).origin){
  return request.headers.get('Origin')===origin;
}

export async function sha256(value){
  const bytes=await crypto.subtle.digest('SHA-256',utf8.encode(value));
  return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
}

// This is called only from the Sites Worker, after the host has resolved sign-in.
// AVISO DE SEGURANÇA: esta função confia nos headers oai-authenticated-user-id e
// oai-authenticated-user-email enviados pelo host/reverse-proxy. O deployment de
// produção DEVE garantir que um reverse proxy confiável sanitize (remova ou valide)
// esses headers antes de chegar ao Worker, caso contrário qualquer cliente pode
// usurpar a identidade de outro usuário. Ative somente mediante configuração explícita
// de reverse proxy confiável (não exponha diretamente sem essa sanitização na borda).
export function siteIdentity(request){
  const id=request.headers.get('oai-authenticated-user-id')?.trim();
  const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  return id&&id.length<=256&&emailAddress(email)?{id,email}:null;
}
