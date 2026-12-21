// Copy only release artifacts. A QR is emitted only for a tested, public HTTPS page.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import QRCode from 'qrcode';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {zipSync} from 'fflate';
const archive='downloads/Neko-2.0.apk';
const previous='downloads/Neko-2.4.0.apk';
const prior='downloads/Neko-2.5.0.apk';
const previous260='downloads/Neko-2.6.0.apk';
const previous261='downloads/Neko-2.6.1.apk';
const feed='downloads/latest.json';
const latest=JSON.parse(fs.readFileSync('site/'+feed,'utf8'));
assert.equal(latest.package,'app.neko.browser');
assert.match(latest.version,/^\d{1,3}(\.\d{1,3}){2}$/);
assert.ok(Number.isSafeInteger(latest.code)&&latest.code>=10);
const current='downloads/Neko-'+latest.version+'.apk';
assert.equal(latest.url,'https://nekobrowser.vercel.app/'+current);
const films=['premiere','bento','trip','announce','sakuga','neko'];
const allowed=['index.html','app.js','style.css','responsive.css','_headers',archive,previous,prior,previous260,previous261,feed,current,
 ...films.flatMap(id=>['media/'+id+'.mp4','media/'+id+'.vtt','media/'+(id==='neko'?'launch':id)+'.webp']),
 ...'morning scan standard strong ultra custom privacy art listen updater tabs spaces board'.split(' ').map(n=>'media/'+n+'.webp'),
 ...'Aggressive.png Home.png Reader.png Page.png Shields.png cat.svg clouds.svg core.js impact.svg mark.svg night.svg outfit.woff2 poster.webp streak.svg vista.svg'.split(' ').map(n=>'media/'+n),
 ...'Apache-2 Credits GPL-3 Outfit QRCode Readability Sakuga Three ZXing-NOTICE'.split(' ').map(n=>'notices/'+n+'.txt')];
const hash=b=>createHash('sha256').update(b).digest('hex');
function verifyArchive(b){
 assert.equal(b.length,1578095);assert.equal(hash(b),'a4384f002eaf26f6ac11cfd4d442539ff6a565285a800f368b7a6b570a0c7864');assert.equal(b.slice(0,2).toString(),'PK')
}
const files=Object.fromEntries(allowed.map(n=>[n,fs.readFileSync('site/'+n)]));verifyArchive(files[archive]);
assert.equal(hash(files[previous]),'bbe35c6f4b208c4696781276db3f582c6344721bf3cb2fb9029c711815a9fd04');
assert.equal(hash(files[prior]),'94dbfac3f85f51a4938cf662c5c54ecafaba4d20231412c8669422075259e3a5');
assert.equal(hash(files[previous260]),'80d573de18f9995428e5cec9ce2789f6460de1aa9f1d9b8e1da7fd4d44bfbdb2');
assert.equal(hash(files[previous261]),'357e0d9eaa1e4459085b5b63278dc4e968e107a40d0d1a52f8e3d7baf31971f1');
assert.ok(files[feed].length<=8192);
assert.ok(latest.bytes>0 && latest.bytes<2000000);
assert.equal(files[current].length,latest.bytes);
assert.equal(hash(files[current]),latest.sha256);
assert.equal(files[current].slice(0,2).toString(),'PK');
console.log('Browser update',latest.version,latest.bytes,latest.sha256);
// Render the current version into static HTML so downloads also work without JavaScript.
const values={version:latest.version,sha256:latest.sha256,size:(latest.bytes/1e6).toFixed(2)+' MB'};
let html=fs.readFileSync('scripts/home.template.html','utf8').replace(/\{\{(version|sha256|size)\}\}/g,(_,key)=>values[key]);
assert.ok(!html.includes('{{') && html.includes('<code>'+values.sha256+'</code>'));
const links=[...html.matchAll(/href="([^"]+\.apk)" download="([^"]+)"/g)];
assert.equal(links.length,3);
for(const [,href,filename] of links){
 assert.equal(href,'./'+current);
 assert.equal(filename,path.basename(current));
}
const picks=new Set([...html.matchAll(/data-film="([^"]+)"/g)].map(m=>m[1]));
assert.deepEqual(picks,new Set(films));
for(const id of films){
 assert.ok(files['media/'+id+'.vtt'].toString().startsWith('WEBVTT'));
 assert.equal(files['media/'+id+'.mp4'].subarray(4,8).toString(),'ftyp');
}
files._headers=Buffer.from(files._headers.toString().replace(/Neko-[0-9.]+\.apk/g,path.basename(current)));
const siteURL=process.argv[2]||process.env.SITE_URL||'https://nekobrowser.vercel.app/';
{
 const base=new URL(siteURL);
 assert.ok(base.protocol==='https:'&&!base.search&&!base.hash&&!base.username&&!base.password&&base.pathname.endsWith('/'),'Provide the HTTPS site root with a trailing slash');
 const link=new URL('#install',base).href;
 const qr=files['media/install.png']=await QRCode.toBuffer(link,{width:480,margin:4,errorCorrectionLevel:'M',color:{dark:'#211d49ff',light:'#ffffffff'}});
 const img=PNG.sync.read(qr);
 assert.equal(jsQR(new Uint8ClampedArray(img.data),img.width,img.height).data,link);
 html=html.replace('<!--QR-->','<figure class="qr"><img width="480" height="480" src="./media/install.png" loading="lazy" alt="Scan to open the Neko Android download page"><figcaption>Open on your phone</figcaption></figure>');
 console.log('Decoded install QR',link);
}
files['index.html']=Buffer.from(html);
// Production also serves site/ directly. Keep that entry point and the built bundle identical.
for(const file of ['index.html','_headers','media/install.png']){
 const target='site/'+file;
 if(!fs.existsSync(target)||!fs.readFileSync(target).equals(files[file]))fs.writeFileSync(target,files[file]);
}
for(const m of html.matchAll(/(?:href|src)="\.\/([^"]+)"/g))assert.ok(files[m[1]],'Missing '+m[1]);
for(const [n,b] of Object.entries(files)){
 if(/\.(js|css|txt|svg|html|vtt)$/.test(n))assert.ok(!/Neko\.post\(|window\.Neko\b|[A-Za-z]:[\\/](?:Users|Projects)\b|password\.txt|\.p12\b|Neko-2\.0-Source|Website-Prompt/.test(b.toString()),'Unexpected private content in '+n);
 assert.ok(b.length,'Empty asset '+n);
}
fs.mkdirSync('dist',{recursive:true});
for(const n of fs.readdirSync('dist',{recursive:true})){
 const f=path.join('dist',n),key=n.replaceAll('\\','/');
 if(fs.lstatSync(f).isDirectory())continue;
 if(key==='media/install.png'&&!files[key])fs.unlinkSync(f);
 else assert.ok(Object.hasOwn(files,key)&&!fs.lstatSync(f).isSymbolicLink(),'Unexpected file in dist: '+n);
}
for(const [n,b] of Object.entries(files)){
 fs.mkdirSync(path.dirname('dist/'+n),{recursive:true});fs.writeFileSync('dist/'+n,b);
}
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/neko-site.zip',zipSync(files,{level:6}));
console.log('Release checked.',Object.keys(files).length,'files.',hash(files[current]));

