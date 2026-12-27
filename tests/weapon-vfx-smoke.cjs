'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
for(const dir of ['web','docs']){
 const life=dir==='web'?{coil:.60,abyss:.84,lash:.88}:{coil:.42,abyss:.68,lash:.70};
 const marks=[],saved=[];
 const ctx={globalAlpha:1,save(){saved.push(this.globalAlpha)},restore(){this.globalAlpha=saved.pop()},
  setTransform(){},fillRect(...p){marks.push(['rect',...p])},beginPath(){},closePath(){},fill(){},
  moveTo(...p){marks.push(['point',...p])},lineTo(...p){marks.push(['point',...p])}};
 const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},
  addEventListener(){},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},
  offsetWidth:116,querySelector(){return el()},getContext(){return ctx},clientWidth:900,clientHeight:700});
 const els=new Map(),env={performance:{now:()=>0},console,Math,Set,Map,navigator:{maxTouchPoints:0},
  matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},
  document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},
  addEventListener(){},requestAnimationFrame(){}};
 env.window=env;vm.createContext(env);
 const run=s=>vm.runInContext(s,env);
 for(const f of ['audio','ink','ship-world'])run(fs.readFileSync(dir+'/'+f+'.js','utf8'));
 run('const ranking={nick:"QA",playerId:"test",save:()=>true,score:()=>0};');
 for(const f of ['game','fx'])run(fs.readFileSync(dir+'/'+f+'.js','utf8'));
 run(`function prepare(){start('ship');game.spawn=Infinity;game.nextAnomaly=Infinity;game.rifle=0;
  game.enemies=[[862,560],[896,592],[969,570],[1020,570]].map(([x,y])=>({x,y,hp:300,r:15,speed:0,hit:0,damage:0}))}
  prepare();game.coil=1;step(.025);`);
 assert.equal(run('game.arcs.length'),3);
 assert.equal(run('game.coilCd'),2);
 assert.equal(run('game.enemies.slice(0,3).every(e=>e.hp===282&&e.stunUntil>game.t)'),true);
 assert.equal(run('game.enemies[3].hp'),300,'range excludes the distant target');
 assert.equal(run('game.arcs.slice(1).every((a,i)=>a.x===game.arcs[i].tx&&a.y===game.arcs[i].ty&&a.sourceOffset===game.arcs[i].hitOffset)'),true);
 run(`globalThis.bolt={...game.arcs[0],life:${life.coil}};drawElectricalArc(bolt,game.t)`);
 assert.ok(marks.some(([op,x,y])=>op==='rect'&&Math.abs(x-run('bolt.x'))<=4&&Math.abs(y-run('bolt.y+bolt.sourceOffset'))<=4),'arc begins at the firing origin');
 assert.ok(marks.some(([op,x,y])=>op==='rect'&&Math.abs(x-run('bolt.tx'))<=4&&Math.abs(y-run('bolt.ty+bolt.hitOffset'))<=4),'arc reaches the actual hit point');
 assert.equal(ctx.globalAlpha,1,'arc preserves canvas opacity');
 const initialBolt=JSON.stringify(marks);marks.length=0;run('drawElectricalArc(bolt,game.t+.06)');
 assert.notEqual(JSON.stringify(marks),initialBolt,'discharge changes shape in flight');
 run('globalThis.coilHP=game.enemies[0].hp;for(let i=0;i<11;i++)step(.025)');assert.equal(run('game.arcs.length'),3,'arc remains visible after old lifetime');assert.equal(run('game.enemies[0].hp===coilHP'),true,'arc tail does not repeat damage');
 run(`for(let i=0;i<${Math.ceil(life.coil/.025)};i++)step(.025)`);assert.equal(run('game.arcs.length'),0,'transient arcs expire');
 run('prepare();game.abyss=1;fireExtras(game,.025)');
 assert.equal(run('game.effects.length'),3);
 assert.equal(run('game.enemies.slice(0,3).every(e=>e.hp===254)'),true);
 assert.equal(run('game.enemies[3].hp'),300,'abyss retains target limit');
 assert.equal(run('game.sanity'),98);
 run('globalThis.f=game.effects[0];'); marks.length=0;
 run('drawOrganicLash(f,f.at)');
 assert.ok(marks.some(([op,x,y])=>op==='rect'&&Math.abs(x-run('f.tx'))<=4&&Math.abs(y-run('f.ty+f.hitOffset'))<=4),'lash tip arrives on the same frame as the hit');
 const full=Math.max(...marks.map(([,x])=>x));marks.length=0;run('drawOrganicLash(f,f.at+.20)');
 assert.ok(marks.some(([op,x,y])=>op==='rect'&&Math.abs(x-run('f.tx'))<=4&&Math.abs(y-run('f.ty+f.hitOffset'))<=4),'extended contact remains on target');
 marks.length=0;run('drawOrganicLash(f,f.at+.61)');
 assert.ok(Math.max(...marks.map(([,x])=>x))<full-15,'lash retracts toward the source');
 assert.equal(ctx.globalAlpha,1,'lash preserves canvas opacity');
 assert.equal(run('f.until-f.at'),life.abyss);run('globalThis.abyssHP=game.enemies[0].hp;game.t=f.at+.45;fireExtras(game,.025)');assert.equal(run('game.effects.length'),3,'abyss persists after old lifetime');assert.equal(run('game.enemies[0].hp===abyssHP'),true,'Abyss tail does not repeat damage');
 run('game.t=f.until+.01;fireExtras(game,.025)');assert.equal(run('game.effects.length'),0);
 for(let lv=1;lv<=5;lv++){
  run(`prepare();game.coil=${lv};step(.025)`);
  assert.ok(run(`game.arcs.length===3&&game.enemies.slice(0,3).every(e=>e.hp===${300-(18+(lv-1)*6)})&&game.coilCd===2`),'arc level damage, target count and cooldown unchanged');
  run(`prepare();game.abyss=${lv};fireExtras(game,.025)`);
  assert.ok(run(`game.effects.length===3&&game.enemies.slice(0,3).every(e=>e.hp===${300-(34+lv*12)})&&game.sanity===98&&game.ready.abyss===2.6`),'Abyss level damage, cost and cooldown unchanged');
 }
 run('prepare();game.coil=1;game.artifacts.arcRelic=true;Object.assign(game.enemies[3],{x:game.enemies[0].x,y:game.enemies[0].y+8});step(.025)');assert.equal(run('game.arcs.length'),4,'four existing artifact chain links');
 run('globalThis.oldTime=game.t;globalThis.oldLife=game.arcs[0].life;pause();step(.2)');assert.ok(run('game.t===oldTime&&game.arcs[0].life===oldLife'));run('resume()');
 run('prepare();game.accepted=true;game.lashAt=0;mindStep(game,.025)');
 assert.equal(run('game.effects.length'),2);assert.equal(run('game.lashAt-game.t'),3);assert.equal(run('game.effects[0].duration'),life.lash);
 run('game.t=.50;fireExtras(game,.025)');assert.equal(run('game.effects.length'),2);
 run(`game.t=${life.lash+.01};fireExtras(game,.025)`);assert.equal(run('game.effects.length'),0);
 run('start("ship")');assert.equal(run('game.effects.length+game.arcs.length'),0,'new run clears weapon effects');
}
console.log('Arc chain and abyss combat unchanged; impact anchors, animated branches, retraction, expiry and restart verified in web/docs');
