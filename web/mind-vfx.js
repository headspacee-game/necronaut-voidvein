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
function mindFootprint(pen,row,r,alpha=1,rim=true){
 pen.save();mindCircle(pen,r);pen.globalAlpha*=alpha;
 const pattern=mindMattePattern(pen,row);
 pen.fillStyle=pattern||['#102f2d50','#37261350','#2c173b50'][row];
 if(typeof pen.fillRect==='function')pen.fillRect(-r,-r,r*2,r*2);else{pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.fill()}
 const stain=rim?mindStain(row):null;
 if(stain){pen.imageSmoothingEnabled=false;pen.drawImage(stain,-r,-r,r*2,r*2)}
 pen.restore();
}
function mindPhase(pen,row,phase,size,angle,alpha=1){
 const u=Math.max(0,Math.min(3,phase)),i=Math.floor(u),f=u-i;
 if(i===3||f<.015)mindHazardStamp(pen,row*4+i,0,0,angle,size,alpha);
 else{mindHazardStamp(pen,row*4+i,0,0,angle,size,alpha*(1-f));mindHazardStamp(pen,row*4+i+1,0,0,angle,size,alpha*f)}
}
function mindGravityDebris(pen,x,y,a,alpha){
 // A real small torn-metal region from the generated collapsing vortex cell.
 pen.save();pen.translate(Math.round(x),Math.round(y));pen.rotate(a);pen.globalAlpha*=alpha;pen.imageSmoothingEnabled=false;
 pen.drawImage(mindHazardImage,3*160+62,160+23,27,22,-13,-10,26,20);pen.restore();
}
function mindAnomaly(a,t,pen=ctx,portrait=false){
 if(!a||!mindHazardReady())return false;
 const age=t-a.arm,armed=age>=0,u=clamp(1+age/1.15,0,1),row=a.type==='rift'?0:1,reduce=mindReduced(),low=typeof settings!=='undefined'&&settings.quality==='low';
 if(t>=a.until)return true;
 pen.save();pen.translate(a.x,a.y);
 // The actual gravity influence extends to 185, but only the inner 100
 // damages. Sparse inward debris conveys attraction, never a second rim.
 if(row===1&&armed&&!portrait){pen.save();mindCircle(pen,185);const n=low?5:9;for(let i=0;i<n;i++){const f=reduce?.58:(i*.618-age*.48%1+1)%1,r=111+f*68,angle=i*2.39-(reduce?0:age*.25);mindGravityDebris(pen,Math.cos(angle)*r,Math.sin(angle)*r,angle+Math.PI,.60+.22*(1-f))}pen.restore()}
 // Stable boundary throughout warning and armed phases; no danger is implied
 // beyond the exact gameplay radius, even if a generated fragment extends.
 mindFootprint(pen,row,a.r,armed?.98:.92+.06*u);
 pen.save();mindCircle(pen,a.r);
 const frame=armed?(reduce?2:1.88+.12*Math.cos(age*3.4)):u;
 const angle=row===1&&!reduce?Math.max(0,age)*.48:0;
 mindPhase(pen,row,frame,a.r*2.10,angle,armed?1:.87+.13*u);
 // A subtle coherent light pulse of the same full frame, not another shape.
 if(armed&&!reduce&&!low){const pulse=.05+.035*Math.sin(age*3.3);mindHazardStamp(pen,row*4+2,0,0,angle,a.r*2.10,pulse)}
 pen.restore();pen.restore();return true;
}
function mindMark(q,t,pen=ctx){
 if(!mindHazardReady())return false;
 const f=clamp(1-q.left,0,1),r=q.r,extra=typeof R==='number'?R:15;
 pen.save();pen.translate(q.x,q.y);
 // The low-sanity floor mark physically occupies r=72. Textured
 // contact tolerance reaches r+R=87: show the true danger edge there, not a second rim.
 mindFootprint(pen,2,r+extra,.98);mindFootprint(pen,2,r,.36,false);pen.save();mindCircle(pen,r);
 mindPhase(pen,2,f,r*2.22,0,.91+.09*f);pen.restore();pen.restore();return true;
}
function drawMindGroundFx(g){
 if(!mindHazardReady())return;
 for(const q of g.mindFx??[]){const u=clamp((g.t-q.at)/(q.until-q.at),0,1),fade=1-u;if(fade<=0)continue;
  if(q.type==='markStrike'){ctx.save();ctx.translate(q.x,q.y);mindCircle(ctx,q.r);mindPhase(ctx,2,2+u,q.r*2.18,0,fade*.98);ctx.restore()}
  // Expiry is harmless, so residue collapses away without a full-area rim.
  if(q.type==='riftFade'||q.type==='gravityFade')mindHazardStamp(ctx,q.type==='riftFade'?3:7,q.x,q.y,0,(q.r??100)*(1.55-.65*u),fade*.68);
 }
}
function mindContactStamp(pen,row,phase,x,y,size,alpha){
 if(!mindContactReady()||alpha<=0)return false;
 const p=clamp(phase,0,3),i=Math.floor(p),f=p-i;
 pen.save();pen.imageSmoothingEnabled=false;pen.translate(Math.round(x),Math.round(y));
 const stamp=(n,a)=>{if(a<=0)return;pen.save();pen.globalAlpha*=a;pen.drawImage(mindContactImage,n*128,row*128,128,128,-size/2,-size/2,size,size);pen.restore()};
 stamp(i,alpha*(i===3?1:1-f));if(i<3)stamp(i+1,alpha*f);pen.restore();return true;
}
function drawMindAir(g){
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
