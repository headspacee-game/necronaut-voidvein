'use strict';
// A single coordinate frame for combat, navigation and decoration. The old
// rooms keep their authored local coordinates; only their placements differ.
function createShipWorld(decks) {
 const origins=[{x:0,y:0},{x:-2256,y:0},{x:0,y:-1656},{x:2256,y:0}];
 const point=(id,q)=>({...q,x:q.x+origins[id].x,y:q.y+origins[id].y});
 const rooms=decks.map((d,id)=>({id,...origins[id],outline:d.outline.map(([x,y])=>[x+origins[id].x,y+origins[id].y])}));
 const halls=[
  {name:'Галерея медблока',to:1,outline:[[-798,402],[-666,402],[-666,282],[-144,282],[-144,402],[90,402],[90,558],[-144,558],[-144,678],[-666,678],[-666,558],[-798,558]]},
  {name:'Грузовая магистраль',to:3,outline:[[1434,402],[1620,402],[1620,282],[2190,282],[2190,402],[2352,402],[2352,558],[2190,558],[2190,678],[1620,678],[1620,558],[1434,558]]},
  {name:'Реакторная галерея',to:2,outline:[[636,-798],[900,-798],[900,-624],[984,-624],[984,-108],[900,-108],[900,174],[636,174],[636,-108],[552,-108],[552,-624],[636,-624]]},
  // Two independent outer routes: each overlaps only its endpoint rooms.
  {name:'Медицинский переход',from:1,to:2,elbow:[-1008,-1092],mouth:'right',split:-948,outline:[[-1098,288],[-1098,-1182],[336,-1182],[336,-1002],[-918,-1002],[-918,288]]},
  {name:'Технический обход',from:3,to:2,elbow:[2496,-1092],mouth:'left',split:2436,outline:[[2586,336],[2586,-1182],[1200,-1182],[1200,-1002],[2406,-1002],[2406,336]]}
 ];
 const boundaries={left:-2256,top:-1656,right:3792,bottom:960};
 const fixtures=decks.flatMap((d,id)=>d.fixtures.map(q=>point(id,q)));
 const bounds=poly=>({left:Math.min(...poly.map(q=>q[0])),right:Math.max(...poly.map(q=>q[0])),top:Math.min(...poly.map(q=>q[1])),bottom:Math.max(...poly.map(q=>q[1]))});
 for(const h of halls)h.bounds=bounds(h.outline);
 const contains=(poly,x,y)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside}return inside};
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
 for(const q of fixtures){for(let y=Math.floor(gy(q.y-q.r));y<=Math.ceil(gy(q.y+q.r));y++){
  const dy=boundaries.top+(y+.5)*unit-q.y;if(Math.abs(dy)>q.r)continue;
  const span=Math.sqrt(q.r*q.r-dy*dy);
  mask.fill(0,y*cols+Math.floor(gx(q.x-span)),y*cols+Math.ceil(gx(q.x+span)));
 }}
 for(let i=cols;i<mask.length-cols;i++)if(mask[i])mask[i]=Math.min(mask[i],mask[i-1]+3,mask[i-cols]+3,mask[i-cols-1]+4,mask[i-cols+1]+4);
 for(let i=mask.length-cols-1;i>=cols;i--)if(mask[i])mask[i]=Math.min(mask[i],mask[i+1]+3,mask[i+cols]+3,mask[i+cols-1]+4,mask[i+cols+1]+4);
 const blocked=(x,y,r)=>{const col=Math.floor(gx(x)),row=Math.floor(gy(y));return col<0||row<0||col>=cols||row>=rows||mask[row*cols+col]<r*3/unit+2};
 return {origins,rooms,halls,fixtures,bounds:boundaries,point,zone,blocked};
}
