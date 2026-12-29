'use strict';
// Run-local choices on the same ship. No persistent unlocks or separate mode.
const ROUTE_ALTERNATIVES=Object.freeze({
 reactor:Object.freeze({deck:2,x:740,y:260,r:48,row:0,size:105,label:'Живое сердце',standard:'Штатный запуск',alt:'Заражённое сердце',normal:'3 реле, затем 22 с разогрева.',benefit:'Соберите 3 осколка с отмеченных врагов и отдайте сердцу. Запуск 8 с. Биоубийство лечит 6 HP раз в 6 с; макс. рассудок −10 (мин. 50).',guards:['grunt','spitter','fast']}),
 med:Object.freeze({deck:1,x:940,y:650,r:48,row:1,size:96,label:'Опасный образец',standard:'Штатные капсулы',alt:'Перевезти образец',normal:'Откройте 2 капсулы, уничтожьте 3 заражённых, заберите коды.',benefit:'Доставьте образец к консоли, пока его охрана преследует вас. При взятии −12 рассудка, удары при перевозке дополнительно −2 (макс. −8). Один раз после пережитого удара, HP ≤35% и рассудок ≤30: +35 HP.',guards:['leech','grunt']}),
 cargo:Object.freeze({deck:3,x:1160,y:490,r:48,row:2,size:100,label:'Военное хранилище',standard:'Штатная ячейка',alt:'Резервная энергоячейка',normal:'Возьмите обычную ячейку, отнесите её к шлюзу.',benefit:'Взломайте хранилище и одолейте охрану, затем возьмите резервную ячейку в южном складе. После установки: при получении урона и рассудке ≥70 рывок готов (раз в 15 с); макс. HP −15 (мин. 40).',guards:['shellback','charger','grunt']})
});
const ROUTE_CARGO_PICKUP={deck:3,x:940,y:740,r:44,label:'Резервная ячейка'};
const ROUTE_SITE_GROUP={relay1:'reactor',relay2:'reactor',relay3:'reactor',pod1:'med',pod2:'med',med:'med',cargo:'cargo'};
const ROUTE_HEART_WARMUP=8;
function missionRouteState(g){
 if(!g?.mission)return null;
 return g.mission.routes??=Object.fromEntries(Object.keys(ROUTE_ALTERNATIVES).map(k=>[k,{choice:null,stage:'idle',queue:[],kills:0,fragments:[],carried:0,deposited:0}]));
}
function missionRoutePoint(key){const q=ROUTE_ALTERNATIVES[key];return worldPoint(q.deck,q)}
function missionRouteInRange(g,q){return g.deck===q.deck&&dist(g.p,q)<=q.r&&clearPath(g.p,q,2)}
function routeHasStandardProgress(g,key){
 const m=g.mission;
 return key==='reactor'?(Object.keys(m.relays).length||m.reactorAt!==null):key==='med'?(Object.keys(m.pods).length||m.med):m.carryingCell||m.cargo
}
function missionRouteAvailable(g,ids){
 const routes=missionRouteState(g);
 return routes?ids.filter(id=>!ROUTE_SITE_GROUP[id]||routes[ROUTE_SITE_GROUP[id]].choice!=='alt'):ids
}
function missionRouteVisualState(g,id){
 const key=ROUTE_SITE_GROUP[id],r=key&&missionRouteState(g)?.[key];
 if(r?.choice!=='alt')return null;
 if(id==='med'&&r.stage==='carrying')return 'ready';
 if(id==='med'&&r.stage==='complete')return 'done';return 'locked'
}
function missionRouteMessage(g,text){missionNotice(g,text);g.evoNotice={text,until:g.t+4};sfx('xp')}
function missionRouteClose(g,key,choice,q){
 const r=missionRouteState(g)?.[key];
 if(game!==g||mode!=='missionChoice'||!r||r.choice)return false;
 if(choice){r.choice=choice;r.stage=choice==='alt'?'available':'standard';r.dismissed=null}
 else r.dismissed={x:q.x,y:q.y,r:q.r+18,deck:q.deck};
 panel.classList.remove('levelMenu');panel.removeAttribute?.('role');panel.removeAttribute?.('aria-modal');
 resume();updateHud();return true
}
function missionRouteOffer(g,key,q){
 const routes=missionRouteState(g),r=routes?.[key],a=ROUTE_ALTERNATIVES[key];
 if(!r||r.choice||mode!=='playing'||g.dashActive||r.dismissed)return false;
 mode='missionChoice';clearInput();visibleGame(false);panel.classList.add('levelMenu');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
 html('<div class="levelInfo">АЛЬТЕРНАТИВНАЯ ЗАДАЧА</div><h2>'+decks[a.deck].name+'</h2><p>Выберите один путь. Оба засчитываются и дают 25 XP.</p>');
 const native=btn('',()=>missionRouteClose(g,key,'standard',q),true);native.className='upgrade missionRouteStandard';native.innerHTML='<strong>'+a.standard+'</strong><span>'+a.normal+'</span>';
 const altered=btn('',()=>missionRouteClose(g,key,'alt',q));altered.className='upgrade mutation missionRouteAlternative';altered.innerHTML='<strong>'+a.alt+'</strong><span>'+a.benefit+'</span>';
 if(typeof livingShip!=='undefined'){native.innerHTML+='<small>'+livingShip.hint(key,false)+'</small>';altered.innerHTML+='<small>'+livingShip.hint(key,true)+'</small>'}
 btn('Позже',()=>missionRouteClose(g,key,null,q)).className='skip';
 return true
}
function missionRouteBeforeInteraction(g,id){
 const key=ROUTE_SITE_GROUP[id],r=key&&missionRouteState(g)?.[key];if(!r)return false;
 if(!r.choice&&routeHasStandardProgress(g,key)){r.choice='standard';r.stage='standard'}
 if(r.choice)return r.choice==='alt';
 if(!r.dismissed)missionRouteOffer(g,key,escapePoint(id));
 return true
}
function missionRouteDismissChoice(){if(mode!=='missionChoice')return;const b=panel.querySelector?.('button.skip');if(b)b.click()}
function missionRouteSpawn(g,key){
 const r=missionRouteState(g)[key],a=ROUTE_ALTERNATIVES[key];
 if(g.deck!==a.deck||!r.queue.length||g.enemies.filter(e=>e.hp>0&&!e.elder&&!e.secretBoss&&!e.archonNode).length>=spawnLimit(g))return;
 const kind=r.queue[0],origin=missionRoutePoint(key),stats=enemyStats(kind,g.t,false),nav=navField(g.p);if(!nav)return;
 let point=null;
 for(const radius of [108,144,180,216,252])for(let i=0;i<16&&!point;i++){
  const angle=i*Math.PI/8,q={x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius};
  if(shipWorld.zone(q.x,q.y)!==a.deck||ordinaryBlocked(q.x,q.y,stats.r)||dist(q,g.p)<85||g.enemies.some(e=>e.hp>0&&dist(e,q)<e.r+stats.r+12))continue;
  if(nearestCell(q,stats.r,nav.d)<0)continue;point=q
 }
 if(!point)return;
 const e=enemy(kind,point,true);
 if(e){e.missionPod=true;e.missionRoute=key;r.queue.shift();sfx('warning')}
}
function missionRouteKilled(g,e,kind){
 const routes=g.mission?.routes;if(!routes)return false;
 const key=e.missionRoute,r=routes[key];
 if(r&&e.missionPod){
  if(e.routeKillCounted)return true;
  e.routeKillCounted=true;r.kills++;
  if(key==='reactor'&&r.stage==='combat'){
   let q={x:e.x,y:e.y};const n=navField(g.p)?.d;
   if(ordinaryBlocked(q.x,q.y,R)||!n||nearestCell(q,R,n)<0)q=missionRoutePoint(key);
   r.fragments.push({x:q.x,y:q.y});missionNotice(g,'Осколок сердца · подберите его')
  }
  if(key==='cargo'&&r.stage==='combat'&&r.kills>=ROUTE_ALTERNATIVES.cargo.guards.length&&!r.queue.length){r.stage='pickup';missionRouteMessage(g,'Охрана уничтожена · резервная ячейка в южном складе')}
  return true
 }
 const heart=routes.reactor;
 if(heart.stage==='complete'&&g.t>=(heart.healAt||0)&&g.p.hp>0&&g.p.hp<g.maxHp&&!e.elder&&!e.mini&&!e.secretBoss&&!e.archonNode&&!e.missionPod&&biologicalWeapon(g,kind)){
  const gain=Math.min(6,g.maxHp-g.p.hp);g.p.hp+=gain;heart.healAt=g.t+6;g.evoNotice={text:'Сердце · +'+gain+' HP',until:g.t+2};sfx('xp')
 }
 return false
}
function missionRouteHurt(g){
 const routes=g.mission?.routes;if(!routes||g.p.hp<=0)return;
 const med=routes.med,cargo=routes.cargo;
 if(med.stage==='carrying'&&(med.exposure||0)<8){const loss=Math.min(2,8-(med.exposure||0));med.exposure=(med.exposure||0)+loss;setSanity(g,g.sanity-loss)}
 if(med.stage==='complete'&&!med.reserveUsed&&g.p.hp<=g.maxHp*.35&&sanityPoints(g)<=30){
  med.reserveUsed=true;const gain=Math.min(35,g.maxHp-g.p.hp);g.p.hp+=gain;g.evoNotice={text:'Образец · +'+gain+' HP',until:g.t+3};sfx('xp')
 }
 if(cargo.stage==='complete'&&sanityPoints(g)>=70&&g.dashCd>0&&g.t>=(cargo.dashAt||0)){
  cargo.dashAt=g.t+15;g.dashCd=0;g.evoNotice={text:'Резерв · рывок готов',until:g.t+2};sfx('xp')
 }
}
function missionRouteReactorReady(g){
 const r=g.mission?.routes?.reactor;if(r?.choice!=='alt'||r.stage!=='warming')return;
 r.stage='complete';g.maxSanity=Math.max(50,g.maxSanity-10);setSanity(g,g.sanity)
}
function missionRouteSocket(g){
 const r=g.mission?.routes?.cargo;if(r?.choice!=='alt'||r.stage!=='carrying')return;
 r.stage='complete';g.maxHp=Math.max(40,g.maxHp-15);g.p.hp=Math.min(g.p.hp,g.maxHp)
}
function missionRouteTick(g){
 if(!g.mission||!shipWorld||g.qaAttempt||g.labBoss||g.labShip||g.labAttack||g.labBestiary||g.labWeapon||escapePhase(g)!=='systems')return;
 const m=g.mission,routes=missionRouteState(g);
 for(const key of Object.keys(routes||{})){
  const r=routes[key],a=ROUTE_ALTERNATIVES[key],q=missionRoutePoint(key);
  if(r.dismissed&&(g.deck!==r.dismissed.deck||dist(g.p,r.dismissed)>r.dismissed.r))r.dismissed=null;
  if(!r.choice&&routeHasStandardProgress(g,key)){r.choice='standard';r.stage='standard'}
  if(!r.choice&&missionRouteInRange(g,q)&&!g.dashActive){missionRouteOffer(g,key,q);if(mode!=='playing')return}
  if(r.choice!=='alt')continue;
  if(r.stage==='available'&&missionRouteInRange(g,q)&&!g.dashActive){
   r.stage=key==='med'?'carrying':'combat';r.queue=[...a.guards];
   if(key==='med'){setSanity(g,g.sanity-12);r.exposure=0;missionRouteMessage(g,'Образец взят · доставьте к консоли')}
   else missionRouteMessage(g,key==='reactor'?'Уничтожьте отмеченных врагов · соберите осколки':'Тревога · уничтожьте охрану');
  }
  if(r.stage==='combat'||r.stage==='carrying')missionRouteSpawn(g,key);
  if(key==='reactor'&&r.stage==='combat'){
   for(const f of r.fragments)if(!f.collected&&dist(g.p,f)<=34&&clearPath(g.p,f,2)&&!g.dashActive){f.collected=true;r.carried++;sfx('xp')}
   r.fragments=r.fragments.filter(f=>!f.collected);
   if(r.carried&&missionRouteInRange(g,q)&&!g.dashActive){
    r.deposited+=r.carried;r.carried=0;
    if(r.deposited===a.guards.length){r.stage='warming';m.reactorAt=g.t+ROUTE_HEART_WARMUP;missionRouteMessage(g,'Сердце запущено · 8 с, уходите')}
    else missionRouteMessage(g,'Осколки в сердце · '+r.deposited+'/3')
   }
  }
  if(key==='med'&&r.stage==='carrying'&&missionRouteInRange(g,escapePoint('med'))&&!g.dashActive){
   r.stage='complete';r.queue=[];m.med=true;g.xp+=ESCAPE.taskXP;missionRouteMessage(g,'Образец доставлен · коды и +25 XP')
  }
  if(key==='cargo'&&r.stage==='pickup'&&missionRouteInRange(g,worldPoint(3,ROUTE_CARGO_PICKUP))&&!g.dashActive){
   r.stage='carrying';m.carryingCell=true;missionRouteMessage(g,'Резервная ячейка взята · отнесите к шлюзу')
  }
 }
}
function missionRouteLabel(g,key,normal){
 const r=g.mission?.routes?.[key];if(r?.choice!=='alt')return normal;
 if(key==='reactor'){
  if(r.stage==='combat')return 'Сердце '+r.deposited+'/3'+(r.carried?' · несёте '+r.carried:'');
  if(r.stage==='available')return 'Сердце: подойти';
  return normal
 }
 if(key==='med')return r.stage==='carrying'?'Образец → консоль':r.stage==='available'?'Образец: подойти':normal;
 return r.stage==='combat'?'Охрана '+r.kills+'/3':r.stage==='pickup'?'Резерв: южный склад':r.stage==='available'?'Склад: подойти':normal
}
function missionRouteHint(g){
 const routes=g.mission?.routes,key=Object.keys(ROUTE_ALTERNATIVES).find(k=>ROUTE_ALTERNATIVES[k].deck===g.deck),r=routes?.[key];if(!r||r.choice!=='alt')return '';
 if(r.stage==='available')return key==='reactor'?'Сердце · север реактора':key==='med'?'Образец · юг медблока':'Склад · восток грузового';
 if(key==='reactor'&&r.stage==='combat')return r.carried?'Отнесите осколки к сердцу':r.fragments.length?'Подберите упавшие осколки':'Уничтожьте отмеченных врагов';
 if(key==='med'&&r.stage==='carrying')return 'Несите образец к консоли';
 if(key==='cargo'&&r.stage==='combat')return 'Уничтожьте охрану';
 if(key==='cargo'&&r.stage==='pickup')return 'Возьмите резервную ячейку';
 return ''
}
function missionRouteSummary(g){
 const routes=g.mission?.routes;if(!routes)return '';
 const rows=Object.entries(routes).filter(([k,r])=>r.choice).map(([k,r])=>ROUTE_ALTERNATIVES[k][r.choice==='alt'?'alt':'standard']+(r.stage==='complete'&&r.choice==='alt'?' · '+(k==='reactor'?'биоубийство +6 HP / 6с, макс. рассудок −10':k==='med'?(r.reserveUsed?'резерв лечения использован':'резерв лечения +35 HP'):'урон при рассудке ≥70: рывок готов / 15с, макс.HP −15'):''));return rows.length?'<p class="statNote">Маршруты: '+rows.join('<br>')+'</p>':''
}
const missionRouteReduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const missionRouteArt=typeof Image==='function'?new Image():null;
if(missionRouteArt)missionRouteArt.src='objective-alternatives.png?v=021routes';
function missionRouteArtReady(){return !!(missionRouteArt?.complete&&missionRouteArt.naturalWidth===480&&missionRouteArt.naturalHeight===480)}
function missionRouteStamp(row,phase,x,y,size,alpha=1,breath=1){
 if(!missionRouteArtReady())return false;
 ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(missionRouteArt,phase*160,row*160,160,160,x-size/2,y-size*.8*breath,size,size*breath);ctx.restore();return true
}
function missionRouteMarker(text,x,y,color='#b5e3c9'){
 ctx.save();ctx.font='bold '+Math.max(14,Math.round(10/scale))+'px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';const w=ctx.measureText(text).width+10;rect(x-w/2,y-17,w,20,'#132128');ctx.fillStyle=color;ctx.fillText(text,x,y-2);ctx.restore()
}
function drawMissionAlternatives(g){
 if(!g.mission||g.qaAttempt||!shipWorld)return;
 const routes=missionRouteState(g);
 for(const [key,a] of Object.entries(ROUTE_ALTERNATIVES)){
  const q=missionRoutePoint(key),r=routes[key],ended=r.stage==='complete',active=r.choice==='alt';
  if(visibleRect(q.x-70,q.y-115,q.x+70,q.y+35)){
   const phase=ended||r.stage==='warming'||r.stage==='pickup'?2:active&&r.stage!=='available'?1:0;
   const breath=phase===1&&key!=='cargo'&&!missionRouteReduced?.matches?1+.035*Math.sin(g.t*4):1;
   missionRouteStamp(a.row,phase,q.x,q.y,a.size,r.choice==='standard'?.45:1,breath);
   if(typeof missionUI!=='undefined'){
    const ready=!r.choice||active&&(r.stage==='available'||key==='reactor'&&r.carried>0);
    const icon=ended?5:r.choice==='standard'?4:r.stage==='warming'?12:!r.choice?3:[14,14,10][a.row];
    missionUI.mark(q,a.size*.82,icon,r.carried?'Передать осколки':'Выбрать маршрут',ready&&!r.dismissed&&missionRouteInRange(g,q))
   }else if(!r.choice||active&&!ended){const status=!r.choice?' · выбор':r.stage==='combat'?' · бой':r.stage==='warming'?' · запуск':r.stage==='carrying'?' · взят':'';missionRouteMarker(a.label+status,q.x,q.y-a.size*.82,active?'#e4b7a0':'#b5e3c9')}
  }
  if(key==='reactor'&&r.stage==='combat')for(const f of r.fragments){if(!visibleRect(f.x-20,f.y-30,f.x+20,f.y+20))continue;fxSprite('shard',f.x,f.y-12,3,Math.sin(g.t*3)*.2,'venom');typeof missionUI!=='undefined'?missionUI.mark(f,34,14,'Взять осколок',dist(g.p,f)<=34&&clearPath(g.p,f,2)):missionRouteMarker('Осколок',f.x,f.y-32,'#d7b1e6')}
  if(key==='cargo'&&r.stage==='pickup'){const p=worldPoint(3,ROUTE_CARGO_PICKUP);if(visibleRect(p.x-45,p.y-80,p.x+45,p.y+25)){missionRouteStamp(2,2,p.x,p.y,72);typeof missionUI!=='undefined'?missionUI.mark(p,66,2,'Взять резерв',missionRouteInRange(g,p)):missionRouteMarker('Резервная ячейка',p.x,p.y-65,'#efcb8c')}}
 }
}
function drawMissionAlternativeCarry(g){
 const r=g.mission?.routes;if(r?.med.stage==='carrying')missionRouteStamp(1,2,g.p.x+30,g.p.y-4,38);
 if(r?.reactor.carried)fxSprite('shard',g.p.x+28,g.p.y-22,2.5,0,'venom');
}
