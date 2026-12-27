'use strict';

// 卷二的鸟、鹿与游人有各自的关节和关键帧，枝、爪、绶带共用落脚坐标。
// poly clips negative scanlines before the canvas transform. Offset local
// sprite coordinates into the buffer, then undo that offset at draw time.
function gardenFill(ctx,points,color){
  const offset=40;
  ctx.save();ctx.translate(0,-offset);
  poly(ctx,points.map((v,i)=>i%2?v+offset:v),color);
  ctx.restore();
}
const deerBuf=sheet(76,60);

function gardenDeer(c,x,y,travel,time){
  const g=deerBuf,ink='#402031',umber='#863832',russet='#bd542c',coat='#df803b',rim='#ffbc60',milk='#ffedba';
  g.clearRect(0,0,76,60);g.save();g.translate(36,51);
  const walk=smooth(travel*15)*smooth((1-travel)*15),phase=travel*6*tau;
  const bob=round(walk*sin(2*phase)),dip=smooth((travel-.88)/.12)*(.88+.09*sin(time*1.8));
  const p=(color,...v)=>gardenFill(g,v,color);
  oval(g,0,0,20,2,'#32163369');
  for(const far of [true,false])for(const rear of [true,false]){
    const a=phase+(rear?2.3:0)+(far?PI:0),h=(rear?10:-9)+(far?-2:1),
      k=h+(rear?4:-1)+round(2*cos(a)*walk),foot=h+(far?-3:2)+round(4*cos(a)*walk),
      floor=-round(4*max(0,sin(a))*walk),tone=far?umber:coat;
    p(far?umber:russet,h-4,-21+bob,h+4,-21+bob,k+1,-10,k-1,-10);
    path(g,[h,-20+bob,k,-10,foot,floor-1],tone,2);
    line(g,k-1,-10,foot-1,floor-2,far?ink:rim);
    rect(g,foot-2,floor-1,3,2,ink);
  }
  g.translate(0,bob);
  p(ink,9,-25,19,-31,17,-24,12,-20);
  line(g,12,-24,18,-29,milk,3);
  oval(g,0,-21,16,8,ink);oval(g,0,-21,15,7,russet);
  oval(g,1,-22,14,6,coat);oval(g,11,-22,4,5,milk);
  oval(g,9,-23,5,5,coat);
  path(g,[-13,-25,-5,-28,8,-28,13,-26],rim);
  path(g,[-9,-16,-4,-15,4,-16,8,-18],milk,2);
  for(const [u,v] of [[-7,-24],[-3,-25],[2,-25],[7,-25],[10,-23],[-5,-21],[0,-22],[5,-22],[8,-20],[-2,-19],[4,-19]])rect(g,u,v,2,1,milk);
  g.translate(-10,-21);g.rotate(-dip);
  p(umber,6,0,0,-13,-6,-17,-8,-13,-5,3,0,6);
  p(coat,5,0,-1,-14,-6,-15,-6,-8,-3,3,0,4);
  path(g,[-7,-13,-6,-6,-4,2],milk,2);
  g.translate(-5,-14);g.rotate(-.06*sin(time*2)-dip*.42);
  for(const side of [-1,1]){
    const e=side>0?9:-5;
    p(ink,-1,-2,e,-10,e,-5,2,0);line(g,0,-2,e,-8,rim,2);
    line(g,0,-2,e*.75,-6,russet);
  }
  oval(g,-2,-1,6,5,ink);oval(g,-2,-1,5,4,coat);
  p(umber,-6,-3,-12,2,-10,5,-2,3,1,0);
  p(rim,-6,-3,-11,2,-8,3,-2,0);
  path(g,[-10,4,-6,4,-2,2],milk);
  oval(g,-11,2,2,1,ink);oval(g,-4,-1,2,2,ink);dot(g,-5,-2,'#fff');
  line(g,-5,-4,-2,-4,milk);
  g.restore();c.drawImage(g.canvas,round(x)-36,round(y)-51);
}
function createGardenLady(){
  const l=GARDEN_LADY, gown=gardenSprite('lady');
  const g=sheet(105,126);
  const blush='#ed7f7b', gold='#f4af5c', pearl='#ffedbe', ink='#3c1e32';

  // Free end of the silk stole. Each fold lags the shoulder a little more.
  function stole(phase,fan){
    const knots=[[36,46,2.1],[31,50,2.5],[22,53,2.9],[17,58,3.6],
      [15,63,2.7],[14,69,2.5],[11,73,3.1],[5,77,2.6],[1,79,.4]];
    const points=knots.map(([x,y,w],i)=>{
      const s=i/(knots.length-1);
      return [x+s*(2.4*sin(phase*2.1-5*s)-1.5*fan),y+s*(3.6*cos(phase*2.1-5*s)+2*fan),w];
    });
    for(const [offset,width,col] of [[0,1,'#622041'],[-.05,.76,'#b7375a'],[.24,.49,'#e8566c'],[.52,.18,'#ff9e79']]){
      for(let i=1;i<points.length;i++){
        const [x,y,w]=points[i-1], [u,v,h]=points[i],n=Math.ceil(hypot(u-x,v-y)*1.5);
        for(let k=0;k<n;k++){
          const t=k/n, r=w+(h-w)*t;
          const dy=offset*r*cos(i*.98+t);
          oval(g,round(x+(u-x)*t),round(y+(v-y)*t+dy),max(0,round(width*r*.72)),max(0,round(width*r)),col);
        }
      }
    }
  }

  function silkFan(wave){
    const fx=l.fanX+round(4*wave),fy=l.fanY+round(1.5*wave*wave);
    const rx=7-round(abs(wave)*2);
    // Thumb is the pivot. A narrow crescent on the far rim catches the sunset.
    line(g,68,38,fx,fy+4,'#7b3932',2);
    line(g,68,37,fx,fy+4,gold);
    oval(g,fx,fy,rx,7,'#924940');
    oval(g,fx,fy,rx-1,6,'#d2955a');
    oval(g,fx,fy,rx-1,5,'#f5ca8e');
    oval(g,fx,fy-1,rx-2,4,'#ffdeae');
    path(g,[fx-1,fy+5,fx,fy+2,fx+2,fy,fx+2,fy-3],'#8a4743');
    path(g,[fx,fy+2,fx-2,fy+1,fx-3,fy-1],'#a2573e');
    for(const [dx,dy] of [[-3,0],[2,-2],[1,2]]){
      const x=fx+round(dx*rx/7);
      dot(g,x,fy+dy,'#af3444',2);
      dot(g,x-1,fy+dy,blush);
      dot(g,x,fy+dy-1,'#ec9377');
      dot(g,x,fy+dy,pearl);
    }
    rect(g,fx-2,fy-7,5,1,'#edb26a');
    dot(g,fx+rx-1,fy-3,pearl);
    rect(g,66,37,4,1,'#f9bb90');dot(g,69,36,pearl);
  }

  return (c,phase,fan)=>{
    g.clearRect(0,0,g.canvas.width,g.canvas.height);
    g.save();g.translate(9,4);
    glow(g,46,106,44,6,'#371731b3');
    oval(g,51,107,25,1,'#3a1c36a6');
    // Suspended gold chains behind the chignon, above the loose hair.
    for(const [x,y] of [[38,25],[40,22]]){
      const u=x+round(1.1*sin(phase*2.15)+fan);
      line(g,x,14,u,y,ink,2);
      line(g,x,14,u,y,'#c77748');
      dot(g,u,y-3,gold);rect(g,u-1,y,2,2,'#dd4e51');dot(g,u,y,pearl);
    }
    g.drawImage(gown,0,0);
    stole(phase,fan);
    // Eyelashes, lip, flowers and the fine gold edging are only one pixel wide.
    rect(g,55,21,2,1,ink);dot(g,57,20,'#804142');
    dot(g,54,22,'#f8a18a');dot(g,56,23,'#db6762');
    dot(g,48,21,gold);dot(g,48,22,pearl);
    path(g,[40,13,44,10,49,6],gold);
    for(const [x,y] of [[39,13],[45,8],[49,5]]){
      rect(g,x-1,y,3,1,'#ff9c8d');rect(g,x,y-1,1,3,'#ffd3aa');dot(g,x,y,pearl);
    }
    silkFan(fan);
    g.restore();
    c.drawImage(g.canvas,l.x-9,l.y-4);
  };
}

