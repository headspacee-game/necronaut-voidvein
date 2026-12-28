
'use strict';
// Transparent generated attack phases, never used by the damage simulation.
const enemyMeleeArt=typeof Image==='function'?new Image():null;
if(enemyMeleeArt)enemyMeleeArt.src='enemy-melee-vfx.png?v=190d166hostile';
let enemyMeleeCrops;
function enemyMeleeFrames(){
 if(enemyMeleeCrops)return enemyMeleeCrops;
 if(!enemyMeleeArt?.complete||enemyMeleeArt.naturalWidth!==384||enemyMeleeArt.naturalHeight!==640)return null;
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=640;
 const pen=canvas.getContext('2d',{willReadFrequently:true});pen.drawImage(enemyMeleeArt,0,0);
 const data=pen.getImageData(0,0,384,640).data,frames=[];
 for(let i=0;i<15;i++){
  const ox=(i%3)*128,oy=Math.floor(i/3)*128;let l=128,t=128,r=-1,b=-1;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(data[((oy+y)*384+ox+x)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  if(r<l)return null;frames.push({x:ox+l,y:oy+t,w:r-l+1,h:b-t+1})
 }
 return enemyMeleeCrops=frames;
}
function meleeStamp(row,phase,x,y,a,extent,alpha){
 const f=enemyMeleeFrames()?.[row*3+phase];if(!f||alpha<=0)return false;const k=extent/116;
 ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
 // Draw the complete centered cell so phases share the same anchor and scale.
 ctx.drawImage(enemyMeleeArt,phase*128+6,row*128+6,116,116,-58*k,-58*k,116*k,116*k);ctx.restore();return true
}
function meleeShape(e,m,q){
 ctx.beginPath();
 if(q.pounce){
  const r=e.r+R,dx=Math.cos(m.a),dy=Math.sin(m.a),nx=-dy,ny=dx,x=m.x+dx*m.path,y=m.y+dy*m.path;
  ctx.moveTo(m.x+nx*r,m.y+ny*r);ctx.lineTo(x+nx*r,y+ny*r);ctx.arc(x,y,r,m.a+Math.PI/2,m.a-Math.PI/2,true);ctx.lineTo(m.x-nx*r,m.y-ny*r);ctx.closePath()
 }else if(q.half>=Math.PI)ctx.arc(m.x,m.y,q.range,0,Math.PI*2);
 else{ctx.moveTo(m.x,m.y);ctx.arc(m.x,m.y,q.range,m.a-q.half,m.a+q.half);ctx.closePath()}
}
function drawEnemyMeleeGround(g){drawEnemyMeleeLayer(g,false)}
function drawEnemyMeleeAir(g){drawEnemyMeleeLayer(g,true)}
function drawEnemyMeleeLayer(g,air){
 for(const e of g.enemies){
  const m=e.melee,q=meleeProfile(e);if(!q||!m||e.hp<=0)continue;
  if(typeof drawOrdinaryMotionMelee==='function'&&drawOrdinaryMotionMelee(e,m,q,g,air))continue;
  const wind=m.phase==='windup',strike=m.phase==='strike',age=g.t-(m.contactAt??m.strikeAt);
  if(air&&wind){if(typeof drawClearMeleeAccent==='function')drawClearMeleeAccent(e,m,q,g);continue}
  if(air===wind||(!wind&&!strike&&age>.40))continue;
  const f=wind?clamp((g.t-m.at)/q.wind,0,1):1,alpha=wind?.45+f*.42:strike?1:Math.max(0,1-age/.40)*.58;
  if(wind&&typeof drawOrganicMeleeWarning==='function'&&drawOrganicMeleeWarning(e,m,q,f))continue;
  const reach=q.pounce?m.path+e.r+R:q.range,color=q.row===4?'#d18df0':q.row===3?'#a6ca82':'#efa96b';
  ctx.save();
  meleeShape(e,m,q);ctx.clip();if(typeof ishClipSight==='function')ishClipSight(m,reach+2);
  // A low-contrast filled footprint makes the actual center-hit boundary
  // legible. Generated fragments are painted only inside that same footprint.
  meleeShape(e,m,q);ctx.fillStyle=wind?'#361e1b5b':'#573e2c32';ctx.fill();
  if(wind){ctx.globalAlpha=.6+.35*f;ctx.strokeStyle='#151611';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();ctx.globalAlpha=1}
  const phase=wind?0:strike?1:2;
  if(q.half===Math.PI){
   const count=6,rad=q.range*.69;
   for(let i=0;i<count;i++){const a=i/count*Math.PI*2,pt={x:m.x+Math.cos(a)*rad,y:m.y+Math.sin(a)*rad};
    if(clearPath(m,pt,2))meleeStamp(q.row,phase,pt.x,pt.y,a,Math.min(43,q.range*.84),alpha*.85)}
  }else if(q.pounce){
   const count=Math.max(1,Math.ceil(m.path/18));
   for(let i=0;i<=count;i++){const d=wind?m.path*i/count:Math.max(0,m.travel-10-i*14),pt={x:m.x+Math.cos(m.a)*d,y:m.y+Math.sin(m.a)*d};if(clearPath(m,pt,2))meleeStamp(q.row,phase,pt.x,pt.y,m.a,36,alpha*(wind?.62:1))}
  }else{
   const d=q.range*.60,pt={x:m.x+Math.cos(m.a)*d,y:m.y+Math.sin(m.a)*d};
   if(clearPath(m,pt,2))meleeStamp(q.row,phase,pt.x,pt.y,m.a,Math.min(60,q.range*1.14),alpha)
  }
  ctx.restore()
 }
}
