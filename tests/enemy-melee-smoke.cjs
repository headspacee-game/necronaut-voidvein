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

run(`globalThis.prepare=(kind,d=24)=>{start();Object.assign(game,{spawn:999,fire:999,rifle:0,xpNeed:1000,nextPool:Infinity,nextAnomaly:Infinity,ghostAt:Infinity,whisperAt:Infinity});const stats=enemyStats(kind,0);globalThis.e={x:game.p.x-d,y:game.p.y,...stats,kind,fast:kind==='fast'||kind==='brood',hit:0,dir:0};if(kind==='jammer'){e.jammer=true;resetJammer(e,Infinity)}game.enemies=[e];globalThis.cues=[];gameAudio.attackCue=(kind,d)=>cues.push(kind)};globalThis.advance=n=>{for(let i=0;i<n;i++)step(.025)}`);
for(const kind of ['grunt','fast','carrier','brood','jammer']){
 run(`prepare('${kind}');step(.025)`);
 assert.equal(run('game.p.hp'),100,kind+' no instant body damage');
 assert.equal(run('e.melee.phase'),'windup');
 assert.equal(run('cues.filter(x=>x==="melee").length'),1);
 const wind=run('meleeProfile(e).wind'),damage=run('e.damage'),n=Math.floor(wind/.025)-1;
 run(`advance(${n})`);assert.equal(run('game.p.hp'),100,kind+' telegraph entire windup');
 run('advance(2)');assert.equal(run('game.p.hp'),100-damage,kind+' one committed damage');
 assert.equal(run('e.melee.attempted'),true);assert.equal(run('game.taken'),damage);
 const strike=run('meleeProfile(e).strike');run(`advance(${Math.ceil(strike/.025)+2})`);
 assert.equal(run('game.taken'),damage,kind+' no repeated strike');assert.equal(run('e.melee.phase'),'recover');
 run('prepare("'+kind+'");step(.025);game.p.y+=100;advance(35)');assert.equal(run('game.p.hp'),100,kind+' dodged telegraph');
 run('prepare("'+kind+'");step(.025);e.stunUntil=game.t+3;advance(20)');assert.equal(run('game.p.hp'),100);assert.equal(run('e.melee'),null);
 run('prepare("'+kind+'");step(.025);e.x-=20;advance(1)');assert.equal(run('e.melee'),null,kind+' displacement cancel');
 run('prepare("'+kind+'");step(.025);globalThis.mt=game.t;pause();step(.5)');assert.equal(run('game.t'),run('mt'));assert.equal(run('e.melee.phase'),'windup');run('resume();start()');assert.equal(run('game.enemies.length'),0);
}
run('prepare("grunt");step(.025);game.p.hit=10;advance(24)');assert.equal(run('game.taken'),0);assert.ok(run('e.melee.attempted'));
run('prepare("grunt");step(.025);globalThis.original=clearPath;clearPath=()=>false;advance(22)');assert.equal(run('game.p.hp'),100,'wall blocks active attack');run('clearPath=original');
run('prepare("fast",42);step(.025);globalThis.px=e.x;advance(25)');assert.ok(run('e.x-px>20&&e.x-px<=38+.001&&game.p.hp===90'),'physical limited pounce and one damage');
run('prepare("fast",39);step(.025);globalThis.px=e.x;globalThis.originalBlocked=blocked;blocked=(x,y,r)=>x>px+4;advance(25)');assert.ok(run('e.x<=px+4&&game.p.hp===100'),'pounce cannot cross new wall');run('blocked=originalBlocked');
run('prepare("jammer");resetJammer(e,0);step(.025)');assert.ok(run('e.pulseAt>game.t&&!e.melee'),'primary pulse wins priority');run('prepare("jammer");step(.025);e.pulseReadyAt=game.t;step(.025)');assert.ok(run('e.pulseAt>game.t&&!e.melee'),'priority interrupts before melee hit');
run('prepare("grunt");step(.025);e.hp=0;advance(24)');assert.equal(run('game.p.hp'),100);assert.equal(run('game.enemies.length'),0);
run('prepare("grunt");game.enemies.push({...e});advance(23)');assert.equal(run('game.taken'),16,'group uses one global protection window');
run('prepare("grunt");game.enemies=[{x:game.p.x-10,y:game.p.y,r:49,hp:500,secretBoss:true,kind:"secretBoss",damage:18,hit:0}];step(.025)');assert.equal(run('game.p.hp'),82,'approved Archon body hazard unchanged');
run('prepare("grunt");game.p.x=768;game.p.y=570;game.enemies=[];const a=enemy("carrier",{x:900,y:570});a.hp=1;damageEnemy(a,10);game.enemies=game.enemies.filter(e=>e.hp>0);hatchBrood(game);globalThis.broods=game.enemies.filter(e=>e.kind==="brood")');assert.ok(run('broods.length>0&&broods.every(e=>meleeProfile(e).row===3&&e.speed===170&&e.damage===7)'));
const sw=fs.readFileSync('web/sw.js','utf8'),html=fs.readFileSync('web/index.html','utf8');for(const f of ['enemy-melee-poses.png','enemy-melee-vfx.png','enemy-melee-vfx.js']){const token=f==='enemy-melee-poses.png'?'190d154dev129':f.endsWith('.js')?'020d3hostilemotion':'190d166hostile';assert.ok(sw.includes(f+'?v='+token)&&html.includes(f+'?v='+token))}
for(const [f,w,h] of [['enemy-melee-poses.png',480,800],['enemy-melee-vfx.png',384,640]]){const b=fs.readFileSync('web/'+f);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
console.log('Enemy melee: all five committed attacks, no body damage, LOS, locked target dodge, pounce sweep/wall, global guard, stun/displacement, reset/pause, jammer pulse priority, death, brood, boss collision, atlases');
run('prepare("grunt");step(.025);game.t=e.melee.strikeAt;game.dashActive=true;stepEnemyMelee(e,game,.025)');assert.equal(run('game.p.hp'),100,'dash is immune at committed tick');assert.ok(run('e.melee.attempted'));run('game.dashActive=false;game.t+=.025;stepEnemyMelee(e,game,.025)');assert.equal(run('game.p.hp'),100,'one dash-evaded attempt cannot hit again');
