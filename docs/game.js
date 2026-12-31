'use strict';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d'), overlay=$('overlay'),panel=$('panel'), hud=$('hud'),stick=$('stick'),thumb=$('thumb');
const WEAPON_FX_LIFE={coil:.60,abyss:.84,lash:.88};
const MINI_TIMES={warden:70,choir:150};
const W=1536,H=960, R=15, defaults={master:100,music:70,effects:80,quality:'high',compactTasks:false,shake:true,dashMode:'dynamic'};
let settings={...defaults};try{settings={...defaults,...JSON.parse(localStorage.getItem('eh-settings')||'{}')}}catch{}
let mode='menu', returnMode='menu', keys=new Set(), joy={x:0,y:0,id:null}, game=null, last=0, vw=1,vh=1,scale=1,cx=0,cy=0, audio=null, musicTimer=0;
const briefingKey='eh-briefing-confirmed-v1';let briefingSeen=false;try{briefingSeen=localStorage.getItem(briefingKey)==='1'}catch{}

const LAB_SAVE='necronaut-secret-lab-v1',LAB_ALT_SCORE='necronaut-secret-lab-shotgun-best-v1';
function readLabProgress(){try{const o=JSON.parse(localStorage.getItem(LAB_SAVE)||'null'),cleared=o?.cleared===true;return {unlocked:cleared||o?.unlocked===true,cleared}}catch{return {unlocked:false,cleared:false}}}
function bankLabProgress(g,win){
 if(!g.seamless||!win||!g.mission?.escaped||(!g.secretCard&&!g.secretLabDefeated))return null;
 const old=readLabProgress(),next={unlocked:old.unlocked||!!g.secretCard||!!g.secretLabDefeated,cleared:old.cleared||!!g.secretLabDefeated};
 try{localStorage.setItem(LAB_SAVE,JSON.stringify(next));return {saved:true,card:!!g.secretCard,cleared:!!g.secretLabDefeated}}catch{return {saved:false,card:!!g.secretCard,cleared:!!g.secretLabDefeated}}
}
// Only a defeated main boss in a live, ordinary ship mission can grant a run-local card.
function awardLabCard(g,e){
 if(g!==game||mode!=='playing'||g.p.hp<=0||!g.seamless||!g.mission||g.mission.escaped||g.resultRecord||!shipWorld?.lab||
  g.secretLabUnlocked||shipWorld.labUnlocked||g.secretCard||g.secretStarter||g.labBoss||g.labShip||g.labAttack||g.labBestiary||g.labWeapon||
  e!==g.boss||e.lateElder||!e.elder||e.hp!==0)return false;
 g.secretCard=true;missionNotice(g,'Иш-Ваал повержен · получен пропуск V-07');g.evoNotice={text:'Пропуск V-07 · сохранится только после побега',until:g.t+4};sfx('xp');
 return true;
}
function labMissionStep(g,dt){
 const lab=shipWorld?.lab;if(!lab||!g.seamless||!g.mission||g.p.hp<=0)return;
 if(typeof stepSecretBoss==='function')stepSecretBoss(g,dt);
}
function labHint(g){
 if(!g.seamless||!shipWorld?.lab)return '';
 if(shipWorld.lab.locked)return 'V-07: шлюзы заблокированы до победы над Архонтом';
 if(g.secretLabDefeated&&g.evoNotice?.until>g.t)return 'V-07 подавлен · эвакуируйте архив';
 if(g.secretCard&&g.mission.holding!=='exit')return 'Пропуск V-07 получен · вывезите его через южный шлюз';
 if(g.secretLabUnlocked&&dist(g.p,shipWorld.lab.entrance)<160)return 'V-07 · высокий риск · после пробуждения Архонта шлюзы запрутся';
 if(!g.secretLabUnlocked&&dist(g.p,shipWorld.lab.entrance)<160)return 'V-07 закрыта · пропуск за победу над Иш-Ваалом и побег';
 return '';
}
function secretResultText(g){
 if(!g.seamless)return '';
 const b=g.secretBank;
 if(b&&!b.saved)return 'Секрет: данные не сохранены браузером. Доступ не гарантирован.';
 if(b?.cleared)return 'СЕКРЕТ V-07 · Архив извлечён. Протокол «Абордаж» доступен в меню: дробовик вместо винтовки.';
 if(b?.card)return 'Секретный пропуск эвакуирован. Лаборатория V-07 откроется в следующем забеге.';
 if(g.secretCard||g.secretLabDefeated)return 'Секретные данные потеряны: требуется успешная эвакуация.';
 return '';
}

const touch=()=>matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
// Floor coordinates in the 840-wide reference, clockwise from the port airlock.
// The floor polygon is also the collision boundary.
const centralOutline=[[120,192],[552,192],[552,120],[984,120],[984,192],[1416,192],[1416,384],[1488,384],[1488,576],[1416,576],[1416,840],[984,840],[984,912],[552,912],[552,840],[120,840],[120,576],[48,576],[48,384],[120,384]];
const reactor={x:768,y:150},gates=[{x:768,y:156},{x:1440,y:480},{x:768,y:880},{x:84,y:480}];
const centralFixtures=[
 {x:340,y:306,k:0,r:47,h:130},{x:1210,y:267,k:2,r:47,h:115},
 {x:257,y:750,k:1,r:46,h:80},{x:1110,y:757,k:1,r:46,h:80},{x:1302,y:282,k:3,r:39,h:96},
 {x:425,y:262,k:11,r:42,h:97,w:136},{x:514,y:264,k:3,r:39,h:96}
];
const decks=[
 {name:'Центральный отсек',color:'#b5b497',outline:centralOutline,fixtures:centralFixtures,links:{0:2,1:3,3:1}},
 {name:'Медблок',color:'#87c8bc',outline:[[180,192],[1368,192],[1368,384],[1488,384],[1488,576],[1368,576],[1368,840],[180,840]],fixtures:[{x:632,y:352,k:4,r:42,h:124,w:76},{x:290,y:745,k:4,r:42,h:124,w:76},{x:386,y:745,k:5,r:43,h:76,w:96},{x:1022,y:342,k:8,r:48,h:148,w:86},{x:285,y:300,k:5,r:38,h:76,w:92},{x:1168,y:747,k:5,r:48,h:80,w:100}],links:{1:0},station:{x:768,y:650,kind:'med',label:'Медстанция · +45 HP / +35 рассудка'},event:'cryo'},
 {name:'Реактор',color:'#d8ae69',outline:[[240,192],[552,192],[552,120],[984,120],[984,192],[1296,192],[1296,792],[984,792],[984,912],[552,912],[552,792],[240,792]],fixtures:[{x:482,y:312,k:6,r:52,h:130},{x:590,y:312,k:7,r:48,h:125},{x:954,y:327,k:9,r:84,h:150,w:185},{x:1040,y:700,k:6,r:58,h:140},{x:475,y:699,k:7,r:48,h:130}],links:{2:0},station:{x:768,y:710,kind:'power',label:'Терминал · выбрать питание'},event:'arc'},
 {name:'Грузовой отсек',color:'#d0a88a',outline:[[120,240],[1392,240],[1392,816],[120,816],[120,576],[48,576],[48,384],[120,384]],fixtures:[{x:455,y:326,k:1,r:55,h:90},{x:565,y:326,k:1,r:48,h:80},{x:520,y:695,k:1,r:60,h:95},{x:402,y:695,k:1,r:50,h:88},{x:1026,y:324,k:10,r:62,h:156,w:108},{x:1260,y:722,k:1,r:65,h:95},{x:1145,y:722,k:1,r:42,h:78}],links:{3:0},station:{x:760,y:700,kind:'cargo',label:'Тайник · 85 XP / +15% урона'},event:'steam'}
];
let layoutIndex=0,fixtures=centralFixtures,deckOutline=centralOutline;
let shipWorld=null,cachedShipWorld=null,cachedUnlockedShipWorld=null;
const worldPoint=(id,q)=>shipWorld?shipWorld.point(id,q):q;
const stationAt=id=>decks[id].station?worldPoint(id,decks[id].station):null;
const localGates=()=>shipWorld?gates.map(q=>worldPoint(layoutIndex,q)):gates;
const clearanceCache=[];
function makeClearance(){
 const a=new Uint8Array(W*H);
 for(let y=1;y<H-1;y++){
  const cuts=[];
  for(let i=0;i<deckOutline.length;i++){
   const [x1,y1]=deckOutline[i],[x2,y2]=deckOutline[(i+1)%deckOutline.length];
   if((y1>y)!==(y2>y))cuts.push(x1+(y-y1)*(x2-x1)/(y2-y1))
  }
  cuts.sort((x,y)=>x-y);
  for(let i=0;i<cuts.length;i+=2)a.fill(255,y*W+Math.ceil(cuts[i]),y*W+Math.floor(cuts[i+1]))
 }
 for(const {x,y,r} of fixtures){
  for(let dy=-r;dy<=r;dy++){
   const span=Math.ceil(Math.sqrt(r*r-dy*dy)),i=(y+dy)*W+x;
   a.fill(0,i-span,i+span+1)
  }
 }
 for(let i=W;i<a.length-W;i++)if(a[i])a[i]=Math.min(a[i],a[i-1]+3,a[i-W]+3,a[i-W-1]+4,a[i-W+1]+4);
 for(let i=a.length-W-1;i>=W;i--)if(a[i])a[i]=Math.min(a[i],a[i+1]+3,a[i+W]+3,a[i+W-1]+4,a[i+W+1]+4);
 return a
}

let clearance=clearanceCache[0]=makeClearance();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let runtime;
function arenaScale(){return clamp(Math.min(vw/W,vh/H),.64,1.5)}
function compactPortraitViewport(w,h){return w<=h&&w<=540}
function compactViewport(w,h){return compactPortraitViewport(w,h)||(w>h&&h<=520)}
function fit(){const app=$('app');app.setAttribute('data-compact-hud',String(compactViewport(app.clientWidth,app.clientHeight)));app.setAttribute('data-compact-portrait',String(compactPortraitViewport(app.clientWidth,app.clientHeight)));const d=settings.quality==='low'?.8:Math.min(settings.quality==='high'?2:1.5,Math.max(1,window.devicePixelRatio||1));vw=canvas.clientWidth;vh=canvas.clientHeight;if(runtime)runtime.scale.resize(Math.round(vw*d),Math.round(vh*d));else{canvas.width=Math.round(vw*d);canvas.height=Math.round(vh*d)}ctx.setTransform(d,0,0,d,0,0);ctx.imageSmoothingEnabled=false;scale=arenaScale();}
window.addEventListener('resize',fit);fit();
// HUD status wrapping may change the actual canvas box without a window resize.
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(canvas.clientWidth!==vw||canvas.clientHeight!==vh)fit()}).observe(canvas);
function blocked(x,y,r){if(shipWorld)return shipWorld.blocked(x,y,r);return x<0||x>=W||y<0||y>=H||clearance[Math.floor(y)*W+Math.floor(x)]<3*r+2}
function labProtected(g){return !!(shipWorld?.labUnlocked&&shipWorld.lab.area?.(g.p?.x,g.p?.y))}
function labOverlap(x,y,r=0){return !!shipWorld?.lab?.overlaps?.(x,y,r)}
function ordinaryBlocked(x,y,r){return blocked(x,y,r)||labOverlap(x,y,r)}
function setLabCombatLock(g,locked){if(!shipWorld?.labUnlocked)return;shipWorld.lab.locked=!!locked;if(g)g.nav=null}
// Do not kill or reward excluded creatures; preserve mandatory mission enemies
// if an imported/debug state ever places them within the protected geometry.
function enforceLabIsolation(g){
 if(!shipWorld?.labUnlocked)return;
 g.enemies=g.enemies.filter(e=>{
  if(e.secretBoss||e.archonNode||!labOverlap(e.x,e.y,e.r||0))return true;
  if(e.missionPod||e.elder||e.mini){
   for(const q of [{x:450,y:810},{x:450,y:750},{x:768,y:650},{x:768,y:570}])if(!ordinaryBlocked(q.x,q.y,e.r||0)&&(!e.elder||!g.lateTwinDone||!g.enemies.some(b=>b!==e&&b.elder&&b.hp>0&&dist(q,b)<LATE_TWIN.minSeparation))){Object.assign(e,q);return true}
   return true;
  }
  return false;
 });
 g.hostileShots=g.hostileShots.filter(q=>!labOverlap(q.x,q.y,5));
 if(typeof miniMotionExcludeLab==='function')miniMotionExcludeLab(g);
}
function move(o,dx,dy,r){const test=o===game?.p||o.secretBoss||o.archonNode?blocked:ordinaryBlocked;if(!test(o.x+dx,o.y,r)&&!shipWorld?.lab?.doorCross?.(o.x,o.y,o.x+dx,o.y,r))o.x+=dx;if(!test(o.x,o.y+dy,r)&&!shipWorld?.lab?.doorCross?.(o.x,o.y,o.x,o.y+dy,r))o.y+=dy;}
function unlock(){gameAudio.init(settings);gameAudio.setScene(mode==='artifact'?'upgrade':mode)}
function sfx(name){gameAudio.play(name)}
let lastTap=null;function clearInput(){lastTap=null;$('dashMarker').hidden=true;keys.clear();joy={x:0,y:0,id:null};stick.hidden=true;thumb.style.transform='translate(-50%,-50%)'}
function visibleGame(on){gameAudio.setScene(mode==='artifact'?'upgrade':mode);$('app').setAttribute('data-mode',mode);hud.hidden=!on;stick.hidden=true;$('xpHud').hidden=!on;$('sanityHud').hidden=!on;const dynamic=touch()&&settings.dashMode==='dynamic';$('dash').hidden=dynamic;$('dynamicDashStatus').hidden=!dynamic;overlay.hidden=mode==='playing';fit();}
function btn(label,action,primary=false){const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.addEventListener('click',()=>{unlock();sfx('click');action()});panel.append(b);return b}
function html(s){panel.innerHTML=s}
function menu(){if(typeof rewardVault!=='undefined')rewardVault.reset();clearBriefingPanel();useShipWorld(false);setDeck(0);panel.classList.remove('levelMenu');mode='menu';clearInput();game=null;$('app').style.setProperty('--infection','0');$('app').setAttribute('data-corruption','stable');visibleGame(false);html('<div class="menuMark"><div class="sector">СОБОР БЕЗДНЫ / СЕКТОР 07</div><h1 class="wordmark" aria-label="NECRONAUT: VOIDVEIN">NECRONAUT<span class="wordmarkSub">: VOIDVEIN</span></h1><p>Запусти системы корабля, одолей Иш-Ваала и доберись до эвакуационного шлюза.</p></div>');const form=document.createElement('div');form.className='nickForm';form.innerHTML='<label for="nickname">Никнейм</label><input id="nickname" maxlength="20" autocomplete="off" placeholder="Введите никнейм"><small>Рекорд сохраняется только в этом браузере.</small><div class="nickError" role="status"></div>';panel.append(form);const nick=form.querySelector('input');nick.value=ranking.nick;nick.oninput=()=>{if(ranking.valid(nick.value))ranking.save(nick.value);form.querySelector('.nickError').textContent=''};btn('Начать забег',()=>{if(!ranking.save(nick.value)){form.querySelector('.nickError').textContent='Никнейм: 2–20 букв, цифр, пробелов, дефисов или подчёркиваний.';nick.focus();return}requestRun()},true);if(readLabProgress().cleared){btn('Протокол «Абордаж» · дробовик',()=>{if(!ranking.save(nick.value)){form.querySelector('.nickError').textContent='Введите никнейм.';nick.focus();return}start('ship','shotgun')});const archive=document.createElement('p');archive.className='statNote';archive.textContent='Архив V-07: экипаж слышал сигнал из глубины корпуса. Образец был не источником, а приёмником.';panel.append(archive)}if(typeof voyageLog!=='undefined')btn('Архив экспедиций',()=>voyageLog.show('menu'));btn('Таблица лидеров',()=>leaderboard('menu'));btn('Бестиарий',()=>openFieldGuide());btn('Управление' ,()=>controls('menu'));btn('Настройки',()=>options('menu'));window.necroShell?.mount(panel,true);panel.insertAdjacentHTML('beforeend','<div class="version">0.38.0　·　PAGES</div>')}
function clearBriefingPanel(){panel.classList.remove('briefingPanel');panel.removeAttribute?.('role');panel.removeAttribute?.('aria-modal');panel.removeAttribute?.('aria-labelledby')}
function requestRun(){
 if(briefingSeen){start('ship');return}
 mode='briefing';clearInput();visibleGame(false);panel.classList.add('briefingPanel');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','briefingTitle');
 const movement=touch()?'Проведите пальцем по арене для движения.':'WASD или стрелки — движение.';
 const dash=touch()?(settings.dashMode==='dynamic'?'Второй палец или двойное касание — рывок.':'Кнопка «Рывок» — уклонение.'):'Пробел или Shift — рывок, Esc — пауза.';
 html('<h2 id="briefingTitle">Перед забегом</h2><div class="briefingBlock"><b>Управление</b><p>'+movement+' '+dash+' Стрельба автоматическая.</p></div><div class="briefingBlock"><b>Цель: покинуть корабль</b><p>Выберите путь в каждом отсеке в любом порядке. Три реле запускают прогрев. После двух капсул убейте трёх отмеченных заражённых и заберите коды. Ячейку доставьте к шлюзу. С 03:00 вызовите Иш-Ваала в Центре, победите и войдите в южный шлюз. Журнал — нажмите на счётчики или J.</p></div>');
 const confirm=btn('Понятно, начать',()=>{if(mode!=='briefing')return;briefingSeen=true;try{localStorage.setItem(briefingKey,'1')}catch{};clearBriefingPanel();start('ship')},true);btn('Назад',menu);confirm.focus?.();
}
function controls(from){returnMode=from;mode='controls';visibleGame(false);html('<h2>Управление</h2>'+ (touch()?'<p>Коснитесь свободной области арены и тяните палец для перемещения. В динамическом режиме коснитесь арены ещё одним пальцем при удержании джойстика или дважды быстро коснитесь одной области. В фиксированном режиме нажмите кнопку «Рывок». Выбор режима находится в настройках.</p>':'<div class="keys">W A S D / ↑ ← ↓ →</div><p>Перемещение персонажа. Пробел или Shift — рывок. Esc — пауза.</p>')+'<p>Оружие автоматически атакует ближайшего противника в радиусе действия. Ручного прицеливания нет.</p><p>Уходите из круга до вспышки. Разлом выжигает рассудок, гравитация притягивает. Белые кристаллы особых врагов дают +4 очка рассудка. Светлые зоны с крестом и «Якорь сознания» восстанавливают рассудок. Рассудок измеряется в очках (начальный максимум 100). При 70 очках слышен шёпот, при 50 появляются фантомы. Развейте их рывком. При 30 очках и ниже урон Ока Бездны, щупалец и мутационных эволюций +25%, появляются метки. Мутант с биооружием сохраняет скорость. Первое биоубийство во время перезарядки рывка сокращает её на 1 с. Без биооружия скорость −20%. При 31–70 очках смешанный арсенал (технологическое и биологическое оружие) получает +8% урона. Выбор стабилизации даёт обычному оружию +8% урона при рассудке выше 70. При 10 очках теряете 2 HP каждые 4 с. При нуле входящий урон +50%, преследователь исчезает при восстановлении рассудка. Для побега пройдите рядом с тремя релейными узлами в реакторном отсеке. После третьего реле реактор выходит на мощность 22 с, ждать на месте не нужно. В медблоке вскройте две капсулы, уничтожьте трёх отмеченных заражённых и заберите коды в консоли. В грузовом отсеке подберите энергоячейку и доставьте к разъёму у южного шлюза. Подходите к объектам, удерживать кнопку или стоять на месте не нужно. Каждая завершённая задача даёт +25 XP. После готовности систем и 3:00 придите к месту прорыва в Центральном отсеке. Победите Иш-Ваала и удерживайте зону южного шлюза до завершения эвакуации. Каждый пятый уровень предлагает три мутации или стабилизацию: +25 рассудка, фоновая потеря −15% за выбор (макс. −30%). Страж и Хор оставляют контейнеры: подберите контейнер, чтобы выбрать один из трёх артефактов. Артефакты действуют до конца забега; проклятые имеют цену. События появляются прямо на палубе. Встаньте в светящийся круг и неподвижно удерживайтесь 1,5 с для активации. Бой не останавливается. Цена и награда указаны у объекта. До 4 видов оружия, до 5 уровней каждого. Эволюции активируются автоматически. Рецепты есть в паузе. За забег можно трижды перебросить обычные улучшения.</p><p>Дробовик и импульс отталкивают врагов, дуговой разряд оглушает. Босс невосприимчив к контролю. Рывок защищает от урона, базовая перезарядка — 3 секунды. Страж появляется с '+fmt(MINI_TIMES.warden)+', Хор с '+fmt(MINI_TIMES.choir)+' после победы над Стражем. У Иш-Ваала три фазы; после атаки открывается ядро, урон по нему выше. Бонусные станции отличаются от задач побега. После победы над мини-боссами постойте на площадке бонусной станции 0,75 с; каждая используется один раз. Отсеки соединены коридорами, и враги продолжают преследование при смене зоны. Паразит выжигает рассудок в бирюзовом круге. Панцирник фиксирует направление тарана, затем стоит две секунды: рывком обходите его и бейте в спину с бонусом к урону. У Шепчущего сплошная фиолетовая метка настоящая, тусклые призрачные — обман. Носитель выпускает мелких паразитов при смерти. Глушитель появляется раньше, с 0:55, в том числе рядом с мини-боссами. Он заряжает фиолетовое кольцо: выйдите из него, укройтесь за стеной или прервите заряд оглушением. Попадание замедляет на 35% и наносит урон. Перед рывком таранщик пригибается и оставляет след когтей на пути атаки. Плюющийся враг заряжает сгусток кислоты, его траекторию отмечают брызги. Светящиеся трещины на полу предупреждают об ударе Бездны.</p>');btn('Назад',()=>back(from))}
function save(){gameAudio.update(settings);try{localStorage.setItem('eh-settings',JSON.stringify(settings))}catch{}}
function options(from){returnMode=from;mode='settings';visibleGame(false);html('<h2>Настройки</h2>');for(const [k,label] of [['master','Общая громкость'],['music','Музыка'],['effects','Звуковые эффекты']]){const l=document.createElement('label');l.className='setting';l.innerHTML='<span>'+label+'<b>'+settings[k]+'%</b></span><input type="range" min="0" max="100" step="1" value="'+settings[k]+'">';l.querySelector('input').oninput=e=>{settings[k]=+e.target.value;l.querySelector('b').textContent=settings[k]+'%';save()};panel.append(l)}
const l=document.createElement('label');l.className='setting';l.innerHTML='<span>Качество изображения и эффектов</span><select><option value="low">Низкое</option><option value="medium">Среднее</option><option value="high">Высокое</option></select>';l.querySelector('select').value=settings.quality;l.querySelector('select').onchange=e=>{settings.quality=e.target.value;save()};panel.append(l);
const dashSelect=document.createElement('label');dashSelect.className='setting';dashSelect.innerHTML='<span>Управление рывком (сенсорное)</span><select><option value="dynamic">Динамическое — касанием</option><option value="fixed">Фиксированная кнопка</option></select><small>Динамический режим: второй палец на арене или двойное касание.</small>';dashSelect.querySelector('select').value=settings.dashMode;dashSelect.querySelector('select').onchange=e=>{settings.dashMode=e.target.value;save()};panel.append(dashSelect);
const check=document.createElement('label');check.innerHTML='<input type="checkbox" '+(settings.shake?'checked':'')+'> Тряска экрана';check.querySelector('input').onchange=e=>{settings.shake=e.target.checked;save()};panel.append(check);if(typeof missionUI!=='undefined')missionUI.option();btn('Проверить звук',()=>sfx('preview'));btn('Проверить музыку',()=>sfx('musicPreview'));btn('Проверить тему босса',()=>sfx('bossMusicPreview'));btn('Сбросить настройки',()=>{settings={...defaults};save();options(from)});btn('Назад',()=>back(from));}
function back(from){if(from==='paused')pause();else menu()}
function start(runMode,starter='rifle'){if(typeof rewardVault!=='undefined')rewardVault.reset();const progress=readLabProgress();useShipWorld(runMode==='ship',runMode==='ship'&&progress.unlocked);if(!shipWorld)setDeck(0);game={seamless:!!shipWorld,deck:0,mission:shipWorld?newEscapeMission():null,nickname:ranking.nick,p:{x:768,y:570,hp:100,dir:0,hit:0},enemies:[],shots:[],particles:[],flashes:[],impacts:[],blastId:0,t:0,spawn:.6,fire:0,kills:0,dealt:0,taken:0,shake:0,flash:0,xp:0,level:1,xpNeed:20,pickups:[],shotgun:0,disc:0,flame:0,blades:0,abyss:0,ready:{},effects:[],discs:[],rolls:3,rifle:1,coil:0,pulse:0,pulseCd:0,coilCd:0,speed:180,maxHp:100,upgradeCounts:{},rings:[],arcs:[],nav:null,sanity:100,maxSanity:100,accepted:false,depth:0,decay:0,ghosts:[],ghostAt:0,hunter:null,pool:null,nextPool:38,whisperAt:0,visions:[],visionCd:2,anomaly:null,nextAnomaly:15,anomalyCount:0,mutations:{},stabilizations:0,artifacts:{},artifactContainers:[],artifactReward:null,encounters:{next:0,seen:[],history:[],active:null,pending:null,fx:null},damageMult:1,cooldownMult:1,zoneSlow:1,minSanity:100,dashCd:0,dashLeft:0,dashDir:{x:1,y:0},moveDir:{x:1,y:0},dashActive:false,hostileShots:[],ishShotFx:[],acidPools:[],trails:[],firstCharger:false,firstSpitter:false};
 game.secretLabUnlocked=!!(shipWorld&&progress.unlocked);game.secretCard=false;game.secretLabDefeated=false;game.secretStarter=!!(shipWorld&&progress.cleared&&starter==='shotgun');if(game.secretStarter){game.rifle=0;game.shotgun=1}if(typeof voyageLog!=='undefined')voyageLog.apply(game,starter); mode='playing';clearInput();musicTimer=0;visibleGame(true);updateHud();sfx('start');}
