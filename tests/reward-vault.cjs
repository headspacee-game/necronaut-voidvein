'use strict';
const fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split('const LAB=run')[0];
new Function('require',pre+String.raw`
const timers=[];
env.setTimeout=fn=>timers.push(fn);
env.clearTimeout=()=>{};
run(fs.readFileSync('web/reward-vault.js','utf8'));
run("globalThis.begin=()=>{start('ship');Object.assign(game,{rifle:4,coil:1,pulse:1});game.p.hp=50};begin()");
const yes=s=>assert.equal(run(s),true,s);
run("globalThis.jam=()=>({...game.p,kind:'jammer',jammer:true,hp:0,vaultEligible:true});globalThis.dead=jam();game.enemies.push(dead)");
for(const flag of ['ecoRaised','mini','secretBoss','missionPod','elder'])yes('(()=>{dead.'+flag+'=true;const blocked=!rewardVault.drop(game,dead);delete dead.'+flag+';return blocked})()');
yes('!rewardVault.drop(game,jam())');
for(const key of ['labAttack','labBestiary','labBoss','labShip','labWeapon','qaAttempt'])yes('(()=>{game.'+key+'=true;const blocked=!rewardVault.drop(game,dead);delete game.'+key+';return blocked})()');
run("dead.vaultEligible=false");yes("!rewardVault.drop(game,dead)");
run("dead.vaultEligible=true;dead.hp=1");yes("!rewardVault.drop(game,dead)");
run("dead.hp=0");yes("rewardVault.drop(game,dead)&&!rewardVault.drop(game,dead)");
run("rewardVault.collect(game,()=>.9);rewardVault.advance();rewardVault.advance()");
yes("!rewardVault.drop(game,dead)&&!game.vault");
yes("!rewardVault.collect({...game})");
for(const [r,n] of [[.18,1],[.03,3],[.029,5]]){
 run('begin();game.vault=jam();game.xp=game.xpNeed;game.dashCd=2');
 yes('rewardVault.collect(game,()=>'+r+')');
 yes("mode==='vault'&&!rewardVault.collect(game)");
 run('step(2);rewardVault.advance()');timers.at(-1)();
 assert.ok(run('panel.innerHTML').includes(({1:'ОБЫЧНЫЙ',3:'РЕДКИЙ',5:'ДЖЕКПОТ'})[n]));
 yes("panel.innerHTML.includes('instant')");
 yes('game.t===0&&game.dashCd===2&&Object.keys(game.upgradeCounts).length==='+n);
 yes("Object.values(game.upgradeCounts).every(x=>x===1)&&game.level===1&&!evolved(game,'rifle')&&arsenal(game).length===3");
 run('rewardVault.advance();rewardVault.advance()');
 yes("mode==='upgrade'&&game.level===2&&game.xp===0")
}
run("begin();game.mutations.eye=1;game.vault=jam();let firstRoll=true;rewardVault.collect(game,()=>firstRoll?(firstRoll=false,0):.99)");
timers.at(-1)();
yes("panel.innerHTML.includes('ЛЕГЕНДАРНЫЙ')&&!panel.innerHTML.includes('instant')");
yes("game.rifle===5&&evolved(game,'rifle')&&game.evoNotice.text===recipes.rifle[1]");
run('rewardVault.advance();begin();game.vault=jam();rewardVault.collect(game,()=>0);begin()');
timers.at(-1)();yes("mode==='playing'&&game.rifle===4&&!game.vault&&!game.vaultDropped");
run('Object.assign(game,{rifle:5,coil:5,pulse:5,disc:5});game.p.hp=game.maxHp;game.vault=jam();rewardVault.collect(game,()=>0);rewardVault.advance()');
yes('Object.keys(game.upgradeCounts).length===1&&game.rifle===5&&game.p.hp===game.maxHp');
run('rewardVault.advance();begin();game.artifactContainers.push(jam());game.vault=jam();step(.01)');
yes("mode==='artifact'&&!!game.vault");
run("begin();game.p.hp=0");yes("!rewardVault.drop(game,jam(),()=>0)");
run("begin();globalThis.proc=()=>synergyRecord(game,Object.keys(WEAPON_SYNERGIES)[0],game.p);proc();proc();proc()");
yes('game.synergyFx.at(-1).chain===3');run('game.t+=2;proc()');yes('game.synergyFx.at(-1).chain===1');
run("begin();game.t=40;offerEncounter(game,()=>.51);globalThis.crate=game.encounters.pending;Object.assign(game.p,{x:crate.x,y:crate.y});crate.hold=1.5");
yes("acceptEncounter(game,crate,()=>0)&&rewardVault.cache(game)&&!rewardVault.cache(game)");
run("rewardVault.advance();rewardVault.advance()");
yes("game.p.hp===38&&game.xp===10&&game.level===2&&mode==='upgrade'&&!rewardVault.cache(game)");
const wav=fs.readFileSync('web/vault.wav');
assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal((wav.length-44)/wav.readUInt32LE(28),7.6);
for(const file of ['vault.wav','vault.png','reward-vault.js','reward-vault.css'])assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/'+file+(file==='vault.wav'?'?v=038stable':file==='vault.png'?'?v=037':'?v=038stable')));
// The guitar groove continues beyond the reveal, with headroom on every hit.
for(let j=0;j<7;j++){
 let power=0;
 for(let i=44+j*192000;i<44+(j+1)*192000;i+=2){
  const v=wav.readInt16LE(i)/32768;assert.ok(Math.abs(v)<.96);power+=v*v
 }
 assert.ok(Math.sqrt(power/96000)>.08)
}
run("globalThis.bus=()=>({gain:{setTargetAtTime(v){this.value=v}}});Object.assign(gameAudio,{ctx:{currentTime:0},master:bus(),music:bus(),fx:bus()});gameAudio.update({master:100,music:0,effects:80})");
yes("gameAudio.music.gain.value===0&&gameAudio.fx.gain.value===.8");
`)(require);