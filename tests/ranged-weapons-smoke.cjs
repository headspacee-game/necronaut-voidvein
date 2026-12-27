const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/game.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/combat-feedback.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
run('globalThis.cues=[];sfx=name=>cues.push(name);globalThis.prepare=()=>{start();Object.assign(game,{spawn:999,fire:999,xpNeed:1000,nextPool:Infinity,nextAnomaly:Infinity,ghostAt:Infinity,whisperAt:Infinity});cues.length=0}');
run(`globalThis.makeTarget=(x,y,r=14)=>({x,y,hp:10000,r,kind:'grunt',speed:0,damage:0,dir:0});globalThis.setup=(d)=>{prepare();game.rifle=0;game.p.x=660;game.p.y=450;game.enemies=[makeTarget(660+d,450)];globalThis.victim=game.enemies[0]};globalThis.advance=(n,fn)=>{for(let i=0;i<n;i++){game.t+=.025;fn(game,.025)}}`);
for(const distance of [180,230,250]){
 run(`setup(${distance});game.blades=1;advance(6,stepRangedBlades)`);assert.equal(run('victim.hp'),10000,'no damage during manifestation windup');
 run('advance(110,stepRangedBlades)');const dealt=10000-run('victim.hp');assert.ok(dealt>0&&dealt<=75,`blade ranged damage ${distance}: ${dealt}`);console.log('Blade at',distance,'damage',dealt,'baseline 0');
}
// Cast center is the initial visible enemy cluster, not a homing projectile;
// the named target can escape, and an empty manifestation may refund only if no hits.
run(`setup(180);game.blades=1;advance(2,stepRangedBlades);globalThis.fixed={x:game.bladeFlight.x,y:game.bladeFlight.y};globalThis.firstCast=game.bladeFlight;victim.y+=180;advance(5,stepRangedBlades)`);assert.ok(run('dist(fixed,firstCast)===0&&victim.hp===10000'));run('advance(5,stepRangedBlades)');assert.ok(run('!game.bladeFlight&&game.ready.blades-game.t<=1.01'));
run(`setup(180);game.blades=1;advance(12,stepRangedBlades);globalThis.readyAfterHit=game.ready.blades;victim.y+=180;advance(8,stepRangedBlades)`);assert.ok(run('victim.hp<10000&&game.ready.blades===readyAfterHit'),'successful cast cannot refund its cooldown');
run(`setup(180);game.blades=3;advance(1,stepRangedBlades);globalThis.oldPath=clearPath;clearPath=(a,b,r)=>b!==victim;advance(30,stepRangedBlades);clearPath=oldPath`);assert.equal(run('victim.hp'),10000,'no damage across a blocked contact/target path');
for(const lv of [1,2,3,4,5]){run(`setup(180);game.blades=${lv};game.pulse=1;advance(1,stepRangedBlades)`);assert.equal(run('game.bladeFlight.blades.length'),lv===5?4:lv>=3?3:2);run('advance(100,stepRangedBlades)');assert.ok(run(`10000-victim.hp<=${5*(10+5*lv)}`),'per-cast hit ceiling');}
run('setup(230);game.pulse=1;advance(4,stepTidalWave)');assert.equal(run('victim.hp'),10000);run('advance(24,stepTidalWave)');assert.ok(run('victim.hp<10000&&game.rings[0].seen.size===1'));const hp=run('victim.hp');run('advance(20,stepTidalWave)');assert.equal(run('victim.hp'),hp);console.log('Wave at 230 damage',10000-hp,'baseline 0');
// A real 490 u/s charge travels 12.25 units during one 25 ms step, crossing
// from outside the wave to well inside the old 10-unit sample band.
run(`setup(124.21428571428572);game.pulse=1;victim.state='charge';advance(12,stepTidalWave);globalThis.wave=game.rings[0];globalThis.prevRadius=wave.rad;victim.x-=12.25;advance(1,stepTidalWave)`);
assert.ok(run('Math.abs(prevRadius-123.21428571428572)<.00001&&victim.hp<10000&&wave.seen.has(victim)&&!victim.kvx&&!victim.recoilUntil'),'fast incoming charge is hit once with no knockback');
const chargeHp=run('victim.hp');run('advance(30,stepTidalWave)');assert.equal(run('victim.hp'),chargeHp);
run(`setup(124.21428571428572);game.pulse=1;advance(12,stepTidalWave);globalThis.late=makeTarget(game.p.x+30,game.p.y);game.enemies.push(late);advance(1,stepTidalWave)`);assert.equal(run('late.hp'),10000,'new spawn behind the wave is not hit');
run(`setup(124.21428571428572);game.pulse=1;advance(12,stepTidalWave);globalThis.origClear=clearPath;victim.x-=12.25;clearPath=(a,b,r)=>b===victim||Math.abs(b.x-game.p.x)<116;advance(1,stepTidalWave);clearPath=origClear`);assert.equal(run('victim.hp'),10000,'LOS at interpolated wave contact prevents wall leak even when endpoint is visible');
run('setup(231);game.pulse=1;advance(40,stepTidalWave)');assert.equal(run('game.rings.length'),0);
run('setup(180);game.pulse=1;victim.state="charge";advance(28,stepTidalWave)');assert.ok(run('victim.hp<10000&&!victim.kvx&&!victim.recoilUntil'));
run('setup(180);game.blades=1;game.pulse=1;globalThis.saved=clearPath;clearPath=()=>false;advance(40,stepRangedBlades);advance(40,stepTidalWave)');assert.ok(run('!game.bladeFlight&&game.rings.length===0&&victim.hp===10000'));
run('clearPath=saved;setup(180);game.blades=1;advance(4,stepRangedBlades);globalThis.before=JSON.stringify(game.bladeFlight.active);pause();step(.5)');assert.ok(run('JSON.stringify(game.bladeFlight.active)===before'));run('resume();start()');assert.ok(run('!game.bladeFlight&&!game.rings.length'));
run('setup(180);game.blades=5;game.pulse=1;advance(20,stepRangedBlades)');assert.ok(run('game.bladeFlight.blades.length===4&&game.bladeFlight.evo'));run('globalThis.oldFlight=game.bladeFlight;victim.hp=0;advance(140,stepRangedBlades)');assert.ok(run('game.bladeFlight!==oldFlight'));
const sw=fs.readFileSync('web/sw.js','utf8');assert.ok(sw.includes('/ranged-weapon-vfx.png'));assert.ok(fs.statSync('web/ranged-weapon-vfx.png').size>10000);assert.ok(sw.includes('/blade-distinction.png?v=190d147bladearea'));assert.equal(fs.readFileSync('web/blade-distinction.png').readUInt32BE(16),480);assert.equal(fs.readFileSync('web/blade-distinction.png').readUInt32BE(20),160);
console.log('Ranged weapons: fixed manifestation, range, swept hits, one-hit wave, charge immunity, LOS, pause/new-run, evolution and cleanup verified');