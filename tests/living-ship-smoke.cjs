const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
const src=fs.readFileSync('tests/mission-alternatives-smoke.cjs','utf8');
const helpers=src.slice(src.indexOf("for(const f of"),src.indexOf("yes('(()=>{quietRoutes"));
new Function('require',pre+helpers+String.raw`
run(fs.readFileSync('web/living-ship.js','utf8'));
run(fs.readFileSync('web/mission-hud.js','utf8'));
const orders=[['reactor','med','cargo'],['reactor','cargo','med'],['med','reactor','cargo'],['med','cargo','reactor'],['cargo','reactor','med'],['cargo','med','reactor']];
for(const order of orders)for(let mask=0;mask<8;mask++){
 run('quietRoutes()');
 for(const k of order){
  const before=run('game.xp');run((mask&(1<<['reactor','med','cargo'].indexOf(k))?'alternateRoute':'standardRoute')+'('+JSON.stringify(k)+')');
  run('livingShip.step(game)');
  const task=run('missionUI.rows(game)').find(row=>row.key===k);
  assert.equal(task.alt,!!(mask&(1<<['reactor','med','cargo'].indexOf(k))));
  assert.ok(task.done&&task.value==='✓');
  assert.equal(run('game.mission.routes.'+k+'.device'),2*['reactor','med','cargo'].indexOf(k)+Number(!!(mask&(1<<['reactor','med','cargo'].indexOf(k)))));
  assert.equal(run('game.xp')-before,25,k+' '+mask+' '+order);
  yes('game.pickups.length===0');
 }
 yes('Object.values(escapeSystems(game)).every(Boolean)&&game.xp===75&&!game.boss');
 run('game.t=181;visit(escapePoint("boss"))');assert.equal(run('missionUI.destination(game)'),'Иш-Ваал');yes('game.boss?.hp===2300&&liveElders(game).length===1');
 run('visit(escapePoint("exit"));stepEscape(game,3)');yes('!game.mission.escaped&&!game.resultRecord');
 run('game.boss.hp=1;damageEnemy(game.boss,20);visit(escapePoint("exit"));stepEscape(game,2.4)');yes('game.mission.escaped&&game.resultRecord.won');
}
console.log('All 48 order/route combinations complete each task once, same 75 XP, ordinary boss gate and real evacuation');

run("function approach(i){quietRoutes();const k=['reactor','med','cargo'][i>>1];(i%2?alternateRoute:standardRoute)(k);game.p.hp=50;setSanity(game,24);const q=livingShip.site(i);at(q);globalThis.r=game.mission.routes[k];globalThis.v=enemy('grunt',{x:q.x-62,y:q.y});v.hp=150;game.enemies=[v];game.ghosts=[{until:game.t+3},{until:game.t+2}];game.hostileShots=[{x:q.x-42,y:q.y}];livingShip.step(game)}");
const action=()=>panel.children.findLast(b=>b.className==='primary');
for(let i=0;i<6;i++){
 run('approach('+i+')');
 yes('mode==="missionChoice"&&!r.spent&&!ordinaryBlocked(game.p.x,game.p.y,36)');
 const t=run('game.t');run('step(.25)');assert.equal(run('game.t'),t);
 const b=action();assert.ok(!b.disabled,b.textContent);b.listeners.click();b.listeners.click();
 yes('mode==="playing"&&r.spent');
 yes(['shipWorld.zone(game.p.x,game.p.y)===3&&game.sanity===12','shipWorld.zone(game.p.x,game.p.y)===0&&game.p.hp===38','game.p.hp===42&&!game.ghosts.length&&game.sanity===48','game.p.hp===76&&!game.ghosts.length&&game.sanity===12','v.hp<150&&game.sanity===12','v.stunUntil===game.t+1.8&&!game.hostileShots.length&&game.p.hp===42'][i]);
 run('at(livingShip.site('+i+',3));livingShip.step(game)');yes('mode==="playing"');
}
run('approach(1);game.p.hp=12');action().listeners.click();yes('!r.spent&&game.p.hp===12');
panel.children.findLast(b=>b.className==='skip').listeners.click();
run('livingShip.step(game)');yes('mode==="playing"&&!r.spent');
run('at(escapePoint("cargo"));livingShip.step(game);at(livingShip.site(1,3));game.boss={hp:1};livingShip.step(game)');yes('mode==="playing"&&!r.spent');
run('game.boss=null;game.labAttack=true;livingShip.step(game)');yes('mode==="playing"');
run('game.labAttack=false;game.p.hp=30;livingShip.step(game)');yes('mode==="missionChoice"');
const stale=action();run('game.p.hp=0');stale.listeners.click();yes('!r.spent');
run('quietRoutes()');stale.listeners.click();yes('!livingShip.summary(game)&&game.p.hp===100');
run('approach(4);game.sanity=11.99');action().listeners.click();yes('!r.spent&&v.hp===150');
run('quietRoutes();standardRoute("med");at(livingShip.site(2));game.xp=game.xpNeed;livingShip.step(game)');yes('mode==="playing"');
run('quietRoutes();standardRoute("reactor");at(livingShip.site(0));game.enemies=[enemy("grunt",worldPoint(1,{x:800,y:570}))];livingShip.step(game)');
yes('!livingShip.landing(game,1)&&!!livingShip.landing(game,3)');
run('quietRoutes();alternateRoute("reactor");at(livingShip.site(1,3));livingShip.step(game)');yes('mode==="missionChoice"&&!blocked(game.p.x,game.p.y,36)');
action().listeners.click();yes('shipWorld.zone(game.p.x,game.p.y)===0&&game.mission.routes.reactor.spent');
run('quietRoutes();standardRoute("cargo");at(livingShip.site(4));globalThis.guard=enemy("grunt",{x:920,y:635});guard.missionPod=true;game.enemies=[guard];livingShip.step(game)');assert.ok(action().disabled);
run('quietRoutes();alternateRoute("cargo");at(livingShip.site(5));globalThis.runner=enemy("charger",{x:920,y:635});runner.state="charge";game.enemies=[runner];livingShip.step(game)');assert.ok(action().disabled);
const sw=fs.readFileSync('web/sw.js','utf8');
for(const a of ['living-ship.js','living-stations.png'])assert.ok(sw.includes('/'+a+(a.endsWith('.js')?'?v=036':'?v=027')));
assert.equal(fs.readFileSync('web/living-stations.png').readUInt32BE(16),512);
console.log('Living ship actions, re-entry, shared charge, costs, cancel, stale, reset, boss exclusion and PWA passed');
`)(require);
