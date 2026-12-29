'use strict';
// Post-extraction objective. Nothing is written while the carrier is alive on board.
const echoVault=(()=>{
 const key='necronaut.echo.v1',art=typeof Image==='function'?new Image():null;
 if(art)art.src='echo-vault.png?v=028';
 const box={deck:0,x:540,y:645,r:39},forks=[{x:620,y:325},{x:940,y:325}];
 const radius=74,delay=1.05;
 function eligible(g){
  return ordinaryTwinRun(g)&&g.boss?.hp<=0&&!hasLivingElder(g)&&!labProtected(g)&&
   !shipWorld?.lab?.locked&&!g.secretBoss?.hp&&escapePhase(g)==='extract'
 }
 function hint(g){
  if(!eligible(g)||g.mission.holding==='exit')return '';
  const e=g.echo;
  if(!e)return 'Юг · выход / юго-запад · чёрный ящик';
  if(e.state==='taken')return 'Запись у вас · южный шлюз';
  if(e.state==='open')return 'Заберите запись на юго-западе';
  if(e.state==='hunt')return 'Под удар · '+(e.mask===1?'северо-восток':e.mask===2?'северо-запад':'оба северных узла')+' · '+(e.mask?1:0)+'/2';
  return ''
 }
 function offer(g){
  const token=g.echoOffer={};mode='missionChoice';clearInput();visibleGame(false);overlay.scrollTop=0;
  panel.classList.add('levelMenu');
  html('<div class="levelInfo stationTitle">ПОСЛЕ ПОБЕДЫ · ДОБРОВОЛЬНО</div><h2>Чёрный ящик</h2><p>Заманите удар на каждый из двух северных резонаторов Центра. Уходите из кольца за 1 с, чтобы разбить узел, иначе получите 16 базового урона. Вернитесь за записью.</p><p>Вывоз записи открывает старт с Оком. Смерть или уход без записи — без награды. Шлюз на юге открыт. Отказ от поиска в паузе.</p>');
  function close(yes){
   if(game!==g||g.echoOffer!==token||mode!=='missionChoice')return;
   g.echoOffer=null;g.echoAway=true;
   if(yes&&eligible(g)&&missionRouteInRange(g,box))g.echo={state:'hunt',mask:0,next:g.t+.7};
   panel.classList.remove('levelMenu');resume();updateHud()
  }
  btn('Начать перехват',()=>close(true),true);
  btn('Уйти без риска',()=>close(false)).className='skip'
 }
 function tick(g){
  if(mode!=='playing'||!g.mission)return;
  const e=g.echo;
  if(!e&&g.echoAway&&dist(g.p,box)>65)g.echoAway=false;
  if(!eligible(g)||g.deck!==0||escapeInRange(g,'exit')){
   if(e){e.mark=null;e.flash=null;e.next=g.t+.7}
   return
  }
  const near=missionRouteInRange(g,box)&&!g.dashActive;
  if(!e){
   if(near&&!g.echoAway&&g.xp<g.xpNeed)offer(g);
   return
  }
  if(e.state==='open'&&near){e.state='taken';sfx('xp');missionNotice(g,'Запись на борту · к шлюзу');return}
  if(e.state!=='hunt')return;
  if(!e.mark&&g.t>=e.next){
   e.mark={x:g.p.x,y:g.p.y,at:g.t};sfx('warning')
  }
  const m=e.mark;
  if(!m||g.t<m.at+delay)return;
  e.mark=null;e.next=g.t+.72;e.flash={...m,at:g.t};
  if(dist(g.p,m)<=radius&&clearPath(m,g.p,2)&&!g.dashActive){hurt(16);return}
  forks.forEach((q,i)=>{if(dist(q,m)<=radius&&clearPath(m,q,2))e.mask|=1<<i});
  if(e.mask===3){e.state='open';sfx('xp')}
 }
 function pauseAction(g){
  if(!['hunt','open'].includes(g.echo?.state))return;
  const e=g.echo;
  btn('Прекратить перехват · без записи',()=>{
   if(game!==g||g.echo!==e||mode!=='paused')return;
   g.echo={state:'abandoned'};pause()
  })
 }
 function bank(g,win){
  if(!win||g.echo?.state!=='taken'||!g.mission?.escaped||g.p.hp<=0||g.qaAttempt||g.labAttack||g.labShip||g.labWeapon||g.labBoss||g.labBestiary)return;
  try{
   if(localStorage.getItem(key)!=='1')localStorage.setItem(key,'1');
   g.echoSaved=true
  }catch{g.echoSaved=false}
 }
 function stamp(i,q,size,offset=0,alpha=1){
  ctx.globalAlpha=alpha;
  ctx.drawImage(art,i%4*128,Math.floor(i/4)*128,128,128,q.x-size/2,q.y-size/2+offset,size,size)
 }
 function draw(g,foreground=false){
  if(!art?.complete||art.naturalWidth!==512||!eligible(g)||g.deck!==0)return;
  const e=g.echo;
  if(e?.state==='abandoned'||e?.state==='taken')return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(!foreground){
  stamp(e?.state==='open'?1:0,box,73,-15);
  if(typeof missionUI!=='undefined')missionUI.mark(box,65,e?.state==='hunt'?4:8,e?.state==='open'?'Забрать запись':'Изучить ящик',e?.state!=='hunt'&&!g.echoAway&&missionRouteInRange(g,box));
  else missionRouteMarker(e?.state==='open'?'Забрать запись':'Чёрный ящик',box.x,box.y-61,'#ffdc8d');
  if(e?.state==='hunt'){
   forks.forEach((q,i)=>{
    const done=e.mask&(1<<i);
    stamp(done?3:2,q,76,-21);
    if(typeof missionUI!=='undefined')missionUI.mark(q,90,done?5:15);
    else missionRouteMarker(done?'Снят':'Под удар',q.x,q.y-90,done?'#aacbbc':'#ffce83')
   });
  }
  }else if(e?.state==='hunt'){
   if(e.mark){
    const u=clamp((g.t-e.mark.at)/delay,0,1);
    stamp(4+Math.min(2,Math.floor(u*3)),e.mark,radius*2.35,0,.62+.35*u);
    stamp(8,e.mark,35,49,.86)
   }
  }
  if(foreground&&e?.flash&&g.t-e.flash.at<.28)stamp(7,e.flash,radius*2.35,0,1-(g.t-e.flash.at)/.28);
  ctx.restore()
 }
 return {box,forks,hint,tick,bank,pauseAction,draw,key}
})();
