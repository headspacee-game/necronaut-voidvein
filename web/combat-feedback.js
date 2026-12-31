'use strict';
// Combat feedback is a consumer of committed simulation events. It never
// modifies pickups, HP, XP, cooldowns, invulnerability or attack geometry.
function feedbackState(g){
 return g.feedback??={flights:[],xp:null,damage:null,mutations:[],hintShown:false,collected:false,hintUntil:0};
}
let feedbackMotionQuery=null;
function feedbackReducedMotion(){
 if(!feedbackMotionQuery&&typeof matchMedia==='function')feedbackMotionQuery=matchMedia('(prefers-reduced-motion: reduce)');
 return !!feedbackMotionQuery?.matches;
}
function resetCombatFeedback(g){
 const old=g.feedback;
 g.feedback={flights:[],xp:null,damage:null,mutations:[],hintShown:!!old?.hintShown,collected:!!old?.collected,hintUntil:0};
}
function recordCrystalFeedback(g,pickup){
 const amount=pickup.value;if(!(amount>0))return false;
 const f=feedbackState(g);f.collected=true;f.hintUntil=0;
 if(f.flights.length>=8)f.flights.shift();
 f.flights.push({x:pickup.x,y:pickup.y,lucid:!!pickup.lucid,at:g.t});
 if(f.xp&&g.t-f.xp.last<=.18&&g.t-f.xp.at<=.55){f.xp.amount+=amount;f.xp.last=g.t;f.xp.until=g.t+.95}
 else f.xp={amount,at:g.t,last:g.t,until:g.t+.95};
 sfx('crystal');return true;
}
function recordHurtFeedback(g,amount,kind='hit'){
 if(!(amount>0))return false;
 const f=feedbackState(g);
 if(f.damage&&g.t-f.damage.at<.10)f.damage={amount:f.damage.amount+amount,at:g.t,kind};
 else f.damage={amount,at:g.t,kind};
 return true;
}
const FEEDBACK_MUTATION={
 flesh:{priority:3,life:1.7,sound:'mutationChoice',color:'#b2e0ad'},
 parasite:{priority:3,life:1.7,sound:'mutationChoice',color:'#c7a6dd'},
 eyeChoice:{priority:3,life:1.7,sound:'mutationChoice',color:'#b8b2ff'},
 dash:{priority:2,life:1.2,sound:'mutationDash',color:'#b3daca'},
 acceptance:{priority:4,life:2.1,sound:'mutationAcceptance',color:'#d8a1dc'},
 lash:{priority:1,life:.95,sound:'mutationLash',color:'#d9a8d7'}
};
function recordMutationFeedback(g,kind,value=0){
 const spec=FEEDBACK_MUTATION[kind];if(!spec)return false;
 const f=feedbackState(g);
 f.mutations=f.mutations.filter(e=>e.until>g.t&&e.kind!==kind);
 if(f.mutations.length>=4)f.mutations.shift();
 f.mutations.push({kind,value,at:g.t,until:g.t+spec.life});
 sfx(spec.sound);return true;
}
function tickCombatFeedback(g){
 const f=feedbackState(g);
 f.flights=f.flights.filter(q=>g.t-q.at<.29);
 if(f.xp&&g.t>=f.xp.until)f.xp=null;
 if(f.damage&&g.t-f.damage.at>=.70)f.damage=null;
 f.mutations=f.mutations.filter(e=>e.until>g.t);
 // Contextual first-run teaching: the existing physical pickup, never a fake
 // particle or reward, starts the hint. Do not interrupt a boss fight.
 if(!f.hintShown&&!f.collected&&g.t<90&&!g.boss?.hp&&!g.secretBoss&&g.pickups?.some(o=>o.value>0&&dist(g.p,o)<=240)){
  f.hintShown=true;f.hintUntil=g.t+6;
 }
}
function mutationFeedbackText(e){
 if(!e)return '';
 switch(e.kind){
 case 'eyeChoice':return 'Третий глаз: всего +'+e.value+'%';
 case 'flesh':return 'Чужая плоть · +'+e.value+' макс. HP';
 case 'parasite':return 'Паразит реактора · перезарядка';
 case 'dash':return 'Рывок −'+String(Math.round(e.value*10)/10).replace('.',',')+' с';
 case 'acceptance':return 'Принятие Бездны';
 case 'lash':return e.value>0?'Бездна · +'+e.value+' HP':'Принятие Бездны · удар';
 default:return '';
 }
}
function bestMutationFeedback(f){
 return f?.mutations?.reduce((a,b)=>!a||FEEDBACK_MUTATION[b.kind].priority>FEEDBACK_MUTATION[a.kind].priority||
   FEEDBACK_MUTATION[b.kind].priority===FEEDBACK_MUTATION[a.kind].priority&&b.at>=a.at?b:a,null);
}
function updateCombatFeedbackHud(g){
 const f=g.feedback,box=$('combatFeedback'),xp=$('crystalFeedback'),hint=$('crystalHint'),mutation=$('mutationFeedback');
 if(!box||!xp||!hint||!mutation)return;
 const gain=f?.xp&&g.t<f.xp.until?f.xp:null;
 const note=!gain&&f?.hintUntil>g.t&&!f.collected;
 const event=bestMutationFeedback(f);
 const put=(el,text)=>{if(el.textContent!==text)el.textContent=text;el.hidden=!text};
 put(xp,gain?'+'+gain.amount+' XP':'');
 put(hint,note?'Кристаллы дают опыт — подойди':'');
 put(mutation,event&&event.until>g.t?mutationFeedbackText(event):'');
 box.hidden=xp.hidden&&hint.hidden&&mutation.hidden;
 $('xpbar').setAttribute('data-feedback',gain?'gain':'');
 $('hpbar').setAttribute('data-feedback',f?.damage&&g.t-f.damage.at<.40?'hit':'');
}

