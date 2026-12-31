'use strict';
// Reuse a scheduled basic spawn and its XP. No extra rolls or independent spawn timer.
const powerLoop=(()=>{
 const windows=[0,19,40,78,101,127];
 const allowed=g=>ordinaryTwinRun(g)&&!labProtected(g)&&!g.boss&&!hasLivingElder(g)&&!g.secretBoss;
 const target=e=>ordinarySynergyTarget(e)&&!e.missionRoute&&!e.jammer&&
  ['fast','grunt','brood','leech','shellback','spitter','charger','carrier','whisperer'].includes(e.kind);
 function split(g,e,room){
  if(!e||!['fast','grunt'].includes(e.kind)||room<3||!allowed(g)||g.encounters?.active)return;
  const slot=windows.findIndex(t=>g.t>=t&&g.t<t+9);
  if(slot<0||g.lastPack===slot)return;
  const p=g.p,angle=Math.atan2(e.y-p.y,e.x-p.x);
  // A shallow wedge, entirely on walkable floor, with clear approach lanes.
  for(let turn=0;turn<12;turn++){
   const a=angle+turn*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a);
   const spots=[0,-1,1].map(side=>{
    const d=292+Math.abs(side)*34;
    return {x:p.x+d*dx-side*42*dy,y:p.y+d*dy+side*42*dx}
   });
   if(spots.some(q=>ordinaryBlocked(q.x,q.y,10)||labOverlap(q.x,q.y,12)||!clearPath(p,q,10)||
     g.enemies.some(b=>b!==e&&b.hp>0&&dist(q,b)<b.r+18)))continue;
   const xp=enemyCrystalValue(e,g),hp=18+Math.floor(g.t/20);
   const pack=[e,enemy('brood',spots[1]),enemy('brood',spots[2])];
   const credit={claimed:false};
   pack.forEach((unit,i)=>Object.assign(unit,spots[i],{kind:'brood',fast:false,pack:credit,
    hp,max:hp,speed:138+4*i,damage:5,r:8,xp:Math.floor(xp/3)+(i<xp%3?1:0)}));
   g.lastPack=slot;
   return
  }
 }
 function active(g){return g.powerLoop?.until>g.t&&allowed(g)}
 function killed(g,e){
  if(!target(e)||!allowed(g))return;
  const state=g.powerLoop??={recent:[],ready:0,until:0};
  if(g.t<state.ready)return;
  state.recent=state.recent.filter(t=>g.t-t<=5);
  state.recent.push(g.t);
  if(state.recent.length<3)return;
  state.recent=[];state.until=g.t+4;state.ready=g.t+18
 }
 function draw(g){
  if(!active(g))return;
  const left=g.powerLoop.until-g.t,u=4-left,p=g.p;
  const still=typeof feedbackReducedMotion==='function'&&feedbackReducedMotion();
  if(!still&&u<.36&&typeof weaponCinemaStamp==='function')
   weaponCinemaStamp('mechanical',3,Math.floor(u/.09),p.x,p.y-18,0,52+u*48,.68*(1-u/.36));
  if(typeof feedbackPlayerLabel==='function')
   feedbackPlayerLabel(p.x,p.y-91,'РАЗГОН '+Math.ceil(left)+'с','#83e7cf',Math.min(u<1?.96:.74,left*4))
 }
 return {split,killed,active,draw,factor:(g,e)=>target(e)&&active(g)?1.45:1}
})();