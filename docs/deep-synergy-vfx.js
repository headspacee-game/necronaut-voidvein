'use strict';
// Generated original impact, transfer and fading sprites. Only committed
// simulation events supply locations, directions and recipients.
const deepSynergyArt=typeof Image==='function'?new Image():null;
if(deepSynergyArt)deepSynergyArt.src='deep-synergy-vfx.png?v=022d1synergy';
let deepSynergyCells;
function deepSynergyReady(){return !!(deepSynergyArt?.complete&&deepSynergyArt.naturalWidth===384&&deepSynergyArt.naturalHeight===384)}
function deepSynergyFrames(){
 if(deepSynergyCells)return deepSynergyCells;if(!deepSynergyReady())return null;
 const c=document.createElement('canvas');c.width=c.height=384;const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(deepSynergyArt,0,0);
 const bytes=p.getImageData(0,0,384,384).data,frames=[];
 for(let i=0;i<9;i++){const x0=i%3*128,y0=Math.floor(i/3)*128;let l=128,t=128,r=-1,b=-1;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(bytes[((y+y0)*384+x+x0)*4+3]>35){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  frames.push(l>r?null:{x:x0+l,y:y0+t,w:r-l+1,h:b-t+1});
 }return deepSynergyCells=frames
}
function deepSynergyStamp(row,col,x,y,a,extent,alpha){
 const f=deepSynergyFrames()?.[row*3+col];if(!f)return false;if(alpha<=0)return true;
 const k=extent/Math.max(f.w,f.h);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=Math.min(1,alpha);ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 if(row===0&&'filter' in ctx)ctx.filter='hue-rotate(25deg) brightness(1.15) saturate(.92)';
 ctx.drawImage(deepSynergyArt,f.x,f.y,f.w,f.h,-f.w*k/2,-f.h*k/2,f.w*k,f.h*k);ctx.restore();return true
}
function drawDeepSynergy(q,u){
 const row=q.key==='spore'?0:q.key==='cinder'?1:q.key==='echo'?2:-1;if(row<0||!deepSynergyReady())return false;
 const reduce=typeof feedbackReducedMotion==='function'&&feedbackReducedMotion(),age=u*.65,alpha=Math.max(0,1-u)*.90;
 if(row===0){
  // The actual two moving creatures were in contact, never a speculative lane.
  if(q.source&&age<.25){const f=reduce?.7:Math.min(1,age/.15),x=q.source.x+(q.x-q.source.x)*f,y=q.source.y+(q.y-q.source.y)*f;deepSynergyStamp(0,1,x,y-12,q.a,50,alpha)}
  deepSynergyStamp(0,age<.21?0:2,q.x,q.y-12,q.a,age<.21?43:32,alpha);
 }else{
  deepSynergyStamp(row,age<.07?0:age<.28?1:2,q.x,q.y-15,q.a,row===2?60:43,alpha);
  for(const k of q.targets||[]){
   const a=Math.atan2(k.y-q.y,k.x-q.x),f=reduce?1:Math.min(1,age/.18);
   if(row===1&&age<.25){const x=q.x+(k.x-q.x)*f,y=q.y+(k.y-q.y)*f;deepSynergyStamp(row,1,x,y-15,a,39,alpha*.85)}
   // Recipient contact is visible immediately, with a much smaller residual.
   deepSynergyStamp(row,age<.22?0:2,k.x,k.y-14,a,row===2?31:26,alpha*.85)
  }
 }
 return true
}
function drawDeepStatuses(g){
 if(!deepSynergyReady())return;
 for(const e of g.enemies){
  if(e.hp<=0||!ordinarySynergyTarget(e)||!canTargetEnemy(g,e))continue;
  if(e.sporeCarry?.until>g.t)deepSynergyStamp(0,0,e.x,e.y-27,e.sporeCarry.a,18,.64);
  if(e.infection){const u=Math.max(0,Math.min(1,(e.infection.next-g.t)/.4));deepSynergyStamp(0,u>.5?0:2,e.x+e.r*.78,e.y-20,0,23,.52+.20*u)}
 }
}
