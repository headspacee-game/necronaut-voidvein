'use strict';
// A second, sparse pass over the existing collision-clipped ground warnings.
// Never advance an attack, allocate an enemy timer or consume game RNG here.
const dangerTells=(()=>{
 const art=typeof Image==='function'?new Image():null;
 if(art)art.src='danger-tells.png?v=026';
 const phase=f=>f<.38?0:f<.78?1:2;
 function stamp(row,col,x,y,size,angle=0,alpha=1){
  if(!visibleRect(x-size,y-size,x+size,y+size))return;
  ctx.save();ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
  ctx.drawImage(art,col*128,row*128,128,128,-size/2,-size/2,size,size);ctx.restore()
 }
 function rim(o,r,progress,row,los=2){
  if(r<=10||!visibleRect(o.x-r,o.y-r,o.x+r,o.y+r))return;
  const n=r>110?9:6,d=r-10;
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,x=o.x+d*Math.cos(a),y=o.y+d*Math.sin(a);
   // Visions ignore walls in mind combat. Physical attacks require sight.
   if(los? !clearPath(o,{x,y},los):blocked(x,y,1))continue;
   stamp(row,phase(progress),x,y,25,row===2?0:a-Math.PI/2,.67+.3*progress)
  }
 }
 function lane(o,a,start,length,progress,row,beam=false){
  const dx=Math.cos(a),dy=Math.sin(a);
  for(let d=start+28;d<=length-10;d+=row===3?88:60){
   const x=o.x+dx*d,y=o.y+dy*d;
   if(beam?!beamHit(o,{x,y}):ordinaryBlocked(x,y,row===3?5:o.r))break;
   stamp(row,phase(progress),x,y,row===3?30:34,a,.72+.26*progress)
  }
 }
 function enemyTell(g,e){
  const t=g.t,m=e.melee,cast=e.ecoCast;
  let row=1,col=-1,angle=0;
  if(m){
   const q=meleeProfile(e),u=(t-m.at)/q.wind;
   col=m.phase==='windup'?phase(u):m.phase==='strike'?2:3;
   if(m.phase==='windup'){
    for(const a of (q.pounce?[m.a]:[m.a-q.half*.64,m.a,m.a+q.half*.64])){
     const d=q.pounce?m.path:q.range-8,x=m.x+Math.cos(a)*d,y=m.y+Math.sin(a)*d;
     if(q.pounce?d>0&&clearPath(m,{x,y},2):meleeHitArea(m,{x,y},q))stamp(1,col,x,y,17,a-Math.PI/2)
    }
   }
  }else if(e.pulseAt>t&&!g.boss){
   const u=1-(e.pulseAt-t)/JAMMER.wind;col=phase(u);rim(e,JAMMER.radius,u,1,R)
  }else if(e.state==='windup'){
   const u=1-e.wind/e.windTotal;col=phase(u);
   if(e.kind==='whisperer'){
    row=2;for(const q of e.mirages||[])if(!q.fake)rim(q,q.r+R,u,row)
   }else if(e.kind==='leech')rim(e,e.attackRadius+R,u,1);
   else{
    row=e.kind==='spitter'?3:0;angle=e.attackDir;
    for(const q of enemyAttackPaths(e,g))lane(e,q.a,q.start,q.length,u,row)
   }
  }else if(e.state==='charge'){row=0;col=2;angle=e.attackDir}
  else if(cast){
   // Support actions are not damage zones. Reuse the organ and corpse art.
   const u=(t-cast.at)/(cast.until-cast.at),q=cast.corpse;
   if(q&&ecoCanRaise(g,e,q))ecoStamp(0,phase(u),q.x,q.y-9,48,48,.85);
   if(q||cast.targets?.some(a=>ecoLinkValid(g,e,a)))ecoStamp(q?0:1,phase(u),e.x,e.y-64,42,38,.96);
   return
  }else if(e.elder||e.mini){
   for(const q of e.marks||[]){const u=1-q.left/q.total;col=Math.max(col,phase(u));rim(q,q.r+R,u,e.kind==='choir'?2:1)}
   for(const q of e.lanes||[]){row=0;angle=q.a;const u=1-q.left/q.total;col=Math.max(col,phase(u));lane(q,q.a,0,q.length,u,0,true)}
   if(e.volley){row=2;col=phase(1-e.volley.left/e.volley.total)}
   if(col<0&&e.recoverUntil>t)col=3
  }else if(e.recoverUntil>t||t-e.attackAt<.37||t-e.pulseFxAt<.37){
   row=e.kind==='spitter'?3:e.kind==='whisperer'?2:e.kind==='shellback'?0:1;
   col=t-e.attackAt<.12||t-e.pulseFxAt<.12?2:3
  }
  if(col<0)return;
  const h=e.elder?122:e.mini?111:e.jammer?106:e.kind==='whisperer'?79:m?43:53;
  stamp(row,col,e.x,e.y-h,e.elder||e.mini?42:m?26:37,angle,col===3?.59:1)
 }
 function draw(g){
  if(!art?.complete||art.naturalWidth!==512||labProtected(g))return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const q of g.visions)rim(q,q.r+R,1-q.left,2,0);
  for(const e of g.enemies)if(e.hp>0&&!e.secretBoss&&!e.archonNode&&visibleRect(e.x-560,e.y-560,e.x+560,e.y+560))enemyTell(g,e);
  ctx.restore()
 }
 function priority(g){
  return !labProtected(g)&&(g.visions.length>0||g.enemies.some(e=>e.hp>0&&
   (e.state==='windup'||e.state==='charge'||e.melee?.phase==='windup'||e.pulseAt>g.t||e.ecoCast||e.lanes?.length||e.marks?.length||e.volley)&&dist(e,g.p)<550))
 }
 return {draw,phase,priority}
})();
