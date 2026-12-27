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
const json=s=>JSON.parse(run('JSON.stringify('+s+')'));
vm.runInContext(fs.readFileSync('web/ish-vaal-vfx.js','utf8'),env);
run('globalThis.realBlocked=blocked;globalThis.realClearPath=clearPath;blocked=()=>false;clearPath=()=>true');
function phase(hp,turn=0){
 run('start();game.t=180;game.p.x=600;game.p.y=500;game.moveDir={x:1,y:0};globalThis.b={x:750,y:500,r:45,hp:'+hp+',max:2300,damage:26,hit:0,elder:true,cd:0,turn:'+turn+',marks:[],lanes:[],phase:bossPhase({hp:'+hp+',max:2300}),lost:0};game.boss=b;game.enemies=[b];elderStep(b,game,0)');
}
for(const [hp,count,r] of [[2300,1,83],[1500,2,88],[690,3,88]]){
 phase(hp);assert.equal(run('b.marks.length'),count);
 assert.deepEqual(json('b.marks.map(q=>[q.x,q.y,q.r,q.left,q.total])'),
  [[600,500,r,.95,.95],...(count===2?[[725,500,59,.95,.95]]:count===3?[[475,500,59,.95,.95],[725,500,59,.95,.95]]:[])]);
 run('resolveBossCast(b,game,.949)');assert.equal(run('game.p.hp'),100);assert.equal(run('b.ishMarkFx.length'),0);
 run('resolveBossCast(b,game,.002)');assert.equal(run('game.p.hp'),70);assert.equal(run('b.marks.length'),0);
 assert.equal(run('b.ishMarkFx.length'),count);assert.equal(run('b.recoverUntil'),180.72);
 run('game.t+=.401;resolveBossCast(b,game,0)');assert.equal(run('b.ishMarkFx.length'),0);
}
for(const [hp,count] of [[1500,1],[690,3]]){
 phase(hp,1);assert.equal(run('b.lanes.length'),count);
 assert.deepEqual(json('b.lanes.map(q=>[q.r,q.length,q.left,q.total])'),
  [[24,516,1.03,1.03],...(count===3?[[21,480,1.03,1.03],[21,480,1.03,1.03]]:[])]);
 assert.ok(Math.abs(run('b.lanes[0].a')-Math.PI)<1e-8);
 run('resolveBossCast(b,game,1.029)');assert.equal(run('game.p.hp'),100);
 run('resolveBossCast(b,game,.002)');assert.equal(run('game.p.hp'),75);assert.equal(run('b.beamFx.length'),count);assert.equal(run('b.ishBeamFx.length'),count);
 run('game.t+=.24;resolveBossCast(b,game,0)');assert.equal(run('b.beamFx.length'),0);assert.equal(run('b.ishBeamFx.length'),count);
 run('game.t+=.09;resolveBossCast(b,game,0)');assert.equal(run('b.ishBeamFx.length'),0);
}
run('blocked=(x,y,r)=>x>=102;clearPath=realClearPath;globalThis.wallBeam=bossBeam({x:0,y:0},0,24,520,1.03)');
assert.equal(run('wallBeam.length'),96);
assert.equal(run('beamHit(wallBeam,{x:120,y:0})'),false);
assert.equal(run('beamHit(wallBeam,{x:90,y:38})'),true);
run('blocked=()=>false;clearPath=()=>true');
for(const [hp,turn,n,speed,damage] of [[2300,1,12,255,18],[1500,2,16,255,18],[690,2,20,290,21]]){
 phase(hp,turn);assert.equal(run('b.volley.count'),n);
 run('resolveBossCast(b,game,.679)');assert.equal(run('game.hostileShots.length'),0);
 run('resolveBossCast(b,game,.002)');const shots=json('game.hostileShots');
 assert.equal(shots.length,n*.75);assert.ok(shots.every(s=>s.ishBoss&&s.damage===damage&&s.life===2.7&&s.x===750&&s.y===500));
 const angles=Array.from({length:n},(_,j)=>j).filter(j=>j%4!==2).map(j=>Math.PI+j*2*Math.PI/n);
 for(let i=0;i<shots.length;i++){assert.ok(Math.abs(shots[i].vx-speed*Math.cos(angles[i]))<1e-8);assert.ok(Math.abs(shots[i].vy-speed*Math.sin(angles[i]))<1e-8)}
 assert.equal(run('b.ishVolleyFx.count'),n);
 run('game.t+=.301;resolveBossCast(b,game,0)');assert.equal(run('b.ishVolleyFx'),null);
}
// Shared mini-boss simulation has neither elder tags nor extra cast state.
run('start();globalThis.m={x:500,y:500,mini:true,marks:[{x:0,y:0,r:59,left:.1,total:.1,damage:23}],lanes:[],volley:{a:0,count:7,speed:270,damage:19,left:.1,total:.1,fan:true}};resolveBossCast(m,game,.11,true)');
assert.equal(run('game.hostileShots.length'),7);
assert.ok(run('game.hostileShots.every(q=>q.ishBoss===undefined&&q.damage===19&&q.life===2.7)'));
assert.ok(run('m.ishMarkFx===undefined&&m.ishBeamFx===undefined&&m.ishVolleyFx===undefined'));
assert.equal(run('m.recoverUntil'),1.15);
// The real projectile loop resolves at the original wall/player collision.
run('start();game.spawn=999;game.nextPool=999;game.nextAnomaly=999;game.hostileShots=[{x:game.p.x-30,y:game.p.y,vx:255,vy:0,life:2.7,damage:18,kind:"void",ishBoss:true}];step(.05)');
assert.equal(run('game.p.hp'),82);assert.equal(run('game.hostileShots.length'),0);assert.equal(run('game.ishShotFx.length'),1);
run('pause();const oldTime=game.t;step(.5)');assert.ok(run('game.t===oldTime&&game.ishShotFx.length===1'));
run('resume();step(.30)');assert.equal(run('game.ishShotFx.length'),0);
run('start()');assert.equal(run('game.ishShotFx.length'),0);
run('awaken(game);game.boss.ishMarkFx=[{}];game.boss.ishBeamFx=[{}];game.boss.ishVolleyFx={};game.ishShotFx=[{}];game.defeatedMinis={warden:true};game.boss.hp=1;damageEnemy(game.boss,30);changeDeck(game,1,0)');
assert.ok(run('!game.ishShotFx.length&&!game.boss.ishMarkFx.length&&!game.boss.ishBeamFx.length&&!game.boss.ishVolleyFx'));
vm.runInContext(fs.readFileSync('web/fx.js','utf8'),env);
run('globalThis.elderDraws=0;globalThis.miniDraws=0;drawIshVaalCast=()=>{elderDraws++;return true};drawVoidMark=()=>{miniDraws++};drawBossCast({elder:true,marks:[{}]},0);drawBossCast({mini:true,marks:[{r:1}]},0)');
assert.ok(run('elderDraws===1&&miniDraws===1'));
console.log('Ish-Vaal exact phase counts, radii, delay, damage, beam wall reach, trajectories/gaps, mini isolation, impact and pause/reset/transition verified');

