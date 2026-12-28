'use strict';
// Generated alpha sprites: 4 columns x 3 rows. Arc, Abyss and Acceptance each
// have their own root, fixed-scale shaft, terminal head and contact fragment.
// This module consumes the committed attack snapshots; it never schedules hits.
const organicWeaponArt=typeof Image==='function'?new Image():null;
if(organicWeaponArt)organicWeaponArt.src='organic-weapon-vfx.png?v=190d151arsenaltempo';
let organicWeaponMotion=null;
function organicWeaponReduced(){
 if(typeof feedbackReducedMotion==='function')return feedbackReducedMotion();
 if(!organicWeaponMotion&&typeof matchMedia==='function')organicWeaponMotion=matchMedia('(prefers-reduced-motion: reduce)');
 return !!organicWeaponMotion?.matches
}
const ORGANIC_CELL=160;
// Alpha bounds are assigned from the approved sprites, never neighbouring cells.
const organicWeaponCrops=[[21,52,136,91],[21,62,132,68],[21,44,127,100],[34,60,90,73],[18,30,134,103],[17,55,136,53],[21,40,127,85],[23,30,110,97],[18,6,139,114],[17,34,136,54],[21,28,124,76],[23,16,106,91]];
function organicWeaponReady(){return !!(organicWeaponArt?.complete&&organicWeaponArt.naturalWidth===640&&organicWeaponArt.naturalHeight===480)}
function organicStamp(i,p,a,width,alpha){
 if(alpha<=0)return;const [sx,sy,sw,sh]=organicWeaponCrops[i],height=width*sh/sw;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(Math.round(p.x),Math.round(p.y));ctx.rotate(a);
 ctx.drawImage(organicWeaponArt,(i%4)*ORGANIC_CELL+sx,Math.floor(i/4)*ORGANIC_CELL+sy,sw,sh,-width/2,-height/2,width,height);ctx.restore()
}
function organicGroundClear(a,b){return typeof clearPath!=='function'||clearPath(a,b,2)}
function organicSegmentAllowed(a,b){return organicGroundClear(a.g,b.g)}
function organicSpine(f,sourceOffset,hitOffset,reach,bend,phase,arc,reduced){
 const dx=f.tx-f.x,dy=f.ty-f.y,len=Math.hypot(dx,dy),nx=len?-dy/len:0,ny=len?dx/len:1;
 const n=clamp(Math.ceil(len*reach/(arc?17:15)),1,30),points=[];
 for(let i=0;i<=n;i++){
  const s=i/n,p=s*reach,base={x:f.x+dx*p,y:f.y+dy*p};
  let off=i===0||i===n?0:Math.sin(Math.PI*s)*bend*(arc?Math.sin(i*12.7+phase):Math.sin(s*5.2-phase));
  if(reduced)off=i===0||i===n?0:Math.sin(Math.PI*s)*bend*.3*Math.sin(s*5.2);
  let ground={x:base.x+nx*off,y:base.y+ny*off};
  // Curvature must not move a visible organic limb through a nearby fixture.
  // Use the physical ground coordinates rather than the elevated sprite Y.
  if(!arc&&(!organicGroundClear(base,ground)||(i&& !organicGroundClear(points[i-1].g,ground))))ground=base;
  points.push({x:ground.x,y:ground.y+sourceOffset+(hitOffset-sourceOffset)*p,g:ground,s});
 }
 if(!arc&&bend&&points.some((q,i)=>i&&!organicSegmentAllowed(points[i-1],q)))return organicSpine(f,sourceOffset,hitOffset,reach,0,phase,arc,reduced);
 return points
}
function organicAngle(a,b){return Math.atan2(b.y-a.y,b.x-a.x)}
function organicMid(a,b){return{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function organicEndBurst(cell,p,a,width,alpha,u,reduced){
 organicStamp(cell,p,a,width,alpha);
 if(reduced||u<.1||u>.78)return;
 for(let j=0;j<3;j++){
  const angle=a+(j-1)*1.08,rad=4+u*(8+j*4);
  organicStamp(cell,{x:p.x+Math.cos(angle)*rad,y:p.y+Math.sin(angle)*rad},angle,width*.40,alpha*(1-u)*.60)
 }
}
function drawGeneratedElectricalArc(f,t){
 if(!organicWeaponReady())return false;
 const duration=f.duration??.60,remaining=clamp(f.life/duration,0,1),u=1-remaining;if(remaining<=0)return true;
 const reduced=organicWeaponReduced(),alpha=Math.min(1,remaining/.50),phase=reduced?0:Math.floor(t*16)*2.1;
 const points=organicSpine(f,f.sourceOffset??-24,f.hitOffset??-10,1,14,phase,true,reduced),n=points.length-1;
 const head=points[n],root=points[0],rootAngle=organicAngle(root,points[Math.min(n,1)]),tipAngle=organicAngle(points[Math.max(0,n-1)],head);
 // Entire committed chain is visible immediately. A blocked link is dark on
 // the far side of the obstruction, but its actual committed impact remains.
 if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',0,0,root.x,root.y,rootAngle,30,alpha*.95)))organicStamp(0,root,rootAngle,29,alpha*.95);
 for(let i=1;i<=n;i++){
  const a=points[i-1],b=points[i];if(!organicSegmentAllowed(a,b))continue;
  const p=organicMid(a,b),angle=organicAngle(a,b),opacity=alpha*(reduced?.87:.78+.22*Math.sin(i*3+phase)**2);
  if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',0,1,p.x,p.y,angle,37,opacity)))organicStamp(1,p,angle,34,opacity);
 }
 if(!reduced&&n>=4&&u<.55){
  for(const [i,sign] of [[Math.floor(n*.32),-1],[Math.floor(n*.7),1]]){
   const q=points[i],a=organicAngle(points[i-1],q)+sign*.95;
   const d=13+5*Math.sin(phase+i),g={x:q.g.x+Math.cos(a)*d,y:q.g.y+Math.sin(a)*d};
   if(organicGroundClear(q.g,g))organicStamp(1,{x:q.x+Math.cos(a)*d*.5,y:q.y+Math.sin(a)*d*.5},a,19,alpha*.6)
  }
 }
 if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',0,u<.55?2:3,head.x,head.y,tipAngle,34,alpha))) {organicStamp(2,head,tipAngle,28,alpha);organicEndBurst(3,head,tipAngle,25,alpha*.85*clamp(1-Math.max(0,u-.22)/.40,0,1),u,reduced)}return true
}
function drawGeneratedOrganicLash(f,t){
 if(!organicWeaponReady())return false;
 const mutant=f.k==='lash',row=mutant?8:4,duration=f.duration??(mutant?.88:.84),u=clamp((t-(f.at??f.until-duration))/duration,0,1);
 if(u>=1)return true;const reduced=organicWeaponReduced();
 // First contact remains immediate and bright for the same ~.25 s as the
 // previous effect. The added short dim hold and slower recoil are afterglow,
 // not a delayed hit or extra damage event.
 const hold=clamp((u-.29)/.11,0,1),recoil=clamp((u-.40)/.60,0,1),reach=reduced?1:1-recoil*recoil,alpha=(.98-hold*.22)*(1-recoil*.90);
 const points=organicSpine(f,mutant?-22:-30,f.hitOffset??-10,reach,mutant?24:19,u*6,false,reduced),n=points.length-1;
 const root=points[0],head=points[n],rootAngle=organicAngle(root,points[1]),tipAngle=organicAngle(points[n-1],head);
 // Separate root/shaft/tip sprites overlap, each at a bounded native scale.
 // The articulated curve retracts by removing distance, never by stretching
 // one image to the total attack length.
 const heroRow=mutant?2:1;
 if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',heroRow,0,root.x,root.y,rootAngle,mutant?39:33,alpha)))organicStamp(row,root,rootAngle,mutant?39:33,alpha);
 for(let i=1;i<=n;i++){
  const a=points[i-1],b=points[i];if(!organicSegmentAllowed(a,b))continue;
  const fraction=(i-.5)/n,scale=fraction<.40?1:fraction<.75?.90:.80;
  const p=organicMid(a,b),angle=organicAngle(a,b),size=(mutant?38:36)*scale;
  if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',heroRow,1,p.x,p.y,angle,size,alpha)))organicStamp(row+1,p,angle,(mutant?34:32)*scale,alpha);
 }
 if(n>1&&organicSegmentAllowed(points[n-1],head))organicStamp(row+2,head,tipAngle,mutant?33:30,alpha);
 if(u<=.29||reduced){const p={x:f.tx,y:f.ty+(f.hitOffset??-10)};if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',heroRow,u<.22?2:3,p.x,p.y,tipAngle,mutant?35:32,alpha)))organicEndBurst(row+3,p,tipAngle,mutant?30:26,alpha*(1-Math.max(0,u-.12)*1.8),u,reduced)}
 return true
}