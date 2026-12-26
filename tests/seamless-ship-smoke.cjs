'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
for(const dir of ['web','docs']){
 const els=new Map(),env={performance:{now:()=>0},console,Math,Set,Map,navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
 env.window=env;vm.createContext(env);
 const run=s=>vm.runInContext(s,env);
 for(const f of ['audio','ink','ship-world'])run(fs.readFileSync(dir+'/'+f+'.js','utf8'));
 run('const ranking={nick:"QA",playerId:"test",score:()=>0};');
 const source=fs.readFileSync(dir+'/game.js','utf8');run(source);
 assert.match(source,/nick\.focus\(\);return\}selectScenario\(\)/);
 run("start('ship');");
 assert.equal(run('game.seamless&&!!shipWorld'),true);
 // Old machine footprints and new corridor rails use the same world frame.
 assert.equal(run('shipWorld.fixtures.every(q=>blocked(q.x,q.y,R))'),true);
 assert.equal(run('blocked(-400,480,15)||blocked(1900,480,15)||blocked(768,-400,15)'),false);
 assert.equal(run('blocked(-400,760,15)&&blocked(1900,195,15)&&blocked(1070,-400,15)'),true);
 assert.equal(run('shipWorld.rooms.length'),4);
 assert.equal(run('shipWorld.halls.length'),5);
 assert.equal(run('blocked(-1008,-800,15)||blocked(-600,-1092,15)||blocked(2496,-800,15)||blocked(2000,-1092,15)'),false);
 assert.equal(run('blocked(-1210,-800,15)&&blocked(-600,-870,15)&&blocked(2690,-800,15)&&blocked(2000,-1314,15)'),true);
 // Physical walking widths include player radius and the collision sampling margin.
 const widths=run('(()=>{const width=(x,y,dx,dy)=>{let a=0,b=0;while(!blocked(x+dx*a,y+dy*a,R)&&a<600)a++;while(!blocked(x-dx*b,y-dy*b,R)&&b<600)b++;return a+b-1};return [width(-750,480,0,1),width(1500,480,0,1),width(768,-720,1,0),width(-1050,-750,1,0),width(2520,-750,1,0),width(-1050,-474,1,0),width(2660,-1092,0,1)]})()');
 assert.ok(widths.slice(0,2).every(w=>w>=198),'west/east narrowest walking openings: '+widths);
 assert.ok(widths[2]>=330&&widths[3]>=230&&widths[4]>=230,'reactor and outer walking openings: '+widths);
 assert.ok(widths[5]>=365&&widths[6]>=365,'outer bays/turns provide clearance: '+widths);
 // A stationary three-body pack centered on a formerly narrow outer leg does
 // not form a forced wall: the player can go around it on either flank.
 assert.equal(run('(()=>{const x=-1050,y=-750,r=26,pack=[-36,0,36].map(dx=>({x:x+dx,y,r}));return [-96,96].every(dx=>{const p={x:x+dx,y:y-100};for(let i=0;i<50;i++){move(p,0,4,R);if(blocked(p.x,p.y,R)||pack.some(e=>dist(e,p)<R+e.r))return false}return p.y===y+100})})()'),true);
 // Full dash inside a bay, then a dash into its rail must stop on the floor.
 assert.equal(run('(()=>{const g={p:{x:-1120,y:-474},dashLeft:.18,dashDir:{x:1,y:0},trails:[],t:0};dashMove(g,.18);if(Math.abs(g.p.x+990.4)>1||blocked(g.p.x,g.p.y,R))return false;g.p.x=-910;g.dashLeft=.18;g.trails=[];dashMove(g,.18);return g.p.x>-910&&g.p.x<-861&&!blocked(g.p.x,g.p.y,R)})()'),true);
 // Multiple pursuit paths remain reachable from the center and both lanes.
 assert.equal(run('(()=>{const n=navField({x:300,y:-1092});return [-90,0,90].every(dx=>[-750,-474,-1150].every(y=>nearestCell({x:-1050+dx,y},26,n.d)>=0))})()'),true);
 console.log(dir+': physical player passage widths (units): '+widths.join(', '));
 // The navigation flow reaches each station from the start, even across seams.
 assert.equal(run('(()=>{const n=navField(game.p);return [1,2,3].every(id=>nearestCell(stationAt(id),R,n.d)>=0)})()'),true);
 const area=run('(()=>{const A=p=>Math.abs(p.reduce((s,[x,y],i)=>{const [X,Y]=p[(i+1)%p.length];return s+x*Y-y*X},0)/2);const base=decks.reduce((s,d)=>s+A(d.outline),0);let floor=0;for(let y=navY;y<shipWorld.bounds.bottom;y+=12)for(let x=navX;x<shipWorld.bounds.right;x+=12)if(!blocked(x,y,0))floor+=144;const old=base-shipWorld.fixtures.reduce((s,o)=>s+Math.PI*o.r*o.r,0);return floor/old})()');
 assert.ok(area>1.65&&area<2.10,'moderate navigable expansion: '+area);
 run('globalThis.pool={x:780,y:500,until:20};globalThis.gem={x:810,y:500,value:10};globalThis.mob={x:740,y:570,hp:99,r:12,speed:120};game.acidPools.push(pool);game.pickups.push(gem);game.enemies.push(mob);game.moving=true;');
 const walk=(x,y,dx,dy,n,id)=>{
   run('Object.assign(game.p,{x:'+x+',y:'+y+'});');
   assert.ok(run('(()=>{for(let i=0;i<'+n+';i++){const x=game.p.x,y=game.p.y;move(game.p,'+dx+','+dy+',R);shipStep(game,.01);if(game.p.x!==x+'+dx+'||game.p.y!==y+'+dy+')return false}return true})()'),'passage does not warp or block');
   assert.equal(run('layoutIndex'),id);
 };
 walk(768,480,-4,0,410,1);walk(-872,480,4,0,410,0);
 walk(768,520,4,0,408,3);walk(2400,520,-4,0,408,0);
 // A vertical route offset from the solid central shrine.
 walk(706,318,0,-4,285,2);walk(706,-822,0,4,285,0);
 // Outer bypasses go directly to the reactor, never passing through zone zero.
 const bypass=(x,y,dx,n,side)=>{
   run('Object.assign(game.p,{x:'+x+',y:'+y+'});shipStep(game,.01);globalThis.visits=new Set([layoutIndex]);');
   const step=(a,b,k)=>assert.ok(run('(()=>{for(let i=0;i<'+k+';i++){const x=game.p.x,y=game.p.y;move(game.p,'+a+','+b+',R);shipStep(game,.01);visits.add(layoutIndex);if(game.p.x!==x+'+a+'||game.p.y!==y+'+b+')return false}return true})()'));
   step(0,-4,(y+1092)/4);step(dx,0,n);
   assert.equal(run('layoutIndex'),2);assert.equal(run('visits.size===2&&visits.has('+side+')&&visits.has(2)'),true);
   step(-dx,0,n);step(0,4,(y+1092)/4);
   assert.equal(run('layoutIndex'),side);assert.equal(run('visits.size'),2);
 };
 bypass(-1008,288,4,330,1);bypass(2496,336,-4,306,3);
 // The enemy flow grid also connects the bypasses without relying on the hub.
 assert.equal(run('(()=>{const n=navField({x:320,y:-1092});return [[-1008,288],[-1008,-1092],[2496,336],[2496,-1092],[1230,-1092]].every(([x,y])=>nearestCell({x,y},R,n.d)>=0)})()'),true);
 assert.equal(run('game.enemies[0]===mob&&mob.x===740&&game.pickups[0]===gem&&game.acidPools[0]===pool'),true);
 // Rewards do not become free just because the rooms can now be entered early.
 run('Object.assign(game.p,stationAt(1));shipStep(game,1);');assert.equal(run('deckState(game,1).used'),false);
 run('game.defeatedMinis={warden:true};shipStep(game,1);');assert.equal(run('deckState(game,1).used'),true);
 run('game.t=100;globalThis.e=enemy("grunt");');assert.equal(run('!!e&&e.x<0&&!blocked(e.x,e.y,e.r)'),true);
 run('awaken(game);');assert.equal(run('dist(game.p,game.boss)<400&&!blocked(game.boss.x,game.boss.y,game.boss.r)'),true);
 run('menu();');assert.equal(run('shipWorld===null&&layoutIndex===0'),true);
 run("start('ship');");assert.equal(run('layoutIndex===0&&game.acidPools.length===0&&game.pickups.length===0'),true);
 console.log(dir+': all 5 corridors traversed in both directions; walkable area ~'+Math.round((area-1)*100)+'%; shared combat, station gating, navigation and restart OK');
}
