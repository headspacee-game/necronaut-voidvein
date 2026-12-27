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
function ishFloorPattern(beam=false){
 const key=beam?'beam':'floor';if(ishFloorCache.has(key))return ishFloorCache.get(key);
 const f=ishFrame(beam?1:0,beam?1:0);if(!f||!ctx.createPattern)return null;
 const tile=document.createElement('canvas');tile.width=tile.height=64;
 const p=tile.getContext('2d'),img=p.createImageData(64,64),d=img.data;
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,px=x>>(beam?2:1),py=y>>(beam?2:1),hash=((px*73856093)^(py*19349663))>>>0;
  const grain=(hash%83)/82,vein=Math.abs(Math.sin(px*.31+Math.sin(py*.35)*1.6))<.24;
  const cluster=Math.sin(px*.54)+Math.cos(py*.47)+Math.sin((px+py)*.26);
  const si=(Math.min(f.h-1,Math.floor(f.h*.30)+py)*f.w+Math.min(f.w-1,Math.floor(f.w*.30)+px))*4;
  const art=f.pixels[si+3]>80,hot=vein&&cluster>.22||art&&grain>.82;
  // Muted ochre-burgundy flesh with desaturated mint fissure highlights.
  // Beam warning is distinct from the warm ship floor at small scale:
  // coarse, irregular cool mineral/flesh facets on a dark broken backing.
  // Active beam and all circular marks keep their accepted art.
  d[i]=beam?(hot?115:cluster>.1?64:40):(hot?159:78);
  d[i+1]=beam?(hot?167:cluster>.1?107:49):(hot?163:43);
  d[i+2]=beam?(hot?143:cluster>.1?89:57):(hot?106:41);
  d[i+3]=beam?(hot?191:110+Math.round(grain*38)):(hot?174:cluster<-.35?31:65+Math.round(grain*62));
 }
 p.putImageData(img,0,0);const pattern=ctx.createPattern(tile,'repeat');if(pattern)ishFloorCache.set(key,pattern);return pattern;
}
function ishFloor(x,y,w,h,charge,live,beam=false){
 const pattern=ishFloorPattern(beam);ctx.save();ctx.globalAlpha*=live?.44:.64+.33*charge;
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
// Conservative visibility proof for the actual discrete clearPath algorithm.
// A polygon joining sampled radial endpoints can hide valid paths: clearPath
// re-samples at ceil(distance/8) for EACH endpoint. We instead exclude an 8
// world-pixel cell only if EVERY possible endpoint in it necessarily fails.
// The engine's blocked() is piecewise constant on the ship's 3-unit collision
// grid (classic deck: 1-unit). All cells touched by a possible sample box
// must be blocked before it can prove that particular step obstructed.
const ISH_SIGHT_CELL=8;
function ishCollisionGrid(){
 const world=typeof shipWorld!=='undefined'&&shipWorld;
 return world?{unit:3,x:world.bounds.left,y:world.bounds.top}:{unit:1,x:0,y:0};
}
function ishBlockedBox(cx,cy,half,grid){
 const {unit,x,y}=grid,eps=1e-7;
 const x0=Math.floor((cx-half-eps-x)/unit),x1=Math.floor((cx+half+eps-x)/unit);
 const y0=Math.floor((cy-half-eps-y)/unit),y1=Math.floor((cy+half+eps-y)/unit);
 for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
  if(!blocked(x+(ix+.5)*unit,y+(iy+.5)*unit,2))return false;
 }
 return true;
}
function ishCellPossible(q,cx,cy,half,grid){
 const dx=cx-q.x,dy=cy-q.y,d=Math.hypot(dx,dy),delta=Math.SQRT2*half+1e-7;
 const minN=Math.max(1,Math.ceil(Math.max(0,d-delta)/8)),maxN=Math.max(1,Math.ceil((d+delta)/8));
 const middle=Math.max(1,Math.ceil(d/8));
 // Check the center endpoint's sample count first; a clear path immediately
 // retains the whole cell. Adjacent counts matter at stair-step boundaries.
 const allBlocked=n=>{
  for(let j=1;j<=n;j++){
   const f=j/n,x=q.x+dx*f,y=q.y+dy*f;
   if(blocked(x,y,2)&&ishBlockedBox(x,y,half*f,grid))return true;
  }
  return false;
 };
 if(!allBlocked(middle))return true;
 for(let n=minN;n<=maxN;n++)if(n!==middle&&!allBlocked(n))return true;
 return false;
}
function ishSight(q,r,beam=false){
 if(typeof blocked!=='function')return null;
 const cached=ishSightCache.get(q);if(cached&&cached.r===r&&cached.beam===beam&&cached.length===q.length&&cached.a===q.a&&cached.x===q.x&&cached.y===q.y)return cached.spans;
 const step=ISH_SIGHT_CELL,half=step/2,margin=Math.SQRT2*half,grid=ishCollisionGrid(),spans=[];
 let left=q.x-r,right=q.x+r,top=q.y-r,bottom=q.y+r,dx=0,dy=0;
 // A blocked-origin beam can have length 0 but hit a degenerate plane at d=0.
 // Give that plane a 2-unit visual footprint; ordinary positive lengths remain exact.
 const visualLength=beam?Math.max(2,q.length):0;
 if(beam){
  dx=Math.cos(q.a);dy=Math.sin(q.a);
  const x1=q.x+dx*visualLength,y1=q.y+dy*visualLength;
  left=Math.min(q.x,x1)-Math.abs(dy)*r;right=Math.max(q.x,x1)+Math.abs(dy)*r;
  top=Math.min(q.y,y1)-Math.abs(dx)*r;bottom=Math.max(q.y,y1)+Math.abs(dx)*r;
 }
 for(let y=Math.floor(top/step)*step;y<bottom;y+=step){
  let start=null;
  for(let x=Math.floor(left/step)*step;x<right;x+=step){
   const cx=x+half,cy=y+half,vx=cx-q.x,vy=cy-q.y;
   const along=vx*dx+vy*dy,across=vx*dy-vy*dx;
   const within=beam?along>=-margin&&along<=visualLength+margin&&Math.abs(across)<=r+margin:Math.hypot(vx,vy)<=r+margin;
   const keep=within&&ishCellPossible(q,cx,cy,half,grid);
   if(keep){if(start===null)start=x}
   else if(start!==null){spans.push([start,y,x-start,step]);start=null}
  }
  if(start!==null)spans.push([start,y,Math.ceil(right/step)*step-start,step]);
 }
 ishSightCache.set(q,{r,beam,length:q.length,a:q.a,x:q.x,y:q.y,spans});return spans;
}
function ishClipSight(q,r,beam=false){
 const spans=ishSight(q,r,beam);if(spans===null)return;
 ctx.beginPath();for(const box of spans)ctx.rect(...box);ctx.clip();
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
 const length=Math.max(2,q.length);
 ctx.save();ishClipSight(q,r,true);ctx.translate(q.x,q.y);ctx.rotate(q.a);
 ctx.beginPath();ctx.rect(0,-r,length,r*2);ctx.clip();ctx.imageSmoothingEnabled=false;
 if(!impact||contact)ishFloor(0,-r,length,r*2,charge,impact,!impact);
 if(parts){
  const reach=!impact?length*(.07+.93*ishEase(charge)):contact?length:length*(1-.82*ishEase((age-.073)/.247));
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
