
'use strict';
// Visual-only five-stage sprite animation. Damage, travel, LOS and timing
// still come exclusively from the committed game state. No RNG or new targets.
const ordinaryMotionArt=['a','b','c'].map(k=>{const img=typeof Image==='function'?new Image():null;if(img)img.src='ordinary-motion-'+k+'-final.png?v=200d3ordinarymotion';return img});
const ordinaryMotionCell=[128,128,192];
const ORDINARY_MOTION={
 grunt:[0,0],fast:[0,1],charger:[0,2],spitter:[0,3],
 carrier:[1,0],brood:[1,1],'jammer-melee':[1,2],shellback:[1,3],
 leech:[2,0],whisperer:[2,1],jammer:[2,2],acidPool:[2,3],acidImpact:[0,3],decoy:[2,1]
};
const ordinaryPoolFrames=new WeakMap();
function ordinaryMotionReady(kind){
 const cfg=ORDINARY_MOTION[kind];if(!cfg)return false;
 const img=ordinaryMotionArt[cfg[0]],cell=ordinaryMotionCell[cfg[0]];
 return !!(img?.complete&&img.naturalWidth===cell*5&&img.naturalHeight===cell*4)
}
function ordinaryMotionStamp(kind,phase,x,y,a,extent,alpha=1,pen=ctx){
 if(!ordinaryMotionReady(kind)||extent<=0||alpha<=0)return false;
 const [sheet,row]=ORDINARY_MOTION[kind],s=ordinaryMotionCell[sheet],im=ordinaryMotionArt[sheet],f=clamp(phase|0,0,4);
 // Grid-cell anchors preserve the original frame-to-frame growth, and one
 // uniform scale preserves aspect ratio. Never draw tiled fragments or stretch.
 pen.save();pen.globalAlpha*=Math.min(1,alpha);pen.imageSmoothingEnabled=false;
 pen.translate(Math.round(x),Math.round(y));pen.rotate(a||0);
 pen.drawImage(im,f*s,row*s,s,s,-extent/2,-extent/2,extent,extent);pen.restore();return true
}
function ordinaryWarmupFrame(u){return u<.52?0:1}
function ordinaryStrikeFrame(age,hold=.13){return age<hold?2:age<hold+.14?3:4}
function ordinaryMeleeKind(e){return e.kind==='jammer'?'jammer-melee':e.kind}
function drawOrdinaryMotionMelee(e,m,q,g,air){
 const kind=ordinaryMeleeKind(e);if(!ordinaryMotionReady(kind))return false;
 const wind=m.phase==='windup',strike=m.phase==='strike',age=g.t-(m.contactAt??m.strikeAt);
 const reach=q.pounce?m.path+e.r+R:q.range,u=clamp((g.t-m.at)/q.wind,0,1),radial=q.half===Math.PI;
 if(wind){
  if(!air){ctx.save();meleeShape(e,m,q);ctx.clip();if(typeof ishClipSight==='function')ishClipSight(m,reach+2);ordinaryMotionFloor(kind,m.x-reach,m.y-reach,reach*2,reach*2,u);ctx.restore();return true}
  if(typeof fixtures!=='undefined'&&fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))return true;
  const d=radial?0:Math.min(q.range*.42,18),x=e.x+Math.cos(m.a)*d,y=e.y+Math.sin(m.a)*d-14;
  ordinaryMotionStamp(kind,ordinaryWarmupFrame(u),x,y,m.a,radial?q.range*1.10:Math.max(34,q.range*.95),.58+.34*u);
  return true
 }
 if(!air||age<0||(!strike&&age>.40))return true;
 const phase=ordinaryStrikeFrame(age,q.strike),fade=phase===2?1:Math.max(0,1-(age-q.strike)/Math.max(.26,.40-q.strike));
 const dx=Math.cos(m.a),dy=Math.sin(m.a);
 // Strike comes from actual current swept pounce position, otherwise the
 // committed origin, inside exactly the old geometry and collision sight.
 const x=q.pounce?e.x+dx*7:radial?m.x:m.x+dx*q.range*.48;
 const y=q.pounce?e.y+dy*7-5:radial?m.y-8:m.y+dy*q.range*.48-3;
 const size=q.pounce?Math.min(70,2*(e.r+R)):radial?q.range*1.85:q.range*1.18;
 ctx.save();meleeShape(e,m,q);ctx.clip();if(typeof ishClipSight==='function')ishClipSight(m,reach+2);
 ordinaryMotionStamp(kind,phase,x,y,m.a,size,fade);
 ctx.restore();return true
}
function ordinaryMotionFloor(kind,x,y,w,h,u){
 if(typeof organicWarningKind!=='function')return;
 const k=organicWarningKind(kind);ctx.save();
 ctx.globalAlpha=.13+.08*u;ctx.fillStyle=k.mid;ctx.fillRect(x,y,w,h);
 // Boundaries remain the actual filled region, never a generic stripe/rim.
 if(typeof organicWarningTile==='function'){const tile=organicWarningTile(kind);if(tile){ctx.globalAlpha=.18+.17*u;ctx.fillStyle=tile;ctx.fillRect(x,y,w,h)}}
 ctx.restore()
}
function drawOrdinaryMotionLane(reach,r,f,kind,swept){
 if(!ordinaryMotionReady(kind))return false;
 const u=clamp(f,0,1);
 ordinaryMotionFloor(kind,swept?-r:0,-r,reach+(swept?2*r:0),r*2,u);
 // A compact prepared effect grows only at the emitter. An aim path is the
 // subdued actual footprint, not huge repeated impact stamps before contact.
 ordinaryMotionStamp(kind,ordinaryWarmupFrame(u),Math.min(15,reach*.25),0,0,Math.min(61,Math.max(34,r*1.65)),.68+.21*u);
 return true
}
function drawOrdinaryMotionCircle(kind,x,y,r,f,fake){
 if(!ordinaryMotionReady(kind))return false;const u=clamp(f,0,1);
 if(fake){ordinaryMotionStamp(kind,0,x,y,0,Math.min(52,r*.75),.19+.07*u);return true}
 ordinaryMotionFloor(kind,x-r,y-r,r*2,r*2,u);
 ordinaryMotionStamp(kind,ordinaryWarmupFrame(u),x,y,0,Math.min(r*1.65,224),.50+.33*u);
 return true
}
function drawOrdinaryMotionBody(e,t,x,y,a){
 if(e.elder||e.mini||e.secretBoss||e.archonNode)return false;
 const kind=e.kind==='shellback'?'shellback':e.special;if(!['charger','spitter','shellback'].includes(kind)||!ordinaryMotionReady(kind))return false;
 const wind=e.state==='windup',charge=e.state==='charge',age=t-(e.attackAt??-10);
 if(wind){const u=clamp(1-e.wind/(e.windTotal||.7),0,1);ordinaryMotionStamp(kind,ordinaryWarmupFrame(u),x,y-2,a,kind==='spitter'?40:49,.68+.27*u);return true}
 if(charge){
  // The actual moving enemy carries the continuous chitin crest; the rear
  // sheds a single decaying residue, never a line of repeated fragments.
  ordinaryMotionStamp(kind,2,e.x+Math.cos(a)*12,e.y+Math.sin(a)*12-9,a,kind==='shellback'?88:82,.98);
  ordinaryMotionStamp(kind,3,e.x-Math.cos(a)*25,e.y-Math.sin(a)*25-4,a,46,.57);
  return true
 }
 if(age>=0&&age<.23){
  // Acid is fired by the actual projectile renderer, only the muzzle recoil
  // remains attached to the source during release.
  ordinaryMotionStamp(kind,age<.11?2:3,x,y,a,38,1-age/.23);return true
 }
 return false
}
function drawOrdinaryAreaBody(e,t){
 if(e.elder||e.mini||!['leech','whisperer'].includes(e.kind)||!ordinaryMotionReady(e.kind)||e.state!=='windup')return false;
 const u=clamp(1-e.wind/(e.windTotal||1),0,1);
 return ordinaryMotionStamp(e.kind,ordinaryWarmupFrame(u),e.x,e.y-(e.kind==='leech'?15:27),e.attackDir||0,52,.65+.26*u)
}
function drawOrdinaryAcidShot(b,a,t){
 if(b.kind!=='acid'||b.ishBoss||b.secretBoss||b.miniBoss||!ordinaryMotionReady('spitter'))return false;
 // Swell through two actual distinct travel cells; keep the bulb center on
 // the committed shot trajectory. Flight alpha is constant, no artificial delay.
 const phase=b.life>1.63?1:2;
 return ordinaryMotionStamp('spitter',phase,b.x-Math.cos(a)*7,b.y-Math.sin(a)*7-9,a,phase===1?44:52,.98)
}
function drawOrdinarySpecialArea(q,g){
 if(!['leech','whisperer','jammer','decoy','acidImpact','shellTrail','shellImpact'].includes(q.kind))return false;
 const kind=q.kind==='shellTrail'||q.kind==='shellImpact'?'shellback':q.kind;
 if(!ordinaryMotionReady(kind))return false;
 const age=g.t-q.at;if(age<0||age>=q.life)return true;const u=clamp(age/q.life,0,1);
 if(q.kind==='acidImpact'){ordinaryMotionStamp('spitter',age<.18?3:4,q.x,q.y-5,q.a,45,1-u*u);return true}
 if(q.kind==='shellTrail')return true
 if(q.kind==='shellImpact'){ordinaryMotionStamp(kind,age<.16?2:age<.31?3:4,q.x,q.y-9,q.a,58,1-u*u);return true}
 if(q.kind==='decoy'){ordinaryMotionStamp('whisperer',4,q.x,q.y,0,50,(1-u)*.28);return true}
 if(q.kind==='jammer'&&g.boss)return true;
 const phase=ordinaryStrikeFrame(age,.19),fade=phase===2?1:Math.max(0,1-(age-.19)/(q.life-.19));
 ctx.save();specialEnemyClip(q);
 // A single large generated organic rupture spreads at the real contact, then
 // folds into two different authored decay frames. No radial tiled fragments.
 ordinaryMotionStamp(kind,phase,q.x,q.y,q.a||0,Math.min(q.r*2.15,366),fade);
 ctx.restore();return true
}
function drawOrdinaryAreaContact(q,g){
 if(!q.contact||!['leech','whisperer','jammer','shellImpact'].includes(q.kind))return false;
 const kind=q.kind==='shellImpact'?'shellback':q.kind;
 if(!ordinaryMotionReady(kind))return false;
 const age=g.t-q.at;if(age<0||age>.35)return true;
 const dx=q.contact.x-q.x,dy=q.contact.y-q.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),f=1-age/.35;
 if(q.kind==='leech'&&d>8&&age<.28)ordinaryMotionStamp('leech',age<.15?2:3,q.x+dx*.5,q.y+dy*.5-10,a,Math.min(92,d+20),f*.78);
 ordinaryMotionStamp(kind,age<.15?2:3,q.contact.x,q.contact.y-10,a,36,f*.9);return true
}
function drawOrdinaryMotionPool(q,g,ground,pad,fade){
 if(!ordinaryMotionReady('acidPool')||!ground||typeof document==='undefined')return false;
 const age=g.t-q.at;let phase;
 if(age<.10)phase=0;else if(age<.19)phase=1;else if(age<.45)phase=2;else if(q.until-g.t<.55)phase=4;else phase=2+(Math.floor((age-.45)*2.6)%2);
 let frames=ordinaryPoolFrames.get(ground);
 if(!frames){frames=new Map();ordinaryPoolFrames.set(ground,frames)}
 let c=frames.get(phase);
 if(!c){
  c=document.createElement('canvas');c.width=c.height=pad*2;const p=c.getContext('2d');if(!p)return false;
  ordinaryMotionStamp('acidPool',phase,pad,pad,0,q.r*2.12,1,p);
  // Original irregular stain alpha is the exact visual mask (already clips
  // walls and sight). The new fluid's moving surface cannot imply extra danger.
  p.globalCompositeOperation='destination-in';p.drawImage(ground,0,0);frames.set(phase,c)
 }
 ctx.save();ctx.globalAlpha=fade*(age<ACID_POOL.grace?.74:.93);ctx.drawImage(c,Math.round(q.x-pad),Math.round(q.y-pad));ctx.restore();return true
}
