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
run(fs.readFileSync('web/game.js','utf8'));
const LAB=run('LAB_SAVE'),ALT=run('LAB_ALT_SCORE');
const yes=source=>assert.equal(run(source),true,source);
run('globalThis.goCard=()=>Object.assign(game.p,shipWorld.lab.keycard);globalThis.goRoom=()=>Object.assign(game.p,{x:shipWorld.lab.center.x,y:shipWorld.lab.center.y-180});globalThis.goDoor=()=>Object.assign(game.p,shipWorld.lab.entrance);');
run('globalThis.extract=()=>{game.t=181;game.mission.reactorAt=0;game.mission.reactorRewarded=true;game.mission.med=true;game.mission.cargo=true;game.boss={hp:1};game.deck=0;Object.assign(game.p,escapePoint("exit"));stepEscape(game,.1);if(game.resultRecord)throw new Error("boss bypassed");game.boss.hp=0;stepEscape(game,2.39);if(game.resultRecord)throw new Error("hold bypassed");stepEscape(game,.01)}');
yes('!readLabProgress().unlocked&&!readLabProgress().cleared');
for(const junk of ['{','null','[]','{"unlocked":"true","cleared":1}','false']){
 storage.set(LAB,junk);yes('!readLabProgress().unlocked&&!readLabProgress().cleared');
}
storage.set(LAB,'{"cleared":true}');yes('readLabProgress().unlocked&&readLabProgress().cleared');
denyRead=true;yes('!readLabProgress().unlocked&&!readLabProgress().cleared');denyRead=false;storage.delete(LAB);
run('start("ship","shotgun")');
yes('!game.secretLabUnlocked&&!game.secretStarter&&game.rifle===1&&!game.shotgun&&!shipWorld.labUnlocked');
yes('shipWorld.halls.length===5&&blocked(shipWorld.lab.door.x,shipWorld.lab.door.y,R)&&blocked(shipWorld.lab.center.x,shipWorld.lab.center.y,R)');
yes('!blocked(shipWorld.lab.entrance.x,shipWorld.lab.entrance.y,R)&&!clearPath(shipWorld.lab.entrance,shipWorld.lab.center,R)&&nearestCell(shipWorld.lab.center,R,navField(game.p).d)<0');
yes('!blocked(shipWorld.lab.keycard.x,shipWorld.lab.keycard.y,R)&&nearestCell(shipWorld.lab.keycard,R,navField(game.p).d)>=0');
run('goRoom();labMissionStep(game,1)');yes('!game.secretBoss');
run('goCard();labMissionStep(game,0);labMissionStep(game,0)');yes('game.secretCard&&!shipWorld.labUnlocked&&!game.secretLabUnlocked');
assert.equal(storage.has(LAB),false);
run('finish(true)');yes('mode==="playing"&&!game.resultRecord');assert.equal(storage.has(LAB),false);
run('game.p.hp=0;finish(false)');yes('!game.resultRecord.won&&!game.secretBank');
assert.equal(storage.has(LAB),false);
run('start("ship")');yes('!game.secretCard&&!game.secretLabUnlocked');
run('goCard();labMissionStep(game,0);extract()');yes('game.resultRecord.won&&game.secretBank.saved&&game.secretBank.card&&!shipWorld.labUnlocked');
assert.deepEqual(JSON.parse(storage.get(LAB)),{unlocked:true,cleared:false});

// Capture the actual boss and vulnerability labels from the canvas renderer.
const labels=[];
Object.assign(run('ctx'),{
 save(){},restore(){},translate(){},beginPath(){},ellipse(){},fill(){},
 moveTo(){},lineTo(){},closePath(){},fillRect(){},fillText(text){labels.push(text)}
});
function drawBossLabels(){
 labels.length=0;
 run('drawSecretBoss(game)');
 return labels;
}

