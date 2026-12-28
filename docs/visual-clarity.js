'use strict';
// DEV1.33 art-only accents: exact committed geometry remains in game.js.
const clarityArt=typeof Image==='function'?new Image():null;
if(clarityArt)clarityArt.src='visual-clarity.png?v=190d161dev133';
let clarityCells;
function clarityFrames(){
 if(clarityCells)return clarityCells;
 if(!clarityArt?.complete||clarityArt.naturalWidth!==512||clarityArt.naturalHeight!==128)return null;
 const c=document.createElement('canvas');c.width=512;c.height=128;const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(clarityArt,0,0);
 const data=p.getImageData(0,0,512,128).data,frames=[];
 for(let i=0;i<4;i++){let l=128,t=128,r=-1,b=-1;for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(data[(y*512+i*128+x)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}if(r<l)return null;frames.push({x:i*128+l,y:t,w:r-l+1,h:b-t+1})}return clarityCells=frames
}
function clarityStamp(i,x,y,a,extent,alpha=1,pen=ctx){
 const c=clarityFrames()?.[i];if(!c||alpha<=0)return false;const z=extent/Math.max(c.w,c.h);pen.save();pen.globalAlpha*=Math.min(1,alpha);pen.imageSmoothingEnabled=false;pen.translate(Math.round(x),Math.round(y));pen.rotate(a);if(i===1&&'filter' in pen)pen.filter='brightness(1.30) saturate(1.12)';pen.drawImage(clarityArt,c.x,c.y,c.w,c.h,-c.w*z/2,-c.h*z/2,c.w*z,c.h*z);pen.restore();return true
}
function drawClearMeleeAccent(e,m,q,g){
 if(typeof meleeStamp!=='function'||fixtures.some(o=>e.y<o.y&&Math.abs(e.x-o.x)<o.r&&e.y>o.y-o.h))return;
 const f=clamp((g.t-m.at)/q.wind,0,1),y=e.y-(e.kind==='brood'?26:e.jammer?82:e.kind==='carrier'?40:30),x=e.x-Math.cos(m.a)*9;
 // A short body-local anticipation silhouette, not an additional hit area.
 ctx.save();meleeStamp(q.row,0,x,y,m.a,e.kind==='brood'?35:29,.83+.14*f);ctx.globalCompositeOperation='screen';meleeStamp(q.row,0,x,y,m.a,e.kind==='brood'?35:29,.34+.18*f);ctx.restore()
}
function drawClearMiniBeam(q,t){
 if(typeof organicWeaponReady!=='function'||!organicWeaponReady())return false;
 const fade=clamp(1-(t-q.at)/.23,0,1),r=q.r+R;if(fade<=0)return true;
 ctx.save();if(typeof ishClipSight==='function')ishClipSight(q,r,true);ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.beginPath();ctx.rect(0,-r,q.length,r*2);ctx.clip();
 // The actual beam is instantaneous; overlapping native fragments fade in place.
 for(let d=5;d<q.length+8;d+=19){if(typeof specialEnemyArtReady==='function'&&specialEnemyArtReady()){specialEnemyStamp(3,fade>.45?1:2,d,0,0,42,fade*.92);for(const side of [-1,1])specialEnemyStamp(3,1,d,side*(r-10),side*.15,36,fade*.38)}else{organicStamp(1,{x:d,y:0},0,36,fade*.9);for(const side of [-1,1])organicStamp(1,{x:d,y:side*(r-10)},side*.15,32,fade*.46)}}
 organicStamp(2,{x:q.length-5,y:0},0,30,fade*.88);ctx.restore();return true
}
function drawClearShipHazard(e,t,pen=ctx){
 if(!clarityFrames()||pen!==ctx)return false;
 const active=t>=e.arm,r=e.r+R,progress=active?1:clamp(1-(e.arm-t)/1.45,0,1),kind=e.type==='arc'?'jammer':e.type==='cryo'?'leech':'charger',n=Math.max(12,Math.ceil(2*Math.PI*r/24));
 pen.save();pen.beginPath();pen.arc(e.x,e.y,r,0,Math.PI*2);pen.clip();
 // This environmental damage has no LOS check. Preserve the full circular footprint.
 if(typeof organicWarningTerrain==='function')organicWarningTerrain(kind,e.x-r,e.y-r,2*r,2*r,progress,true);
 for(let i=0;i<n;i++){const a=i*Math.PI*2/n,d=r-9-(i%3)*2,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
  if(e.type==='steam'||e.type==='cryo')clarityStamp(2,x,y,a,active?37:30,active?.64:.44+.24*progress,pen);
  else if(typeof organicCue==='function')organicCue('jammer',x,y,a+Math.PI/2,30,.50+.32*progress,true)
 }
 for(let i=0;i<8;i++){const a=i*2.39,d=r*(.25+(i%3)*.17),x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
  if(e.type==='steam'||e.type==='cryo')clarityStamp(2,x,y-4,a,active?42:25,active?.76:.36,pen);
  else if(typeof organicCue==='function')organicCue('jammer',x,y,a,31,active?.78:.42,true)
 }
 if(active&&e.type==='steam')for(let i=0;i<5;i++){const a=i*2.39,d=r*.27,drift=Math.sin(t*2+i)*6;clarityStamp(2,e.x+Math.cos(a)*d,e.y+Math.sin(a)*d-8+drift,a,47,.70,pen)}
 pen.restore();return true
}
function drawClearRecoveryPool(pool,g){
 if(!clarityFrames())return false;
 const x=pool.x,y=pool.y,r=46;ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
 // A safe healing station stays visually distinct from all hostile zones.
 ctx.fillStyle='#182a24';ctx.globalAlpha=.55;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;
 for(let i=0;i<12;i++){const a=i*Math.PI/6;clarityStamp(3,x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8),a+Math.PI/2,20,.62)}
 for(const [w,h] of [[30,10],[10,30]]){rect(x-w/2-2,y-h/2-2,w+4,h+4,'#10231d');rect(x-w/2,y-h/2,w,h,'#e1f4dd')}
 ctx.restore();ctx.save();ctx.font='bold 13px monospace';ctx.textAlign='center';ctx.fillStyle='#e1f4dd';ctx.fillText('Рассудок + '+Math.ceil(pool.until-g.t)+' с',x,y-53);ctx.restore();return true
}
function drawClearNodeRange(n,near){
 if(!clarityFrames())return false;
 const r=ARCHON_NODE_REACH,x=n.x,y=n.y,count=Math.ceil(2*Math.PI*r/23);ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
 for(let i=0;i<count;i++){const a=i*Math.PI*2/count,d=r-7;clarityStamp(3,x+Math.cos(a)*d,y+Math.sin(a)*d,a+Math.PI/2,34,near?1:.76)}
 ctx.restore();return true
}