function pause(){if(!game)return;mode='paused';clearInput();visibleGame(false);html('<h2>Пауза</h2>'+(game.mission?'<p class="statNote">'+missionObjective(game)+'<br>'+(labHint(game)||escapeHint(game))+'</p>':'')+equipment(game)+(typeof missionRouteSummary==='function'?missionRouteSummary(game):'')+(typeof livingShip!=='undefined'?livingShip.summary(game):'')+'<p class="statNote">Рассудок: '+sanityDisplay(game)+'<br>'+buildSummary(game)+(!game.accepted&&game.depth>=10?'<br>Зов Бездны · '+Math.floor(game.depth)+' / 60 с ниже 10 очков':'')+(game.t>300?'<br>Угроза растёт: новые обычные враги крепче, волны чаще. Условия эвакуации прежние.':'')+(game.power?'<br>Реактор: '+powerModes[game.power].name+' · '+powerModes[game.power].desc:'')+'<br>Мутации: '+mutationSummary(game)+(encounterStatus(game)?'<br>'+encounterStatus(game):'')+'</p>');btn('Продолжить',resume,true);if(game.mission&&typeof missionUI!=='undefined')btn('Журнал заданий · J',missionUI.journal);if(typeof echoVault!=='undefined')echoVault.pauseAction(game);btn('Управление',()=>controls('paused'));btn('Настройки',()=>options('paused'));window.necroShell?.mount(panel,true);btn('Главное меню',()=>{mode='confirm';html('<h2>Покинуть забег?</h2><p>Прогресс текущего забега будет потерян.</p>');btn('Покинуть',menu);btn('Отмена',pause,true)})}
function resume(){mode='playing';clearInput();visibleGame(true)}
function fmt(t){const n=Math.floor(t);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
// Prototype timings; the provisional 3:00 combat ramp is a minimum, not a deadline.
const ESCAPE=Object.freeze({bossEarliest:180,reactorDelay:22,extractHold:2.4,taskXP:25});
const escapeSites=Object.freeze({
 relay1:{deck:2,x:768,y:535,r:44,label:'Релейный узел 1',type:'switch',color:'#e4b974'},
 relay2:{deck:2,x:1130,y:330,r:44,label:'Релейный узел 2',type:'switch',color:'#e4b974'},
 relay3:{deck:2,x:440,y:535,r:44,label:'Релейный узел 3',type:'switch',color:'#e4b974'},
 pod1:{deck:1,x:640,y:500,r:48,label:'Капсула 1',type:'pod',color:'#8ccec3',wave:['grunt']},
 pod2:{deck:1,x:1030,y:485,r:48,label:'Капсула 2',type:'pod',color:'#8ccec3',wave:['fast','spitter']},
 med:{deck:1,x:850,y:285,r:44,label:'Консоль данных',type:'data',color:'#8ccec3'},
 cargo:{deck:3,x:880,y:545,r:44,label:'Энергоячейка',type:'cell',color:'#e4b98d'},
 socket:{deck:0,x:865,y:810,r:40,label:'Разъём питания шлюза',type:'socket',color:'#e4b98d'},
 boss:{deck:0,x:1030,y:500,r:62,label:'Место прорыва',type:'breach',color:'#d9a1e2'},
 exit:{deck:0,x:768,y:855,r:48,label:'Эвакуационный шлюз',type:'exit',color:'#95d8aa'}
});
const escapePoint=id=>worldPoint(escapeSites[id].deck,escapeSites[id]);
function newEscapeMission(){
 return {relays:{},pods:{},podQueue:[],podDefeated:0,reactorAt:null,reactorRewarded:false,med:false,carryingCell:false,cargo:false,holding:null,hold:0,escaped:false}
}
function escapeSystems(g){
 const m=g.mission;return {reactor:m.reactorAt!==null&&g.t>=m.reactorAt,med:m.med,cargo:m.cargo}
}
function escapePhase(g){
 if(!g.mission)return '';
 if(g.mission.escaped)return 'escaped';
 if(g.boss)return g.boss.hp>0?'boss':'extract';
 const s=escapeSystems(g);
 return s.reactor&&s.med&&s.cargo?(g.t<ESCAPE.bossEarliest?'charging':'breach'):'systems';
}
function escapeInRange(g,id){
 const q=escapePoint(id);
 return g.deck===q.deck&&dist(g.p,q)<=q.r&&clearPath(g.p,q,2)
}
function medWaveReady(m){return !!(m.pods.pod1&&m.pods.pod2&&m.podDefeated===3&&!m.podQueue.length)}
function escapeAvailable(g,phase){
 if(phase==='extract')return ['exit'];
 if(phase==='breach')return ['boss'];
 if(phase!=='systems')return [];
 const m=g.mission;
 const ids=[...['relay1','relay2','relay3'].filter(id=>!m.relays[id]),...['pod1','pod2'].filter(id=>!m.pods[id]),
  !m.med&&medWaveReady(m)?'med':null,!m.cargo?(m.carryingCell?'socket':'cargo'):null].filter(Boolean);
 return typeof missionRouteAvailable==='function'?missionRouteAvailable(g,ids):ids
}
function escapeHud(g){
 const m=g.mission;if(!m)return '';
 const phase=escapePhase(g);
 if(phase==='escaped')return 'Эвакуация завершена';
 if(phase==='boss')return 'Цель: победить Иш-Ваала';
 if(phase==='extract'&&typeof echoVault!=='undefined'&&echoVault.hint(g))return echoVault.hint(g);
 if(phase==='extract')return 'Шлюз открыт · '+(m.holding==='exit'?'эвакуация '+Math.max(0,Math.ceil(ESCAPE.extractHold-m.hold))+' с':'Центральный отсек, южный шлюз');
 if(phase==='breach')return 'Системы готовы · прорыв в Центральном отсеке';
 if(phase==='charging')return 'Системы готовы · прорыв через '+Math.ceil(ESCAPE.bossEarliest-g.t)+' с';
 const s=escapeSystems(g),relays=Object.keys(m.relays).length,pods=Object.keys(m.pods).length;
 // Cardinal bearings are only meaningful from the central compartment.
 const central=g.deck===0;
 const reactor=s.reactor?'Реактор ✓':m.reactorAt!==null?'Реактор '+Math.ceil(m.reactorAt-g.t)+' с':'Реактор'+(central?' ↑':'')+' реле '+relays+'/3';
 const med=m.med?'Медблок ✓':medWaveReady(m)?'Медблок: коды':pods<2?'Медблок'+(central?' ←':'')+' капсулы '+pods+'/2':'Медблок: враги '+(3-m.podDefeated)+(m.podQueue.length?' · ожидают '+m.podQueue.length:'');
 const cargo=m.cargo?'Питание ✓':m.carryingCell?'Ячейка → шлюз':'Грузовой'+(central?' →':'')+' ячейка';
 return (typeof missionRouteLabel==='function'?[missionRouteLabel(g,'reactor',reactor),missionRouteLabel(g,'med',med),missionRouteLabel(g,'cargo',cargo)]:[reactor,med,cargo]).join(' · ')
}
function missionObjective(g){if(g.secretBoss?.hp>0&&typeof archonObjective==='function')return archonObjective(g,g.secretBoss);return escapeHud(g)+(g.secretLabDefeated?' · архив V-07':g.secretCard?' · пропуск V-07':'')}
function compactMission(g){
 if(g.secretBoss?.hp>0&&typeof archonObjective==='function')return archonObjective(g,g.secretBoss,true)+' · шлюзы закрыты';
 const m=g.mission;if(!m)return '';const phase=escapePhase(g);
 if(phase==='extract'&&typeof echoVault!=='undefined'&&echoVault.hint(g))return echoVault.hint(g);
 if(phase==='extract')return m.holding==='exit'?'Эвакуация '+Math.max(0,Math.ceil(ESCAPE.extractHold-m.hold))+' с · оставайтесь в шлюзе':'Шлюз открыт · южный шлюз в Центре';
 if(phase==='breach')return 'Системы готовы · прорыв в Центре';
 if(phase==='charging')return 'Системы готовы · прорыв через '+Math.ceil(ESCAPE.bossEarliest-g.t)+' с';
 if(phase==='boss')return 'Иш-Ваал · уклоняйтесь, бейте ядро';
 if(phase!=='systems')return missionObjective(g);
 const s=escapeSystems(g),central=g.deck===0,pods=Object.keys(m.pods).length,relays=Object.keys(m.relays).length;
 const reactor=s.reactor?'Реактор ✓':m.reactorAt!==null?'Реактор '+Math.ceil(m.reactorAt-g.t)+' с':'Реле '+relays+'/3'+(central?' ↑':'');
 const med=m.med?'Мед ✓':medWaveReady(m)?'Мед: коды':pods<2?'Капсулы '+pods+'/2'+(central?' ←':''):'Мед: враги '+(3-m.podDefeated)+(m.podQueue.length?' (очередь '+m.podQueue.length+')':'');
 const cargo=m.cargo?'Питание ✓':m.carryingCell?'Ячейка → шлюз':'Ячейка'+(central?' →':'');
 return [...(typeof missionRouteLabel==='function'?[missionRouteLabel(g,'reactor',reactor),missionRouteLabel(g,'med',med),missionRouteLabel(g,'cargo',cargo)]:[reactor,med,cargo]),g.secretLabDefeated?'Архив V-07':g.secretCard?'Пропуск V-07':''].filter(Boolean).join(' · ')
}
function compactMissionHint(g){
 if(g.secretBoss?.hp>0)return '';
 const m=g.mission;if(!m)return '';if(g.secretCard&&m.holding!=='exit')return 'Вывезите пропуск через шлюз';
 if(g.secretLabDefeated&&g.evoNotice?.until>g.t)return 'Вывезите архив V-07';
 if(g.secretLabUnlocked&&shipWorld?.lab&&dist(g.p,shipWorld.lab.entrance)<160)return 'V-07: шлюзы запрутся при пробуждении';
 if(!g.secretLabUnlocked&&shipWorld?.lab&&dist(g.p,shipWorld.lab.entrance)<160)return 'V-07: нужен пропуск';
 if(typeof missionRouteHint==='function'&&missionRouteHint(g))return missionRouteHint(g);
 if(m.notice?.until>g.t&&escapePhase(g)==='systems')return '✓ '+m.notice.text;
 if(escapePhase(g)==='systems'&&g.deck===1&&!m.med)return medWaveReady(m)?'Заберите коды в консоли':Object.keys(m.pods).length<2?'Подойдите к капсулам':'Уничтожьте отмеченных врагов';
 if(escapePhase(g)==='systems'&&g.deck===2&&!escapeSystems(g).reactor)return m.reactorAt!==null?'Разогрев идёт в фоне':'Подойдите к реле';
 if(escapePhase(g)==='systems'&&g.deck===3&&!m.cargo)return m.carryingCell?'Несите ячейку к южному шлюзу':'Подберите ячейку';
 return ''
}
function compactCombatStatus(g,anomalyWarning,warning,hint){
 const n=sanityPoints(g),b=g.secretBoss,archon=b?.hp>0&&typeof archonCompactStatus==='function'?archonCompactStatus(b,g.t):warning;
 const ship=g.shipEvent?(g.shipEvent.type==='arc'?'Перегрузка':g.shipEvent.type==='steam'?'Пар':'Хладагент')+(g.shipEvent.arm>g.t?'!':''):'';
 const deck=shipWorld?.lab?.contains(g.p.x,g.p.y)?'V-07':['Центр','Медблок','Реактор','Грузовой'][g.deck];
 return [deck,archon,ship,anomalyWarning,g.jammedUntil>g.t?'Замедление −35%':'',n===0?'Метки · Охотник · урон +50%':n<=30?'Метки · призраки':n<=50?'Призраки':'',n<=10&&!g.accepted?'−2 HP/4с':'',sanityMoveFactor(g)<1?'Ход −20%':'',g.pool?'Зона +рассудок':''].filter(Boolean).join(' · ')
}
function missionNotice(g,text){g.mission.notice={text,until:g.t+4}}
function escapeHint(g){
 const m=g.mission;if(!m)return '';
 const phase=escapePhase(g);
 if(phase==='extract')return m.holding==='exit'?'Оставайтесь в зоне шлюза':'Иш-Ваал повержен · удерживайте зону шлюза 2,4 с';
 if(phase==='breach')return 'Идите к отмеченному месту прорыва';
 if(phase==='boss')return 'Уклоняйтесь от атак и бейте открытое ядро';
 if(m.notice?.until>g.t)return '✓ '+m.notice.text;
 if(phase==='charging')return 'Можно собирать опыт, затем идите к прорыву';
 if(phase!=='systems')return '';
 if(typeof missionRouteHint==='function'&&missionRouteHint(g))return missionRouteHint(g);
 if(m.carryingCell)return 'Доставьте ячейку к разъёму у южного шлюза (Центр)';
 if(g.deck===2&&!escapeSystems(g).reactor)return m.reactorAt!==null?'Реактор разогревается · выполняйте другие задачи':'Подойдите к оставшимся реле';
 if(g.deck===1&&!m.med)return medWaveReady(m)?'Подойдите к консоли и заберите коды':Object.keys(m.pods).length<2?'Подойдите к капсулам, затем уничтожьте отмеченных врагов':'Уничтожьте отмеченных заражённых'+(m.podQueue.length?' · освободите место для появления':'');
 if(g.deck===3&&!m.cargo)return 'Подойдите к энергоячейке';
 const available=escapeAvailable(g,phase);
 const rooms=[...new Set(available.map(id=>escapeSites[id].deck))];
 if(rooms.length&&g.deck===0)return 'Порядок свободный · подходите к меткам';
 if(rooms.length)return 'Следующие задачи: '+rooms.map(id=>decks[id].name).join(' / ')+' · подходите к меткам';
 if(!m.med&&!medWaveReady(m))return 'Уничтожьте отмеченных заражённых';
 return 'Реактор разогревается · ждать на месте не нужно'
}
// The pod wave is bounded and queued under the existing shared spawn cap.
// Marked enemies cannot be removed to make room for a miniboss or spawned twice.
function spawnPodWave(g){
 const m=g.mission;if(g.deck!==1||!m.podQueue.length)return;
 const count=g.enemies.filter(e=>e.hp>0&&!e.elder&&!e.secretBoss&&!e.archonNode).length;
 if(count>=spawnLimit(g))return;
 const task=m.podQueue[0],origin=escapePoint(task.pod),stats=enemyStats(task.kind,g.t,false);
 const nav=navField(g.p);if(!nav)return;
 let point=null;
 for(const radius of [108,144,180,216])for(let i=0;i<16&&!point;i++){
  const a=i*Math.PI/8,q={x:origin.x+Math.cos(a)*radius,y:origin.y+Math.sin(a)*radius};
  if(shipWorld.zone(q.x,q.y)!==1||blocked(q.x,q.y,stats.r)||dist(q,g.p)<85||g.enemies.some(e=>e.hp>0&&dist(e,q)<e.r+stats.r+12))continue;
  if(nearestCell(q,stats.r,nav.d)<0)continue;
  point=q
 }
 if(!point)return;
 const e=enemy(task.kind,point,true);
 if(e){e.missionPod=true;m.podQueue.shift();sfx('warning')}
}
function stepEscape(g,dt){
 const m=g.mission;
 if(!m||m.escaped||mode!=='playing'||g.p.hp<=0)return;
 if(!m.reactorRewarded&&m.reactorAt!==null&&g.t>=m.reactorAt){
  m.reactorRewarded=true;if(typeof missionRouteReactorReady==='function')missionRouteReactorReady(g);g.xp+=ESCAPE.taskXP;g.evoNotice={text:'Реактор готов · +25 XP',until:g.t+4};missionNotice(g,'Реактор готов · +25 XP');sfx('xp')
 }
 if(labProtected(g)||shipWorld?.lab?.locked){m.holding=null;m.hold=0;return}
 if(typeof missionRouteTick==='function'){missionRouteTick(g);if(mode!=='playing')return}
 spawnPodWave(g);
 const phase=escapePhase(g),id=escapeAvailable(g,phase).find(key=>escapeInRange(g,key));
 if(!id||g.dashActive){m.holding=null;m.hold=0;return}
 if(typeof missionRouteBeforeInteraction==='function'&&missionRouteBeforeInteraction(g,id))return;
 if(id==='exit'){
  if(m.holding!==id){m.holding=id;m.hold=0}
  m.hold+=dt;if(m.hold+1e-8<ESCAPE.extractHold)return;
  m.holding=null;m.hold=0;m.escaped=true;updateHud();finish(true);return
 }
 m.holding=null;m.hold=0;
 if(id==='boss'){awaken(g);return}
 let message;
 if(escapeSites[id].type==='switch'){
  m.relays[id]=true;const n=Object.keys(m.relays).length;
  message='Реле подключено · '+n+'/3';
  if(n===3){m.reactorAt=g.t+ESCAPE.reactorDelay;message='Реактор запущен · 22 с, можно уйти'}
 }else if(escapeSites[id].type==='pod'){
  m.pods[id]=true;m.podQueue.push(...escapeSites[id].wave.map(kind=>({kind,pod:id})));
  message='Капсула вскрыта · '+Object.keys(m.pods).length+'/2 · бейте отмеченных';
 }else if(id==='med'){
  m.med=true;g.xp+=ESCAPE.taskXP;message='Коды эвакуации получены · +25 XP'
 }else if(id==='cargo'){
  m.carryingCell=true;message='Ячейка взята · отнесите к южному шлюзу'
 }else if(id==='socket'){
  m.carryingCell=false;m.cargo=true;if(typeof missionRouteSocket==='function')missionRouteSocket(g);g.xp+=ESCAPE.taskXP;message='Питание шлюза восстановлено · +25 XP'
 }
 if(message){g.evoNotice={text:message,until:g.t+4};missionNotice(g,message);sfx('xp')}
}
function finish(win){
 if(!game)return;
 if(game.mission&&win&&!game.mission.escaped)return;
 resetRangedWeapons(game);
 if(typeof specialEnemyFxReset==='function')specialEnemyFxReset(game);
 if(!game.resultRecord){
  setLabCombatLock(game,false);game.secretBank=bankLabProgress(game,win);endEncounter(game,false);
  expireEncounter(game,false);
  game.resultRecord={playerId:ranking.playerId,nickname:game.nickname,seconds:Math.floor(game.t),kills:creditedKills(game),level:game.level,won:win};
  ranking.result=game.resultRecord;
  if(typeof echoVault!=='undefined')echoVault.bank(game,win);
  if(typeof voyageLog!=='undefined')voyageLog.record(game);
  clearInput();sfx(win?'victory':'death')
 }
 showResult()
}
function countKill(g,e){
 g.kills++;
 if(!e.pack)return true;
 if(!e.pack.claimed){e.pack.claimed=true;return true}
 g.extraPackKills=(g.extraPackKills??0)+1;
 return false
}
function creditedKills(g){return g.kills-(g.extraPackKills??0)}
function showResult(){
 const record=game.resultRecord,win=record.won;
 mode='result';visibleGame(false);
 const title=win?(game.mission?'Эвакуация завершена':'Забег завершён — победа'):'Вы погибли';
 html('<h2 style="color:'+(win?'#d9ba77':'#df7979')+'">'+title+'</h2>');
 for(const [label,v] of [['Время выживания',fmt(game.t)],['Уничтожено противников',game.kills],['Нанесено урона',game.dealt],['Получено урона',game.taken],['Достигнутый уровень',game.level],['Минимум рассудка',Math.round(game.minSanity)],['Получено мутаций',Object.values(game.mutations).reduce((a,b)=>a+b,0)]]){
  let d=document.createElement('div');d.className='resultline';d.innerHTML='<span>'+label+'</span><strong>'+v+'</strong>';panel.append(d)
 }
 if(record.kills!==game.kills){
  const note=document.createElement('p');note.className='statNote';
  note.textContent='Для очков: '+record.kills+' · выводок считается за одного противника';panel.append(note)
 }
 if(ownedArtifacts(game).length){const d=document.createElement('p');d.className='statNote';d.textContent='Артефакты: '+ownedArtifacts(game).map(a=>a.name).join(', ');panel.append(d)}
 if(game.encounters?.history.length){const d=document.createElement('p');d.className='statNote';d.textContent='События: '+game.encounters.history.filter(e=>e.status==='complete').length+' завершено · '+game.encounters.history.filter(e=>e.status==='failed').length+' не выполнено';panel.append(d)}
 if(game.echo){const note=document.createElement('p');note.className='statNote';note.textContent=game.echoSaved?'Чёрный ящик вывезен · запись Ока открыта':game.echoSaved===false?'Ошибка сохранения записи':'Запись не вывезена';panel.append(note)}
 const secretText=secretResultText(game);if(secretText){const d=document.createElement('p');d.className='statNote';d.textContent=secretText;panel.append(d)} if(game.secretStarter){const d=document.createElement('p');d.className='statNote';const score=ranking.score(record.seconds,record.kills,record.won);let best=score;try{best=Math.max(score,Number(localStorage.getItem(LAB_ALT_SCORE))||0);localStorage.setItem(LAB_ALT_SCORE,String(best))}catch{}d.textContent='Абордаж · очки '+score+' · отдельный личный рекорд '+best;panel.append(d)}else if(!game.archiveStart)renderScoreSave(record);
 if(typeof voyageLog!=='undefined')voyageLog.result(game);
 btn('Повторить забег',()=>start(game?.seamless?'ship':undefined,game?.secretStarter?'shotgun':game?.archiveStart||'rifle'),true);
 btn('Таблица лидеров',()=>leaderboard('result'));
 btn('Главное меню',menu)
}
function renderScoreSave(record){
 // The same result owns the same status element and in-flight request across screens.
 if(game.scoreBox){panel.append(game.scoreBox);return}
 const wrap=document.createElement('div');wrap.className='scoreBox';game.scoreBox=wrap;
 let caption=document.createElement('div');caption.textContent='Очки: '+ranking.score(record.seconds,record.kills,record.won);wrap.append(caption);
 let status=document.createElement('small');status.setAttribute('role','status');wrap.append(status);panel.append(wrap);
 const retry=document.createElement('button');retry.textContent='Повторить сохранение';retry.hidden=true;wrap.append(retry);
 let pending=false,settled=false;
 async function send(){
  if(pending||settled)return;
  pending=true;retry.hidden=true;status.textContent='Сохранение результата…';
  try{
   const result=await ranking.submit(record),score=result?.score,best=result?.best?.score;
   const bestWon=result?.best?.won===true||result?.best?.won===1;
   if(!Number.isInteger(score)||!Number.isInteger(best)||(!bestWon&&record.won)||(bestWon===record.won&&best<score))throw Error('Некорректный ответ рейтинга');
   if(bestWon&&!record.won)status.textContent='Личный рекорд эвакуации сохранён · '+best+' очков';
   else if(best>score)status.textContent='Личный рекорд не побит · лучший результат: '+best;
   else if(result.recordUpdated===true)status.textContent='Новый личный рекорд: '+best+'!';
   else status.textContent='Результат совпал с личным рекордом: '+best;
   settled=true
  }catch(e){
   if(e?.code==='BUILD_OUTDATED'){settled=true;status.textContent='Эта сборка устарела. Обновите игру для участия в рейтинге.'}
   else if(e?.code==='INVALID_RESULT'){settled=true;status.textContent='Рейтинг отклонил данные результата. Возможное нарушение границ рейтинга: до 6 ч, 20 000 устранений и 1 000 уровней. Повтор не поможет.'}
   else{status.textContent='Не удалось сохранить результат. Проверьте разрешение на сохранение данных браузера.';retry.hidden=false}
  }finally{pending=false}
 }
 retry.onclick=send;send()
}
function leaderboard(from){mode='leaderboard';visibleGame(false);html('<h2>Таблица лидеров</h2><p>Лучшие результаты в этом браузере. Эвакуация всегда выше поражения. В каждой группе: устранения × 100 + секунды выживания + 1000 за победу.</p>');const table=document.createElement('div');table.className='leaderTable';panel.append(table);async function show(){table.textContent='Загрузка…';try{const rows=await ranking.get();table.replaceChildren();if(!rows.length){table.textContent='Пока нет рекордов. Станьте первым!';return}const head=document.createElement('div');head.className='leaderRow header';for(const label of ['№','Ник','Очки','Время']){const d=document.createElement('span');d.textContent=label;head.append(d)}table.append(head);rows.forEach((e,i)=>{const row=document.createElement('div');row.className='leaderRow';for(const v of [i+1,e.nickname+(e.won?' · Победа':' · Поражение'),e.score,fmt(e.seconds)]){const d=document.createElement('span');d.textContent=String(v);row.append(d)}table.append(row)})}catch{table.textContent='Таблица временно недоступна.'}}btn('Обновить',show);btn('Назад',()=>{if(from==='result'&&game?.resultRecord){showResult()}else menu()});show()}
$('pause').onclick=pause;addEventListener('keydown',e=>{
 if(mode==='vault'){
  if([' ','Enter','Escape'].includes(e.key)){e.preventDefault();if(!e.repeat)rewardVault.advance()}
  return
 }
 if(mode==='journal'){
  if(!e.repeat&&(e.key==='Escape'||e.code==='KeyJ')){e.preventDefault();resume()}
  return
 }
 if(!e.repeat&&e.code==='KeyJ'&&(mode==='playing'||mode==='paused')&&typeof missionUI!=='undefined'){missionUI.journal();return}
 if((mode==='playing'||mode==='paused')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Escape'].includes(e.key))e.preventDefault();if(e.key==='Escape'&&!e.repeat){if(mode==='playing')pause();else if(mode==='paused')resume();else if(mode==='controls'||mode==='settings')back(returnMode);else if(mode==='archive'&&typeof voyageLog!=='undefined')voyageLog.back();else if(mode==='fieldGuide'||mode==='briefing')menu();else if(mode==='missionChoice'&&typeof missionRouteDismissChoice==='function')missionRouteDismissChoice();return}if(mode==='briefing')return;keys.add(e.code);if(mode==='playing'&&!e.repeat&&(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight')){e.preventDefault();triggerDash()}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(mode==='playing')pause();clearInput()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();gameAudio.visible(document.hidden)});
function inputDir(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,y:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.y}}
function triggerDash(){if(mode!=='playing'||!game||game.dashCd>0)return false;let g=game,dir=inputDir(),m=Math.hypot(dir.x,dir.y);g.dashDir=m>.1?{x:dir.x/m,y:dir.y/m}:{...g.moveDir};g.dashCd=hasArtifact(g,"dashCoil")?2.5:3;if(g.branches?.flesh==="shell")g.dashCd+=.3;g.mutantDashRefunded=false;g.dashLeft=.18;g.dashAt=g.t;g.dashEnd=g.t+.18;g.dashActive=true;sfx('dash');updateHud();return true}
$('dash').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){e.preventDefault();triggerDash()}});
$('dash').onclick=()=>triggerDash();
function dashMove(g,dt){const p=g.p;g.dashActive=g.dashLeft>0;if(!g.dashActive)return false;const t=Math.min(dt,g.dashLeft),ease=u=>u-.7*Math.sin(2*Math.PI*u)/(2*Math.PI),d=129.6*(ease(1-(g.dashLeft-t)/.18)-ease(1-g.dashLeft/.18)),n=Math.max(1,Math.ceil(d/6));for(let i=0;i<n;i++){let nx=p.x+g.dashDir.x*d/n,ny=p.y+g.dashDir.y*d/n;if(blocked(nx,ny,R)){g.dashLeft=0;g.dashEnd=g.t;break}p.x=nx;p.y=ny;const prev=g.trails.at(-1);if(!prev||dist(prev,p)>7)g.trails.push({x:nx,y:ny,life:.22,a:Math.atan2(g.dashDir.y,g.dashDir.x)})}g.dashLeft=Math.max(0,g.dashLeft-t);return true}
function hurt(amount){const g=game,p=g.p;if(p.hp<=0||p.hit>0||g.dashActive)return false;let damage=Math.ceil(amount*(g.sanity<=0?1.5:1)*(g.power==='shield'?.75:1));if(g.branches)damage=mutationBranches.incoming(g,damage);damage=Math.min(p.hp,damage);p.hp-=damage;g.taken+=damage;if(typeof recordHurtFeedback==='function')recordHurtFeedback(g,damage);setSanity(g,g.sanity-9);if(typeof missionRouteHurt==='function')missionRouteHurt(g);p.hit=.65;g.shake=.18;g.flash=.15;sfx('hurt');return true}
function stickMove(e){const dx=e.clientX-joy.ox,dy=e.clientY-joy.oy,len=Math.hypot(dx,dy),m=stick.offsetWidth*.32;joy.x=dx/Math.max(m,len);joy.y=dy/Math.max(m,len);thumb.style.transform='translate(calc(-50% + '+joy.x*m+'px),calc(-50% + '+joy.y*m+'px))'}
function showDashMark(e){const marker=$('dashMarker'),r=$('app').getBoundingClientRect();marker.hidden=false;marker.style.left=(e.clientX-r.left)+'px';marker.style.top=(e.clientY-r.top)+'px';marker.className='';void marker.offsetWidth;marker.className='dashPulse'}
$('dashMarker').addEventListener('animationend',()=>{$('dashMarker').hidden=true});
canvas.onpointerdown=e=>{if(mode!=='playing'||e.pointerType==='mouse')return;e.preventDefault();const dynamic=settings.dashMode==='dynamic';
 if(joy.id!==null){if(dynamic&&e.pointerId!==joy.id&&triggerDash())showDashMark(e);return}
 const now=performance.now(),double=dynamic&&lastTap&&now-lastTap.t<=320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<=75;lastTap=null;
 if(double&&triggerDash())showDashMark(e);
 joy={x:0,y:0,id:e.pointerId,ox:e.clientX,oy:e.clientY,started:now,moved:false,dashed:!!double};stick.hidden=false;
 const appRect=$('app').getBoundingClientRect();stick.style.left=(e.clientX-appRect.left-stick.offsetWidth/2)+'px';stick.style.top=(e.clientY-appRect.top-stick.offsetHeight/2)+'px';canvas.setPointerCapture(e.pointerId);stickMove(e)};
