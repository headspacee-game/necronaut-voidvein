'use strict';
// Optional V-07 encounter. Only extraction can bank its archive.
const SECRET_BOSS_NAME='Нулевой Архонт';
const SECRET_BOSS_HP=1550;
const SECRET_ARCHON_CELL=224,SECRET_ARCHON_SIZE=208;
let secretBossAtlas=typeof Image==='function'?new Image():null;
if(secretBossAtlas)secretBossAtlas.src='secret-archon.png?v=190d124archon';
// Joint anchors in the approved 224px cells. Bend contiguous strips at native
// pixel steps so the armor texture follows the limb, including its silhouette.
function archonClaw(b,hand,extension){
 return {x:b.x+(hand<0?-65:72)+hand*Math.round(15*extension),
  y:b.y+(hand<0?56:21)+Math.round(13*extension)};
}
function archonPose(b,t){
 const q=b.cast,age=t-b.enteredAt;
 const breath=Math.sin(age*(b.phase===2?4.7:3.1));
 const shift=clamp(1-(t-b.transitionAt)/1.12,0,1)||0;
 const wind=q?clamp(1-q.left/q.total,0,1):0;
 const release=q?.fired?clamp(q.flash/.24,0,1):0;
 const thrust=q?.fired?release:-(wind*wind);
 const spread=shift*.85+(q?.kind==='spokes'&&q.left<=0 ? .65 : 0);
 const left=q?.hand===-1?thrust:spread+.24*Math.sin(age*3);
 const right=q?.hand===1?thrust:spread+.28*Math.sin(age*3.6+1);
 return {age,breath,shift,wind,release,left,right};
}
function drawSecretBossAtlas(b,t,pose){
 const image=secretBossAtlas,cell=SECRET_ARCHON_CELL,size=SECRET_ARCHON_SIZE;
 if(!image?.complete||image.naturalWidth!==cell*2||image.naturalHeight!==cell)return false;
 const frame=secretCoreOpen(b,t)?1:0;
 ctx.imageSmoothingEnabled=false;
 const offset=frame*cell;
 if(!pose){
  ctx.drawImage(image,offset,0,cell,cell,-size/2,-101,size,size);
  return true;
 }
 const px=n=>Math.round(n*size/cell);
 const {age,breath,left,right,wind,release}=pose;
 const heave=Math.round(3*breath+4*wind-5*release);
 function strip(x,y,w,h,dx,dy){
  ctx.drawImage(image,offset+x,y,w,h,px(x)-104+Math.round(dx),px(y)-101+Math.round(dy),px(x+w)-px(x),px(y+h)-px(y));
 }
 // Head, shoulder and chest compress toward the fixed core.
 for(let y=0;y<112;y+=4){
  const lift=heave*(112-y)/112;
  const edge=Math.round(lift)+px(y);
  const next=Math.round(heave*(108-y)/112)+px(y+4);
  ctx.drawImage(image,offset,y,224,4,-104,edge-101,size,next-edge);
 }
 // The two hands extend independently from different shoulder heights.
 function arm(x,w,end,amount,side){
  for(let y=112;y<end;y+=3){
   const bend=clamp((y-112)/(side<0?49:20),0,1);
   const shift=amount*bend;
   const overlap=Math.max(0,Math.ceil(amount*13*3/(side<0?49:20)));
   strip(x,y,w,Math.min(end-y,3+overlap),side*15*shift,13*shift);
  }
 }
 arm(0,70,224,left,-1);
 arm(164,60,163,right,1);
 strip(70,112,94,34,0,0);
 // Three lower bundles ripple out of phase. Each root stays attached.
 const wave=age*4.3,reach=1+wind*.6+release;
 for(let y=146;y<224;y+=3){
  const bend=clamp((y-146)/44,0,1);
  strip(70,y,46,3,Math.sin(wave-bend*3)*bend*8*reach,0);
  strip(116,y,48,3,Math.cos(wave*1.23-bend*4)*bend*6*reach,0);
 }
 for(let x=164;x<224;x+=3){
  const bend=(x-164)/60;
  strip(x,163,3,61,0,Math.sin(wave*1.16-bend*4)*bend*11*reach);
 }
 return true;
}
const secretRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const secretLabRoom=(world,p)=>!!world?.lab?.contains?.(p.x,p.y);
function isCurrentSecretBoss(g,b){
 return !!(b?.secretBoss&&b===g.secretBoss&&!g.secretLabDefeated&&shipWorld?.labUnlocked&&secretLabRoom(shipWorld,g.p));
}
function secretCoreOpen(b,t){
 if(b.phase===2)return !!b.nodes&&!archonNodesLeft(b)&&b.nodeWindowUntil>t;
 return b.recoverUntil>t;
}

