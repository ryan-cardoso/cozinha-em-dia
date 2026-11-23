const notFound=()=>new Response('Página não encontrada.',{status:404});

export function serveEmbedded(files,request){
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const url=new URL(request.url);
  const name=url.pathname==='/'?'/index.html':url.pathname;
  if(!Object.hasOwn(files,name))return notFound();
  const [mime,etag,encoded]=files[name];
  const headers={
    'Content-Type':mime,
    'ETag':etag,
    'Cache-Control':name.endsWith('/index.html')||name==='/sw.js'?'private, no-cache':'private, max-age=3600',
    'Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff'
  };
  if(request.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers});
  if(request.method==='HEAD')return new Response(null,{headers});
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const body=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(body,{headers});
}
