'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els=new Map();const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},addEventListener(){},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const env={performance:{now:()=>0},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};env.window=env;vm.createContext(env);const run=s=>vm.runInContext(s,env);
for(const f of ['audio','ink','ship-world'])run(fs.readFileSync('web/'+f+'.js','utf8'));run('const ranking={nick:"QA",playerId:"test",save:()=>true,score:()=>0};');for(const f of ['game','mind-vfx'])run(fs.readFileSync('web/'+f+'.js','utf8'));
run('globalThis.prep=(v)=>{start("ship");game.rifle=0;game.spawn=Infinity;game.nextPool=Infinity;game.nextAnomaly=Infinity;game.t=10;game.visionCd=999;setSanity(game,v)}');
for(const [v,ghost,hunter,interval] of [[51,0,false,0],[50,1,false,8],[31,1,false,8],[30,1,false,5],[1,1,false,5],[0,1,true,5]]){
 run(`prep(${v});mindStep(game,0)`);assert.equal(run('game.ghosts.length'),ghost);assert.equal(run('!!game.hunter'),hunter);if(ghost){assert.equal(run('game.ghostAt-game.t'),interval);assert.equal(run('game.ghosts[0].until-game.t'),7);assert.equal(run('mindBornAt.get(game.ghosts[0])'),10)}
}
run('prep(50);game.ghostAt=Infinity;game.ghosts=[{x:game.p.x+28,y:game.p.y,until:20}];mindStep(game,0)');assert.equal(run('game.p.hp'),100);assert.equal(run('game.ghosts.length'),1);
run('game.ghosts[0].x-=.01;mindStep(game,0)');assert.equal(run('game.p.hp'),92);assert.equal(run('game.ghosts.length'),0);assert.equal(run('game.mindFx[0].type'),'phantomHit');
run('prep(50);game.ghostAt=Infinity;game.ghosts=[{x:game.p.x,y:game.p.y,until:20}];game.dashActive=true;mindStep(game,0)');assert.equal(run('game.p.hp'),100);assert.equal(run('game.mindFx[0].type'),'phantomFade');
run('prep(50);game.ghostAt=Infinity;game.ghosts=[{x:game.p.x+200,y:game.p.y,until:10}];mindStep(game,0)');assert.equal(run('game.ghosts.length'),0);assert.equal(run('game.mindFx[0].type'),'phantomFade');
run('prep(0);game.ghostAt=Infinity;game.hunter={x:game.p.x+37,y:game.p.y};mindStep(game,0)');assert.equal(run('game.p.hp'),100);
run('game.hunter.x-=.01;mindStep(game,0)');assert.equal(run('game.p.hp'),82);assert.equal(run('game.mindFx[0].type'),'hunterHit');run('mindStep(game,0)');assert.equal(run('game.mindFx.length'),1,'no repeat while hit immunity');run('setSanity(game,1)');assert.equal(run('game.hunter'),null);assert.equal(run('game.mindFx.at(-1).type'),'hunterFade');
run('prep(50);mindStep(game,0);setSanity(game,51)');assert.ok(run('!game.ghosts.length&&game.mindFx[0].type==="phantomFade"'));
run('prep(50);game.ghostAt=Infinity;game.ghosts=[{x:game.p.x+200,y:game.p.y,until:17}];const old=game.ghosts[0].x;mindStep(game,1);globalThis.delta=old-game.ghosts[0].x');assert.equal(run('delta'),72);assert.equal(run('game.enemies.length'),0);assert.equal(run('targets(game,game.p,400).length'),0);
run('prep(100);spawnAnomaly(game)');assert.ok(run('game.anomaly.r===100&&game.anomaly.type==="rift"&&Math.abs(game.anomaly.arm-game.t-1.15)<1e-8&&game.anomaly.until-game.t===8'));
run('updateAnomaly(game,0)');assert.equal(run('game.p.hp'),100);run('game.t=game.anomaly.arm;updateAnomaly(game,0)');assert.equal(run('game.p.hp'),88);assert.equal(run('game.anomaly.tick-game.t')>0,true);run('game.t=game.anomaly.until;updateAnomaly(game,0)');assert.equal(run('game.anomaly'),null);assert.equal(run('game.mindFx.at(-1).type'),'riftFade');
run('prep(100);spawnAnomaly(game);spawnAnomaly(game);game.t=game.anomaly.arm;game.anomaly.x=game.p.x+150;const x=game.p.x;updateAnomaly(game,.1);globalThis.pull=game.p.x-x');assert.ok(run('Math.abs(pull-4.2)<1e-6&&game.p.hp===100&&game.zoneSlow===1'));
run('game.anomaly.x=game.p.x+79;game.anomaly.y=game.p.y;updateAnomaly(game,.1)');assert.ok(run('game.zoneSlow===.70&&game.p.hp===84'));
run('prep(30);game.visionCd=0;updateAnomaly(game,0)');assert.ok(run('game.visions.length===1&&game.visions[0].left===1&&game.visionCd===4'));run('game.visions[0].x=game.p.x+86.99;updateAnomaly(game,1)');assert.equal(run('game.p.hp'),84);assert.equal(run('game.mindFx[0].type'),'markStrike');
run('prep(30);game.visionCd=0;updateAnomaly(game,0);game.visions[0].x=game.p.x+87;updateAnomaly(game,1)');assert.equal(run('game.p.hp'),100);assert.equal(run('game.mindFx[0].type'),'markStrike');
run('prep(31);game.visionCd=0;updateAnomaly(game,0)');assert.equal(run('game.visions.length'),0);run('setSanity(game,0);game.visionCd=0;updateAnomaly(game,0)');assert.equal(run('game.visionCd'),2.4);run('setSanity(game,31)');assert.equal(run('game.visions.length'),0);assert.equal(run('game.mindFx?.length||0'),0);
run('for(let i=0;i<100;i++)mindRecord(game,"markStrike",{x:i,y:0,r:72});');assert.equal(run('game.mindFx.length'),24);run('game.t+=1;mindExpire(game)');assert.equal(run('game.mindFx.length'),0);
run('start("ship")');assert.equal(run('game.mindFx?.length||0'),0);
// Real generated render: actual circle clips only and no generic strokes; registered texture cells, alpha and context balance.
let images=0,marks=[],stack=[];const pen={globalAlpha:1,filter:'none',save(){stack.push([this.globalAlpha,this.filter])},restore(){[this.globalAlpha,this.filter]=stack.pop()},translate(...a){marks.push(['translate',...a])},rotate(){},beginPath(){},arc(...a){marks.push(['arc',...a])},clip(){marks.push(['clip'])},fill(){},drawImage(...a){marks.push(['sprite',...a.slice(1)])}};
const e2={Image:class{complete=true;constructor(){this.naturalWidth=images===1?640:512;this.naturalHeight=images++===1?480:256}},ctx:pen,Math,R:15,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),settings:{quality:'low'},matchMedia:()=>({matches:false})};vm.createContext(e2);const r=s=>vm.runInContext(s,e2);r(fs.readFileSync('web/mind-vfx.js','utf8'));
assert.ok(r('mindGhostArt(ctx,100,100,0,false,.1)'));assert.ok(r('mindGhostArt(ctx,100,100,.5,true,1)'));assert.ok(marks.some(v=>v[0]==='sprite'&&v[2]>=128));
marks=[];assert.ok(r('mindAnomaly({x:0,y:0,r:100,type:"gravity",arm:1.15,until:8},2)'));assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===185));assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===100));assert.ok(marks.some(v=>v[0]==='sprite'));
marks=[];assert.ok(r('mindMark({x:0,y:0,r:72,left:.5},2)'));assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===72));assert.ok(marks.some(v=>v[0]==='arc'&&v[3]===87));assert.equal(stack.length,0);assert.equal(pen.globalAlpha,1);
assert.equal(r('mindHazardImage.complete=false;mindMark({r:72,left:.5},2)'),false);assert.equal(r('mindEntityImage.complete=false;mindGhostArt(ctx,0,0,0,true)'),false);
const index=fs.readFileSync('web/index.html','utf8'),sw=fs.readFileSync('web/sw.js','utf8');for(const f of ['mind-vfx.js','mind-entities.png','mind-hazards-v2.png','mind-contact-v2.png'])assert.ok(index.includes(f)&&sw.includes(f));for(const [file,w,h] of [['mind-entities.png',512,256],['mind-hazards-v2.png',640,480],['mind-contact-v2.png',512,256]]){const im=fs.readFileSync('web/'+file);assert.equal(im.readUInt32BE(16),w);assert.equal(im.readUInt32BE(20),h)}
console.log('Mind visuals: exact real thresholds, hit/dash, expiry/recovery, gravity pull, contact tolerance, generated clips, bounded effects and fallback passed');
// Generated full coherent frames use fixed cell pivots, square uniform scale,
// exact real clips, deterministic time, not copied edge segments or RNG.
r('mindHazardImage.complete=true;mindEntityImage.complete=true');
for(const [type,row] of [['rift',0],['gravity',1]]){
 marks=[];r(`mindAnomaly({x:0,y:0,r:100,type:'${type}',arm:1.15,until:8},.01)`);const early=marks.filter(q=>q[0]==='sprite'&&q[3]===160&&q[4]===160);assert.ok(early.some(q=>q[1]===0&&q[2]===row*160));
 marks=[];r(`mindAnomaly({x:0,y:0,r:100,type:'${type}',arm:1.15,until:8},1.15)`);const active=marks.filter(q=>q[0]==='sprite'&&q[3]===160&&q[4]===160);assert.ok(active.some(q=>q[1]===320&&q[2]===row*160));assert.ok(active.every(q=>q[7]===q[8]&&q[7]>200));
}
marks=[];r('drawMindGroundFx({t:.01,mindFx:[{type:"markStrike",x:20,y:20,r:72,at:0,until:.34}]})');assert.ok(marks.some(q=>q[0]==='sprite'&&q[1]===320&&q[2]===320));
for(const [type,row,first] of [['phantomHit',0,1],['hunterHit',1,1],['phantomFade',0,2],['hunterFade',1,2]]){
 marks=[];r(`drawMindAir({t:0,ghosts:[],mindFx:[{type:'${type}',x:20,y:20,at:0,until:.44}]})`);assert.ok(marks.some(q=>q[0]==='sprite'&&q[1]===first*128&&q[2]===row*128&&q[3]===128&&q[4]===128));
}
const code=fs.readFileSync('web/mind-vfx.js','utf8');assert.ok(!code.includes('Math.random')&&!code.includes('pixelRing('),'render code may not perturb gameplay RNG or use stock rings');assert.equal(stack.length,0);assert.equal(pen.globalAlpha,1);
console.log('Full generated coherent animation phases, actual-only contact/harmless dissolve, exact clipping, uniform frame geometry and no gameplay RNG consumption verified');
/* Pattern lifetime is context-local and per palette, not per rendered frame. */
r(`globalThis.patternCalls=0; const c1={createPattern(){patternCalls++;return {id:patternCalls}}},c2={createPattern:c1.createPattern};mindMatteTiles.set(0,{});mindMatteTiles.set(1,{});globalThis.patternProof=mindMattePattern(c1,0)===mindMattePattern(c1,0)&&mindMattePattern(c1,1)!==mindMattePattern(c1,0)&&mindMattePattern(c2,0)!==mindMattePattern(c1,0)`);
assert.equal(r('patternProof'),true);assert.equal(r('patternCalls'),3);
/* Baked textured danger stamp has exact outer coverage and is cached.
   This fake raster canvas exercises the real generation algorithm. */
