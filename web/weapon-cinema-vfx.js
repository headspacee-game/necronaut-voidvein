'use strict';
// Art-only fixed-size animation cells: four phases per family. Simulation
// positions, target selection, hitboxes and clocks are never written here.
const weaponCinemaSheets={};
for(const [id,rows] of [['mechanical',4],['organic',4],['blades',2]]){
 const image=typeof Image==='function'?new Image():null;
 if(image)image.src='weapon-cinema-'+id+'.png?v=190d166weaponcinema';
 weaponCinemaSheets[id]={image,rows,frames:null};
}
function weaponCinemaFrame(id,row,col){
 const q=weaponCinemaSheets[id],im=q?.image;
 if(!im?.complete||im.naturalWidth!==512||im.naturalHeight!==q.rows*128)return null;
 if(!q.frames){
  const c=document.createElement('canvas');c.width=512;c.height=q.rows*128;
  const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(im,0,0);
  // One cached color-grade pass per sheet; no per-segment postprocessing.
  // Retain a brief pale impact core, while shafts, trails and residual motes
  // are less saturated and 16–22% darker against the ship's dark floor.
  const grade=typeof p.clearRect==='function'&&'filter' in p;
  if(grade){p.clearRect(0,0,c.width,c.height);for(let i=0;i<q.rows*4;i++){const x=i%4*128,y=Math.floor(i/4)*128,col=i%4,contact=col===2&&!(id==='blades'&&i<4)||id==='blades'&&i===3;
   p.filter=contact?'saturate(.84) brightness(.92)':col===3?'saturate(.77) brightness(.78)':'saturate(.80) brightness(.84)';p.drawImage(im,x,y,128,128,x,y,128,128)}p.filter='none'}
  const bytes=p.getImageData(0,0,c.width,c.height).data;q.frames=[];
  for(let i=0;i<q.rows*4;i++){
   const x0=i%4*128,y0=Math.floor(i/4)*128;let l=128,t=128,r=-1,b=-1;
   for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(bytes[((y+y0)*512+x+x0)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
   q.frames.push(r<l?null:{im:grade?c:im,x:x0+l,y:y0+t,w:r-l+1,h:b-t+1});
  }
 }
 return q.frames[row*4+col];
}
function weaponCinemaStamp(id,row,col,x,y,a,extent,alpha=1,tint=null){
 const f=weaponCinemaFrame(id,row,col);if(!f)return false;
 if(alpha<=0)return true;const k=extent/Math.max(f.w,f.h);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=Math.min(1,alpha);ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 if(tint&&'filter' in ctx)ctx.filter=tint;
 ctx.drawImage(f.im,f.x,f.y,f.w,f.h,-f.w*k/2,-f.h*k/2,f.w*k,f.h*k);ctx.restore();return true
}
function weaponCinemaContact(f,u,g){
 const family={rifle:['mechanical',0,35],shotgun:['mechanical',1,46],disc:['blades',1,38],flame:['mechanical',3,40],coil:['organic',0,35],abyss:['organic',1,36],lash:['organic',2,38],pulse:['organic',3,36],blades:['blades',0,38]}[f.kind];
 if(!family)return false;if(u<0||u>=1)return true;const [id,row,size]=family,phase=f.kind==='blades'?3:u<.7?2:3;
 const alpha=u<.16?1:u<.70?.88-(u-.16)*.72:(1-u)/.30*.64;
 const tint=f.armored?'saturate(.45) hue-rotate(120deg)':f.kind==='flame'&&typeof evolved==='function'&&evolved(g,'flame')?'hue-rotate(250deg) saturate(.86)':null;
 return weaponCinemaStamp(id,row,phase,f.x,f.y,f.angle||0,size*(1+u*.16),alpha,tint);
}
function weaponCinemaMuzzle(f,g){
 const row=f.kind==='rifle'?0:f.kind==='shotgun'?1:-1;if(row<0)return false;const u=(g.t-f.at)/f.life;
 if(u<0||u>=1)return true;
 const phase=u<.17?0:u<.45?1:3,alpha=u<.4?.99:(1-u)/.6*.84;
 return weaponCinemaStamp('mechanical',row,phase,f.x+Math.cos(f.a)*5,f.y+Math.sin(f.a)*5,f.a,(row===1?61:45)*(phase===3?.65:1),alpha,f.evo?'hue-rotate(105deg) saturate(.85)':null)
}
function weaponCinemaFlame(f,g){
 if(!weaponCinemaFrame('mechanical',3,1))return false;
 const life=Math.max(0,Math.min(1,(f.until-g.t)/.23)),age=1-life;if(!life)return true;
 const reduce=projectileReduced(),tint=f.evo?'hue-rotate(250deg) saturate(.86)':null;
 ctx.save();clipProjectileFlame(f);
 // Full cone remains visible as soon as the real instantaneous hit resolves.
 // A few broad coherent flame tongues, each with a generated shape phase;
 // no dozens of repeated tiny fragments and no stretching to range.
 const n=reduce||settings.quality==='low'?5:8;
 for(let i=0;i<n;i++){
  const p=(i+.65)/n,a=f.a+(i%2?1:-1)*.20*p,d=10+(f.range-10)*p,x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d;
  if(!clearPath(f,{x,y},2))continue;
  const col=age<.30?1:age<.65?2:3;
  weaponCinemaStamp('mechanical',3,col,x,y-20,a,43+p*20,Math.min(1,life*3)*(.99-p*.14),tint)
 }
 weaponCinemaStamp('mechanical',3,0,f.x+Math.cos(f.a)*14,f.y+Math.sin(f.a)*14-20,f.a,42,Math.min(1,life*3),tint);
 ctx.restore();return true
}

function weaponCinemaMutation(event,p,g){
 const u=(g.t-event.at)/.58;if(u<0||u>=1)return true;
 const row=event.kind==='flesh'||event.kind==='dash'||event.kind==='lash'?2:event.kind==='eyeChoice'?0:1;
 return weaponCinemaStamp('organic',row,u<.22?0:u<.55?2:3,p.x,p.y-22,0,event.kind==='acceptance'?58:42,(1-u)*.74)
}
