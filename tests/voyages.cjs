const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
const src=fs.readFileSync('tests/mission-alternatives-smoke.cjs','utf8');
const helpers=src.slice(src.indexOf("for(const f of"),src.indexOf("yes('(()=>{quietRoutes"));
new Function('require',pre+helpers+String.raw`
run(fs.readFileSync('web/living-ship.js','utf8'));
run(fs.readFileSync('web/echo-vault.js','utf8'));
run("function extraction(){quietRoutes();standardRoute('reactor');standardRoute('med');standardRoute('cargo');game.t=181;visit(escapePoint('boss'));game.boss.hp=1;damageEnemy(game.boss,20);game.enemies=[];game.p.hp=100;game.p.hit=0;setSanity(game,90)}\nfunction enterBox(){at(echoVault.box);echoVault.tick(game)}\nfunction lure(i,avoid=true){const q=echoVault.forks[i];at({...q,deck:0});game.t+=.8;echoVault.tick(game);if(avoid)game.p.y+=105;game.t+=1.1;echoVault.tick(game)}\nfunction leave(){visit(escapePoint('exit'));stepEscape(game,2.4)}");
run(fs.readFileSync('web/voyages.js','utf8'));run('ranking.valid=s=>!!s');
const key=run('voyageLog.key'),legacy=run('echoVault.key');
run('start("ship","abyss")');yes('!game.archiveStart&&game.rifle===1');
run('extraction();leave();finish(true)');yes('voyageLog.read().runs.length===1&&voyageLog.read().unlocked.join()==="coil"');
storage.set(legacy,'1');yes('voyageLog.read().unlocked.includes("abyss")');
run('extraction();game.mission.routes.cargo.choice="alt";game.mission.routes.reactor.spent=true;leave()');
yes('voyageLog.read().unlocked.length===4');
const submissions=submits;
for(const id of ['coil','pulse','disc','abyss']){
 run('start("ship","'+id+'")');
 yes('game.archiveStart==="'+id+'"&&game.rifle===0&&arsenal(game).length===1');
 run('game.kills=4;game.t=5;game.p.hp=0;finish(false);showResult()');
 assert.equal(run('voyageLog.read().best["'+id+'"]'),405)
}
assert.equal(submits,submissions);
run('voyageLog.show("result")');yes('mode==="archive"');
for(let i=0;i<22;i++)run('start("ship","coil");game.p.hp=0;finish(false)');
yes('voyageLog.read().runs.length===20&&voyageLog.read().best.coil===405');
const prior=storage.get(key);run('quietRoutes();game.qaAttempt=true;finish(false)');assert.equal(storage.get(key),prior);
storage.set(key,JSON.stringify({version:1,unlocked:['disc']}));run('quietRoutes();finish(false)');
yes('voyageLog.read().unlocked.includes("disc")&&voyageLog.read().unlocked.includes("abyss")');assert.equal(JSON.parse(storage.get(key)).version,2);
for(const bad of ['{','{"version":99}','{"version":2,"unlocked":["__proto__"]}','{"version":2,"unlocked":[],"runs":[{}]}']){
 storage.set(key,bad);run('quietRoutes();finish(false)');yes('game.logFailed');assert.equal(storage.get(key),bad)
}
storage.delete(key);denyWrite=true;run('quietRoutes();finish(false)');yes('game.logFailed');denyWrite=false;
console.log('Archive: migration, independent records, four starters, result replay, invalid data preservation, storage failure, QA isolation');
`)(require);
