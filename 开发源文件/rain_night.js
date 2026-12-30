'use strict';
// 卷六 · 锦江夜色。先在各自的景片上织好静态花纹，逐帧只画光、水和游鱼。
function createRainNight(art,quiet) {
  const rng=createRng(611927);
  const bank=sheet(1440,860), autumn=sheet(1440,860), sky=art.sky;
  for(const c of [sky,bank,autumn]){c.save();c.translate(240,160)}
  // 两岸的塔、歇山屋和倒影。留出卷轴外沿以及下方题句。
  glow(sky,642,34,168,100,'#448cd1a8');
  glow(sky,480,90,648,183,'#30277c56');
  pixelGlow(sky,646,34,69,62,'#89ecffcc',9,1.8);
  oval(sky,646,34,14,14,'#bdf4ff');
  oval(sky,644,32,12,12,'#f5fff3');
  for(let i=0;i<105;i++){
    const x=rng.I(160,774),y=rng.I(-53,102);
    rect(sky,x,y,rng.I(5,46),1,rng.pick(['#a9deff19','#99dbfa34','#04172c38']));
  }
  for(const side of [-1,1]){
    const x=side<0?62:892;
    for(const c of [bank,sky]){
      rect(c,x-186,288,372,95,ramp(c,288,95,c===sky?['#102841','#0a1c2f','#06121b00']:['#321638','#56183788','#071a2e00']));
    }
    glow(sky,x,177,170,177,'#03889979');
    glow(bank,x,208,215,258,'#a226538a');
    glow(bank,x,258,136,141,'#fa69438c');
    // 先画连到城脚的塔身，收分逐层递减，檐灯随塔檐一同挑起。
    const tip=side<0?173:147;
    for(const c of [sky,bank]){
      const hot=c===bank;
      line(c,x,tip-14,x,tip+4,hot?'#e89646':'#5aa5c0',2);
      diamond(c,x,tip-12,2,hot?'#ffde85':'#6e9aa5');
      for(let k=0;k<(side<0?5:6);k++){
        const y=tip+k*(side<0?15:17),w=11+k*2;
        rect(c,x-w+5,y,2*w-9,22,hot?'#411e32':'#112139');
        for(let j=6-w;j<w-5;j+=4){
          rect(c,x+j,y+3,2,6,hot?'#ffba56':'#695547');
          if(hot)dot(c,x+j,y+3,'#ffdd79');
        }
        for(let dx=-w;dx<=w;dx++){
          const a=abs(dx/w),z=y-round(4*a**4);
          rect(c,x+dx,z-8+7*a,1,10-7*a,hot?'#31182b':'#13273d');
          dot(c,x+dx,z-8+7*a,hot?'#b25239':'#386e87');
          dot(c,x+dx,z+1,hot?'#ff9544':'#4c9296');
          if(hot&&dx%5===0)dot(c,x+dx,z+2,'#ffed9c');
        }
        if(hot)pixelGlow(c,x,y+8,33,18,'#ff8d4291');
      }
    }
    for(let i=-3;i<4;i++){
      const u=x+i*40,y=rng.I(238,263);
      const w=rng.I(22,36);
      rect(sky,u-w,y,2*w,290-y,'#0c1b32');
      for(let dx=-w;dx<w;dx++){
        const h=y-round(4*(dx/w)**4);
        rect(sky,u+dx,h-9+5*(dx/w)**2,1,10,'#12182d');
        dot(sky,u+dx,h-8+5*(dx/w)**2,'#387389');
        dot(bank,u+dx,h,dx%4?'#ca5839':'#ffbb66');
      }
      for(let j=-w+5;j<w-5;j+=6){
        rect(sky,u+j,y+3,5,21,'#311b2e');
        rect(bank,u+j,y+4,1,18,'#fb7c3c82');
        rect(sky,u+j,y+5,3,6,'#bd705281');
        rect(bank,u+j,y+5,3,6,rng.pick(['#ff995a','#ffa232','#fdda91','#883631']));
      }
      for(let n=0;n<44;n++){
        const py=rng.R(290,364),px=u+rng.I(-9,10)+4*sin(py*.53);
        bank.globalAlpha=.75*(364-py)/74;
        rect(bank,px,py,rng.I(2,13),1,rng.pick(['#ff9d57','#ffe491','#ed4853']));
      }
      bank.globalAlpha=1;
    }
  }
  // 金红的秋枫沿斜枝伸入卷外，两侧疏密不同。
  function spray(c,x,y,w,h,lit){
    for(let j=0;j<65;j++){
      const a=rng.R(0,tau),d=sqrt(rng.rand());
      const u=x+cos(a)*w*d,v=y+sin(a)*h*d;
      const k=clamp(floor((y-v)/h*1.6+rng.R(.4,3.5)),0,4);
      const pal=lit?['#70203a','#ac293b','#ee5636','#fb833c','#ffcb64']:['#18142d','#391531','#701f3b','#a03145','#d64a44'];
      const s=rng.I(2,5);
      oval(c,u,v,s,s*.65,pal[max(0,k-1)]);
      for(let i=0;i<5;i++){
        const px=u+rng.I(-s,s),py=v-rng.I(0,s);
        line(c,px,py,px+rng.I(-2,2),py-2,pal[k]);
        if(i===1)dot(c,px,py-2,lit?'#ffdf85aa':'#e9947988');
      }
    }
  }
  const twigData=[];
  for(const [x,y,u,v,n] of [[-34,174,145,21,7],[-36,134,69,99,4],[992,133,778,12,8],[985,160,906,68,4],[970,57,882,5,3]]){
    for(let i=0;i<n;i++){
      const f=i/n,g=(i+1)/n,px=x+(u-x)*f,py=y+(v-y)*sin(f*1.57),tx=x+(u-x)*g,ty=y+(v-y)*sin(g*1.57);
      const ax=tx+rng.I(-26,22),ay=ty+rng.I(-48,19);
      path(sky,[px,py,tx,ty],'#0b1026',round(2+7*(1-f)));
      line(sky,px,py-3,tx,ty-2,'#5a2537',2);
      line(sky,tx,ty,ax,ay,'#1e1329',3);
      twigData.push([ax,ay,rng.I(16,44),rng.I(11,25)]);
    }
  }
  for(const [x,y,w,h] of twigData){
    spray(sky,x,y,w,h,false);
    spray(autumn,x,y,w,h,true);
  }
  for(const c of [sky,bank,autumn])c.restore();
  const drops=Array.from({length:174},()=>[rng.R(-170,1130),rng.R(0,1),rng.R(.6,1.45)]);
  function skyline(c,t,u){
    c.save();c.translate(-480,0);
    const dusk=smooth((u-.26)/.64);
    if(dusk){
      c.globalAlpha=dusk;c.drawImage(bank.canvas,-240,-160);
      c.globalAlpha=.82*dusk;c.drawImage(autumn.canvas,-240,-160);
    }
    for(const [x,o,s] of drops){
      const y=-90+((o+t*.57*s)%1)*493;
      c.globalAlpha=clamp((380-y)/100)*.29*s;
      rect(c,x,y,1,9*s,'#b3e5ff');
      if(o>.72)dot(c,x,y+9*s,'#fff1ce');
    }
    c.restore();
  }

  // 勾金与素白双线。菊瓣两侧分色，中间露出一线缎底。
  function broider(c,x,y,r,tilt,phase,needle=false){
    for(let j=0;j<(needle?1:3);j++){
      const n=needle?27:20-j*4;
      for(let i=0;i<n;i++){
        const a=tau*(i+.33*j)/n+phase;
        const l=r*(1-.25*j)*(.9+.1*sin(i*11+phase));
        const p=(v,k)=>[x+l*v*cos(a+k),y+l*v*sin(a+k)*tilt];
        const b=needle?.04:.115;
        path(c,[...p(.16,0),...p(.65,.16-b),...p(1,0)],'#9a6748',needle?1:2);
        path(c,[...p(.17,0),...p(.67,.16+b),...p(1,0),...p(.8,-b*.37)],j?'#fff1ca':'#f6c78a');
        if(!needle)line(c,...p(.43,.14),...p(.85,.07),'#fffbe0');
      }
    }
    oval(c,x,y,r*.17,r*.14,'#a94327');
    oval(c,x,y-1,r*.12,r*.09,'#ffae3e');
    for(let i=0;i<8;i++)dot(c,x+r*.13*cos(i*PI/4),y+r*.11*sin(i*PI/4),'#fff2b0');
  }
  const braid=card(), tiles=card(),bloom=card();
  const hues=['#601733','#c72244','#fa5773','#ffc596','#41bcaf','#02766e','#006667','#02766e','#41bcaf','#ffc596','#fa5773','#c72244','#601733'];
  for(let i=-354;i<=354;i++){
    const x=480+i,a=i/374, y=round(122-12*a**4-8*a**10);
    const top=66+max(0,abs(i)-289)*.59;
    const k=clamp(round(6+i/55+rng.R(-.29,.29)),0,12);
    const h=y-top;
    line(tiles,x,top,x,y,hues[k]);
    for(let z=0;z<h;z+=3)dot(tiles,x,y-z,i%3?'#170f3e5e':'#ffdb9947');
    dot(braid,x,y-4,'#e3974d');
    if(i%14===0){
      dot(braid,x-1,y-1,'#ffca70',2);
      line(braid,x,y-6,x-5*a,top,'#ffedad52');
    }
  }
  for(const c of [tiles,braid]){
    c.globalCompositeOperation='destination-in';c.drawImage(art.eaves.canvas,0,0);c.globalCompositeOperation='source-over';
  }
  for(let x=191;x<=771;x++){
    const y=92+11*sin((x-480)*PI/59);
    dot(bloom,x,y,'#ffca6c');dot(bloom,x,y+2,'#ffe9ac');
    if((x-480)%17===0){
      const d=cos(x*.052)>0?1:-1;
      path(bloom,[x,y,x+4,y+d*8,x+14,y+d*10,x+9,y+d*5,x,y],'#ffc061');
      line(bloom,x,y,x+12,y+d*9,'#fbe6aa');
    }
  }
  for(let j=-5;j<=5;j++){
    const x=480+j*57;
    broider(bloom,x,91+sin(j*1.7)*5,!j?32:j%2?16:23,.75,j*.57,!!(j%2));
  }
  for(const side of [-1,1]){
    const x=480+side*286;
    for(let j=0;j<186;j++){
      const y=174+j;
      dot(braid,x+5*sin(j*.079),y,'#de8646');
      dot(braid,x-5*sin(j*.079),y,'#ffe3a6');
      if(j%40===0){diamond(braid,x,y,4,'#ffb044');diamond(braid,x,y,2,'#187d78')}
    }
  }
  function roof(c,t,u){
    c.save();
    const dyed=smooth((u-.25)/.57),span=round(342*smooth((u-.64)/.35));
    c.globalAlpha=.67*dyed;c.drawImage(tiles.canvas,0,0);
    c.globalAlpha=.47+.49*dyed;c.drawImage(braid.canvas,0,0);
    c.globalAlpha=.13;c.drawImage(bloom.canvas,0,0);
    if(span>0){
      c.globalAlpha=.9;
      c.drawImage(bloom.canvas,480-span,60,span*2,62,480-span,60,span*2,62);
      if(span<318&&!quiet)for(const s of [-1,1]){
        const x=480+s*span;
        pixelGlow(c,x,92,48,38,'#ffaf39c8',8,1.4);
        gleam(c,x,92+8*sin(span*.053),4,'#fffddd');
      }
    }
    for(let i=0;i<45;i++){
      const x=172+i*14,y=119-12*((x-480)/374)**4;
      const f=(.5+.5*sin(t*2+i*3.3))**8;
      c.globalAlpha=.34+.65*dyed;
      if(f>.55)gleam(c,x,y,f*2,dyed>.4?'#fff1a4':'#a3eaff');
    }
    // 风铃绕檐角悬点摇，铃舌与玉坠稍迟半拍。
    for(const s of [-1,1]){
      c.save();c.globalAlpha=1;c.translate(480+s*370,106);
      c.rotate(.085*sin(t*2.1+s));
      line(c,0,0,0,21,'#b37246');
      diamond(c,0,12,4,'#683a28');diamond(c,0,12,3,'#ffce77');
      oval(c,0,23,7,8,'#4c2931');
      oval(c,0,23,6,7,'#bf6330');
      oval(c,-2,22,3,5,'#ffb651');
      path(c,[-6,20,-8,29,8,29,6,20],'#602532',2);
      line(c,-8,27,8,27,'#ffce76',2);
      c.translate(0,29);c.rotate(.16*sin(t*2.1+s-.66));
      line(c,0,0,0,24,'#ff9e57');
      diamond(c,0,5,3,'#ffab44');diamond(c,0,18,5,'#ffca68');diamond(c,0,18,4,'#047b78');dot(c,-1,16,'#efffea',2);
      for(let i=-2;i<=2;i++)line(c,i,24,i*1.5,42-i*i,i%2?'#fa3c3d':'#b71b38');
      pixelGlow(c,0,0,30,33,'#ff722788',5,1.7,.4+.6*dyed);
      c.restore();
    }
    c.restore();
  }

  const poolMask=sheet(462,133),water=sheet(462,133);
  poolMask.drawImage(art.puddleMask.canvas,-243,-283);
  poolMask.globalCompositeOperation='destination-out';
  oval(poolMask,225,46,38,21,'#000');
  // 用水面空间计算朝向再压缩纵深。追逐时两鱼分列左右，松手后平滑游回原水路。
  const fish=[.39,3.63].map(phase=>({phase,path:[]}));
  function resetFish(){
    for(const f of fish){
      const a=f.phase;
      f.x=474+154*cos(a);f.y=343+37*sin(a);f.angle=atan2(37*cos(a)/.55,-154*sin(a));
      f.speed=48;f.path.length=0;f.beat=a;
    }
  }
  resetFish();
  function swim(t,dt,bait){
    for(const f of fish){
      f.chasing=!!bait;
      const side=f.phase>1?1:-1,a=t*.39+f.phase+.34;
      const x=bait?bait.x+side*22:474+154*cos(a);
      const y=bait?bait.y+side*10:343+37*sin(a);
      const dx=x-f.x,dy=(y-f.y)/.55,dist=hypot(dx,dy);
      const delta=atan2(dy,dx)-f.angle;
      f.angle+=clamp(atan2(sin(delta),cos(delta)),-6.8*dt,6.8*dt);
      const speed=clamp(dist*(bait?3.6:1.22),bait?4:23,bait?212:122);
      f.speed+=(speed-f.speed)*min(1,dt*7);
      const step=min(f.speed*dt,dist)*clamp(cos(delta)*.68+.5);
      f.x=clamp(f.x+step*cos(f.angle),276,670);
      f.y=clamp(f.y+step*.55*sin(f.angle),303,391);
      f.beat+=dt*(3.7+.033*f.speed);
      const last=f.path[f.path.length-1];
      if(!last||hypot(last.x-f.x,last.y-f.y)>4)f.path.push({x:f.x,y:f.y,t});
      while(f.path.length>9||f.path.length&&t-f.path[0].t>.55)f.path.shift();
    }
  }
  function koi(c,t,f,scale,dye){
    const {phase,beat,x:cx,y:cy,angle}=f;
    const a=phase+t*.39;
    const k=scale*(1+.15*sin(a));
    c.save();c.translate(round(cx),round(cy));c.scale(k,k*.55);c.rotate(angle);
    const bend=(d)=>sin(beat-d*.11)*d*d*.008+d*d*.002;
    const pt=(d,y)=>[11-d,bend(d)+y];
    const snow=phase>1;
    const shade=snow?'#37677e':'#8c2531',mid=snow?'#86daca':'#ec481e',hi=snow?'#f3feeb':'#ffbe43';
    c.globalAlpha=f.chasing ? .99 : .78;
    for(let i=-1;i<=1;i+=2){
      path(c,[...pt(30,0),...pt(39,i*6),...pt(48,i*9),...pt(42,i*3),...pt(33,0)],hi,2);
      path(c,[...pt(10,3*i),...pt(15,11*i),...pt(20,13*i),...pt(18,8*i),...pt(14,4*i)],mid,2);
      line(c,...pt(11,3*i),...pt(19,12*i),hi);
    }
    for(let d=34;d>=0;d--){
      const w=1+6.4*sqrt(max(0,sin(PI*d/35)))*(1.38-d*.032);
      const [x,y]=pt(d,0);
      line(c,x,y-w,x,y+w,shade,2);
      line(c,x,y-w*.9,x,y+w*.75,mid,2);
      line(c,x,y-w*.65,x,y-w*.06,hi,2);
      if((d>3&&d<9)||(d>13&&d<18)||(d>21&&d<24)){
        line(c,x,y-w*.39,x,y+w*(.21+.4*sin(d)),snow?'#ff6628':'#fff6cd',2);
      }
      if(!(d%3))dot(c,x,y-w*.71,'#ffffdb');
    }
    for(const s of [-1,1]){
      dot(c,...pt(4,s*4),'#241b29',2);
      dot(c,...pt(4,s*4),'#ffeea8');
      path(c,[...pt(0,1*s),...pt(-2,4*s),...pt(1,7*s)],hi);
    }
    c.restore();
    pixelGlow(c,cx,cy,39,18,snow?'#55fff490':'#ff8c2270',5,1.8,.51+.47*dye);
    for(const p of f.path){
      const d=(t-p.t)/.55;
      rect(c,p.x,p.y+sin(beat+d*4)*2,3,1,'#c3fffc80');
    }
  }
  const glitter=Array.from({length:260},()=>[rng.I(262,682),rng.I(294,403),rng.R(0,tau),rng.I(1,9)]);
  function pond(c,t,u,rings,age,music){
    const dye=smooth((u-.42)/.49);
    water.clearRect(0,0,462,133);water.save();water.translate(-243,-283);
    for(const [x,y,f,w] of glitter){
      const shine=(.5+.5*sin(t*2.7+f))**5;
      const warm=abs(x-470)<42||abs(x-301)<27||abs(x-637)<33;
      water.globalAlpha=shine*(warm?.92:.55);
      rect(water,x+sin(f+t)*4,y,w,1,warm?'#ffbd73':'#88fff0');
      if(shine>.96&&w>7)gleam(water,x,y,2,'#fff4b3');
    }
    water.globalAlpha=1;
    music.surface(water);
    // 落点开花。已成锦后，点到哪儿，白色花纬就从那一点展开再融回水面。
    for(const event of rings){
      if(!event.flower)continue;
      const p=clamp((age-event.born)/1.78),l=smooth(p/.6);
      water.globalAlpha=smooth(p/.14)*(1-smooth((p-.45)/.55));
      broider(water,event.x,event.y,5+l*27,.52,l*.49,true);
      pixelGlow(water,event.x,event.y,50,27,'#ffb85186');
    }
    if(!quiet&&u>.42&&u<.95){
      const f=(u-.42)/.53;
      for(let i=0;i<166;i++){
        const a=i*tau/166;
        const x=468+cos(a)*236*f,y=320+sin(a)*98*f;
        rect(water,x,y,2,1,i%3?'#fff994':'#ffbb4d');
        if(i%17===0)gleam(water,x,y,3,'#fffcff');
      }
    }
    water.globalAlpha=1;
    koi(water,t,fish[0],1.13,dye);
    koi(water,t,fish[1],.93,dye);
    water.restore();water.globalCompositeOperation='destination-in';
    water.drawImage(poolMask.canvas,0,0);water.globalCompositeOperation='source-over';
    c.drawImage(water.canvas,243,283);
  }
  // 三层莲瓣按收到的雨滴依次解开，保留金边荷缸作触控落点。
  function lotus(c,t,u,press,lit,guide){
    const opening=u>0?.86+.14*smooth((u-.1)/.44):press*.86;
    const x=468,y=309;
    c.save();
    if(lit||guide||press)pixelGlow(c,x,316,71,43,'#69f4ffa2',7,1.64,.52+.35*opening);
    for(let i=-28;i<=28;i++){
      const h=sqrt(1-(i/29)**2);
      dot(c,x+i,322+10*h,'#ffcb76');dot(c,x+i,324+15*h,'#b18b5c');
      if(i%7===0)diamond(c,x+i,323+13*h,1,'#a4fbe3');
    }
    line(c,x,324,x,306,'#73b769',2);
    for(const side of [-1,1]){
      for(let k=0;k<2;k++){
        const a=x+side*(17+8*k),b=315+4*k+side*2;
        oval(c,a,b+1,10,4,'#003331');oval(c,a,b,10,3,'#008469');
        line(c,a-side*9,b,a,b-2,'#87dc85');dot(c,a+side*4,b,'#e0ffcb',2);
      }
    }
    pixelGlow(c,x,y-4,48,35,'#ff667cc8',7,1.7,.73+.25*sin(t*3));
    for(let row=0;row<3;row++){
      const f=smooth((opening-row*.19)/.61);
      const width=8+f*(18-row*4);
      for(let k=-3;k<=3;k++){
        const p=k/3, tx=x+width*p,ty=y-17+row*5+abs(p)*(6+6*f)+f*4;
        const mx=(x+tx)*.5,my=(y+ty)*.5+1, w=4+f*3;
        poly(c,[x,y+4,mx-w,my,tx,ty,mx+w,my+1,x,y+4],['#ed4773','#fa688c','#c92260'][row]);
        path(c,[x,y+2,mx-w,my,tx,ty,mx+w-1,my+1],'#ffbeb3');
        line(c,tx,ty,mx,my,row===0?'#fff2cc':'#ff9da0');
      }
    }
    if(opening>.22){
      pixelGlow(c,x,306,23,16,'#ffb526ec',6,1.5,opening);
      for(let i=-4;i<=4;i++)dot(c,x+i*1.5,305+cos(i*3)*2,'#fff782',2);
    }
    if(guide||press){
      const f=quiet?.4:(t*.75)%1;
      c.globalAlpha=1-f;
      c.beginPath();c.ellipse(x,323,32+f*16,10+f*6,0,0,tau);c.strokeStyle='#96f9f1';c.stroke();
      c.globalAlpha=1;
    }
    if(press>0){
      const v=min(press*3,2.9999),n=floor(v),fall=quiet?.8:(v-n)**1.8;
      const px=x+[-14,14,0][n]*(1-fall),py=148+fall*146;
      const col=['#ff9db4','#83ffe2','#ffdf87'][n];
      if(!quiet)line(c,px,py-5-fall*19,px,py,col);
      pixelGlow(c,px,py,25,27,col+'bb',6,1.5);
      diamond(c,px,py,4,col);dot(c,px-1,py-1,'#fff',2);
      for(let i=0;i<3;i++){
        const lit=i<n;
        diamond(c,455+i*13,280,4,'#581f3b');diamond(c,455+i*13,280,3,lit?'#ffd675':'#4d9f9e');
        if(lit)gleam(c,455+i*13,280,2,'#fffad3');
      }
    }
    c.restore();
  }
  // 落雨渐密，灯舟过桥时，水上挑出的白纬从两侧攀至檐下。
  const sprayPoints=Array.from({length:152},(_,i)=>[i%2?1:-1,rng.R(0,1),rng.R(0,tau),rng.R(.45,1.3)]);
  function floss(c,t,u,elapsed){
    if(u<.34)return;
    c.save();
    const filled=smooth((u-.35)/.53);
    const end=quiet?1:smooth(elapsed/1.86);
    const arc=filled*(1-end);
    for(const side of [-1,1]){
      const x=480+side*184;
      pixelGlow(c,x,201,90,133,side<0?'#fc275a88':'#fa484c88',9,1.6,filled);
      // 小段流动高光沿雨丝下行。
      for(let i=0;i<33;i++){
        const f=(i*.317+t*(.31+i%4*.052))%1;
        const px=x+side*(i*3-40),py=149+146*f;
        c.globalAlpha=sin(PI*f)*filled*(i%3?.54:.89);
        rect(c,px,py-14,1,14,'#ffdcb3');
        dot(c,px,py,'#fff3b5',2);
        if(i%9===0)gleam(c,px,py,2,'#fff1af');
      }
      if(arc&&!quiet)for(let i=0;i<6;i++){
        let prev;
        for(let j=0;j<=60;j++){
          const f=j/60;
          const px=468+side*(189*sin(f*1.64)+(8+2*i)*sin(f*9-t*3+i*.6));
          const py=325-169*f*f+18*sin(f*PI+i*.32);
          c.globalAlpha=arc*clamp((filled*1.54-f)*6)*(.35+.28*sin(f*18-t*6+i));
          if(prev)line(c,...prev,px,py,i%2?'#ffd078':'#f8ffcd');
          prev=[px,py];
        }
      }
    }
    for(const [side,o,a,s] of sprayPoints){
      const f=(o+t*.34*s)%1;
      const x=468+side*(191*sin(f*1.64)+22*sin(f*9-t*3+a)+21*cos(a));
      const y=335-184*f*f+13*sin(f*PI+a);
      c.globalAlpha=clamp(filled*1.6-f)*sin(f*PI)*(.93-.64*end);
      if(o>.81)gleam(c,x,y,3*s,'#fffbbe');
      else rect(c,x,y,1+s,2,a<3?'#fcdf79':'#baffeb');
    }
    c.restore();
  }
  function beds(c,t,u){
    if(u<=.43)return;
    c.save();
    for(const [x,y,r] of [[139,363,18],[156,397,12],[211,379,12],[258,404,9],[687,357,16],[715,375,20],[718,324,28],[791,375,22],[824,386,14],[770,400,16]]){
      const f=smooth((u-.44-abs(x-470)*.00081)/.24);
      c.globalAlpha=f;
      pixelGlow(c,x,y,45,38,x<480?'#ff436bb3':'#ff862e94',7,1.62);
      broider(c,x,y,r*.93,.88,y,true);
      const glint=(.5+.5*sin(t*3+x))**8;
      if(glint>.29)gleam(c,x+r*.45,y-r*.5,glint*4,'#ffed9d');
    }
    c.restore();
  }
  return {skyline,roof,pond,lotus,broider,floss,beds,swim,resetFish};
}
