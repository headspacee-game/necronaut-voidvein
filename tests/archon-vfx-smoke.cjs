'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const marks=[],stack=[];
const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
 beginPath(){},closePath(){},fill(){marks.push(['poly'])},clip(rule){marks.push(['clip',rule])},arc(...v){marks.push(['arc',...v.slice(0,3)])},
 rect(...v){marks.push(['rect',...v])},fillRect(...v){marks.push(['fill',...v,this.fillStyle,this.globalAlpha])},
 drawImage(...v){marks.push(['bitmap',...v,this.globalAlpha])},moveTo(){},lineTo(){},stroke(){marks.push(["stroke"])},createPattern(c){return {kind:"decal",tile:c}},translate(...v){marks.push(['translate',...v])},rotate(a){marks.push(['rotate',a])}};
const document={createElement(){const c={};c.getContext=()=>({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){c.data=img.data}});return c}};
const env=vm.createContext({ctx,Math,document,Uint8ClampedArray,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),rect:(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},
 shipWorld:{lab:{room:{outline:[[0,0],[800,0],[800,800],[0,800]]}}}});
vm.runInContext(fs.readFileSync('web/secret-lab.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
run('globalThis.b={x:400,y:400,nodes:[]};globalThis.g={t:4,secretBoss:b};archonFxFrames=Array.from({length:12},(_,i)=>({image:{id:i},w:150,h:70,pixels:new Uint8ClampedArray(150*70*4).fill(255),inner:.5}));');
const clipRay=w=>marks.filter(a=>a[0]==='rect'&&a[1]===0&&a[2]===-w&&a[3]===650&&a[4]===2*w);
const bitmaps=()=>marks.filter(a=>a[0]==='bitmap');
const decal=()=>marks.filter(a=>a[0]==='fill'&&a[5]?.kind==='decal');
function checkPieces(){
 const used=bitmaps();
 assert.ok(used.length,'actual generated fragments');
 for(const v of used){
  assert.ok(v[4]>0&&v[5]>0&&v[8]>0&&v[9]>0);
  assert.ok(Math.abs(v[8]/v[4]-v[9]/v[5])<1e-8,'uniform native scale: no stretching');
  assert.ok(v[8]<100&&v[9]<100,'never stretch whole atlas or ring');
 }
 assert.ok(!marks.some(v=>v[0]==='stroke'),'no side lines or outlined circles');
 assert.equal(ctx.globalAlpha,1);assert.equal(stack.length,0);
}
for(const [kind,w,row] of [['rake',57,0],['spokes',18,2]]){
 run("b.cast={kind:'"+kind+"',origin:{x:450,y:435},angle:.4,width:"+w+",left:.5,total:1,sign:-1,travel:2.36,duration:1.42}");
 const counts=[];
 for(const [stage,warning] of [
  ['b.cast.left=.8;b.cast.fired=false',true],['b.cast.left=.1;b.cast.fired=false',true],
  ['b.cast.left=-.6;b.cast.fired=false',false],['b.cast.left=-.6;b.cast.fired=true;b.cast.flash=.08',false]
 ]){
  marks.length=0;run(stage+';drawSecretLabEffects(g)');assert.ok(clipRay(w).length>=(kind==='rake'?1:3),'exact ray width/length');
  checkPieces();counts.push(bitmaps().length);
  if(warning){assert.ok(decal().some(v=>v[1]===0&&v[2]===-w&&v[3]===650&&v[4]===w*2),'textured full hazard before strike')}
 }
 assert.ok(counts[0]<counts[1]&&counts[1]<=counts[2],'more native pieces as attack unfolds');
 if(kind==='rake')assert.ok(counts[3]<counts[2],'visible withdrawal without scaling');
}
const ringSizes=[];
for(const radius of [116,240,435]){
 run("b.cast={kind:'pressure',radius:"+radius+",width:62,left:.5,total:1}");
 for(const left of [.5,-.05]){
  marks.length=0;run('b.cast.left='+left+';drawSecretLabEffects(g)');
  assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===400&&v[2]===400&&v[3]===radius+62));
  assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===radius-62));
  assert.ok(marks.some(v=>v[0]==='clip'&&v[1]==='evenodd'),'safe center remains excluded');
  assert.ok(decal().length===1);checkPieces();
  if(left<0)ringSizes.push({count:bitmaps().length,max:Math.max(...bitmaps().map(v=>v[8]))});
 }
}
assert.ok(ringSizes[0].count<ringSizes[1].count&&ringSizes[1].count<ringSizes[2].count,'density from count, not stretching');
assert.ok(ringSizes.every(v=>v.max===ringSizes[0].max),'same crest pixel scale for all radii');
assert.equal(run('archonTextureParts(1,1)===archonTextureParts(1,1)'),true,'source crest pieces cached once');
run('b.cast={kind:"hunt",left:.4,total:1,marks:[{x:320,y:350,r:78,delay:1,left:.5},{x:500,y:480,r:70,delay:1,left:-.13},{x:300,y:700,r:70,delay:1,left:-.41}]}');
marks.length=0;run('drawSecretLabEffects(g)');
assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===320&&v[2]===350&&v[3]===78));
assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===500&&v[2]===480&&v[3]===70));
assert.ok(!marks.some(v=>v[0]==='arc'&&v[1]===300&&v[2]===700),'expired mark is not drawn');
assert.ok(bitmaps().some(v=>v[1].id===9));
assert.ok(bitmaps().some(v=>v[1].id===11&&v.at(-1)<1),'last stage fades per mark');
checkPieces();
run('b.archonAfter={q:b.cast,until:g.t+.1};b.cast=null');marks.length=0;
run('drawSecretLabEffects(g)');assert.ok(bitmaps().some(v=>v.at(-1)<.25),'faint residual only');
run('g.t+=.2');marks.length=0;run('drawSecretLabEffects(g)');assert.equal(marks.length,0);
const png=fs.readFileSync('web/archon-vfx.png');
assert.equal(png.readUInt32BE(16),480);assert.equal(png.readUInt32BE(20),640);assert.ok(png.includes(Buffer.from('tRNS'))||[4,6].includes(png[25]));
assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/archon-vfx.png?v=190d125bitmap'));
assert.ok(fs.readFileSync('web/index.html','utf8').includes('secret-lab.js?v=190d133archonpressure'));
console.log('Archon generated bitmap native scales, growth, actual collision clips, textured warnings, fixed ring density, fade and precache verified');