canvas.onpointermove=e=>{if(e.pointerId===joy.id){if(Math.hypot(e.clientX-joy.ox,e.clientY-joy.oy)>15)joy.moved=true;stickMove(e)}};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(e.pointerId===joy.id){if(ev==='pointerup'&&settings.dashMode==='dynamic'&&!joy.moved&&!joy.dashed&&performance.now()-joy.started<250)lastTap={t:performance.now(),x:e.clientX,y:e.clientY};else lastTap=null;joy={x:0,y:0,id:null};stick.hidden=true;thumb.style.transform='translate(-50%,-50%)'}});
const CELL=25;let navX=0,navY=0,COLS=Math.ceil(W/CELL),ROWS=Math.ceil(H/CELL),N=COLS*ROWS,shipEdges=null;
const center=i=>({x:navX+(i%COLS+.5)*CELL,y:navY+(Math.floor(i/COLS)+.5)*CELL});
let passable=Array.from({length:N},(_,i)=>{const p=center(i);return !blocked(p.x,p.y,17)});
function useShipWorld(active,unlocked=false){
 if(active===!!shipWorld&&(!active||!!shipWorld.labUnlocked===!!unlocked)){if(!active)return;layoutIndex=0;if(shipWorld?.lab)shipWorld.lab.locked=false;return}
 shipWorld=active?(unlocked?(cachedUnlockedShipWorld??=createShipWorld(decks,true)):(cachedShipWorld??=createShipWorld(decks,false))):null;
 if(shipWorld?.lab)shipWorld.lab.locked=false;
 const b=shipWorld?.bounds??{left:0,top:0,right:W,bottom:H};
 navX=b.left;navY=b.top;COLS=Math.ceil((b.right-navX)/CELL);ROWS=Math.ceil((b.bottom-navY)/CELL);N=COLS*ROWS;
 layoutIndex=0;deckOutline=centralOutline;fixtures=shipWorld?.fixtures??centralFixtures;clearance=clearanceCache[0];
 passable=Array.from({length:N},(_,i)=>{const p=center(i);return !blocked(p.x,p.y,17)});
 shipEdges=null;
 if(active){shipEdges=Array.from({length:N},(_,i)=>passable[i]?neighbors(i).filter(j=>passable[j]&&clearPath(center(i),center(j),17)):[])}
}
function setDeck(id){
 if(id===layoutIndex)return;
 layoutIndex=id;fixtures=decks[id].fixtures;deckOutline=decks[id].outline;
 clearance=clearanceCache[id]??(clearanceCache[id]=makeClearance());
 passable=Array.from({length:N},(_,i)=>{const p=center(i);return !blocked(p.x,p.y,17)});
}
const gateInward=[{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}];
function deckState(g,id){
 g.deckStates??={};
 return g.deckStates[id]??(g.deckStates[id]={pickups:[],used:false,nextEvent:0,disabledUntil:0});
}
const deckKey={1:'warden',2:'choir',3:'warden'};
function deckUnlocked(g,id){return id===0||g.labShip||!!g.defeatedMinis?.[deckKey[id]]}
function deckRequirement(id){return deckKey[id]==='choir'?'Победи Хор':'Победи Стража'}
function unlockDecks(g,e){
 if(!e.mini||g.defeatedMinis?.[e.kind])return;
 (g.defeatedMinis??={})[e.kind]=true;
 if(['warden','choir'].includes(e.kind)&&!g.labAttack&&!g.labBestiary&&!g.labBoss&&!g.labWeapon&&!g.labShip){
  (g.artifactContainers??=[]).push({x:e.x,y:e.y,deck:shipWorld?shipWorld.zone(e.x,e.y):layoutIndex,id:e.kind});
 }
 g.evoNotice={text:e.kind==='warden'?'Доступны бонусные станции Медблока и Грузового отсека':'Доступна бонусная станция Реактора',until:g.t+6};
 sfx('pulse')
}
function changeDeck(g,id,gate){
 if(shipWorld||id===layoutIndex||g.boss?.hp>0||!deckUnlocked(g,id))return false;
 const old=layoutIndex;
 deckState(g,old).pickups=g.pickups;
 // Physical hatch passage: player, health, upgrades and enemies all persist.
 setDeck(id);g.deck=id;const state=deckState(g,id),inward=gateInward[gate],entry=gates[gate];
 g.p.x=entry.x+inward.x*100;g.p.y=entry.y+inward.y*100;
 g.pickups=state.pickups;g.deckReady=g.t+3.5;g.stationHold=0;
 g.hostileShots=[];g.ishShotFx=[];g.miniMotionShotFx=[];g.synergyFx=[];clearDeepStatuses(g);if(typeof resetCombatFeedback==='function')resetCombatFeedback(g);g.acidPools=[];g.shots=[];g.arcs=[];g.effects=[];g.rings=[];g.discs=[];g.bladeFlight=null;g.particles=[];g.impacts=[];if(typeof specialEnemyFxReset==='function')specialEnemyFxReset(g);g.trails=[];g.flashes=[];g.visions=[];g.ghosts=[];g.pool=null;g.hunter=null;g.anomaly=null;g.mindFx=[];g.nav=null;g.shipEvent=null;
 g.dashLeft=0;g.dashActive=false;g.dashEnd=g.t;g.zoneSlow=1;
 // The pack follows; stagger the spawn positions away from the arrival hatch.
 const arrived=[];
 for(const e of g.enemies){
  if(e.hp<=0)continue;
  let best=null,score=-Infinity;
  for(let i=0;i<32;i++){
   const a=Math.atan2(inward.y,inward.x)+(i%9-4)*.29,r=230+Math.floor(i/9)*90;
   const q={x:g.p.x+Math.cos(a)*r,y:g.p.y+Math.sin(a)*r};
   if(blocked(q.x,q.y,e.r)||arrived.some(o=>dist(o,q)<o.r+e.r+18))continue;
   const value=500-dist(q,g.p)-(clearPath(g.p,q,3)?0:65);
   if(value>score){score=value;best=q}
  }
  if(!best)for(let y=240;y<840&&!best;y+=48)for(let x=180;x<1400;x+=48){const q={x,y};if(!blocked(x,y,e.r)&&dist(q,g.p)>220&&!arrived.some(o=>dist(o,q)<o.r+e.r+18)){best=q;break}}
  if(best){Object.assign(e,best);arrived.push(e)}
  if(e.jammer)resetJammer(e,g.t+3);cancelEnemyMelee(e,g);e.kvx=e.kvy=0;e.state='chase';e.cd=Math.max(e.cd||0,1.4);e.wind=0;e.mirages=[];e.recoverUntil=0;e.braceUntil=0;e.stunUntil=0;e.recoilUntil=0;e.healthUntil=0;e.marks=[];e.lanes=[];e.beamFx=[];e.volley=null;if(e.elder){e.ishMarkFx=[];e.ishBeamFx=[];e.ishVolleyFx=null}
 }
 state.nextEvent=Math.max(state.nextEvent,g.t+5);
 g.evoNotice={text:decks[id].name,until:g.t+3};sfx('split');
 return true
}
const powerModes={
 shield:{name:'Защитный контур',desc:'Входящий урон −25%. Стабильное питание.'},
 weapon:{name:'Форсаж оружия',desc:'Интервалы атак ×0,72. Аномалии появляются на 25% чаще.'},
 discharge:{name:'Аварийный разряд',desc:'Каждые 20 с при врагах рядом: импульс 110 урона в радиусе 270.'},
 anchor:{name:'Подавление Бездны',desc:'Пассивная потеря рассудка −60%. Урон от прямых атак не меняется.'}
};
function reactorMenu(g){
 if(g.power)return;
 mode='reactor';clearInput();visibleGame(false);
 html('<h2>Реактор · распределение энергии</h2><p>Один режим на весь забег. Выбор отключает аварийные перегрузки в реакторе.</p>');
 for(const [id,q] of Object.entries(powerModes))btn(q.name+' · '+q.desc,()=>{if(choosePower(g,id)){resume();updateHud()}});
 btn('Отложить',()=>{g.stationReady=g.t+4;resume()});
}
function choosePower(g,id){
 if(g.power||!powerModes[id])return false;
 g.power=id;const st=deckState(g,2);st.used=true;st.disabledUntil=Infinity;
 g.shipEvent=null;
 if(id==='discharge')g.powerReady=g.t;
 g.evoNotice={text:powerModes[id].name,until:g.t+4};sfx('pulse');return true
}
function attackCooldown(g){return g.cooldownMult*(g.power==='weapon'?.72:1)*(overchargeActive(g)?.85:1)}
function powerStep(g){
 if(g.power!=='discharge'||g.t<(g.powerReady||0))return;
 const targets=g.enemies.filter(e=>canTargetEnemy(g,e)&&dist(g.p,e)<=270&&clearPath(g.p,e,2));
 if(!targets.length)return;
 g.powerReady=g.t+20;
 const pulse={x:g.p.x,y:g.p.y,life:.45,r:270,power:true,hits:[]};g.rings.push(pulse);
 for(const e of targets){const hp=e.hp;damageEnemy(e,110,'coil');if(e.hp<hp)pulse.hits.push({x:e.x,y:e.y,hitOffset:e.elder?-5:-10})}
 sfx('pulse');g.evoNotice={text:'Аварийный разряд',until:g.t+2}
}
// Optional encounters: at most three unique offers, before the final boss.
const encounterTimes=[40,110,185];
let encounterSeedCounter=0;
// Keep event selection separate from enemy spawns and upgrades; a skip must not
// advance the gameplay RNG or change the next wave merely by opening a menu.
function encounterRandom(g){
 const state=g.encounters;
 if(state.rng===undefined){
  const seed=globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0];
  state.rng=seed??((Date.now()^Math.imul(++encounterSeedCounter,2654435761))>>>0)
 }
 state.rng=(Math.imul(state.rng,1664525)+1013904223)>>>0;
 return state.rng/4294967296
}
const encounterHold=1.5,encounterRadius=48,encounterLifetime=25;
const encounterDefs={
 distress:{name:'Сигнал бедствия',color:'#79d2e3',price:'−12 рассудка',reward:g=>distressTarget(g)+' врагов / 20 с · +35 XP, 10 HP',cost:g=>g.sanity>=12},
 altar:{name:'Алтарь Бездны',color:'#c19ae9',price:'−25 рассудка',reward:()=>'+10% баз. урона',cost:g=>g.sanity>=25},
 cache:{name:'Аварийный контейнер',color:'#e5b96e',price:'−12 HP',reward:()=> '20 HP, 20 рассудка или 30 XP',cost:g=>g.p.hp>12},
 reactor:{name:'Нестабильный реактор',color:'#e88e74',price:'−12 рассудка',reward:()=> '15 с: интервал атак −15%, потеря рассудка +50%',cost:g=>g.sanity>=12}
};
function distressTarget(g){return g.t<75?5:g.t<150?7:8}
function overchargeActive(g){const a=g.encounters?.active;return a?.id==='reactor'&&g.t<a.until}
function encounterNotice(g,text){g.evoNotice={text,until:g.t+4}}
function endEncounter(g,success){
 const state=g.encounters,a=state?.active;if(!a)return;
 a.entry.status=success?'complete':'failed';state.active=null;
 if(a.id==='distress'&&success){
  g.xp+=35;g.p.hp=Math.min(g.maxHp,g.p.hp+10);sfx('xp');encounterNotice(g,'Сигнал: +35 XP · лечение 10 HP')
 }else if(a.id==='distress')encounterNotice(g,'Сигнал потерян');
 else encounterNotice(g,success?'Перегрузка завершена':'Перегрузка прервана')
}
function expireEncounter(g,notify=true){
 const state=g.encounters,q=state?.pending;if(!q)return;
 q.entry.status='skipped';state.pending=null;
 if(notify)encounterNotice(g,'Событие недоступно')
}
function encounterPosition(g){
 const p=g.p,station=stationAt(layoutIndex);
 const valid=q=>!blocked(q.x,q.y,55)&&!labOverlap(q.x,q.y,55)&&localGates().every(gate=>dist(gate,q)>115)&&(!station||dist(q,station)>110)&&
  (!g.mission||Object.keys(escapeSites).every(id=>dist(q,escapePoint(id))>120))&&
  (!g.anomaly||dist(q,g.anomaly)>g.anomaly.r+64)&&(!g.pool||dist(q,g.pool)>110);
 // Deterministic geometry search; no combat RNG is consumed by a skipped event.
 const start=(Math.floor(g.t)+layoutIndex*7)%32;
 for(const r of [215,275,160,330])for(let i=0;i<32;i++){
  const a=(start+i)*Math.PI/16,q={x:Math.round(p.x+Math.cos(a)*r),y:Math.round(p.y+Math.sin(a)*r)};
  if(valid(q)&&clearPath(p,q,R))return q
 }
 // A fallback reachable through normal corridors, even without direct line of sight.
 const nav=navField(p);if(!nav)return null;
 let best=null,score=Infinity;
 for(let i=0;i<N;i++){
  if(nav.d[i]<0)continue;const q=center(i),d=dist(p,q);
  if(d<140||d>360||!valid(q))continue;
  const s=Math.abs(d-215)+nav.d[i]*3;if(s<score){score=s;best=q}
 }
 return best
}
function offerEncounter(g,random=()=>encounterRandom(g)){
 const state=g.encounters;
 if(mode!=='playing'||game!==g||!state||state.pending||state.active||g.p.hp<=0||g.boss||labProtected(g)||g.t>=235||
    state.next>=encounterTimes.length||g.t<encounterTimes[state.next]||g.t<(state.retryAt||0)||
    g.labAttack||g.labBestiary||g.labBoss||g.labWeapon||g.labShip)return false;
 const q=encounterPosition(g);if(!q){state.retryAt=g.t+.75;return false}
 const pool=Object.keys(encounterDefs).filter(id=>!state.seen.includes(id));
 const id=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
 state.next++;state.seen.push(id);
 const entry={id,status:'available'};state.history.push(entry);
 state.pending={...q,id,entry,deck:layoutIndex,until:Math.min(g.t+encounterLifetime,235),hold:0};
 return true
}
function acceptEncounter(g,q,random=()=>encounterRandom(g)){
 const state=g.encounters,d=encounterDefs[q.id],entry=q.entry;
 if(!d||!state||state.pending!==q||entry.status!=='available'||state.active||!d.cost(g)||mode!=='playing'||
    g.p.hp<=0||labProtected(g)||labOverlap(q.x,q.y,55)||(!shipWorld&&q.deck!==layoutIndex)||g.t>=q.until||q.hold<encounterHold||g.dashActive||g.moving||dist(g.p,q)>encounterRadius||!clearPath(g.p,q,R))return false;
 const id=q.id;
 state.pending=null;state.fx={x:q.x,y:q.y,id,deck:q.deck,until:g.t+.8};entry.status='complete';
 if(id==='distress'){
  setSanity(g,g.sanity-12);entry.status='active';state.active={id,until:g.t+20,startKills:creditedKills(g),goal:distressTarget(g),entry}
 }else if(id==='altar'){
  setSanity(g,g.sanity-25);g.damageMult+=.1;encounterNotice(g,'Алтарь: баз. урон +10%')
 }else if(id==='cache'){
  g.p.hp-=12;g.taken+=12;if(typeof recordHurtFeedback==='function')recordHurtFeedback(g,12,'cache');
  const rewards=['xp','hp'];if(g.sanity<g.maxSanity)rewards.push('sanity');
  const reward=rewards[Math.min(rewards.length-1,Math.floor(random()*rewards.length))];
  if(reward==='hp'){const gained=Math.min(20,g.maxHp-g.p.hp);g.p.hp+=gained;encounterNotice(g,'Контейнер: +'+gained+' HP')}
  else if(reward==='sanity'){const gained=Math.min(20,g.maxSanity-g.sanity);setSanity(g,g.sanity+gained);encounterNotice(g,'Контейнер: +'+Math.round(gained)+' рассудка')}
  else{g.xp+=30;encounterNotice(g,'Контейнер: +30 XP')}
  if(typeof rewardVault!=='undefined')g.cacheReceipt=g.evoNotice.text;
 }else{
  setSanity(g,g.sanity-12);entry.status='active';state.active={id,until:g.t+15,entry}
 }
 sfx('upgrade');return true
}
function tickEncounter(g,dt){
 const state=g.encounters;if(!state||mode!=='playing')return;
 const a=state.active;
 if(a){
  if(a.id==='distress'){
   if(g.t<=a.until&&creditedKills(g)-a.startKills>=a.goal)endEncounter(g,true);
   else if(g.t>=a.until)endEncounter(g,false)
  }else if(g.t>=a.until)endEncounter(g,true)
 }
 const q=state.pending;if(!q)return;
 if(g.t>=q.until||g.boss||labOverlap(q.x,q.y,55)){expireEncounter(g);return}
 if(labProtected(g)){q.hold=0;return}
 const ok=(shipWorld||q.deck===layoutIndex)&&!g.dashActive&&!g.moving&&dist(g.p,q)<=encounterRadius&&clearPath(g.p,q,R)&&encounterDefs[q.id].cost(g);
 q.hold=ok?Math.min(encounterHold,q.hold+dt):0;
 if(q.hold>=encounterHold)acceptEncounter(g,q)
}
function encounterDirection(p,q){
 const dirs=['→','↘','↓','↙','←','↖','↑','↗'];return dirs[(Math.round(Math.atan2(q.y-p.y,q.x-p.x)/(Math.PI/4))+8)%8]
}
function encounterStatus(g){
 const state=g.encounters,a=state?.active,q=state?.pending;
 if(a){
  const left=Math.max(0,Math.ceil(a.until-g.t));
  return a.id==='distress'?'Сигнал: '+Math.min(a.goal,creditedKills(g)-a.startKills)+'/'+a.goal+' · '+left+' с':'Перегрузка · '+left+' с'
 }
 if(!q)return '';
 const left=Math.max(0,Math.ceil(q.until-g.t)),d=encounterDefs[q.id];
 if((!shipWorld&&q.deck!==layoutIndex))return d.name+' · '+decks[q.deck].name+' · '+left+' с';
 if(dist(g.p,q)<=encounterRadius){
  if(!d.cost(g))return d.name+' · '+(q.id==='cache'?'мало HP':'мало рассудка');
  return d.name+' · стойте '+Math.max(0,encounterHold-q.hold).toFixed(1)+' с'
 }
 return encounterDirection(g.p,q)+' '+d.name+' · '+left+' с'
}
function shipStep(g,dt){
 if(g.labAttack||g.labBestiary||g.labBoss||g.labWeapon&&!g.labShip)return;
 if(shipWorld){
  const at=shipWorld.zone(g.p.x,g.p.y);
  if(at!==layoutIndex){layoutIndex=g.deck=at;g.stationHold=0;g.evoNotice={text:decks[at].name,until:g.t+2};const state=deckState(g,at);if(!state.visited){state.visited=true;state.nextEvent=g.t+5}}
 }
 const id=layoutIndex,deck=decks[id],st=deckState(g,id),p=g.p,station=stationAt(id);
 if(!shipWorld&&!g.boss?.hp&&g.t>=(g.deckReady||0)&&g.moving){
  for(const [key,target] of Object.entries(deck.links)){
   const i=+key;
   if(dist(p,gates[i])<37){if(!deckUnlocked(g,target)){if(g.t>=(g.lockHintAt||0)){g.evoNotice={text:deckRequirement(target),until:g.t+2};g.lockHintAt=g.t+2}break}const entry=+Object.keys(decks[target].links).find(k=>decks[target].links[k]===id);changeDeck(g,target,entry);return}
  }
 }
 if(station&&(!shipWorld||deckUnlocked(g,id))&&!st.used&&g.t>=(g.stationReady||0)&&dist(p,station)<50&&!g.dashActive){
  g.stationHold=(g.stationHold||0)+dt;
  if(g.stationHold>=.75){
   g.stationHold=0;
   if(deck.station.kind==='power'){reactorMenu(g);return}
   st.used=true;
   if(deck.station.kind==='med'){p.hp=Math.min(g.maxHp,p.hp+45);setSanity(g,g.sanity+35)}
   if(deck.station.kind==='cargo'){g.xp+=85;g.damageMult+=.15}
   g.evoNotice={text:deck.station.kind==='med'?'Медстанция активирована':deck.station.kind==='cargo'?'Тайник вскрыт':'Перегрузки отключены',until:g.t+3};sfx('xp')
  }
 }else g.stationHold=0;
 if(deck.event&&!g.shipEvent&&g.t>=st.nextEvent&&g.t>=st.disabledUntil){
  const spots=[{x:768,y:270},{x:280,y:520},{x:1250,y:520},{x:768,y:720}].map(q=>worldPoint(id,q)).filter(q=>!blocked(q.x,q.y,20));
  if(!spots.length)return;
  const q=spots[Math.floor(Math.random()*spots.length)];g.shipEvent={...q,type:deck.event,r:deck.event==='steam'?88:100,arm:g.t+1.45,until:g.t+4.6,tick:0};
  st.nextEvent=g.t+12+Math.random()*9;sfx('warning');
 }
 const e=g.shipEvent;if(!e)return;
 if(g.t>=e.until){g.shipEvent=null;return}
 if(g.t>=e.arm&&dist(p,e)<e.r+R&&!g.dashActive){
  if(e.type==='cryo')g.zoneSlow=Math.min(g.zoneSlow,.58);
  if(g.t>=e.tick){e.tick=g.t+.9;hurt(e.type==='arc'?15:e.type==='steam'?11:7)}
 }
}
const neighbors=i=>{const x=i%COLS,y=Math.floor(i/COLS),a=[];if(x>0)a.push(i-1);if(x<COLS-1)a.push(i+1);if(y>0)a.push(i-COLS);if(y<ROWS-1)a.push(i+COLS);return a};
function clearPath(a,b,r){let d=dist(a,b),n=Math.max(1,Math.ceil(d/8));for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true}
function cellAt(p){return clamp(Math.floor((p.x-navX)/CELL),0,COLS-1)+clamp(Math.floor((p.y-navY)/CELL),0,ROWS-1)*COLS}
function nearestCell(p,r,field=null){const i=cellAt(p),x=i%COLS,y=Math.floor(i/COLS);let best=-1,score=Infinity;for(let yy=Math.max(0,y-3);yy<=Math.min(ROWS-1,y+3);yy++)for(let xx=Math.max(0,x-3);xx<=Math.min(COLS-1,x+3);xx++){const j=yy*COLS+xx;if(!passable[j]||(field&&field[j]<0))continue;const c=center(j),d=dist(p,c);if(d<score&&clearPath(p,c,r)){score=d;best=j}}return best}
function navField(p){let target=nearestCell(p,15);if(target<0)return null;let d=new Int16Array(N);d.fill(-1);let q=new Int32Array(N),a=0,b=1;q[0]=target;d[target]=0;while(a<b){let i=q[a++];for(const j of (shipEdges?shipEdges[i]:neighbors(i)))if(passable[j]&&d[j]<0&&((shipEdges&&!shipWorld?.lab?.locked)||clearPath(center(i),center(j),17))){d[j]=d[i]+1;q[b++]=j}}return {d,target,until:game.t+.3}}
function chase(e,p,dt){let target=p;if(!clearPath(e,p,e.r)){const f=game.nav?.d;if(f){let i=nearestCell(e,e.r,f);if(i>=0){let c=center(i),next=i;for(let j of neighbors(i))if(f[j]>=0&&f[j]<f[next]&&clearPath(e,center(j),e.r))next=j;target=next===i?c:center(next)}}}const a=Math.atan2(target.y-e.y,target.x-e.x);e.dir=a;const speed=Math.min(e.speed*dt,dist(e,target));move(e,Math.cos(a)*speed,Math.sin(a)*speed,e.r)}
// Collision-aware impulses, with resistance and a brief stun immunity window.
function combatReaction(e,kind,angle,blast){
 const g=game;if(e.hp<=0||e.elder||e.mini||e.secretBoss||e.archonNode||(kind==='pulse'&&e.state==='charge'))return;
 if(kind==='shotgun'&&blast!=null&&e.lastBlast===blast)return;
 if(kind==='shotgun')e.lastBlast=blast;
 const force=({rifle:45,shotgun:300,pulse:230,disc:100,blades:55,abyss:90,lash:45})[kind]||0;
 const resist=e.kind==='shellback'?.35:e.state==='charge'?.24:e.special==='charger'?.54:e.jammer?.58:e.fast?1.12:.86;
 if(force){
  e.kvx=clamp((e.kvx||0)+Math.cos(angle)*force*resist,-320,320);e.kvy=clamp((e.kvy||0)+Math.sin(angle)*force*resist,-320,320);
  if((kind==='shotgun'||kind==='pulse')&&e.state!=='charge')e.recoilUntil=Math.max(e.recoilUntil||0,g.t+(e.special==='charger'?.10:.20))
 }
 if(kind==='coil'&&e.state!=='charge'&&g.t>=(e.stunReady||0)){
  e.stunUntil=g.t+(e.special?.33:.58);e.stunReady=g.t+1.35;
  if(e.state==='windup'){e.state='chase';e.cd=Math.max(e.cd||0,.8)}cancelEnemyMelee(e,g);
 }
}
function reactionStep(e,g,dt){
 if(e.kvx||e.kvy){
  const ox=e.x,oy=e.y,dx=e.kvx*dt,dy=e.kvy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5));
  for(let i=0;i<n;i++)move(e,dx/n,dy/n,e.r);
  if(e.sporeCarry)spreadShovedInfection(g,e,ox,oy);
  const decay=Math.exp(-9*dt);e.kvx*=decay;e.kvy*=decay;
  if(Math.hypot(e.kvx,e.kvy)<3)e.kvx=e.kvy=0;
 }
 return e.stunUntil>g.t||e.recoilUntil>g.t;
}
function muzzle(g,kind,a,evo=false){
 const p=g.p;p.fired=g.t;p.aim=a;p.weaponKick=kind==='shotgun'?1:.58;
 if(kind!=='rifle')g.flashes.push({x:p.x+Math.cos(a)*28,y:p.y-30+Math.sin(a)*28,a,kind,evo,at:g.t,life:kind==='shotgun'?.26:.20});
 if(kind==='shotgun')g.shake=Math.max(g.shake,.095);
}
const ACID_POOL={radius:52,grace:.45,duration:4.5,interval:.85,damage:6};
function spitterDeath(e,g){
 if(e.kind!=='spitter'&&e.special!=='spitter')return;
 const pools=g.acidPools??=[];
 pools.push({x:e.x,y:e.y,at:g.t,r:ACID_POOL.radius,until:g.t+ACID_POOL.duration,next:g.t+ACID_POOL.grace});
 burst(e.x,e.y,'#c3e44e',26);
 burst(e.x,e.y,'#789e31',16);
 sfx('spit');
}
function acidPoolStep(g){
 const pools=g.acidPools??[];
 g.acidPools=pools.filter(q=>g.t<q.until&&!labOverlap(q.x,q.y,q.r+8));
 if(labProtected(g)||g.t<(g.acidNextHitAt??0))return;
 for(const q of g.acidPools){
  if(g.t<q.next||dist(g.p,q)>acidEdge(q,Math.atan2(g.p.y-q.y,g.p.x-q.x))||!clearPath(q,g.p,2))continue;
  // The existing hit protection/dash immunity also prevents overlapping puddle damage stacks.
  if(hurt(ACID_POOL.damage)){g.acidNextHitAt=q.next=g.t+ACID_POOL.interval;break}
 }
}
function canTargetEnemy(g,e){return e.hp>0&&(e.secretBoss||e.archonNode||!labProtected(g)&&!labOverlap(e.x,e.y,e.r||0))&&(!(e.secretBoss||e.archonNode)||(typeof archonTargetable==='function'&&archonTargetable(g,e)))}
// Early progression is paced by high-value ordinary crystals only. Opening
// low-value drops, objectives, minis and elder rewards stay exactly as before.
function ordinarySynergyTarget(e){return !!e&&!e.elder&&!e.mini&&!e.secretBoss&&!e.archonNode&&!e.missionPod&&!e.ecoRaised}
function enemyCrystalValue(e,g){
 const n=e.xp??(e.elder?60:e.special?32:e.fast?18:24);
 if(n<28||!ordinarySynergyTarget(e))return n;
 const reduction=.10*clamp((g.t-12)/18,0,1)*(1-clamp((g.t-65)/85,0,1));
 return Math.max(1,Math.round(n*(1-reduction)));
}
const WEAPON_SYNERGIES=Object.freeze({
 conductor:Object.freeze({a:'coil',b:'disc',name:'Проводник',desc:'Разряд заряжает цель на 1,8 с. Диск копит 1 дополнительный рикошет к обычному врагу в пределах 260 ед., если попал в заряженную цель.',label:'+1 рикошет'}),
 thermal:Object.freeze({a:'flame',b:'pulse',name:'Термошок',desc:'Волна по горящей цели усиливает попадание на 10 баз. урона, оставляя не более 0,48 с горения. Не более 3 целей за волну.',label:'Термошок'}),
 rupture:Object.freeze({a:'abyss',b:'blades',name:'Разрыв',desc:'Бездна оставляет метку на 1,65 с. Первый клинок по метке усилен на 40% (макс. +14 баз. урона), 1 раз за призыв.',label:'Разрыв'}),
 spore:Object.freeze({a:'shotgun',mutation:'flesh',partnerName:'Чужая плоть',name:'Перенос спор',desc:'Отброшенный дробовиком обычный враг заражает одного соседа по направлению толчка. 3 тика по 4 баз. урона; не более 1 переноса на выстрел.',label:'Споры'}),
 cinder:Object.freeze({a:'rifle',b:'flame',name:'Жар в шлейфе',desc:'Пуля в горящей цели выбрасывает жар на 2 врагов за ней. Негорящие поджигаются на 1,05 с; уже горящие получают следующий тик раньше (через 0,15 с). Горение источника остаётся не более 0,48 с. КД 0,85 с.',label:'Шлейф жара'}),
 echo:Object.freeze({a:'abyss',mutation:'eye',partnerName:'Третий глаз',name:'Эхо фантома',desc:'При 4–30 рассудка после удара Бездной: фантом рядом с целью исчезает за 3 рассудка. Эхо: 12 баз. урона до 2 врагов. Не чаще 4 с; охотник невосприимчив.',label:'Эхо фантома'})
});
function synergyActive(g,key){const q=WEAPON_SYNERGIES[key];return !!q&&g[q.a]>=2&&(q.mutation?(g.mutations?.[q.mutation]||0)>=1:g[q.b]>=2)}
function activeSynergies(g){return Object.keys(WEAPON_SYNERGIES).filter(k=>synergyActive(g,k))}
function synergyRecord(g,key,e,a=0,detail={}){
 const q=WEAPON_SYNERGIES[key];if(!q)return;
 const list=g.synergyFx??=[];while(list.length>=12)list.shift();
 const label=g.t>=(g.synergyLabelAt??0);if(label)g.synergyLabelAt=g.t+.65;
 const chain=g.t-(g.lastProcAt??-Infinity)<=1.2?g.procChain+1:1;
 g.procChain=chain;g.lastProcAt=g.t;
 list.push({key,x:e.x,y:e.y,a,at:g.t,label,chain,...detail});
 const counts=g.synergyCounts??={};counts[key]=(counts[key]||0)+1;
}
function markWeaponSynergy(g,e,kind){
 if(e.hp<=0||!ordinarySynergyTarget(e))return;
 if(kind==='coil'&&synergyActive(g,'conductor'))e.conductiveUntil=g.t+1.8;
 if(kind==='abyss'&&synergyActive(g,'rupture'))e.abyssScarUntil=g.t+1.65;
}
function thermalSynergyPower(g,q,e,a){
 if(!synergyActive(g,'thermal')||!ordinarySynergyTarget(e)||!(e.burnUntil>=g.t)||(q.thermalHits??0)>=3)return 0;
 q.thermalHits=(q.thermalHits??0)+1;e.burnUntil=Math.min(e.burnUntil,g.t+.48);synergyRecord(g,'thermal',e,a);return 10;
}
function bladeSynergyPower(g,f,e,a){
 if(!synergyActive(g,'rupture')||!ordinarySynergyTarget(e)||f.ruptureUsed||!(e.abyssScarUntil>=g.t))return 0;
 f.ruptureUsed=true;e.abyssScarUntil=-Infinity;synergyRecord(g,'rupture',e,a);return Math.min(14,Math.round(f.power*.40));
}
function storeDiscSynergy(g,d,e){
 if(synergyActive(g,'conductor')&&ordinarySynergyTarget(e)&&!d.conductorStored&&!d.conductorUsed&&e.conductiveUntil>=g.t){
  d.conductorStored=true;e.conductiveUntil=-Infinity;
 }
}
function extraDiscTarget(g,d,e,a,normalNext){
 // A reserve bounce is spent only when the original flight would end: no
 // remaining hit budget, or no visible normal target within 210. Even if
 // spare budget remains, the reserve gets exactly one final ordinary hit.
 if((d.left>0&&normalNext)||!d.conductorStored||d.conductorUsed||!synergyActive(g,'conductor'))return null;
 const next=targets(g,d,260).find(q=>ordinarySynergyTarget(q)&&!d.seen.has(q));if(!next)return null;
 d.conductorUsed=true;d.left=1;d.until=Math.max(d.until,g.t+Math.min(.4,dist(d,next)/780+.1));synergyRecord(g,'conductor',e,a);return next;
}

