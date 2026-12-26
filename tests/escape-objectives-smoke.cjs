'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({children:[],textContent:'',value:'QA',style:{setProperty(){}},classList:{add(){},remove(){}},
 setAttribute(){},append(...nodes){this.children.push(...nodes)},insertAdjacentHTML(){},listeners:{},
 addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},
 setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},
 clientWidth:900,clientHeight:700});
for(const dir of ['web','docs']){
 const els=new Map(),env={performance:{now:()=>0},console,Math,Set,Map,navigator:{maxTouchPoints:0},
  matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},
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
 assert.match(panel.innerHTML,/эвакуационного шлюза/);
 panel.children.find(b=>b.textContent==='Начать забег').listeners.click();
 assert.equal(run("game.seamless&&escapePhase(game)==='systems'"),true);
 assert.match(els.get('missionStatus').textContent,/Реактор ○ · Медблок ○ · Грузовой ○/);
 assert.equal(run('Object.keys(escapeSites).every(key=>{const p=escapePoint(key);return !blocked(p.x,p.y,R)&&shipWorld.zone(p.x,p.y)===p.deck&&nearestCell(p,R,navField(game.p).d)>=0})'),true);
 // Isolate progression from random enemy/hazard damage; map movement is covered by seamless-ship-smoke.
 run(`function quiet(){Object.assign(game,{spawn:Infinity,nextAnomaly:Infinity,ghostAt:Infinity,nextPool:Infinity,
  miniSeen:{warden:true,choir:true},firstCharger:true,firstSpitter:true,introduced:{leech:true,shellback:true,whisperer:true,carrier:true}});
  for(const id of [1,2,3])deckState(game,id).disabledUntil=Infinity;game.encounters.next=3}
  function go(id){Object.assign(game.p,escapePoint(id));shipStep(game,0)}
  function hold(seconds){while(seconds>1e-8){if(mode==="upgrade"){resume();continue}if(mode!=="playing")return;const dt=Math.min(.025,seconds);step(dt);seconds-=dt}if(mode==="upgrade")resume()}`);
 run('quiet();go("exit");hold(3);game.t=300;step(.025);');
 assert.equal(run("mode==='playing'&&game.t>300&&!game.boss&&!game.resultRecord"),true);
 run('go("boss");hold(2)');
 assert.equal(run('Boolean(game.boss)'),false);
 run('go("cargo");hold(.6);game.p.x+=100;step(.025);go("cargo");hold(.6)');
 assert.equal(run('game.mission.cargo'),false);
 run('hold(.6)');
 assert.equal(run('game.mission.cargo'),true);
 assert.equal(run('game.level===2&&game.xp===5'),true,'cargo grants exactly 25 XP, not the optional reward');
 run('hold(2)');assert.equal(run('game.level===2&&game.xp===5'),true,'cargo does not grant again');
 run('go("med");hold(1.2);go("reactor");hold(1.2);globalThis.readyTime=game.mission.reactorAt;hold(2)');
 assert.equal(run('game.mission.med&&game.mission.reactorAt===readyTime&&!game.mission.reactorRewarded&&game.level===2&&game.xp===30'),true);
 run('pause();globalThis.pausedAt=game.t;step(99)');
 assert.equal(run('game.t===pausedAt&&escapePhase(game)==="systems"'),true);
 run('resume();go("boss");hold(1)');
 assert.equal(run('Boolean(game.boss)'),false);
 run('game.t=readyTime-.02;hold(.025)');
 assert.equal(run('game.mission.reactorRewarded&&game.level===3&&game.xp===20'),true,'reactor grants 25 only when ready');
 run('hold(.5)');assert.equal(run('game.level===3&&game.xp===20'),true,'reactor reward is one-time');
 assert.equal(run('game.boss.max'),2300);assert.ok(run('game.boss.hp>0'));
 run('go("exit");hold(3)');
 assert.equal(run('mode'), 'playing');
 assert.match(els.get('missionStatus').textContent,/Иш-Ваал/);
 run('game.boss.hp=1;damageEnemy(game.boss,20,"rifle");step(.025)');
 assert.equal(run("escapePhase(game)==='extract'&&mode==='playing'&&!game.resultRecord"),true);
 run('hold(1.1);game.p.y-=100;step(.025);go("exit");hold(1.1)');
 assert.equal(run("mode==='playing'&&game.mission.hold<1.2"),true);
 run('hold(1.3)');
 assert.equal(run('mode'), 'result');
 assert.equal(run('game.resultRecord.won&&game.resultRecord.seconds>300&&ranking.result===game.resultRecord'),true);
 const old=run('game.resultRecord.seconds');
 run('finish(false)');
 assert.equal(run('game.resultRecord.won&&ranking.result.seconds==='+old),true,'result immutable');
 panel.children.findLast(b=>b.textContent==='Повторить забег').listeners.click();
 assert.equal(run("game.seamless&&game.t===0&&!game.boss&&game.mission.reactorAt===null&&!game.mission.reactorRewarded&&!game.mission.med&&!game.mission.cargo&&!game.mission.escaped"),true);
 run('quiet();go("reactor");hold(1.2);go("med");hold(1.2);go("cargo");hold(1.2);go("boss");hold(22)');
 assert.equal(run("escapePhase(game)==='charging'&&!game.boss"),true,'independent tasks remain complete in parallel');
 run('game.t=179.98;step(.025)');
 assert.equal(run("escapePhase(game)==='boss'"),true);
 run('game.boss.hp=0;go("exit");hold(2.375);game.p.hp=0;step(.025)');
 assert.equal(run("mode==='result'&&!game.resultRecord.won&&!game.mission.escaped"),true,'death takes priority over extraction');
 console.log(dir+': single entry; reachable objectives, parallel startup, pause, 3:00 minimum and one-time mission XP, longer run, boss, exit, death and reset passed');
}