// Faceted, intentionally coarse pixel art; a dark border makes the bright
// crystal legible on either machinery or contaminated metal. Two cached
// palettes distinguish a lucid crystal with a white double glint.
const CRYSTAL_PIXELS=[
 '......oo.....',
 '.....ocwo....',
 '....ocwwbo...',
 '...ocwwbbo...',
 '..oacwbbado..',
 '..oacbb ado..'.replace(/ /g,'a'),
 '.oabbbaaddo..',
 '.oabbaaaddo..',
 '.oabaaaaddo..',
 '..oaaddddo...',
 '..oaddddo....',
 '...odddo.....',
 '....ooo......',
 '.............'
];
const CRYSTAL_PALETTES={
 normal:{o:'#0b141c',d:'#15524f',a:'#238b83',b:'#69d8ba',c:'#b7f9da',w:'#fff4b7'},
 lucid:{o:'#151521',d:'#4b5571',a:'#8499cb',b:'#b4e5e9',c:'#effffc',w:'#ffffff'}
};
const crystalArtCache=new Map();
function crystalArt(lucid){
 const key=lucid?'lucid':'normal';if(crystalArtCache.has(key))return crystalArtCache.get(key);
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas'),p=c.getContext('2d');
 if(!p?.fillRect)return null;
 c.width=13;c.height=CRYSTAL_PIXELS.length;
 for(let y=0;y<CRYSTAL_PIXELS.length;y++)for(let x=0;x<CRYSTAL_PIXELS[y].length;x++){
  const color=CRYSTAL_PALETTES[key][CRYSTAL_PIXELS[y][x]];
  if(color){p.fillStyle=color;p.fillRect(x,y,1,1)}
 }
 crystalArtCache.set(key,c);return c;
}
function drawCrystalArt(x,y,lucid,size=2,alpha=1){
 const art=crystalArt(lucid);ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;
 const w=13*size,h=CRYSTAL_PIXELS.length*size;
 if(art)ctx.drawImage(art,Math.round(x-w/2),Math.round(y-h/2),w,h);
 else{const palette=CRYSTAL_PALETTES[lucid?'lucid':'normal'];for(let iy=0;iy<CRYSTAL_PIXELS.length;iy++)for(let ix=0;ix<CRYSTAL_PIXELS[iy].length;ix++){
  const col=palette[CRYSTAL_PIXELS[iy][ix]];if(col)rect(x-w/2+ix*size,y-h/2+iy*size,size,size,col)
 }}
 ctx.restore();
}
function drawFeedbackPickup(o,g){
 const reduce=feedbackReducedMotion(),seed=(o.x*.033+o.y*.019),bob=reduce?0:Math.round(Math.sin(g.t*3.1+seed)*2);
 const x=o.x,y=o.y-4+bob;
 // Steady shadow and small light pixels, not a circle resembling danger.
 ctx.save();ctx.globalAlpha=.6;rect(o.x-8,o.y+5,16,5,'#111a1b');ctx.restore();
 drawCrystalArt(x,y,!!o.lucid,2,1);
 if(o.lucid){
  // Shape, not only color, identifies the sanity-restoring variant.
  rect(x+10,y-9,3,7,'#e1f7f4');rect(x+8,y-7,7,3,'#e1f7f4');
 }
 if(!reduce&&Math.sin(g.t*2.7+seed)>.76){
  rect(x-8,y-11,2,3,'#f8ffdb');rect(x-9,y-10,4,1,'#e2f6d2')
 }
}
function drawCombatHitAccent(f,u){
 if(u<0||u>=1)return;
 const heavy=f.damage>=30||f.killed,armored=!!f.armored,reduce=feedbackReducedMotion();
 const alpha=(1-u)*.94,angle=f.angle||0,dx=Math.cos(angle),dy=Math.sin(angle);
 const color=armored?'#a7c4c6':f.color||'#cce8d9',spread=reduce?6:5+u*(heavy?25:17);
 ctx.save();ctx.globalAlpha=alpha;
 if(u<.56){
  // A single short mineral/steel fracture at the actual contact point.
  const k=heavy?8:6;
  rect(f.x-k/2-2,f.y-k/2, k+4,k,'#172021');rect(f.x-k/2,f.y-k/2+1,k,k-2,color);
  if(u<.30){rect(f.x-2,f.y-2,4,4,armored?'#e2e8de':'#fff1c8');rect(f.x-1,f.y-4,2,2,color)}
 }
 for(const s of [-1,1]){
  const x=f.x+dx*spread-dy*s*(5+u*7),y=f.y+dy*spread+dx*s*(5+u*7);
  rect(x-3,y-2,6,5,'#152021');rect(x-2,y-2,3,3,color);rect(x+1,y-1,2,2,heavy?'#eee0a1':color);
 }
 if(heavy&&!reduce&&u<.65){
  const x=f.x+dx*(spread+7),y=f.y+dy*(spread+7);rect(x-2,y-2,4,3,color)
 }
 ctx.restore();
}
function feedbackPlayerLabel(x,y,text,color,alpha){
 // Keep the text readable at both desktop zoom and the narrow mobile camera.
 const view=typeof scale==='number'?scale:1;
 const font=Math.round(Math.max(15,Math.min(32,12/Math.max(.35,view))));
 ctx.save();ctx.globalAlpha*=alpha;ctx.font='bold '+font+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#111518';ctx.fillText(text,x+1,y+1);ctx.fillText(text,x-1,y);ctx.fillText(text,x,y-1);
 ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore();
}
function drawSynergyFeedback(g){
 if(typeof drawDeepStatuses==='function')drawDeepStatuses(g);
 if(!g.synergyFx?.length)return;
 const palette={conductor:['organic',0,2,'#9de9ed'],thermal:['mechanical',3,2,'#ffc397'],rupture:['blades',0,3,'#e1c7f5'],spore:[null,0,0,'#c7c28c'],cinder:[null,0,0,'#e7b78b'],echo:[null,0,0,'#c5c6e1']};
 for(const q of g.synergyFx){
  const u=(g.t-q.at)/.65,spec=palette[q.key];if(!spec||u<0||u>=1)continue;
  const [id,row,col,color]=spec,alpha=Math.min(1,(1-u)*2);
  if(typeof drawDeepSynergy==='function')drawDeepSynergy(q,u);
  if(id&&u<.55&&typeof weaponCinemaStamp==='function')weaponCinemaStamp(id,row,u<.28?col:3,q.x,q.y-15,q.a+(q.key==='rupture'?.55:0),q.key==='rupture'?52:43,Math.max(0,1-u/.55)*.88);
  if(q.label)feedbackPlayerLabel(q.x,q.y-44-(feedbackReducedMotion()?0:u*8),WEAPON_SYNERGIES[q.key].label+(q.chain>=3?' ×'+q.chain:''),color,alpha);
 }
}
function drawCombatFeedbackAir(g){
 if(g.branches)mutationBranches.draw(g);
 drawSynergyFeedback(g);
 const f=g.feedback;if(!f)return;
 const p=g.p,reduce=feedbackReducedMotion();
 for(const q of f.flights){
  const u=Math.max(0,Math.min(1,(g.t-q.at)/.29)),ease=1-(1-u)*(1-u),a=1-u;
  if(u>=1)continue;
  const x=reduce?p.x:q.x+(p.x-q.x)*ease;
  const y=reduce?p.y-19:q.y+(p.y-21-q.y)*ease-7*Math.sin(Math.PI*u);
  if(!reduce){
   ctx.save();ctx.globalAlpha=a*.72;
   rect(x-2,y+5,3,3,'#9bdbb3');rect(x+3,y+1,2,2,'#efffd1');ctx.restore()
  }
  drawCrystalArt(x,y,q.lucid,reduce?1.1:1.55-.65*u,a);
 }
 if(f.damage){
  const q=f.damage,u=(g.t-q.at)/.70;
  if(u>=0&&u<1){
   const color=q.kind==='decay'?'#d8b3e1':'#ffb096',glow=1-u;
   if(!reduce&&u<.42){
    ctx.save();ctx.globalAlpha=glow*.84;
    for(let i=0;i<5;i++){
     const a=i*2.4+q.at*13,d=12+u*40,x=p.x+Math.cos(a)*d,y=p.y-22+Math.sin(a)*d;
     rect(x-3,y-2,7,5,'#2c1723');rect(x-2,y-2,3,3,q.kind==='decay'?'#9d79a5':'#c96a4b');rect(x+1,y-1,2,2,color)
    }
    ctx.restore()
   }
   feedbackPlayerLabel(p.x,p.y-48-(reduce?0:u*10),'−'+q.amount+' HP',color,Math.min(1,glow*2.5));
  }
 }
 const event=bestMutationFeedback(f);
 if(event&&g.t-event.at<.58){
  if(typeof weaponCinemaMutation==='function'&&weaponCinemaMutation(event,p,g))return;
  const u=(g.t-event.at)/.58,alpha=(1-u)*.94,spec=FEEDBACK_MUTATION[event.kind];
  ctx.save();ctx.globalAlpha=alpha;
  for(let i=0;i<(reduce?3:6);i++){
   const a=i*Math.PI/3+event.at*2,d=(reduce?12:10+u*17),x=p.x+Math.cos(a)*d,y=p.y-20+Math.sin(a)*d*.65;
   rect(x-2,y-2,5,5,'#2d2334');rect(x-1,y-2,3,3,spec.color);rect(x,y-1,1,2,'#e4f2dc')
  }
  ctx.restore()
 }
}
