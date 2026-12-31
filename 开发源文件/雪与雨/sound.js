let audio,noiseSample,bus,music=true;
function listen(){
 if(!music||!window.AudioContext)return false;
 if(!audio){
  audio=new AudioContext();
  noiseSample=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
  let samples=noiseSample.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 if(!bus){bus=audio.createGain();bus.gain.value=.7;bus.connect(audio.destination)}
 if(audio.state==='suspended')audio.resume();
 return true;
}
function hush(){
 endStreet();
 if(!bus)return;
 bus.gain.setTargetAtTime(.00001,audio.currentTime,.009);
 const old=bus;bus=null;setTimeout(()=>old.disconnect(),80);
}
function connect(src,at,duration,strength,pan=0,attack=.013){
 let a=audio.createGain();a.gain.setValueAtTime(.00001,at);
 a.gain.exponentialRampToValueAtTime(strength,at+attack);
 a.gain.exponentialRampToValueAtTime(.00001,at+duration);
 const p=audio.createStereoPanner();p.pan.value=clamp(rain?pan:-pan,-1,1);
 src.connect(a);a.connect(p);p.connect(bus)
}
function tone(freq,delay=0,amp=.075,len=1.9,pan=0,end=freq,attack=.013){
 if(!listen())return;
 const at=audio.currentTime+delay,o=audio.createOscillator();
 o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(end,at+len*.53);
 connect(o,at,len,amp,pan,attack);o.start(at);o.stop(at+len+.01)
}
function note(f,delay=0,amp=.088,len=2.4,pan=0){
 tone(f,delay,amp,len,pan);
 tone(f*2.004,delay,amp*.28,len*.55,pan);
 tone(f*3.987,delay,amp*.105,len*.31,pan)
}
function rustle(freq,length,level,delay=0,pan=0){
 if(!listen())return;
 let n=audio.createBufferSource(),f=audio.createBiquadFilter(),at=audio.currentTime+delay;
 n.buffer=noiseSample;n.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=.68;
 n.connect(f);connect(f,at,length,level,pan,length*.15);n.start(at);n.stop(at+length+.01)
}
function twitter(pan,offset=0){
 for(let [d,f,end,len] of [[0,1700,2370,.145],[.13,2170,1350,.18],[.38,1530,2580,.17],[.48,2310,1910,.18]])tone(f,offset+d,.044,len,pan,end,.036)
}
function droplet(i,delay=0){
 const pan=i*.31-.62,f=[293.66,329.63,369.99,440,493.88][i];
 tone(1.32*f,delay,.088,.109,pan,f*3.01,.008);
 note(f,delay,.094,1.4,pan);tone(f*2,delay+.09,.014,1.2,pan)
}
if(!host)$('sound').onclick=()=>{
 music=!music;$('sound').setAttribute('aria-pressed',music);
 if(!music)hush();else{awakenStreet();note(587);note(880,.15)}
};
// Separate the deep resonance of the wet street from the bright, almost glassy roof drips.
function slateNote(i){
 const n=[293.66,329.63,369.99,440,493.88][i]*.5,p=-.48+i*.21;
 tone(n,0,.158,1.65,p,n,.014);
 tone(n*2,0,.076,.96,p);
 tone(n*2.91,0,.035,.42,p);
 tone(n*1.84,.01,.066,.138,p,n*3.38,.005);
 rustle(830,.32,.065,.009,p)
}
let mist=null;
function awakenStreet(){
 if(!rain||!music||mist||!listen())return;
 const g=audio.createGain();g.gain.setValueAtTime(.0001,audio.currentTime);g.gain.setTargetAtTime(.047,audio.currentTime,.68);g.connect(bus);
 const loops=[];
 for(const [rate,fq,pan] of [[.872,780,-.57],[1.247,2250,.63],[.58,5080,-.06]]){
  const n=audio.createBufferSource(),f=audio.createBiquadFilter(),s=audio.createStereoPanner();s.pan.value=pan;
  n.buffer=noiseSample;n.loop=true;n.playbackRate.value=rate;
  f.type='bandpass';f.frequency.value=fq;f.Q.value=1.1;n.connect(f);f.connect(s);s.connect(g);n.start(0);loops.push(n)
 }
 mist={g,loops}
}
function endStreet(){
 if(mist){const m=mist;mist=null;
  m.g.gain.setTargetAtTime(.00001,audio.currentTime,.016);
  m.loops.forEach(n=>n.stop(audio.currentTime+.13))
 }
}
