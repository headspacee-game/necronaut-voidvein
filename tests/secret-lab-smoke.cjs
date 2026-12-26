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
 yes('newArchon.hp===1511&&game.secretBoss===newArchon');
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
 run('start("ship");goRoom();game.spawn=20;game.fire=10;labMissionStep(game,0);game.secretBoss.cd=0;step(.025)');
 function checkHit(open){
  assert.equal(drawBossLabels().includes('ЯДРО ОТКРЫТО'),open);
  const before=run('game.secretBoss.hp');
  run('damageEnemy(game.secretBoss,50,"rifle")');
  assert.equal(before-run('game.secretBoss.hp'),open?66:39);
 }
 checkHit(false);
 run('for(let i=0;i<45;i++)step(.025)');
 yes('game.secretBoss.cast.fired');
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
run('labMissionStep(game,.3);game.p.hit=0;labMissionStep(game,1.56)');yes('game.secretBoss.cast.kind==="pressure"');
run('game.p.y+=120;labMissionStep(game,1.26)');yes('game.p.hp===76');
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
 assert.match(fs.readFileSync('web/index.html','utf8'),/secret-lab\.js\?v=190d124archon/);
 // Exact vulnerability state selects the image frame; missing/incorrect image remains safe.
 run('secretBossAtlas=null');yes('!drawSecretBossAtlas({recoverUntil:1},0)');
 run('secretBossAtlas={complete:false,naturalWidth:448,naturalHeight:224}');yes('!drawSecretBossAtlas({recoverUntil:1},0)');
 run('secretBossAtlas={complete:true,naturalWidth:400,naturalHeight:224}');yes('!drawSecretBossAtlas({recoverUntil:1},0)');
 run('secretBossAtlas={complete:true,naturalWidth:448,naturalHeight:224};ctx.drawImage=(...args)=>{globalThis.archonDraw=args};ctx.imageSmoothingEnabled=true');
 yes('drawSecretBossAtlas({recoverUntil:1},1)&&archonDraw[1]===0&&archonDraw[3]===224&&archonDraw[5]===-104&&archonDraw[7]===208&&!ctx.imageSmoothingEnabled');
 yes('drawSecretBossAtlas({recoverUntil:1.01},1)&&archonDraw[1]===224&&archonDraw[3]===224&&archonDraw[5]===-104&&archonDraw[7]===208');
 console.log('secret-lab art: atlas registration, transparency, cached asset, real vulnerability frame, nearest-neighbor and fallback verified');
