'use strict';
// Hand-pixelled combat atlas. No interpolated tracer strokes.
const FX={
 warning:['  +     ','  ##    ','   ##   ','    ##  ','     #@@','    ##  ','   ##   ','  ##    ','  +     '],
 rail:['   ...      ','  .+++..    ','--++++++##. ','--++#####@@#','--++++++##. ','  .+++..    ','   ...      '],
 voidrail:['   ...      ','  .+++..    ','--++++++##. ','--++#####@@#','--++++++##. ','  .+++..    ','   ...      '],
 pellet:[' .++. ','-+##+.','-+#@#+','-+##+.',' .++. '],
 bone:['  ..    ',' .++..  ','-+####. ','-+###@@#',' .++..  ','  ..    '],
 spit:['  .++.  ',' .+##+. ','-+####+.','-+##@@#+','-+####+.',' .+##+. ','  .++.  '],
 blade:['       ..','      .+#','    .+##@','  .+##@# ',' .+##@#  ','-+##+#   ','-++#.    ',' -+.     ',' .       '],
 disc:['   ....   ','  .++++.  ',' .+####+. ',' .##--##+.','.+#-@@-#+.','.+#-@@-#+.','. +#--#+ .',' .+####+. ','  .++++.  ','   ....   '],
 flash:['      .   .  ','    .+  .+   ','  .+##+++.   ','-+##@@@@###. ','-+##@@@@#####','-+##@@@@###. ','  .+##+++.   ','    .+  .+   ','      .   .  '],
 spark:['   +  .  ',' . # +   ','  +#+    ','-##@##+..','  +#+    ',' . # +   ','   +  .  '],
 smoke:['  ....  ',' .++++. ',' .+##++.','.++###+.','.++##++.',' .++++. ','  ....  '],
 flame:['    ..  ','  .+##. ',' .+####.','.++##@@#','.++++###',' .+++++.','  .+++. ','   ..   '],
 shard:['    .   ','   .+   ','  .+#.  ',' .+##.  ','-+##@#  ','-+#@#.  ',' .++.   ','  ..    ']
};
const palettes={
 venom:['#1c473d','#337e69','#69c3ac','#aff4d8','#f3fff1'],
 acid:['#3c3b16','#7c7929','#b7b94d','#e5ed87','#ffffca'],danger:['#49251d','#a34b2e','#e38550','#ffbc82','#fff0bb'],
 rail:['#243a38','#477c83','#83cbd1','#d5ece4','#fffbea'],voidrail:['#203c31','#4e9972','#91e8ab','#d6ffe4','#ffffff'],
 pellet:['#533624','#a36b38','#e7ad63','#f9d898','#fff9d4'],bone:['#583a38','#9b786b','#ddbc9b','#f0ddbc','#fff9df'],
 spit:['#342b20','#79532b','#d17c38','#fbc47a','#fff1b2'],blade:['#243438','#70898a','#aabfb6','#dfe8d8','#ffffe7'],
 disc:['#233e39','#456762','#84b7a8','#c7e6d1','#ffffe4'],flash:['#583722','#b57335','#e4a757','#ffe5a2','#ffffff'],
 spark:['#503e28','#ad7c45','#e3ac6a','#ffe0b0','#fff9db'],smoke:['#222c2a','#37413d','#575746','#8d8261','#c3b38c'],
 flame:['#6a2923','#bf4931','#e8833a','#ffca6c','#fff3bd'],shard:['#352c46','#6f527f','#bc9cd1','#efd0e7','#fff3ef'],
 arc:['#15383e','#35777d','#77cdd6','#c0f3ef','#ffffff']
};
const fxAtlas=new Map();
function fxSprite(key,x,y,size,a=0,pal=key,alpha=1,pen=ctx){
 const id=key+':'+pal;let art=fxAtlas.get(id);
 if(!art){const rows=FX[key],c=document.createElement('canvas');c.width=Math.max(...rows.map(r=>r.length));c.height=rows.length;const p=c.getContext('2d'),colors=palettes[pal]||palettes[key];
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{const v='-.+#@'.indexOf(ch);if(v!==-1){p.fillStyle=colors[v];p.fillRect(i,j,1,1)}}));art=c;fxAtlas.set(id,c)
 }
 pen.save();pen.imageSmoothingEnabled=false;pen.globalAlpha*=alpha;pen.translate(Math.round(x),Math.round(y));pen.rotate(a);
 const w=art.width*size,h=art.height*size;pen.drawImage(art,-w/2,-h/2,w,h);pen.restore()
}
function pixelRing(x,y,r,c,alpha=1,thick=3,phase=0,pen=ctx){
 if(r<2)return;pen.save();pen.globalAlpha*=alpha;pen.fillStyle=c;
 const n=Math.max(12,Math.ceil(2*Math.PI*r/3.2));for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2+phase;
  pen.fillRect(Math.round((x+Math.cos(a)*r)/2)*2,Math.round((y+Math.sin(a)*r)/2)*2,thick,thick)
 }
 pen.restore()
}
// Approved generated pixel-art sprites: each cell is cropped to its alpha bounds.
const rangedWeaponArt=typeof Image==='function'?new Image():null;
if(rangedWeaponArt)rangedWeaponArt.src='ranged-weapon-vfx.png?v=190d145dev127';
const rangedCrops=[[23,35,114,111],[18,27,125,124],[22,67,122,61],[7,56,146,60],[7,70,146,42],[10,71,142,40]];
function rangedStamp(i,x,y,a,w,h,alpha){
 if(!rangedWeaponArt?.complete||!rangedWeaponArt.naturalWidth)return false;
 const [sx,sy,sw,sh]=rangedCrops[i];ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 ctx.drawImage(rangedWeaponArt,sx+(i%3)*160,sy+Math.floor(i/3)*160,sw,sh,-w/2,-h/2,w,h);ctx.restore();return true
}
function drawTidalWave(q,g){
 const c=RANGED_WEAPONS,rad=q.rad,fade=rad>=c.waveRange?Math.max(0,Math.min(1,q.life/c.waveTail)):1;
 if(rad<2||fade<=0)return;const n=Math.max(8,Math.ceil(2*Math.PI*rad/28));
 // Native-scale fragments tile the moving leading edge; no enlarged bitmap ring.
 ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,rad+2,0,Math.PI*2);ctx.arc(q.x,q.y,Math.max(0,rad-24),0,Math.PI*2,true);ctx.clip();
 // Reuse the conservative cached engine-aligned LOS mask once per fixed wave origin. It clips whole crests, not just their center rays.
 const hasMask=typeof ishClipSight==='function';if(hasMask)ishClipSight(q,c.waveRange+2);
 for(let j=0;j<n;j++){const a=j*Math.PI*2/n,x=q.x+Math.cos(a)*(rad-9),y=q.y+Math.sin(a)*(rad-9);
  if(!hasMask&&!clearPath(q,{x:q.x+Math.cos(a)*rad,y:q.y+Math.sin(a)*rad},2))continue;
  if(!(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('organic',3,rad>=c.waveRange?3:1,x,y,a+Math.PI/2,40,fade))&&!rangedStamp(j%3===0?4:3,x,y,a+Math.PI/2,43,j%3===0?16:21,fade))fxSprite('shard',x,y,1.3,a+Math.PI/2,'arc',fade*.85);
 }
 if(rad>=c.waveRange)for(let j=0;j<n;j+=3){const a=j*Math.PI*2/n,x=q.x+Math.cos(a)*(rad-7),y=q.y+Math.sin(a)*(rad-7);if(clearPath(q,{x,y},2))rangedStamp(5,x,y,a+Math.PI/2,25,8,fade*.45)}
 ctx.restore();
}
// Straight native sword silhouettes (separate generated atlas; the tidal atlas
// and its rendering remain untouched). A brief local manifestation precedes
// each actual sweep; no projected disc, crescent, or orbital return trail.
const bladeDistinctionArt=typeof Image==='function'?new Image():null;
if(bladeDistinctionArt)bladeDistinctionArt.src='blade-distinction.png?v=190d147bladearea';
const bladeCrops=[[8,65,139,34],[3,58,153,45],[9,67,143,28]];
function bladeStamp(i,x,y,a,w,alpha){
 if(typeof weaponCinemaStamp==='function'&&weaponCinemaStamp('blades',0,i,x,y,a,w,alpha))return true;
 if(!bladeDistinctionArt?.complete||!bladeDistinctionArt.naturalWidth)return false;
 const [sx,sy,sw,sh]=bladeCrops[i];ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 const h=w*sh/sw;ctx.drawImage(bladeDistinctionArt,sx+i*160,sy,sw,sh,-w/2,-h/2,w,h);ctx.restore();return true
}
function drawRangedBlades(g){
 const f=g.bladeFlight;if(!f)return;
 const c=RANGED_WEAPONS,q=f.active,age=g.t-f.at,beatAge=age-f.beat*c.bladeBeat;
 if(!q||!q.valid)return;
 ctx.save();if(typeof ishClipSight==='function')ishClipSight(f,c.bladeLane+c.bladeReach+4);
 const width=c.bladeHalf*2;
 // Other blades remain briefly manifested at their local starting positions,
 // with much lower intensity; only the one crossing the lane actually strikes.
 for(let i=0;i<f.blades.length;i++){
  if(i===f.beat%f.blades.length)continue;
  const a=f.blades[i].a,lane=f.blades[i].lane;if(!lane?.valid)continue;
  const p=bladeSpace(f,a,lane.start),alpha=.47+.12*Math.sin(age*5+i*2);
  bladeStamp(f.evo?1:0,p.x,p.y,a,width,alpha);
 }
 const p=bladeSpace(f,q.a,q.offset);
 let alpha=q.phase==='windup'?Math.min(1,.25+beatAge/c.bladeWindup*.75):q.phase==='fade'?Math.max(0,1-(beatAge-c.bladeWindup-c.bladeStrike)/(c.bladeBeat-c.bladeWindup-c.bladeStrike)):1;
 if(q.phase==='strike'||q.phase==='fade'){
  const tail=bladeSpace(f,q.a,Math.max(q.start,q.offset-14));
  bladeStamp(2,tail.x,tail.y,q.a,width+12,alpha*.95);
 }
 if(!bladeStamp(f.evo?1:0,p.x,p.y,q.a,width,alpha))fxSprite('bone',p.x,p.y,3,q.a,'bone',alpha);
 else if(q.phase==='strike'){ctx.save();ctx.globalCompositeOperation='screen';bladeStamp(f.evo?1:0,p.x,p.y,q.a,width,.45);ctx.restore()}
 ctx.restore();
}
function drawPulseRings(g){
 for(const r of g.rings){
  if(r.tidal){drawTidalWave(r,g);continue}
  if(r.power)continue; // Instant committed contacts are rendered in the air layer, not a delayed expanding wave.
  const f=1-r.life/.45,rad=(r.r||115)*f;
  pixelRing(r.x,r.y,rad,'#529488',1-f,6);
  pixelRing(r.x,r.y,rad-5,'#b5e7d7',1-f,3);
  for(let i=0;i<12;i++){let a=i*Math.PI/6+f*.3;fxSprite('spark',r.x+Math.cos(a)*rad,r.y+Math.sin(a)*rad,1.2,a,'arc',1-f)}
 }
}
function electric(x,y,tx,ty,phase,alpha){
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),n=Math.max(2,Math.ceil(len/14)),angle=Math.atan2(dy,dx);
 const pts=[];for(let i=0;i<=n;i++){let f=i/n,off=(i===0||i===n)?0:Math.sin(i*19+phase)*9;pts.push([x+dx*f-Math.sin(angle)*off,y+dy*f+Math.cos(angle)*off])}
 ctx.save();ctx.globalAlpha*=alpha;
 for(let j=1;j<pts.length;j++){
  const [a,b]=pts[j-1],[c,d]=pts[j],m=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/2.5));
  for(let i=0;i<=m;i++){const xx=Math.round((a+(c-a)*i/m)/2)*2,yy=Math.round((b+(d-b)*i/m)/2)*2;rect(xx-3,yy-3,7,7,'#21575c');rect(xx-1,yy-1,3,3,'#a7ede6')}
 }ctx.restore()
}