function checkDiscRetreat(){
 run(`
  start('ship');
  Object.assign(game,{spawn:20,speed:210,disc:1,fire:.4});
  Object.assign(game.p,{x:450,y:1110});
  labMissionStep(game,0);
  const oldArchon=game.secretBoss;
  oldArchon.hp=10;
  step(.025);
 `);
 yes('game.discs.length===1&&game.discs[0].target===oldArchon');
 // Cross the threshold and return before the original disc would have hit.
 run('keys.add("KeyW");for(let i=0;i<6;i++)step(.025);keys.clear()');
 yes('!game.secretBoss&&!game.enemies.includes(oldArchon)&&game.discs.length===0');
 run('keys.add("KeyS");for(let i=0;i<6;i++)step(.025);keys.clear();const newArchon=game.secretBoss;step(.025)');
 yes('newArchon!==oldArchon&&newArchon.hp===1550&&game.enemies.includes(newArchon)');
 run('damageEnemy(oldArchon,19,"disc")');
 yes('oldArchon.hp===10&&!game.secretLabDefeated&&game.secretBoss===newArchon');
 run('oldArchon.hp=0');
 yes('defeatSecretBoss(game,oldArchon)===false&&!game.secretLabDefeated');
 assert.ok(drawBossLabels().includes('Нулевой Архонт'));
 run('damageEnemy(newArchon,50,"rifle")');
 yes('newArchon.hp===1546&&game.secretBoss===newArchon');
 run('extract()');
 yes('game.resultRecord.won&&!game.secretBank&&!readLabProgress().cleared');
}

function checkSingularity(){
 run(`
  start('ship');
  Object.assign(game,{spawn:20,fire:1,blades:5,pulse:1,pulseCd:10});
  Object.assign(game.p,{x:450,y:1280});
  for(let i=0;i<20;i++)step(.025);
 `);
 yes('evolved(game,"blades")&&game.secretBoss.hp<1550');
 yes('dist(game.secretBoss,shipWorld.lab.center)===0');
}

function checkCoreExposure(){
 run('start("ship");goRoom();game.labAttack=true;game.fire=10;labMissionStep(game,0);game.secretBoss.cd=0;step(.025)');
 function checkHit(open){
  assert.equal(drawBossLabels().includes('ЯДРО ОТКРЫТО'),open);
  const before=run('game.secretBoss.hp');
  run('damageEnemy(game.secretBoss,50,"rifle")');
  assert.equal(before-run('game.secretBoss.hp'),open?35:4);
 }
 checkHit(false);
 run('for(let i=0;i<45;i++)step(.025)');
 yes('game.secretBoss.cast.fired');
 checkHit(false); // The first hand does not expose the core.
 run('for(let i=0;i<55;i++)step(.025)');
 yes('game.secretBoss.cast.second&&game.secretBoss.cast.fired');
 checkHit(true);
 run('for(let i=0;i<12;i++)step(.025)');
 yes('game.secretBoss.cast===null');
 checkHit(true);
 run('game.t=game.secretBoss.recoverUntil');
 checkHit(false);
}

checkDiscRetreat();
checkSingularity();
checkCoreExposure();
console.log('secret-lab: disc retreat and re-entry, stationary Archon, core display and damage verified');

