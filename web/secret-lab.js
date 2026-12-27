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
 if(b.phase===2&&b.nodes)return !archonNodesLeft(b)||b.nodeWindowUntil>t;
 return b.recoverUntil>t;
}

const ARCHON_NODE_HP=84,ARCHON_NODE_WINDOW=5,ARCHON_NODE_REACH=95;
// Deliberately staggered distances: a single orbit cannot reach all three.
const ARCHON_NODE_OFFSETS=[[-300,-200],[266,-40],[0,152]];
function archonNodesLeft(b){return b.nodes?.filter(n=>n.hp>0).length??0}
function activateArchonNodes(g,b){
 if(b.nodes)return;
 b.nodeWindowUntil=0;
 b.nodes=ARCHON_NODE_OFFSETS.map(([dx,dy],index)=>({x:b.x+dx,y:b.y+dy,r:23,hp:ARCHON_NODE_HP,max:ARCHON_NODE_HP,
  kind:'archonNode',archonNode:true,index,damage:0,hit:0}));
 g.enemies.push(...b.nodes);
 g.evoNotice={text:'Фаза II · войдите в контур узла и разрушьте его',until:g.t+5};
}
function archonTargetable(g,e){
 const b=g.secretBoss;
 if(e.archonNode)return !!(isCurrentSecretBoss(g,b)&&b.nodes?.includes(e)&&e.hp>0&&!secretCoreOpen(b,g.t)&&secretRange(e,g.p)<=ARCHON_NODE_REACH);
 if(e.secretBoss)return !!(isCurrentSecretBoss(g,e)&&(e.phase!==2||secretCoreOpen(e,g.t)));
 return e.hp>0;
}
function damageArchonNode(g,n,raw){
 if(!archonTargetable(g,n))return;
 const b=g.secretBoss,amount=Math.min(n.hp,Math.max(1,raw));
 n.hp-=amount;n.hit=.14;g.dealt+=amount;
 if(n.hp>0){burst(n.x,n.y,'#b4d7cb',3);return}
 n.destroyedAt=g.t;b.nodeWindowUntil=g.t+ARCHON_NODE_WINDOW;
 // A destroyed node opens one opportunity; surviving nodes go dormant.
 // Discard stale active-node discs/burn so they cannot chain through a closed target.
 for(const other of b.nodes){other.burnUntil=-1;other.cutUntil=0}
 g.discs=g.discs.filter(d=>!d.target?.archonNode);
 const left=archonNodesLeft(b);
 g.evoNotice={text:left?'Узел разрушен · ядро открыто 5 с':'Все узлы разрушены · ядро открыто постоянно',until:g.t+4};
 burst(n.x,n.y,'#b5f7ea',20);burst(n.x,n.y,'#99445e',14);sfx('pulse');
}
function cleanArchonNodes(g,b){
 if(!b?.nodes)return;
 g.enemies=g.enemies.filter(e=>!b.nodes.includes(e));
 g.discs=g.discs.filter(d=>!b.nodes.includes(d.target));
}