function drawElectricalArc(a,t){
 if(typeof drawGeneratedElectricalArc==='function'&&drawGeneratedElectricalArc(a,t))return;
 const x=a.x,y=a.y+(a.sourceOffset??-24),tx=a.tx,ty=a.ty+(a.hitOffset??-10);
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),nx=len>0?-dy/len:0,ny=len>0?dx/len:1;
 const remaining=clamp(a.life/(a.duration??.42),0,1),life=Math.min(1,remaining/.68),phase=Math.floor(t*23),seed=x*.081+y*.037+tx*.057+ty*.023;
 if(life<=0)return;
 const n=clamp(Math.ceil(len/24),2,18),points=[];
 for(let i=0;i<=n;i++){
  const p=i/n,offset=i===0||i===n?0:Math.sin(seed+i*13.7+phase*2.07)*Math.min(14,len*.15);
  points.push([x+dx*p+nx*offset,y+dy*p+ny*offset]);
 }
 ctx.save();
 // Outer discharge and thin core share an integer-grid centerline.
 for(let i=1;i<=n;i++)arcPixels(points[i-1],points[i],7,life*.55,'#397476');
 for(let i=1;i<=n;i++)arcPixels(points[i-1],points[i],life>.67?4:2,life,'#b8fcf0');
 if(len>36&&life>.24){
  for(const [index,side] of [[Math.max(1,Math.floor(n*.32)),-1],[Math.max(1,Math.floor(n*.66)),1]]){
   const [px,py]=points[index];
   const fork=11+10*Math.abs(Math.sin(seed+phase+index));
   const b=[px+dx/len*12+nx*fork*side,py+dy/len*12+ny*fork*side];
   const end=[b[0]+dx/len*10-nx*4*side,b[1]+dy/len*10-ny*4*side];
   arcPixels([px,py],b,2,life*.65,'#71d9ce');arcPixels(b,end,2,life*.38,'#71d9ce');
  }
 }
 if(life>.18){
  const u=1-life;
  for(let i=0;i<5;i++){
   const angle=seed+i*2.4,r=4+u*(16+i*3);
   ctx.globalAlpha=life*.8;rect(tx+Math.cos(angle)*r,ty+Math.sin(angle)*r,2,2,i%2?'#83ddd5':'#e3fff7');
  }
 }
 ctx.restore();
}
function arcPixels(a,b,width,alpha,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
 ctx.globalAlpha=alpha;
 for(let i=0;i<=steps;i++){
  const x=Math.round((a[0]+dx*i/steps)/2)*2,y=Math.round((a[1]+dy*i/steps)/2)*2;
  rect(x-width/2,y-width/2,width,width,color);
 }
}

