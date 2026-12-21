import {readdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

// Mantém os módulos da mesma versão juntos durante a atualização offline.
const version=process.argv[2];
if(!/^[a-zA-Z0-9-]+$/.test(version||''))throw new Error('Informe uma versão curta, por exemplo 20261113b.');
const root=path.resolve('dist');
for(const file of await readdir(root)){
 if(!/\.(?:mjs|js)$/.test(file)||file==='sw.js')continue;
 const location=path.join(root,file),source=await readFile(location,'utf8');
 const updated=source.replace(/(from\s+['"]\.\/[a-z0-9-]+\.(?:js|mjs))(?:\?v=[a-zA-Z0-9-]+)?(['"])/gi,`$1?v=${version}$2`);
 if(updated!==source)await writeFile(location,updated);
}
const htmlPath=path.join(root,'index.html');
let html=await readFile(htmlPath,'utf8');
html=html.replace(/(\.\/(?:app\.js|style\.css))(?:\?v=[a-zA-Z0-9-]+)?/g,`$1?v=${version}`);
await writeFile(htmlPath,html);
const swPath=path.join(root,'sw.js');
let sw=await readFile(swPath,'utf8');
sw=sw.replace(/cozinha-em-dia-(v\d+)-[a-zA-Z0-9-]+/,`cozinha-em-dia-$1-${version}`);
sw=sw.replace(/('\.\/(?:style\.css|app\.js|db\.js|[a-z0-9-]+\.mjs))(?:\?v=[a-zA-Z0-9-]+)?(')/gi,`$1?v=${version}$2`);
await writeFile(swPath,sw);
