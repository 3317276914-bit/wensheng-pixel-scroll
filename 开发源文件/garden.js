'use strict';

// 卷二的鸟、鹿与游人有各自的关节和关键帧，枝、爪、绶带共用落脚坐标。
// 卷二梅花鹿。两组像素稿使用同一蹄底坐标。每走 16 格完成一轮步态，
// 最后 10 格加密俯身动作。蹄子触地时的坐标和行进距离一起取整。
function createGardenDeer(){
  const walking=gardenSprite('springDeerWalk'),lowering=gardenSprite('springDeerBow');
  const width=66,height=56;
  const rest=(v,base,a,b)=>v<-.59?a:v>.59?b:base;
  return (c,x,y,travel,clock)=>{
    const px=round(x),py=round(y),distance=80*travel;
    const nearBank=distance>70;
    let frame;
    if(travel<=0)frame=rest(sin(clock*2),0,32,33);
    else if(travel>=1)frame=rest(sin(clock*1.8),39,40,41);
    else if(nearBank)frame=Math.ceil((distance-70)*4)-1;
    else frame=(Math.ceil(distance*2)-1)%32;
    oval(c,px+2,py-1,19,2,'#4b21372e');
    oval(c,px+1,py,17,1,'#3c1c3747');
    c.drawImage(nearBank?lowering:walking,0,frame*height,width,height,px-43,py-55,width,height);
  };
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

// 与桥脚使用同一条水线。先在湖面底色中倒映实桥，再由微风折射。
function createGardenReflections(art){
  const {round,min,max,floor,abs,sin,cos,exp,log}=Math;
  const clip=q=>min(1,max(0,q)),sq=q=>q*q;
  const L=388,T=289,w=310,h=130,border=12,stride=w+2*border,rows=h+2*border;
  const under=sheet(stride,rows);
  under.drawImage(art.lake.canvas,border-L,border-T);
  under.drawImage(art.shore.hem.canvas,340+border-L,406+border-T);
  const source=under.getImageData(0,0,stride,rows).data;
  const result=sheet(w,h),frame=result.createImageData(w,h),dst=frame.data;
  const {rear,rail,pier,lamp}=art.bridgeParts;
  const bx=rear.x,by=rear.y,bw=rear.canvas.width,bh=rear.canvas.height;
  const mirror=sheet(bw,bh);
  mirror.translate(-bx,-by);
  for(const part of [rear,rail,pier,lamp])part.paint(mirror);
  const redwork=mirror.getImageData(0,0,bw,bh).data;
  mirror.clearRect(bx,by,bw,bh);
  rear.paint(mirror);mirror.drawImage(art.bridge.canvas,0,0);
  const bridge=mirror.getImageData(0,0,bw,bh).data;
  const lightPath=new Float32Array(w*h);
  for(let j=0;j<rows;j++){
    const y=T+j-border,dy=y-331;
    const jitter=sin(y*13.1)+sin(y*2.4)*.68+sin(y*.78)*.48;
    const rowStrength=.88+.25*cos(y*15.08)+.16*sin(y*11.95);
    // 桥脚的倒影紧贴石面，越靠近水口，横向波折越宽。
    const depth=clip(dy/60);
    const slide=jitter*(.62+3.2*depth)+1.44*depth*sin(y*1.37);
    const reflectedY=330.4-dy*1.19+jitter*(.23+.48*depth);
    for(let i=0;i<stride;i++){
      const x=L+i-border,k=4*(j*stride+i),z=clip((y-294)/116);
      const path=exp(-sq((x-552+3*sin(.31*y)+jitter)/(18+z*30)));
      if(i>=border&&i<w+border&&j>=border&&j<h+border)lightPath[(j-border)*w+i-border]=path;
      const u=x-541;
      if(abs(u)>145||y<287||y>400)continue;
      // 桥腹散射和两处桥脚的接触阴影。
      const d=dy+1.6*sin(x*.18+y*.33)+jitter;
      const cover=exp(-sq((d+10)/21))*clip((105-abs(u))/34);
      const feet=exp(-sq((abs(u)-77)/17)-sq(d/8));
      const shadow=clip((.26-.16*path)*cover+.30*feet)*(.91+.09*rowStrength);
      let R=source[k]+(52-source[k])*shadow;
      let G=source[k+1]+(43-source[k+1])*shadow;
      let B=source[k+2]+(69-source[k+2])*shadow;
      const sy=round(reflectedY+.47*sin(x*.19+y*.91)+.49*sin(x*.047-y*.68))-by;
      const sx=round(x+slide+(.49+depth)*sin(.2*x-.34*y))-bx;
      if(dy>=0&&sx>=0&&sx<bw&&sy>=0&&sy<bh){
        const m=(sy*bw+sx)*4;
        const brick=bridge[m],ochre=bridge[m+1],blue=bridge[m+2];
        const isRail=redwork[m+3]>80;
        // 石拱保留冷色暗边。朱漆和描金的色相随栏柱入水，受光的波峰透出日光。
        const light=clip((brick-181)/64)*clip((ochre-94)/76);
        const facet=sin(y*2.85+.106*x)+.78*cos(y*.87-.21*x)+.58*sin(x*.32+y*6.65);
        const breakUp=clip(.88+.36*facet+.19*(rowStrength-.85));
        const fade=clip((69-dy)/16)*clip((142-abs(u))/27);
        const sun=clip((source[k+1]-116)/94)*path;
        const ink=(isRail ? .9 : .8)-.27*sun;
        const f=clip(bridge[m+3]/255*(.7+.34*rowStrength)*breakUp*fade*(ink-.085*path));
        R+=f*((isRail?11+.91*brick+46*light:13+.45*brick+94*light)-R);
        G+=f*((isRail?14+.83*ochre+24*light:14+.43*ochre+60*light)-G);
        B+=f*((isRail?27+.65*blue+11*light:36+.38*blue+26*light)-B);
      }
      source[k]=R;source[k+1]=G;source[k+2]=B;
    }
  }
  const sine=new Float32Array(4096);
  const unit=4096/(2*Math.PI);
  for(let i=0;i<sine.length;i++)sine[i]=sin(i/unit);
  const S=a=>sine[(a*unit)&4095];
  let previous=NaN;
  // 只处理湖面的小矩形，减弱动态时直接复用静帧。
  return function drawReflections(c,t){
    if(t!==previous){
      for(let r=0;r<h;r++){
        const y=r+T,z=clip((y-294)/116),p=85*log(1+1.55*z);
        const depth=clip((y-288)/10)*(.43+z*.62);
        const row=(r+border)*stride+border;
        const spacing=1.15-.44*z;
        const a=p+t*2.2+sin(.6*p+.74*t)*.61;
        const b=1.56*p-t*1.7-sin(.37*p+1.05*t)*.75;
        const d=.62*p+t*1.24+.57*sin(t*.82-y*.08);
        const gustPhase=p*.19-t*.67;
        for(let l=0;l<w;l++){
          const idx=r*w+l,k=idx*4,m=(row+l)*4;
          if(!source[m+3])continue;
          // 两组斜向波有各自的波长和速度，波距随视深缩短。
          const x=(l+L-541)*spacing,drift=S(.054*x+d);
          const adv=S(.074*x+a+1.12*drift+.41*S(.161*x+t*2.1));
          const cross=S(-.107*x+b-.93*drift+.44*S(.133*x+t*1.73));
          const gust=.81+.19*S(.036*x-gustPhase+.41*drift);
          const crest=adv*.53+cross*.31+drift*.16;
          const force=depth*gust;
          const dx=(adv*2.71+cross*1.25+drift*1.14)*force;
          const dy=(adv*.69-cross*.45+.33*drift)*force;
          const ix=floor(dx),iy=floor(dy),f=clip((dx-ix)*2.1-.55),g=clip((dy-iy)*1.59-.295);
          const j=m+(iy*stride+ix)*4,q=j+stride*4;
          // 波峰处短暂反光，背光处只留低亮的蓝灰起伏。
          const nearSun=lightPath[idx];
          const facets=.62*S(x*.21+y*11.41+t*1.6)+.38*S(x*.13-y*4.91-t*.73);
          const spec=clip((crest+.16*facets-.505)*2.56);
          const strength=force*(.81+.38*nearSun);
          const gleam=(spec*spec*(38+nearSun*43)+10*crest+3*drift+2.8*facets)*strength;
          const sample=(source[j+3]&&source[q+3]&&source[j+7]&&source[q+7]) ? .61 : 0;
          for(let channel=0;channel<3;channel++){
            const A=source[j+channel]+(source[j+channel+4]-source[j+channel])*f,C=source[q+channel]+(source[q+channel+4]-source[q+channel])*f;
            const base=source[m+channel];
            dst[k+channel]=base+sample*(A+(C-A)*g-base)+gleam*(channel===0?1:channel===1 ? .92 : .86-.29*nearSun);
          }
          dst[k+3]=source[m+3];
        }
      }
      result.putImageData(frame,0,0);
      previous=t;
    }
    c.drawImage(result.canvas,L,T);
  }
}

function createGarden(audio, onPair, quiet) {
  const art=createGardenArt();
  const reflect=createGardenReflections(art);
  const scroll=gardenScroll();
  // 卷二湖面是一张平面。点水反投影、着色器涟漪和锦鲤都用湖面本身的深度。
  const pondDepth=.04;
  function surface(c){
    c.drawImage(art.lake.canvas,0,0);
    c.drawImage(art.shore.hem.canvas,340,406);
  }
  // 两端分别贴住原有的地面落点，坡脚碎光和同段石岸共用这组变换。
  function incline(target,project,y0,d0,y1,d1,foot,draw){
    let a;
    project(target,d0,foot,c=>{a=c.getTransform()});
    project(target,d1,foot,c=>{
      if(!a)return;
      const b=c.getTransform(),h=y1-y0;
      const dx=(b.e-a.e)/h,dy=(b.f+b.d*y1-a.f-a.d*y0)/h;
      c.imageSmoothingEnabled=false;
      c.setTransform(a.a,a.b,dx,dy,a.e-dx*y0,a.f+(a.d-dy)*y0);
      draw(c);
    });
  }
  function waterEdge(target,project,pieces){
    for(const p of pieces){
      if(p.span){
        const [y0,y1,d1]=p.span;
        incline(target,project,y0,p.d,y1,d1,p.foot,p.paint);
      }else project(target,p.d,p.foot,p.paint);
    }
  }
  const lady=createGardenLady(), l=GARDEN_LADY;
  const gardenDeer=createGardenDeer();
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
    ['pond','轻点池水，看锦鲤',523,362,pondDepth,68],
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
  // 院墙、桥脚、海棠根部是左岸后坡的三个落点。地面和池水遮罩共用投影。
  const rootLine=369;
  const westRows=[[280,-.39],[330,.025],[rootLine,.49]];
  function westSlope(target,onCardCtx){
    const ground=art.west.canvas;
    let top;
    for(const [row,depth] of westRows){
      // 共用原来地面的展卷支点。相邻两片地面共用同一条边，不会在转动时拉开。
      onCardCtx(target,depth,374,c=>{
        const m=c.getTransform(),x=m.e+row*m.c,y=m.f+row*m.d;
        if(top){
          const h=row-top.row;
          c.setTransform(m.a,m.b,(x-top.x)/h,(y-top.y)/h,top.x,top.y);
          c.imageSmoothingEnabled=false;
          // 斜边有半透明像素，转动时向下多铺两行，由下一片盖住接缝。
          const span=h+(m.b?2:0);
          c.drawImage(ground,0,top.row,ground.width,span,0,0,ground.width,span);
        }
        top={x,y,row};
      });
    }
  }
  // 灌木与石草共用坡地坐标。正片与水面遮罩都按每簇的根部投影。
  function paintBushes(target,onCardCtx,bushes,depth){
    for(const bush of bushes){
      if(bush.depth===depth)onCardCtx(target,bush.d,bush.foot,bush.paint);
    }
  }
  const eastBushes=(target,project,depth)=>paintBushes(target,project,art.eastShrubs,depth);
  const pavilionBushes=(target,project,depth)=>paintBushes(target,project,art.pavilionBushes,depth);
  // 右岸地形和池水遮罩共用投影。地坪从台阶下端接到鹿径，
  // 近坡则从柳根延伸到水口。石板和土坡保留自己的立面与压边。
  function eastGround(target,onCardCtx,front){
    const e=art.eastLand;
    const plane=(tile,d,foot)=>onCardCtx(target,d,foot,c=>c.drawImage(tile.canvas,0,0));
    if(front){
      // 原来坡上的散草仍跟随坡中段。
      plane(art.eastBed,.46,373);
      return;
    }
    function span(tile,y0,d0,y1,d1){
      incline(target,onCardCtx,y0,d0,y1,d1,y0,c=>c.drawImage(tile.canvas,0,0));
    }
    plane(e.shoal,-.24,313);
    plane(e.walk,-.035,336);
    span(e.apron,314,-.24,328,-.035);
    plane(e.landing,.025,330);
    span(e.slope,344,.09,407,.895);
  }
  // 三排柱脚分别投影，展开时共用台阶的起落轴，避免檐柱接缝在开卷中拉开。
  // 前柱、踏步和宫灯保持同一落点，湖水遮罩复用相同的三层。
  function pavilion(target,project,paintFront,lanterns){
    const hall=art.hall,foot=313;
    const at=part=>{
      let m;
      project(target,part.d,foot,g=>{m=g.getTransform()});
      return m;
    };
    const rear=at(hall.rear),middle=at(hall.middle);
    paintFront(hall.front.d,foot,g=>{
      const f=g.getTransform();
      function offset(m){
        if(!m)return [0,0];
        const x=round((m.e-f.e)/f.a);
        const y=round(m.f+foot*m.d-f.f-foot*f.d-f.b*x);
        return [x,y];
      }
      const [bx,by]=offset(rear),[mx,my]=offset(middle);
      hall.fit(bx,by,mx,my);
      hall.rear.paint(g,bx,by);
      hall.middle.paint(g,mx,my);
      hall.front.paint(g);
      if(lanterns)lanterns(g);
    });
  }
  function westFront(c){
    const ground=art.west.canvas,h=ground.height-rootLine;
    c.drawImage(ground,0,rootLine,425,h,0,rootLine,425,h);
    c.drawImage(ground,423,rootLine,100,9,423,rootLine,100,9);
  }
  // 小径和人物的支点不变。只让水口左上方的窄坡逐渐跟到近景草石，
  // 内缘预留 17 像素的搭接，抵消两层在极限视角下的横移。
  function westVerge(target,project){
    incline(target,project,376,.49,407,.895,374,c=>{
      c.drawImage(art.west.canvas,408,376,106,41,408,376,106,41);
    });
  }
  function render({ctx,onCard,onCardCtx,clipContours,hover,guides,study,beforeWillow}) {
    const clock=quiet?0:t;
    const a=art;
    ctx.save();clipContours(ctx);
    const panel=(layer,d,y)=>onCard(d,y,c=>c.drawImage(layer.canvas,0,0));
    panel(a.hills,-.96,283);panel(a.city,-.64,286);
    // 波影在锦鲤和落花下，岸缘与点水范围仍使用原水面。
    onCard(pondDepth,408,c=>{surface(c);reflect(c,clock);water(c)});
    waterEdge(ctx,onCardCtx,a.shore.glints);
    waterEdge(ctx,onCardCtx,a.shore.inlets);
    // 高冠和垂枝分别在宫墙的两边，各组按自己的落点跟随画卷。
    for(const p of a.wallTrees)if(p.d<-.39)onCardCtx(ctx,p.d,p.foot,p.paint);
    panel(a.court,-.39,290);
    for(const p of a.wallTrees)if(p.d>=-.39)onCardCtx(ctx,p.d,p.foot,p.paint);
    eastGround(ctx,onCardCtx,false);
    // 亭后树冠与花枝透过立柱，侧丛遮住柱脚，桥端低枝只搭在石基上。
    pavilionBushes(ctx,onCardCtx,0);
    pavilion(ctx,onCardCtx,onCard,c=>{
      for(const x of [647,733]){
        if(light){
          const pulse=.88+.12*sin(clock*3.6+x);
          pixelGlow(c,x,261,34,36,'#ff922ec4',9,1.65,pulse);
          pixelGlow(c,x,283,26,10,'#ff9b3659',7,1.7,pulse);
        }
        oval(c,x,261,6,8,light?'#cb4f2c':'#6f2632');
        oval(c,x,261,5,7,light?'#ff932d':'#ae3931');
        oval(c,x,261,4,7,light?'#ffca58':'#cf4e2f');
        oval(c,x,261,3,6,light?'#fff19b':'#962e33');
        for(const dy of [-8,7]){
          rect(c,x-3,261+dy,7,1,light?'#ee8328':'#86352d');
          dot(c,x-2,261+dy,light?'#ffe994':'#cb6840');
        }
        if(light)pixelGlow(c,x,261,14,15,'#ffbf4fc2',6,1.85);
      }
    });
    pavilionBushes(ctx,onCardCtx,1);
    westSlope(ctx,onCardCtx);
    // 墙下到小径的花木先于桥绘制，枝叶不越过桥栏。
    for(const row of a.shrubs)onCardCtx(ctx,row.d,row.foot,row.paint);
    // 后栏稍远，前栏、石拱与两岸接石同移。前后栏都使用桥台的展卷轴。
    onCardCtx(ctx,a.bridgeParts.rear.d,330,a.bridgeParts.rear.paint);
    onCard(.025,330,c=>{
      c.drawImage(a.bridge.canvas,0,0);
      c.drawImage(a.westFoot.canvas,0,0);
    });
    eastGround(ctx,onCardCtx,true);
    eastBushes(ctx,onCardCtx,0);
    pavilionBushes(ctx,onCardCtx,2);
    const walkT=paired?max(0,t-launched-flight-.4):0;
    const travel=quiet?Number(paired):smooth(walkT/6.4);
    onCard(-.035,336,c=>{
      gardenDeer(c,714-80*travel,336+round(2*sin(travel*PI)),travel,clock);
    });
    onCard(.49,374,westFront);westVerge(ctx,onCardCtx);
    eastBushes(ctx,onCardCtx,1);
    panel(a.front,.84,408);
    eastBushes(ctx,onCardCtx,2);
    ctx.restore();
    beforeWillow?.();
    // 同一落脚线上的后帘、树干与近帘。只有柔枝随风，减弱动态时取原画。
    const willowTime=quiet?null:t;
    for(const p of a.willowPlanes)if(p.d<.09)onCardCtx(ctx,p.d,344,c=>p.paint(c,willowTime));
    panel(a.willow,.09,344);
    for(const p of a.willowPlanes)if(p.d>=.09)onCardCtx(ctx,p.d,344,c=>p.paint(c,willowTime));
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
    waterEdge(ctx,onCardCtx,a.shore.rims);
    ctx.restore();
    onCard(.46,374,c=>{
      sprinkle(c,false);
    });
    if(!study&&rain.some(f=>f.pond))onCard(pondDepth,408,c=>sprinkle(c,true));
  }
  // 先在小画布扣除岸坡，再一次性裁到卷沿。卷沿的半透明斜边若逐层相减，
  // 草石下面会留下零散的可点像素。水面以外不必参与这张遮罩。
  const openWater=sheet(400,152);
  function mask(c,onCardCtx){
    let x,y;
    onCardCtx(c,0,408,g=>{
      const m=g.getTransform();
      x=round(m.e+480*m.a)-140;
      y=round(m.f+480*m.b+408*m.d)-138;
    });
    if(x===undefined)return;
    openWater.clearRect(0,0,400,152);
    openWater.save();openWater.translate(-x,-y);
    maskSurface(openWater,onCardCtx);
    openWater.restore();
    // 紧贴石草的一像素保留静水，斜投影时不把岸边颜色折射到水里。
    c.save();
    c.drawImage(openWater.canvas,x,y);
    c.globalCompositeOperation='destination-in';
    for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]])c.drawImage(openWater.canvas,x+dx,y+dy);
    c.restore();
  }
  function maskSurface(c,onCardCtx){
    const cut=(plate,d,y)=>onCardCtx(c,d,y,g=>g.drawImage(plate.canvas,0,0));
    onCardCtx(c,pondDepth,408,surface);
    c.globalCompositeOperation='destination-out';
    waterEdge(c,onCardCtx,art.shore.inlets);
    cut(art.court,-.39,290);
    pavilion(c,onCardCtx,(d,y,fn)=>onCardCtx(c,d,y,fn));
    onCardCtx(c,art.bridgeParts.rear.d,330,art.bridgeParts.rear.paint);
    cut(art.bridge,.025,330);cut(art.westFoot,.025,330);
    eastGround(c,onCardCtx,false);eastGround(c,onCardCtx,true);
    westSlope(c,onCardCtx);onCardCtx(c,.49,374,westFront);westVerge(c,onCardCtx);
    for(const p of art.wallTrees)onCardCtx(c,p.d,p.foot,p.paint);
    for(const row of art.shrubs)onCardCtx(c,row.d,row.foot,row.paint);
    for(let i=0;i<3;i++){
      pavilionBushes(c,onCardCtx,i);
      eastBushes(c,onCardCtx,i);
    }
    cut(art.willow,.09,344);cut(art.front,.84,408);
    cut(art.tree,.46,374);
    for(const p of art.plants)onCardCtx(c,p.d,p.foot,p.paint);
    waterEdge(c,onCardCtx,art.shore.rims);
  }
  return {
    scroll,anchors,activate,tick,reset,render,mask,groundDepth:()=>pondDepth,
    get sky(){return art.sky},
    get paired(){return paired}, get flying(){return flying()},get light(){return light},
    get age(){return t},get rings(){return rings},
    get progress(){return paired?smooth((t-launched-flight)/1.1):0},
    get state(){return {phase:paired?'paired':flying()?'flying':'waiting',light,petals:rain.length,ripples:rings.length,fanAt:fan,callAt:call}}
  };
}