function drawExtras(g){
 drawRangedBlades(g);
 for(const d of g.discs){if(typeof drawNewDisc==='function'&&drawNewDisc(d,g))continue;fxSprite('disc',d.x,d.y-17,3,g.t*14);fxSprite('disc',d.x,d.y-17,1.3,-g.t*12,'voidrail')}
 for(const a of g.arcs)drawElectricalArc(a,g.t);
 for(const r of g.rings)if(r.power&&r.hits)for(const h of r.hits)drawElectricalArc({x:r.x,y:r.y,tx:h.x,ty:h.y,sourceOffset:-24,hitOffset:h.hitOffset,duration:.45,life:r.life},g.t);
 for(const f of g.effects){
  if(f.k==='lash'||f.k==='abyss'){drawOrganicLash(f,g.t);continue}
  if(f.k==='flame'){
   if(typeof drawNewFlame==='function'&&drawNewFlame(f,g))continue;
   const life=(f.until-g.t)/.23,age=1-life;
   for(let i=0;i<30;i++){
    const j=(i*.618+age*.9)%1,angle=f.a+Math.sin(i*53)*.36*j,r=20+(f.range-20)*j,x=f.x+Math.cos(angle)*r,y=f.y-20+Math.sin(angle)*r;
    if(clearPath(f,{x,y:y+20},2))fxSprite('flame',x,y,1.3+j*2.1,angle+Math.sin(i)*.6,f.evo?'voidrail':'flame',Math.min(1,life*3)*(.9-j*.3))
   }
  }
 }
}
function projectiles(){
 const g=game;
 for(const b of g.hostileShots){if(b.ishBoss&&typeof drawIshVaalProjectile==='function'&&drawIshVaalProjectile(b,g.t))continue;let a=Math.atan2(b.vy,b.vx);if(!b.ishBoss&&typeof drawGeneratedHostileShot==='function'&&drawGeneratedHostileShot(b,a,g.t))continue;const pal=b.kind==='acid'?'acid':b.kind==='void'?'shard':'spit';fxSprite('spit',b.x,b.y-13,3,a,pal);fxSprite('smoke',b.x-Math.cos(a)*12,b.y-13-Math.sin(a)*12,1.6,a,pal,.55)}
 if(typeof drawIshVaalShotImpacts==='function')drawIshVaalShotImpacts(g,g.t);
 if(typeof miniMotionDrawShotContacts==='function')miniMotionDrawShotContacts(g);
 if(typeof dangerTells!=='undefined'&&dangerTells.priority(g)){ctx.save();ctx.globalAlpha*=.58;drawExtras(g);ctx.restore()}else drawExtras(g);
 for(const b of g.shots){
  if(typeof drawNewBullet==='function'&&drawNewBullet(b,g))continue;
  const a=Math.atan2(b.vy,b.vx),key=b.pellet?(b.pierce?'bone':'pellet'):(b.pierce?'voidrail':'rail');
  fxSprite(key,b.x,b.y-30,b.pellet?1.65:2.3,a);
  if(!b.pellet){fxSprite(key,b.x-Math.cos(a)*15,b.y-30-Math.sin(a)*15,1.55,a,key,.3)}
 }
 for(const f of g.flashes){
  if(typeof drawNewMuzzle==='function'&&drawNewMuzzle(f,g))continue;
  const u=(g.t-f.at)/f.life,shot=f.kind==='shotgun',pal=f.evo?'voidrail':'flash';
  if(u<.65)fxSprite('flash',f.x,f.y,(shot?4.5:3)*(1-u*.65),f.a,pal,1-u);
  fxSprite('smoke',f.x+Math.cos(f.a)*22*u,f.y+Math.sin(f.a)*22*u,1+u*4,f.a,'smoke',u*(1-u)*1.2);
 }
 const contactAccents=new Set();
 for(const f of g.impacts){
  const u=(g.t-f.at)/f.life;
  if(typeof weaponCinemaContact==='function'){const key=f.kind+':'+Math.round(f.x/8)+':'+Math.round(f.y/8)+':'+Math.floor(f.at/.055);if(contactAccents.has(key))continue;if(weaponCinemaContact(f,u,g)){contactAccents.add(key);continue}}
  if(typeof projectileFrames==='function'&&projectileFrames()&&['rifle','shotgun','disc','flame'].includes(f.kind)){
   const key=f.kind+':'+Math.round(f.x/8)+':'+Math.round(f.y/8)+':'+Math.floor(f.at/.055);
   if(!contactAccents.has(key)){contactAccents.add(key);drawNewContact(f,u,g)}continue;
  }
  const pal=f.kind==='coil'?'arc':(f.kind==='abyss'||f.kind==='lash')?'shard':f.kind==='flame'?'flame':'spark';
  if(u<.8)fxSprite('spark',f.x,f.y,(f.kind==='shotgun'?3:2)*(1+u*.5),f.angle,pal,1-u);
  for(let i=0;i<4;i++){const a=f.angle+(i-1.5)*.55,rad=u*(12+i*4);rect(f.x+Math.cos(a)*rad,f.y+Math.sin(a)*rad,2,2,f.color)}
  if(['rifle','shotgun','disc','blades','pulse','flame'].includes(f.kind)){
   const key=f.kind+':'+Math.round(f.x/8)+':'+Math.round(f.y/8)+':'+Math.floor(f.at/.055);
   if(!contactAccents.has(key)){contactAccents.add(key);if(typeof drawCombatHitAccent==='function')drawCombatHitAccent(f,u);else drawHitAccent(f,u)}
  }
 }
 if(typeof drawNewBurn==='function')for(const e of g.enemies)drawNewBurn(e,g);
 for(const e of g.enemies)if(e.stunUntil>g.t){const t=g.t;for(let i=0;i<3;i++){let a=t*11+i*2.1;fxSprite('spark',e.x+Math.cos(a)*14,e.y-25+Math.sin(a)*7,1.4,a,'arc',.85)}}
 for(const a of g.particles){ctx.globalAlpha=Math.min(1,a.life*3);rect(a.x,a.y,3,3,a.color)}ctx.globalAlpha=1;
}

