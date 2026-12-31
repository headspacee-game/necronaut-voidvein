'use strict';
// Original procedural sci-fi sound design. Audio starts only after user interaction.
class AudioMixer {
  constructor(){this.ctx=null;this.ready=false;this.scene='menu';this.settings={master:100,music:70,effects:80};this.lastStep=0;this.drones=[];this.tracks={};this.theme=null;this.previewUntil=0;this.previewTheme=null;this.gameVoices=new Set();this.cueUntil={}}
  init(settings){this.settings=settings;if(!this.ctx){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.master=c.createGain();this.music=c.createGain();this.fx=c.createGain();this.gameFx=c.createGain();this.sceneMusic=c.createGain();if(c.createDynamicsCompressor){this.limiter=c.createDynamicsCompressor();this.limiter.threshold.value=-7;this.limiter.knee.value=8;this.limiter.ratio.value=8;this.limiter.attack.value=.006;this.limiter.release.value=.18;this.master.connect(this.limiter).connect(c.destination)}else this.master.connect(c.destination);this.music.connect(this.master);this.sceneMusic.connect(this.music);this.fx.connect(this.master);this.gameFx.connect(this.fx);this.gameFx.gain.value=0;this.sceneMusic.gain.value=.8;
    const len=Math.floor(c.sampleRate*.65);this.noise=c.createBuffer(1,len,c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<len;i++)a[i]=Math.random()*2-1;
    // Original instrumental scores; no stochastic noise in music, only game SFX.
    this.tracks.ambient=this.compose(false);this.tracks.boss=this.compose(true);
    this.setTheme('ambient');
    // Build the longer Archon score during a non-combat idle turn, or lazily on entry.
    this.prepareArchon();
    if(typeof fetch==='function'&&c.decodeAudioData)this.rewardBuffer=fetch('vault.wav?v=038stable').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).catch(()=>null);

  }catch{this.ctx=null;return}}this.update(settings);try{this.ctx.resume().catch(()=>{})}catch{}}
  compose(boss){
    const c=this.ctx,sr=c.sampleRate,beat=boss?60/132:60/84,bars=boss?16:12,duration=bars*4*beat,N=Math.floor(sr*duration),buffer=c.createBuffer(1,N,sr),track=buffer.getChannelData(0),tau=Math.PI*2;
    const midi=n=>440*2**((n-69)/12);
    const note=(start,length,m,vol,kind)=>{
      const f=midi(m),begin=Math.round(start*sr),count=Math.min(N-begin,Math.round(length*sr));
      if(count<=0)return;
      for(let i=0;i<count;i++){
        const t=i/sr,p=tau*f*t;let v=0,env=0;
        if(kind==='pad'){
          env=Math.min(1,t/.28,Math.max(0,(length-t)/.4));
          v=.68*Math.sin(p+.11*Math.sin(tau*.32*t))+.22*Math.sin(2*p)+.10*Math.sin(p*.998);
        }else if(kind==='bell'){
          env=Math.min(1,t/.012)*Math.exp(-t*3.8)*Math.min(1,(length-t)/.075);
          v=.76*Math.sin(p+.4*Math.exp(-t*6)*Math.sin(2*p))+.18*Math.sin(2*p)+.06*Math.sin(3*p);
        }else if(kind==='bass'){
          env=Math.min(1,t/.018,(length-t)/.09)*Math.exp(-t*1.1);
          v=.7*Math.sin(p)+.22*Math.sin(2*p)+.08*Math.sin(3*p);
        }else if(kind==='stab'){
          env=Math.min(1,t/.026,(length-t)/.085)*Math.exp(-t*2);
          v=.56*Math.sin(p)+.26*Math.sin(2*p)+.12*Math.sin(3*p)+.06*Math.sin(4*p);
        }else{
          env=Math.min(1,t/.006,(length-t)/.06)*Math.exp(-t*(kind==='kick'?9:15));
          v=kind==='kick'?Math.sin(tau*(48*t+52*(1-Math.exp(-t*25))/25)):.75*Math.sin(p)+.25*Math.sin(p*1.54);
        }
        track[begin+i]+=v*Math.max(0,env)*vol;
      }
    };
    const chords=boss?[[38,45,50,53],[34,41,46,50],[37,44,49,52],[36,43,48,51]]:[[38,50,57,65],[34,53,57,62],[36,48,55,63],[33,52,57,60]];
    const theme=boss?[[62,65,69,65,61,64,67,64],[58,62,65,62,60,63,67,63],[61,64,68,64,62,65,69,65],[60,63,67,63,57,60,64,60]]:[[62,null,65,69,null,65,62,null],[58,null,62,null,65,62,null,57],[60,null,63,67,null,63,60,null],[57,null,60,64,null,60,57,null]];
    for(let bar=0;bar<bars;bar++){
      const start=bar*4*beat,ch=chords[Math.floor(bar/(boss?2:3))%4],mel=theme[Math.floor(bar/(boss?2:3))%4],root=ch[0];
      for(const m of ch.slice(1))note(start,4*beat,m,boss?.030:.043,'pad');
      if(boss){
        // Broken eighth-note bass rhythm and pitched percussion; no hiss or distorted noise.
        const pattern=[0,0,12,0,7,0,12,7];
        for(let j=0;j<8;j++)note(start+j*beat/2,beat*.46,root+pattern[j],j%4===0?.12:.083,'bass');
        for(const j of [0,1.5,2.5,3.5])note(start+j*beat,.31,36,.15,'kick');
        for(const j of [1,3])note(start+j*beat,.18,50,.09,'tom');
        for(let j=0;j<8;j++)note(start+j*beat/2,beat*.47,mel[j]+(bar>=8?12:0),.064,'stab');
        if(bar%4===3)for(const m of ch.slice(1))note(start+2*beat,2*beat,m+12,.043,'bell');
      }else{
        note(start,beat*3.9,root,.09,'bass');
        note(start+2*beat,beat*1.8,root+12,.036,'bass');
        for(let j=0;j<8;j++)if(mel[j]!=null&&!(bar%3===1&&j%2))note(start+j*beat/2,Math.min(beat*1.6,(8-j)*beat/2),mel[j],.09,'bell');
        if(bar%3===0)note(start,beat*.6,36,.07,'kick');
      }
    }
    // Quiet musical echo wraps around the loop, then smooth endpoints and peak-limit.
    const dry=new Float32Array(track),delay=Math.round(sr*beat*.75);
    let peak=0;
    for(let i=0;i<N;i++){
      const fade=Math.min(1,i/(sr*.045),(N-1-i)/(sr*.045));
      track[i]=(dry[i]+.18*dry[(i-delay+N)%N]+.07*dry[(i-2*delay+N)%N])*fade;
      peak=Math.max(peak,Math.abs(track[i]));
    }
    const gain=(boss?.47:.35)/Math.max(peak,.01);
    for(let i=0;i<N;i++)track[i]*=gain;
    return buffer;
  }
  composeArchon(){const task=this.archonScore();let r;do{r=task.next()}while(!r.done);return r.value}
  prepareArchon(){
    const c=this.ctx;if(!c||this.tracks.archon||this.archonFailed||this.archonWork)return;
    const schedule=typeof window.requestIdleCallback==='function'?fn=>window.requestIdleCallback(fn,{timeout:50}):typeof window.setTimeout==='function'?fn=>window.setTimeout(fn,16):null;
    if(!schedule)return;
    const work=this.archonWork=this.archonScore();
    const advance=()=>{if(this.ctx!==c||this.archonWork!==work)return;try{const next=work.next();if(next.done){this.tracks.archon=next.value;this.archonWork=null}else schedule(advance)}catch{this.archonWork=null;this.archonFailed=true}};
    schedule(advance)
  }
  finishArchon(){
    const work=this.archonWork||this.archonScore();this.archonWork=null;let r;do{r=work.next()}while(!r.done);return r.value
  }
  *archonScore(){
    // V-07 / The Weight of Silence. Ten two-bar phrases in 4/4, one breath per chord.
    // F#–G–C#–A returns inverted, then opens into a higher answer at the crest.
    const c=this.ctx,sr=Math.min(24000,c.sampleRate),beat=60/68,N=Math.round(80*beat*sr);
    const buffer=c.createBuffer(1,N,sr),out=buffer.getChannelData(0),tau=Math.PI*2;
    const smooth=x=>x>=1?1:x*x*(3-2*x);
    // Each voice includes its release. The last suspended fifth carries across beat zero.
    function* voice(b,len,m,amp,kind){
      const start=Math.round(b*beat*sr),n=Math.round(len*beat*sr),f=440*2**((m-69)/12);
      for(let i=0;i<n;i++){
        const t=i/sr,left=(n-1-i)/sr,p=tau*f*t;
        let v;
        if(kind==='skin'){
          // A short damped low tom tuned to the bass/chord pitch. Mostly integer
          // harmonics, no metallic rim or large pitch leap against the melody.
          const q=p+tau*.46*(1-Math.exp(-9*t));
          const body=.78*Math.sin(q)+.19*Math.sin(2*q)+.05*Math.sin(3*q);
          const felt=.045*Math.sin(4*q)*Math.exp(-14*t);
          v=smooth(t/.023)*smooth(left/.13)*(body*Math.exp(-4.3*t)+felt)
        }else if(kind==='foot'){
          // Short bass answers, no sustained sub oscillator.
          v=smooth(t/.095)*smooth(left/.36)*Math.exp(-1.32*t)*
            (.44*Math.sin(p)+.42*Math.sin(2*p)+.19*Math.sin(3*p))
        }else if(kind==='bow'){
          const swell=smooth(t/.39)*smooth(left/.55);
          const q=p-.68*(1-Math.exp(-7*t))+.075*Math.sin(tau*4.1*t)*smooth(t/.9);
          v=swell*(.67*Math.sin(q)+.18*Math.sin(q*1.003)+.24*Math.sin(2*q)+
            .105*swell*Math.sin(3*q)+.052*Math.sin(4*q))*(.74+.26*smooth(left/2))
        }else if(kind==='bell'){
          v=smooth(t/.12)*smooth(left/.8)*Math.exp(-.79*t)*
            (.77*Math.sin(p)+.18*Math.sin(2.007*p)+.05*Math.sin(2.73*p))
        }else{
          v=smooth(t/1.65)*smooth(left/1.9)*(.68*Math.sin(p+.14*Math.sin(tau*.21*t))+
            .24*Math.sin(p*1.0019)+.08*Math.sin(2*p))
        }
        out[(start+i)%N]+=amp*v;
        if((i&65535)===65535)yield
      }
    }
    // Chord, intensity, bowed line [offset, beats, pitch], bass [offset, pitch].
    // Descent / response / empty vault / ascent / crest / unresolved return.
    const phrases=[
      [[49,57,64],.72,[[.5,2.9,42],[3.5,1.8,43],[5.5,2.6,49]],[[1,42]]],
      [[50,55,61],.81,[[.25,3.8,45],[5,2.6,43]],[[.75,43],[5.5,38]]],
      [[49,54,57],.88,[[.5,2.4,42],[3,2,49],[5,2.9,48]],[[1,42],[6,40]]],
      [[48,55,63],.96,[[.25,3,51],[3.5,1.8,50],[5.5,2.4,45]],[[.75,36],[4,43]]],
      [[52,58],.55,[[1,4.6,47]],[]],
      [[50,57,61],.76,[[.5,3.1,43],[4,3.6,42]],[[1,38]]],
      [[48,54,57],.98,[[.25,2.7,42],[3,1.9,43],[5,2.8,48]],[[.75,36],[5.5,43]]],
      [[49,55,64],1.18,[[.5,3.4,54],[4,1.8,55],[6,2.1,61]],[[1,42],[4.5,37]]],
      [[50,57,61],1.10,[[.25,2.8,57],[3,2.4,51],[5.5,2.5,50]],[[.75,38],[4,45]]],
      [[49,56],.68,[[.5,3.6,49],[4.5,2.8,43]],[[1,37]]]
    ];
    for(const [j,[ch,d,line,bass]] of phrases.entries()){
      const b=j*8;
      for(const [k,m] of ch.entries())yield* voice(b+k*.24,j===4?6.4:9.25,m,.043*d,'veil');
      for(const [at,len,m] of line)yield* voice(b+at,len,m,.088*d,'bow');
      for(const [at,m] of bass)yield* voice(b+at,1.55,m,.103*d,'foot');
      yield
    }
    for(const [b,m,a] of [[6,73,.039],[15,67,.046],[26,72,.054],[34,70,.056],
      [40,69,.037],[52,72,.052],[58,76,.064],[64,74,.067],[70,69,.044],[76,67,.031]]){
      yield* voice(b,4.3,m,a,'bell')
    }
    // Three complete bars (10.59 s) without percussion, including the loop boundary.
    // Enter softly at bar four, accent only downbeats, leave the central two-bar breath.
    // Pitches follow the existing bass phrase (or its chord if the bass rests).
    const hits=[[12,.155],[16,.183],[20,.168],[24,.193],[28,.173],
      [40,.156],[48,.187],[52,.180],[56,.218],[60,.200],[64,.210],[68,.186],[72,.157]];
    for(const [b,a] of hits){
      const phrase=phrases[Math.floor(b/8)],m=phrase[3][0]?.[1]??phrase[0][0]-12;
      const start=Math.round(b*beat*sr);
      for(let i=-Math.floor(sr*.07);i<sr*.34;i++){
        const t=i/sr;
        out[(start+i+N)%N]*=.76+.24*smooth(Math.abs(t)/(t<0?.07:.34))
      }
      yield* voice(b,1.08,m,a,'skin')
    }
    return buffer
  }
  setTheme(theme){
    if(!this.ctx||this.theme===theme)return;
    if(theme==='archon'&&!this.tracks.archon){if(!this.archonFailed){try{this.tracks.archon=this.finishArchon()}catch{this.archonFailed=true}}if(this.archonFailed)theme='boss'}
    if(this.theme===theme)return;
    if(!this.tracks[theme])return;
    const c=this.ctx,t=c.currentTime,old=this.activeTrack,source=c.createBufferSource(),gain=c.createGain();
    source.buffer=this.tracks[theme];source.loop=true;gain.gain.value=0;source.connect(gain).connect(this.sceneMusic);
    source.onended=()=>{source.disconnect();gain.disconnect();this.drones=this.drones.filter(q=>q!==source)};
    source.start(t);gain.gain.setTargetAtTime(1,t,.18);
    if(old){old.gain.gain.setTargetAtTime(0,t,.18);try{old.source.stop(t+1)}catch{}}
    this.activeTrack={source,gain};this.theme=theme;this.drones.push(source)
  }
  preview(theme){if(!this.ctx)return;this.previewTheme=theme;this.previewUntil=this.ctx.currentTime+12;this.setTheme(theme)}
  update(s){this.settings=s;if(!this.ctx)return;const t=this.ctx.currentTime;for(const [node,key] of [[this.master,'master'],[this.music,'music'],[this.fx,'effects']])node.gain.setTargetAtTime(Math.max(0,Math.min(100,s[key]))/100,t,.025);}
  stopReward(){
    const cue=this.rewardCue;if(!cue)return;
    this.rewardCue=null;
    const t=this.ctx.currentTime;
    if(cue.source){
      // Cancel the scheduled return before a skip or a second chest.
      this.sceneMusic.gain.cancelScheduledValues(t);
      cue.gain.gain.setTargetAtTime(0,t,.055);
      cue.source.stop(t+.31)
    }
    this.sceneMusic.gain.setTargetAtTime(this.scene==='playing'?1:.55,t,.14)
  }
  async playReward(){
    this.stopReward();
    if(!this.ctx||!this.rewardBuffer)return;
    const cue=this.rewardCue={},c=this.ctx,buffer=await this.rewardBuffer;
    if(this.rewardCue!==cue)return;
    if(!buffer){this.rewardCue=null;this.play('level');return}
    const source=cue.source=c.createBufferSource(),gain=cue.gain=c.createGain();
    const t=c.currentTime;
    source.buffer=buffer;gain.gain.value=0;source.connect(gain).connect(this.music);
    // Keep the game loop running underneath, including during the final chord.
    gain.gain.setTargetAtTime(.47,t,.078);
    this.sceneMusic.gain.setTargetAtTime(.105,t,.155);
    this.sceneMusic.gain.setTargetAtTime(.55,t+Math.max(0,buffer.duration-.86),.25);
    source.onended=()=>{
      source.disconnect();gain.disconnect();
      if(this.rewardCue===cue)this.rewardCue=null
    };
    source.start(t)
  }
  setScene(scene){if(this.rewardCue&&scene!=='upgrade'&&scene!=='vault')this.stopReward();if(scene===this.scene)return;this.scene=scene;if(scene!=='settings')this.previewUntil=0;if(!this.ctx)return;const t=this.ctx.currentTime;
    if(scene!=='playing'){for(const voice of this.gameVoices){try{voice.stop()}catch{}}this.gameVoices.clear();this.cueUntil={}}
    this.gameFx.gain.setTargetAtTime(scene==='playing'?1:0,t,.015);this.sceneMusic.gain.setTargetAtTime(scene==='playing'?1:scene==='paused'||scene==='upgrade'?.55:.8,t,.15);
  }
  visible(hidden){if(!this.ctx)return;if(hidden){this.ctx.suspend().catch(()=>{})}else{this.ctx.resume().catch(()=>{})}}
  tone({f=200,to=f,len=.12,vol=.06,type='sine',delay=0,bus='game',attack=.008}={}){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain(),dest=bus==='music'?this.sceneMusic:bus==='ui'?this.fx:this.gameFx;
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(attack,len/2));g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(dest);o.onended=()=>{o.disconnect();g.disconnect();this.gameVoices.delete(o)};if(bus==='game')this.gameVoices.add(o);o.start(t);o.stop(t+len+.01);
  }
  hiss({len=.12,vol=.045,f=900,type='bandpass',bus='game',delay=0,startOffset=null}={}){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime+delay,o=c.createBufferSource(),g=c.createGain(),b=c.createBiquadFilter();o.buffer=this.noise;b.type=type;b.frequency.value=f;b.Q.value=.7;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*.58,t+Math.min(.012,len/3));g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(b).connect(g).connect(bus==='ui'?this.fx:this.gameFx);o.onended=()=>{o.disconnect();b.disconnect();g.disconnect();this.gameVoices.delete(o)};if(bus==='game')this.gameVoices.add(o);o.start(t,startOffset??Math.random()*.05);o.stop(t+len); }
  attackCue(kind,distance=0){
    // Short, nonmusical tells on the existing game-effects bus. Ignore suspended
    // audio, muted controls, and repeated starts of the same type in a crowd.
    const c=this.ctx;if(!c||c.state!=='running'||this.scene!=='playing'||this.settings.master<=0||this.settings.effects<=0)return false;
    if(kind!=='charge'&&kind!=='spit'&&kind!=='melee')return false;
    const now=c.currentTime;if(now<(this.cueUntil[kind]??0))return false;
    this.cueUntil[kind]=now+.22;
    const gain=Math.max(.48,1-Math.max(0,distance)/700),t=o=>this.tone({...o,vol:o.vol*gain}),h=o=>this.hiss({...o,vol:o.vol*gain,startOffset:0});
    if(kind==='melee'){
      t({f:190,to:105,len:.13,vol:.055,type:'triangle',attack:.018});
      h({f:780,len:.085,vol:.035});
    }else if(kind==='charge'){
      // Low mechanical compression, rising tension, short dry latch.
      t({f:125,to:255,len:.29,vol:.09,type:'triangle',attack:.035});
      h({f:540,len:.15,vol:.065});
      t({f:355,to:185,len:.075,vol:.042,type:'triangle',delay:.13});
    }else{
      // Wet, higher-frequency inhalation with a restrained bubble at its end.
      h({f:1850,len:.26,vol:.105});
      t({f:275,to:128,len:.145,vol:.045,delay:.035,attack:.035});
      h({f:680,len:.10,vol:.052,delay:.14});
    }
    return true;
  }

  feedbackCue(kind){
    const c=this.ctx,choice=kind==='mutationChoice';
    if(!c||c.state!=='running'||this.settings.master<=0||this.settings.effects<=0||(!choice&&this.scene!=='playing'))return false;
    const now=c.currentTime,key=kind.startsWith('mutation')&&!choice?'feedbackMutation':'feedback'+kind;
    if(now<(this.cueUntil[key]??0))return false;
    this.cueUntil[key]=now+(kind==='impact'?.075:kind==='crystal'?.15:.34);
    const t=o=>this.tone({...o,bus:choice?'ui':'game'}),h=o=>this.hiss({...o,bus:choice?'ui':'game',startOffset:0});
    if(kind==='crystal'){
      // Dry crystal click, followed by a restrained short rewarding chime.
      t({f:710,to:950,len:.065,vol:.045,type:'triangle'});
      t({f:1140,to:1330,len:.105,vol:.033,delay:.035});
    }else if(kind==='impact'){
      h({f:890,len:.055,vol:.045});t({f:185,to:82,len:.085,vol:.035,type:'triangle'});
    }else if(kind==='mutationChoice'){
      h({f:680,len:.10,vol:.036});t({f:175,to:320,len:.18,vol:.053,type:'triangle'});t({f:350,to:470,len:.15,vol:.033,delay:.05});
    }else if(kind==='mutationDash'){
      t({f:165,to:295,len:.14,vol:.055,type:'triangle'});h({f:950,len:.095,vol:.026});
    }else if(kind==='mutationAcceptance'){
      h({f:520,len:.24,vol:.055});t({f:88,to:200,len:.32,vol:.08,type:'triangle'});t({f:196,to:355,len:.22,vol:.04,delay:.1});
    }else if(kind==='mutationLash'){
      h({f:690,len:.13,vol:.065});t({f:170,to:62,len:.14,vol:.05,type:'triangle'});
    }else return false;
    return true;
  }
  play(name){const t=(o)=>this.tone(o),h=(o)=>this.hiss(o);switch(name){
    case 'click':t({f:640,to:480,len:.055,vol:.045,bus:'ui',type:'triangle'});break;
    case 'start':t({f:98,to:196,len:.35,vol:.09,bus:'ui',type:'triangle'});t({f:294,to:392,len:.2,vol:.03,delay:.1,bus:'ui'});break;
    case 'rifle':h({len:.09,vol:.09,f:1800});t({f:210,to:65,len:.105,vol:.10,type:'triangle'});t({f:1050,to:350,len:.06,vol:.025,type:'sine'});break;
    case 'shotgun':h({len:.17,vol:.15,f:1100});t({f:145,to:43,len:.18,vol:.16,type:'triangle'});h({len:.07,vol:.035,f:2900,delay:.15});break;
    case 'impact':this.feedbackCue('impact');break;
    case 'wall':h({len:.09,vol:.037,f:2800});t({f:830,to:310,len:.075,vol:.02,type:'triangle'});break;
    case 'kill':h({len:.18,vol:.055,f:520});t({f:160,to:45,len:.17,vol:.05,type:'sine'});break;
    case 'hurt':h({len:.105,vol:.09,f:390});t({f:125,to:43,len:.21,vol:.13,type:'triangle'});t({f:250,to:110,len:.05,vol:.025,type:'triangle'});break;
    case 'crystal':case 'mutationChoice':case 'mutationDash':case 'mutationAcceptance':case 'mutationLash':this.feedbackCue(name);break;
    case 'xp':t({f:620,to:930,len:.085,vol:.04});t({f:930,to:1240,len:.1,vol:.025,delay:.035});break;
    case 'pulse':t({f:135,to:32,len:.5,vol:.11,type:'sine'});h({len:.32,vol:.045,f:240});break;
    case 'coil':h({len:.16,vol:.06,f:3200});t({f:1800,to:260,len:.18,vol:.033,type:'triangle'});break;
    case 'footstep':h({len:.055,vol:.017,f:390});break;
    case 'level':for(const [i,f] of [220,330,440,660].entries())t({f,to:f*1.015,len:.28,vol:.06,delay:i*.07,bus:'ui',type:'triangle'});break;
    case 'upgrade':t({f:440,to:880,len:.2,vol:.06,bus:'ui'});t({f:660,len:.22,vol:.025,delay:.08,bus:'ui'});break;
    case 'victory':for(const [i,f] of [196,293.66,392,523.25].entries())t({f,len:.55,vol:.055,delay:i*.14,bus:'ui',type:'triangle'});break;
    case 'death':t({f:180,to:40,len:.65,vol:.11,bus:'ui',type:'triangle'});t({f:90,to:34,len:.62,vol:.055,bus:'ui'});break;
    case 'dash':h({len:.23,vol:.16,f:660});h({len:.12,vol:.07,f:2200,delay:.075});t({f:122,to:38,len:.15,vol:.09});break;
    case 'whisper':for(const [i,f] of [2600,1100,1900,800].entries())h({f,len:.36,vol:.055,delay:i*.19});break;
    case 'warning':t({f:380,to:610,len:.15,vol:.045,type:'triangle'});break;
    case 'charge':t({f:110,to:70,len:.35,vol:.07,type:'triangle'});break;
    case 'spit':h({len:.12,vol:.04,f:1200});t({f:420,to:190,len:.15,vol:.04});break;
    case 'anomaly':h({len:1.12,vol:.14,f:480});t({f:48,to:155,len:1.13,vol:.08,attack:.85});break;
    case 'split':h({len:.54,vol:.16,f:1700});t({f:175,to:32,len:.5,vol:.13});break;
    case 'pull':t({f:115,to:35,len:1.45,vol:.125});h({len:1.4,vol:.12,f:230});break;
    case 'musicPreview':this.preview('ambient');break;
    case 'bossMusicPreview':this.preview('boss');break;
    case 'preview':h({len:.1,vol:.05,f:1600,bus:'ui'});t({f:220,to:66,len:.16,vol:.10,type:'triangle',bus:'ui'});t({f:620,to:930,len:.15,vol:.04,delay:.18,bus:'ui'});break;
  }}
  tick(scene,moving,boss=false,archon=false){if(!this.ctx||this.ctx.state!=='running')return;this.setScene(scene);const now=this.ctx.currentTime;
    const preview=scene==='settings'&&now<this.previewUntil;
    const combat=boss&&!['menu','result','settings'].includes(scene);
    const secret=archon&&['playing','paused','upgrade','confirm','controls'].includes(scene);
    this.setTheme(preview?this.previewTheme:secret?'archon':combat?'boss':'ambient');
    if(scene==='playing'&&moving&&now>=this.lastStep){this.play('footstep');this.lastStep=now+.34}
  }
}
const gameAudio=new AudioMixer();