// Real ship fixture regression (Astra): an angular polygon clipped a clear
// target around the central wall because clearPath uses endpoint-dependent n.
vm.runInContext(fs.readFileSync('web/ship-world.js','utf8'),env);
run('blocked=realBlocked;clearPath=realClearPath;start("ship");globalThis.qFix={x:429,y:336,r:88};globalThis.pFix={x:373.7566,y:396.5984}');
assert.equal(run('blocked(pFix.x,pFix.y,R)'),false);
assert.ok(run('clearPath(qFix,pFix,2)&&dist(qFix,pFix)<103'));
run('globalThis.inSight=(spans,p)=>spans.some(([x,y,w,h])=>p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h)');
assert.ok(run('inSight(ishSight(qFix,103),pFix)'), 'actual fixture endpoint must be visible');
for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){
 run('globalThis.nearFix={x:pFix.x+'+dx+',y:pFix.y+'+dy+'}');
 if(run('!blocked(nearFix.x,nearFix.y,R)&&clearPath(qFix,nearFix,2)&&dist(qFix,nearFix)<103'))
  assert.ok(run('inSight(ishSight(qFix,103),nearFix)'),'neighbor of fixture endpoint must be visible');
}
// Sample every three units on the real collision grid, with offsets to
// exercise samples near integer/grid boundaries. Count the conservative
// halo separately from actual danger; no valid endpoint may be hidden.
run('globalThis.checkSight=(q,r,beam=false)=>{ const spans=ishSight(q,r,beam),reach=beam?q.length+r:r; let hit=0,hidden=0,occluded=0,halo=0; for(let y=q.y-reach+.37;y<=q.y+reach;y+=3)for(let x=q.x-reach+.61;x<=q.x+reach;x+=3){  const p={x,y};if(blocked(x,y,R))continue;  const dx=x-q.x,dy=y-q.y;  if(beam){const d=dx*q.dx+dy*q.dy;if(d<0||d>q.length||Math.abs(dx*q.dy-dy*q.dx)>=r)continue}  else if(Math.hypot(dx,dy)>=r)continue;  const actual=beam?beamHit(q,p):clearPath(q,p,2),shown=inSight(spans,p);  if(actual){hit++;if(!shown)hidden++}else{occluded++;if(shown)halo++} } return {hit,hidden,occluded,halo,spans:spans.length};}');
run('globalThis.flatBeam={x:429,y:336,a:0,dx:1,dy:0,length:0,r:24,total:1.03,left:.8};globalThis.flatP={x:429,y:369}');
assert.ok(run('beamHit(flatBeam,flatP)&&inSight(ishSight(flatBeam,39,true),flatP)'),'degenerate wall-blocked beam plane remains visible');
const coverage=[];
for(const q of [{x:429,y:336,r:88},{x:360,y:336,r:88},{x:465,y:390,r:59},{x:660,y:450,r:83}]){
 coverage.push(json('checkSight('+JSON.stringify(q)+','+(q.r+15)+')'));
}
for(const angle of [0,.82,1.58,2.38,3.14,-2.36]){
 coverage.push(json('(()=>{const q=bossBeam({x:429,y:336},'+angle+',24,520,1.03);return checkSight(q,39,true)})()'));
}
assert.ok(coverage.reduce((n,q)=>n+q.hit,0)>2000,'substantial reachable sample set');
assert.ok(coverage.every(v=>v.hidden===0),'all physically hittable samples must remain visible '+JSON.stringify(coverage));
const occ=coverage.reduce((n,v)=>n+v.occluded,0),halo=coverage.reduce((n,v)=>n+v.halo,0);
assert.ok(occ>0&&halo<occ*.65,'conservative halo must not fill the whole occluded area '+JSON.stringify(coverage));
// Collision mask is computed once for a committed geometry.
assert.ok(run('ishSight(qFix,103)===ishSight(qFix,103)'));
console.log('Ish-Vaal real fixture visibility sample coverage:',JSON.stringify({hits:coverage.reduce((n,q)=>n+q.hit,0),hidden:coverage.reduce((n,q)=>n+q.hidden,0),occluded:occ,halo,coverage}));

