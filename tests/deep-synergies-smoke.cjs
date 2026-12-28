const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const els=new Map();
let clock=0;const env={performance:{now:()=>clock},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
env.window=env;vm.createContext(env);
vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);
vm.runInContext('const ranking={nick:"Test",playerId:"11111111-1111-1111-1111-111111111111",score:(s,k,w)=>k*100+s+(w?1000:0),submit:async()=>({best:{score:100}})};',env);
vm.runInContext(fs.readFileSync('web/ink.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/game.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/combat-feedback.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
run('globalThis.cues=[];sfx=name=>cues.push(name);globalThis.prepare=()=>{start();Object.assign(game,{spawn:999,fire:999,xpNeed:1000,nextPool:Infinity,nextAnomaly:Infinity,ghostAt:Infinity,whisperAt:Infinity});cues.length=0}');
run(`globalThis.makeTarget=(x,y,r=14)=>({x,y,hp:10000,r,kind:'grunt',speed:0,damage:0,dir:0});globalThis.setup=(d)=>{prepare();game.rifle=0;game.p.x=660;game.p.y=450;game.enemies=[makeTarget(660+d,450)];globalThis.victim=game.enemies[0]};globalThis.advance=(n,fn)=>{for(let i=0;i<n;i++){game.t+=.025;fn(game,.025)}}`);
function yes(source){assert.equal(run(source),true,source)}
function check(expression,msg){assert.equal(run(expression),true,msg||expression)}
// Actual shotgun impulse must traverse a valid position; no pre-hit, no
// stationary/rear/blocked recipient, no chain, one global blast reserve.
run('setup(50);game.t=10;game.shotgun=2;game.mutations.flesh=1;globalThis.receiver=makeTarget(victim.x+40,victim.y);game.enemies.push(receiver);damageEnemy(victim,10,"shotgun",0,1)');
check('victim.sporeCarry&&receiver.infection===undefined&&!game.synergyCounts');
run('reactionStep(victim,game,.025)');check('!receiver.infection');
run('for(let i=0;i<18;i++){game.t+=.025;reactionStep(victim,game,.025)}');
check('receiver.infection?.left===3&&!victim.sporeCarry&&game.synergyCounts.spore===1');
const hp=run('receiver.hp');run('for(let i=0;i<80;i++){game.t+=.025;tickDeepSynergies(game)}');
assert.equal(run('receiver.hp'),hp-12);check('!receiver.infection&&game.synergyCounts.spore===1&&victim.hp===9990');
run('damageEnemy(receiver,10,"shotgun",0,1)');check('!receiver.sporeCarry');
for(const [flag,pos] of [['mini',40],['missionPod',40],['elder',40],['secretBoss',40],['archonNode',40],['',-30]]){
 run('setup(50);game.t=10;game.shotgun=2;game.mutations.flesh=1;globalThis.receiver=makeTarget(victim.x+('+pos+'),victim.y);'+(flag?'receiver.'+flag+'=true;':'')+'game.enemies.push(receiver);damageEnemy(victim,10,"shotgun",0,1);for(let i=0;i<18;i++){game.t+=.025;reactionStep(victim,game,.025)}');
 check('!receiver.infection&&!game.synergyCounts','excluded '+flag+' '+pos);
}
run('setup(50);game.t=10;game.shotgun=2;game.mutations.flesh=1;globalThis.receiver=makeTarget(victim.x+40,victim.y);game.enemies.push(receiver);damageEnemy(victim,10,"shotgun",0,1);globalThis.pathBefore=clearPath;clearPath=(a,b,r)=>b!==receiver&&pathBefore(a,b,r);for(let i=0;i<18;i++){game.t+=.025;reactionStep(victim,game,.025)};clearPath=pathBefore');
check('!receiver.infection&&!game.synergyCounts');
run('setup(50);game.t=10;game.shotgun=1;game.mutations.flesh=1;damageEnemy(victim,10,"shotgun",0,1)');check('!victim.sporeCarry');
// Rifle contacts use direction, an already burning source, two unburned
// recipients at most, valid LOS and cap on the transferred burn.
run('setup(50);game.t=10;game.rifle=2;game.flame=2;victim.burnUntil=12;victim.burnNext=11;globalThis.hotTargets=[makeTarget(victim.x+40,victim.y),makeTarget(victim.x+70,victim.y+16),makeTarget(victim.x+90,victim.y),makeTarget(victim.x-35,victim.y),makeTarget(victim.x+30,victim.y+50)];game.enemies.push(...hotTargets);damageEnemy(victim,20,"rifle",0)');
check('hotTargets.filter(e=>e.burnUntil>game.t).length===2&&hotTargets[0].burnUntil===11.05&&hotTargets[1].burnUntil===11.05&&victim.burnUntil===10.48&&game.synergyCounts.cinder===1');
run('hotTargets[0].burnUntil=12;damageEnemy(hotTargets[0],20,"rifle",0)');check('game.synergyCounts.cinder===1');
run('game.t=11;hotTargets[0].burnUntil=12;damageEnemy(hotTargets[0],20,"rifle",0)');check('game.synergyCounts.cinder===2');
run('setup(50);game.t=10;game.rifle=2;game.flame=2;victim.burnUntil=12;globalThis.receiver=makeTarget(victim.x+40,victim.y);receiver.missionPod=true;game.enemies.push(receiver);damageEnemy(victim,20,"rifle",0)');check('!receiver.burnUntil&&victim.burnUntil===12&&!game.synergyCounts');
run('setup(50);game.t=10;game.rifle=2;game.flame=2;victim.burnUntil=12;globalThis.receiver=makeTarget(victim.x+40,victim.y);game.enemies.push(receiver);globalThis.pathBefore=clearPath;clearPath=(a,b,r)=>b!==receiver&&pathBefore(a,b,r);damageEnemy(victim,20,"rifle",0);clearPath=pathBefore');check('!receiver.burnUntil&&victim.burnUntil===12&&!game.synergyCounts');
run('setup(50);game.t=10;game.rifle=2;game.flame=2;victim.burnUntil=12;victim.burnNext=11;globalThis.receiver=makeTarget(victim.x+40,victim.y);receiver.burnUntil=12;receiver.burnNext=10.4;game.enemies.push(receiver);damageEnemy(victim,20,"rifle",0)');
check('receiver.hp===10000&&receiver.burnUntil===12&&receiver.burnNext===10.15&&game.synergyCounts.cinder===1','existing fire accelerated, not instant damage');
run('setup(50);game.t=10;game.shotgun=2;game.mutations.flesh=1;damageEnemy(victim,10,"shotgun",0,2);globalThis.receiver=makeTarget(victim.x+40,victim.y);game.enemies.push(receiver);damageEnemy(receiver,10,"shotgun",0,1)');check('!receiver.sporeCarry&&game.sporeBlastUsed===2','older blast cannot reprime even after later blast');
// Actual Abyss cast costs base 2 plus conditional echo cost 3, not at
// zero/too-low/high sanity, ghost only, 2 ordinary victims max.
run('setup(80);game.t=10;game.abyss=2;game.mutations.eye=1;game.sanity=28;globalThis.targets0=[makeTarget(victim.x+25,victim.y),makeTarget(victim.x+50,victim.y)];game.enemies.push(...targets0);game.ghosts=[{x:victim.x+10,y:victim.y,until:20}];game.ready.abyss=0;fireExtras(game,.025)');
check('game.sanity===23&&game.ghosts.length===0&&game.synergyCounts.echo===1&&game.synergyFx.some(q=>q.key==="echo"&&q.targets.length===2)');
run('game.ghosts=[{x:victim.x+10,y:victim.y,until:20}];game.ready.abyss=0;game.t=11;fireExtras(game,.025)');check('game.synergyCounts.echo===1&&game.ghosts.length===1&&game.sanity===21');
for(const n of [0,5,33]){
 run('setup(80);game.t=10;game.abyss=2;game.mutations.eye=1;game.sanity='+n+';game.ghosts=[{x:victim.x,y:victim.y,until:20}];game.ready.abyss=0;fireExtras(game,.025)');
 check('!game.synergyCounts&&game.ghosts.length===1','resource gate '+n);
}
run('setup(80);game.t=10;game.abyss=2;game.mutations.eye=1;game.sanity=28;game.hunter={x:victim.x,y:victim.y};game.ghosts=[];game.ready.abyss=0;fireExtras(game,.025)');check('!game.synergyCounts&&game.sanity===26');
run('setup(80);game.t=10;game.abyss=2;game.mutations.eye=1;game.sanity=28;victim.mini=true;game.ghosts=[{x:victim.x,y:victim.y,until:20}];game.ready.abyss=0;fireExtras(game,.025)');check('!game.synergyCounts&&game.ghosts.length===1&&game.sanity===26');
// Paused and lab/deck cleanup never advances the infection or spends a ghost.
run('setup(50);game.shotgun=2;game.mutations.flesh=1;victim.infection={next:1,left:3};victim.sporeCarry={a:0,until:1};pause();step(99)');check('victim.infection.left===3&&game.t===0');run('clearDeepStatuses(game)');check('!victim.infection&&!victim.sporeCarry');run('resume();setup(50)');check('!game.synergyCounts&&!game.cinderReadyAt&&!game.echoReadyAt');
run('game.shotgun=2;game.abyss=2;game.rifle=2;game.flame=2;game.mutations.flesh=1;game.mutations.eye=1');check('activeSynergies(game).length===3&&equipment(game).includes("/6")&&synergyHint(game,"flesh").includes("Перенос спор")');
console.log("Deep synergies: real impulse contact and 3-tick infection; directional 2-target heat/status transfer; actual phantom resource tradeoff; caps, walls, reset, boss exclusion and UI verified");

const src=fs.readFileSync('web/deep-synergy-vfx.js','utf8'),png=fs.readFileSync('web/deep-synergy-vfx.png');
assert.equal(png.readUInt32BE(16),384);assert.equal(png.readUInt32BE(20),384);
assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/deep-synergy-vfx.png?v=022d1synergy'));
assert.ok(!src.includes('Math.random'));
const stamps=[];class FakeImage{constructor(){this.complete=true;this.naturalWidth=384;this.naturalHeight=384}}
const canvas={globalAlpha:1,save(){},restore(){this.globalAlpha=1},translate(){},rotate(){},drawImage(...p){stamps.push(p)}};
const fx=vm.createContext({Image:FakeImage,ctx:canvas,Math,document:{createElement:()=>({getContext:()=>({drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8Array(w*h*4).fill(255)})})})}});
vm.runInContext(src,fx);
for(const key of ['spore','cinder','echo']){
 const event=Object.freeze({key,x:100,y:120,a:0,source:Object.freeze({x:80,y:120}),targets:Object.freeze([Object.freeze({x:140,y:120})])});fx.event=event;stamps.length=0;
 for(const u of [.05,.4,.8])assert.equal(vm.runInContext('drawDeepSynergy(event,'+u+')',fx),true);
 assert.ok(stamps.length>=3);assert.equal(event.x,100);
}
console.log("Original synergy bitmap phases, immutable event anchors, asset dimensions and PWA verified");
