// Original 120 BPM score. All sounds are synthesized at render time.
import fs from 'node:fs';
export function score(file){
 const R=48000,a=new Float32Array(20*R), tau=Math.PI*2;
 let seed=58;
 function noise(){seed=(seed*16807)%2147483647;return seed/1073741824-1}
 function sound(t,len,fn){
   let phase=0,lp=0;
   const osc=f=>Math.sin(phase+=tau*f/R);
   const air=k=>lp+=k*(noise()-lp);
   for(let i=0,j=Math.round(t*R);i<R*len&&i+j<a.length;i++){
     const x=i/R,u=x/len;
     if(j+i>=0)a[j+i]+=fn(x,u,osc,air)*Math.min(1,x*650,(len-x)*65);
   }
 }
 const hz=n=>440*2**((n-69)/12);
 function pluck(t,n,d,v){
   const f=hz(n);
   for(let i=0;i<3;i++)sound(t+.135*i,d,(x,u)=>v*[1,.18,.08][i]*Math.exp(-4*u)*(Math.sin(tau*f*x)+.38*Math.sin(tau*2*f*x+.35*Math.sin(tau*4*x))+.17*Math.sin(tau*3*f*x)));
 }
 const chords=[[50,54,57,61],[47,50,54,57],[43,47,50,54],[45,49,52,59],[50,54,57,61],[43,47,50,54],[47,50,54,57],[45,49,52,59],[43,47,50,54],[50,54,57,62]];
 const tune=[[78,81,85,86,81],[78,74,76,78,81],[83,81,78,76,74],[73,76,78,81,85],[86,85,81,78,76],[79,83,81,78,74],[78,81,83,85,86],[88,85,81,76,73],[74,79,81,83,85],[86]];
 chords.forEach((c,k)=>{
   const t=k*2;
   c.forEach((n,i)=>pluck(t+.033*i,n+12,k===9?1.87:1,.082));
   tune[k].forEach((n,i)=>pluck(t+[0,.375,.75,1,1.5][i],n,k===9?1.65:.42,.102));
   for(let j=0;j<(k===9?1:8);j++){
     const b=t+j*.25;
     if([0,3,4,7].includes(j)){
       sound(b,.36,(x,u,o)=>o(49+125*Math.exp(-28*x))*.37*Math.exp(-5.7*u));
       sound(b,.39,(x,u,o)=>.152*o(hz(c[j===7?2:0]-12))*Math.exp(-2*u));
     }
     if(j%4===2) sound(b,.19,(x,u,o,air)=>(.33*air(.84)+.12*o(187))*Math.exp(-6*u));
     sound(b,j%2?.09:.046,(x,u)=>noise()*.056*Math.exp(-5*u));
   }
 });
 for(const t of [.69,3,4.5,7,8.6,9.95,11,12.1,13.45,14.7,16,17,18]){
   sound(t-.27,.42,(x,u,o,air)=>air(.05+.43*u)*.19*(1-Math.abs(u-.63)*1.5));
   sound(t,.26,(x,u,o)=>o((t===13.45?1320:410)*Math.exp(-6*u)+58)*.154*Math.exp(-4*u));
 }
 let buf=Buffer.alloc(44+2*a.length);
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(R,24);buf.writeUInt32LE(R*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(buf.length-44,40);
 for(let i=0;i<a.length;i++)buf.writeInt16LE(Math.round(30000*Math.tanh(a[i]*1.28)*Math.min(1,(a.length-i)/14500)),44+i*2);
 fs.writeFileSync(file,buf);
}
