'use strict';
// A single optional encounter. Its state never participates in the ordinary
// boss gate, wave schedule, score, or persistent unlocks.
const SECRET_BOSS_NAME='Нулевой Архонт';
const SECRET_BOSS_HP=1550;
const SECRET_ARCHON_CELL=224,SECRET_ARCHON_SIZE=208;
let secretBossAtlas=typeof Image==='function'?new Image():null;
if(secretBossAtlas)secretBossAtlas.src='secret-archon.png?v=190d124archon';
function drawSecretBossAtlas(b,t){
 const image=secretBossAtlas,cell=SECRET_ARCHON_CELL,size=SECRET_ARCHON_SIZE;
 if(!image?.complete||image.naturalWidth!==cell*2||image.naturalHeight!==cell)return false;
 const frame=secretCoreOpen(b,t)?1:0;
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,frame*cell,0,cell,cell,-size/2,-101,size,size);
 return true;
}
const secretRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const secretLabRoom=(world,p)=>!!world?.lab?.contains?.(p.x,p.y);
function isCurrentSecretBoss(g,b){
 return !!(b?.secretBoss&&b===g.secretBoss&&!g.secretLabDefeated&&shipWorld?.labUnlocked&&secretLabRoom(shipWorld,g.p));
}
function secretCoreOpen(b,t){
 return b.recoverUntil>t;
}
function createSecretBoss(g,world){
 const c=world.lab.center;
 return {x:c.x,y:c.y,r:49,hp:SECRET_BOSS_HP,max:SECRET_BOSS_HP,secretBoss:true,kind:'secretBoss',damage:18,hit:0,turn:0,phase:1,cd:1.55,cast:null,dir:-Math.PI/2,recoverUntil:0};
}
function defeatSecretBoss(g,b){
 if(!isCurrentSecretBoss(g,b)||b.hp!==0)return false;
 g.secretLabDefeated=true;b.cast=null;g.secretBoss=null;
 g.evoNotice={text:'Архонт уничтожен · эвакуируйте образец памяти',until:g.t+4};
 burst(b.x,b.y,'#90d8df',24);sfx('kill');
 return true;
}
function secretLine(b,a,width){
 return {a,dx:Math.cos(a),dy:Math.sin(a),width,length:550};
}
function secretBossCast(b,p){
 const a=Math.atan2(p.y-b.y,p.x-b.x);
 const enraged=b.hp<=b.max*.45,turn=b.turn++%3;
 if(turn===0){
  // The head draws one fixed direction; it cannot track the player during aim.
  return {kind:'rake',lines:[secretLine(b,a,42)],left:1.1,total:1.1,damage:24};
 }
 if(turn===1){
  // The core snapshots the target distance, leaving safe ground both sides.
  return {kind:'pressure',radius:Math.max(108,Math.min(390,secretRange(b,p))),width:42,left:1.25,total:1.25,damage:20};
 }
 const lines=[0,2*Math.PI/3,4*Math.PI/3].map(d=>secretLine(b,a+d,enraged?41:35));
 return {kind:'spokes',lines,left:1.2,total:1.2,damage:22};
}
function secretBossCastHit(b,q,p){
 if(q.kind==='pressure')return Math.abs(secretRange(b,p)-q.radius)<=q.width;
 return q.lines.some(l=>{
  const x=p.x-b.x,y=p.y-b.y,along=x*l.dx+y*l.dy,across=x*l.dy-y*l.dx;
  // Flat-ended capsule footprint; exact canvas line length and width.
  return along>=0&&along<=l.length&&Math.abs(across)<=l.width;
 });
}
function stepSecretBoss(g,dt){
 const world=shipWorld;
 if(!world?.labUnlocked||g.secretLabDefeated)return;
 const inside=secretLabRoom(world,g.p);
 let b=g.secretBoss;
 if(!inside){
  if(b){
   // A retreat is allowed at any moment. Crossing the chamber threshold
   // ends the encounter and heals the specimen before the next attempt.
   b.cast=null;
   g.enemies=g.enemies.filter(e=>e!==b);
   g.discs=g.discs.filter(d=>d.target!==b);
   g.secretBoss=null;
   g.evoNotice={text:'Образец восстановится до следующего входа',until:g.t+3};
  }
  return;
 }
 if(!b){
  // Commit to the fight by approaching the chamber, not by opening the door.
  // Separation from the actual door also ensures a fair withdrawal route.
  if(secretRange(world.lab.center,g.p)>315)return;
  b=g.secretBoss=createSecretBoss(g,world);
  g.enemies.push(b);
  g.evoNotice={text:SECRET_BOSS_NAME+' · ядро открывается после удара',until:g.t+4};
  sfx('warning');
 }
 if(b.hp<=0)return;
 // Some legacy ordinary-boss transitions filter the enemy array. Preserve
 // this unique specimen if the player is still in its room.
 if(!g.enemies.includes(b))g.enemies.push(b);
 b.dir=Math.atan2(g.p.y-b.y,g.p.x-b.x);
 const phase=b.hp<=b.max*.45?2:1;
 if(phase!==b.phase){b.phase=phase;sfx('anomaly')}
 if(b.cast){
  const q=b.cast;
  if(q.fired){
   q.flash-=dt;
   if(q.flash<=0)b.cast=null;
   return;
  }
  q.left-=dt;
  if(q.left<=0){
   q.left=0;q.fired=true;q.flash=.29;
   b.recoverUntil=g.t+1.5;
   b.cd=phase===2?1.18:1.55;
   if(secretBossCastHit(b,q,g.p)&&clearPath(b,g.p,3))hurt(q.damage);
   sfx(q.kind==='pressure'?'pulse':'anomaly');g.shake=Math.max(g.shake,.10);
  }
  return;
 }
 b.cd-=dt;
 if(b.cd<=0){
  b.cast=secretBossCast(b,g.p);sfx('warning');
 }
}
function secretLabClip(){
 // The chamber is a simple authored rectangle. Clipping avoids visual leaks
 // into the access corridor and the surrounding unwalkable void.
 const room=shipWorld?.lab?.room,poly=room?.outline??(Array.isArray(room)?room:null);
 if(poly?.length){
  ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
 }else{
  const c=shipWorld.lab.center;
  ctx.beginPath();ctx.rect(c.x-350,c.y-330,700,660);ctx.clip();
 }
}
function drawSecretLabEffects(g){
 const b=g.secretBoss,q=b?.cast;
 if(!b||b.hp<=0||!q)return;
 const charge=q.fired?1:1-Math.max(0,q.left/q.total),solid=q.fired;
 ctx.save();secretLabClip();
 ctx.lineCap='butt';
 const fill=solid?'#ebd7f0bc':'#b070cf38',edge=solid?'#f4f6ed':'#eda9e7';
 const marker=solid?'#fff5ff':'#efd4f8';
 if(q.kind==='pressure'){
  ctx.beginPath();ctx.arc(b.x,b.y,q.radius,0,Math.PI*2);ctx.strokeStyle=fill;ctx.lineWidth=q.width*2;ctx.stroke();
  ctx.strokeStyle=edge;ctx.lineWidth=3;
  for(const r of [q.radius-q.width,q.radius+q.width]){
   ctx.beginPath();ctx.arc(b.x,b.y,r,0,Math.PI*2);ctx.stroke();
  }
  ctx.beginPath();ctx.strokeStyle=marker;ctx.lineWidth=5;ctx.arc(b.x,b.y,q.radius,-Math.PI/2,-Math.PI/2+charge*Math.PI*2);ctx.stroke();
 }else{
  for(const l of q.lines){
   const x=b.x+l.dx*l.length,y=b.y+l.dy*l.length,nx=-l.dy*l.width,ny=l.dx*l.width;
   ctx.beginPath();ctx.moveTo(b.x+nx,b.y+ny);ctx.lineTo(x+nx,y+ny);ctx.lineTo(x-nx,y-ny);ctx.lineTo(b.x-nx,b.y-ny);ctx.closePath();
   ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke();
   ctx.strokeStyle=marker;ctx.lineWidth=solid?8:4;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+l.dx*l.length*charge,b.y+l.dy*l.length*charge);ctx.stroke();
   if(!solid){
    // Broken herringbone texture communicates direction without relying on color.
    ctx.strokeStyle='#e2b2e8b0';ctx.lineWidth=2;
    for(let d=62;d<l.length;d+=54){
     ctx.beginPath();ctx.moveTo(b.x+l.dx*(d-8)-l.dy*12,b.y+l.dy*(d-8)+l.dx*12);ctx.lineTo(b.x+l.dx*(d+7),b.y+l.dy*(d+7));ctx.lineTo(b.x+l.dx*(d-8)+l.dy*12,b.y+l.dy*(d-8)-l.dx*12);ctx.stroke();
    }
   }
  }
 }
 ctx.restore();
}
function secretPoly(points,color){
 ctx.fillStyle=color;ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();ctx.fill();
}
function drawSecretBoss(g){
 const b=g.secretBoss;if(!b||b.hp<=0)return;
 const c=4,t=g.t,hit=b.hit>0,open=secretCoreOpen(b,t);
 const block=(x,y,w,h,color)=>rect(x*c,y*c,w*c,h*c,color);
 const poly=(points,color)=>secretPoly(points.map(([x,y])=>[x*c,y*c]),color);
 ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));
 // Orthographic asymmetric hull: a blackened head, hard plated mantle, one
 // fused cable arm and a segmented throat. No humanoid torso or wings.
 ctx.fillStyle='#05090d88';ctx.beginPath();ctx.ellipse(4,17,71,43,0,0,Math.PI*2);ctx.fill();
 if(!drawSecretBossAtlas(b,t)){
 const sway=Math.round(Math.sin(t*4.4)*1.5),charge=b.cast&&!b.cast.fired;
 const tips=[[-10,7,-15,14],[-7,10,-10,19],[-3,11,-4,20],[2,11,5,19],[7,10,12,16],[10,7,18,11]];
 for(let i=0;i<tips.length;i++){
  const [x,y,ex,ey]=tips[i],dx=x<0?-1:1,ty=ey+((i%2)?sway:-sway);
  poly([[x-2,y],[x+2,y],[x+dx*3,ty-6],[ex+1,ty],[ex-1,ty],[x-dx*2,ty-4]],'#071013');
  poly([[x-1,y],[x+1,y],[x+dx*2,ty-6],[ex,ty-1],[ex-1,ty-2],[x,ty-5]],i%2?'#425d63':'#52665e');
  block(x+dx,ty-7,1,2,'#8b8b73');
 }
 // Left folded carapace with heavy riveted ribs, right fused cable claw.
 poly([[-17,-10],[-13,-16],[-6,-15],[-1,-10],[-4,-3],[-13,3],[-21,1],[-22,-5]],'#060c11');
 poly([[-19,-10],[-12,-14],[-7,-13],[-5,-8],[-9,-3],[-17,-1],[-20,-5]],'#344852');
 poly([[-17,-10],[-13,-12],[-10,-10],[-14,-8],[-18,-6]],'#69817c');
 poly([[11,-17],[19,-13],[21,-5],[18,1],[25,8],[23,14],[18,11],[15,5],[11,1],[8,-7]],'#081014');
 poly([[12,-14],[17,-12],[19,-5],[15,-1],[18,4],[22,9],[22,11],[17,8],[13,3],[10,-5]],'#695c53');
 poly([[14,-13],[16,-11],[16,-7],[13,-4],[11,-6]],'#a59a7d');
 block(18,3,2,2,'#253d42');block(20,7,2,3,'#87a5a1');block(23,10,2,2,'#45e0e0');
 poly([[-14,-12],[-9,-18],[-3,-21],[5,-20],[11,-15],[15,-9],[15,1],[10,7],[7,12],[-6,12],[-11,7],[-15,0]],'#070e12');
 poly([[-12,-12],[-8,-17],[-2,-19],[4,-18],[9,-14],[13,-8],[13,0],[8,7],[5,10],[-5,10],[-9,6],[-13,-1]],hit?'#8faaa5':'#3e5b61');
 poly([[-12,-10],[-6,-16],[0,-17],[-2,-10],[-8,-7],[-10,2],[-12,0]],'#657b72');
 poly([[5,-16],[10,-12],[12,-7],[8,-5],[3,-8],[0,-4],[-1,-9]],'#839389');
 poly([[11,-3],[8,1],[5,2],[5,7],[9,5],[12,0]],'#253b45');
 block(-10,-13,2,1,'#a4ac90');block(-7,-16,3,1,'#9b9d82');block(7,-13,2,1,'#bdbaa3');
 block(-11,-4,1,4,'#203742');block(11,-5,1,4,'#203742');
 for(let i=0;i<9;i++){
  const x=((i*7+5)%19)-9,y=((i*11+4)%18)-10;
  block(x,y,1,1,i%3?'#71807a':'#263e46');
 }
 // Three recessed phosphor eyes flank a vertical void, not a recognisable
 // Cthulhu face. The exposed core is a tactical vulnerability indicator.
 block(-8,-5,5,3,'#08151e');block(4,-6,5,3,'#08151e');
 block(-7,-4,3,1,charge?'#ffc9f1':'#86e5e9');
 block(5,-5,3,1,charge?'#ffc9f1':'#86e5e9');
 block(-1,-9,2,2,'#0e171c');block(-1,-9,1,1,'#d7cdef');
 poly([[-5,-1],[-2,-5],[3,-5],[6,-1],[5,5],[2,8],[-2,7],[-5,3]],'#0b1c25');
 poly([[-3,0],[-1,-3],[2,-3],[4,0],[3,4],[0,6],[-2,3]],open?'#c3f4ed':charge?'#bf78d5':'#38575f');
 block(-1,0,2,4,open?'#ffffff':charge?'#f2c5ef':'#78a5a9');
 if(!open){block(-4,1,3,1,'#21363d');block(2,2,3,1,'#21363d')}
 block(-4,8,2,2,'#b7b299');block(3,8,2,2,'#9a9f91');
 }
 // Visible tell and health; compact enough not to cover the player.
 const y=-101;
 rect(-59,y,118,9,'#061015');
 rect(-57,y+2,114*Math.max(0,b.hp/b.max),5,open?'#b8f4ec':'#ba85c5');
 rect(-59,y,118,1,'#93b7b2');
 ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#d5dad6';ctx.fillText(SECRET_BOSS_NAME,0,y-3);
 if(open){ctx.font='bold 10px sans-serif';ctx.fillStyle='#b8f4ec';ctx.fillText('ЯДРО ОТКРЫТО',0,y-18)}
 ctx.restore();
}
