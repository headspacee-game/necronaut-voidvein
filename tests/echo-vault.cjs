const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
const src=fs.readFileSync('tests/mission-alternatives-smoke.cjs','utf8');
const helpers=src.slice(src.indexOf("for(const f of"),src.indexOf("yes('(()=>{quietRoutes"));
new Function('require',pre+helpers+String.raw`
run(fs.readFileSync('web/living-ship.js','utf8'));
run(fs.readFileSync('web/echo-vault.js','utf8'));
run("function extraction(){quietRoutes();standardRoute('reactor');standardRoute('med');standardRoute('cargo');game.t=181;visit(escapePoint('boss'));game.boss.hp=1;damageEnemy(game.boss,20);game.enemies=[];game.p.hp=100;game.p.hit=0;setSanity(game,90)}\nfunction enterBox(){at(echoVault.box);echoVault.tick(game)}\nfunction lure(i,avoid=true){const q=echoVault.forks[i];at({...q,deck:0});game.t+=.8;echoVault.tick(game);if(avoid)game.p.y+=105;game.t+=1.1;echoVault.tick(game)}\nfunction leave(){visit(escapePoint('exit'));stepEscape(game,2.4)}");
const click=k=>panel.children.findLast(b=>b.className===k).listeners.click();
run('extraction();leave()');yes('game.resultRecord.won&&!game.echo');
run('extraction();enterBox()');yes('mode==="missionChoice"');click('skip');
run('enterBox()');yes('mode==="playing"&&!game.echo');
run('at(escapePoint("exit"));echoVault.tick(game);enterBox()');click('primary');
run('lure(0,false)');yes('game.p.hp===84&&game.echo.mask===0');
run('lure(0);lure(0)');yes('game.echo.mask===1');
run('pause();const oldTime=game.t;step(.2)');yes('game.t===oldTime');panel.children.findLast(b=>b.textContent.startsWith('Прекратить')).listeners.click();
run('resume();enterBox();leave()');yes('game.resultRecord.won&&game.echo.state==="abandoned"');
const key=run('echoVault.key');
function recover(){
 run('extraction();enterBox()');click('primary');
 run('lure(1);lure(0);enterBox()');yes('game.echo.state==="taken"')
}
recover();run('game.p.hp=0;finish(false)');assert.ok(!storage.has(key));
recover();run('leave();finish(true)');assert.equal(storage.get(key),'1');
run('quietRoutes();enterBox()');yes('!game.echo&&mode==="playing"');
run('extraction();game.qaAttempt=true;enterBox()');yes('!game.echo&&mode==="playing"');
yes('[echoVault.box,...echoVault.forks].every(q=>!ordinaryBlocked(q.x,q.y,55)&&nearestCell(q,R,navField(game.p).d)>=0)');
assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/echo-vault.png?v=028'));
console.log('Echo vault: extraction, refusal, risk, order, pause, abort, loss, export, reset and QA exclusion');
`)(require);
