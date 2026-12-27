'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const marks=[],stack=[];
const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
 beginPath(){},closePath(){},fill(){marks.push(['poly'])},clip(rule){marks.push(['clip',rule])},arc(...v){marks.push(['arc',...v.slice(0,3)])},
 rect(...v){marks.push(['rect',...v])},fillRect(...v){marks.push(['fill',...v,this.fillStyle,this.globalAlpha])},
 drawImage(...v){marks.push(['bitmap',...v,this.globalAlpha])},moveTo(){},lineTo(){},stroke(){},translate(...v){marks.push(['translate',...v])},rotate(a){marks.push(['rotate',a])}};
const document={createElement(){const c={};c.getContext=()=>({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){c.data=img.data}});return c}};
const env=vm.createContext({ctx,Math,document,Uint8ClampedArray,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),rect:(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},
 shipWorld:{lab:{room:{outline:[[0,0],[800,0],[800,800],[0,800]]}}}});
vm.runInContext(fs.readFileSync('web/secret-lab.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
run('globalThis.b={x:400,y:400,nodes:[]};globalThis.g={t:4,secretBoss:b};archonFxFrames=Array.from({length:12},(_,i)=>({image:{id:i},w:8,h:8,pixels:new Uint8ClampedArray(8*8*4).fill(255),inner:.5}));');
const clipRay=w=>marks.filter(a=>a[0]==='rect'&&a[1]===0&&a[2]===-w&&a[3]===650&&a[4]===2*w);
for(const [kind,w,row] of [['rake',57,0],['spokes',18,2]]){
 run(`b.cast={kind:'${kind}',origin:{x:450,y:435},angle:.4,width:${w},left:.5,total:1,sign:-1,travel:2.36,duration:1.42}`);
 const sampled=[];
 for(const [stage,phase] of [
  ['b.cast.left=.8;b.cast.fired=false',0],
  ['b.cast.left=.1;b.cast.fired=false',0],
  ['b.cast.left=-.6;b.cast.fired=false',1],
  ['b.cast.left=-.6;b.cast.fired=true;b.cast.flash=.08',2]
 ]){
  marks.length=0;run(stage+';drawSecretLabEffects(g)');assert.equal(clipRay(w).length,kind==='rake'?1:3,'exact ray width/length in all phases');
  const bitmaps=marks.filter(a=>a[0]==='bitmap');
  assert.ok(bitmaps.length>=(kind==='rake'?8:24),'segmented image, not flat frame');
  assert.ok(bitmaps.every(v=>v[1].id===row*3+phase&&v[6]>=0&&v[8]>0));
  sampled.push(Math.max(...bitmaps.map(v=>v[6]+v[8])));
  assert.equal(ctx.globalAlpha,1,'restore outer alpha');
 }
 assert.ok(sampled[0]<sampled[1]&&sampled[1]<sampled[2],'warning physically extends');
 assert.ok(sampled[2]>=650&&sampled[2]<=652,'full physical contact');
 if(kind==='rake')assert.ok(sampled[3]<sampled[2],'retraction is visible');

}
run('b.cast={kind:"pressure",radius:240,width:62,left:.5,total:1}');
for(const left of [.5,-.05]){
 marks.length=0;run('b.cast.left='+left+';drawSecretLabEffects(g)');
 assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===400&&v[2]===400&&v[3]===302));
 assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===178));
 assert.ok(marks.some(v=>v[0]==='clip'&&v[1]==='evenodd'));
 assert.ok(marks.some(v=>v[0]==='bitmap'&&v[2]===98&&v[3]===98&&v[4]===604&&v[5]===604));
}
const ring=run('archonRemapRing(archonFxFrames[3],240,62)');
assert.equal(ring.data[(Math.floor(ring.width/2)*ring.width+Math.floor(ring.width/2))*4+3],0,'safe center remains transparent');
assert.equal(ring.data[3],0,'outside annulus is transparent');
assert.ok(ring.data.some(v=>v>0),'generated ring samples survive radial mapping');
assert.equal(run('archonRingImage(240,62,1)===archonRingImage(240,62,1)'),true,'ring cache reused');
run('b.cast={kind:"hunt",left:.4,total:1,marks:[{x:320,y:350,r:78,delay:1,left:.5},{x:500,y:480,r:70,delay:1,left:-.13},{x:300,y:700,r:70,delay:1,left:-.41}]}');
marks.length=0;run('drawSecretLabEffects(g)');
assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===320&&v[2]===350&&v[3]===78));
assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===500&&v[2]===480&&v[3]===70));
assert.ok(!marks.some(v=>v[0]==='arc'&&v[1]===300&&v[2]===700),'expired mark is not drawn');
assert.ok(marks.some(v=>v[0]==='bitmap'&&v[1].id===9&&v[2]>242&&v[3]>272&&v[4]<156&&v[5]<156));
assert.ok(marks.some(v=>v[0]==='bitmap'&&v[1].id===11&&v.at(-1)<1),'last stage fades per mark');
assert.equal(ctx.globalAlpha,1);assert.equal(stack.length,0);
run('b.archonAfter={q:b.cast,until:g.t+.1};b.cast=null');marks.length=0;
run('drawSecretLabEffects(g)');assert.ok(marks.some(v=>v[0]==='bitmap'&&v.at(-1)<.25),'faint residual only');
run('g.t+=.2');marks.length=0;run('drawSecretLabEffects(g)');assert.equal(marks.length,0);

const png=fs.readFileSync('web/archon-vfx.png');
assert.equal(png.readUInt32BE(16),480);assert.equal(png.readUInt32BE(20),640);assert.ok(png.includes(Buffer.from('tRNS'))||[4,6].includes(png[25]));
assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/archon-vfx.png?v=190d125bitmap'));
assert.ok(fs.readFileSync('web/index.html','utf8').includes('secret-lab.js?v=190d127motion'));
console.log('Archon generated bitmap phase selection, collision clips, hole remap/cache, fade and precache verified');
