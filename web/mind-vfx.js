'use strict';
// Art only: state and contact resolution remain in mindStep/updateAnomaly.
const mindEntityImage=typeof Image==='function'?new Image():null,mindHazardImage=typeof Image==='function'?new Image():null,mindContactImage=typeof Image==='function'?new Image():null;
const mindEntityBoxes=[[15,19,113,108],[12,16,115,112],[8,18,120,110],[16,18,112,109],[10,14,117,114],[16,9,111,118],[8,11,120,117],[15,13,113,115]];
function mindRefreshArt(){if(typeof refreshGuideSprites==='function')refreshGuideSprites()}
if(mindEntityImage){mindEntityImage.onload=mindRefreshArt;mindEntityImage.src='mind-entities.png?v=190d158dev130final'}
if(mindHazardImage){mindHazardImage.onload=mindRefreshArt;mindHazardImage.src='mind-hazards-v2.png?v=dev138mindvfx'}
if(mindContactImage)mindContactImage.src='mind-contact-v2.png?v=dev138mindvfx';
function mindContactReady(){return !!(mindContactImage?.complete&&mindContactImage.naturalWidth===512&&mindContactImage.naturalHeight===256)};
function mindEntityReady(){return !!(mindEntityImage?.complete&&mindEntityImage.naturalWidth===512&&mindEntityImage.naturalHeight===256)}
function mindHazardReady(){return !!(mindHazardImage?.complete&&mindHazardImage.naturalWidth===640&&mindHazardImage.naturalHeight===480)}
const mindBornAt=new WeakMap();let mindMotion;
function mindReduced(){if(typeof feedbackReducedMotion==='function')return feedbackReducedMotion();if(!mindMotion&&typeof matchMedia==='function')mindMotion=matchMedia('(prefers-reduced-motion: reduce)');return !!mindMotion?.matches}
function mindBirth(g,q){if(q)mindBornAt.set(q,g.t)}
function mindRecord(g,type,q){
 if(!q)return;const life=type==='markStrike'?.34:type==='riftFade'||type==='gravityFade'?.38:type==='hunterHit'?.32:.44;
 const list=g.mindFx??=[];while(list.length>=24)list.shift();list.push({type,x:q.x,y:q.y,r:q.r,at:g.t,until:g.t+life});
}
function mindExpire(g){if(g.mindFx)g.mindFx=g.mindFx.filter(q=>q.until>g.t)}
function mindEntityStamp(pen,i,x,y,size,alpha=1){
 if(!mindEntityReady())return false;const [l,t,r,b]=mindEntityBoxes[i],w=r-l,h=b-t,s=size/128;
 pen.save();pen.globalAlpha*=Math.max(0,Math.min(1,alpha));pen.imageSmoothingEnabled=false;
 // Same 128px local anchor for every pose, never recenter by alpha silhouette.
 if('filter' in pen)pen.filter=i<4?'brightness(1.40) saturate(.85)':'brightness(1.82) saturate(1.05)';
 pen.drawImage(mindEntityImage,i%4*128+l,Math.floor(i/4)*128+t,w,h,Math.round(x)+(l-64)*s,Math.round(y)+(t-70)*s,w*s,h*s);pen.restore();return true;
}
function mindGhostArt(pen,x,y,t,hunter,lifeAge=10,portrait=false){
 if(!mindEntityReady())return false;const row=hunter?4:0,size=hunter?110:82,reduce=mindReduced();
 const active=lifeAge>.30,phase=reduce||portrait?1:1+Math.floor(t*4.2)%2;
 // The entity can contact immediately during emergence, so never become invisible.
 if(!active)return mindEntityStamp(pen,row,x,y,size,.82+.18*lifeAge/.30);
 return mindEntityStamp(pen,row+phase,x,y,size,hunter?.99:.91);
}
// Each phase is a whole, independently generated 160×160 effect, drawn with
// one fixed cell pivot and uniform scaling. No repeated perimeter fragments.
function mindHazardStamp(pen,i,x,y,angle,size,alpha=1){
 if(!mindHazardReady()||alpha<=0)return false;
 pen.save();pen.globalAlpha*=Math.max(0,Math.min(1,alpha));pen.imageSmoothingEnabled=false;pen.translate(Math.round(x),Math.round(y));pen.rotate(angle);
 pen.drawImage(mindHazardImage,i%4*160,Math.floor(i/4)*160,160,160,-size/2,-size/2,size,size);pen.restore();return true;
}
function mindCircle(pen,r){pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.clip()}
const mindMatteTiles=new Map();
function mindMatteTile(row){
 if(mindMatteTiles.has(row))return mindMatteTiles.get(row);
 if(typeof document==='undefined'||!mindHazardReady())return null;
 const c=document.createElement('canvas');c.width=c.height=32;const p=c.getContext('2d',{willReadFrequently:true});if(!p?.getImageData)return null;
 // A subtle mottled dark floor texture sampled from the actual generated art,
 // not a plain warning ring. Its clipped extent is the real hit boundary.
 p.imageSmoothingEnabled=false;p.drawImage(mindHazardImage,320,row*160,160,160,0,0,32,32);
 const im=p.getImageData(0,0,32,32),d=im.data,palette=[[16,47,45],[55,38,19],[44,23,59]][row];
 for(let i=0;i<d.length;i+=4){const l=((d[i]*.21+d[i+1]*.72+d[i+2]*.07)*d[i+3]/255)/255,v=Math.round(12*l);d[i]=palette[0]+v;d[i+1]=palette[1]+v;d[i+2]=palette[2]+v;d[i+3]=78+Math.round(l*40)}
 p.putImageData(im,0,0);mindMatteTiles.set(row,c);return c;
}
const mindMattePatterns=new WeakMap();
function mindMattePattern(pen,row){
 const tile=mindMatteTile(row);if(!tile||typeof pen.createPattern!=='function')return null;
 let patterns=mindMattePatterns.get(pen);if(!patterns){patterns=[];mindMattePatterns.set(pen,patterns)}
 return patterns[row]||(patterns[row]=pen.createPattern(tile,'repeat'));
}
const mindStains=new Map();
function mindStain(row){
 if(mindStains.has(row))return mindStains.get(row);
 if(typeof document==='undefined'||!mindHazardReady())return null;
 const n=96,c=document.createElement('canvas');c.width=c.height=n;const p=c.getContext('2d',{willReadFrequently:true});if(!p?.getImageData)return null;
 // Sample the actual generated energy/cracks at native pixel scale. A broad,
 // ragged inward stain expresses the danger footprint, not an outlined circle.
 p.imageSmoothingEnabled=false;p.drawImage(mindHazardImage,320,row*160,160,160,0,0,n,n);
 const im=p.getImageData(0,0,n,n),d=im.data,palette=[[56,151,134],[168,117,49],[143,83,177]][row];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,dist=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2));
  if(dist>=1){d[i+3]=0;continue}
  const signal=((d[i]*.21+d[i+1]*.72+d[i+2]*.07)*d[i+3]/255)/255;
  const grain=((Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>24)/255;const bx=Math.floor(x/3),by=Math.floor(y/3),coarse=((Math.imul(bx+17,73856093)^Math.imul(by+31,19349663))>>>24)/255;
  const angle=Math.atan2(y+.5-n/2,x+.5-n/2),rough=.055*Math.sin(angle*17)+.038*Math.sin(angle*31+row*2)+.025*Math.cos(angle*43);const rag=.75+rough+coarse*.06+signal*.04,edge=Math.max(0,Math.min(1,(dist-rag)/.12));
  const shoulder=Math.max(0,1-Math.abs(dist-.90-rough*.45)/.09),mix=.42+.39*edge+.19*coarse;
  d[i]=Math.round(palette[0]*mix);d[i+1]=Math.round(palette[1]*mix);d[i+2]=Math.round(palette[2]*mix);
  d[i+3]=Math.round(47+20*grain+coarse*30+signal*24+edge*(40+coarse*35)+shoulder*32);
 }
 p.putImageData(im,0,0);mindStains.set(row,c);return c;
}
function mindFootprint(pen,row,r,alpha=1,rim=true,surface=false){
 pen.save();mindCircle(pen,r);const base=pen.globalAlpha;pen.globalAlpha=base*alpha;
 const pattern=mindMattePattern(pen,row);
 // Same approved exact hit footprint; in the live ship this is floor shade
 // and colored light rather than a semi-opaque decal hiding the deck seams.
 if(surface){pen.globalCompositeOperation='multiply';pen.globalAlpha=base*alpha*.86}
 pen.fillStyle=pattern||['#102f2d50','#37261350','#2c173b50'][row];
 if(typeof pen.fillRect==='function')pen.fillRect(-r,-r,r*2,r*2);else{pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.fill()}
 const stain=rim?mindStain(row):null;
 if(stain){
  pen.imageSmoothingEnabled=false;
  if(surface){pen.globalCompositeOperation='screen';pen.globalAlpha=base*alpha*.72}
  pen.drawImage(stain,-r,-r,r*2,r*2);
 }
 pen.restore();
}
// Split each existing generated sprite into physical occlusion, translucent
// material, and emitted light. The cached raster masks retain its original
// authored branching silhouette. No readback of live canvases and no new lines.
const mindSurfaceFrames=new Map();
function mindSurfaceFrame(i){
 if(mindSurfaceFrames.has(i))return mindSurfaceFrames.get(i);
 if(typeof document==='undefined'||!mindHazardReady())return null;
 const n=160,source=document.createElement('canvas');source.width=source.height=n;
 const p=source.getContext('2d',{willReadFrequently:true});if(!p?.getImageData)return null;
 p.imageSmoothingEnabled=false;p.drawImage(mindHazardImage,i%4*n,Math.floor(i/4)*n,n,n,0,0,n,n);
 const im=p.getImageData(0,0,n,n),d=im.data,layers=[];
 for(let pass=0;pass<3;pass++){
  const c=document.createElement('canvas');c.width=c.height=n;const pen=c.getContext('2d',{willReadFrequently:true});if(!pen?.createImageData||!pen.putImageData)return null;
  const out=pen.createImageData(n,n),a=out.data;
  for(let k=0;k<d.length;k+=4){
   const red=d[k],green=d[k+1],blue=d[k+2],opacity=d[k+3],lum=(.21*red+.72*green+.07*blue)/255,peak=Math.max(red,green,blue)/255;
   const row=Math.floor(i/4),px=k/4%n,py=Math.floor(k/4/n),radius=Math.hypot(px+.5-n/2,py+.5-n/2)/(n/2),well=row===1?Math.max(0,1-radius*1.35):1;
   if(opacity===0)continue;
   if(pass===0){a[k]=14;a[k+1]=16;a[k+2]=20;a[k+3]=opacity*(.85-.44*peak)*(row===1?.44+.56*well:1)}
   else if(pass===1){
    // Translucent physical lips of the crack/vortex take their color from the
    // real underlying deck (its seam, scratches, lighting remain visible).
    a[k]=red*.82+40*.18;a[k+1]=green*.82+43*.18;a[k+2]=blue*.82+45*.18;a[k+3]=opacity*(row===1?.26+.18*well+.15*lum:.40+.15*lum);
   }else{
    const light=Math.max(0,Math.min(1,(peak-.27)/.64))*Math.max(0,Math.min(1,(lum-.10)/.60));
    a[k]=red*.94;a[k+1]=green*.94;a[k+2]=blue*.94;a[k+3]=opacity*light*.93;
   }
  }
  pen.putImageData(out,0,0);layers.push(c);
 }
 mindSurfaceFrames.set(i,layers);return layers;
}
function mindSurfaceStamp(pen,i,x,y,size,angle,alpha=1,groundAngle=angle){
 const layers=mindSurfaceFrame(i);
 if(!layers)return mindHazardStamp(pen,i,x,y,angle,size,alpha);
 if(alpha<=0)return false;
 const modes=['multiply','source-over','screen'];
 for(let j=0;j<3;j++){
  pen.save();pen.globalCompositeOperation=modes[j];pen.globalAlpha*=alpha;
  pen.imageSmoothingEnabled=false;pen.translate(Math.round(x),Math.round(y));pen.rotate(j===2?angle:groundAngle);
  pen.drawImage(layers[j],-size/2,-size/2,size,size);pen.restore();
 }
 return true;
}
function mindSurfacePhase(pen,row,phase,size,angle,alpha=1,groundAngle=angle){
 const u=Math.max(0,Math.min(3,phase)),i=Math.floor(u),f=u-i;
 if(i===3||f<.015)mindSurfaceStamp(pen,row*4+i,0,0,size,angle,alpha,groundAngle);
 else{mindSurfaceStamp(pen,row*4+i,0,0,size,angle,alpha*(1-f),groundAngle);mindSurfaceStamp(pen,row*4+i+1,0,0,size,angle,alpha*f,groundAngle)}
}
function mindPhase(pen,row,phase,size,angle,alpha=1){
 const u=Math.max(0,Math.min(3,phase)),i=Math.floor(u),f=u-i;
 if(i===3||f<.015)mindHazardStamp(pen,row*4+i,0,0,angle,size,alpha);
 else{mindHazardStamp(pen,row*4+i,0,0,angle,size,alpha*(1-f));mindHazardStamp(pen,row*4+i+1,0,0,angle,size,alpha*f)}
}
const mindDeckPixels=new WeakMap(),mindGravityWarpCache=new WeakMap();
// A shallow local distortion of the exact native generated floor tiles. Cache
// two angular phases per actual anomaly; soften at the edge so the world grid
// and shared hallway materials do not jump at the radius.
function mindGravityWarp(a,phase=0){
 if(typeof shipWorld==='undefined'||!shipWorld||typeof shipMaterialTile!=='function'||typeof shipArtTileIndex!=='function'||typeof document==='undefined')return null;
 const id=shipWorld.zone(a.x,a.y);if(id<0||id>3)return null;
 // Across a blended deck transition the direct light/occlusion passes already
 // use the actual blended background, so never overwrite it with one deck.
 for(const d of [0,Math.PI/2,Math.PI,Math.PI*1.5])if(shipWorld.zone(a.x+Math.cos(d)*a.r,a.y+Math.sin(d)*a.r)!==id)return null;
 const tile=shipMaterialTile(id);if(!tile)return null;
 let material=mindDeckPixels.get(tile);if(!material){const p=tile.getContext('2d',{willReadFrequently:true});if(!p?.getImageData)return null;material=p.getImageData(0,0,tile.width,tile.height).data;mindDeckPixels.set(tile,material)}
 let entry=mindGravityWarpCache.get(a);if(!entry||entry.x!==a.x||entry.y!==a.y||entry.r!==a.r||entry.tile!==tile){entry={x:a.x,y:a.y,r:a.r,tile,frames:[]};mindGravityWarpCache.set(a,entry)}
 if(entry.frames[phase])return entry.frames[phase];
 const n=96,c=document.createElement('canvas');c.width=c.height=n;const pen=c.getContext('2d',{willReadFrequently:true});if(!pen?.createImageData||!pen.putImageData)return null;
 const im=pen.createImageData(n,n),d=im.data;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x+.5-n/2)/(n/2),dy=(y+.5-n/2)/(n/2),r=Math.hypot(dx,dy);if(r>=.97)continue;
  const fall=1-r,angle=Math.atan2(dy,dx)+(phase?1.15:.72)*fall*fall,rad=r*a.r*(.82+.18*r);
  const wx=a.x+Math.cos(angle)*rad,wy=a.y+Math.sin(angle)*rad,gx=Math.floor(wx/72),gy=Math.floor(wy/72),index=shipArtTileIndex(gx,gy);
  const sx=index%3*24+Math.min(23,Math.floor((wx-gx*72)/3)),sy=Math.floor(index/3)*24+Math.min(23,Math.floor((wy-gy*72)/3)),i=(sy*tile.width+sx)*4,k=(y*n+x)*4;
  d[k]=material[i];d[k+1]=material[i+1];d[k+2]=material[i+2];d[k+3]=Math.round(150*Math.min(1,fall/.22)*(.55+.45*fall));
 }
 pen.putImageData(im,0,0);entry.frames[phase]=c;return c;
}
function mindDrawGravityWarp(pen,a,age,armed){
 const f=armed?(.5+.5*Math.sin(age*2.35)):0,one=mindGravityWarp(a,0),two=armed?mindGravityWarp(a,1):null;if(!one)return;
 pen.save();mindCircle(pen,a.r);pen.imageSmoothingEnabled=false;
 const alpha=armed?.94:.60;pen.globalAlpha*=alpha*(1-f);pen.drawImage(one,-a.r,-a.r,2*a.r,2*a.r);pen.restore();
 if(two&&f>.015){pen.save();mindCircle(pen,a.r);pen.globalAlpha*=alpha*f;pen.imageSmoothingEnabled=false;pen.drawImage(two,-a.r,-a.r,2*a.r,2*a.r);pen.restore()}
}
function mindGravityDebris(pen,x,y,a,alpha,worldX,worldY){
 // Gravity draws fragments of the same generated deck material at the
 // sampled world tile, not another beige sticker across every room.
 let tile=null,sx=0,sy=0;
 if(typeof shipWorld!=='undefined'&&shipWorld&&typeof shipMaterialTile==='function'&&typeof shipArtTileIndex==='function'){
  const id=shipWorld.zone(worldX,worldY),gx=Math.floor(worldX/72),gy=Math.floor(worldY/72);
  if(id>=0&&id<4){tile=shipMaterialTile(id);const i=shipArtTileIndex(gx,gy);sx=i%3*24+Math.min(16,Math.floor((worldX-gx*72)/3));sy=Math.floor(i/3)*24+Math.min(18,Math.floor((worldY-gy*72)/3))}
 }
 pen.save();pen.translate(Math.round(x),Math.round(y));pen.rotate(a);pen.globalAlpha*=alpha;pen.imageSmoothingEnabled=false;
 if(tile){
  // A low contact shadow and the real chipped floor texture; the polygon
  // is only a mask on existing generated art, never a visible outline.
  pen.save();pen.translate(1,2);pen.fillStyle='#100c0aaa';pen.fillRect(-6,-3,13,7);pen.restore();
  pen.beginPath();pen.moveTo(-8,-3);pen.lineTo(-3,-6);pen.lineTo(7,-3);pen.lineTo(8,3);pen.lineTo(0,6);pen.lineTo(-7,2);pen.closePath();pen.clip();
  pen.drawImage(tile,sx,sy,8,6,-8,-6,16,12);
 }else pen.drawImage(mindHazardImage,3*160+62,160+23,27,22,-13,-10,26,20);
 pen.restore();
}
function mindAnomaly(a,t,pen=ctx,portrait=false){
 if(!a||!mindHazardReady())return false;
 const age=t-a.arm,armed=age>=0,u=clamp(1+age/1.15,0,1),row=a.type==='rift'?0:1,reduce=mindReduced(),low=typeof settings!=='undefined'&&settings.quality==='low';
 if(t>=a.until)return true;
 pen.save();pen.translate(a.x,a.y);
 if(row===1&&!portrait)mindDrawGravityWarp(pen,a,age,armed);
 // The actual gravity influence extends to 185, but only the inner 100
 // damages. Sparse inward debris conveys attraction, never a second rim.
 if(row===1&&armed&&!portrait){pen.save();mindCircle(pen,185);const n=low?5:9;for(let i=0;i<n;i++){const f=reduce?.58:(i*.618-age*.48%1+1)%1,r=111+f*68,angle=i*2.39-(reduce?0:age*.25);const x=Math.cos(angle)*r,y=Math.sin(angle)*r;mindGravityDebris(pen,x,y,angle+Math.PI,.60+.22*(1-f),a.x+x,a.y+y)}pen.restore()}
 // Stable boundary throughout warning and armed phases; no danger is implied
 // beyond the exact gameplay radius, even if a generated fragment extends.
 mindFootprint(pen,row,a.r,armed?.98:.92+.06*u,true,!portrait);
 pen.save();mindCircle(pen,a.r);
 const frame=armed?(reduce?2:1.88+.12*Math.cos(age*3.4)):u;
 const angle=row===1&&!reduce?Math.max(0,age)*.48:0;
 if(portrait)mindPhase(pen,row,frame,a.r*2.10,angle,armed?1:.87+.13*u);
 else mindSurfacePhase(pen,row,frame,a.r*2.10,angle,armed?1:.87+.13*u,row===1?angle*.20:angle);
 // A subtle coherent light pulse of the same full frame, not another shape.
 if(armed&&!reduce&&!low){const pulse=.05+.035*Math.sin(age*3.3);if(portrait)mindHazardStamp(pen,row*4+2,0,0,angle,a.r*2.10,pulse);else{const parts=mindSurfaceFrame(row*4+2);if(parts){pen.save();pen.globalCompositeOperation='screen';pen.globalAlpha*=pulse;pen.rotate(angle);pen.drawImage(parts[2],-a.r*1.05,-a.r*1.05,a.r*2.10,a.r*2.10);pen.restore()}}}
 pen.restore();pen.restore();return true;
}
function mindMark(q,t,pen=ctx,surface=pen===ctx){
 if(!mindHazardReady())return false;
 const f=clamp(1-q.left,0,1),r=q.r,extra=typeof R==='number'?R:15;
 pen.save();pen.translate(q.x,q.y);
 // The low-sanity floor mark physically occupies r=72. Textured
 // contact tolerance reaches r+R=87: show the true danger edge there, not a second rim.
 mindFootprint(pen,2,r+extra,.98,true,surface);mindFootprint(pen,2,r,.36,false,surface);pen.save();mindCircle(pen,r);
 if(surface)mindSurfacePhase(pen,2,f,r*2.22,0,.91+.09*f);else mindPhase(pen,2,f,r*2.22,0,.91+.09*f);pen.restore();pen.restore();return true;
}
function drawMindSurfaceMarks(g){
 for(const q of g.visions)if(!mindMark(q,g.t))drawVoidMark(q,g.t,false);
 drawMindGroundFx(g);
}
function drawMindGroundFx(g){
 if(!mindHazardReady())return;
 for(const q of g.mindFx??[]){const u=clamp((g.t-q.at)/(q.until-q.at),0,1),fade=1-u;if(fade<=0)continue;
  if(q.type==='markStrike'){ctx.save();ctx.translate(q.x,q.y);mindCircle(ctx,q.r);mindSurfacePhase(ctx,2,2+u,q.r*2.18,0,fade*.98);ctx.restore()}
  // Expiry is harmless, so residue collapses away without a full-area rim.
  if(q.type==='riftFade'||q.type==='gravityFade')mindSurfaceStamp(ctx,q.type==='riftFade'?3:7,q.x,q.y,(q.r??100)*(1.55-.65*u),0,fade*.68);
 }
}
function mindContactStamp(pen,row,phase,x,y,size,alpha){
 if(!mindContactReady()||alpha<=0)return false;
 const p=clamp(phase,0,3),i=Math.floor(p),f=p-i;
 pen.save();pen.imageSmoothingEnabled=false;pen.translate(Math.round(x),Math.round(y));
 const stamp=(n,a)=>{if(a<=0)return;pen.save();pen.globalAlpha*=a;pen.drawImage(mindContactImage,n*128,row*128,128,128,-size/2,-size/2,size,size);pen.restore()};
 stamp(i,alpha*(i===3?1:1-f));if(i<3)stamp(i+1,alpha*f);pen.restore();return true;
}
function mindAirEmission(g){
 const a=g.anomaly;if(!a||g.t<a.arm||g.t>=a.until||!mindHazardReady()||mindReduced())return;
 const age=g.t-a.arm,low=typeof settings!=='undefined'&&settings.quality==='low',n=low?3:5,row=a.type==='rift'?0:1;
 ctx.save();ctx.translate(a.x,a.y);mindCircle(ctx,a.r);ctx.imageSmoothingEnabled=false;
 for(let j=0;j<n;j++){
  const u=(j*.618+age*.63)%1,f=1-u,angle=j*2.39+age*.44;
  const x=row===0?(j/(Math.max(1,n-1))-.5)*a.r*1.35:Math.cos(angle)*(a.r*.28+f*a.r*.40),y=row===0?-x*.62-4-u*11:Math.sin(angle)*(a.r*.28+f*a.r*.40)-u*9;
  ctx.save();ctx.globalAlpha*=f*.46;ctx.translate(x,y);ctx.rotate(angle);
  // Sparse airborne luminous fragments are cropped from the existing art,
  // not a second damage zone or a dotted perimeter.
  ctx.drawImage(mindHazardImage,row===0?2*160+31:2*160+70,row===0?104:160+32,20,20,-4,-4,8,8);ctx.restore();
 }
 ctx.restore();
}
function drawMindAir(g){
 mindAirEmission(g);
 if(!mindEntityReady())return;
 // Body silhouettes, their anchors, and actual pursuit remain untouched.
 for(const q of g.ghosts){mindGhostArt(ctx,q.x,q.y,g.t,false,g.t-(mindBornAt.get(q)??g.t-1))}
 if(g.hunter)mindGhostArt(ctx,g.hunter.x,g.hunter.y,g.t,true,g.t-(mindBornAt.get(g.hunter)??g.t-1));
 for(const q of g.mindFx??[]){const u=clamp((g.t-q.at)/(q.until-q.at),0,1),fade=1-u;if(fade<=0)continue;
  const phantom=q.type==='phantomHit'||q.type==='phantomFade',hunter=q.type==='hunterHit'||q.type==='hunterFade';if(!phantom&&!hunter)continue;
  const hit=q.type.endsWith('Hit'),row=hunter?1:0;
  // Only an actual damage event shows the sharp bright contact frame. A dash,
  // timeout or recovered sanity uses the non-striking dissolve frames only.
  const phase=hit?1+2*u:2+u,size=(hunter?95:82)*(1+.12*u),alpha=fade*(hit?.98:.64);
  if(mindContactStamp(ctx,row,phase,q.x,q.y-10,size,alpha))continue;
  mindEntityStamp(ctx,hunter?7:3,q.x,q.y,(hunter?(hit?61:110):82)*(1+.1*u),fade*(hit?.72:.52));
 }
}