const DEEP_SYNERGY=Object.freeze({sporeCarry:.44,sporeTick:.4,sporeHits:3,sporePower:4,cinderRange:108,cinderBurn:1.05,cinderCooldown:.85,echoRange:85,echoRadius:76,echoPower:12,echoCost:3,echoCooldown:4});
function deepOrdinary(g,e){return ordinarySynergyTarget(e)&&canTargetEnemy(g,e)}
function primeShovedInfection(g,e,kind,a,blast){
 if(kind!=='shotgun'||blast==null||!synergyActive(g,'spore')||!deepOrdinary(g,e)||e.state==='charge'||blast<=(g.sporeBlastUsed??-1)||e.lastBlast!==blast||Math.hypot(e.kvx||0,e.kvy||0)<50)return;
 g.sporeBlastUsed=blast;e.sporeCarry={a,until:g.t+DEEP_SYNERGY.sporeCarry};
}
function spreadShovedInfection(g,e,ox,oy){
 const q=e.sporeCarry;if(!q)return;
 if(g.t>=q.until||!synergyActive(g,'spore')||!deepOrdinary(g,e)||e.state==='charge'){e.sporeCarry=null;return}
 const dx=e.x-ox,dy=e.y-oy,d=Math.hypot(dx,dy);if(d<.4||dx*Math.cos(q.a)+dy*Math.sin(q.a)<=0)return;
 const target=g.enemies.filter(k=>k!==e&&deepOrdinary(g,k)&&!k.infection&&g.t>=(k.infectionReadyAt||0)&&dist(e,k)<=e.r+k.r+5&&
  (k.x-e.x)*dx+(k.y-e.y)*dy>0&&clearPath(e,k,2)).sort((a,b)=>dist(e,a)-dist(e,b))[0];
 if(!target)return;
 e.sporeCarry=null;target.infection={next:g.t+DEEP_SYNERGY.sporeTick,left:DEEP_SYNERGY.sporeHits};target.infectionReadyAt=g.t+2.2;
 synergyRecord(g,'spore',target,Math.atan2(dy,dx),{source:{x:e.x,y:e.y}});
}
function tickDeepSynergies(g){
 for(const e of g.enemies){
  if(e.sporeCarry&&g.t>=e.sporeCarry.until)e.sporeCarry=null;
  const q=e.infection;if(!q)continue;
  if(!deepOrdinary(g,e)||!synergyActive(g,'spore')){e.infection=null;continue}
  if(g.t+1e-8<q.next)continue;
  q.next+=DEEP_SYNERGY.sporeTick;q.left--;if(!q.left)e.infection=null;
  damageEnemy(e,DEEP_SYNERGY.sporePower,'infection');
 }
}
function spreadCinders(g,e,kind,a){
 if(kind!=='rifle'||!synergyActive(g,'cinder')||!ordinarySynergyTarget(e)||!(e.burnUntil>g.t)||g.t<(g.cinderReadyAt||0)||labProtected(g))return;
 const targets=g.enemies.filter(k=>k!==e&&deepOrdinary(g,k)&&(!(k.burnUntil>=g.t)||k.burnNext>g.t+.15)&&dist(e,k)<=DEEP_SYNERGY.cinderRange&&
  Math.cos(Math.atan2(k.y-e.y,k.x-e.x)-a)>=.82&&clearPath(e,k,2)).sort((l,r)=>Number(l.burnUntil>=g.t)-Number(r.burnUntil>=g.t)||dist(e,l)-dist(e,r)).slice(0,2);
 if(!targets.length)return;
 g.cinderReadyAt=g.t+DEEP_SYNERGY.cinderCooldown;e.burnUntil=Math.min(e.burnUntil,g.t+.48);
 for(const k of targets){if(k.burnUntil>=g.t){k.burnUntil=Math.max(k.burnUntil,g.t+DEEP_SYNERGY.cinderBurn);k.burnNext=Math.min(k.burnNext,g.t+.15)}else{k.burnUntil=g.t+DEEP_SYNERGY.cinderBurn;k.burnNext=g.t+.45}}
 synergyRecord(g,'cinder',e,a,{targets:targets.map(k=>({x:k.x,y:k.y}))});
}
function phantomEcho(g,hitTargets){
 if(!synergyActive(g,'echo')||g.sanity<4||g.sanity>30||g.t<(g.echoReadyAt||0)||labProtected(g))return;
 const q=(g.ghosts||[]).filter(q=>q.until>g.t&&!labOverlap(q.x,q.y,12)&&hitTargets.some(e=>ordinarySynergyTarget(e)&&dist(q,e)<=DEEP_SYNERGY.echoRange&&clearPath(e,q,2)))
  .sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0];
 if(!q)return;
 const victims=targets(g,q,DEEP_SYNERGY.echoRadius).filter(e=>deepOrdinary(g,e)).slice(0,2);if(!victims.length)return;
 g.echoReadyAt=g.t+DEEP_SYNERGY.echoCooldown;g.ghosts=g.ghosts.filter(k=>k!==q);q.until=0;
 if(typeof mindRecord==='function')mindRecord(g,'phantomFade',q);
 setSanity(g,g.sanity-DEEP_SYNERGY.echoCost);
 synergyRecord(g,'echo',q,0,{targets:victims.map(k=>({x:k.x,y:k.y}))});
 for(const e of victims)damageEnemy(e,DEEP_SYNERGY.echoPower,'phantomEcho');
}
function clearDeepStatuses(g){for(const e of g.enemies){e.sporeCarry=null;e.infection=null}}
function damageEnemy(e,amount,kind='rifle',angle=null,blast=null,ecoTransfer=null){
 if(e.hp<=0)return;
 const g=game;
 if(!canTargetEnemy(g,e))return;
 const surge=typeof powerLoop!=='undefined'?powerLoop.factor(g,e):1;
 const raw=ecoTransfer??Math.round(amount*surge*baseDamageMultiplier(g)*sanityDamageFactor(g,kind)*(g.branches?mutationBranches.factor(g,e):1));
 if(e.archonNode){damageArchonNode(g,e,raw);return;}
 // Chitin absorbs part of a heavy hit. Small hits keep their full value.
 const incoming=angle??Math.atan2(e.y-g.p.y,e.x-g.p.x);
 const armored=e.kind==='shellback'&&['rifle','shotgun','disc','blades','lash'].includes(kind)&&Math.cos(incoming-(e.dir||0))<-.34&&!(e.stunUntil>g.t);
 if(armored)e.guardUntil=g.t+.22;
 const rearBonus=e.kind==='shellback'&&e.state==='recover'&&Math.cos(incoming-(e.dir||0))>.34?1.35:1;
 const bossDmg=raw>35?Math.round(35+15*(1-Math.exp(-(raw-35)/38))):raw;
 let dmg=Math.min(e.hp,e.secretBoss?secretBossDamage(e,raw,g.t):e.elder?Math.round(bossDmg*(e.recoverUntil>g.t?1.3:1)):e.mini?Math.max(1,Math.min(65,Math.round(raw*(e.recoverUntil>g.t?1.4:.66)))):armored?Math.max(1,Math.round(raw*.32)):Math.round(raw*rearBonus));
 if(dmg<=0)return;
 const transfer=ecoTransfer==null&&typeof ecoRedirect==='function'?ecoRedirect(g,e,dmg):null;
 if(transfer){dmg-=transfer.amount;damageEnemy(transfer.source,0,'ecoLink',null,null,transfer.amount)}
 if(typeof ecoInterruptDamage==='function')ecoInterruptDamage(e,g,kind,dmg);
 e.hp-=dmg;g.dealt+=dmg;e.hit=.14;e.healthUntil=g.t+1.6;if(ecoTransfer==null)markWeaponSynergy(g,e,kind);
 angle=angle??Math.atan2(e.y-g.p.y,e.x-g.p.x);
 if(ecoTransfer==null){combatReaction(e,kind,angle,blast);primeShovedInfection(g,e,kind,angle,blast);spreadCinders(g,e,kind,angle)}
 const color=armored?'#a4c6d6':({shotgun:'#e5ad68',coil:'#8eeaf0',pulse:'#a3ede0',flame:'#ff9355',abyss:'#c3a3db',lash:'#dab0e7',disc:'#9ce3cf',blades:'#dbdec2',infection:'#a1b67c',phantomEcho:'#a6bad1'})[kind]||'#d0e9d8';
 if(g.impacts.length<128)g.impacts.push({x:e.x,y:e.y-(e.elder?5:10),angle,kind,color,at:g.t,life:kind==='flame'?.24:['rifle','shotgun','disc'].includes(kind)?.30:.19,damage:dmg,killed:e.hp===0,armored});
 if(e.lastImpactSound==null||g.t-e.lastImpactSound>.06){sfx('impact');e.lastImpactSound=g.t}
 burst(e.x,e.y,color,kind==='shotgun'?4:5);if(e.hp===0){if(e.jammer&&typeof rewardVault!=='undefined')rewardVault.drop(g,e);if(typeof ecoDead==='function')ecoDead(g,e);if(e.ecoRaised){burst(e.x,e.y,'#bb9067',12);sfx('kill');return}if(e.secretBoss){defeatSecretBoss(g,e);return}if(e.elder){e.ishMarkFx=[];e.ishBeamFx=[];e.ishVolleyFx=null}const firstPackKill=countKill(g,e);if(ecoTransfer==null&&typeof powerLoop!=='undefined')powerLoop.killed(g,e);if(ecoTransfer==null&&firstPackKill&&g.branches&&!e.missionPod)mutationBranches.killed(g,e);const routeKill=ecoTransfer==null&&typeof missionRouteKilled==='function'&&missionRouteKilled(g,e,kind);if(ecoTransfer==null&&firstPackKill&&!e.missionRoute)mutantDashRefund(g,kind);if(e.missionPod){if(!routeKill&&g.mission){g.mission.podDefeated++;if(medWaveReady(g.mission))missionNotice(g,'Заражённые убиты · заберите коды');}}else if(!e.lateElder)g.pickups.push({x:e.x,y:e.y,lucid:!!e.special,value:enemyCrystalValue(e,g)});burst(e.x,e.y,'#619e7d',12);spitterDeath(e,g);if(e.kind==='carrier')broodBurst(e,g);if(e.mini)unlockDecks(g,e);awardLabCard(g,e);sfx('kill')}}
