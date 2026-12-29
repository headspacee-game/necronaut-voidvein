'use strict';
const mapPixel=3;
const roomCanvas=document.createElement('canvas');roomCanvas.width=W/mapPixel;roomCanvas.height=H/mapPixel;
const floorCtx=roomCanvas.getContext('2d');
let seed=836,paintedDeck=-1,paintedShip=false;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function px(x,y,w,h,c){floorCtx.fillStyle=c;floorCtx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
const pal=['#1e292b','#202c2e','#233031','#263233','#283435','#2a3634','#222e2d','#293333'];
function makeRoom(id=layoutIndex){
 const layoutIndex=id,deckOutline=decks[id].outline,fixtures=decks[id].fixtures;
 const p=floorCtx;seed=836+layoutIndex*7919;paintedDeck=layoutIndex;paintedShip=!!shipWorld;
 const generated=!!shipWorld&&typeof shipArtFloorReady==='function'&&shipArtFloorReady();
 const tone=[null,['#354747','#3d4d4f','#34464a','#405052'],['#2b2927','#342d27','#2b2928','#3b332b'],['#33312b','#3f3b30','#322e26','#39352a']][layoutIndex];
 p.imageSmoothingEnabled=false;
 px(0,0,512,320,'#070d10');
 p.save();p.beginPath();for(const [x,y] of deckOutline)p.lineTo(x/3,y/3);p.closePath();p.clip();
 // Modular 24px steel panels and machinery cutouts, each with original worn edges.
 if(generated){
  const o=shipWorld.origins[id];
  p.save();p.scale(1/3,1/3);p.translate(-o.x,-o.y);
  paintShipMaterial(p,id,{left:o.x,top:o.y,right:o.x+W,bottom:o.y+H});p.restore()
 }else{
 const tw=[24,16,36,48][layoutIndex],th=[24,16,18,12][layoutIndex];
 for(let y=0;y<320;y+=th)for(let x=0;x<512;x+=tw){
  const c=tone?tone[Math.floor(rnd()*tone.length)]:(x>184&&x<328&&y>96&&y<264)?['#303831','#2c3631','#303a34','#283632'][Math.floor(rnd()*4)]:pal[Math.floor(rnd()*pal.length)];
  px(x,y,tw,th,'#0f191c');px(x+1,y+1,tw-2,th-2,c);
  px(x+1,y+1,tw-2,1,'#53645e');px(x+1,y+2,1,th-4,'#303d38');
  px(x+2,y+th-2,tw-3,1,'#121c1d');px(x+tw-2,y+2,1,th-4,'#151f20');
  for(let j=0;j<Math.ceil(tw*th/32);j++){
   const u=x+2+Math.floor(rnd()*(tw-4)),v=y+2+Math.floor(rnd()*(th-4));
   px(u,v,1+Math.floor(rnd()*3),1,rnd()<.5?'#52605a':'#202a29')
  }
  for(const [u,v] of [[3,3],[tw-4,3],[3,th-4],[tw-4,th-4]]){px(x+u,y+v,2,2,'#10191a');px(x+u,y+v,1,1,'#687267')}
  if(layoutIndex===3)for(let u=7;u<tw-5;u+=7){px(x+u,y+4,2,th-7,'#555143');px(x+u+2,y+4,1,th-7,'#171d1b')}
 }
 }
 if(generated)p.globalAlpha=layoutIndex===2?.34:.53;
 // Central loading bay markings and damaged hazard borders.
 if(layoutIndex===0)for(let j=0;j<9;j++){
  const x=196+j*14;
  if(j%2===0)px(x,113,10,2,'#8e7042');
  if(j%2===0)px(x,239,10,2,'#8e7042');
 }
 if(layoutIndex===0)for(const [x,y] of [[120,112],[393,112],[114,236],[396,233]]){
  for(let k=-17;k<18;k+=6){
   px(x+k,y+14,4,2,'#765b38');px(x+k,y-14,4,2,'#765b38')
  }
 }
 // Service tracks, bolts, channels and cable conduits.
 if(layoutIndex===0)for(const x of [172,340]){
  px(x-9,64,18,216,'#101a1c');px(x-9,64,1,216,'#566057');px(x+8,64,1,216,'#080e11');
  for(let y=64;y<280;y+=4){px(x-6,y,12,2,'#2d3b3b');px(x-6,y,12,1,'#53605a')}
 }
 if(layoutIndex===0)for(const [x,y] of [[240,176],[112,182],[400,182],[256,255]]){
  px(x-13,y-8,26,16,'#0c1517');
  for(let j=0;j<7;j++)px(x-11,y-6+j*2,22,1,'#465350');
  px(x-13,y-8,26,1,'#687064');px(x-13,y+7,26,1,'#080d0f');
 }
 // Corroded puddles and blood rivulets in the shadows.
 if(!generated)for(let i=0;i<52;i++){
  const x=rnd()*512,y=rnd()*320;
  const c=i%3===0?'#392a27':'#162426';
  for(let j=0;j<14;j++){const dx=Math.floor((rnd()-.5)*19),dy=Math.floor((rnd()-.5)*9);px(x+dx,y+dy,2+rnd()*5,1+rnd()*2,c)}
 }
 // Floor markings: two worn amber stripes at each airlock.
 for(const [x,y,side] of [[256,58,0],[256,282,0],[40,160,1],[472,160,1]]){
  for(let j=-15;j<=15;j+=5)if(rnd()>.12){if(side)px(x,y+j,3,3,'#a07b46');else px(x+j,y,3,3,'#a07b46')}
 }
 // Purpose-built compartment markings, not walkability barriers.
 if(layoutIndex===0){
  // Long cathedral/nav-deck brass inlay, symmetrical aisle.
  for(const x of [195,317]){px(x,70,2,209,'#7c7252');px(x+3,70,1,209,'#4c5a4b')}
  for(let i=0;i<96;i++){const a=i*Math.PI/48;px(256+Math.cos(a)*49,128+Math.sin(a)*49,2,2,'#716948')}
 }else if(layoutIndex===1){
  // Port-side treatment row with open triage area and a marked recovery bay.
  px(82,81,3,164,'#81928a');px(144,81,3,164,'#667b76');
  for(const y of [110,173,235]){px(84,y-24,61,2,'#70817b');px(84,y+11,61,2,'#70817b')}
  for(const [x,y] of [[220,118],[383,115],[353,225]]){
   px(x-25,y-19,50,2,'#617b73');px(x-25,y+16,50,2,'#617b73');px(x-25,y-19,2,36,'#617b73');px(x+25,y-19,2,36,'#617b73')
  }
  px(250,202,12,29,'#4b6d64');px(241,211,30,12,'#4b6d64');
 }else if(layoutIndex===2){
  // Offset containment core; cables run to its auxiliary equipment rather than a symmetrical grid.
  const core=fixtures.find(q=>q.k===9),cx=core.x/3,cy=core.y/3;
  for(const r of [36,49,61])for(let i=0;i<112;i++){const a=i*Math.PI/56;px(cx+Math.cos(a)*r,cy+Math.sin(a)*r,3,2,r===61?'#83643c':'#594b38')}
  for(const q of fixtures.filter(o=>o.k!==9)){
   const x=q.x/3,y=q.y/3;
   for(let xx=Math.min(cx,x);xx<Math.max(cx,x);xx+=5){px(xx,y-2,4,5,'#72563b');px(xx,y-2,4,1,'#ac8450')}
   for(let yy=Math.min(y,cy);yy<Math.max(y,cy);yy+=5)px(cx,yy,5,4,'#72563b');
  }
 }else if(layoutIndex===3){
  // Staggered loading bays and a continuous lane for the cargo tug.
  for(const [x,y,w,h] of [[106,96,100,37],[111,188,117,46],[347,207,98,54]]){
   px(x,y,w,2,'#80704e');px(x,y+h,w,2,'#80704e');px(x,y,2,h,'#80704e');px(x+w,y,2,h,'#80704e');
   for(let u=x+5;u<x+w-5;u+=8)px(u,y+4,4,2,'#5b4e38')
  }
  for(let x=48;x<447;x+=12){px(x,153,7,2,'#8b7952');px(x,174,7,2,'#8b7952')}
  for(let y=86;y<163;y+=10){px(301,y,2,6,'#8b7952');px(331,y,2,6,'#8b7952')}
 }
 if(generated){
  p.globalAlpha=1;p.save();p.scale(1/3,1/3);paintShipRoomLight(p,id,fixtures);p.restore()
 }
 p.restore();
 // Vertical wall sections as individual bolted plates. The dark backing remains outside the walkable polygon.
 const wallTone=generated?SHIP_ART_STYLES[id].wall:null;
 const wallPx=(x,y,w,h,c)=>px(x,y,w,h,wallTone?({'#152225':wallTone[0],'#293639':wallTone[1],'#4d5850':wallTone[2],'#566459':wallTone[2],'#5f6654':wallTone[2],'#45544b':wallTone[2],'#45554d':wallTone[2]}[c]||c):c);
 const poly=deckOutline.map(([x,y])=>[x/3,y/3]);
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[X,Y]=poly[(i+1)%poly.length];
  const horizontal=y===Y;const top=horizontal&&X>x;
  if(horizontal){
   const l=Math.min(x,X),w=Math.abs(X-x);
   if(top){
    wallPx(l,y-24,w,24,'#152225');wallPx(l,y-24,w,3,'#10181a');wallPx(l,y-20,w,1,'#4d5850');
    for(let j=l;j<l+w;j+=15){
     const k=Math.min(14,l+w-j);wallPx(j+1,y-18,k-1,14,'#293639');wallPx(j+1,y-18,k-1,1,'#566459');wallPx(j+1,y-5,k-1,1,'#101a1c');
     wallPx(j+3,y-15,2,2,'#0c1617');wallPx(j+3,y-15,1,1,'#7b7a62');wallPx(j+3,y-8,k-5,2,'#101c1e')
    }
    wallPx(l,y-4,w,4,'#10191a');wallPx(l,y-4,w,1,'#5f6654');
   }else{
    wallPx(l,y,w,8,'#0e1719');wallPx(l,y,w,2,'#45544b');wallPx(l,y+2,w,1,'#263633');
    for(let j=l+3;j<l+w;j+=12)wallPx(j,y+1,2,1,'#7b826a')
   }
  }else{
   const l=Math.min(y,Y),h=Math.abs(Y-y);const left=Y<y?x-7:x;
   wallPx(left,l,7,h,'#122023');wallPx(left,l,2,h,'#45554d');wallPx(left+5,l,2,h,'#091214');
   for(let j=l+5;j<l+h;j+=12)wallPx(left+2,j,3,2,'#585e51')
  }
 }
 if(generated){p.save();p.scale(1/3,1/3);paintShipEdgeProps(p,id,deckOutline);p.restore()}
 // Four airlock mouths and emergency lamps; their coordinates are also enemy spawn gates.
 for(const q of gates){
  if(shipWorld ? (id!==0 && !(gates.indexOf(q) in decks[id].links)) : blocked(q.x,q.y,8))continue;
  const x=q.x/3,y=q.y/3;
  if(q.y<300||q.y>800){
   px(x-20,y-12,40,11,'#091316');px(x-22,y-13,5,14,'#3d4c49');px(x+17,y-13,5,14,'#3d4c49');px(x-17,y-13,34,2,'#89907b')
  }else{
   px(x-10,y-20,20,40,'#0b1517');px(x-10,y-20,20,3,'#61716a');px(x-10,y+17,20,3,'#61716a');
  }
 }
 // Heavy braided conduit fixed to the north wall.
 if(layoutIndex===0)for(let x=50;x<460;x+=2){
  if(x>180&&x<333)continue;
  px(x,45,2,3,'#0b1719');px(x,44,2,1,'#545548');
  if(x%14===0)px(x,43,2,5,'#81755b')
 }
 // Small cables and broken panels near the reactor side.
 if(layoutIndex===0)for(let i=0;i<34;i++){const x=235+Math.floor(rnd()*42),y=79+Math.floor(rnd()*27);px(x,y,1+rnd()*2,1,'#525b48')}
}
makeRoom();
const detailCanvas=document.createElement('canvas');detailCanvas.width=W;detailCanvas.height=H;
const fine=detailCanvas.getContext('2d');
(function detail(){
 fine.save();fine.beginPath();for(const [x,y] of deckOutline)fine.lineTo(x,y);fine.closePath();fine.clip();
 for(let y=0;y<H;y+=72)for(let x=0;x<W;x+=72){
  for(let j=0;j<18;j++){
   const xx=x+8+Math.floor(rnd()*56),yy=y+8+Math.floor(rnd()*56);
   fine.fillStyle=rnd()<.5?'#90a09218':'#07101145';fine.fillRect(xx,yy,2+Math.floor(rnd()*6),1)
  }
  for(const [xx,yy] of [[10,10],[61,10],[10,61],[61,61]]){
   fine.fillStyle='#77847688';fine.fillRect(x+xx,y+yy,2,1);fine.fillStyle='#091011aa';fine.fillRect(x+xx,y+yy+2,3,2)
  }
 }
 fine.restore()
})();
function tileLight(x,y,r,c,alpha,pen=ctx){
 pen.save();pen.globalAlpha=alpha;pen.globalCompositeOperation='screen';
 const g=pen.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c+'00');
 pen.fillStyle=g;pen.fillRect(x-r,y-r,2*r,2*r);pen.restore()
}
// The static ship art is cached per compartment at native pixel-art size.
// Corridors share their collision polygon with the painted floor.
const shipTiles=new Map(),hallTiles=new Map();
function visibleRect(l,t,r,b){return l<cx+vw/scale+130&&r>cx-130&&t<cy+vh/scale+140&&b>cy-140}
const hallTrim=[
 {ink:'#739082',dim:'#4d675d',metal:'#344844',mark:'MED 01'},
 {ink:'#a38b62',dim:'#725e43',metal:'#48463b',mark:'CARGO 03'},
 {ink:'#9d8257',dim:'#6e543b',metal:'#464037',mark:'CORE 02'},
 {ink:'#72958a',dim:'#45695e',metal:'#303f3c',mark:'M R 04'},
 {ink:'#a38b62',dim:'#756043',metal:'#44413a',mark:'C R 05'}
];
// Five-by-five pixels, deliberately stencilled rather than anti-aliased text.
const hallGlyph={M:[17,27,21,17,17],E:[31,16,30,16,31],D:[30,17,17,17,30],C:[15,16,16,16,15],A:[14,17,31,17,17],R:[30,17,30,18,17],G:[15,16,19,17,15],O:[14,17,17,17,14],0:[14,19,21,25,14],1:[4,12,4,4,14],2:[14,17,2,4,31],3:[30,1,14,1,30],4:[18,18,31,2,2],5:[31,16,30,1,30],7:[31,1,2,4,8],V:[17,17,17,10,4],'-':[0,0,14,0,0]};
function hallStencil(p,text,x,y,color){
 p.fillStyle=color;
 for(const ch of text){
  const g=hallGlyph[ch];
  if(g)for(let row=0;row<5;row++)for(let col=0;col<5;col++)if(g[row]&(16>>col))p.fillRect(x+col*3,y+row*3,3,3);
  x+=g?18:9
 }
}
function hallMouth(h,x,y,X,Y){
 const b=h.bounds;
 return h.elbow?(y===Y&&y===b.bottom||x===X&&x===(h.mouth==='right'?b.right:b.left)):
 h.to===2?(y===Y&&(y===b.top||y===b.bottom)):(x===X&&(x===b.left||x===b.right));
}
function paintHallDetail(p,h){
 const index=h.elbow?(h.from===1?3:4):(h.to===1?0:h.to===3?1:2),q=hallTrim[index];
 const box=(color,x,y,w,k)=>{p.fillStyle=color;p.fillRect(x,y,w,k)};
 const area=h.outline.reduce((a,[x,y],i)=>{const [X,Y]=h.outline[(i+1)%h.outline.length];return a+x*Y-y*X},0);
 // Most detail hugs the bulkheads; do not make decals look like solid obstacles.
 for(let i=0;i<h.outline.length;i++){
  const [x,y]=h.outline[i],[X,Y]=h.outline[(i+1)%h.outline.length];
  const n=Math.abs(X-x)+Math.abs(Y-y);
  if(n<108||hallMouth(h,x,y,X,Y))continue;
  const dx=Math.sign(X-x),dy=Math.sign(Y-y),side=Math.sign(area);
  p.save();p.transform(dx,dy,-dy*side,dx*side,x,y);
  const a=18+(i*17+index*9)%21;
  box('#192629',a,9,n-a-15,12);box(q.metal,a,9,n-a-15,3);
  box(q.dim,a+9,15,n-a-30,3);
  for(let u=a+24;u<n-30;u+=60){
   box('#293737',u,6,9,18);box('#59635a',u,6,6,3)
  }
  for(let u=a+15;u<n-81;u+=183+(i%3)*21){
   const variant=(Math.floor(u/100)+i+index)%3;
   box('#222b2c',u-3,24,75,27);box(q.metal,u,27,69,21);
   box('#4b514a',u+3,27,63,3);box('#161e20',u+6,33,57,9);
   if(variant===0){
    for(let k=0;k<6;k++)box(q.dim,u+9+k*9,33,3,9)
   }else{
    box(q.dim,u+9,35,18,4);box(q.ink,u+11,35,9,3);
    box(variant===1?'#9b7952':'#608579',u+54,35,6,3)
   }
   box('#697267',u+3,44,3,3);box('#697267',u+63,44,3,3);
   if(variant===1){
    box('#292722',u+69,24,6,27);
    for(let k=0;k<4;k++)box('#8e7048',u+69,24+k*6,6,3);
    box('#805643',u+5,21,12,3);
   }
  }
  if(n>190&&i%3!==2){
   const u=Math.floor(n*.64/3)*3;
   box('#202b2c',u,21,33,9);box('#6f5241',u+3,24,27,3);box('#bd875c',u+9,24,12,3);
   box('rgba(142,100,66,.08)',u-15,30,63,24)
  }
  p.restore()
 }
 // Painted bay identifiers, recessed inspection grilles and a worn line between them.
 for(const [i,a] of (h.bays||[]).entries()){
  const x=a.x-a.w/2,y=a.y-a.h/2, flip=(i+index)%2===0;
  const tx=x+33,ty=flip?y+51:y+a.h-75;
  box('rgba(18,28,30,.46)',tx-9,ty-6,156,27);
  hallStencil(p,i===0?q.mark:'0'+(i+1),tx,ty,q.ink);
  const rx=x+a.w-84,ry=flip?y+a.h-60:y+48;
  box('#252c2c',rx,ry,45,24);box(q.metal,rx+3,ry+3,39,18);
  for(let v=5;v<19;v+=5)box('#202a2b',rx+6,ry+v,33,2);
  box(q.dim,rx+3,ry+3,39,3);
  for(let j=0;j<7;j++){
   const k=(i*17+j*11+index*5)%49;
   box(j%3===0?'#687067':'#414b44',tx+6+(j*19)%120,ty+32+k%12,3+3*(k%5),3)
  }
 }
}
function shipHallTile(h){
 if(hallTiles.has(h))return hallTiles.get(h);
 const b=h.bounds,c=document.createElement('canvas'),s=3,pad=12;
 c.width=Math.ceil((b.right-b.left+pad*2)/s);c.height=Math.ceil((b.bottom-b.top+pad*2)/s);
 const p=c.getContext('2d'),left=b.left-pad,top=b.top-pad;
 p.scale(1/s,1/s);p.translate(-left,-top);p.beginPath();for(const [x,y] of h.outline)p.lineTo(x,y);p.closePath();
 p.save();p.clip();p.fillStyle='#283436';p.fillRect(left,top,c.width*s,c.height*s);
 const generated=typeof shipArtFloorReady==='function'&&shipArtFloorReady();
 if(generated)paintShipHallMaterial(p,h);else{
 for(let y=b.top-45;y<b.bottom;y+=48)for(let x=b.left-60;x<b.right;x+=72){
  const n=Math.abs(x*13+y*7)%7;p.fillStyle=n%2?'#313c3b':'#303936';p.fillRect(x+3,y+3,66,42);
  p.fillStyle='#525952';p.fillRect(x+3,y+3,66,3);p.fillRect(x+9,y+9,3,3);
  p.fillStyle='#111e22';p.fillRect(x,y+45,72,3);p.fillRect(x+69,y,3,48);
  p.fillStyle='#687064';p.fillRect(x+60,y+36,3,3);
 }
 }
 // Painted corner markers identify the maneuver bays, never solid props.
 for(const a of h.bays||[]){
  const x=a.x-a.w/2,y=a.y-a.h/2;
  p.fillStyle='rgba(95,120,115,.12)';p.fillRect(x+12,y+12,a.w-24,a.h-24);
  p.fillStyle='#68776b';for(const sx of [-1,1])for(const sy of [-1,1]){const cx=a.x+sx*(a.w/2-18),cy=a.y+sy*(a.h/2-18);p.fillRect(sx<0?cx:cx-24,cy,30,6);p.fillRect(cx,sy<0?cy:cy-24,6,30)}
 }
 const vertical=h.to===2;
 p.fillStyle='#777052';
 if(h.elbow){
  const [ex,ey]=h.elbow;
  for(let y=ey+24;y<b.bottom;y+=72){p.fillRect(ex-60,y,6,36);p.fillRect(ex+60,y,6,36)}
  const end=h.mouth==='right'?b.right:b.left;
  for(let x=Math.min(ex,end);x<Math.max(ex,end);x+=72){p.fillRect(x,ey-48,36,6);p.fillRect(x,ey+48,36,6)}
 }else if(vertical){for(let y=b.top;y<b.bottom;y+=72){p.fillRect(706,y,6,36);p.fillRect(826,y,6,36)}}
 else{for(let x=b.left;x<b.right;x+=72){p.fillRect(x,433,36,6);p.fillRect(x,521,36,6)}}
 paintHallDetail(p,h);
 if(generated)paintShipHallLight(p,h);
 p.restore();
 // Only the two lateral bulkheads get rails: never draw a barrier across a mouth.
 for(let i=0;i<h.outline.length;i++){
  const [x,y]=h.outline[i],[X,Y]=h.outline[(i+1)%h.outline.length];
  if(hallMouth(h,x,y,X,Y))continue;
  p.beginPath();p.moveTo(x,y);p.lineTo(X,Y);p.lineWidth=9;p.strokeStyle='#121d20';p.stroke();p.lineWidth=3;p.strokeStyle='#687268';p.stroke()
 }
 const tile={canvas:c,left,top};hallTiles.set(h,tile);return tile
}
// Static lab branch at native 3-unit pixel resolution. No decorative collider:
// the open containment floor is intentionally a dodge arena.
const labTiles=new Map();
 if(typeof shipArtInvalidator!=='undefined')shipArtInvalidator=()=>{shipTiles.clear();hallTiles.clear();labTiles.clear()};
