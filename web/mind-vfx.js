'use strict';
// Art only: state and contact resolution remain in mindStep/updateAnomaly.
const mindEntityImage=typeof Image==='function'?new Image():null,mindHazardImage=typeof Image==='function'?new Image():null;
const mindEntityBoxes=[[15,19,113,108],[12,16,115,112],[8,18,120,110],[16,18,112,109],[10,14,117,114],[16,9,111,118],[8,11,120,117],[15,13,113,115]];
const mindHazardBoxes=[[9,62,151,97],[9,31,151,128],[9,47,151,113],[45,9,115,151],[9,12,151,148],[9,11,151,148],[9,50,151,109],[9,47,151,113],[9,49,151,110],[9,13,151,146],[9,52,151,108],[16,9,143,151]];
function mindRefreshArt(){if(typeof refreshGuideSprites==='function')refreshGuideSprites()}
if(mindEntityImage){mindEntityImage.onload=mindRefreshArt;mindEntityImage.src='mind-entities.png?v=190d158dev130final'}
if(mindHazardImage){mindHazardImage.onload=mindRefreshArt;mindHazardImage.src='mind-hazards.png?v=190d158dev130final'}
function mindEntityReady(){return !!(mindEntityImage?.complete&&mindEntityImage.naturalWidth===512&&mindEntityImage.naturalHeight===256)}
function mindHazardReady(){return !!(mindHazardImage?.complete&&mindHazardImage.naturalWidth===640&&mindHazardImage.naturalHeight===480)}
const mindBornAt=new WeakMap();let mindMotion;
function mindReduced(){if(typeof feedbackReducedMotion==='function')return feedbackReducedMotion();if(!mindMotion&&typeof matchMedia==='function')mindMotion=matchMedia('(prefers-reduced-motion: reduce)');return !!mindMotion?.matches}
function mindBirth(g,q){if(q)mindBornAt.set(q,g.t)}
function mindRecord(g,type,q){
 if(!q)return;const life=type==='markStrike'?.34:type==='riftFade'||type==='gravityFade'?.38:type==='hunterHit'?.32:.44;
 const list=g.mindFx??=[];while(list.length>=24)list.shift();list.push({type,x:q.x,y:q.y,r:q.r,at:g.t,until:g.t+life});
}
function mindExpire(g){if(g.mindFx)g.mindFx=g.mindFx.filter(q=>q.until>g.t)}
function mindEntityStamp(pen,i,x,y,size,alpha=1){
 if(!mindEntityReady())return false;const [l,t,r,b]=mindEntityBoxes[i],w=r-l,h=b-t,s=size/128;
 pen.save();pen.globalAlpha*=Math.max(0,Math.min(1,alpha));pen.imageSmoothingEnabled=false;
 // Same 128px local anchor for every pose, never recenter by alpha silhouette.
 if('filter' in pen)pen.filter=i<4?'brightness(1.40) saturate(.85)':'brightness(1.82) saturate(1.05)';
 pen.drawImage(mindEntityImage,i%4*128+l,Math.floor(i/4)*128+t,w,h,Math.round(x)+(l-64)*s,Math.round(y)+(t-70)*s,w*s,h*s);pen.restore();return true;
}
function mindGhostArt(pen,x,y,t,hunter,lifeAge=10,portrait=false){
 if(!mindEntityReady())return false;const row=hunter?4:0,size=hunter?110:82,reduce=mindReduced();
 const active=lifeAge>.30,phase=reduce||portrait?1:1+Math.floor(t*4.2)%2;
 // The entity can contact immediately during emergence, so never become invisible.
 if(!active)return mindEntityStamp(pen,row,x,y,size,.82+.18*lifeAge/.30);
 return mindEntityStamp(pen,row+phase,x,y,size,hunter?.99:.91);
}
function mindHazardStamp(pen,i,x,y,angle,size,alpha=1){
 if(!mindHazardReady())return false;const [l,t,r,b]=mindHazardBoxes[i],w=r-l,h=b-t,s=size/Math.max(w,h);
 pen.save();pen.globalAlpha*=Math.max(0,Math.min(1,alpha));pen.imageSmoothingEnabled=false;pen.translate(Math.round(x),Math.round(y));pen.rotate(angle);
 if('filter' in pen)pen.filter=i<4?'brightness(1.28)':i<8?'brightness(1.30)':'brightness(1.36)';
 pen.drawImage(mindHazardImage,i%4*160+l,Math.floor(i/4)*160+t,w,h,-w*s/2,-h*s/2,w*s,h*s);pen.restore();return true;
}
function mindCircle(pen,r){pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.clip()}
function mindEdge(pen,r,sprite,alpha=1,low=false){
 // Native curved fracture fragments trace the stable actual boundary. All
 // pieces are clipped by the caller: no generic drawn circle or dashed line.
 const n=Math.ceil(2*Math.PI*r/(low?37:30));
 for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2,center=r-10;
  mindHazardStamp(pen,sprite,Math.cos(a)*center,Math.sin(a)*center,a+Math.PI/2+.18*Math.sin(i*1.6),45+8*Math.sin(i*2.7)**2,alpha*(.85+.15*Math.sin(i*2.7)**2));
 }
}
function mindAnomaly(a,t,pen=ctx,portrait=false){
 if(!a||!mindHazardReady())return false;
 const age=t-a.arm,armed=age>=0,u=clamp(1+age/1.15,0,1),rift=a.type==='rift',reduce=mindReduced(),low=typeof settings!=='undefined'&&settings.quality==='low';
 if(t>=a.until)return true;
 pen.save();pen.translate(a.x,a.y);
 // Outside the 100 damage radius the gravity field only attracts. No rim or
 // colored filled region: a few sparse inward streaks indicate that motion.
 if(!rift&&armed&&!portrait){pen.save();mindCircle(pen,185);const n=low?6:10;for(let i=0;i<n;i++){const f=reduce?.45:(i*.618-age*.48%1+1)%1,r=111+f*68,angle=i*2.39-(reduce?0:age*.25);mindHazardStamp(pen,7,Math.cos(angle)*r,Math.sin(angle)*r,angle+Math.PI,27,.38+.15*(1-f))}pen.restore()}
 pen.save();mindCircle(pen,a.r);
 pen.fillStyle=rift?'#0c211f45':'#241b1249';pen.beginPath();pen.arc(0,0,a.r,0,Math.PI*2);pen.fill();
 // Boundary does not fade before actual expiry. Core crosses seamlessly from
 // charging to fully active at arm; all pieces remain clipped to exact radius.
 mindEdge(pen,a.r,rift?2:6,armed?.88:.60+.36*u,low);
 if(rift){
  const extent=armed?183:147+u*25;
  mindHazardStamp(pen,armed?1:0,0,0,-.22,extent,armed?.98:.78+.22*u);
  if(armed||u>.35){const n=low?4:7;for(let i=0;i<n;i++){const f=reduce?.33:(i*.618+Math.max(0,age)*.55)%1,angle=i*2.39;mindHazardStamp(pen,3,Math.cos(angle)*(19+f*57),Math.sin(angle)*(19+f*57),angle+.45,16+f*10,.42*(1-f)+.16)}}
 }else{
  const spin=reduce?0:Math.max(0,age)*.65;
  if(armed)mindHazardStamp(pen,5,0,0,spin,148,.98);
  for(let i=0;i<3;i++){const angle=i*Math.PI*2/3+spin;mindHazardStamp(pen,4,Math.cos(angle)*(armed?46:32+u*15),Math.sin(angle)*(armed?46:32+u*15),angle+1.6,89,armed?.76:.56+.39*u)}
 }
 pen.restore();pen.restore();return true;
}
function mindMark(q,t,pen=ctx){
 if(!mindHazardReady())return false;
 const f=clamp(1-q.left,0,1),r=q.r,extra=typeof R==='number'?R:15,low=typeof settings!=='undefined'&&settings.quality==='low';
 pen.save();pen.translate(q.x,q.y);
 // The 72-unit physical ground mark contacts the player's radius up to 87.
 // A thin subtle outer rim marks that contact tolerance, not another strike.
 pen.save();mindCircle(pen,r+extra);mindEdge(pen,r+extra,10,.36,low);pen.restore();
 pen.save();mindCircle(pen,r);pen.fillStyle='#2f173b57';pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.fill();mindEdge(pen,r,10,.76+.20*f,low);
 for(let i=0;i<3;i++){const a=i*2.094;mindHazardStamp(pen,8,Math.cos(a)*12,Math.sin(a)*12,a,92+f*30,.70+.28*f)}
 pen.restore();pen.restore();return true;
}
function drawMindGroundFx(g){
 if(!mindHazardReady())return;
 for(const q of g.mindFx??[]){const u=clamp((g.t-q.at)/(q.until-q.at),0,1),fade=1-u;if(fade<=0)continue;
  if(q.type==='markStrike'){ctx.save();ctx.translate(q.x,q.y);mindCircle(ctx,q.r);mindHazardStamp(ctx,9,0,0,0,2*q.r*.90,fade*.95);if(u>.20)mindHazardStamp(ctx,11,0,0,.4,74,fade*.42);ctx.restore()}
  if(q.type==='riftFade'||q.type==='gravityFade')mindHazardStamp(ctx,q.type==='riftFade'?3:7,q.x,q.y,0,31+u*8,fade*.42);
 }
}
function drawMindAir(g){
 if(!mindEntityReady())return;
 // The psychic entities ignore walls, so paint above fixtures. Unlike real
 // enemies they have translucent bodies without floor shadows or health bars.
 for(const q of g.ghosts){mindGhostArt(ctx,q.x,q.y,g.t,false,g.t-(mindBornAt.get(q)??g.t-1))}
 if(g.hunter)mindGhostArt(ctx,g.hunter.x,g.hunter.y,g.t,true,g.t-(mindBornAt.get(g.hunter)??g.t-1));
 for(const q of g.mindFx??[]){const u=clamp((g.t-q.at)/(q.until-q.at),0,1),fade=1-u;if(fade<=0)continue;
  if(q.type==='phantomFade'||q.type==='phantomHit')mindEntityStamp(ctx,3,q.x,q.y,82*(1+u*.16),fade*(q.type==='phantomHit'?.95:.52));
  if(q.type==='hunterFade')mindEntityStamp(ctx,7,q.x,q.y,110*(1+u*.12),fade*.55);
  if(q.type==='hunterHit')mindEntityStamp(ctx,7,q.x,q.y,61*(1+u*.10),fade*.68);
 }
}
