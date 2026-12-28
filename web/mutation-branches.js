'use strict';
// Specializations live only on the current run. All timers use simulation time.
const mutationBranches=(()=>{
 const options={
  eye:[
   ['hunter','Охотник','Прицел на особых и Глушителя · урон по ним +12%','По рядовым −6%'],
   ['colony','Колония','Убийство метит до 3 соседей на 4 с · урон +16% · КД 1,5 с','Без метки −5% · метки не цепляются']
  ],
  flesh:[
   ['shell','Панцирь','После потери ≥12 HP следующий удар за 4 с слабее на 40%','Откат рывка +0,3 с · броня раз в 8 с'],
   ['regen','Регенератор','4 убийства за 6 с лечат 5 HP · откат 10 с','Каждый полученный удар +1 урона']
  ]
 };
 const all=Object.values(options).flat(),sheet='mutation-branches.png?v=023a';
 const image=typeof Image==='function'?new Image():null;
 if(image)image.src=sheet;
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
 function priority(e){return ordinarySynergyTarget(e)&&(e.special||e.jammer)}
 function aim(g,first,range,list){
  if(g.branches?.eye!=='hunter'||!ordinarySynergyTarget(first)||priority(first))return first;
  const target=(list||targets(g,g.p,range)).find(priority);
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
  if(!s||!image?.naturalWidth||p.hp<=0)return;
  const w=image.naturalWidth/2,h=image.naturalHeight/2;
  ctx.save();ctx.imageSmoothingEnabled=false;
  function glyph(i,x,y,size,alpha){
   ctx.globalAlpha=alpha;
   ctx.drawImage(image,(i%2)*w,(i>>1)*h,w,h,Math.round(x-size/2),Math.round(y-size/2),size,size)
  }
  if(s.eye)for(const e of g.enemies){
   if(!ordinarySynergyTarget(e)||e.hp<=0)continue;
   const y=e.y-(e.jammer?111:e.kind==='whisperer'?84:e.special?58:48);
   if(e.sporeUntil>t){
    const u=Math.min(1,(t+4-e.sporeUntil)/.32),o=e.sporeOrigin;
    if(u<1&&o&&!feedbackReducedMotion()){
     const x=o.x+(e.x-o.x)*u,py=o.y+(y-o.y)*u-28*Math.sin(Math.PI*u);
     glyph(1,x,py,12+8*u,.85);
     ctx.fillStyle='#ff9ecb';
     for(let i=1;i<=3;i++)rect(x+(o.x-e.x)*i*.04,py+i*3,4-i,4-i,'#d487ed')
    }else glyph(1,e.x,y,18,Math.min(.94,3*(e.sporeUntil-t)))
   }
   if(s.eye==='hunter'&&priority(e)&&dist(e,p)<=350&&canTargetEnemy(g,e)&&clearPath(p,e,2))glyph(0,e.x,y,22,.95)
  }
  if(s.until>t)glyph(2,p.x+22,p.y-21,24,Math.min(.96,(s.until-t)*3));
  if(t-s.blocked<.38){
   const u=(t-s.blocked)/.38;
   glyph(2,p.x+22,p.y-21,24+(feedbackReducedMotion()?0:u*48),1-u);
   if(!feedbackReducedMotion())for(let i=0;i<6;i++){
    const a=i*Math.PI/3,r=12+u*26;
    rect(p.x+22+Math.cos(a)*r,p.y-21+Math.sin(a)*r,4,3,'#87d9ef')
   }
  }
  if(t-s.healed<.85)glyph(3,p.x+18,p.y-24-(feedbackReducedMotion()?0:(t-s.healed)*32),24,1-(t-s.healed)/.85);
  ctx.restore()
 }
 return {eligible,summary,choose,aim,factor,killed,incoming,draw}
})();
