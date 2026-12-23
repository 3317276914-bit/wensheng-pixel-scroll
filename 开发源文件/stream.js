'use strict';
// 卷三的章节进度随落花过石、过桥、入湾推进。交互只改变这一卷的局部状态。
function createStream(audio,onChange,quiet=false){
  const scroll=streamScroll(),art=createStreamArt(),rng=createRng(48821);
  const anchors=[
    ['bough','轻点花枝，让一朵花落进溪里',608,116,.28,81],
    ['foam','轻点分水石，听浪花翻卷',552,231,.06,49],
    ['bridge','轻点木桥，看水线过桥',452,270,.09,60],
    ['pool','轻点回水湾，看落花错开',300,350,.04,68],
    ['basket','轻点竹篮，抖开一角红绸',626,296,.11,45]
  ];
  const stages=[
    {u:.234,x:542,y:242,note:3},
    {u:.54,x:427,y:308,note:2},
    {u:.827,x:271,y:364,note:0}
  ];
  let age=0,completed=false,boughAt=-30,basketAt=-30,focus=-1,lastAt=-30;
  const activated=[false,false,false],times=[-90,-90,-90];
  const heroes=[],rings=[],shed=[];
  const motes=Array.from({length:54},()=>[rng.R(165,750),rng.R(80,350),rng.R(0,tau),rng.R(2,6)]);
  const petals=Array.from({length:33},(_,i)=>[i/33,rng.R(-.73,.73),rng.R(0,tau),rng.R(.013,.028)]);
  const shine=Array.from({length:146},()=>[rng.rand(),rng.R(-.85,.85),rng.R(0,tau),rng.I(2,10)]);
  const flow=(u,off=0,clock=0)=>{
    const p=streamAt(u);
    const v=p.w*off;
    return [round(p.x+v*.38),round(p.y+v+sin(clock*1.5+u*23)*1.1)];
  };
  function ring(x,y,scale=1){
    rings.push({x,y,scale,born:age});
    if(rings.length>10)rings.shift();
  }
  function playStep(i){
    const s=stages[i];
    ring(s.x,s.y,.86);
    if(age-times[i]>.22)audio?.playStar(s.note,.73);
    if(activated[i])return;
    activated[i]=true;times[i]=age;
    if(activated.every(Boolean)){
      completed=true;
      lastAt=age;
      audio?.playInteraction('lake',-.64);
    }
    onChange?.(completed);
  }
  function launch(u,drop=false){
    heroes.push({u,x0:u,born:age,drop,landed:!drop});
    if(heroes.length>6)heroes.shift();
  }
  function activate(id,wx,wy){
    if(id==='bough'){
      boughAt=age;
      audio?.playStar(4,.59);
      launch(0,true);
      for(let n=0;n<19;n++)shed.push([rng.R(555,690),rng.R(87,129),age+rng.R(0,.32),rng.R(-29,18),rng.R(1.5,2.6),rng.rand()*tau]);
      if(shed.length>82)shed.splice(0,shed.length-82);
    }else if(id==='basket'){
      basketAt=age;
      ring(591,306,.64);
      audio?.playInteraction('lake',.52);
      launch(.14);
    }else if(id==='pond'&&Number.isFinite(wx)&&Number.isFinite(wy)){
      ring(wx,wy,.66);
      audio?.playInteraction('lake',clamp((wx-480)/350,-1,1));
    }else{
      const i=['foam','bridge','pool'].indexOf(id);
      if(i<0)return;
      playStep(i);
      if(i<2)launch(stages[i].u);
    }
  }
  function tick(dt){
    age+=dt;
    for(let i=heroes.length-1;i>=0;i--){
      const h=heroes[i];
      if(!h.landed){
        if(age-h.born<(quiet ? .15 : .85))continue;
        h.landed=true;ring(646,183,.92);audio?.playInteraction('lake',.68);
      }
      const prev=h.u;h.u+=dt*(quiet ? .46 : .136);
      for(let k=0;k<3;k++)if(prev<stages[k].u&&h.u>=stages[k].u)playStep(k);
      if(h.u>=1)heroes.splice(i,1);
    }
    for(let i=shed.length-1;i>=0;i--)if(age-shed[i][2]>shed[i][4])shed.splice(i,1);
    while(rings.length&&age-rings[0].born>1.9)rings.shift();
  }

  // 两侧曲水线按同一相位起伏，花在宽处，卷浪留在两花之间。
  const blooms=[[.138,0],[.315,0],[.589,1],[.755,2],[.923,2]];
  const curls=[[.23,0],[.40,1],[.676,1],[.838,2]];
  const waveSamples=STREAM_SAMPLES.map(({x,y,w,u})=>{
    const t=clamp((u-.04)/.11)*clamp((1-u)/.065);
    // 花心是水线宽处，两个花心之间自然束拢。所有轨迹在同一条曲线上采样。
    const gap=min(...blooms.map(([center])=>abs(u-center)));
    const bend=cos(min(1,gap/.084)*PI);
    return [x,y,w,u,t,bend];
  });
  function weave(c,time,energy,study){
    const strength=times.map((v,i)=>study ? 1 : activated[i] ? smooth((age-v)/.55) : 0);
    const trails=heroes.filter(h=>h.landed);
    const phase=quiet?0:sin(time*1.4);
    for(const [x,y,w,u,t,bend] of waveSamples){
      if(t<.09)continue;
      const idx=u<.35?0:u<.62?1:2;
      let amt=max(.09,strength[idx]*.78,focus===2 ? .92 : 0);
      for(const h of trails)if(u<=h.u&&u>h.u-.25)amt=max(amt,1-(h.u-u)*2.8);
      const width=(10.5+bend*6+phase*1.2)*t;
      const a=.5+sin(u*18+time*1.3)*.23;
      for(let j=0;j<8;j++){
        const s=(j<4?1:-1)*(width+(j%4)*3.15*t);
        const sx=round(x+s*.4),sy=round(y+s);
        c.globalAlpha=clamp((.7+a*.35+energy*.12)*amt*t*(j%4===0?1:.58));
        rect(c,sx,sy,2,1,j%4===0?'#fff5b2':j%4===1?'#a5dec0':j%4===2?'#f2c871':'#9fd8ad');
      }
    }
    c.globalAlpha=1;
    for(const [u,i] of curls){
      const [x,y]=flow(u,0,time);
      c.globalAlpha=clamp(.32+strength[i]*.65+(focus===1 ? .6 : 0));
      streamFoam(c,x,y,.82+strength[i]*.31,'#fff0b5');
      c.globalAlpha=1;
    }
    for(const [u,i] of blooms){
      const [x,y]=flow(u,0,time);
      const on=max(strength[i],focus===0 ? .97 : 0);
      streamFlower(c,x,y,4.1+on*3,on*.84,.25+phase*.08);
      if(i===2&&strength[i]>.01){
        const [ox,oy]=flow(u-.065,.48,time);
        c.globalAlpha=strength[i]*.94;
        streamFlower(c,ox,oy,4.3,strength[i]*.54,.35);
        c.globalAlpha=1;
      }
    }
    if(completed&&age-lastAt<2.8){
      const p=clamp((age-lastAt)/2.8);
      for(let i=0;i<24;i++){
        const u=i/25+.017,[x,y]=flow(u,.48*sin(i*1.88),time);
        c.globalAlpha=sin(p*PI)*.8;gleam(c,x,y-p*11,1,'#fff5b6');
      }
      c.globalAlpha=1;
    }
  }
  function water(c,time,energy,study){
    c.drawImage(art.lake.canvas,0,0);
    for(const [u,lat,a,w] of shine){
      const f=sin(time*1.5+u*15+a);
      if(f<-.35)continue;
      const [x,y]=flow(u,lat,time);
      c.globalAlpha=.24+f*.34;
      rect(c,x+f*4,y,w,1,x>480?'#9be5c8':'#fff4bd');
    }
    c.globalAlpha=1;
    if(focus===2)pixelGlow(c,425,294,148,48,'#86ffda6c');
    for(let i=0;i<5;i++){
      const u=.17+((i*.186+time*.024)%.75);
      const [x,y]=flow(u,.47*sin(i*2.9+time*.7),time);
      const dx=sin(time*4+i*2)*1.7;
      oval(c,x,y,5,2,'#10444796');oval(c,x,y,4,1,'#3e776586');
      line(c,x+3,y,x+7,y-2+dx,'#0e414192');dot(c,x-3,y-1,'#dcd78b8a');
    }
    weave(c,time,energy,study);
    for(const [start,lat,phase,v] of petals){
      const u=(start+time*v)%1,[x,y]=flow(u,lat+sin(phase+time*.8)*.04,time);
      rect(c,x,y,3,2,phase>4?'#f0b47a':'#f35857');dot(c,x,y,'#ffc099');
    }
    for(const p of rings){
      const t=(age-p.born)/1.9;
      c.globalAlpha=.8*pow(1-t,1.45);
      for(let n=0;n<42;n++){
        const a=tau*n/42,d=(2+31*sqrt(t))*p.scale;
        rect(c,p.x+d*cos(a),p.y+d*.46*sin(a),2,1,'#fff8c8');
      }
      c.globalAlpha=1;
    }
    for(const h of heroes)if(h.landed){
      const [x,y]=flow(h.u,0,time);
      c.globalAlpha=clamp((1-h.u)/.06);
      pixelGlow(c,x,y,22,13,'#ffc260bd',5,1.6);
      streamFlower(c,x,y,9,1,h.u*4);
      gleam(c,x+6,y-7,2,'#fff7ba');
      for(let n=0;n<4;n++){
        const [px,py]=flow(clamp(h.u-.012*(n+1)),.05*sin(n*1.7+time*3),time);
        rect(c,px,py,3,1,'#fff4aa');
      }
      c.globalAlpha=1;
    }
  }
  function render({ctx,onCard,clipContours,hover,guides,study=false,audioEnergy=0}){
    const time=quiet?0:age;
    const layer=(d,base,g)=>onCard(d,base,c=>c.drawImage(g.canvas,0,0));
    ctx.save();clipContours(ctx);
    layer(.04,295,art.ground);
    onCard(.04,295,c=>water(c,time,audioEnergy,study));
    layer(-.32,172,art.woods);
    layer(.04,295,art.banks);
    onCard(.04,295,c=>{
      c.drawImage(art.falls.canvas,0,0);
      for(let n=0;n<23;n++){
        const y=(n*11.75+time*39)%54;
        const x=644-y*.39+sin(n*78.96)*(11+y*.19);
        line(c,x,130+y,x-1,135+y,n%3?'#c2efd599':'#fffde1b3');
        rect(c,596+n*2.45,188+sin(time*4+n)*2,3,1,'#eefed9aa');
      }
    });
    onCard(.06,295,c=>{
      c.drawImage(art.stones.canvas,0,0);
      streamFoam(c,543,240,1+sin(time*3)*.11,activated[0]||focus===1?'#fff4cc':'#b0dfc6');
      if(focus===3)pixelGlow(c,340,234,92,30,'#ffda5788');
    });
    layer(.09,298,art.bridge);
    onCard(.11,296,c=>{
      const t=age-basketAt;
      c.drawImage(art.basket.canvas,0,!quiet&&t<1?round(sin(t*18)*3*Math.exp(-t*3)):0);
      if(t<1)pixelGlow(c,623,293,34,23,'#ffb4558c',5,1.2,sin(PI*t));
    });
    layer(.43,425,art.front);
    ctx.restore();
    onCard(.28,260,c=>{
      const t=age-boughAt;
      c.save();
      if(!quiet&&t<1.7){
        c.translate(744,248);c.rotate(.027*sin(t*16)*Math.exp(-t*2.45));c.translate(-744,-248);
      }
      c.drawImage(art.boughs.canvas,0,0);c.restore();
      if(!quiet)for(const [x,y,b,v,l,a] of shed){
        const dt=age-b;
        if(dt<0)continue;
        c.globalAlpha=clamp((l-dt)*1.3);
        rect(c,x+v*dt+sin(a+dt*6)*7,y+dt*26+dt*dt*7,3,2,'#f46854');
      }
      c.globalAlpha=1;
      if((guides&&!completed&&!heroes.length)||hover==='bough'||focus===0){
        const f=.6+.28*sin(time*3);
        pixelGlow(c,608,116,26,24,'#ffc45cb1',4,1.3,f);
        gleam(c,608,116,hover==='bough'?5:3,'#fff8b9');
      }
    });
    onCard(.04,295,c=>{
      for(const h of heroes)if(!h.landed){
        const p=clamp((age-h.born)/(quiet ? .15 : .85));
        const x=608+p*38+sin(p*PI*2)*7,y=116+p*p*67;
        streamFlower(c,x,y,8,1,p*PI);
      }
      for(const [x,y,s,v] of motes){
        c.globalAlpha=.29+.24*sin(time*1.44+s);
        dot(c,x+sin(time*.3+s)*v,y+cos(time*.56+s)*v,'#fff5ad',v>5?2:1);
      }
      c.globalAlpha=1;
    });
  }
  function mask(target,onCardCtx){
    onCardCtx(target,.04,295,c=>c.drawImage(art.creekMask.canvas,0,0));
    target.globalCompositeOperation='destination-out';
    for(const [d,y,layer] of [[.04,295,art.banks],[.04,295,art.falls],[.06,295,art.stones],[.09,298,art.bridge],[.11,296,art.basket],[.43,425,art.front],[.28,260,art.boughs]]){
      onCardCtx(target,d,y,c=>c.drawImage(layer.canvas,0,0));
    }
    target.globalCompositeOperation='source-over';
  }
  function hit(local){
    const [x,y]=local(.28);
    if(art.crowns.some(([a,b,w,h])=>((x-a)/(w+6))**2+((y-b)/(h+6))**2<=1))return 'bough';
    for(const [id,d] of [['basket',.11],['bridge',.09]]){
      const [u,v]=local(d);
      if(u<0 || v<0 || u>=960 || v>=540)continue;
      if(art[id].getImageData(round(u),round(v),1,1).data[3]>95)return id;
    }
    return '';
  }

  // 从溪源向左下展开。裁切线按像素行起伏，与水面遮罩共用，保留尚未展开的锦面。
  function reveal(c,point,opening){
    const edge=1050-1230*smooth(clamp((opening-.03)/.90));
    c.beginPath();
    for(let y=0;y<=540;y+=4){
      const x=edge+(y-270)*.48+sin(y*.052+opening*8)*14+sin(y*.193)*5;
      const [sx,sy]=point(x,y,.04);
      if(!y)c.moveTo(sx,sy);
      else c.lineTo(sx,sy);
    }
    c.lineTo(...point(1030,540,.04));c.lineTo(...point(1030,0,.04));c.closePath();
    c.clip();
  }
  // 锦面上的花与浪逐一离开原坐标，落到对应的花枝、石边和溪湾。
  function lift(c,point,project,opening){
    const {x,y,w,h}=LUOHUA_WINDOW;
    const flights=[
      [0,608,116,.28,.02,.72,95],
      [2,543,240,.06,.12,.63,66],
      [4,306,346,.04,.26,.64,51]
    ];
    for(const [i,tx,ty,d,delay,duration,height] of flights){
      const t=clamp((opening-delay)/duration);
      if(t<=0||t>=1)continue;
      const m=STREAM_MOTIFS[i];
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
        dot(c,...pos(f),'#ffdf8e',k<6?2:1);
      }
      c.globalAlpha=flash;
      if(i===2)streamFoam(c,px,py,1.25,'#fff0ae');
      else streamFlower(c,px,py,9,1,t*PI);
      c.restore();
    }
  }
  function reset(){
    completed=false;focus=-1;age=0;lastAt=boughAt=basketAt=-30;
    activated.fill(false);times.fill(-90);heroes.length=rings.length=shed.length=0;
  }
  // 花树和后岸竹林从各自根部展开，其余层平铺，随斜向水线显露。
  function unfold(d,o){
    return d===.28 ? smooth((o-.20)/.55) : d===-.32 ? smooth((o-.13)/.54) : 1;
  }
  const cfg={
    win:LUOHUA_WINDOW,backY:STREAM_BACK,frontY:STREAM_FRONT,border:STREAM_BORDER,motifs:STREAM_MOTIFS,
    verse:STREAM_VERSE,photo:LUOHUA_PHOTO,alt:'落花流水锦，蜀锦织绣博物馆复原织造',bg:'#07161e',
    num:'卷三',title:'浣花春晓',docTitle:'纹生 · 卷三 浣花春晓',caption:'落花流水锦　·　蜀锦织绣博物馆复原织造',
    skip:'轻触画卷，入溪寻春',hint:'点花枝、分水石、木桥、回水湾或竹篮',
    sound:'溪水与五音',soundOn:'已开启浣花溪水与五音',place:'春溪',lead:'bough',
    exportTitle:'卷三  ·  浣花春晓',exportSub:'取意《落花流水锦》',file:'纹生·浣花春晓.png'
  };
  return {scroll,sky:art.sky,anchors,rings,cfg,render,mask,tick,activate,reset,hit,reveal,lift,unfold,
    light:{x:302,y:376,d:.04,amt:.32},
    setColorHighlight(i){focus=i},
    get age(){return age},get activated(){return activated},get completed(){return completed},
    get progress(){return activated.filter(Boolean).length/3},
    get state(){return {activated:[...activated],completed,heroCount:heroes.length,rippleCount:rings.length,focus,age}}
  };
}
