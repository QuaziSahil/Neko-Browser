'use strict';
(()=>{
 const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
 const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let enabled=true,fxPromise,wordIndex=0;
 try{enabled=localStorage.getItem('neko-fx')!=='off'}catch{}
 function preferences(){
   const on=enabled&&!reduce.matches;
   root.dataset.fx=on?'on':'off';
   $('#effects').setAttribute('aria-checked',String(on));
   $('#effects').setAttribute('aria-disabled',String(reduce.matches));
   $('#effects').title=reduce.matches?'Effects are off because your device requests reduced motion.':'Toggle visual effects';
   if(window.SakugaFX)window.SakugaFX.tune.mute=!on;
   if(!on)document.getAnimations().filter(a=>a instanceof Animation&&!a.effect?.target?.closest('video')).forEach(a=>a.cancel());
   const layer=$('canvas.sakuga-fx');if(layer)layer.hidden=!on;
 }
 preferences();reduce.addEventListener?.('change',preferences);
 $('#effects').onclick=()=>{
  if(reduce.matches){message('Effects follow your reduced motion setting.');return}
  enabled=!enabled;preferences();
  try{localStorage.setItem('neko-fx',enabled?'on':'off')}catch{}
  if(enabled)effect($('#effects'),'tap');
 };
 function message(s){
   let el=$('#feedback');
   if(!el){el=document.createElement('div');el.id='feedback';el.setAttribute('role','status');document.body.append(el)}
   el.textContent=s;el.hidden=false;clearTimeout(message.timer);message.timer=setTimeout(()=>el.hidden=true,2500);
 }
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>$('.hero').classList.toggle('asleep',!entry.isIntersecting)).observe($('.hero'));
 const motion=()=>root.dataset.fx==='on';
 function animate(el,frames,ms=240,easing='ease-out'){
   if(motion()&&el.animate)return el.animate(frames,{duration:ms,easing});
 }
 function engine(){
   if(!fxPromise)fxPromise=new Promise(resolve=>{
    const s=document.createElement('script');s.src='./media/core.js';
    s.onload=()=>resolve(window.SakugaFX);s.onerror=()=>{fxPromise=null;resolve(null)};document.head.append(s)
   });
   return fxPromise;
 }
 let last=-500;
 async function effect(target,style,xp=.5,yp=.5){
   if(!motion()||performance.now()-last<115)return;
   last=performance.now();
   const F=await engine();
   if(!F||!motion()||target.hidden){if(!F&&style==='hero')message('Effects could not load. Please try again.');return;}
   const {x,y,w,h}=F.at(target,xp,yp);
   if(y<scrollY||y>scrollY+innerHeight||!w||!h)return;
   const word=(name,size=68,dy=-39)=>F.sfx(name,Math.max(57,Math.min(innerWidth-57,x+12)),Math.max(scrollY+36,y+dy),{size,life:.66});
   switch(style){
    case 'hero':
     F.inkBurst(x,y,{r:95});F.yutaponCubes(x,y,{n:F.tune.light?5:10,size:12});
     F.kutsunaBolt(x-100,y+5,x+84,y-25);word(['dogon','dododo','zubaan','kiraan'][wordIndex++%4],106,-53);break;
    case 'shield':F.auraSwirl(x,y,42);F.slash(x,y,{len:80});word('shakin');break;
    case 'slide':F.afterimageDash(x-67,x,y,{w:42,h:21});F.brakeDust(x,y,{scale:.65});word('shun');break;
    case 'reader':F.seamSlash(x,y,w*.82);F.windRibbon(x-w*.42,y-20,{ang:-1.32,len:115});F.windRibbon(x+w*.42,y+23,{ang:1.72,len:115});break;
    case 'copy':F.impactFlash(x,y,{r:50});F.slash(x,y,{len:70});word('kasha');break;
    default:F.kira(x+7,y-8,{r:8,life:.35});F.ticks(x,y,{n:3,r:7,len:7,life:.22});
   }
 }
 const squash=el=>animate(el,[{scale:'1.06 .86'},{scale:'.96 1.09',offset:.48},{scale:'1.02 .98',offset:.78},{scale:'1'}]);
 document.addEventListener('click',e=>{
   const el=e.target.closest('.action,.mini,.choice h3 button,.levels button');
   if(el)squash(el);
   if(e.target.closest('.get')&&motion()&&window.SakugaFX)effect(el,'tap');
 });
 const menu=$('#menu'),links=$('#links');
 function setMenu(open){links.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open))}
 menu.onclick=()=>setMenu(!links.classList.contains('open'));
 document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){setMenu(false);menu.focus()}});
 const phone=$('.display'),capture=$('.capture'),reveal=$('.reveal'),hot=$('#hot-cat'),hotRead=$('#hot-read');
 let demo=0,reading=false,level=0;
 function burst(el){
   if(!motion()){message(reduce.matches?'Reduced motion is on.':'Turn on Effects to play the burst.');return}
   const hero=el.classList.contains('fly');
   const target=hero?el:hot;const box=target.getBoundingClientRect();
   squash(hero?target:capture);
   effect(box.top+box.height*.5<0?el:target,'hero');
 }
 all('[data-cat],#burst').forEach(el=>el.onclick=()=>burst(el));
 function picture(name,alt){capture.src='./media/'+name+'.png';capture.alt=alt}
 function chooseLevel(i,play=true){
   level=i;
   const names=['Standard','Aggressive','Custom'];
   picture(i===0?'Shields':'Aggressive','Shields with '+names[i]+' selected'+(i===2?' (demo illustration)':''));
   $('#custom').hidden=i!==2;
   $('#explain').textContent=[
     'Checks listed domains and hides common ad spaces.',
     'Also filters ad URLs and more sponsored content. Some sites may break.',
     'Adds your own domains and their subdomains to Aggressive mode.'
   ][i];
   all('[data-level]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.level===i)));
   if(play)effect(all('#hot-level button')[i],'slide');
 }
 function reader(open,play=true){
   reading=open;reveal.hidden=!open;hotRead.classList.toggle('on',open);
   $('#read').textContent=open?'Close Reader':'Open Reader';
   hotRead.setAttribute('aria-label',$('#read').textContent+' in the phone demo');
   if(open&&play){
     animate(reveal,[{clipPath:'inset(43% 0 43% 0 round 24px)'},{clipPath:'inset(0 0 0 0)'}],310,'cubic-bezier(.14,.87,.25,1)');
     effect(phone,'reader');
   }else if(play)animate(capture,[{opacity:.3},{opacity:1}],190);
 }
 function select(i,play=true){
   const same=i===demo;demo=i;
   all('[data-demo]').forEach((el,n)=>{
     el.setAttribute('aria-expanded',String(i===n));$('#demo-'+n).hidden=i!==n;
   });
   hot.hidden=i!==0;$('#hot-level').hidden=i!==1;hotRead.hidden=i!==2;$('#custom').hidden=true;reveal.hidden=true;
   if(i===0){picture('Home','Neko Home');if(play&&same)burst($('#burst'))}
   if(i===1){chooseLevel(level,false);if(play)effect(phone,'shield',.22,.18)}
   if(i===2){picture('Page','Canopy (botany) article on Wikipedia');reader(same?!reading:true,play)}
   if(!same&&play&&i!==2)animate(phone,[{translate:'0 12px',opacity:.25,scale:'.96'},{translate:'0 -2px',opacity:1,scale:'1.01',offset:.75},{translate:'0 0',opacity:1,scale:'1'}],225,'cubic-bezier(.22,.72,.25,1)');
 }
 all('[data-demo]').forEach(el=>el.onclick=()=>select(+el.dataset.demo));
 all('[data-open]').forEach(el=>el.onclick=()=>select(+el.dataset.open,false));
 all('[data-level]').forEach(el=>el.onclick=()=>chooseLevel(+el.dataset.level));
 $('#read').onclick=hotRead.onclick=()=>reader(!reading);
 $('#copy').onclick=async()=>{
   const code=$('code'),sel=getSelection();let ok=false;
   try{await navigator.clipboard.writeText(code.textContent);ok=true}catch{
    const r=new Range();r.selectNodeContents(code);sel.removeAllRanges();sel.addRange(r);
    try{ok=document.execCommand('copy')}catch{}
    if(ok)sel.removeAllRanges();
   }
   $('#copy span').textContent=ok?'Copied!':'Checksum selected · Copy manually';
   if(ok)effect($('#copy'),'copy');
   clearTimeout(window.copyTimer);window.copyTimer=setTimeout(()=>$('#copy span').textContent='Copy SHA-256',3100);
 };
 $('footer a[href="#credits"]').onclick=()=>$('#credits').open=true;
 if(location.hash==='#credits')$('#credits').open=true;
 const movie=$('#movie'),video=$('video'),note=$('#film-note');
 async function play(){
   note.textContent='';
   try{await video.play()}catch(e){if(e.name!=='AbortError')note.textContent='Select Play to start the film.'}
 }
 all('[data-film]').forEach(el=>el.onclick=()=>{
   movie.showModal();
   if(!video.hasAttribute('src'))video.src='./media/neko.mp4';
   video.currentTime=0;play();
 });
 $('#close').onclick=()=>movie.close();
 movie.onclose=()=>video.pause();
 movie.addEventListener('click',e=>{if(e.target===movie&&(e.clientX<movie.getBoundingClientRect().left||e.clientX>movie.getBoundingClientRect().right||e.clientY<movie.getBoundingClientRect().top||e.clientY>movie.getBoundingClientRect().bottom))movie.close()});
 $('#pause').onclick=()=>video.paused?play():video.pause();
 video.onplay=()=>{$('#pause').textContent='Pause';note.textContent=''};
 video.onpause=()=>$('#pause').textContent='Play';
 $('#replay').onclick=()=>{video.currentTime=0;play()};
 $('#full').onclick=async()=>{try{if(video.requestFullscreen)await video.requestFullscreen();else video.webkitEnterFullscreen()}catch{note.textContent='Use the fullscreen control in your video player.'}};
 video.onerror=()=>note.textContent='The film could not load. Check your connection and try again.';
})();