function secretBossDamage(b,raw,t){
 // Plates absorb chip damage. A clean dodge leaves a longer return volley.
 if(b.phase===2&&b.nodes&&!secretCoreOpen(b,t))return 0;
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
 cleanArchonNodes(g,b);g.secretLabDefeated=true;b.cast=null;g.secretBoss=null;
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
  q.width=fast?57:50;q.damage=24;
 }else if(kind==='pressure'){
  q.radius=clamp(secretRange(b,p),116,435);
  q.width=fast?62:54;q.damage=20;
 }else if(kind==='spokes'){
  const cross=(p.x-b.x)*v.y-(p.y-b.y)*v.x;
  q.sign=cross>0?-1:1;
  q.angle=angle-q.sign*.52;
  q.travel=fast?2.36:1.85;q.duration=1.42;
  q.width=fast?18:16;q.damage=22;
 }else{
  q.total=fast ? .89 : 1;
  q.interval=fast ? .54 : .64;q.count=fast?4:3;q.damage=18;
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
 b.cd=q.fast ? .75 : 1.06;
}
function stepArchonCast(b,g,dt){
 const q=b.cast;
 if(q.fired){
  q.flash-=dt;
  if(q.flash<=0){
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
 if(!secretLabRoom(world,g.p)){
  if(b){
   b.cast=null;b.follow=null;
   cleanArchonNodes(g,b);g.enemies=g.enemies.filter(e=>e!==b);
   g.discs=g.discs.filter(d=>d.target!==b);
   g.secretBoss=null;
   g.evoNotice={text:'Образец восстановится до следующего входа',until:g.t+3};
  }
  return;
 }
 if(!b){
  if(secretRange(world.lab.center,g.p)>315)return;
  b=g.secretBoss=createSecretBoss(g,world);
  g.enemies.push(b);
  g.evoNotice={text:SECRET_BOSS_NAME+' · уклоняйтесь, затем бейте ядро',until:g.t+4};
  sfx('warning');
 }
 if(b.hp<=0)return;
 if(!g.enemies.includes(b))g.enemies.push(b);
 b.dir=Math.atan2(g.p.y-b.y,g.p.x-b.x);
 // Finish the telegraphed sequence before changing tempo. Never cut an opening short.
 if(b.cast){stepArchonCast(b,g,dt);return}
 if(b.phase===1&&b.hp<=Math.ceil(b.max*.55)&&!secretCoreOpen(b,g.t)){
  b.phase=2;b.transitionAt=g.t;b.cd=1.12;activateArchonNodes(g,b);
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
// Render attack geometry from the combat's radius, width and locked angle.
// Thin dark/bronze boundaries are constant; organic detail only fills the legal area.
function archonAnnulus(x,y,inner,outer){
 ctx.beginPath();ctx.arc(x,y,outer,0,Math.PI*2);
 if(inner>0){ctx.moveTo(x+inner,y);ctx.arc(x,y,inner,0,Math.PI*2,true)}
 ctx.clip('evenodd');
}
function archonRim(x,y,r,color,thickness){
 ctx.beginPath();ctx.arc(x,y,Math.max(1,r),0,Math.PI*2);
 ctx.strokeStyle=color;ctx.lineWidth=thickness;ctx.stroke();
}
function archonRing(x,y,r,width,charge,live){
 const inner=Math.max(0,r-width),outer=r+width;
 ctx.save();archonAnnulus(x,y,inner,outer);
 for(const edge of [inner+2,outer-2]){
  archonRim(x,y,edge,'#161c20',8);
  archonRim(x,y,edge,live?'#dfc99d':'#b38b6f',3);
 }
 // Broken mineral/organic fissures, not a solid translucent disc.
 const n=Math.min(72,Math.max(24,Math.ceil(r/10)));
 if(live){
  // A cracked continuous scar inside the annulus, broken by uneven chitin.
  // Local edges and every shard remain clipped to the authoritative ring.
  for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2,next=(i+.94)/n*Math.PI*2,spread=width*(.32+.22*Math.sin(i*17.3));
   const aR=r+Math.sin(i*9.1)*width*.24,bR=r+Math.sin((i+1)*9.1)*width*.24;
   const point=(angle,d)=>[Math.round(x+Math.cos(angle)*d),Math.round(y+Math.sin(angle)*d)];
   secretPoly([point(a,aR-spread),point(next,bR-spread*.7),point(next,bR+spread),point(a,aR+spread*.8)],'#392934');
   ctx.strokeStyle=i%4?'#b18a78':'#95b9b2';ctx.lineWidth=4;ctx.beginPath();
   ctx.moveTo(...point(a,aR));ctx.lineTo(...point((a+next)/2,(aR+bR)/2+spread*.2));ctx.lineTo(...point(next,bR));ctx.stroke();
   if(i%3===0){const tip=r+(i%2?1:-1)*width*.75;
    secretPoly([point(a,aR),point(next,bR),point((a+next)/2,tip)],'#72535d');
    const [px,py]=point((a+next)/2,tip);rect(px-3,py-3,6,6,'#ad8c78');
   }
  }
 }
 for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2,theta=a+.014*Math.sin(i*31),sign=i%2?1:-1;
  const mid=r+Math.sin(i*47)*width*.36,tip=r+sign*width*(.36+.45*charge);
  const x1=Math.round(x+Math.cos(a)*mid),y1=Math.round(y+Math.sin(a)*mid);
  const x2=Math.round(x+Math.cos(theta)*tip),y2=Math.round(y+Math.sin(theta)*tip);
  ctx.strokeStyle=live?'#3b242d':'#45323c';ctx.lineWidth=live?10:5;
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.strokeStyle=live?(i%4?'#b88972':'#a3d8ce'):'#795568';ctx.lineWidth=live?3:2;
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  if(live){rect(x2-3,y2-3,6,6,'#38252a');rect(x2-1,y2-2,3,3,i%4?'#d4a985':'#c3e3d3')}
  else if(i%3===0){rect(x2-2,y2-2,4,4,'#aa7e68')}
 }
 // This thin inner progress arc is timing, never a shrinking safe/danger band.
 if(!live){
  ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,Math.PI*2*charge-Math.PI/2);
  ctx.strokeStyle='#c1a68d';ctx.lineWidth=3;ctx.stroke();
 }
 ctx.restore();
}
function archonLaneFrame(width,charge,live,spoke){
 const edge=live?(spoke?'#b9e4dc':'#e0b897'):'#bb947b';
 ctx.fillStyle='#11191d';
 for(const y of [-width,width-7])ctx.fillRect(0,y,650,7);
 ctx.fillRect(0,-width,7,width*2);ctx.fillRect(643,-width,7,width*2);
 ctx.fillStyle=edge;
 for(const y of [-width+2,width-5])ctx.fillRect(0,y,650,3);
 ctx.fillRect(2,-width+1,3,width*2-2);ctx.fillRect(645,-width+1,3,width*2-2);
 if(!live){
  for(let d=20;d<642;d+=40){
   // Alternating bronze ribs mark whole envelope before contact.
   const h=Math.min(width-5,spoke?7:13);
   if(h>0){rect(d,-width+5,9,h,'#987560');rect(d,width-5-h,9,h,'#987560')}
   rect(d-7,-2,7,4,d<650*charge?'#cfb596':'#55434a');
  }
 }
}
function archonRay(origin,angle,width,charge,live,spoke=false,t=0){
 ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(angle);
 ctx.beginPath();ctx.rect(0,-width,650,width*2);ctx.clip();
 archonLaneFrame(width,charge,live,spoke);
 if(live&&spoke){
  // The core releases a narrow, jagged discharge. Full width still reads
  // from the two boundaries. Geometry rotates only via archonAngle().
  const phase=Math.floor(t*23),pts=[];
  for(let i=0;i<=36;i++){
   const x=i*650/36,y=i===0||i===36?0:Math.round(Math.sin(i*13.9+phase)*Math.min(10,width*.57)/3)*3;
   pts.push([x,y]);
  }
  for(const [color,w] of [['#152b30',12],['#4d8e94',7],['#bde6dc',3]]){
   ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();
   pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  }
  for(let i=3;i<pts.length;i+=7){const [x,y]=pts[i],side=i%2?-1:1;
   rect(x-2,y-2,5,5,'#d0eee0');rect(x+5,y+side*7-1,4,3,'#77c3c4');
  }
 }else if(live){
  // Connected, visibly tapered cable-flesh from the exact committed claw.
  // Overlapping pixel strips retain a broken silhouette without an opaque lane.
  for(let d=0;d<650;d+=10){
   const u=d/650,wr=Math.max(4,width*(.67-.48*u)+Math.sin(d*.18)*width*.14),
    cy=Math.round(Math.sin(d*.027)*Math.sin(u*Math.PI*.85)*width*.44/3)*3;
   const h=Math.round(wr/3)*3;
   rect(d,cy-h-3,13,h*2+6,'#201923');
   rect(d,cy-h,12,h*2,'#48333f');
   rect(d,cy-h*.66,10,Math.max(3,h*.55),'#805964');
   if(d%30===0)rect(d+2,cy-h*.45,3,Math.max(3,h*.95),'#ba8b77');
   if(d%50===0)rect(d+4,cy-h*.58,4,3,'#a7c7bc');
   if(d>20&&d%40===0){const side=(d/40)%2?1:-1,tip=cy+side*(h+11);
    secretPoly([[d,cy+side*h*.4],[d+21,tip],[d+10,cy+side*h*.75]],'#44313e');
    rect(d+16,tip-1,4,3,'#8e6e75');}
  }
 }
 ctx.restore();
}
function archonSweepGuide(b,angle,end,sign){
 // Sparse arc arrows predict the movement; no filled wedge/false hit area.
 for(const radius of [170,320,500]){
  ctx.beginPath();ctx.arc(b.x,b.y,radius,angle,end,sign<0);
  ctx.strokeStyle='#675354';ctx.lineWidth=2;ctx.setLineDash?.([8,12]);ctx.stroke();ctx.setLineDash?.([]);
  const a=angle+sign*.38,ax=b.x+Math.cos(a)*radius,ay=b.y+Math.sin(a)*radius;
  ctx.save();ctx.translate(ax,ay);ctx.rotate(a+sign*Math.PI/2);
  ctx.strokeStyle='#a18674';ctx.lineWidth=3;ctx.beginPath();
  ctx.moveTo(-7,-6);ctx.lineTo(3,0);ctx.lineTo(-7,6);ctx.stroke();ctx.restore();
 }
}
function archonSeal(m){
 const progress=clamp(1-m.left/m.delay,0,1),live=m.left<=0,r=m.r;
 ctx.save();ctx.beginPath();ctx.arc(m.x,m.y,r,0,Math.PI*2);ctx.clip();
 archonRim(m.x,m.y,r-2,'#20202a',8);archonRim(m.x,m.y,r-2,live?'#e4bc96':'#b08d78',3);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,d=r-12;
  const x=m.x+Math.cos(a)*d,y=m.y+Math.sin(a)*d;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  rect(-7,-3,14,6,'#3b3038');rect(-3,-2,10,4,live?'#be9a85':'#977368');ctx.restore();
 }
 if(!live){
  archonRim(m.x,m.y,Math.max(2,r*(1-progress)),'#ba9b85',3);
  rect(m.x-7,m.y-2,14,4,'#8e7770');rect(m.x-2,m.y-7,4,14,'#8e7770');
 }else{
  const age=clamp(-m.left/.24,0,1),radius=r*(.50+.45*age);
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.14*Math.sin(i*7),d=r*(.78+.12*age),dx=Math.cos(a),dy=Math.sin(a);
   secretPoly([[m.x+dx*8-dy*7,m.y+dy*8+dx*7],[m.x+dx*d,m.y+dy*d],[m.x+dx*8+dy*7,m.y+dy*8-dx*7]],'#674653');
  }
  for(let i=0;i<15;i++){
   const a=i*2.39,dist=radius*(.37+(i%5)*.135),x=m.x+Math.cos(a)*dist,y=m.y+Math.sin(a)*dist;
   const size=Math.round((7-3*age)/2)*2;
   rect(x-size/2-2,y-size/2-2,size+4,size+4,'#36242d');
   rect(x-size/2,y-size/2,size,size,i%3?'#a16d72':'#b8d2c2');
  }
  archonRim(m.x,m.y,Math.min(r-5,radius),'#986872',4);
  rect(m.x-6,m.y-6,12,12,'#52343e');rect(m.x-3,m.y-3,6,6,'#dab8a2');
 }
 ctx.restore();
}
function drawSecretLabEffects(g){
 const b=g.secretBoss,q=b?.cast;
 drawArchonNodeLinks(g,b);
 if(!q)return;
 const charge=clamp(1-q.left/q.total,0,1),live=q.left<=0;
 ctx.save();secretLabClip();
 if(q.fired)ctx.globalAlpha=clamp(q.flash/.24,0,1);
 if(q.kind==='pressure')archonRing(b.x,b.y,q.radius,q.width,charge,live);
 if(q.kind==='rake')archonRay(q.origin,q.angle,q.width,charge,live,false,g.t);
 if(q.kind==='spokes'){
  for(let i=0;i<3;i++){
   const angle=archonAngle(q)+i*ARCHON_ARC,end=q.angle+i*ARCHON_ARC+q.sign*q.travel;
   if(!q.fired&&!live)archonSweepGuide(b,angle,end,q.sign);
   archonRay(b,angle,q.width,charge,live,true,g.t);
  }
 }
 if(q.kind==='hunt'){
  for(const m of q.marks){
   if(m.left<-.24)continue;
   ctx.save();if(!q.fired&&m.left<=0)ctx.globalAlpha*=clamp(1+m.left/.24,0,1);
   archonSeal(m);ctx.restore();
  }
 }
 ctx.restore();
}

