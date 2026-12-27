'use strict';
// Ish-Vaal, eye-green organic VFX; source atlas is drawn only in native-scale
// parts. The existing combat equations remain the only source of damage.
const ISH_FX_CELL=160,ISH_MARK_SCALE=1.05,ISH_BEAM_SCALE=.72,ISH_SEED_SCALE=.18;
const ishFxAtlas=typeof Image==='function'?new Image():null;
if(ishFxAtlas)ishFxAtlas.src='ish-vaal-vfx.png?v=190d137ish';
let ishFxFrames=null;
const ishFloorCache=new Map(),ishPartCache=new Map(),ishSightCache=new WeakMap();
const ishEase=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
function ishFrames(){
 if(ishFxFrames)return ishFxFrames;
 const sheet=ishFxAtlas,cell=ISH_FX_CELL;
 if(!sheet?.complete||sheet.naturalWidth!==3*cell||sheet.naturalHeight!==4*cell||typeof document==='undefined')return null;
 const frames=[];
 for(let row=0;row<4;row++)for(let col=0;col<3;col++){
  const src=document.createElement('canvas');src.width=src.height=cell;
  const p=src.getContext('2d',{willReadFrequently:true});p.drawImage(sheet,col*cell,row*cell,cell,cell,0,0,cell,cell);
  const a=p.getImageData(0,0,cell,cell).data;let l=cell,t=cell,r=-1,b=-1;
  for(let y=0;y<cell;y++)for(let x=0;x<cell;x++)if(a[(y*cell+x)*4+3]>35){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  const c=document.createElement('canvas');c.width=Math.max(1,r-l+1);c.height=Math.max(1,b-t+1);
  const pen=c.getContext('2d',{willReadFrequently:true});pen.imageSmoothingEnabled=false;
  if(r>=l)pen.drawImage(src,l,t,c.width,c.height,0,0,c.width,c.height);
  frames.push({image:c,w:c.width,h:c.height,pixels:pen.getImageData(0,0,c.width,c.height).data});
 }
 ishFxFrames=frames;return frames;
}
function ishFrame(row,col){return ishFrames()?.[row*3+col]??null}
function ishPiece(f,x=0,y=0,w=f.w,h=f.h){
 const sx=clamp(Math.round(x),0,f.w-1),sy=clamp(Math.round(y),0,f.h-1);
 return {image:f.image,sx,sy,w:Math.min(f.w-sx,Math.max(1,Math.round(w))),h:Math.min(f.h-sy,Math.max(1,Math.round(h)))};
}
function ishStamp(piece,x,y,a,scale,alpha=1){
 if(!piece||alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;
 const w=piece.w*scale,h=piece.h*scale;
 ctx.drawImage(piece.image,piece.sx,piece.sy,piece.w,piece.h,-w/2,-h/2,w,h);
 ctx.restore();
}
function ishMarkParts(phase){
 const key='mark'+phase;if(ishPartCache.has(key))return ishPartCache.get(key);
 const f=ishFrame(0,phase);if(!f)return null;
 const size=Math.round(Math.min(f.w,f.h)*.39),cx=f.w/2,cy=f.h/2,lobes=[];
 for(let i=0;i<10;i++){
  const a=i/10*Math.PI*2;
  lobes.push({piece:ishPiece(f,cx+Math.cos(a)*f.w*.29-size/2,cy+Math.sin(a)*f.h*.29-size/2,size,size),a});
 }
 const result={core:ishPiece(f,cx-size/2,cy-size/2,size,size),lobes};
 ishPartCache.set(key,result);return result;
}
function ishBeamParts(){
 if(ishPartCache.has('beam'))return ishPartCache.get('beam');
 const root=ishFrame(1,0),mid=ishFrame(1,1),tip=ishFrame(1,2);
 if(!root||!mid||!tip)return null;
 // Alpha-feather the outer gutters on the standalone repeatable mid tile only.
 // This hides cut seams without changing native resolution or scaling the shaft.
 const c=document.createElement('canvas');c.width=mid.w;c.height=mid.h;
 const p=c.getContext('2d');
 let shaft=ishPiece(mid);
 if(p?.createLinearGradient){
  p.drawImage(mid.image,0,0);
  const g=p.createLinearGradient(0,0,mid.w,0);g.addColorStop(0,'#0000');g.addColorStop(.14,'#000');
  g.addColorStop(.86,'#000');g.addColorStop(1,'#0000');p.globalCompositeOperation='destination-in';p.fillStyle=g;p.fillRect(0,0,mid.w,mid.h);
  shaft={image:c,sx:0,sy:0,w:mid.w,h:mid.h};
 }
 const result={root:ishPiece(root),mid:shaft,tip:ishPiece(tip)};
 ishPartCache.set('beam',result);return result;
}
function ishFloorPattern(){
 if(ishFloorCache.has('floor'))return ishFloorCache.get('floor');
 const f=ishFrame(0,0);if(!f||!ctx.createPattern)return null;
 const tile=document.createElement('canvas');tile.width=tile.height=64;
 const p=tile.getContext('2d'),img=p.createImageData(64,64),d=img.data;
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,px=x>>1,py=y>>1,hash=((px*73856093)^(py*19349663))>>>0;
  const grain=(hash%83)/82,vein=Math.abs(Math.sin(px*.31+Math.sin(py*.35)*1.6))<.24;
  const cluster=Math.sin(px*.54)+Math.cos(py*.47)+Math.sin((px+py)*.26);
  const si=(Math.min(f.h-1,Math.floor(f.h*.30)+py)*f.w+Math.min(f.w-1,Math.floor(f.w*.30)+px))*4;
  const art=f.pixels[si+3]>80,hot=vein&&cluster>.22||art&&grain>.82;
  // Muted ochre-burgundy flesh with desaturated mint fissure highlights.
  d[i]=hot?159:78;d[i+1]=hot?163:43;d[i+2]=hot?106:41;
  d[i+3]=hot?174:cluster<-.35?31:65+Math.round(grain*62);
 }
 p.putImageData(img,0,0);const pattern=ctx.createPattern(tile,'repeat');if(pattern)ishFloorCache.set('floor',pattern);return pattern;
}
function ishFloor(x,y,w,h,charge,live){
 const pattern=ishFloorPattern();ctx.save();ctx.globalAlpha*=live?.44:.64+.33*charge;
 if(pattern){ctx.fillStyle=pattern;ctx.fillRect(x,y,w,h)}
 else{
  // Fail-safe textured warning while the asset decodes, never a side outline.
  for(let yy=y;yy<y+h;yy+=20)for(let xx=x;xx<x+w;xx+=20){
   const f=((Math.floor(xx)*71327)^(Math.floor(yy)*5119))>>>0;
   ctx.fillStyle='#956b4a88';ctx.fillRect(xx+f%6,yy+(f>>5&7),5+f%5,4+f%4);
  }
 }
 ctx.restore();
}
// Visibility mask computed once per committed cast, matching the existing
// clearPath radius 2 / <=8 world-unit sample spacing. It is intersected with
// the exact collision disc or lane; the art cannot paint through nearby walls.
function ishSight(q,r,beam=false){
 if(typeof blocked!=='function')return null;
 let entry=ishSightCache.get(q);if(entry)return entry;
 const count=beam?96:64,pts=[],origin=q;
 for(let i=0;i<=count;i++){
  const local=beam?-Math.PI/2+i/count*Math.PI:i/count*Math.PI*2;
  const a=beam?q.a+local:local,dx=Math.cos(a),dy=Math.sin(a);
  const reach=beam?Math.min(q.length/Math.max(.0001,Math.cos(local)),r/Math.max(.0001,Math.abs(Math.sin(local)))):r;
  const n=Math.max(1,Math.ceil(reach/8));let d=0;
  for(let j=1;j<=n;j++){
   const k=reach*j/n;if(blocked(origin.x+dx*k,origin.y+dy*k,2))break;d=k;
  }
  pts.push([origin.x+dx*d,origin.y+dy*d]);
 }
 entry=pts;ishSightCache.set(q,entry);return entry;
}
function ishClipSight(q,r,beam=false){
 const pts=ishSight(q,r,beam);if(!pts?.length)return;
 ctx.beginPath();if(beam)ctx.moveTo(q.x,q.y);
 pts.forEach(([x,y],i)=>{if(beam||i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
 ctx.closePath();ctx.clip();
}
function ishMark(q,t,impact=false){
 const r=q.r+R,age=impact?t-q.at:0,contact=impact&&age<.077;
 const f=impact?clamp(1-age/.40,0,1):clamp(1-q.left/q.total,0,1);
 const parts=ishMarkParts(impact?(contact?1:2):0);
 ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.clip();ishClipSight(q,r);
 if(!impact||contact)ishFloor(q.x-r,q.y-r,r*2,r*2,f,impact);
 if(parts){
  const u=impact?1-f:1-ishEase(f);
  // Individual fixed-size tissue lobes gather toward the wound, then erupt
  // radially and disperse. A distinct strike frame carries the bright eye.
  const radius=!impact?r*(.75-.36*ishEase(f)):r*(.74+.28*ishEase(u));
  const alpha=!impact?.37+.53*f:contact?1:.86*f;
  for(let i=0;i<parts.lobes.length;i++){
   const a=i/parts.lobes.length*Math.PI*2+.10*Math.sin(t*5+i),part=parts.lobes[i],d=radius+3*Math.sin(t*13+i);
   ishStamp(part.piece,q.x+Math.cos(a)*d,q.y+Math.sin(a)*d,a-part.a,ISH_MARK_SCALE,alpha);
   if(contact&&i%2===0)ishStamp(part.piece,q.x+Math.cos(a)*r*.35,q.y+Math.sin(a)*r*.35,a-part.a,ISH_MARK_SCALE*.70,alpha*.85);
  }
  if(!impact||f>.22)ishStamp(parts.core,q.x,q.y,Math.sin(t*3)*.10,ISH_MARK_SCALE,alpha);
 }
 ctx.restore();
}
function ishBeam(q,t,impact=false){
 const r=q.r+R,age=impact?t-q.at:0,contact=impact&&age<.073,charge=impact?1:clamp(1-q.left/q.total,0,1);
 const fade=impact?clamp(1-age/.32,0,1):1,parts=ishBeamParts();
 if(q.length<=0)return;
 ctx.save();ishClipSight(q,r,true);ctx.translate(q.x,q.y);ctx.rotate(q.a);
 ctx.beginPath();ctx.rect(0,-r,q.length,r*2);ctx.clip();ctx.imageSmoothingEnabled=false;
 if(!impact||contact)ishFloor(0,-r,q.length,r*2,charge,impact);
 if(parts){
  const reach=!impact?q.length*(.07+.93*ishEase(charge)):contact?q.length:q.length*(1-.82*ishEase((age-.073)/.247));
  const alpha=!impact?.13+.25*charge:contact?1:.82*fade;
  // Each source module retains its fixed world pixel size. Extend using repeat
  // count, not stretch; root stays on the physical origin, tip travels.
  const root=parts.root,mid=parts.mid,tip=parts.tip,scale=ISH_BEAM_SCALE;
  const rw=root.w*scale,mw=mid.w*scale,tw=tip.w*scale,step=Math.max(16,mw*.69);
  ctx.save();ctx.beginPath();ctx.rect(0,-r,reach,r*2);ctx.clip();
  const tipX=Math.max(0,reach-tw/2);
  for(let x=rw*.75;x<tipX+8;x+=step){
   const u=x/Math.max(q.length,1),wave=Math.sin(t*16-u*8),breathe=Math.sin(t*12-x*.043);
   ishStamp(mid,x,2.4*wave,Math.atan2(2.4*Math.cos(t*16-u*8)*-8,Math.max(q.length,1)),scale,alpha*(.83+.17*breathe*breathe));
  }
  ishStamp(root,rw/2,0,0,scale,alpha);
  ishStamp(tip,tipX,0,0,scale,alpha);
  ctx.restore();
 }
 ctx.restore();
}
function ishVolleyAngles(v,fn){
 for(let j=0;j<v.count;j++){
  if(v.gaps&&j%4===2)continue;
  const a=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count);
  fn(a,j);
 }
}
function ishVolley(b,t,v,impact=false){
 const age=impact?t-v.at:0,f=impact?clamp(1-age/.30,0,1):clamp(1-v.left/v.total,0,1);
 const frame=ishFrame(3,impact?(age<.10?1:2):0);if(!frame)return;
 const part=ishPiece(frame),ox=impact?v.x:b.x,oy=impact?v.y:b.y;
 const radius=impact?68+age*55:76+10*ishEase(f);
 ishVolleyAngles(v,(a,j)=>{
  // These are direction markers, not a continuous hazardous ring.
  const x=ox+Math.cos(a)*radius,y=oy+Math.sin(a)*radius;
  if(typeof clearPath==='function'&&!clearPath({x:ox,y:oy},{x,y},2))return;
  ishStamp(part,x,y,a,impact?.18:.16,impact?f:(.47+.48*f)*(.88+.12*Math.sin(t*9+j)));
 });
}
function drawIshVaalCast(b,t){
 if(b.hp<=0)return true;
 if(!ishFrames())return false;
 for(const q of b.marks??[])ishMark(q,t);
 for(const q of b.ishMarkFx??[])if(t-q.at<.40)ishMark(q,t,true);
 for(const q of b.lanes??[])ishBeam(q,t);
 for(const q of b.ishBeamFx??b.beamFx??[])if(t-q.at<.32)ishBeam(q,t,true);
 if(b.volley)ishVolley(b,t,b.volley);
 if(b.ishVolleyFx&&t-b.ishVolleyFx.at<.30)ishVolley(b,t,b.ishVolleyFx,true);
 return true;
}
function drawIshVaalBody(b,t){
 const casting=b.marks?.length||b.lanes?.length||b.volley;
 if(!casting)return false;
 const frame=ishFrame(3,0);if(!frame)return false;
 const q=b.volley||b.marks?.[0]||b.lanes?.[0],f=clamp(1-q.left/q.total,0,1);
 // Local eye charge only. It never relocates the actual damage origin.
 ishStamp(ishPiece(frame),b.x,b.y-28,Math.sin(t*3)*.14,.24,.28+.42*f);
 return true;
}
function drawIshVaalProjectile(b,t){
 const age=2.7-b.life,a=Math.atan2(b.vy,b.vx),frame=ishFrame(2,Math.floor(age*12)%4===0?0:1);
 if(!frame)return false;
 // Compact true-axis projectile; trail only behind its actual traveled path.
 const trail=ishFrame(3,2);
 if(trail)for(let i=1;i<=2;i++){
  const d=i*7,x=b.x-Math.cos(a)*d,y=b.y-Math.sin(a)*d;
  if(age>i*.025&&(!blocked(x,y,5)))ishStamp(ishPiece(trail),x,y,a,.10,.26/i);
 }
 ishStamp(ishPiece(frame),b.x,b.y,a,ISH_SEED_SCALE,1);
 return true;
}
function drawIshVaalShotImpacts(g,t){
 const frame=ishFrame(2,2);if(!frame)return;
 const piece=ishPiece(frame);
 for(const q of g.ishShotFx??[]){
  const age=t-q.at,f=clamp(1-age/.28,0,1);
  if(f>0)ishStamp(piece,q.x,q.y,q.a,ISH_SEED_SCALE*1.35,f);
 }
}
