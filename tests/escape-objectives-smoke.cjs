'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({children:[],textContent:'',value:'QA',style:{setProperty(){}},classList:{add(){},remove(){}},
 setAttribute(){},append(...nodes){this.children.push(...nodes)},insertAdjacentHTML(){},listeners:{},
 addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},
 setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},
 clientWidth:900,clientHeight:700});
for(const dir of ['web','docs']){
 const els=new Map(),storage=new Map(),env={performance:{now:()=>0},console,Math,Set,Map,navigator:{maxTouchPoints:0},
  matchMedia:()=>({matches:false}),localStorage:{getItem(k){return storage.get(k)??null},setItem(k,v){storage.set(k,String(v))}},
  document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},
  addEventListener(){},requestAnimationFrame(){}};
 env.window=env;vm.createContext(env);
 const run=s=>vm.runInContext(s,env);
 for(const f of ['audio','ink','ship-world'])run(fs.readFileSync(dir+'/'+f+'.js','utf8'));
 run('const ranking={nick:"QA",playerId:"test",save:()=>true,score:()=>0,submit:async()=>({best:{score:0}})};');
 run(fs.readFileSync(dir+'/game.js','utf8'));
 const panel=els.get('panel');
 assert.ok(panel.children.some(b=>b.textContent==='Начать забег'));
 assert.ok(!panel.children.some(b=>/экспедиц|ящик/i.test(b.textContent)));
 const click=label=>panel.children.findLast(b=>b.textContent===label).listeners.click();
 click('Начать забег');assert.equal(run("mode==='briefing'&&game===null"),true);
 assert.match(panel.innerHTML,/WASD.*Стрельба автоматическая/);assert.equal(storage.get('eh-briefing-confirmed-v1'),undefined);
 run('step(60)');assert.equal(run("mode==='briefing'&&game===null"),true);
 click('Назад');assert.equal(run("mode==='menu'&&game===null"),true);assert.equal(storage.get('eh-briefing-confirmed-v1'),undefined);
 env.navigator.maxTouchPoints=2;click('Начать забег');assert.match(panel.innerHTML,/Второй палец.*Стрельба автоматическая/);
 click('Назад');run('settings.dashMode="fixed"');click('Начать забег');assert.match(panel.innerHTML,/Кнопка «Рывок»/);
 click('Назад');run('settings.dashMode="dynamic"');env.navigator.maxTouchPoints=0;click('Начать забег');
 click('Понятно, начать');assert.equal(storage.get('eh-briefing-confirmed-v1'),'1');
 assert.equal(run("game.seamless&&escapePhase(game)==='systems'&&game.t===0&&game.enemies.length===0"),true);
 assert.match(els.get('missionStatus').textContent,/Реактор ↑ реле 0\/3 · Медблок ← капсулы 0\/2 · Грузовой → ячейка/);
 assert.match(els.get('missionHint').textContent,/подходите к меткам/);
 run('menu()');click('Начать забег');assert.equal(run("mode==='playing'&&game.t===0"),true);
 assert.equal(run('Object.keys(escapeSites).every(key=>{const p=escapePoint(key);return !blocked(p.x,p.y,R)&&shipWorld.zone(p.x,p.y)===p.deck&&nearestCell(p,R,navField(game.p).d)>=0})'),true);
 // Scripted positions and quiet conditions isolate mission state machines from random combat.
 run(`function quiet(){Object.assign(game,{spawn:Infinity,nextAnomaly:Infinity,ghostAt:Infinity,nextPool:Infinity,
  miniSeen:{warden:true,choir:true},firstCharger:true,firstSpitter:true,introduced:{leech:true,shellback:true,whisperer:true,carrier:true}});
  for(const id of [1,2,3])deckState(game,id).disabledUntil=Infinity;game.encounters.next=3}
  function go(id){Object.assign(game.p,escapePoint(id));shipStep(game,0)}
  function interact(id){go(id);game.moving=true;stepEscape(game,.025)}
  function hold(seconds){while(seconds>1e-8){if(mode==="upgrade"){resume();continue}if(mode!=="playing")return;const dt=Math.min(.025,seconds);step(dt);seconds-=dt}if(mode==="upgrade")resume()}
  function killWave(){for(const e of game.enemies.filter(e=>e.missionPod&&e.hp>0)){damageEnemy(e,99999,"rifle");damageEnemy(e,99999,"rifle")}}`);
 run('quiet();interact("exit");interact("boss");game.t=300;step(.025)');
 assert.equal(run("mode==='playing'&&game.t>300&&!game.boss&&!game.resultRecord"),true);
 // Relays in arbitrary order; duplicate contact and paused time cannot advance the task.
 run('interact("relay2");interact("relay2");interact("relay1")');
 assert.match(run('escapeHint(game)'),/Реле подключено · 2\/3/);assert.doesNotMatch(run('escapeHud(game)'),/[↑←]/);
 assert.equal(run('Object.keys(game.mission.relays).length===2&&game.mission.reactorAt===null&&game.xp===0'),true);
 run('interact("relay3");globalThis.readyTime=game.mission.reactorAt;interact("relay3")');
 assert.equal(run('Math.abs(readyTime-game.t-22)<.001&&game.mission.reactorAt===readyTime&&!game.mission.reactorRewarded'),true);
 run('pause();globalThis.pausedAt=game.t;step(99);stepEscape(game,99)');
 assert.equal(run('game.t===pausedAt&&!game.mission.reactorRewarded'),true);run('resume()');
 // Cargo socket is inaccessible until pickup; pickup and delivery occur while moving without a hold.
 run('interact("socket")');assert.equal(run('game.mission.cargo'),false);
 run('interact("cargo");interact("cargo");interact("relay1")');
 assert.equal(run('game.mission.carryingCell&&!game.mission.cargo&&game.xp===0'),true);
 assert.match(run('escapeHud(game)'),/Ячейка → шлюз/);assert.match(run('escapeHint(game)'),/Ячейка взята/);
 run('interact("socket");interact("socket");interact("cargo")');
 assert.equal(run('game.mission.cargo&&!game.mission.carryingCell&&game.xp===25'),true);
 // Med: locked data, finite queue while shared cap is full, leaving/reapproaching.
 run('interact("med");for(let i=0;i<spawnLimit(game);i++)enemy("grunt");interact("pod1");interact("pod1");interact("pod2");');
 assert.equal(run('!game.mission.med&&Object.keys(game.mission.pods).length===2&&game.mission.podQueue.length===3&&game.enemies.filter(e=>e.hp>0).length===spawnLimit(game)'),true);
 run('interact("socket");stepEscape(game,.025)');assert.equal(run('game.mission.podQueue.length'),3);
 run('game.enemies=[];interact("med");stepEscape(game,.025);stepEscape(game,.025);');
 assert.equal(run('game.mission.podQueue.length===0&&game.enemies.filter(e=>e.missionPod).length===3&&!game.mission.med'),true);
 assert.equal(run('game.enemies.filter(e=>e.missionPod).every(e=>shipWorld.zone(e.x,e.y)===1&&!blocked(e.x,e.y,e.r))'),true);
 run('while(game.enemies.filter(e=>e.hp>0).length<spawnLimit(game))enemy("grunt");game.miniSeen.warden=false;spawnWave(game,0)');
 assert.equal(run('game.enemies.filter(e=>e.missionPod&&e.hp>0).length===3&&game.enemies.filter(e=>e.kind==="warden").length===1&&game.enemies.filter(e=>!e.elder&&e.hp>0).length<=spawnLimit(game)'),true);
 run('killWave();interact("med");interact("med");interact("pod1")');
 assert.equal(run('game.mission.podDefeated===3&&game.mission.med&&game.kills===3&&game.xp===50&&game.pickups.length===0'),true);
 run('game.enemies=[];interact("boss")');
 assert.equal(run('Boolean(game.boss)'),false);
 run('game.t=readyTime-.02;step(.025)');
 assert.equal(run('game.mission.reactorRewarded&&game.boss.max===2300'),true);
 run('globalThis.afterXP=game.xp;globalThis.afterLevel=game.level;stepEscape(game,2);');
 assert.equal(run('game.xp===afterXP&&game.level===afterLevel'),true);
 if(run('mode')==='upgrade')run('resume()');
 run('go("exit");hold(3)');assert.equal(run('mode'),'playing');
 run('game.boss.hp=1;damageEnemy(game.boss,20,"rifle");step(.025)');
 assert.equal(run("escapePhase(game)==='extract'&&mode==='playing'&&!game.resultRecord"),true);
 if(dir==='web'){
  assert.equal(run('game.secretCard&&!shipWorld.labUnlocked'),true);
  assert.equal(storage.has(run('LAB_SAVE')),false);
  assert.match(els.get('missionStatus').textContent,/пропуск V-07/);
 }
 run('hold(1.1);game.p.y-=100;step(.025);go("exit");hold(1.1)');
 assert.equal(run("mode==='playing'&&game.mission.hold<1.2"),true);
 run('hold(1.3)');assert.equal(run('mode'),'result');
 assert.equal(run('game.resultRecord.won&&game.resultRecord.seconds>300&&ranking.result===game.resultRecord'),true);
 if(dir==='web'){
  assert.equal(run('game.secretBank.saved&&game.secretBank.card&&!shipWorld.labUnlocked'),true);
  assert.deepEqual(JSON.parse(storage.get(run('LAB_SAVE'))),{unlocked:true,cleared:false});
  assert.match(panel.children.map(x=>x.textContent).join(' '),/Лаборатория V-07 откроется в следующем забеге/);
 }
 const old=run('game.resultRecord.seconds');run('finish(false)');
 assert.equal(run('game.resultRecord.won&&ranking.result.seconds==='+old),true);
 panel.children.findLast(b=>b.textContent==='Повторить забег').listeners.click();
 assert.equal(run('game.seamless&&game.t===0&&!game.boss&&Object.keys(game.mission.relays).length===0&&Object.keys(game.mission.pods).length===0&&game.mission.podQueue.length===0&&!game.mission.carryingCell&&!game.mission.med&&!game.mission.cargo'),true);
 if(dir==='web')assert.equal(run('shipWorld.labUnlocked&&game.secretLabUnlocked&&!game.secretCard'),true);
 assert.doesNotMatch(run('escapeHint(game)'),/WASD/);assert.match(run('escapeHint(game)'),/подходите к меткам/);
 // Alternate order: cell, pods, then reactor; death while carrying cannot complete cargo.
 run('quiet();interact("cargo");game.p.hp=0;step(.025)');
 assert.equal(run("mode==='result'&&!game.resultRecord.won&&!game.mission.cargo"),true);
 run('start("ship");quiet();interact("cargo");interact("pod2");interact("pod1");interact("socket");interact("relay3");interact("relay1");interact("relay2");');
 assert.equal(run('game.mission.cargo&&game.mission.reactorAt!==null&&!game.mission.med'),true);
 run('interact("med");stepEscape(game,.025);stepEscape(game,.025);stepEscape(game,.025);killWave();interact("med");globalThis.doneAt=game.mission.reactorAt;game.t=doneAt+.01;stepEscape(game,.025);');
 assert.equal(run("escapePhase(game)==='charging'&&!game.boss&&game.mission.reactorRewarded&&game.xp===75"),true);
 run('game.t=179.98;go("boss");step(.025)');assert.equal(run("escapePhase(game)==='boss'"),true);
 if(run('mode')==='upgrade')run('resume()');
 run('game.boss.hp=0;go("exit");hold(2.375);game.p.hp=0;step(.025)');
 assert.equal(run("mode==='result'&&!game.resultRecord.won&&!game.mission.escaped"),true);
 console.log(dir+': relay order/timer, bounded pod queue/combat, data gate, carried cell, death/pause/reset, 3:00 boss and exit verified');
}