// Phase II asks players to keep moving through progressively repeating nodes. Keep the telegraphs intact, shorten only safe idle and exposure.
const ARCHON_NODE_HP=60,ARCHON_NODE_WINDOW=6.5,ARCHON_NODE_REACH=95,ARCHON_NODE_FORM=.8;
// Deliberately staggered distances: a single orbit cannot reach all three.
const ARCHON_NODE_OFFSETS=[[-300,-200],[266,-40],[0,152]];
function archonNodesLeft(b){return b.nodes?.filter(n=>n.hp>0).length??0}
function activateArchonNodes(g,b){
 if(b.nodes&&archonNodesLeft(b))return;
 const repeat=!!b.nodes;
 if(repeat){
  cleanArchonNodes(g,b);
  g.discs=g.discs.filter(d=>d.target!==b);
 }
 b.nodeWindowUntil=0;b.nodeBreatherPending=false;
 b.nodeReadyAt=g.t+(repeat?ARCHON_NODE_FORM:0);
 b.nodeCycle=(b.nodeCycle??0)+1;
 b.nodes=ARCHON_NODE_OFFSETS.map(([dx,dy],index)=>({x:b.x+dx,y:b.y+dy,r:23,hp:ARCHON_NODE_HP,max:ARCHON_NODE_HP,
  kind:'archonNode',archonNode:true,index,damage:0,hit:0}));
 g.enemies.push(...b.nodes);
 g.evoNotice={text:repeat?'Узлы восстанавливаются — уничтожь все три':'Фаза II — уничтожь все три узла',until:g.t+4};
 if(repeat){for(const n of b.nodes)burst(n.x,n.y,'#78a6a4',8);sfx('warning')}
}
function archonTargetable(g,e){
 const b=g.secretBoss;
 if(e.archonNode)return !!(isCurrentSecretBoss(g,b)&&b.nodes?.includes(e)&&e.hp>0&&g.t>=b.nodeReadyAt&&!secretCoreOpen(b,g.t)&&secretRange(e,g.p)<=ARCHON_NODE_REACH);
 if(e.secretBoss)return !!(isCurrentSecretBoss(g,e)&&(e.phase!==2||secretCoreOpen(e,g.t)));
 return e.hp>0;
}
function damageArchonNode(g,n,raw){
 if(!archonTargetable(g,n))return;
 const b=g.secretBoss,amount=Math.min(n.hp,Math.max(1,raw));
 n.hp-=amount;n.hit=.14;g.dealt+=amount;
 if(n.hp>0){burst(n.x,n.y,'#b4d7cb',3);return}
 n.destroyedAt=g.t;
 n.burnUntil=-1;n.cutUntil=0;
 g.discs=g.discs.filter(d=>d.target!==n);
 const left=archonNodesLeft(b);
 if(!left){b.nodeWindowUntil=g.t+ARCHON_NODE_WINDOW;b.nodeBreatherPending=true}
 g.evoNotice={text:left?'Уничтожено '+(3-left)+'/3 — ядро закрыто':'Ядро открыто на '+ARCHON_NODE_WINDOW+' с',until:g.t+4};
 burst(n.x,n.y,'#b5f7ea',20);burst(n.x,n.y,'#99445e',14);sfx('pulse');
}
function cleanArchonNodes(g,b){
 if(!b?.nodes)return;
 g.enemies=g.enemies.filter(e=>!b.nodes.includes(e));
 g.discs=g.discs.filter(d=>!b.nodes.includes(d.target));
}

