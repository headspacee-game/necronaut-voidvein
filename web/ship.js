'use strict';
// Phaser owns the camera, time, animation tracks and depth-sorted scene.
// The existing combat simulation uses world units, independently of screen DPI.
// A single registration rectangle for the entire atlas row keeps the torso
// in the same place as limbs extend and retract, preserving the drawn footfall.
function basicEnemyRegistration(frames){
 const x=Math.min(...frames.map(f=>f.x)),y=Math.min(...frames.map(f=>f.y));
 const w=Math.max(...frames.map(f=>f.x+f.w))-x,h=Math.max(...frames.map(f=>f.y+f.h))-y;
 const scale=60/Math.max(w,h);
 return {x,y,w,h,dw:Math.round(w*scale),dh:Math.round(h*scale)};
}
function basicEnemyFacing(cos,flipped){
 return cos<-.18?true:cos>.18?false:flipped;
}
// Ish-Vaal's approved side-view atlas faces right, and elderStep intentionally
// does not maintain a movement direction. Face the target visually instead;
// during a committed cast retain its actual aim, independent of player motion.
function elderBodyFlip(b,p,t,previous=false){
 const lane=b.lanes?.[0],mark=b.marks?.[0],volley=b.volley;
 if(!lane&&!mark&&!volley&&b.recoverUntil>t)return previous;
 const a=lane?.a??volley?.a??Math.atan2((mark??p).y-b.y,(mark??p).x-b.x);
 // No front/back frames exist. Keep the last side near the vertical axis
 // rather than flipping every frame or rotating the whole creature.
 return basicEnemyFacing(Math.cos(a),previous)
}
function basicEnemyMoving(state,o,t){
 if(state.x===undefined||Math.hypot(o.x-state.x,o.y-state.y)>.12){
  state.x=o.x;state.y=o.y;state.last=t;
 }
 return t-state.last<.14;
}
function basicEnemyVisual(o){
 if(o.kind==='grunt')return {key:'fast0',cycle:'fastCycle',size:85};
 if(o.kind==='spitter'||o.special==='spitter')return {key:'spit0',cycle:'cycle4',size:106};
 return null;
}
// Rig the original opaque pixel pieces, never repainting the actors. The atlas is
// cut once at scene creation; each phase becomes a cached 80x80 Phaser texture.
function makeBasicGaitFrames(source,row,registration){
 const B=row===0,canvas=()=>{const c=document.createElement('canvas');c.width=344;c.height=384;return c};
 const part=pts=>{const c=canvas(),p=c.getContext('2d');p.imageSmoothingEnabled=false;p.beginPath();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();p.clip();p.drawImage(source,0,0);return c};
 const limb=(a,b,c,upper,lower,foot)=>({a,b,c,upper:part(upper),lower:part(lower),foot:part(foot)});
 const torso=part(B?[[0,0],[344,0],[344,150],[207,150],[191,173],[176,186],[147,186],[136,176],[0,200]]:
 [[0,0],[344,0],[344,280],[245,280],[213,278],[201,284],[167,284],[154,288],[128,282],[104,278],[103,239],[53,219],[0,235]]);
 const legs=B?[
 limb([155,175],[128,242],[44,314],[[140,159],[168,174],[151,223],[137,259],[115,254],[112,222]],[[137,218],[146,255],[104,266],[78,261],[67,283],[69,314],[24,326],[33,285],[62,219],[87,219],[104,229]],[[23,299],[68,299],[73,341],[27,345]]),
 limb([166,171],[230,224],[219,320],[[147,145],[188,155],[239,208],[245,227],[221,242],[179,210],[148,189],[137,172]],[[223,206],[246,218],[246,241],[209,263],[226,304],[235,323],[198,329],[195,316],[166,255],[177,240]],[[192,304],[228,305],[277,347],[198,348]])
 ]:[
 limb([137,272],[123,321],[128,340],[[107,260],[156,260],[159,289],[135,325],[103,337],[98,310]],[[125,308],[143,322],[132,334],[141,340],[119,350],[105,347],[99,326]],[[114,333],[139,333],[168,359],[124,365]]),
 limb([240,272],[265,320],[269,330],[[221,250],[250,249],[266,282],[283,318],[254,333],[230,309],[212,288]],[[253,308],[280,308],[287,334],[259,340]],[[250,323],[287,323],[285,359],[263,366],[245,350]]),
 limb([76,244],[77,303],[35,341],[[49,222],[99,222],[105,274],[99,299],[86,318],[50,310],[48,264]],[[64,293],[98,299],[94,315],[55,338],[56,350],[22,350],[18,345],[25,322]],[[18,331],[57,331],[75,363],[22,367]]),
 limb([178,258],[191,310],[200,337],[[160,245],[199,241],[201,278],[184,287],[211,315],[185,336],[159,306],[146,284]],[[181,294],[205,300],[221,327],[223,342],[180,348],[184,335],[170,319]],[[178,330],[223,330],[223,368],[178,372],[170,351]])
 ];
 const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
 function piece(p,art,start,end,toA,toB){p.save();p.translate(...toA);p.rotate(angle(toA,toB));p.scale(dist(toA,toB)/Math.max(1,dist(start,end)),1);p.rotate(-angle(start,end));p.translate(-start[0],-start[1]);p.drawImage(art,0,0);p.restore()}
 function leg(p,L,phi,hip,idle){
  const a=[L.a[0],L.a[1]+hip],stance=idle||phi<.5,stride=B?56:24;
  const travel=idle?0:stance?stride-4*stride*phi:-stride+4*stride*(phi-.5);
  const c=[(B?L.a[0]:L.c[0])+travel+(idle&&B?(L.a[0]<160?-12:12):0),L.c[1]-(stance?0:(B?30:16)*Math.sin((phi-.5)*2*Math.PI))];
  const u=dist(L.a,L.b),l=dist(L.b,L.c),d=Math.max(.1,dist(a,c)),side=B?-1:L.c[0]<L.a[0]?1:-1;
  const theta=angle(a,c)+side*Math.acos(Math.max(-1,Math.min(1,(u*u+d*d-l*l)/(2*u*d))));
  const b=[a[0]+u*Math.cos(theta),a[1]+u*Math.sin(theta)];
  // A separate foot keeps contact level rather than rotating with its shin.
  p.save();p.translate(...c);if(!stance)p.rotate(Math.sin((phi-.5)*Math.PI*2)*.22);p.translate(-L.c[0],-L.c[1]);p.drawImage(L.foot,0,0);p.restore();
  piece(p,L.lower,L.b,L.c,b,c);piece(p,L.upper,L.a,L.b,a,b);
 }
 const frames=[],N=12,{x,y,w,h,dw,dh}=registration;
 const k=60/Math.max(w,h);
 for(let i=0;i<=N;i++){
  const idle=i===N,phase=i/N,hip=idle?0:2*Math.sin(phase*Math.PI*4),raw=document.createElement('canvas');
  raw.width=408;raw.height=448;const p=raw.getContext('2d');p.imageSmoothingEnabled=false;p.translate(32,32);
  if(B){leg(p,legs[0],(phase+.5)%1,hip,idle);leg(p,legs[1],phase,hip,idle);p.drawImage(torso,0,hip)}
  else{leg(p,legs[0],phase,hip,idle);leg(p,legs[1],(phase+.5)%1,hip,idle);p.drawImage(torso,0,hip);leg(p,legs[2],(phase+.5)%1,hip,idle);leg(p,legs[3],phase,hip,idle)}
  const out=document.createElement('canvas');out.width=out.height=80;const q=out.getContext('2d');q.imageSmoothingEnabled=false;
  q.drawImage(raw,Math.round((80-dw)/2-(x+32)*k),Math.round((80-dh)/2-(y+32)*k),Math.round(raw.width*k),Math.round(raw.height*k));
  frames.push(out);
 }
 return frames;
}
function basicEnemyGait(state,o,t,moving,stride){
 if(state.x===undefined){state.x=o.x;state.y=o.y;state.t=t;state.phase=0;state.frame=12;return 12}
 const d=Math.hypot(o.x-state.x,o.y-state.y),elapsed=t-state.t;
 state.x=o.x;state.y=o.y;state.t=t;
 if(moving&&elapsed>0&&d>.08&&d<stride*1.5){state.phase=(state.phase+d/stride)%1;state.frame=Math.floor(state.phase*12)}
 else if(!moving&&d<.08)state.frame=12;
 return state.frame;
}