r(`globalThis.stainBuilds=0;globalThis.stainPixels=null;globalThis.document={createElement(){const c={};c.getContext=()=>({drawImage(){},getImageData(){return {data:new Uint8ClampedArray(96*96*4)}},putImageData(im){stainBuilds++;stainPixels=im.data}});return c}};globalThis.stainProof=mindStain(0)===mindStain(0)&&stainBuilds===1`);
assert.equal(r('stainProof'),true);assert.equal(r('stainPixels[3]'),0,'outside exact radial boundary');
assert.ok(r('stainPixels[(48*96+48)*4+3]>0'),'visible floor even at warning start');
assert.ok(r('stainPixels[(48*96+91)*4+3]>stainPixels[(48*96+48)*4+3]'),'broader danger edge reads more strongly');
/* Live surface passes preserve source silhouettes, are cached, and never
   read back the running gameplay canvas. The gravity warp samples exactly
   the existing global tile material, fades at the real radius, and skips
   blended cross-deck regions. */
let layerWrites=0,liveCalls=[],liveStack=[];
const makeRaster=()=>{const c={};const p={drawImage(){},getImageData(x,y,w,h){const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=4){d[i]=70;d[i+1]=170;d[i+2]=135;d[i+3]=255}return {data:d}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(im){c.pixels=im.data;layerWrites++}};c.getContext=()=>p;return c};
const floor=makeRaster();floor.width=floor.height=72;
const live={globalAlpha:1,globalCompositeOperation:'source-over',save(){liveStack.push([this.globalAlpha,this.globalCompositeOperation])},restore(){[this.globalAlpha,this.globalCompositeOperation]=liveStack.pop()},translate(){},rotate(){},drawImage(src,...a){liveCalls.push([this.globalCompositeOperation,src,...a])},beginPath(){},arc(...a){liveCalls.push(['arc',...a])},clip(){},fillRect(){},moveTo(){},lineTo(){},closePath(){}};
let ci=0;
const e3={Image:class{complete=true;constructor(){this.naturalWidth=ci===1?640:512;this.naturalHeight=ci++===1?480:256}},ctx:live,Math,R:15,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),document:{createElement:makeRaster},shipWorld:{zone:()=>0},shipMaterialTile:()=>floor,shipArtTileIndex:()=>0};vm.createContext(e3);const l=s=>vm.runInContext(s,e3);l(fs.readFileSync('web/mind-vfx.js','utf8'));
assert.ok(l('mindSurfaceFrame(2)===mindSurfaceFrame(2)'));assert.equal(layerWrites,3);
assert.ok(l('mindSurfaceStamp(ctx,2,0,0,200,0)'));assert.deepEqual(liveCalls.map(v=>v[0]),['multiply','source-over','screen']);
assert.equal(live.globalCompositeOperation,'source-over');assert.equal(liveStack.length,0);
l('globalThis.q={x:100,y:100,r:100};globalThis.warp=mindGravityWarp(q,0)');assert.ok(l('warp===mindGravityWarp(q,0)'));assert.equal(l('warp.pixels[3]'),0);assert.ok(l('warp.pixels[(48*96+48)*4+3]>0'));assert.equal(l('warp.pixels[(48*96+48)*4]'),70);
l('shipWorld.zone=(x,y)=>x>150?1:0');assert.equal(l('mindGravityWarp(q,0)'),null);
liveCalls=[];l('shipWorld.zone=()=>0;mindGravityDebris(ctx,10,20,0,.7,100,100)');assert.ok(liveCalls.some(v=>v[1]===floor),'real generated deck material sampled for debris');
assert.equal(liveStack.length,0);
const renderer=fs.readFileSync('web/ship.js','utf8'),ground=fs.readFileSync('web/game.js','utf8');assert.ok(renderer.includes('drawMindSurfaceMarks(game)'));assert.ok(ground.includes("if(typeof drawMindSurfaceMarks!=='function')"));
console.log('Anomaly surface: cached source shadow/material/light passes; real deck displacement/chips; protected layer order and exact boundary verified');