// Filled, textured collision footprints: the entire marked area is unsafe.
// The original damage path remains authoritative. Draw a stable, high-contrast
// footprint; only the internal motif grows brighter as the committed attack nears.
function drawWarningLane(reach,radius,f,charge){
 const pal=charge?'danger':'acid',edge=charge?'#efba80':'#d8e899',base=charge?'#70412c':'#56632e';
 ctx.beginPath();ctx.rect(0,-radius,reach,radius*2);ctx.clip();
 ctx.globalAlpha=.53+f*.14;ctx.fillStyle=base;ctx.fillRect(0,-radius,reach,radius*2);
 // A dark backing under the light edge keeps it separate from metal seams.
 ctx.globalAlpha=.95;ctx.fillStyle='#111719';
 ctx.fillRect(0,-radius,reach,7);ctx.fillRect(0,radius-7,reach,7);
 ctx.fillRect(0,-radius,6,radius*2);ctx.fillRect(reach-6,-radius,6,radius*2);
 ctx.globalAlpha=.93;ctx.fillStyle=edge;
 ctx.fillRect(0,-radius+2,reach,3);ctx.fillRect(0,radius-5,reach,3);
 ctx.fillRect(2,-radius,2,radius*2);ctx.fillRect(reach-4,-radius,2,radius*2);
 // Broken pixel lugs along both edges identify a hazard even over decals.
 ctx.globalAlpha=.73+f*.19;
 for(let d=15;d<reach-6;d+=30){
  const inner=charge?7:4;
  ctx.fillRect(d,-radius+5,charge?11:6,inner);
  ctx.fillRect(d,radius-5-inner,charge?11:6,inner);
 }
 // Charge is a dark-backed forward chevron; acid is a rounded broken droplet.
 // Both stay fully within the already clipped footprint, not new hit zones.
 for(let d=20;d<reach-6;d+=charge?48:53){
  const alpha=.73+f*.24;
  if(charge){
   fxSprite('warning',d,0,3.8,0,'danger',alpha);
   fxSprite('shard',d-11,0,1.3,1.4,'danger',.6);
  }else{
   fxSprite('spit',d,0,1.7+f*.28,0,pal,alpha);
   ctx.globalAlpha=.7;ctx.fillStyle=edge;
   ctx.fillRect(d-12,-2,3,3);ctx.fillRect(d-18,3,2,2);
  }
 }
}
// A brief contact fracture and a few larger, dark-backed debris pixels
// read at the game's normal zoom, without changing the existing hit event.
function drawHitAccent(f,u){
 if(u<0||u>=1)return;
 const shot=f.kind==='shotgun',a=f.angle||0,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;
 const fade=(1-u)*.86,spread=6+u*(shot?28:21);
 ctx.save();ctx.globalAlpha=fade;
 for(const side of [-1,1]){
  const X=f.x+dx*spread+nx*side*(11+u*7),Y=f.y+dy*spread+ny*side*(11+u*7);
  // One dark rim + one colored shard, with no screen flash or new light source.
  rect(X-3,Y-3,8,7,'#1c2021');
  rect(X-2,Y-2,6,4,f.color);
  if(u<.55)rect(X+1,Y-2,2,2,'#e5e3c9');
 }
 if(u<.48){
  const d=4+u*8;
  rect(f.x+dx*d-2,f.y+dy*d-2,5,5,'#182321');
  rect(f.x+dx*d-1,f.y+dy*d-1,3,3,f.color);
 }
 ctx.restore();
}

