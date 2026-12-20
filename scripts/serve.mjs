import http from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {resolve,sep,extname,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
const types={'.json':'application/json','.css':'text/css','.js':'text/javascript','.html':'text/html','.mp4':'video/mp4','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain','.vtt':'text/vtt','.woff2':'font/woff2','.apk':'application/vnd.android.package-archive'};
export function serve(root,port=0){
 root=resolve(root);
 const server=http.createServer((req,res)=>{
  let f;try{const url=new URL(req.url,'http://localhost');
    f=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if(!f.startsWith(root+sep)||!types[extname(f)]||!statSync(f).isFile())throw Error()
  }catch{res.writeHead(404);res.end('Not found');return}
  const n=statSync(f).size;
  const headers={'content-type':types[extname(f)],'accept-ranges':'bytes','cache-control':'no-cache','x-content-type-options':'nosniff'};
  if(f.endsWith('.apk'))headers['content-disposition']='attachment; filename="'+basename(f)+'"';
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=range?Number(range[1]):0,end=range?.[2]?Math.min(n-1,Number(range[2])):n-1;
  if(end<start){res.writeHead(416,{'content-range':'bytes */'+n});res.end();return}
  if(range)headers['content-range']='bytes '+start+'-'+end+'/'+n;
  res.writeHead(range?206:200,{...headers,'content-length':end+1-start});
  if(req.method==='HEAD')res.end();else createReadStream(f,{start,end}).pipe(res);
 });
 return new Promise(resolve=>server.listen(port,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+'/'})));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const s=await serve(process.argv[2]||'dist',Number(process.env.PORT||4189));console.log(s.url);
}