// Four generated material swatches (2x2), each a 3x3 group of 24px plates.
// Draw a full native 24px plate per 72 world units; a permutation avoids
// obvious repeating stains without rotating the seam direction.
const LAB_FLOOR_CELL=24,LAB_FLOOR_COLS=6;
let labFloorAtlas=typeof Image==='function'?new Image():null;
if(labFloorAtlas){
 labFloorAtlas.onload=()=>labTiles.delete(true);
 labFloorAtlas.src='v07-floor.png?v=190d135labfloor'
}
function labFloorReady(){return !!(labFloorAtlas?.complete&&labFloorAtlas.naturalWidth===144&&labFloorAtlas.naturalHeight===144)}
function paintLabDeck(p,bounds={left:66,top:1080,right:834,bottom:1740}){
 p.save();p.imageSmoothingEnabled=false;p.filter='brightness(1.30) saturate(.35) contrast(.86)';
 const size=LAB_FLOOR_CELL*3;
 const row0=Math.floor((bounds.top-1080)/size),col0=Math.floor((bounds.left-66)/size);
 for(let row=row0,y=1080+row*size;y<bounds.bottom;y+=size,row++)for(let col=col0,x=66+col*size;x<bounds.right;x+=size,col++){
  const raw=(col+row*11)*17,m=LAB_FLOOR_COLS*LAB_FLOOR_COLS,i=((raw%m)+m)%m,sx=i%LAB_FLOOR_COLS*LAB_FLOOR_CELL,sy=Math.floor(i/LAB_FLOOR_COLS)*LAB_FLOOR_CELL;
  p.drawImage(labFloorAtlas,sx,sy,LAB_FLOOR_CELL,LAB_FLOOR_CELL,x,y,size,size)
 }
 p.restore();
 // Calm the central dodge lanes: neutral steel grading damps the rusty
 // high-frequency highlights while retaining native panel edges.
 p.save();const wash=p.createRadialGradient(450,1401,42,450,1401,430);
 wash.addColorStop(0,'rgba(39,51,59,.58)');wash.addColorStop(.54,'rgba(39,51,59,.50)');
 wash.addColorStop(.80,'rgba(39,51,59,.31)');wash.addColorStop(1,'rgba(39,51,59,.15)');
 p.fillStyle=wash;p.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);p.restore()
}
// Only the vestibule is retinted. The accepted V-07 interior starts at y1080
// and keeps its exact existing generated tiles/grade/props.
function paintLabThreshold(p,open){
 if(typeof shipArtFloorReady!=='function'||!shipArtFloorReady())return;
 const b={left:330,top:807,right:570,bottom:open?1080:924};
 p.save();p.beginPath();p.rect(b.left,b.top,b.right-b.left,b.bottom-b.top);p.clip();
 if(open&&labFloorReady()){
  paintShipBlend(p,b,(q,rect)=>paintShipMaterial(q,0,rect),(q,rect)=>{
   paintLabDeck(q,rect);q.fillStyle='rgba(25,41,49,.05)';q.fillRect(rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top)
  },(x,y)=>shipArtEase((y-840)/240))
 }else paintShipMaterial(p,0,b);
 p.restore()
}
const LAB_LAMPS=[
 // Coordinates align with the capsule, monitoring rack and wall panels.
 [222,1119,174,'141,128,107',.16],[684,1119,190,'114,145,158',.19],
 [99,1644,145,'138,123,101',.15],[816,1494,172,'111,143,156',.17],
 [735,1710,160,'131,119,104',.13],[450,1401,286,'126,139,145',.09]
];
function paintLabAmbient(p){
 // Soft overlap with an entirely transparent outer edge, no outline or
 // hard-edged circles. These lamps are baked into the background only.
 p.save();p.globalCompositeOperation='screen';
 for(const [x,y,rgbRadius,color,a] of LAB_LAMPS){
  const light=p.createRadialGradient(x,y,0,x,y,rgbRadius);
  light.addColorStop(0,'rgba('+color+','+a+')');
  light.addColorStop(.24,'rgba('+color+','+a*.75+')');
  light.addColorStop(.60,'rgba('+color+','+a*.23+')');
  light.addColorStop(1,'rgba('+color+',0)');
  p.fillStyle=light;p.fillRect(x-rgbRadius,y-rgbRadius,rgbRadius*2,rgbRadius*2)
 }
 p.restore()
}

