
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');const marks=[],grades=[];
class Img{constructor(){this.complete=true;}set src(v){this.naturalWidth=512;this.naturalHeight=v.includes('blades')?256:512}}
const ctx={globalAlpha:1,save(){},restore(){this.globalAlpha=1},translate(){},rotate(){},drawImage(...p){marks.push(p)}};
const env=vm.createContext({Image:Img,ctx,Math,document:{createElement:()=>({getContext:()=>({filter:'none',clearRect(){},drawImage(){grades.push(this.filter)},getImageData:(x,y,w,h)=>({data:new Uint8Array(w*h*4).fill(255)})})})}});
vm.runInContext(fs.readFileSync('web/weapon-cinema-vfx.js','utf8'),env);
for(const kind of ['rifle','shotgun','disc','flame','coil','abyss','lash','pulse','blades']){
 const f={kind,x:30,y:40,angle:.5,life:.3};env.f=Object.freeze(f);marks.length=0;
 assert.equal(vm.runInContext('weaponCinemaContact(f,.1,{})',env),true);assert.ok(marks.length===1);
 assert.equal(vm.runInContext('weaponCinemaContact(f,.95,{})',env),true);assert.ok(marks.length===2);
 assert.equal(vm.runInContext('weaponCinemaContact(f,1,{})',env),true);assert.ok(marks.length===2);
}
for(const [id,h] of [['mechanical',512],['organic',512],['blades',256]]){const p='weapon-cinema-'+id+'.png',im=fs.readFileSync('web/'+p);assert.equal(im.readUInt32BE(16),512);assert.equal(im.readUInt32BE(20),h);assert.ok(fs.readFileSync('web/sw.js','utf8').includes(p+'?v=190d166weaponcinema'))}
assert.ok(fs.readFileSync('web/index.html','utf8').includes('weapon-cinema-vfx.js?v=190d167softweapons'));
assert.ok(!fs.readFileSync('web/weapon-cinema-vfx.js','utf8').includes('Math.random'));
assert.ok(grades.includes('saturate(.84) brightness(.92)')&&grades.includes('saturate(.80) brightness(.84)')&&grades.includes('saturate(.77) brightness(.78)'));
assert.equal(grades.filter(x=>x!=='none').length,40,'one cached grade per native cell');
console.log('Nine weapon contact families: generated phase sprites, expiration, immutable events and PWA assets verified');
