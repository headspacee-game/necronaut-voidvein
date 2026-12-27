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

const yes=s=>assert.equal(run(s),true,s);
run('globalThis.prep=()=>{start("ship");Object.assign(game,{t:595,spawn:Infinity,nextAnomaly:Infinity,nextPool:Infinity,ghostAt:Infinity,visionCd:Infinity,rifle:0,miniSeen:{warden:true,choir:true},firstCharger:true,firstSpitter:true,introduced:{leech:true,shellback:true,whisperer:true,carrier:true},xpNeed:1e6});game.encounters.next=3;Object.assign(game.p,{x:768,y:535,hp:100});};prep()');
yes('lateTwinNotice(game).includes("5")&&!game.lateTwinDone');run('stepLateTwins(game)');yes('game.lateTwinWarned&&liveElders(game).length===0');
run('game.t=599;stepLateTwins(game);pause();step(2)');yes('game.t===599&&!game.lateTwinDone');run('resume();game.t=600;stepLateTwins(game)');yes('game.lateTwinDone&&liveElders(game).length===2&&!game.boss&&escapePhase(game)==="systems"');
yes('liveElders(game).every(e=>e.hp===2760&&e.max===2760&&e.damage===26&&e.lateElder&&!ordinaryBlocked(e.x,e.y,e.r)&&dist(game.p,e)>=150&&nearestCell(e,e.r,navField(game.p).d)>=0)');
yes('dist(...liveElders(game))>=LATE_TWIN.minSeparation');yes('twinElderStatus(game).includes("2/2")');
run('globalThis.a=liveElders(game)[0];globalThis.b=liveElders(game)[1];damageEnemy(a,20,"rifle");game.t=601;stepLateTwins(game);game.t=1200;stepLateTwins(game)');yes('a.hp===2740&&b.hp===2760&&liveElders(game).length===2&&a.marks!==b.marks&&a.lanes!==b.lanes');
// Independent phases and warning start gate, no simultaneous damage geometry.
run('game.t=601;a.cd=b.cd=0;globalThis.casts=[];for(let i=0;i<600;i++){game.t+=.025;for(const e of [a,b]){let old=e.turn;elderStep(e,game,.025);if(e.turn>old)casts.push([game.t,e.twinSlot]);}if(a.marks.length||a.lanes.length||a.volley)if(b.marks.length||b.lanes.length||b.volley)throw Error("overlapping warnings");}');
yes('casts.some(x=>x[1]===1)&&casts.some(x=>x[1]===2)&&casts.every((q,i)=>!i||q[0]-casts[i-1][0]>=LATE_TWIN.castGap-1e-8)');
run('a.hp=1500;a.cd=0;b.hp=2100;game.t+=3;elderStep(a,game,.025)');yes('a.phase===2&&b.phase===1');
// Both elders can land actual separate damage, preserving the global hurt guard.
run('game.p.hp=100;game.sanity=100;game.p.hit=0;game.t+=2;a.marks=[{x:game.p.x,y:game.p.y,r:83,left:.01}];a.lanes=[];a.volley=null;b.marks=[];b.lanes=[];b.volley=null;resolveBossCast(a,game,.025)');yes('game.p.hp===70&&game.p.hit>0');
run('game.t+=1.2;game.p.hit=0;b.marks=[{x:game.p.x,y:game.p.y,r:83,left:.01}];resolveBossCast(b,game,.025)');yes('game.p.hp===40&&a.hp===1500&&b.hp===2100');
// Optional death cannot unlock mission, spawn card or award duplicate boss pickup.
run('game.p.hp=100;game.p.hit=0;a.hp=1;globalThis.before=game.pickups.length;damageEnemy(a,25,"rifle")');yes('a.hp===0&&liveElders(game).length===1&&!game.secretCard&&!game.boss&&game.pickups.length===before&&escapePhase(game)==="systems"');
run('game.mission.reactorAt=0;game.mission.reactorRewarded=true;game.mission.med=true;game.mission.cargo=true;Object.assign(game.p,escapePoint("boss"));game.deck=0;globalThis.keep=b.hp;stepEscape(game,.025)');yes('game.boss===b&&!b.lateElder&&b.hp===keep&&b.max===2760&&escapePhase(game)==="boss"&&liveElders(game).length===1');
run('b.hp=1;damageEnemy(b,25,"rifle")');yes('game.secretCard&&escapePhase(game)==="extract"&&game.pickups.length===before+1');
// A living primary retains exactly its HP and phase; after death the already open exit remains open.
run('prep();awaken(game);globalThis.main=game.boss;main.hp=777;main.phase=3;game.t=600;stepLateTwins(game)');yes('game.boss===main&&main.hp===777&&main.max===2300&&main.phase===3&&liveElders(game).length===2&&liveElders(game).find(e=>e!==main).hp===2760');
run('main.hp=1;damageEnemy(main,25,"rifle");globalThis.extra=liveElders(game)[0]');yes('extra.lateElder&&escapePhase(game)==="extract"&&game.secretCard');
run('Object.assign(game.p,escapePoint("exit"));game.deck=0;for(let i=0;i<100&&mode==="playing";i++)stepEscape(game,.025)');yes('game.mission.escaped&&game.resultRecord.won&&extra.hp>0');
// Dead primary stays dead; two extras are optional, no resurrection / extra prize.
run('prep();awaken(game);globalThis.dead=game.boss;dead.hp=1;damageEnemy(dead,25,"rifle");game.t=600;stepLateTwins(game)');yes('game.boss===dead&&dead.hp===0&&dead.max===2300&&liveElders(game).length===2&&liveElders(game).every(e=>e.hp===2760&&e.max===2760&&e.damage===26)&&escapePhase(game)==="extract"');
// If both early optional bosses died, still require normal objective breach.
run('prep();game.t=600;stepLateTwins(game);for(const e of liveElders(game)){e.hp=1;damageEnemy(e,25,"rifle")}');yes('!game.boss&&!game.secretCard&&escapePhase(game)==="systems"');
run('game.mission.med=game.mission.cargo=true;game.mission.reactorAt=0;Object.assign(game.p,escapePoint("boss"));game.deck=0;stepEscape(game,.025)');yes('game.boss?.hp===2300&&liveElders(game).length===1&&escapePhase(game)==="boss"');
// New run, lab-protected clock crossing, QA mode, and actual defer on exit.
run('localStorage.setItem(LAB_SAVE,JSON.stringify({unlocked:true,cleared:false}));prep();Object.assign(game.p,{x:450,y:1190});game.t=601;stepLateTwins(game)');yes('labProtected(game)&&!game.lateTwinDone&&liveElders(game).length===0&&lateTwinNotice(game).includes("V-07")');
run('Object.assign(game.p,{x:768,y:535});game.t=602;stepLateTwins(game)');yes('game.lateTwinDone&&liveElders(game).length===2&&liveElders(game).every(e=>!labOverlap(e.x,e.y,e.r))');
run('prep();game.qaAttempt=true;game.t=900;stepLateTwins(game)');yes('!game.lateTwinDone&&liveElders(game).length===0');run('prep();game.t=900;game.labAttack=true;stepLateTwins(game)');yes('!game.lateTwinDone');
run('prep();game.t=600;stepLateTwins(game);start("ship")');yes('game.t===0&&!game.lateTwinDone&&!game.lateTwinWarned&&liveElders(game).length===0');
run('prep();globalThis.samples=[];for(let i=0;i<N;i+=89){const q=center(i);if(passable[i]&&!blocked(q.x,q.y,R)&&!labOverlap(q.x,q.y,R))samples.push(q)}');
yes('samples.length>50&&samples.every(p=>{game.enemies=[];game.boss=null;game.lateTwinDone=false;game.t=600;Object.assign(game.p,p);stepLateTwins(game);const a=liveElders(game);return a.length===2&&dist(...a)>=LATE_TWIN.minSeparation&&a.every(e=>!ordinaryBlocked(e.x,e.y,e.r))})');
console.log('Late twins: independent HP/phase/casts, spacing and stagger, all mission states, no duplicate reward, V-07/QA defer, pause/restart passed');