// The generated prop sheet is 3x2 transparent 128px cells. Bounds are the
// measured alpha trims, in cell coordinates; keep the original proportions.
const LAB_PROP_CELL=128,LAB_PROP_SRC=[[13,15,116,115],[21,24,110,109],[25,24,104,108],[13,42,113,96],[8,37,117,96],[13,26,115,100]];
const LAB_PROP_LAYOUT=[
 // Floor plate under subject; the opening faces the entrance. The rest are
 // edge dressing only, recessed into the wall band, not traversable hazards.
 [0,450,1401,282,0,.68],
 [1,222,1128,132,0,.94],[2,684,1125,108,0,.9],
 [3,309,1101,105,0,.78],[3,615,1140,99,180,.72],
 [4,102,1128,105,90,.8],[5,801,1110,93,0,.9],
 [3,84,1353,135,90,.77],[4,87,1509,132,90,.72],
 [5,99,1650,126,90,.87],[3,129,1692,108,0,.64],
 [2,225,1716,111,180,.84],[4,330,1734,138,180,.68],
 [1,735,1710,132,180,.90],[3,663,1734,105,0,.75],
 [4,813,1578,126,270,.80],[5,816,1494,117,90,.86],
 [3,810,1248,114,90,.70]
];
let labPropsAtlas=typeof Image==='function'?new Image():null;
if(labPropsAtlas){
 labPropsAtlas.onload=()=>labTiles.delete(true);
 labPropsAtlas.src='v07-props.png?v=190d134labprops'
}
function labPropsReady(){return !!(labPropsAtlas?.complete&&labPropsAtlas.naturalWidth===384&&labPropsAtlas.naturalHeight===256)}
function paintLabProp(p,[id,x,y,w,rotation,alpha]){
 const [l,t,r,b]=LAB_PROP_SRC[id],sw=r-l,sh=b-t,sx=id%3*LAB_PROP_CELL+l,sy=Math.floor(id/3)*LAB_PROP_CELL+t;
 const h=Math.max(3,Math.round(w*sh/sw/3)*3);
 p.save();p.imageSmoothingEnabled=false;p.globalAlpha*=alpha;p.translate(x,y);
 if(rotation)p.rotate(rotation*Math.PI/180);
 p.drawImage(labPropsAtlas,sx,sy,sw,sh,-Math.floor(w/6)*3,-Math.floor(h/6)*3,w,h);p.restore()
}
function paintLabProps(p,box){
 // Tone the floor down under the containment plate, keeping attack telegraphs
 // and the live node sprites brighter than every environmental texture.
 box(labFloorReady()?'rgba(25,41,49,.05)':'rgba(42,27,32,.16)',66,1080,768,660);
 for(const q of LAB_PROP_LAYOUT)paintLabProp(p,q);
 box('#263032',408,1116,84,24);box('#384342',411,1119,78,3);
 hallStencil(p,'V-07',414,1122,'#8b8171');
 box('#545b52',414,1137,66,3)
}

