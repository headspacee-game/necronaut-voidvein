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
vm.runInContext(fs.readFileSync('web/ship-world.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/ish-vaal-vfx.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/enemy-special-vfx.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/organic-enemy-warnings.js','utf8'),env);
run(`start('ship');globalThis.coverage=[];let seed=23;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}function inMask(spans,p){return spans.some(b=>p.x>=b[0]&&p.x<b[0]+b[2]&&p.y>=b[1]&&p.y<b[1]+b[3])}
 for(const [kind,room,r,los] of [['jammer',2,176,R],['whisperer',1,83,2],['warden',2,153,2],['choir',1,103,2],['leech',0,77,2]]){
  const o=shipWorld.point(room,{x:660,y:450}),q=organicWarningSnapshot({},o.x,o.y,r,los),spans=specialEnemySight(q);let hit=0,hidden=0,occluded=0,halo=0;
  for(let i=0;i<5000;i++){const a=random()*Math.PI*2,d=Math.sqrt(random())*r,p={x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d};if(blocked(p.x,p.y,R))continue;const actual=clearPath(q,p,los),visual=inMask(spans,p);if(actual){hit++;if(!visual)hidden++}else{occluded++;if(visual)halo++}}
  coverage.push({kind,room,hit,hidden,occluded,halo});
 }
 const origin=shipWorld.point(0,{x:660,y:450}),m={...origin,a:.55},q={range:50,half:55*Math.PI/180},spans=ishSight(m,q.range+2);let hit=0,hidden=0;
 for(let i=0;i<5000;i++){const a=random()*Math.PI*2,d=Math.sqrt(random())*q.range,p={x:m.x+Math.cos(a)*d,y:m.y+Math.sin(a)*d};if(meleeHitArea(m,p,q)){hit++;if(!inMask(spans,p))hidden++}}
 coverage.push({kind:'grunt-sector',room:0,hit,hidden});`);
const coverage=run('coverage');assert.ok(coverage.every(q=>q.hidden===0));assert.ok(coverage.reduce((n,q)=>n+q.hit,0)>10000);console.log('Real warning coverage, exact circle/sector and actual engine LOS',JSON.stringify(coverage));