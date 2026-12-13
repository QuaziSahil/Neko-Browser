import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {launch} from '../scripts/browser.mjs';
import {score} from './score.mjs';
const proof=process.argv.includes('--proof'),dir=resolve('film/cache');
mkdirSync(dir,{recursive:true});
mkdirSync('film/export',{recursive:true});
const run=args=>execFileSync('ffmpeg',['-loglevel','error','-y',...args],{stdio:'inherit'});
for(const [name,count] of [['guard',71],['demo',94]]){
 run(['-i','film/clips/release-'+name+'.mp4','-map','0:v:0','-vf','setpts=N/(30*TB)','-enc_time_base','1:30','-fps_mode','passthrough','-frames:v',String(count),'-start_number','0',dir+'/'+name+'%d.png']);
}
score(dir+'/score.wav');
const root=resolve('.'),mime={'.png':'image/png','.js':'text/javascript','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer((req,res)=>{
 const f=resolve('.'+req.url.split('?')[0]);
 if(!f.startsWith(root+sep)||!existsSync(f)||!mime[extname(f)]){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[extname(f)]);createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;
try{
 browser=await launch(process.argv.includes('--canvas')?['--disable-webgl']:[]);
 for(const layout of ['portrait','wide']){
  if(process.argv.includes('--portrait')&&layout==='wide'||process.argv.includes('--wide')&&layout==='portrait')continue;
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.message));page.on('console',m=>{if(m.type()==='log')console.log(m.text())});
  await page.goto('http://127.0.0.1:'+server.address().port+'/film/studio.html');
  await page.waitForFunction(()=>window.studio!==undefined);
  await page.evaluate(l=>studio.prepare(l),layout);
  const output='film/export/neko-'+layout;
  const ff=proof?null:spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-i',dir+'/score.wav','-map','0:v','-map','1:a','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-threads','4','-crf','16','-g','60','-c:a','aac','-b:a','160k','-movflags','+faststart','-metadata','title=Neko Browser 2.0 | Small browser. Big entrance.','-metadata','comment=Canopy (botany) by Wikipedia contributors, CC BY-SA 4.0, https://en.wikipedia.org/wiki/Canopy_(botany) https://creativecommons.org/licenses/by-sa/4.0/ • Excerpt shown on screen and reformatted in Reader. Sakuga VFX by Justin Finkelman (MIT). Outfit (OFL 1.1). Original synthesized score.',output+'.mp4'],{stdio:['pipe','inherit','inherit']});
  const exit=ff&&once(ff,'exit');
  const proofs=[6,23,59,99,137,195,240,263,315,350,382,425,459,495,555];
  for(const f of proof?proofs:Array.from({length:600},(_,i)=>i)){
    const jpg=Buffer.from(await page.evaluate(i=>studio.draw(i),f),'base64');
    if(proofs.includes(f))writeFileSync(dir+'/'+layout+f+'.jpg',jpg);
    if(f===555)writeFileSync(output+'.jpg',jpg);
    if(ff&&!ff.stdin.write(jpg))await once(ff.stdin,'drain');
    if(f%90===0)console.log(layout,f);
  }
  if(ff){ff.stdin.end();const [code]=await exit;if(code!==0)throw Error('ffmpeg '+code)}
  await page.close();
 }
}finally{await browser?.close();server.close()}