function labTile(open){
 if(labTiles.has(open))return labTiles.get(open);
 const left=54,top=795,right=846,bottom=open?1752:960;
 const c=document.createElement('canvas'),s=3;
 c.width=(right-left)/s;c.height=(bottom-top)/s;
 const p=c.getContext('2d');p.scale(1/s,1/s);p.translate(-left,-top);
 const box=(color,x,y,w,h)=>{p.fillStyle=color;p.fillRect(x,y,w,h)};
 p.save();p.beginPath();p.rect(330,807,240,open?318:117);if(open)p.rect(66,1080,768,660);p.clip();
 box('#17272c',left,top,right-left,bottom-top);
 for(let y=795;y<bottom;y+=48)for(let x=54;x<right;x+=72){
  const n=Math.abs(x*13+y*7)%7;
  box(n%2?'#293940':'#25343a',x+3,y+3,66,42);
  box('#52605e',x+3,y+3,66,3);box('#111c22',x,y+45,72,3);
  box('#111c22',x+69,y,3,48);box('#65716b',x+9,y+9,3,3);
  box('#425654',x+21+n*6,y+24+n*2,9,3)
 }
 paintLabThreshold(p,open);
 // Painted guides and inlaid cable tracks, with cool teal illumination.
 for(let y=819;y<(open?1080:924);y+=36){
  box('#40575a',351,y,6,24);box('#40575a',543,y,6,24);
  box('#809075',351,y,6,6);box('#809075',543,y,6,6)
 }
 if(open){
  if(labFloorReady())paintLabDeck(p);
  if(labPropsReady())paintLabProps(p,box);
  else{
   const center=shipWorld.lab.center;
   for(let i=0;i<120;i++){
    const a=i*Math.PI/60;
    for(const radius of [108,207,285]){
     if(radius===285&&i%3===0)continue;
     const x=Math.round((center.x+radius*Math.cos(a))/3)*3;
     const y=Math.round((center.y+radius*Math.sin(a))/3)*3;
     box(radius===108?'#546c67':'#3b5559',x,y,6,3)
    }
   }
   // Flat floor circuits run to edge-mounted containment rails.
   for(const x of [126,738]){
    box('#0e2026',x,1110,36,588);box('#384d50',x+3,1110,30,588);
    for(let y=1116;y<1695;y+=18){
     box('#101e25',x+6,y,24,9);box('#426260',x+9,y,18,3);
     if(y%54===18)box('#82b4a0',x+15,y+3,9,3)
    }
   }
   for(const x of [204,636])for(const y of [1140,1668]){
    box('#15252a',x-24,y-18,48,36);box('#425b5c',x-21,y-15,42,30);
    box('#1c3038',x-15,y-9,30,18);box('#547f7a',x-9,y-6,18,6);
    box('#84978b',x-18,y+12,3,3);box('#84978b',x+15,y+12,3,3);
   }
   // Irregular worn biological stains, not bright attack warning marks.
   for(let i=0;i<24;i++){
    const x=90+(i*137)%708,y=1101+(i*83)%600;
    box('#26302e',x,y,18+i%4*6,3);box('#283d38',x+3,y+3,9,6)
   }
  }
  if(labFloorReady())paintLabAmbient(p);
 }
 p.restore();
 const rail=(x,y,w,h)=>{box('#0c171c',x,y,w,h);box('#405355',x+3,y+3,Math.max(3,w-6),Math.max(3,h-6))};
 rail(324,807,6,open?273:117);rail(570,807,6,open?273:117);
 if(open){
  rail(60,1080,6,660);rail(834,1080,6,660);rail(60,1740,780,9);
  rail(66,1071,264,9);rail(570,1071,264,9)
 }
 const tile={canvas:c,left,top};labTiles.set(open,tile);return tile
}
function drawLabFloor(t){
 const lab=shipWorld.lab;if(!lab||!visibleRect(54,795,846,1752))return;
 const open=shipWorld.labUnlocked,q=labTile(open),d=lab.door;
 ctx.drawImage(q.canvas,q.left,q.top,q.canvas.width*3,q.canvas.height*3);
 if(open&&!labFloorReady()&&labPropsReady()&&settings.quality!=='low'){tileLight(222,1104,96,'#756853',.14);tileLight(684,1104,108,'#6a7865',.12);tileLight(225,1725,84,'#76604b',.09)}
 const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 // The card bulkhead and the fight-room gate share a physical latch design.
 // The chamber gate is behind the fully-entered player when Archon wakes.
 function paintDoor(d,closed,combat){
  box('#142329',d.left-9,d.top-9,18,42);box('#142329',d.right-9,d.top-9,18,42);
  box('#536563',d.left-6,d.top-6,6,36);box('#536563',d.right,d.top-6,6,36);
  if(closed){
   box('#11191f',d.left,d.top,d.right-d.left,d.bottom-d.top);
   for(let x=d.left+3;x<d.right-3;x+=27){box('#39484c',x,d.top+3,24,18);box('#61716d',x,d.top+3,24,3);box('#223236',x+3,d.top+15,18,3)}
   box('#1d2c30',d.x-18,d.top+3,36,18);box(combat?'#d18c6c':'#9f6b51',d.x-12,d.top+6,24,12);
  }else{box('#1b2b30',d.left,d.top+9,d.right-d.left,6);for(let x=d.left+9;x<d.right-6;x+=24)box('#68785e',x,d.top+9,12,6)}
  const glow=closed?'#d09167':'#7db39a';box(glow,d.left-6,d.top-9,6,6);box(glow,d.right,d.top-9,6,6);
  if(settings.quality!=='low'){tileLight(d.left-3,d.top-6,42,glow,.34);tileLight(d.right+3,d.top-6,42,glow,.34)}
 }
 paintDoor(d,!open||lab.locked,lab.locked);
 if(open)paintDoor(lab.fightDoor,lab.locked,lab.locked);
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 14px monospace';
 ctx.fillStyle='#0b181e';ctx.fillRect(d.x-120,822,240,24);ctx.fillStyle=open&&!lab.locked?'#a1c7b1':'#c4a187';
 ctx.fillText(lab.locked?'V-07 · БЛОКИРОВКА':open?'ЛАБОРАТОРИЯ · ОПАСНО':'ЛАБОРАТОРИЯ · ЗАКРЫТО',d.x,834);
 if(open){const y=lab.fightDoor.bottom+12;ctx.fillStyle='#0b181e';ctx.fillRect(d.x-120,y,240,22);ctx.fillStyle=lab.locked?'#e1aa85':'#a1c7b1';ctx.fillText(lab.locked?'ШЛЮЗ ЗАПЕРТ · АРХОНТ':game?.secretLabDefeated?'ШЛЮЗ ОТКРЫТ':'V-07 · КАМЕРА',d.x,y+11)}
 ctx.restore()
}
function drawConnectedFloor(t){
 ctx.imageSmoothingEnabled=false;
 for(const r of shipWorld.rooms){
  if(!visibleRect(r.x,r.y,r.x+W,r.y+H))continue;
  let c=shipTiles.get(r.id);
  if(!c){makeRoom(r.id);c=document.createElement('canvas');c.width=roomCanvas.width;c.height=roomCanvas.height;c.getContext('2d').drawImage(roomCanvas,0,0);shipTiles.set(r.id,c)}
  ctx.drawImage(c,r.x,r.y,W,H);
  if(r.id===0&&settings.quality!=='low'&&!(typeof shipArtFloorReady==='function'&&shipArtFloorReady()))ctx.drawImage(detailCanvas,r.x,r.y);
 }
 for(const h of shipWorld.halls){const b=h.bounds;if(!visibleRect(b.left,b.top,b.right,b.bottom))continue;const q=shipHallTile(h);ctx.drawImage(q.canvas,q.left,q.top,q.canvas.width*3,q.canvas.height*3)}
 drawLabFloor(t);
 for(const q of fixtures){if(!visibleRect(q.x-120,q.y-140,q.x+120,q.y+120))continue;
  const hue=({0:'#28846c',4:'#3d9c9f',6:'#aa7137',7:'#337baf',8:'#8ac1b8',9:'#e19a36',10:'#a87b41',11:'#669d73'})[q.k];
  if(hue&&!(typeof shipArtFloorReady==='function'&&shipArtFloorReady()))tileLight(q.x,q.y-38,110,hue,.5+.1*Math.sin(t*3+q.x))
 }
}
function room(t){
 if(shipWorld){drawConnectedFloor(t);return}
 if(paintedDeck!==layoutIndex||paintedShip)makeRoom();
 ctx.imageSmoothingEnabled=false;ctx.drawImage(roomCanvas,0,0,W,H);if(settings.quality!=='low'){ctx.save();ctx.beginPath();for(const [x,y] of deckOutline)ctx.lineTo(x,y);ctx.closePath();ctx.clip();ctx.drawImage(detailCanvas,0,0);ctx.restore()}
 for(const q of gates){
  if(blocked(q.x,q.y,8))continue;
  const glow=.66+.24*Math.sin(t*2+q.x);
  for(const d of [-1,1]){
   const horiz=q.y<300||q.y>800,x=q.x+(horiz?d*64:0),y=q.y+(horiz?-35:d*64);
   ctx.fillStyle='#442c19';ctx.fillRect(x-7,y-5,14,10);
   ctx.fillStyle=glow>.5?'#f3b76b':'#7a4b2d';ctx.fillRect(x-4,y-2,8,4);
   tileLight(x,y,84,'#a26a2d',glow*.47)
  }
 }
 for(const q of fixtures){
  const hue=({0:'#28846c',4:'#3d9c9f',6:'#aa7137',7:'#337baf',8:'#8ac1b8',9:'#e19a36',10:'#a87b41',11:'#669d73'})[q.k];
  if(hue)tileLight(q.x,q.y-38,110,hue,.5+.1*Math.sin(t*3+q.x))
 }
}
function pixelAnomaly(a,t,pen=ctx){
 if(typeof mindAnomaly==='function'&&mindAnomaly(a,t,pen,pen!==ctx))return;
 if(!a)return;
 const age=t-a.arm,armed=age>=0,u=clamp(1+age/1.15,0,1),rift=a.type==='rift',c=rift?'#75deb1':'#eab36b',fade=clamp((a.until-t)*2,0,1);
 pen.save();pen.translate(a.x,a.y);pen.globalAlpha=fade;
 pen.fillStyle=rift?'#163e363d':'#4e301d44';pen.beginPath();pen.arc(0,0,a.r,0,7);pen.fill();
 pixelRing(0,0,a.r,c,armed?.65:.92,armed?3:4,0,pen);
 if(!armed){
  pixelRing(0,0,a.r*u,c,.75,3,0,pen);
  for(let j=0;j<8;j++){let a=j*Math.PI/4+t*.32;fxSprite('shard',Math.cos(a)*aRadius(u),Math.sin(a)*aRadius(u),1.3,a,'arc',u*.7,pen)}
  pen.restore();return
 }
 const phase=age*2;
 if(rift){
  // A split in the steel floor widens into a layered, jagged fissure.
  const pts=[];for(let j=0;j<=20;j++){const x=-78+j*7.8,y=Math.sin(j*2.1)*9-j*2.1+19;pts.push([x,y])}
  pen.beginPath();pts.forEach(([x,y],j)=>j?pen.lineTo(x,y-5-8*Math.sin(j*Math.PI/20)):pen.moveTo(x,y-5));
  [...pts].reverse().forEach(([x,y],j)=>pen.lineTo(x,y+5+10*Math.sin(j*Math.PI/20)));pen.closePath();pen.fillStyle='#061310';pen.fill();
  for(let j=1;j<pts.length;j++){
   const [x,y]=pts[j];fxSprite('shard',x,y,1.5+Math.sin(j+phase)*.3,-.45,'voidrail',.9,pen);
  }
  for(let j=0;j<25;j++){const f=(age*.9+j*.618)%1,x=Math.sin(j*11)*75,y=Math.cos(j*7)*30-f*47;fxSprite('spark',x,y,1.2+(1-f)*.6,j,'arc',1-f,pen)}
 }else{
  pen.beginPath();pen.arc(0,0,23+Math.sin(phase*2)*3,0,7);pen.fillStyle='#030909';pen.fill();
  pixelRing(0,0,25,'#e7b978',.9,3,0,pen);
  for(let j=0;j<48;j++){const f=(j*.618-age*.56%1+1)%1,r=25+f*70,angle=j*2.39-phase-f*4;fxSprite('shard',Math.cos(angle)*r,Math.sin(angle)*r,1+f*.6,angle+Math.PI/2,'spit',.35+f*.6,pen)}
 }
 tileLight(0,0,115,rift?'#358e73':'#ae6a31',.38+.09*Math.sin(phase*4),pen);pen.restore()
}
function aRadius(u){return 25+70*u}


