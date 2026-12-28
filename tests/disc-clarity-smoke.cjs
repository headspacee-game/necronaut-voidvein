
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const draws=[],stack=[];let reduced=false,allow=true;
const img={data:new Uint8ClampedArray(384*128*4)};
for(let c=0;c<3;c++)for(let y=16;y<112;y++)for(let x=16;x<112;x++)img.data[(y*384+c*128+x)*4+3]=255;
const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},translate(x,y){draws.push(['translate',x,y])},rotate(a){draws.push(['rotate',a])},drawImage(...a){draws.push(['bitmap',Math.floor(a[1]/128),a[7],a[8],this.globalAlpha])},getImageData(){return img}};
const env=vm.createContext({ctx,Math,WeakMap,Image:class{complete=true;naturalWidth=384;naturalHeight=128},document:{createElement(){return {getContext(){return ctx}}}},settings:{quality:'high'},clearPath:()=>allow,projectileReduced:()=>reduced});
const run=s=>vm.runInContext(s,env);run(fs.readFileSync('web/disc-clarity-vfx.js','utf8'));
assert.equal(run('clearDiscFrames().length'),3);draws.length=0;
run('globalThis.d={x:100,y:100,target:{x:200,y:100},seen:new Set(),left:3,until:2};globalThis.g={t:0};drawClearDisc(d,g)');
assert.equal(draws.filter(q=>q[0]==='bitmap'&&q[1]===0).length,1);assert.equal(draws.filter(q=>q[0]==='bitmap'&&q[1]===1).length,0,'no invented path at first frame');
draws.length=0;run('d.x=119;g.t=.025;drawClearDisc(d,g);d.x=138;g.t=.05;drawClearDisc(d,g)');
assert.equal(draws.filter(q=>q[0]==='bitmap'&&q[1]===0).length,2);assert.ok(draws.some(q=>q[0]==='bitmap'&&q[1]===1));assert.ok(draws.some(q=>q[0]==='rotate'&&q[1]===.525));
draws.length=0;run('d.target={x:138,y:200};d.y=119;g.t=.075;drawClearDisc(d,g)');
assert.equal(draws.filter(q=>q[0]==='bitmap'&&q[1]===0).length,1,'one wheel even after redirect');assert.ok(!draws.some(q=>q[0]==='rotate'&&Math.abs(q[1]-Math.PI/2)<.001),'omit cross-target chord');
assert.ok(draws.some(q=>q[0]==='bitmap'&&q[1]===1),'retain earlier genuine segment');
draws.length=0;run('d.y=138;g.t=.09;drawClearDisc(d,g)');assert.ok(draws.some(q=>q[0]==='rotate'&&Math.abs(q[1]-Math.PI/2)<.001),'next genuine vertical leg');
draws.length=0;run('d.seen.add(d.target);d.y=149;g.t=.10;drawClearDisc(d,g)');assert.ok(!draws.some(q=>q[0]==='translate'&&q[1]===138&&q[2]===127),'omit chord around seen-count change');
assert.ok(run('clearDiscTracks.get(d).length<=5'));
const before=run('JSON.stringify(d)');draws.length=0;run('drawClearDisc(d,g)');assert.equal(run('JSON.stringify(d)'),before);
allow=false;draws.length=0;run('d.y=160;g.t=.11;drawClearDisc(d,g)');assert.equal(draws.filter(q=>q[0]==='bitmap'&&q[1]===1).length,0,'blocked trail omitted');allow=true;
draws.length=0;run('d.x=400;g.t=.125;drawClearDisc(d,g)');assert.equal(draws.filter(q=>q[0]==='bitmap'&&q[1]===1).length,0,'teleport resets trail');
reduced=true;draws.length=0;run('d.x=419;g.t=.150;drawClearDisc(d,g)');assert.ok(draws.every(q=>q[0]!=='bitmap'||q[1]===0));assert.ok(draws.some(q=>q[0]==='rotate'&&q[1]===0));reduced=false;
draws.length=0;assert.equal(run('drawClearDiscContact({x:100,y:100,angle:0,life:.30},.1)'),true);assert.ok(draws.some(q=>q[0]==='bitmap'&&q[1]===2));assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,1);
run('clearDiscArt.complete=false;clearDiscCells=null');assert.equal(run('drawClearDisc(d,g)'),false,'old render fallback');
const sw=fs.readFileSync('web/sw.js','utf8'),html=fs.readFileSync('web/index.html','utf8');for(const f of ['disc-clarity-vfx.png','disc-clarity-vfx.js']){const v=f.endsWith('.js')?'190d166weaponcinema':'190d158dev130final';assert.ok(sw.includes(f+'?v='+v)&&html.includes(f+'?v='+v))}
const png=fs.readFileSync('web/disc-clarity-vfx.png');assert.equal(png.readUInt32BE(16),384);assert.equal(png.readUInt32BE(20),128);
console.log('Disc visual: one wheel, real cached path segments, actual ricochet turn, reduced motion, blocked/teleport reset, single contact spark and fallback passed');
