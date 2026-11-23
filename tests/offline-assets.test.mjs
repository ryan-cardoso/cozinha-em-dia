import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
import path from 'node:path';

test('os módulos e a interface da versão instalada constam no cache offline',async()=>{
 const root=new URL('../dist/',import.meta.url),sw=await readFile(new URL('sw.js',root),'utf8'),html=await readFile(new URL('index.html',root),'utf8');
 const assetsBlock=sw.match(/const ASSETS = \[(.*?)\];/s)?.[1];assert.ok(assetsBlock);
 const assets=new Set([...assetsBlock.matchAll(/'([^']+)'/g)].map(x=>x[1]));
 const check=async spec=>{assert.ok(assets.has(spec),`${spec} está ausente do cache offline`);await access(new URL(spec.split('?')[0],root));};
 for(const spec of [...html.matchAll(/(?:src|href)="(\.\/(?:app\.js|style\.css)\?v=[^"]+)"/g)].map(x=>x[1]))await check(spec);
 assert.match(html,/app\.js\?v=/);assert.match(html,/style\.css\?v=/);
 for(const file of await readdir(root)){
  if(!/\.(?:mjs|js)$/.test(file)||file==='sw.js')continue;
  const source=await readFile(new URL(file,root),'utf8');
  for(const match of source.matchAll(/from\s+['"](\.\/[a-z0-9-]+\.(?:mjs|js)(?:\?v=[a-zA-Z0-9-]+)?)['"]/gi)){
   assert.match(match[1],/\?v=/,`${file} importa um módulo sem versão`);await check(match[1]);
  }
 }
});
