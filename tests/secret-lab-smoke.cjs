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
run('globalThis.goOldCard=()=>Object.assign(game.p,shipWorld.point(1,{x:930,y:744}));globalThis.goRoom=()=>Object.assign(game.p,{x:shipWorld.lab.center.x,y:shipWorld.lab.center.y-180});globalThis.goDoor=()=>Object.assign(game.p,shipWorld.lab.entrance);');
run('globalThis.prepareMainBoss=()=>{game.t=181;Object.assign(game.mission,{reactorAt:0,reactorRewarded:true,med:true,cargo:true});game.deck=0;Object.assign(game.p,escapePoint("boss"));stepEscape(game,.025);if(!game.boss?.elder)throw Error("main boss missing")};globalThis.killMainBoss=()=>{prepareMainBoss();game.boss.hp=1;damageEnemy(game.boss,20,"rifle")}');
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
yes('!("keycard" in shipWorld.lab)');
run('goRoom();labMissionStep(game,1)');yes('!game.secretBoss');
run('goOldCard();labMissionStep(game,0);labMissionStep(game,0)');yes('!game.secretCard');
run('goDoor()');yes('labHint(game).includes("Иш-Ваалом")&&!labHint(game).includes("медблоке")');
run('prepareMainBoss();game.boss.hp=100;damageEnemy(game.boss,20,"rifle")');yes('!game.secretCard&&game.boss.hp>0');
run('game.boss.hp=1;damageEnemy(game.boss,20,"rifle");globalThis.cardNotice=game.mission.notice;damageEnemy(game.boss,20,"rifle");updateHud()');
yes('game.secretCard&&!shipWorld.labUnlocked&&!game.secretLabUnlocked&&game.mission.notice===cardNotice&&game.boss.hp===0');
assert.match(els.get('missionStatus').textContent,/пропуск V-07/);
assert.match(els.get('missionHint').textContent,/южный шлюз/);
yes('blocked(shipWorld.lab.door.x,shipWorld.lab.door.y,R)&&blocked(shipWorld.lab.center.x,shipWorld.lab.center.y,R)');
assert.equal(storage.has(LAB),false);
run('finish(true)');yes('mode==="playing"&&!game.resultRecord');assert.equal(storage.has(LAB),false);
run('game.p.hp=0;finish(false)');yes('!game.resultRecord.won&&!game.secretBank');
assert.equal(storage.has(LAB),false);
run('start("ship")');yes('!game.secretCard&&!game.secretLabUnlocked');
run('killMainBoss();menu()');assert.equal(storage.has(LAB),false);
run('start();awaken(game);game.boss.hp=1;damageEnemy(game.boss,20,"rifle")');yes('!game.secretCard');
run('start("ship");game.labBoss=true;killMainBoss()');yes('!game.secretCard');
run('start("ship");prepareMainBoss();game.boss.hp=1;pause();damageEnemy(game.boss,20,"rifle");resume()');yes('!game.secretCard');
run('start("ship");prepareMainBoss();game.p.hp=0;game.boss.hp=1;damageEnemy(game.boss,20,"rifle")');yes('!game.secretCard');
run('start("ship");killMainBoss();goDoor();labMissionStep(game,0)');yes('game.secretCard&&!game.secretBoss&&!shipWorld.labUnlocked');
run('game.deck=0;Object.assign(game.p,escapePoint("exit"));stepEscape(game,2.39)');yes('!game.resultRecord&&game.mission.holding==="exit"');
assert.equal(storage.has(LAB),false);
run('stepEscape(game,.01)');yes('game.resultRecord.won&&game.secretBank.saved&&game.secretBank.card&&!shipWorld.labUnlocked');
assert.deepEqual(JSON.parse(storage.get(LAB)),{unlocked:true,cleared:false});

// Capture the actual boss and vulnerability labels from the canvas renderer.
const labels=[];
Object.assign(run('ctx'),{
 save(){},restore(){},translate(){},beginPath(){},ellipse(...a){assert.ok(a.length>=7,"ellipse requires seven arguments")},fill(){},
 moveTo(){},lineTo(){},closePath(){},fillRect(){},fillText(text){labels.push(text)}
});
function drawBossLabels(){
 labels.length=0;
 run('drawSecretBoss(game)');
 return labels;
}