class Ship extends Phaser.Scene {
 preload(){

  bridgeKit.load(this);
  voyageArt.load(this);
  this.load.image('walk','walk.webp');
  this.load.spritesheet('jammer','jammer.webp',{frameWidth:128,frameHeight:128});
  this.load.spritesheet('ecosystemEnemies','ecosystem-enemies.png?v=024ecosystem',{frameWidth:160,frameHeight:160});
  this.load.spritesheet('enemyMeleePoses','enemy-melee-poses.png?v=190d154dev129',{frameWidth:160,frameHeight:160});
  this.load.image('mutant','mutant.webp');
  this.load.image('motion','motion.webp');
  this.load.image('basicEnemies','basic-enemies.png');
  this.load.image('bestiary','bestiary.webp');
  this.load.image('machinery','machinery.webp');
  this.load.image('sections','sections.webp');
  this.load.image('miniboss','miniboss.webp');
  this.load.image('centerpieces','centerpieces.webp');
  this.load.image('shipDecor','ship-props.png?v=190d137shipart');
 }
 cut(sheet,key,x,y,w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const pen=c.getContext('2d');pen.drawImage(this.textures.get(sheet).getSourceImage(),x,y,w,h,0,0,w,h);
  const pixels=pen.getImageData(0,0,w,h),a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   const gap=Math.min(a[i],a[i+2])-a[i+1];
   if(sheet==='mutant'||sheet==='bestiary'||sheet==='miniboss'||sheet==='centerpieces'||sheet==='sections'){
    if(Math.min(a[i],a[i+2])>120&&gap>95)a[i+3]=0;
    continue
   }
   if(gap>54)a[i+3]=0;
   else if(gap>6){a[i]=Math.min(a[i],a[i+1]+7);a[i+2]=Math.min(a[i+2],a[i+1]+6);a[i+3]=Math.max(0,255-4*gap)}
  }
  pen.putImageData(pixels,0,0);
  const small=document.createElement('canvas'),factor=sheet==='centerpieces'||sheet==='sections'?.25:key.startsWith('part')?.36:key.startsWith('run3')?.48:key.startsWith('mut')?.40:key.startsWith('walk')?.36:.32;
  let sx=0,sy=0,sw=w,sh=h;
  if(sheet==='centerpieces'||sheet==='sections'){
   let minX=w,minY=h,maxX=-1,maxY=-1;
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(a[(yy*w+xx)*4+3]>120){minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minY=Math.min(minY,yy);maxY=Math.max(maxY,yy)}
   if(maxX>=minX){sx=minX;sy=minY;sw=maxX-minX+1;sh=maxY-minY+1}
  }
  small.width=Math.max(1,Math.round(sw*factor));small.height=Math.max(1,Math.round(sh*factor));
  const sc=small.getContext('2d');sc.imageSmoothingEnabled=false;sc.imageSmoothingQuality='high';
  sc.drawImage(c,sx,sy,sw,sh,0,0,small.width,small.height);
  if(key.startsWith('mini'))this.textures.addCanvas(key,this.enemyContrast(small,key[4]==='0'?'charge':'elder'));
  else if(key.startsWith('beast'))this.textures.addCanvas(key,this.enemyContrast(small,['leech','shell','elder','charge'][+key[5]]));
  else if(/^run[123]/.test(key)){
   // Distinct acid and runner frames are created from their own atlas below.;
   this.textures.addCanvas(key,this.enemyContrast(small,key.startsWith('run2')?'charge':key.startsWith('run3')?'elder':'common'));
  }else this.textures.addCanvas(key,small);
  if(key.startsWith('walk')||key.startsWith('mut')){
   const a=sc.getImageData(0,0,small.width,small.height).data;
   let foot=small.height-1;
   scan:for(;foot>0;foot--)for(let xx=0;xx<small.width;xx++)if(a[(foot*small.width+xx)*4+3]>120)break scan;
   this.feet[key]=(foot+.5)/small.height
  }
 }

 // The original grunt keeps motion.webp. Fast and acid enemies use an
 // independent Firefly-generated 4x2 sprite atlas. Only the renderer changes.
 makeBasicEnemyTextures(){
  const sheet=this.textures.get('basicEnemies').getSourceImage();
  const w=Math.floor(sheet.width/4),h=Math.floor(sheet.height/2);
  for(let row=0;row<2;row++){
   const frames=[];
   for(let col=0;col<4;col++){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const p=c.getContext('2d');p.imageSmoothingEnabled=false;p.drawImage(sheet,col*w,row*h,w,h,0,0,w,h);
    const pixels=p.getImageData(0,0,w,h),a=pixels.data;
    let minX=w,minY=h,maxX=-1,maxY=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(y*w+x)*4,gap=Math.min(a[i],a[i+2])-a[i+1];
     if(gap>54)a[i+3]=0;
     else if(gap>6){a[i]=Math.min(a[i],a[i+1]+7);a[i+2]=Math.min(a[i+2],a[i+1]+6);a[i+3]=Math.max(0,255-4*gap)}
     if(a[i+3]>120){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
    }
    p.putImageData(pixels,0,0);
    if(maxX<minX)throw new Error('Empty basic enemy sprite frame '+row+':'+col);
    frames.push({c,x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1});
   }
   // Keep original per-cell registration instead of re-centering individual silhouettes.
   const registration=basicEnemyRegistration(frames),{x,y,w:rw,h:rh,dw,dh}=registration;
   frames.forEach((f,i)=>{
    const c=document.createElement('canvas');c.width=c.height=80;
    const p=c.getContext('2d');p.imageSmoothingEnabled=false;
    p.drawImage(f.c,x,y,rw,rh,Math.round((80-dw)/2),Math.round((80-dh)/2),dw,dh);
    this.textures.addCanvas((row?'spit':'fast')+i,this.enemyContrast(c,row?'acid':'fast'));
   });
   makeBasicGaitFrames(frames[0].c,row,registration).forEach((c,i)=>this.textures.addCanvas((row?'spitGait':'gruntGait')+i,this.enemyContrast(c,row?'acid':'fast')));
  }
 }
 enemyContrast(source,kind){
  const c=document.createElement('canvas');c.width=source.width;c.height=source.height;
  const p=c.getContext('2d'),w=c.width,h=c.height;
  p.drawImage(source,0,0);
  const img=p.getImageData(0,0,w,h),d=img.data,old=new Uint8ClampedArray(d);
  const ink=kind==='leech'?[122,188,164]:kind==='shell'?[150,177,194]:kind==='acid'?[157,163,83]:kind==='charge'?[184,120,85]:kind==='elder'?[160,134,186]:kind==='fast'?[158,182,186]:[136,153,149];
  const opaque=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&old[(y*w+x)*4+3]>96;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,alpha=old[i+3],edge=!opaque(x-1,y)||!opaque(x+1,y)||!opaque(x,y-1)||!opaque(x,y+1);
   if(alpha>96){
    const l=(old[i]+old[i+1]+old[i+2])/3;
    for(let k=0;k<3;k++){
     const lifted=kind==='fast'?old[i+k]*1.32+20:old[i+k]*1.23+14;
     d[i+k]=kind==='acid'?lifted*.65+(l*.85+ink[k]*.35)*.35:lifted;
     if(edge)d[i+k]=d[i+k]*.46+ink[k]*.54;
    }
    if(edge)d[i+3]=Math.max(alpha,215);
   }else if(opaque(x-1,y)||opaque(x+1,y)||opaque(x,y-1)||opaque(x,y+1)){
    d[i]=19;d[i+1]=20;d[i+2]=22;d[i+3]=240;
   }
  }
  p.putImageData(img,0,0);return c
 }
 layer(z,paint,screen=false){
  const node=this.add.zone(0,0,W,H).setDepth(z);
  node.renderCanvas=(renderer,obj,camera)=>{
   ctx.save();
   if(screen)ctx.setTransform(canvas.width/vw,0,0,canvas.height/vh,0,0);
   else {ctx.setTransform(1,0,0,1,0,0);camera.matrix.copyToContext(ctx);ctx.translate(-camera.scrollX,-camera.scrollY)}
   paint();ctx.restore()
  };
 }
 create(){
  this.units=new Map();this.steps=[];this.lastStep=0;this.clock=0;this.feet={};
  voyageArt.prepare(this);
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)
   this.cut('walk','walk'+row+col,col*250,row*250,250,250);
  const mut=this.textures.get('mutant').getSourceImage(),mw=Math.floor(mut.width/4),mh=Math.floor(mut.height/4);
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)this.cut('mutant','mut'+row+col,col*mw,row*mh,mw,mh);

  const parts=[[55,3,395,484],[513,30,478,450],[26,524,427,441],[514,501,476,480]];
  parts.forEach((box,i)=>this.cut('machinery','part'+i,...box));
  const section=this.textures.get('sections').getSourceImage(),sw=Math.floor(section.width/2),sh=Math.floor(section.height/2);
  for(let row=0;row<2;row++)for(let col=0;col<2;col++)this.cut('sections','part'+(4+row*2+col),col*sw,row*sh,sw,sh);
  for(const [i,x,y,w,h] of [[8,0,0,570,610],[9,590,0,664,610],[10,0,630,560,624],[11,570,630,684,624]])this.cut('centerpieces','part'+i,x,y,w,h);
  const mb=this.textures.get('miniboss').getSourceImage(),mw2=Math.floor(mb.width/4),mh2=Math.floor(mb.height/2);
  for(let row=0;row<2;row++){const frames=[];for(let col=0;col<4;col++){const key='mini'+row+col;this.cut('miniboss',key,col*mw2,row*mh2,mw2,mh2);frames.push({key})}this.anims.create({key:'miniCycle'+row,frames,frameRate:row?6:8,repeat:-1})}
  for(let row=0;row<4;row++){
   const frames=[];
   for(let col=0;col<4;col++){
    const key='run'+row+col;
    this.cut('motion',key,col*250,row*250,250,250);
    frames.push({key})
   }
   this.anims.create({key:'cycle'+row,frames,frameRate:[11,12,10,5][row],repeat:-1})
  }
  this.makeBasicEnemyTextures();
  this.anims.create({key:'fastCycle',frames:[0,1,2,3].map(i=>({key:'fast'+i})),frameRate:8,repeat:-1});
  this.anims.create({key:'cycle4',frames:[0,1,2,3].map(i=>({key:'spit'+i})),frameRate:7,repeat:-1});
  const b=this.textures.get('bestiary').getSourceImage(),bw=Math.floor(b.width/4),bh=Math.floor(b.height/4);
  for(let row=0;row<4;row++){
   const frames=[];
   for(let col=0;col<4;col++){const key='beast'+row+col;this.cut('bestiary',key,col*bw,row*bh,bw,bh);frames.push({key})}
   this.anims.create({key:'beastCycle'+row,frames,frameRate:[12,7,6,8][row],repeat:-1})
  }
  if(this.textures.exists('shipDecor')&&typeof shipArtPropSource==='function'){
   const source=this.textures.get('shipDecor').getSourceImage();
   if(source.width===384&&source.height===512){
    setShipDecorAtlas(source);
    for(let i=0;i<SHIP_PROP_TRIM.length;i++){
     const q=shipArtPropSource(i),c=document.createElement('canvas');c.width=q.w;c.height=q.h;
     const pen=c.getContext('2d');pen.imageSmoothingEnabled=false;
     pen.drawImage(source,q.x,q.y,q.w,q.h,0,0,q.w,q.h);this.textures.addCanvas('shipPart'+i,c)
    }
   }
  }
  this.props=[];this.refreshProps();
  inkArt.atlas=true;
  inkArt.hero=this.textures.get('walk30').getSourceImage();
  inkArt.boss=this.textures.get('run32').getSourceImage();
  refreshGuideSprites();
  this.layer(-10010,()=>{this.floor()});
  this.layer(-10005,()=>{if(game)drawGround()});
  this.layer(1819,()=>{if(game&&typeof missionUI!=='undefined')missionUI.draw(game)});
  this.layer(1820,()=>{if(game)this.air()});
  this.layer(1830,()=>{if(game)screenEffects();else {ctx.fillStyle='#03090786';ctx.fillRect(0,0,vw,vh)}},true);
  fit()
 }
 refreshProps(){
  const generated=!!shipWorld&&this.textures.exists('shipPart0')&&typeof shipArtPropIndex==='function';
  const key=shipWorld?(generated?'world:new':'world'):layoutIndex;if(this.propLayout===key)return;
  this.propLayout=key;
  this.props.forEach(s=>s.destroy());
  this.props=fixtures.map(o=>{
   if(generated){
    const station=voyageArt.station(this,o);if(station)return station;
    const id=shipArtPropIndex(shipWorld.zone(o.x,o.y),o.k),q=shipArtPropSource(id),w=Math.max(o.r*1.95,o.w??o.r*2.22);
    return this.add.image(o.x,o.y+o.r*.48,'shipPart'+id).setOrigin(.5,1).setDisplaySize(w,w*q.h/q.w).setFlipX(id===9&&Math.floor(o.x/3+o.y/3)%2!==0).setDepth(o.y+1)
   }
   return this.add.image(o.x,o.y+o.r*.48,'part'+o.k).setOrigin(.5,1)
    .setDisplaySize(o.w??o.r*2.22,o.h).setDepth(o.y+1)
  });
 }
 update(time,delta){
  if(vw!==canvas.clientWidth||vh!==canvas.clientHeight)fit();
  this.clock=time/1000;
  if(mode==='playing'&&game){
   let dt=Math.min(delta/1000,.1);
   while(dt>0&&mode==='playing'){const part=Math.min(dt,1/40);step(part);dt-=part}
  }
  gameAudio.tick(mode==='artifact'?'upgrade':mode,!!game?.moving,!!(game?.boss?.hp>0||game&&!labProtected(game)&&hasLivingElder(game)),!!(game?.secretBoss?.hp>0&&game?.p?.hp>0));
  if(this.current!==game){
   this.current=game;this.steps.length=0;this.lastStep=0;
   for(const s of this.units.values())s.destroy();
   this.units.clear();this.heroTrack=null
  }
  this.refreshProps();this.props.forEach(s=>s.setVisible(!shipWorld||visibleRect(s.x-130,s.y-210,s.x+130,s.y+40)));
  if(!game){this.cameras.main.setZoom(scale*canvas.width/vw).centerOn(W/2,H/2);return}
  const p=game.p,cam=this.cameras.main;
  const archon=game.secretBoss||game.secretDeath?.boss;
  const duel=archon&&archonCamera(archon,p,vw,vh,arenaScale());
  const oldScale=scale;
  scale=duel?duel.zoom:arenaScale();
  const worldw=vw/scale,worldh=vh/scale;
  const b=shipWorld?.bounds??{left:0,top:0,right:W,bottom:H},width=b.right-b.left,height=b.bottom-b.top;
  const tx=duel?duel.x-worldw/2:worldw>=width?b.left+(width-worldw)/2:clamp(p.x-worldw/2,b.left,b.right-worldw);
  const ty=duel?duel.y-worldh/2:worldh>=height?b.top+(height-worldh)/2:clamp(p.y-worldh/2,b.top,b.bottom-worldh);
  const ease=this.follow===p&&this.transitAt===game.transitAt&&oldScale===scale?1-Math.exp(-delta*(duel ? .025 : .013)):1;
  this.transitAt=game.transitAt;this.follow=p;cx+=(tx-cx)*ease;cy+=(ty-cy)*ease;
  const kick=settings.shake&&mode==='playing'?game.shake*12:0;
  cam.setZoom(scale*canvas.width/vw).centerOn(cx+worldw/2+kick*(Math.random()-.5),cy+worldh/2+kick*(Math.random()-.5));
  const all=new Set([p,...game.enemies]);
  for(const [o,s] of this.units)if(!all.has(o)){s.destroy();this.units.delete(o)}
  for(const o of all)if(!o.secretBoss&&!o.archonNode)this.pose(o,o===p);
  // Props remain opaque. Display-list depth uses their footprint coordinate.
  this.props.forEach(s=>s.setAlpha(1));
  for(const s of this.props)voyageArt.advance(s,game.t);
  if(game.moving&&!game.dashActive&&game.t>this.lastStep+.165){
   this.steps.push({x:p.x+7*Math.sin(game.t*19),y:p.y+23,t:game.t});this.lastStep=game.t
  }
  this.steps=this.steps.filter(q=>game.t-q.t<1.1)
 }
 heroPose(o,s){
  let walk=this.heroTrack;
  if(!walk)walk=this.heroTrack={x:o.x,y:o.y,distance:0,face:'down',t:game.t};
  const elapsed=game.t-walk.t,travel=Math.hypot(o.x-walk.x,o.y-walk.y);
  const dash=game.t<game.dashEnd+.08;
  const moving=mode==='playing'&&game.moving&&(elapsed>0?travel>.08:!!walk.moving);
  walk.moving=moving;
  if(dash){walk.face=heroFacing(game.dashDir.x,game.dashDir.y,walk.face)}
  else if(game.moving){walk.face=heroFacing(game.moveDir.x,game.moveDir.y,walk.face)}
  else if(game.t-(o.fired??-10)<.12){walk.face=heroFacing(Math.cos(o.aim),Math.sin(o.aim),walk.face)}
  if(moving||dash)walk.distance+=Math.min(30,travel);
  walk.x=o.x;walk.y=o.y;walk.t=game.t;
  const mutant=game.accepted,lash=mutant&&game.lashPose&&game.t-game.lashPose.at<.38;
  if(lash&&!moving&&!dash)walk.face=heroFacing(Math.cos(game.lashPose.angle),Math.sin(game.lashPose.angle),walk.face);
  const pose=mutant?mutantFrame(walk.face,moving||dash,walk.distance,dash,lash):heroFrame(walk.face,moving||dash,walk.distance,dash);
  if(!mutant)voyageArt.dress(this,game,pose);
  if(s.texture.key!==pose.key||s.anims.isPlaying)s.stop().setTexture(pose.key);
  // A planted foot is the collision and depth reference, including when standing behind a prop.
  const recoil=Math.max(0,1-(game.t-(o.fired??-10))/.115)*(o.weaponKick||0),hurt=o.hit>.54;
  const formSize=mutant?146:110,change=mutant?clamp((game.t-(game.changedAt??-10))/.7,0,1):1;
  const lunge=lash?Math.sin(clamp((game.t-game.lashPose.at)/.38,0,1)*Math.PI):0;
  s.setOrigin(.5,this.feet[pose.key]??.88).setDisplaySize(formSize*(hurt?1.035:1)*(mutant?.87+.13*change+.06*lunge:1),formSize*(hurt?.96:1)*(mutant?.87+.13*change-.04*lunge:1)).setFlipX(pose.flip)
   .setPosition(o.x-Math.cos(o.aim||0)*recoil*5,o.y+8-Math.sin(o.aim||0)*recoil*5).setDepth(o.y).setRotation(0);
 }
 pose(o,hero){
  if(!hero&&typeof ecoKind==='function'&&ecoKind(o)&&this.textures.exists('ecosystemEnemies')){
   let s=this.units.get(o);if(!s){s=this.add.sprite(o.x,o.y,'ecosystemEnemies',o.kind==='surgeon'?4:12);this.units.set(o,s)}
   const size=o.kind==='surgeon'?110:118,frame=ecoBodyFrame(o,s,game.t);
   s.stop().setTexture('ecosystemEnemies',frame).setDisplaySize(size,size).setOrigin(.5,145/160).setPosition(o.x,o.y+18).setDepth(o.y).setRotation(0).setFlipX(basicEnemyFacing(Math.cos(o.dir||0),s.flipX));
   return
  }
  const row=hero?0:o.elder?3:o.special==='charger'?2:1,variant=hero?null:basicEnemyVisual(o),beast=({leech:0,shellback:1,whisperer:2,carrier:3,brood:0})[o.kind],mini=o.kind==='warden'?0:o.kind==='choir'?1:null,cycle=mini!=null?'miniCycle'+mini:beast!=null?'beastCycle'+beast:(variant?.cycle??'cycle'+row);
  let s=this.units.get(o);
  if(!s){
   s=this.add.sprite(o.x,o.y,hero?'walk30':mini!=null?'mini'+mini+'0':beast!=null?'beast'+beast+'0':(variant?.key??'run'+row+'0'));
   if(!hero)s.play(cycle);
   this.units.set(o,s)
  }
  if(hero){this.heroPose(o,s);return}
  if(o.ecoRaised)s.setTint(0xdfb57b);
  const melee=o.melee,mp=typeof meleeProfile==='function'&&meleeProfile(o);
  if(melee&&mp&&this.textures?.exists?.('enemyMeleePoses')){
   const phase=melee.phase==='windup'?0:melee.phase==='strike'?1:2,frame=mp.row*3+phase,size=[85,76,117,48,104][mp.row],foot=o.jammer?o.y:o.y+size*(142/160-.5);
   s.stop().setTexture('enemyMeleePoses',frame).setDisplaySize(size,size).setOrigin(.5,142/160)
    .setFlipX(Math.cos(melee.a)<0).setPosition(o.x,foot).setDepth(o.y).setRotation(0);return
  }
  if(!o.jammer&&s.originY!==.5)s.setOrigin(.5,.5);
  if(o.jammer){
   const charging=!game.boss&&o.pulseAt>0&&!(o.stunUntil>game.t),fired=o.pulseFxAt!=null&&game.t-o.pulseFxAt<.18;
   const frame=fired?5:charging?(o.pulseAt-game.t<JAMMER.wind*.45?5:4):o.stunUntil>game.t||o.recoilUntil>game.t?1:Math.floor(game.t*7)%4;
   s.stop().setTexture('jammer',frame).setDisplaySize(104,104).setOrigin(.5,.92)
    .setFlipX(o.x>game.p.x).setPosition(o.x,o.y).setDepth(o.y).setRotation(0);
   return
  }
  const size=variant?.size??({leech:92,shellback:123,whisperer:122,carrier:117,brood:48,warden:165,choir:156})[o.kind]??[105,o.fast?76:85,105,206][row],dir=o.dir||0;
  const wind=o.state==='windup'||!!(o.elder||o.mini)&&(o.marks?.length>0||o.lanes?.length>0||!!o.volley),stunned=o.stunUntil>game.t,stagger=o.recoilUntil>game.t,gait=!!variant||o.kind==='fast',facing=(o.elder?elderBodyFlip(o,game.p,game.t,s.flipX):gait?basicEnemyFacing(Math.cos(dir),s.flipX):Math.cos(dir)<0)?-1:1;
  const moving=gait?basicEnemyMoving(s.basicMotion??={},o,game.t):true;
  if(variant){
   const walk=mode==='playing'&&moving&&!wind&&!stunned&&!stagger&&o.state!=='recover'&&!(o.recoverUntil>game.t);
   const frame=basicEnemyGait(s.rigMotion??={},o,game.t,walk,variant.key==='spit0'?34:52);
   const texture=(variant.key==='spit0'?'spitGait':'gruntGait')+frame;
   if(s.anims.isPlaying||s.texture.key!==texture)s.stop().setTexture(texture);
  }else if(!s.anims.isPlaying)s.play(cycle);
  s.anims.timeScale=mode!=='playing'||wind||stunned||stagger||!moving||o.state==='recover'||o.recoverUntil>game.t?0:o.state==='charge'?1.9:variant?1:o.fast?1.3:1;
  const recoil=Math.max(0,(o.hit||0)/.14);
  const bob=o.elder?Math.sin(game.t*2)*7:o.kind==='whisperer'?-12+Math.sin(game.t*3)*6:0;
  const phase=wind?clamp(1-(o.wind??.45)/(o.windTotal||.7),0,1):0,charging=o.state==='charge',spit=o.special==='spitter'&&game.t-(o.attackAt??-10)<.22;
  const w=size*(1+recoil*.08+(charging?.22:wind?.13*phase:0)),h=size*(1-recoil*.07+(charging?-.16:wind?-.22*phase:o.state==='recover'?-.12:spit?.13:0));
  s.setDisplaySize(w,h).setFlipX(facing<0).setPosition(o.x-(wind?Math.cos(o.attackDir??dir)*8*phase:0),o.y+bob+(wind?6*phase:0))
    .setDepth(o.y).setRotation(wind?-facing*.14:stunned?Math.sin(game.t*43)*.045:stagger?-facing*.12:0)
 }
 floor(){
  room(game?.t??this.clock);
  if(!game)return;
  const p=game.p,t=game.t;
  bridgeKit.ground(this,shipWorld);
  voyageArt.ground(this);
  pixelAnomaly(game.anomaly,t);
  if(typeof drawMindSurfaceMarks==='function')drawMindSurfaceMarks(game);
  ctx.imageSmoothingEnabled=false;
  // One cached penumbra per scene, scaled to the physical footprint.
  if(!this.contact){
   const tile=this.contact=document.createElement('canvas');tile.width=96;tile.height=48;
   const pen=tile.getContext('2d');pen.scale(2,1);
   const shade=pen.createRadialGradient(24,24,0,24,24,24);
   shade.addColorStop(0,'#06090caa');shade.addColorStop(.52,'#080d117a');
   shade.addColorStop(.82,'#080d1128');shade.addColorStop(1,'#080d1100');
   pen.fillStyle=shade;pen.fillRect(0,0,48,48)
  }
  for(const o of fixtures){
   const r=o.r;
   if(!visibleRect(o.x-r*3,o.y-r*3,o.x+r*3,o.y+r*3))continue;
   ctx.drawImage(this.contact,o.x-1.23*r,o.y-.12*r,2.65*r,1.08*r);
   if(shipWorld&&settings.quality!=='low'){
    const deck=shipWorld.zone(o.x,o.y);
    const color=['#74a4b9','#74b4ac','#ba8049','#a58b60'][deck];
    const warm=deck===2&&o.r===84;
    const on=warm&&game.mission?.reactorAt!=null&&game.t>=game.mission.reactorAt;
    tileLight(o.x,o.y-r*.22,r*2.7,color,on ? .16 : .078)
   }
   if(o.k===0&&!(shipWorld&&typeof shipArtFloorReady==='function'&&shipArtFloorReady()))tileLight(o.x,o.y+6,90,'#406f51',.35)
  }
  for(const [o,s] of this.units){
   const hero=o===p,r=o.elder?58:hero?22:o.kind==='brood'?9:19,y=o.y+(o.elder?70:hero?7:o.jammer?0:typeof ecoKind==='function'&&ecoKind(o)?18:o.kind==='brood'?9:25);
   ctx.fillStyle='#080d0dbb';ctx.beginPath();ctx.ellipse(o.x+3,y,r,r*.29,0,0,7);ctx.fill();
   if(hero){tileLight(p.x,p.y-13,154,game.accepted?'#82609b':'#b88c44',.43);if(game.accepted)mutantEmergence(game)}

  }
  for(const q of game.trails){
   const f=q.life/.22;fxSprite('smoke',q.x,q.y+6,1.8+(1-f)*2.2,q.a,'smoke',f*.45);fxSprite('shard',q.x-Math.cos(q.a)*7,q.y+5-Math.sin(q.a)*7,1.2,q.a+1.4,'blade',f*.45)
  }
  ctx.globalAlpha=1;
 }
 air(){
  const p=game.p,t=game.t;
  if(typeof drawSecretBoss==="function")drawSecretBoss(game);
  for(const [o] of this.units)if(o.hit>0)tileLight(o.x,o.y,39,'#cfa76a',.36);
  for(const f of game.flashes){const u=1-(t-f.at)/f.life;tileLight(f.x,f.y,f.kind==='shotgun'?94:64,f.evo?'#91e3c3':'#ffb460',u*.45)}
  projectiles();if(typeof drawMindAir==='function')drawMindAir(game);if(typeof drawEnemyMeleeAir==='function')drawEnemyMeleeAir(game);if(typeof drawSpecialEnemyAir==='function')drawSpecialEnemyAir(game);if(typeof drawEcosystemAir==='function')drawEcosystemAir(game);if(typeof drawCombatFeedbackAir==='function')drawCombatFeedbackAir(game);drawMissionCarrier(game);
  drawEncounterObject(game);drawArtifactContainers(game);jammerArt(game);
  for(const e of game.enemies){
   if(e.secretBoss||e.archonNode)continue;
   if(e.mini||e.elder){if(!fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))bossBodyFx(e,t);}
   else enemyChargeBody(e,t)
  }
  for(const e of game.enemies){
   if(e.secretBoss||e.archonNode||e.elder||e.mini||e.hp<=0||e.hp>=e.max||!(e.healthUntil>t)||fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))continue;
   const w=e.jammer||e.special||e.kind==='shellback'||e.kind==='carrier'?40:29,y=e.y-({jammer:98,leech:32,shellback:48,whisperer:70,carrier:46,brood:20}[e.kind]??(e.special?44:34)),ratio=e.hp/e.max;
   ctx.save();ctx.globalAlpha=Math.min(1,(e.healthUntil-t)*3);
   rect(e.x-w/2-1,y-1,w+2,5,'#08100f');rect(e.x-w/2,y,w,3,'#3b2f2b');rect(e.x-w/2,y,w*ratio,3,e.stunUntil>t?'#8fe5df':'#c6a775');ctx.restore()
  }
  dangerTells.draw(game);
  if(typeof echoVault!=='undefined')echoVault.draw(game,true);
  if(settings.quality==='low')return;
  for(let i=0;i<55;i++){
   const x=(i*733+t*8)%W,y=(i*127+H-t*(3+i%5)%H)%H;
   if(!blocked(x,y,1)){ctx.fillStyle='rgba(190,204,170,'+(.2+.16*Math.sin(i+t))+')';ctx.fillRect(x,y,3,3)}
  }
 }

}
runtime=new Phaser.Game({type:Phaser.CANVAS,pixelArt:true,antialias:false,canvas,parent:null,width:canvas.width,height:canvas.height,
 backgroundColor:'#030807',banner:false,scene:Ship,audio:{noAudio:true},
 input:{mouse:false,touch:false,keyboard:false,gamepad:false},scale:{mode:Phaser.Scale.NONE},fps:{smoothStep:false}});