run('start("ship","shotgun")');yes('game.secretLabUnlocked&&shipWorld.labUnlocked&&!game.secretCard&&!game.secretStarter&&game.rifle===1');
yes('!blocked(shipWorld.lab.door.x,shipWorld.lab.door.y,R)&&!blocked(shipWorld.lab.center.x,shipWorld.lab.center.y,R)&&clearPath(shipWorld.lab.entrance,shipWorld.lab.center,R)&&nearestCell(shipWorld.lab.center,R,navField(game.p).d)>=0');
run('goDoor();labMissionStep(game,1)');yes('!game.secretBoss');
run('goRoom();labMissionStep(game,0)');yes('game.secretBoss?.hp===1550&&game.enemies.filter(e=>e.secretBoss).length===1');
run('labMissionStep(game,1.56)');yes('game.secretBoss.cast.kind==="rake"&&game.p.hp===100');
run('globalThis.castLeft=game.secretBoss.cast.left;pause();step(99)');yes('game.secretBoss.cast.left===castLeft&&game.p.hp===100');run('resume()');
run('labMissionStep(game,1.11)');yes('game.p.hp===76&&game.secretBoss.cast.fired');
run('labMissionStep(game,.3);game.dashActive=true;labMissionStep(game,1.11);game.dashActive=false');
yes('game.secretBoss.cast.second&&game.secretBoss.recoverUntil===game.t+.46');
run('labMissionStep(game,.3);game.p.hit=0;labMissionStep(game,1.56)');yes('game.secretBoss.cast.kind==="pressure"');
run('game.p.y+=120;labMissionStep(game,1.26)');yes('game.p.hp===76');
run('labMissionStep(game,.3);game.p.y-=120;labMissionStep(game,1.11)');
yes('game.p.hp===76&&game.secretBoss.recoverUntil===game.t+.9');
run('labMissionStep(game,.3);labMissionStep(game,1.56)');yes('game.secretBoss.cast.kind==="spokes"');
run('game.dashActive=true;labMissionStep(game,1.21)');yes('game.p.hp===76');run('game.dashActive=false');
run('globalThis.prevBoss=game.secretBoss;damageEnemy(prevBoss,100,"rifle");goDoor();globalThis.prevHP=prevBoss.hp;damageEnemy(prevBoss,100,"rifle");');yes('prevBoss.hp===prevHP');
run('labMissionStep(game,1);goRoom();labMissionStep(game,0)');yes('game.secretBoss!==prevBoss&&game.secretBoss.hp===1550&&game.enemies.filter(e=>e.secretBoss).length===1');
run('globalThis.beforeKills=game.kills;globalThis.beforeXP=game.xp;globalThis.beforeDrops=game.pickups.length;game.secretBoss.hp=1;damageEnemy(game.secretBoss,100,"rifle")');
yes('game.secretLabDefeated&&!game.secretBoss&&game.kills===beforeKills&&game.xp===beforeXP&&game.pickups.length===beforeDrops');
run('labMissionStep(game,5);game.p.hp=0;finish(false)');yes('!game.secretBoss&&!game.secretBank&&!game.resultRecord.won');
assert.deepEqual(JSON.parse(storage.get(LAB)),{unlocked:true,cleared:false});
run('start("ship");goRoom();labMissionStep(game,0);game.secretBoss.hp=1;damageEnemy(game.secretBoss,100,"rifle");extract()');
yes('game.resultRecord.won&&game.secretBank.cleared&&game.secretBank.saved');
assert.deepEqual(JSON.parse(storage.get(LAB)),{unlocked:true,cleared:true});
run('menu()');assert.ok(els.get('panel').children.some(b=>b.textContent.includes('Абордаж')));
const ordinarySubmits=submits;
run('start("ship","shotgun");game.t=18;finish(false)');
yes('game.secretStarter&&!game.rifle&&game.shotgun===1&&game.resultRecord.won===false');
assert.equal(submits,ordinarySubmits);assert.equal(Number(storage.get(ALT)),18);
run('start("ship","shotgun");game.t=12;finish(false)');assert.equal(Number(storage.get(ALT)),18);assert.equal(submits,ordinarySubmits);
run('start("ship");extract()');yes('game.resultRecord.won&&!game.secretStarter&&!game.secretCard&&!game.secretLabDefeated&&game.rifle===1');assert.equal(submits,ordinarySubmits+1);assert.equal(Number(storage.get(ALT)),18);
storage.delete(LAB);run('start("ship");goCard();labMissionStep(game,0)');denyWrite=true;run('extract()');denyWrite=false;
yes('game.resultRecord.won&&!game.secretBank.saved&&!readLabProgress().unlocked');
console.log('secret-lab: defensive persistence, physical/nav gate, extraction-only card/archive, attacks/retreat/pause, independent starter score, baseline evacuation verified');

 // The approved atlas must contain two registered square frames with transparent palette entries.
 const atlas=fs.readFileSync('web/secret-archon.png');
 assert.equal(atlas.readUInt32BE(16),448);assert.equal(atlas.readUInt32BE(20),224);
 assert.ok(atlas.includes(Buffer.from('tRNS'))||[4,6].includes(atlas[25]),'atlas has transparency');
 const cache=fs.readFileSync('web/sw.js','utf8');
 assert.match(cache,/secret-archon\.png\?v=190d124archon/);
 assert.match(fs.readFileSync('web/index.html','utf8'),/secret-lab\.js\?v=190d124duel/);
 // Exact vulnerability state selects the image frame; missing/incorrect image remains safe.
 run('secretBossAtlas=null');yes('!drawSecretBossAtlas({recoverUntil:1},0)');
 run('secretBossAtlas={complete:false,naturalWidth:448,naturalHeight:224}');yes('!drawSecretBossAtlas({recoverUntil:1},0)');
 run('secretBossAtlas={complete:true,naturalWidth:400,naturalHeight:224}');yes('!drawSecretBossAtlas({recoverUntil:1},0)');
 run('secretBossAtlas={complete:true,naturalWidth:448,naturalHeight:224};ctx.drawImage=(...args)=>{globalThis.archonDraw=args};ctx.imageSmoothingEnabled=true');
 yes('drawSecretBossAtlas({recoverUntil:1},1)&&archonDraw[1]===0&&archonDraw[3]===224&&archonDraw[5]===-104&&archonDraw[7]===208&&!ctx.imageSmoothingEnabled');
 yes('drawSecretBossAtlas({recoverUntil:1.01},1)&&archonDraw[1]===224&&archonDraw[3]===224&&archonDraw[5]===-104&&archonDraw[7]===208');
 console.log('secret-lab art: atlas registration, transparency, cached asset, real vulnerability frame, nearest-neighbor and fallback verified');