function createGarden(audio, onPair, quiet) {
  const art=createGardenArt();
  const scroll=gardenScroll();
  const lady=createGardenLady(), l=GARDEN_LADY;
  const bluePerched=gardenSprite('bluePerched');
  const poses=(name,count)=>Array.from({length:count},(_,i)=>gardenSprite(name+i));
  const pondKoi=poses('pondKoi',7);
  const greenRest=poses('jadeRest',12), greenWings=poses('jadeFly',16), greenBrake=poses('jadeBrake',5);
  const r=createRng(206805);
  const flakes=Array.from({length:44},()=>({
    x:r.I(137,507), y:r.I(101,210), phase:r.rand(), roll:r.R(0,tau),speed:r.R(.065,.134),
    color:r.pick(['#ffcfb7','#ffc0a5','#f69296','#ffe4bd','#ffbcba'])
  }));
  const shimmers=Array.from({length:102},()=>[r.I(392,686),r.I(293,403),r.R(0,tau),r.I(1,8)]);
  const perches=[[400,219],[484,219]];
  const anchors=[
    ['branch','轻点空枝，引来另一只鸟',484,213,.46,78],
    ['song','听枝头鸟鸣',400,204,.46,61],
    ['bloom','摇落一阵花雨',285,140,.46,105],
    ['fan','轻摇团扇',l.x+l.fanX,l.y+l.fanY,.63,68],
    ['pond','轻点池水，看锦鲤',523,362,.04,68],
    ['hallLamp','点亮或熄灭水榭宫灯',689,261,-.24,62]
  ];
  const flight=2.32;
  let t=0, launched=-100, paired=false, light=true, rain=[], rings=[];
  let call=-99, fan=-99, lastBloom=-99, answer=-99;
  const flying=()=>launched>=0&&!paired;
  function reset() {
    t=0;launched=-100;paired=false;light=true;rain=[];rings=[];
    call=fan=lastBloom=answer=-99;
  }
  function petals(x,y,n) {
    const rand=createRng(round(t*130)+x);
    for(let i=0;i<n;i++){
      const f=rand.pick(flakes);
      const petal={...f,x:x+rand.I(-27,29),y:y+rand.I(-15,16),
        start:t+rand.R(0,.56),dx:rand.R(-33,92),dy:rand.I(88,169),duration:rand.R(2.2,4.4)};
      // Only a few blossoms reach open water. The rest vanish into the shrubs.
      if(x>466 && i<3 && !quiet) {
        petal.pond=true;
        petal.dx=rand.I(487,568)-petal.x;
        petal.dy=rand.I(327,385)-petal.y;
        petal.duration=2.15+i*.53;
      }
      rain.push(petal);
    }
    rain=rain.slice(-90);
  }
  function ripple(x,y,fish=true){
    rings.push({x,y,born:t,fish,scale:clamp((y-295)/107,.53,1)*(fish?1:.47)});
    rings=rings.slice(-6);
    if(fish)audio.playInteraction('lake',clamp((x-486)/164,-1,1));
  }
  function activate(id,x,y) {
    if(id==='branch'){
      if(flying())return;
      if(paired){
        call=t;answer=t+.59;
        audio.playBirds('pair');
        petals(496,211,9);
      }else{
        call=launched=t;
        audio.playBirds('call');
      }
    }else if(id==='song'){
      if(t-call<.55)return;
      call=t;answer=paired?t+.59:-99;
      audio.playBirds(paired?'pair':'call');
    }else if(id==='bloom'||id==='fan'){
      if(id==='fan')fan=t;
      lastBloom=t;
      petals(id==='fan'?368:285,id==='fan'?146:128,id==='fan'?20:40);
      audio.playInteraction('tree');
    }else if(id==='pond'){
      ripple(x??523,y??362);
    }else if(id==='hallLamp'){
      light=!light;audio.playInteraction('lamp');
    }
  }
  function tick(dt){
    t+=dt;
    if(flying()&&t-launched>=(quiet?.32:flight)){
      paired=true;
      launched=t-flight;
      answer=t;
      petals(492,211,quiet?4:22);
      audio.playBirds('answer');
      onPair();
    }
    rain=rain.filter(f=>{
      if(t<f.start+f.duration)return true;
      if(f.pond)ripple(f.x+f.dx,f.y+f.dy,false);
      return false;
    });
    rings=rings.filter(w=>t-w.born<2.45);
  }
  function water(c) {
    const clock=quiet?0:t;
    for(const [x,y,p,w] of shimmers) {
      const a=sin(clock*2.5+p);
      if(a<.2)continue;
      c.save();c.globalAlpha*=.25+.75*max(0,1-abs(x-556)/110);
      rect(c,x+sin(p+clock)*5,y,w*a,1,abs(x-556)<27?'#fff1bcbb':'#f6bd917d');c.restore();
    }
    if(light){
      const pulse=.85+.15*sin(clock*3.1);
      pixelGlow(c,644,328,36,24,'#ff9a3e38',6,1.8,pulse);
      for(let j=0;j<18;j++){
        const u=j/17,ry=round(304+u*58);
        const sway=sin(clock*2.4+j*1.17)*(1.6+u*2.4);
        const w=round((11-u*5)+sin(clock*3.4+j)*2);
        c.globalAlpha=(.52-.28*u)*pulse;
        rect(c,round(646+sway-w/2),ry,max(2,w),1,j%3===0?'#ffe59a':'#ff9d4c');
      }
      c.globalAlpha=1;
    }
    for(let i=0;i<28;i++) {
      const x=438+((i*101+clock*2.8)%240),y=330+(i*59%76);
      rect(c,x,y+sin(clock*2+i),i%3+1,1,i%2?'#ffbaa0':'#e6857f');
    }
    for(const w of rings) {
      const dt=t-w.born,s=smooth(dt/2.45);
      c.save();c.globalAlpha*=1-s;
      if(w.fish){
        const dir=w.x<550?1:-1;
        const x=round(w.x+dir*(dt*35-22)),y=round(w.y+5*sin(dt*3));
        c.save();c.translate(x,y);c.scale(dir,1);
        const flip=round(sin(dt*14)*3);
        c.drawImage(pondKoi[flip+3],-19,-9);c.restore();
      }else{
        rect(c,w.x+dt*2,w.y+sin(dt*4),4,1,'#ffa29a');
        dot(c,w.x+1+dt*2,w.y-1+sin(dt*4),'#ffe0b2',2);
      }
      for(let k=0;k<(w.fish?3:2);k++) {
        const a=dt-k*.23;
        if(a<0)continue;
        const radius=(a*27+4)*w.scale;
        for(let i=0;i<66;i++){
          const v=i*.095;
          if(sin(i*.56+k*2)<-.3)continue;
          rect(c,w.x+cos(v)*radius,w.y+sin(v)*radius*.28,2,1,i%5===0?'#fff3bb':'#ffd29396');
        }
      }
      c.restore();
    }
  }
  // 青鸟和红绳在同一张像素画稿中。蓝鸟始终独立静止。
  function greenLanding(c,bend){
    const [x,y]=perches[1], vocal=t-answer;
    const singing=!quiet&&vocal>=0&&vocal<.72;
    const chirp=singing&&sin(vocal*24)>.08;
    const nod=!quiet&&((t+2.32)%5.4<.42||t-launched-flight<.23);
    c.save();c.translate(x,y+round(bend));
    const sway=quiet?0:round(sin(3.1*t+.6*sin(1.3*t)));
    const pose=Number(nod)+2*Number(chirp)+(sway<0?4:sway>0?8:0);
    c.drawImage(greenRest[pose],-42,-75);
    const alpha=c.globalAlpha;
    if(singing)for(let k=0;k<2;k++){
      const u=clamp((vocal-k*.19)/.51),d=-round(27+u*10);
      c.globalAlpha=alpha*sin(u*PI)*.88;
      path(c,[d,-33,d-2,-31,d-2,-27,d,-25],'#fff1ad');
    }
    c.restore();
  }
  function fly(c){
    if(!flying()||quiet)return;
    const u=clamp((t-launched-.32)/(flight-.32));
    if(!u)return;
    const w=1-(1-u)**1.55;
    const [xEnd,yEnd]=perches[1];
    const x=round(727+(xEnd-727)*w);
    const y=round(176+(yEnd-176)*u-91*sin(PI*u)+sin(u*PI*6)*4);
    const scale=.38+.62*smooth(u);
    const cycle=u*6.75+u*u*.56;
    const wing=round(cycle*greenWings.length)%greenWings.length;
    // 最后 0.1 秒伸爪、收翅，俯角回正，爪尖接到枝条的弹性支点。
    const brake=clamp((u-.95)/.05);
    const sprite=brake>0?greenBrake[min(greenBrake.length-1,floor(brake*greenBrake.length))]:greenWings[wing];
    const pitch=-Math.atan2(43-91*PI*cos(PI*u),325)*.48*(1-smooth((u-.83)/.17));
    c.save();c.globalAlpha*=smooth(u/.1);
    c.translate(x,y);c.scale(scale,scale);
    c.translate(0,-21);c.rotate(pitch);c.translate(0,21);
    c.drawImage(sprite,-42,-75);
    c.restore();
  }
  function sprinkle(c,waterDrops){
    if(!waterDrops&&!quiet)for(const f of flakes){
      const u=(t*f.speed+f.phase)%1;
      const x=f.x+u*94+17*sin(u*9+f.roll),y=f.y+u*188+sin(t*1.1+f.roll)*3;
      if(u<.05||u>.92)continue;
      rect(c,x,y,2+cos(f.roll+t*3),1,f.color);
      if(f.phase<.47)dot(c,x+1,y+1,f.color);
    }
    for(const f of rain){
      if(!!f.pond!==waterDrops)continue;
      const u=(t-f.start)/f.duration;
      if(u<0)continue;
      const x=f.x+u*f.dx+(quiet?0:sin(u*11+f.roll)*9*(waterDrops?sin(u*PI):1));
      const y=f.y+f.dy*(u*.59+.41*u*u);
      c.save();if(!waterDrops)c.globalAlpha*=1-smooth((u-.8)/.2);
      rect(c,x,y,2+sin(u*30+f.roll),2,f.color);
      dot(c,x+1,y-1,'#ffe3bf');c.restore();
    }
  }
  function render({ctx,onCard,onCardCtx,clipContours,hover,guides,study}) {
    const clock=quiet?0:t;
    const a=art;
    ctx.save();clipContours(ctx);
    const panel=(layer,d,y)=>onCard(d,y,c=>c.drawImage(layer.canvas,0,0));
    panel(a.hills,-.96,283);panel(a.city,-.64,286);
    onCard(.04,408,c=>{c.drawImage(a.lake.canvas,0,0);water(c)});
    panel(a.court,-.39,290);
    panel(a.terrace,-.14,332);
    onCard(-.24,313,c=>{
      c.drawImage(a.hall.canvas,0,0);
      for(const x of [647,733]){
        if(light) {
          pixelGlow(c,x,261,37,38,'#ff9734a0',9,2,.88+.12*sin(clock*3.6+x));
          oval(c,x,261,3,5,'#ffec92');
        }else{
          oval(c,x,261,6,7,'#8e3432');
          rect(c,x-2,255,2,13,'#b64132');
        }
      }
      if(!light)rect(c,638,242,101,51,'#30223b78');
    });
    panel(a.bridge,.025,330);
    panel(a.east,-.035,346);
    panel(a.grove,-.085,324);
    const walkT=paired?max(0,t-launched-flight-.4):0;
    const travel=quiet?Number(paired):smooth(walkT/6.4);
    onCard(-.035,336,c=>{
      gardenDeer(c,714-80*travel,336+round(2*sin(travel*PI)),travel,clock);
    });
    panel(a.west,.49,374);
    panel(a.hedge,.16,320);
    panel(a.verge,.32,348);
    panel(a.front,.84,408);
    ctx.restore();
    // The foliage is intentionally outside the landscape's sloping side mask.
    panel(a.willow,.09,344);
    onCard(.46,374,c=>{
      const dt=t-lastBloom;
      const sway=!quiet&&dt<1.6?round(2.7*sin(dt*12)*Math.exp(-2.2*dt)):0;
      if(sway){
        // Only the crown gives in the gust. The two load-bearing limbs stay put.
        c.drawImage(a.tree.canvas,0,198,960,342,0,198,960,342);
        c.save();c.transform(1,0,-sway/106,1,198*sway/106,0);
        c.drawImage(a.tree.canvas,0,0,960,198,0,0,960,198);
        c.restore();
      }else c.drawImage(a.tree.canvas,0,0);
      const age=t-launched-flight;
      const bend=!quiet&&paired&&age<1.8?round(8.3*sin(age*14)*Math.exp(-3.1*age)):0;
      c.save();
      c.transform(1,bend/64,0,1,0,-420*bend/64);
      c.drawImage(a.twig.canvas,0,0);c.restore();
      // Only the branch transform moves the blue bird. No animation clock or extra ribbon.
      c.drawImage(bluePerched,perches[0][0]-49,perches[0][1]-42);
      if(paired)greenLanding(c,bend);
      else fly(c);
      if(!paired&&!flying()&&!study&&guides){
        const p=quiet?.75:.58+.42*sin(t*3.1);
        pixelGlow(c,484,215,29,18,'#ffac389c',6,1.5,p);
        gleam(c,484,214,hover==='branch'?4:round(1+2*p),'#fff8ce');
        if(p>.6)gleam(c,492,209,1,'#fff0ba');
      }
    });
    onCard(.63,374,c=>{
      const hand=t-fan;
      lady(c,clock,!quiet&&hand<2.5?sin(hand*8)*(1-hand/2.5):0);
    });
    // 树下花石草位于根系近侧。复用展卷投影，避免为每簇小花另打一层开卷高光。
    ctx.save();clipContours(ctx);
    for(const p of a.plants)onCardCtx(ctx,p.d,p.foot,p.paint);
    ctx.restore();
    onCard(.46,374,c=>{
      sprinkle(c,false);
    });
    if(!study&&rain.some(f=>f.pond))onCard(.04,408,c=>sprinkle(c,true));
  }
  function mask(c,onCardCtx){
    const cut=(plate,d,y)=>onCardCtx(c,d,y,g=>g.drawImage(plate.canvas,0,0));
    cut(art.lake,.04,408);
    c.globalCompositeOperation='destination-out';
    cut(art.court,-.39,290);cut(art.terrace,-.14,332);cut(art.hall,-.24,313);
    cut(art.bridge,.025,330);cut(art.east,-.035,346);cut(art.grove,-.085,324);
    cut(art.willow,.09,344);cut(art.west,.49,374);cut(art.hedge,.16,320);cut(art.verge,.32,348);cut(art.front,.84,408);
    cut(art.tree,.46,374);
    for(const p of art.plants)onCardCtx(c,p.d,p.foot,p.paint);
  }
  return {
    scroll,anchors,activate,tick,reset,render,mask,groundDepth:gardenD,
    get sky(){return art.sky},
    get paired(){return paired}, get flying(){return flying()},get light(){return light},
    get age(){return t},get rings(){return rings},
    get progress(){return paired?smooth((t-launched-flight)/1.1):0},
    get state(){return {phase:paired?'paired':flying()?'flying':'waiting',light,petals:rain.length,ripples:rings.length,fanAt:fan,callAt:call}}
  };
}
