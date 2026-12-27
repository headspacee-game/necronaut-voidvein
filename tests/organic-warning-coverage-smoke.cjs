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
run(`{globalThis.sweepCoverage=[];
 function inCapsule(path,e,p){const x=(p.x-e.x)*path.dx+(p.y-e.y)*path.dy,y=-(p.x-e.x)*path.dy+(p.y-e.y)*path.dx,d=x-clamp(x,path.start,path.length);return Math.hypot(d,y)<=path.r+R+1e-8}
 const q0=shipWorld.point(0,{x:660,y:450}),sh={...q0,kind:'shellback',r:20,attackDir:0,state:'charge',chargeLeft:.38,cd:0,struck:false};
 const target=shipWorld.point(0,{x:800,y:450});Object.assign(game.p,target,{hp:100,hit:0});game.dashActive=false;game.t=10;const warn=enemyAttackPaths(sh,game)[0],origin={...sh};
 if(Math.abs(warn.length-117.8)>1e-7||!inCapsule(warn,origin,target))throw Error('real shellback endpoint is not warned');
 for(let i=0;i<20&&sh.state==='charge';i++){game.t+=.025;shellbackStep(sh,game.p,.025)}
 if(game.p.hp!==78)throw Error('real shellback damage repro failed: '+game.p.hp);
 sweepCoverage.push({kind:'shellback exact retreat',end:sh.x-origin.x,pHP:game.p.hp,warn:warn.length});
 for(const kind of ['shellback','charger','spitter'])for(const room of [0,1,2])for(const a of [0,.37,1.31,2.4,3.8,5.15]){
  const o=shipWorld.point(room,{x:660,y:450}),e={...o,kind,special:kind,r:kind==='shellback'?20:17,attackDir:a};
  if(blocked(e.x,e.y,e.r))continue;
  const paths=enemyAttackPaths(e,{...game,t:80}),speed=kind==='shellback'?310:kind==='charger'?490:285,lifetime=kind==='shellback'?.38:kind==='charger'?.6:1.8;
  let hit=0,hidden=0,wallStops=0;
  for(const path of paths)for(const dt of [.008,.0167,.025]){
   let d=path.start,left=lifetime,done=false;
   for(let j=0;j<300&&!done&&left>1e-7;j++){
    const step=kind==='spitter'?speed*dt:Math.min(dt,left)*speed,n=Math.max(1,Math.ceil(step/(kind==='shellback'?5:6)));left-=dt;
    if(kind==='spitter'&&left<=0)break;
    for(let i=0;i<n;i++){d+=step/n;const x=e.x+path.dx*d,y=e.y+path.dy*d;if(blocked(x,y,path.r)){wallStops++;done=true;break}
     for(const angle of [0,.6,1.57,2.4,3.14,4.7,5.5]){const r=(path.r+R)*.995,p={x:x+Math.cos(angle)*r,y:y+Math.sin(angle)*r};if(blocked(p.x,p.y,R))continue;hit++;if(!inCapsule(path,e,p))hidden++}
    }
   }
  }
  sweepCoverage.push({kind,room,a,hit,hidden,wallStops});
 }}
`);
const sweep=run('sweepCoverage');assert.ok(sweep.slice(1).every(q=>q.hidden===0),JSON.stringify(sweep.filter(q=>q.hidden)));assert.ok(sweep.slice(1).reduce((n,q)=>n+q.hit,0)>10000);assert.ok(sweep.slice(1).some(q=>q.wallStops>0));console.log('Real swept capsule coverage',JSON.stringify({repro:sweep[0],hits:sweep.slice(1).reduce((n,q)=>n+q.hit,0),wallStops:sweep.slice(1).reduce((n,q)=>n+q.wallStops,0),hidden:0}));

run(`{globalThis.fanCoverage=[];const o=shipWorld.point(0,{x:660,y:450});
 for(const [t,wind,recoil,expected] of [[74.1,.68,0,1],[74.32,.68,0,3],[74.4,.68,0,3],[74.30,.68,0,3],[75,.68,0,3],[74.1,.68,74.55,3]]){
  const e={...o,kind:'spitter',special:'spitter',r:17,state:'windup',wind,windTotal:.68,attackDir:0,cd:0,recoilUntil:recoil};
  game.t=t;game.hostileShots=[];const paths=enemyAttackPaths(e,game),initial=paths.length;if(initial!==expected)throw Error('fan warning '+t+' '+initial);
  // Pause is game time frozen; repeated reads must not mutate progress or paths.
  if(enemyAttackPaths(e,game)!==paths||e.wind!==wind||game.t!==t)throw Error('warning advanced paused state');
  while(e.state==='windup'){game.t+=.025;if(!reactionStep(e,game,.025))specialEnemy(e,game,.025)}
  const actual=game.hostileShots.length;if(initial<actual)throw Error('unwarned fan '+t+' '+initial+' '+actual);
  if(actual!==((game.t>=75)?3:1))throw Error('actual projectile count changed');
  fanCoverage.push({t,wind,recoil,initial,actual,release:game.t})
 }
 // Recoil acquired during windup invalidates cached single lane immediately.
 const e={...o,special:'spitter',kind:'spitter',state:'windup',wind:.68,r:17,attackDir:0};game.t=74.1;
 if(enemyAttackPaths(e,game).length!==1)throw Error('early warning');
 e.recoilUntil=74.55;if(enemyAttackPaths(e,game).length!==3)throw Error('recoil not updating fan');
}`);
console.log('Spit fan release-time warning coverage',JSON.stringify(run('fanCoverage')));
