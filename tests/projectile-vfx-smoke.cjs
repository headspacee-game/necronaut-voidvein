'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const draws=[],stack=[];const data=new Uint8ClampedArray(512*384*4);
for(let r=0;r<3;r++)for(let c=0;c<4;c++)for(let y=20;y<100;y++)for(let x=10;x<110;x++)data[((r*128+y)*512+c*128+x)*4+3]=255;
const ctx={globalAlpha:1,filter:'none',save(){stack.push([this.globalAlpha,this.filter])},restore(){[this.globalAlpha,this.filter]=stack.pop()},translate(x,y){draws.push(['translate',x,y])},rotate(){},drawImage(...a){draws.push(['image',...a.slice(1)])},getImageData(){return {data}},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){draws.push(['clip'])}};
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
draws.length=0;assert.equal(run('drawNewFlame(flame,g)'),true);assert.ok(draws.some(d=>d[0]==='clip'));assert.ok(draws.filter(d=>d[0]==='translate').every(d=>d[1]<=150));assert.ok(run('flameFootprint(flame).every(q=>q[0]<=150)'));
run('const enemy={x:100,y:100,burnUntil:2};drawNewBurn(enemy,g);');assert.equal(run('drawNewContact({x:100,y:100,kind:"disc",angle:0},.2,g)'),true);
assert.equal(ctx.globalAlpha,1);assert.equal(ctx.filter,'none');assert.equal(stack.length,0);
assert.equal(run('drawNewContact({kind:"coil"},.2,g)'),false);assert.equal(run('projectileArt.complete=false;projectileCells=null;drawNewBullet(bullet,g)'),false,'legacy fallback');
const index=fs.readFileSync('web/index.html','utf8'),sw=fs.readFileSync('web/sw.js','utf8');for(const file of ['projectile-vfx.js','projectile-vfx.png','evolved-projectile-vfx.png']){assert.ok(index.includes(file));assert.ok(sw.includes(file))}
const png=fs.readFileSync('web/projectile-vfx.png');assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),384);const ev=fs.readFileSync("web/evolved-projectile-vfx.png");assert.equal(ev.readUInt32BE(16),384);assert.equal(ev.readUInt32BE(20),128);
console.log('Mechanical/biotic bitmap variants, collision-limited flame, read-only render events, fade, fallback and preload verified');
