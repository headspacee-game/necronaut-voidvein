const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/game.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
run('start()');
assert.equal(run('game.p.hp'),100);
const take=id=>run(`takeArtifact(game,artifacts.find(a=>a.id==='${id}'))`);
assert.equal(run('artifacts.length'),8);
assert.equal(run('new Set(artifacts.map(a=>a.id)).size'),8);
assert.equal(run('Object.keys(rarities).every(r=>artifacts.filter(a=>a.rarity===r).length===2)'),true);
assert.equal(run('drawArtifacts(game,()=>0)[0].id'),'navigator');
assert.equal(run('drawArtifacts(game,()=>.99999)[0].id'),'bloodClock');
assert.equal(run('new Set(drawArtifacts(game).map(a=>a.id)).size'),3);
assert.equal(take('navigator'),true);
assert.equal(run('game.speed'),192);
assert.equal(take('navigator'),false);
assert.equal(run('drawArtifacts(game,()=>0).some(a=>a.id==="navigator")'),false);
run('game.p.hp=60');
assert.equal(take('bonePlate'),true);
assert.equal(run('game.maxHp'),115);assert.equal(run('game.p.hp'),75);
assert.equal(take('resonator'),false);
assert.ok(run('equipment(game).includes("Компас навигатора")'));
run('start()');
assert.equal(run('ownedArtifacts(game).length'),0);
assert.equal(run('game.speed'),180);
assert.equal(take('resonator'),true);
assert.equal(run('game.damageMult'),1.1);
assert.equal(take('dashCoil'),true);
run('triggerDash()');assert.equal(run('game.dashCd'),2.5);
run('start();game.maxSanity=55;game.sanity=55');
assert.equal(take('blackHeart'),true);
assert.equal(run('game.maxSanity'),50);assert.equal(run('game.sanity'),50);
assert.equal(run('game.damageMult'),1.2);
run('game.maxHp=45;game.p.hp=45;game.cooldownMult=.55');
assert.equal(take('bloodClock'),true);
assert.equal(run('game.maxHp'),40);assert.equal(run('game.p.hp'),40);
assert.equal(run('game.cooldownMult'),.5);
run('start();updateAnomaly(game,1)');
const loss=100-run('game.sanity');
run('start()');take('quietSeal');run('updateAnomaly(game,1)');
assert.ok(Math.abs((100-run('game.sanity'))-loss*.8)<1e-9);
// Four reachable enemies: normal lightning hits three; the epic relic hits four.
function coilHits(withRelic){
 run('start();game.coil=1;game.spawn=20;game.fire=20;game.enemies=[810,845,880,915].map(x=>({x,y:570,hp:500,max:500,r:12,speed:0,hit:0}))');
 if(withRelic)take('arcRelic');
 run('step(.01)');
 return run('game.arcs.length')
}
assert.equal(coilHits(false),3);
assert.equal(coilHits(true),4);
assert.equal(run('game.damageMult'),1.05);
// Real mini-boss death produces a deck-local physical container, not a level reward.
run('start();globalThis.buttons=[];panel.append=b=>buttons.push(b);globalThis.e=enemy("warden");e.x=840;e.y=570;e.hp=1;damageEnemy(e,100)');
assert.equal(run('game.artifactContainers.length'),1);
assert.equal(run('game.artifactContainers[0].id'),'warden');
assert.equal(run('game.artifactContainers[0].x'),840);
assert.equal(run('game.artifactContainers[0].deck'),0);
run('damageEnemy(e,100);unlockDecks(game,e)');
assert.equal(run('game.artifactContainers.length'),1);
assert.equal(run('collectArtifactContainer(game)'),false);
run('changeDeck(game,1,1);game.p.x=840;game.p.y=570');
assert.equal(run('collectArtifactContainer(game)'),false);
assert.equal(run('game.artifactContainers.length'),1);
run('changeDeck(game,0,1);game.p.x=840;game.p.y=570;game.sanity=37;game.xp=game.xpNeed+1000');
assert.equal(run('collectArtifactContainer(game)'),true);
assert.equal(run('mode'),'artifact');
assert.ok(run('panel.innerHTML.includes("Выберите артефакт")&&panel.innerHTML.includes("37 / 100")'));
assert.equal(run('buttons.length'),4);
assert.equal(run('buttons.filter(b=>b.className==="upgrade artifact").length'),3);assert.ok(run('buttons.slice(0,3).every(b=>b.innerHTML.includes("artifactRarity"))'));
assert.equal(run('game.artifactContainers.length'),0);
run('globalThis.oldChoice=buttons[0];oldChoice.listeners.click()');
assert.equal(run('game.level'),2);assert.equal(run('ownedArtifacts(game).length'),1);
run('oldChoice.listeners.click()');
assert.equal(run('game.level'),2);assert.equal(run('ownedArtifacts(game).length'),1);
// Select the other mini-boss container, no duplicate artifact, no reroll.
run('start();takeArtifact(game,artifacts[0]);buttons=[];globalThis.e=enemy("choir");e.hp=1;e.x=game.p.x;e.y=game.p.y;damageEnemy(e,100);collectArtifactContainer(game)');
assert.equal(run('mode'),'artifact');
assert.ok(run('buttons.slice(0,3).every(b=>!b.innerHTML.includes("Компас навигатора"))'));
run('buttons.at(-1).listeners.click()');assert.equal(run('mode'),'playing');assert.equal(run('ownedArtifacts(game).length'),1);assert.equal(run('game.artifactContainers.length'),0);
run('start();game.labBestiary=true;globalThis.e=enemy("warden");e.hp=1;damageEnemy(e,100)');
assert.equal(run('game.artifactContainers.length'),0);
run('start();globalThis.e=enemy("grunt");e.hp=1;damageEnemy(e,100)');assert.equal(run('game.artifactContainers.length'),0);
// Ordinary upgrades on 3/4/6/8/9; mutations on 5, 10, 15.
for(const level of [2,3,4,5,6,7,8,9,10,11,15]){
 run(`start();buttons=[];game.level=${level-1};game.sanity=25;game.maxHp=150;game.p.hp=60;game.xp=game.xpNeed;levelUp()`);
 assert.ok(run(`panel.innerHTML.includes("${level%5===0?'Выберите мутацию':'Выберите улучшение'}")`));
 assert.ok(run('panel.innerHTML.includes("25 / 100")'));
 assert.ok(run('panel.innerHTML.includes("Здоровье (HP)")&&panel.innerHTML.includes("60 / 150")&&panel.innerHTML.includes("width:40%")'));
 assert.ok(run(`panel.innerHTML.includes('aria-valuemax="150" aria-valuenow="60"')`));
 assert.ok(run('buttons.every(b=>!b.innerHTML?.includes("sanityChoicePreview")&&!b.innerHTML?.includes("Рассудок после выбора"))'));
 if(level%5===0){
  assert.equal(run('buttons.filter(b=>b.className==="upgrade mutation").length'),3);
  assert.ok(run('buttons.some(b=>b.innerHTML?.includes("рассудок −20"))'));
  assert.ok(run('buttons.some(b=>b.innerHTML?.includes("макс. рассудок −10"))'));
 }
 run('buttons.at(-1).listeners.click()');assert.equal(run('mode'),'playing');assert.equal(run('ownedArtifacts(game).length'),0);
}
run('start();game.rifle=5');
for(const [level, sanity, damage, picks] of [[5,80,1.1,1],[10,60,1.2,2]]){
 run(`buttons=[];game.level=${level-1};game.xp=game.xpNeed;levelUp();globalThis.eyeCard=buttons.find(b=>b.innerHTML?.includes("Третий глаз"))`);
 assert.ok(run('eyeCard.innerHTML.includes("<span>Урон +10%. При рассудке ниже 10: +20%</span>")&&eyeCard.innerHTML.includes("рассудок −20")'));
 run('eyeCard.listeners.click()');
 assert.equal(run('game.sanity'),sanity);
 assert.equal(run('game.damageMult'),1);
 assert.ok(Math.abs(run('baseDamageMultiplier(game)')-damage)<1e-10);
 assert.equal(run('game.mutations.eye'),picks);
 assert.equal(run('evolved(game,"rifle")'),true);
}
// Stacked Eye bonus follows CURRENT sanity on actual hits. Other additive bonuses remain static.
run('start();game.rifle=1;game.mutations.eye=2;game.damageMult=1.15;takeArtifact(game,artifacts.find(a=>a.id==="blackHeart"))');
for(const [sanity,bonus,damage] of [[11,20,155],[10,20,155],[9,40,175],[10,20,155],[11,20,155],[0,40,175]]){
 run('setSanity(game,'+sanity+');globalThis.eyeTarget={hp:500,x:800,y:800};damageEnemy(eyeTarget,100,"rifle")');
 assert.equal(run('thirdEyeBonus(game)'),bonus);
 assert.ok(Math.abs(run('game.damageMult')-1.35)<1e-10);
 assert.equal(500-run('eyeTarget.hp'),damage);
 assert.ok(run('mutationSummary(game).includes("+"+thirdEyeBonus(game)+"% баз. урона")'));
}
run('start()');
assert.ok(run('baseDamageMultiplier(game)===1&&thirdEyeBonus(game)===0'));
assert.ok(run('equipment(game).includes("Стреляет в ближайшую цель")'));
assert.ok(run('upgrades.find(u=>u.id==="shotgun").desc(game).includes("5 дробин")'));
console.log('Artifact rarity, physical mini-boss drops, deck persistence, unique choices, caps, skip, compact cards, new mutation schedule and reset passed');
// Actual step prioritizes a nearby chest over queued XP; no timer advances during menu.
run('start();buttons=[];game.spawn=999;game.nextAnomaly=999;game.t=85;game.maxHp=160;game.p.hp=80;game.firstCharger=game.firstSpitter=true;game.introduced={leech:true,shellback:true};game.miniSeen={warden:true};globalThis.e=enemy("warden");e.x=game.p.x;e.y=game.p.y;e.hp=1;damageEnemy(e,100);game.xp=100;step(.025)');
assert.equal(run('mode'),'artifact');
assert.equal(run('game.level'),1);
assert.ok(run('panel.innerHTML.includes("КОНТЕЙНЕР СТРАЖА")'));
assert.ok(run('panel.innerHTML.includes("80 / 160")&&panel.innerHTML.includes("width:50%")'));
assert.ok(run('buttons.every(b=>!b.innerHTML?.includes("sanityChoicePreview"))'));
run('buttons[0].listeners.click()');assert.equal(run('mode'),'upgrade');assert.equal(run('game.level'),2);
run('start()');assert.equal(run('game.artifactContainers.length'),0);assert.equal(run('game.artifactReward'),null);
const rewardStylesheet=fs.readFileSync('web/index.html','utf8').match(/href="(rewards\.css\?v=[^"]+)"/);
assert.ok(rewardStylesheet);
assert.ok(fs.readFileSync('web/sw.js','utf8').includes(`'/${rewardStylesheet[1]}'`));
assert.match(fs.readFileSync('web/rewards.css','utf8'),/\.choiceSanity\{position:sticky/);
assert.match(fs.readFileSync('web/ship.js','utf8'),/drawArtifactContainers\(game\)/);

// Actual repeated mutation picks, not direct mutation-count fixtures.
run('start();game.rifle=5;game.shotgun=5;game.speed=180');
let eyeTotal=0,fleshTotal=0;
for(let n=1;n<=19;n++){
 const eye=n<=5?10:n<=10?7:4,flesh=n<=5?35:n<=10?30:15;
 run('setSanity(game,100);game.level=4;game.xp=game.xpNeed;buttons=[];levelUp()');
 assert.ok(run('buttons.find(b=>b.innerHTML.includes("Третий глаз")).innerHTML.includes("Урон +'+eye+'%. При рассудке ниже 10: +'+(2*eye)+'%")'));
 run('buttons.find(b=>b.innerHTML.includes("Третий глаз")).listeners.click()');eyeTotal+=eye;
 assert.equal(run('game.sanity'),80);assert.equal(run('game.mutations.eye'),n);assert.equal(run('thirdEyeBonus(game)'),eyeTotal);
 run('setSanity(game,9.99)');assert.equal(run('thirdEyeBonus(game)'),2*eyeTotal);
 run('setSanity(game,10)');assert.equal(run('thirdEyeBonus(game)'),eyeTotal);
 assert.ok(run('evolved(game,"rifle")'));
 assert.ok(Math.abs(run('baseDamageMultiplier(game)')-(1+eyeTotal/100))<1e-10);
 const initialHP=run('game.maxHp');run('game.p.hp=20;game.level=4;game.xp=game.xpNeed;buttons=[];levelUp()');
 assert.ok(run('buttons.find(b=>b.innerHTML.includes("Чужая плоть")).innerHTML.includes("HP +'+flesh+'")'));
 run('buttons.find(b=>b.innerHTML.includes("Чужая плоть")).listeners.click()');fleshTotal+=flesh;
 assert.equal(run('game.maxHp'),initialHP+flesh);assert.equal(run('game.p.hp'),20+flesh);assert.equal(run('game.mutations.flesh'),n);assert.equal(run('game.speed'),Math.max(90,180-15*n));assert.ok(run('evolved(game,"shotgun")'));
}
assert.equal(eyeTotal,121);assert.equal(fleshTotal,460);
run('takeArtifact(game,artifacts.find(a=>a.id==="bonePlate"))');assert.equal(run('game.maxHp'),575);
assert.ok(run('mutationSummary(game).includes("+460 макс. HP")'));
run('start()');assert.equal(run('nextEyeBonus(game)'),10);assert.equal(run('nextFleshGain(game)'),35);assert.equal(run('thirdEyeBonus(game)'),0);
console.log('19 real Eye/Flesh picks, dynamic next card, sanity 9.99/10, exact health/heal, movement floor, evolutions, relics and restart passed');
