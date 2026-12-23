// Sound. Recorded and 8-bit effects, plus music that stacks up as the shift heats up (five separate parts of one loop).
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch{return d;}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const SFX=["click","select","startgame","error","clear","high","fail","losecoins","point","bigpoint","grow","noentry","power","step","v1","v2","v3","count","chips","chip1","chip2","chip3","paper","place","stamp","bag","receipt","key1","key2","lid","release","clang"];
const LAYERS=["bass","drums","arp","melody1","melody2"],LOOP=21.333333,CALM=85.423741;
let ctx=null,master,sfx,mus,noise,buf={},song=null,want=null;
export const audio={
  sound:get("topshelf-sound",true),music:get("topshelf-music",true),
  unlock(){
    if(!ctx){
      try{ctx=new(window.AudioContext||window.webkitAudioContext)();}catch{return;}
      const c=ctx.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.connect(ctx.destination);
      master=ctx.createGain();master.connect(c);master.gain.value=1;
      sfx=ctx.createGain();sfx.gain.value=this.sound?.8:0;sfx.connect(master);
      mus=ctx.createGain();mus.gain.value=this.music?.5:0;mus.connect(master);
      noise=ctx.createBuffer(1,ctx.sampleRate/2,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      const load=(n)=>fetch("snd/"+n+".mp3").then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((y,n)=>ctx.decodeAudioData(b,y,n))).then(b=>{buf[n]=b;}).catch(()=>{});
      Promise.all(SFX.map(load)).then(()=>Promise.all(LAYERS.map(l=>load("m_"+l)))).then(()=>load("m_calm")).then(()=>want&&this.play(want));
      Promise.resolve();
    }
    if(ctx.state!=="running")ctx.resume().catch(()=>{});
  },
  setSound(v){this.sound=v;put("topshelf-sound",v);if(sfx)sfx.gain.setTargetAtTime(v?.8:0,ctx.currentTime,.02);},
  setMusic(v){this.music=v;put("topshelf-music",v);if(mus)mus.gain.setTargetAtTime(v?.5:0,ctx.currentTime,.05);},
  sfx(n,{vol=1,rate=1,delay=0}={}){
    if(!ctx||!this.sound||!buf[n])return;
    const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[n];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g).connect(sfx);s.start(ctx.currentTime+delay);
  },
  tone(f,{type="square",at=0,dur=.12,vol=.05,to=0}={}){
    if(!ctx||!this.sound)return;const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g).connect(sfx);o.start(t);o.stop(t+dur+.03);
  },
  hiss({at=0,dur=.3,vol=.2,lp=1600}={}){
    if(!ctx||!this.sound)return;const t=ctx.currentTime+at,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noise;f.type="lowpass";f.frequency.value=lp;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f).connect(g).connect(sfx);s.start(t,Math.random()*.2,dur+.05);
  },
  doorbell(){this.tone(1318.5,{type:"sine",dur:.5,vol:.13});this.tone(1046.5,{type:"sine",at:.14,dur:.7,vol:.13});},
  talk(rate=1){for(let i=0;i<3;i++)this.sfx("v"+(1+Math.random()*3|0),{vol:.34,rate:rate*(.9+Math.random()*.25),delay:i*.085});},
  splash(){this.hiss({vol:.22});this.hiss({at:.08,vol:.13,lp:900});},
  // name: "shop" (layered) or "calm"
  play(name){
    want=name;if(!ctx)return;
    const parts=name==="shop"?LAYERS.map(l=>"m_"+l):["m_calm"];
    if(song?.name===name||!parts.every(p=>buf[p]))return;
    this.stop(.5);
    const t=ctx.currentTime+.06,d=name==="shop"?LOOP:CALM;
    song={name,nodes:parts.map(p=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[p];s.loop=true;s.loopStart=.2;s.loopEnd=.2+d;g.gain.value=name==="shop"?0:.0001;s.connect(g).connect(mus);s.start(t,.2);return{s,g};})};
    if(name==="calm")song.nodes[0].g.gain.setTargetAtTime(1,t,.5);else this.mix(0,false);
  },
  stop(f=.3){if(!song)return;const o=song;song=null;for(const n of o.nodes){n.g.gain.setTargetAtTime(0,ctx.currentTime,f/3);n.s.stop(ctx.currentTime+f*2);}},
  // k 0..1 through the shift; rush speeds it up; hush thins it (scale, pause)
  mix(k,rush,hush){
    if(!song||song.name!=="shop")return;
    const v=[1,.95,k>.12?.8:0,k>.28?.75:0,k>.62||rush?.75:0].map(x=>hush?x*.35:x);
    song.nodes.forEach((n,i)=>{n.g.gain.setTargetAtTime(v[i],ctx.currentTime,.4);n.s.playbackRate.setTargetAtTime(rush?1.09:1,ctx.currentTime,.5);});
  },
  suspend(){ctx?.suspend?.().catch(()=>{});},resume(){if(ctx)ctx.resume().catch(()=>{});}
};
