'use strict';

const fieldGuide={
 enemies:[
  {id:'grunt',name:'Заражённый',sprite:'fast0',detail:'Преследует в ближнем бою и замахивается перед размашистым ударом.',advice:'Двигайтесь по дуге и не давайте группе окружить вас.'},
  {id:'fast',name:'Бегун',sprite:'run10',detail:'Мелкий заражённый: быстро сближается, затем совершает короткий прыжок вперёд.',advice:'Оставляйте место для рывка и используйте отталкивание.'},
  {id:'charger',name:'Таранщик',sprite:'run20',detail:'Пригибается, отмечает линию атаки и бросается по ней.',advice:'Сместитесь поперёк намеченной линии до начала рывка.'},
  {id:'spitter',name:'Плюющийся',sprite:'spit0',detail:'Держит дистанцию и выпускает кислоту. Позже стреляет веером из трёх сгустков.',advice:'Уходите вбок после предупреждения. После гибели взрывается и оставляет опасную кислоту на 4,5 секунды.'},
  {id:'leech',name:'Паразит',sprite:'beast00',detail:'Заряжает бирюзовый круг. Удар вблизи отнимает здоровье и рассудок.',advice:'Выйдите из круга или пересеките его рывком.'},
  {id:'shellback',name:'Панцирник',sprite:'beast10',detail:'Лобовая броня гасит тяжёлые удары. После тарана ненадолго открывает спину.',advice:'Пропустите таран и атакуйте сбоку или со спины.'},
  {id:'whisperer',name:'Шепчущий',sprite:'beast20',detail:'Ставит настоящую фиолетовую метку среди тусклых копий. Попадание бьёт по здоровью и рассудку.',advice:'Следите за сплошным кругом и выходите из него.'},
  {id:'carrier',name:'Носитель',sprite:'beast30',detail:'Идёт короткими рывками и наносит тяжёлый удар по площади. После гибели могут вылупиться паразиты.',advice:'Не стойте на месте гибели, если рядом много врагов.'},
  {id:'brood',name:'Выводок',sprite:'beast01',detail:'Мелкие быстрые паразиты, которых выпускает Носитель. Перед укусом ненадолго останавливаются.',advice:'Группируйте их для удара по площади или отбрасывания.'},
  {id:'jammer',name:'Глушитель',sprite:'jammer',frame:4,detail:'Фиолетовое кольцо предупреждает об импульсе. Попадание наносит урон и замедляет на 35%. Вблизи может разрядить корпус.',advice:'Выйдите из кольца, укройтесь за стеной или сорвите заряд оглушением.'},
  {id:'surgeon',name:'Хирург',sprite:'ecosystemEnemies',frame:4,detail:'Собирает свежие останки заражённых. После операции возвращает одного усиленного врага; за него нет повторной награды.',advice:'Прервите операцию попаданием или уничтожьте Хирурга до завершения.'},
  {id:'shepherd',name:'Пастырь',sprite:'ecosystemEnemies',frame:12,detail:'Связывает до двух обычных заражённых живыми кабелями и принимает 30% нанесённого им урона.',advice:'Уничтожьте источник или разорвите связь стеной и дистанцией.'},
  {id:'warden',name:'Страж',sprite:'mini00',detail:'Мини-босс с ударом по кругу и лучом. После победы открывает бонусные станции Медблока и Грузового отсека.',advice:'Запомните границы круга и луча. После атаки используйте окно уязвимости.'},
  {id:'choir',name:'Хор',sprite:'mini10',detail:'Мини-босс с метками под игроком и веером снарядов. После победы открывает бонусную станцию Реактора.',advice:'Меняйте направление перед срабатыванием меток и проходите между снарядами.'},
  {id:'elder',name:'Иш-Ваал',sprite:'run32',detail:'Финальный босс обычного забега. Сменяет три фазы и открывает уязвимое ядро после атак.',advice:'Сохраняйте рывок для связок, используйте паузы и не соприкасайтесь с телом босса.'},
  {id:'phantom',name:'Фантом',detail:'Появляется при рассудке 50 и ниже, проходит сквозь переборки и наносит урон при контакте.',advice:'Уклонитесь или развейте его рывком.'},
  {id:'hunter',name:'Охотник',detail:'Появляется при нулевом рассудке и преследует сквозь стены.',advice:'Восстановите хотя бы немного рассудка, чтобы он исчез.'},
 ],
 events:[
  {id:'distress',detail:'Потратьте 12 рассудка и уничтожьте 5, 7 или 8 врагов за 20 секунд. Цель зависит от времени забега.',advice:'За выполнение получите 35 XP и до 10 HP.'},
  {id:'altar',detail:'Отдайте 25 рассудка за +10% к базовому урону до конца забега.',advice:'Сверьте остаток рассудка перед активацией: цена может сменить активный билд.'},
  {id:'cache',detail:'Заплатите 12 HP за случайную награду: до 20 HP, до 20 рассудка или 30 XP.',advice:'Контейнер доступен при запасе здоровья выше 12 HP.'},
  {id:'reactor',detail:'Отдайте 12 рассудка. На 15 секунд интервал атак сокращается на 15%, а фоновая потеря рассудка растёт на 50%.',advice:'Активируйте, когда короткое окно частых атак поможет против группы или босса.'},
 ],
 hazards:[
  {id:'rift',name:'Разлом',detail:'Бирюзовая трещина выжигает рассудок и периодически ранит внутри круга.',advice:'Уходите из круга, пока трещина заряжается.'},
  {id:'gravity',name:'Притяжение',detail:'Янтарный вихрь тянет к центру. Внутри зоны замедляет и наносит урон.',advice:'Двигайтесь наружу, при необходимости рывком.'},
  {id:'voidMark',name:'Метка Бездны',detail:'При рассудке 30 и ниже под героем могут появляться светящиеся трещины с отложенным ударом.',advice:'Покиньте отмеченное место до вспышки.'},
  {id:'cryo',name:'Утечка хладагента',detail:'Аварийная зона Медблока. После предупреждения замедляет и ранит внутри круга.',advice:'Обходите зону, пока она не рассеется.'},
  {id:'steam',name:'Выброс пара',detail:'Опасная область в Грузовом отсеке. Урон начинается после предупреждения.',advice:'Смените маршрут, когда видите заряжающийся круг.'},
  {id:'arc',name:'Перегрузка',detail:'Электрический выброс в Реакторе. Выбор режима питания отключает новые перегрузки в отсеке.',advice:'Не стойте в кольце во время разряда.'},
 ],
};

