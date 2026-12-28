'use strict';
// Art-only committed hostile attack snapshots. The engine is the sole source
// of hits, LOS, radius and timing; this module never changes combat state.
const specialEnemyAtlas=typeof Image==='function'?new Image():null;
if(specialEnemyAtlas)specialEnemyAtlas.src='hostile-special-vfx.png?v=190d166hostile';
// Every generated cell is centered on a common 128-pixel anchor.
const specialEnemyCrops=Array.from({length:18},()=>[6,6,116,116]);
const legacyEnemyAtlas=typeof Image==='function'?new Image():null;
if(legacyEnemyAtlas)legacyEnemyAtlas.src='enemy-special-vfx.png?v=190d154dev129';
const SPECIAL_ENEMY_FX={acidImpact:{row:0,life:.42},leech:{row:0,life:.70},whisperer:{row:1,life:.78},decoy:{row:1,life:.36},shellTrail:{row:2,life:.39},shellImpact:{row:2,life:.55},jammer:{row:3,life:.72},warden:{row:4,life:.80},choir:{row:5,life:.80}};
const specialSightCache=new WeakMap();
function specialEnemyArtReady(){return !!(specialEnemyAtlas?.complete&&specialEnemyAtlas.naturalWidth===384&&specialEnemyAtlas.naturalHeight===768)}
function specialEnemyFxRecord(g,kind,q,contact=null){
 const config=SPECIAL_ENEMY_FX[kind];if(!config)return;
 const list=g.specialEnemyFx??=[];
 for(let i=list.length-1;i>=0;i--)if(g.t-list[i].at>=list[i].life)list.splice(i,1);
 // Bound overlapping dust on weak mobile GPUs. Prefer retaining committed
 // area attacks over cosmetic shell trails when the cap is reached.
 if(list.length>=64){const dust=list.findIndex(e=>e.kind==='shellTrail');if(dust>=0)list.splice(dust,1);else list.shift()}
 list.push({kind,x:q.x,y:q.y,r:q.r??0,a:q.a??0,los:q.los??2,at:g.t,life:config.life,row:config.row,contact:contact?{x:contact.x,y:contact.y}:null});
}
function specialEnemyFxReset(g){g.specialEnemyFx=[]}
function specialEnemyFxTick(g){if(g.specialEnemyFx?.length)g.specialEnemyFx=g.specialEnemyFx.filter(q=>g.t-q.at<q.life)}
const legacyEnemyCrops=[[6,18,116,91],[6,36,116,56],[6,32,116,64],[12,47,105,73],[6,45,116,58],[6,33,116,63],[6,56,94,50],[6,46,116,58],[6,39,116,50],[6,40,74,50],[6,44,116,63],[6,35,116,58],[6,45,116,39],[6,43,116,58],[38,42,84,42],[6,39,116,49],[6,31,116,65],[6,34,116,59]];
function specialEnemyStamp(row,col,x,y,a,w,alpha,legacy=false){
 if(alpha<=0)return;const atlas=legacy?legacyEnemyAtlas:specialEnemyAtlas;if(!atlas?.complete||atlas.naturalWidth!==384||atlas.naturalHeight!==768)return;const [sx,sy,sw,sh]=(legacy?legacyEnemyCrops:specialEnemyCrops)[row*3+col],h=w*sh/sw;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 ctx.drawImage(atlas,sx+col*128,sy+row*128,sw,sh,-w/2,-h/2,w,h);ctx.restore()
}
// Jammer uses the player's physical radius in clearPath; reusing the radius-2
// Ish mask would falsely show paths behind tight corners. The conservative
// discrete-grid proof is the same, parameterized here without touching Ish.
function specialBlockedBox(cx,cy,half,grid,los){
 const {unit,x,y}=grid,eps=1e-7,x0=Math.floor((cx-half-eps-x)/unit),x1=Math.floor((cx+half+eps-x)/unit),y0=Math.floor((cy-half-eps-y)/unit),y1=Math.floor((cy+half+eps-y)/unit);
 for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++)if(!blocked(x+(ix+.5)*unit,y+(iy+.5)*unit,los))return false;
 return true
}
function specialCellPossible(q,cx,cy,half,grid){
 const dx=cx-q.x,dy=cy-q.y,d=Math.hypot(dx,dy),delta=Math.SQRT2*half+1e-7,min=Math.max(1,Math.ceil(Math.max(0,d-delta)/8)),max=Math.max(1,Math.ceil((d+delta)/8)),mid=Math.max(1,Math.ceil(d/8));
 const allBlocked=n=>{for(let j=1;j<=n;j++){const f=j/n,x=q.x+dx*f,y=q.y+dy*f;if(blocked(x,y,q.los)&&specialBlockedBox(x,y,half*f,grid,q.los))return true}return false};
 if(!allBlocked(mid))return true;for(let n=min;n<=max;n++)if(n!==mid&&!allBlocked(n))return true;return false
}
function specialEnemySight(q){
 if(q.los===2&&typeof ishSight==='function')return ishSight(q,q.r);
 const cached=specialSightCache.get(q);if(cached)return cached;
 const step=8,half=4,margin=Math.SQRT2*half,grid=typeof ishCollisionGrid==='function'?ishCollisionGrid():{unit:1,x:0,y:0},spans=[];
 for(let y=Math.floor((q.y-q.r)/step)*step;y<q.y+q.r;y+=step){let start=null;
  for(let x=Math.floor((q.x-q.r)/step)*step;x<q.x+q.r;x+=step){const keep=Math.hypot(x+half-q.x,y+half-q.y)<=q.r+margin&&specialCellPossible(q,x+half,y+half,half,grid);
   if(keep){if(start===null)start=x}else if(start!==null){spans.push([start,y,x-start,step]);start=null}
  }if(start!==null)spans.push([start,y,Math.ceil((q.x+q.r)/step)*step-start,step]);
 }
 specialSightCache.set(q,spans);return spans
}
function specialEnemyClip(q){ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.clip();const spans=specialEnemySight(q);if(spans){ctx.beginPath();for(const box of spans)ctx.rect(...box);ctx.clip()}}
function specialEnemyReduced(){return typeof feedbackReducedMotion==='function'&&feedbackReducedMotion()}
function drawSpecialArea(q,g){
 const age=g.t-q.at,u=clamp(age/q.life,0,1),reduced=specialEnemyReduced(),low=typeof settings!=='undefined'&&settings.quality==='low';
 const contact=age<.21,fade=contact?1:Math.max(0,1-(age-.21)/(q.life-.21));if(fade<=0)return;
 ctx.save();specialEnemyClip(q);
 if(contact&&q.kind==='leech')ctx.globalCompositeOperation='screen';
 // Radial bursts are clustered branches and fractured terrain, not a wreath of
 // equally spaced dots. Preserve the exact committed clip while the brightest
 // generated fragments appear throughout the strike. The edge stays dim.
 const row=q.row,col=contact?1:2,arms=low?4:6;
 const width=q.kind==='jammer'?54:q.kind==='warden'?60:q.kind==='choir'?59:54;
 const rotation=q.a||.27,spread=contact||reduced?1:1-.20*u;
 for(let arm=0;arm<arms;arm++){
  const a=rotation+arm*Math.PI*2/arms+.20*Math.sin(arm*17.1);
  const reach=q.r*(.78+.18*Math.sin(arm*7.7))*spread;
  const n=Math.max(1,Math.ceil(reach/(width*.53)));
  for(let i=1;i<=n;i++){
   const d=reach*i/n,f=i/n,bend=(arm%2?1:-1)*Math.sin(f*Math.PI)*.17*q.r,
    x=q.x+Math.cos(a)*d-Math.sin(a)*bend,y=q.y+Math.sin(a)*d+Math.cos(a)*bend;
   const opacity=fade*(contact?(.90-.33*f):(.52-.23*f));
   specialEnemyStamp(row,col,x,y,a+(arm%2?.28:-.24),width*(.97-.16*f),opacity);
  }
 }
 specialEnemyStamp(row,col,q.x,q.y,rotation,Math.min(68,q.r*1.25),fade*(contact?1:.50));ctx.restore()
}
function drawSpecialEnemyGround(g){
 if(!specialEnemyArtReady())return;
 for(const q of g.specialEnemyFx??[]){const age=g.t-q.at;if(age<0||age>=q.life)continue;
  if(typeof drawOrdinarySpecialArea==='function'&&drawOrdinarySpecialArea(q,g))continue;
  if(q.kind==='acidImpact')continue;
  if(q.kind==='shellTrail'){
   const f=1-age/q.life;specialEnemyStamp(2,age<.08?1:2,q.x,q.y,q.a,age<.08?44:42,f*(age<.08?.76:.52));continue
  }
  if(q.kind==='shellImpact'){const f=1-age/q.life;specialEnemyStamp(2,age<.18?1:2,q.x,q.y,q.a,43,f*.87);continue}
  if(q.kind==='decoy'){
   // A false sign only dissolves, never receives the real strike sprite or
   // a bright contact flash. Existing windup distinction is retained.
   const f=1-age/q.life;specialEnemyStamp(1,2,q.x,q.y,0,35,f*.32);continue
  }
  if(q.kind==='jammer'&&g.boss)continue;
  if(typeof miniMotionAreaImpact==='function'&&miniMotionAreaImpact(q,g))continue;
  drawSpecialArea(q,g);
 }
}
function drawSpecialEnemyAir(g){
 if(!specialEnemyArtReady())return;
 // Mini-boss prefire is attached to the caster above its large sprite, not
 // hidden under its feet. Display only the actual committed volley angles.
 // These short local cues are not a projectile or a new damaging region.
 for(const e of g.enemies){
  const v=e.volley;if(e.hp<=0||e.elder||e.secretBoss||!e.mini||!v||!['warden','choir'].includes(e.kind))continue;
  if(typeof fixtures!=='undefined'&&fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))continue;
  if(typeof miniMotionVolley==='function'&&miniMotionVolley(e,g.t))continue;
  const f=clamp(1-v.left/v.total,0,1),row=e.kind==='warden'?4:5,rad=57+10*f;
  for(let j=0;j<v.count;j++){if(v.gaps&&j%4===2)continue;const a=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count),x=e.x+Math.cos(a)*rad,y=e.y+Math.sin(a)*rad-19;
   specialEnemyStamp(row,0,x,y,a,27+7*f,.72+.26*f);
   ctx.save();ctx.globalCompositeOperation='screen';specialEnemyStamp(row,0,x,y,a,26+7*f,.24+.19*f);ctx.restore();
  }
 }
 for(const e of g.enemies){if(e.hp<=0||e.kind!=='shellback'||e.state!=='charge')continue;
  const a=e.attackDir??e.dir??0,x=e.x+Math.cos(a)*(e.r*.82),y=e.y+Math.sin(a)*(e.r*.82)-8;
  if(typeof drawOrdinaryMotionBody==='function'&&drawOrdinaryMotionBody(e,g.t,x,y,a))continue;
  // Chitin wave is attached to the committed front; rear and recover weakness
  // remain untouched. Existing windup and guard rendering stay active.
  specialEnemyStamp(2,1,x,y,a,50,.98);
  specialEnemyStamp(2,0,x-Math.cos(a)*13,y-Math.sin(a)*13,a,34,.70);
 }
 for(const q of g.specialEnemyFx??[]){if(!q.contact)continue;const age=g.t-q.at;if(age<0||age>.35||q.kind==='decoy')continue;
  if(typeof drawOrdinaryAreaContact==='function'&&drawOrdinaryAreaContact(q,g))continue;
  const f=1-age/.35,a=Math.atan2(q.contact.y-q.y,q.contact.x-q.x);
  if(q.kind==='leech'&&age<.30){
   // A successful drain traces the actual committed contact, rather than a
   // fabricated lunge at a decoy/dashing player. Modular tissue only.
   const dx=q.contact.x-q.x,dy=q.contact.y-q.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/19));
   ctx.save();ctx.globalCompositeOperation='screen';
   for(let i=0;i<n;i++){const u=(i+.5)/n;specialEnemyStamp(0,age<.18?1:2,q.x+dx*u,q.y+dy*u-12,a,36,f*.9)}
   ctx.restore()
  }
  if(typeof miniMotionReady==='function'&&miniMotionReady()&&['warden','choir'].includes(q.kind)){miniMotionStamp(miniMotionMarkRow(q.kind),2,q.contact.x,q.contact.y-14,a,34,f*.72);continue}
  specialEnemyStamp(q.row,age<.15?1:2,q.contact.x,q.contact.y-14,a,32,f*.85)
 }
}
// Read-only hostile projectile and body-local effects. Elder/Archon paths are excluded.
function drawGeneratedHostileShot(b,a,t){
 if(typeof miniMotionChoirShot==='function'&&miniMotionChoirShot(b,a,t))return true;
 if(typeof drawOrdinaryAcidShot==='function'&&drawOrdinaryAcidShot(b,a,t))return true;
 if(b.ishBoss||b.secretBoss||!specialEnemyArtReady()||!['acid','void'].includes(b.kind))return false;
 const row=b.kind==='acid'?0:5,dx=Math.cos(a),dy=Math.sin(a),y=b.y-13;
 specialEnemyStamp(row,2,b.x-dx*13,y-dy*13,a,20,.48);
 specialEnemyStamp(row,1,b.x,y,a,b.kind==='acid'?24:26,.96);
 return true
}
function drawGeneratedEnemyBody(e,t,x,y,a){
 if(e.kind==='shellback'&&e.state==='charge'&&typeof ordinaryMotionReady==='function'&&ordinaryMotionReady('shellback'))return true;
 if(typeof drawOrdinaryMotionBody==='function'&&drawOrdinaryMotionBody(e,t,x,y,a))return true;
 if(e.elder||e.mini||e.secretBoss||e.archonNode||!specialEnemyArtReady()||!['charger','spitter','shellback'].includes(e.special))return false;
 const row=e.special==='spitter'?0:2,wind=e.state==='windup',charge=e.state==='charge',age=t-(e.attackAt??-10);
 if(wind){
  const progress=clamp(1-e.wind/(e.windTotal||.7),0,1);
  specialEnemyStamp(row,0,x,y,a,27+progress*9,.52+progress*.39);return true
 }
 if(charge){specialEnemyStamp(row,2,x-Math.cos(a)*25,y-Math.sin(a)*25,a,32,.65);return true}
 if(age>=0&&age<.23){specialEnemyStamp(row,age<.115?1:2,x,y,a,32,1-age/.23);return true}
 return false
}
