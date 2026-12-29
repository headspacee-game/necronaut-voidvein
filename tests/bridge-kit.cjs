'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env=vm.createContext({console,Math,Uint8Array});
const evaluate=s=>vm.runInContext(s,env);
const read=file=>fs.readFileSync('web/'+file,'utf8');
const game=read('game.js');
evaluate(game.slice(game.indexOf('const centralOutline='),game.indexOf('let layoutIndex=0')));
for(const file of ['ship-world.js','bridge-kit.js','voyage-art.js'])evaluate(read(file));
const art=evaluate('bridgeKit');
const atlas=fs.readFileSync('web/bridge-kit.png');
assert.deepEqual([atlas.readUInt32BE(16),atlas.readUInt32BE(20),atlas[25]],[512,768,6]);
for(const path of ['bridge-kit.js?v=035','bridge-kit.png?v=032','freight.png?v=034'])assert.ok(read('sw.js').includes('/'+path));
assert.ok(read('index.html').includes('bridge-kit.js?v=035'));
const scene={textures:{exists:()=>true},add:{image(x,y,key,frame){
 return {x,y,key,frame:{name:frame},visible:true,setFrame(n){this.frame.name=n},setOrigin(){return this},setDisplaySize(){return this},setDepth(z){this.z=z;return this}}
}}};
for(const unlocked of [false,true]){
 const world=env.shipWorld=evaluate('createShipWorld(decks,'+unlocked+')');
 const walls=art.build(world);
 assert.ok(walls.filter(q=>q.deck).length>80);
 assert.ok(walls.every(q=>!q.deck||q.cell===12||q.cell===13));assert.equal(walls.some(q=>q.lab),unlocked);
 for(const q of walls){
  // Sample the entire bitmap footprint, including both ends at every mouth.
  const vertical=Math.abs(Math.sin(q.angle))>.5;
  for(let u=-q.w/2+.5;u<q.w/2;u+=2){
   for(let v=-q.h/2+.5;v<q.h/2;v+=2){
    const x=q.x+(vertical?v:u),y=q.y+(vertical?u:v);
    if(!world.blocked(x,y,0))assert.fail('wall on playable floor '+x+','+y)
   }
  }
 }
 const props=world.fixtures.slice(0,7).map(o=>evaluate('voyageArt').station(scene,o));
 assert.equal(new Set(props.map(s=>s.bridgeCell)).size,7);
 for(const [i,s] of props.entries()){
  const o=world.fixtures[i];
  assert.equal(s.key,'bridge-kit');assert.equal(s.x,o.x);assert.equal(s.z,o.y+1);
  assert.equal(s.y,o.y+o.r*.48);
  const frames=new Set();
  for(let j=0;j<90;j++){art.animate(s,j/10);frames.add(s.frame.name)}
  assert.equal(frames.size,2)
 }
 console.log(walls.length,'wall modules outside active floor, 7 active consoles, lab unlocked:',unlocked)
}