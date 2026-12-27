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
    // "V-07 / Null Signal": original 32-bar, 104 BPM score. Five sections:
    // invocation (4), march (8), hollow response / break / build (8), climax (8), return (4).
    // Dry pitched layers; no noise, sawtooth wash, sampled music or random synthesis.
    const c=this.ctx,sr=Math.min(24000,c.sampleRate),beat=60/104,bars=32,N=Math.round(bars*4*beat*sr);
    const buffer=c.createBuffer(1,N,sr),out=buffer.getChannelData(0),rhythm=new Float32Array(N),strikes=[],tau=Math.PI*2;
    const hz=m=>440*2**((m-69)/12);
    const tone=(b,len,m,amp,kind)=>{
      const start=Math.round(b*beat*sr),n=Math.min(N-start,Math.round(len*beat*sr)),f=hz(m),life=n/sr;
      if(n<=0)return;
      const percussive=kind==='drum'||kind==='snare'||kind==='metal',bus=percussive?rhythm:out;
      if(kind==='drum'||kind==='snare')strikes.push(start);
      for(let i=0;i<n;i++){
        const t=i/sr,p=tau*f*t,remain=life-t;let e=0,v=0;
        if(kind==='sub'){
          e=Math.min(1,t/.009,remain/.042)*(.56+.44*Math.exp(-t*8));
          // Gated bass at an audible octave, with body on small phone speakers.
          v=.37*Math.sin(p)+.34*Math.sin(2*p)+.20*Math.sin(3*p)+.09*Math.sin(4*p)
        }else if(kind==='drum'){
          e=Math.min(1,t/.0025,remain/.045)*Math.exp(-t*7.2);
          const sweep=tau*(54*t+72*(1-Math.exp(-t*24))/24);
          const mallet=(.46*Math.sin(tau*476*t)+.34*Math.sin(tau*731*t)+.20*Math.sin(tau*1129*t))*Math.exp(-t*32);
          v=.66*Math.sin(sweep)+.13*Math.sin(2*sweep)+.64*mallet
        }else if(kind==='snare'){
          e=Math.min(1,t/.0025,remain/.05)*Math.exp(-t*9.2);
          // Deep resonant membrane, plus a dry wooden knock in the mobile speaker band.
          // The inharmonic attack dies in tens of ms; no continuous hiss/noise.
          const shell=tau*(152*t+37*(1-Math.exp(-t*23))/23);
          const knock=(.35*Math.sin(tau*492*t)+.30*Math.sin(tau*816*t)+.22*Math.sin(tau*1181*t)+.13*Math.sin(tau*1547*t))*Math.exp(-t*24);
          v=.52*Math.sin(shell)+.18*Math.sin(shell*1.55)+.09*Math.sin(shell*2.12)+.94*knock
        }else if(kind==='metal'){
          // Short low passed-sounding resonances, not a hiss.
          e=Math.min(1,t/.009,remain/.06)*Math.exp(-t*10);
          v=.67*Math.sin(p)+.22*Math.sin(p*1.49)+.08*Math.sin(p*2.15)+.03*Math.sin(p*3.23)
        }else if(kind==='pulse'){
          e=Math.min(1,t/.032,remain/.12)*Math.exp(-t*1.8);
          v=.72*Math.sin(p+.32*Math.sin(p*2)*Math.exp(-t*3))+.19*Math.sin(2*p)+.09*Math.sin(3*p)
        }else if(kind==='glass'){
          e=Math.min(1,t/.021,remain/.14)*Math.exp(-t*2.4);
          v=.83*Math.sin(p+.27*Math.sin(2*p)*Math.exp(-t*5))+.14*Math.sin(2.01*p)+.03*Math.sin(3*p)
        }else{
          e=Math.min(1,t/.31,remain/.43);
          v=.79*Math.sin(p+.08*Math.sin(tau*.23*t))+.15*Math.sin(2*p)+.06*Math.sin(p*.997)
        }
        bus[start+i]+=v*Math.max(0,e)*amp
      }
    };
    // F-sharp centre with a flattened second, tritone and minor-third answers.
    // 3+3+2 cell in bass; the four-note motif changes spacing and register, rather than a constant arpeggio.
    const harmony=[
      [30,42,49,55],[31,43,50,54],[30,42,48,57],[28,40,47,54],
      [33,45,52,55],[36,48,54,57],[31,43,50,58],[30,42,49,55]
    ];
    const order=[0,0,1,1,0,1,2,3,0,1,4,0,5,5,6,6,4,4,3,3,0,1,2,5,0,1,6,0,4,3,1,0];
    const motif=[[0,1.35,54],[1.5,.65,55],[2.25,.78,61],[3.25,.62,57]];
    const answer=[[0,.78,57],[1.25,1.0,56],[2.75,.95,54]];
    const motifs=[
      motif,answer,
      [[0,.5,54],[.75,.42,55],[1.5,.9,61],[2.75,.8,64],[3.6,.32,61]],
      [[.25,1.1,57],[1.75,.82,56],[3,.87,54]],
      [[0,.85,61],[1.25,1.08,64],[2.75,.9,67]],
      [[0,.55,66],[.75,.48,64],[1.5,.86,61],[2.75,.52,57],[3.5,.4,55]],
      [[.5,.8,55],[1.75,1,61],[3,.75,54]],
      [[0,1.38,57],[1.75,1.15,55],[3.25,.65,54]]
    ];
    const phraseOrder=[0,1,0,3,0,1,2,3,0,6,4,3,4,7,5,7,6,0,2,4,0,5,2,4,5,2,6,7,4,3,6,7];
    for(let bar=0;bar<bars;bar++){
      const b=bar*4,ch=harmony[order[bar]],root=ch[0],intro=bar<4,march=bar>=4&&bar<12,hollow=bar>=12&&bar<16,brk=bar>=16&&bar<18,build=bar>=18&&bar<20,climax=bar>=20&&bar<28,ret=bar>=28;
      const air=(brk?.036:hollow?.030:climax?.022:.025)*.72;
      for(const m of ch.slice(1))tone(b,3.8,m,air,'pad');
      if(hollow||brk)tone(b+.5,2.6,ch[3]+12,.014,'pad');

      // Structural dynamics, not just transposed copies. Bass and kick leave small spaces for one another.
      let bass,drums,backbeat,percs=[];
      if(intro){
        bass=bar<2?[[0,1.08,0],[2.5,.72,0]]:[[.25,.65,0],[1.5,.58,0],[2.75,.62,5],[3.5,.38,0]];
        drums=bar<2?[0]:[0,3];backbeat=bar<2?[2.5]:[2]
      }else if(march){
        bass=bar%2?[[.25,.64,0],[1.25,.51,0],[2.25,.54,7],[3.25,.55,0]]:[[0,.62,0],[.75,.52,0],[1.5,.62,0],[2.5,.52,6],[3.25,.52,0]];
        drums=bar%2?[0,3]:[0,2.75];backbeat=[2];percs=bar%2?[3.5]:[]
      }else if(hollow){
        bass=[[0,1.55,0],[2.75,.65,5]];
        drums=[0];backbeat=bar%2?[2]:[];percs=bar%2?[3.5]:[]
      }else if(brk){
        bass=bar===16?[[0,1.60,0]]:[[.5,.78,0],[2.25,.63,0],[3.5,.35,7]];
        drums=[0];backbeat=bar===16?[]:[2];percs=bar===17?[3.25]:[]
      }else if(build){
        bass=[[0,.61,0],[.75,.39,0],[1.5,.57,0],[2.25,.39,6],[3,.42,7],[3.5,.38,0]];
        drums=[0,3];backbeat=[2];percs=bar===19?[3.65]:[]
      }else if(climax){
        bass=bar%2?[[0,.61,0],[.75,.55,0],[1.5,.61,0],[2.25,.56,7],[3,.58,0],[3.65,.3,5]]:[[.25,.52,0],[1,.38,12],[1.5,.62,0],[2.25,.48,6],[3,.64,0],[3.7,.25,7]];
        drums=bar%2?[0,3]:[0,2.75];backbeat=[2];percs=bar%2?[3.5]:[]
      }else{
        bass=bar<30?[[0,.9,0],[1.5,.78,0],[2.75,.75,5]]:[[0,1.15,0],[2.5,.82,0]];
        drums=bar<30?[0,3]:[0];backbeat=[2];percs=[]
      }
      const bassAmp=(climax?.163:build?.154:march?.151:brk?.113:hollow?.105:.128)*.72;
      for(const [at,len,n] of bass)tone(b+at,len*.78,root+12+n,bassAmp,'sub');
      const kickAmp=climax?.218:build?.204:march?.198:brk?.133:hollow?.154:.173;
      for(const at of drums)tone(b+at,.66,31,kickAmp,'drum');
      for(const at of backbeat)tone(b+at,.55,50,climax?.183:build?.170:hollow?.118:.158,'snare');
      for(const at of percs)tone(b+at,.29,49,climax?.032:.023,'metal');
      if(bar%4===3&&bar<28)tone(b+3.45,.42,37,.038,'metal');

      const trans=root-30,phrase=motifs[phraseOrder[bar]],melodicKind=hollow||brk||intro?'glass':'pulse';
      for(const [at,len,n] of phrase){
        const amp=climax?.059:build?.050:hollow?.046:brk?.042:.050;
        tone(b+at,Math.min(len,4-at),n+trans,amp,melodicKind);
        if(climax&&bar%2===0)tone(b+at+.08,Math.min(len*.70,3.92-at),n+trans+12,.024,'glass');
      }
      // A contrasting slower upper-register answer enters at the bridge, then resolves in the return.
      if(hollow||brk)tone(b+1.75,1.9,root+33+(bar%2?0:3),.028,'glass');
      if(build||climax)tone(b+2.7,.83,root+31+(bar%4===3?2:0),.029,'glass');
      yield; // only one bar per idle slice, shared with the synchronous fallback
    }
    // Duck the melodic bus on each drum strike, not the other way round. Dry percussion
    // is kept out of the echo so each deliberate slow hit can be heard on a small speaker.
    const duck=new Float32Array(N);duck.fill(1);const lead=Math.round(sr*.012),release=Math.round(sr*.168);
    for(const strike of strikes){for(let j=-lead;j<=release;j++){
      const i=(strike+j+N)%N,u=j<0?(-j/lead):j/release;
      const level=.43+.57*(u*u*(3-2*u));duck[i]=Math.min(duck[i],level)
    }}
    const dry=new Float32Array(out),echo=Math.round(sr*beat*.75),echo2=Math.round(sr*beat*1.5);
    let peak=0;for(let i=0;i<N;i++){
      const fade=Math.min(1,i/(sr*.035),(N-1-i)/(sr*.035));
      const music=dry[i]+.10*dry[(i-echo+N)%N]+.030*dry[(i-echo2+N)%N];
      const mix=music*duck[i]+rhythm[i];
      // Gentle soft peak control gives punchy drum attacks headroom without raising the bus.
      out[i]=mix/(1+Math.abs(mix)*1.8)*fade;
      peak=Math.max(peak,Math.abs(out[i]));if(i%131072===131071)yield
    }
    // Preserve the prior output gain; reductions are not undone by normalization.
    const gain=Math.min(2.15,.46/Math.max(peak,.01));for(let i=0;i<N;i++){out[i]*=gain;if(i%131072===131071)yield}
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
  setScene(scene){if(scene===this.scene)return;this.scene=scene;if(scene!=='settings')this.previewUntil=0;if(!this.ctx)return;const t=this.ctx.currentTime;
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
    if(kind!=='charge'&&kind!=='spit')return false;
    const now=c.currentTime;if(now<(this.cueUntil[kind]??0))return false;
    this.cueUntil[kind]=now+.22;
    const gain=Math.max(.48,1-Math.max(0,distance)/700),t=o=>this.tone({...o,vol:o.vol*gain}),h=o=>this.hiss({...o,vol:o.vol*gain,startOffset:0});
    if(kind==='charge'){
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

  play(name){const t=(o)=>this.tone(o),h=(o)=>this.hiss(o);switch(name){
    case 'click':t({f:640,to:480,len:.055,vol:.045,bus:'ui',type:'triangle'});break;
    case 'start':t({f:98,to:196,len:.35,vol:.09,bus:'ui',type:'triangle'});t({f:294,to:392,len:.2,vol:.03,delay:.1,bus:'ui'});break;
    case 'rifle':h({len:.09,vol:.09,f:1800});t({f:210,to:65,len:.105,vol:.10,type:'triangle'});t({f:1050,to:350,len:.06,vol:.025,type:'sine'});break;
    case 'shotgun':h({len:.17,vol:.15,f:1100});t({f:145,to:43,len:.18,vol:.16,type:'triangle'});h({len:.07,vol:.035,f:2900,delay:.15});break;
    case 'impact':h({len:.065,vol:.035,f:740});t({f:130,to:72,len:.075,vol:.025,type:'triangle'});break;
    case 'wall':h({len:.09,vol:.037,f:2800});t({f:830,to:310,len:.075,vol:.02,type:'triangle'});break;
    case 'kill':h({len:.18,vol:.055,f:520});t({f:160,to:45,len:.17,vol:.05,type:'sine'});break;
    case 'hurt':h({len:.14,vol:.10,f:280});t({f:95,to:35,len:.24,vol:.14,type:'triangle'});break;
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
