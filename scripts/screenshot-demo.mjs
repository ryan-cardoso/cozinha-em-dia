// Captura screenshots reais do fluxo de demonstração com Edge/Chrome headless (CDP).
// Uso: node scripts/screenshot-demo.mjs  — grava em docs/screenshots/ e falha se houver
// erro de console ou arquivo vazio. Sem dependências externas.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
const dist=path.join(root,'dist');
const outDir=path.join(root,'docs','screenshots');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.traineddata':'application/octet-stream','.js.map':'application/json','.txt':'text/plain; charset=utf-8','.json':'application/json'};

const server=createServer(async(incoming,outgoing)=>{
 try{
  const url=new URL(incoming.url,'http://127.0.0.1');
  const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
  if(!/^[\w./-]+$/.test(name)||name.includes('..')){outgoing.writeHead(404);outgoing.end();return;}
  const bytes=await readFile(path.join(dist,name));
  outgoing.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream','Cache-Control':'no-store'});
  outgoing.end(bytes);
 }catch{outgoing.writeHead(404);outgoing.end('NotFound');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}/`;

const candidates=[
 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
 process.env.ProgramFiles?path.join(process.env.ProgramFiles,'Microsoft\\Edge\\Application\\msedge.exe'):'',
 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);
const browser=candidates.find(existsSync);
if(!browser)throw new Error('Edge/Chrome não encontrado para os screenshots.');

function launch(args){
 return new Promise((resolve,reject)=>{
  const child=spawn(browser,args,{stdio:['ignore','ignore','pipe']});
  let buffer='';
  const timer=setTimeout(()=>{child.kill();reject(new Error('O navegador não iniciou.'));},25000);
  child.stderr.on('data',chunk=>{
   buffer+=chunk;
   const match=buffer.match(/DevTools listening on (ws:\/\/\S+)/);
   if(match){clearTimeout(timer);resolve({child,wsUrl:match[1]});}
  });
  child.on('error',error=>{clearTimeout(timer);reject(error);});
  child.on('exit',code=>{clearTimeout(timer);reject(new Error('Navegador encerrado cedo (código '+code+').'));});
 });
}

const profile=path.join(tmpdir(),'ced-screenshot-profile');
const flags=['--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--disable-gpu','--window-size=1366,900','--force-device-scale-factor=1','--hide-scrollbars','--user-data-dir='+profile,'--allow-running-insecure-content','about:blank'];
let session;
try{session=await launch(['--headless=new',...flags]);}
catch{session=await launch(['--headless',...flags]);}
const {child,wsUrl}=session;

const websocket=await new Promise((resolve,reject)=>{
 const socket=new WebSocket(wsUrl);
 socket.addEventListener('open',()=>resolve(socket));
 socket.addEventListener('error',()=>reject(new Error('Falha no WebSocket do DevTools.')));
});
let nextId=0;
const pending=new Map(),listeners=new Set();
websocket.addEventListener('message',event=>{
 const message=JSON.parse(event.data);
 if(message.id&&pending.has(message.id)){
  const {resolve,reject}=pending.get(message.id);pending.delete(message.id);
  if(message.error)reject(new Error(message.error.message));else resolve(message.result);
 }else if(message.method){for(const listener of listeners)listener(message);}
});
const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
 const id=++nextId;pending.set(id,{resolve,reject});
 websocket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
});

const errors=[];
listeners.add(message=>{
 if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails?.exception?.description||message.params.exceptionDetails?.text||'exceção no console');
 if(message.method==='Log.entryAdded'&&message.params.entry.level==='error')errors.push(message.params.entry.text);
 if(message.method==='Runtime.consoleAPICalled'&&message.params.type==='error')errors.push(message.params.args?.map(argument=>argument.value??argument.description??'').join(' ')||'console.error');
});

const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const inSession=(method,params={})=>send(method,params,sessionId);
await inSession('Page.enable');
await inSession('Runtime.enable');
await inSession('Log.enable');

const evaluate=async expression=>{
 const result=await inSession('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text||'falha ao avaliar no navegador');
 return result.result?.value;
};
const waitFor=async(expression,label,timeout=20000)=>{
 const start=Date.now();
 while(Date.now()-start<timeout){
  if(await evaluate(expression))return;
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 throw new Error('Tempo esgotado esperando: '+label);
};
await mkdir(outDir,{recursive:true});
const shot=async name=>{
 const {data}=await inSession('Page.captureScreenshot',{format:'png'});
 const file=path.join(outDir,name);
 await writeFile(file,Buffer.from(data,'base64'));
 const size=(await stat(file)).size;
 if(size<=0)throw new Error('Screenshot vazio: '+name);
 console.log(`${name} — ${size} bytes`);
};

try{
 await inSession('Page.navigate',{url:base});
 // 1) Tela inicial com o botão de demonstração e carregamento em um clique.
 await waitFor(`!!document.querySelector('[data-action="load-demo"]')`,'botão do negócio exemplo');
 await evaluate(`document.querySelector('[data-action="load-demo"]').click()`);
 await waitFor(`document.querySelector('#top-business')?.textContent==='Lanches da Ana'`,'painel com dados de exemplo');
 await waitFor(`!!document.querySelector('.hero-card')`,'card de meta');
 const body=await evaluate(`document.body.innerText`);
 for(const expected of ['Preços que aumentaram','Confira seu estoque'])
  if(!body.includes(expected))throw new Error('O painel não mostrou: '+expected);
 if(!/META (DIÁRIA|RESTANTE)|SUAS METAS/.test(body))throw new Error('O painel não mostrou a meta.');
 await shot('01-painel-meta.png');

 // 2) Página de produtos com as tendências de reajuste.
 await evaluate(`location.hash='produtos'`);
 await waitFor(`!!document.querySelector('[data-action="simulate-price"]')`,'página de produtos');
 const productsText=await evaluate(`document.body.innerText`);
 if(!/subiu|caiu/.test(productsText))throw new Error('A página de produtos não mostrou tendências de preço.');
 await shot('03-produtos-tendencias.png');

 // 3) Simulação de reajuste: taxa e sobra desejada calculadas no diálogo.
 await evaluate(`document.querySelector('[data-action="simulate-price"]').click()`);
 await waitFor(`document.querySelector('#dialog')?.open&&!!document.querySelector('form[data-form="pricing"]')`,'diálogo de simulação');
 await evaluate(`(()=>{const form=document.querySelector('form[data-form="pricing"]');form.elements.feeRate.value='5';form.elements.targetRate.value='30';form.requestSubmit();return true;})()`);
 await waitFor(`(document.querySelector('[data-price-result]')?.textContent||'').length>20`,'resultado da simulação');
 await shot('02-simulacao-preco.png');
 await evaluate(`document.querySelector('#dialog [data-action="close-dialog"]')?.click()`);

 // 4) Resumos do mês com a planilha/exportação aberta.
 await evaluate(`location.hash='resumos'`);
 await waitFor(`!!document.querySelector('[data-action="period"][data-period="month"]')`,'resumos');
 await evaluate(`document.querySelector('[data-action="period"][data-period="month"]').click()`);
 await waitFor(`document.querySelector('[data-action="period"][data-period="month"].active')`,'período mensal');
 await evaluate(`document.querySelector('[data-action="open-report"]').click()`);
 await waitFor(`document.querySelector('#dialog')?.open&&!!document.querySelector('[data-action="download-report"]')`,'dialog de exportação');
 await shot('04-relatorio-exportacao.png');

 if(errors.length){console.error('Erros de console capturados:');for(const error of errors)console.error(' - '+error);process.exitCode=1;}
 else console.log('Console sem erros.');
}catch(error){
 console.error(error.message);
 if(errors.length){console.error('Erros de console capturados:');for(const item of errors)console.error(' - '+item);}
 process.exitCode=1;
}finally{
 try{websocket.close();}catch{}
 child.kill();
 server.close();
}