function secretBossDamage(b,raw,t){
 // Plates absorb chip damage. A clean dodge leaves a longer return volley.
 if(b.phase===2&&!secretCoreOpen(b,t))return 0;
 const factor=secretCoreOpen(b,t) ? .70 : .08;
 const damage=clamp(Math.round(raw*factor),1,85);
 // The first phase cannot be skipped by a burst of simultaneous hits.
 return b.phase===1?Math.max(0,Math.min(damage,b.hp-Math.ceil(b.max*.55))):damage;
}
function createSecretBoss(g,world){
 const c=world.lab.center;
 return {x:c.x,y:c.y,r:49,hp:SECRET_BOSS_HP,max:SECRET_BOSS_HP,secretBoss:true,kind:'secretBoss',
  damage:18,hit:0,turn:0,phase:1,cd:1.05,cast:null,dir:-Math.PI/2,recoverUntil:0,enteredAt:g.t};
}
function defeatSecretBoss(g,b){
 if(!isCurrentSecretBoss(g,b)||b.hp!==0)return false;
 cleanArchonNodes(g,b);g.secretLabDefeated=true;b.cast=null;g.secretBoss=null;setLabCombatLock(g,false);
 g.secretDeath={boss:b,at:g.t};
 g.evoNotice={text:'Архонт уничтожен · эвакуируйте образец памяти',until:g.t+4};
 burst(b.x,b.y,'#90d8df',24);sfx('kill');
 return true;
}
const ARCHON_PATTERN=['rake','pressure','spokes','hunt'];
const ARCHON_TELLS={rake:'Клешня · в сторону',pressure:'Кольцо · смените дистанцию',spokes:'Вращение · следуйте за лучами',hunt:'Печати · смените курс'};
const ARCHON_ARC=Math.PI*2/3;
function archonMotion(){
 const v=inputDir(),len=Math.hypot(v.x,v.y);
 if(len<.1)return {x:0,y:0};
 return {x:v.x/len,y:v.y/len};
}
function archonMark(b,g,q){
 const v=archonMotion(),p=g.p;
 const lead=q.marks.length%2===0?0:Math.min(155,g.speed*.76);
 const room=shipWorld.lab.room.bounds;
 const x=clamp(p.x+v.x*lead,room.left+20,room.right-20);
 const y=clamp(p.y+v.y*lead,room.top+20,room.bottom-20);
 q.marks.push({x,y,r:b.phase===2?78:70,delay:q.total,left:q.total});
}
function secretBossCast(b,g,kind,second=false){
 const p=g.p,fast=b.phase===2,v=archonMotion();
 const angle=Math.atan2(p.y-b.y,p.x-b.x);
 const q={kind,second,fast,fired:false,marks:[],total:fast ? .94 : 1.1};
 if(kind==='rake'){
  // Alternate hands. The second cut leads the current heading, then locks.
  q.hand=second?1:-1;
  q.origin=archonClaw(b,q.hand,1);
  const ahead=second?Math.min(150,g.speed*.72):0;
  q.angle=Math.atan2(p.y+v.y*ahead-q.origin.y,p.x+v.x*ahead-q.origin.x);
  q.width=fast?57:50;q.damage=fast?27:24;
 }else if(kind==='pressure'){
  q.radius=clamp(secretRange(b,p),116,435);
  q.width=fast?62:54;q.damage=fast?23:20;
 }else if(kind==='spokes'){
  const cross=(p.x-b.x)*v.y-(p.y-b.y)*v.x;
  q.sign=cross>0?-1:1;
  q.angle=angle-q.sign*.52;
  q.travel=fast?2.36:1.85;q.duration=1.42;
  q.width=fast?18:16;q.damage=fast?25:22;
 }else{
  q.total=fast ? .89 : 1;
  q.interval=fast ? .54 : .64;q.count=fast?4:3;q.damage=fast?20:18;
  archonMark(b,g,q);
 }
 q.left=q.total;
 return q;
}
function archonAngle(q){
 return q.angle+q.sign*q.travel*clamp(-q.left/q.duration,0,1);
}
function archonInRay(origin,p,angle,width){
 const x=p.x-origin.x,y=p.y-origin.y,dx=Math.cos(angle),dy=Math.sin(angle);
 const along=x*dx+y*dy;
 return along>=0&&along<=650&&Math.abs(x*dy-y*dx)<=width;
}
function secretBossCastHit(b,q,p){
 if(q.kind==='pressure')return Math.abs(secretRange(b,p)-q.radius)<=q.width;
 if(q.kind==='rake')return archonInRay(q.origin,p,q.angle,q.width);
 for(let i=0;i<3;i++)if(archonInRay(b,p,archonAngle(q)+i*ARCHON_ARC,q.width))return true;
 return false;
}
function archonStrike(b,g,q,origin){
 if(!clearPath(origin,g.p,3)||!hurt(q.damage))return false;
 b.struck=true;
 return true;
}
function finishArchonCast(b,g,q){
 q.fired=true;q.flash=.24;
 if(!q.second&&(q.kind==='pressure'||q.kind==='rake')){
  b.follow=q.kind;
  return;
 }
 b.recoverUntil=g.t+(b.struck ? .46 : .9);
 b.cd=q.fast ? (archonNodesLeft(b) ? .45 : .65) : 1.06;
}
function stepArchonCast(b,g,dt){
 const q=b.cast;
 if(q.fired){
  q.flash-=dt;
  if(q.flash<=0){
   // Keep a faint, non-damaging residual after the committed cast expires.
   b.archonAfter={q,until:g.t+.17};
   b.cast=null;
   if(b.follow){
    b.cast=secretBossCast(b,g,b.follow,true);
    b.follow=null;sfx('warning');
   }
  }
  return;
 }
 q.left-=dt;
 if(q.kind==='hunt'){
  for(const mark of q.marks){
   const before=mark.left;
   mark.left-=dt;
   if(before>0&&mark.left<=0){
    if(secretRange(mark,g.p)<=mark.r)archonStrike(b,g,q,mark);
    burst(mark.x,mark.y,'#ef95af',10);sfx('pulse');
   }
  }
  if(q.marks.length<q.count&&q.total-q.left>=q.interval*q.marks.length)archonMark(b,g,q);
  if(q.marks.length===q.count&&q.marks.at(-1).left<=0)finishArchonCast(b,g,q);
  return;
 }
 if(q.left>0)return;
 if(q.left+dt>0){
  sfx(q.kind==='pressure'?'pulse':'anomaly');g.shake=Math.max(g.shake,.10);
  const source=q.origin||b;
  burst(source.x,source.y,'#ffb7d9',12);
 }
 if(!q.hit&&secretBossCastHit(b,q,g.p)){
  q.hit=archonStrike(b,g,q,q.origin||b);
 }
 if(q.kind!=='spokes'||-q.left>=q.duration)finishArchonCast(b,g,q);
}
function stepSecretBoss(g,dt){
 const world=shipWorld;
 if(g.secretDeath&&g.t-g.secretDeath.at>=1.15)g.secretDeath=null;
 if(!world?.labUnlocked||g.secretLabDefeated)return;
 let b=g.secretBoss;
 if(!secretLabRoom(world,g.p))return;
 if(!b){
  if(secretRange(world.lab.center,g.p)>315)return;
  b=g.secretBoss=createSecretBoss(g,world);setLabCombatLock(g,true);
  g.enemies.push(b);
  g.evoNotice={text:SECRET_BOSS_NAME+' · уклоняйтесь, затем бейте ядро',until:g.t+4};
  sfx('warning');
 }
 if(b.hp<=0)return;
 if(b.archonAfter&&g.t>=b.archonAfter.until)b.archonAfter=null;
 if(!g.enemies.includes(b))g.enemies.push(b);
 b.dir=Math.atan2(g.p.y-b.y,g.p.x-b.x);
 // The core timer is independent of the current attack animation.
 if(b.phase===2&&b.nodes&&!archonNodesLeft(b)&&g.t>=b.nodeWindowUntil)activateArchonNodes(g,b);
 // Finish the telegraphed sequence before changing tempo. Never cut an opening short.
 if(b.cast){stepArchonCast(b,g,dt);return}
 if(b.nodeBreatherPending){b.nodeBreatherPending=false;b.cd=Math.max(b.cd,1.0)}
 if(b.phase===1&&b.hp<=Math.ceil(b.max*.55)&&!secretCoreOpen(b,g.t)){
  b.phase=2;b.transitionAt=g.t;b.cd=.8;activateArchonNodes(g,b);
  burst(b.x,b.y,'#fb927e',22);sfx('anomaly');
 }
 b.cd-=dt;
 if(b.cd<=0){
  b.struck=false;
  b.cast=secretBossCast(b,g,ARCHON_PATTERN[b.turn++%ARCHON_PATTERN.length]);
  sfx('warning');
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
// Generated transparent 3×4 atlas: windup, strike, fade for each attack.
// Geometry remains owned by the simulation; all generated pixels are clipped.
const ARCHON_FX_CELL=160;
let archonFxAtlas=typeof Image==='function'?new Image():null;
if(archonFxAtlas)archonFxAtlas.src='archon-vfx.png?v=190d125bitmap';
let archonFxFrames=null;
const archonPieceCache=new Map(),archonGroundCache=new Map();
function archonAnnulus(x,y,inner,outer){
 ctx.beginPath();ctx.arc(x,y,outer,0,Math.PI*2);
 if(inner>0){ctx.moveTo(x+inner,y);ctx.arc(x,y,inner,0,Math.PI*2,true)}
 ctx.clip('evenodd');
}
function archonFxFrame(row,phase){
 if(!archonFxFrames){
  const image=archonFxAtlas,cell=ARCHON_FX_CELL;
  if(!image?.complete||image.naturalWidth!==cell*3||image.naturalHeight!==cell*4||typeof document==='undefined')return null;
  const frames=[];
  for(let r=0;r<4;r++)for(let c=0;c<3;c++){
   const src=document.createElement('canvas');src.width=src.height=cell;
   const p=src.getContext('2d',{willReadFrequently:true});p.imageSmoothingEnabled=false;
   p.drawImage(image,c*cell,r*cell,cell,cell,0,0,cell,cell);
   const horizontal=r===0||r===2,lo=horizontal?25:0,hi=horizontal?140:cell;
   const data=p.getImageData(0,0,cell,cell);let l=cell,t=cell,right=-1,bottom=-1;
   for(let y=lo;y<hi;y++)for(let x=0;x<cell;x++){
    if(data.data[(y*cell+x)*4+3]<28)continue;
    l=Math.min(l,x);t=Math.min(t,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
   }
   if(right<l){frames.push(null);continue}
   const crop=document.createElement('canvas');crop.width=right-l+1;crop.height=bottom-t+1;
   const q=crop.getContext('2d',{willReadFrequently:true});q.imageSmoothingEnabled=false;
   q.drawImage(src,l,t,crop.width,crop.height,0,0,crop.width,crop.height);
   const pixels=q.getImageData(0,0,crop.width,crop.height).data;
   const frame={image:crop,w:crop.width,h:crop.height,pixels,inner:.5};
   frames.push(frame);
  }
  archonFxFrames=frames;
 }
 return archonFxFrames[row*3+phase];
}
function archonVisualPhase(live,fade){return !live?0:fade>.5?1:2}
// Native-scale texture pieces. Their source windows and world-pixel scales
// never depend on the cast radius or reach. The spine alone changes shape.
const archonEase=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const ARCHON_TEX=1.32,ARCHON_BEAM_TEX=.68;
function archonGroundPattern(cyan,live){
 const key=Number(cyan)+':'+Number(live);
 if(archonGroundCache.has(key))return archonGroundCache.get(key);
 if(typeof document==='undefined'||!ctx.createPattern)return null;
 const tile=document.createElement('canvas');tile.width=tile.height=64;
 const p=tile.getContext('2d');if(!p?.createImageData)return null;
 const img=p.createImageData(64,64),d=img.data;
 const source=archonFxFrame(cyan?2:1,live?1:0);
 // A low-contrast, broken floor stain; accent veins follow the bitmap palette.
 // Repeat at fixed pixel density, not one stretched decal per hitbox.
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,px=x>>1,py=y>>1,n=((px*73856093)^(py*19349663))>>>0;
  const vein=Math.abs(Math.sin(px*.31+Math.sin(py*.32)*1.8))<.23;
  const grain=(n%81)/80,cluster=Math.sin(px*.61)+Math.cos(py*.49)+Math.sin((px+py)*.28);
  const src=source?((py%source.h)*source.w+(px%source.w))*4:0;
  const art=source&&source.pixels[src+3]>64;
  const hot=vein&&cluster>.2||art&&grain>.70;
  d[i]=cyan?(hot?111:36):(hot?162:78);
  d[i+1]=cyan?(hot?174:73):(hot?113:45);
  d[i+2]=cyan?(hot?178:75):(hot?81:55);
  d[i+3]=hot?(live?147:174):cluster<-.3?30:70+Math.floor(grain*58);
 }
 p.putImageData(img,0,0);
 const pat=ctx.createPattern(tile,'repeat');if(pat)archonGroundCache.set(key,pat);return pat;
}
function archonFloor(x,y,w,h,cyan,charge,live){
 const pat=archonGroundPattern(cyan,live);
 ctx.save();ctx.globalAlpha*=live?.44:.64+.32*charge;
 if(pat){ctx.fillStyle=pat;ctx.fillRect(x,y,w,h)}
 else{
  // Asset-loading fallback remains a textured region, never side outlines.
  for(let iy=y;iy<y+h;iy+=18)for(let ix=x;ix<x+w;ix+=18){
   const f=((Math.floor(ix)*31337)^(Math.floor(iy)*2917))>>>0;
   ctx.fillStyle=cyan?'#557d7775':'#78515c80';
   ctx.fillRect(ix+(f%7),iy+((f>>5)&7),4+(f%5),3+(f%3));
  }
 }
 ctx.restore();
}
function archonTextureParts(row,phase){
 const key=row+':'+phase;if(archonPieceCache.has(key))return archonPieceCache.get(key);
 const f=archonFxFrame(row,phase);if(!f)return null;
 const make=(x,y,w,h)=>{
  const sx=clamp(Math.round(x),0,f.w-1),sy=clamp(Math.round(y),0,f.h-1);
  return {image:f.image,sx,sy,w:Math.max(1,Math.min(f.w-sx,Math.round(w))),h:Math.max(1,Math.min(f.h-sy,Math.round(h)))};
 };
 let pieces;
 if(row===0||row===2){
  // Root includes the mouth; repeated mid-shaft excludes both mouth and tip.
  // Mid variants overlap a little; a separate tapered tip terminates the spine.
  const part=(u,v,feather=false)=>{
   const sx=Math.floor(u*f.w),ex=Math.max(sx+1,Math.floor(v*f.w));
   let top=f.h,bottom=0;
   for(let y=0;y<f.h;y++)for(let x=sx;x<ex;x++)if(f.pixels[(y*f.w+x)*4+3]>38){top=Math.min(top,y);bottom=Math.max(bottom,y)}
   const p=make(sx,top===f.h?0:top,ex-sx,top===f.h?f.h:bottom-top+1);
   if(feather&&typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=p.w;c.height=p.h;
    const g=c.getContext('2d');if(g?.createLinearGradient&&g.drawImage){
     g.drawImage(p.image,p.sx,p.sy,p.w,p.h,0,0,p.w,p.h);
     const fade=g.createLinearGradient(0,0,p.w,0);
     fade.addColorStop(0,'#0000');fade.addColorStop(.17,'#000');fade.addColorStop(.83,'#000');fade.addColorStop(1,'#0000');
     g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,p.w,p.h);
     return {...p,image:c,sx:0,sy:0};
    }
   }
   return p;
  };
  pieces={root:part(0,.35),mid:[part(.28,.65,true),part(.43,.80,true),part(.35,.73,true)],tip:part(.72,1)};
 }else if(row===1){
  // Each angular sample is extracted from the original crest independently,
  // then oriented tangentially. It is not a remapped or resized whole ring.
  pieces={crest:[]};
  const count=10,size=Math.max(16,Math.min(43,Math.floor(Math.min(f.w,f.h)*.31)));
  for(let i=0;i<count;i++){
   const angle=i/count*Math.PI*2;
   let best=f.w*.38,bestScore=-1;
   for(let r=.52;r<=.92;r+=.06){
    const x=Math.floor(f.w*.5*(1+Math.cos(angle)*r)),y=Math.floor(f.h*.5*(1+Math.sin(angle)*r));
    const ix=(y*f.w+x)*4,score=f.pixels[ix+3]+(f.pixels[ix]+f.pixels[ix+1]+f.pixels[ix+2])*.35;
    if(score>bestScore){bestScore=score;best=r}
   }
   const x=f.w*.5*(1+Math.cos(angle)*best),y=f.h*.5*(1+Math.sin(angle)*best);
   const p=make(x-size/2,y-size/2,size,size);p.angle=angle+Math.PI/2;pieces.crest.push(p);
  }
 }else{
  const side=Math.max(16,Math.floor(Math.min(f.w,f.h)*.32)),cx=f.w/2,cy=f.h/2;
  pieces={core:make(cx-side/2,cy-side/2,side,side),lobes:[]};
  for(let i=0;i<8;i++){
   const a=i/8*Math.PI*2;
   pieces.lobes.push({...make(cx+Math.cos(a)*f.w*.30-side/2,cy+Math.sin(a)*f.h*.30-side/2,side,side),angle:a});
  }
 }
 archonPieceCache.set(key,pieces);return pieces;
}
function archonStamp(piece,x,y,angle,scale=ARCHON_TEX,alpha=1){
 if(!piece)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle-(piece.angle??0));ctx.globalAlpha*=alpha;
 const w=piece.w*scale,h=piece.h*scale;
 ctx.drawImage(piece.image,piece.sx,piece.sy,piece.w,piece.h,-w/2,-h/2,w,h);
 ctx.restore();
}
function archonRing(x,y,r,width,charge,live,fade=1,tail=false,t=0){
 const inner=Math.max(0,r-width),outer=r+width,phase=archonVisualPhase(live,fade),parts=archonTextureParts(1,phase);
 ctx.save();archonAnnulus(x,y,inner,outer);ctx.imageSmoothingEnabled=false;
 if(!tail&&(!live||fade>.7))archonFloor(x-outer,y-outer,outer*2,outer*2,false,charge,live);
 if(parts){
  const u=live?1-fade:0,amp=tail?.26*fade:live?.35+.65*fade:.45+.5*charge;
  const crest=parts.crest,scale=ARCHON_TEX,turn=t*.34;
  // World-space step stays fixed as radius changes. Outer/inner lobes are
  // staggered and sparse; all three rows remain clipped to the actual band.
  function row(rad,step,offset,strength,spread){
   const n=Math.max(8,Math.ceil(Math.PI*2*rad/step));
   const bounds=shipWorld?.lab?.room?.bounds;
   for(let i=0;i<n;i++){
    const a=offset+i/n*Math.PI*2,osc=Math.sin(i*2.39+t*7+offset),wave=Math.sin(a*7-t*9);
    const rr=rad+osc*spread,xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;
    if(bounds&&(xx<bounds.left-48||xx>bounds.right+48||yy<bounds.top-48||yy>bounds.bottom+48))continue;
    const piece=crest[(i*3+Math.floor(offset*7+80))%crest.length];
    archonStamp(piece,xx,yy,a+Math.PI/2,scale,amp*strength*(.76+.24*wave));
   }
  }
  const main=!live?inner+width*(.50+.60*archonEase(charge)):r+u*width*.55;
  row(main,34,turn,1,7);
  if(!tail){
   const strength=!live?.30+.52*charge:.82*fade;
   row(r-width*.64+u*width*.25,54,-turn*.65+.12,strength*.76,5);
   row(r+width*.64,56,turn*.7+.27,strength*.76,5);
  }
 }
 ctx.restore();
}
function archonRay(origin,angle,width,charge,live,spoke=false,t=0,fade=1,tail=false){
 const parts=archonTextureParts(spoke?2:0,archonVisualPhase(live,fade)),flesh=!spoke?archonTextureParts(0,0):null,grow=archonEase(charge),release=archonEase(1-fade);
 ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(angle);
 ctx.beginPath();ctx.rect(0,-width,650,width*2);ctx.clip();ctx.imageSmoothingEnabled=false;
 if(!tail&&(!live||fade>.7))archonFloor(0,-width,650,width*2,spoke,charge,live);
 if(parts){
  const scale=spoke?ARCHON_BEAM_TEX:ARCHON_TEX;
  const length=!live?650*(.055+.945*grow):spoke?(tail?650*.4*fade:650):650*(tail?.16*fade/.34:1-.84*archonEase((1-fade-.14)/.86));
  const alpha=!live?.47+.46*charge:tail?.20*fade:fade<.7?.35+.65*fade:1;
  const coil=spoke?2:(!live?11+19*(1-grow):12+17*release);
  // A continuous, articulated spine; anchor never leaves origin. The first
  // and last texture pieces are distinct, and intermediate ones overlap.
  const spine=(x,branch=0)=>{
   const u=clamp(x/650,0,1),wind=Math.sin(x/50-t*13);
   return (spoke?0:branch*Math.sin(Math.PI*u)*(.65+.35*grow))+wind*coil*u;
  };
  const theta=(x,branch)=>Math.atan2(spine(x+3,branch)-spine(x-3,branch),6);
  const root=flesh?.root??parts.root,tip=parts.tip,mid=flesh?.mid??parts.mid;
  const rootHalf=root.w*scale/2,tipHalf=tip.w*scale/2;
  // A travelling tip is clipped to the actual growth distance without
  // stretching. At contact the physical length is entirely reached.
  ctx.save();ctx.beginPath();ctx.rect(0,-width,length,width*2);ctx.clip();
  const stampChain=(branch,strength,step,tiles=mid,zoom=scale)=>{
   for(let x=rootHalf;x<length-tipHalf*.72;x+=step){
    const p=tiles[Math.floor((x-rootHalf)/step)%tiles.length];
    archonStamp(p,x,spine(x,branch),theta(x,branch),zoom,alpha*strength*(spoke?.76+.24*Math.sin(t*23-x/33)**2:1));
   }
  };
  if(!spoke&&!tail&&width>35){
   stampChain(-width*.42,.63,38,mid,scale*.78);
  }
  stampChain(0,1,spoke?22:36);
  if(!spoke&&live&&!tail)stampChain(width*.16,.64,82,parts.mid,scale*.75);
  archonStamp(root,rootHalf,0,0,scale,alpha);
  const tx=Math.max(rootHalf,length-tipHalf);
  archonStamp(tip,tx,spine(tx),theta(tx),scale,alpha);
  ctx.restore();
 }
 ctx.restore();
}
function archonSeal(m,tail=false,t=0){
 const progress=clamp(1-m.left/m.delay,0,1),live=m.left<=0,r=m.r,fade=clamp(1+m.left/.40,0,1),
  contact=live&&m.left>=-.072;
 const parts=archonTextureParts(3,archonVisualPhase(live,contact?1:fade*.65));
 ctx.save();ctx.beginPath();ctx.arc(m.x,m.y,r,0,Math.PI*2);ctx.clip();ctx.imageSmoothingEnabled=false;
 if(!tail&&(!live||contact))archonFloor(m.x-r,m.y-r,2*r,2*r,false,progress,live);
 if(parts){
  const u=live?1-fade:1-progress,alpha=!live?.34+.55*progress:tail?.24*fade:.80+.20*fade;
  // Charge is gathered inward by individual fixed-scale lobes; on contact
  // they radiate outward, then disperse and vanish without growing the art.
  const d=!live?r*(.78-.48*archonEase(progress)):r*(.39+.65*archonEase(u));
  const lobes=parts.lobes;
  for(let i=0;i<lobes.length;i++){
   const a=i/lobes.length*Math.PI*2+(!live?t*.40:0),wiggle=3*Math.sin(t*15+i);
   archonStamp(lobes[i],m.x+Math.cos(a)*(d+wiggle),m.y+Math.sin(a)*(d+wiggle),a,ARCHON_TEX,alpha);
  }
  if(!tail)archonStamp(parts.core,m.x,m.y,t*.19,ARCHON_TEX,alpha);
 }
 ctx.restore();
}
function drawArchonCast(g,b,q,after=0){
 const charge=clamp(1-q.left/q.total,0,1),live=q.left<=0,
  fade=after?clamp(after/.17,0,1)*.34:q.fired?clamp(q.flash/.24,0,1):1;
 ctx.save();secretLabClip();
 if(q.kind==='pressure')archonRing(b.x,b.y,q.radius,q.width,charge,live,fade,!!after,g.t);
 if(q.kind==='rake'){
  if(!live&&q.hand){
   const pose=archonPose(b,g.t),root=archonClaw(b,q.hand,q.hand<0?pose.left:pose.right);
   const d=secretRange(root,q.origin),parts=archonTextureParts(0,0);
   if(parts&&d>0){
    // Native-scale root joint follows the animated claw until its locked extension.
    const a=Math.atan2(q.origin.y-root.y,q.origin.x-root.x);
    archonStamp(parts.mid[0],root.x+Math.cos(a)*d/2,root.y+Math.sin(a)*d/2,a,ARCHON_TEX,.52+.26*charge);
   }
  }
  archonRay(q.origin,q.angle,q.width,charge,live,false,g.t,fade,!!after);
 }
 if(q.kind==='spokes'){
  for(let i=0;i<3;i++){
   const angle=archonAngle(q)+i*ARCHON_ARC;
   archonRay(b,angle,q.width,charge,live,true,g.t,fade,!!after);
  }
 }
 if(q.kind==='hunt'){
  for(const m of q.marks){
   const left=m.left-(q.fired?clamp(.24-(q.flash??.24),0,.24):0)-(after?.17-after:0);
   if(left<-.40)continue;
   archonSeal(left===m.left?m:{...m,left},!!after,g.t);
  }
 }
 ctx.restore();
}
function drawSecretLabEffects(g){
 const b=g.secretBoss,q=b?.cast;
 drawArchonNodeLinks(g,b);
 const after=b?.archonAfter;
 if(after&&after.until>g.t)drawArchonCast(g,b,after.q,after.until-g.t);
 if(q)drawArchonCast(g,b,q);

}

