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
// Opening and low value crystals never lose XP; high-value crystals follow the measured curve.
for(const [t,n,expected] of [[0,32,32],[12,32,32],[21,40,38],[30,40,36],[65,40,36],[107.5,40,38],[150,40,40],[300,40,40],[30,24,24],[30,18,18],[30,4,4],[30,28,25]]){
 assert.equal(run(`enemyCrystalValue({xp:${n},kind:'grunt'},{t:${t}})`),expected);
}
for(const flag of ['missionPod','mini','elder','secretBoss','archonNode'])assert.equal(run(`enemyCrystalValue({xp:100,${flag}:true},{t:40})`),100);
run('setup(180);game.t=30;victim.hp=1;victim.xp=32;damageEnemy(victim,100,"rifle")');
yes('game.pickups.length===1&&game.pickups[0].value===29&&game.xp===0&&game.kills===1');
run('setup(180);game.coil=1;game.disc=2;game.t=10;damageEnemy(victim,18,"coil")');yes('!synergyActive(game,"conductor")&&victim.conductiveUntil===undefined');
run('game.coil=2;damageEnemy(victim,18,"coil")');yes('synergyActive(game,"conductor")&&victim.conductiveUntil===11.8');
run('globalThis.other=makeTarget(victim.x+40,victim.y);game.enemies.push(other);game.ready.disc=Infinity;game.discs=[{x:victim.x,y:victim.y,target:victim,seen:new Set(),left:1,power:19,until:20}];globalThis.disc=game.discs[0];fireExtras(game,.025)');
yes('disc.conductorStored&&disc.conductorUsed&&disc.left===1&&disc.target===other&&game.synergyCounts.conductor===1&&victim.conductiveUntil===-Infinity');
run('other.conductiveUntil=12;disc.x=other.x;disc.y=other.y;fireExtras(game,.025)');
yes('game.discs.length===0&&game.synergyCounts.conductor===1&&other.hp<10000');
run('setup(180);game.coil=2;game.disc=2;game.t=10;damageEnemy(victim,18,"coil");globalThis.boss=makeTarget(victim.x+40,victim.y);boss.mini=true;game.enemies.push(boss);game.ready.disc=Infinity;game.discs=[{x:victim.x,y:victim.y,target:victim,seen:new Set(),left:1,power:19,until:20}];fireExtras(game,.025)');
yes('game.discs.length===0&&!game.synergyCounts&&boss.hp===10000');
run('setup(180);game.coil=2;game.disc=2;game.t=10;damageEnemy(victim,18,"coil");game.t=11.81;game.enemies.push(makeTarget(victim.x+40,victim.y));game.ready.disc=Infinity;game.discs=[{x:victim.x,y:victim.y,target:victim,seen:new Set(),left:1,power:19,until:20}];fireExtras(game,.025)');
yes('game.discs.length===0&&!game.synergyCounts');
// A stored conduction charge can rescue a chain that would have ended at
// the original 210 range, but never restores its remaining normal budget.
run('setup(50);game.coil=2;game.disc=2;game.t=10;damageEnemy(victim,18,"coil");globalThis.far=makeTarget(victim.x+230,victim.y);game.enemies.push(far);game.ready.disc=Infinity;game.discs=[{x:victim.x,y:victim.y,target:victim,seen:new Set(),left:3,power:19,until:20}];globalThis.disc=game.discs[0];fireExtras(game,.025)');
yes('disc.conductorUsed&&disc.left===1&&disc.target===far&&game.synergyCounts.conductor===1');
run('far.conductiveUntil=12;disc.x=far.x;disc.y=far.y;fireExtras(game,.025)');yes('!game.discs.length&&game.synergyCounts.conductor===1');
run('setup(50);game.coil=2;game.disc=2;game.t=10;damageEnemy(victim,18,"coil");globalThis.far=makeTarget(victim.x+230,victim.y);game.enemies.push(far);game.ready.disc=Infinity;game.discs=[{x:victim.x,y:victim.y,target:victim,seen:new Set(),left:3,power:19,until:20}];globalThis.pathBefore=clearPath;clearPath=(a,b,r)=>b!==far&&pathBefore(a,b,r);fireExtras(game,.025);clearPath=pathBefore');
yes('!game.discs.length&&!game.synergyCounts&&far.hp===10000');
// Four burning targets hit by a single wave: exactly three receive a +10
// enhanced hit, ordinary wave hit remains once and the mini gets no synergy.
run('setup(30);game.t=10;game.pulse=2;game.flame=2;game.enemies=[30,40,50,60].map(d=>makeTarget(game.p.x+d,game.p.y));globalThis.hot=game.enemies;for(const e of hot){e.burnUntil=12;e.burnNext=11}advance(20,stepTidalWave)');
yes('game.synergyCounts.thermal===3&&game.rings[0].thermalHits===3&&game.rings[0].seen.size===4');
assert.deepEqual(Array.from(run('hot.map(e=>10000-e.hp)')).sort((a,b)=>a-b),[32,42,42,42]);
yes('hot.filter(e=>e.burnUntil<12).length===3');
run('advance(20,stepTidalWave)');yes('game.synergyCounts.thermal===3');
run('setup(30);game.t=10;game.pulse=2;game.flame=1;victim.burnUntil=12;advance(20,stepTidalWave)');yes('10000-victim.hp===32&&!game.synergyCounts');
run('setup(30);game.t=10;game.pulse=2;game.flame=2;victim.burnUntil=12;victim.mini=true;advance(20,stepTidalWave)');yes('!game.synergyCounts&&victim.burnUntil===12');
// Abyss marks actual surviving ordinary hits; one eligible blade cast obtains
// +40% base, cap fourteen, only once, without an extra damaging cast/attack.
run('setup(180);game.t=10;game.blades=2;game.abyss=1;damageEnemy(victim,1,"abyss");globalThis.baseHp=victim.hp;advance(104,stepRangedBlades)');const base=run('baseHp-victim.hp');yes('!game.synergyCounts');
run('setup(180);game.t=10;game.blades=2;game.abyss=2;damageEnemy(victim,1,"abyss");globalThis.baseHp=victim.hp;advance(104,stepRangedBlades)');assert.equal(run('baseHp-victim.hp'),base+8);yes('game.synergyCounts.rupture===1&&victim.abyssScarUntil===-Infinity');
run('setup(180);game.t=10;game.blades=5;game.abyss=2;damageEnemy(victim,1,"abyss");globalThis.cast={power:35};globalThis.extra=bladeSynergyPower(game,cast,victim,0)');yes('extra===14&&bladeSynergyPower(game,cast,victim,0)===0&&cast.ruptureUsed');
run('setup(180);game.t=10;game.blades=2;game.abyss=2;victim.mini=true;damageEnemy(victim,20,"abyss")');yes('victim.abyssScarUntil===undefined');
// Synergy event is bounded, deterministic and readable in equipment, with no
// new random draws or persistent run/previous-level state.
run('setup(180);game.coil=2;game.disc=2;game.flame=2;game.pulse=2;game.t=20;globalThis.oldRandom=Math.random;Math.random=()=>{throw Error("unexpected RNG")};for(let i=0;i<30;i++)synergyRecord(game,"thermal",victim,0); Math.random=oldRandom');
yes('game.synergyFx.length===12&&game.synergyCounts.thermal===30&&activeSynergies(game).length===2&&equipment(game).includes("АКТИВНА")&&equipment(game).includes("Синергии")');
run('pause();globalThis.pausedT=game.t;step(99)');yes('game.t===pausedT');run('resume();setup(180)');yes('!game.synergyFx&&!game.synergyCounts&&activeSynergies(game).length===0');
console.log('Early crystal XP exact boundaries, three II+II synergies, actual disc extra target/wave cap/blade damage, boss exclusion, expiry, no recursion/RNG, UI and reset verified');
