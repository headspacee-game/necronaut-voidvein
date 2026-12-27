const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/game.js','utf8'),env);
const run=s=>vm.runInContext(s,env);

run('start();globalThis.e={x:868,y:570,r:16,hp:300,max:300,hit:0,speed:100};game.enemies=[e];damageEnemy(e,8,"shotgun",0,1);globalThis.first=e.kvx;damageEnemy(e,8,"shotgun",0,1)');
assert.equal(run('e.kvx'),run('first'),'one blast cannot stack impulse per pellet');
run('for(let i=0;i<20;i++)reactionStep(e,game,.025)');
assert.ok(run('e.x>884&&e.x<905'),'shotgun creates a bounded visible knockback');
run('e.x=1388;e.y=700;e.kvx=320;e.kvy=0;for(let i=0;i<20;i++)reactionStep(e,game,.025)');
assert.ok(run('!blocked(e.x,e.y,e.r)'),'knockback cannot enter a wall');
run('start();globalThis.a={x:868,y:570,r:14,hp:200,special:"spitter",state:"windup",cd:0};damageEnemy(a,18,"coil",0)');
assert.equal(run('a.state'),'chase');assert.equal(run('a.stunUntil'),.33);assert.ok(run('reactionStep(a,game,.02)'));
run('game.t=.4;damageEnemy(a,18,"coil",0)');assert.ok(run('!reactionStep(a,game,.02)'),'stun immunity prevents continuous lock');
run('game.t=1.4;damageEnemy(a,18,"coil",0)');assert.ok(run('reactionStep(a,game,.02)'));
run('start();game.t=250;awaken(game);damageEnemy(game.boss,20,"coil",0);damageEnemy(game.boss,20,"shotgun",0,1)');
assert.ok(run('!game.boss.stunUntil&&!game.boss.kvx'),'boss resists crowd control');
run('start();game.shotgun=1;game.enemies=[{x:868,y:570,hp:300,r:15,speed:0,hit:0}];fireExtras(game,.025)');
assert.equal(run('game.shots.length'),5);assert.equal(run('game.flashes[0].kind'),'shotgun');assert.equal(run('new Set(game.shots.map(b=>b.blast)).size'),1);
// Early reload only; all five actual firing levels, one blast, unchanged spread/damage and no premature shot.
for(let lv=1;lv<=5;lv++){
 run('start();game.shotgun='+lv+';game.enemies=[{x:868,y:570,hp:300,r:15,speed:0,hit:0}];fireExtras(game,.025)');
 const cd=lv<=2?1.2:1.4;assert.equal(run('game.ready.shotgun'),cd);assert.equal(run('game.shots.length'),5);assert.ok(run('game.shots.every(b=>b.power==='+ (6+lv*2) +')'));assert.ok(run('equipment(game)').includes(cd.toFixed(1).replace('.',',')+' с'));
 run('game.t='+ (cd-.001)+';fireExtras(game,.025)');assert.equal(run('game.shots.length'),5);run('game.t='+cd+';fireExtras(game,.025)');assert.equal(run('game.shots.length'),10);
}
run('start();game.shotgun=5;game.mutations.flesh=1;game.enemies=[{x:868,y:570,hp:300,r:15,speed:0,hit:0}];fireExtras(game,.025)');assert.equal(run('game.ready.shotgun'),1.4);assert.equal(run('game.shots.length'),7);assert.ok(run('game.shots.every(b=>b.power===16&&b.pierce instanceof Set)'));
run('start();game.coil=1;game.enemies=[{x:868,y:570,hp:300,r:15,speed:0,hit:0}];step(.025)');
assert.ok(run('game.enemies[0].stunUntil>game.t&&game.arcs.length===1'));
run('start();globalThis.acidEnemy={x:game.p.x,y:game.p.y,r:16,hp:1,kind:"spitter",special:"spitter"};game.enemies=[acidEnemy];damageEnemy(acidEnemy,99,"rifle",0);damageEnemy(acidEnemy,99,"rifle",0)');
assert.equal(run('game.acidPools.length'),1,'one pool on death');
assert.equal(run('game.p.hp'),100,'no unavoidable instant damage');
run('game.t=.44;acidPoolStep(game)');assert.equal(run('game.p.hp'),100);
run('game.t=.46;acidPoolStep(game)');assert.equal(run('game.p.hp'),94);
run('game.p.hit=0;game.t=.8;acidPoolStep(game)');assert.equal(run('game.p.hp'),94);
run('game.t=1.32;game.dashActive=true;acidPoolStep(game)');assert.equal(run('game.p.hp'),94);
run('game.dashActive=false;acidPoolStep(game)');assert.equal(run('game.p.hp'),88);
run('game.acidPools.push({...game.acidPools[0],next:0});game.t=2;game.p.hit=0;acidPoolStep(game)');
assert.equal(run('game.p.hp'),88,'overlapping pools share the same damage interval');
run('game.t=4.51;game.p.hit=0;acidPoolStep(game)');assert.equal(run('game.acidPools.length'),0);
assert.equal(run('game.p.hp'),88);
run('start()');assert.equal(run('game.acidPools.length'),0);
console.log('Combat: per-blast impulse, wall collision, stun cooldown, boss resistance, muzzle events and coil passed');