function drawArchonNodeLinks(g,b){
 if(!b?.nodes||!archonNodesLeft(b))return;
 const live=!secretCoreOpen(b,g.t)&&g.t>=b.nodeReadyAt,t=g.t;
 ctx.save();secretLabClip();
 for(const n of b.nodes){
  if(n.hp<=0)continue;
  const near=secretRange(n,g.p)<=ARCHON_NODE_REACH;
  if(live&&!(typeof drawClearNodeRange==='function'&&drawClearNodeRange(n,near))) {ctx.beginPath();ctx.arc(n.x,n.y,ARCHON_NODE_REACH,0,Math.PI*2);ctx.strokeStyle=near?'#a2ffe5':'#63b8b8a0';ctx.lineWidth=near?3:2;ctx.stroke()}
  const dx=n.x-b.x,dy=n.y-b.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
  for(let i=0;i<=24;i++){
   const u=i/24,curve=10*Math.sin(u*Math.PI*2)*(1-Math.abs(2*u-1));
   const x=b.x+dx*u+nx*curve,y=b.y+dy*u+ny*curve;
   if(typeof clarityStamp==='function'&&clarityStamp(3,x,y,Math.atan2(dy,dx),22,live?.67:.30))continue;
   rect(x-5,y-5,10,10,'#2d172b');rect(x-3,y-3,6,6,live?'#784359':'#444047');
   if(live&&((Math.floor(t*13+i)%9)<2))rect(x-2,y-2,4,4,'#a4f5dc');
  }
 }
 ctx.restore();
}
function drawArchonNodes(g,b){
 if(!b?.nodes)return;
 const active=!secretCoreOpen(b,g.t)&&g.t>=b.nodeReadyAt,t=g.t;
 for(const n of b.nodes){
  const dead=n.hp<=0,age=t-(n.destroyedAt??t);
  if(dead&&age>=.9)continue;
  const pulse=.5+.5*Math.sin(t*5+n.index*2),near=secretRange(n,g.p)<=ARCHON_NODE_REACH;
  ctx.save();ctx.translate(n.x,n.y);
  if(!dead&&!active)ctx.globalAlpha=.35+.55*clamp(1-(b.nodeReadyAt-t)/ARCHON_NODE_FORM,0,1);
  if(dead){
   const u=clamp(age/.9,0,1);ctx.globalAlpha=1-u;
   for(let i=0;i<14;i++){const a=i*Math.PI/7,d=10+u*(28+i%4*11);
    rect(Math.cos(a)*d-3,Math.sin(a)*d-3,6,6,i%3?'#883d58':'#b9fff0')}
   ctx.restore();continue
  }
  ctx.fillStyle='#061012a8';ctx.beginPath();ctx.ellipse(0,13,35,17,0,0,Math.PI*2);ctx.fill();
  // Dark carapace with six articulated fleshy roots and a distinctive cyan sac.
  const body=(points,color)=>secretPoly(points,color);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+n.index*.24;
   for(let j=0;j<6;j++){
    const r=12+j*4,wiggle=2*Math.sin(j+t*3+i),x=Math.cos(a)*r-Math.sin(a)*wiggle,y=Math.sin(a)*r+Math.cos(a)*wiggle;
    rect(x-4,y-4,8,8,'#251321');rect(x-2,y-3,5,5,i%2?'#74364c':'#99556a');
   }
  }
  body([[-26,-9],[-18,-23],[-7,-29],[10,-28],[23,-17],[29,-2],[21,16],[9,24],[-11,23],[-24,14]],'#15151d');
  body([[-21,-9],[-15,-19],[-5,-24],[9,-22],[18,-13],[24,-1],[17,12],[7,19],[-9,18],[-18,10]],n.hit>0?'#ab9a8b':'#68414d');
  body([[-17,-11],[-12,-18],[-5,-20],[-7,-8],[-15,0],[-20,4]],'#a16b6a');
  body([[11,-18],[18,-12],[21,-4],[14,2],[9,-5]],'#9c7569');
  body([[-10,-10],[-3,-17],[7,-14],[14,-3],[8,11],[-2,15],[-12,7]],'#1b2330');
  body([[-7,-8],[-2,-13],[5,-10],[10,-2],[5,7],[-2,11],[-8,4]],active?(pulse>.5?'#84f4dc':'#53bdaf'):'#526267');
  rect(-3,-8,5,13,active?'#d3fff2':'#819293');
  for(const [x,y] of [[-16,6],[12,8],[-9,-22],[20,-6],[-20,-1]])rect(x,y,3,3,'#c38b80');
  const z=typeof scale==='number'?Math.max(.15,scale):1,small=z<.9,sz=Math.max(11,Math.ceil(12/z)),bar=Math.max(46,Math.ceil(24/z)),barH=Math.max(6,Math.ceil(3/z));
  const label=small?String(n.index+1)+(active&&near?'!':''):active?'УЗЕЛ '+(n.index+1)+(near?' · БЕЙ':' · ПОДОЙДИ'):'ФОРМИРУЕТСЯ';
  const by=-40,plate=small?sz*(label.length>1?1.7:1.15):0;
  if(small){rect(-plate/2,by-sz-7,plate,sz+4,'#0e2426');rect(-plate/2,by-sz-7,plate,Math.max(2,Math.ceil(1/z)),active&&near?'#c3fff1':'#6a8e8c')}
  rect(-bar/2,by,bar,barH,'#10181b');rect(-bar/2+1,by+1,(bar-2)*n.hp/n.max,barH-2,active?'#8ce8ce':'#6d8184');
  ctx.font='bold '+sz+'px monospace';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle=active?'#c3fff1':'#a3b2b0';ctx.fillText(label,0,by-4);
  if(active){for(const x of [-32,26]){rect(x,-15,6,2,'#83dec8');rect(x,16,6,2,'#83dec8')}}
  ctx.restore();
 }
}