const upgrades=[
{id:'rifle',name:'Рельсовая винтовка',desc:g=>'Базовый урон выстрела +5',apply:g=>g.rifle++},
{id:'speed',name:'Сапоги контрабандиста',desc:g=>'Скорость передвижения +15',apply:g=>g.speed+=15},
{id:'hp',name:'Броня абордажника',desc:g=>'Макс. здоровье +20 · лечит 20 HP',apply:g=>{g.maxHp+=20;g.p.hp=Math.min(g.maxHp,g.p.hp+20)}},
{id:'pulse',name:'Приливная волна',desc:g=>g.pulse?'Урон волны +8 · отталкивает врагов':'Расходящаяся волна до 230 ед. · отталкивает врагов · 3,8 с',apply:g=>{g.pulse++;g.pulseCd=0}},
{id:'coil',name:'Дуговой разряд',desc:g=>g.coil?'Урон разряда +6 · оглушение':'До '+(hasArtifact(g,'arcRelic')?4:3)+' целей каждые 2 с (базово) · оглушает',apply:g=>{g.coil++;g.coilCd=0}},
{id:'focus',name:'Якорь сознания',desc:g=>'Восстановить до 40 очков рассудка',apply:g=>applySanityChoice(g,'focus')},
{id:'heal',name:'Настойка смотрителя',desc:g=>'Лечит до 30 HP',apply:g=>g.p.hp=Math.min(g.maxHp,g.p.hp+30)}
];
// Preserve early builds: five full choices for Eye and Flesh.
// The next five and all later choices have diminishing returns.
const EYE_STACK=Object.freeze([10,7,4]),FLESH_STACK=Object.freeze([35,30,15]);
function mutationStackStep(n,steps,first=5,second=10){return n<first?steps[0]:n<second?steps[1]:steps[2]}
function mutationStackTotal(n,steps,first=5,second=10){return Math.min(n,first)*steps[0]+Math.min(second-first,Math.max(0,n-first))*steps[1]+Math.max(0,n-second)*steps[2]}
function nextEyeBonus(g){return mutationStackStep(g.mutations.eye||0,EYE_STACK,5,10)}
function nextFleshGain(g){return mutationStackStep(g.mutations.flesh||0,FLESH_STACK)}
function thirdEyeBonus(g){return mutationStackTotal(g.mutations.eye||0,EYE_STACK,5,10)*(sanityPoints(g)<10?2:1)}
// Static bonuses stay in damageMult; compute the Eye stacks from current sanity on every hit.
function baseDamageMultiplier(g){return g.damageMult+thirdEyeBonus(g)/100}
const mutations=[
{id:'eye',name:'Третий глаз',desc:g=>`Урон +${nextEyeBonus(g)}%. При рассудке ниже 10: +${2*nextEyeBonus(g)}%`,apply:g=>applySanityChoice(g,'eye')},
{id:'flesh',name:'Чужая плоть',desc:g=>`Макс. HP +${nextFleshGain(g)} · лечит ${nextFleshGain(g)} HP · скорость −15 (мин. 90)`,apply:g=>{const gain=nextFleshGain(g);g.maxHp+=gain;g.p.hp=Math.min(g.maxHp,g.p.hp+gain);g.speed=Math.max(90,g.speed-15)}},
{id:'parasite',name:'Паразит реактора',desc:g=>'Перезарядка автоатак −12% базовой (мин. 50%) · макс. рассудок −10 (мин. 50)',apply:g=>{g.cooldownMult=Math.max(.5,g.cooldownMult-.12);applySanityChoice(g,'parasite')}}
];
// Artifacts are run-local rewards; rarity is weighted per remaining item.
const rarities={common:{label:'Обычный',weight:8},rare:{label:'Редкий',weight:5},epic:{label:'Эпический',weight:2},cursed:{label:'Проклятый',weight:1}};
const artifacts=[
 {id:'navigator',rarity:'common',name:'Компас навигатора',desc:'Скорость передвижения +12',apply:g=>g.speed+=12},
 {id:'bonePlate',rarity:'common',name:'Костяная пластина',desc:'Макс. HP +15 · лечит 15 HP',apply:g=>{g.maxHp+=15;g.p.hp=Math.min(g.maxHp,g.p.hp+15)}},
 {id:'resonator',rarity:'rare',name:'Резонатор пустоты',desc:'Бонус к базовому урону +10%',apply:g=>g.damageMult+=.1},
 {id:'dashCoil',rarity:'rare',name:'Катушка рывка',desc:'Перезарядка рывка −0,5 с',apply:g=>{}},
 {id:'quietSeal',rarity:'epic',name:'Печать тишины',desc:'Фоновая потеря рассудка ×0,8 · сочетается со стабилизацией · не защищает от ударов и разломов',apply:g=>{}},
 {id:'arcRelic',rarity:'epic',name:'Грозовой осколок',desc:'Бонус к базовому урону +5% · дуговой разряд поражает на 1 цель больше',apply:g=>g.damageMult+=.05},
 {id:'blackHeart',rarity:'cursed',name:'Чёрное сердце',desc:'Бонус к базовому урону +20% · макс. рассудок −15 (мин. 50)',apply:g=>{g.damageMult+=.2;applySanityChoice(g,'blackHeart')}},
 {id:'bloodClock',rarity:'cursed',name:'Кровавые часы',desc:'Перезарядка автоатак −15% базовой (мин. 50%) · макс. HP −15 (мин. 40)',apply:g=>{g.cooldownMult=Math.max(.5,g.cooldownMult-.15);g.maxHp=Math.max(40,g.maxHp-15);g.p.hp=Math.min(g.maxHp,g.p.hp)}}
];
function hasArtifact(g,id){return g.artifacts?.[id]===true}
function ownedArtifacts(g){return artifacts.filter(a=>hasArtifact(g,a.id))}
function mutationLevel(level){return level>=5&&level%5===0}
function drawArtifacts(g,random=Math.random){
 const pool=artifacts.filter(a=>!hasArtifact(g,a.id)),cards=[];
 while(pool.length&&cards.length<3){
  let ticket=random()*pool.reduce((n,a)=>n+rarities[a.rarity].weight,0);
  let i=pool.findIndex(a=>(ticket-=rarities[a.rarity].weight)<0);
  if(i<0)i=pool.length-1;
  cards.push(pool.splice(i,1)[0])
 }
 return cards
}
function takeArtifact(g,a){
 if(!artifacts.includes(a)||hasArtifact(g,a.id)||ownedArtifacts(g).length>=2)return false;
 g.artifacts??={};g.artifacts[a.id]=true;a.apply(g);return true
}
function mutationSummary(g){return (g.accepted?"Принятие Бездны · щупальца лечат 2 HP каждые 3 с при попадании. ":"")+(mutations.filter(m=>g.mutations[m.id]).map(m=>m.name+' ×'+g.mutations[m.id]+(m.id==='eye'?' (+'+thirdEyeBonus(g)+'% баз. урона)':m.id==='flesh'?' (+'+mutationStackTotal(g.mutations.flesh,FLESH_STACK)+' макс. HP)':'')).join(', ')||(g.accepted?'':'нет'))+(g.branches?mutationBranches.summary(g):'')}
function sanityPoints(g){return g.sanity}
function sanityDisplay(g){
 const v=g.sanity;
 const current=v>0&&v<1?'<1':v<11?String(Math.floor(v*10)/10):String(Math.floor(v));
 return current+' / '+g.maxSanity
}
function stateName(g){
 const n=sanityPoints(g);
 return n===0?'ПСИХОЗ':n<=10?'РАСПАД':n<=30?'БЕЗУМИЕ':n<=50?'ФАНТОМЫ':n<=70?'ШЁПОТ':'РАССУДОК'
}
// Sanity changes applied by upgrades, mutations and artifacts.
const SANITY_CHOICES=Object.freeze({eye:{points:-20},parasite:{cap:-10},blackHeart:{cap:-15},focus:{points:40},stabilize:{points:25}});
const STABILIZATION=Object.freeze({id:'stabilize',name:'Стабилизация сознания',desc:g=>(g.stabilizations<2?'Фоновая потеря рассудка −15% (макс. −30%) · ':'')+'Восстановить до 25 рассудка'+(!g.stabilizations?' · при рассудке >70 обычное оружие +8% урона':''),apply:g=>{g.stabilizations=Math.min(2,(g.stabilizations||0)+1);applySanityChoice(g,'stabilize')}});
function backgroundSanityFactor(g){return 1-.15*Math.min(2,g.stabilizations||0)}
// Biological sources include the hidden transformation and mutation-dependent evolutions.
function biologicalWeapon(g,kind){return kind==='abyss'||kind==='lash'||(['rifle','shotgun','flame'].includes(kind)&&evolved(g,kind))}
const MUTANT_DASH_REFUND=1;
function mutantDashRefund(g,kind){
 if(sanityPoints(g)>30||!biologicalWeapon(g,kind)||g.dashCd<=0||g.mutantDashRefunded)return;
 const before=g.dashCd;g.dashCd=Math.max(0,g.dashCd-MUTANT_DASH_REFUND);
 g.mutantDashRefunded=true;if(typeof recordMutationFeedback==='function')recordMutationFeedback(g,'dash',before-g.dashCd);
}
function sanityMoveFactor(g){
 return (sanityPoints(g)<=30&&!combatAffinity(g).bio) ? .8 : 1;
}
function combatAffinity(g){
 const weapons=arsenal(g),bio=g.accepted||weapons.some(k=>biologicalWeapon(g,k)),tech=weapons.some(k=>!biologicalWeapon(g,k));
 return {bio,tech}
}
function sanityDamageFactor(g,kind){
 const n=sanityPoints(g),bio=biologicalWeapon(g,kind);
 if(n<=30)return bio?1.25:1;
 if(n>70)return g.stabilizations>0&&!bio?1.08:1;
 const mix=combatAffinity(g);
 return mix.bio&&mix.tech?1.08:1
}
function activeBuild(g){
 const n=sanityPoints(g),{bio,tech}=combatAffinity(g);
 if(n<=30&&bio)return 'Мутант · биооружие +25% · биоубийство во время КД рывка: −1 с (1 раз за рывок)';
 if(n>30&&n<=70&&bio&&tech)return 'Гибрид · техно и био +8%';
 if(n>70&&g.stabilizations>0&&tech)return 'Некронавт · технооружие +8%';
 return ''
}
// Presentation only: read the same live rules used for combat, never change them.
function sanityEffects(g,compact=false){
 const n=sanityPoints(g),build=activeBuild(g),eye=thirdEyeBonus(g),effects=[];
 if(build)effects.push(compact&&n<=30?'Мутант · био +25%, биоубийство: КД рывка −1 с (1 раз за рывок)':build);
 if(eye)effects.push('Третий глаз: +'+eye+'% '+(compact?'баз. урона':'к базовому урону'));
 if(sanityMoveFactor(g)<1)effects.push('Скорость −20%');
 if(n===0)effects.push('Входящий урон +50% · Охотник');
 if(!g.accepted&&n<=10)effects.push('−2 HP / 4 с');
 if(n<=30)effects.push(compact?'Опасные метки и призраки':'Опасные метки: уходите из круга · Призраки: рывок сквозь них');
 else if(n<=50)effects.push(compact?'Призраки':'Призраки: рывок сквозь них');
 else if(n<=70)effects.push('Шёпот');
 if(g.stabilizations)effects.push((compact?'Фон. потеря −':'Фоновая потеря рассудка −')+g.stabilizations*15+'%');
 return effects.join(' · ')
}
function buildSummary(g){return sanityEffects(g)||'Нет активных эффектов рассудка'}
function currentSanityNotice(g){
 const effects=sanityEffects(g,true);
 if(g.sanityHudEffects!==effects){
  if(g.sanityHudEffects&&!effects)g.sanityRecoveryUntil=g.t+3;
  else g.sanityRecoveryUntil=0;
  g.sanityHudEffects=effects;
 }
 return effects||(g.sanityRecoveryUntil>g.t?'Рассудок стабилен':'')
}
function sanityAfterChoice(g,id){
 const effect=SANITY_CHOICES[id];
 if(!effect)return null;
 const maxSanity=effect.cap?Math.max(50,g.maxSanity+effect.cap):g.maxSanity;
 return {maxSanity,sanity:clamp(g.sanity+(effect.points||0),0,maxSanity)}
}
function applySanityChoice(g,id){
 const after=sanityAfterChoice(g,id);
 if(!after)return;
 g.maxSanity=after.maxSanity;setSanity(g,after.sanity)
}
function choiceHealthGauge(g){
 const hp=clamp(g.p.hp,0,g.maxHp);
 const percent=g.maxHp>0?100*hp/g.maxHp:0;
 return '<div class="choiceHealth"><div class="choiceSanityLine"><span>Здоровье (HP)</span><strong>'+hp+' / '+g.maxHp+'</strong></div><div class="choiceHealthTrack" role="meter" aria-label="Здоровье" aria-valuemin="0" aria-valuemax="'+g.maxHp+'" aria-valuenow="'+hp+'"><div class="choiceHealthFill" style="width:'+percent+'%"></div></div></div>'
}
function choiceSanityGauge(g){
 const value=sanityDisplay(g).replace('<','&lt;'),state=stateName(g);
 return '<div class="choiceSanity'+(g.sanity<=30?' critical':'')+'" role="group" aria-label="Состояние персонажа">'+choiceHealthGauge(g)+'<div class="choiceSanityLine"><span class="choiceSanityLabel">Рассудок</span><strong>'+value+'</strong>'+(state==='РАССУДОК'?'':'<span class="choiceSanityState">'+state+'</span>')+(sanityEffects(g)?'<span class="choiceSanityBuild">'+sanityEffects(g)+'</span>':'')+'</div><div class="sanityTrack" style="--sanity-cap:'+g.maxSanity+'%" role="meter" aria-label="Рассудок" aria-valuemin="0" aria-valuemax="'+g.maxSanity+'" aria-valuenow="'+g.sanity+'"><div class="choiceSanityFill" style="width:'+g.sanity+'%"></div></div></div>'
}
function setSanity(g,v){
 g.sanity=clamp(v,0,g.maxSanity);g.minSanity=Math.min(g.minSanity,g.sanity);
 const n=sanityPoints(g);
 if(n>=10)g.depth=0;
 if(n>10)g.decay=0;
 if(n>0){if(g.hunter&&typeof mindRecord==='function')mindRecord(g,'hunterFade',g.hunter);g.hunter=null;}
 if(n>50){if(typeof mindRecord==='function')for(const q of g.ghosts)if(q.until>g.t)mindRecord(g,'phantomFade',q);g.ghosts=[];}
 if(n>30)g.visions=[]
}
function nearPoint(p,d,r){
 const angle=Math.random()*Math.PI*2;
 for(let i=0;i<36;i++){
  const a=angle+i*2.4,q={x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)};
  if(!blocked(q.x,q.y,r))return q
 }
 return null
}
function mindStep(g,dt){
 const p=g.p;
 if(g.t>=g.nextPool){
  const q=nearPoint(p,190,48);
  if(q){g.pool={...q,until:g.t+14,left:38};g.nextPool=g.t+52}
  else g.nextPool=g.t+1
 }
 const pool=g.pool;
 if(pool){
  if(g.t>=pool.until||pool.left<=0)g.pool=null;
  else if(dist(p,pool)<=46){
   const gain=Math.min(pool.left,14*dt,g.maxSanity-g.sanity);
   pool.left-=gain;setSanity(g,g.sanity+gain)
  }
 }
 const n=sanityPoints(g);
 if(n<=70&&g.t>=g.whisperAt){sfx('whisper');g.whisperAt=g.t+(n<=30?6:10)}
 if(n<=50&&g.t>=g.ghostAt){
  const q=nearPoint(p,230,12);
  if(q){g.ghosts.push({...q,until:g.t+7});if(typeof mindBirth==='function')mindBirth(g,g.ghosts.at(-1));}
  g.ghostAt=g.t+(n<=30?5:8)
 }
 if(n===0&&!g.hunter){
  g.hunter=nearPoint(p,290,18);
  if(g.hunter){if(typeof mindBirth==='function')mindBirth(g,g.hunter);sfx('warning')}
 }
 // Shadows pass through bulkheads. Auto-aim stays on physical enemies.
 for(const q of g.hunter?[...g.ghosts,g.hunter]:g.ghosts){
  const hunter=q===g.hunter,d=dist(p,q),speed=hunter?92:72;
  const f=Math.min(1,dt*speed/Math.max(1,d));
  q.x+=(p.x-q.x)*f;q.y+=(p.y-q.y)*f;
  if(dist(q,p)<(hunter?37:28)){
   if(hunter){if(hurt(12)){if(typeof mindRecord==='function')mindRecord(g,'hunterHit',q);q.x-=Math.cos(p.dir)*25;q.y-=Math.sin(p.dir)*25}}
   else{q.until=0;burst(q.x,q.y,'#a5c7ba');let hit=false;if(!g.dashActive)hit=hurt(8);if(typeof mindRecord==='function')mindRecord(g,hit?'phantomHit':'phantomFade',q)}
  }
 }
 if(typeof mindRecord==='function')for(const q of g.ghosts)if(q.until!==0&&q.until<=g.t)mindRecord(g,'phantomFade',q);
 g.ghosts=g.ghosts.filter(q=>q.until>g.t);
 if(!g.accepted&&p.hp>0){
  if(n<=10){
   g.decay+=dt;
   if(g.decay>=4-1e-8){
    g.decay=0;const loss=Math.min(2,p.hp);p.hp-=loss;g.taken+=loss;if(typeof recordHurtFeedback==='function')recordHurtFeedback(g,loss,'decay');g.flash=.1;sfx('hurt')
   }
  }
  if(n<10&&p.hp>0){
   g.depth+=dt;
   if(g.depth>=60-1e-8){
    g.accepted=true;g.mutations.acceptance=1;g.lashAt=g.t;g.changedAt=g.t;
    g.evoNotice={text:'Принятие Бездны · Распад остановлен',until:g.t+5};
    burst(p.x,p.y,'#ff9fde',36);if(typeof recordMutationFeedback==='function')recordMutationFeedback(g,'acceptance');else sfx('victory')
   }
  }
 }
 if(g.accepted&&g.t>=g.lashAt&&p.hp>0){
  const victims=targets(g,p,200).slice(0,3);
  if(victims.length){
   g.lashAt=g.t+3;g.lashPose={at:g.t,angle:Math.atan2(victims[0].y-p.y,victims[0].x-p.x)};
   for(const e of victims){
    g.effects.push({k:'lash',x:p.x,y:p.y,tx:e.x,ty:e.y,hitOffset:e.elder?-5:-10,at:g.t,duration:WEAPON_FX_LIFE.lash,until:g.t+WEAPON_FX_LIFE.lash});
    damageEnemy(e,24,'lash')
   }
   const hpBefore=p.hp;p.hp=Math.min(g.maxHp,p.hp+2);if(typeof recordMutationFeedback==='function')recordMutationFeedback(g,'lash',p.hp-hpBefore);else sfx('coil')
  }
 }
}
function drawMind(g){
 ctx.save();
 const pool=g.pool;
 if(pool&&!(typeof drawClearRecoveryPool==='function'&&drawClearRecoveryPool(pool,g))) {
  ctx.save();ctx.translate(pool.x,pool.y);
  ctx.strokeStyle='#ffffff';ctx.fillStyle='#ffffff38';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,40,-Math.PI/2,Math.PI*2*pool.left/38-Math.PI/2);ctx.stroke();
  rect(-11,-3,22,6,'#ffffff');rect(-3,-11,6,22,'#ffffff');
  ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.font='bold 13px monospace';
  ctx.fillText('РАССУДОК +  '+Math.ceil(pool.until-g.t)+' с',0,-53);ctx.restore()
 }
 if(typeof mindEntityReady!=='function'||!mindEntityReady())for(const q of g.hunter?[...g.ghosts,g.hunter]:g.ghosts){
  drawMindGhost(ctx,q.x,q.y,g.t,q===g.hunter);
 }
 ctx.restore()
}
function drawMindGhost(pen,x,y,t,hunter){
 if(typeof mindGhostArt==='function'&&mindGhostArt(pen,x,y,t,hunter,10,true))return;
 pen.save();
 pen.translate(x,y);
 if(hunter)pen.scale(1.55,1.55);
 pen.globalAlpha=hunter?1:.68;
 pen.fillStyle=hunter?'#061a16':'#16332c';
 pen.strokeStyle=hunter?'#ffbc7f':'#c7ffe6';
 pen.lineWidth=2;
 pen.beginPath();
 pen.arc(0,0,14,Math.PI,2*Math.PI);
 for(let i=14;i>=-14;i-=4)pen.lineTo(i,14+Math.sin(t*7+i)*6);
 pen.closePath();
 pen.fill();
 pen.stroke();
 pen.fillStyle=hunter?'#ffc886':'#ddffeb';
 pen.fillRect(-9,-4,18,7);
 pen.fillStyle='#210f27';
 pen.fillRect(-2,-5,4,9);
 if(hunter){
  pen.fillStyle='#ffbc7f';
  pen.fillRect(-13,-18,4,11);
  pen.fillRect(9,-18,4,11);
 }
 pen.restore();
}
function drawWhispers(g){
 if(sanityPoints(g)>70||settings.quality==='low')return;
 ctx.save();ctx.lineWidth=2;
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side<0?0:vw,y=vh*(i+.5)/5,w=-side*(26+14*Math.sin(g.t*1.7+i));
  ctx.strokeStyle='#a8f8d352';ctx.beginPath();ctx.moveTo(x,y-60);
  ctx.bezierCurveTo(x+w*2,y-40,x-w,y+18,x+w,y+46);ctx.stroke()
 }
 ctx.restore()
}
function spawnAnomaly(g){
 const p=g.p, lead=g.moving?105:0;
 let x=p.x+lead*g.moveDir.x,y=p.y+lead*g.moveDir.y;
 if(blocked(x,y,12)){x=p.x;y=p.y}
 const type=(g.anomalyCount+1)%2?'rift':'gravity';if(labProtected(g)||labOverlap(x,y,type==='rift'?100:185))return;
 g.anomaly={x,y,r:100,type:++g.anomalyCount%2?'rift':'gravity',arm:g.t+1.15,until:g.t+8,tick:0};
 sfx('anomaly')
}
function updateAnomaly(g,dt){
 const safeLab=labProtected(g);
 if(typeof mindExpire==='function')mindExpire(g);
 if(g.anomaly&&labOverlap(g.anomaly.x,g.anomaly.y,g.anomaly.type==='rift'?g.anomaly.r:185))g.anomaly=null;
 if(g.anomaly&&g.t>=g.anomaly.until){if(typeof mindRecord==='function')mindRecord(g,g.anomaly.type==='rift'?'riftFade':'gravityFade',g.anomaly);g.anomaly=null;}
 g.visions=g.visions.filter(q=>!labOverlap(q.x,q.y,q.r+R));
 if(safeLab)g.nextAnomaly+=dt;else if(g.t>=g.nextAnomaly){spawnAnomaly(g);g.nextAnomaly=g.t+(g.boss?12:g.t>120?11:15)*(g.power==='weapon'?.8:1)}
 const a=g.anomaly,p=g.p;
 g.zoneSlow=1;
 const crowd=g.enemies.filter(e=>e.hp>0&&!e.archonNode&&(!safeLab||e.secretBoss)&&dist(e,p)<145).length;
 setSanity(g,g.sanity-dt*((g.boss?.hp>0?1.2:.65)+Math.min(3,crowd)*.85)*(g.power==='anchor'?.4:1)*(hasArtifact(g,'quietSeal')?.8:1)*backgroundSanityFactor(g)*(overchargeActive(g)?1.5:1));
 if(a&&g.t>=a.arm&&!a.open){a.open=true;sfx(a.type==='rift'?'split':'pull')}
 if(!safeLab&&a&&g.t>=a.arm&&!g.dashActive){
  const d=dist(a,p),rift=a.type==='rift';
  if(!rift&&d<185&&d>1){
   const pull=(d<a.r?64:42)*dt/d;
   move(p,(a.x-p.x)*pull,(a.y-p.y)*pull,R);
  }
  if(d<=a.r){
   if(rift)setSanity(g,g.sanity-19*dt);else g.zoneSlow=.70;
   if(g.t>=a.tick){hurt(rift?12:16);a.tick=g.t+.85}
  }
 }
 if(!safeLab&&sanityPoints(g)<=30){
  g.visionCd-=dt;
  if(g.visionCd<=0){
   if(!labOverlap(p.x,p.y,72+R)){g.visions.push({x:p.x,y:p.y,r:72,left:1});sfx('warning')}
   g.visionCd=g.sanity<=0?2.4:4
  }
 }else if(!safeLab)g.visionCd=2;
 for(const q of g.visions){
  q.left-=dt;
  if(q.left<=0){if(typeof mindRecord==='function')mindRecord(g,'markStrike',q);burst(q.x,q.y,'#88c8a9');if(!safeLab&&dist(p,q)<q.r+R)hurt(16)}
 }
 g.visions=g.visions.filter(q=>q.left>0)
}
const gear={
 rifle:['Винтовка','Рельсовая винтовка','Стреляет в ближайшую цель · базовый интервал 0,5 с'],
 pulse:['Импульс','Приливная волна','Расходится до 230 ед. · отталкивает врагов'],
 coil:['Разряд','Дуговой разряд','Цепная атака · оглушает врагов'],
 shotgun:['Дробовик','Дробовик','Веер из 5 дробин · отталкивает врагов'],
 disc:['Диск','Диск сингулярности','Отскакивает между врагами, не повторяя цели'],
 blades:['Клинки','Орбитальные клинки','Проявляются вокруг видимой группы врагов и рассекают область'],
 flame:['Огнемёт','Огнемёт','Поджигает врагов в конусе на 2 секунды'],
 abyss:['Око','Око Бездны','Биооружие · до 3 целей · цена атаки: 2 рассудка']
};
const recipes={
 rifle:['eye','Взгляд Бездны','Пробивает врагов · базовый интервал 0,4 с'],
 shotgun:['flesh','Костемёт','7 пробивающих костяных осколков'],
 flame:['parasite','Адское пламя','Горение наносит двойной урон · дальность +55'],
 blades:['pulse','Сингулярность','Четыре клинка притягивают обычных врагов к области рассечения']
};
function arsenal(g){return Object.keys(gear).filter(k=>g[k]>0)}
function evolved(g,k){return !!(recipes[k]&&g[k]===5&&(g.mutations[recipes[k][0]]||g[recipes[k][0]]))}
function recipe(g,k){
 if(!recipes[k])return '';
 const [key,name,effect]=recipes[k],need=mutations.find(m=>m.id===key)?.name||gear[key][1];
 return evolved(g,k)?effect:'Ур. 5 + '+need+' → '+name;
}
// A faster early reload supports the boarding starter; III–V and evolved cadence stay unchanged.
function shotgunInterval(level){return level<=2?1.2:1.4}
function synergyHint(g,k){
 const keys=Object.keys(WEAPON_SYNERGIES).filter(id=>{const q=WEAPON_SYNERGIES[id];return q.a===k||q.b===k||q.mutation===k});
 return keys.map(id=>{const q=WEAPON_SYNERGIES[id],partner=q.a===k?(q.mutation?q.partnerName:gear[q.b][0]):gear[q.a][0],req=q.mutation?(q.a===k?'мутация I':'оружие II'):'оба II';return synergyActive(g,id)?'Синергия: '+q.name:'Связь: '+q.name+' · '+partner+' · '+req}).join(' · ')
}
function synergyEquipment(g){
 const keys=Object.keys(WEAPON_SYNERGIES).filter(id=>{const q=WEAPON_SYNERGIES[id];return g[q.a]||(q.mutation?g.mutations?.[q.mutation]:g[q.b])});
 if(!keys.length)return '';
 return '<h3 class="artifactHeading">Синергии · '+activeSynergies(g).length+'/'+Object.keys(WEAPON_SYNERGIES).length+'</h3><div class="gearList">'+keys.map(id=>{const q=WEAPON_SYNERGIES[id],partner=q.mutation?q.partnerName+' '+Math.min(1,g.mutations?.[q.mutation]||0)+'/1':gear[q.b][0]+' '+Math.min(2,g[q.b]||0)+'/2';return '<div><b>'+q.name+' · '+(synergyActive(g,id)?'АКТИВНА':q.mutation?'II + I':'II + II')+'</b><small>'+gear[q.a][0]+' '+Math.min(2,g[q.a]||0)+'/2 + '+partner+'</small><small>'+q.desc+' Действует на обычных врагов.</small></div>'}).join('')+'</div>'
}
function equipment(g){
 const weapons=arsenal(g).map(k=>'<div><b>'+(evolved(g,k)?'✦ '+recipes[k][1]:gear[k][1])+' · '+g[k]+'/5</b><small>'+(evolved(g,k)?recipes[k][2]:gear[k][2])+(k==='shotgun'?' · базовый интервал '+shotgunInterval(g.shotgun).toFixed(1).replace('.',',')+' с':'')+'</small>'+(!evolved(g,k)&&recipe(g,k)?'<small>'+recipe(g,k)+'</small>':'')+'</div>').join('');
 const relics=ownedArtifacts(g);
 return '<div class="gearList">'+weapons+'</div>'+synergyEquipment(g)+(relics.length?'<h3 class="artifactHeading">Артефакты · '+relics.length+'/2</h3><div class="gearList">'+relics.map(a=>'<div data-rarity="'+a.rarity+'"><b>'+a.name+' · <span class="artifactRarity">'+rarities[a.rarity].label+'</span></b><small>'+a.desc+'</small></div>').join('')+'</div>':'')
}
const weaponUpgradeText={
 shotgun:g=>g.shotgun?'Урон каждой дробины +2'+(g.shotgun===2?' · базовый интервал 1,4 с':''):'5 дробин по 8 базового урона · интервал 1,2 с · отталкивает',
 disc:g=>g.disc?'Урон +5 · ещё 1 возможное попадание':'19 базового урона · до 3 разных целей',
 blades:g=>g.blades?'Урон +5'+(g.blades===2?' · третий клинок':''):'2 клинка · область до 285 ед. · 15 базового урона',
 flame:g=>g.flame?'Урон пламени и горения +1':'4 базового урона · поджигает на 2 с',
 abyss:g=>g.abyss?'Урон каждой цели +12':'46 базового урона · до 3 целей · цена: 2 рассудка'
};
for(const id of Object.keys(weaponUpgradeText)){
 upgrades.push({id,name:gear[id][1],desc:weaponUpgradeText[id],apply:g=>g[id]++})
}
function available(g){
 const full=arsenal(g).length>=4;
 return upgrades.filter(u=>gear[u.id]?g[u.id]<5&&(!full||g[u.id]>0):u.id==='focus'?g.sanity<g.maxSanity-5:u.id!=='heal'||g.p.hp<g.maxHp)
}
function levelUp(){
 const g=game;
 if(mode!=='playing'||g.xp<g.xpNeed)return;
 g.xp-=g.xpNeed;g.level++;g.xpNeed=35+(g.level-2)*10;
 mode='upgrade';clearInput();visibleGame(false);panel.classList.add('levelMenu');offer(g);sfx('level')
}
// Physical mini-boss drops are deck-local and persist until collected.
function collectArtifactContainer(g){
 if(mode!=='playing'||game!==g||g.p.hp<=0||g.artifactReward||ownedArtifacts(g).length>=2)return false;
 const index=g.artifactContainers.findIndex(q=>(shipWorld||q.deck===layoutIndex)&&dist(g.p,q)<=30&&clearPath(g.p,q,R));
 if(index<0)return false;
 const [q]=g.artifactContainers.splice(index,1);
 g.artifactReward=q;mode='artifact';clearInput();visibleGame(false);panel.classList.add('levelMenu');
 html('<div class="levelInfo">КОНТЕЙНЕР '+(q.id==='warden'?'СТРАЖА':'ХОРА')+'　/　АРТЕФАКТЫ '+ownedArtifacts(g).length+'/2</div><h2>Выберите артефакт</h2>'+choiceSanityGauge(g));
 overlay.scrollTop=0;gameAudio.playReward?.();
 function take(a){
  if(mode!=='artifact'||game!==g||g.artifactReward!==q)return;
  if(a&&!takeArtifact(g,a))return;
  gameAudio.stopReward?.();g.artifactReward=null;if(a)sfx('upgrade');
  panel.classList.remove('levelMenu');resume();updateHud();levelUp()
 }
 for(const a of drawArtifacts(g)){
  const b=btn('',()=>take(a));b.className='upgrade artifact';b.setAttribute('data-rarity',a.rarity);
  b.innerHTML='<strong>'+a.name+' · <span class="artifactRarity">'+rarities[a.rarity].label+'</span></strong><span>'+a.desc+'</span>'
 }
 btn('Пропустить',()=>take(null)).className='skip';
 return true
}
function applyUpgrade(g,u,mutation,silent=false){
   const before=arsenal(g).filter(k=>evolved(g,k)),links=activeSynergies(g);
   u.apply(g);
   if(u.id!=='stabilize'){const counts=mutation?g.mutations:g.upgradeCounts;counts[u.id]=(counts[u.id]||0)+1;}
   if(mutation&&['eye','flesh','parasite'].includes(u.id)&&typeof recordMutationFeedback==='function')recordMutationFeedback(g,u.id==='eye'?'eyeChoice':u.id,u.id==='eye'?thirdEyeBonus(g):u.id==='flesh'?mutationStackStep(g.mutations.flesh-1,FLESH_STACK):0);else if(!silent)sfx('upgrade');
   const gained=arsenal(g).find(k=>evolved(g,k)&&!before.includes(k));
   if(gained){g.evoNotice={text:recipes[gained][1],until:g.t+3};if(!silent)sfx('level')}
   const discovered=activeSynergies(g).find(id=>!links.includes(id));if(discovered)g.synergyNotice={text:'Синергия: '+WEAPON_SYNERGIES[discovered].name,until:g.t+3.4};
   return gained
}
function offer(g,previous=[]){
 const level=g.level,mutation=mutationLevel(level);
 const pool=mutation?[...mutations]:available(g);
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 pool.sort((a,b)=>Number(previous.includes(a))-Number(previous.includes(b)));
 const cards=pool.slice(0,3);
 if(!mutation&&!cards.some(u=>g[u.id]&&gear[u.id])){
  const owned=pool.find(u=>gear[u.id]&&g[u.id]&&!previous.includes(u));
  if(owned)cards[0]=owned
 }
 if(!mutation&&sanityPoints(g)<=30&&!previous.length&&pool.some(u=>u.id==='focus')&&!cards.some(u=>u.id==='focus')){
  const slot=cards.findIndex(u=>!gear[u.id]||!g[u.id]);
  cards[slot<0?2:slot]=pool.find(u=>u.id==='focus')
 }
 html('<div class="levelInfo">УРОВЕНЬ '+g.level+'　/　ОРУЖИЕ '+arsenal(g).length+'/4</div><h2>'+(mutation?'Выберите мутацию':'Выберите улучшение')+'</h2>'+choiceSanityGauge(g));
 overlay.scrollTop=0;
 let pending=null,done=false;
 function take(u,token=null,branch=null){
  if(done||token!==pending||g.p.hp<=0)return;
  if(mode!=='upgrade'||game!==g||g.level!==level)return;
  if(!pending&&mutation&&u&&typeof mutationBranches!=='undefined'&&mutationBranches.eligible(g,u.id)){
   const original=Array.from(panel.childNodes),scroll=overlay.scrollTop,ticket=pending={};
   mutationBranches.choose(g,u,id=>take(u,ticket,id),()=>{
    if(game!==g||mode!=='upgrade'||pending!==ticket||g.level!==level)return;
    pending=null;panel.replaceChildren(...original);overlay.scrollTop=scroll
   });
   return
  }
  done=true;
  if(branch)(g.branches??={})[u.id]=branch;
  if(u){
   applyUpgrade(g,u,mutation)
  }
  panel.classList.remove('levelMenu');resume();updateHud();levelUp()
 }
 for(const u of cards){
  const id=u.id,b=btn('',()=>take(u));
  const evoHint=recipes[id]?recipe(g,id):Object.keys(recipes).filter(k=>recipes[k][0]===id&&g[k]&&!evolved(g,k)).map(k=>gear[k][0]+' 5 → '+recipes[k][1]).join(' '),hint=[id==='eye'?'рассудок −20':'',evoHint,synergyHint(g,id)].filter(Boolean).join(' · ');
  b.className='upgrade'+(mutation?' mutation':'');
  const path=mutation&&typeof mutationBranches!=='undefined'&&mutationBranches.eligible(g,id);
  b.innerHTML='<strong>'+u.name+(path?' · ветвь ›':'')+(gear[id]?' · '+(g[id]+1)+'/5':'')+'</strong><span>'+u.desc(g)+'</span>'+(hint?'<small>'+hint+'</small>':'')
 }
 if(mutation&&(g.stabilizations<2||g.sanity<g.maxSanity)){
  const b=btn('',()=>take(STABILIZATION));b.className='upgrade stabilization';
  b.innerHTML='<strong>'+STABILIZATION.name+'</strong><span>'+STABILIZATION.desc(g)+'</span>'
 }
 if(!mutation&&pool.length>3){
  const roll=btn('Перебросить · '+g.rolls+' из 3',()=>{if(g.rolls>0&&mode==='upgrade'){g.rolls--;offer(g,cards)}});
  roll.disabled=!g.rolls
 }
 btn('Пропустить',()=>take(null)).className='skip';
}
function targets(g,origin,range){
 return g.enemies.filter(e=>canTargetEnemy(g,e)&&dist(origin,e)<=range&&clearPath(origin,e,2)).sort((a,b)=>dist(origin,a)-dist(origin,b))
}
const RANGED_WEAPONS={bladeRange:285,bladeDuration:2.3,bladeCooldown:3.2,bladeHalf:32,bladeLane:56,bladeReach:13,bladeBeat:.46,bladeWindup:.18,bladeStrike:.20,bladeHitCooldown:.45,waveRange:230,waveDuration:.56,waveCooldown:3.8,waveTail:.22};
function orbit(g){return g.bladeFlight?.blades||[]}
function bladeTarget(g){
 const list=targets(g,g.p,RANGED_WEAPONS.bladeRange);let best=null,score=Infinity;
 for(const e of list){const neighbors=list.filter(q=>q!==e&&dist(e,q)<82&&clearPath(e,q,2)).length;
  const rank=dist(g.p,e)-Math.min(3,neighbors)*25;if(rank<score){score=rank;best=e}}
 return best
}
function resetRangedWeapons(g){g.bladeFlight=null;g.rings=g.rings.filter(q=>!q.tidal)}
function rangedWeaponBoundary(g){
 const lab=!!(shipWorld?.labUnlocked&&typeof secretLabRoom==='function'&&secretLabRoom(shipWorld,g.p));
 if(g.rangedLab!==undefined&&g.rangedLab!==lab){resetRangedWeapons(g);g.synergyFx=[];clearDeepStatuses(g)}g.rangedLab=lab
}
function bladeSpace(f,a,offset){return {x:f.x+Math.cos(a)*offset,y:f.y+Math.sin(a)*offset}}
function bladeLane(f,a){
 const c=RANGED_WEAPONS;
 function reach(sign){let d=0;while(d+4<=c.bladeLane&&clearPath(f,bladeSpace(f,a,(d+4)*sign),3))d+=4;return d}
 const left=reach(-1),right=reach(1);return {start:-left+c.bladeHalf,end:right-c.bladeHalf,valid:left+right>=c.bladeHalf*2+8}
}
function bladeHitPoint(e,f,a,left,right){const u=(e.x-f.x)*Math.cos(a)+(e.y-f.y)*Math.sin(a);return bladeSpace(f,a,clamp(u,left,right))}
function stepRangedBlades(g,dt){
 const c=RANGED_WEAPONS,p=g.p;let f=g.bladeFlight;
 if(!g.blades){g.bladeFlight=null;return}
 if(!f&&!(g.ready.blades>g.t)){
  const target=bladeTarget(g);if(!target)return;const evo=evolved(g,'blades'),n=evo?4:g.blades>=3?3:2,angle=Math.atan2(target.y-p.y,target.x-p.x);
  f=g.bladeFlight={x:target.x,y:target.y,at:g.t,evo,power:10+5*g.blades,blades:Array.from({length:n},(_,i)=>({a:angle+i*Math.PI/n})),seen:new Map(),beat:-1};for(const sword of f.blades)sword.lane=bladeLane(f,sword.a);
  g.ready.blades=g.t+c.bladeCooldown*attackCooldown(g);sfx('coil')
 }
 if(!f)return;
 const age=g.t-f.at,beats=f.blades.length===2?4:5;
 // A cast whose target vanished before any contact may end early; do not
 // refund a successful cast, so the existing per-target DPS ceiling stays.
 if(age>.22&&!f.seen.size&&!g.enemies.some(e=>canTargetEnemy(g,e)&&dist(f,e)<c.bladeLane+e.r+c.bladeReach&&clearPath(f,e,2))){g.bladeFlight=null;g.ready.blades=Math.min(g.ready.blades,g.t+1);return}
 if(age>=c.bladeDuration||dist(f,p)>c.bladeRange+100){g.bladeFlight=null;return}
 // The marked center is intentionally stationary: moving enemies can escape it.
 if(f.evo)for(const e of g.enemies){const d=dist(f,e);if(canTargetEnemy(g,e)&&d>30&&d<84&&!e.elder&&!e.mini&&!e.secretBoss&&!e.archonNode&&e.state!=='charge'&&clearPath(f,e,e.r))move(e,(f.x-e.x)/d*48*dt,(f.y-e.y)/d*48*dt,e.r)}
 const beat=Math.min(beats,Math.floor((age+1e-8)/c.bladeBeat));if(beat>=beats){f.active=null;return}
 if(beat!==f.beat){const a=f.blades[beat%f.blades.length].a+(beat>=f.blades.length?Math.PI:0),lane=bladeLane(f,a);
  f.beat=beat;f.active={a,...lane,offset:lane.start,previous:lane.start,hit:new Set(),phase:'windup'};
 }
 const q=f.active,u=age-beat*c.bladeBeat;if(!q?.valid)return;
 if(u<c.bladeWindup){q.phase='windup';return}
 if(u>c.bladeWindup+c.bladeStrike+dt){q.phase='fade';return}
 const progress=clamp((u-c.bladeWindup)/c.bladeStrike,0,1);q.phase=progress<1?'strike':'fade';q.previous=q.offset;q.offset=q.start+(q.end-q.start)*progress;
 const low=q.previous-c.bladeHalf,high=q.offset+c.bladeHalf;
 // A sword traverses only its local fixed lane, never flies from or to the player.
 // Sweep the actual blade length for each physics tick, clipping both contact and
 // the enemy position to visible space. No extra hit because two swords overlap.
 for(const e of g.enemies){if(!canTargetEnemy(g,e)||q.hit.has(e)||(f.seen.get(e)||0)>g.t||dist(f,e)>c.bladeLane+e.r+c.bladeReach)continue;
  const contact=bladeHitPoint(e,f,q.a,low,high);
  if(dist(contact,e)>e.r+c.bladeReach||!clearPath(f,contact,3)||!clearPath(contact,e,2)||!clearPath(f,e,2))continue;
  damageEnemy(e,f.power+bladeSynergyPower(g,f,e,q.a),'blades',q.a);q.hit.add(e);f.seen.set(e,g.t+c.bladeHitCooldown)
 }
}
function stepTidalWave(g,dt){
 const c=RANGED_WEAPONS,p=g.p;
 if(g.pulse){g.pulseCd=Math.max(0,g.pulseCd-dt);if(g.pulseCd<=0&&targets(g,p,c.waveRange).length){
  g.pulseCd=c.waveCooldown*attackCooldown(g);g.rings.push({x:p.x,y:p.y,tidal:true,at:g.t,life:c.waveDuration+c.waveTail+dt,rad:0,seen:new Set(),power:24+(g.pulse-1)*8});sfx('pulse')
 }}
 for(const q of g.rings){if(!q.tidal||q.rad>=c.waveRange)continue;
  const prev=q.rad;q.rad=Math.min(c.waveRange,q.rad+c.waveRange/c.waveDuration*dt);
  // Compare each enemy's signed distance from the advancing crest on both
  // simulation ticks. A fast incoming charge can traverse >10 units while
  // the crest itself moves, so an endpoint-only radial band can miss entirely.
  const old=q.samples??new Map(),samples=new Map();q.samples=samples;
  for(const e of g.enemies){
   const d=dist(q,e),before=old.get(e);samples.set(e,{x:e.x,y:e.y,d});
   if(!canTargetEnemy(g,e)||q.seen.has(e))continue;
   let contact=e;
   if(before){
    const from=before.d-prev,to=d-q.rad;
    if(from*to>0)continue; // Same side of the wave throughout this tick.
    let lo=0,hi=1;
    for(let i=0;i<8;i++){const u=(lo+hi)/2,x=before.x+(e.x-before.x)*u,y=before.y+(e.y-before.y)*u;
     const side=Math.hypot(x-q.x,y-q.y)-(prev+(q.rad-prev)*u);
     if((side>0)===(from>0))lo=u;else hi=u}
    const u=(lo+hi)/2;contact={x:before.x+(e.x-before.x)*u,y:before.y+(e.y-before.y)*u};
   }else if(d>q.rad||d<prev)continue; // A new spawn behind the crest was never swept.
   if(!clearPath(q,contact,2)||!clearPath(q,e,2))continue;
   q.seen.add(e);const angle=Math.atan2(contact.y-q.y,contact.x-q.x);damageEnemy(e,q.power+thermalSynergyPower(g,q,e,angle),'pulse',angle);
  }
 }
}
function fireExtras(g,dt){
 const p=g.p;tickDeepSynergies(g);
 g.effects=g.effects.filter(f=>f.until>g.t);
 for(const e of g.enemies){
  if(canTargetEnemy(g,e)&&e.burnUntil>=g.t&&g.t>=e.burnNext){
   damageEnemy(e,(3+g.flame)*(evolved(g,'flame')?2:1),'flame');e.burnNext=g.t+.48;burst(e.x,e.y,'#ff9f1f',3)
  }
 }
 stepRangedBlades(g,dt);
 for(const [k,range,interval] of [['shotgun',215,shotgunInterval(g.shotgun)],['disc',315,1.7],['flame',evolved(g,'flame')?225:170,.32],['abyss',300,2.6]]){
  if(!g[k]||g.ready[k]>g.t)continue;
  const list=targets(g,p,range),first=g.branches&&list.length?mutationBranches.aim(g,list[0],range,list):list[0];
  if(!first)continue;
  const a=Math.atan2(first.y-p.y,first.x-p.x),lv=g[k],evo=evolved(g,k);
  g.ready[k]=g.t+interval*attackCooldown(g);
  if(k==='shotgun'){
   const n=evo?3:2,blast=++g.blastId;
   for(let i=-n;i<=n;i++){
    const angle=a+i*.115;
    g.shots.push({x:p.x,y:p.y,vx:720*Math.cos(angle),vy:720*Math.sin(angle),life:.34,pellet:true,blast,power:6+lv*2,pierce:evo?new Set():null})
   }
   muzzle(g,'shotgun',a,evo);sfx('shotgun')
  }
  if(k==='flame'){
   g.effects.push({k,x:p.x,y:p.y,a,range,evo,until:g.t+.23});
   for(const e of list){
    const angle=Math.atan2(e.y-p.y,e.x-p.x);
    if(Math.cos(angle-a)<.90)continue;
    damageEnemy(e,3+lv,'flame');if(!(e.burnUntil>=g.t))e.burnNext=g.t+.45;e.burnUntil=g.t+2
   }
  }
  if(k==='abyss'){
   setSanity(g,g.sanity-2);sfx('anomaly');
   const hitTargets=[];
   for(const e of list.slice(0,3)){
    g.effects.push({k,x:p.x,y:p.y,tx:e.x,ty:e.y,hitOffset:e.elder?-5:-10,at:g.t,duration:WEAPON_FX_LIFE.abyss,until:g.t+WEAPON_FX_LIFE.abyss});
    const hp=e.hp;damageEnemy(e,34+lv*12,'abyss');if(e.hp<hp)hitTargets.push(e)
   }
   phantomEcho(g,hitTargets)
  }
  if(k==='disc'){
   g.discs.push({x:p.x,y:p.y,target:first,seen:new Set(),left:2+lv,power:14+lv*5,until:g.t+2});sfx('coil')
  }
 }
 for(const d of g.discs){
  if(!canTargetEnemy(g,d.target)||!clearPath(d,d.target,2)){d.left=0;continue}
  const len=dist(d,d.target),t=Math.min(1,780*dt/Math.max(1,len));
  d.x+=(d.target.x-d.x)*t;d.y+=(d.target.y-d.y)*t;
  if(len<=780*dt+d.target.r){
   const hit=d.target,a=Math.atan2(hit.y-d.y,hit.x-d.x);storeDiscSynergy(g,d,hit);damageEnemy(hit,d.power,'disc',a);d.seen.add(hit);d.left--;
   const normalNext=targets(g,d,210).find(e=>!d.seen.has(e)),next=extraDiscTarget(g,d,hit,a,normalNext)||normalNext;
   if(next)d.target=next;else d.left=0
  }
 }
 g.discs=g.discs.filter(d=>d.left&&d.until>g.t)
}
// Sparse, tougher encounters: actual HP and reward scale slowly over a run.
const LATE_THREAT=Object.freeze({start:300,cap:1800,hpGain:1.25,damageGain:.25,intervalReduction:.20,hpTail:.35,hpTailSeconds:600});
function lateThreat(t){return clamp((t-LATE_THREAT.start)/(LATE_THREAT.cap-LATE_THREAT.start),0,1)}
function lateThreatHp(t){return lateThreat(t)*LATE_THREAT.hpGain+LATE_THREAT.hpTail*Math.log1p(Math.max(0,t-LATE_THREAT.cap)/LATE_THREAT.hpTailSeconds)}
function lateThreatKind(kind){return !['warden','choir','jammer'].includes(kind)}
function lateThreatDamage(e,amount){return Math.round(amount*(1+(e.latePressure||0)*LATE_THREAT.damageGain))}
function enemyStats(kind,t,ordinary=true){
 // Keep the entire original ramp through 5:00, then only ordinary newborn enemies become tougher.
 const eligible=ordinary&&lateThreatKind(kind),pressure=eligible?lateThreat(t):0,hpPressure=eligible?lateThreatHp(t):0;
 t=Math.min(t,300);
 const tier=Math.floor(t/75),growth=Math.floor(t*.32);
 const base={fast:{hp:80,speed:158,damage:10,r:12,xp:18},grunt:{hp:110,speed:99,damage:16,r:16,xp:24},
  charger:{hp:175,speed:108,damage:18,r:17,xp:38},spitter:{hp:135,speed:89,damage:12,r:14,xp:32},
  leech:{hp:94,speed:147,damage:9,r:12,xp:29},shellback:{hp:190,speed:79,damage:20,r:20,xp:44},
  whisperer:{hp:126,speed:75,damage:10,r:15,xp:39},carrier:{hp:155,speed:87,damage:15,r:19,xp:38},
  surgeon:{hp:102,speed:91,damage:0,r:17,xp:34},shepherd:{hp:114,speed:77,damage:0,r:17,xp:34},jammer:{hp:340,speed:102,damage:18,r:18,xp:32},brood:{hp:28,speed:170,damage:7,r:8,xp:4},warden:{hp:760,speed:92,damage:24,r:27,xp:95},choir:{hp:980,speed:78,damage:22,r:24,xp:125}}[kind];
 const hp=base.hp+Math.round(growth*(kind==='charger'?1.3:kind==='spitter'?1.15:1));
 const ramp=['warden','choir','brood'].includes(kind)?0:.08*clamp((t-60)/120,0,1);
 return {...base,hp:Math.round(Math.round(hp*(1+ramp))*(1+hpPressure)),damage:lateThreatDamage({latePressure:pressure},base.damage),speed:base.speed+tier*5,xp:base.xp+tier*4,...(pressure?{latePressure:pressure,lateHpPressure:hpPressure}:{})}
}
function enemy(kind,forcedPoint=null,missionPod=false){
 const g=game;
 if(!kind){
  const r=Math.random(),eligible=[['carrier',145,.10],['whisperer',105,.11],['shellback',65,.13],['leech',36,.14]];
  let offset=0;
  for(const [id,time,weight] of eligible)if(g.t>=time){offset+=weight;if(r<offset){kind=id;break}}
  const rest=(r-offset)/(1-offset);
  if(!kind)kind=g.t>22&&rest<.15?'charger':g.t>22&&rest<.29?'spitter':Math.random()<.35?'fast':'grunt'
 }
 const stats=enemyStats(kind,g.t,!missionPod),bounds=shipWorld?.bounds??{left:0,top:0,right:W,bottom:H};
 let pos=forcedPoint;
 if(pos&&labOverlap(pos.x,pos.y,stats.r))return;
 if(kind==='jammer'){
  for(let i=0;i<32;i++){
   const a=Math.random()*Math.PI*2,d=260+Math.random()*65;
   const q={x:clamp(g.p.x+Math.cos(a)*d,bounds.left+40,bounds.right-40),y:clamp(g.p.y+Math.sin(a)*d,bounds.top+40,bounds.bottom-40)};
   if(dist(q,g.p)>=245&&!ordinaryBlocked(q.x,q.y,stats.r)&&clearPath(q,g.p,stats.r)&&!g.enemies.some(e=>e.hp>0&&dist(q,e)<stats.r+e.r+12)){pos=q;break}
  }
 }
 for(let i=0;!pos&&i<50;i++){
  const a=Math.random()*Math.PI*2,d=390+Math.random()*130;
  const x=clamp(g.p.x+Math.cos(a)*d,bounds.left+40,bounds.right-40),y=clamp(g.p.y+Math.sin(a)*d,bounds.top+40,bounds.bottom-40);
  if(!ordinaryBlocked(x,y,stats.r)&&dist({x,y},g.p)>260){pos={x,y};break}
 }
 if(!pos){const gate=localGates().filter(q=>!ordinaryBlocked(q.x,q.y,stats.r)).sort((a,b)=>dist(b,g.p)-dist(a,g.p))[0];if(!gate)return;pos={x:gate.x,y:gate.y}}
 const e={...pos,...stats,kind,max:stats.hp,fast:kind==='fast',hit:0,dir:kind==='shellback'?Math.atan2(g.p.y-pos.y,g.p.x-pos.x):0};
 if(kind==='warden'||kind==='choir')Object.assign(e,{mini:true,special:kind,state:'chase',cd:1.3,marks:[],lanes:[],turn:0});
 if(['charger','spitter','leech','whisperer'].includes(kind))Object.assign(e,{special:kind,state:'chase',cd:.6,wind:0,attackDir:0,chargeLeft:0,struck:false});
 if(kind==='jammer'){e.jammer=true;resetJammer(e,g.t)}
 g.enemies.push(e);if(typeof ecoSpawned==='function')ecoSpawned(g,e);return e
}
// The brood is queued, not added during the weapon's damage loop.
function broodBurst(e,g){
 (g.broodQueue??=[]).push({x:e.x,y:e.y,latePressure:e.latePressure||0,lateHpPressure:e.lateHpPressure||0});
 burst(e.x,e.y,'#e0ad69',16);
}
function hatchBrood(g){
 for(const q of g.broodQueue??[]){
  let n=0;
  for(let i=0;i<12&&n<2&&g.enemies.filter(e=>e.hp>0&&!e.elder&&!e.secretBoss&&!e.archonNode).length<spawnLimit(g);i++){
   const a=i*Math.PI/6,rad=24+(i%2)*8,x=q.x+Math.cos(a)*rad,y=q.y+Math.sin(a)*rad;
   if(ordinaryBlocked(x,y,8)||dist({x,y},g.p)<R+10||g.enemies.some(e=>e.hp>0&&dist(e,{x,y})<e.r+8))continue;
   const stats=enemyStats('brood',0);if(q.latePressure){stats.hp=Math.round(stats.hp*(1+q.lateHpPressure));stats.damage=lateThreatDamage(q,stats.damage);stats.latePressure=q.latePressure;stats.lateHpPressure=q.lateHpPressure}g.enemies.push({x,y,...stats,kind:'brood',max:stats.hp,fast:true,dir:a,hit:0});n++;
  }
 }
 g.broodQueue=[];
}
function spawnLimit(g){
 if(hasLivingElder(g))return 4; // Shared adds cap, excluding every elder.
 if(g.boss)return 6;
 return 5+Math.floor(Math.min(240,g.t)/48)
}
function spawnInterval(g){
 const pacing=1-LATE_THREAT.intervalReduction*lateThreat(g.t);
 // Active boss fight retains its original add pacing; no change to boss or mission stats.
 if(hasLivingElder(g)){const living=liveElders(g);return living.some(b=>b.hp<=b.max/2)?5.6:7}
 if(g.boss)return 3.2*pacing;
 return Math.max(2.05,3.35-g.t*.0054)*pacing
}
// Only one support enemy at a time; danger is telegraphed and avoidable.
const JAMMER=Object.freeze({first:55,last:235,respawn:28,radius:176,wind:1.25,cooldown:6.5,slow:.65,duration:2.25,damage:10});
function resetJammer(e,ready){e.pulseAt=0;e.pulseReadyAt=ready;e.pulseFxAt=null}
function jammerStep(g,e,dt){
 if(!e.jammer||e.hp<=0||g.boss)return false;
 if(e.stunUntil>g.t){e.pulseAt=0;e.pulseReadyAt=Math.max(e.pulseReadyAt,e.stunUntil+.35);return true}
 if(e.recoilUntil>g.t){if(e.pulseAt){e.pulseAt=0;e.pulseReadyAt=Math.max(e.pulseReadyAt,e.recoilUntil+.45)}return true}
 if(!e.pulseAt){
  if(g.t<e.pulseReadyAt||dist(g.p,e)>JAMMER.radius||!clearPath(e,g.p,R))return false;
  e.pulseAt=g.t+JAMMER.wind;sfx('warning');return true
 }
 if(g.t>=e.pulseAt){
  e.pulseAt=0;e.pulseReadyAt=g.t+JAMMER.cooldown;e.pulseFxAt=g.t;
  sfx('pulse');let contact=null;
  if(!g.dashActive&&dist(g.p,e)<=JAMMER.radius&&clearPath(e,g.p,R)){
   g.jammedUntil=Math.max(g.jammedUntil||0,g.t+JAMMER.duration);if(hurt(JAMMER.damage))contact=g.p
  }
  if(typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'jammer',{x:e.x,y:e.y,r:JAMMER.radius,los:R},contact);
 }
 return true
}
function jammerArt(g){
 if(g.boss)return;
 for(const e of g.enemies){
  if(!e.jammer||e.hp<=0)continue;
  ctx.save();
  if(e.pulseAt&&!(typeof organicWarningReady==='function'&&organicWarningReady())){
   const progress=clamp(1-(e.pulseAt-g.t)/JAMMER.wind,0,1);
   ctx.globalAlpha=.10+.12*progress;ctx.fillStyle='#bc83da';ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=1;ctx.strokeStyle='#e3a6fa';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='#f6deff';ctx.lineWidth=3+2*progress;ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius*progress,0,Math.PI*2);ctx.stroke()
  }
  if(e.pulseFxAt!=null&&g.t-e.pulseFxAt<.35&&!(typeof specialEnemyArtReady==='function'&&specialEnemyArtReady())){
   const phase=clamp((g.t-e.pulseFxAt)/.35,0,1);ctx.globalAlpha=1-phase;ctx.strokeStyle='#f6deff';ctx.lineWidth=7*(1-phase)+1;
   ctx.beginPath();ctx.arc(e.x,e.y,JAMMER.radius*(.78+.22*phase),0,Math.PI*2);ctx.stroke()
  }
  ctx.restore()
 }
}
function spawnWave(g,dt){
 if(labProtected(g))return;
 g.spawn-=dt;
 const count=()=>g.enemies.filter(e=>e.hp>0&&!e.elder&&!e.secretBoss&&!e.archonNode).length;
 if(g.labAttack||g.labBestiary||g.labShip||g.labBoss)return;
 if(!g.boss){
  g.miniSeen??={};
  if(!g.enemies.some(e=>e.mini&&e.hp>0)){
   for(const [id,time] of Object.entries(MINI_TIMES))if(g.t>=time&&!g.miniSeen[id]&&(id==='warden'||g.defeatedMinis?.warden)){
    if(count()>=spawnLimit(g)){const away=g.enemies.filter(e=>e.hp>0&&!e.mini&&!e.elder&&!e.secretBoss&&!e.archonNode&&!e.jammer&&!e.missionPod).sort((a,b)=>dist(b,g.p)-dist(a,g.p))[0];if(away)g.enemies.splice(g.enemies.indexOf(away),1)}
    if(count()<spawnLimit(g)&&enemy(id)){g.miniSeen[id]=true;g.spawn=Math.max(g.spawn,2);g.evoNotice={text:id==='warden'?'Мини-босс · Страж':'Мини-босс · Хор',until:g.t+4};sfx('warning')}
    break;
   }
  }
  // Training encounters still respect the shared live-enemy cap.
  if(!g.firstCharger&&g.t>=12&&count()<spawnLimit(g)){enemy('charger');g.firstCharger=true;g.spawn=Math.max(g.spawn,1.4)}
  if(!g.firstSpitter&&g.t>=24&&count()<spawnLimit(g)){enemy('spitter');g.firstSpitter=true;g.spawn=Math.max(g.spawn,1.4)}
  g.introduced??={};
  for(const [id,time] of [['leech',36],['shellback',65],['whisperer',105],['carrier',145]])if(g.t>=time&&!g.introduced[id]&&count()<spawnLimit(g)){
   enemy(id);g.introduced[id]=true;g.spawn=Math.max(g.spawn,1.4);break;
  }
 }
 if(g.spawn<=0){
  if(count()<spawnLimit(g)){
   const jammer=g.t>=JAMMER.first&&g.t<JAMMER.last&&!g.boss&&!g.labWeapon&&g.t>=(g.nextJammer||0)&&!g.enemies.some(e=>e.hp>0&&(e.jammer||(typeof ecoKind==='function'&&ecoKind(e))));
   const ecoPick=typeof ecoSpawnKind==='function'?ecoSpawnKind(g):null;
   if(ecoPick)enemy(ecoPick);
   else if(jammer){
    const e=enemy('jammer');
    if(e){e.vaultEligible=true;g.nextJammer=g.t+JAMMER.respawn;g.evoNotice={text:'Глушитель · выйди из кольца',until:g.t+3}}
   }else{
    const room=spawnLimit(g)-count(),unit=enemy();
    if(typeof powerLoop!=='undefined')powerLoop.split(g,unit,room)
   }
  }
  g.spawn=spawnInterval(g)
 }
}
// Visual projection only. Real movement tests discrete substeps (<= 5 or 6).
// A very short tangential obstruction may be skipped; a continuous obstruction
// longer than 6 units cannot be skipped by any allowed substep.
const enemyWarningPathCache=new WeakMap();
function enemyAttackPaths(e,g){
 const shell=e.kind==='shellback',charge=e.special==='charger'||shell;
 // Lock the committed fan at warning onset; frame rounding, pause and stun
 // must never change the announced number of projectiles.
 const fan=!charge&&(e.spitFan??(g.t+(e.wind||0)>=75)),offsets=fan?[-.24,0,.24]:[0],r=charge?e.r:5;
 const old=enemyWarningPathCache.get(e);
 if(old&&old.x===e.x&&old.y===e.y&&old.a===e.attackDir&&old.r===r&&old.fan===fan&&old.charge===charge&&old.shell===shell&&old.world===shipWorld&&old.deck===g.deck)return old.paths;
 const paths=[];
 for(const offset of offsets){
  const a=e.attackDir+offset,dx=Math.cos(a),dy=Math.sin(a),start=charge?0:18,limit=shell?310*.38:charge?490*.6:18+285*1.8;
  let length=limit,blockedFrom=null;
  for(let d=start;;d=Math.min(limit,d+1)){
   if(labOverlap(e.x+dx*d,e.y+dy*d,r)){length=Math.max(start,d-1);break}
   if(blocked(e.x+dx*d,e.y+dy*d,r)){
    blockedFrom??=d;
    if(d-blockedFrom>6){length=Math.min(limit,blockedFrom+6);break}
   }else blockedFrom=null;
   if(d===limit)break
  }
  paths.push({a,dx,dy,start,length,r})
 }
 enemyWarningPathCache.set(e,{x:e.x,y:e.y,a:e.attackDir,r,fan,charge,shell,world:shipWorld,deck:g.deck,paths});
 return paths
}
// Shellback locks its facing during a committed ram, then exposes the rear for two seconds.
function shellbackStep(e,p,dt){
 const g=game,d=dist(e,p);e.cd=Math.max(0,(e.cd||0)-dt);
 if(e.state==='recover'){
  if(g.t>=e.recoverUntil){e.state='chase';e.cd=.5}
  return;
 }
 if(e.state==='windup'){
  e.wind-=dt;
  if(e.wind<=0){e.state='charge';e.chargeLeft=.38;e.struck=false;sfx('charge')}
  return;
 }
 if(e.state==='charge'){
  const length=Math.min(dt,e.chargeLeft)*310,n=Math.max(1,Math.ceil(length/5)),ox=e.x,oy=e.y;
  for(let i=0;i<n;i++){
   const x=e.x+Math.cos(e.attackDir)*length/n,y=e.y+Math.sin(e.attackDir)*length/n;
   if(ordinaryBlocked(x,y,e.r)){e.chargeLeft=0;if(typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'shellImpact',{x:e.x,y:e.y,a:e.attackDir});break}
   e.x=x;e.y=y;
   if(!e.struck&&dist(e,p)<R+e.r){e.struck=true;const hit=hurt(lateThreatDamage(e,22));if(typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'shellImpact',{x:e.x,y:e.y,a:e.attackDir},hit?p:null)}
  }
  if((e.x!==ox||e.y!==oy)&&typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'shellTrail',{x:ox,y:oy,a:e.attackDir});
  e.chargeLeft-=dt;
  if(e.chargeLeft<=0){e.state='recover';e.recoverUntil=g.t+2.05;e.attackAt=g.t;sfx('wall')}
  return;
 }
 const old=e.dir||0;
 if(e.cd<=0&&d<=128&&clearPath(e,p,3)){
  e.dir=e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);
  e.state='windup';e.wind=e.windTotal=.82;gameAudio.attackCue('charge',d);return
 }
 chase(e,p,dt);
 const delta=Math.atan2(Math.sin(e.dir-old),Math.cos(e.dir-old));
 e.dir=old+clamp(delta,-1.65*dt,1.65*dt);
}
function lateralMove(e,p,dt,speed,offset){
 const a=Math.atan2(p.y-e.y,p.x-e.x)+offset,ox=e.x,oy=e.y;
 move(e,Math.cos(a)*speed*dt,Math.sin(a)*speed*dt,e.r);
 if(Math.hypot(e.x-ox,e.y-oy)<speed*dt*.25)chase(e,p,dt);
 else e.dir=a;
}
function skitter(e,p,dt){
 if(!clearPath(e,p,e.r)){chase(e,p,dt);return}
 e.gait??=Math.random()*6;
 const phase=(game.t*2.2+e.gait)%1,d=dist(e,p);
 const speed=e.speed*(phase<.25?.35:phase<.68?1.42:.86),bend=Math.sin(game.t*6+e.gait)*.62;
 lateralMove(e,p,dt,speed,d<38?bend*.15:bend);
}
function carrierStep(e,p,dt){
 if(!clearPath(e,p,e.r)){chase(e,p,dt);return}
 e.gait??=Math.random()*6;
 const phase=(game.t/1.5+e.gait)%1;
 // A lumbering surge followed by a brief pause: not another constant-speed pursuer.
 if(phase>.78)return;
 lateralMove(e,p,dt,e.speed*(phase<.32?.55:1.38),Math.sin(game.t*1.8+e.gait)*.28);
}
// Physical melee attacks use their own committed state, separate from legacy special casts.
const ENEMY_MELEE=Object.freeze({
 grunt:{row:0,trigger:43,range:50,half:55*Math.PI/180,wind:.42,strike:.10,recover:.42},
 fast:{row:1,trigger:45,range:42,pounce:38,wind:.28,strike:.14,recover:.34},
 carrier:{row:2,trigger:47,range:57,half:Math.PI,wind:.62,strike:.14,recover:.55},
 brood:{row:3,trigger:29,range:35,half:48*Math.PI/180,wind:.26,strike:.10,recover:.30},
 jammer:{row:4,trigger:43,range:49,half:Math.PI,wind:.40,strike:.12,recover:.50}
});
function meleeProfile(e){return ENEMY_MELEE[e.kind]}
function cancelEnemyMelee(e,g){
 if(!e.melee)return;
 e.melee=null;e.meleeReadyAt=Math.max(e.meleeReadyAt||0,g.t+.38)
}
// A committed outside windup is cancelled at the protected boundary. Frozen
// enemies must begin a new visible warning after the player returns, never
// resolve an old timer against the player on the first frame back outside.
function cancelLabOrdinaryCasts(g){
 for(const e of g.enemies){
  if(e.secretBoss||e.archonNode||e.hp<=0)continue;
  cancelEnemyMelee(e,g);
  if(e.state==='windup'||e.state==='charge'){
   e.state='chase';e.wind=0;e.chargeLeft=0;e.struck=false;e.attackAt=-Infinity;e.cd=Math.max(e.cd||0,.45);
  }
  if(e.mirages?.length)e.mirages=[];
  if(e.jammer&&e.pulseAt){e.pulseAt=0;e.pulseReadyAt=Math.max(e.pulseReadyAt||0,g.t+.45);e.pulseFxAt=null;}
  if(e.elder||e.mini){
   if(e.marks?.length||e.lanes?.length||e.volley)e.cd=Math.max(e.cd||0,.45);
   e.marks=[];e.lanes=[];e.volley=null;e.beamFx=[];
   if(e.elder){e.ishMarkFx=[];e.ishBeamFx=[];e.ishVolleyFx=null;}
  }
 }
 // Retain genuine outside-only residues; remove only sprites, radius effects,
 // or contact trails that would cross the protected area.
 const overlapsFx=q=>{
  if(labOverlap(q.x,q.y,Math.max(28,q.r||0)))return true;
  if(q.contact){const d=dist(q,q.contact),n=Math.max(1,Math.ceil(d/6));for(let i=1;i<=n;i++)if(labOverlap(q.x+(q.contact.x-q.x)*i/n,q.y+(q.contact.y-q.y)*i/n,24))return true}
  return false;
 };
 if(g.specialEnemyFx)g.specialEnemyFx=g.specialEnemyFx.filter(q=>!overlapsFx(q));
 if(g.ishShotFx)g.ishShotFx=g.ishShotFx.filter(q=>!overlapsFx(q));
 if(g.encounters?.fx&&labOverlap(g.encounters.fx.x,g.encounters.fx.y,95))g.encounters.fx=null;
}
function enemyMeleeBoundary(g){
 const lab=labProtected(g);
 if(lab!==!!g.meleeLab)cancelLabOrdinaryCasts(g);
 g.meleeLab=lab;
}
function meleeAngleDelta(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
function meleePounceLength(e,a,limit){
 let length=0;for(let d=3;d<=limit;d+=3){if(ordinaryBlocked(e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,e.r))return length;length=d}
 return ordinaryBlocked(e.x+Math.cos(a)*limit,e.y+Math.sin(a)*limit,e.r)?length:limit
}
function meleeHitArea(m,p,q){
 const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);
 return d<=q.range&&(!d||Math.abs(meleeAngleDelta(Math.atan2(dy,dx),m.a))<=q.half)&&clearPath(m,p,2)
}
function meleePounceHit(e,g,m){
 const p=g.p,dx=Math.cos(m.a),dy=Math.sin(m.a),forward=(p.x-m.x)*dx+(p.y-m.y)*dy;
 if(forward<0||m.attempted||dist(e,p)>R+e.r||!clearPath(m,p,2)||!clearPath(e,p,2))return;
 m.attempted=true;m.hit=hurt(e.damage)
}
function stepEnemyMelee(e,g,dt){
 const q=meleeProfile(e),p=g.p;if(!q||e.hp<=0)return false;
 let m=e.melee;
 if(m&&(e.stunUntil>g.t||e.recoilUntil>g.t)){cancelEnemyMelee(e,g);return true}
 if(m&&dist(e,{x:m.x+Math.cos(m.a)*m.travel,y:m.y+Math.sin(m.a)*m.travel})>7){cancelEnemyMelee(e,g);return true}
 if(!m){
  if((e.meleeReadyAt||0)>g.t||dist(e,p)>q.trigger||!clearPath(e,p,2))return false;
  const a=Math.atan2(p.y-e.y,p.x-e.x);
  m=e.melee={x:e.x,y:e.y,ex:e.x,ey:e.y,a,at:g.t,phase:'windup',strikeAt:g.t+q.wind,endAt:g.t+q.wind+q.strike,until:g.t+q.wind+q.strike+q.recover,attempted:false,hit:false,travel:0,path:q.pounce?meleePounceLength(e,a,q.pounce):0};
  e.dir=a;gameAudio.attackCue('melee',dist(e,p));return true
 }
 e.dir=m.a;
 if(g.t>=m.until){e.melee=null;e.meleeReadyAt=g.t;return false}
 if(g.t<m.strikeAt)return true;
 if(m.phase==='windup'){m.phase='strike';m.contactAt=m.strikeAt;}
 if(q.pounce&&m.phase==='strike'){
  // The committed pounce travels only on the originally warned path. Small
  // collision-checked substeps and one attempted hurt prevent tunnel/double-hit.
  const desired=m.path*clamp((g.t-m.strikeAt)/q.strike,0,1);
  const remaining=Math.max(0,desired-m.travel),n=Math.max(1,Math.ceil(remaining/3));
  meleePounceHit(e,g,m);
  for(let i=0;i<n&&!m.blocked;i++){const dx=Math.cos(m.a)*remaining/n,dy=Math.sin(m.a)*remaining/n;
   if(ordinaryBlocked(e.x+dx,e.y+dy,e.r)){m.blocked=true;break}e.x+=dx;e.y+=dy;m.travel+=remaining/n;meleePounceHit(e,g,m)}
  m.ex=e.x;m.ey=e.y;
 }else if(!q.pounce&&!m.attempted){m.attempted=true;m.hit=meleeHitArea(m,p,q)&&hurt(e.damage)}
 if(g.t>=m.endAt||m.blocked)m.phase='recover';
 return true
}
function bestiaryAttack(e,g,dt){
 const p=g.p,d=dist(e,p),leech=e.kind==='leech';
 e.cd=Math.max(0,e.cd-dt);
 if(e.state==='windup'){
  e.wind-=dt;
  if(e.wind<=0){
   if(leech){let contact=null;
    if(dist(e,p)<e.attackRadius+R&&clearPath(e,p,2)&&!g.dashActive){
     if(hurt(lateThreatDamage(e,8))){setSanity(g,g.sanity-8);contact=p}
    }
    burst(e.x,e.y,'#90d9b5',8);if(typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'leech',{x:e.x,y:e.y,r:e.attackRadius+R,a:e.attackDir},contact);
   }else{
    for(const q of e.mirages??[]){let contact=null;
     burst(q.x,q.y,q.fake?'#60576c':'#c89fdd',q.fake?3:12);
     if(!q.fake&&dist(q,p)<q.r+R&&!g.dashActive&&clearPath(q,p,2)){
      if(hurt(lateThreatDamage(e,12))){setSanity(g,g.sanity-6);contact=p}
     }
     if(typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,q.fake?'decoy':'whisperer',{x:q.x,y:q.y,r:q.r+R},contact);
    }
   }
   e.state='chase';e.attackAt=g.t;e.retreatUntil=g.t+(leech?.65:0);e.cd=leech?2.4:4.4;e.mirages=[];sfx(leech?'spit':'anomaly');
  }
  return;
 }
 if(e.cd<=0&&d<=(leech?69:300)&&clearPath(e,p,2)){
  e.state='windup';e.windTotal=e.wind=leech?.60:1.05;e.attackRadius=leech?62:68;
  e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);e.dir=e.attackDir;
  if(!leech){
   const a=e.attackDir,real={x:p.x,y:p.y,r:68,fake:false};
   e.mirages=[real];
   for(const side of [-1,1]){
    const x=p.x+Math.cos(a+side*Math.PI/2)*105,y=p.y+Math.sin(a+side*Math.PI/2)*105;
    if(!blocked(x,y,8))e.mirages.push({x,y,r:59,fake:true});
   }
  }
  sfx('warning');return;
 }
 if(leech){
  if(e.retreatUntil>g.t&&clearPath(e,p,3)){lateralMove(e,p,dt,e.speed*.92,Math.PI+.48);return}
  skitter(e,p,dt);return
 }
 if(d<295&&clearPath(e,p,e.r)){
  e.orbitSide??=Math.random()>.5?1:-1;
  const turn=d<155?2.24:d>235?.85:1.57;
  lateralMove(e,p,dt,e.speed*.96,e.orbitSide*turn);
  e.dir=Math.atan2(p.y-e.y,p.x-e.x);return
 }
 chase(e,p,dt);
}
function specialEnemy(e,g,dt){if(e.kind==='leech'||e.kind==='whisperer'){bestiaryAttack(e,g,dt);return}const p=g.p,d=dist(p,e);e.cd=Math.max(0,e.cd-dt);
if(e.state==='windup'){e.wind-=dt;if(e.wind<=0){if(e.special==='charger'){e.state='charge';e.chargeLeft=.6;e.struck=false;e.attackAt=g.t;sfx('charge')}else{for(const offset of ((e.spitFan??(g.t>=75))?[-.24,0,.24]:[0])){const a=e.attackDir+offset;g.hostileShots.push({x:e.x+Math.cos(a)*18,y:e.y+Math.sin(a)*18,vx:Math.cos(a)*285,vy:Math.sin(a)*285,life:1.8,damage:lateThreatDamage(e,16),kind:'acid'})}e.state='chase';e.cd=2.1;e.attackAt=g.t;sfx('spit')}}return}
if(e.state==='charge'){let step=Math.min(dt,e.chargeLeft)*490,n=Math.max(1,Math.ceil(step/6));for(let i=0;i<n;i++){let nx=e.x+Math.cos(e.attackDir)*step/n,ny=e.y+Math.sin(e.attackDir)*step/n;if(ordinaryBlocked(nx,ny,e.r)){e.chargeLeft=0;break}e.x=nx;e.y=ny;if(!e.struck&&dist(p,e)<R+e.r){e.struck=true;hurt(lateThreatDamage(e,24))}}e.chargeLeft-=dt;if(e.chargeLeft<=0){e.state='chase';e.cd=2.8}return}
let range=e.special==='charger'?290:365;if(e.cd<=0&&d<=range&&clearPath(e,p,3)){e.state='windup';e.wind=e.special==='charger'?.75:.68;e.windTotal=e.wind;if(e.special==='spitter')e.spitFan=g.t+e.wind>=75;e.attackDir=Math.atan2(p.y-e.y,p.x-e.x);e.dir=e.attackDir;gameAudio.attackCue(e.special==='charger'?'charge':'spit',d);return}
if(e.special==='spitter'&&d<265&&clearPath(e,p,e.r)){e.orbitSide??=Math.random()>.5?1:-1;lateralMove(e,p,dt,e.speed*.76,e.orbitSide*(d<135?2.45:d>205?.8:Math.PI/2));e.dir=Math.atan2(p.y-e.y,p.x-e.x);return}chase(e,p,dt)}
function burst(x,y,color,n=7){let count=settings.quality==='low'?3:settings.quality==='high'?n*2:n;for(let i=0;i<count;i++){let a=Math.random()*6.283,s=28+Math.random()*100;game.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.35,color})}}
function updateHud(){const g=game;const dash=$('dash');$('dashStatus').textContent=g.dashCd>0?(Math.ceil(g.dashCd*10)/10).toFixed(1)+' с':'Готов';dash.className=g.dashCd>0?'':'dashReady';dash.setAttribute('aria-disabled',g.dashCd>0?'true':'false');$('dynamicDashCd').textContent=$('dashStatus').textContent;$('dynamicDashStatus').setAttribute('data-ready',g.dashCd>0?'no':'yes');$('app').style.setProperty('--infection',String(Math.max(0,(100-sanityPoints(g))/100)));$('app').setAttribute('data-corruption',sanityPoints(g)<=30?'critical':'stable');$('sanityLabel').textContent=stateName(g);$('sanityValue').textContent=sanityDisplay(g);$('sanityBar').style.width=g.sanity+'%';$('sanityHud').style.setProperty('--sanity-cap',g.maxSanity+'%');const a=g.anomaly;
 const anomalyWarning=a&&a.until>g.t?(a.type==='rift'?'Разлом':'Притяжение')+(a.arm>g.t?' · Уходи!':' · '+Math.ceil(a.until-g.t)+' с'):'';
 let warning='';
 if(g.secretBoss?.hp>0)warning=archonStatus(g.secretBoss,g.t);
 else if(g.lateTwinDone&&liveElders(g).some(b=>b.twinSlot))warning=labProtected(g)?'Иш-Ваалы вне V-07':twinElderStatus(g);
 else if(g.boss)warning=(g.boss.hp>0?'Иш-Ваал '+Math.ceil(100*g.boss.hp/g.boss.max)+'%'+(' · Фаза '+bossPhase(g.boss)+'/3'):'Босс убит');
 else if(g.enemies.some(e=>e.mini&&e.hp>0)){const b=g.enemies.find(e=>e.mini&&e.hp>0);warning=(b.kind==='warden'?'Страж':'Хор')+' · '+Math.ceil(b.hp/b.max*100)+'%'+(b.hp<=b.max*.5?' · Фаза 2':'')+(b.recoverUntil>g.t?' · Уязвим':'')}
 else if(labProtected(g)&&!g.defeatedMinis?.choir)warning='Мини-босс ожидает за пределами V-07';
 else if(!g.labShip&&!g.labBoss&&!g.labAttack&&!g.labBestiary&&!g.labWeapon)warning=!g.defeatedMinis?.warden?'Страж через '+Math.max(0,Math.ceil(MINI_TIMES.warden-g.t))+' с':!g.defeatedMinis?.choir?'Хор через '+Math.max(0,Math.ceil(MINI_TIMES.choir-g.t))+' с':warning;
 const hint=g.jammedUntil>g.t?'Глушитель · скорость −35%':g.accepted?'✦ Принятие Бездны':g.ghosts.length?'Рывок сквозь призрак':g.pool?'Зона с крестом + рассудок':'';
 $('anomalyStatus').textContent=[shipWorld?.lab?.contains(g.p.x,g.p.y)?'Лаборатория V-07':decks[layoutIndex].name,g.power?powerModes[g.power].name:null,g.shipEvent?(g.shipEvent.type==='arc'?'Перегрузка':g.shipEvent.type==='steam'?'Выброс пара':'Утечка хладагента')+(g.shipEvent.arm>g.t?' · Уходи!':''):null,anomalyWarning,warning,hint].filter(Boolean).join(' · ');
 const build=currentSanityNotice(g);
 const buildHud=$('activeBuild');
 if(buildHud.textContent!==build){
  buildHud.textContent=build;
  if(build&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   buildHud.animate?.([{opacity:.45},{opacity:1}],{duration:300});
  }
 }
 if(typeof missionUI!=='undefined')missionUI.update(g);
 const missionHud=$('missionStatus');
 const objective=missionObjective(g);
 if(missionHud.textContent!==objective)missionHud.textContent=objective;
 const missionHint=$('missionHint'),hintText=labHint(g)||escapeHint(g);
 if(missionHint&&missionHint.textContent!==hintText)missionHint.textContent=hintText;
 for(const [id,value] of [['compactAlert',compactCombatStatus(g,anomalyWarning,warning,hint)],['compactMission',compactMission(g)],['compactAction',compactMissionHint(g)]]){const e=$(id);if(e&&e.textContent!==value)e.textContent=value}
 $('hp').textContent=game.p.hp+' / '+game.maxHp;$('hpbar').style.width=(game.p.hp/game.maxHp*100)+'%';$('time').textContent=fmt(game.t);$('kills').textContent=game.kills;$('level').textContent='Ур. '+game.level;$('xp').textContent=game.xp+' / '+game.xpNeed+' XP';$('xpbar').style.width=Math.min(100,game.xp/game.xpNeed*100)+'%';if(typeof updateCombatFeedbackHud==='function')updateCombatFeedbackHud(g);inkSlots(g);$('loadout').textContent=lateTwinNotice(g)||encounterStatus(g)||(g.evoNotice?.until>g.t?'✦ '+g.evoNotice.text:g.synergyNotice?.until>g.t?'✦ '+g.synergyNotice.text:g.t>=300&&g.t<310&&!labProtected(g)?'Угроза растёт · новые враги крепче':arsenal(g).map(k=>(evolved(g,k)?'✦':'')+gear[k][0]+' '+g[k]).join(' · '))}
