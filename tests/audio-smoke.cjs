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
// Local effects may differ from the published release; compare every
// published musical score by actual sample content, not all audio.js bytes.
const docsSource=fs.readFileSync('docs/audio.js','utf8');
const published={window:{AudioContext:Context},Math,Set,Float32Array};vm.createContext(published);vm.runInContext(docsSource,published);
vm.runInContext('gameAudio.init({master:100,music:70,effects:80})',published);
for(const key of ['ambient','boss'])assert.deepEqual(run('gameAudio.tracks.'+key+'.getChannelData(0)'),vm.runInContext('gameAudio.tracks.'+key+'.getChannelData(0)',published));
run('gameAudio.setScene("playing");gameAudio.update({master:100,music:70,effects:80})');
assert.equal(run('gameAudio.feedbackCue("crystal")'),true);
assert.equal(run('gameAudio.feedbackCue("crystal")'),false,'simultaneous pickup audio coalesced');
assert.equal(run('gameAudio.feedbackCue("impact")'),true);
assert.equal(run('gameAudio.feedbackCue("impact")'),false,'crowd impacts coalesced');
assert.equal(run('gameAudio.feedbackCue("mutationAcceptance")'),true);
assert.equal(run('gameAudio.feedbackCue("mutationLash")'),false,'same mutation event window does not layer');
run('gameAudio.ctx.currentTime+=.35');
assert.equal(run('gameAudio.feedbackCue("mutationLash")'),true);
run('gameAudio.setScene("paused")');assert.equal(run('gameAudio.gameVoices.size'),0);
assert.equal(run('gameAudio.feedbackCue("crystal")'),false);
run('gameAudio.setScene("playing");gameAudio.update({master:0,music:70,effects:80})');
assert.equal(run('gameAudio.feedbackCue("crystal")'),false);
run('gameAudio.update({master:100,music:70,effects:0})');
assert.equal(run('gameAudio.feedbackCue("mutationDash")'),false);
run('gameAudio.update({master:100,music:70,effects:80});gameAudio.setScene("upgrade")');
assert.equal(run('gameAudio.feedbackCue("mutationChoice")'),true,'choice cue uses the existing UI bus');
assert.equal(run('gameAudio.gameVoices.size'),0);
run('gameAudio.setScene("playing")');
run('gameAudio.tick("playing",false,false,true)');
assert.equal(run('gameAudio.theme'),'archon');
const archon=run('gameAudio.tracks.archon.getChannelData(0)');
if(docsSource.includes('composeArchon()')){vm.runInContext('gameAudio.tick("playing",false,false,true)',published);assert.deepEqual(archon,vm.runInContext('gameAudio.tracks.archon.getChannelData(0)',published))}
const rate=run('gameAudio.tracks.archon.sampleRate'),beat=60/68;
assert.equal(archon.length,Math.round(rate*80*beat));
let peak=0,energy=0;
for(const x of archon){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x}
const boss=run('gameAudio.tracks.boss.getChannelData(0)');
const rms=Math.sqrt(energy/archon.length);
assert.ok(peak>.18&&peak<.4&&rms>.04&&rms<.065);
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
// Compare against the same tonal score with only the percussion removed. This
// isolates the actual rendered layer instead of guessing at drum timing from
// loud notes in the melody. The intro and resting bars must remain untouched.
const dryEnv={window:{AudioContext:Context},Math,Set,Float32Array};vm.createContext(dryEnv);
const scoreSource=fs.readFileSync('web/audio.js','utf8');
const hitStart=scoreSource.indexOf('const hits=['),hitEnd=scoreSource.indexOf('];',hitStart)+2;assert.ok(hitStart>=0&&hitEnd>hitStart);
const drySource=scoreSource.slice(0,hitStart)+'const hits=[];'+scoreSource.slice(hitEnd);
assert.notEqual(scoreSource,drySource);
vm.runInContext(drySource,dryEnv);
const dry=vm.runInContext('gameAudio.ctx=new window.AudioContext();gameAudio.composeArchon().getChannelData(0)',dryEnv);
const delta=archon.map((x,i)=>x-dry[i]);
const beats=[12,16,20,24,28,40,48,52,56,60,64,68,72];
assert.ok(beats.every(b=>b%4===0));
assert.deepEqual(archon.subarray(0,Math.floor((12*beat-.08)*rate)),dry.subarray(0,Math.floor((12*beat-.08)*rate)));
assert.ok(12*beat>=10&&12*beat<=14);
for(const b of beats){
 const t=b*beat;
 assert.ok(rmsRange(t+.035,t+.23,delta)>.018,'soft tuned tom on downbeat '+b);
 assert.ok(rmsRange(t+.002,t+.009,delta)<rmsRange(t+.035,t+.12,delta)*.55,'soft onset '+b)
}
for(let i=0;i<delta.length;i++){
 const t=i/rate;
 if(!beats.some(b=>t>=b*beat-.071&&t<=b*beat+1.08*beat+.002))assert.equal(delta[i],0,'no stray percussion '+i);
}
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

// A skipped cue must not duck the next scene when its original tail expires.
(async()=>{
 const mix=run('new AudioMixer()');
 mix.init({master:100,music:70,effects:80});mix.setScene('playing');
 const track=mix.activeTrack,events=[],bus=mix.sceneMusic.gain;
 bus.setTargetAtTime=(value,time,rate)=>events.push({value,time,rate});
 bus.cancelScheduledValues=t=>{for(let i=events.length-1;i>=0;i--)if(events[i].time>=t)events.splice(i,1)};
 mix.setScene('vault');mix.rewardBuffer=Promise.resolve({duration:7.6});
 await mix.playReward();
 const first=mix.rewardCue;
 assert.equal(events.at(-2).value,.105);assert.ok(events.at(-2).rate>.1);
 assert.ok(events.at(-1).time>7.5&&events.at(-1).time<8);
 assert.equal(first.source.connections[0].connections[0],mix.music);
 mix.ctx.currentTime+=.4;mix.stopReward();mix.setScene('playing');
 assert.ok(first.source.stopped);assert.equal(events.at(-1).value,1);
 assert.ok(events.every(e=>e.time<=mix.ctx.currentTime));
 mix.setScene('upgrade');await mix.playReward();const second=mix.rewardCue;
 first.source.onended();assert.equal(mix.rewardCue,second);
 second.source.onended();assert.equal(mix.rewardCue,null);assert.equal(mix.activeTrack,track);
})().catch(err=>{console.error(err);process.exitCode=1});
