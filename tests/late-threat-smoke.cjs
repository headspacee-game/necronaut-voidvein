'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({children:[],textContent:'',value:'QA',style:{setProperty(){}},classList:{add(){},remove(){}},
 setAttribute(){},append(...nodes){this.children.push(...nodes)},insertAdjacentHTML(){},listeners:{},
 addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},
 setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},
 clientWidth:900,clientHeight:700});
const els=new Map(),storage=new Map();let denyRead=false,denyWrite=false,submits=0;
const env={performance:{now:()=>0},console,Math,Set,Map,navigator:{maxTouchPoints:0},
 matchMedia:()=>({matches:false}),localStorage:{getItem(k){if(denyRead)throw new Error('denied');return storage.get(k)??null},setItem(k,v){if(denyWrite)throw new Error('denied');storage.set(k,String(v))}},
 document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},
 addEventListener(){},requestAnimationFrame(){},recordSubmit(){submits++}};
env.window=env;vm.createContext(env);
const run=s=>vm.runInContext(s,env);
for(const f of ['audio','ink','ship-world','secret-lab'])run(fs.readFileSync('web/'+f+'.js','utf8'));
run('const ranking={nick:"QA",playerId:"test",save:()=>true,score:(t,k,w)=>t+k*100+(w?1000:0),submit:async r=>{recordSubmit();const score=ranking.score(r.seconds,r.kills,r.won);return {score,best:{score},recordUpdated:true}}};');
run(fs.readFileSync('web/game.js','utf8'));run(fs.readFileSync('web/mind-vfx.js','utf8'));

const kinds=['fast','grunt','charger','spitter','leech','shellback','whisperer','carrier','brood'];
const base=Object.fromEntries(kinds.map(k=>[k,JSON.parse(run('JSON.stringify(enemyStats('+JSON.stringify(k)+',300))'))]));
const times=[299,300,301,360,480,600,900,1200,1800,2460,3600];
for(const t of times){
 run('start("ship");game.t='+t);
 const factor=Math.min(1,Math.max(0,(t-300)/1500));
 for(const k of kinds){
  const actual=JSON.parse(run('JSON.stringify(enemyStats('+JSON.stringify(k)+','+t+'))'));
  if(t>=300){assert.equal(actual.hp,Math.round(base[k].hp*(1+1.25*factor+.35*Math.log1p(Math.max(0,t-1800)/600))));assert.equal(actual.speed,base[k].speed);assert.equal(actual.xp,base[k].xp);assert.equal(actual.r,base[k].r);assert.ok(actual.damage<=Math.round(base[k].damage*1.25));}
  if(t>=300&&k!=='brood'){run('globalThis.e=enemy('+JSON.stringify(k)+',{x:768,y:535})');assert.equal(run('e.hp'),actual.hp);assert.equal(run('e.damage'),actual.damage);assert.equal(run('e.max'),actual.hp)}
  assert.equal(run('lateThreat('+t+')'),factor);
  assert.equal(run('JSON.stringify(enemyStats('+JSON.stringify(k)+','+t+',false))'),run('JSON.stringify(enemyStats('+JSON.stringify(k)+','+Math.min(t,300)+'))'));
 }
 assert.equal(run('spawnLimit(game)'),10);assert.ok(Math.abs(run('spawnInterval(game)')-2.05*(1-.2*factor))<1e-10);
 for(const boss of ['warden','choir','jammer'])assert.equal(run('JSON.stringify(enemyStats('+JSON.stringify(boss)+','+t+'))'),run('JSON.stringify(enemyStats('+JSON.stringify(boss)+','+Math.min(t,300)+'))'));
}
// Spawn-time difficulty does not heal, re-scale, or modify existing enemies.
run('start("ship");game.t=300;globalThis.e=enemy("grunt",{x:768,y:535});e.hp-=3;game.t=1800');
assert.equal(run('e.hp'),base.grunt.hp-3);assert.equal(run('e.damage'),base.grunt.damage);assert.equal(run('lateThreatDamage(e,24)'),24);
run('globalThis.f=enemy("grunt",{x:768,y:535})');assert.equal(run('f.hp'),Math.round(base.grunt.hp*2.25));assert.equal(run('f.damage'),20);
// Mission enemies retain baseline stats and broodlings keep level-zero reward/speed.
run('globalThis.m=enemy("carrier",{x:768,y:535},true)');assert.equal(run('m.hp'),base.carrier.hp);assert.equal(run('m.latePressure||0'),0);
run('game.enemies=[];game.broodQueue=[{x:768,y:535,latePressure:1,lateHpPressure:1.25}];game.p.x=500;game.p.y=535;hatchBrood(game)');
assert.ok(run('game.enemies.length>0&&game.enemies.every(e=>e.hp===63&&e.xp===4&&e.speed===170&&e.damage===9)'));
// The real committed acid fan uses spawn-time damage, retaining timing and all three paths.
run('start("ship");game.t=1800;globalThis.sp=enemy("spitter",{x:768,y:535});Object.assign(sp,{state:"windup",wind:.01,attackDir:0,spitFan:true});specialEnemy(sp,game,.025)');assert.ok(run('game.hostileShots.length===3&&game.hostileShots.every(s=>s.damage===20&&s.kind==="acid")'));
// Existing boss phases and add counts unchanged; after boss victory the player may wait or evacuate.
run('start("ship");game.t=1800;awaken(game)');assert.equal(run('game.boss.max'),2300);assert.equal(run('spawnLimit(game)'),4);assert.equal(run('spawnInterval(game)'),7);
run('game.boss.hp=1');assert.equal(run('spawnInterval(game)'),5.6);run('game.boss.hp=0');assert.equal(run('spawnLimit(game)'),6);assert.ok(Math.abs(run('spawnInterval(game)')-2.56)<1e-10);
// Pause and new-run reset use active simulation time only.
run('game.t=300;pause();step(600)');assert.equal(run('game.t'),300);assert.equal(run('lateThreat(game.t)'),0);run('start("ship")');assert.equal(run('game.t'),0);assert.equal(run('lateThreat(game.t)'),0);
// Protected lab is still entirely isolated from wave spawning, no late ordinary threat enters.
run('localStorage.setItem(LAB_SAVE,JSON.stringify({unlocked:true,cleared:false}));start("ship");game.t=1800;game.spawn=0;Object.assign(game.p,{x:450,y:1190});game.enemies=[];spawnWave(game,10)');assert.equal(run('game.enemies.length'),0);assert.equal(run('game.spawn'),0);
console.log('Late threat: actual newborn HP/damage, cap, pacing, spawn-time identity, mission/boss/lab exceptions, pause and reset passed');
