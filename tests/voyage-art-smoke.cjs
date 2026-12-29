'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('web/'+f,'utf8');
const env=vm.createContext({Math,console,W:1536,H:960}),run=s=>vm.runInContext(s,env);
const source=read('game.js');
function section(a,b){const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start);return source.slice(start,end)}
run(section('const centralOutline=','let layoutIndex=0'));
run(section('const gear=','function recipe('));
for(const f of ['sanityPoints','biologicalWeapon','combatAffinity','activeBuild'])run(section('function '+f+'(','\nfunction '));
for(const f of ['ship-world.js','hero.js','voyage-art.js'])run(read(f));
run('const shipWorld=createShipWorld(decks,true);const g={rifle:1,mutations:{},sanity:100,stabilizations:0}');
const skin=s=>run(s+';voyageArt.costume(g)');
assert.equal(skin('g.sanity=100'),null);
assert.equal(skin('g.stabilizations=1'),'suit-tech');
assert.equal(skin('g.sanity=70'),null);
assert.equal(skin('g.abyss=1'),'suit-hybrid');
assert.equal(skin('g.sanity=30.01'),'suit-hybrid');
assert.equal(skin('g.sanity=30'),'suit-infected');
assert.equal(skin('g.sanity=9.99'),'suit-infected');
assert.equal(skin('g.accepted=true'),null);
assert.equal(skin('g.accepted=false;g.sanity=70.01'),'suit-tech');
assert.equal(skin('g.rifle=5;g.mutations.eye=1'),null);
assert.equal(skin('g.sanity=50;g.coil=1'),'suit-hybrid');
for(const face of ['up','down','right','left']){
 const frames=Array.from({length:4},(_,i)=>run(`(()=>{const p=heroFrame('${face}',true,${17*i});voyageArt.dress({textures:{exists:()=>true}},g,p);return p})()`));
 assert.equal(new Set(frames.map(p=>p.key)).size,4);
 assert.ok(frames.every(p=>p.key.startsWith('suit-hybrid')&&p.flip===(face==='left')))
}
const assets=[];
run('voyageArt').load({load:{image:(k,p)=>assets.push(p),spritesheet:(k,p)=>assets.push(p)}});
const sw=read('sw.js'),html=read('index.html');
assert.ok(html.indexOf('voyage-art.js?')>=0&&html.indexOf('voyage-art.js?')<html.indexOf('ship.js?'));
assert.equal(assets.length,9);
for(const p of assets){
 assert.ok(sw.includes('/'+p));
 const b=fs.readFileSync('web/'+p.split('?')[0]);
 assert.equal(b.readUInt32BE(16),p.startsWith('suit')?384:512);
 assert.equal(b.readUInt32BE(20),b.readUInt32BE(16))
}
const world=run('shipWorld'),art=run('voyageArt'),stations=[];
const scene={textures:{exists:()=>true,get:()=>({getSourceImage:()=>({})})},add:{image(x,y,key,f){
 return {x,y,key,visible:true,frame:{name:f},setFrame(n){this.frame.name=n},setOrigin(){return this},setDisplaySize(){return this},setDepth(z){this.z=z;return this}}
}}};
const before=JSON.stringify(world.fixtures);
for(const o of world.fixtures){
 const s=art.station(scene,o);assert.ok(s);stations.push(s);
 assert.equal(s.x,o.x);assert.equal(s.y,o.y+o.r*.48);assert.equal(s.z,o.y+1);
 assert.ok(world.blocked(o.x,o.y,15))
}
assert.equal(stations.filter(s=>s.instrument!=null).length,1);
for(const s of stations.filter(s=>s.instrument!=null)){
 const cycle=new Set();
 for(let i=0;i<80;i++){art.advance(s,i/10);cycle.add(s.frame.name);const f=s.frame.name;art.advance(s,i/10);assert.equal(s.frame.name,f)}
 assert.equal(cycle.size,4);assert.ok([...cycle].every(n=>Math.floor(n/4)===s.instrument))
}
assert.equal(art.station(scene,{x:450,y:1425,r:40}),undefined);
assert.deepEqual(stations.slice(-7).map(s=>[s.key,s.frame.name]),[0,1,2,3,4,5,6].map(i=>['freight',i]));
const lit=stations.filter(s=>s.systemRow!=null);
assert.deepEqual(lit.map(s=>s.systemRow),[0,1,3,2]);
for(const s of lit){
 const frames=new Set();
 if(s.systemRow===2){
  for(const [t,at,f] of [[4,null,8],[4,5,9],[5,5,10],[5.2,5,11],[5.7,5,10],[0,null,8]]){
   art.advance(s,t,{reactorAt:at});assert.equal(s.frame.name,f);frames.add(f)
  }
 }
 for(let i=0;i<60;i++){art.advance(s,i/10);frames.add(s.frame.name);assert.equal(s.frame.name>>2,s.systemRow)}
 assert.equal(frames.size,4)
}
art.prepare({...scene,textures:{exists:k=>k==='systems',get:scene.textures.get}});
const lids=[];env.ctx={save(){},restore(){},drawImage:(img,x)=>lids.push(x)};
assert.ok(art.lid(false)&&art.lid(true));assert.deepEqual(lids,[256,384]);
let stamps=0;env.visibleRect=()=>true;
env.ctx={translate(){},rotate(){},save(){},restore(){},drawImage(img,sx,sy,sw,sh,x,y,w,h){
 assert.ok(this.globalAlpha<.7);assert.ok(!world.lab.overlaps(x+w/2,y+h/2,w/2));stamps++
}};
art.ground(scene);assert.ok(stamps>=30);assert.equal(JSON.stringify(world.fixtures),before);
console.log('Voyage art: real build transitions, evolved weapons, directions, fixture depth, animation clocks, V-07 exclusion and cached sheets passed');