function drawArchonNodeLinks(g,b){
 if(!b?.nodes||!archonNodesLeft(b))return;
 const live=!secretCoreOpen(b,g.t),t=g.t;
 ctx.save();secretLabClip();
 for(const n of b.nodes){
  if(n.hp<=0)continue;
  const near=secretRange(n,g.p)<=ARCHON_NODE_REACH;
  if(live){ctx.beginPath();ctx.arc(n.x,n.y,ARCHON_NODE_REACH,0,Math.PI*2);ctx.strokeStyle=near?'#a2ffe5':'#63b8b8a0';ctx.lineWidth=near?3:2;ctx.setLineDash?.([9,9]);ctx.stroke();ctx.setLineDash?.([])}
  const dx=n.x-b.x,dy=n.y-b.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
  for(let i=0;i<=24;i++){
   const u=i/24,curve=10*Math.sin(u*Math.PI*2)*(1-Math.abs(2*u-1));
   const x=b.x+dx*u+nx*curve,y=b.y+dy*u+ny*curve;
   rect(x-5,y-5,10,10,'#2d172b');rect(x-3,y-3,6,6,live?'#784359':'#444047');
   if(live&&((Math.floor(t*13+i)%9)<2))rect(x-2,y-2,4,4,'#a4f5dc');
  }
 }
 ctx.restore();
}
function drawArchonNodes(g,b){
 if(!b?.nodes)return;
 const active=!secretCoreOpen(b,g.t),t=g.t;
 for(const n of b.nodes){
  const dead=n.hp<=0,age=t-(n.destroyedAt??t);
  if(dead&&age>=.9)continue;
  const pulse=.5+.5*Math.sin(t*5+n.index*2),near=secretRange(n,g.p)<=ARCHON_NODE_REACH;
  ctx.save();ctx.translate(n.x,n.y);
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
  const label=active?'УЗЕЛ '+(n.index+1)+(near?' · БЕЙ':' · ПОДОЙДИ'):'СПИТ';
  rect(-23,-40,46,6,'#10181b');rect(-22,-39,44*n.hp/n.max,4,active?'#8ce8ce':'#6d8184');
  ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle=active?'#c3fff1':'#a3b2b0';ctx.fillText(label,0,-43);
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
 const live=b.nodes?.filter(n=>n.hp>0)||[];
 if(live.length){for(const n of live){left=Math.min(left,n.x-43);right=Math.max(right,n.x+43);top=Math.min(top,n.y-58);bottom=Math.max(bottom,n.y+38)}
  return {x:(left+right)/2,y:(top+bottom)/2,zoom:Math.min(zoom,width/635,height/555,width/(right-left+26),height/(bottom-top+26))};}
 return {x:(p.x+b.x)/2,y:(top+bottom)/2,zoom:Math.min(zoom,width/635,height/555)};
}
function archonStatus(b,t){
 const title='Архонт '+(b.phase===2?'II':'I')+' · '+Math.ceil(100*b.hp/b.max)+'%';
 if(b.phase===2&&b.nodes){
  const left=archonNodesLeft(b),open=secretCoreOpen(b,t),tell=b.cast?' · '+ARCHON_TELLS[b.cast.kind]:'';
  return title+(open?(left?' · ЯДРО '+Math.max(0,Math.ceil(b.nodeWindowUntil-t))+'с':' · ЯДРО ОТКРЫТО'):' · Узлы '+left+'/3')+tell;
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
 }else if(q?.kind==='hunt'){
  for(const m of q.marks){
   if(m.left<-.15||m.left>.23)continue;
   const dx=m.x-b.x,dy=m.y-b.y;
   const reach=clamp(1-m.left/.23,0,1);
   const root=dx<0?-18:42;
   for(let i=0;i<=reach*32;i++){
    const u=i/32;
    const x=root+(dx-root)*u+Math.sin(u*6.28)*18;
    const y=65+(dy-65)*u;
    rect(x-3,y-3,6,6,'#342931');if(i%3===0)rect(x-1,y-1,2,2,'#95796e');
   }
  }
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
 if(open){ctx.font='bold 10px sans-serif';ctx.fillStyle='#b8f4ec';ctx.fillText('ЯДРО ОТКРЫТО',0,y-18)}
 else if(b.nodes){ctx.font='bold 10px monospace';ctx.fillStyle='#a7e7d5';ctx.fillText('ПАНЦИРЬ · УЗЛЫ '+archonNodesLeft(b)+'/3',0,y-18)}
 ctx.restore();
}
