'use strict';
// Art-only mini-boss animation: source casts and projectiles belong to combat.
const miniMotionAtlas=typeof Image==='function'?new Image():null;
if(miniMotionAtlas)miniMotionAtlas.src='mini-motion-atlas.png?v=020d3minimotion';
function miniMotionReady(){return !!(miniMotionAtlas?.complete&&miniMotionAtlas.naturalWidth===640&&miniMotionAtlas.naturalHeight===640)}
const miniMotionPatterns=new WeakMap(),miniMotionTiles=new Map();
function miniMotionTile(row){
 if(miniMotionTiles.has(row))return miniMotionTiles.get(row);
 if(typeof document==='undefined'||!miniMotionReady())return null;
 const n=32,c=document.createElement('canvas');c.width=c.height=n;const p=c.getContext('2d',{willReadFrequently:true});if(!p?.getImageData)return null;
 p.imageSmoothingEnabled=false;p.drawImage(miniMotionAtlas,320,row*160,160,160,0,0,n,n);
 const im=p.getImageData(0,0,n,n),d=im.data,palette=row===1?[85,50,112]:[126,71,35];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,l=(d[i]*.21+d[i+1]*.72+d[i+2]*.07)*d[i+3]/65025,grain=((Math.imul(x+11,73856093)^Math.imul(y+27,19349663))>>>24)/255,m=.66+.25*l+.11*grain;d[i]=palette[0]*m;d[i+1]=palette[1]*m;d[i+2]=palette[2]*m;d[i+3]=126+Math.round(43*l+25*grain)}
 p.putImageData(im,0,0);miniMotionTiles.set(row,c);return c;
}
function miniMotionFloor(row,x,y,w,h,alpha){
 const tile=miniMotionTile(row);let pat=null;
 if(tile&&typeof ctx.createPattern==='function'){let set=miniMotionPatterns.get(ctx);if(!set){set=[];miniMotionPatterns.set(ctx,set)}pat=set[row]||(set[row]=ctx.createPattern(tile,'repeat'))}
 ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=pat||(row===1?'#593c7880':'#754e3280');ctx.fillRect(x,y,w,h);ctx.restore()
}
function miniMotionStamp(row,col,x,y,a,size,alpha){
 if(!miniMotionReady()||alpha<=0)return false;
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;
 // A full cell has a common anchor and square scaling. Nothing is stretched.
 ctx.drawImage(miniMotionAtlas,col*160,row*160,160,160,-size/2,-size/2,size,size);ctx.restore();return true
}
function miniMotionPhase(row,phase,x,y,a,size,alpha){
 const f=clamp(phase,0,3),i=Math.floor(f),u=f-i;
 miniMotionStamp(row,i,x,y,a,size,alpha*(i===3?1:1-u));
 if(u>.015&&i<3)miniMotionStamp(row,i+1,x,y,a,size,alpha*u);
}
function miniMotionReduced(){return typeof feedbackReducedMotion==='function'&&feedbackReducedMotion()}
function miniMotionMarkRow(kind){return kind==='choir'?1:0}
function miniMotionMark(q,b,t){
 const r=q.r+R,f=clamp(1-q.left/q.total,0,1),row=miniMotionMarkRow(b.kind);
 ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.clip();if(typeof ishClipSight==='function')ishClipSight(q,r);
 miniMotionFloor(row,q.x-r,q.y-r,2*r,2*r,.94);
 // First phase still leaves the entire true area colored. The actual generated
 // fracture branches spread and the pressure increases during the real windup.
 miniMotionPhase(row,f,q.x,q.y,0,r*(1.9+.20*f),.88+.12*f);ctx.restore()
}
function miniMotionAreaImpact(q,g){
 if(!miniMotionReady()||!['warden','choir'].includes(q.kind))return false;
 const age=g.t-q.at;if(age<0||age>=q.life)return true;
 const row=miniMotionMarkRow(q.kind),u=clamp(age/q.life,0,1),f=1-u,contact=age<.20;
 ctx.save();if(typeof specialEnemyClip==='function')specialEnemyClip(q);else{ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.clip()}
 // Live strike frame is present at the exact hit instant, before it collapses.
 miniMotionPhase(row,2+clamp((age-.08)/.53,0,1),q.x,q.y,0,q.r*(2.14-.21*u),contact?1-.40*age/.2:f*.77);ctx.restore();return true
}
function miniMotionBeam(q,t,impact=false){
 const r=q.r+R,age=impact?t-q.at:0,f=impact?clamp(age/.23,0,1):clamp(1-q.left/q.total,0,1),reduce=miniMotionReduced();
 if(impact&&f>=1)return;
 ctx.save();if(typeof ishClipSight==='function')ishClipSight(q,r,true);ctx.translate(q.x,q.y);ctx.rotate(q.a);
 ctx.beginPath();ctx.rect(0,-r,q.length,r*2);ctx.clip();
 if(!impact)miniMotionFloor(0,0,-r,q.length,2*r,.90);
 // Uniform native-size, interlocking fracture stream modules. The instantaneous
 // hit is shown simultaneously along the full committed lane; a flowing phase
 // travels down it afterwards without lying about a delayed damage front.
 const size=Math.max(68,r*2.35),spacing=size*.50,shift=reduce?0:(impact?f*.8: f*.5)*spacing;
 for(let d=-spacing+shift;d<q.length+spacing;d+=spacing){
  const u=clamp(d/Math.max(1,q.length),0,1);
  if(impact){const phase=2+clamp(f*1.35,0,1);miniMotionPhase(2,phase,d,0,0,size,(1-f)*(.93+.07*Math.cos(f*9-u*5)))}
  else {const strength=.54+.35*f+.10*Math.cos(f*7-u*5);miniMotionStamp(2,1,d,0,0,size,strength)}
 }
 ctx.restore();
 // Source materialization and terminal shards are local accents, not hitboxes.
 if(!impact)miniMotionStamp(2,0,q.x,q.y-24,q.a,42+22*f,.64+.30*f);
}
function miniMotionCast(b,t){
 if(!miniMotionReady()||!b.mini||b.elder||b.secretBoss||!['warden','choir'].includes(b.kind))return false;
 for(const q of b.marks??[])miniMotionMark(q,b,t);
 for(const q of b.lanes??[])miniMotionBeam(q,t);
 for(const q of b.beamFx??[])miniMotionBeam(q,t,true);
 return true
}
function miniMotionVolley(b,t){
 if(!miniMotionReady()||b.kind!=='choir'||!b.mini||b.elder||b.secretBoss||!b.volley)return false;
 const v=b.volley,f=clamp(1-v.left/v.total,0,1),rad=26+40*f;
 // Build every actual shot angle, visible above the caste body at charge time.
 for(let j=0;j<v.count;j++){if(v.gaps&&j%4===2)continue;
  const a=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count);
  miniMotionStamp(3,0,b.x+Math.cos(a)*rad,b.y+Math.sin(a)*rad-19,a,20+14*f,.61+.37*f)
 }
 return true
}
function miniMotionBody(b,t){
 if(!miniMotionReady()||!b.mini||b.elder||b.secretBoss)return false;
 if(b.kind==='choir'&&b.volley)return true; // actual fan rendered above body
 if(!(b.marks?.length||b.lanes?.length))return false;
 const q=b.marks?.[0]??b.lanes?.[0],f=clamp(1-q.left/q.total,0,1);
 miniMotionStamp(b.kind==='warden'?2:3,0,b.x,b.y-26,b.dir??0,40+14*f,.65+.34*f);return true
}
function miniMotionChoirShot(b,a,t){
 if(!miniMotionReady()||b.kind!=='void'||b.ishBoss||b.secretBoss)return false;
 const f=miniMotionReduced()?1:1+(.5+.5*Math.sin(t*25+b.vx*.008));
 miniMotionPhase(3,f,b.x,b.y-13,a,43,.98);return true
}
function miniMotionShotContact(g,b,hit){
 if(b.kind!=='void'||b.ishBoss||b.secretBoss||(typeof labOverlap==='function'&&labOverlap(b.x,b.y,30)))return;
 const list=g.miniMotionShotFx??=[];while(list.length>=32)list.shift();
 list.push({x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),at:g.t,hit:!!hit});
}
function miniMotionExcludeLab(g){if(g.miniMotionShotFx?.length&&typeof labOverlap==='function')g.miniMotionShotFx=g.miniMotionShotFx.filter(q=>!labOverlap(q.x,q.y,30))}
function miniMotionTick(g){if(g.miniMotionShotFx?.length)g.miniMotionShotFx=g.miniMotionShotFx.filter(q=>g.t-q.at<.33)}
function miniMotionDrawShotContacts(g){
 if(!miniMotionReady())return;for(const q of g.miniMotionShotFx??[]){const f=clamp((g.t-q.at)/.33,0,1);if(f>=1)continue;miniMotionStamp(3,3,q.x,q.y-13,q.a,38+20*f,(1-f)*(q.hit?.98:.52))}
}
