'use strict';
const voyageLog=(()=>{
 const key='necronaut.voyages',legacy='necronaut.echo.v1';
 const cards=[
  ['coil','Дуговой разряд','Цепь и оглушение','Эвакуация с тремя штатными системами'],
  ['disc','Возвратный диск','Пробивает строй на обратном пути','Выберите арсенал и эвакуируйтесь'],
  ['abyss','Око Бездны','Биологический удар по группе','Вывезите запись чёрного ящика'],
  ['pulse','Приливная волна','Отбрасывание вблизи, долгая перезарядка','Используйте станцию и эвакуируйтесь']
 ];
 const ids=cards.map(c=>c[0]),starters=['rifle','shotgun',...ids];
 const titles=['Винтовка','Абордаж',...cards.map(c=>c[1])];
 const systems=['reactor','med','cargo'];
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 function validRow(r){
  return r&&typeof r.win==='boolean'&&starters.includes(r.start)&&valid(r.t,21600)&&valid(r.kills,20000)&&
   typeof r.path==='string'&&/^[SAX]{3}$/.test(r.path)&&valid(r.used,3)&&
   ['none','lost','saved','abandoned'].includes(r.echo)&&typeof r.lab==='boolean'
 }
 function read(){
  const data={version:2,unlocked:[],best:{},runs:[]};
  try{
   if(localStorage.getItem(legacy)==='1')data.unlocked.push('abyss');
   const raw=localStorage.getItem(key);
   if(raw===null)return data;
   if(raw.length>32000)throw Error();
   const v=JSON.parse(raw);
   if(!v||![1,2].includes(v.version)||!Array.isArray(v.unlocked)||v.unlocked.some(k=>!ids.includes(k)))throw Error();
   const runs=v.runs??[],best=v.best??{};
   if(!Array.isArray(runs)||runs.length>20||!runs.every(validRow)||typeof best!=='object'||Array.isArray(best)||
    !Object.keys(best).every(k=>ids.includes(k)&&valid(best[k],3000000)))throw Error();
   data.unlocked=[...new Set([...data.unlocked,...v.unlocked])];
   data.runs=runs;data.best=best
  }catch{data.readOnly=true}
  return data
 }
 function apply(g,id){
  if(!g.seamless||!ids.includes(id)||!read().unlocked.includes(id))return;
  g.archiveStart=id;g.rifle=0;g[id]=1
 }
 function record(g){
  if(!g.mission||!g.seamless||g.qaAttempt||g.labAttack||g.labBoss||g.labShip||g.labWeapon||g.labBestiary||g.logEntry)return;
  const r=g.resultRecord,win=r.won&&g.mission.escaped&&g.p.hp>0;
  const routes=systems.map(k=>g.mission.routes?.[k]);
  const path=routes.map(a=>a?.choice==='standard'?'S':a?.choice==='alt'?'A':'X').join('');
  const used=routes.filter(a=>a?.spent).length;
  const row={win:!!win,path,used,start:g.archiveStart||(g.secretStarter?'shotgun':'rifle'),t:r.seconds,kills:g.kills,
   echo:g.echoSaved?'saved':g.echo?.state==='abandoned'?'abandoned':g.echo?'lost':'none',lab:!!g.secretLabDefeated};
  g.logEntry=row;
  const data=read();
  if(data.readOnly||!validRow(row)){g.logFailed=true;return}
  const before=data.unlocked.slice();
  if(win){
   if(path==='SSS')data.unlocked.push('coil');
   if(path[2]==='A')data.unlocked.push('disc');
   if(used)data.unlocked.push('pulse');
   data.unlocked=[...new Set(data.unlocked)]
  }
  g.unlockNames=cards.filter(([id])=>data.unlocked.includes(id)&&!before.includes(id)).map(c=>c[1]);
  if(g.archiveStart){
   const score=ranking.score(r.seconds,r.kills,r.won);
   data.best[row.start]=Math.max(score,data.best[row.start]||0)
  }
  data.runs=[row,...data.runs].slice(0,20);
  try{localStorage.setItem(key,JSON.stringify(data))}catch{g.logFailed=true}
 }
 function history(r){
  const paths=[['Реле','Сердце'],['Коды','Образец'],['Груз','Арсенал']];
  const route=Array.from(r.path,(v,i)=>v==='X'?'—':paths[i][Number(v==='A')]).join(' / ');
  const echo={none:'',lost:' · запись утрачена',saved:' · запись вывезена',abandoned:' · поиск отменён'};
  return '<p><b>'+(r.win?'Выход':'Гибель')+' · '+Math.floor(r.t/60)+':'+String(r.t%60).padStart(2,'0')+'</b> · '+titles[starters.indexOf(r.start)]+' · '+r.kills+' уб.<br>'+route+' · станций '+r.used+echo[r.echo]+(r.lab?' · V-07':'')+'</p>'
 }
 let exitArchive;
 function show(from){
  const data=read();mode='archive';visibleGame(false);clearInput();overlay.scrollTop=0;
  html('<h2>Архив экспедиций</h2><p>Стартовое оружие заменяет винтовку. Рекорды протоколов хранятся на этом устройстве отдельно от общей таблицы.</p>');
  const back=()=>{if(mode!=='archive')return;from==='result'?showResult():menu()};
  exitArchive=back;
  btn(from==='result'?'К итогам':'Назад',back);
  if(data.readOnly)panel.insertAdjacentHTML('beforeend','<p>Архив недоступен или повреждён. Исходные данные сохранены.</p>');
  if(!ranking.valid(ranking.nick))panel.insertAdjacentHTML('beforeend','<p>Для запуска укажите никнейм в главном меню.</p>');
  cards.forEach(([id,title,action,goal],i)=>{
   const open=data.unlocked.includes(id);
   const b=btn('',()=>{
    if(mode!=='archive'||!ranking.valid(ranking.nick)||!read().unlocked.includes(id))return;
    start('ship',id)
   });
   b.disabled=!open||!ranking.valid(ranking.nick);b.className='protocol';
   b.innerHTML='<i style="background-position:'+i*100/3+'% 100%"></i><span><b>'+title+(open?' · начать':' · закрыто')+'</b><br>'+action+'<br><small>'+goal+(data.best[id]!=null?' · рекорд '+data.best[id]:'')+'</small></span>'
  });
  panel.insertAdjacentHTML('beforeend','<section class="voyages"><b>Последние экспедиции · '+data.runs.length+'/20</b>'+data.runs.map(history).join('')+'</section>');
  if(data.runs.length)btn('Назад',back)
 }
 function result(g){
  if(!g.logEntry)return;
  const d=document.createElement('p');d.className='statNote';
  d.textContent=(g.archiveStart?titles[starters.indexOf(g.archiveStart)]+' · '+ranking.score(g.resultRecord.seconds,g.resultRecord.kills,g.resultRecord.won)+' очков · ':'')+
   (g.logFailed?'Архив не записан':g.archiveStart?'Личный рекорд '+read().best[g.archiveStart]:'Архив обновлён');
  if(!g.logFailed&&g.unlockNames?.length)d.textContent+=' · открыто: '+g.unlockNames.join(', ');
  panel.append(d);btn('Архив экспедиций',()=>show('result'))
 }
 return {key,read,record,apply,show,result,back:()=>exitArchive?.()}
})();
