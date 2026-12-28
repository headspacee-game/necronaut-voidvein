'use strict';
// Specializations live only on the current run. All timers use simulation time.
const mutationBranches=(()=>{
 const options={
  eye:[
   ['hunter','Охотник','Приоритет близких особых · урон по ним +12%','По рядовым −6%'],
   ['colony','Колония','Убийство метит до 3 соседей на 4 с · урон +16% · КД 1,5 с','Без метки −5% · метки не цепляются']
  ],
  flesh:[
   ['shell','Панцирь','После потери ≥12 HP следующий удар за 4 с слабее на 40%','Откат рывка +0,3 с · броня раз в 8 с'],
   ['regen','Регенератор','4 убийства за 6 с лечат 5 HP · откат 10 с','Каждый полученный удар +1 урона']
  ]
 };
 const all=Object.values(options).flat(),sheet='mutation-branches.png?v=023a';
 const image=typeof Image==='function'?new Image():null,combatImage=typeof Image==='function'?new Image():null;
 const combatSheet='mutation-branch-effects.png?v=023fx1';
 if(image)image.src=sheet;
 if(combatImage)combatImage.src=combatSheet;
 function eligible(g,id){return !!options[id]&&g.mutations[id]>=1&&!g.branches?.[id]}
 function summary(g){
  return all.filter(([id])=>[g.branches?.eye,g.branches?.flesh].includes(id)).map(([,name,effect,cost])=>' · '+name+': '+effect+' / '+cost).join('')
 }
 function choose(g,u,commit,back){
  html('<h2 class="branchTitle">'+u.name+' · ветвь на забег</h2>'+choiceSanityGauge(g)+
    '<div class="levelInfo">'+u.desc(g)+(u.id==='eye'?' · рассудок −20 · бонусы ветвей только против обычной волны':'')+'</div>');
  overlay.scrollTop=0;
  let closed=false;
  const once=fn=>()=>{if(!closed){closed=true;fn()}};
  for(const entry of options[u.id]){
   const [id,name,effect,cost]=entry,i=all.indexOf(entry);
   const b=btn('',once(()=>commit(id)));b.className='upgrade mutation';
   b.innerHTML='<strong><i aria-hidden="true" style="display:inline-block;width:36px;height:36px;vertical-align:middle;margin-right:8px;image-rendering:pixelated;background:url('+sheet+') '+(i%2*100)+'% '+(i>1?100:0)+'%/200% 200%"></i>'+name+'</strong><span>'+effect+'</span><small>'+cost+'</small>'
  }
  btn('Только мутация · без ветви',once(()=>commit(null)));
  btn('Назад к выбору',once(back)).className='skip'
 }
 function priority(e){return ordinarySynergyTarget(e)&&(e.special||e.jammer||e.kind==='surgeon'||e.kind==='shepherd')}
 function aim(g,first,range,list){
  if(g.branches?.eye!=='hunter'||!ordinarySynergyTarget(first)||priority(first))return first;
  const near=dist(g.p,first);if(near<45)return first;
  const target=(list||targets(g,g.p,range)).find(e=>priority(e)&&dist(g.p,e)<=Math.min(range,near+70,near*1.6));
  return target||first
 }
 function factor(g,e){
  if(!ordinarySynergyTarget(e))return 1;
  if(g.branches.eye==='hunter')return priority(e)?1.12:.94;
  return g.branches.eye==='colony'?(e.sporeUntil>g.t?1.16:.95):1
 }
 function killed(g,e){
  if(mode!=='playing'||g.p.hp<=0||!ordinarySynergyTarget(e)||e.branchSpent)return;
  e.branchSpent=true;
  const s=g.branches,t=g.t;
  if(s.eye==='colony'&&!(e.sporeUntil>t)&&!(s.seedAt>t)){
   const nearby=targets(g,e,115).filter(q=>ordinarySynergyTarget(q)&&!(q.sporeUntil>t)).slice(0,3);
   if(nearby.length){
    s.seedAt=t+1.5;
    for(const q of nearby){q.sporeUntil=t+4;q.sporeOrigin={x:e.x,y:e.y-14}}
   }
  }
  if(s.flesh==='regen'&&!(s.healAt>t)){
   s.chain=(s.chain||[]).filter(at=>t-at<=6);s.chain.push(t);
   if(s.chain.length===4){
    s.chain=[];s.healAt=t+10;
    if(g.p.hp<g.maxHp){g.p.hp=Math.min(g.maxHp,g.p.hp+5);s.healed=t}
   }
  }
 }
 function incoming(g,damage){
  const s=g.branches,t=g.t;
  if(damage<=0||mode!=='playing')return damage;
  if(s.flesh==='regen')return Math.min(g.p.hp,damage+1);
  if(s.flesh==='shell'){
   if(s.until>t){s.until=0;s.blocked=t;return Math.ceil(damage*.6)}
   if(damage>=12&&damage<g.p.hp&&!(s.ready>t)){s.ready=t+8;s.until=t+4}
  }
  return damage
 }
 function draw(g){
  const s=g.branches,t=g.t,p=g.p;
  if(!s||p.hp<=0)return;
  const combatReady=!!(combatImage?.complete&&combatImage.naturalWidth===480&&combatImage.naturalHeight===640);
  if(!combatReady&&!image?.naturalWidth)return;
  const w=(image?.naturalWidth||0)/2,h=(image?.naturalHeight||0)/2;
  const reduced=typeof feedbackReducedMotion==='function'&&feedbackReducedMotion();
  ctx.save();ctx.imageSmoothingEnabled=false;
  // Menu art remains unchanged and is only the fallback when the new
  // generated in-combat atlas is not available.
  function glyph(i,x,y,size,alpha){
   ctx.globalAlpha=alpha;
   ctx.drawImage(image,(i%2)*w,(i>>1)*h,w,h,Math.round(x-size/2),Math.round(y-size/2),size,size)
  }
  function frame(row,col,x,y,size,alpha,anchorY){
   if(alpha<=0)return;
   ctx.globalAlpha=clamp(alpha,0,1);
   const filter=ctx.filter;if(typeof filter==='string'&&(row===0||row===3))ctx.filter=row===0?'brightness(1.28) saturate(1.02)':'brightness(1.26) saturate(.88)';
   ctx.drawImage(combatImage,col*160,row*160,160,160,Math.round(x-size/2),Math.round(y-size*anchorY),size,size);
   if(typeof filter==='string')ctx.filter=filter;
  }
  function phase(row,u,x,y,size,alpha,anchorY=.5){
   const f=clamp(u,0,2),i=Math.floor(f),part=f-i;
   frame(row,i,x,y,size,alpha*(i===2?1:1-part),anchorY);
   if(i<2&&part>.015)frame(row,i+1,x,y,size,alpha*part,anchorY);
  }
  if(s.eye)for(const e of g.enemies){
   if(!ordinarySynergyTarget(e)||e.hp<=0)continue;
   const y=e.y-(e.jammer?111:e.kind==='whisperer'?84:e.special?58:48);
   if(e.sporeUntil>t){
    const left=e.sporeUntil-t;
    if(combatReady){
     // Growth clings to the flank, instead of floating above the target.
     const r=e.r||16,age=4-left,active=age<.30?age/.30:left<.35?1+(1-left/.35):1;
     const pulse=reduced?1:1+.045*Math.sin(t*7+e.x*.017+e.y*.01);
     phase(1,active,e.x+r*.44,e.y-(e.jammer?55:e.kind==='whisperer'?38:e.special?26:Math.max(14,r*.92)),(33+r*.27)*pulse,Math.min(.94,3*left),.8);
    }else glyph(1,e.x,y,18+Math.max(0,left-3.7)*25,Math.min(.94,3*left));
   }
   if(s.eye==='hunter'&&priority(e)&&dist(e,p)<=350&&canTargetEnemy(g,e)&&clearPath(p,e,2)){
    const cycle=(t+Math.abs(e.x*.013+e.y*.019))%2.8;
    const blink=reduced?1:cycle<.09?1+cycle/.09:cycle<.18?2-(cycle-.09)/.09:cycle<.27?1-(cycle-.18)/.09:cycle<.36?(cycle-.27)/.09:1;
    if(combatReady)phase(0,blink,e.x,y,44,1);else glyph(0,e.x,y,22,.95)
   }
  }
  if(s.until>t){
   const left=s.until-t,age=4-left;
   if(combatReady)phase(2,age<.28?age/.28:1,p.x,p.y-23,84,Math.min(.96,left*3));
   else glyph(2,p.x+22,p.y-21,24,Math.min(.96,left*3))
  }
  const blockedAge=t-s.blocked;
  if(blockedAge>=0&&blockedAge<.38){
   if(combatReady)phase(2,2,p.x,p.y-23,84+17*blockedAge/.38,1-blockedAge/.38);
   else glyph(2,p.x+22,p.y-21,24+blockedAge*48,1-blockedAge/.38);
  }
  const healedAge=t-s.healed;
  if(healedAge>=0&&healedAge<.85){
   if(combatReady){const f=healedAge<.12?healedAge/.12:healedAge<.38?1:1+clamp((healedAge-.38)/.47,0,1);phase(3,f,p.x,p.y-22-healedAge*5,85+10*healedAge,Math.min(.98,(.85-healedAge)/.47))}
   else glyph(3,p.x+18,p.y-24-healedAge*32,24,1-healedAge/.85);
  }
  ctx.restore()
 }
 return {eligible,summary,choose,aim,factor,killed,incoming,draw}
})();
