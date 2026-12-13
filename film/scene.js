import * as T from '../node_modules/three/build/three.module.js';
const art=document.querySelector('#art'),c=art.getContext('2d',{alpha:false});
const ink='#211d49',paper='#fffdf5',white='#ffffff',pink='#ff6aa5',lilac='#baacff',violet='#6042be',mint='#acedd6',yellow='#ffdb61';
const media='../site/media/',images={},frames={};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3,lerp=(a,b,t)=>a+(b-a)*t;
const back=x=>1+2.70158*(clamp(x)-1)**3+1.70158*(clamp(x)-1)**2;
const wave=x=>Math.sin(x*Math.PI);
function tween(f,keys){for(let i=1;i<keys.length;i++){let [b,q]=keys[i],[a,p]=keys[i-1];if(f<=b)return lerp(p,q,clamp((f-a)/(b-a)))}return keys.at(-1)[1]}
const image=async src=>{let im=new Image;im.src=src;await im.decode();return im};
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
let W,H,P,renderer,camera,screen,stage,tex,rig,plate,pattern;
const F=window.SakugaFX;
async function prepare(layout){
 P=layout==='portrait';W=art.width=P?1080:1920;H=art.height=P?1920:1080;
 c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';
 await Promise.all([900,800,700,600].map(w=>document.fonts.load(w+' 120px Outfit')));
 await Promise.all(['body','scarf','vista','clouds','mark','Home'].map(async n=>images[n]=await image((['body','scarf'].includes(n)?'./':media)+n+(n==='Home'?'.png':'.svg'))));
 const dot=canvas(18,18),g=dot.getContext('2d');g.fillStyle=ink;g.beginPath();g.arc(9,9,3,0,7);g.fill();pattern=c.createPattern(dot,'repeat');
 plate=canvas(594,1194);screen=plate.getContext('2d');screen.imageSmoothingQuality='high';
 // A deep extruded bezel and an exact 540 x 1140 decoded screen in orthographic space.
 const gl=canvas(W,H).getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl){console.log('Canvas 2D fallback');return}
 renderer=new T.WebGLRenderer({canvas:gl.canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H,false);renderer.setClearColor(0x000000,0);
 stage=new T.Scene();camera=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,4000);camera.position.z=2000;
 rig=new T.Group();stage.add(rig);
 const shape=new T.Shape();shape.moveTo(-225,-586);shape.lineTo(225,-586);shape.quadraticCurveTo(286,-586,286,-525);shape.lineTo(286,525);shape.quadraticCurveTo(286,586,225,586);shape.lineTo(-225,586);shape.quadraticCurveTo(-286,586,-286,525);shape.lineTo(-286,-525);shape.quadraticCurveTo(-286,-586,-225,-586);
 const shell=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:28,bevelSize:6,bevelThickness:6,bevelSegments:5}),new T.MeshStandardMaterial({color:0x493776,metalness:.3,roughness:.43}));shell.position.z=-38;rig.add(shell);
 stage.add(new T.AmbientLight(0xffffff,1.5));let sun=new T.DirectionalLight(0xfff0ff,3);sun.position.set(-1,1,.3);stage.add(sun);
 tex=new T.CanvasTexture(plate);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 rig.add(new T.Mesh(new T.PlaneGeometry(594,1194),new T.MeshBasicMaterial({map:tex,transparent:true})));
 console.log('Three.js '+T.REVISION+' / orthographic '+W+' x '+H);
}
function local(x,y,angle,fn){c.save();c.translate(x,y);c.rotate(angle);fn();c.restore()}
function fill(col){c.fillStyle=col;c.fill()}
function stroke(col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function poly(coords,col,edge,width=5){
 c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();fill(col);if(edge)stroke(edge,width);
}
function rect(x,y,w,h,r,col,edge,line=6){c.beginPath();c.roundRect(x,y,w,h,r);fill(col);if(edge)stroke(edge,line)}
function circle(x,y,r,col,edge,w=5){c.beginPath();c.arc(x,y,r,0,7);fill(col);if(edge)stroke(edge,w)}
function star(x,y,r,ang=.1,color=yellow){
 local(x,y,ang,()=>{c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(r*.12,-r*.08,r*.83,0);c.quadraticCurveTo(r*.1,r*.12,0,r);c.quadraticCurveTo(-r*.09,r*.11,-r*.83,0);c.quadraticCurveTo(-r*.12,-r*.09,0,-r);fill(color);stroke(ink,Math.max(3,r*.09))});
}
function label(s,x,y,size,color=ink,opt={}){
 local(x,y,opt.rot||0,()=>{if(opt.italic)c.transform(1,0,-.14,1,0,0);
 c.font=(opt.weight||900)+' '+size+'px Outfit';c.textAlign=opt.align||'center';c.letterSpacing=(opt.spacing??-.052)*size+'px';
 if(opt.outline){c.strokeStyle=ink;c.lineWidth=opt.outline;c.strokeText(s,4,opt.outline>18?12:4);c.strokeStyle=white;c.lineWidth=opt.outline*.8;c.strokeText(s,0,0)}
 c.fillStyle=color;c.fillText(s,0,0)})
}
function badge(text,x,y,w,h,col,angle=-.046){
 local(x,y,angle,()=>{rect(-w/2+7,-h/2+9,w,h,h*.26,ink);rect(-w/2,-h/2,w,h,h*.26,col,ink,6);label(text,0,h*.19,h*.53,ink,{weight:800,spacing:-.025})})
}
function speed(f,x,y,intensity){
 c.save();c.globalAlpha=clamp(intensity);
 for(let i=0;i<34;i++){
 const s=(i*3337)%97/97,a=i*2.4,k=(i*.36-f*.034)%1;
 local(x,y,a,()=>{let d=(.33+((k+1)%1)*.59)*Math.min(W,H);poly([d,0,d+670+s*300,-(3+s*15),d+430,4+s*27],i%5===0?ink:white)})
 }c.restore()
}
function boom(f,x,y,r){
 if(f<0||f>=24)return;
 const t=f/24;
 local(x,y,t*.28,()=>{
 if(t<.57){const a=[];for(let i=0;i<38;i++){let d=r*(i%2?.43:.97+.24*Math.cos(i*9))*back(f/6)*(1-.48*t),v=i*Math.PI/19;a.push(d*Math.cos(v),d*Math.sin(v))}
 poly(a,t<.07?ink:pink,ink,11);c.scale(.74,.74);poly(a,white,ink,7);c.scale(1/.74,1/.74)}
 for(let i=0;i<14;i++){let a=i*2.4,d=r*(.37+ease(t)*(.82+.4*Math.sin(i*21))),s=(15+14*(i%3))*(1-t*t);
 local(d*Math.cos(a),d*Math.sin(a)+145*t*t,t*5+i,()=>{
 if(i%3===0){circle(0,0,s*1.55,white,ink,3);circle(-s*.9,0,s,white)}
 else{rect(-s,-s,2*s,2*s,1,i%2?lilac:paper,ink,4);poly([-s,-s,0,-1.6*s,2*s,-1.6*s,s,-s],white,ink,4);poly([s,s,s,-s,2*s,-1.6*s,2*s,.4*s],violet,ink,4)}
 })}
 })
}
function sky(f){
 const dx=25*Math.sin(f*.023);
 c.drawImage(images.vista,P?-535:-155+dx,-25,P?2030:2160,H+50);
 c.drawImage(images.clouds,-110+dx,H*.61,W+220,H*.4);
}
function mascot(f,x,y,w,tilt=0,squash=1){
 local(x,y,tilt,()=>{c.scale(w/231,w/231);c.scale(1/squash,squash);
 const draw=n=>c.drawImage(images[n],-115.5,-82,231,164);
 draw('body');local(0,-6,.06*Math.sin(f*.37),()=>{c.translate(0,6);draw('scarf')});
 // Bring the collar and face back above the scarf.
 c.save();c.beginPath();c.rect(-5,-90,125,180);c.clip();draw('body');c.restore()})
}
function streak(t,x,y){
 local(x,y,-.19,()=>{let d=lerp(-W,0,ease(t));
 c.beginPath();c.moveTo(d-2100,120);c.bezierCurveTo(d-700,-230,d-580,110,d,0);c.lineTo(d-80,86);c.bezierCurveTo(d-700,190,d-520,-154,d-2100,200);c.closePath();fill(pink);stroke(ink,10);
 poly([d-1580,81,d-60,39,d-810,69],white);poly([d-1600,170,d-120,114,d-800,146],pink)})
}
function word(n,x,y,w,a=-.15){
 const im=F.paint(n);local(x,y,a,()=>c.drawImage(im,-w/2,-w*.5*im.height/im.width,w,w*im.height/im.width));
}
function phone(img,x,y,h,rz,ry=0){
 const g=screen,s=h/1194;
 g.clearRect(0,0,594,1194);
 function box(x,y,w,h,r,color){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()}
 box(0,250,24,125,6,ink);box(562,302,32,76,6,ink);box(3,3,588,1188,76,ink);box(11,11,572,1172,70,'#a799e0');box(14,16,566,1165,66,ink);
 g.save();g.beginPath();g.roundRect(27,27,540,1140,52);g.clip();g.drawImage(img,27,27,540,1140);g.restore();
 if(renderer){
   tex.needsUpdate=true;rig.scale.setScalar(s);rig.position.set(x-W/2,H/2-y,0);rig.rotation.set(0,ry,-rz,'ZXY');
   renderer.render(stage,camera);c.drawImage(renderer.domElement,0,0)
 }else local(x,y,rz,()=>c.drawImage(plate,-297*s,-597*s,594*s,1194*s));
}
function swipe(f){
 if(f<-5||f>6)return;
 let x=(f+5)/11*(W+H*.6+W*.71)-W*.71;
 local(x,0,.34,()=>{for(let [l,r,col] of [[-.17,.65,ink],[-.08,.56,pink],[.01,.48,paper],[.09,.16,lilac],[.69,.7,ink]])poly([W*l,-H,W*r,-H,W*(r-.13),H*1.6,W*l,H*1.6],col)})
}
function intro(f){
 const x=P?540:960,y=P?720:380,s=P?820:773;
 sky(f);speed(f,x,y,f<29?.77:.35);
 if(f<26)streak(f/16,x+220,y);
 const u=back((f-9)/15),move=clamp((f-77)/14)**3;
 boom(f-20,x,y,P?548:473);
 mascot(f,lerp(-620,x,u)+move*1300,y+(1-u)*340+Math.sin(f*.15)*16-move*700,s*(1+.001*f),-.02,.99-.15*wave(clamp((f-19)/6))+.085*wave(clamp((f-25)/8)));
 if(f>20){
  const k=back((f-20)/12);
  star(x-s*.55,y-144,68*k);star(x+s*.56,y+28,51*k);
  word('dogon',x+s*.48,y-285,265*k);
  local(x,(P?1320:881)+200*(1-k),-.05,()=>{
    c.scale(k,k);label('neko.',-97,0,P?308:330,ink,{italic:true,outline:30});
    badge('2.0',P?346:376,-71,227,135,pink,-.1);
    label('BROWSER FOR ANDROID',0,110,51,ink,{spacing:.088,weight:800,outline:16})
  })
 }
}
const copy=[
 ['Neko Browser 2.0','Just','1.58 MB','Android 9+',lilac],
 ['Shields','Block ads','and trackers','Standard   /   Aggressive   /   Custom',mint],
 ['Reader','Read now.','Save for later.','Offline articles   /   Type controls',pink]
];
function chapter(i,f,img){
 const [tag,top,bottom,sub,col]=copy[i],u=ease(f/14);
 const cx=P?540:536,cy=P?0:535;
 c.fillStyle=paper;c.fillRect(0,0,W,H);
 c.save();c.beginPath();
 if(P){c.moveTo(0,504);c.lineTo(W,410);c.lineTo(W,H);c.lineTo(0,H)}
 else{c.moveTo(1235,0);c.lineTo(W,0);c.lineTo(W,H);c.lineTo(910,H)}
 c.closePath();c.clip();c.fillStyle=[lilac,mint,'#ffc7da'][i];c.fillRect(0,0,W,H);
 c.globalAlpha=.167;c.fillStyle=pattern;c.fillRect(0,0,W,H);c.globalAlpha=1;
 speed(f,P?540:1484,P?1169:540,.87);
 c.drawImage(images.clouds,(P?-270:810)+40*Math.sin(f*.05),H-410,P?1590:1280,418);
 c.restore();c.beginPath();c.moveTo(P?0:1235,P?504:0);c.lineTo(P?W:910,P?410:H);stroke(ink,9);
 local(cx-270*(1-u),cy,-.028,()=>{
  badge(tag,0,P?101:-251,i===0?462:293,88,col,-.038);
  label(top,0,P?266:-14,P?138:167);
  label(bottom,0,P?398:151,P?(i===0?158:137):(i===0?200:138),violet,{italic:true});
  poly([-342,P?422:181,349,P?417:166,291,P?437:193,-391,P?433:197],pink);
  if(!P)label(sub,0,300,i===0?60:44,ink,{weight:700,spacing:-.015});
 });
 const x=P?540:1484,y=P?1120:540;
 const th=P?1210:965,sw=(1-u),z=(i===0?1+.036*wave(f/120):1);
 const hit=i===0?f-44:i===1?f-46:f-72;
 c.save();c.beginPath();c.rect(P?0:1074,P?502:0,W,H);c.clip();boom(hit,x,y-th*(i===0?.21:i===1?.13:.1),P?375:336);c.restore();
 phone(img,x+383*sw,y+78*sw,th*z,.13*sw+(i===0?.034*Math.sin(f*.051):0),-.55*sw+.068*Math.sin(f*.043));
 star(x-th*.31,y-th*.24,48+7*Math.sin(f*.13));star(x+th*.32,y+th*.31,57+7*Math.cos(f*.12),-.29);
 if(P){badge(sub,540,i===2?1786:1813,i===0?350:867,91,col,.006)}
 if(i===2&&P)rect(0,H-62,W,62,0,paper);if(i===2)label('“Canopy (botany)” · Wikipedia contributors · CC BY-SA 4.0',P?540:531,H-26,P?28:29,ink,{weight:600,spacing:0});
}
function outro(f){
 const t=Math.min(60,f),q=back(t/18),u=ease(t/23);
 sky(t);
 const x=P?540:1400,y=P?928:540;
 speed(t,x,y,.48);
 phone(images.Home,x+(1-u)*600,y,P?982:944,.125+.25*(1-u),-.14-.51*(1-u));
 let a=P?540:523;
 local(a-440*(1-u),P?277:346,-.048,()=>{
  label('neko.',-98,0,P?284:300,ink,{italic:true,outline:32});
  badge('2.0',P?339:342,-72,203,122,pink,-.14);
 });
 let mx=P?283:839,my=P?1245:553;
 boom(t-13,mx,my,296);
 mascot(t,mx-(1-q)*930,my+(1-q)*350,P?524:649,-.07);
 star(P?825:1705,P?547:218,61);star(P?141:423,P?1047:528,52,-.26);star(P?896:1002,P?1151:204,48,.18);
 word('kiraan',P?804:1759,P?1260:691,247);
 const s=back((t-17)/14);
 if(s>0)local(a,P?1618:823,-.025,()=>{
  c.scale(s,s);badge('Download APK',0,0,P?839:859,175,pink,0);
  label('Android 9+    /    1.58 MB',0,179,56,ink,{weight:800,spacing:-.02,outline:15});
 });
}
async function draw(f){
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
 if(f<90)intro(f);
 else if(f<480){
  const i=f<210?0:f<330?1:2,t=f-[90,210,330][i];
  // Actual source frame indices. Cut idle VFR gaps, hold the confirmation and type controls.
  const idx=Math.round(tween(t,[
    [[0,0],[41,0],[45,3],[71,18],[107,18],[119,19]],
    [[0,19],[18,34],[43,35],[63,49],[83,49],[106,69],[119,69]],
    [[0,9],[19,16],[36,23],[54,34],[63,37],[77,47],[108,52],[117,55],[133,66],[149,85]]
  ][i]));
  const key=(i===2?'demo':'guard')+idx;
  const img=frames[key]??=await image('cache/'+key+'.png');
  chapter(i,t,img);
 }else outro(f-480);
 for(const at of [90,210,330,480])swipe(f-at);
 return art.toDataURL('image/jpeg',.976).split(',')[1];
}
window.studio={prepare,draw};
