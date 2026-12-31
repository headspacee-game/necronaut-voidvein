const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
const src=fs.readFileSync('tests/mission-alternatives-smoke.cjs','utf8');
const helpers=src.slice(src.indexOf("for(const f of"),src.indexOf("yes('(()=>{quietRoutes"));
new Function('require',pre+helpers+String.raw`
run(fs.readFileSync('web/living-ship.js','utf8'));
run(fs.readFileSync('web/echo-vault.js','utf8'));
run("function extraction(){quietRoutes();standardRoute('reactor');standardRoute('med');standardRoute('cargo');game.t=181;visit(escapePoint('boss'));game.boss.hp=1;damageEnemy(game.boss,20);game.enemies=[];game.p.hp=100;game.p.hit=0;setSanity(game,90)}\nfunction enterBox(){at(echoVault.box);echoVault.tick(game)}\nfunction lure(i,avoid=true){const q=echoVault.forks[i];at({...q,deck:0});game.t+=.8;echoVault.tick(game);if(avoid)game.p.y+=105;game.t+=1.1;echoVault.tick(game)}\nfunction leave(){visit(escapePoint('exit'));stepEscape(game,2.4)}");
run(fs.readFileSync('web/voyages.js','utf8'));run('ranking.valid=s=>!!s');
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
 run('game.boss.hp=1;damageEnemy(game.boss,20);enterBox()');yes('mode==="missionChoice"');
 const accept=panel.children.findLast(b=>b.className==='primary');accept.listeners.click();accept.listeners.click();
 assert.equal(run('missionUI.destination(game)'),'Резонаторы 0/2');
 run('lure(0)');assert.equal(run('missionUI.destination(game)'),'Резонаторы 1/2');
 run('lure(1)');assert.equal(run('missionUI.destination(game)'),'Заберите запись');
 run('enterBox();leave();showResult()');
 yes('game.mission.escaped&&game.resultRecord.won&&game.echoSaved&&game.logEntry.echo==="saved"');
 assert.equal(run('voyageLog.read().runs[0].path'),[1,2,4].map(bit=>mask&bit?'A':'S').join(''));
}

yes('voyageLog.read().runs.length===20&&readLabProgress().unlocked');
run('extraction();enterBox()');panel.children.findLast(b=>b.className==='primary').listeners.click();
run('game.t+=1;echoVault.tick(game)');yes('!!game.echo.mark');
run('Object.assign(game.p,shipWorld.lab.center);echoVault.tick(game)');yes('!game.echo.mark&&labProtected(game)');
run('game.secretBoss={hp:1};enterBox();game.t+=3;echoVault.tick(game)');yes('!game.echo.mark');
run('game.secretBoss=null;leave()');yes('game.resultRecord.won&&!game.echoSaved&&game.logEntry.echo==="lost"');
run('extraction();enterBox()');const old=panel.children.findLast(b=>b.className==='primary');run('quietRoutes()');old.listeners.click();
yes('mode==="playing"&&!game.echo');
const sw=fs.readFileSync('web/sw.js','utf8'),html=fs.readFileSync('web/index.html','utf8');
for(const a of ['voyages.js?v=038stable','voyages.css?v=029','echo-vault.js?v=036','game.js?v=038stable','ship.js?v=036']){
 assert.ok(html.includes('"'+a+'"')&&sw.includes("'/"+a+"'"),a)
}
console.log('All 48 extended exits, route history, V-07 suspension, optional withdrawal, stale offer and PWA assets passed');
`)(require);
