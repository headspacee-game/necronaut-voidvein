'use strict';
// Deck art is strictly a rendering layer. Materials are graded once to close
// luminance ranges, then composited on the ship's existing global floor grid.
const SHIP_ART_CELL=24,SHIP_ART_WORLD_TILE=72;
const SHIP_ART_STYLES=[
 {target:[55,57,59],contrast:.52,light:[152,139,112],wall:['#152225','#303c3d','#626b60']},
 {target:[57,64,67],contrast:.50,light:[126,158,168],wall:['#19282c','#3a4b4d','#778986']},
 {target:[59,53,49],contrast:.43,light:[164,137,101],wall:['#231e1f','#39302e','#77654f']},
 {target:[57,58,51],contrast:.49,light:[142,147,108],wall:['#1b241f','#383e32','#6e745b']}
];
const SHIP_PROP_TRIM=[[10,31,121,114],[16,10,111,118],[15,34,112,117],[15,13,113,117],[19,16,109,113],[13,18,116,110],[14,11,116,110],[7,17,119,103],[8,17,119,109],[7,18,120,113],[8,7,113,116],[9,22,117,110]];
// Wall fixtures are clipped into shallow visual niches only. The actual
// collision-bearing props are separately mapped to existing machine footprints.
const SHIP_EDGE_ART=[
 [[1,234,156,60,.88],[2,1302,156,72,.90],[2,420,156,66,.84]],
 [[5,222,156,72,.90],[4,935,156,63,.90],[4,525,156,63,.84]],
 [[7,279,156,75,.88],[8,1254,156,75,.91],[7,1080,156,72,.84]],
 [[11,480,204,81,.88],[11,1290,204,78,.88],[9,1100,204,72,.87],[11,960,204,69,.82]]
];
const shipArtMod=(n,m)=>((n%m)+m)%m;
const shipArtClamp=v=>Math.max(0,Math.min(1,v));
const shipArtEase=v=>{v=shipArtClamp(v);return v*v*(3-2*v)};
function shipArtTileIndex(gx,gy){return shipArtMod(5*gx+2*gy+(Math.floor(gx/3)+Math.floor(gy/3))*3,9)}
// Pure weight on absolute world position. Never consult layoutIndex, player
// direction or the camera. The saturated end bands cover actual room overlap.
function shipArtBlendWeight(h,x,y){
 const b=h.bounds;
 let s,len,margin;
 if(h.elbow){
  const [ex,ey]=h.elbow,sign=h.mouth==='right'?1:-1,end=sign>0?b.right:b.left;
  const vertical=b.bottom-ey,horizontal=Math.abs(end-ex);
  const along=sign*(x-ex),dy=Math.max(0,y-ey);
  const v=Math.max(0,Math.min(vertical,b.bottom-y)),u=vertical+Math.max(0,Math.min(horizontal,along));
  // Project onto the two centerline legs with a broad continuous turn.
  // Side offsets near either room mouth must not advance the material.
  const corner=shipArtEase((along-dy+126)/252);s=v+(u-v)*corner;
  len=vertical+horizontal;margin=162
 }else if(h.to===2){s=b.bottom-y;len=b.bottom-b.top;margin=150}
 else{s=h.to===1?b.right-x:x-b.left;len=b.right-b.left;margin=216}
 return shipArtEase((s-margin)/Math.max(1,len-2*margin))
}
function shipArtPropIndex(id,k){
 if(id===0)return k===0||k===11?0:k===2||k===3?1:2;
 if(id===1)return k===4?3:k===8?5:4;
 if(id===2)return k===9||k===6?6:k===7?7:8;
 return k===10?10:9
}
function shipArtPropSource(id){
 const [l,t,r,b]=SHIP_PROP_TRIM[id];
 return {x:id%3*128+l,y:Math.floor(id/3)*128+t,w:r-l,h:b-t}
}
let shipDeckAtlas=typeof Image==='function'?new Image():null,shipDecorAtlas=null;
let shipArtInvalidator=()=>{};
const shipMaterialCache=new Map();
if(shipDeckAtlas){
 shipDeckAtlas.onload=()=>{shipMaterialCache.clear();shipArtInvalidator()};
 shipDeckAtlas.src='ship-floor.png?v=190d137shipart'
}
function shipArtFloorReady(){return !!(shipDeckAtlas?.complete&&shipDeckAtlas.naturalWidth===144&&shipDeckAtlas.naturalHeight===144)}
function shipArtPropsReady(){return !!(shipDecorAtlas&&shipDecorAtlas.width===384&&shipDecorAtlas.height===512)}
function setShipDecorAtlas(img){shipDecorAtlas=img;shipArtInvalidator()}
function shipMaterialTile(id){
 if(shipMaterialCache.has(id))return shipMaterialCache.get(id);
 if(!shipArtFloorReady())return null;
 const c=document.createElement('canvas');c.width=c.height=72;
 const p=c.getContext('2d',{willReadFrequently:true}),style=SHIP_ART_STYLES[id];
 p.imageSmoothingEnabled=false;p.drawImage(shipDeckAtlas,id%2*72,Math.floor(id/2)*72,72,72,0,0,72,72);
 const img=p.getImageData(0,0,72,72),a=img.data,mean=[0,0,0],n=72*72;
 for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)mean[k]+=a[i+k]/n;
 for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)a[i+k]=style.target[k]+(a[i+k]-mean[k])*style.contrast;
 p.putImageData(img,0,0);shipMaterialCache.set(id,c);return c
}
function paintShipMaterial(p,id,b){
 const c=shipMaterialTile(id);if(!c)return;
 const t=SHIP_ART_WORLD_TILE;p.save();p.imageSmoothingEnabled=false;
 for(let y=Math.floor(b.top/t)*t;y<b.bottom;y+=t)for(let x=Math.floor(b.left/t)*t;x<b.right;x+=t){
  const i=shipArtTileIndex(x/t,y/t);
  p.drawImage(c,i%3*24,Math.floor(i/3)*24,24,24,x,y,t,t)
 }
 p.restore()
}
// Cached transitions are pixel-continuous, including the bays and elbow.
// One secondary offscreen layer, masked at each native pixel, then disposed.
function paintShipBlend(p,b,paintFrom,paintTo,weight){
 paintFrom(p,b);
 const c=document.createElement('canvas');c.width=Math.ceil((b.right-b.left)/3);c.height=Math.ceil((b.bottom-b.top)/3);
 const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingEnabled=false;q.scale(1/3,1/3);q.translate(-b.left,-b.top);paintTo(q,b);
 const img=q.getImageData(0,0,c.width,c.height),a=img.data;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=(y*c.width+x)*4+3;a[i]=Math.round(a[i]*weight(b.left+(x+.5)*3,b.top+(y+.5)*3))
 }
 q.putImageData(img,0,0);p.save();p.imageSmoothingEnabled=false;p.drawImage(c,b.left,b.top,c.width*3,c.height*3);p.restore()
}
function paintShipHallMaterial(p,h){
 paintShipBlend(p,h.bounds,(q,b)=>paintShipMaterial(q,h.from||0,b),(q,b)=>paintShipMaterial(q,h.to,b),(x,y)=>shipArtBlendWeight(h,x,y))
}
function paintShipSoftLight(p,x,y,r,color,a){
 const light=p.createRadialGradient(x,y,0,x,y,r),rgb=color.join(',');
 light.addColorStop(0,'rgba('+rgb+','+a+')');light.addColorStop(.28,'rgba('+rgb+','+a*.71+')');
 light.addColorStop(.62,'rgba('+rgb+','+a*.24+')');light.addColorStop(1,'rgba('+rgb+',0)');
 p.fillStyle=light;p.fillRect(x-r,y-r,2*r,2*r)
}
function paintShipRoomLight(p,id,props){
 p.save();p.globalCompositeOperation='screen';
 const color=SHIP_ART_STYLES[id].light;
 for(const [i,o] of props.entries()){
  const core=o.k===9||o.k===11,rad=core?210:Math.min(175,100+o.r);
  paintShipSoftLight(p,o.x,o.y-18,rad,color,core?.22:(i%3===0?.16:.105))
 }
 p.restore()
}
function paintShipHallLight(p,h){
 p.save();p.globalCompositeOperation='screen';
 const a=SHIP_ART_STYLES[h.from||0].light,b=SHIP_ART_STYLES[h.to].light;
 for(const bay of h.bays||[]){
  const w=shipArtBlendWeight(h,bay.x,bay.y);
  const c=a.map((v,i)=>Math.round(v+(b[i]-v)*w));
  paintShipSoftLight(p,bay.x,bay.y,Math.min(155,bay.w*.35,bay.h*.35),c,.12)
 }
 p.restore()
}
// Same wall-strip geometry as makeRoom. The inverse floor clip is a second
// safety boundary: even a future larger sprite cannot paint a solid-looking
// prop onto a walkable tile. Each scaled asset fits its assigned north niche.
function shipArtWallRects(outline){
 const rects=[];
 for(let i=0;i<outline.length;i++){
  const [x,y]=outline[i],[X,Y]=outline[(i+1)%outline.length];
  if(y===Y)rects.push([Math.min(x,X),X>x?y-72:y,Math.abs(X-x),X>x?72:24]);
  else if(x===X)rects.push([Y<y?x-21:x,Math.min(y,Y),21,Math.abs(Y-y)])
 }
 return rects
}
function shipArtEdgeBox(cell,x,y,w){
 const q=shipArtPropSource(cell),h=Math.round(w*q.h/q.w/3)*3;
 return {q,left:x-Math.floor(w/6)*3,top:y-Math.floor(h/6)*3,w,h}
}
function paintShipEdgeProps(p,id,outline){
 if(!shipArtPropsReady())return;
 p.save();p.imageSmoothingEnabled=false;
 p.beginPath();for(const r of shipArtWallRects(outline))p.rect(...r);p.clip();
 p.beginPath();p.rect(0,0,1536,960);outline.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();p.clip('evenodd');
 for(const [cell,x,y,w,a] of SHIP_EDGE_ART[id]){
  const {q,left,top,h}=shipArtEdgeBox(cell,x,y,w);
  p.globalAlpha=.88;p.fillStyle=SHIP_ART_STYLES[id].wall[0];p.fillRect(left-3,top-3,w+6,h+6);
  p.globalAlpha=a;p.drawImage(shipDecorAtlas,q.x,q.y,q.w,q.h,left,top,w,h)
 }
 p.restore()
}