// Isolated renderer: no full atlas scaling, lines, false geometry, or
// per-frame remap. A full-size textured warning is distinct from strike.
const marks=[],stack=[];
const pen={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},beginPath(){},closePath(){},
 moveTo(...p){marks.push(['point',...p])},lineTo(...p){marks.push(['point',...p])},clip(){marks.push(['clip'])},arc(...v){marks.push(['arc',...v.slice(0,3)])},
 rect(...v){marks.push(['rect',...v])},fillRect(...v){marks.push(['fill',...v,this.fillStyle,this.globalAlpha])},
 drawImage(...v){marks.push(['bitmap',...v,this.globalAlpha])},translate(...v){marks.push(['translate',...v])},rotate(a){marks.push(['rotate',a])},
 stroke(){marks.push(['stroke'])},createPattern(c){return{kind:'decal',c}}};
const doc={createElement(){const c={};c.getContext=()=>({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(a){c.data=a.data}});return c}};
const renderEnv=vm.createContext({ctx:pen,document:doc,R:15,Math,Uint8ClampedArray,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),blocked:()=>false,clearPath:()=>true});
vm.runInContext(fs.readFileSync('web/ish-vaal-vfx.js','utf8'),renderEnv);
const render=s=>vm.runInContext(s,renderEnv);
render('ishFxFrames=Array.from({length:12},(_,i)=>({image:{id:i},w:140,h:140,pixels:new Uint8ClampedArray(140*140*4).fill(255)}))');
const images=()=>marks.filter(v=>v[0]==='bitmap');
function fixed(){
 assert.ok(images().length);
 for(const v of images()){
  assert.ok(Math.abs(v[8]/v[4]-v[9]/v[5])<1e-9,'uniform source scale');
  assert.ok(v[8]<200&&v[9]<200,'not entire hazard stretched');
 }
 assert.ok(!marks.some(v=>v[0]==='stroke'),'no side warning lines');
 assert.equal(pen.globalAlpha,1);assert.equal(stack.length,0);
}
for(const radius of [59,83,88]){
 marks.length=0;render('ishMark({x:200,y:300,r:'+radius+',total:.95,left:.5},1)');
 assert.ok(marks.some(v=>v[0]==='arc'&&v[1]===200&&v[2]===300&&v[3]===radius+15));
 assert.ok(marks.some(v=>v[0]==='fill'&&v[5]?.kind==='decal'));fixed();
 const scale=images()[0][8]/images()[0][4];assert.equal(scale,1.05);
}
marks.length=0;render('ishMark({x:200,y:300,r:88,at:1},1.01,true)');fixed();assert.ok(images().every(v=>v[1].id===1));
marks.length=0;render('ishMark({x:200,y:300,r:88,at:1},1.2,true)');fixed();assert.ok(images().every(v=>v[1].id===2));
const beamCounts=[];for(const length of [96,480,516]){
 marks.length=0;render('ishBeam({x:200,y:300,a:0,r:24,length:'+length+',total:1.03,left:.51},1)');
 assert.ok(marks.some(v=>v[0]==='rect'&&v[1]===0&&v[2]===-39&&v[3]===length&&v[4]===78));
 fixed();beamCounts.push(images().length);assert.ok(images().every(v=>Math.abs(v[8]/v[4]-.72)<1e-9));
}
assert.ok(beamCounts[0]<beamCounts[1]+1&&beamCounts[1]<=beamCounts[2]);
marks.length=0;render('blocked=(x,y,r)=>x>=310;ishBeam({x:200,y:300,a:0,r:24,length:516,total:1.03,left:.51},1)');
assert.ok(render('ishSight({x:200,y:300,a:0,length:516},39,true).every(v=>v[0]+v[2]<=320)'),'conservative cells stop within one tile of the wall');
render('blocked=()=>false');
marks.length=0;render('ishVolley({x:400,y:400},1,{a:0,count:20,gaps:true,left:.34,total:.68})');fixed();assert.equal(images().length,15);
marks.length=0;render('drawIshVaalProjectile({x:200,y:300,vx:255,vy:0,life:2.6},1)');fixed();assert.ok(images().every(v=>v[8]<30),'compact projectiles not oversized');
marks.length=0;render('drawIshVaalShotImpacts({ishShotFx:[{x:200,y:300,a:0,at:1}]},1.1)');fixed();assert.ok(images().every(v=>v[1].id===8));
const png=fs.readFileSync('web/ish-vaal-vfx.png');assert.equal(png.readUInt32BE(16),480);assert.equal(png.readUInt32BE(20),640);
assert.ok(png.includes(Buffer.from('tRNS'))||[4,6].includes(png[25]));
assert.ok(fs.readFileSync('web/sw.js','utf8').includes('/ish-vaal-vfx.png?v=190d137ish'));
assert.ok(fs.readFileSync('web/index.html','utf8').includes('ish-vaal-vfx.js?v=190d140beamreadable'));
console.log('Ish-Vaal generated fragments, native scaling, no side lines, exact hazard clips, visibility, gaps, compact projectiles and precache verified');
