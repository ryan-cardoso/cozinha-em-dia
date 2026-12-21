import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {openBackupFile} from '../dist/backup-file.mjs';
import {bundleSnapshots} from '../dist/inventory.mjs';

const text=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
const CACHE_NAME=text.match(/const CACHE = '([^']+)'/)[1];
const prepare=({response,offline=false,cache=new Response('Aplicativo'),ocrCache}={})=>{
 const handlers={}, reads=[], requests=[], scope='https://exemplo.test/ced/';
 vm.runInNewContext(text,{URL,Response,
  self:{location:{origin:'https://exemplo.test',href:scope+'sw.js'},registration:{scope},addEventListener:(id,handler)=>handlers[id]=handler},
  fetch:async request=>{requests.push(request);if(offline)throw new TypeError('offline');return response||new Response('Rede');},
  caches:{match:async (request,options)=>{reads.push({request,name:options?.cacheName});return options?.cacheName===CACHE_NAME?cache||undefined:ocrCache||undefined;}}
 });
 const get=(path,mode='navigate')=>{let promise;handlers.fetch({request:{url:new URL(path,scope).href,method:'GET',mode},respondWith:p=>{promise=p;}});return promise;};
 return {get,reads,requests,scope};
};
test('navegação de outras rotas nem intercepta 404 nem cai no painel financeiro',()=>{
 const {get,requests,reads}=prepare({offline:true});
 assert.equal(get('inexistente'),undefined);
 assert.equal(get('api/session'),undefined);
 assert.equal(get('/api/session'),undefined);
 assert.deepEqual(requests,[]);assert.deepEqual(reads,[]);
});
test('página inicial usa apenas cache da versão ativa se estiver offline ou API do site falhar com 5xx',async()=>{
 for(const scenario of [{offline:true},{response:new Response('erro',{status:502})}]){
  const {get,reads,scope}=prepare(scenario);
  assert.equal(await(await get('./')).text(),'Aplicativo');
  assert.deepEqual(reads,[{request:scope+'index.html',name:text.match(/const CACHE = '([^']+)'/)[1]}]);
 }
});
test('403 da página inicial é preservado, e cache vazio não esconde resposta de servidor',async()=>{
 for(const status of [403,404,502]){
  const {get}=prepare({response:new Response('Erro',{status}),cache:null});
  assert.equal((await get('index.html')).status,status);
 }
});
test('módulos estáticos não podem ser atendidos por cache não pertencente à versão',async()=>{
 const {get,reads}=prepare();
 assert.equal(await(await get('app.js','cors')).text(),'Aplicativo');
 assert.match(reads[0].name||'',/^cozinha-em-dia-v/);
});
test('pedido de recuperação explícita do Site ainda prefere o backup offline da interface',async()=>{
 if(!text.includes('recuperar-dados'))return;
 const {get,requests}=prepare();
 assert.equal(await(await get('?recuperar-dados=1')).text(),'Aplicativo');
 assert.equal(requests.length,0);
});
test('JSON truncado é recusado com mensagem de arquivo invalido sem erro técnico',async()=>{
 await assert.rejects(openBackupFile(new Blob(['{"format":'])),/arquivo está incompleto ou tem um formato inválido/);
});
test('GZIP danificado e JSONL inválido recebem a mesma mensagem de arquivo inválido',async()=>{
 const header=new Uint8Array(37);header.set(new TextEncoder().encode('CEDGZIP1'));
 const jsonl=new Blob(['{"malformado"\n']);
 const zipped=await new Response(jsonl.stream().pipeThrough(new CompressionStream('gzip'))).blob();
 for(const payload of [new Uint8Array([65,66,67]),zipped]){
  await assert.rejects(openBackupFile(new Blob([header,payload])),/arquivo está incompleto ou tem um formato inválido/);
 }
});
test('meio centavo matemático segue para cima sem subir valores materialmente abaixo',()=>{
 const date='2026-12-04',ingredient={id:'i',yieldRate:10000};
 const product={id:'x',recipe:{yieldQty:1,components:[{ingredientId:'i',qtyBase:1}]}};
 const run=(amount,quantityBase,quantity)=>bundleSnapshots([{productId:'x',quantity}],[product],[ingredient],
  [{type:'purchase',id:'a',date,ingredientId:'i',quantityBase,amount}],[],date).costSnapshot;
 for(const [amount,base,qty] of [[13,6,27],[13,6,26],[11,6,9],[1001,1000,0.499],[11,6,10],[1,100000,49999]]){
  const q=BigInt(Math.round(qty*1000)), divisor=BigInt(base)*1000n;
  assert.equal(run(amount,base,qty),Number((BigInt(amount)*q*2n+divisor)/(divisor*2n)), {amount,base,qty});
 }
});
test('recursos de OCR preparados são servidos do cache próprio quando offline',async()=>{
 assert.match(text,/cozinha-em-dia-ocr-v2/);
 const {get,reads,requests}=prepare({offline:true,cache:null,ocrCache:new Response('TRAINEDDATA')});
 assert.equal(await(await get('ocr/por.traineddata','cors')).text(),'TRAINEDDATA');
 assert.deepEqual(requests,[]);
 assert.ok(reads.some(read=>typeof read.name==='string'&&read.name.startsWith('cozinha-em-dia-ocr')));
});
test('requisitos fora da pasta OCR não consultam o cache de leitura',async()=>{
 const {get,reads}=prepare({ocrCache:new Response('ocr-errado')});
 assert.equal(await(await get('app.js','cors')).text(),'Aplicativo');
 assert.ok(reads.every(read=>read.name===CACHE_NAME));
});
test('tela de erro da inicialização oferece recuperação sem dead-end',()=>{
 const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
 const card=app.match(/Não foi possível abrir os dados[\s\S]{0,1600}/)?.[0]||'';
 assert.match(card,/data-action="retry-init"/);
 assert.match(card,/data-action="choose-restore"/);
 assert.match(card,/data-action="reset-local-data"/);
 assert.match(card,/id="restore-file"/);
 assert.match(app,/data-action="confirm-reset-local"/);
 assert.match(app,/resetLocalData\(\)/);
});
test('início e ajustes oferecem o negócio exemplo em um clique',()=>{
 const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
 assert.match(app,/data-action="load-demo"/);
 assert.match(app,/data-action="confirm-load-demo"/);
 assert.match(app,/Carregar negócio exemplo/);
 assert.match(app,/buildDemoState\(\)/);
});
test('index.html declara CSP compatível com módulos, OCR, worker e downloads',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 const csp=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
 assert.ok(csp,'meta CSP ausente');
 const directives={};
 for(const part of csp.split(';')){const [key,...values]=part.trim().split(/\s+/);if(key)directives[key]=values;}
 assert.deepEqual(directives['default-src'],["'self'"]);
 assert.deepEqual(directives['connect-src'],["'self'"]);
 assert.ok(directives['script-src'].includes("'self'"));
 assert.ok(directives['script-src'].includes("'wasm-unsafe-eval'"));
 assert.ok(!directives['script-src'].some(value=>["'unsafe-eval'","'unsafe-inline'"].includes(value)));
 assert.ok(directives['worker-src'].includes("'self'"));
 assert.ok(directives['worker-src'].includes('blob:'));
 assert.ok(directives['img-src'].includes('blob:'));
 assert.deepEqual(directives['object-src'],["'none'"]);
 assert.ok(!/\son(click|error|load)=/i.test(html),'handlers inline violariam a CSP');
});
test('a folha de estilo não passa a referir recursos externos',()=>{
 const css=readFileSync(new URL('../dist/style.css',import.meta.url),'utf8');
 assert.ok(!/@import|url\(/.test(css),'style.css referencia recurso externo; revise a CSP');
});
test('script de versão não fixa o prefixo do cache do service worker',()=>{
 const script=readFileSync(new URL('../scripts/version-assets.mjs',import.meta.url),'utf8');
 assert.match(script,/cozinha-em-dia-\$1-\$\{version\}/);
 assert.ok(!script.includes('cozinha-em-dia-v13-'));
});
test('interface identifica a versão final sem rótulo beta',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.ok(!/BETA/i.test(html));
 assert.match(html,/v1\.0/);
});
