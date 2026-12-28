'use strict';
// A combat ecology with bounded run-local state. Existing boss and mission
// enemies are excluded from all corpses/links/redirects. No RNG for new budget.
const ECO=Object.freeze({surgeonAt:175,shepherdAt:230,spacing:22,corpseTTL:10,corpseCap:10,raiseWind:1.55,raiseReach:50,raiseSearch:235,raiseCooldown:8,linkReach:164,linkWind:1.05,linkDuration:5.2,linkCooldown:7,redirect:.30});
function ecoKind(e){return e?.kind==='surgeon'||e?.kind==='shepherd'}
function ecoNormal(e){return !!e&&!e.elder&&!e.mini&&!e.secretBoss&&!e.archonNode&&!e.missionPod&&!ecoKind(e)&&!e.jammer}
function ecoEnabled(g){return !g.boss&&!hasLivingElder(g)&&!labProtected(g)&&!g.labBoss&&!g.labShip&&!g.labAttack&&!g.labBestiary&&!g.labWeapon}
function ecoSpawnKind(g){
 if(!ecoEnabled(g)||g.t<ECO.surgeonAt||g.t<(g.ecoNext??0)||g.enemies.some(e=>e.hp>0&&(ecoKind(e)||e.mini||e.jammer)))return null;
 const n=g.ecoIntroduced??{};
 return !n.surgeon?'surgeon':g.t>=ECO.shepherdAt&&!n.shepherd?'shepherd':g.t>=ECO.shepherdAt&&(g.ecoLast==='surgeon')?'shepherd':'surgeon'
}
function ecoSpawned(g,e){if(!ecoKind(e))return;g.ecoNext=g.t+ECO.spacing;g.ecoLast=e.kind;(g.ecoIntroduced??={})[e.kind]=true;e.ecoReady=g.t+1.2}
function ecoDeath(g,e){
 if(!ecoEnabled(g)||!ecoNormal(e)||e.ecoRaised||!['fast','grunt'].includes(e.kind)||g.t<ECO.surgeonAt-10)return;
 const list=g.ecoCorpses??=[];while(list.length>=ECO.corpseCap)list.shift();list.push({x:e.x,y:e.y,kind:e.kind,at:g.t,until:g.t+ECO.corpseTTL});
}
function ecoCancel(e,g,delay=.9){if(e.ecoCast){delete e.ecoCast;e.ecoReady=Math.max(e.ecoReady??0,g.t+delay)}}
function ecoDead(g,e){
 ecoCancel(e,g);if(ecoKind(e))e.ecoLinks=[];
 for(const a of g.enemies)if(a.ecoLinks)a.ecoLinks=a.ecoLinks.filter(q=>q.target!==e);
 ecoDeath(g,e)
}
function ecoLinkValid(g,s,e){
 return ecoEnabled(g)&&s.hp>0&&e.hp>0&&ecoNormal(e)&&!e.ecoRaised&&!labOverlap(s.x,s.y,s.r)&&!labOverlap(e.x,e.y,e.r)&&g.enemies.includes(s)&&g.enemies.includes(e)&&dist(s,e)<=ECO.linkReach&&clearPath(s,e,2)
}
function ecoLinks(g,s){return (s.ecoLinks??[]).filter(q=>q.until>g.t&&ecoLinkValid(g,s,q.target))}
function ecoRedirect(g,e,dmg){
 if(!ecoNormal(e)||e.ecoRaised||dmg<4||!ecoEnabled(g))return null;
 const s=g.enemies.find(a=>a.kind==='shepherd'&&a.hp>0&&ecoLinks(g,a).some(q=>q.target===e));
 if(!s)return null;
 const amount=Math.min(s.hp,Math.floor(dmg*ECO.redirect));return amount>0?{source:s,amount}:null
}
function ecoCanRaise(g,e,q){
 return g.ecoCorpses?.includes(q)&&q.until>g.t&&!labOverlap(q.x,q.y,16)&&dist(e,q)<=ECO.raiseReach+6&&clearPath(e,q,2)
}
function ecoRaise(g,e,q){
 if(!ecoCanRaise(g,e,q)||g.enemies.some(a=>a.hp>0&&a.ecoRaised)||g.enemies.filter(a=>a.hp>0&&!a.elder&&!a.secretBoss&&!a.archonNode).length>=spawnLimit(g))return false;
 // Reanimated creature gets no repeat kill/reward, and must have safe space
 // away from the player or other living bodies when the operation completes.
 const points=[[0,0],[20,0],[-20,0],[0,20],[0,-20],[28,28],[-28,-28]];
 const at=points.map(([dx,dy])=>({x:q.x+dx,y:q.y+dy})).find(a=>!ordinaryBlocked(a.x,a.y,16)&&clearPath(q,a,3)&&dist(a,g.p)>R+52&&!g.enemies.some(b=>b.hp>0&&dist(a,b)<b.r+24));
 if(!at)return false;
 g.ecoCorpses=g.ecoCorpses.filter(a=>a!==q);
 (g.ecoRaisedQueue??=[]).push(at);(g.ecoFx??=[]).push({kind:'raise',x:at.x,y:at.y,at:g.t});
 return true
}
function ecoAfterEnemies(g){
 for(const a of g.ecoRaisedQueue??[]){
  if(!ecoEnabled(g)||g.enemies.filter(e=>e.hp>0&&!e.elder&&!e.secretBoss&&!e.archonNode).length>=spawnLimit(g)||g.enemies.some(e=>e.hp>0&&e.ecoRaised))break;
  const e=enemy('grunt',a);if(e){e.ecoRaised=true;e.hp=e.max=Math.round(e.hp*1.12);e.speed*=.91;e.damage=Math.round(e.damage*1.15);e.xp=0;e.meleeReadyAt=g.t+1.2;e.healthUntil=g.t+2}
 }
 g.ecoRaisedQueue=[]
}
function ecoBoundary(g){
 if(!ecoEnabled(g)){
  g.ecoCorpses=[];g.ecoRaisedQueue=[];g.ecoFx=[];
  for(const a of g.enemies)if(ecoKind(a)){ecoCancel(a,g);a.ecoLinks=[]}
  // Never bring this new support pressure into an elder or protected lab.
  if(g.boss||hasLivingElder(g))g.enemies=g.enemies.filter(e=>!ecoKind(e)&&!e.ecoRaised);
  return
 }
 g.ecoCorpses=(g.ecoCorpses??[]).filter(q=>q.until>g.t&&!labOverlap(q.x,q.y,16));
 g.ecoFx=(g.ecoFx??[]).filter(q=>g.t-q.at<.5);
 for(const a of g.enemies)if(a.kind==='shepherd')a.ecoLinks=ecoLinks(g,a)
}
function ecoFace(e,target){e.dir=Math.atan2(target.y-e.y,target.x-e.x)}
function ecoStep(e,g,dt){
 if(!ecoKind(e))return false;
 if(!ecoEnabled(g)){ecoCancel(e,g);e.ecoLinks=[];return true}
 const c=e.ecoCast;if(c){
  if(e.kind==='surgeon'&&!ecoCanRaise(g,e,c.corpse)||e.kind==='shepherd'&&!c.targets.some(a=>ecoLinkValid(g,e,a))){ecoCancel(e,g);return true}
  if(g.t>=c.until){
   delete e.ecoCast;e.ecoReleaseAt=g.t;
   if(e.kind==='surgeon'){if(ecoRaise(g,e,c.corpse))e.ecoReady=g.t+ECO.raiseCooldown;else e.ecoReady=g.t+1.8}
   else{e.ecoLinks=c.targets.filter(a=>ecoLinkValid(g,e,a)).map(target=>({target,until:g.t+ECO.linkDuration}));e.ecoReady=g.t+ECO.linkDuration+ECO.linkCooldown}
  }
  return true
 }
 if(g.t>= (e.ecoReady??0)){
  if(e.kind==='surgeon'&&!g.enemies.some(a=>a.hp>0&&a.ecoRaised)){
   const q=(g.ecoCorpses??[]).filter(q=>q.until>g.t+ECO.raiseWind&&dist(e,q)<=ECO.raiseSearch&&clearPath(e,q,e.r)).sort((a,b)=>dist(e,a)-dist(e,b))[0];
   if(q){ecoFace(e,q);if(dist(e,q)<=ECO.raiseReach){e.ecoCast={corpse:q,at:g.t,until:g.t+ECO.raiseWind};sfx('warning');return true}
    const d=Math.min(e.speed*dt,Math.max(0,dist(e,q)-ECO.raiseReach*.75));move(e,Math.cos(e.dir)*d,Math.sin(e.dir)*d,e.r);return true}
  }
  if(e.kind==='shepherd'){
   const targets=g.enemies.filter(a=>ecoLinkValid(g,e,a)).sort((a,b)=>dist(e,a)-dist(e,b)).slice(0,2);
   if(targets.length&&dist(g.p,e)<300){ecoFace(e,targets[0]);e.ecoCast={targets,at:g.t,until:g.t+ECO.linkWind};sfx('warning');return true}
  }
 }
 // Both support types deliberately keep a small buffer; they neither stun
 // the player nor inflict unavoidable touch damage.
 if(dist(e,g.p)>95)chase(e,g.p,dt);
 return true
}
function ecoInterruptDamage(e,g,kind,dmg){if(ecoKind(e)&&e.ecoCast&&dmg>=12)ecoCancel(e,g,1.3)}

