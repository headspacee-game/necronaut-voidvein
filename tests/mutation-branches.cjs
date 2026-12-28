// Run actual level-up handlers with detached buttons retained for stale click checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const el=()=>({
 style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},querySelector(){return el()},insertAdjacentHTML(){},childNodes:[],listeners:{},
 set innerHTML(s){this.markup=s;this.childNodes=[]},get innerHTML(){return this.markup},
 append(b){this.childNodes.push(b)},replaceChildren(...nodes){this.childNodes=nodes},
 addEventListener(k,f){this.listeners[k]=f},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},
 getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700
});
const els=new Map(),env={Math:Object.create(Math),console,performance:{now:()=>1},navigator:{maxTouchPoints:0},
 matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},
 document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement:el,addEventListener(){}},
 addEventListener(){},requestAnimationFrame(){},ranking:{nick:'branch'}};
env.window=env;vm.createContext(env);
const run=s=>vm.runInContext(s,env);
for(const f of ['audio','ink','ship-world','secret-lab','mutation-branches','game'])run(fs.readFileSync('web/'+f+'.js','utf8'));
const pick=s=>{
 const b=els.get('panel').childNodes.find(b=>(b.innerHTML||b.textContent||'').includes(s));
 assert.ok(b,'missing '+s);return b.listeners.click
};
const yes=s=>assert.equal(run(s),true,s);
run('let draws=0;Math.random=()=>{draws++;return .4};function reward(n){game.level=n-1;game.xp=game.xpNeed;levelUp()} start("ship");game.rifle=5;reward(5)');
pick('Третий глаз')();
yes('game.sanity===80&&game.mutations.eye===1&&!game.branches&&evolved(game,"rifle")');
run('reward(10)');
const open=pick('Третий глаз'),other=pick('Чужая плоть'),before=run('draws');
open();other();yes('mode==="upgrade"&&!game.mutations.flesh');
const stale=pick('Колония');pick('Назад')();stale();assert.equal(run('draws'),before);
open();const hunter=pick('Охотник'),colony=pick('Колония');hunter();hunter();colony();other();
yes('game.branches.eye==="hunter"&&game.mutations.eye===2&&game.sanity===60&&evolved(game,"rifle")');
assert.equal(run('draws'),before);
run('reward(15)');pick('Чужая плоть')();run('reward(20)');pick('Чужая плоть')();pick('Панцирь')();
yes('game.maxHp===170&&game.branches.flesh==="shell"&&game.branches.eye==="hunter"');
run('reward(25)');pick('Третий глаз')();yes('mode==="playing"&&game.mutations.eye===3');
run('reward(30)');pick('Стабилизация')();yes('game.stabilizations===1');
run('reward(35)');pick('Пропустить')();yes('game.mutations.eye===3');
for(const [n,eye,hp] of [[5,50,175],[6,57,205],[10,85,325],[11,89,340],[19,121,460]]){
 run('game.mutations.eye=game.mutations.flesh='+n+';game.sanity=10');
 assert.equal(run('thirdEyeBonus(game)'),eye);assert.equal(run('mutationStackTotal(game.mutations.flesh,FLESH_STACK)'),hp);
 run('game.sanity=9.99');assert.equal(run('thirdEyeBonus(game)'),2*eye)
}
run('game.sanity=90;game.coil=1');yes('activeBuild(game).includes("Некронавт")');
run('game.sanity=55');yes('activeBuild(game).includes("Гибрид")');
run('game.sanity=30');yes('activeBuild(game).includes("Мутант")');
run('const p=game.p;const gr={x:p.x+24,y:p.y,hp:100},sp={...gr,x:p.x+55,special:true};game.enemies=[gr,sp]');
yes('mutationBranches.aim(game,gr,90)===sp&&mutationBranches.aim(game,gr,40)===gr');
yes('mutationBranches.factor(game,gr)===.94&&mutationBranches.factor(game,sp)===1.12');
yes('["mini","elder","secretBoss","archonNode","missionPod"].every(k=>mutationBranches.factor(game,{[k]:true})===1)');
run('p.hp=100;hurt(12);game.t=1;p.hit=0;hurt(20);p.hit=0;hurt(20)');
yes('p.hp===56&&game.branches.until===0&&triggerDash()&&game.dashCd===3.3');
run('start("ship");reward(5)');pick('Чужая плоть')();run('reward(10)');pick('Чужая плоть')();pick('Только мутация')();
yes('!game.branches&&game.mutations.flesh===2');
run('reward(15)');pick('Чужая плоть')();pick('Регенератор')();
run('reward(20)');pick('Третий глаз')();run('reward(25)');pick('Третий глаз')();pick('Колония')();
run('game.p.hp=50;game.enemies=[];for(let i=0;i<8;i++)enemy("grunt",{x:game.p.x+12*i,y:game.p.y});const wave=game.enemies;damageEnemy(wave[0],5000)');
yes('wave.filter(q=>q.sporeUntil===4).length===3&&mutationBranches.factor(game,wave[1])===1.16');
run('game.t=2;damageEnemy(wave[1],5000);damageEnemy(wave[1],5000)');
yes('!wave[4].sporeUntil&&game.branches.chain.length===2');
run('damageEnemy(wave[2],5000);damageEnemy(wave[3],5000);damageEnemy(wave[4],5000)');
yes('game.p.hp===55&&game.branches.healAt===12&&game.branches.chain.length===0');
run('hurt(10);mode="paused";step(5);mutationBranches.killed(game,{})');yes('game.p.hp===44&&game.t===2&&game.branches.chain.length===0');
run('mode="playing";game.t=15;game.p.hp=0;mutationBranches.killed(game,{})');yes('game.p.hp===0&&game.branches.chain.length===0');
run('start("ship")');hunter();yes('!game.branches&&!game.mutations.eye&&game.p.hp===100');

// A full burst is capped at max HP, expires and cannot bank free healing.
run('game.branches={flesh:"regen"};game.p.hp=99;for(let i=0;i<4;i++)mutationBranches.killed(game,{})');
yes('game.p.hp===100&&game.branches.healAt===10');
run('game.p.hp=60;game.t=11;mutationBranches.killed(game,{});game.t=18;for(let i=0;i<3;i++)mutationBranches.killed(game,{})');
yes('game.p.hp===60&&game.branches.chain.length===3');
run('game.branches={flesh:"shell"};game.p.hp=20;game.p.hit=0;hurt(12);game.p.hit=0;hurt(20)');
yes('game.p.hp===0');
const atlas=fs.readFileSync('web/mutation-branches.png');
assert.equal(atlas.readUInt32BE(16),atlas.readUInt32BE(20));
assert.ok(atlas.readUInt32BE(16)%2===0&&atlas.readUInt32BE(16)>=128);
assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/mutation-branches.png?v=023a'));
console.log('Mutation branches: real choices, rollback, stale clicks, RNG, stack boundaries, targeting, shield, marks, heal limits and reset passed');
