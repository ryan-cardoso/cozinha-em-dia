import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {makeHosted} from '../billing/worker.mjs';
import {simulationDatabase} from './simulate-d1.mjs';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png',
  '.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const database=simulationDatabase();
const people=new Set(['proprietario','socio','visitante']);
const hosted=makeHosted({
  identify(request){
    const who=request.headers.get('Cookie')?.match(/(?:^|;\s*)ced_preview=([a-z]+)(?:;|$)/)?.[1];
    return people.has(who)?{id:'local-'+who,email:who+'@example.test'}:null;
  },
  async assets(request){
    const pathname=new URL(request.url).pathname;
    const name=pathname==='/'?'index.html':pathname.slice(1);
    if(!/^(ocr\/)?[\w.-]+$/.test(name)||name.startsWith('.'))return new Response(null,{status:404});
    try{
      const bytes=await readFile(new URL('../dist/'+name,import.meta.url));
      return new Response(bytes,{headers:{'Content-Type':types[path.extname(name)]||'application/octet-stream'}});
    }catch{return new Response(null,{status:404});}
  }
});
const supplied=process.argv.indexOf('--port');
const port=Number(supplied>=0?process.argv[supplied+1]:process.env.PORT)||4173;
const publicFlag=process.argv.includes('--public')||process.argv.includes('--host');
const allowPersonas=process.argv.includes('--allow-personas');
const bindHost=publicFlag?'0.0.0.0':'127.0.0.1';
const server=createServer(async (incoming,outgoing)=>{
  try{
    const url=new URL(incoming.url,'http://'+incoming.headers.host);
    const who=allowPersonas?url.searchParams.get('previewPerson'):null;
    if(who&&people.has(who)){
      url.searchParams.delete('previewPerson');
      outgoing.writeHead(302,{Location:url.pathname+url.search,'Set-Cookie':`ced_preview=${who}; Path=/; HttpOnly; SameSite=Strict`});
      outgoing.end();return;
    }
    const method=incoming.method;
    const request=new Request(url,{method,headers:incoming.headers,
      ...(method==='GET'||method==='HEAD'?{}:{body:Readable.toWeb(incoming),duplex:'half'})});
    const result=await hosted.fetch(request,{DB:database});
    outgoing.writeHead(result.status,Object.fromEntries(result.headers));
    if(result.body)Readable.fromWeb(result.body).pipe(outgoing);else outgoing.end();
  }catch{
    outgoing.writeHead(500);outgoing.end('Preview indisponível.');
  }
});
server.listen(port,bindHost,()=>console.log(`Prévia em http://${bindHost}:${port}/${publicFlag?' (exposta na rede via 0.0.0.0) ':' '}`));
