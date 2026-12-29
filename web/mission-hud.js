'use strict';
const missionUI=(()=>{
 const sheet=typeof Image==='function'?new Image():null;
 if(sheet)sheet.src='mission-icons.png?v=036';
 const keys=['reactor','med','cargo'];
 const names=['Реактор','Медблок','Груз'];
 const glyph=(id,size=20)=>'<i aria-hidden="true" style="--size:'+size+'px;background-position:'+id%4*100/3+'% '+Math.floor(id/4)*100/3+'%"></i>';
 function rows(g){
  const m=g.mission,done=escapeSystems(g);
  return keys.map((key,i)=>{
   const r=m.routes?.[key]||{},alt=r.choice==='alt';
   const item=(icon,value,tip)=>({key,name:names[i],icon,value,tip,alt,done:done[key],choice:r.choice});
   if(done[key])return item(i,'✓','Готово');
   if(i===0){
    if(m.reactorAt!=null)return item(12,Math.ceil(m.reactorAt-g.t)+'с','Идёт прогрев, можно уйти');
    if(alt)return item(14,(r.deposited||0)+'/3',r.stage==='available'?'Подойдите к сердцу на севере':r.carried?'Верните осколки к сердцу · с собой '+r.carried:'Уничтожьте отмеченных врагов и соберите осколки');
    return item(0,Object.keys(m.relays).length+'/3','Активируйте три реле на севере корабля');
   }
   if(i===1){
    if(alt)return item(14,r.stage==='carrying'?'→':'0/1',r.stage==='carrying'?'Доставьте образец к северной консоли':'Возьмите образец на юге медблока');
    const pods=Object.keys(m.pods).length;
    if(pods<2)return item(1,pods+'/2','Вскройте капсулы в западном отсеке');
    return medWaveReady(m)?item(8,'→','Заберите коды у северной консоли'):item(6,m.podDefeated+'/3','Уничтожьте отмеченных заражённых');
   }
   if(m.carryingCell)return item(2,'→','Установите ячейку у южного шлюза в Центре');
   if(alt&&r.stage==='combat')return item(6,r.kills+'/3','Уничтожьте охрану склада');
   if(alt&&r.stage!=='pickup')return item(10,'0/1','Взломайте восточное хранилище');
   return item(2,'0/1',alt?'Заберите резерв на юге склада':'Возьмите ячейку в восточном отсеке');
  })
 }
 function destination(g){
  if(g.secretBoss?.hp>0)return 'V-07 · шлюз заперт';
  if(g.secretLabUnlocked&&shipWorld?.lab&&dist(g.p,shipWorld.lab.entrance)<160)return 'V-07 · риск блокировки';
  switch(escapePhase(g)){
   case 'charging':return 'Прорыв через '+Math.ceil(ESCAPE.bossEarliest-g.t)+' с';
   case 'breach':return 'Прорыв в Центре';
   case 'boss':return 'Иш-Ваал';
   case 'extract':
    if(g.echo?.state==='open'&&!g.mission.holding)return 'Заберите запись';
    if(g.echo?.state==='hunt'&&!g.mission.holding)return 'Резонаторы '+(g.echo.mask?1:0)+'/2';
    return g.mission.holding==='exit'?'Выход '+Math.max(0,ESCAPE.extractHold-g.mission.hold).toFixed(1)+' с':'Южный шлюз';
   default:return ''
  }
 }
 function option(){
  const label=document.createElement('label');
  label.innerHTML='<input id="shortTasks" type="checkbox"> Компактные задания';
  const input=label.querySelector('input');
  input.checked=!!settings.compactTasks;
  input.onchange=()=>{settings.compactTasks=input.checked;save()};
  panel.append(label)
 }
 function journal(){
  if(!game?.mission||!['playing','paused','journal'].includes(mode))return;
  const g=game;
  mode='journal';clearInput();visibleGame(false);overlay.scrollTop=0;
  const body=rows(g).map(row=>{
   const a=ROUTE_ALTERNATIVES[row.key];
   const path=row.choice?a[row.choice==='alt'?'alt':'standard']:'Маршрут на выбор';
   const info=row.alt?a.benefit:a.normal+(!row.choice?' Или выберите «'+a.alt+'».':'');
   return '<p><b>'+row.name+' · '+path+' · '+row.value+'</b><br>'+row.tip+(row.done?'':'<br>'+info)+'</p>'
  }).join('');
  const lab=g.secretBoss?.hp>0?'V-07 · Победите Архонта, чтобы открыть шлюз.':g.secretLabDefeated?'Вывезите архив V-07.':g.secretCard?'Вывезите пропуск V-07.':g.secretLabUnlocked?'V-07 · при пробуждении Архонта шлюз закроется до победы.':'';
  const echo=typeof echoVault!=='undefined'?echoVault.hint(g):'';
  html('<div class="taskLog"><h2>Журнал заданий</h2><p>'+ (destination(g)||(escapePhase(g)==='boss'?'Победите Иш-Ваала':'Запустите три системы'))+'</p>'+body+
   '<p>Страж открывает медстанцию и тайник, Хор — терминал питания. Для запуска систем эти победы не нужны.</p>'+
   '<p>С 03:00 после трёх задач подойдите к прорыву в Центре. Победите Иш-Ваала и оставайтесь в южном шлюзе 2,4 с.</p>'+
   (lab?'<p>'+lab+'</p>':'')+(echo?'<p>Дополнительно · '+echo+'. Запись засчитывается при эвакуации.</p>':'')+
   livingShip.summary(g)+'</div>');
  btn('Продолжить',resume,true);btn('К паузе',pause);option();
  const log=panel.querySelector('.taskLog');
  if(log?.nodeType)panel.append(log);
  panel.querySelector('button')?.focus?.({preventScroll:true})
 }
 let last='';
 function update(g){
  const bar=$('taskBar');
  bar.hidden=!g.mission;
  if(!g.mission)return;
  bar.onclick=journal;
  const list=rows(g),small=settings.compactTasks;
  const signature=list.map(r=>[r.icon,r.value,r.alt,r.tip].join('|')).join('/')+small;
  if(signature!==last){
   last=signature;
   bar.innerHTML=list.map(r=>'<span>'+glyph(r.icon)+(small?'':'<b>'+r.name+'</b>')+(r.alt?glyph(3,14):'')+r.value+'</span>').join('');
   bar.title='Журнал заданий (J) · '+list.map(r=>r.name+' '+r.value+' · '+r.tip).join(' / ');
   bar.setAttribute('aria-label',bar.title)
  }
  const action=$('taskAction');
  const target=destination(g);
  const message=(current===g&&nearest?.tip)||(target==='Иш-Ваал'?'':target);
  if(action.textContent!==message)action.textContent=message
 }
 let current,nearest;
 const marks=[];
 function begin(g){current=g;nearest=null;marks.length=0}
 function mark(q,height,icon,tip='',ready=false){
  marks.push([q.x,q.y-height,icon]);
  if(!current||!ready||!tip||current.dashActive||labProtected(current))return;
  const distance=dist(current.p,q);
  if(!nearest||distance<nearest.distance)nearest={distance,tip}
 }
 function standard(g,id,q,state){
  const route=g.mission.routes?.[ROUTE_SITE_GROUP[id]];
  const cell={switch:0,pod:1,data:8,cell:2,socket:0,breach:6,exit:7}[q.type];
  const tip={switch:'Активировать реле',pod:'Вскрыть капсулу',data:g.mission.routes?.med?.choice==='alt'?'Передать образец':'Забрать коды',cell:'Взять ячейку',socket:'Подать питание',breach:'Начать бой',exit:'Оставаться в шлюзе'}[q.type];
  if(id==='boss'&&g.boss)return;
  mark(q,q.type==='pod'?92:70,state==='done'?5:state==='locked'?4:cell,tip,id!=='exit'&&!route?.dismissed&&state==='ready'&&escapeInRange(g,id))
 }
 function draw(g){
  if(current!==g||!sheet?.naturalWidth)return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  const size=18/scale;
  for(const [x,y,icon] of marks){
   const close=Math.abs(x-g.p.x)<size*.65+14&&Math.abs(y-g.p.y+27)<size*.55+40;
   const top=close?Math.min(y,g.p.y-72-size/2):y;
   ctx.drawImage(sheet,icon%4*32,Math.floor(icon/4)*32,32,32,Math.round(x-size/2),Math.round(top-size/2),size,size)
  }
  ctx.restore()
 }
 return {rows,update,begin,mark,standard,draw,journal,option,destination}
})();