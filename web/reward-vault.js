'use strict';
// A separate draw keeps reward rolls out of the enemy / level-up RNG stream.
const rewardVault=(()=>{
 const art=document.createElement('img');
 art.src='vault.png?v=037';
 const roll=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
 let active=null;
 function drop(g,e,random=roll){
  if(!ordinaryTwinRun(g)||g.vaultDropped||!e.jammer||!ordinarySynergyTarget(e)||labProtected(g)||labOverlap(e.x,e.y,18)||random()>=.06)return false;
  g.vaultDropped=true;
  g.vault={x:e.x,y:e.y,deck:layoutIndex};
  return true
 }
 function draw(g){
  const q=g.vault;
  if(!q||(!shipWorld&&q.deck!==layoutIndex)||!art.naturalWidth)return;
  ctx.drawImage(art,0,0,192,192,q.x-28,q.y-37,56,56)
 }
 function pick(g,random){
  // Never claim an empty weapon slot or force a sanity change on a low-sanity build.
  const pool=available(g).filter(u=>gear[u.id]?g[u.id]>0:u.id!=='focus');
  const r=random(),max=r<.05?5:r<.30?3:1;
  const n=max>=5&&pool.length>=5?5:max>=3&&pool.length>=3?3:1;
  return Array.from({length:n},()=>pool.splice(Math.floor(random()*pool.length),1)[0])
 }
 function reset(){
  if(!active)return;
  clearTimeout(active.timer);active=null;gameAudio.stopReward();
  panel.classList.remove('vaultPanel')
 }
 function collect(g,random=roll){
  const q=g.vault;
  if(!q||active||game!==g||mode!=='playing'||g.p.hp<=0||g.artifactReward||
    (!shipWorld&&q.deck!==layoutIndex)||dist(g.p,q)>30||!clearPath(g.p,q,R))return false;
  const loot=pick(g,random);
  g.vault=null;return open(g,loot)
 }
 function open(g,loot,receipt){
  const session=active={};
  mode='vault';clearInput();visibleGame(false);
  panel.classList.add('vaultPanel');overlay.scrollTop=0;
  html('<div class="vaultTag">' + (receipt?'АВАРИЙНЫЙ КОНТЕЙНЕР':'СЕКРЕТНЫЙ ТАЙНИК') + '</div><div class="vaultArt"></div>');
  const valid=()=>active===session&&game===g&&mode==='vault';
  function reveal(skip){
   if(!valid()||session.open)return;
   session.open=true;clearTimeout(session.timer);
   if(skip)gameAudio.stopReward();
   const rows=receipt?['<li><b>−12 HP</b><span>'+receipt+'</span></li>']:loot.map(u=>{
    const info=u.desc(g),gained=applyUpgrade(g,u,false,true);
    return '<li><b>'+u.name+'</b><span>'+(gained?recipes[gained][1]:info)+'</span></li>'
   });
   html('<div class="vaultTag">ПОЛУЧЕНО ×'+rows.length+'</div><div class="vaultArt won"></div><ul>'+rows.join('')+'</ul>');
   session.advance=()=>{if(!valid())return;reset();resume();updateHud();levelUp()};
   btn('Продолжить',session.advance,true);
   overlay.scrollTop=0
  }
  session.advance=()=>reveal(true);
  btn('Пропустить заставку',session.advance);
  gameAudio.playReward();
  session.timer=setTimeout(()=>reveal(false),3750);
  return true
 }
 function cache(g){
  if(active||g!==game||mode!=='playing'||!g.cacheReceipt||g.p.hp<=0)return false;
  const receipt=g.cacheReceipt;g.cacheReceipt=null;
  return open(g,null,receipt)
 }
 return {drop,draw,collect,cache,reset,advance:()=>active?.advance()}
})();