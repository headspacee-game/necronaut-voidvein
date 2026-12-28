'use strict';
const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
new Function('require',pre+String.raw`
assert.equal(run('compactViewport(844,390)'),true);assert.equal(run('compactViewport(568,320)'),true);assert.equal(run('compactViewport(390,844)'),true);assert.equal(run('compactViewport(320,568)'),true);assert.equal(run('compactPortraitViewport(844,390)'),false);assert.equal(run('compactViewport(1280,720)'),false);
run('start("ship");updateHud()');assert.match(els.get('compactMission').textContent,/Реле 0\/3 ↑ · Капсулы 0\/2 ← · Ячейка →/);
run('game.mission.relays.relay1=true;game.mission.pods.pod1=true;game.mission.carryingCell=true;updateHud()');assert.match(els.get('compactMission').textContent,/Реле 1\/3.*Капсулы 1\/2.*Ячейка → шлюз/);
run('game.mission.reactorAt=game.t+22;updateHud()');assert.match(els.get('compactMission').textContent,/Реактор 22 с/);
run('setSanity(game,0);game.jammedUntil=game.t+2;game.anomaly={type:"rift",arm:game.t+1,until:game.t+5};updateHud()');assert.match(els.get('compactAlert').textContent,/Разлом.*Уходи.*Замедление.*Метки.*Охотник.*урон \+50%.*−2 HP/);
assert.match(els.get('activeBuild').textContent,/Входящий урон \+50%/);run('pause()');assert.match(els.get('panel').innerHTML,/Входящий урон \+50%/);
// Boss objective overrides unrelated ship escape text precisely in the duel.
storage.set(run('LAB_SAVE'),JSON.stringify({unlocked:true,cleared:false}));run('start("ship");Object.assign(game.p,{x:450,y:1258});stepSecretBoss(game,0);globalThis.b=game.secretBoss;b.hp=853;stepSecretBoss(game,.025);b.nodeReadyAt=game.t+.8;updateHud()');assert.ok(run('b.phase===2&&b.nodes.length===3'));assert.match(els.get('missionStatus').textContent,/Узлы формируются/);
run('game.t=b.nodeReadyAt;Object.assign(game.p,{x:b.nodes[0].x,y:b.nodes[0].y});updateHud()');assert.match(els.get('compactMission').textContent,/Узлы 0\/3 · бейте узел 1 · шлюзы закрыты/);assert.match(els.get('missionStatus').textContent,/бейте узел 1/);
run('b.nodes[0].hp=0;updateHud()');assert.match(els.get('compactMission').textContent,/Узлы 1\/3/);
run('b.nodes.forEach(n=>n.hp=0);b.nodeWindowUntil=game.t+5;updateHud()');assert.match(els.get('compactMission').textContent,/Ядро открыто 5 с/);
const css=fs.readFileSync('web/style.css','utf8'),index=fs.readFileSync('web/index.html','utf8'),sw=fs.readFileSync('web/sw.js','utf8');for(const id of ['compactAlert','compactMission','compactAction'])assert.ok(index.includes('id="'+id+'"')&&css.includes('#'+id));assert.match(css,/#app\[data-compact-hud=true\] #xpHud #combatFeedback\{position:static/);assert.match(css,/#app\[data-compact-hud=true\] #hud #activeBuild/);assert.ok(index.includes('style.css?v=0201stable')&&sw.includes('style.css?v=0201stable'));
console.log('Compact HUD: responsive viewport classification, exact mission tasks, urgent sanity and danger status, pause detail, node progression and cache registration passed');
`)(require);
