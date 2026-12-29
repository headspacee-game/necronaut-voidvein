'use strict';
// A six-unit strip is accepted only when the whole wall depth faces vacuum.
// The decks and passages are orthogonal; split every strip at polygon vertices.
const bridgeKit=(()=>{
 const modules=[0,3,5,6,4,1,2];
 const ratios=[.89,1.08,.88,.99,1.1,.81,.93];
 const cached=new WeakMap();
 const reduce=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 function load(scene){
  scene.load.spritesheet('bridge-kit','bridge-kit.png?v=032',{frameWidth:128,frameHeight:128})
 }
 function station(scene,o,index){
  const cell=modules[index];
  if(cell==null||!scene.textures.exists('bridge-kit'))return;
  const width=o.r*2.35;
  const sprite=scene.add.image(o.x,o.y+o.r*.48,'bridge-kit',cell)
   .setOrigin(.5,1).setDisplaySize(width,width*ratios[cell]).setDepth(o.y+1);
  sprite.bridgeCell=cell;
  return sprite
 }
 function animate(sprite,t){
  const cell=sprite.bridgeCell;
  if(cell==null||!sprite.visible)return;
  const phase=(t+cell*.71)%(3.8+cell*.38);
  const target=cell+(!reduce?.matches&&phase<.86?16:0);
  if(sprite.frame.name!==target)sprite.setFrame(target)
 }
 function inside(points,x,y){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [a,b]=points[i],[c,d]=points[j];
   if((b>y)!==(d>y)&&a>x)hit=!hit
  }
  return hit
 }
 function build(world){
  const polygons=[...world.rooms,...world.halls,world.lab.hall,world.lab.room].map(q=>q.outline);
  const occupied=(x,y)=>polygons.some(p=>inside(p,x,y));
  const result=[];
  // Cut wall strips at every boundary of the union, including overlapped mouths.
  for(const area of [...world.rooms,...world.halls,...(world.labUnlocked?[world.lab.room]:[])]){
   const p=area.outline;
   for(let i=0;i<p.length;i++){
    const [x,y]=p[i],[X,Y]=p[(i+1)%p.length],vertical=x===X;
    const length=Math.abs(X-x)+Math.abs(Y-y);
    const start=vertical?Math.min(y,Y):Math.min(x,X);
    const edge=vertical?x:y;
    if(area.id===0&&y>=807&&Y>=807&&Math.min(x,X)<580)continue;
    const filled=(u,v)=>vertical?occupied(v,u):occupied(u,v);
    const deck=area.id>0;
    const depth=deck?(!vertical&&X>x?69:36):area.id===0?54:42;
    const cuts=[...new Set(polygons.flat().map(q=>q[vertical?0:1]))];
    let begin=start,side=0;
    for(let u=start;u<=start+length;u+=3){
     const mid=u+1.5;
     let next=0;
     if(u<start+length){
      const neg=filled(mid,edge-1),pos=filled(mid,edge+1);
      if(neg!==pos){
       next=neg?1:-1;
       if(cuts.some(c=>(c-edge)*next>0&&(c-edge)*next<depth&&filled(mid,c+next)))next=0
      }
     }
     if(side===next)continue;
     const span=u-begin;
     if(side&&span>=39){
      const count=Math.max(1,Math.round(span/93));
      for(let j=0;j<count;j++){
       const center=begin+(j+.5)*span/count,outer=edge+side*depth/2;
       const cell=j===0||j===count-1?11:[10,9,10,8,9][j%5];
       const lab=area===world.lab.room;
       const plate=lab?[8,8,9,10,11,10][j%6]:deck?(j%4===0?13:12):cell;
       result.push({lab,deck,cell:plate,x:vertical?outer:center,y:vertical?center:outer,w:span/count,h:depth,angle:vertical?-side*Math.PI/2:side>0?Math.PI:0})
      }
     }
     begin=u;side=next
    }
   }
  }
  return result
 }
 function ground(scene,world){
  if(!world||!scene.textures.exists('bridge-kit'))return;
  const image=scene.textures.get('bridge-kit').getSourceImage();
  if(image.width!==512)return;
  if(!cached.has(world))cached.set(world,build(world));
  ctx.save();ctx.imageSmoothingEnabled=false;
  const freight=scene.textures.exists('freight')?scene.textures.get('freight').getSourceImage():null;
  function stamp(cell,x,y,w,h,angle,alpha,crop=0,sheet=image){
   if(!visibleRect(x-150,y-150,x+150,y+150))return;
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;
   ctx.drawImage(sheet,cell%4*128+5+crop,Math.floor(cell/4)*128+6,118-crop*2,116,-w/2,-h/2,w,h);
   ctx.restore()
  }
  for(const q of cached.get(world)){
   const industrial=q.lab||q.deck;
   if(industrial&&!freight)continue;
   stamp(q.cell,q.x,q.y,q.w,q.h,q.angle,q.lab ? .55 : q.deck ? .86 : .75,0,industrial?freight:image)
  }
  // A continuous cable bed joins the three desks, with short feeds to the wall.
  const half=Math.PI/2;
  for(const [x,y,len] of [[342,246,108],[425,226,68],[513,228,72],[1210,231,78],[1302,239,94],[257,794,92],[1110,793,92]]){
   stamp(7,x,y,32,len,0,.62,28)
  }
  for(const [x,y,w,angle] of [[384,278,101,1.09],[471,263,96,half],[1254,275,104,half]]){
   stamp(7,x,y,32,w,angle,.7,24)
  }
  // Flat grilles mark thresholds. Plates point towards the destination room.
  function threshold(x,y,angle,cell,width){
   const dx=Math.cos(angle),dy=Math.sin(angle);
   for(const sign of [-1,1])stamp(15,x+dx*width*sign,y+dy*width*sign,62,38,angle,.45);
   stamp(cell,x,y,56,56,angle,.69)
  }
  threshold(-64,480,-half,12,77);threshold(1512,480,half,14,77);
  threshold(768,28,0,13,121);
  for(const h of world.halls){
   if(h.elbow){
    const [x,y]=h.elbow,side=h.from===1?1:-1;
    threshold(x,38,Math.PI,h.from===1?12:14,81);
    threshold(x+side*866,y,half*side,13,81);
    threshold(x,y+265,Math.PI,h.from===1?12:14,81);
    threshold(x+side*264,y,half*side,13,81)
   }else if(h.to===2)threshold(768,-695,0,13,121);
   else threshold(h.to===1?-777:2290,480,h.to===1?-half:half,h.to===1?12:14,77)
  }
  ctx.restore()
 }
 return {load,station,animate,ground,build}
})();
