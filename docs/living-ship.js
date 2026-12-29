'use strict';
// A single discharge per completed system. No persistent data or additional timers in saves.
const livingShip=(()=>{
 const art=typeof Image==='function'?new Image():null;
 if(art)art.src='living-stations.png?v=027';
 const sites=[
  [2,744,375,'Транзит','Север реактора → медблок или склад · −12 рассудка'],
  [1,1160,585,'Живой ход','Восток медблока или север склада → центр · −12 HP за общий проход'],
  [1,497,311,'Карантин','Северо-запад медблока · убрать фантомов и метки, +24 рассудка · −8 HP'],
  [1,497,311,'Экстрактор','Северо-запад медблока · поглотить до двух фантомов · +10 HP и +8 за каждого · −12 рассудка'],
  [0,980,635,'Турель','Центр, южнее маяка · залп по пяти целям · −12 рассудка'],
  [0,980,635,'Магнит','Центр, южнее маяка · срыв атак и очистка от снарядов · −8 HP']
 ];
 const systems=['reactor','med','cargo'];
 function index(key,r){return systems.indexOf(key)*2+Number(r.choice==='alt')}
 function site(id,deck){
  const [d,x,y]=id===1&&deck===3?[3,741,337]:sites[id];
  return worldPoint(d,{deck:d,x,y,r:36})
 }
 function hint(key,alt){const id=systems.indexOf(key)*2+Number(alt);return sites[id][3]+': '+sites[id][4]}
 function available(g){return ordinaryTwinRun(g)&&!(g.boss?.hp>0)&&!hasLivingElder(g)&&!(g.secretBoss?.hp>0)&&!labProtected(g)&&!shipWorld?.lab?.locked}
 function stations(g){
  const routes=g.mission?.routes;
  return systems.filter(k=>routes?.[k]?.poweredAt!=null).map(k=>routes[k])
 }
 function power(g){
  const m=g.mission;if(!m?.routes)return;
  for(const key of systems){
   const r=m.routes[key];
   if(!r.choice||r.poweredAt!=null||!(key==='reactor'?m.reactorRewarded:m[key]))continue;
   r.device=index(key,r);r.poweredAt=g.t;
   const title=sites[r.device][3];
   missionNotice(g,title+' · одно применение · см. паузу')
  }
 }
 function summary(g){
  const rows=stations(g).map(r=>{
   const [,,,title,note]=sites[r.device];
   return title+' · '+(r.spent?'использовано':!available(g)?'недоступно в бою с боссом':note)
  });
  return rows.length?'<p class="statNote">'+rows.join('<br>')+'</p>':''
 }
 function landing(g,id){
  const coords=[[723,566],[800,570],[740,580],[756,450]][id];
  for(const [dx,dy] of [[0,0],[90,0],[-100,30],[0,95],[100,-80]]){
   const q=worldPoint(id,{x:coords[0]+dx,y:coords[1]+dy});
   if(shipWorld.zone(q.x,q.y)!==id||ordinaryBlocked(q.x,q.y,R+10))continue;
   if(g.enemies.some(e=>e.hp>0&&dist(e,q)<Math.max(205,e.r+150))||g.hostileShots.some(b=>dist(b,q)<200))continue;
   if([g.hunter,...g.ghosts,...g.visions,...g.acidPools,g.anomaly,g.pool,g.shipEvent].some(e=>e&&dist(e,q)<(e.r||35)+90))continue;
   if(Object.keys(escapeSites).some(k=>{const s=escapePoint(k);return dist(q,s)<s.r+24}))continue;
   if(systems.some(k=>dist(q,missionRoutePoint(k))<75))continue;
   return q
  }
  return null
 }
 function choices(g,id,q){
  const hostiles=()=>targets(g,q,300).filter(e=>ordinarySynergyTarget(e)&&e.state!=='charge');
  const hp=price=>g.p.hp>price?'':'Не хватает HP';
  const mind=()=>g.sanity>=12?'':'Нужно 12 рассудка';
  if(id<=1)return (id?[0]:[1,3]).map(d=>{
   const to=landing(g,d);
   return {name:'Перейти · '+decks[d].name,reason:(id?hp(12):mind())||(!to?'Выход занят':''),act(){
    if(id)g.p.hp-=12;else setSanity(g,g.sanity-12);
    Object.assign(g.p,to);g.nav=null;g.stationHold=0;g.dashLeft=0;g.dashEnd=g.t;
    g.transitAt=g.t;g.zoneSlow=1;g.mission.holding=null;g.mission.hold=0;
    // shipStep performs normal first-visit bookkeeping next frame.
    g.liveArrival={...to,at:g.t,id}
   }}
  });
  if(id===2)return [{name:'Очистить сознание',reason:hp(8)||(g.sanity>=g.maxSanity&&!g.ghosts.length&&!g.visions.length&&!g.hunter?'Угроз нет':''),act(){
   g.p.hp-=8;g.ghosts=[];g.visions=[];setSanity(g,g.sanity+24)
  }}];
  if(id===3){
   const victims=g.ghosts.filter(o=>o.until>g.t).slice(0,2),gain=Math.min(Math.max(0,g.maxHp-g.p.hp),10+8*victims.length);
   return [{name:'Извлечь · +'+gain+' HP',reason:mind()||(!gain?'Здоровье полное':''),act(){
    g.ghosts=g.ghosts.filter(o=>!victims.includes(o));setSanity(g,g.sanity-12);g.p.hp+=gain
   }}]
  }
  if(id===4){
   const list=targets(g,q,300).filter(ordinarySynergyTarget).slice(0,5);
   return [{name:'Огонь · целей: '+list.length,reason:mind()||(!list.length?'Нет целей в радиусе 300':''),act(){
    setSanity(g,g.sanity-12);
    for(const e of list){
     if(!canTargetEnemy(g,e))continue;
     g.arcs.push({x:q.x,y:q.y,tx:e.x,ty:e.y,sourceOffset:-30,hitOffset:-12,life:.46,duration:.46});
     damageEnemy(e,48,'battery',Math.atan2(e.y-q.y,e.x-q.x))
    }
   }}]
  }
  const foes=hostiles(),shots=g.hostileShots.filter(b=>!b.ishBoss&&dist(q,b)<=300&&clearPath(q,b,2));
  return [{name:'Сброс · врагов: '+foes.length+' · снарядов: '+shots.length,reason:hp(8)||(!(foes.length+shots.length)?'Нет целей в радиусе 300':''),act(){
   g.p.hp-=8;g.hostileShots=g.hostileShots.filter(b=>!shots.includes(b));
   for(const e of foes){
    cancelEnemyMelee(e,g);if(typeof ecoCancel==='function')ecoCancel(e,g,2);
    if(e.state==='windup'){e.state='chase';e.wind=0;e.mirages=[];e.cd=1}
    if(e.jammer)e.pulseAt=0;
    e.stunUntil=Math.max(e.stunUntil||0,g.t+1.8)
   }
  }}]
 }
 function offer(g,r,q){
  const id=r.device,token={};g.liveDialog=token;mode='missionChoice';clearInput();visibleGame(false);overlay.scrollTop=0;
  panel.classList.add('levelMenu');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  html('<div class="levelInfo stationTitle">ОДНО ПРИМЕНЕНИЕ · ПО ЖЕЛАНИЮ</div><h2>'+sites[id][3]+'</h2>'+choiceSanityGauge(g)+'<p>'+sites[id][4]+(id===4?' · база 48, радиус 300':id===5?' · оглушение 1,8 с, кроме тарана, радиус 300':'')+'</p>');
  function close(i){
   if(game!==g||g.liveDialog!==token||mode!=='missionChoice'||g.p.hp<=0)return;
   const selected=i==null?null:choices(g,id,q)[i];
   if(i!=null&&(!selected||selected.reason||r.spent||!available(g)||!missionRouteInRange(g,q)))return;
   g.liveDialog=null;r.away=true;
   if(selected){r.spent=true;r.usedAt=g.t;selected.act();missionRouteMessage(g,sites[id][3]+' · заряд исчерпан')}
   panel.classList.remove('levelMenu');panel.removeAttribute?.('role');panel.removeAttribute?.('aria-modal');resume();updateHud()
  }
  choices(g,id,q).forEach((a,i)=>{const b=btn(a.name+(a.reason?' · '+a.reason:''),()=>close(i),true);b.disabled=!!a.reason});
  btn('Уйти без затрат',()=>close(null)).className='skip'
 }
 function step(g){
  if(mode!=='playing'||!g.mission||!ordinaryTwinRun(g))return;
  power(g);if(!available(g)||g.dashActive||g.xp>=g.xpNeed)return;
  for(const r of stations(g)){
   const q=site(r.device,g.deck);
   if(dist(g.p,q)>q.r+24)r.away=false;
   if(!r.away&&!r.spent&&missionRouteInRange(g,q)){offer(g,r,q);return}
  }
 }
 function stamp(i,q,w,h,alpha,y=0){
  ctx.globalAlpha=alpha;ctx.drawImage(art,i%4*128,Math.floor(i/4)*128,128,128,q.x-w/2,q.y-h+y,w,h)
 }
 function draw(g){
  if(!art?.complete||art.naturalWidth!==512||!g.mission||!ordinaryTwinRun(g)||labProtected(g))return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const r of stations(g)){
   const id=r.device;
   for(const d of id===1?[1,3]:[sites[id][0]]){
    const q=site(id,d);if(!visibleRect(q.x-100,q.y-116,q.x+100,q.y+66))continue;
    const u=clamp((g.t-r.poweredAt)/2.6,0,1),alive=!r.spent&&available(g);
    const pulse=missionRouteReduced?.matches?0:Math.sin(g.t*2.3);
    stamp(id%2?13:12,q,80+u*52,46+u*26,u*(alive?.48:.14),33);
    stamp(alive?id:id+6,q,72,76,(.45+.55*u)*(alive?1:.5),16);
    if(typeof missionUI!=='undefined')missionUI.mark(q,74,r.spent?5:alive?15:4,'Использовать станцию',alive&&!r.away&&missionRouteInRange(g,q));
    if(alive){
     stamp(id%2?13:12,q,47,45,.16+.08*pulse,-10);
     ctx.globalAlpha=1;if(typeof missionUI==='undefined')missionRouteMarker(sites[id][3]+' · 1',q.x,q.y-72,id%2?'#e4b5cd':'#abd9ec')
    }
    const age=g.t-r.usedAt;
    if(age<.75)stamp(id===4?15:14,q,70+age*60,74+age*70,1-age/.75,10)
   }
  }
  const a=g.liveArrival;if(a&&g.t-a.at<.72)stamp(a.id?13:12,a,110,110,1-(g.t-a.at)/.72,24);
  ctx.restore()
 }
 return {step,draw,summary,hint,site,landing}
})();
