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

run(fs.readFileSync('web/infected-ecosystem.js','utf8'));
const setup=()=>run(`start('ship');game.t=250;game.p.x=768;game.p.y=570;game.spawn=Infinity;game.nextAnomaly=Infinity;game.rifle=0;globalThis.oldClear=clearPath;globalThis.oldBlocked=ordinaryBlocked;clearPath=()=>true;ordinaryBlocked=()=>false;game.enemies=[];game.pickups=[];game.ecoCorpses=[];`);
setup();
run('game.t=174');assert.equal(run('ecoSpawnKind(game)'),null);run('game.t=175');assert.equal(run('ecoSpawnKind(game)'),'surgeon');
run('globalThis.doc=enemy("surgeon",{x:875,y:570})');assert.equal(run('ecoSpawnKind(game)'),null);run('game.t=250;doc.hp=0');assert.equal(run('ecoSpawnKind(game)'),'shepherd');
setup();run('globalThis.doc=enemy("surgeon",{x:865,y:570});globalThis.c=enemy("grunt",{x:895,y:570});game.t=252;damageEnemy(c,999);');assert.equal(run('game.ecoCorpses.length'),1);assert.equal(run('game.pickups.length'),1);
run('ecoStep(doc,game,.05)');assert.ok(run('!!doc.ecoCast'));run('damageEnemy(doc,20,"rifle")');assert.equal(run('!!doc.ecoCast'),false);assert.equal(run('game.ecoCorpses.length'),1);
run('game.t=254;doc.recoilUntil=0;doc.stunUntil=0;ecoStep(doc,game,.05);game.t=doc.ecoCast.until-.01;ecoStep(doc,game,.05)');assert.equal(run('game.ecoRaisedQueue?.length??0'),0);
run('game.t+=.02;ecoStep(doc,game,.05);ecoAfterEnemies(game)');assert.equal(run('game.enemies.filter(e=>e.hp>0&&e.ecoRaised).length'),1);assert.equal(run('game.ecoCorpses.length'),0);
run('globalThis.raised=game.enemies.find(e=>e.ecoRaised);globalThis.killsBefore=game.kills;damageEnemy(raised,999)');assert.equal(run('game.pickups.length'),1);assert.equal(run('game.kills'),run('killsBefore'));assert.equal(run('game.ecoCorpses.length'),0);
setup();run('globalThis.past=enemy("shepherd",{x:855,y:570});globalThis.ally=enemy("grunt",{x:905,y:570});globalThis.ally2=enemy("fast",{x:905,y:610});globalThis.pod=enemy("grunt",{x:875,y:610},true);pod.missionPod=true;game.t=252;ecoStep(past,game,.01)');assert.equal(run('past.ecoCast.targets.length'),2);assert.equal(run('past.ecoCast.targets.includes(pod)'),false);assert.equal(run('ecoRedirect(game,ally,30)'),null);
run('game.t=past.ecoCast.until;ecoStep(past,game,.01);globalThis.ah=ally.hp;globalThis.ph=past.hp;globalThis.dealt=game.dealt;globalThis.damage=30;game.damageMult=1;damageEnemy(ally,damage)');assert.equal(run('ah-ally.hp'),21);assert.equal(run('ph-past.hp'),9);assert.equal(run('game.dealt-dealt'),30);
run('ally.x=1300');assert.equal(run('ecoRedirect(game,ally,30)'),null);run('ally.x=905;clearPath=()=>false');assert.equal(run('ecoRedirect(game,ally,30)'),null);
run('clearPath=()=>true;damageEnemy(past,999);');assert.equal(run('ecoRedirect(game,ally,30)'),null);
setup();run('globalThis.doc=enemy("surgeon",{x:865,y:570});globalThis.c=enemy("grunt",{x:895,y:570});damageEnemy(c,999);game.t=252;ecoStep(doc,game,.01);game.boss={hp:1};ecoBoundary(game)');assert.equal(run('game.enemies.some(e=>ecoKind(e))'),false);assert.equal(run('game.ecoCorpses.length'),0);assert.equal(run('ecoSpawnKind(game)'),null);
setup();run('enemy("surgeon",{x:820,y:570});globalThis.raised=enemy("grunt",{x:830,y:590});raised.ecoRaised=true;enemy("fast",{x:850,y:570});awaken(game)');assert.equal(run('game.enemies.some(e=>ecoKind(e)||e.ecoRaised)'),false);assert.equal(run('game.enemies.some(e=>e.kind==="fast")'),true);
// Bounded spawn composition and low early-run stats unchanged; no support in a jammer or mini encounter.
setup();run('game.t=180;game.firstCharger=game.firstSpitter=true;game.introduced={leech:true,shellback:true,whisperer:true,carrier:true};game.miniSeen={warden:true,choir:true};game.spawn=0;spawnWave(game,.01)');assert.equal(run('game.enemies[0].kind'),'surgeon');assert.equal(run('game.enemies.length'),1);
setup();run('globalThis.j=enemy("jammer",{x:850,y:570})');assert.equal(run('ecoSpawnKind(game)'),null);run('j.hp=0;globalThis.m=enemy("warden",{x:850,y:570})');assert.equal(run('ecoSpawnKind(game)'),null);
const sw=fs.readFileSync('web/sw.js','utf8'),html=fs.readFileSync('web/index.html','utf8');for(const n of ['infected-ecosystem.js','ecosystem-enemies.png','ecosystem-effects.png'])assert.ok(sw.includes(n+'?v=024ecosystem'));assert.ok(html.includes('infected-ecosystem.js?v=024ecosystem'));
for(const [n,w,h] of [['ecosystem-enemies.png',640,640],['ecosystem-effects.png',768,384]]){const f=fs.readFileSync('web/'+n);assert.equal(f.readUInt32BE(16),w);assert.equal(f.readUInt32BE(20),h);assert.equal(f[25],6)}
console.log('Infected ecology: timed bounded introductions, interrupted surgery, exact non-farming resurrection, committed visible two-link split, no recursion, LOS and range break, mission and elder protection, generated assets/cache passed');
