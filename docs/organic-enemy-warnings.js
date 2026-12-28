'use strict';
// Organic telegraphs only: all footprints originate from the existing attack
// geometry. A controlled contrast edge and broad tinted floor keep warnings legible; active sprites
// never modify attack timing, path, damage, targets or cooldown.
const organicWarningTiles=new Map(),organicWarningSnapshots=new WeakMap();
const ORGANIC_WARN={
 grunt:{atlas:'melee',row:0,dark:'#271d19',mid:'#865734',light:'#d7aa72'},fast:{atlas:'melee',row:1,dark:'#2b201a',mid:'#82563e',light:'#d9b78e'},
 carrier:{atlas:'melee',row:2,dark:'#171a1c',mid:'#a87945',light:'#f0d7a4'},brood:{atlas:'melee',row:3,dark:'#20261b',mid:'#536747',light:'#b2c784'},
 'jammer-melee':{atlas:'melee',row:4,dark:'#241b2f',mid:'#73517f',light:'#cba6e3'},
 charger:{row:2,dark:'#211a31',mid:'#626d9a',light:'#dce4ef'},shellback:{row:2,dark:'#271e17',mid:'#8e6239',light:'#d8ad75'},
 spitter:{row:0,dark:'#182419',mid:'#779447',light:'#d1ed91'},leech:{row:0,dark:'#192821',mid:'#52764c',light:'#a1c77f'},
 whisperer:{row:1,dark:'#231c2b',mid:'#74547d',light:'#c8a9d8'},jammer:{row:3,dark:'#1f1b30',mid:'#645386',light:'#c5a5ec'},
 warden:{row:4,dark:'#2a2018',mid:'#87623b',light:'#d8aa6d'},choir:{row:5,dark:'#241b2d',mid:'#795383',light:'#d4addb'}
};
function organicWarningKind(kind){return ORGANIC_WARN[kind]||ORGANIC_WARN.grunt}
function organicWarningReady(){return typeof document!=='undefined'&&typeof ctx.createPattern==='function'}
function organicWarningTile(kind){
 if(organicWarningTiles.has(kind))return organicWarningTiles.get(kind);
 const a=organicWarningKind(kind),tile=document.createElement('canvas');tile.width=tile.height=72;
 const pen=tile.getContext('2d');if(!pen)return null;
 // A deterministic coarse patch texture: shadowed cracks, soil fragments and
 // small luminous cuts. Transparent gaps retain the room's authored art.
 const px=3;let seed=kind.split('').reduce((n,k)=>Math.imul(n^k.charCodeAt(0),16777619)>>>0,2166136261);
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Sparse connected terrain scars, rather than high-frequency pixel noise.
 // Each patch has a shadow, a jagged broad middle and one muted highlight.
 for(let i=0;i<15;i++){
  const x=Math.floor(random()*22)*3,y=Math.floor(random()*22)*3,w=9+Math.floor(random()*3)*3,h=6+Math.floor(random()*2)*3;
  pen.globalAlpha=.60;pen.fillStyle=a.dark;pen.fillRect(x,y,w,h);pen.fillRect(x+3,y-3,w-3,3);pen.fillRect(x-3,y+3,3,h-3);
  pen.globalAlpha=.67;pen.fillStyle=a.mid;pen.fillRect(x+3,y,w-6,3);pen.fillRect(x+3,y+3,6,3);
  if(i%2===0){pen.globalAlpha=.72;pen.fillStyle=a.light;pen.fillRect(x+6,y,3,3);if(i%3===0)pen.fillRect(x+9,y+3,3,3)}
 }
 for(let i=0;i<13;i++){const x=Math.floor(random()*24)*3,y=Math.floor(random()*24)*3;pen.globalAlpha=.36;pen.fillStyle=a.mid;pen.fillRect(x,y,3,3)}
 const pattern=ctx.createPattern(tile,'repeat');if(pattern)organicWarningTiles.set(kind,pattern);return pattern
}
function organicWarningTerrain(kind,x,y,w,h,f,local=false){
 const pattern=organicWarningTile(kind);if(!pattern)return false;
 const a=organicWarningKind(kind);ctx.save();ctx.globalAlpha=local?.20+.08*f:.075+.055*f;ctx.fillStyle=a.dark;ctx.fillRect(x,y,w,h);if(local){ctx.globalAlpha=.09+.07*f;ctx.fillStyle=a.mid;ctx.fillRect(x,y,w,h)}
 ctx.globalAlpha=.76+.20*f;ctx.fillStyle=pattern;ctx.fillRect(x,y,w,h);ctx.restore();return true
}

