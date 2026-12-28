'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const draws=[],stack=[];const data=new Uint8ClampedArray(512*384*4);
for(let r=0;r<3;r++)for(let c=0;c<4;c++)for(let y=20;y<100;y++)for(let x=10;x<110;x++)data[((r*128+y)*512+c*128+x)*4+3]=255;
const ctx={globalAlpha:1,filter:'none',save(){stack.push([this.globalAlpha,this.filter])},restore(){[this.globalAlpha,this.filter]=stack.pop()},translate(x,y){draws.push(['translate',x,y])},rotate(){},drawImage(...a){draws.push(['image',...a.slice(1)])},getImageData(){return {data}},beginPath(){},moveTo(){},lineTo(){},closePath(){},arc(...v){draws.push(['arc',...v])},clip(){draws.push(['clip'])}};
let images=0;const env={Image:class {complete=true;constructor(){this.naturalWidth=images?384:512;this.naturalHeight=images++?128:384}},document:{createElement(){return {getContext(){return ctx}}}},ctx,Math,settings:{quality:'low'},matchMedia:()=>({matches:false}),blocked:(x,y)=>x>150,clearPath:(f,q)=>q.x<=150,evolved:(g,k)=>!!g.evo};vm.createContext(env);
const run=s=>vm.runInContext(s,env);run(fs.readFileSync('web/projectile-vfx.js','utf8'));
assert.equal(run('projectileFrames().length'),15);assert.equal(run('projectileFrames()[11].x'),394);
run('const bullet={x:100,y:100,vx:620,vy:0,life:.5,pierce:null};const g={t:.05,evo:false};');
for(const pellet of [false,true])for(const evo of [false,true]){
 draws.length=0;run(`bullet.pellet=${pellet};bullet.pierce=${evo?'new Set()':'null'}`);const before=run('JSON.stringify(bullet)');assert.equal(run('drawNewBullet(bullet,g)'),true);assert.equal(run('JSON.stringify(bullet)'),before);
 const row=pellet?(evo?13:5):1;const cell=run(`projectileFrames()[${row}]`);assert.ok(draws.some(d=>d[0]==='image'&&d[1]===cell.x&&d[2]===cell.y));
 assert.ok(draws.some(d=>d[0]==='translate'&&d[1]===100&&d[2]===70));
}
run('const flash={x:28,y:-30,a:0,kind:"shotgun",evo:false,at:0,life:.17};const flame={x:80,y:100,a:0,range:225,evo:true,until:.23};const disc={x:123,y:100,until:2,left:3,seen:new Set()};');
assert.equal(run('drawNewMuzzle(flash,g)'),true);assert.equal(run('drawNewDisc(disc,g)'),true);
draws.length=0;assert.equal(run('drawNewFlame(flame,g)'),true);assert.ok(draws.some(d=>d[0]==='clip'));assert.ok(draws.filter(d=>d[0]==='translate').every(d=>d[1]<=150));assert.ok(draws.some(d=>d[0]==='arc'&&d[1]===80&&d[2]===100&&d[3]===225&&Math.abs(d[5]-d[4]-2*Math.acos(.9))<1e-8));
run('const enemy={x:100,y:100,burnUntil:2};drawNewBurn(enemy,g);');assert.equal(run('drawNewContact({x:100,y:100,kind:"disc",angle:0,life:.30},.2,g)'),true);
assert.equal(ctx.globalAlpha,1);assert.equal(ctx.filter,'none');assert.equal(stack.length,0);
assert.equal(run('drawNewContact({kind:"coil"},.2,g)'),false);assert.equal(run('projectileArt.complete=false;projectileCells=null;drawNewBullet(bullet,g)'),false,'legacy fallback');
const index=fs.readFileSync('web/index.html','utf8'),sw=fs.readFileSync('web/sw.js','utf8');for(const file of ['projectile-vfx.js','projectile-vfx.png','evolved-projectile-vfx.png']){assert.ok(index.includes(file));assert.ok(sw.includes(file))}
const png=fs.readFileSync('web/projectile-vfx.png');assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),384);const ev=fs.readFileSync("web/evolved-projectile-vfx.png");assert.equal(ev.readUInt32BE(16),384);assert.equal(ev.readUInt32BE(20),128);
console.log('Mechanical/biotic bitmap variants, collision-limited flame, read-only render events, fade, fallback and preload verified');
// Real ship geometry regression: exact endpoint-dependent LOS around fixture.
const els=new Map();const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},addEventListener(){},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
const real={performance:{now:()=>0},console,Math,Set,Map,Int16Array,Int32Array,devicePixelRatio:1,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};real.window=real;vm.createContext(real);
const rr=s=>vm.runInContext(s,real);for(const f of ['audio','ink','ship-world'])rr(fs.readFileSync('web/'+f+'.js','utf8'));rr('const ranking={nick:"QA",playerId:"test",save:()=>true,score:()=>0};');for(const f of ['game','ish-vaal-vfx','projectile-vfx'])rr(fs.readFileSync('web/'+f+'.js','utf8'));
rr('start("ship");game.rifle=0;game.flame=1;game.t=.1;Object.assign(game.p,{x:429,y:336});game.enemies=[{x:429+55*Math.cos(2),y:336+55*Math.sin(2),hp:100,r:14},{x:354.9832,y:421.3845,hp:100,r:14}];fireExtras(game,.025);globalThis.f=game.effects[0];globalThis.inSight=(s,p)=>s.some(([x,y,w,h])=>p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h)');
assert.ok(rr('game.enemies.every(e=>e.hp===96&&clearPath(f,e,2))'));assert.ok(rr('game.enemies.every(e=>inSight(ishSight(f,f.range),e))'));assert.equal(rr('f.range'),170);
assert.ok(rr('ishSight(f,f.range)===ishSight(f,f.range)'));
const coverage=rr(`(()=>{let hit=0,hidden=0;for(const r of [170,225])for(const a of [2,.3,-1.2]){const q={x:429,y:336,range:r,a},mask=ishSight(q,r);for(let y=q.y-r+.37;y<=q.y+r;y+=3)for(let x=q.x-r+.61;x<=q.x+r;x+=3){if(blocked(x,y,14)||Math.hypot(x-q.x,y-q.y)>r||Math.cos(Math.atan2(y-q.y,x-q.x)-a)<.9||!clearPath(q,{x,y},2))continue;hit++;if(!inSight(mask,{x,y}))hidden++}}return {hit,hidden}})()`);
assert.ok(coverage.hit>1000&&coverage.hidden===0,JSON.stringify(coverage));console.log('Real flame LOS coverage',coverage);
// Count actual active render events at both 30 and 60 simulation frame rates.
// Contact data is cosmetic; each damage event remains a single established hit.
for(const fps of [30,60]){
 const phases=rr(`(()=>{const dt=1/${fps},count={rifle:0,shotgun:0,contact:0,flameContact:0,flame:0};start("ship");game.rifle=0;game.spawn=Infinity;game.nextAnomaly=Infinity;game.nextPool=Infinity;game.t=.1;
 muzzle(game,'rifle',0);if(game.flashes.length||game.p.weaponKick!==.58)throw Error('rifle muzzle or recoil regression');muzzle(game,'rifle',0,true);if(game.flashes.length||game.p.weaponKick!==.58)throw Error('evolved rifle muzzle or recoil regression');muzzle(game,'shotgun',0);const e={x:868,y:570,hp:100,r:15};game.enemies=[e];damageEnemy(e,20,'disc',0);damageEnemy(e,4,'flame',0);const damage=100-e.hp,flame={k:'flame',x:768,y:570,a:0,range:170,evo:false,until:game.t+.23};game.effects.push(flame);game.enemies=[];
 for(let i=0;i<60;i++){count.rifle+=+game.flashes.some(e=>e.kind==='rifle');count.shotgun+=+game.flashes.some(e=>e.kind==='shotgun');count.contact+=+game.impacts.some(e=>e.kind==='disc');count.flameContact+=+game.impacts.some(e=>e.kind==='flame');count.flame+=+game.effects.includes(flame);step(dt)}return {count,damage}})()`);
 const expected={rifle:0,shotgun:Math.ceil(.26*fps),contact:Math.round(.30*fps),flameContact:Math.ceil(.24*fps),flame:Math.ceil(.23*fps)};
 for(const k of Object.keys(expected))assert.ok(Math.abs(phases.count[k]-expected[k])<=1,JSON.stringify({fps,k,phases,expected}));
 assert.equal(phases.damage,24);console.log('Visible event frames',fps,phases.count,'single combined damage',phases.damage);
}
