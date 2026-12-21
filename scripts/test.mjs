import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {launch} from './browser.mjs';
import {serve} from './serve.mjs';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
const release=JSON.parse(fs.readFileSync('site/downloads/latest.json','utf8'));
const digest=release.sha256, filename='Neko-'+release.version+'.apk';
const out='artifacts/screens',issues=[],report=[];
fs.mkdirSync(out,{recursive:true});
function log(...a){report.push(a.join(' '));console.log(...a)}
function checkAPK(b){assert.equal(b.length,release.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),digest)}
const local=process.argv[2]?null:await serve('dist'),url=local?.url||process.argv[2];
const browser=await launch(['--autoplay-policy=user-gesture-required','--disable-webgl']);
async function watch(page){
 page.on('pageerror',e=>issues.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')issues.push(msg.text())});
 page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())});
}
async function screenshot(pg,name,fullPage=false){
 await pg.evaluate(()=>document.fonts.ready);await pg.screenshot({path:out+'/'+name+'.png',fullPage,animations:'disabled'});
}
async function getDownload(page,el,how='click'){
 const event=page.waitForEvent('download',{timeout:15000});
 if(how==='keyboard')await el.press('Enter');else await el[how]();
 const d=await event;
 assert.equal(d.suggestedFilename(),filename);
 checkAPK(fs.readFileSync(await d.path()));await d.delete()
}
async function film(pg,click,id,first=false){
 await pg.locator(first?'[data-film].watch':'.poster[data-film="'+id+'"]')[click]();
 assert.equal(await pg.locator('video').getAttribute('src'),'./media/'+id+'.mp4');
 const duration=({trip:30,bento:25.6})[id]||20;
 assert.equal(await pg.locator('video track').getAttribute('src'),'./media/'+id+'.vtt');
 const v=pg.locator('video');
 await pg.waitForFunction(()=>document.querySelector('video').currentTime>.13);
 await pg.locator('#pause')[click]();
 assert.ok(await v.evaluate((v,d)=>v.paused&&Math.abs(v.duration-d)<.1,duration));
 await v.evaluate(v=>{v.textTracks[0].mode='hidden';v.currentTime=13.7});
 await pg.waitForFunction(()=>document.querySelector('video track').readyState===2&&document.querySelector('video').textTracks[0].cues?.length>3);
 assert.ok(await v.evaluate((v,d)=>{const cues=v.textTracks[0].cues;return Math.abs(cues[cues.length-1].endTime-d)<.1},duration));
 await pg.locator('#replay')[click]();
 await pg.waitForFunction(()=>document.querySelector('video').currentTime<1&&!document.querySelector('video').paused);
 if(first){
  await pg.locator('#full')[click]();
  await pg.waitForFunction(()=>document.fullscreenElement!==null);
  await pg.evaluate(()=>document.exitFullscreen());
  await pg.keyboard.press('Escape');
 }else await pg.locator('#close')[click]();
 await pg.waitForFunction(()=>!document.querySelector('dialog').open&&document.querySelector('video').paused);
}
try{
 const api=await browser.newContext();
 const apk=await api.request.get(new URL('downloads/'+filename,url).href,{maxRedirects:0});
 assert.equal(apk.status(),200);checkAPK(await apk.body());
 log('Anonymous APK',apk.status(),apk.headers()['content-type'],apk.headers()['content-disposition']||'(host default)',digest);
 if(local){assert.equal(apk.headers()['content-type'],'application/vnd.android.package-archive');assert.match(apk.headers()['content-disposition'],/attachment/)}
 const html=await (await api.request.get(url)).text();
 assert.ok(html.includes('Neko Browser '+release.version+' for Android'));
 assert.ok(html.includes(digest)&&html.includes((release.bytes/1e6).toFixed(2)+' MB'));
 assert.ok(!html.includes('{{')&&!html.includes('Neko-2.0.apk'));
 const feed=await api.request.get(new URL('downloads/latest.json',url).href,{maxRedirects:0});
 assert.equal(feed.status(),200);assert.deepEqual(await feed.json(),release);
 assert.ok(html.includes('./media/install.png'));
 if(html.includes('./media/install.png')){
  const png=PNG.sync.read(await (await api.request.get(new URL('media/install.png',url).href)).body());
  const target=jsQR(new Uint8ClampedArray(png.data),png.width,png.height).data;
  assert.ok(target.endsWith('/#install'));
  if(!local)assert.equal(target,new URL('#install',url).href);
  log('Decoded QR',target);
 }
 await api.close();
 for(const [width,height] of [[1440,960],[390,844],[360,800],[768,1024]]){
  const touch=width<1000,click=touch?'tap':'click';
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,acceptDownloads:true,reducedMotion:'no-preference'});
  const pg=await context.newPage();pg.setDefaultTimeout(local?12500:32000);await watch(pg);
  const requests=[];pg.on('request',req=>requests.push(req.url()));
  await pg.goto(url,{waitUntil:'load'});await pg.evaluate(()=>document.fonts.ready);
  assert.ok(!requests.some(x=>x.endsWith('.mp4')||x.endsWith('core.js')),'heavy media loaded on initial visit');
  assert.equal(await pg.evaluate(()=>document.createElement('canvas').getContext('webgl2')),null);
  assert.ok(await pg.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&document.body.scrollWidth===innerWidth),'overflow '+width);
  assert.ok((await pg.locator('.actions .get').boundingBox()).y<height-58);
  await screenshot(pg,'hero-'+width);
  await pg.evaluate(async()=>{await Promise.all([...document.images].filter(i=>i.src).map(i=>{i.loading='eager';return i.decode()}))});
  await screenshot(pg,'page-'+width,true);
  await pg.keyboard.press('Tab');assert.ok(await pg.locator('.skip').evaluate(a=>a===document.activeElement&&a.matches(':focus-visible')));
  if(touch){await pg.locator('#menu').tap();assert.ok(await pg.locator('#links').isVisible());await pg.keyboard.press('Escape')}
  let count=0;
  for(const a of await pg.locator('a[download]').all()){if(await a.isVisible()){await getDownload(pg,a,!touch&&count===0?'keyboard':click);count++}}
  await pg.evaluate(()=>scrollTo(0,0));
  await pg.locator('.fly')[click]({force:true});await pg.waitForSelector('canvas.sakuga-fx');
  await pg.locator('#effects')[click]();await pg.reload();
  assert.equal(await pg.locator('#effects').getAttribute('aria-checked'),'false');
  await pg.locator('#effects')[click]();
  await pg.locator('.ribbon a').first()[click]();
  await pg.locator('#hot-cat')[click]();await pg.waitForSelector('canvas.sakuga-fx');
  await pg.locator('[data-demo="1"]')[click]();
  for(const i of [1,2,3,0]){
   const button=pg.locator('.levels button').nth(i);await button[click]();
   assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await pg.locator('.capture').getAttribute('src'),'./media/'+['standard','strong','ultra','custom'][i]+'.webp');
   assert.ok((await pg.locator('#explain').textContent()).length>25);
   if(width===390&&i===2){await pg.waitForTimeout(900);await pg.locator('.demo').screenshot({path:out+'/shields-390.png'})}
  }
  await pg.locator('#hot-level button').nth(1)[click]();
  await pg.locator('[data-demo="2"]')[click]();
  assert.ok(await pg.locator('.reveal').isVisible());
  await pg.locator('#read')[click]();assert.ok(!await pg.locator('.reveal').isVisible());
  await pg.locator('#hot-read')[click]();assert.ok(await pg.locator('.reveal').isVisible());
  if(width===1440){await pg.waitForTimeout(900);await pg.locator('.demo').screenshot({path:out+'/reader-1440.png'})}
  await pg.locator('[data-demo="0"]')[click]();
  await pg.locator('#burst')[click]();
  await pg.locator('#copy')[click]();
  await pg.waitForFunction(()=>document.querySelector('#copy span').textContent==='Copied!');
  for(const el of await pg.locator('summary').all()){await el[click]();assert.ok(await el.evaluate(s=>s.parentElement.open));await el[click]()}
  await pg.locator('footer a[href="#credits"]')[click]();assert.ok(await pg.locator('#credits').evaluate(x=>x.open));
  assert.equal(await pg.evaluate(()=>document.body.scrollWidth),width);
  await pg.locator('.panel-shot').first()[click]();
  await pg.waitForSelector('#preview[open]');
  await pg.locator('#next')[click]();
  assert.equal(await pg.locator('#preview-name').textContent(),'Ultra Shields');
  await pg.keyboard.press('ArrowLeft');await pg.locator('#previous')[click]();
  assert.equal(await pg.locator('#preview-name').textContent(),'Updates in Neko');
  await pg.keyboard.press('Escape');
  await film(pg,click,'premiere',true);
  for(const id of (width===1440||width===390?['trip','bento','announce','sakuga','neko']:['trip']))await film(pg,click,id);
  await pg.emulateMedia({reducedMotion:'reduce'});await pg.reload();
  assert.equal(await pg.locator('#effects').getAttribute('aria-checked'),'false');
  await pg.locator('.fly')[click]();assert.equal(await pg.locator('canvas.sakuga-fx').count(),0);
  await pg.locator('[data-demo="2"]').press('Enter');assert.ok(await pg.locator('.reveal').isVisible());
  assert.equal(await pg.evaluate(()=>document.getAnimations().length),0);
  log(width+'x'+height,touch?'touch':'mouse',count,'APK links verified, keyboard, persistent FX, all demos, copy, FAQ, screen previews and film playback, pause, replay, fullscreen, captions, reduced motion and no WebGL passed');
  await context.close()
 }
 const pg=await browser.newPage({viewport:{width:390,height:844}});await watch(pg);
 await pg.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;let once=true;HTMLMediaElement.prototype.play=function(){if(once){once=false;return Promise.reject(new DOMException('Gesture required','NotAllowedError'))}return play.call(this)}});
 const session=await pg.context().newCDPSession(pg);
 await session.send('Network.enable');
 await session.send('Network.emulateNetworkConditions',{offline:false,latency:320,downloadThroughput:185000,uploadThroughput:128000});
 await pg.goto(url,{waitUntil:'domcontentloaded'});assert.ok(await pg.locator('.actions .get').isVisible());
 await pg.locator('.watch').click();await pg.waitForSelector('#film-note:not(:empty)');
 await session.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await pg.locator('#pause').click();await pg.waitForFunction(()=>document.querySelector('video').currentTime>0);
 await pg.locator('#close').click();await pg.close();
 const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:760}});await nojs.goto(url);await getDownload(nojs,nojs.locator('.actions .get'));await nojs.close();
 log('Throttled page, rejected first play, manual recovery and JavaScript-disabled download passed.');
 assert.deepEqual(issues,[]);log('No unexpected browser console errors, page exceptions or HTTP errors.');
 fs.writeFileSync('artifacts/'+(local?'local':'public')+'-tests.txt',report.join('\n')+'\n')
}finally{if(issues.length)console.log(issues);await browser.close();local?.server.close()}

