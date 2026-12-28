'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('web/index.html','utf8'),sw=fs.readFileSync('web/sw.js','utf8'),game=fs.readFileSync('web/game.js','utf8');
const version=JSON.parse(fs.readFileSync('package.json','utf8')).version,lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
assert.equal(version,'0.20.0-dev.4');assert.equal(lock.version,version);assert.equal(lock.packages[''].version,version);assert.match(game,/0\.20\.0-dev\.4\s+·\s+СЕКТОР 07/);assert.match(sw,/necronaut-shell-020d4deckmind/);
const refs=Array.from(html.matchAll(/(?:src|href)="([^\"]+)"/g),m=>m[1].replace(/^\//,''));const cached=Array.from(sw.matchAll(/'\/([^']+)'/g),m=>m[1]);
for(const ref of refs){assert.ok(cached.includes(ref),`uncached HTML reference ${ref}`);assert.ok(fs.existsSync('web/'+ref.split('?')[0]),ref)}
for(const ref of cached)assert.ok(fs.existsSync('web/'+ref.split('?')[0]),ref);
const scripts=Array.from(html.matchAll(/<script src="([^\"]+)"/g),m=>m[1].split('?')[0]);assert.equal(new Set(scripts).size,scripts.length);
for(const [file,token,w,h] of [['weapon-cinema-mechanical.png','190d166weaponcinema',512,512],['weapon-cinema-organic.png','190d166weaponcinema',512,512],['weapon-cinema-blades.png','190d166weaponcinema',512,256],['hostile-special-vfx.png','190d166hostile',384,768],['enemy-melee-vfx.png','190d166hostile',384,640],['mind-hazards-v2.png','dev138mindvfx',640,480],['mind-contact-v2.png','dev138mindvfx',512,256],['ordinary-motion-a-final.png','200d3ordinarymotion',640,512],['ordinary-motion-b-final.png','200d3ordinarymotion',640,512],['ordinary-motion-c-final.png','200d3ordinarymotion',960,768],['mini-motion-atlas.png','020d3minimotion',640,640],['warden-organic-atlas.png','020d4wardenorganic',640,320]]){assert.ok(refs.includes(file+'?v='+token)&&cached.includes(file+'?v='+token),file);const b=fs.readFileSync('web/'+file);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
assert.ok(refs.includes('game.js?v=020d4deckmind')&&refs.includes('fx.js?v=020d3hostilemotion'));assert.ok(refs.includes('weapon-cinema-vfx.js?v=190d167softweapons')&&refs.includes('mind-vfx.js?v=020d4deckmind'));
console.log('Integrated version, cache union, native generated atlas dimensions, script uniqueness and local-only assets verified');

for(const n of ['enemy-melee-vfx.js','enemy-special-vfx.js','organic-enemy-warnings.js'])assert.ok(refs.includes(n+'?v=020d3hostilemotion')&&cached.includes(n+'?v=020d3hostilemotion'),n);
assert.ok(refs.includes('ordinary-motion-vfx.js?v=200d3ordinarymotion')&&refs.includes('mini-motion-vfx.js?v=020d4deckmind')&&refs.includes('ship.js?v=020d4deckmind'));
