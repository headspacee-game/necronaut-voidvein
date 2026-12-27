'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const marks=[],stack=[];
const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
 beginPath(){},closePath(){},fill(){marks.push(["poly"])},clip(rule){marks.push(['clip',rule])},arc(...v){marks.push(['arc',...v.slice(0,3)])},
 rect(...v){marks.push(['rect',...v])},fillRect(...v){marks.push(['fill',...v,this.fillStyle,this.globalAlpha])},
 moveTo(){},lineTo(){},stroke(){},translate(...v){marks.push(['translate',...v])},rotate(a){marks.push(['rotate',a])},setLineDash(){}};
const env=vm.createContext({ctx,Math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),rect:(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},
 shipWorld:{lab:{room:{outline:[[0,0],[800,0],[800,800],[0,800]]}}}});
vm.runInContext(fs.readFileSync('web/secret-lab.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
run('globalThis.b={x:400,y:400,nodes:[]};globalThis.g={t:4,secretBoss:b};');
const clipRay=w=>marks.filter(a=>a[0]==='rect'&&a[1]===0&&a[2]===-w&&a[3]===650&&a[4]===2*w);
for(const [kind,w] of [['rake',57],['spokes',18]]){
 run(`b.cast={kind:'${kind}',origin:{x:450,y:435},angle:.4,width:${w},left:.5,total:1,sign:-1,travel:2.36,duration:1.42}`);
 marks.length=0;run('drawSecretLabEffects(g)');assert.equal(clipRay(w).length,kind==='rake'?1:3,'telegraph uses exact authoritative ray width and length');
 const warning=marks.filter(a=>a[0]==='fill').length;
 const guides=marks.filter(a=>a[0]==='arc').length;
 if(kind==='spokes')assert.ok(guides>0,'non-filled sweep guide before the strike');
 marks.length=0;run('b.cast.left=-.6;drawSecretLabEffects(g)');
 assert.equal(clipRay(w).length,kind==='rake'?1:3,'live effect uses exact ray collision envelope');
 if(kind==='spokes')assert.equal(marks.filter(a=>a[0]==='arc').length,0,'no future sector fill during real sweep');
 if(kind==='rake')assert.ok(marks.filter(a=>a[0]==='fill').length>warning,'organic strike is distinct from warning');
 assert.equal(ctx.globalAlpha,1,'restore outer alpha');
}
run('b.cast={kind:"pressure",radius:240,width:62,left:.5,total:1}');
for(const left of [.5,-.05]){
 marks.length=0;run('b.cast.left='+left+';drawSecretLabEffects(g)');
 assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===400&&v[2]===400&&v[3]===302));
 assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===178));
 assert.ok(marks.some(v=>v[0]==='clip'&&v[1]==='evenodd'),'cracks clipped to annulus, not center or outside');
}
run('b.cast={kind:"hunt",left:.4,total:1,marks:[{x:320,y:350,r:78,delay:1,left:.5},{x:500,y:480,r:70,delay:1,left:-.13},{x:300,y:700,r:70,delay:1,left:-.25}]}');
marks.length=0;run('drawSecretLabEffects(g)');
assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===320&&v[2]===350&&v[3]===78));
assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===500&&v[2]===480&&v[3]===70));
assert.ok(!marks.some(v=>v[0]==='arc'&&v[1]===300&&v[2]===700),'expired mark is not drawn');
assert.ok(marks.some(v=>v[0]==='fill'&&v[6]<1),'expired marks fade independently');
assert.equal(ctx.globalAlpha,1);assert.equal(stack.length,0);
run('b.cast=null');marks.length=0;run('drawSecretLabEffects(g)');assert.equal(marks.length,0);
console.log('Archon VFX: exact ray/annulus/mark clips, distinct live/warning, sweep guide and fade verified');