const guideSections={
 enemies:'Враги',
 events:'События',
 hazards:'Аномалии и угрозы',
};

function openFieldGuide(section='enemies',focusSection=false){
 mode='fieldGuide';
 clearInput();
 visibleGame(false);
 html('<h2>Бестиарий</h2>');
 const nav=document.createElement('nav');
 nav.className='guideNav';
 nav.setAttribute('aria-label','Разделы бестиария');
 nav.append(btn('Назад',menu));
 for(const [id,label] of Object.entries(guideSections)){
  const button=btn(label,()=>openFieldGuide(id,true),id===section);
  button.setAttribute('aria-pressed',String(id===section));
  nav.append(button);
 }
 panel.append(nav);
 if(section==='events'){
  const note=document.createElement('p');
  note.className='statNote';
  note.textContent='Встаньте в круг на 1,5 секунды. Событие действует ограниченное время, бой продолжается.';
  panel.append(note);
 }
 const grid=document.createElement('div');
 grid.className='guideGrid';
 for(const entry of fieldGuide[section])grid.append(fieldGuideCard(entry,section));
 panel.append(grid);
 overlay.scrollTop=0;
 if(focusSection)nav.querySelector('[aria-pressed="true"]')?.focus();
}

function fieldGuideCard(entry,section){
 const name=entry.name??encounterDefs[entry.id].name;
 const card=document.createElement('article');
 card.className='guideCard';
 const art=document.createElement('canvas');
 art.className='guidePortrait';
 art.width=192;
 art.height=144;
 art.setAttribute('role','img');
 art.setAttribute('aria-label',name);
 if(['phantom','hunter','rift','gravity','voidMark'].includes(entry.id)){art.dataset.mindPortrait=entry.id;paintMindPortrait(art)}else if(entry.sprite){
  art.dataset.sprite=entry.sprite;
  art.dataset.frame=entry.frame??'';
  paintGuideSprite(art);
 }else{
  const pen=art.getContext('2d');
  if(pen){
   pen.translate(96,72);
   if(section==='events')drawEncounterProp(pen,entry.id,.65);
   else if(section==='hazards')paintGuideHazard(pen,entry.id);
   else{
    pen.scale(2,2);
    drawMindGhost(pen,0,0,.18,entry.id==='hunter');
   }
  }
 }
 const title=document.createElement('h3');
 title.textContent=name;
 const detail=document.createElement('p');
 detail.textContent=entry.detail;
 const advice=document.createElement('p');
 advice.className='guideAdvice';
 advice.textContent=entry.advice;
 card.append(art,title,detail,advice);
 return card;
}

function refreshGuideSprites(){
 if(mode==='fieldGuide'){
  for(const portrait of panel.querySelectorAll('[data-sprite]'))paintGuideSprite(portrait);
  for(const portrait of panel.querySelectorAll('[data-mind-portrait]'))paintMindPortrait(portrait);
 }
}

function paintGuideSprite(portrait){
 const textures=runtime?.textures;
 const key=portrait.dataset.sprite;
 if(!textures?.exists(key))return;
 const frame=textures.getFrame(key,portrait.dataset.frame===''?undefined:Number(portrait.dataset.frame));
 const pen=portrait.getContext('2d');
 if(!frame||!pen)return;
 const {image}=frame.source;
 const ratio=Math.min(128/frame.cutWidth,128/frame.cutHeight);
 const w=Math.round(frame.cutWidth*ratio),h=Math.round(frame.cutHeight*ratio);
 pen.clearRect(0,0,portrait.width,portrait.height);
 pen.imageSmoothingEnabled=false;
 pen.drawImage(image,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,(portrait.width-w)/2,(portrait.height-h)/2,w,h);
}

function paintMindPortrait(art){const pen=art.getContext('2d'),id=art.dataset.mindPortrait;if(!pen)return;pen.save();pen.clearRect(0,0,art.width,art.height);pen.translate(96,72);if(id==='phantom'||id==='hunter'){const scale=id==='hunter'?1.30:1.6;pen.scale(scale,scale);drawMindGhost(pen,0,0,.18,id==='hunter')}else paintGuideHazard(pen,id);pen.restore()}
function paintGuideHazard(pen,id){
 const t=2.4;
 if(id==='voidMark'){
  pen.scale(.82,.82);
  const q={x:0,y:0,r:72,left:.2};if(typeof mindMark!=='function'||!mindMark(q,t,pen))drawVoidMark(q,t,false,pen);
  return;
 }
 pen.scale(.57,.57);
 const zone={x:0,y:0,r:id==='steam'?88:100,type:id,arm:1.15,until:8};
 if(id==='rift'||id==='gravity')pixelAnomaly(zone,t,pen);
 else drawShipHazard(zone,t,pen);
}
