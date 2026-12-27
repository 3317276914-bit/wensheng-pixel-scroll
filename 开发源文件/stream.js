'use strict';
// 卷三的章节进度随首次主交互的编排落花过石、过桥、入湾推进；主交互完成后解锁全溪多轨自由落花与其余热点。
function createStream(audio,onChange,quiet=false){
  const scroll=streamScroll(),art=createStreamArt(),rng=createRng(48821);
  const BOUGH_D=streamD(264), FALLS_D=streamD(186), WOODS_D=streamD(168);
  const BANK_FAR_D=streamD(212), BAMBOO_FAR_D=streamD(204), STONES_FAR_D=streamD(232);
  const BAMBOO_MID_D=streamD(248), BANK_MID_D=streamD(312), BASKET_D=streamD(316);
  const STONES_MID_D=streamD(338), NEAR_LEFT_D=streamD(368), NEAR_RIGHT_D=streamD(376);
  const STONES_NEAR_D=streamD(398), FRONT_D=streamD(422);

  const anchors=[
    ['bough','轻点花枝，让落花顺溪而下',608,116,BOUGH_D,81],
    ['foam','轻点分水石，听浪花翻卷',552,231,STONES_FAR_D,49],
    ['bridge','轻点木桥，看水线过桥',452,270,streamD(288),60],
    ['pool','轻点回水湾，看落花错开',300,350,streamD(350),68],
    ['basket','轻点竹篮，抖开一角红绸',626,296,BASKET_D,45]
  ];
  const stages=[
    {u:.234,x:542,y:242,note:3},
    {u:.54,x:427,y:308,note:2},
    {u:.827,x:271,y:364,note:0}
  ];
  // 首次主交互的 5 朵落花编排与清雅五声旋律（避开四枚主阶段测试频点，自由演奏感强）
  const FIRST_CHOREO=[
    {track:0,delay:0,dropX:608,dropY:116,speed:.136,size:9,primary:true,melody:[]},
    {track:1,delay:.42,dropX:576,dropY:102,speed:.148,size:7,primary:false,
     melody:[[.22,659.25,'chime'],[.56,739.99,'guqin'],[.85,587.33,'chime']]},
    {track:2,delay:.90,dropX:654,dropY:92,speed:.142,size:7.5,primary:false,
     melody:[[.25,587.33,'guqin'],[.60,880.00,'chime'],[.88,659.25,'guqin']]},
    {track:3,delay:1.38,dropX:622,dropY:122,speed:.152,size:6.8,primary:false,
     melody:[[.30,739.99,'chime'],[.66,987.77,'chime'],[.90,880.00,'guqin']]},
    {track:1,delay:1.92,dropX:690,dropY:86,speed:.138,size:7.2,primary:false,
     melody:[[.36,659.25,'guqin'],[.76,587.33,'chime']]}
  ];
  // 自由模式下各轨道各水节点的非重复五声音高池（避免同一通道四音循环）
  const FREE_TRACK_NOTES=[
    [[.20,587.33],[.44,659.25],[.68,739.99],[.88,880.00]],
    [[.18,739.99],[.42,880.00],[.66,987.77],[.86,659.25]],
    [[.22,329.63],[.48,587.33],[.72,739.99],[.90,587.33]],
    [[.24,659.25],[.50,987.77],[.74,880.00],[.91,739.99]]
  ];
  const DROP_SPOTS=[[608,116],[572,102],[648,88],[688,84],[548,96],[626,108],[736,82],[590,136]];

  let age=0,completed=false,firstRunStarted=false,boughAt=-30,basketAt=-30,focus=-1,lastAt=-30;
  let trackCursor=0,freeCounter=0;
  const activated=[false,false,false],times=[-90,-90,-90];
  const heroes=[],rings=[],shed=[],pending=[];
  const motes=Array.from({length:68},()=>[rng.R(155,765),rng.R(78,370),rng.R(0,tau),rng.R(2,6)]);
  // 丰富的多轨飘瓣池：初始仅显示少量（7片），交互完成后随进度铺展成满溪落花（68片）。
  const petals=Array.from({length:68},(_,i)=>({
    track:i%4,
    start:(i*0.137)%1,
    lat:rng.R(-.48,.48),
    phase:rng.R(0,tau),
    speed:rng.R(.014,.032),
    kind:i%5===0?'bloom':i%3===0?'gold':'crimson',
    stage:i<7?-1:(i%3)
  }));
  const shine=Array.from({length:146},()=>[rng.rand(),rng.R(-.85,.85),rng.R(0,tau),rng.I(2,10)]);
  const waterBuf=sheet(960,540);

  const flowTrack=(trackIdx,u,off=0,clock=0)=>{
    const p=streamTrackAt(trackIdx,u);
    const v=p.w*off;
    return [round(p.x+v*.38),round(p.y+v+sin(clock*1.5+u*23+trackIdx*1.7)*1.1)];
  };
  const flow=(u,off=0,clock=0)=>flowTrack(0,u,off,clock);

  function ring(x,y,scale=1){
    rings.push({x,y,scale,born:age});
    if(rings.length>14)rings.shift();
  }
  function playStep(i){
    const s=stages[i];
    ring(s.x,s.y,.92);
    if(age-times[i]>.22)audio?.playStar(s.note,.73);
    if(activated[i])return;
    activated[i]=true;times[i]=age;
    if(activated.every(Boolean)){
      completed=true;
      lastAt=age;
      audio?.playInteraction('lake',-.64);
      if(!quiet){
        audio?.playStreamNote(587.33,-.15,'flute',.048);
        setTimeout(()=>{ if(completed) audio?.playStreamNote(739.99,.1,'flute',.045); }, 360);
        setTimeout(()=>{ if(completed) audio?.playStreamNote(880.00,.25,'flute',.052); }, 720);
      }
    }
    onChange?.(completed);
  }
  function spawnBlossom(opts){
    const track=opts.track??0;
    const startPos=streamTrackAt(track,opts.u??0);
    const h={
      u:opts.u??0,
      track,
      lat:opts.lat??0,
      born:age,
      drop:!!opts.drop,
      landed:!opts.drop,
      dropX:opts.dropX??608,
      dropY:opts.dropY??116,
      landX:startPos.x,
      landY:startPos.y,
      speed:opts.speed??(quiet?.46:.14),
      size:opts.size??8,
      primary:!!opts.primary,
      nodes:(opts.melody||[]).map(([nu,freq,kind])=>({u:nu,freq,kind,hit:false}))
    };
    heroes.push(h);
    if(heroes.length>24)heroes.shift();
  }
  function nextFreeTrack(){
    const order=[0,1,2,3,1,3,2,0];
    const tIdx=order[trackCursor%order.length];
    trackCursor++;
    return tIdx;
  }
  function freeMelodyFor(track){
    const base=FREE_TRACK_NOTES[track%FREE_TRACK_NOTES.length];
    const shift=(freeCounter++)%3;
    const kinds=['chime','guqin','chime','guqin'];
    return base.map(([nu,freq],k)=>{
      const octave=(shift===2&&k===2&&freq<700)?freq*1.5:freq;
      return [clamp(nu+(shift-1)*.03,.12,.94),octave,kinds[(k+shift)%4]];
    });
  }
  function emitShed(cx,cy,count){
    for(let n=0;n<count;n++){
      shed.push([cx+rng.R(-58,68),cy+rng.R(-24,24),age+rng.R(0,.34),rng.R(-29,18),rng.R(1.5,2.6),rng.rand()*tau]);
    }
    if(shed.length>110)shed.splice(0,shed.length-110);
  }
  function isAnchorVisible(id){
    return completed || id==='bough';
  }
  function activate(id,wx,wy){
    // 严格遵守交互顺序：首次主交互完成前，仅允许点击花枝（及空水面轻起涟漪），不提前触发桥与水纹亮点。
    if(!completed && id!=='bough' && id!=='pond') return;
    if(id==='bough'){
      boughAt=age;
      emitShed(620,108,22);
      if(!firstRunStarted){
        firstRunStarted=true;
        audio?.playStar(4,.59);
        if(quiet){
          spawnBlossom({track:0,u:0,drop:true,dropX:608,dropY:116,speed:.46,size:9,primary:true});
        }else{
          for(const item of FIRST_CHOREO){
            if(item.delay<=0) spawnBlossom({...item,u:0,drop:true});
            else pending.push({...item,at:age+item.delay});
          }
        }
      }else if(!completed){
        // 首次编排进行中再次点击花枝：可额外飘落一朵自由副花，不影响主旋律与阶段
        const tr=nextFreeTrack();
        const [dx,dy]=DROP_SPOTS[(trackCursor+2)%DROP_SPOTS.length];
        spawnBlossom({track:tr,u:0,drop:true,dropX:dx,dropY:dy,speed:.145,size:7.2,primary:false,melody:freeMelodyFor(tr)});
      }else{
        // 主交互完成后：每次点击完全由用户控制落花数量与时机，随机选点沿不同轨道飘动并奏响自由五音
        const tr1=nextFreeTrack();
        const [dx1,dy1]=DROP_SPOTS[freeCounter%DROP_SPOTS.length];
        audio?.playStreamNote(FREE_TRACK_NOTES[tr1][0][1],.35,'guqin',.048);
        spawnBlossom({
          track:tr1,u:0,drop:true,dropX:dx1,dropY:dy1,
          lat:rng.R(-.18,.18),speed:quiet?.46:rng.R(.125,.165),size:rng.R(6.8,8.8),
          primary:false,melody:freeMelodyFor(tr1)
        });
        if(!quiet && freeCounter%2===1){
          const tr2=nextFreeTrack();
          const [dx2,dy2]=DROP_SPOTS[(freeCounter+3)%DROP_SPOTS.length];
          pending.push({
            at:age+.28,track:tr2,u:0,drop:true,dropX:dx2,dropY:dy2,
            lat:rng.R(-.18,.18),speed:rng.R(.13,.168),size:rng.R(6.2,7.8),
            primary:false,melody:freeMelodyFor(tr2)
          });
        }
      }
    }else if(id==='basket'){
      basketAt=age;
      ring(591,306,.72);
      audio?.playInteraction('lake',.52);
      audio?.playStreamNote(659.25,.42,'chime',.046);
      spawnBlossom({track:2,u:.16,drop:false,speed:quiet?.46:.145,size:7.6,melody:freeMelodyFor(2)});
    }else if(id==='pond'&&Number.isFinite(wx)&&Number.isFinite(wy)){
      ring(wx,wy,.66);
      audio?.playInteraction('lake',clamp((wx-480)/350,-1,1));
    }else{
      // 已解锁的桥/分水石/回水湾自由互动：在对应位置激起涟漪并放流一朵对应轨道的落花
      const i=['foam','bridge','pool'].indexOf(id);
      if(i<0)return;
      const tr=[3,1,2][i];
      const startU=[.22,.50,.72][i];
      const pt=streamTrackAt(tr,startU);
      ring(pt.x,pt.y,.92);
      audio?.playStreamNote([739.99,880.00,587.33][i],clamp((pt.x-480)/340,-1,1),'chime',.054);
      spawnBlossom({track:tr,u:startU,drop:false,speed:quiet?.46:.15,size:7.6,melody:freeMelodyFor(tr)});
    }
  }
  function tick(dt){
    age+=dt;
    for(let i=pending.length-1;i>=0;i--){
      if(age>=pending[i].at){
        const item=pending.splice(i,1)[0];
        spawnBlossom({...item,u:item.u??0,drop:item.drop!==false});
      }
    }
    for(let i=heroes.length-1;i>=0;i--){
      const h=heroes[i];
      if(!h.landed){
        if(age-h.born<(quiet ? .15 : .82))continue;
        h.landed=true;
        ring(h.landX,h.landY,h.primary?.95:.68);
        if(h.primary) audio?.playInteraction('lake',.68);
      }
      const prev=h.u;
      h.u+=dt*(quiet ? .46 : h.speed);
      if(h.primary){
        for(let k=0;k<3;k++)if(prev<stages[k].u&&h.u>=stages[k].u)playStep(k);
      }
      for(const nd of h.nodes){
        if(!nd.hit && prev<nd.u && h.u>=nd.u){
          nd.hit=true;
          const [nx,ny]=flowTrack(h.track,nd.u,h.lat,age);
          ring(nx,ny,.58);
          audio?.playStreamNote(nd.freq,clamp((nx-480)/340,-1,1),nd.kind,.044);
        }
      }
      if(h.u>=1)heroes.splice(i,1);
    }
    for(let i=shed.length-1;i>=0;i--)if(age-shed[i][2]>shed[i][4])shed.splice(i,1);
    while(rings.length&&age-rings[0].born>1.9)rings.shift();
  }

  // 主副交织的曲水与双排隔行错开的五瓣绛花（呼应《落花流水锦》"隔行错列"），
  // 初始水面沉静留白，随阶段点亮后满溪织成金绿曲水与繁密落花。
  const blooms=[
    [0,.138,0,0],[0,.315,0,0],[0,.589,1,0],[0,.755,2,0],[0,.923,2,0],
    // 隔行错开的副排落花，随各段解锁盛放，显著拉开交互前后对比
    [1,.245,0,.05],[2,.385,1,-.04],[1,.515,1,.04],[2,.665,2,-.06],[1,.825,2,.06],[2,.885,2,-.05]
  ];
  const curls=[[.23,0],[.40,1],[.676,1],[.838,2]];
  const mainCenters=[.138,.315,.589,.755,.923];
  const waveSamples=STREAM_SAMPLES.map(({x,y,w,u})=>{
    const t=clamp((u-.04)/.11)*clamp((1-u)/.065);
    const gap=min(...mainCenters.map(center=>abs(u-center)));
    const bend=cos(min(1,gap/.084)*PI);
    return [x,y,w,u,t,bend];
  });
  function weave(c,time,energy,study){
    const strength=times.map((v,i)=>study ? 1 : activated[i] ? smooth((age-v)/.65) : 0);
    const totalLit=(strength[0]+strength[1]+strength[2])/3;
    const trails=heroes.filter(h=>h.landed);
    const phase=quiet?0:sin(time*1.4);

    // 1) 主河道并行曲水金丝纹（未点亮时隐退，只随花过与阶段解锁明亮铺展）
    for(const [x,y,w,u,t,bend] of waveSamples){
      if(t<.09)continue;
      const idx=u<.35?0:u<.62?1:2;
      let amt=max(strength[idx]*.92,focus===2 ? .96 : 0);
      for(const h of trails)if(h.track===0&&u<=h.u&&u>h.u-.25)amt=max(amt,1-(h.u-u)*2.8);
      if(amt<.02)continue;
      const width=(11+bend*6.5+phase*1.2)*t;
      const a=.55+sin(u*18+time*1.35)*.25;
      for(let j=0;j<8;j++){
        const s=(j<4?1:-1)*(width+(j%4)*3.25*t);
        const sx=round(x+s*.4),sy=round(y+s);
        c.globalAlpha=clamp((.75+a*.32+energy*.14)*amt*t*(j%4===0?1:.64));
        rect(c,sx,sy,2,1,j%4===0?'#fff8bc':j%4===1?'#aee8c8':j%4===2?'#f6cd70':'#a8e2b6');
      }
    }
    // 2) 南北两侧副水线（阶段解锁或自由落花经过时亮起，令满溪纹样层次饱满）
    for(const [ti,samples] of [[1,STREAM_NORTH_SAMPLES],[2,STREAM_SOUTH_SAMPLES]]){
      for(const {x,y,u} of samples){
        const t=clamp((u-.05)/.12)*clamp((1-u)/.08);
        if(t<.1)continue;
        const idx=u<.35?0:u<.62?1:2;
        let amt=strength[idx]*.62;
        for(const h of trails)if(h.track===ti&&u<=h.u&&u>h.u-.24)amt=max(amt,.9*(1-(h.u-u)*3));
        if(amt<.04)continue;
        for(const s of [-4,0,4]){
          c.globalAlpha=clamp(amt*t*(s===0?.85:.48));
          rect(c,round(x+s*.35),round(y+s),2,1,s===0?'#fff3b0':'#9be0bd');
        }
      }
    }
    c.globalAlpha=1;

    // 3) 卷浪（未解锁时仅极淡若隐若现，解锁后明晰翻卷）
    for(const [u,i] of curls){
      const [x,y]=flow(u,0,time);
      const on=max(strength[i],focus===1 ? .9 : 0);
      if(on<.02 && i>0)continue;
      c.globalAlpha=clamp((i===0?.18:0)+on*.82);
      streamFoam(c,x,y,.82+on*.36,'#fff3bc');
      c.globalAlpha=1;
    }

    // 4) 隔行错列的绛红五瓣落花（初始画面为空水静溪，交互后随三段绽放满溪双排落花）
    for(const [trackIdx,u,i,lat] of blooms){
      const on=max(strength[i],focus===0 ? .95 : 0);
      if(on<.02)continue;
      const [x,y]=flowTrack(trackIdx,u,lat,time);
      c.globalAlpha=clamp(on*1.15);
      const r=trackIdx===0 ? (4.4+on*3.6) : (3.8+on*2.6);
      streamFlower(c,x,y,r,on*.92,.25+trackIdx*.8+phase*.08);
      c.globalAlpha=1;
    }

    // 5) 完成后溪面暖金晨光漫射，让"交互前后"画面氛围形成鲜明递进
    if(totalLit>.05){
      c.save();
      c.globalAlpha=totalLit*.34;
      glow(c,340,342,210,96,'#ffd98a88');
      glow(c,525,244,125,58,'#ffcf8266');
      c.restore();
    }
    if(completed&&age-lastAt<3.4){
      const p=clamp((age-lastAt)/3.4);
      for(let i=0;i<32;i++){
        const u=i/33+.015,[x,y]=flowTrack(i%4,u,.42*sin(i*1.88),time);
        c.globalAlpha=sin(p*PI)*.88;gleam(c,x,y-p*13,i%3===0?2:1,'#fff7be');
      }
      c.globalAlpha=1;
    }
  }
  function water(c,time,energy,study){
    const strength=times.map((v,i)=>study ? 1 : activated[i] ? smooth((age-v)/.65) : 0);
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
    // 多轨飘浮花瓣：初始仅 7 枚零星落瓣，各阶段点亮后增至 68 枚缤纷红花与碎瓣流遍全溪
    for(const p of petals){
      const vis=p.stage<0 ? 1 : strength[p.stage];
      if(vis<.02)continue;
      const u=(p.start+time*p.speed)%1;
      const [x,y]=flowTrack(p.track,u,p.lat+sin(p.phase+time*.8)*.04,time);
      c.globalAlpha=vis;
      if(p.kind==='bloom'){
        streamFlower(c,x,y,3.2,vis*.4,p.phase+u*3);
      }else{
        rect(c,x,y,3,2,p.kind==='gold'?'#f6bf78':'#f04c52');
        dot(c,x,y,p.kind==='gold'?'#fff1b8':'#ffc4a0');
      }
    }
    c.globalAlpha=1;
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
      const [x,y]=flowTrack(h.track,h.u,h.lat,time);
      c.globalAlpha=clamp((1-h.u)/.06);
      pixelGlow(c,x,y,h.primary?22:15,h.primary?13:9,'#ffc260bd',5,1.6);
      streamFlower(c,x,y,h.size,h.primary?1:.82,h.u*4+h.track);
      if(h.primary)gleam(c,x+6,y-7,2,'#fff7ba');
      for(let n=0;n<4;n++){
        const [px,py]=flowTrack(h.track,clamp(h.u-.012*(n+1)),h.lat+.04*sin(n*1.7+time*3),time);
        rect(c,px,py,3,1,'#fff4aa');
      }
      c.globalAlpha=1;
    }
  }
  function blitGround(place,canvas,y0,y1,animated=false,step=4){
    for(let y=y0;y<y1;y+=step){
      const h=min(step+2,y1-y+2);
      place(streamD(y+step*.5),y,c=>{c.imageSmoothingEnabled=false;c.drawImage(canvas,0,y,960,h,0,y,960,h)},animated);
    }
  }
  // Draw bridge railing posts & continuous handrails seamlessly in screen space using each post's true depth
  function drawBridgeRails(ctx,onCard,sideList,isBack){
    // Compute actual canvas transform for each post via onCard probe, then draw smooth connecting rails & upright posts
    const pts=[];
    for(const p of sideList){
      let sx=p.x, sy=p.y, sh=p.h;
      onCard(p.d,p.y,c=>{
        const m=c.getTransform();
        sx=m.a*p.x+m.c*p.y+m.e;
        sy=m.b*p.x+m.d*p.y+m.f;
        sh=p.h*m.d;
      },false);
      pts.push({sx,sy,h:sh,p});
    }
    ctx.save();
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i], b=pts[i+1];
      const ay=a.sy-a.h+4, by=b.sy-b.h+4;
      path(ctx,[a.sx,ay,(a.sx+b.sx)/2,(ay+by)/2+3,b.sx,by],'#542e23',isBack?3:2);
      path(ctx,[a.sx,ay-1,(a.sx+b.sx)/2,(ay+by)/2+2,b.sx,by-1],'#d89754');
    }
    for(const pt of pts){
      const x=round(pt.sx), y=round(pt.sy), h=round(pt.h);
      rect(ctx,x-2,y-h,5,h+4,'#3a2121');rect(ctx,x-1,y-h,3,h+2,'#99553a');
      rect(ctx,x-2,y-h,1,h,'#ce8447');rect(ctx,x-3,y-h-2,7,3,'#6a3021');
      rect(ctx,x-3,y-h-2,6,1,'#ffc16c');rect(ctx,x-2,y-3,5,2,'#e7a750');
    }
    ctx.restore();
  }
  function render({ctx,onCard,clipContours,hover,guides,study=false,audioEnergy=0,opening=1}){
    const time=quiet?0:age;
    const flatStrip=opening>=0.995;
    const postBloom=study ? 1 : (completed ? smooth((age-lastAt)/.85) : 0);
    const layer=(d,base,g)=>onCard(d,base,c=>c.drawImage(g.canvas,0,0));

    // 先在平面合成水体与落花纹样，再按卷面真实深度逐条贴合，拖动时水面与岸石零打滑。
    waterBuf.clearRect(0,0,960,540);
    water(waterBuf,time,audioEnergy,study);

    ctx.save();clipContours(ctx);
    if(flatStrip){
      blitGround(onCard,art.ground.canvas,142,438,false);
      blitGround(onCard,waterBuf.canvas,144,438,false);
    }else{
      layer(.04,295,art.ground);
      onCard(.04,295,c=>c.drawImage(waterBuf.canvas,0,0));
    }
    // 由远到近的分层景物（彻底拆离后岸、竹林、瀑布、河中石、连续立体木桥、竹篮与多层次近景）
    layer(WOODS_D,172,art.woods);
    onCard(FALLS_D,188,c=>{
      c.drawImage(art.falls.canvas,0,0);
      for(let n=0;n<23;n++){
        const y=(n*11.75+time*39)%54;
        const x=644-y*.39+sin(n*78.96)*(11+y*.19);
        line(c,x,130+y,x-1,135+y,n%3?'#c2efd599':'#fffde1b3');
        rect(c,596+n*2.45,188+sin(time*4+n)*2,3,1,'#eefed9aa');
      }
    });
    layer(BAMBOO_FAR_D,208,art.bambooFar);
    layer(BANK_FAR_D,222,art.bankFar);
    onCard(STONES_FAR_D,233,c=>{
      c.drawImage(art.stonesFar.canvas,0,0);
      streamFoam(c,543,240,1+sin(time*3)*.11,activated[0]||focus===1?'#fff4cc':'#b0dfc6');
      if(focus===3)pixelGlow(c,340,234,92,30,'#ffda5788');
    });
    layer(BAMBOO_MID_D,252,art.bambooMid);
    layer(BANK_MID_D,312,art.bankMid);
    onCard(BASKET_D,316,c=>{
      const t=age-basketAt;
      c.drawImage(art.basket.canvas,0,!quiet&&t<1?round(sin(t*18)*3*Math.exp(-t*3)):0);
      if(t<1)pixelGlow(c,623,293,34,23,'#ffb4558c',5,1.2,sin(PI*t));
      if(postBloom>.05){
        c.globalAlpha=postBloom;
        streamFlower(c,615,302,4,.5,.4);
        streamFlower(c,644,307,3.5,.4,1.2);
        c.globalAlpha=1;
      }
    });
    layer(STONES_MID_D,338,art.stonesMid);
    // 桥面与石墩按 2px 连续贴合卷面深度（零台阶接缝、两端贴岸），栏杆竖柱按各自落脚深度无缝连结
    if(flatStrip){
      drawBridgeRails(ctx,onCard,art.bridgePosts.back,true);
      blitGround(onCard,art.bridgeDeck.canvas,196,386,false,2);
      if(postBloom>.05){
        for(const [fx,fy,r,a] of [[446,262,4,.2],[468,280,3.5,1.1],[518,320,4,.7]]){
          onCard(streamD(fy),fy,c=>{c.globalAlpha=postBloom;streamFlower(c,fx,fy,r,.6,a);c.globalAlpha=1},false);
        }
      }
      drawBridgeRails(ctx,onCard,art.bridgePosts.front,false);
    }else{
      layer(streamD(288),298,art.bridge);
    }
    layer(NEAR_LEFT_D,370,art.nearLeft);
    layer(NEAR_RIGHT_D,378,art.nearRight);
    onCard(STONES_NEAR_D,398,c=>{
      c.drawImage(art.stonesNear.canvas,0,0);
      if(postBloom>.05){
        c.globalAlpha=postBloom;
        streamFlower(c,292,402,3.8,.5,.5);
        streamFlower(c,190,378,4,.6,1.3);
        c.globalAlpha=1;
      }
    });
    layer(FRONT_D,425,art.front);
    ctx.restore();

    // 右上红花老树以其树根 y=264 对应深度贴岸站立，树冠允许探出画幅外缘。
    onCard(BOUGH_D,264,c=>{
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
    // 空中正在飘落的花朵与谷间晨光微尘
    onCard(BOUGH_D,240,c=>{
      for(const h of heroes)if(!h.landed){
        const p=clamp((age-h.born)/(quiet ? .15 : .82));
        const x=h.dropX+(h.landX-h.dropX)*p+sin(p*PI*2+h.track)*8;
        const y=h.dropY+(h.landY-h.dropY)*(p*.35+.65*p*p);
        streamFlower(c,x,y,h.size*.92,1,p*PI+h.track);
      }
      const moteLimit=completed?motes.length:38;
      for(let mi=0;mi<moteLimit;mi++){
        const [x,y,s,v]=motes[mi];
        c.globalAlpha=(.26+(completed?.16:0))+.24*sin(time*1.44+s);
        dot(c,x+sin(time*.3+s)*v,y+cos(time*.56+s)*v,completed&&mi%3===0?'#ffd898':'#fff5ad',v>5?2:1);
      }
      c.globalAlpha=1;
    });
  }
  function mask(target,onCardCtx){
    blitGround((...a)=>onCardCtx(target,...a),art.creekMask.canvas,144,438,false);
    target.globalCompositeOperation='destination-out';
    const cuts=[
      [WOODS_D,172,art.woods],[FALLS_D,188,art.falls],
      [BAMBOO_FAR_D,208,art.bambooFar],[BANK_FAR_D,222,art.bankFar],[STONES_FAR_D,233,art.stonesFar],
      [BAMBOO_MID_D,252,art.bambooMid],[BANK_MID_D,312,art.bankMid],[BASKET_D,316,art.basket],
      [STONES_MID_D,338,art.stonesMid],[NEAR_LEFT_D,370,art.nearLeft],[NEAR_RIGHT_D,378,art.nearRight],
      [STONES_NEAR_D,398,art.stonesNear],[FRONT_D,425,art.front],[BOUGH_D,264,art.boughs]
    ];
    for(const [d,y,g] of cuts) onCardCtx(target,d,y,c=>c.drawImage(g.canvas,0,0));
    blitGround((...a)=>onCardCtx(target,...a),art.bridgeDeck.canvas,196,386,false,4);
    target.globalCompositeOperation='source-over';
  }
  function hit(local){
    const [x,y]=local(BOUGH_D);
    if(art.crowns.some(([a,b,w,h])=>((x-a)/(w+6))**2+((y-b)/(h+6))**2<=1))return 'bough';
    if(!completed) return '';
    {
      const [u,v]=local(BASKET_D);
      if(u>=0 && v>=0 && u<960 && v<540 && art.basket.getImageData(round(u),round(v),1,1).data[3]>95) return 'basket';
    }
    {
      const [u0,v0]=local(streamD(288));
      const [u,v]=local(streamD(v0));
      if(u>=0 && v>=0 && u<960 && v<540 && art.bridge.getImageData(round(u),round(v),1,1).data[3]>95) return 'bridge';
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
      [0,608,116,BOUGH_D,.02,.72,95],
      [2,543,240,STONES_FAR_D,.12,.63,66],
      [4,306,346,streamD(346),.26,.64,51]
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
    completed=false;firstRunStarted=false;focus=-1;age=0;lastAt=boughAt=basketAt=-30;
    trackCursor=0;freeCounter=0;
    activated.fill(false);times.fill(-90);heroes.length=rings.length=shed.length=pending.length=0;
  }
  // 花树和后岸竹林从各自根部展开，其余层平铺，随斜向水线显露。
  function unfold(d,o){
    return d===BOUGH_D ? smooth((o-.20)/.55) : d===WOODS_D ? smooth((o-.13)/.54) : 1;
  }
  const cfg={
    win:LUOHUA_WINDOW,backY:STREAM_BACK,frontY:STREAM_FRONT,border:STREAM_BORDER,motifs:STREAM_MOTIFS,
    verse:STREAM_VERSE,photo:LUOHUA_PHOTO,alt:'落花流水锦，蜀锦织绣博物馆复原织造',bg:'#07161e',
    num:'卷三',title:'浣花春晓',docTitle:'纹生 · 卷三 浣花春晓',caption:'落花流水锦　·　蜀锦织绣博物馆复原织造',
    skip:'轻触画卷，入溪寻春',
    get hint(){return completed?'自由轻点花枝、分水石、木桥、回水湾或竹篮，看多轨落花':'先轻点右上花枝，看落花顺溪而下'},
    sound:'溪水与五音',soundOn:'已开启浣花溪水与五音',place:'春溪',lead:'bough',
    exportTitle:'卷三  ·  浣花春晓',exportSub:'取意《落花流水锦》',file:'纹生·浣花春晓.png'
  };
  return {scroll,sky:art.sky,anchors,rings,cfg,groundDepth:streamD,isAnchorVisible,render,mask,tick,activate,reset,hit,reveal,lift,unfold,
    light:{x:302,y:376,d:streamD(376),amt:.32},
    setColorHighlight(i){focus=i},
    get age(){return age},get activated(){return activated},get completed(){return completed},
    get progress(){return activated.filter(Boolean).length/3},
    get state(){return {activated:[...activated],completed,firstRunStarted,heroCount:heroes.length,tracksUsed:[...new Set(heroes.map(h=>h.track))],rippleCount:rings.length,focus,age}}
  };
}
