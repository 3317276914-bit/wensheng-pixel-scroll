'use strict';
// 卷四的进度随火星沿檐走过牌坊、谷穗灯、字灯推进。灯按火星经过的先后逐盏点亮，交互只改变这一卷的局部状态。
function createLantern(audio,onChange,quiet=false){
  const scroll=lanternScroll(),art=createLanternArt(),rng=createRng(70214);
  const anchors=[
    ['lamp','轻点街口宫灯，引燃满街灯火',LANTERN_ENTRY.x,LANTERN_ENTRY.y,LANTERN_ENTRY.d,84],
    ['arch','轻点牌坊，点亮街尾檐灯',480,200,.1,56],
    ['tassel','轻点谷穗灯，看流苏摇金',285,266,.1,56],
    ['bees','轻点字灯，引金蜂绕灯',480,117,.1,58],
    ['spin','轻点走马灯，让灯影转起来',738,318,.43,48]
  ];
  const stages=[
    {u:LANTERN_STAGE_U[0],x:480,y:193,note:1},
    {u:LANTERN_STAGE_U[1],x:285,y:264,note:2},
    {u:LANTERN_STAGE_U[2],x:600,y:117,note:3}
  ];
  const SPEED=quiet ? .46 : .136,DELAY=quiet ? .15 : .6;
  let age=0,completed=false,doneAt=-30,mainLit=false,mainAt=-30,reach=-1,focus=-1;
  let tasselAt=-30,beesAt=-30,spinAt=-30,spin=0,archAt=-30;
  const activated=[false,false,false],times=[-90,-90,-90],wordOrder=[];
  const sparks=[],rings=[],bursts=[];
  const eaves=art.lamps.filter(l=>l.side),arches=art.lamps.filter(l=>!l.side);
  const groundY=z=>176+253/z;
  // 屋檐灯串没有单独的路径点，按横向位置归到同侧最近的一盏檐灯。
  for(const s of art.strings){
    const ids=s.side>0?[1,2,3,4,5,6]:[6,7,8,9,10,11];
    let best=ids[0];
    for(const i of ids)if(abs(LANTERN_PATH[i][0]-s.x)<abs(LANTERN_PATH[best][0]-s.x))best=i;
    s.u=best/LANTERN_PATH_N;
  }
  for(const l of [...art.lamps,...art.strings])l.litAt=-1;
  // 字灯上的字用 18×18 手绘点阵，按原尺寸画进 30×30 的小画布，边缘保持像素硬边。
  function glyph(ch,col){
    const g=sheet(30,30),rows=LANTERN_GLYPHS[ch];
    if(!rows)return g.canvas;
    g.fillStyle=col;
    for(let r=0;r<rows.length;r++){
      const row=rows[r];
      for(let x=0;x<row.length;x++)if(row[x]==='#')g.fillRect(6+x,6+r,1,1);
    }
    return g.canvas;
  }
  const words=LANTERN_WORDS.map(([ch,x,stage,u])=>({ch,x,y:round(LANTERN_ROPE(x)+30),stage,u,litAt:-1,
    dim:glyph(ch,'#d9a548'),lit:glyph(ch,'#3a0c08')}));
  // 横绳、挑杆和三角彩旗不随进度变化，预先画好。
  const rope=card();
  {
    for(const [x,base,top] of [[226,90,58],[734,106,62]]){
      rect(rope,x-1,top,3,base-top,'#1a0e12');rect(rope,x-1,top,1,base-top,'#5a3424');
      line(rope,x-4,base,x+4,base,'#120a10',2);diamond(rope,x,top-2,2,'#e0a548');
    }
    for(let x=227;x<734;x++)dot(rope,x,round(LANTERN_ROPE(x)),'#24141a');
    const flags=['#a62c2b','#e6a83c','#4d6a96','#6a2a52'];
    let n=0;
    for(let x=236;x<726;x+=17){
      if(words.some(w=>abs(w.x-x)<20))continue;
      const y=round(LANTERN_ROPE(x)),y1=round(LANTERN_ROPE(x+11));
      poly(rope,[x,y+1,x+11,y1+1,x+6,max(y,y1)+9],flags[n++%4]);
      line(rope,x,y+1,x+11,y1+1,'#ffe0a055');
    }
  }
  // 倒影先画在临时卡上，再用水洼形状裁掉洼外的部分。
  const wet=card();
  const flick=x=>quiet ? 1 : .9+.1*sin(age*7.3+x*1.7)*sin(age*3.1+x);
  const level=at=>at<0 ? 0 : quiet ? 1 : smooth((age-at)/.45);
  const isOn=l=>completed||activated[l.stage]||reach>=l.u;

  function ring(x,y,scale=1){
    rings.push({x,y,scale,born:age});
    if(rings.length>10)rings.shift();
  }
  function playStep(i){
    const s=stages[i];
    bursts.push({x:s.x,y:s.y,born:age});
    if(bursts.length>6)bursts.shift();
    if(age-times[i]>.22)audio?.playStar(s.note,.73);
    if(activated[i])return;
    activated[i]=true;times[i]=age;
    if(activated.every(Boolean)){
      completed=true;doneAt=age;
      audio?.playInteraction('festival',0);
    }
    onChange?.(completed);
  }
  function launch(){
    sparks.push({u:0,born:age});
    if(sparks.length>3)sparks.shift();
  }
  function activate(id,wx,wy){
    if(id==='lamp'){
      if(!mainLit){mainLit=true;mainAt=age}
      audio?.playStar(4,.62);
      audio?.playInteraction('lantern',.62);
      launch();
    }else if(id==='spin'){
      spinAt=age;
      if(quiet)spin+=PI/3;
      audio?.playInteraction('spin',.55);
    }else if(id==='pond'&&Number.isFinite(wx)&&Number.isFinite(wy)){
      ring(wx,wy,.62);
      audio?.playInteraction('lake',clamp((wx-480)/350,-1,1));
    }else{
      const i=['arch','tassel','bees'].indexOf(id);
      if(i<0)return;
      if(i===0)archAt=age;
      if(i===1){tasselAt=age;audio?.playInteraction('grain',-.45)}
      if(i===2){beesAt=age;audio?.playInteraction('bees',.1)}
      playStep(i);
    }
  }
  function tick(dt){
    age+=dt;
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];
      if(age-s.born<DELAY)continue;
      const prev=s.u;s.u=min(1,s.u+dt*SPEED);
      reach=max(reach,s.u);
      for(let k=0;k<3;k++)if(prev<stages[k].u&&s.u>=stages[k].u)playStep(k);
      if(s.u>=1)sparks.splice(i,1);
    }
    for(const l of art.lamps)if(l.litAt<0&&isOn(l))l.litAt=age;
    for(const s of art.strings)if(s.litAt<0&&isOn(s))s.litAt=age+(quiet?0:.04*(s.z-1));
    for(const w of words)if(w.litAt<0&&(completed||activated[w.stage]||reach>=w.u)){w.litAt=age;wordOrder.push(w.ch)}
    spin+=quiet ? 0 : dt*(.7+5.5*Math.exp(-(age-spinAt)*.9));
    while(rings.length&&age-rings[0].born>1.9)rings.shift();
    while(bursts.length&&age-bursts[0].born>1.4)bursts.shift();
  }

  // 走马灯：取锦上团窠圆灯的蓝色灯身和红白垂条，罩内剪影随热气转动。
  function spinLamp(c,time){
    const x=738,y=318,lv=.75+.25*flick(x);
    const kick=quiet ? 0 : Math.exp(-(age-spinAt)*2.2);
    line(c,x,276,x,y-20,'#cfa56a');
    pixelGlow(c,x,y,32,27,'#9ec4ff55',5,1.5,lv);
    poly(c,[x-16,y-14,x+16,y-14,x+10,y-20,x-10,y-20],'#c98c3e');rect(c,x-10,y-20,20,1,'#ffe39a');
    rect(c,x-15,y-13,30,25,'#1d2440');
    rect(c,x-14,y-13,28,25,'#86aee0');
    rect(c,x-11,y-12,22,23,'#b6d2ff');
    rect(c,x-6,y-10,12,19,'#e6f0ff');
    for(let i=0;i<5;i++){
      const a=spin+i*tau/5,f=cos(a);
      if(f<-.15)continue;
      const sx=round(x+sin(a)*11),dir=f>0?1:-1;
      c.save();c.globalAlpha*=clamp(.35+f*.65);
      const ink='#24304e';
      rect(c,sx-3,y+1,7,3,ink);rect(c,sx+dir*4,y-1,2,2,ink);
      dot(c,sx-2,y+4,ink);dot(c,sx+2,y+4,ink);dot(c,sx-3+(i%2),y+5,ink);dot(c,sx+3-(i%2),y+5,ink);
      rect(c,sx,y-4,2,5,ink);dot(c,sx,y-5,ink,2);
      c.restore();
    }
    for(const dx of [-14,-7,0,7,13])line(c,x+dx,y-13,x+dx,y+11,'#5a72a066');
    rect(c,x-16,y+12,32,3,'#c98c3e');rect(c,x-16,y+12,32,1,'#ffe39a');
    const sway=sin(age*9)*kick*3;
    for(let i=0;i<8;i++)line(c,x-13+i*4-(i>3),y+15,x-13+i*4-(i>3)+round(sway),y+25,i%2?'#f1e6d0':'#c4302a');
  }
  function bee(c,i,time){
    const w=words[i%4],a=time*(1.7+(i%3)*.23)+i*2.13;
    const spread=1+1.1*(quiet ? 0 : Math.exp(-(age-beesAt)*2.2));
    let x=w.x+cos(a)*(23+(i%3)*4)*spread,y=w.y-3+sin(a)*10*spread+sin(time*5+i)*2;
    const come=quiet ? 1 : smooth((age-times[2])/1.8-i*.04);
    if(come<1){
      const sx=150+i*7,sy=305-(i%3)*6;
      x=sx+(x-sx)*come;y=sy+(y-sy)*come-sin(come*PI)*40;
    }
    c.save();c.translate(round(x),round(y));c.scale(2,2);
    lanternBee(c,0,0,(time*18+i*.37)%1,-sin(a)>0?1:-1,1);
    c.restore();
  }
  // 孔明灯：三段点齐之后从街尾一盏盏升起，慢慢飘进夜空。
  function skyLantern(c){
    const t=age-doneAt;
    if(t<0)return;
    const q=createRng(4411);
    for(let i=0;i<12;i++){
      const t0=i*1.15+q.R(0,.6),dt=t-t0;
      if(dt<0||dt>16)continue;
      const x=q.R(290,670)+q.R(-6,6)*dt+sin(dt*.6+q.R(0,6))*5,y=168-q.R(12,19)*dt;
      if(y<-60)continue;
      c.save();c.globalAlpha*=clamp(dt/.7)*clamp((16-dt)/5);
      pixelGlow(c,x,y,11,11,'#ffb45a80',4,1.5);
      rect(c,x-2,y-3,5,6,'#f2552f');rect(c,x-2,y-3,5,2,'#ffb45a');
      rect(c,x-1,y-1,3,3,'#ffe08a');rect(c,x-1,y+3,3,1,'#c4302a');
      c.restore();
    }
  }
  function fireworks(c){
    const t0=doneAt+.15;
    const shells=quiet ? [[0,.9],[1,.9]] : [];
    if(!quiet){
      const k=floor((age-t0)/1.15);
      for(let j=max(0,k-2);j<=k;j++){
        const dt=age-(t0+j*1.15);
        if(dt>=0&&dt<2.6)shells.push([j,dt]);
      }
    }
    for(const [j,dt] of shells){
      const q=createRng(j*977+31),x=q.R(300,660),y=q.R(26,72),size=q.R(60,86);
      const col=q.pick(['#ffd27a','#ff8a4a','#f2552f','#fff2b8','#e6a83c']),edge=q.pick(['#ffb4a0','#ffe9a8','#b6d2ff']);
      if(dt<.45){
        const p=dt/.45;
        for(let n=0;n<7;n++){c.save();c.globalAlpha*=(1-n/7)*.9;dot(c,x,y+90*(1-p)+n*3,'#ffe6a8');c.restore()}
        continue;
      }
      const p=(dt-.45)/2.15,r=size*(1-(1-p)**3),fall=p*p*28;
      c.save();c.globalAlpha*=clamp((1-p)*1.5);
      if(p<.3)pixelGlow(c,x,y,72,62,'#ffd27a90',4,1.4,1-p/.3);
      // 放射状的光束：每束从花心向外，头部最亮，尾部渐暗。
      for(let i=0;i<30;i++){
        const a=i/30*tau+q.R(-.05,.05),len=q.R(.5,1);
        for(let k=0;k<10;k++){
          const f=len*(1-k*.085),rr=r*f;
          c.save();c.globalAlpha*=(1-k/10)*.95+.05;
          dot(c,x+cos(a)*rr,y+sin(a)*rr*.88+fall*(1.6-f*.6),k<2?'#fffbe0':k<4?edge:col,k<3?2:1);
          c.restore();
        }
      }
      if(p<.5)gleam(c,x,y,round(3+6*(1-p*2)),'#fffbe0');
      c.restore();
    }
  }
  function render({ctx,onCard,clipContours,hover,guides,study=false,audioEnergy=0}){
    const time=quiet?0:age;
    const mainLv=mainLit ? level(mainAt) : completed ? 1 : 0;
    const winLv=eaves.reduce((a,l)=>a+level(l.litAt),0)/eaves.length;
    const fest=completed ? (quiet ? 0 : Math.exp(-(age-doneAt)*1.1)) : 0;
    // 灯摊自己的灯在街灯亮起之后才亮，未点灯时画面里只有街口那一盏。
    const stallLv=completed ? 1 : mainLit ? smooth((age-mainAt-1.1)/1.6) : 0;
    // 横跨街道的灯串跟着火星一路亮过去。
    const spanLv=completed ? 1 : reach<0 ? 0 : smooth(clamp((reach-.05)/.6));
    ctx.save();clipContours(ctx);
    if(completed)onCard(-.2,226,fireworks);
    onCard(-.2,226,c=>{
      c.drawImage(art.far.canvas,0,0);
    });
    onCard(.04,295,c=>{
      c.drawImage(art.ground.canvas,0,0);
      // 掌灯后整条街面被灯照暖。
      if(winLv>.01){
        c.save();c.globalCompositeOperation='screen';c.globalAlpha=winLv*.7;
        c.drawImage(art.warm.canvas,0,0);c.restore();
      }
      for(const l of eaves){
        const lv=level(l.litAt);
        if(lv<.02)continue;
        const k=round(14/l.z);
        pixelGlow(c,l.x-l.side*round(8/l.z),groundY(l.z)-2,round(k*5),round(k*1.1),'#ff9a4a3c',4,1.5,lv);
      }
      if(mainLv>.02)pixelGlow(c,752,420,74,15,'#ffa04a3a',4,1.5,mainLv);
      if(completed)pixelGlow(c,480,300,260,90,'#ff8a4a1c',4,1.6,.7+.3*fest);
      // 水洼倒影：灯在洼里的影子落在地线的另一侧。
      wet.clearRect(0,0,960,540);
      wet.globalAlpha=.55;oval(wet,652,300,7,9,'#f8e4b8');wet.globalAlpha=1;
      for(const s of art.strings){
        const lv=level(s.litAt);
        if(lv>.05)pixelGlow(wet,s.x,2*groundY(s.z)-s.y,max(2,round(9*s.s)),max(2,round(7*s.s)),'#ff9a4a90',3,1.4,lv);
      }
      for(const l of eaves){
        const lv=level(l.litAt);
        if(lv<.05)continue;
        const my=round(2*groundY(l.z)-l.y),s=l.s,len=round(24*s),w=max(1,round(2*s));
        pixelGlow(wet,l.x,my,max(4,round(22*s)),max(4,round(18*s)),'#ff9a4aa8',4,1.4,lv);
        wet.globalAlpha=lv;
        for(let y=-len;y<=len;y+=2){
          if(sin(y*.8+time*3+l.x)<-.55)continue;
          dot(wet,l.x+round(sin(y*.5+time*2)*s)-(w>>1),my+y,abs(y)<len*.4?'#ffe0a0':'#ff9a4a',w);
        }
        wet.globalAlpha=1;
      }
      for(const p of rings){
        const t=(age-p.born)/1.9;
        wet.globalAlpha=.85*pow(1-t,1.45);
        for(let n=0;n<34;n++){
          const a=tau*n/34,d=(2+28*sqrt(t))*p.scale;
          rect(wet,p.x+d*cos(a),p.y+d*.32*sin(a),2,1,'#ffe8b8');
        }
        wet.globalAlpha=1;
      }
      if(focus===3)rect(wet,0,0,960,540,'#7aa8ff40');
      wet.globalCompositeOperation='destination-in';
      wet.drawImage(art.puddleMask.canvas,0,0);
      wet.globalCompositeOperation='source-over';
      c.drawImage(wet.canvas,0,0);
    });
    onCard(.1,300,c=>{
      const base=c.globalAlpha;
      c.drawImage(art.houses.canvas,0,0);
      c.globalAlpha=base*(.1+.9*winLv);c.drawImage(art.windows.canvas,0,0);c.globalAlpha=base;
      // 木楼也被灯照暖一层，屋瓦和墙不再是一片死黑。
      if(winLv>.01){
        c.save();c.globalCompositeOperation='screen';c.globalAlpha=winLv*.42;
        c.drawImage(art.warm.canvas,0,0);c.restore();
      }
      for(const s of art.strings){
        line(c,s.x,s.hook,s.x,s.y-round(15*s.s),'#2a1a22');
        lanternLamp(c,s.x,s.y,s.s,level(s.litAt)*flick(s.x),1);
      }
      const shake=quiet ? 0 : Math.exp(-(age-tasselAt)*1.6);
      for(const l of eaves){
        const lv=level(l.litAt),sway=l.ears?sin(age*8+l.x)*shake*6+sin(time*1.2+l.x)*.6:0;
        line(c,l.x,l.hook,l.x,l.y-round(21*l.s),'#2a1a22');
        const glint=l.ears?max(.01,lv>.35 ? .3+.7*((time*1.4+l.x*.01)%1) : .01):0;
        lanternLamp(c,l.x,l.y,l.s,lv*flick(l.x)*(1+.35*fest),0,glint,sway,l.ears?34:16);
        if(l.ears){
          // 谷穗灯：两侧谷穗比别的灯长一倍，亮灯后有金屑簌簌落下。
          const s=l.s,gy=l.y+round(22*s);
          pixelGlow(c,l.x,gy,round(34*s),round(38*s),'#ffd25a5c',4,1.4,lv);
          if(lv>.3){
            const q=createRng(907);
            for(let n=0;n<12;n++){
              const ph=q.R(0,1),dx=q.R(-26,26)*s,sp=q.R(.5,1);
              const p=((time*.55*sp+ph)%1);
              c.save();c.globalAlpha*=(1-p)*.9*lv;
              dot(c,l.x+round(dx),gy+round(p*46*s),p<.4?'#fff3b4':'#f0bd4f',1);
              c.restore();
            }
          }
        }
        if(focus===0)pixelGlow(c,l.x,l.y,round(26*l.s),round(26*l.s),'#ff5a4a80',4,1.3);
        if(focus===1&&l.ears)pixelGlow(c,l.x-round(15*l.s),l.y+round(4*l.s),round(14*l.s),round(22*l.s),'#ffd25a99',4,1.3);
      }
      if(hover==='tassel'||shake>.05)pixelGlow(c,285,272,22,24,'#ffd25a70',4,1.3,max(shake,hover==='tassel'?.8:0));
    });
    // 横跨街道的灯串：暗的先铺底，亮的按进度叠上去。牌坊和孔明灯也画在木楼之后。
    onCard(.1,300,c=>{
      const base=c.globalAlpha;
      c.drawImage(art.paifang.canvas,0,0);
      for(const l of arches)lanternLamp(c,l.x,l.y,l.s,level(l.litAt)*flick(l.x),1);
      const a=age-archAt;
      if(a<1.2||focus===2)pixelGlow(c,480,196,62,28,focus===2?'#b07ad08c':'#ffc46a80',4,1.4,focus===2?1:sin(PI*clamp(a/1.2)));
      if(focus===2)pixelGlow(c,548,132,26,46,'#b07ad06c',4,1.4);
      if(hover==='arch')gleam(c,480,186,4,'#fff3c0');
      c.drawImage(art.spans.canvas,0,0);
      if(spanLv>.01){c.globalAlpha=base*spanLv;c.drawImage(art.spanLit.canvas,0,0);c.globalAlpha=base}
      if(completed)skyLantern(c);
    });
    onCard(.06,300,c=>c.drawImage(art.people.canvas,0,0));
    onCard(.1,300,c=>{
      c.drawImage(rope.canvas,0,0);
      for(const w of words){
        const lv=level(w.litAt),dx=quiet ? 0 : round(sin(age*1.1+w.x*.05)*1.5);
        line(c,w.x,round(LANTERN_ROPE(w.x)),w.x+dx,w.y-25,'#2a1a22');
        lanternLamp(c,w.x+dx,w.y,1.7,lv*flick(w.x)*(1+.3*fest),1);
        c.drawImage(lv>.35?w.lit:w.dim,w.x+dx-15,w.y-15);
        if(focus===0)pixelGlow(c,w.x+dx,w.y,30,30,'#ff5a4a60',4,1.3);
      }
      if(activated[2]||completed)for(let i=0;i<8;i++)bee(c,i,time);
      if(focus===1)for(const w of words)pixelGlow(c,w.x,w.y+30,10,12,'#ffd25a90',4,1.3);
      if(hover==='bees')gleam(c,520,96,4,'#fff3c0');
      for(const b of bursts){
        const p=(age-b.born)/1.4;
        pixelGlow(c,b.x,b.y,round(14+40*p),round(10+26*p),'#ffd27a90',4,1.3,1-p);
        if(p<.5)gleam(c,b.x,b.y,round(2+6*p),'#fff6c8');
      }
      for(const s of sparks){
        const wait=age-s.born<DELAY;
        const [x,y]=lanternPathAt(s.u);
        if(!wait)for(let k=1;k<=12;k++){
          const [px,py]=lanternPathAt(max(0,s.u-k*.005));
          c.save();c.globalAlpha*=(1-k/13)*.85;dot(c,px,py,k<4?'#fff1b0':'#ffb45a',k<5?2:1);c.restore();
        }
        pixelGlow(c,x,y,18,14,'#ffb45ac0',5,1.5,wait?.5+.5*sin(age*20):1);
        dot(c,x-1,y-1,'#fffbe0',3);
        if(!quiet)gleam(c,x,y,2+round(sin(age*24)),'#fff6c8');
      }
    });
    ctx.restore();
    onCard(.43,425,c=>{
      c.drawImage(art.front.canvas,0,0);
      if(stallLv>.01){c.save();c.globalAlpha*=stallLv;c.drawImage(art.stallGlow.canvas,0,0);c.restore()}
      spinLamp(c,time);
      if(hover==='spin'||focus===3)pixelGlow(c,738,318,34,30,focus===3?'#7aa8ff80':'#bcd8ff60',4,1.3);
      const a=age-mainAt,swing=!quiet&&a<2.4 ? sin(a*7)*Math.exp(-a*1.8)*4 : 0;
      const ex=LANTERN_ENTRY.x,ey=LANTERN_ENTRY.y;
      line(c,ex,132,ex+round(swing*.4),ey-round(22*LANTERN_ENTRY.s),'#3a2a2a');
      lanternLamp(c,ex+round(swing),ey,LANTERN_ENTRY.s,mainLv*flick(ex)*(1+.4*fest),0,0,sin(time*1.3)*.8);
      if(focus===0)pixelGlow(c,ex,ey,46,48,'#ff5a4a80',4,1.3);
      if(focus===1)pixelGlow(c,170,318,40,24,'#ffd25a80',4,1.3);
      // 未点灯时，街口宫灯是画面里唯一的光源：一圈圈向外荡开的暖环加一束向上的光柱。
      if((guides&&!mainLit&&!sparks.length&&!completed)||hover==='lamp'){
        const f=.6+.28*sin(time*3);
        pixelGlow(c,ex,ey-2,52,54,'#ffc45cb1',4,1.3,f);
        for(let n=0;n<3;n++){
          const p=((time*.42+n/3)%1),r=30+p*52;
          c.save();c.globalAlpha*=(1-p)*.75;
          for(let i=0;i<40;i++){const an=tau*i/40;dot(c,ex+cos(an)*r,ey+sin(an)*r*.92,'#ffe39a',p<.3?2:1)}
          c.restore();
        }
        for(let i=0;i<9;i++){
          const yy=ey-30-i*9,w=max(1,5-i*.5);
          c.save();c.globalAlpha*=(1-i/9)*.42*(.7+.3*sin(time*4+i));rect(c,ex-w/2,yy,w,6,'#ffe9b0');c.restore();
        }
        gleam(c,ex,ey-30,hover==='lamp'?6:4,'#fff8b9');
      }
    });
  }
  function mask(target,onCardCtx){
    onCardCtx(target,.04,295,c=>c.drawImage(art.puddleMask.canvas,0,0));
    target.globalCompositeOperation='destination-out';
    for(const [d,y,layer] of [[.1,300,art.houses],[.06,300,art.people],[.43,425,art.front]]){
      onCardCtx(target,d,y,c=>c.drawImage(layer.canvas,0,0));
    }
    target.globalCompositeOperation='source-over';
  }
  function hit(local){
    const near=(d,x,y,r)=>{const [u,v]=local(d);return hypot(u-x,v-y)<=r};
    if(near(.43,LANTERN_ENTRY.x,LANTERN_ENTRY.y-4,34))return 'lamp';
    if(near(.43,738,318,19))return 'spin';
    if(words.some(w=>near(.1,w.x,w.y,22)))return 'bees';
    {const [u,v]=local(.1);if(u>418&&u<542&&v>170&&v<226)return 'arch'}
    if(eaves.some(l=>l.ears&&near(.1,l.x,l.y,max(9,24*l.s))))return 'tassel';
    {const [u,v]=local(.43);if(u>136&&u<206&&v>296&&v<334)return 'tassel'}
    return '';
  }

  // 从街尾的牌坊向四周展开，裁切线逐段起伏，与水洼遮罩共用。
  function reveal(c,point,opening){
    const r=1150*smooth(clamp((opening-.03)/.9));
    c.beginPath();
    for(let i=0;i<=72;i++){
      const a=i/72*tau,w=1+.05*sin(a*6+opening*9)+.025*sin(a*13);
      const [sx,sy]=point(480+cos(a)*r*w,196+sin(a)*r*.62*w,.04);
      if(i)c.lineTo(sx,sy);else c.moveTo(sx,sy);
    }
    c.closePath();c.clip();
  }
  // 锦上的方框宫灯、垂穗和黄色小纹离开原位，落到街口灯杆、谷穗灯和字灯旁。
  function lift(c,point,project,opening){
    const {x,y,w,h}=LANTERN_WINDOW;
    const flights=[[0,760,196,.43,.02,.7,96],[2,285,264,.1,.12,.62,72],[3,520,117,.1,.22,.6,58]];
    for(const [i,tx,ty,d,delay,duration,height] of flights){
      const t=clamp((opening-delay)/duration);
      if(t<=0||t>=1)continue;
      const m=LANTERN_MOTIFS[i];
      const [ax,ay]=project((x+m.u*w)/600,(y+m.v*h)/408);
      const [bx,by]=point(tx,ty,d);
      const pos=f=>[ax+(bx-ax)*smooth(f)+sin(f*PI*2)*7,ay+(by-ay)*smooth(f)-sin(f*PI)*height];
      const [px,py]=pos(t);
      c.save();
      const flash=smooth(t*8)*smooth((1-t)*5);
      for(let k=1;k<=17;k++){
        const f=t-k*.012;
        if(f<0)break;
        c.globalAlpha=flash*(1-k/18)*.9;
        dot(c,...pos(f),'#ffd27a',k<6?2:1);
      }
      c.globalAlpha=flash;
      if(i===0)lanternLamp(c,px,py,.9,1,0);
      else if(i===2)lanternEar(c,px,py-8,16,sin(t*9)*2,.6,1);
      else{pixelGlow(c,px,py,12,10,'#ffd27a90',4,1.4);lanternBee(c,px,py,(t*12)%1,1,1)}
      c.restore();
    }
  }
  function unfold(d,o){
    return d===-.2 ? smooth((o-.10)/.5)
      : d===.1 ? smooth((o-.18)/.55)
      : d===.06 ? smooth((o-.35)/.45)
      : d===.43 ? smooth((o-.28)/.5) : 1;
  }
  function reset(){
    completed=mainLit=false;focus=-1;age=0;reach=-1;spin=0;
    doneAt=mainAt=tasselAt=beesAt=spinAt=archAt=-30;
    activated.fill(false);times.fill(-90);sparks.length=rings.length=bursts.length=0;wordOrder.length=0;
    for(const l of [...art.lamps,...art.strings,...words])l.litAt=-1;
  }
  const cfg={
    win:LANTERN_WINDOW,backY:LANTERN_BACK,frontY:LANTERN_FRONT,border:LANTERN_BORDER,motifs:LANTERN_MOTIFS,
    verse:LANTERN_VERSE,photo:LANTERN_PHOTO,alt:'灯笼锦（仿制），图源经济观察网',bg:'#120c1c',
    num:'卷四',title:'灯火丰年',docTitle:'纹生 · 卷四 灯火丰年',caption:'灯笼锦（仿制）　·　图源经济观察网',
    skip:'轻触画卷，入街观灯',hint:'点街口宫灯、牌坊、谷穗灯、字灯或走马灯',
    sound:'长街灯会与五音',soundOn:'已开启长街灯会与五音',place:'长街',lead:'lamp',
    exportTitle:'卷四  ·  灯火丰年',exportSub:'取意《灯笼锦》（仿制）',file:'纹生·灯火丰年.png'
  };
  return {scroll,sky:art.sky,anchors,rings,cfg,render,mask,tick,activate,reset,hit,reveal,lift,unfold,
    setColorHighlight(i){focus=i},
    get light(){return {x:LANTERN_ENTRY.x,y:LANTERN_ENTRY.y,d:LANTERN_ENTRY.d,amt:completed ? .8 : mainLit ? .55 : .1}},
    get age(){return age},get activated(){return activated},get completed(){return completed},
    get progress(){return activated.filter(Boolean).length/3},
    get state(){
      return {activated:[...activated],completed,heroCount:sparks.length,rippleCount:rings.length,focus,age,mainLit,
        litLamps:art.lamps.filter(l=>l.litAt>=0).length,lampCount:art.lamps.length,litWords:words.filter(w=>w.litAt>=0).map(w=>w.ch).join(''),
        wordOrder:wordOrder.join('')};
    }
  };
}