// Hostile telegraphs have a shared warm edge even for green or violet attacks,
// so they stand apart from player effects. Hue and generated motif retain the
// attack family (acid, charge, melee, arc, psychic, mini-boss). Every wash
// and edge is drawn inside the already committed and LOS-clipped footprint.
function organicDangerPalette(kind){
 if(kind==='spitter'||kind==='leech'||kind==='brood')return ['#688223','#e5f69b'];
 if(kind==='whisperer'||kind==='jammer'||kind==='choir'||kind==='jammer-melee')return ['#8c385d','#ffd5de'];
 if(kind==='charger'||kind==='shellback')return ['#a94e37','#ffddaa'];
 return ['#9b3e31','#ffe1ac'];
}
function organicDangerWash(kind,x,y,w,h,f){
 const [fill]=organicDangerPalette(kind);ctx.save();
 ctx.globalAlpha=.30;ctx.fillStyle='#140a12';ctx.fillRect(x,y,w,h);
 ctx.globalAlpha=.17+.12*clamp(f,0,1);ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
 ctx.restore()
}
function organicDangerBoundary(kind,f){
 if(typeof ctx.stroke!=='function')return;
 const [fill,edge]=organicDangerPalette(kind),u=clamp(f,0,1);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 // All strokes are inside the existing clip (the visible part is half width).
 // Wide dark separator reads across bright floors or other effects; narrow
 // light edge stays crisp at mobile scale. No dashed or moving fake contours.
 ctx.globalAlpha=.94;ctx.strokeStyle='#1b1019';ctx.lineWidth=14;ctx.stroke();
 ctx.globalAlpha=.86;ctx.strokeStyle=fill;ctx.lineWidth=10;ctx.stroke();
 ctx.globalAlpha=.76+.20*u;ctx.strokeStyle=edge;ctx.lineWidth=5.5+1.5*u;ctx.stroke();
 ctx.restore()
}
function organicDangerOrigin(kind,x,y,a,extent,f){
 const u=clamp(f,0,1);
 // Local generated miniature, not a second damage zone. It marks the
 // source/heading of a strike and blooms only as the real cast approaches.
 organicCue(kind,x,y,a,extent,.66+.24*u);
}
function organicLaneShape(reach,r,swept){
 ctx.beginPath();
 if(swept){
  ctx.moveTo(0,-r);ctx.lineTo(reach,-r);ctx.arc(reach,0,r,-Math.PI/2,Math.PI/2);ctx.lineTo(0,r);ctx.arc(0,0,r,Math.PI/2,Math.PI*1.5);ctx.closePath();
 }else ctx.rect(0,-r,reach,r*2)
}
function organicCue(kind,x,y,a,extent,alpha,legacy=false){
 const cfg=organicWarningKind(kind);
 if(kind==='charger'&&!(typeof specialEnemyArtReady==='function'&&specialEnemyArtReady())&&typeof clarityStamp==='function'&&clarityStamp(0,x,y,a,extent,alpha))return;
 if(cfg.atlas==='melee'&&typeof meleeStamp==='function'&&meleeStamp(cfg.row,0,x,y,a,extent,alpha)){ctx.save();ctx.globalCompositeOperation='screen';meleeStamp(cfg.row,0,x,y,a,extent,alpha*.50);ctx.restore();return}
 if(typeof specialEnemyArtReady==='function'&&specialEnemyArtReady()){ctx.save();if(legacy&&(kind==='spitter'||kind==='leech'))ctx.globalCompositeOperation='screen';specialEnemyStamp(cfg.row,0,x,y,a,extent,alpha,legacy);ctx.restore();return}
 // Missing image still leaves a readable textured exact footprint.
 const pal=kind==='spitter'||kind==='leech'||kind==='brood'?'acid':kind==='jammer'||kind==='whisperer'||kind==='choir'||kind==='jammer-melee'?'shard':'danger';
 if(typeof fxSprite==='function')fxSprite('shard',x,y,1.8,a,pal,alpha*.8)
}
function organicWarningSnapshot(anchor,x,y,r,los){
 const deck=typeof game!=='undefined'&&game?.deck,world=typeof shipWorld!=='undefined'&&shipWorld;
 const old=organicWarningSnapshots.get(anchor);if(old&&old.x===x&&old.y===y&&old.r===r&&old.los===los&&old.deck===deck&&old.world===world)return old;
 const q={x,y,r,los,deck,world};organicWarningSnapshots.set(anchor,q);return q
}
function organicCircleWarning(anchor,x,y,r,f,kind,los=2,fake=false){
 if(!organicWarningReady()||r<=0)return false;
 const progress=clamp(f,0,1),reduced=typeof feedbackReducedMotion==='function'&&feedbackReducedMotion();
 ctx.save();
 if(fake){
  if(typeof drawOrdinaryMotionCircle==='function'&&drawOrdinaryMotionCircle(kind,x,y,r,progress,true)){ctx.restore();return true}
  // Decoys never display a bright perimeter or the true filled hazard texture.
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.3,rad=r*(.30+.13*Math.sin(i*3));organicCue(kind,x+Math.cos(a)*rad,y+Math.sin(a)*rad,a,26,.17+.08*progress)}
  ctx.restore();return true
 }
 const q=organicWarningSnapshot(anchor,x,y,r,los);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
 if(typeof specialEnemySight==='function'){const spans=specialEnemySight(q);if(spans){ctx.beginPath();for(const box of spans)ctx.rect(...box);ctx.clip()}}
 if(typeof drawOrdinaryMotionCircle==='function'&&drawOrdinaryMotionCircle(kind,x,y,r,progress,false)){ctx.restore();return true}
 organicDangerWash(kind,x-r,y-r,r*2,r*2,progress);
 organicWarningTerrain(kind,x-r,y-r,r*2,r*2,progress);
 // A textured pressure band, clipped inside the actual radius, uses overlapping
 // native cue fragments. Its irregular artwork replaces the plain circle.
 const edge=r-9,n=Math.max(8,Math.ceil(2*Math.PI*edge/(r>110?24:19))),size=r>110?37:30;
 for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,offset=2+2*Math.sin(i*11.7),d=edge-offset;
  organicCue(kind,x+Math.cos(a)*d,y+Math.sin(a)*d,a+Math.PI/2+.24*Math.sin(i*5),size,.27+.24*progress)
 }
 const innerCount=Math.max(3,Math.floor(n/5));
 for(let i=0;i<innerCount;i++){const a=i*Math.PI*2/innerCount+.4,d=r*(.34+.13*Math.sin(i*7)),w=kind==='jammer'?35:32;organicCue(kind,x+Math.cos(a)*d,y+Math.sin(a)*d,a,w,.28+.36*progress)}
 // Interior branching anticipation makes the exact hazard feel organic; edge remains readable.
 for(let arm=0;arm<5;arm++){const a=arm*Math.PI*2/5+.31,d=r*(.48+.11*Math.sin(arm*3.9));organicCue(kind,x+Math.cos(a)*d,y+Math.sin(a)*d,a,Math.min(49,r*.62),.38+.35*progress)}
 organicDangerOrigin(kind,x,y,0,Math.min(68,r*.84),progress);
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(kind==='warden'||kind==='choir')organicDangerBoundary(kind,progress);ctx.restore();return true
}
// Caller may already clip a capsule or a sector. In local lane coordinates,
// the same ground texture remains visible from the first moment of windup.
function organicWarningLanePattern(reach,r,f,kind){
 const progress=clamp(f,0,1);organicWarningTerrain(kind,0,-r,reach,r*2,progress,true);
 // The generated anticipation sprites overlap into a coherent sweep.
 const spacing=kind==='spitter'?27:24;
 for(let d=8;d<reach+6;d+=spacing){const variant=Math.sin(d*.27),side=variant<0?-1:1;
  organicCue(kind,d,side*(r-8),.16*variant,kind==='spitter'?42:38,.26+.35*progress);
  organicCue(kind,d+8,-side*(r-10),-.20*variant,32,.30+.32*progress);
  organicCue(kind,d+2,0,0,45,.28+.34*progress)
 }
 organicDangerOrigin(kind,Math.max(0,Math.min(reach-5,17)),0,0,Math.min(50,r*1.7),progress);
 if(reach>22)organicDangerOrigin(kind,reach-10,0,0,Math.min(42,r*1.6),progress);
 if(kind==='charger'&&reach>12)organicCue(kind,reach-7,0,0,42,.80+.18*progress)
}
function drawOrganicEnemyLane(reach,r,f,kind,swept=false){
 if(!organicWarningReady()||reach<0||(!swept&&reach===0))return false;
 organicLaneShape(reach,r,swept);
 ctx.clip();if(typeof drawOrdinaryMotionLane==='function'&&drawOrdinaryMotionLane(reach,r,f,kind,swept))return true;organicDangerWash(kind,swept?-r:0,-r,reach+(swept?2*r:0),r*2,f);organicWarningLanePattern(reach,r,f,kind);
 if(swept){
  const progress=clamp(f,0,1);organicWarningTerrain(kind,-r,-r,r,r*2,progress,true);organicWarningTerrain(kind,reach,-r,r,r*2,progress,true);
  for(const [x,base] of [[0,Math.PI],[reach,0]])for(let i=-1;i<=1;i++){const a=base+i*Math.PI/3,rad=Math.max(0,r-7);organicCue(kind,x+Math.cos(a)*rad,Math.sin(a)*rad,a,32,.54+.40*progress)}
 }
 organicLaneShape(reach,r,swept);if(kind==='warden'||kind==='choir')organicDangerBoundary(kind,f);
 return true
}
function drawOrganicMeleeWarning(e,m,q,f){
 if(!organicWarningReady())return false;
 const kind=e.kind==='jammer'?'jammer-melee':e.kind,reach=q.pounce?m.path+e.r+R:q.range;
 ctx.save();meleeShape(e,m,q);ctx.clip();if(typeof ishClipSight==='function')ishClipSight(m,reach+2);
 organicDangerWash(kind,m.x-reach,m.y-reach,reach*2,reach*2,f);
 if(q.pounce){ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.a);organicWarningLanePattern(reach,e.r+R,f,kind);ctx.restore()}
 else{
  organicWarningTerrain(kind,m.x-reach,m.y-reach,reach*2,reach*2,f,true);
  const start=m.a-q.half,total=q.half*2,n=Math.max(5,Math.ceil(total*reach/12));
  for(let i=0;i<=n;i++){const a=start+total*i/n,d=reach-9-(i%3)*2;organicCue(kind,m.x+Math.cos(a)*d,m.y+Math.sin(a)*d,a,31,.42+.36*f)}
  if(q.half<Math.PI)for(const a of [start,start+total])for(const fraction of [.28,.58,.82])organicCue(kind,m.x+Math.cos(a)*reach*fraction,m.y+Math.sin(a)*reach*fraction,a,29,.38+.29*f);
  organicDangerOrigin(kind,m.x+Math.cos(m.a)*reach*.40,m.y+Math.sin(m.a)*reach*.40,m.a,Math.min(50,reach),f)
 }
 meleeShape(e,m,q);ctx.restore();return true
}
function drawOrganicBestiaryWarning(e,g){
 if(!organicWarningReady())return false;
 const f=clamp(1-e.wind/(e.windTotal||1),0,1),kind=e.kind;
 if(kind==='leech')organicCircleWarning(e,e.x,e.y,e.attackRadius+R,f,kind);
 else for(const q of e.mirages??[])organicCircleWarning(q,q.x,q.y,q.r+R,f,kind,2,q.fake);
 return true
}
function drawOrganicJammerWarning(e,g){return organicCircleWarning(e,e.x,e.y,JAMMER.radius,clamp(1-(e.pulseAt-g.t)/JAMMER.wind,0,1),'jammer',R)}
function drawOrganicMiniMark(b,q,t){return organicCircleWarning(q,q.x,q.y,q.r+R,clamp(1-q.left/q.total,0,1),b.kind)}
function drawOrganicMiniLane(b,q,t){
 if(!organicWarningReady())return false;ctx.save();if(typeof ishClipSight==='function')ishClipSight(q,q.r+R,true);ctx.translate(q.x,q.y);ctx.rotate(q.a);drawOrganicEnemyLane(q.length,q.r+R,clamp(1-q.left/q.total,0,1),b.kind);ctx.restore();return true
}
function drawOrganicMiniVolley(b,v,f){
 if(!organicWarningReady())return false;for(let j=0;j<v.count;j++){if(v.gaps&&j%4===2)continue;const a=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count),rad=48+f*12;organicCue(b.kind,b.x+Math.cos(a)*rad,b.y+Math.sin(a)*rad,a,31,.45+.48*f)}return true
}
function drawOrganicShellGuard(e,g){
 if(!organicWarningReady())return false;
 const dir=e.dir||0,r=e.r+R+5,hit=e.guardUntil>g.t,alpha=hit?.95:.53;
 for(let i=-1;i<=1;i++){const a=dir+i*.72;organicCue('shellback',e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,a+Math.PI/2,27,alpha)}
 if(e.state==='recover'){const a=dir+Math.PI;organicCue('charger',e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,a,31,.85)}
 return true
}