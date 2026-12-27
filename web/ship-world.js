'use strict';
// A single coordinate frame for combat, navigation and decoration. The old
// rooms keep their authored local coordinates; only their placements differ.
function createShipWorld(decks,labUnlocked=false) {
 const origins=[{x:0,y:0},{x:-2256,y:0},{x:0,y:-1656},{x:2256,y:0}];
 const point=(id,q)=>({...q,x:q.x+origins[id].x,y:q.y+origins[id].y});
 const rooms=decks.map((d,id)=>({id,...origins[id],outline:d.outline.map(([x,y])=>[x+origins[id].x,y+origins[id].y])}));
 // The outer routes share a mirrored floor plan: broad turn, then two
 // maneuvering bays on each leg. Coordinates stay inside the old world bounds.
 const bypass=(name,from,ex,end,bottom)=>{
  const ey=-1092,sign=from===1?1:-1,length=Math.abs(end-ex),height=bottom-ey;
  const local=[[-135,height],[-135,1230],[-204,1230],[-204,1008],[-135,1008],[-135,780],[-204,780],[-204,456],[-135,456],[-135,210],[-210,210],[-210,-210],[210,-210],[210,-135],[456,-135],[456,-204],[780,-204],[780,-135],[1008,-135],[1008,-204],[1176,-204],[1176,-135],[length,-135],[length,135],[1176,135],[1176,204],[1008,204],[1008,135],[780,135],[780,204],[456,204],[456,135],[210,135],[210,210],[135,210],[135,456],[204,456],[204,780],[135,780],[135,1008],[204,1008],[204,1230],[135,1230],[135,height]];
  const bays=[[0,0,420,420],[0,618,408,324],[0,1119,408,222],[618,0,324,408],[1092,0,168,408]].map(([u,v,w,h])=>({x:ex+sign*u,y:ey+v,w,h}));
  return {name,from,to:2,elbow:[ex,ey],mouth:sign===1?'right':'left',split:ex+sign*210,bays,outline:local.map(([u,v])=>[ex+sign*u,ey+v])};
 };
 const halls=[
  {name:'Галерея медблока',to:1,bays:[{x:-405,y:480,w:522,h:480}],outline:[[-960,360],[-666,360],[-666,240],[-144,240],[-144,360],[180,360],[180,600],[-144,600],[-144,720],[-666,720],[-666,600],[-960,600]]},
  {name:'Грузовая магистраль',to:3,bays:[{x:1905,y:480,w:570,h:480}],outline:[[1356,360],[1620,360],[1620,240],[2190,240],[2190,360],[2424,360],[2424,600],[2190,600],[2190,720],[1620,720],[1620,600],[1356,600]]},
  {name:'Реакторная галерея',to:2,bays:[{x:768,y:-366,w:540,h:516}],outline:[[582,-798],[954,-798],[954,-624],[1038,-624],[1038,-108],[954,-108],[954,174],[582,174],[582,-108],[498,-108],[498,-624],[582,-624]]},
  bypass('Медицинский переход',1,-1050,336,300),
  bypass('Технический обход',3,2520,1200,336)
 ];
 const boundaries={left:-2256,top:-1656,right:3792,bottom:labUnlocked?1800:960};
 // An optional south-west branch, separate from the five original routes.
 // The southern evacuation airlock at x=768 remains entirely independent.
 const lab={door:{x:450,y:936,left:330,right:570,top:924,bottom:948},
  entrance:{x:450,y:810},center:{x:450,y:1425},fightDoor:{x:450,y:1080,left:330,right:570,top:1068,bottom:1092},locked:false,
  hall:{outline:[[330,807],[570,807],[570,1125],[330,1125]]},
  room:{outline:[[66,1080],[834,1080],[834,1740],[66,1740]]}};
 const fixtures=decks.flatMap((d,id)=>d.fixtures.map(q=>point(id,q)));
 const bounds=poly=>({left:Math.min(...poly.map(q=>q[0])),right:Math.max(...poly.map(q=>q[0])),top:Math.min(...poly.map(q=>q[1])),bottom:Math.max(...poly.map(q=>q[1]))});
 for(const h of [...halls,lab.hall,lab.room])h.bounds=bounds(h.outline);
 const contains=(poly,x,y)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside}return inside};
 lab.contains=(x,y)=>contains(lab.room.outline,x,y);
 lab.area=(x,y)=>y>=lab.door.y&&(lab.contains(x,y)||contains(lab.hall.outline,x,y));
 // The safe laboratory includes the access hall below the original bulkhead.
 // Circle/rectangle intersection also covers hazard footprints and mob radii.
 const touches=(x,y,r,b)=>Math.hypot(x-Math.max(b.left,Math.min(b.right,x)),y-Math.max(b.top,Math.min(b.bottom,y)))<=r;
 const safeHall={...lab.hall.bounds,top:lab.door.top};
 lab.overlaps=(x,y,r=0)=>!!labUnlocked&&(touches(x,y,r,safeHall)||touches(x,y,r,lab.room.bounds));
 lab.doorBlocked=(x,y,r)=>lab.locked&&(touches(x,y,r,lab.door)||touches(x,y,r,lab.fightDoor));
 lab.doorCross=(x,y,X,Y,r)=>lab.locked&&[lab.door,lab.fightDoor].some(b=>{
  if(touches(x,y,r,b))return false;
  const cx=Math.max(Math.min(x,X),Math.min(Math.max(x,X),(b.left+b.right)/2)),cy=Math.max(Math.min(y,Y),Math.min(Math.max(y,Y),(b.top+b.bottom)/2));
  return touches(cx,cy,r,b);
 });
 const zone=(x,y)=>{for(const r of rooms)if(contains(r.outline,x,y))return r.id;const h=halls.find(h=>contains(h.outline,x,y));if(!h)return 0;if(h.from)return (h.from===1?x>h.split:x<h.split)?h.to:h.from;return (h.to===1?x< -375:h.to===3?x>1896:y< -310)?h.to:0};
 // Three world units per sample. Union the polygons first so an overlap is
 // really an opening, not two radii that independently collide at the seam.
 const unit=3,cols=Math.ceil((boundaries.right-boundaries.left)/unit),rows=Math.ceil((boundaries.bottom-boundaries.top)/unit),mask=new Uint8Array(cols*rows);
 const gx=x=>(x-boundaries.left)/unit,gy=y=>(y-boundaries.top)/unit;
 function fill(poly) {
  const b=bounds(poly);
  for(let iy=Math.max(1,Math.floor(gy(b.top)));iy<Math.min(rows-1,Math.ceil(gy(b.bottom)));iy++){
   const y=boundaries.top+(iy+.5)*unit,cuts=[];
   for(let i=0;i<poly.length;i++){const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length];if((b>y)!==(d>y))cuts.push(a+(c-a)*(y-b)/(d-b))}
   cuts.sort((a,b)=>a-b);
   for(let i=0;i<cuts.length;i+=2)mask.fill(255,iy*cols+Math.ceil(gx(cuts[i])-.5),iy*cols+Math.ceil(gx(cuts[i+1])-.5))
  }
 }
 for(const p of [...rooms,...halls])fill(p.outline);
 if(labUnlocked){fill(lab.hall.outline);fill(lab.room.outline)}
 else fill([[330,807],[570,807],[570,924],[330,924]]);
 for(const q of fixtures){for(let y=Math.floor(gy(q.y-q.r));y<=Math.ceil(gy(q.y+q.r));y++){
  const dy=boundaries.top+(y+.5)*unit-q.y;if(Math.abs(dy)>q.r)continue;
  const span=Math.sqrt(q.r*q.r-dy*dy);
  mask.fill(0,y*cols+Math.floor(gx(q.x-span)),y*cols+Math.ceil(gx(q.x+span)));
 }}
 for(let i=cols;i<mask.length-cols;i++)if(mask[i])mask[i]=Math.min(mask[i],mask[i-1]+3,mask[i-cols]+3,mask[i-cols-1]+4,mask[i-cols+1]+4);
 for(let i=mask.length-cols-1;i>=cols;i--)if(mask[i])mask[i]=Math.min(mask[i],mask[i+1]+3,mask[i+cols]+3,mask[i+cols-1]+4,mask[i+cols+1]+4);
 const blocked=(x,y,r)=>{const col=Math.floor(gx(x)),row=Math.floor(gy(y));return col<0||row<0||col>=cols||row>=rows||mask[row*cols+col]<r*3/unit+2||lab.doorBlocked(x,y,r)};
 return {origins,rooms,halls,fixtures,bounds:boundaries,point,zone,blocked,lab,labUnlocked:!!labUnlocked};
}
