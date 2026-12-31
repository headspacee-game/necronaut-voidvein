'use strict';
// Only the primary game's own assets are cached. Live rankings and archived versions are never intercepted.
const CACHE='necronaut-pages-038stable';
const FILES=['./power-loop.js?v=038stable','./reward-vault.css?v=038stable','./reward-vault.js?v=038stable','./vault.png?v=037','./vault.wav?v=038stable','./mission-hud.js?v=036','./mission-hud.css?v=036','./mission-icons.png?v=036','./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./apple-touch-icon.png','./apple-touch-icon-167.png','./apple-touch-icon-152.png','./favicon-32.png',
 './style.css?v=0201stable','./rewards.css?v=027','./audio.js?v=038stable','./leaderboard.js?v=190d165pages137','./ink.js?v=190d1compact','./phaser.js',
 './ship-world.js?v=190d158dev130final','./secret-lab.js?v=190d162dev134','./voyages.css?v=029','./voyages.js?v=038stable','./game.js?v=038stable','./mission-alternatives.js?v=036','./objective-alternatives.png?v=021routes','./mutation-branches.js?v=023fx1','./mutation-branches.png?v=023a','./mutation-branch-effects.png?v=023fx1','./deck-art.js?v=025art','./room.js?v=036','./hero.js?v=190d1compact','./ish-vaal-vfx.js?v=190d142dev126','./deep-synergy-vfx.js?v=022d1synergy','./deep-synergy-vfx.png?v=022d1synergy','./combat-feedback.js?v=037','./combat-feedback.css?v=190d142dev126','./ranged-weapon-vfx.png?v=190d145dev127','./blade-distinction.png?v=190d147bladearea','./weapon-cinema-vfx.js?v=190d167softweapons','./weapon-cinema-mechanical.png?v=190d166weaponcinema','./weapon-cinema-organic.png?v=190d166weaponcinema','./weapon-cinema-blades.png?v=190d166weaponcinema','./organic-weapon-vfx.js?v=190d166weaponcinema','./organic-weapon-vfx.png?v=190d151arsenaltempo','./disc-clarity-vfx.js?v=190d166weaponcinema','./disc-clarity-vfx.png?v=190d158dev130final','./projectile-vfx.js?v=190d166weaponcinema','./projectile-vfx.png?v=190d151arsenaltempo','./evolved-projectile-vfx.png?v=190d151arsenaltempo','./enemy-melee-poses.png?v=190d154dev129','./enemy-melee-vfx.png?v=190d166hostile','./enemy-melee-vfx.js?v=020d3hostilemotion','./fx.js?v=026','./mini-motion-vfx.js?v=020d4deckmind','./warden-organic-atlas.png?v=020d4wardenorganic','./mini-motion-atlas.png?v=020d3minimotion','./ordinary-motion-vfx.js?v=200d3ordinarymotion','./ordinary-motion-a-final.png?v=200d3ordinarymotion','./ordinary-motion-b-final.png?v=200d3ordinarymotion','./ordinary-motion-c-final.png?v=200d3ordinarymotion','./enemy-special-vfx.js?v=020d3hostilemotion','./enemy-special-vfx.png?v=190d154dev129','./hostile-special-vfx.png?v=190d166hostile','./organic-enemy-warnings.js?v=020d3hostilemotion','./visual-clarity.js?v=190d166hostile','./visual-clarity.png?v=190d161dev133','./danger-tells.js?v=026','./danger-tells.png?v=026','./living-ship.js?v=036','./living-stations.png?v=027','./echo-vault.js?v=036','./echo-vault.png?v=028','./ship.js?v=036','./bestiary.css?v=190d18','./mind-vfx.js?v=020d4deckmind','./mind-entities.png?v=190d158dev130final','./mind-hazards-v2.png?v=dev138mindvfx','./mind-contact-v2.png?v=dev138mindvfx','./infected-ecosystem.js?v=024ecosystem','./ecosystem-enemies.png?v=024ecosystem','./ecosystem-effects.png?v=024ecosystem','./bestiary.js?v=024ecosystem','./app-shell.js?v=190d1compact',
 './freight.png?v=034','./systems.png?v=033','./system-cycles.png?v=033','./bridge-kit.js?v=035','./bridge-kit.png?v=032','./voyage-art.js?v=035','./suit-tech.png?v=025art','./suit-hybrid.png?v=025art','./suit-infected.png?v=025art','./deck-stations.png?v=025art','./deck-traces.png?v=025art','./deck-cycles.png?v=025art',
 './walk.webp','./jammer.webp','./mutant.webp','./motion.webp','./basic-enemies.png','./secret-archon.png?v=190d124archon','./archon-vfx.png?v=190d125bitmap','./ish-vaal-vfx.png?v=190d137ish','./v07-props.png?v=190d134labprops','./v07-floor.png?v=190d135labfloor','./ship-floor.png?v=190d137shipart','./ship-props.png?v=190d137shipart','./bestiary.webp','./machinery.webp','./sections.webp','./miniboss.webp','./centerpieces.webp'];
const paths=new Set(FILES.map(p=>new URL(p,self.registration.scope).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('necronaut-pages-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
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