const ecoFxArt=typeof Image==='function'?new Image():null;if(ecoFxArt)ecoFxArt.src='ecosystem-effects.png?v=024ecosystem';
function ecoFxReady(){return !!(ecoFxArt?.complete&&ecoFxArt.naturalWidth===768&&ecoFxArt.naturalHeight===384)}
function ecoStamp(row,frame,x,y,w,h,alpha=1,a=0){
 if(!ecoFxReady()||alpha<=0)return;ctx.save();ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(ecoFxArt,frame*192,row*192,192,192,-w/2,-h/2,w,h);ctx.restore()
}
function drawEcosystemGround(g){
 if(!ecoEnabled(g))return;
 for(const q of g.ecoCorpses??[]){
  const surgeon=g.enemies.find(a=>a.hp>0&&a.ecoCast?.corpse===q);
  const u=surgeon?clamp((g.t-surgeon.ecoCast.at)/ECO.raiseWind,0,1):0,frame=surgeon?(u<.36?0:u<.74?1:2):0;
  ecoStamp(0,frame,q.x,q.y-9,54+(surgeon?u*18:0),54+(surgeon?u*18:0),surgeon?.98:Math.min(.78,(q.until-g.t)*.65))
 }
 for(const q of g.ecoFx??[]){const u=clamp((g.t-q.at)/.5,0,1);ecoStamp(0,u<.28?2:3,q.x,q.y-10,67,67,1-u)}
}
function drawEcosystemAir(g){
 if(!ecoEnabled(g))return;
 for(const s of g.enemies){
  if(s.hp<=0)continue;
  if(s.ecoRaised){ecoStamp(0,2,s.x-Math.cos(s.dir||0)*6,s.y-17,26,26,.88);continue}
  if(s.kind!=='shepherd')continue;
  const cast=s.ecoCast,links=cast?(cast.targets??[]).filter(a=>ecoLinkValid(g,s,a)).map(target=>({target,until:cast.until})):ecoLinks(g,s);
  for(const q of links){
   const e=q.target,dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
   const u=cast?clamp((g.t-cast.at)/ECO.linkWind,0,1):1,phase=cast?(u<.45?0:1):q.until-g.t<.45?3:2;
   // This is a genuine authored organ cable between exact live endpoints.
   // Native sprite height is preserved while length follows the real tether.
   if(d>12)ecoStamp(1,phase,(s.x+e.x)/2,(s.y+e.y)/2-12,Math.max(28,d*1.04),Math.min(86,Math.max(42,d*.48)),cast?.52+.37*u:.98,a)
  }
 }
}
function ecoBodyFrame(e,s,t){
 const a=e.kind==='surgeon'?0:8,c=e.ecoCast;
 if(c){const u=clamp((t-c.at)/(c.until-c.at),0,1);return a+4+(u<.18?0:u<.52?1:u<.82?2:3)}
 if(t-(e.ecoReleaseAt??-10)<.24)return a+7;
 const state=s.ecoGait??={x:e.x,y:e.y,last:t,d:0};
 const d=Math.hypot(e.x-state.x,e.y-state.y);if(d>.1){if(d<40)state.d+=d;state.last=t}
 state.x=e.x;state.y=e.y;
 return t-state.last>.13?a+4:a+(Math.floor(state.d/(e.kind==='surgeon'?10:13))%4)
}