function checkDiscLock(){
 run(`
  start('ship');
  Object.assign(game,{spawn:20,speed:210,disc:1,fire:.4});
  Object.assign(game.p,{x:450,y:1110});
  labMissionStep(game,0);
  const oldArchon=game.secretBoss;
  oldArchon.hp=10;oldArchon.phase=2;oldArchon.nodes=[];oldArchon.nodeWindowUntil=game.t+9;
  step(.025);
 `);
 yes('game.discs.length===1&&game.discs[0].target===oldArchon&&shipWorld.lab.locked');
 // The old escape path is no longer available. A disc stays in the same fight.
 run('keys.add("KeyW");for(let i=0;i<6;i++)step(.025);keys.clear()');
 yes('game.secretBoss===oldArchon&&game.enemies.includes(oldArchon)&&game.p.y>=1107&&shipWorld.lab.locked');
 // Fresh run still invalidates stale projectile targets and preserves optionality.
 run('start("ship");goRoom();labMissionStep(game,0);const newArchon=game.secretBoss;step(.025)');
 yes('newArchon!==oldArchon&&newArchon.hp===1550&&game.enemies.includes(newArchon)');
 run('damageEnemy(oldArchon,19,"disc")');
 yes('oldArchon.hp===10&&!game.secretLabDefeated&&game.secretBoss===newArchon');
 run('oldArchon.hp=0');
 yes('defeatSecretBoss(game,oldArchon)===false&&!game.secretLabDefeated');
 assert.ok(drawBossLabels().includes('Нулевой Архонт'));
 run('damageEnemy(newArchon,50,"rifle")');
 yes('newArchon.hp===1546&&game.secretBoss===newArchon');
 run('start("ship");extract()');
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

// A real remote orbit and moving wave cannot bypass closed phase-II core or its
// node proximity rules. Crossing the lab boundary discards committed effects.
run(`start('ship');goRoom();labMissionStep(game,0);globalThis.gateBoss=game.secretBoss;
 gateBoss.phase=2;activateArchonNodes(game,gateBoss);game.blades=3;game.pulse=2;game.ready.blades=game.t+99;game.pulseCd=99;
 game.bladeFlight={x:gateBoss.x,y:gateBoss.y,at:game.t-.2,evo:false,power:25,blades:[{a:0},{a:1.57}],seen:new Map(),beat:-1};
 game.rings=[{x:gateBoss.x,y:gateBoss.y,tidal:true,life:1,rad:0,seen:new Set(),power:32}];
 globalThis.gateHP=gateBoss.hp;stepRangedBlades(game,.025);stepTidalWave(game,.025);rangedWeaponBoundary(game)`);
yes('gateBoss.hp===gateHP&&!secretCoreOpen(gateBoss,game.t)&&archonNodesLeft(gateBoss)===3');
run('goDoor();rangedWeaponBoundary(game)');yes('!game.bladeFlight&&!game.rings.some(q=>q.tidal)');
checkDiscLock();
checkSingularity();
checkCoreExposure();
console.log('secret-lab: disc chamber lock, stationary Archon, core display and damage verified');

run('start("ship","shotgun")');yes('game.secretLabUnlocked&&shipWorld.labUnlocked&&!game.secretCard&&!game.secretStarter&&game.rifle===1');
run('killMainBoss()');yes('!game.secretCard');run('start("ship")');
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
run('labMissionStep(game,1);goRoom();labMissionStep(game,0)');yes('game.secretBoss===prevBoss&&game.secretBoss.hp===prevHP&&shipWorld.lab.locked&&game.enemies.filter(e=>e.secretBoss).length===1');
run('globalThis.beforeKills=game.kills;globalThis.beforeXP=game.xp;globalThis.beforeDrops=game.pickups.length;game.secretBoss.hp=1;game.secretBoss.phase=2;game.secretBoss.nodes=[];game.secretBoss.nodeWindowUntil=game.t+9;damageEnemy(game.secretBoss,100,"rifle")');
yes('game.secretLabDefeated&&!game.secretBoss&&game.kills===beforeKills&&game.xp===beforeXP&&game.pickups.length===beforeDrops');
run('labMissionStep(game,5);game.p.hp=0;finish(false)');yes('!game.secretBoss&&!game.secretBank&&!game.resultRecord.won');
assert.deepEqual(JSON.parse(storage.get(LAB)),{unlocked:true,cleared:false});
run('start("ship");goRoom();labMissionStep(game,0);game.secretBoss.hp=1;game.secretBoss.phase=2;game.secretBoss.nodes=[];game.secretBoss.nodeWindowUntil=game.t+9;damageEnemy(game.secretBoss,100,"rifle");extract()');
yes('game.resultRecord.won&&game.secretBank.cleared&&game.secretBank.saved');
assert.deepEqual(JSON.parse(storage.get(LAB)),{unlocked:true,cleared:true});
run('menu()');assert.ok(els.get('panel').children.some(b=>b.textContent.includes('Абордаж')));
const ordinarySubmits=submits;
run('start("ship","shotgun");game.t=18;finish(false)');
yes('game.secretStarter&&!game.rifle&&game.shotgun===1&&game.resultRecord.won===false');
assert.equal(submits,ordinarySubmits);assert.equal(Number(storage.get(ALT)),18);
run('start("ship","shotgun");game.t=12;finish(false)');assert.equal(Number(storage.get(ALT)),18);assert.equal(submits,ordinarySubmits);
run('start("ship");extract()');yes('game.resultRecord.won&&!game.secretStarter&&!game.secretCard&&!game.secretLabDefeated&&game.rifle===1');assert.equal(submits,ordinarySubmits+1);assert.equal(Number(storage.get(ALT)),18);
storage.delete(LAB);run('start("ship");killMainBoss()');denyWrite=true;run('game.deck=0;Object.assign(game.p,escapePoint("exit"));stepEscape(game,2.4)');denyWrite=false;
yes('game.resultRecord.won&&!game.secretBank.saved&&!readLabProgress().unlocked');
console.log('secret-lab: defensive persistence, physical/nav gate, extraction-only card/archive, attacks/lock/pause, independent starter score, baseline evacuation verified');

 // The approved atlas must contain two registered square frames with transparent palette entries.
 const atlas=fs.readFileSync('web/secret-archon.png');
 assert.equal(atlas.readUInt32BE(16),448);assert.equal(atlas.readUInt32BE(20),224);
 assert.ok(atlas.includes(Buffer.from('tRNS'))||[4,6].includes(atlas[25]),'atlas has transparency');
 const cache=fs.readFileSync('web/sw.js','utf8');
 assert.match(cache,/secret-archon\.png\?v=190d124archon/);
 assert.match(fs.readFileSync('web/index.html','utf8'),/secret-lab\.js\?v=190d133archonpressure/);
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
function fight(style,radius,loadout=null){
 const g=startDuel(),boss=g.secretBoss,stick=run('joy');
 if(loadout)Object.assign(g,loadout);
 const patterns=new Set();
 const start=g.t;
 while(g.secretBoss&&g.p.hp>0&&g.t-start<120){
  const dx=g.p.x-boss.x,dy=g.p.y-boss.y,r=Math.hypot(dx,dy);
  const x=dx/r,y=dy/r,q=boss.cast;
  let radial=Math.max(-1,Math.min(1,((style==='react'&&boss.phase===2&&run('secretCoreOpen')(boss,g.t)?105:radius)-r)/20));
  let tangent=style==='stand'?0:1;
  if(q)patterns.add(boss.phase+'-'+q.kind);
  if((style==='react'||style==='dodge')&&q&&!q.fired){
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
  // In phase II explicitly select a live node by position, then seek its
  // turquoise contour between committed hazards. During exposure return to the core.
  if(style==='react'&&boss.phase===2&&boss.nodes&&!run('secretCoreOpen')(boss,g.t)&&(!q||q.fired||q.kind==='hunt')){
   const node=boss.nodes.filter(n=>n.hp>0).sort((a,b)=>Math.hypot(a.x-g.p.x,a.y-g.p.y)-Math.hypot(b.x-g.p.x,b.y-g.p.y))[0];
   if(node){const nx=node.x-g.p.x,ny=node.y-g.p.y,d=Math.hypot(nx,ny);
    if(d>75){stick.x=nx/d;stick.y=ny/d;}
    else{stick.x=-ny/d*.45;stick.y=nx/d*.45;}}
  }
  if((style==='react'||style==='dodge')&&q?.kind==='rake'&&q.left>0&&q.left<.075&&rayHit(q.origin,g.p,q.angle,q.width+18))dash();
  if(style==='react'&&q&&!q.fired){
   if(q.kind==='pressure'&&q.left>0&&q.left<.075&&Math.abs(r-q.radius)<=q.width+12)dash();
   if(q.kind==='spokes'&&q.left<.075&&q.left>-q.duration&&run('secretBossCastHit')(boss,q,g.p))dash();
   if(q.kind==='hunt'&&q.marks.some(m=>m.left>0&&m.left<.075&&Math.hypot(m.x-g.p.x,m.y-g.p.y)<m.r+10))dash();
  }
  tick(.025);
  assert.equal(run("blocked")(g.p.x,g.p.y,run("R")),false,"player cannot become stuck in geometry");
 }
 const elapsed=g.t-start;
 if(style==='react'){
  if(!loadout){assert.equal(patterns.size,8,'all four attacks in both phases');assert.ok(boss.nodeCycle>=2&&boss.nodeCycle<=3,'real QA build repeats 2-3 cycles');assert.ok(g.taken>=20,'tactical route still pays at least one full phase-II hit for missed dodges');}
  assert.ok(g.secretLabDefeated&&elapsed>=35&&elapsed<=115,'unexpected tactical TTK '+elapsed+' HP '+g.p.hp+' boss '+boss.hp+' nodes '+boss.nodes?.map(n=>n.hp));
  assert.ok(g.p.hp>0,'tactical route survives');
  assert.ok(boss.nodes.filter(n=>n.hp===0).length===3,'phase II requires a node');
  assert.ok(g.secretDeath&&boss.hp===0);
  for(let i=0;i<48;i++)tick(.025);
  assert.ok(!g.secretDeath&&!g.secretBoss);
 }else if(style==='dodge'){
  assert.ok(!g.secretLabDefeated,'dodge-only path bypassed tactical nodes');
 }else{
  assert.ok(g.p.hp===0&&boss.hp>0&&!g.secretLabDefeated,'passive strategy won');
 }
 console.log('Archon',style,radius,elapsed.toFixed(2)+'s',g.taken+' damage taken', 'cycles='+String(boss.nodeCycle??0));
 return [elapsed,g.taken,boss.nodeCycle];
}
fight('stand',235);
for(const radius of [110,180,235])fight('circle',radius);
for(const radius of [150,180,235])fight('dodge',radius);
const tacticalReplay=fight('react',150);
assert.deepEqual(fight('react',150),tacticalReplay,'fresh duel repeat is deterministic');
fight('react',180);
fight('react',180,{rifle:2,shotgun:1,coil:1,blades:1});
fight('react',180,{rifle:4,shotgun:3,coil:3,blades:3});
fight('react',150,{rifle:0,shotgun:4,coil:0,blades:4,pulse:2});
fight('react',180,{rifle:0,shotgun:3,coil:0,blades:3,flame:4});

// Phase II shortens only the gaps between fully telegraphed casts. A correct
// escape is still possible for each hazard, with the original geometry.
{
 const g=startDuel(),b=g.secretBoss,cast=run('secretBossCast'),hit=run('secretBossCastHit'),finishCast=run('finishArchonCast');
 const first=cast(b,g,'rake');assert.equal(first.total,1.1);assert.equal(first.damage,24);
 b.phase=2;run('activateArchonNodes(game,game.secretBoss)');
 const rake=cast(b,g,'rake',true),ring=cast(b,g,'pressure',true),sweep=cast(b,g,'spokes'),hunt=cast(b,g,'hunt');
 assert.deepEqual([rake.total,ring.total,sweep.total,hunt.total],[.94,.94,.94,.89]);
 assert.deepEqual([rake.damage,ring.damage,sweep.damage,hunt.damage],[27,23,25,20]);
 assert.equal(sweep.duration,1.42);assert.equal(hunt.count,4);assert.equal(hunt.interval,.54);
 assert.equal(hit(b,rake,{x:rake.origin.x-100*Math.cos(rake.angle),y:rake.origin.y-100*Math.sin(rake.angle)}),false);
 assert.equal(hit(b,ring,{x:b.x+ring.radius+ring.width+10,y:b.y}),false);
 assert.equal(hit(b,sweep,{x:b.x+200*Math.cos(sweep.angle+Math.PI/3),y:b.y+200*Math.sin(sweep.angle+Math.PI/3)}),false);
 Object.assign(g.p,{x:hunt.marks[0].x+100,y:hunt.marks[0].y});b.cast=hunt;run("stepArchonCast(game.secretBoss,game,.9)");assert.equal(g.taken,0,"move out of the committed hunt mark");
 finishCast(b,g,rake);assert.equal(b.cd,.45);
 for(const n of b.nodes)n.hp=0;
 b.nodeWindowUntil=g.t+6.5;finishCast(b,g,ring);assert.equal(b.cd,.65);
 b.phase=1;finishCast(b,g,{...rake,fast:false});assert.equal(b.cd,1.06);
}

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
 assert.ok(g.secretBoss===b&&!g.secretLabDefeated&&run('shipWorld.lab.locked'));
 run('goRoom();labMissionStep(game,0)');
 assert.equal(g.secretBoss,b);
 assert.equal(g.secretBoss.phase,2);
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
 Object.assign(run('ctx'),{drawImage(...args){draws.push(args.slice(1))},rotate(){},rect(){},strokeRect(){},arc(){},stroke(){},clip(){}});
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
 b.hp=1;b.phase=2;b.nodes=[];b.nodeWindowUntil=g.t+9;run('damageEnemy(game.secretBoss,50)');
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

 // Nodes are separate non-contact, non-score targets. Closed core cannot be
 // damaged by a direct, area or stale projectile; exposure is exact sim time.
 {
  const g=startDuel(),b=g.secretBoss;
  b.hp=b.max*.56;
  for(let i=0;i<8;i++)run('damageEnemy(game.secretBoss,1000,"abyss")');
  assert.equal(b.hp,Math.ceil(b.max*.55),'phase cannot be skipped by burst');
  tick(.025);assert.equal(b.phase,2);assert.equal(b.nodes.length,3);
  assert.ok(b.nodes.every(n=>n.hp===60&&n.archonNode&&!run('blocked')(n.x,n.y,23)));
  assert.equal(new Set(b.nodes.map(n=>Math.hypot(n.x-b.x,n.y-b.y))).size,3);
  run("drawSecretLabEffects(game);drawSecretBoss(game)");
  const target=run('canTargetEnemy'),damage=run('damageEnemy'),core=run('secretCoreOpen');
  const radii=b.nodes.map(n=>Math.hypot(n.x-b.x,n.y-b.y));
  assert.ok(Math.max(...radii)-Math.min(...radii)>2*run('ARCHON_NODE_REACH'),'no constant-radius route reaches all nodes');
  const camera=run('archonCamera');for(const [w,h] of [[390,530],[740,232],[568,160]])for(const x of [84,816])for(const y of [1098,1722]){
   const view=camera(b,{x,y},w,h,.64);
   for(const node of b.nodes){assert.ok((Math.abs(view.x-node.x)+43)*view.zoom<=w/2);assert.ok((Math.abs(view.y-node.y)+58)*view.zoom<=h/2+12)}
  }
  assert.equal(target(g,b),false);
  let before=b.hp;damage(b,1000,'pulse');assert.equal(b.hp,before);
  const n=b.nodes[0],other=b.nodes[1];
  Object.assign(g.p,{x:b.x,y:b.y-120});
  assert.equal(target(g,n),false,'outside node contour');
  damage(n,1000,'rifle');assert.equal(n.hp,60);
  Object.assign(g.p,{x:n.x+45,y:n.y});
  assert.equal(target(g,n),true);assert.equal(target(g,other),false);
  const kills=g.kills,xp=g.xp,drops=g.pickups.length;
  damage(n,1000,'abyss');assert.equal(n.hp,0);assert.equal(core(b,g.t),false);
  assert.deepEqual([g.kills,g.xp,g.pickups.length],[kills,xp,drops]);
  damage(b,100,'rifle');assert.equal(b.hp,before);
  Object.assign(g.p,{x:other.x-40,y:other.y});
  damage(other,1000,'pulse');assert.equal(other.hp,0);assert.equal(core(b,g.t),false);
  damage(b,100,'rifle');assert.equal(b.hp,before);
  const old=b.nodes,last=old[2];Object.assign(g.p,{x:last.x,y:last.y-55});
  damage(last,1000,'rifle');assert.equal(core(b,g.t),true);
  assert.equal(b.nodeWindowUntil,g.t+6.5);assert.equal(target(g,b),true);
  damage(b,100,'rifle');assert.ok(b.hp<before);
  run('pause()');const frozen=g.t;tick(99);assert.equal(g.t,frozen);assert.equal(core(b,g.t),true);run('resume()');
  g.discs.push({target:b},{target:last});
  Object.assign(g.p,{x:old[0].x,y:old[0].y});
  const hp=g.p.hp;g.t=b.nodeWindowUntil;assert.equal(core(b,g.t),false);
  run('labMissionStep(game,0)');
  assert.equal(b.nodeCycle,2);assert.equal(b.nodes.length,3);assert.ok(b.nodes.every(n=>n.hp===60&&!old.includes(n)));
  assert.equal(g.enemies.filter(n=>n.archonNode&&n.hp>0).length,3);assert.equal(g.p.hp,hp);
  assert.equal(g.discs.length,0);assert.equal(target(g,b),false);
  const next=b.nodes[0];damage(next,1000,'rifle');assert.equal(next.hp,60);
  g.t=b.nodeReadyAt;assert.equal(target(g,next),true);damage(next,1000,'rifle');
  assert.equal(core(b,g.t),false);assert.equal(next.hp,0);
  assert.deepEqual([g.kills,g.xp,g.pickups.length],[kills,xp,drops]);
  run('goDoor();labMissionStep(game,0)');assert.ok(g.secretBoss===b&&run('shipWorld.lab.locked'));
  run('goRoom();labMissionStep(game,0)');assert.ok(g.secretBoss===b&&g.secretBoss.phase===2);
  damage(n,1000,'rifle');assert.equal(n.hp,0,'stale target does not reappear');
 }
 // Each of the eight standard weapon paths reaches a node through the actual
 // production step. Mutant lash is separately exercised through mindStep.
 for(const weapon of run('Object.keys(gear)')){
  const g=startDuel(),b=g.secretBoss;
  b.phase=2;b.cd=999;run('activateArchonNodes(game,game.secretBoss)');
  const n=b.nodes[0],dx=b.x-n.x,dy=b.y-n.y,len=Math.hypot(dx,dy);
  Object.assign(g.p,{x:n.x+dx/len*80,y:n.y+dy/len*80});
  for(const id of run('Object.keys(gear)'))g[id]=id===weapon?2:0;
  for(let i=0;i<100;i++)tick(.025);
  assert.ok(n.hp<60,weapon+' reaches node');
  assert.deepEqual([n.x,n.y],[b.x-300,b.y-200],weapon+' cannot move node');
  assert.equal(g.kills,0);assert.ok(b.hp===1550||n.hp===0,weapon);
 }
 {
  const g=startDuel(),b=g.secretBoss;
  b.phase=2;b.cd=999;run('activateArchonNodes(game,game.secretBoss)');
  const n=b.nodes[0];Object.assign(g.p,{x:n.x+65,y:n.y+25});
  for(const id of run('Object.keys(gear)'))g[id]=0;
  g.accepted=true;g.sanity=5;g.lashAt=g.t;tick(.025);
  assert.ok(n.hp<60,'mutant lash reaches node');
 }
 console.log('Archon nodes: phase gate, all weapon paths, proximity, window, pause, locked retreat and no score verified');