function secretPoly(points,color){
 ctx.fillStyle=color;ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();ctx.fill();
}
// The canvas is the space between both HUD bars. Include the two actors and
// enough room to read the next windup even at the opposite wall.
function archonCamera(b,p,width,height,zoom){
 let top=Math.min(p.y-58,b.y-130),bottom=Math.max(p.y+42,b.y+110);
 let left=Math.min(p.x-58,b.x-120),right=Math.max(p.x+58,b.x+120);
 // Keep framing stable across the core window; the same three positions return.
 const live=b.phase===2?(b.nodes||[]):[];
 if(live.length){for(const n of live){left=Math.min(left,n.x-43);right=Math.max(right,n.x+43);top=Math.min(top,n.y-58);bottom=Math.max(bottom,n.y+38)}
  return {x:(left+right)/2,y:(top+bottom)/2,zoom:Math.min(zoom,width/635,height/555,width/(right-left+26),height/(bottom-top+26))};}
 return {x:(p.x+b.x)/2,y:(top+bottom)/2,zoom:Math.min(zoom,width/635,height/555)};
}
function archonObjective(g,b,compact=false){
 if(b.phase!==2||!b.nodes)return 'V-07: победите Архонта';
 const left=archonNodesLeft(b);
 if(secretCoreOpen(b,g.t))return 'Ядро открыто '+Math.max(0,Math.ceil(b.nodeWindowUntil-g.t))+' с · атакуйте';
 if(g.t<b.nodeReadyAt)return 'Узлы формируются · приготовьтесь';
 const next=b.nodes.filter(n=>n.hp>0).sort((a,c)=>secretRange(a,g.p)-secretRange(c,g.p))[0];
 const task=next?(secretRange(next,g.p)<=ARCHON_NODE_REACH?'бейте узел ':'подойдите к узлу ')+(next.index+1):'';
 return 'Узлы '+(3-left)+'/3 · '+task;
}
function archonCompactStatus(b,t){
 const title='Архонт '+(b.phase===2?'II':'I')+' '+Math.ceil(100*b.hp/b.max)+'%';
 return title+(b.cast?' · '+ARCHON_TELLS[b.cast.kind]:t-b.transitionAt<1.12?' · Перегрузка':'');
}
function archonStatus(b,t){
 const title='Архонт '+(b.phase===2?'II':'I')+' · '+Math.ceil(100*b.hp/b.max)+'%';
 if(b.phase===2&&b.nodes){
  const left=archonNodesLeft(b),open=secretCoreOpen(b,t),tell=b.cast?' · '+ARCHON_TELLS[b.cast.kind]:'';
  return title+(open?' · ЯДРО '+Math.max(0,Math.ceil(b.nodeWindowUntil-t))+'с':t<b.nodeReadyAt?' · УЗЛЫ ФОРМИРУЮТСЯ':' · УЗЛЫ '+(3-left)+'/3 уничтожено')+tell;
 }
 if(secretCoreOpen(b,t))return title+' · ЯДРО ОТКРЫТО';
 if(t-b.transitionAt<1.12)return title+' · Перегрузка';
 return b.cast?title+' · '+ARCHON_TELLS[b.cast.kind]:title;
}
function drawArchonDeath(g){
 const {boss,at}=g.secretDeath;
 const u=clamp((g.t-at)/1.15,0,1);
 ctx.save();ctx.translate(boss.x,boss.y);
 ctx.globalAlpha=1-u;
 if(secretBossAtlas?.naturalWidth===448){
  ctx.imageSmoothingEnabled=false;
  for(let i=0;i<16;i++){
   const fall=u*u*(60+6*i);
   const dx=Math.round(Math.sin(i*17)*u*85);
   ctx.drawImage(secretBossAtlas,224,i*14,224,14,dx-104,Math.round(i*13-101+fall),208,13);
  }
 }
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,r=u*(112+i%5*21);
  rect(Math.cos(a)*r-4,Math.sin(a)*r-4,8,8,'#cefafa');
 }
 ctx.restore();
}
function drawArchonPulse(x,y,strength,color){
 ctx.save();ctx.globalAlpha=clamp(strength,0,1);
 const r=Math.round(4+10*strength);
 rect(x-r,y-2,2*r,4,color);rect(x-2,y-r,4,2*r,color);
 rect(x-3,y-3,6,6,'#ffffff');ctx.restore();
}
function drawSecretBoss(g){
 if(g.secretDeath)drawArchonDeath(g);
 const b=g.secretBoss;if(!b||b.hp<=0)return;
 drawArchonNodes(g,b);
 const c=4,t=g.t,hit=b.hit>0,open=secretCoreOpen(b,t);
 const block=(x,y,w,h,color)=>rect(x*c,y*c,w*c,h*c,color);
 const poly=(points,color)=>secretPoly(points.map(([x,y])=>[x*c,y*c]),color);
 ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));
 // Orthographic asymmetric hull: a blackened head, hard plated mantle, one
 // fused cable arm and a segmented throat. No humanoid torso or wings.
 ctx.fillStyle='#05090d88';ctx.beginPath();ctx.ellipse(4,17,71,43,0,0,Math.PI*2);ctx.fill();
 const pose=archonPose(b,t);
 if(secretRange(g.p,b)<104)ctx.globalAlpha=.68;
 if(!drawSecretBossAtlas(b,t,pose)){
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
 ctx.globalAlpha=1;
 const q=b.cast;
 if(q?.hand){
  const tip=archonClaw(b,q.hand,q.hand<0?pose.left:pose.right);
  drawArchonPulse(tip.x-b.x,tip.y-b.y,q.fired?pose.release:pose.wind,'#ffb17a');

 }
 if(open||pose.shift||q&&!q.hand){
  const power=open ? .8+.18*Math.sin(t*21) : Math.max(pose.shift,pose.wind);
  drawArchonPulse(9,4,power,open?'#89ffff':'#ffaf84');
 }
 if(pose.shift){
  for(let i=0;i<14;i++){
   const a=i*Math.PI/7,r=90*pose.shift;
   rect(Math.cos(a)*r,Math.sin(a)*r,6,6,'#ffb487');
  }
 }
 const y=-101;
 rect(-59,y,118,9,'#061015');
 rect(-57,y+2,114*Math.max(0,b.hp/b.max),5,open?'#b8f4ec':'#ba85c5');
 rect(-59,y,118,1,'#93b7b2');
 ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#d5dad6';ctx.fillText(SECRET_BOSS_NAME,0,y-3);
 if(open){ctx.font='bold 10px sans-serif';ctx.fillStyle='#b8f4ec';ctx.fillText(b.phase===2?'ЯДРО '+Math.max(0,Math.ceil(b.nodeWindowUntil-t))+'с':'ЯДРО ОТКРЫТО',0,y-18)}
 else if(b.nodes){ctx.font='bold 10px monospace';ctx.fillStyle='#a7e7d5';ctx.fillText((t<b.nodeReadyAt?'УЗЛЫ ФОРМИРУЮТСЯ':'ПАНЦИРЬ · '+(3-archonNodesLeft(b))+'/3 УНИЧТОЖЕНО'),0,y-18)}
 ctx.restore();
}
