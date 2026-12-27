const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const param=()=>({value:1,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}});
class Node {constructor(){this.gain=param();this.frequency=param();this.Q=param();this.connections=[];this.stopped=false}connect(n){this.connections.push(n);return n}disconnect(){}start(){}stop(){this.stopped=true}}
class Context {constructor(){this.state='running';this.currentTime=1;this.sampleRate=8000;this.destination=new Node()}createGain(){return new Node()}createOscillator(){return new Node()}createBufferSource(){return new Node()}createBiquadFilter(){return new Node()}createBuffer(c,n,sr){const data=new Float32Array(n);return{sampleRate:sr,getChannelData(){return data}}}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}}
const env={window:{AudioContext:Context},Math,Set,Float32Array};vm.createContext(env);vm.runInContext(fs.readFileSync('web/audio.js','utf8'),env);const run=s=>vm.runInContext(s,env);
run('gameAudio.init({master:100,music:70,effects:80});gameAudio.setScene("playing")');
assert.equal(run('gameAudio.master.gain.value'),1);assert.equal(run('gameAudio.music.gain.value'),.7);assert.equal(run('gameAudio.fx.gain.value'),.8);
run('gameAudio.update({master:0,music:50,effects:10})');assert.equal(run('gameAudio.master.gain.value'),0);assert.equal(run('gameAudio.music.gain.value'),.5);assert.equal(run('gameAudio.fx.gain.value'),.1);
run('gameAudio.play("rifle")');assert.ok(run('gameAudio.gameVoices.size')>0);
run('gameAudio.setScene("paused")');assert.equal(run('gameAudio.gameVoices.size'),0);assert.equal(run('gameAudio.gameFx.gain.value'),0);
run('gameAudio.visible(true)');assert.equal(run('gameAudio.ctx.state'),'suspended');run('gameAudio.visible(false)');assert.equal(run('gameAudio.ctx.state'),'running');
console.log('audio smoke passed: channel gains, mute, pause, background');
assert.ok(run('gameAudio.drones[0].loop'));assert.ok(run('gameAudio.drones[0].buffer.getChannelData(0).some(x=>Math.abs(x)>.1)'));
assert.ok(run('gameAudio.drones[0].buffer.getChannelData(0).every(Number.isFinite)'));
console.log('music loop has a finite, non-silent waveform');

