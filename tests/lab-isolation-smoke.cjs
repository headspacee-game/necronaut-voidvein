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
const LAB=run('LAB_SAVE'),ALT=run('LAB_ALT_SCORE');
const yes=source=>assert.equal(run(source),true,source);
storage.set(LAB,JSON.stringify({unlocked:true,cleared:false}));
run('globalThis.prep=()=>{start("ship");game.rifle=0;game.spawn=Infinity;game.nextPool=Infinity;game.nextAnomaly=Infinity;game.ghostAt=Infinity;game.visionCd=Infinity;Object.assign(game.p,{x:450,y:810})};prep()');
yes('shipWorld.labUnlocked&&!shipWorld.lab.locked&&!blocked(450,936,R)&&!blocked(450,1080,R)');
// Physical entry: not locked while still in the vestibule; activates only when fully inside.
run('keys.add("KeyS");for(let i=0;i<42;i++)step(.025);keys.clear()');yes('game.p.y>936&&game.p.y<1080&&!game.secretBoss&&!shipWorld.lab.locked');
run('keys.add("KeyS");for(let i=0;i<42;i++)step(.025);keys.clear()');yes('game.secretBoss&&shipWorld.lab.locked&&shipWorld.lab.contains(game.p.x,game.p.y)&&!blocked(game.p.x,game.p.y,R)');
yes('blocked(450,936,R)&&blocked(450,1080,R)&&!blocked(768,850,R)&&!clearPath(shipWorld.lab.center,shipWorld.lab.entrance,R)');
yes('nearestCell(shipWorld.lab.entrance,R,navField(game.p).d)<0&&nearestCell(shipWorld.lab.center,R,navField(shipWorld.lab.entrance).d)<0');
run('globalThis.b=game.secretBoss;b.cd=Infinity;game.ghostAt=Infinity;game.p.hp=100');
for(const x of [348,450,552]){
 run(`Object.assign(game.p,{x:${x},y:1140});for(let i=0;i<30;i++)move(game.p,0,-12,R)`);
 yes('game.p.y>=1107&&!blocked(game.p.x,game.p.y,R)&&game.secretBoss===b');
 run('game.dashCd=0;keys.add("KeyW");triggerDash();for(let i=0;i<10;i++)step(.025);keys.clear()');
 yes('game.p.y>=1107&&!blocked(game.p.x,game.p.y,R)&&game.secretBoss===b');
 run('move(game.p,0,-500,R)');yes('game.p.y>=1107');
}
run('pause();const old=game.t;step(99)');yes('game.t===old&&shipWorld.lab.locked&&game.secretBoss===b');run('resume()');
// Real defeat path unlocks both doors immediately, without kill/XP/drop credit.
run('Object.assign(game.p,{x:450,y:1280});const score=[game.kills,game.xp,game.pickups.length];b.hp=1;b.phase=2;b.nodes=[];b.nodeWindowUntil=game.t+9;damageEnemy(b,100,"rifle")');yes('game.secretLabDefeated&&!game.secretBoss&&!shipWorld.lab.locked&&JSON.stringify(score)===JSON.stringify([game.kills,game.xp,game.pickups.length])');
yes('clearPath(shipWorld.lab.center,shipWorld.lab.entrance,R)&&nearestCell(shipWorld.lab.entrance,R,navField(game.p).d)>=0');
run('game.spawn=0;spawnWave(game,.1)');yes('game.enemies.every(e=>e.secretBoss||e.archonNode)&&game.spawn===0');
run('keys.add("KeyW");for(let i=0;i<120;i++)step(.025);keys.clear()');yes('game.p.y<936&&!shipWorld.lab.locked&&game.secretLabDefeated');
run('game.spawn=0;spawnWave(game,.1)');yes('game.enemies.some(e=>!e.secretBoss&&!e.archonNode)&&game.enemies.every(e=>!labOverlap(e.x,e.y,e.r))');
// Before and after the fight, forbidden entity centers include their actual body radii.
for(const kind of ['grunt','fast','charger','shellback','spitter','leech','whisperer','carrier','brood','jammer','warden','choir']){
 run(`prep();globalThis.mob=enemy('${kind}',{x:450,y:890})`);yes('!!mob&&!labOverlap(mob.x,mob.y,mob.r)');
 yes(`enemy('${kind}',{x:450,y:1250})===undefined`);run('for(let i=0;i<30;i++)move(mob,0,10,mob.r)');yes('!labOverlap(mob.x,mob.y,mob.r)');
}
run('prep();globalThis.c=enemy("charger",{x:450,y:890});c.state="charge";c.attackDir=Math.PI/2;c.chargeLeft=.6;game.p.y=1000;specialEnemy(c,game,.6)');yes('!labOverlap(c.x,c.y,c.r)&&c.chargeLeft<=0');
run('prep();globalThis.sh=enemy("shellback",{x:450,y:890});sh.state="charge";sh.attackDir=Math.PI/2;sh.chargeLeft=.38;game.p.y=1000;shellbackStep(sh,game.p,.38)');yes('!labOverlap(sh.x,sh.y,sh.r)&&sh.state==="recover"');
run('prep();globalThis.bite=enemy("fast",{x:450,y:890});game.p.y=1000;globalThis.reach=meleePounceLength(bite,Math.PI/2,120)');yes('!labOverlap(bite.x,bite.y+reach,bite.r)&&reach<120');
run('prep();game.broodQueue=[{x:450,y:1250}];hatchBrood(game)');yes('game.enemies.length===0');
run('prep();game.enemies=[{x:450,y:1250,r:16,hp:100,kind:"grunt"},{x:450,y:1300,r:16,hp:100,kind:"grunt",missionPod:true}];game.hostileShots=[{x:450,y:1250,life:1}];enforceLabIsolation(game)');yes('game.enemies.length===1&&game.enemies[0].missionPod&&!labOverlap(game.enemies[0].x,game.enemies[0].y,16)&&!game.hostileShots.length&&game.kills===0&&game.xp===0&&!game.pickups.length');
// Random anomalies and psychic ground marks cannot touch the protected region.
run('prep();game.p.y=825;spawnAnomaly(game)');yes('!game.anomaly');run('game.p.y=750;game.anomalyCount=1;spawnAnomaly(game)');yes('!game.anomaly');
run('game.p.x=768;game.p.y=500;game.anomalyCount=0;spawnAnomaly(game)');yes('!!game.anomaly&&game.anomaly.type==="rift"');
run('game.anomaly={x:450,y:810,r:100,type:"gravity",arm:0,until:20,tick:0};game.visions=[{x:450,y:850,r:72,left:.01}];game.p.x=450;game.p.y=1120;game.t=10;setSanity(game,20);game.visionCd=0;game.nextAnomaly=0;updateAnomaly(game,.1)');yes('!game.anomaly&&!game.visions.length&&game.p.hp===100&&game.visionCd===0&&(game.mindFx?.length||0)===0');
run('game.anomaly={x:768,y:500,r:100,type:"rift",arm:0,until:20,tick:0};game.visions=[{x:768,y:500,r:72,left:1}];updateAnomaly(game,.1)');yes('!!game.anomaly&&game.visions.length===1&&game.p.hp===100');
run('game.anomaly.until=game.t;game.visions[0].left=.01;updateAnomaly(game,.1)');yes('game.mindFx.some(q=>q.type==="riftFade")&&game.mindFx.some(q=>q.type==="markStrike")&&game.p.hp===100');
run('game.ghostAt=0;setSanity(game,0);mindStep(game,0)');yes('game.ghosts.length===1&&!!game.hunter'); // psychic pursuers remain as designed
// World encounters cannot be placed or activated inside the protected hall.
run('prep();Object.assign(game.p,{x:390,y:780});game.t=40;globalThis.eventPoint=encounterPosition(game)');yes('!!eventPoint&&!labOverlap(eventPoint.x,eventPoint.y,55)');
run('globalThis.badEntry={id:"cache",status:"available"};game.encounters.pending={x:390,y:995,id:"cache",entry:badEntry,deck:0,until:100,hold:99};tickEncounter(game,.025)');yes('!game.encounters.pending&&badEntry.status==="skipped"&&game.p.hp===100');
run('globalThis.goodEntry={id:"cache",status:"available"};game.encounters.pending={x:768,y:500,id:"cache",entry:goodEntry,deck:0,until:100,hold:99};Object.assign(game.p,{x:450,y:1000});tickEncounter(game,.025)');yes('game.encounters.pending?.entry===goodEntry&&game.encounters.pending.hold===0&&goodEntry.status==="available"&&game.p.hp===100');
// Freeze at the boundary cancels a committed outside attack; a stale absolute timer
// cannot produce untelegraphed damage on the first frame back outside.
run('prep();game.t=10;Object.assign(game.p,{x:450,y:920});globalThis.j=enemy("jammer",{x:450,y:890});Object.assign(j,{x:450,y:890,pulseReadyAt:0});jammerStep(game,j,.025)');yes('j.pulseAt===11.25&&game.p.hp===100');
run('Object.assign(game.p,{x:450,y:1000});for(let i=0;i<80;i++)step(.025)');yes('j.pulseAt===0&&game.p.hp===100&&game.enemies.includes(j)');
run('Object.assign(game.p,{x:450,y:920});step(.025)');yes('game.p.hp===100&&(!j.pulseAt||j.pulseAt-game.t>=JAMMER.wind-.001)');
run('for(let i=0;i<22;i++)step(.025)');yes('game.p.hp===100&&j.pulseAt>game.t');
// All committed outside attacks are reset but enemies, mandatory mission pods, and stats survive.
run('prep();game.t=10;globalThis.mm=enemy("warden",{x:768,y:500});if(mm){mm.marks=[{x:450,y:1000,at:11,r:80}];mm.lanes=[{x:450,y:900,at:11}];mm.volley={at:11};mm.beamFx=[{x:450,y:900}];}globalThis.gg=enemy("grunt",{x:450,y:890});gg.missionPod=true;gg.melee={phase:"windup"};globalThis.cc=enemy("charger",{x:450,y:850});cc.state="charge";cc.chargeLeft=.6;game.specialEnemyFx=[{x:450,y:1020,r:40},{x:768,y:420,r:30}];Object.assign(game.p,{x:450,y:1000});enemyMeleeBoundary(game)');yes('(!mm||(!mm.marks.length&&!mm.lanes.length&&!mm.volley&&!mm.beamFx.length))&&game.enemies.includes(gg)&&gg.missionPod&&!gg.melee&&cc.state==="chase"&&cc.chargeLeft===0&&game.specialEnemyFx.length===1&&game.kills===0&&game.xp===0');
run('prep();Object.assign(game.p,{x:450,y:1200});stepSecretBoss(game,0)');yes('shipWorld.lab.locked');run('game.p.hp=0;finish(false)');yes('!shipWorld.lab.locked');run('start("ship")');yes('!shipWorld.lab.locked&&!game.secretBoss');
run('prep();game.t=90;Object.assign(game.p,{x:450,y:1001});updateHud()');assert.match(els.get('anomalyStatus').textContent,/ожидает за пределами V-07/);assert.doesNotMatch(els.get('anomalyStatus').textContent,/через 0 с/);
console.log('Lab isolation: actual doors, nav, dash/walk, defeat/reset, mob paths and exclusion without score, anomaly/mark overlap, outside resume and psychic preservation passed');