// Gate signage, usable deck stations and local environmental emergencies.
function drawShipFeatures(g){
 const deck=decks[layoutIndex],state=deckState(g,layoutIndex);
 ctx.save();ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const [key,target] of Object.entries(deck.links)){
  const idx=+key,q=worldPoint(layoutIndex,gates[idx]),inward=gateInward[idx],x=q.x+inward.x*68,y=q.y+inward.y*68;
  const locked=!shipWorld&&(g.boss?.hp>0||!deckUnlocked(g,target));
  const label=decks[target].name.toUpperCase(),c=locked?'#c37e6d':decks[target].color;
  ctx.fillStyle='#10191add';ctx.fillRect(x-ctx.measureText(label).width/2-9,y-13,ctx.measureText(label).width+18,26);
  ctx.fillStyle=c;ctx.fillText(label,x,y);
  if(locked){
   const req=g.boss?.hp>0?'БОЕВАЯ БЛОКИРОВКА':deckRequirement(target).toUpperCase();
   ctx.font='bold 12px monospace';ctx.fillStyle='#10191aee';ctx.fillRect(x-ctx.measureText(req).width/2-7,y+15,ctx.measureText(req).width+14,19);ctx.fillStyle=c;ctx.fillText(req,x,y+24);ctx.font='bold 15px monospace';
   for(let j=-3;j<=3;j++){const xx=q.x+inward.y*j*10,yy=q.y+inward.x*j*10;rect(xx-5,yy-5,10,10,j%2?'#743e3a':'#bf7769')}
  }
  for(let j=-2;j<=2;j++){
   const xx=q.x+inward.y*j*13,yy=q.y+inward.x*j*13;
   rect(xx-4,yy-4,8,8,c)
  }
  tileLight(q.x,q.y,75,c,.37);
 }
 if(deck.station){
  const q=worldPoint(layoutIndex,deck.station),c=state.used?'#68736a':deck.color;
  ctx.fillStyle='#172025';ctx.fillRect(q.x-32,q.y-26,64,52);
  ctx.strokeStyle=c;ctx.lineWidth=3;ctx.strokeRect(q.x-32,q.y-26,64,52);
  if(q.kind==='med'){rect(q.x-5,q.y-15,10,30,c);rect(q.x-15,q.y-5,30,10,c)}
  else if(q.kind==='power'){rect(q.x-16,q.y-11,32,22,c);rect(q.x-6,q.y-16,12,25,state.used?'#182022':'#e9b969')}
  else{rect(q.x-19,q.y-11,38,22,'#302920');rect(q.x-19,q.y-11,38,5,c);rect(q.x-4,q.y-5,8,10,c)}
  if(!state.used){
   tileLight(q.x,q.y,75,c,.48);
   if(g.stationHold>0){rect(q.x-30,q.y+31,60,5,'#102122');rect(q.x-30,q.y+31,60*Math.min(1,g.stationHold/.75),5,c)}
  }
  if(typeof missionUI!=='undefined'&&g.mission){
   const locked=shipWorld&&!deckUnlocked(g,layoutIndex);
   const icon=state.used?5:locked?4:q.kind==='med'?9:q.kind==='power'?0:10;
   missionUI.mark(q,54,icon,'Останьтесь у станции',!state.used&&!locked&&dist(q,g.p)<50&&g.t>=(g.stationReady||0))
  }else{
  const label=state.used?'ИСПОЛЬЗОВАНО':(shipWorld&&!deckUnlocked(g,layoutIndex))?deckRequirement(layoutIndex):dist(q,g.p)<155?q.label:q.kind==='med'?'МЕДСТАНЦИЯ':q.kind==='power'?'ТЕРМИНАЛ':'ТАЙНИК';
  ctx.fillStyle='#0d1518ee';ctx.fillRect(q.x-ctx.measureText(label).width/2-8,q.y-50,ctx.measureText(label).width+16,22);
  ctx.fillStyle=c;ctx.fillText(label,q.x,q.y-39);
  }
 }
 drawShipHazard(g.shipEvent,g.t);
 ctx.restore()
}
function drawShipHazard(e,t,pen=ctx){
 if(!e)return;
 if(typeof drawClearShipHazard==='function'&&drawClearShipHazard(e,t,pen))return;
 const active=t>=e.arm;
 const color=e.type==='arc'?'#f4c478':e.type==='cryo'?'#92dceb':'#efb08c';
 pen.save();
 pen.globalAlpha=active?.4:.25;
 pen.fillStyle=color;
 pen.beginPath();
 pen.arc(e.x,e.y,e.r+R,0,Math.PI*2);
 pen.fill();
 pen.restore();
 pixelRing(e.x,e.y,e.r+R,color,.94,4,0,pen);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+t*.35,r=active?(i*23+t*36)%e.r:e.r*.72;
  const x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
  fxSprite(e.type==='arc'?'spark':'smoke',x,y,active?3:1.5,a,e.type==='arc'?'danger':e.type==='cryo'?'arc':'smoke',active?.85:.6,pen);
 }
 if(active)tileLight(e.x,e.y,e.r,color,.45,pen);
}