function emerge(g,b=g.boss){
 const p=g.p;
 if(!b)return;
 if(g.lateTwinDone){const q=elderSpawnPoint(g,b,liveElders(g).filter(e=>e!==b));if(q){Object.assign(b,q);burst(b.x,b.y,'#ed92ff',24)}return}
 let best=-Infinity;
 for(const radius of [245,195,285])for(let i=0;i<48;i++){
  const a=i*Math.PI/24, q={x:p.x+radius*Math.cos(a),y:p.y+radius*Math.sin(a)};
  if(ordinaryBlocked(q.x,q.y,b.r))continue;
  const score=(clearPath(p,q,3)?3000:0)-Math.abs(radius-245)*30-dist(q,{x:1080,y:530});
  if(score>best){best=score;Object.assign(b,q)}
 }
 burst(b.x,b.y,'#ed92ff',24);
}
const LATE_TWIN=Object.freeze({at:600,warning:5,castGap:1.10,minSeparation:120,hp:2760});
function liveElders(g){const a=g.enemies.filter(e=>e.elder&&e.hp>0);if(g.boss?.hp>0&&!a.includes(g.boss))a.push(g.boss);return a}
function hasLivingElder(g){return !!(g.boss?.hp>0||g.enemies.some(e=>e.elder&&e.hp>0))}
function ordinaryTwinRun(g){return !!(g.seamless&&g.mission&&!g.mission.escaped&&!g.resultRecord&&g.p.hp>0&&!g.qaAttempt&&!g.labAttack&&!g.labBoss&&!g.labShip&&!g.labBestiary&&!g.labWeapon)}
function makeElder(cd=.45){return {x:1030,y:490,r:45,hp:2300,max:2300,damage:26,hit:0,elder:true,cd,turn:0,marks:[],lanes:[],phase:1,lost:0}}
function elderSpawnPoint(g,b,others){
 // Prefer clear sight at a meaningful dodge distance, then reachable deck cells.
 const p=g.p,field=navField(p)?.d;if(!field)return null;
 const valid=q=>dist(p,q)>=150&&!ordinaryBlocked(q.x,q.y,b.r)&&others.every(e=>dist(q,e)>=LATE_TWIN.minSeparation)&&nearestCell(q,b.r,field)>=0;
 let best=null,score=-Infinity;
 const consider=q=>{if(!valid(q))return;const separation=Math.min(380,...others.map(e=>dist(q,e)));const rank=(clearPath(p,q,3)?3000:0)-Math.abs(dist(p,q)-245)*8+separation*.75;if(rank>score){best=q;score=rank}};
 for(const radius of [245,195,285,340,420])for(let i=0;i<32;i++){const a=i*Math.PI/16;consider({x:p.x+radius*Math.cos(a),y:p.y+radius*Math.sin(a)})}
 if(best)return best;
 // Narrow corridors can require a farther legal point; never place an elder into V-07.
 for(let j=0;j<N;j++)if(field[j]>=0){const q=center(j);if(dist(p,q)<620)consider(q)}
 return best;
}
function lateTwinNotice(g){
 if(!ordinaryTwinRun(g)||g.lateTwinDone)return '';
 if(g.t>=LATE_TWIN.at-LATE_TWIN.warning&&labProtected(g))return 'Двойной вызов после выхода из V-07';
 if(g.t>=LATE_TWIN.at)return 'Двойной вызов · прорыв близок';
 return g.t>=LATE_TWIN.at-LATE_TWIN.warning?'Два Иш-Ваала через '+Math.max(1,Math.ceil(LATE_TWIN.at-g.t))+' с':'';
}
function twinElderStatus(g){const a=liveElders(g).filter(b=>b.twinSlot).sort((a,b)=>a.twinSlot-b.twinSlot);return 'Иш-Ваалы '+a.length+'/2 · '+a.map(b=>Math.ceil(b.hp/b.max*100)+'% '+['I','II','III'][bossPhase(b)-1]).join(' / ')}
function stepLateTwins(g){
 if(!ordinaryTwinRun(g)||g.lateTwinDone||g.t<LATE_TWIN.at-LATE_TWIN.warning||mode!=='playing'||labProtected(g)||shipWorld?.lab?.locked)return;
 if(!g.lateTwinWarned){g.lateTwinWarned=true;sfx('warning')}
 if(g.t<LATE_TWIN.at)return;
 const living=liveElders(g),fresh=[];
 for(let i=living.length;i<2;i++){
  const b=makeElder(i===0?.85:2.05),q=elderSpawnPoint(g,b,[...living,...fresh]);if(!q)return;
  Object.assign(b,q,{hp:LATE_TWIN.hp,max:LATE_TWIN.hp,lateElder:true,twinSlot:i+1});fresh.push(b)
 }
 for(let i=0;i<living.length;i++)living[i].twinSlot=i+1;
 g.lateTwinDone=true;g.enemies.push(...fresh);
 for(const b of fresh)burst(b.x,b.y,'#adffcf',36);
 g.evoNotice={text:'Двойной вызов · 2 Иш-Ваала',until:g.t+4};sfx('pulse');g.shake=Math.max(g.shake,.25);
}
function moveElder(b,g,dx,dy){
 if(!g.lateTwinDone){move(b,dx,dy,b.r);return}
 const old={x:b.x,y:b.y},others=liveElders(g).filter(e=>e!==b);move(b,dx,dy,b.r);
 if(others.some(e=>dist(b,e)<LATE_TWIN.minSeparation&&dist(b,e)<dist(old,e)))Object.assign(b,old);
}
function awaken(g){
 // If the double event preceded mission readiness, the normal breach promotes a live elder,
 // never credits an optional death or creates a third simultaneous one.
 const candidate=!g.boss&&g.lateTwinDone?liveElders(g).find(e=>e.lateElder):null;
 if(candidate){candidate.lateElder=false;g.boss=candidate;g.jammedUntil=0;g.spawn=4;return}
 g.enemies=g.enemies.filter(e=>!e.jammer&&!e.ecoRaised&&!(typeof ecoKind==='function'&&ecoKind(e))&&dist(e,g.p)<200).slice(0,2);g.jammedUntil=0;
 g.spawn=4;
 g.boss=makeElder();
 if(shipWorld||dist(g.p,g.boss)<155||blocked(g.boss.x,g.boss.y,g.boss.r))emerge(g);
 burst(g.boss.x,g.boss.y,'#adffcf',36);g.enemies.push(g.boss);sfx('pulse');g.shake=.25;
}
function bossPhase(b){return b.hp<=b.max*.35?3:b.hp<=b.max*.70?2:1}
function bossBeam(origin,angle,width,length,delay){
 const dx=Math.cos(angle),dy=Math.sin(angle);let reach=0;
 for(let d=0;d<=length;d+=6){if(blocked(origin.x+dx*d,origin.y+dy*d,3))break;reach=d}
 return {x:origin.x,y:origin.y,a:angle,dx,dy,length:reach,r:width,left:delay,total:delay};
}
function beamHit(q,p){
 const d=(p.x-q.x)*q.dx+(p.y-q.y)*q.dy;
 return d>=0&&d<=q.length&&Math.abs((p.x-q.x)*q.dy-(p.y-q.y)*q.dx)<q.r+R&&clearPath(q,p,2)
}
function resolveBossCast(b,g,dt,mini=false){
 let resolved=false;b.beamFx=(b.beamFx??[]).filter(q=>g.t-q.at<.23);
 if(b.elder){b.ishMarkFx=(b.ishMarkFx??[]).filter(q=>g.t-q.at<.40);b.ishBeamFx=(b.ishBeamFx??[]).filter(q=>g.t-q.at<.32);if(b.ishVolleyFx&&g.t-b.ishVolleyFx.at>=.30)b.ishVolleyFx=null}
 for(const q of b.marks??[]){
  q.left-=dt;
  if(q.left<=0){if(b.elder)b.ishMarkFx.push({...q,at:g.t});burst(q.x,q.y,mini?'#c9a3de':'#ff8d71',18);const hit=dist(q,g.p)<q.r+R&&clearPath(q,g.p,2)&&hurt(q.damage??30);if(mini&&(b.kind==='warden'||b.kind==='choir')&&typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,b.kind,{x:q.x,y:q.y,r:q.r+R},hit?g.p:null);resolved=true}
 }
 b.marks=(b.marks??[]).filter(q=>q.left>0);
 for(const q of b.lanes??[]){
  q.left-=dt;
  if(q.left<=0){
   b.beamFx.push({...q,at:g.t});if(b.elder)b.ishBeamFx.push({...q,at:g.t});
   for(let d=0;d<q.length;d+=24)burst(q.x+q.dx*d,q.y+q.dy*d,'#c4a2e6',3);
   if(beamHit(q,g.p))hurt(q.damage??25);resolved=true;
  }
 }
 b.lanes=(b.lanes??[]).filter(q=>q.left>0);
 if(b.volley){const v=b.volley;v.left-=dt;if(v.left<=0){
  for(let j=0;j<v.count;j++){
   if(v.gaps&&j%4===2)continue;
   const angle=v.a+(v.fan?(j-(v.count-1)/2)*.23:j*2*Math.PI/v.count);
   g.hostileShots.push({x:b.x,y:b.y,vx:v.speed*Math.cos(angle),vy:v.speed*Math.sin(angle),damage:v.damage,life:2.7,kind:'void',...(b.elder?{ishBoss:true}:{})});
  }
  if(b.elder)b.ishVolleyFx={...v,x:b.x,y:b.y,at:g.t};b.volley=null;resolved=true;sfx('pulse')
 }}
 if(resolved&&!b.marks.length&&!b.lanes.length&&!b.volley)b.recoverUntil=g.t+(mini?1.15:.72);
 return b.marks.length||b.lanes.length||b.volley||b.recoverUntil>g.t
}
function elderStep(b,g,dt){
 const p=g.p,phase=bossPhase(b),d=dist(b,p),a=Math.atan2(p.y-b.y,p.x-b.x);
 if(b.phase!==phase){b.phase=phase;b.turn=0;b.phaseAt=g.t;sfx('anomaly');g.shake=Math.max(g.shake,.19)}
 if(resolveBossCast(b,g,dt))return;
 b.lost=d>335||!clearPath(p,b,3)?b.lost+dt:0;
 if(b.lost>1.35){emerge(g,b);b.lost=0;b.cd=Math.max(b.cd,.2)}
 else if(d<123&&d>1)moveElder(b,g,-Math.cos(a)*105*dt,-Math.sin(a)*105*dt);
 else if(d>190)moveElder(b,g,Math.cos(a)*(phase===3?78:55)*dt,Math.sin(a)*(phase===3?78:55)*dt);
 b.cd-=dt;
 if(b.cd>0)return;
 // Do not start simultaneous warnings. Each cast, recovery and phase remains boss-local.
 if(g.lateTwinDone&&liveElders(g).length>1&&g.t-(g.lastElderCastAt??-Infinity)<LATE_TWIN.castGap)return;
 g.lastElderCastAt=g.t;
 b.cd=phase===3?.20:phase===2?.28:.38;
 const turn=b.turn++%(phase===1?2:3);
 if(turn===0){
  b.marks=[{x:p.x,y:p.y,r:phase===1?83:88,left:.95,total:.95}];
  if(phase>=2)for(const sign of (phase===3?[-1,1]:[1])){
   const x=p.x+sign*125*g.moveDir.x,y=p.y+sign*125*g.moveDir.y;
   if(!blocked(x,y,2)||phase===3)b.marks.push({x,y,r:59,left:.95,total:.95})
  }
 }else if(turn===1&&phase>=2){
  b.lanes=[bossBeam(b,a,24,520,1.03)];
  if(phase===3)for(const off of [-.72,.72])b.lanes.push(bossBeam(b,a+off,21,480,1.03));
 }else{
  b.volley={a,count:phase===1?12:phase===2?16:20,speed:phase===3?290:255,damage:phase===3?21:18,left:.68,total:.68,gaps:true};
 }
 sfx('warning');
}
function miniStep(b,g,dt){
 const p=g.p,a=Math.atan2(p.y-b.y,p.x-b.x),d=dist(b,p),warden=b.kind==='warden',rage=b.hp<=b.max*.5;
 if(rage&&!b.rage){b.rage=true;sfx('anomaly');g.evoNotice={text:warden?'Страж · ярость':'Хор · резонанс',until:g.t+3}}
 if(resolveBossCast(b,g,dt,true))return;
 b.cd-=dt;b.dir=a;
 if(b.cd<=0&&d<(warden?195:350)&&clearPath(b,p,3)){
  b.cd=rage?.48:.72;
  const mark=(x,y,r,left,damage)=>({x,y,r,left,total:left,damage});
  if(b.turn++%2===0){
   if(warden){
    b.marks=[mark(b.x,b.y,138,1.05,29)];
    if(rage)b.marks.push(mark(p.x+g.moveDir.x*100,p.y+g.moveDir.y*100,70,1.28,25));
   }else{
    b.marks=[mark(p.x,p.y,88,1.02,23),mark(p.x+g.moveDir.x*120,p.y+g.moveDir.y*120,64,1.02,23)];
    if(rage)b.marks.push(mark(p.x-g.moveDir.x*110,p.y-g.moveDir.y*110,60,1.22,23));
   }
  }else if(warden){
   b.lanes=[bossBeam(b,a,39,410,1.05)];
   if(rage)b.lanes.push(bossBeam(b,a+(b.turn%4===0?.4:-.4),27,390,1.18));
  }else b.volley={a,count:rage?11:7,speed:rage?295:270,damage:19,left:.86,total:.86,fan:true};
  sfx('warning');return
 }
 if(warden||d>230||!clearPath(b,p,3))chase(b,p,dt);
 else lateralMove(b,p,dt,b.speed,.9+(d<145?1.35:.62));
}
function drawElder(b,t){
 const rage=bossPhase(b)===3, glow=rage?'#921dff':'#eb78ff';
 ctx.save();
 drawBossCast(b,t);
 ctx.translate(b.x,b.y);
 if(inkArt.atlas){
  const size=rage?202:185;

  inkGlow(0,-size*.14,39,b.hit?1:.48+.2*Math.sin(t*4));
  rect(-62,-99,124,10,'#07050a');rect(-60,-97,120*b.hp/b.max,6,rage?'#fff':'#a8dfc5');
  ctx.restore();return
 }
 ctx.lineCap='round';
 for(let i=0;i<12;i++){
  ctx.save();ctx.rotate(i*Math.PI/6+t*.17);
  const wave=18*Math.sin(t*3+i),len=77+13*Math.cos(t*2+i);
  for(let j=0;j<13;j++){
   const u=j/12,x=27+(len-27)*u,y=wave*Math.sin(u*4)+u*12,r=11-9*u;
   ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#150c24';ctx.fill();
   ctx.beginPath();ctx.arc(x,y-2,r*.72,0,7);ctx.fillStyle=j%3?'#804572':glow;ctx.fill();
  }
  ctx.restore();
 }
 const halo=ctx.createRadialGradient(0,0,5,0,0,51);
 halo.addColorStop(0,'#04020b');halo.addColorStop(.75,'#321631');halo.addColorStop(.88,b.hit?'#fff':glow);halo.addColorStop(1,'#180a26');
 ctx.beginPath();ctx.arc(0,0,51,0,7);ctx.fillStyle=halo;ctx.fill();
 for(let i=0;i<7;i++){
  const x=i?30*Math.cos(i*Math.PI/3):0,y=i?30*Math.sin(i*Math.PI/3):0,k=i?.29:1;
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  ctx.beginPath();ctx.ellipse(0,0,26,15+2*Math.sin(t*4),0,0,7);ctx.fillStyle='#ffe3b1';ctx.fill();
  ctx.beginPath();ctx.arc(0,0,14,0,7);ctx.fillStyle=glow;ctx.fill();
  ctx.beginPath();ctx.ellipse(0,0,5,15,0,0,7);ctx.fillStyle='#0b0314';ctx.fill();rect(-5,-8,4,4,'#fff');ctx.restore();
 }
 rect(-54,-66,108,8,'#150d20');rect(-52,-64,104*b.hp/b.max,4,glow);
 ctx.restore();
}

