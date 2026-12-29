'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const pre=fs.readFileSync('tests/lab-isolation-smoke.cjs','utf8').split("const LAB=run")[0];
// Actual engine and known airlock console geometry, not an invented path.
new Function('require',pre+String.raw`
run('start("ship");game.rifle=0;game.spawn=Infinity;game.nextPool=Infinity;game.nextAnomaly=Infinity;game.coil=1;game.t=48;Object.assign(game.p,{x:1110,y:611});globalThis.a=enemy("grunt",{x:1023,y:757});globalThis.b=enemy("grunt",{x:1197,y:757});Object.assign(a,{x:1023,y:757,hp:300});Object.assign(b,{x:1197,y:757,hp:300})');
assert.ok(run('clearPath(game.p,a,2)&&clearPath(game.p,b,2)&&!clearPath(a,b,2)'));
run('step(.025)');assert.ok(run('a.hp===282&&b.hp===282&&game.arcs.length===2&&game.arcs.every(a=>a.tx!==a.x&&clearPath(a,{x:a.tx,y:a.ty},2))'));assert.ok(run('game.arcs.every(a=>a.x===game.p.x&&a.y===game.p.y)'));
run('start("ship");game.rifle=0;Object.assign(game.p,{x:1110,y:611});globalThis.a=enemy("grunt",{x:1023,y:757});globalThis.b=enemy("grunt",{x:1197,y:757});Object.assign(a,{x:1023,y:757,hp:300});Object.assign(b,{x:1197,y:757,hp:300});choosePower(game,"discharge");powerStep(game)');
assert.ok(run('a.hp===190&&b.hp===190&&game.rings.length===1&&game.rings[0].hits.length===2&&game.rings[0].life===.45'));assert.ok(run('game.rings[0].hits.every(q=>clearPath(game.rings[0],q,2))'));run('powerStep(game)');assert.ok(run('a.hp===190&&b.hp===190&&game.rings.length===1'));
`)(require);
const stamps=[],stack=[],marks=[],p={data:new Uint8ClampedArray(512*128*4)};for(let cell=0;cell<4;cell++)for(let y=16;y<112;y++)for(let x=16;x<112;x++)p.data[(y*512+cell*128+x)*4+3]=255;
const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},translate(x,y){marks.push(['position',x,y])},rotate(){},drawImage(...a){stamps.push(['bitmap',Math.floor(a[1]/128),a[7],a[8],this.globalAlpha])},getImageData(){return p},beginPath(){},arc(...a){marks.push(['circle',...a])},rect(...a){marks.push(['rect',...a])},clip(){marks.push(['clip'])},fillRect(){},fillText(){},stroke(){throw Error('plain stroke')},setLineDash(){throw Error('dashed contour')}};
const e=vm.createContext({ctx,Math,R:15,ARCHON_NODE_REACH:95,fixtures:[],clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),rect(){},Image:class{complete=true;naturalWidth=512;naturalHeight=128},document:{createElement(){return {getContext(){return ctx}}}},organicWeaponReady:()=>true,organicStamp:(...a)=>stamps.push(['arc',...a]),ishClipSight:(...a)=>marks.push(['LOS',...a]),meleeStamp:(...a)=>stamps.push(['melee',...a]),organicWarningTerrain:()=>true,organicCue:()=>true});const v=s=>vm.runInContext(s,e);v(fs.readFileSync('web/visual-clarity.js','utf8'));
assert.equal(v('clarityFrames().length'),4);stamps.length=0;marks.length=0;
assert.ok(v('drawClearShipHazard({x:100,y:120,r:88,arm:1.45,type:"steam"},0)'));assert.ok(marks.some(q=>q[0]==='circle'&&q[3]===103));assert.ok(stamps.some(q=>q[0]==='bitmap'&&q[1]===2));
marks.length=0;stamps.length=0;assert.ok(v('drawClearNodeRange({x:100,y:120},true)'));assert.ok(marks.some(q=>q[0]==='circle'&&q[3]===95));assert.ok(stamps.every(q=>q[1]===3));
marks.length=0;stamps.length=0;assert.ok(v('drawClearRecoveryPool({x:100,y:120,until:20},{t:1})'));assert.ok(marks.some(q=>q[0]==='circle'&&q[3]===46));assert.ok(stamps.every(q=>q[1]===3));
marks.length=0;stamps.length=0;assert.ok(v('drawClearMiniBeam({x:100,y:120,a:0,length:200,r:39,at:1},1.05)'));assert.ok(marks.some(q=>q[0]==='rect'&&q[3]===200&&q[4]===108));assert.ok(marks.some(q=>q[0]==='LOS'&&q[2]===54&&q[3]===true));assert.ok(stamps.some(q=>q[0]==='arc'));
marks.length=0;stamps.length=0;v('drawClearMeleeAccent({x:100,y:120,kind:"brood"},{a:0,at:1},{row:3,wind:.25},{t:1.1})');assert.ok(stamps.some(q=>q[0]==='melee'&&q[4]===94));assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,1);
const png=fs.readFileSync('web/visual-clarity.png');assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),128);for(const file of ['web/index.html','web/sw.js'])assert.ok(fs.readFileSync(file,'utf8').includes('visual-clarity.png?v=190d161dev133'));
console.log('Visual clarity: actual blocked chain reroutes without damage change, immediate discharge targets, exact beam/hazard/node/pool masks and native bitmap cues passed');
