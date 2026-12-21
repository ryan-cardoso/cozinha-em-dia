import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';

const root=fileURLToPath(new URL('..',import.meta.url)).replace(/[\\/]$/,'');
const web=path.join(root,'dist');
const encodings={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json',
  '.txt':'text/plain; charset=utf-8','.traineddata':'application/octet-stream'};
const skipped=new Set(['server','.openai','_appgen_meta']);
const allAssets={};

async function embed(dir){
  for(const child of await readdir(dir,{withFileTypes:true})){
    if(skipped.has(child.name))continue;
    const file=path.join(dir,child.name);
    if(child.isDirectory()){await embed(file);continue;}
    if(!child.isFile())continue;
    const relative=path.relative(web,file).replaceAll(path.sep,'/');
    if(/core-(?:relaxed)?simd/.test(relative))continue;
    let contents=await readFile(file);
    if(relative==='receipt-ocr.mjs'){
      // Keep one general-purpose build of the reader in the hosted Worker.
      const js=contents.toString('utf8').replace("'tesseract-core-simd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm.js',",'')
        .replace("corePath:dir","corePath:new URL('tesseract-core-lstm.wasm.js',base).href")
        .replace("ocr-v2","ocr-v3");
      contents=Buffer.from(js);
    }
    allAssets['/'+relative]=[encodings[path.extname(file)]||'application/octet-stream',
      '"'+createHash('sha256').update(contents).digest('hex').slice(0,16)+'"',gzipSync(contents).toString('base64')];
  }
}

// The server uses named, acyclic local imports. The Sites Worker ESM artifact is a single module.
const modules=new Map(),blocks=[];
async function bundle(file){
  if(modules.has(file)){
    const entry=modules.get(file);
    if(!entry.ready)throw new Error('Importação circular: '+file);
    return entry.name;
  }
  const group={name:'cedModule'+modules.size,ready:false};
  modules.set(file,group);
  let source=await readFile(file,'utf8');
  const imports=Array.from(source.matchAll(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];[ \t]*$/gm));
  for(const match of imports){
    const target=path.resolve(path.dirname(file),match[2].split('?')[0]);
    if(!match[2].startsWith('.')||!target.startsWith(root+path.sep))throw new Error('Importação externa inesperada.');
    const module=await bundle(target);
    source=source.replace(match[0],`const {${match[1].replace(/\s+as\s+/g,':')}} = ${module};`);
  }
  const exports=[];
  source=source.replace(/^export\s+(async\s+function|function|const|let|class)\s+(\w+)/gm,(_,type,name)=>{
    exports.push(name);return type+' '+name;
  });
  const defaultLine=source.match(/^export default ([^\n]+);[ \t]*$/m);
  if(defaultLine)source=source.replace(defaultLine[0],'const cedDefault = '+defaultLine[1]+';');
  if(/^(import|export)\s/m.test(source))throw new Error('Módulo contém sintaxe não suportada: '+file);
  blocks.push(`const ${group.name}=(()=>{\n${source}\nreturn {${exports.join(',')}${defaultLine?',default:cedDefault':''}};\n})();`);
  group.ready=true;
  return group.name;
}
await embed(web);
const host=await bundle(path.join(root,'billing/worker.mjs'));
const handler=await bundle(path.join(root,'scripts/asset-response.mjs'));
const code=blocks.join('\n')+`\nconst files=${JSON.stringify(allAssets)};\nexport default ${host}.makeHosted({assets:request=>${handler}.serveEmbedded(files,request)});\n`;
if(gzipSync(code).length>3*1024*1024)throw new Error('O bundle ultrapassa 3 MiB compactados.');
const target=path.join(web,'server');
await mkdir(target,{recursive:true});
await writeFile(path.join(target,'index.js'),code);
console.log(`Worker pronto com ${Object.keys(allAssets).length} recursos e ${gzipSync(code).length} bytes compactados.`);
