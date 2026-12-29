const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env=vm.createContext({console,Math,Uint8Array}),run=s=>vm.runInContext(s,env);
const game=fs.readFileSync('web/game.js','utf8');
run(fs.readFileSync('web/ship-world.js','utf8'));
run(game.slice(game.indexOf('const centralOutline='),game.indexOf('let layoutIndex=0')));
run('const shipWorld=createShipWorld(decks,true);const worldPoint=shipWorld.point;');
run(game.slice(game.indexOf('const escapeSites='),game.indexOf('});',game.indexOf('const escapeSites='))+3));
for(const f of ['mission-alternatives','living-ship','echo-vault','voyage-art'])run(fs.readFileSync('web/'+f+'.js','utf8'));
const w=run('shipWorld'),decks=run('decks');
const targets=run(`[...Object.values(escapeSites),...Object.values(ROUTE_ALTERNATIVES),ROUTE_CARGO_PICKUP,
 ...decks.flatMap((d,deck)=>d.station?[{deck,...d.station}]:[]),
 {...echoVault.box,label:'Чёрный ящик'},...echoVault.forks.map(q=>({...q,deck:0,label:'Резонатор'}))].map(q=>worldPoint(q.deck,q))`);
for(const [id,d,label] of [[0,2,'Транзит'],[1,1,'Живой ход'],[1,3,'Живой ход'],[2,1,'Карантин / экстрактор'],[4,0,'Турель / магнит']])targets.push({...run('livingShip.site('+id+','+d+')'),label});
const hubs=[[768,480],[-1488,480],[768,-1092],[3024,480]];
for(const radius of [8,15,20,24,27,45,49]){
 // A 12-unit flood fill shares the game's clearance field. Check half-steps too.
 const size=12, cols=508,seen=new Set(),queue=[[768,480]];
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  for(const [a,b] of [[x-size,y],[x+size,y],[x,y-size],[x,y+size]]){
   const key=a+cols*b;
   if(!seen.has(key)&&!w.blocked(a,b,radius)&&!w.blocked((a+x)/2,(b+y)/2,radius)){
    seen.add(key);queue.push([a,b])
   }
  }
 }
 for(const q of targets){
  const reachable=queue.some(([x,y])=>Math.hypot(x-q.x,y-q.y)<24);
  assert.ok(reachable&& !w.blocked(q.x,q.y,15),JSON.stringify([q.label,radius,q.x,q.y]))
 }
 for(const [x,y] of hubs)assert.ok(seen.has(x+cols*y));
}
assert.equal(targets.length,25);
for(const q of w.fixtures)assert.ok(w.blocked(q.x,q.y,1));
assert.equal(w.halls.length,5);
assert.equal(w.fixtures.length,25);
for(const [x,y] of [[450,810],[450,936],[450,1080],[450,1425],[768,855]])assert.ok(!w.blocked(x,y,49));

// Interior mouths, bypass elbows and opposite mouths in world coordinates.
const axes=[
 [[180,480],[-960,480]],[[1356,480],[2424,480]],[[768,174],[768,-798]],
 [[-1050,300],[-1050,-1092],[336,-1092]],[[2520,336],[2520,-1092],[1200,-1092]]
];
for(const [i,path] of axes.entries()){
 for(const points of [path,[...path].reverse()]){
  let clearance=240;
  for(let j=1;j<points.length;j++){
   const [x,y]=points[j-1],dx=points[j][0]-x,dy=points[j][1]-y,n=Math.ceil(Math.hypot(dx,dy)/3);
   for(let k=0;k<=n;k++){
    const a=x+dx*k/n,b=y+dy*k/n;
    while(clearance>0&&w.blocked(a,b,clearance))clearance--;
   }
  }
  console.log(w.halls[i].name,clearance);
  assert.ok(clearance>=[118,118,184,133,133][i])
 }
}