function drawEnemyWarning(e,g){
 const f=clamp(1-e.wind/(e.windTotal|| (e.special==='charger'?.75:.68)),0,1),charge=e.special==='charger'||e.kind==='shellback';

 for(const {a,dx,dy,start,length,r} of enemyAttackPaths(e,g)){
  if(length<start||(length===start&&typeof drawOrganicEnemyLane!=='function'))continue;
  const reach=length-start,radius=r+R;
  ctx.save();ctx.translate(e.x+dx*start,e.y+dy*start);ctx.rotate(a);
  if(!(typeof drawOrganicEnemyLane==='function'&&drawOrganicEnemyLane(reach,radius,f,e.kind==='shellback'?'shellback':charge?'charger':'spitter',true))) {if(reach>0)drawWarningLane(reach,radius,f,charge);}
  ctx.restore()
 }
}
// The true attack is solid and bright; the decoy is translucent and lacks a boundary.
function drawBestiaryWarning(e,g){
 if(typeof drawOrganicBestiaryWarning==='function'&&drawOrganicBestiaryWarning(e,g))return;
 const f=clamp(1-e.wind/(e.windTotal||1),0,1),leech=e.kind==='leech';
 const marks=leech?[{x:e.x,y:e.y,r:e.attackRadius,fake:false}]:e.mirages??[];
 for(const q of marks){
  const r=q.r+R,pal=leech?'venom':'shard',color=leech?'#9aead0':'#d7a6ef';
  if(q.fake){
   for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9+f*.5;
    fxSprite('smoke',q.x+Math.cos(a)*r*.72,q.y+Math.sin(a)*r*.72,3,a,'shard',.38);
   }
   fxSprite('shard',q.x,q.y,3,0,'shard',.4);
   continue;
  }
  ctx.save();ctx.globalAlpha=.28+f*.19;ctx.fillStyle=leech?'#287c66':'#77519c';
  ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.fill();ctx.restore();
  pixelRing(q.x,q.y,r-2,'#18252a',.95,6);
  pixelRing(q.x,q.y,r-2,color,.95,3);
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   fxSprite('shard',q.x+Math.cos(a)*r*.79,q.y+Math.sin(a)*r*.79,2,a+Math.PI/2,pal,.65+f*.35);
  }
  fxSprite('spark',q.x,q.y,2.7+f*2,0,pal,.9);
 }
}
function drawShellGuard(e,g){
 if(e.stunUntil>g.t)return;
 if(typeof drawOrganicShellGuard==='function'&&drawOrganicShellGuard(e,g))return;
 const r=e.r+R+5,dir=e.dir||0,hit=e.guardUntil>g.t;
 ctx.save();ctx.globalAlpha=hit?1:.72;
 for(let i=0;i<=26;i++){
  const a=dir-1.22+i*2.44/26,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
  rect(x-2,y-2,5,5,'#1f2c33');rect(x-1,y-1,3,3,hit?'#e2fbff':'#89aebd')
 }
 if(e.state==='recover'){
  const x=e.x-Math.cos(dir)*r,y=e.y-Math.sin(dir)*r;
  fxSprite('spark',x,y,2.5,dir,'danger',.95);
  for(let i=-2;i<=2;i++){const a=dir+Math.PI+i*.23;fxSprite('shard',e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,1.4,a,'danger',.9)}
 }
 ctx.restore();
}
function enemyChargeBody(e,t){
 const wind=e.state==='windup',charge=e.state==='charge',recent=t-(e.attackAt??-10)<.23;
 if(e.elder||!e.special||(!wind&&!charge&&!recent))return;
 if(e.kind==='leech'||e.kind==='whisperer'){
  if(typeof drawOrdinaryAreaBody==='function'&&drawOrdinaryAreaBody(e,t))return;
  if(wind){
   const f=clamp(1-e.wind/(e.windTotal||1),0,1),leech=e.kind==='leech',pal=leech?'venom':'shard',y=e.y-(leech?19:34);
   fxSprite('spark',e.x,y,2.4+f*2,0,pal,1);
   tileLight(e.x,y,40+f*15,leech?'#80d9bb':'#c48bea',.4+f*.25);
  }
  return;
 }
 const a=e.attackDir||0,dx=Math.cos(a),dy=Math.sin(a);
 const x=e.x+dx*(e.special==='charger'?14:18),y=e.y+dy*14-15;
 if(typeof drawGeneratedEnemyBody==='function'&&drawGeneratedEnemyBody(e,t,x,y,a))return;
 if(wind){
  const f=clamp(1-e.wind/(e.windTotal||.7),0,1);
  const palette=e.special==='charger'?'danger':'acid';
  fxSprite('spark',e.x,e.y-(e.special==='charger'?52:40),2.5+f*.6,0,palette,1);
  if(e.special==='spitter')fxSprite('spit',x,y,2.4+f*1.7,a,'acid',1);
  else for(let k=0;k<3;k++)fxSprite('spark',x-dy*(k-1)*15,y+dx*(k-1)*15,1.7+f*1.9,a+Math.sin(k)*.4,palette,.85+f*.15);
  tileLight(x,y,45+f*19,e.special==='charger'?'#ce8150':'#c7cf63',.35+f*.38)
 }else if(charge){
  for(let k=0;k<4;k++)fxSprite('smoke',e.x-dx*(24+k*12),e.y-dy*(24+k*12)+7,2.4+k*.3,a,'smoke',.64-k*.12)
 }else{
  const f=1-(t-e.attackAt)/.23;fxSprite('flash',x,y,2.1,a,e.special==='spitter'?'acid':'danger',f)
 }
}
function drawBossCast(b,t){
 if(b.elder&&typeof drawIshVaalCast==='function'&&drawIshVaalCast(b,t))return;
 if(typeof miniMotionCast==='function'&&miniMotionCast(b,t))return;
 for(const q of b.marks??[]){if(!b.elder&&typeof drawOrganicMiniMark==='function'&&drawOrganicMiniMark(b,q,t))continue;drawVoidMark({...q,r:q.r+R},t,true)}
 for(const q of b.lanes??[]){
  if(!b.elder&&typeof drawOrganicMiniLane==='function'&&drawOrganicMiniLane(b,q,t))continue;
  const f=clamp(1-q.left/q.total,0,1),r=q.r+R;
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
  ctx.fillStyle='#7b4b9e';ctx.globalAlpha=.36+f*.24;ctx.fillRect(0,-r,q.length,r*2);
  ctx.globalAlpha=.95;ctx.fillStyle='#d9aeef';ctx.fillRect(0,-r,q.length,3);ctx.fillRect(0,r-3,q.length,3);ctx.fillRect(q.length-3,-r,3,r*2);
  for(let d=20;d<q.length;d+=45)fxSprite('warning',d,0,3.5,0,'shard',.7+f*.3);
  ctx.restore()
 }
 for(const q of b.beamFx??[]){
  if(!b.elder&&typeof drawClearMiniBeam==='function'&&drawClearMiniBeam(q,t))continue;
  const u=clamp(1-(t-q.at)/.23,0,1);
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.globalAlpha=u*.52;
  ctx.fillStyle='#c084e3';ctx.fillRect(0,-q.r*u,q.length,2*q.r*u);ctx.restore();
  electric(q.x,q.y,q.x+q.dx*q.length,q.y+q.dy*q.length,Math.floor(t*32),u)
 }
 if(b.volley){
  const v=b.volley,f=clamp(1-v.left/v.total,0,1);
  const organic=!b.elder&&typeof drawOrganicMiniVolley==='function'&&drawOrganicMiniVolley(b,v,f);
  if(organic)return;
  pixelRing(b.x,b.y,65+18*f,'#dcb9f2',.65+f*.3,4);
  for(let j=0;j<v.count;j++){
   if(v.gaps&&j%4===2)continue;
   const a=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count);
   fxSprite('spit',b.x+Math.cos(a)*(65+18*f),b.y+Math.sin(a)*(65+18*f),2,a,'shard',.85)
  }
 }
}
function bossBodyFx(b,t){
 const y=b.y-(b.elder?33:25),recover=b.recoverUntil>t,cast=b.marks?.length||b.lanes?.length||b.volley;
 if(recover){fxSprite('spark',b.x,y,3.8,0,'venom',.93);tileLight(b.x,y,91,'#86dabb',.40)}
 else if(cast){if(!(b.elder&&typeof drawIshVaalBody==='function'&&drawIshVaalBody(b,t))&&!(typeof miniMotionBody==='function'&&miniMotionBody(b,t)))fxSprite('spark',b.x,y,3.5,t,'shard',.9);tileLight(b.x,y,92,b.elder?'#89b88b':'#b67adb',.35)}
 if(b.mini){
  const w=92,by=b.y-85;
  rect(b.x-w/2-2,by-2,w+4,10,'#0b0e12');rect(b.x-w/2,by,w,6,'#37263c');
  rect(b.x-w/2,by,w*b.hp/b.max,6,recover?'#9ce5cf':'#d0a4e4');
 }
}
function drawVoidMark(q,t,elder,pen=ctx){
 const total=q.total??(elder?.95:1),f=clamp(1-q.left/total,0,1),r=q.r,pal=elder?'spit':'shard',color=elder?'#e9a369':'#c5addc';
 pen.save();pen.translate(q.x,q.y);
 pen.fillStyle=elder?'#9a482b75':'#744a9175';pen.beginPath();pen.arc(0,0,r,0,7);pen.fill();
 // Solid pixel rim, then broken chitin texture. Exact attack radius.
 pixelRing(0,0,r-2,'#211b23',.95,6,0,pen);pixelRing(0,0,r-2,color,.9,3,0,pen);
 const count=Math.ceil(r*.58);
 for(let i=0;i<count;i++){
  const a=i/count*Math.PI*2,s=1.2+Math.sin(i*47)*.38;
  fxSprite('shard',Math.cos(a)*r,Math.sin(a)*r,s,a+Math.PI/2,pal,.68+f*.32,pen)
 }
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7+.3*Math.sin(i*23),len=r*(.36+f*.62);
  for(let j=1;j<=7;j++){
   const u=j/7,off=Math.sin(j*2+i*12)*9*u,x=Math.cos(a)*len*u-Math.sin(a)*off,y=Math.sin(a)*len*u+Math.cos(a)*off;
   fxSprite('shard',x,y,1.1+f*.7,a+.3,pal,.6+f*.4,pen)
  }
 }
 fxSprite('spark',0,0,2+f*3.6,t*1.5,pal,.45+f*.55,pen);
 if(f>.67)tileLight(0,0,r, color, .32*(f-.67)/.33,pen);
 pen.restore()
}
// The damage is instantaneous. Show full contact immediately, then recoil into the root;
// no cosmetic projectile delay or changes to the hit event.
function drawOrganicLash(f,t){
 if(typeof drawGeneratedOrganicLash==='function'&&drawGeneratedOrganicLash(f,t))return;
 const duration=f.duration??(f.k==='lash'?.70:.68),u=clamp((t-(f.at??f.until-duration))/duration,0,1);
 if(u>=1)return;
 const mutant=f.k==='lash',y=f.y-(mutant?22:30),ty=f.ty+(f.hitOffset??-10);
 const dx=f.tx-f.x,dy=ty-y,len=Math.hypot(dx,dy),nx=len>0?-dy/len:0,ny=len>0?dx/len:1;
 const recoil=clamp((u-.36)/.64,0,1),reach=1-recoil*recoil;
 const bend=(dx>=0?1:-1)*Math.min(mutant?26:19,len*.21),nodes=[];
 const thickness=(mutant?11:8)*(1-.55*recoil);
 for(let i=0;i<=12;i++){
  const s=i/12,p=s*reach;
  const flex=Math.sin(Math.PI*s)*(Math.sin(s*5.4-u*6)*bend+recoil*bend*.65);
  nodes.push({x:f.x+dx*p+nx*flex,y:y+dy*p+ny*flex,
   width:Math.max(1,thickness*(1-s*.91)*(1+.12*Math.sin(i*3.1)))});
 }
 ctx.save();ctx.globalAlpha=(1-recoil*.91)*.98;
 // Draw connected flesh on the same rough pixel grid as the ship sprites.
 // No smooth ribbons: dark irregular outline, fractured sections and tiny wet highlights.
 for(const [i,side] of [[3,-1],[7,1]]){
  const q=nodes[i],next=nodes[i+2],fan=(mutant?15:11)*(1-recoil);
  fleshPixels([{...q,width:Math.max(3,q.width*.47)},
   {x:next.x+nx*fan*side,y:next.y+ny*fan*side,width:2.9},
   {x:next.x+dx*.045+nx*fan*side*.85,y:next.y+dy*.045+ny*fan*side*.85,width:.7}],mutant);
 }
 fleshPixels(nodes,mutant);
 ctx.restore();
}
function fleshPixels(nodes,mutant){
 const px=3,cells=new Map(),pal=mutant?
  ['#201820','#3b242d','#59363e','#874d58','#b77a77']:
  ['#1a1924','#30283a','#544659','#81677f','#ae929f'];
 let travel=0;
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||.01,r=Math.max(a.width,b.width)+px;
  const minX=Math.floor((Math.min(a.x,b.x)-r)/px),maxX=Math.ceil((Math.max(a.x,b.x)+r)/px),
        minY=Math.floor((Math.min(a.y,b.y)-r)/px),maxY=Math.ceil((Math.max(a.y,b.y)+r)/px);
  for(let ix=minX;ix<=maxX;ix++)for(let iy=minY;iy<=maxY;iy++){
   const x=ix*px+px*.5,y=iy*px+px*.5,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(len*len),0,1);
   const ex=x-a.x-dx*t,ey=y-a.y-dy*t,d=Math.hypot(ex,ey),signed=(-dy*ex+dx*ey)/len;
   const along=travel+len*t,noise=(Math.sin(ix*17.23+iy*9.41)*.5+.5),
    w=Math.max(1.7,(a.width+(b.width-a.width)*t)*(1+.12*Math.sin(along*.33))+(noise-.5)*px*.8);
   if(d>w+px*.55)continue;
   const k=ix+':'+iy,ratio=d/w,existing=cells.get(k);
   if(existing&&existing.ratio<=ratio)continue;
   const rib=Math.sin(along*.35+.6*Math.sin(along*.09)),edge=ratio>.84;
   let shade=edge?0:ratio>.63?1:signed<-.12*w?3:2;
   if(!edge&&rib>.72&&ratio<.63)shade=Math.max(1,shade-1);
   if(!edge&&noise>.77&&signed<-.08*w&&ratio<.65)shade=4;
   if(!edge&&noise<.17)shade=Math.max(1,shade-1);
   cells.set(k,{ix,iy,ratio,shade});
  }
  travel+=len;
 }
 // Draw exact opaque 3x3 flesh cells. Contact tip stays a small distinct pixel.
 for(const {ix,iy,shade} of cells.values())rect(ix*px,iy*px,px,px,pal[shade]);
 const tip=nodes[nodes.length-1];
 rect(Math.round(tip.x/px)*px-1,Math.round(tip.y/px)*px-1,2,2,pal[3]);
}

function mutantEmergence(g){
 const f=(g.t-(g.changedAt??-10))/1.05;if(f<0||f>1)return;
 const p=g.p;pixelRing(p.x,p.y,25+65*f,'#d090d5',(1-f)*.8,3);
 for(let i=0;i<18;i++){const a=i*2.39+f*3,d=12+f*52;fxSprite('shard',p.x+Math.cos(a)*d,p.y+Math.sin(a)*d-16,1.5+f,a,'shard',1-f)}
 tileLight(p.x,p.y-18,100,'#b968a3',(1-f)*.65)
}
