'use strict';
// Only the primary game's own assets are cached. Live rankings and archived versions are never intercepted.
const CACHE='necronaut-shell-190d156dev130';
const FILES=['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon-maskable.png','/apple-touch-icon.png','/apple-touch-icon-167.png','/apple-touch-icon-152.png','/favicon-32.png',
 '/style.css?v=190d1compact','/rewards.css?v=190d123release','/audio.js?v=190d154dev129','/leaderboard.js?v=190d120','/ink.js?v=190d1compact','/phaser.js',
 '/ship-world.js?v=190d128cardeye','/secret-lab.js?v=190d133archonpressure','/game.js?v=190d156dev130','/deck-art.js?v=190d139dev125','/room.js?v=190d156dev130','/hero.js?v=190d1compact','/ish-vaal-vfx.js?v=190d142dev126','/combat-feedback.js?v=190d142dev126','/combat-feedback.css?v=190d142dev126','/ranged-weapon-vfx.png?v=190d145dev127','/blade-distinction.png?v=190d147bladearea','/organic-weapon-vfx.js?v=190d151arsenaltempo','/organic-weapon-vfx.png?v=190d151arsenaltempo','/disc-clarity-vfx.js?v=190d157disc','/disc-clarity-vfx.png?v=190d157disc','/projectile-vfx.js?v=190d151arsenaltempo','/projectile-vfx.png?v=190d151arsenaltempo','/evolved-projectile-vfx.png?v=190d151arsenaltempo','/enemy-melee-poses.png?v=190d154dev129','/enemy-melee-vfx.png?v=190d154dev129','/enemy-melee-vfx.js?v=190d156dev130','/fx.js?v=190d156dev130','/enemy-special-vfx.js?v=190d154dev129','/enemy-special-vfx.png?v=190d154dev129','/organic-enemy-warnings.js?v=190d156dev130','/ship.js?v=190d156dev130','/bestiary.css?v=190d18','/mind-vfx.js?v=190d156dev130','/mind-entities.png?v=190d156dev130','/mind-hazards.png?v=190d156dev130','/bestiary.js?v=190d156dev130','/app-shell.js?v=190d1compact',
 '/walk.webp','/jammer.webp','/mutant.webp','/motion.webp','/basic-enemies.png','/secret-archon.png?v=190d124archon','/archon-vfx.png?v=190d125bitmap','/ish-vaal-vfx.png?v=190d137ish','/v07-props.png?v=190d134labprops','/v07-floor.png?v=190d135labfloor','/ship-floor.png?v=190d137shipart','/ship-props.png?v=190d137shipart','/bestiary.webp','/machinery.webp','/sections.webp','/miniboss.webp','/centerpieces.webp'];
const paths=new Set(FILES.map(p=>new URL(p,self.location.origin).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('necronaut-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin||!paths.has(u.pathname))return;
 // Always fetch current versions while online. Cache only successful shell responses.
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  try{
   const result=await fetch(e.request);
   if(result.ok){try{await c.put(e.request,result.clone())}catch{}}
   return result
  }catch{
   const saved=await c.match(e.request);
   if(saved)return saved;
   return new Response('Игра требует подключения к интернету.',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});
  }
 })());
});