function step(dt){const g=game;if(mode!=='playing'||!g)return;const p=g.p;g.t+=dt;enforceLabIsolation(g);if(typeof ecoBoundary==='function')ecoBoundary(g);spawnWave(g,dt);let {x,y}=inputDir(),m=Math.max(1,Math.hypot(x,y));g.dashCd=Math.max(0,g.dashCd-dt);g.moving=Math.hypot(x,y)>.1;if(g.moving){let len=Math.hypot(x,y);g.moveDir={x:x/len,y:y/len};p.dir=Math.atan2(y,x)}if(!dashMove(g,dt)){const speed=g.speed*dt*Math.min(g.zoneSlow,g.jammedUntil>g.t?JAMMER.slow:1)*sanityMoveFactor(g);move(p,x/m*speed,y/m*speed,R)}updateAnomaly(g,dt);shipStep(g,dt);if(mode!=='playing')return;labMissionStep(g,dt);enforceLabIsolation(g);stepLateTwins(g);if(typeof ecoBoundary==='function'&&hasLivingElder(g)&&g.enemies.some(e=>ecoKind(e)||e.ecoRaised))ecoBoundary(g);mindStep(g,dt);powerStep(g);p.hit=Math.max(0,p.hit-dt);g.fire=Math.max(0,g.fire-dt);if(g.rifle>0&&g.fire<=0){let target=null,best=350;for(const e of g.enemies){let d=dist(p,e);if(canTargetEnemy(g,e)&&d<=best&&clearPath(p,e,2)){target=e;best=d}}if(target&&g.branches)target=mutationBranches.aim(g,target,350);if(target){let a=Math.atan2(target.y-p.y,target.x-p.x);p.dir=a;g.shots.push({x:p.x+Math.cos(a)*17,y:p.y+Math.sin(a)*17,vx:Math.cos(a)*620,vy:Math.sin(a)*620,life:.7,pierce:evolved(g,"rifle")?new Set():null});g.fire=(evolved(g,"rifle")?.4:.5)*attackCooldown(g);muzzle(g,'rifle',a,evolved(g,'rifle'));sfx('rifle')}}
if(!g.nav||g.t>=g.nav.until)g.nav=navField(p);enemyMeleeBoundary(g);
for(const e of g.enemies){if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);if(e.secretBoss||e.archonNode||labProtected(g))continue;if(e.elder){elderStep(e,g,dt);continue}if(e.mini){miniStep(e,g,dt);continue}const reacting=reactionStep(e,g,dt);if(jammerStep(g,e,dt)||reacting){cancelEnemyMelee(e,g);if(reacting&&typeof ecoCancel==='function')ecoCancel(e,g);continue}if(typeof ecoStep==='function'&&ecoStep(e,g,dt))continue;if(stepEnemyMelee(e,g,dt))continue;if(e.special)specialEnemy(e,g,dt);else if(e.kind==='shellback')shellbackStep(e,p,dt);else if(e.kind==='carrier')carrierStep(e,p,dt);else if(e.fast)skitter(e,p,dt);else chase(e,p,dt);for(const other of g.enemies){if(e.state==='windup'||e.state==='charge'||other===e||other.hp<=0||other.archonNode)continue;let d=dist(other,e),min=(other.r+e.r)*.75;if(d>0&&d<min)move(e,(e.x-other.x)/d*(min-d)*.15,(e.y-other.y)/d*(min-d)*.15,e.r)}}
rangedWeaponBoundary(g);fireExtras(g,dt);stepTidalWave(g,dt);
if(g.coil>0){g.coilCd=Math.max(0,g.coilCd-dt);if(g.coilCd<=0){const targets=g.enemies.filter(e=>canTargetEnemy(g,e)&&dist(p,e)<=220&&clearPath(p,e,2)).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,hasArtifact(g,'arcRelic')?4:3);if(targets.length){g.coilCd=2*attackCooldown(g);let from=p;for(const e of targets){const source=from===p||clearPath(from,e,2)?from:p;g.arcs.push({x:source.x,y:source.y,tx:e.x,ty:e.y,sourceOffset:source===p?-24:source.elder?-5:-10,hitOffset:e.elder?-5:-10,duration:WEAPON_FX_LIFE.coil,life:WEAPON_FX_LIFE.coil});damageEnemy(e,18+(g.coil-1)*6,'coil');from=e}sfx('coil')}}}
for(const b of g.shots){b.life-=dt;if(b.life<=0)continue;let dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/7));for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(blocked(b.x,b.y,2)){b.life=0;sfx('wall');burst(b.x,b.y,'#83ced4',4);break}for(const e of g.enemies){if(canTargetEnemy(g,e)&&!b.pierce?.has(e)&&dist(b,e)<e.r+3){damageEnemy(e,b.power??(20+(g.rifle-1)*5),b.pellet?'shotgun':'rifle',Math.atan2(b.vy,b.vx),b.blast);if(b.pierce)b.pierce.add(e);else{b.life=0;break}}}}}g.enemies=g.enemies.filter(e=>e.hp>0);hatchBrood(g);if(typeof ecoAfterEnemies==='function')ecoAfterEnemies(g);g.shots=g.shots.filter(b=>b.life>0);
for(const b of g.hostileShots){b.life-=dt;if(b.life<=0)continue;const dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(ordinaryBlocked(b.x,b.y,5)){b.life=0;if(b.ishBoss)(g.ishShotFx??=[]).push({x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),at:g.t});if(b.kind==='acid'&&typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'acidImpact',{x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx)});if(typeof miniMotionShotContact==='function')miniMotionShotContact(g,b,false);burst(b.x,b.y,'#ecae72',4);break}if(!labProtected(g)&&dist(b,p)<R+5){b.life=0;if(b.ishBoss)(g.ishShotFx??=[]).push({x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),at:g.t});const hit=!g.dashActive&&hurt(b.damage);if(b.kind==='acid'&&typeof specialEnemyFxRecord==='function')specialEnemyFxRecord(g,'acidImpact',{x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx)});if(typeof miniMotionShotContact==='function')miniMotionShotContact(g,b,hit);break}}}if(typeof miniMotionTick==='function')miniMotionTick(g);g.hostileShots=g.hostileShots.filter(b=>b.life>0);g.ishShotFx=(g.ishShotFx??[]).filter(q=>g.t-q.at<.28);acidPoolStep(g);
if(p.hit<=0&&!g.dashActive){let e=g.enemies.find(e=>(e.secretBoss||e.elder&&!labProtected(g))&&!e.archonNode&&!(e.stunUntil>g.t)&&dist(p,e)<R+e.r);if(e)hurt(e.damage)}if(p.hp<=0){setLabCombatLock(g,false);updateHud();finish(false);return}if(g.labBoss&&!g.enemies.length){updateHud();finish(true);return}
tickEncounter(g,dt);
for(const tr of g.trails)tr.life-=dt;g.trails=g.trails.filter(tr=>tr.life>0);
const pulling=typeof powerLoop!=='undefined'&&powerLoop.active(g);
for(const o of g.pickups){let d=dist(p,o);if(d<(pulling?185:60)&&d>20&&clearPath(o,p,2)){const m=Math.min(d-18,(pulling?340:140)*dt);o.x+=(p.x-o.x)/d*m;o.y+=(p.y-o.y)/d*m}if(dist(p,o)<=25){if(o.lucid)setSanity(g,g.sanity+4);g.xp+=o.value;if(typeof recordCrystalFeedback==='function')recordCrystalFeedback(g,o);else sfx('xp');o.value=0}}g.pickups=g.pickups.filter(o=>o.value>0);if(typeof tickCombatFeedback==='function')tickCombatFeedback(g);if(g.synergyFx)g.synergyFx=g.synergyFx.filter(q=>g.t-q.at<.65);
if(typeof specialEnemyFxTick==='function')specialEnemyFxTick(g);
for(const r of g.rings)r.life-=dt;g.rings=g.rings.filter(r=>r.life>0);for(const a of g.arcs)a.life-=dt;g.arcs=g.arcs.filter(a=>a.life>0);
for(const a of g.particles){a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt}g.particles=g.particles.filter(a=>a.life>0);g.flashes=g.flashes.filter(f=>g.t-f.at<f.life);g.impacts=g.impacts.filter(f=>g.t-f.at<f.life);g.shake=Math.max(0,g.shake-dt);g.flash=Math.max(0,g.flash-dt);offerEncounter(g);stepEscape(g,dt);if(mode!=='playing')return;updateHud();if(typeof rewardVault!=='undefined'&&rewardVault.cache(g))return;if(collectArtifactContainer(g))return;if(typeof rewardVault!=='undefined'&&rewardVault.collect(g))return;if(g.xp>=g.xpNeed)levelUp();else{if(typeof livingShip!=='undefined')livingShip.step(g);if(typeof echoVault!=='undefined')echoVault.tick(g);if(p.hp<=0)finish(false)}}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
// World-space props, styled as the ship's existing pixel machinery. No UI modal.
function drawEncounterGround(g){
 const state=g.encounters,q=state?.pending,fx=state?.fx;
 ctx.save();
 if(q&&(shipWorld||q.deck===layoutIndex)){
  const d=encounterDefs[q.id],pulse=.5+.5*Math.sin(g.t*5),ready=d.cost(g);
  ctx.globalAlpha=.12+.06*pulse;ctx.fillStyle=d.color;ctx.beginPath();ctx.arc(q.x,q.y,encounterRadius,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.lineWidth=2;ctx.strokeStyle=ready?d.color:'#8b8b82';ctx.setLineDash([9,5]);ctx.beginPath();ctx.arc(q.x,q.y,encounterRadius,0,7);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;rect(q.x+Math.cos(a)*encounterRadius-3,q.y+Math.sin(a)*encounterRadius-3,6,6,d.color)}
  if(q.hold>0){ctx.lineWidth=5;ctx.strokeStyle='#f3e8c6';ctx.beginPath();ctx.arc(q.x,q.y,encounterRadius+5,-Math.PI/2,-Math.PI/2+Math.PI*2*q.hold/encounterHold);ctx.stroke()}
 }
 if(fx&&fx.deck===layoutIndex&&fx.until>g.t){
  const t=1-(fx.until-g.t)/.8;ctx.globalAlpha=1-t;ctx.lineWidth=4;ctx.strokeStyle=encounterDefs[fx.id].color;
  ctx.beginPath();ctx.arc(fx.x,fx.y,20+t*95,0,7);ctx.stroke();ctx.globalAlpha=1
 }
 if(overchargeActive(g)){
  ctx.globalAlpha=.5;ctx.strokeStyle='#e88e74';ctx.lineWidth=2;ctx.setLineDash([6,7]);ctx.beginPath();ctx.arc(g.p.x,g.p.y,34+Math.sin(g.t*8)*3,0,7);ctx.stroke();ctx.setLineDash([])
 }
 ctx.restore()
}
function drawArtifactContainers(g){
 if(typeof powerLoop!=='undefined')powerLoop.draw(g);
 if(typeof rewardVault!=='undefined')rewardVault.draw(g);
 for(const q of g.artifactContainers){
  if((!shipWorld&&q.deck!==layoutIndex))continue;
  const pulse=.5+.5*Math.sin(g.t*5);
  ctx.save();ctx.translate(q.x,q.y);
  ctx.fillStyle='#0a1514c9';ctx.beginPath();ctx.ellipse(0,5,25,10,0,0,7);ctx.fill();
  rect(-23,-23,46,29,'#101b1c');rect(-20,-27,40,30,'#786649');rect(-17,-21,34,23,'#3a4339');
  rect(-20,-27,40,8,'#b2a079');rect(-20,-18,40,3,'#222d2d');
  for(const x of [-19,15]){rect(x,-25,4,27,'#c1b394');rect(x+1,-18,2,16,'#4a493b')}
  rect(-8,-15,16,13,'#111f21');rect(-5,-13,10,9,'#94dacc');
  ctx.globalAlpha=.5+.5*pulse;rect(-3,-11,6,5,'#f9f4cd');ctx.globalAlpha=1;
  ctx.strokeStyle='#c9b67f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,3,30,0,7);ctx.stroke();
  if(dist(g.p,q)<=160){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.max(16,Math.round(11/scale))+'px monospace';const label='Контейнер артефакта',w=ctx.measureText(label).width;rect(-w/2-5,-52,w+10,22,'#101818e8');ctx.fillStyle='#e5d4a0';ctx.fillText(label,0,-41)}
  ctx.restore()
 }
}
function drawEncounterProp(ctx,id,pulse){
 const c=encounterDefs[id].color;
 const rect=(x,y,w,h,color)=>{
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
 };
 ctx.save();
 // Each prop has a distinct silhouette and light pattern, not just a different color.
 ctx.fillStyle='#080e11cc';ctx.beginPath();ctx.ellipse(0,18,32,13,0,0,7);ctx.fill();
 if(id==='distress'){
  rect(-23,-18,46,38,'#182a31');rect(-19,-22,38,38,'#3e5660');rect(-17,-17,34,26,'#14252b');
  rect(-14,-14,28,15,'#0b171e');rect(-11,-11,22,9,'#367c8f');rect(-8,-8,16,3,c);
  rect(-3,-40,6,17,'#94aeb2');rect(-7,-43,14,5,c);rect(-23,10,12,8,'#788f94');rect(11,10,12,8,'#788f94');
  ctx.globalAlpha=.35+.4*pulse;ctx.strokeStyle=c;ctx.lineWidth=2;for(const r of [14,23,32]){ctx.beginPath();ctx.arc(0,-39,r,Math.PI*1.2,Math.PI*1.8);ctx.stroke()}ctx.globalAlpha=1
 }else if(id==='altar'){
  rect(-28,10,56,12,'#171421');rect(-22,5,44,12,'#57445e');rect(-12,-22,24,35,'#38273f');rect(-4,-18,8,23,c);
  ctx.fillStyle='#211b2c';ctx.beginPath();ctx.moveTo(0,-47);ctx.lineTo(22,-22);ctx.lineTo(0,2);ctx.lineTo(-22,-22);ctx.closePath();ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();
  ctx.globalAlpha=.45+.5*pulse;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(10,-22);ctx.lineTo(0,-5);ctx.lineTo(-10,-22);ctx.closePath();ctx.fill();ctx.globalAlpha=1
 }else if(id==='cache'){
  rect(-32,-16,64,38,'#161e20');rect(-29,-20,58,36,'#6f5e40');rect(-25,-15,50,28,'#3b3e36');rect(-26,-19,52,12,'#9c8357');
  for(const x of [-24,19]){rect(x,-18,5,31,'#c2aa76');rect(x+1,-11,3,20,'#201f18')}
  rect(-9,-7,18,15,'#111d20');rect(-4,-4,8,8,c);rect(-30,15,60,4,'#222729');
  ctx.globalAlpha=pulse;rect(-5,-4,10,3,'#faf0b6');ctx.globalAlpha=1
 }else{
  rect(-23,-27,46,48,'#342a2c');rect(-18,-31,36,48,'#605554');rect(-11,-25,22,38,'#24181d');
  rect(-7,-18,14,25,c);rect(-5,-14,10,16,'#ffd0a0');
  for(const side of [-1,1]){rect(side*23-4,-20,8,30,'#81716b');rect(side*30-4,-7,8,19,'#4b4140');rect(side*30-2,-3,4,8,c)}
  ctx.strokeStyle=c;ctx.lineWidth=2;ctx.globalAlpha=.4+.5*pulse;ctx.beginPath();ctx.moveTo(-10,-22);ctx.lineTo(5,-12);ctx.lineTo(-3,-2);ctx.lineTo(12,8);ctx.stroke();ctx.globalAlpha=1
 }
 ctx.restore();
}
function drawEncounterObject(g){
 const q=g.encounters?.pending;if(!q||(!shipWorld&&q.deck!==layoutIndex))return;
 const d=encounterDefs[q.id];
 ctx.save();
 ctx.translate(q.x,q.y-28);
 drawEncounterProp(ctx,q.id,.5+.5*Math.sin(g.t*7));
 ctx.restore();
 // World labels are rendered above actors, readable at the existing minimum zoom.
 const lines=[d.name+' · '+Math.max(0,Math.ceil(q.until-g.t))+' с'];
 if(dist(g.p,q)<=145)lines.push(d.price,d.reward(g));
 if(dist(g.p,q)<=encounterRadius)lines.push(!d.cost(g)?'Недостаточно ресурса':q.hold>0?'Активация '+Math.round(q.hold/encounterHold*100)+'%':'Остановитесь на 1,5 с');
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';const font=Math.max(18,Math.round(12/scale));
 const rows=[];
 for(let i=0;i<lines.length;i++){
  ctx.font=(i===0?'bold ':'')+font+'px monospace';
  let row='';for(const word of lines[i].split(' ')){const next=row?row+' '+word:word;if(row&&ctx.measureText(next).width>330){rows.push({text:row,i});row=word}else row=next}if(row)rows.push({text:row,i})
 }
 const h=font+5;let y=q.y-83-(rows.length-1)*h;
 for(const {text,i} of rows){ctx.font=(i===0?'bold ':'')+font+'px monospace';const w=ctx.measureText(text).width;
  ctx.fillStyle='#101818e8';ctx.fillRect(q.x-w/2-6,y-h/2,w+12,h);ctx.fillStyle=i===0?d.color:i===1?'#f2b99b':'#e5e2d2';ctx.fillText(text,q.x,y);y+=h
 }ctx.restore()
}
function escapeObjectState(g,id,phase){
 const m=g.mission,q=escapeSites[id];
 const routeState=typeof missionRouteVisualState==='function'?missionRouteVisualState(g,id):null;if(routeState)return routeState;
 if(q.type==='switch')return m.relays[id]?'done':'ready';
 if(q.type==='pod')return m.pods[id]?'done':'ready';
 if(id==='med')return m.med?'done':medWaveReady(m)?'ready':'locked';
 if(id==='cargo')return m.carryingCell||m.cargo?'done':'ready';
 if(id==='socket')return m.cargo?'done':m.carryingCell?'ready':'locked';
 if(id==='boss')return phase==='breach'?'ready':g.boss?'done':'locked';
 return phase==='extract'?'ready':'locked'
}
function drawEscapeProp(q,state,t){
 const active=state==='ready',done=state==='done',c=done?'#a2daa8':active?q.color:'#626c72';
 const px=(x,y,w,h,color)=>rect(x,y,w,h,color);
 ctx.save();ctx.translate(q.x,q.y);
 const z=q.type==='pod'?1.42:q.type==='exit'||q.type==='breach'?1:1.22;
 ctx.scale(z,z);
 if(active&&settings.quality!=='low')tileLight(0,-12,44,q.color,.13);
 if(q.type==='switch'){
  px(-24,10,48,8,'#071311');px(-20,-31,40,44,'#293537');px(-17,-34,34,41,'#58584a');
  px(-14,-29,28,30,'#252b2a');px(-11,-25,22,18,'#111d1d');px(-3,done?-24:-13,6,13,'#c79862');
  px(-12,-27,4,4,c);px(8,-27,4,4,c);px(-10,6,20,3,'#778478');
  px(-19,-20,3,14,'#968365');px(16,-20,3,14,'#968365');px(-16,-32,5,3,'#b3a078');px(9,-32,5,3,'#a99676');px(-21,2,4,8,'#929079');px(18,2,3,8,'#635a46');px(-9,-7,4,3,'#706c52');px(5,-7,4,3,'#706c52');
 }else if(q.type==='pod'&&typeof voyageArt!=='undefined'&&voyageArt.lid(done,state==='locked')){
  // The world-space interaction indicator below remains above the lid.
 }else if(q.type==='pod'){
  px(-25,13,50,8,'#071311');px(-20,-53,40,68,'#232e30');px(-16,-50,32,55,'#566568');
  px(-14,-46,28,44,done?'#1a2425':'#234941');
  if(!done){
   px(-11,-43,5,36,'#81a89d');px(-5,-36,10,11,'#3b4b42');px(-8,-25,16,15,'#506653');px(-4,-10,8,7,'#3b4b42');px(10,-42,2,34,'#548c75');
  }else{
   px(15,-45,15,44,'#475659');px(17,-40,9,24,'#1c3231');px(-13,-47,6,3,'#aac6bf');px(1,-29,5,3,'#6d8d85');px(-12,1,7,3,'#6d8d85')
  }
  px(-22,-45,5,39,'#737564');px(17,-45,5,39,'#737564');px(-13,6,26,4,c);px(-22,-3,3,13,'#4c5855');for(let i=0;i<5;i++){px(-25,-43+i*8,3,4,'#a99470');px(22,-43+i*8,3,4,'#574d40')}px(-18,-53,36,5,'#927b5e');px(-13,-55,26,2,'#b09a76');px(-18,10,7,3,'#a09173');px(11,10,7,3,'#85775c');px(-9,-47,5,2,'#b8beb0');
 }else if(q.type==='data'){
  px(-27,13,54,9,'#06100e');px(-20,-35,40,48,'#364345');px(-32,-42,64,28,'#576866');px(-27,-39,54,21,'#122525');
  for(let i=0;i<4;i++)px(-23,-35+i*4,done?18:32-i*5,2,c);
  px(-18,-11,36,13,'#233431');px(-14,-8,6,3,'#829687');px(-5,-8,6,3,'#829687');px(4,-8,6,3,c);px(-18,10,36,3,'#65857b');
 }else if(q.type==='cell'){
  px(-28,12,56,9,'#081210');px(-21,-14,42,26,'#413c31');px(-18,-17,36,6,'#827664');px(-15,8,30,3,'#77715b');
  if(!done)drawCellShape(0,-12,c);else{px(-12,-9,24,16,'#202b28');px(-12,-8,24,2,'#645a47')}
 }else if(q.type==='socket'){
  px(-25,13,50,8,'#081210');px(-20,-36,40,49,'#3d4440');px(-16,-40,32,39,'#576355');
  px(-14,-37,28,31,'#1b2b26');px(-12,-34,24,26,'#101d1a');px(-17,-5,34,5,c);
  if(done)drawCellShape(0,-21,c);else{px(-10,-32,3,20,'#927b54');px(8,-32,3,20,'#927b54')}
  px(-20,5,40,4,'#99917b');
 }else if(q.type==='exit'){
  px(-46,12,92,10,'#101b19');px(-42,-26,84,38,'#4f5c53');px(-36,-20,72,29,'#253831');
  for(let i=0;i<6;i++)px(-34+i*12,-18,9,25,'#374d44');
  px(-4,-20,8,28,c);px(-36,-30,72,4,c);
 }else{
  ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,q.r,0,Math.PI*2);ctx.stroke();
  px(-5,-9,10,18,c);px(-9,-5,18,10,c)
 }
 if(active){
  const u=Math.sin(t*5)*.5+.5;ctx.globalAlpha=.6+.4*u;
  px(-9,-(q.type==='pod'?61:49),18,2,c);px(-5,-(q.type==='pod'?59:47),10,2,c);px(-2,-(q.type==='pod'?57:45),4,2,c);
 }
 ctx.restore()
}
function drawCellShape(x,y,c){
 rect(x-10,y-12,20,24,'#503a2e');rect(x-8,y-11,16,22,'#ac8250');rect(x-6,y-8,12,16,'#3a463a');
 rect(x-3,y-7,6,14,c);rect(x-10,y-14,20,5,'#c2af7b');rect(x-10,y+9,20,5,'#81734f')
}
function drawMissionCarrier(g){
 if(!g.mission)return;
 if(typeof drawMissionAlternativeCarry==='function')drawMissionAlternativeCarry(g);
 for(const e of g.enemies)if(e.missionPod&&e.hp>0&&visibleRect(e.x-28,e.y-80,e.x+28,e.y+15)){const y=e.y-70;rect(e.x-5,y-2,10,4,'#0b2924');rect(e.x-4,y-4,8,2,'#96e4cc');rect(e.x-2,y+2,4,2,'#96e4cc')}
 if(g.mission.carryingCell){const x=g.p.x+24,y=g.p.y-23;ctx.save();drawCellShape(x,y,'#ecc875');ctx.restore()}
}
function drawEscapeSites(g){
 if(!g.mission)return;
 const phase=escapePhase(g);
 if(typeof drawMissionAlternatives==='function')drawMissionAlternatives(g);
 if(typeof livingShip!=='undefined')livingShip.draw(g);
 if(typeof echoVault!=='undefined')echoVault.draw(g);
 for(const id of Object.keys(escapeSites)){
  const q=escapePoint(id),{x,y,r}=q;
  if(!visibleRect(x-r,y-r-90,x+r,y+r))continue;
  const state=escapeObjectState(g,id,phase),active=state==='ready';
  if(id==='boss'&&state!=='ready'&&phase!=='charging')continue;
  drawEscapeProp(q,state,g.t);
  if(active&&id==='exit'){
   ctx.save();ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
   if(g.mission.holding===id&&g.mission.hold>0){ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,g.mission.hold/ESCAPE.extractHold));ctx.stroke()}
   ctx.restore()
  }
  if(typeof missionUI!=='undefined'){missionUI.standard(g,id,q,state);continue}
  const label=q.label+(state==='done'?' ✓':state==='locked'?' · закрыто':active&&dist(g.p,q)<155?(id==='exit'?' · удерживайте':' · подойти'):'');
  ctx.save();ctx.font='bold '+Math.max(16,Math.round(11/scale))+'px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const w=Math.ceil(ctx.measureText(label).width)+12,ty=y-(q.type==='pod'?100:78);
  rect(x-w/2,ty,w,20,'#132128');ctx.fillStyle=active?q.color:state==='done'?'#a2daa8':'#c7c5c8';ctx.fillText(label,x,ty+15);ctx.restore()
 }
 // A visible combat target mark on the finite, opened specimen wave.
 for(const e of g.enemies)if(e.missionPod&&e.hp>0&&visibleRect(e.x-28,e.y-50,e.x+28,e.y+15)){
  ctx.save();ctx.strokeStyle='#7ed6c4';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y-3,e.r+8,Math.PI*.2,Math.PI*.8);ctx.stroke();ctx.restore()
 }
}
function acidEdge(q,a){
 const seed=(q.x*.013+q.y*.021)%6.283;
 return q.r-3+3.8*Math.sin(a*5+seed)+3.2*Math.cos(a*3-seed)+1.8*Math.sin(a*9+seed);
}
function acidPoolCanvas(q){
 const pad=q.r+12,c=document.createElement('canvas');c.width=c.height=pad*2;
 const p=c.getContext('2d');
 // Layered, hand-pixel-style wet stain: organic shoreline, dark undercut,
 // coherent olive clusters and broken specular reflections instead of noise tiles.
 for(let y=-pad+2;y<pad-2;y+=3)for(let x=-pad+2;x<pad-2;x+=3){
  const a=Math.atan2(y,x),d=Math.hypot(x,y),rim=acidEdge(q,a)-d,point={x:q.x+x,y:q.y+y};
  if(rim<0||blocked(point.x,point.y,1)||!clearPath(q,point,1))continue;
  const swells=Math.sin(x*.14+y*.19)+Math.cos(x*.09-y*.24)+Math.sin(x*.22-y*.08);
  const sheen=Math.sin(y*.49+x*.11+Math.cos(x*.24)*1.4);
  let color;
  if(rim<2.2)color='#132716';
  else if(rim<5.5)color=swells>.1?'#879c41':'#485d28';
  else if(rim<8&&sheen>.56)color='#b1c960';
  else if(swells>1.45&&sheen>.5)color='#829c48';
  else if(swells>.9)color='#4d682b';
  else if(swells>-.4)color='#334d24';
  else color='#203920';
  p.fillStyle=color;p.fillRect(pad+x-1,pad+y-1,3,3);
 }
 return c;
}
function drawAcidPools(g){
 for(const q of g.acidPools??[]){
  const age=g.t-q.at,life=q.until-g.t,fade=Math.min(1,life/.65),grace=age<ACID_POOL.grace;
  ctx.save();ctx.globalAlpha=fade;
  if(settings.quality!=='low')tileLight(q.x,q.y,q.r+20,'#738c32',fade*(grace?.1:.19));
  const ground=q.canvas??=acidPoolCanvas(q),pad=q.r+12;
  ctx.globalAlpha=fade*(grace?.72:1);ctx.drawImage(ground,Math.round(q.x-pad),Math.round(q.y-pad));ctx.globalAlpha=fade;
  if(typeof drawOrdinaryMotionPool==='function'&&drawOrdinaryMotionPool(q,g,ground,pad,fade)){ctx.restore();continue}
  if(age<.32){
   const u=age/.32;
   fxSprite('flash',q.x,q.y-12,2.2+u*3.5,0,'acid',1-u);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;fxSprite('spit',q.x+Math.cos(a)*q.r*u,q.y+Math.sin(a)*q.r*u-8,1.4,a,'acid',1-u)}
  }
  if(!grace)for(let i=0;i<8;i++){
   const a=i*2.4+q.x*.03,r=10+(i*17)%32,x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r;
   if(!blocked(x,y,1)&&clearPath(q,{x,y},1)){
    const u=(age*.85+i*.37)%1;
    if(u<.72){
     const k=1+Math.floor(u*2);ctx.globalAlpha=fade*.8;
     rect(x-k,y-k,k*2+2,k*2+2,'#26391d');
     rect(x-k,y-k,k+1,1,'#b8cf6a');
     rect(x+k,y,1,2,'#6b8840');
    }else{
     ctx.globalAlpha=fade*(1-u)*2;rect(x,y-3-u*6,2,2,'#e1f5a0');
    }
   }
  }
  ctx.restore();
 }
}
function drawGround(){
 const p=game.p;
if(typeof missionUI!=='undefined')missionUI.begin(game);
drawShipFeatures(game);drawEscapeSites(game);if(typeof drawSecretLabEffects==='function')drawSecretLabEffects(game);drawMind(game);drawEncounterGround(game);drawAcidPools(game);if(typeof drawEcosystemGround==='function')drawEcosystemGround(game);if(typeof drawSpecialEnemyGround==='function')drawSpecialEnemyGround(game);if(typeof drawMindSurfaceMarks!=='function'){for(const q of game.visions)if(typeof mindMark!=='function'||!mindMark(q,game.t))drawVoidMark(q,game.t,false);if(typeof drawMindGroundFx==='function')drawMindGroundFx(game);}
for(const o of game.pickups){if(typeof drawFeedbackPickup==='function'){drawFeedbackPickup(o,game);continue}if(o.lucid){ctx.strokeStyle='#efffff';ctx.lineWidth=2;ctx.strokeRect(o.x-8,o.y-8,16,16)}rect(o.x-5,o.y-5,10,10,'#0f231c');rect(o.x-3,o.y-4,6,8,'#acdcca');rect(o.x-1,o.y-3,2,5,'#ffffff')}drawPulseRings(game);if(typeof drawEnemyMeleeGround==='function')drawEnemyMeleeGround(game);
 for(const e of game.enemies){
  if(e.secretBoss||e.archonNode)continue;if(e.elder){drawElder(e,game.t);continue}
  if(e.mini){drawBossCast(e,game.t);continue}
  if(e.jammer&&e.pulseAt&&!game.boss&&typeof drawOrganicJammerWarning==='function')drawOrganicJammerWarning(e,game);
  if(e.state==='windup'){
   if(e.kind==='leech'||e.kind==='whisperer')drawBestiaryWarning(e,game);
   else drawEnemyWarning(e,game);
  }
  if(e.kind==='shellback')drawShellGuard(e,game);
 }
}
function screenEffects(){let gr=ctx.createRadialGradient(vw*.5,vh*.5,Math.min(vw,vh)*.22,vw*.5,vh*.5,Math.max(vw,vh)*.75);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#03060c76');ctx.fillStyle=gr;ctx.fillRect(0,0,vw,vh);if(game)drawWhispers(game);if(game&&sanityPoints(game)<=30){let v=ctx.createRadialGradient(vw*.5,vh*.5,Math.min(vw,vh)*.25,vw*.5,vh*.5,Math.max(vw,vh)*.66);v.addColorStop(0,'#0000');v.addColorStop(1,'#021815bf');ctx.fillStyle=v;ctx.fillRect(0,0,vw,vh)}if(game?.flash>0&&mode==='playing'){ctx.fillStyle='rgba(185,65,35,'+game.flash*(typeof feedbackReducedMotion==='function'&&feedbackReducedMotion()?.35:1.35)+')';ctx.fillRect(0,0,vw,vh)}}

function birthday(){
 if(typeof location==='undefined'||!location.hash.startsWith('#ish-vaal='))return false;
 let name;
 try{name=decodeURIComponent(location.hash.slice(10)).trim().slice(0,32)}catch{return false}
 if(!name)return false;
 mode='menu';visibleGame(false);
 html(`<div class="birthday">
 <div class="levelInfo">БОРТОВАЯ СВЯЗЬ　/　ЛИЧНОЕ ПОСЛАНИЕ</div>
 <svg viewBox="0 0 320 154" width="100%" aria-hidden="true">
 <g stroke="#b576aa" stroke-width="6" fill="none" stroke-linecap="round">
 <path d="M129 122 Q80 147 76 99 T37 85 M193 122 Q240 147 244 99 T283 85 M120 120 Q58 160 31 119 M200 120 Q262 160 289 119"/>
 </g>
 <ellipse cx="160" cy="135" rx="83" ry="8" fill="#100a19"/>
 <rect x="97" y="70" width="126" height="65" rx="8" fill="#61325a" stroke="#c18dac" stroke-width="2"/>
 <path d="M97 92V75Q97 65 108 65H212Q223 65 223 75V101Q210 114 209 93T187 93T158 87T130 92T112 90T97 92" fill="#ffbfca"/>
 <path d="M123 101Q160 68 197 101Q160 134 123 101" fill="#ffe9cc"/>
 <circle cx="160" cy="101" r="15" fill="#bc509e"/><ellipse cx="160" cy="101" rx="4" ry="14" fill="#1d1021"/>
 ${[121,160,199].map(x=>'<g transform="translate('+x+' 0)"><path stroke="#a6e3d4" stroke-width="8" d="M0 65V40"/><path class="wick" fill="#ffca7e" d="M0 35Q-14 31 1 10Q13 31 0 35"/></g>').join('')}
 </svg>
 <h2></h2><p>Я заглянул в бездну, чтобы узнать, что тебе подарить. Бездна попросила открыть окно.</p>
 <p>Желаю здоровья побольше, верных друзей и чтобы рассудка хватало на все ваши идеи!</p>
 <b>Иш-Ваал</b><small>Древний бог и организатор праздников</small></div>`);
 panel.querySelector('h2').textContent='С днём рождения, '+name+'!';
 btn('Задуть свечи',()=>{sfx('victory');menu()},true);return true
}
addEventListener("hashchange",()=>{if(mode==="menu"&&!birthday())menu()});
if(!birthday())menu();
