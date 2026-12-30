'use strict';
// 五滴檐雨共用一条时钟。暂离画卷或打开纹谱时，落珠、音序与游鱼同时暂停。
function createRainMusic(audio, quiet, splash) {
  const notes = [392,440,493.88,587.33,659.25];
  const colors = ['#ff7392','#ffc36a','#89ffe2','#8fddff','#ff9abb'];
  const keys = notes.map((freq,i)=>({
    freq, x:312+i*84, y:163+(i%2)*6, land:[342,353,365,353,342][i],
    color:colors[i], at:-10
  }));
  const anchors = keys.map(({x,y},i)=>['pearl'+i,'拨雨珠 · '+'宫商角徵羽'[i],x,y,.34,43]);
  const drops=[],phrase=[],queue=[],wake=[];
  let clock=0, lastKey=-1, playingUntil=-1, bait=null;
  function reset(){
    clock=0;lastKey=-1;playingUntil=-1;bait=null;
    drops.length=phrase.length=queue.length=wake.length=0;
    keys.forEach(k=>k.at=-10);
  }
  function sound(i,echo){
    const k=keys[i];
    k.at=clock;
    audio?.playStreamNote(k.freq,(k.x-480)/290,echo?'guqin':'chime',echo ? .045 : .053);
    if(quiet)splash(k.x,k.land);
    else drops.push({key:k,start:clock});
  }
  function pluck(i){
    if(!keys[i]||clock-keys[i].at<.075)return;
    playingUntil=-1;queue.length=0;
    if(phrase.length && clock-phrase[phrase.length-1].at>2.4)phrase.length=0;
    phrase.push({i,at:clock});
    if(phrase.length>12)phrase.shift();
    sound(i,false);
  }
  function replay(){
    queue.length=0;
    const tune=phrase.length?phrase:[0,2,1,3,4,2].map((i,n)=>({i,at:n*.28}));
    for(const n of tune)queue.push({i:n.i,at:clock+n.at-tune[0].at});
    playingUntil=queue[queue.length-1].at+.87;
  }
  function sweep(x,y){
    if(y<125||y>211||x<276||x>684){lastKey=-1;return}
    const i=clamp(round((x-312)/84),0,4);
    if(i===lastKey)return;
    // 快划时在相邻两次指针采样间补齐穿过的雨珠。
    if(lastKey>=0){
      const step=Math.sign(i-lastKey);
      for(let j=lastKey+step;j!==i;j+=step)pluck(j);
    }
    pluck(i);
    lastKey=i;
  }
  function attract(x,y){
    bait={x:clamp(x,286,656),y:clamp(y,307,384),until:clock+1.55};
    if(quiet)return;
    const prev=wake[wake.length-1];
    if(prev&&hypot(x-prev.x,y-prev.y)<4)return;
    wake.push({x,y,at:clock});
    if(wake.length>64)wake.shift();
  }
  function release(){
    lastKey=-1;
    if(bait)bait.until=clock+1.3;
  }
  function tick(dt){
    clock+=dt;
    while(queue.length&&queue[0].at<=clock)sound(queue.shift().i,true);
    while(drops.length&&clock-drops[0].start>=.48){
      const k=drops.shift().key;
      splash(k.x,k.land,k.color);
    }
    while(wake.length&&clock-wake[0].at>.84)wake.shift();
    if(bait&&clock>bait.until)bait=null;
  }
  function draw(c,t,hover){
    c.save();
    keys.forEach(({x,y,color,at},i)=>{
      const age=clock-at, pulse=1-smooth(age/.68);
      const active=hover==='pearl'+i||pulse>.2;
      const py=round(y+(quiet?0:1.3*sin(t*2.4+i)+pulse*4*sin(age*20)));
      if(!quiet&&pulse>0){
        for(let j=0;j<9;j++){
          const a=tau*j/9,rad=8+19*(1-pulse);
          c.globalAlpha=pulse;
          const px=x+rad*cos(a),sy=py+rad*sin(a);
          line(c,px,sy,px+4*cos(a),sy+4*sin(a),color);
          dot(c,px,sy,'#fffcd9',2);
        }
        c.globalAlpha=1;
      }
      line(c,x,145,x,py-5,'#bd884a');
      diamond(c,x,147,2,'#ffce74');
      pixelGlow(c,x,py,23,24,color+'c9',6,1.52,.39+.61*Number(active));
      const w=active?6:5;
      poly(c,[x,py-10,x-w,py,x+w,py],color);
      oval(c,x,py+1,w,w,'#452337');
      oval(c,x,py,w-1,w,color);
      oval(c,x,py+1,w-2,w-2,'#fff9d2');
      dot(c,x-1,py-4,'#ffffff',2);
      if(active)gleam(c,x+3,py-3,3,'#ffffe0');
    });
    for(const {key:k,start} of drops){
      const f=clamp((clock-start)/.48),y=k.y+(k.land-k.y)*f*f;
      for(let j=0;j<20;j++){
        const a=j/20;
        c.globalAlpha=(1-a)**2;
        rect(c,k.x+sin(a*8)*a*3,y-a*(y-k.y),1,2+f*8,k.color);
      }
      c.globalAlpha=1;
      pixelGlow(c,k.x,y,22,29,k.color+'c5');
      diamond(c,k.x,y,3,k.color);
      gleam(c,k.x,y,2,'#fffedf');
    }
    c.restore();
  }
  function surface(c){
    c.save();
    for(let i=1;i<wake.length;i++){
      const p=wake[i-1],q=wake[i];
      if(hypot(q.x-p.x,q.y-p.y)>55)continue;
      const f=clamp((clock-p.at)/.84);
      c.globalAlpha=(1-f)**1.4;
      for(const s of [-1,1])line(c,p.x,p.y+s*f*11,q.x,q.y+s*f*11,s<0?'#ffd187':'#82faff');
      if(i%4===0)gleam(c,p.x,p.y,2,'#fff6bd');
    }
    if(bait&&!quiet){
      c.globalAlpha=clamp((bait.until-clock)*2);
      pixelGlow(c,bait.x,bait.y,39,18,'#ffbc439c');
      gleam(c,bait.x,bait.y,3,'#fffcd4');
    }
    c.restore();
  }
  return {anchors,reset,pluck,replay,sweep,release,attract,tick,draw,surface,
    get lure(){return quiet?null:bait},
    get state(){return {phrase:phrase.map(n=>n.i),echo:clock<playingUntil,luring:!!bait}}};
}
