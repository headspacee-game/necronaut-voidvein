'use strict';
// Generated mechanical/biotic weapon sprites. The simulation owns every position,
// collision, hit, cooldown and lifetime. This module only paints render events.
const projectileArt=typeof Image==='function'?new Image():null;
if(projectileArt)projectileArt.src='projectile-vfx.png?v=190d151arsenaltempo';
const evolvedProjectileArt=typeof Image==='function'?new Image():null;
if(evolvedProjectileArt)evolvedProjectileArt.src='evolved-projectile-vfx.png?v=190d151arsenaltempo';
let projectileCells;
function projectileFrames(){
 if(projectileCells)return projectileCells;
 const im=projectileArt,ev=evolvedProjectileArt;
 if(!im?.complete||im.naturalWidth!==512||im.naturalHeight!==384||!ev?.complete||ev.naturalWidth!==384||ev.naturalHeight!==128)return null;
 const cells=[];
 for(const [sheet,width,height,count] of [[im,512,384,12],[ev,384,128,3]]){
  const c=document.createElement('canvas');c.width=width;c.height=height;const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(sheet,0,0);
  const pixels=p.getImageData(0,0,width,height).data;
  for(let i=0;i<count;i++){
   const ox=i%(width/128)*128,oy=Math.floor(i/(width/128))*128;let l=128,t=128,r=-1,b=-1;
   // Muzzle atlases contain a left-hand barrel. The hero already has a weapon;
   // retain only the flash and its very small glowing root. No duplicate gun.
   const cropStart=sheet===im?({0:43,1:35,3:46,4:43,7:42}[i]??0):i===0?43:0;
   for(let y=0;y<128;y++)for(let x=cropStart;x<128;x++)if(pixels[((oy+y)*width+ox+x)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
   if(r<l||b<t)return null;
   cells.push({sheet,x:ox+l,y:oy+t,w:r-l+1,h:b-t+1});
  }
 }
 return projectileCells=cells;
}
function projectileStamp(i,x,y,a,extent,alpha=1,tint=null){
 const cell=projectileFrames()?.[i];if(!cell)return false;
 const {w,h}=cell,s=extent/Math.max(w,h);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 // Tint only evolved rail travel: reuse the exact silhouette with a subtle hue shift.
 if(tint&&'filter' in ctx)ctx.filter=tint;
 ctx.drawImage(cell.sheet,cell.x,cell.y,w,h,-w*s/2,-h*s/2,w*s,h*s);ctx.restore();return true;
}
let projectileMotionQuery;
function projectileReduced(){if(typeof feedbackReducedMotion==='function')return feedbackReducedMotion();if(!projectileMotionQuery&&typeof matchMedia==='function')projectileMotionQuery=matchMedia('(prefers-reduced-motion: reduce)');return !!projectileMotionQuery?.matches}
function drawNewBullet(b,g){
 if(!projectileFrames())return false;
 const a=Math.atan2(b.vy,b.vx),evo=!!b.pierce,pellet=!!b.pellet,x=b.x,y=b.y-30;
 const tint=evo&&!pellet?'hue-rotate(308deg) saturate(1.15)':null;
 // Pellets remain small, dense individual bodies; rail darts read as long metal slugs.
 const cinematic=!pellet&&typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('mechanical',0,1,x,y,a,34,1,tint);
 if(!cinematic)projectileStamp(pellet?(evo?13:5):1,x,y,a,pellet?(evo?18:13):40,1,tint);
 if(!cinematic&&!pellet&&!projectileReduced()&&settings.quality!=='low'){
  for(const [d,alpha,size] of [[15,.33,30],[28,.15,21]]){
   const q={x:b.x-Math.cos(a)*d,y:b.y-Math.sin(a)*d};
   if(clearPath(b,q,2))projectileStamp(1,q.x,q.y-30,a,size,alpha,tint);
  }
 }
 return true;
}
function drawNewMuzzle(f,g){
 if(typeof weaponCinemaMuzzle==='function'&&weaponCinemaMuzzle(f,g))return true;
 if(!['rifle','shotgun'].includes(f.kind)||!projectileFrames())return false;
 const u=(g.t-f.at)/f.life;if(u<0||u>=1)return true;
 const shot=f.kind==='shotgun',idx=shot?(f.evo?7:4):f.evo?12:0,age=g.t-f.at;
 // Brief bright firing instant, then a smaller fading residual flash; the
 // projectile has already left the barrel and this is not another shot.
 const alpha=age<.065?.94:Math.max(0,1-(age-.065)/(f.life-.065))*.62;
 projectileStamp(idx,f.x,f.y,f.a,(shot?64:44)*(1-.46*u),alpha,shot&&f.evo?'hue-rotate(18deg) saturate(.7)':null);
 if(!projectileReduced()&&u>.18&&settings.quality!=='low')projectileStamp(shot?6:2,f.x+Math.cos(f.a)*18*u,f.y+Math.sin(f.a)*18*u,f.a,22+10*u,alpha*.4);
 return true;
}
function drawNewDisc(d,g){
 if(typeof drawClearDisc==='function'&&drawClearDisc(d,g))return true;
 if(!projectileFrames())return false;
 const a=projectileReduced()?0:g.t*16,fade=Math.min(1,Math.max(0,(d.until-g.t)*9));
 projectileStamp(8,d.x,d.y-17,a,43,fade);
 if(!projectileReduced()&&settings.quality!=='low')projectileStamp(8,d.x,d.y-17,a-.20,42,fade*.25);
 return true;
}
function clipProjectileFlame(f){
 // The gameplay cone is exactly radius range and cos(angle-a)>=.90.
 // Project the same world-space cone up 20px for the elevated flame art.
 // The shared conservative LOS cache retains every endpoint that the actual
 // endpoint-dependent clearPath sampler can hit, including fixture corners.
 const half=Math.acos(.90);ctx.translate(0,-20);ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.arc(f.x,f.y,f.range,f.a-half,f.a+half);ctx.closePath();ctx.clip();
 if(typeof ishClipSight==='function')ishClipSight(f,f.range);
 ctx.translate(0,20);
}
function drawNewFlame(f,g){
 if(typeof weaponCinemaFlame==='function'&&weaponCinemaFlame(f,g))return true;
 if(!projectileFrames())return false;
 const life=Math.max(0,Math.min(1,(f.until-g.t)/.23)),age=1-life,reduce=projectileReduced();if(!life)return true;
 ctx.save();clipProjectileFlame(f);
 const n=settings.quality==='low'||reduce?13:22;
 // Actual immediate damage: show the entire valid cone from its first frame.
 // Texture travels within it rather than delaying the visible range.
 for(let i=0;i<n;i++){
  const phase=(i*.618+age*(reduce?.15:.85))%1;
  const a=f.a+Math.sin(i*53)*.39*phase,r=12+(f.range-12)*phase;
  const x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;
  if(clearPath(f,{x,y},2)){const angle=a+Math.sin(i*1.7)*.23,extent=31+phase*24,alpha=Math.min(1,life*3)*(.85-phase*.32);if(!(f.evo&&typeof clarityStamp==='function'&&clarityStamp(1,x,y-20,angle,extent+15,Math.min(1,alpha*1.25))))projectileStamp(f.evo?14:10,x,y-20,angle,extent,alpha,f.evo?'hue-rotate(110deg) saturate(.8)':null)}
 }
 ctx.restore();return true;
}
function drawNewBurn(e,g){
 if(!(e.burnUntil>g.t)||!projectileFrames())return;
 const life=Math.min(1,(e.burnUntil-g.t)*4),a=projectileReduced()?0:g.t*3,idx=evolved(g,'flame')?14:10;
 if(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('mechanical',3,2,e.x+Math.sin(a)*5,e.y-15,-Math.PI/2,24,life*.73,idx===14?'hue-rotate(250deg) saturate(.86)':null))return;
 if(!(idx===14&&typeof clarityStamp==='function'&&clarityStamp(1,e.x+Math.sin(a)*5,e.y-15,-Math.PI/2,24,life*.73)))projectileStamp(idx,e.x+Math.sin(a)*5,e.y-15,-Math.PI/2,24,life*.73,idx===14?'hue-rotate(110deg) saturate(.8)':null);
 if(settings.quality!=='low'&&!projectileReduced()&&!(idx===14&&typeof clarityStamp==='function'&&clarityStamp(1,e.x-8,e.y-6,-1.7,16,life*.5)))projectileStamp(idx,e.x-8,e.y-6,-1.7,16,life*.5,idx===14?'hue-rotate(110deg) saturate(.8)':null);
}
function drawNewContact(f,u,g){
 if(typeof weaponCinemaContact==='function'&&weaponCinemaContact(f,u,g))return true;
 if(f.kind==='disc'&&typeof drawClearDiscContact==='function'&&drawClearDiscContact(f,u))return true;
 if(!['rifle','shotgun','disc','flame'].includes(f.kind)||!projectileFrames())return false;
 if(u<0||u>=1)return true;
 const idx=f.kind==='rifle'?2:f.kind==='shotgun'?6:f.kind==='disc'?9:evolved(g,'flame')?14:10;
 const tint=f.armored?'saturate(.4) hue-rotate(150deg)':f.kind==='rifle'&&evolved(g,'rifle')?'hue-rotate(308deg)':null;
 const age=u*f.life,alpha=age<.08?.88:Math.max(0,1-(age-.08)/(f.life-.08))*.68;
 if(!(f.kind==='flame'&&idx===14&&typeof clarityStamp==='function'&&clarityStamp(1,f.x,f.y,f.angle,37*(1+u*.30),alpha)))projectileStamp(idx,f.x,f.y,f.angle,(f.kind==='shotgun'?49:37)*(1+u*.30),alpha,idx===14?'hue-rotate(110deg) saturate(.8)':tint);
 if(!projectileReduced()&&settings.quality!=='low'&&u<.6&&f.kind!=='flame'){
  const d=11+u*18;for(const sign of [-1,1])projectileStamp(idx,f.x+Math.cos(f.angle+sign*.8)*d,f.y+Math.sin(f.angle+sign*.8)*d,f.angle+sign*.8,14,(1-u)*.5,tint);
 }
 return true;
}
