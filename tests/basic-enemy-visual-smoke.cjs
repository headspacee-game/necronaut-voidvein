
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const env=vm.createContext({});
const src=fs.readFileSync('web/ship.js','utf8');
vm.runInContext(src.split('class Ship extends Phaser.Scene')[0],env);
const visual=kind=>vm.runInContext('basicEnemyVisual('+JSON.stringify({kind})+')',env);
const evaluate=code=>vm.runInContext(code,env);
const reg=JSON.parse(evaluate('JSON.stringify(basicEnemyRegistration([{x:20,y:30,w:80,h:90},{x:10,y:10,w:110,h:85}]))'));
assert.deepEqual(reg,{x:10,y:10,w:110,h:110,dw:60,dh:60});
assert.equal(evaluate('basicEnemyFacing(.05,true)'),true);
assert.equal(evaluate('basicEnemyFacing(-.05,false)'),false);
assert.equal(evaluate('basicEnemyFacing(.6,true)'),false);
assert.equal(evaluate('basicEnemyFacing(-.6,false)'),true);
assert.equal(evaluate('(()=>{const s={};basicEnemyMoving(s,{x:0,y:0},0);return basicEnemyMoving(s,{x:0,y:0},.2)})()'),false);
assert.equal(evaluate('(()=>{const s={};basicEnemyMoving(s,{x:0,y:0},0);return basicEnemyMoving(s,{x:5,y:0},.2)})()'),true);
assert.equal(visual('grunt').key,'fast0');
assert.equal(visual('grunt').cycle,'fastCycle');
assert.equal(visual('grunt').size,85);
assert.equal(visual('brood'),null);
assert.equal(visual('fast'),null);
assert.equal(visual('spitter').key,'spit0');
assert.equal(visual('spitter').cycle,'cycle4');
assert.equal(visual('spitter').size,106);
const asset=fs.readFileSync('web/basic-enemies.png');
assert.equal(asset.readUInt32BE(16),1376);
assert.equal(asset.readUInt32BE(20),768);
assert.ok(asset.equals(fs.readFileSync('docs/basic-enemies.png')));
for(const dir of ['web','docs']){
 const ship=fs.readFileSync(dir+'/ship.js','utf8'),guide=fs.readFileSync(dir+'/bestiary.js','utf8'),sw=fs.readFileSync(dir+'/sw.js','utf8'),html=fs.readFileSync(dir+'/index.html','utf8');
 assert.ok(ship.includes("this.load.image('basicEnemies','basic-enemies.png')"));
 assert.ok(ship.includes('this.makeBasicEnemyTextures()')&&ship.includes("this.textures.addCanvas((row?'spit':'fast')+i"));
 assert.ok(ship.includes("gait=!!variant||o.kind==='fast'")&&ship.includes('moving=gait?basicEnemyMoving'));
 assert.ok(ship.includes('variant?.size')&&ship.includes('variant?.key')&&ship.includes('variant?.cycle'));
 assert.ok(/id:'grunt'[^\n]*sprite:'fast0'/.test(guide)&&/id:'fast'[^\n]*sprite:'run10'/.test(guide)&&guide.includes("sprite:'spit0'"));
 assert.ok(sw.includes('/basic-enemies.png'));
 for(const name of ['ship.js','bestiary.js'])assert.ok(sw.includes(html.match(new RegExp(name.replace('.','\\.')+'\\?v=[^"]+'))[0]));
}
console.log('Swapped grunt/runner visuals, registered Firefly animation, visual sizes, cache and bestiary synchronization passed');
