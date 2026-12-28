'use strict';
const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
new Function('require',pre+String.raw`
for(const f of ['mission-alternatives','mutation-branches','infected-ecosystem','combat-feedback'])run(fs.readFileSync('web/'+f+'.js','utf8'));
globalThis.panel=els.get('panel');
const yes=s=>assert.equal(run(s),true,s);
run("function quietRoutes(){start('ship');Object.assign(game,{rifle:0,spawn:Infinity,nextAnomaly:Infinity,nextPool:Infinity,ghostAt:Infinity,visionCd:Infinity,xpNeed:1e6,miniSeen:{warden:true,choir:true}});game.encounters.next=3;game.t=10;game.p.hp=100}\nfunction at(q){Object.assign(game.p,{x:q.x,y:q.y});game.deck=q.deck;layoutIndex=q.deck;game.dashActive=false}\nfunction visit(q){at(q);stepEscape(game,.025)}\nfunction chooseRoute(q,choice){visit(q);if(mode!=='missionChoice')throw Error('choice not offered '+JSON.stringify(q));const b=panel.children.findLast(b=>b.className===choice);if(!b)throw Error('missing '+choice);b.listeners.click();if(mode!=='playing')throw Error('choice not closed');stepEscape(game,.025)}\nfunction killTagged(key){for(const e of [...game.enemies])if(e.hp>0&&e.missionPod&&(!key||e.missionRoute===key)){damageEnemy(e,99999,'rifle');damageEnemy(e,99999,'rifle')}game.enemies=game.enemies.filter(e=>e.hp>0)}\nfunction standardRoute(key){const sites=key==='reactor'?['relay1','relay2','relay3']:key==='med'?['pod1','pod2']:['cargo'];\n chooseRoute(escapePoint(sites[0]),'upgrade missionRouteStandard');for(const id of sites.slice(1))visit(escapePoint(id));\n if(key==='reactor'){game.t=game.mission.reactorAt;stepEscape(game,.025)}\n else if(key==='med'){for(let i=0;i<6;i++){stepEscape(game,.025);killTagged()}visit(escapePoint('med'))}\n else visit(escapePoint('socket'))\n}\nfunction alternateRoute(key){const q=missionRoutePoint(key);chooseRoute(q,'upgrade mutation missionRouteAlternative');\n const r=game.mission.routes[key];\n if(key==='reactor'){for(let i=0;i<9;i++){visit(q);killTagged(key);for(const f of [...r.fragments])visit({...f,deck:q.deck});visit(q);if(r.stage==='warming')break}\n if(r.stage!=='warming')throw Error('heart incomplete '+JSON.stringify(r));game.t=game.mission.reactorAt;stepEscape(game,.025)}\n else if(key==='med'){if(r.stage!=='carrying')throw Error('sample not carried');visit(escapePoint('med'));killTagged(key)}\n else{for(let i=0;i<7;i++){visit(q);killTagged(key);if(r.stage==='pickup')break}if(r.stage!=='pickup')throw Error('cargo incomplete');visit(worldPoint(3,ROUTE_CARGO_PICKUP));visit(escapePoint('socket'))}\n}");
yes('(()=>{quietRoutes();const nav=navField(game.p).d;return Object.keys(ROUTE_ALTERNATIVES).every(k=>{const q=missionRoutePoint(k);return shipWorld.zone(q.x,q.y)===q.deck&&!blocked(q.x,q.y,48)&&nearestCell(q,R,nav)>=0})&&!blocked(worldPoint(3,ROUTE_CARGO_PICKUP).x,worldPoint(3,ROUTE_CARGO_PICKUP).y,R)})()');
const orders=[['reactor','med','cargo'],['reactor','cargo','med'],['med','reactor','cargo'],['med','cargo','reactor'],['cargo','reactor','med'],['cargo','med','reactor']];
for(const order of orders)for(let mask=0;mask<8;mask++){
 run('quietRoutes()');
 for(const k of order){
  const before=run('game.xp');run((mask&(1<<['reactor','med','cargo'].indexOf(k))?'alternateRoute':'standardRoute')+'('+JSON.stringify(k)+')');
  assert.equal(run('game.xp')-before,25,k+' '+mask+' '+order);
  yes('game.pickups.length===0');
 }
 yes('Object.values(escapeSystems(game)).every(Boolean)&&game.xp===75&&!game.boss');
 run('game.t=181;visit(escapePoint("boss"))');yes('game.boss?.hp===2300&&liveElders(game).length===1');
 run('visit(escapePoint("exit"));stepEscape(game,3)');yes('!game.mission.escaped&&!game.resultRecord');
 run('game.boss.hp=1;damageEnemy(game.boss,20);visit(escapePoint("exit"));stepEscape(game,2.4)');yes('game.mission.escaped&&game.resultRecord.won');
}
console.log('All 48 order/route combinations complete each task once, same 75 XP, ordinary boss gate and real evacuation');
// Modal is explicit, paused, can dismiss without locking, and stale choice cannot mutate a new run.
run('quietRoutes();visit(missionRoutePoint("reactor"));globalThis.oldChoice=panel.children.findLast(b=>b.className==="upgrade mutation missionRouteAlternative");globalThis.t0=game.t;step(5)');
yes('mode==="missionChoice"&&game.t===t0&&!game.mission.routes.reactor.choice');
run('panel.children.findLast(b=>b.className==="skip").listeners.click();stepEscape(game,1)');yes('mode==="playing"&&!game.mission.routes.reactor.choice');
run('visit(escapePoint("relay1"))');yes('mode==="missionChoice"');run('panel.children.findLast(b=>b.className==="upgrade missionRouteStandard").listeners.click();stepEscape(game,.025)');yes('game.mission.relays.relay1&&game.mission.routes.reactor.choice==="standard"');
run('quietRoutes();oldChoice.listeners.click()');yes('mode==="playing"&&!game.mission.routes?.reactor?.choice');
run('chooseRoute(missionRoutePoint("reactor"),"upgrade mutation missionRouteAlternative");pause();globalThis.snapshot=JSON.stringify(game.mission.routes);step(2);stepEscape(game,2)');yes('JSON.stringify(game.mission.routes)===snapshot');run('resume()');
run('quietRoutes();alternateRoute("reactor");game.abyss=1;game.p.hp=60;globalThis.e={hp:1,x:game.p.x+30,y:game.p.y,kind:"grunt"};damageEnemy(e,30,"abyss")');yes('game.p.hp===66&&game.maxSanity===90');
run('damageEnemy({hp:1,x:game.p.x+30,y:game.p.y,kind:"grunt"},30,"abyss")');yes('game.p.hp===66');run('game.t+=6;damageEnemy({hp:1,x:game.p.x+30,y:game.p.y,kind:"grunt"},30,"abyss")');yes('game.p.hp===72');
run('quietRoutes();chooseRoute(missionRoutePoint("med"),"upgrade mutation missionRouteAlternative");game.p.hit=0;hurt(10)');yes('game.sanity===77&&game.mission.routes.med.exposure===2');run('visit(escapePoint("med"));setSanity(game,0);game.p.hp=50;game.p.hit=0;hurt(20)');yes('game.p.hp===55&&game.mission.routes.med.reserveUsed');
run('game.p.hp=50;game.p.hit=0;hurt(20)');yes('game.p.hp===20');
run('quietRoutes();alternateRoute("cargo");game.dashCd=2;game.p.hit=0;hurt(10)');yes('game.maxHp===85&&game.dashCd===0');run('game.dashCd=2;game.p.hit=0;hurt(10)');yes('game.dashCd===2');
run('game.t+=15;setSanity(game,100);game.p.hit=0;hurt(10)');yes('game.dashCd===0');
run('quietRoutes();game.dashActive=true;at(missionRoutePoint("med"));game.dashActive=true;stepEscape(game,.025)');yes('mode==="playing"&&!game.mission.routes.med.choice');
run('quietRoutes();chooseRoute(missionRoutePoint("cargo"),"upgrade mutation missionRouteAlternative");for(let i=0;i<30;i++)game.enemies.push({hp:100,x:game.p.x+300,y:game.p.y+300,r:15});globalThis.pending=game.mission.routes.cargo.queue.length;stepEscape(game,.025)');yes('game.mission.routes.cargo.queue.length===pending');
run('game.enemies=game.enemies.filter(e=>e.missionRoute);for(let i=0;i<8;i++){visit(missionRoutePoint("cargo"));killTagged("cargo")}');yes('game.mission.routes.cargo.stage==="pickup"');
const png=fs.readFileSync('web/objective-alternatives.png');assert.equal(png.readUInt32BE(16),480);assert.equal(png.readUInt32BE(20),480);for(const p of ['web/index.html','web/sw.js'])assert.ok(fs.readFileSync(p,'utf8').includes('mission-alternatives.js?v=021routes')&&fs.readFileSync(p,'utf8').includes('objective-alternatives.png?v=021routes'));

console.log('Explicit choice, dismiss/rearm, stale click, pause, real effects and cooldown, spawn cap, asset and reachability passed');
// Integrated protection against double credit across routes, new branches,
// six synergies, resurrection, link redirection, and existing dash refund.
run('quietRoutes();game.abyss=2;game.blades=2;game.disc=2;game.coil=2;game.rifle=2;game.flame=2;game.pulse=2;game.shotgun=2;game.branches={eye:"colony",flesh:"regen"};chooseRoute(missionRoutePoint("reactor"),"upgrade mutation missionRouteAlternative");globalThis.target=game.enemies.find(e=>e.missionRoute==="reactor");globalThis.n=game.mission.routes.reactor.kills;setSanity(game,0);game.dashCd=2;game.mutantDashRefunded=false;target.hp=1;damageEnemy(target,40,"abyss")');
yes('game.mission.routes.reactor.kills===n+1&&game.mission.podDefeated===0&&game.mission.routes.reactor.fragments.length===1&&game.dashCd===2&&!game.branches.chain&&!game.ecoCorpses?.length&&!target.sporeUntil&&!target.abyssScarUntil&&!target.conductiveUntil');
run('quietRoutes();alternateRoute("reactor");game.abyss=2;game.branches={eye:"colony",flesh:"regen"};game.p.hp=50;game.t=240;globalThis.raised=enemy("grunt",{x:game.p.x+30,y:game.p.y});raised.ecoRaised=true;raised.hp=1;globalThis.k=game.kills;globalThis.xp=game.xp;damageEnemy(raised,40,"abyss")');
yes('!ordinarySynergyTarget(raised)&&game.kills===k&&game.xp===xp&&game.p.hp===50&&!game.branches.chain&&!game.ecoCorpses?.length&&!raised.sporeUntil&&!raised.abyssScarUntil');
run('quietRoutes();game.t=240;game.branches={eye:"colony",flesh:"regen"};globalThis.src=enemy("shepherd",{x:game.p.x+150,y:game.p.y});globalThis.linked=enemy("grunt",{x:game.p.x+100,y:game.p.y});src.hp=5;src.ecoLinks=[{target:linked,until:250}];globalThis.oldHP=linked.hp;damageEnemy(linked,30,"rifle")');
yes('src.hp===0&&linked.hp<oldHP&&game.kills===1&&!game.branches.chain&&!src.sporeUntil');
run('quietRoutes();alternateRoute("med");game.branches={flesh:"shell"};game.p.hp=65;setSanity(game,0);game.p.hit=0;hurt(20);');yes('game.p.hp===70&&game.mission.routes.med.reserveUsed&&game.branches.until>game.t');
run('quietRoutes();game.xp=game.xpNeed;visit(missionRoutePoint("reactor"));globalThis.yesRoute=mode==="missionChoice";step(1);');yes('yesRoute&&mode==="missionChoice"');run('panel.children.findLast(b=>b.className==="upgrade missionRouteStandard").listeners.click();step(.025)');yes('mode==="upgrade"');
console.log('Integrated routes: no mission/raised/redirect farm, body shield and sample healing order, choice vs level-up isolation passed');

`)(require);