// Same loadout and arena as the local late-run sparring session. Run the
// production loop, including collision, sanity drain, weapons and dash cooldown.
storage.set(LAB,JSON.stringify({unlocked:true,cleared:false}));
function startDuel(){
 let seed=42;
 env.Math=Object.create(Math);
 env.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 run(`
  start('ship');
  Object.assign(game,{labAttack:true,t:120,level:12,xpNeed:135,rifle:3,shotgun:2,
   coil:2,blades:2,speed:195,maxHp:140,sanity:90,stabilizations:1,
   nextAnomaly:Infinity,nextPool:Infinity});
  Object.assign(game.p,{x:shipWorld.lab.center.x,y:shipWorld.lab.center.y-235,hp:140});
  stepSecretBoss(game,0);
 `);
 return run('game');
}
const tick=run('step');
const dash=run('triggerDash');
const rayHit=run('archonInRay');
const rayAngle=run('archonAngle');
function fight(style,radius){
 const g=startDuel(),boss=g.secretBoss,stick=run('joy');
 const patterns=new Set();
 const start=g.t;
 while(g.secretBoss&&g.p.hp>0&&g.t-start<80){
  const dx=g.p.x-boss.x,dy=g.p.y-boss.y,r=Math.hypot(dx,dy);
  const x=dx/r,y=dy/r,q=boss.cast;
  let radial=Math.max(-1,Math.min(1,(radius-r)/20));
  let tangent=style==='stand'?0:1;
  if(q)patterns.add(boss.phase+'-'+q.kind);
  if(style==='react'&&q&&!q.fired){
   // Move between the two bands, reverse on the lead cut and follow a
   // safe sector. Only use information already visible on the floor.
   if(q.kind==='pressure'){
    const clear=Math.abs(r-q.radius)>q.width+12;
    radial=clear?0:q.radius<174?1:-1;
    tangent=clear?1:0;
   }
   if(q.kind==='spokes'){
    const error=Math.sin(rayAngle(q)+q.sign-Math.atan2(y,x));
    tangent=Math.abs(error)>.03?Math.sign(error):0;
    radial=Math.max(-1,Math.min(1,(118-r)/18));
    if(Math.abs(radial)<.2)radial=0;
   }
   if(q.kind==='rake'&&q.second)tangent=-1;
  }
  stick.x=radial*x-tangent*y;
  stick.y=radial*y+tangent*x;
  if(style==='react'&&q?.kind==='rake'&&q.left>0&&q.left<.075&&rayHit(q.origin,g.p,q.angle,q.width+18))dash();
  tick(.025);
 }
 const elapsed=g.t-start;
 if(style==='react'){
  assert.equal(patterns.size,8,'all four attacks in both phases');
  assert.equal(g.taken,0,'a clean path through both phases exists');
  assert.ok(g.secretLabDefeated&&elapsed>=45&&elapsed<=75,'unexpected TTK '+elapsed);
  assert.ok(g.secretDeath&&boss.hp===0);
  for(let i=0;i<48;i++)tick(.025);
  assert.ok(!g.secretDeath&&!g.secretBoss);
 }else{
  assert.ok(g.p.hp===0&&boss.hp>0&&!g.secretLabDefeated,'passive strategy won');
 }
 console.log('Archon',style,radius,elapsed.toFixed(2)+'s',g.taken+' damage taken');
}
fight('stand',235);
for(const radius of [110,180,235])fight('circle',radius);
for(const radius of [150,180])fight('react',radius);

