'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const env=vm.createContext({console,Math,Uint8Array});
vm.runInContext(fs.readFileSync('web/deck-art.js','utf8'),env);
vm.runInContext(fs.readFileSync('web/ship-world.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
assert.equal(run('shipArtFloorReady()||shipArtPropsReady()'),false,'missing art leaves old renderer available');
const dimensions=(f,w,h,sha)=>{const a=fs.readFileSync(f);assert.equal(a.readUInt32BE(16),w);assert.equal(a.readUInt32BE(20),h);assert.equal(crypto.createHash('sha256').update(a).digest('hex'),sha)};
dimensions('web/ship-floor.png',144,144,'1237fb46e3be438b2fc45cd1835768673a3564b2cbb5a45e324fe122aa1e0c12');
dimensions('web/ship-props.png',384,512,'1f6e908e3e24aafeb5eb9c8eb108b1459d66f9e4a903ef256039a47b39f9c67c');
run('globalThis.world=createShipWorld(Array.from({length:4},()=>({outline:[[0,0],[1536,0],[1536,960],[0,960]],fixtures:[]})))');
const halls=JSON.parse(run('JSON.stringify(world.halls)'));
const weight=(i,x,y)=>run('shipArtBlendWeight(world.halls['+i+'],'+x+','+y+')');
for(const [i,h] of halls.entries()){
 const b=h.bounds,route=[];
 if(h.elbow){
  const [ex,ey]=h.elbow,sign=h.mouth==='right'?1:-1,end=sign>0?b.right:b.left;
  for(let y=b.bottom;y>=ey;y-=3)route.push([ex,y]);
  for(let x=ex;x!==end;x+=sign*3)route.push([x,ey]);route.push([end,ey]);
  for(const dx of [-120,0,120]){
   assert.equal(weight(i,ex+dx,b.bottom-100),0,'origin overlap pure across the width');
   assert.equal(weight(i,end-sign*90,ey+dx),1,'destination overlap pure across the width');
  }
  // Across each elbow region the spatial blend is continuous in both axes.
  for(let y=ey-195;y<=ey+195;y+=15)for(let x=ex-195;x<=ex+195;x+=15){
   const w=weight(i,x,y);assert.ok(Math.abs(w-weight(i,x+3,y))<.025);assert.ok(Math.abs(w-weight(i,x,y+3))<.025)
  }
 }else if(h.to===2){for(let y=b.bottom;y>=b.top;y-=3)route.push([768,y])}
 else if(h.to===1){for(let x=b.right;x>=b.left;x-=3)route.push([x,480])}
 else{for(let x=b.left;x<=b.right;x+=3)route.push([x,480])}
 const values=route.map(p=>weight(i,...p));
 assert.equal(values[0],0);assert.equal(values.at(-1),1);
 for(let k=1;k<values.length;k++){assert.ok(values[k]+1e-8>=values[k-1],'monotone path '+i);assert.ok(values[k]-values[k-1]<.02,'smooth native increment '+i)}
 const reverse=[...route].reverse().map(p=>weight(i,...p));
 assert.deepEqual(reverse,[...values].reverse(),'direction/camera independent weights');
 assert.ok(values.some(x=>x>.45&&x<.55),'intermediate blended material');
}
for(let x=-42;x<64;x++)for(let y=-26;y<26;y++){
 const v=run('shipArtTileIndex('+x+','+y+')');
 assert.ok(v>=0&&v<9);assert.notEqual(v,run('shipArtTileIndex('+(x+1)+','+y+')'));assert.notEqual(v,run('shipArtTileIndex('+x+','+(y+1)+')'))
}
for(let id=0;id<4;id++)for(let k=0;k<12;k++){const v=run('shipArtPropIndex('+id+','+k+')');assert.equal(Math.floor(v/3),id)}
for(let i=0;i<12;i++){
 const r=JSON.parse(run('JSON.stringify(shipArtPropSource('+i+'))'));
 assert.ok(r.w>0&&r.h>0&&r.x+r.w<=(i%3+1)*128&&r.y+r.h<=(Math.floor(i/3)+1)*128);
}
const html=fs.readFileSync('web/index.html','utf8'),sw=fs.readFileSync('web/sw.js','utf8');
for(const p of ['deck-art.js','ship-floor.png','ship-props.png']){assert.ok(html.includes(p+'?v=190d137shipart'));assert.ok(sw.includes('/'+p+'?v=190d137shipart'))}
const original=fs.readFileSync('web/ship-world.js','utf8');
assert.ok(original.includes('labUnlocked?1800:960')&&original.includes('return {origins,rooms,halls,fixtures,bounds:boundaries,point,zone,blocked,lab,labUnlocked:!!labUnlocked}'));
console.log('Ship art: generated sources, all five smooth spatial routes in both directions, corner continuity, global tile grid, prop family, fallback and preload verified');
