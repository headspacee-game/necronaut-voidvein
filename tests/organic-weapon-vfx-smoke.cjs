'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const marks=[],stack=[];let reduced=false,blockedLink=false;
const ctx={globalAlpha:1,save(){stack.push([this.globalAlpha,this.x,this.y,this.a])},restore(){[this.globalAlpha,this.x,this.y,this.a]=stack.pop()},translate(x,y){this.x=x;this.y=y},rotate(a){this.a=a},drawImage(img,sx,sy,sw,sh,x,y,w,h){marks.push({sx,sy,sw,sh,x:this.x,y:this.y,a:this.a,w,h,alpha:this.globalAlpha})}};
const env=vm.createContext({ctx,Math,Image:class{constructor(){this.complete=true;this.naturalWidth=640;this.naturalHeight=480}},matchMedia:()=>({get matches(){return reduced}}),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),clearPath:(a,b)=>!blockedLink||Math.max(a.x,b.x)<155||Math.min(a.x,b.x)>175});
vm.runInContext(fs.readFileSync('web/organic-weapon-vfx.js','utf8'),env);
const run=s=>vm.runInContext(s,env),has=(x,y,row)=>marks.some(q=>Math.abs(q.x-x)<2&&Math.abs(q.y-y)<2&&Math.floor(q.sy/160)===row);
run('globalThis.bolt={x:100,y:120,tx:270,ty:140,sourceOffset:-24,hitOffset:-10,life:.60,duration:.60};drawGeneratedElectricalArc(bolt,0)');
assert.ok(has(100,96,0)&&has(270,130,0),'instant real source and endpoint');assert.ok(marks.some(q=>q.sx>=160&&q.sx<320));assert.ok(marks.every(q=>q.w<=34&&q.h<=34));assert.equal(ctx.globalAlpha,1);assert.equal(stack.length,0);
const first=JSON.stringify(marks);marks.length=0;run('drawGeneratedElectricalArc(bolt,.08)');assert.notEqual(JSON.stringify(marks),first,'electric spine changes phase without moving anchors');
blockedLink=true;marks.length=0;run('drawGeneratedElectricalArc(bolt,.08)');assert.ok(has(270,130,0),'actual committed chained hit remains visible');assert.ok(!marks.some(q=>q.sx>=160&&q.sx<320&&q.x>=155&&q.x<=175),'wall segment omitted');blockedLink=false;
for(const [kind,row,duration,source] of [['abyss',1,.84,-30],['lash',2,.88,-22]]){
 marks.length=0;run(`globalThis.l={k:'${kind}',x:100,y:120,tx:270,ty:140,hitOffset:-10,at:1,duration:${duration},until:${1+duration}};drawGeneratedOrganicLash(l,1)`);assert.ok(has(100,120+source,row)&&has(270,130,row),'organic instant source and hit contact');assert.ok(marks.some(q=>q.sx>=160&&q.sx<320&&Math.floor(q.sy/160)===row));
 marks.length=0;run('drawGeneratedOrganicLash(l,1+.2)');assert.ok(has(270,130,row),'contact remains during hold');
 marks.length=0;run(`drawGeneratedOrganicLash(l,1+${duration}*.9)`);assert.ok(Math.max(...marks.map(q=>q.x))<250,'true retract, no full stretched sprite');assert.ok(marks.every(q=>q.w<40));
 marks.length=0;run(`drawGeneratedOrganicLash(l,1+${duration}+.001)`);assert.equal(marks.length,0,'finite expiry');
}
// Readable frames from the real bitmap renderer at both 30 and 60 Hz. Count
// a bright full-strength endpoint separately from the finite fading tail.
for(const fps of [30,60]){
 let arcBright=0,arcVisible=0,abyssContact=0,lashContact=0;
 for(let tick=0;tick<=Math.ceil(.88*fps);tick++){
  const t=tick/fps;marks.length=0;run(`bolt.life=${Math.max(0,.60-t)};drawGeneratedElectricalArc(bolt,${t})`);
  const tip=marks.find(q=>q.sx>=320&&q.sx<480&&q.sy<160&&Math.abs(q.x-270)<2&&Math.abs(q.y-130)<2);
  if(tip?.alpha>=.95)arcBright++;if(tip?.alpha>=.30)arcVisible++;
  for(const [kind,row,duration] of [['abyss',1,.84],['lash',2,.88]]){marks.length=0;run(`globalThis.countL={k:'${kind}',x:100,y:120,tx:270,ty:140,hitOffset:-10,at:0,duration:${duration},until:${duration}};drawGeneratedOrganicLash(countL,${t})`);
   const tip=marks.find(q=>q.sx>=320&&q.sx<480&&Math.floor(q.sy/160)===row&&Math.abs(q.x-270)<2&&Math.abs(q.y-130)<2&&q.alpha>=.70);
   if(tip){if(kind==='abyss')abyssContact++;else lashContact++}
  }
 }
 assert.ok(arcBright>=Math.floor(.30*fps)&&arcVisible>=Math.floor(.50*fps));assert.ok(abyssContact>=Math.floor(.32*fps)&&lashContact>=Math.floor(.34*fps));
 console.log('Readable bitmap frames at',fps,'fps:',{arcBright,arcVisible,abyssContact,lashContact});
}
run('bolt.life=.60');
reduced=true;marks.length=0;run('drawGeneratedElectricalArc(bolt,0)');const slow=JSON.stringify(marks);marks.length=0;run('drawGeneratedElectricalArc(bolt,.08)');assert.equal(JSON.stringify(marks),slow,'reduced motion removes electric jitter/branches');
marks.length=0;run('drawGeneratedOrganicLash(l,1.5)');assert.ok(has(270,130,2),'reduced motion fades anchored silhouette instead of retracting');reduced=false;
run('organicWeaponArt.complete=false');assert.equal(run('drawGeneratedElectricalArc(bolt,0)'),false,'missing image safely falls back');
const sw=fs.readFileSync('web/sw.js','utf8'),html=fs.readFileSync('web/index.html','utf8');assert.ok(sw.includes('/organic-weapon-vfx.png?v=190d151arsenaltempo')&&sw.includes('/organic-weapon-vfx.js?v=190d166weaponcinema')&&html.includes('organic-weapon-vfx.js?v=190d166weaponcinema'));const png=fs.readFileSync('web/organic-weapon-vfx.png');assert.equal(png.readUInt32BE(16),640);assert.equal(png.readUInt32BE(20),480);
console.log('Generated Arc, Abyss and Acceptance: exact instant anchors, fixed-size bitmap parts, animated branches and retraction, occluded link, pause-time-compatible, reduced motion and precache verified');