// Verify each weapon reaches the armored target independently.
for(const weapon of run('Object.keys(gear)')){
 const g=startDuel(),b=g.secretBoss;
 for(const id of run('Object.keys(gear)'))g[id]=id===weapon?2:0;
 g.p.y=b.y-100;
 for(let i=0;i<32;i++)tick(.025);
 assert.ok(b.hp<b.max&&b.hp>0,weapon);
 assert.deepEqual([b.x,b.y],[450,1425],weapon);
}

{
 const g=startDuel(),b=g.secretBoss;
 b.cd=0;tick(.025);
 const first=b.cast;
 const initialAngle=first.angle;
 b.hp=b.max*.55;
 g.p.x+=50;
 tick(.025);
 assert.equal(b.phase,1,'finish the committed cast before escalation');
 assert.equal(first.angle,initialAngle);
 run('pause()');
 const frozen=JSON.stringify(b);
 tick(1);
 assert.equal(JSON.stringify(b),frozen);
 run('resume()');
 for(let i=0;i<160;i++)tick(.025);
 assert.equal(b.phase,2);
 assert.ok(b.transitionAt>120);
 run('goDoor();step(.025)');
 assert.ok(!g.secretBoss&&!b.cast&&!g.secretLabDefeated);
 run('goRoom();labMissionStep(game,0)');
 assert.equal(g.secretBoss.hp,1550);
 assert.equal(g.secretBoss.phase,1);
 assert.ok(!g.secretBoss.cast);
}

// A dash through the active moving beam evades the hit. Its trailing edge
// still hits a player who ends the dash on the beam.
{
 const g=startDuel(),b=g.secretBoss;
 b.turn=2;b.cd=0;tick(.025);
 const q=b.cast;
 q.left=.01;
 const angle=q.angle+q.sign*.03;
 g.p.x=b.x+140*Math.cos(angle);g.p.y=b.y+140*Math.sin(angle);
 g.dashActive=true;
 run('labMissionStep(game,.025)');
 assert.equal(g.taken,0);
 g.dashActive=false;
 run('labMissionStep(game,.025)');
 assert.equal(g.taken,22);
 g.p.hit=0;
 run('labMissionStep(game,.025)');
 assert.equal(g.taken,22,'one hit per sweep');
}

// Render both atlas cells, including independent limb strips and collapse.
{
 const g=startDuel(),b=g.secretBoss;
 const draws=[];
 Object.assign(run('ctx'),{drawImage(...args){draws.push(args.slice(1))},rotate(){},strokeRect(){},arc(){},stroke(){},clip(){}});
 const draw=run('drawSecretBoss'),effects=run('drawSecretLabEffects');
 function frame(){
  draws.length=0;effects(g);draw(g);
  return draws.slice();
 }
 const idle=frame();
 b.cd=0;
 for(let i=0;i<33;i++)tick(.025);
 const windup=frame();
 for(const x of [0,70,116,164]){
  const tip=rows=>rows.find(row=>row[0]===x&&row[1]>=155);
  assert.notDeepEqual(tip(idle),tip(windup),'independent movement at '+x);
 }
 for(let i=0;i<15;i++)tick(.025);
 assert.ok(b.cast.fired);
 assert.notDeepEqual(frame(),windup);
 b.recoverUntil=g.t+1;
 assert.ok(frame().every(row=>row[0]>=224&&row[0]+row[2]<=448));
 b.hp=1;run('damageEnemy(game.secretBoss,50)');
 const death=frame();
 g.t+=.55;
 assert.notDeepEqual(frame(),death);
 const camera=run('archonCamera');
 for(const [w,h] of [[390,530],[740,232],[568,160]]){
  for(const x of [84,816])for(const y of [1098,1722]){
   const view=camera(b,{x,y},w,h,.64);
   assert.ok((Math.abs(view.x-b.x)+112)*view.zoom<=w/2);
   assert.ok((Math.abs(view.y-b.y)+125)*view.zoom<=h/2);
   assert.ok((Math.abs(view.y-y)+56)*view.zoom<=h/2);
  }
 }
}
