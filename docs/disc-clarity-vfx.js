
'use strict';
// Art-only disc: one cutting wheel follows its actual simulated position.
// A short history of real positions supplies the ricochet trail, never a
// second disc or an imagined return path. Nothing is written to the disc.
const clearDiscArt=typeof Image==='function'?new Image():null;
if(clearDiscArt)clearDiscArt.src='disc-clarity-vfx.png?v=190d158dev130final';
let clearDiscCells;
const clearDiscTracks=new WeakMap();
function clearDiscFrames(){
 if(clearDiscCells)return clearDiscCells;
 if(!clearDiscArt?.complete||clearDiscArt.naturalWidth!==384||clearDiscArt.naturalHeight!==128)return null;
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
 const pen=canvas.getContext('2d',{willReadFrequently:true});pen.drawImage(clearDiscArt,0,0);
 const data=pen.getImageData(0,0,384,128).data,cells=[];
 for(let i=0;i<3;i++){let l=128,t=128,r=-1,b=-1;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(data[(y*384+i*128+x)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  if(r<l)return null;cells.push({x:i*128+l,y:t,w:r-l+1,h:b-t+1})
 }
 return clearDiscCells=cells;
}
function clearDiscStamp(i,x,y,a,extent,alpha){
 if(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('blades',1,i,x,y,a,extent,alpha))return true;
 const c=clearDiscFrames()?.[i];if(!c||alpha<=0)return false;const z=extent/Math.max(c.w,c.h);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=Math.min(1,alpha);ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 if(i===0&&'filter' in ctx)ctx.filter='brightness(1.40) saturate(1.13)';
 ctx.drawImage(clearDiscArt,c.x,c.y,c.w,c.h,-c.w*z/2,-c.h*z/2,c.w*z,c.h*z);ctx.restore();return true
}
function clearDiscSegments(d,g){
 let pts=clearDiscTracks.get(d);
 if(!pts){pts=[];clearDiscTracks.set(d,pts)}
 const prev=pts.at(-1),q={x:d.x,y:d.y,t:g.t,target:d.target,seen:d.seen?.size};
 if(!prev||g.t!==prev.t||d.x!==prev.x||d.y!==prev.y||q.target!==prev.target||q.seen!==prev.seen){
  if(prev&&(g.t<prev.t||g.t-prev.t>.12||Math.hypot(d.x-prev.x,d.y-prev.y)>90))pts.length=0;
  pts.push(q)
 }
 while(pts.length>5||pts.length>1&&g.t-pts[0].t>.085)pts.shift();
 return pts
}
function drawClearDisc(d,g){
 if(!clearDiscFrames())return false;
 const reduce=typeof projectileReduced==='function'&&projectileReduced(),pts=clearDiscSegments(d,g);
 // Each visible streak fragment follows a measured, collision-checked travel
 // segment. A direction change cannot create a shortcut to the new target.
 if(!reduce&&settings.quality!=='low'){
  for(let i=Math.max(1,pts.length-3);i<pts.length;i++){
   const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   if(a.target!==b.target||a.seen!==b.seen||len<1||Math.hypot(x-d.x,y-d.y)>49||!clearPath(a,b,2))continue;
   const alpha=(1-Math.max(0,g.t-b.t)/.085)*.70;
   clearDiscStamp(1,x,y-17,Math.atan2(dy,dx),Math.min(26,len),alpha)
  }
 }
 // Never layer multiple wheel images; keep the exact live wheel fully legible.
 const angle=(reduce?0:g.t*10.5);
 clearDiscStamp(0,d.x,d.y-17,angle,43,1);return true
}
function drawClearDiscContact(f,u){
 if(!clearDiscFrames())return false;
 if(u<0||u>=1)return true;
 const age=u*f.life,alpha=age<.07?.95:Math.max(0,1-(age-.07)/(f.life-.07))*.78;
 clearDiscStamp(2,f.x,f.y,f.angle,30+u*7,alpha);return true
}
