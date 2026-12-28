'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const draws=[],st=[];const ctx={globalAlpha:1,save(){st.push(this.globalAlpha)},restore(){this.globalAlpha=st.pop()},translate(){},rotate(){},drawImage(...p){draws.push(p)},fillRect(){},clip(){}};
class Image {set src(p){this.complete=true;this.naturalWidth=p.includes('-c-')?960:640;this.naturalHeight=p.includes('-c-')?768:512;this.name=p}}
const env=vm.createContext({Image,ctx,Math,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),R:15,meleeShape(){},specialEnemyClip(){}});
vm.runInContext(fs.readFileSync('web/ordinary-motion-vfx.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
for(const kind of ['grunt','fast','charger','spitter','carrier','brood','jammer-melee','shellback','leech','whisperer','jammer','acidPool']){
 assert.equal(run(`ordinaryMotionReady('${kind}')`),true);draws.length=0;run(`for(let i=0;i<5;i++)ordinaryMotionStamp('${kind}',i,100,100,0,64)`);assert.equal(new Set(draws.map(q=>q[1])).size,5);assert.ok(draws.every(q=>q[7]===q[8]&&q[7]===64));assert.equal(ctx.globalAlpha,1);
}
assert.equal(run(`ordinaryMotionReady('warden')||ordinaryMotionReady('choir')`),false);
assert.equal(run(`drawOrdinaryMotionBody({elder:true,special:'charger'},1,0,0,0)`),false);
assert.equal(run(`drawOrdinaryAcidShot({kind:'acid',ishBoss:true},0,1)`),false);
assert.equal(run(`drawOrdinarySpecialArea({kind:'shellTrail',at:1,life:.5},{t:1.2})`),true);
for(const [k,w,h] of [['a',640,512],['b',640,512],['c',960,768]]){const f=fs.readFileSync(`web/ordinary-motion-${k}-final.png`);assert.equal(f.readUInt32BE(16),w);assert.equal(f.readUInt32BE(20),h);assert.equal(f[25],6)}
assert.ok(!fs.readFileSync('web/ordinary-motion-vfx.js','utf8').includes('Math.random'));
console.log('Ordinary motion: 60 authored RGBA frames, uniform cell aspect and exact distinct phase indices, mini/main boss exclusions, no RNG or repeated shell trail');
