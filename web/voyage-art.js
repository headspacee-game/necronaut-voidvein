'use strict';
// A display-only atlas layer. All placement is relative to the authored world,
// never to the current camera or the last deck the player visited.
const voyageArt=(()=>{
 const suits=['suit-tech','suit-hybrid','suit-infected'];
 const props=[
  [0,1,3,16,2,0,0],
  [17,5,6,4,6,7],
  [18,10,9,11,8],
  [12,14,13,12,14,15,19]
 ];
 // Station frames 0..15, animated equipment 16..19. A four-frame strip per instrument.
 const loops=[[0,1,2,3],[0,1,2,3,2,1],[0,1,2,3],[0,1,2,3,2,1]];
 const cadence=[.55,.47,.29,.62];
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 function frame(row,t,offset=0){
  const seq=loops[row];return row*4+seq[Math.floor((t+offset)/cadence[row])%seq.length]
 }
 function load(scene){
  for(const key of [...suits,'deck-traces'])scene.load.image(key,key+'.png?v=025art');
  for(const key of ['deck-stations','deck-cycles'])scene.load.spritesheet(key,key+'.png?v=025art',{frameWidth:128,frameHeight:128})
 }
 function costume(g){
  if(g.accepted)return null;
  const name=activeBuild(g).split(' ')[0];
  return ({'Некронавт':suits[0],'Гибрид':suits[1],'Мутант':suits[2]})[name]||null
 }
 function prepare(scene){
  for(const suit of suits){
   if(!scene.textures.exists(suit))continue;
   const source=scene.textures.get(suit).getSourceImage();
   if(source.width!==384||source.height!==384)continue;
   for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const c=document.createElement('canvas');c.width=c.height=96;
    const p=c.getContext('2d');p.imageSmoothingEnabled=false;
    const cell=row===2?[8,10,9,14][col]:row*4+col;
    const x=(cell%4)*96,y=Math.floor(cell/4)*96;
    // Keep rifle, lamp and asymmetric infection on their original sides.
    // The opposite contact uses only the boot strip below the coat.
    if(row<2&&col===2){
     p.drawImage(source,x,y,96,72,0,0,96,72);
     p.translate(96,0);p.scale(-1,1);
     p.drawImage(source,x,y+72,96,24,0,72,96,24)
    }else p.drawImage(source,x,y,96,96,0,0,96,96);
    const key=suit+row+col;
    scene.textures.addCanvas(key,c);scene.feet[key]=87.5/96
   }
  }
 }
 function dress(scene,g,pose){
  const suit=costume(g);
  if(!suit)return;
  const key=suit+pose.key.slice(-2);
  if(scene.textures.exists(key))pose.key=key
 }
 function station(scene,o){
  const deck=shipWorld.zone(o.x,o.y),origin=shipWorld.origins[deck];
  if(!origin)return;
  const i=decks[deck].fixtures.findIndex(q=>q.x+origin.x===o.x&&q.y+origin.y===o.y);
  if(deck===0&&typeof bridgeKit!=='undefined'){
   const sprite=bridgeKit.station(scene,o,i);
   if(sprite)return sprite
  }
  const cell=props[deck][i];if(cell==null)return;
  const animated=cell>=16,key=animated?'deck-cycles':'deck-stations';
  if(!scene.textures.exists(key))return;
  const w=Math.max(o.r*1.95,o.w??o.r*2.22),h=Math.min(o.h+16,w*1.13);
  const s=scene.add.image(o.x,o.y+o.r*.48,key,animated?frame(cell-16,0):cell)
   .setOrigin(.5,1).setDisplaySize(w,h).setDepth(o.y+1);
  if(animated)s.instrument=cell-16;
  return s
 }
 function advance(s,t){
  if(s.bridgeCell!=null)return bridgeKit.animate(s,t);
  if(s.instrument==null||!s.visible)return;
  const next=frame(s.instrument,reduced?.matches?0:t);
  if(s.frame.name!==next)s.setFrame(next)
 }
 // From an abandoned chart and boots to a broken capsule, a scorched relay
 // and a torn shipment. Only flat, translucent debris on traversable floor.
 const traces=[
  [[1,435,340,86],[2,420,345,88],[0,278,738,110],[3,340,764,86],[0,1164,292,97],[2,1100,740,92]],
  [[5,634,407,83],[5,1021,400,83],[3,1027,438,63],[4,346,703,108],[7,1200,727,121],[6,1110,722,101],[2,836,337,74]],
  [[9,382,320,115],[9,690,316,110],[9,787,316,115],[9,1034,326,118],[9,1110,697,114],[8,1086,684,139],[10,464,680,90],[11,887,442,90]],
  [[14,459,635,95],[15,572,708,83],[13,1221,709,135],[6,1278,697,104],[14,1065,374,88],[15,502,373,80]]
 ];
 function ground(scene){
  if(!shipWorld||!scene.textures.exists('deck-traces'))return;
  const sheet=scene.textures.get('deck-traces').getSourceImage();
  ctx.save();ctx.imageSmoothingEnabled=false;
  // Crate lashings lead west to a torn umbilical, then to the medical wing.
  // Keep the passage center and the southern V-07 approach clear.
  for(const [cell,x,y,w] of [[14,2090,344,104],[6,1986,316,125],[2,1720,590,96],
   [2,-236,603,94],[4,-350,636,120],[5,-550,646,102],[8,596,-482,136],[9,933,-248,125]]){
   if(!visibleRect(x-w/2,y-w/2,x+w/2,y+w/2))continue;
   ctx.globalAlpha=.43;
   ctx.drawImage(sheet,cell%4*128,Math.floor(cell/4)*128,128,128,x-w/2,y-w/2,w,w)
  }
  for(let id=0;id<4;id++){
   const o=shipWorld.origins[id];
   if(!visibleRect(o.x,o.y,o.x+W,o.y+H))continue;
   function stamp(cell,x,y,w,h=w,alpha=.52){
    if(!visibleRect(o.x+x-w/2,o.y+y-h/2,o.x+x+w/2,o.y+y+h/2))return;
    ctx.globalAlpha=alpha;
    ctx.drawImage(sheet,cell%4*128,Math.floor(cell/4)*128,128,128,o.x+x-w/2,o.y+y-h/2,w,h)
   }
   if(id===3)for(let k=0;k<8;k++)stamp(12,277+k*137,605,144,106,.67);
   if(id===2){
    // Flush service runs from the manifold to each relay.
    for(const [x,y,length] of [[443,384,2],[773,382,2],[1080,397,3],[481,411,3]]){
     ctx.save();ctx.translate(o.x+x,o.y+y);ctx.rotate(Math.PI/2);
     ctx.globalAlpha=.54;
     for(let j=0;j<length;j++)ctx.drawImage(sheet,128,256,128,128,j*86-45,-34,100,68);
     ctx.restore()
    }
   }
   for(const a of traces[id])stamp(...a)
  }
  ctx.restore()
 }
 return {props,traces,load,prepare,dress,station,advance,ground,frame,costume}
})();