// Scores are distinct, normalized, seamless at clip boundaries, and deterministic.
for(const key of ['ambient','boss']){
 const samples=run('gameAudio.tracks.'+key+'.getChannelData(0)');
 let peak=0,energy=0;for(const x of samples){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x}
 assert.ok(peak>.25&&peak<.5);assert.ok(Math.sqrt(energy/samples.length)>.025);
 assert.ok(Math.abs(samples[0])<1e-6);assert.ok(Math.abs(samples.at(-1))<1e-6);
 const second=run('gameAudio.compose('+String(key==='boss')+').getChannelData(0)');
 assert.deepEqual(samples,second);
}
assert.notEqual(run('gameAudio.tracks.boss.getChannelData(0).length'),run('gameAudio.tracks.ambient.getChannelData(0).length'));
run('gameAudio.tick("playing",false,true)');assert.equal(run('gameAudio.theme'),'boss');assert.equal(run('gameAudio.drones[0].stopped'),true);
run('globalThis.bossSource=gameAudio.activeTrack.source;gameAudio.tick("paused",false,true)');assert.ok(run('gameAudio.activeTrack.source===bossSource'));
run('gameAudio.tick("playing",false,false)');assert.equal(run('gameAudio.theme'),'ambient');
run('gameAudio.setScene("settings");gameAudio.play("bossMusicPreview");gameAudio.tick("settings",false)');assert.equal(run('gameAudio.theme'),'boss');
run('gameAudio.ctx.currentTime+=13;gameAudio.tick("settings",false)');assert.equal(run('gameAudio.theme'),'ambient');
run('gameAudio.play("bossMusicPreview");gameAudio.tick("menu",false)');assert.equal(run('gameAudio.theme'),'ambient');
run('gameAudio.update({master:100,music:70,effects:80});gameAudio.setScene("playing")');
assert.equal(run('gameAudio.attackCue("charge",120)'),true);
assert.equal(run('gameAudio.gameVoices.size'),3);
assert.equal(run('gameAudio.attackCue("charge",120)'),false);
assert.equal(run('gameAudio.attackCue("spit",200)'),true,'different simultaneous warning remains distinguishable');
assert.equal(run('gameAudio.gameVoices.size'),6);
assert.equal(run('gameAudio.attackCue("spit",200)'),false);
run('gameAudio.ctx.currentTime+=.25');
assert.equal(run('gameAudio.attackCue("charge",120)'),true);
run('gameAudio.setScene("paused")');
assert.equal(run('gameAudio.gameVoices.size'),0,'pause cancels pending voices');
assert.equal(run('gameAudio.attackCue("charge",100)'),false);
run('gameAudio.setScene("playing");gameAudio.update({master:0,music:70,effects:80})');
assert.equal(run('gameAudio.attackCue("spit",200)'),false);assert.equal(run('gameAudio.gameVoices.size'),0);
run('gameAudio.update({master:100,music:70,effects:0})');
assert.equal(run('gameAudio.attackCue("spit",200)'),false);
run('gameAudio.update({master:100,music:70,effects:80});gameAudio.visible(true)');
assert.equal(run('gameAudio.attackCue("charge",200)'),false);
run('gameAudio.visible(false)');
assert.equal(run('gameAudio.attackCue("charge",100)'),true,'new playing scene resets the warning limiter');
run('gameAudio.setScene("paused")');
assert.equal(run('new AudioMixer().attackCue("spit",0)'),false,'unavailable audio is harmless');
// Secret laboratory is local-only; public Pages copy is intentionally unchanged.
const docsSource=fs.readFileSync('docs/audio.js','utf8');
if(docsSource.includes('composeArchon()'))assert.equal(fs.readFileSync('web/audio.js','utf8'),docsSource);
else{
 const published={window:{AudioContext:Context},Math,Set,Float32Array};vm.createContext(published);vm.runInContext(docsSource,published);
 vm.runInContext('gameAudio.init({master:100,music:70,effects:80})',published);
 for(const key of ['ambient','boss'])assert.deepEqual(run('gameAudio.tracks.'+key+'.getChannelData(0)'),vm.runInContext('gameAudio.tracks.'+key+'.getChannelData(0)',published))
}
run('gameAudio.tick("playing",false,false,true)');
assert.equal(run('gameAudio.theme'),'archon');
const archon=run('gameAudio.tracks.archon.getChannelData(0)');
const rate=run('gameAudio.tracks.archon.sampleRate'),beat=60/68;
assert.equal(archon.length,Math.round(rate*80*beat));
let peak=0,energy=0;
for(const x of archon){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x}
const boss=run('gameAudio.tracks.boss.getChannelData(0)');
const rms=Math.sqrt(energy/archon.length);
assert.ok(peak>.3&&peak<.46&&rms>.04&&rms<.065);
assert.ok(rms<Math.sqrt(boss.reduce((sum,x)=>sum+x*x,0)/boss.length),'room for combat cues');
// A held chord crosses the splice. Its slope should continue through the seam.
const splice=archon[0]-archon.at(-1);
assert.ok(Math.abs(splice)<.005);
for(const slope of [archon[1]-archon[0],archon.at(-1)-archon.at(-2)])assert.ok(Math.abs(splice-slope)<.001);
const rmsRange=(a,b,data=archon)=>{
 const section=data.subarray(Math.round(a*rate),Math.round(b*rate));
 return Math.sqrt(section.reduce((sum,x)=>sum+x*x,0)/section.length)
};
const rest=rmsRange(32*beat,40*beat),crest=rmsRange(56*beat,72*beat);
assert.ok(crest>rest*2&&crest>rmsRange(0,16*beat)*1.25&&crest>rmsRange(72*beat,80*beat)*1.4);
// Measure broad accents in the rendered waveform, including the long gap before the build.
const hits=[];
for(let b=0;b<80;b++){
 const t=b*beat,onset=rmsRange(t+.03,t+.22);
 if(onset>.071&&(!b||onset>1.4*rmsRange(t-.15,t)))hits.push(b)
}
assert.deepEqual(hits,[0,5,8,12,16,20,24,29,40,45,48,52,56,59,62,64,68,72]);
let low=0,high=0;
const kl=1-Math.exp(-2*Math.PI*400/rate),kh=1-Math.exp(-2*Math.PI*1600/rate);
const phone=archon.map(x=>{low+=kl*(x-low);high+=kh*(x-high);return high-low});
for(const b of hits){
 const t=b*beat,body=rmsRange(t+.035,t+.23,phone);
 assert.ok(body>.015&&body>rmsRange(t+.60,t+.80,phone),'sustained midrange on beat '+b)
}
assert.ok(rmsRange(0,.008,phone)<rmsRange(.035,.12,phone)*.4,'soft onset');
assert.deepEqual(archon,run('gameAudio.composeArchon().getChannelData(0)'));
run('globalThis.archonSource=gameAudio.activeTrack.source;gameAudio.tick("playing",false,true,true)');assert.equal(run('gameAudio.theme'),'archon');
run('gameAudio.tick("paused",false,false,true)');assert.ok(run('gameAudio.activeTrack.source===archonSource'));assert.equal(run('gameAudio.sceneMusic.gain.value'),.55);
run('gameAudio.tick("upgrade",false,false,true)');assert.ok(run('gameAudio.activeTrack.source===archonSource'));
run('gameAudio.visible(true)');assert.equal(run('gameAudio.ctx.state'),'suspended');run('gameAudio.visible(false)');
run('gameAudio.update({master:0,music:0,effects:80})');assert.equal(run('gameAudio.music.gain.value'),0);
run('gameAudio.tick("playing",false,true,false)');assert.equal(run('gameAudio.theme'),'boss');assert.ok(run('archonSource.stopped'));
run('gameAudio.tick("playing",false,false,false)');assert.equal(run('gameAudio.theme'),'ambient');
run('gameAudio.tick("playing",false,false,true);gameAudio.tick("result",false,false,true)');assert.equal(run('gameAudio.theme'),'ambient');
console.log('Archon 68 BPM 20-bar score, deterministic loop, bounded peak, pause/visibility/retreat/result and ordinary theme compatibility passed');
assert.ok(!fs.readFileSync('web/pixel/audio.js','utf8').includes('attackCue(kind'),'historical laboratory is unchanged');

console.log('Clean deterministic scores, bounded peak levels, final-boss crossfade, pause, preview and return to ambient passed');
