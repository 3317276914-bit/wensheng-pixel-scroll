'use strict';
// 卷四 · 星汉与霄灯。只生成一次天幕底图，行云的时间与霄灯共用，和镜头转角无关。
// 每项依次为横移、起伏、角速度、相位。单位为原生画格和秒。
const LA_CLOUDS={
  hazeWest:[37,2.2,.077,.32], hazeEast:[29,2.8,.092,-.47], hazeBelow:[21,1.9,.069,.72],
  cloudWest:[15,1.4,.13,.27], cloudPeak:[20,1.6,.097,-.36],
  cloudEast:[12,1.2,.144,.57], cloudLow:[9,1.4,.156,-.48],
  giltWest:[10,2.8,.184,.57], giltEast:[-12,3.3,.164,-.36],
  giltTop:[14,2.4,.134,-.79], giltHigh:[-18,3.5,.129,.23],
  giltSW:[7,1.65,.194,-.38], giltSE:[-8,1.82,.172,.64]
};
function laCloudShift(name,t) {
  const [dx,dy,s,phase]=LA_CLOUDS[name],u=t*s;
  return [dx*(sin(u+phase)-sin(phase))+.8*(sin(u*2.47+phase)-sin(phase)),
    dy*(cos(phase)-cos(1.36*u+phase))-.54*dy*sin(1.91*u)];
}

// 仅在各朵云自己的透明画布里扫过一道金线。满月和星河从不参与混合。
function laCloudPainter(skies){
  const buffers=new Map();
  for(const p of skies)if(p.name.startsWith('gilt')){
    const {width:w,height:h}=p.lit,b=sheet(w,h);
    const wave=b.createLinearGradient(-56,0,56,0);
    for(const [f,a] of [[0,0],[.26,.18],[.47,.53],[.53,.6],[.75,.15],[1,0]])
      wave.addColorStop(f,'rgba(255,212,125,'+a+')');
    buffers.set(p.name,{b,wave});
  }
  return (c,p,t)=>{
    if(!t||!LA_CLOUDS[p.name]){c.drawImage(p.lit,p.left,p.top);return;}
    const [x,y]=laCloudShift(p.name,t);
    const gold=buffers.get(p.name);
    c.save();
    // 半透明的云气在相邻两格之间过渡，成图仍是 704 × 396 的整数网格。
    c.imageSmoothingEnabled=true;
    if(gold){
      const {b,wave}=gold,w=p.lit.width,h=p.lit.height;
      const [, ,speed,phase]=LA_CLOUDS[p.name],a=t*speed;
      b.globalCompositeOperation='copy';
      b.drawImage(p.lit,0,0);
      b.globalCompositeOperation='source-atop';
      const u=t*(.045+speed*.087)+phase+1.3,spot=(u-floor(u))*(w+112)-56;
      b.save();b.translate(spot,0);b.fillStyle=wave;b.fillRect(-56,0,112,h);b.restore();
      c.translate(p.left+x,p.top+y);
      const base=p.name==='giltSW'||p.name==='giltSE';
      // 云尾略迟于云头，细线不切段。卷底留出题诗的空白。
      const sy=1+(base ? .036 : .068)*sin(1.51*a+phase),slant=(base ? .009 : .022)*sin(a*1.8);
      c.translate(w/2,h/2);c.transform(1,slant,0,sy,0,0);
      c.drawImage(b.canvas,-w/2,-h/2);
    }else c.drawImage(p.lit,p.left+x,p.top+y);
    c.restore();
  };
}

// 将月轮、山雾和金线祥云分别采样到同一网格。天空始终是可独立显隐的图层。
function laPixelSky(details) {
  const k=LA_GRID,w=LA_PIXEL_WIDTH,h=LA_PIXEL_HEIGHT,skies=[];
  const r=createRng(934501);
  function layer(name,title,left,top,width,height){
    const c=sheet(width,height);
    skies.push({name,title,zone:'天幕',lit:c.canvas,left,top,
      x:left/k,y:top/k,w:width/k,h:height/k});
    c.translate(-left,-top);
    return c;
  }
  // 横竖屏留白都平滑接回画外靛色，不拉伸中心画幅。
  const pad=136;
  let c=layer('sky','靛青夜色',-pad,-pad,w+pad*2,h+pad*2);
  const stops=[
    [0,[9,15,39]],[.2,[15,24,52]],[.345,[30,36,70]],[.49,[59,48,76]],
    [.597,[43,38,62]],[.725,[18,20,43]],[.88,[11,15,36]],[1,[9,14,33]]
  ];
  const data=c.createImageData(w,h),d=data.data;
  for(let j=0,idx=1;j<h;j++){
    const y=j/h;
    if(y>stops[idx][0])idx++;
    const [a,left]=stops[idx-1],[b,right]=stops[idx];
    for(let i=0;i<w;i++){
      const x=i/w,amount=1-.57*pow(abs(2*x-1),2)*smooth(y*4)*smooth((.9-y)*5);
      const n=4*(j*w+i),step=BAYER4[(j&3)*4+(i&3)]/16;
      const frac=(y-a)/(b-a);
      const m=floor(frac*8+step*.82+r.rand()*.16)/8;
      for(let q=0;q<3;q++){
        d[n+q]=round((left[q]*(1-m)+right[q]*m)*amount+stops[0][1][q]*(1-amount));
      }
      d[n+3]=255;
    }
  }

  const bg=parseColor(LANTERN_BG);
  const margins=c.createImageData(c.canvas.width,c.canvas.height);
  for(let j=-pad;j<h+pad;j++)for(let i=-pad;i<w+pad;i++){
    if(j>=0&&j<h&&i>=0&&i<w)continue;
    const u=clamp(i,0,w-1),v=clamp(j,0,h-1);
    const mix=smooth(1-hypot(u-i,v-j)/pad);
    const m=((j+pad)*margins.width+i+pad)*4;
    for(let q=0;q<3;q++)margins.data[m+q]=bg[q]+(d[4*(v*w+u)+q]-bg[q])*mix;
    margins.data[m+3]=255;
  }
  c.putImageData(margins,0,0);
  c.putImageData(data,pad,pad);
  pixelGlow(c,502*k,232*k,390*k,137*k,'#c2737d4e',14,1.33);
  pixelGlow(c,575*k,142*k,195*k,123*k,'#6e6da638',12,1.25);
  for(const p of details){
    if(p.name==='moon')continue;
    const x=round(p.x*k),y=round(p.y*k),width=round(p.w*k),height=round(p.h*k);
    c=layer(p.name,p.title,x,y,width,height);
    c.imageSmoothingEnabled=true;
    if(p.name.startsWith('gilt'))c.globalAlpha=.93;
    c.drawImage(p.lit,x,y,width,height);
  }
  c=layer('galaxy','星汉 · 蓝紫星尘',round(w*.24),-80,round(w*.84),round(h*.64));
  // 星汉由暗带、星团和单点疏星组成，天边只取少量细长的月下流云。
  for(let n=0;n<495;n++){
    const x=r.R(242,966),y=109-(x-460)*.308+sin(x*.021)*7+r.gaussian()*27+4;
    if(y<0)continue;
    const amp=smooth((x-290)/305)*smooth((955-x)/158);
    const rad=r.R(5,33);
    c.globalAlpha=r.R(.1,.41)*amp;
    pixelGlow(c,x*k,y*k,rad*k,rad*k*.65,'#637dd12a',5,2);
  }
  for(let i=0;i<14015;i++){
    const x=r.R(258,994),t=sin(x*.024)*4;
    const off=r.gaussian()*r.R(12,57);
    const y=115-(x-454)*.308+t+sin(x*.053)*4+off;
    if(y<-.1)continue;
    const a=smooth((x-310)/280)*smooth((980-x)/210);
    const lane=.44+.56*smooth(abs(off+3*sin(x/12))/10);
    c.globalAlpha=a*lane*(.29+sin(x*.061+y*.117)*.13)*r.R(.10,.78);
    dot(c,round(x*k),round(y*k),r.pick(['#768bd9','#9cb9fa','#9299ce','#5578b6']));
  }
  c.globalAlpha=1;
  c=layer('stars','疏星',0,0,w,round(h*.51));
  for(let i=0;i<606;i++){
    const x=r.I(0,w),y=r.I(0,round(h*.415));
    const light=r.rand()**4,alpha=(.12+.82*light)*smooth((.43-y/h)/.15);
    c.globalAlpha=alpha;
    if(light>.94)pixelGlow(c,x,y,4,4,'#e5985b63',6,2);
    dot(c,x,y,r.pick(['#ffdfb3','#faf2e4','#bacfff','#a5bbf8']));
  }
  for(let side of [0,1]){
    for(let n=0;n<65;n++){
      const mid=r.R(5,212),y=r.I(round(120*k),round(249*k));
      c.globalAlpha=r.R(.035,.17);
      const l=r.I(6,round(65*k)),x=round(side?w-mid*k-l:mid*k);
      rect(c,x,y,l,1,r.pick(['#b07987','#876994','#58659e']));
    }
  }
  c.globalAlpha=1;
  const x=round(laX(1030)*k),y=round(laY(182)*k),m=round(22*k);
  c=layer('halo','月华',x-80,y-80,160,160);
  pixelGlow(c,x,y,105*k,96*k,'#ad98d326',11,1.9);
  pixelGlow(c,x,y,64*k,64*k,'#ffb57256',12,2);
  pixelGlow(c,x,y,40*k,40*k,'#ffcc6d7b',12,1.77);
  const moon=details.find(p=>p.name==='moon');
  c=layer('moon',moon.title,x-m,y-m,2*m,2*m);
  c.drawImage(moon.lit,x-m,y-m,2*m,2*m);
  return skies;
}

function laPaintNight(layer) {
  const rng=createRng(41967),mx=laX(1030),my=laY(182);
  const grid=Float32Array.from({length:128*128},()=>rng.rand());
  const at=(x,y)=>grid[(x&127)+(y&127)*128];
  const noise=(x,y)=>{
    const i=floor(x),j=floor(y),a=smooth(x-i),b=smooth(y-j);
    return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
  };
  let c=layer('moon','满月',mx-22,my-22,44,44);
  const amber=['#efa352','#fab95f','#ffcf77','#ffdd8d','#ffe6a3','#fff0ba','#fff7d4'];
  const seas=[[-16,-20,10],[-25,-6,8],[-13,-6,5],[-5,-14,7],[11,-19,6],[22,-8,8],
              [17,2,4],[-18,10,7],[-8,17,5],[0,26,4],[12,20,3]];
  for(let j=-37;j<=37;j++)for(let i=-37;i<=37;i++){
    const r=hypot(i,j);
    if(r>36.6)continue;
    const n=noise(i/4,j/4)*.7+.3*noise(i/1.6,j/1.6);
    const sea=seas.some(([u,v,a])=>(i-u)**2+(j-v)**2<(a+n*7-3.5)**2);
    const color=r>34.1?6:round(3.7+.021*i+.023*j+(n-.5)*2.7-(sea?2.1:0));
    c.fillStyle=amber[clamp(color,0,6)];
    c.fillRect(mx+i*.5,my+j*.5,.5,.5);
  }

  // 不同高度的云岚分别描出受光的上缘和背光的下缘，云脚隐入同一片夜色。
  function bank(name,title,x,y,w,h,peaks,light) {
    c=layer(name,title,x,y,w,h);
    const colors=['#182548','#263665','#374779','#53639a','#867eab','#d4a1a9'];
    for(let i=0;i<w*2;i++){
      const u=i/2;
      let top=0;
      for(const [a,b,r] of peaks){
        const q=(u-a)/r;
        if(abs(q)<1)top=max(top,b*sqrt(1-q*q));
      }
      const alpha=light*smooth(u/(w*.25))*smooth((w-u)/(w*.24));
      const rim=top*(.77+.36*noise(u/11,2))+.9*noise(u/2,3);
      for(let j=0;j<h*2;j++){
        const v=j/2,depth=v-(h*.68-rim);
        if(depth<0)continue;
        const fade=smooth((h-v)/(h*.37))*smooth((top+.5)/4);
        const detail=noise(u*.12,depth*.28)*.6+noise(u*.37,depth*.54)*.4;
        const band=(detail-.5)*4.1+3.4-5*depth/(rim+2);
        const idx=clamp(round(band+(depth<.88?1.2:0)),0,5);
        c.globalAlpha=alpha*fade*(.52+detail*.47);
        c.fillStyle=colors[idx];
        c.fillRect(x+u,y+v,.5,.5);
      }
    }
    c.globalAlpha=1;
  }
  bank('hazeWest','西天 · 月下层云',300,125,256,42,[
    [14,3,29],[43,6,23],[61,5,26],[91,7,28],[110,12,23],[128,10,14],
    [141,16,15],[156,12,18],[171,9,15],[187,5,23],[213,4,28],[240,2,20]],.63);
  bank('hazeEast','东天 · 暮霭',679,133,240,44,[
    [10,10,24],[30,15,18],[58,17,25],[76,19,15],[93,12,16],[110,9,24],
    [145,6,30],[168,9,15],[188,7,21],[216,3,27]],.6);
  bank('hazeBelow','远岫 · 灯市烟霞',213,168,377,62,[
    [14,4,30],[34,10,13],[66,15,33],[103,13,19],[127,10,27],[156,9,38],
    [189,15,22],[217,12,23],[242,9,24],[277,14,26],[298,18,21],[338,11,34],[360,3,23]],.76);
  // 山脚在远景背后补出第二重剪影，避免原有的山沿在灯串上方悬空。
  c=layer('foothills','远岫 · 山脚青黛',504,149,377,131);
  for(let i=0;i<754;i++){
    const x=504+i*.5, u=x-704;
    const top=round((174+abs(u)*.24+13*(noise(x/30,10)-.5)+6*noise(x/7,4)+rng.R(-1,1))*2)/2;
    const a=smooth((x-504)/91)*smooth((881-x)/88);
    for(let y=top;y<271;y++){
      const t=smooth((y-top)/42);
      c.globalAlpha=a*smooth((271-y)/33);
      const step=clamp(floor(1.3*noise(x/9,y/6)+t*3.7+(y===top?1.8:0)),0,4);
      c.fillStyle=['#111d40','#162447','#1b2950','#262f57','#353762'][step];
      c.fillRect(x,y,.5,1);
    }
  }
  c.globalAlpha=1;
}

// 灯罩按像素逐行绘制。火芯、透过纸面的光和罩外暖晕用不同的明暗节奏。
function laFlightPaper(style) {
  const c=sheet(30,40), glowMap=sheet(96,96), shine=sheet(30,40);
  glow(glowMap,48,49,46,46,'#ff5a1823');
  glow(glowMap,48,49,30,31,'#ff6c272c');
  glow(glowMap,48,49,18,21,'#ff953c50');
  glow(glowMap,48,49,12,12,'#ffd67e8a');
  const colors=[
    ['#982339','#c83124','#eb411b','#fa6321','#ff872b','#ffac3b','#ffcc51','#ffe67a','#fff6b5'],
    ['#af3b2a','#d74725','#ed5c1e','#fc7c1c','#ff9b1c','#ffbf32','#ffd55e','#ffec82','#fff6bb'],
    ['#932539','#b82c31','#da3a27','#f15027','#fc712b','#ff9530','#ffc44b','#ffdc72','#fff2a7']
  ][style];
  // 上宽、下敛的折面，靠近底圈的纸略薄，透出白金焰色。
  for(let j=1;j<=33;j++){
    const b=j<=5?[0,6,8,10,11,12][j]:j<14?13:13-floor((j-12)*.21);
    for(let i=-b;i<b;i++){
      const x=(i+.5)/b, ax=abs(x), y=j/33;
      const shape=1.05+5.8*y+.88*Math.exp(-((x/.43)**2))-.84*ax-(x<-.51?.62:0);
      const rib=abs(ax-.54)<.05||i===-1;
      const code=clamp(round(shape-(ax>.89?1.13:0)-(rib?.48:0)-(j<4?.77:0)+(j>28?.56:0)),0,8);
      c.fillStyle=colors[code];c.fillRect(i+15,j,1,1);
      if(y>.34&&ax<.84){
        shine.globalAlpha=clamp((.89-ax)*(y-.34)*1.86);
        shine.fillStyle='#fff18e';shine.fillRect(i+15,j,1,1);
      }
    }
  }
  rect(c,9,1,12,1,'#fb8651');rect(c,6,3,3,1,'#ff9b5e');
  for(const i of [6,23])rect(c,i,6,1,9,'#ff995040');
  for(const i of [8,21])rect(c,i,19,1,10,'#ffdd703f');
  // 朱砂小菱纹，灯口的细竹圈与托火的横梗。
  if(style!==1){
    for(let j=-3;j<=3;j++){
      const dx=3-abs(j);
      rect(c,15-dx,16+j,1,1,'#c4411d91');rect(c,15+dx,16+j,1,1,'#c4411d91');
    }
    rect(c,14,15,3,3,'#ffc24daa');
  }
  rect(c,6,32,18,2,'#ffcb53');rect(c,7,33,16,2,'#a63321');
  rect(c,9,35,12,1,'#e88329');rect(c,10,33,10,2,'#ff8e20');
  rect(c,12,32,6,4,'#ffde5a');rect(c,14,28,2,8,'#fff8c5');rect(c,13,31,4,4,'#ffffd5');
  rect(c,13,36,4,1,'#f36b22');rect(c,14,37,2,1,'#cb4318');
  return {paper:c.canvas,halo:glowMap.canvas,shine:shine.canvas};
}

function laSkyLanterns() {
  // 第零帧同时是分层原稿的取景。每项为横坐标、初始高度、罩宽、起飞高度、单程秒数。
  const bands=[
    {before:'cloudLow',zone:'霄灯 · 山后',depth:-.08,alpha:.78,paths:[
      [103,198,3.2,230,46],[315,46,3.6,222,41],[366,126,3.5,228,49],[418,109,2.5,215,39],
      [453,63,3.3,202,43],[501,194,3.8,238,46.5],[528,23,2.7,224,50],[601,54,3.4,212,38],
      [621,185,3.1,226,44],[723,98,4.1,219,49.5],[787,191,2.8,234,42],[858,143,3.6,248,51]
    ]},
    {before:'westRidge',zone:'霄灯 · 云间',depth:-.25,alpha:.92,paths:[
      [212,172,6.9,237,32],[325,86,6.5,222,29.5],[438,142,7.7,219,30],[476,32,6.2,219,34],
      [548,71,7.2,232,33.5],[649,194,6.1,245,27],[755,62,7.5,241,28],[915,181,5.8,263,34.5]
    ]},
    {before:'peachW1',zone:'霄灯 · 山前',depth:-.54,alpha:1,paths:[
      [48,151,11.7,244,22.7],[395,70,14.5,224,22],[508,118,11.7,215,20.8],
      [678,39,10.4,233,24.5],[817,148,14,245,21.4],[454,196,12.5,231,22]
    ]}
  ];
  const rng=createRng(81236), textures=[0,1,2].map(laFlightPaper),items=[];
  for(const [band,g] of bands.entries()){
    for(const [x,y,w,start,seconds] of g.paths){
      const n=String(items.length+1).padStart(2,'0');
      const phase=(start-y)/(start+26);
      items.push({name:'xiao'+n,title:'霄灯 '+n,zone:g.zone,air:true,band,
        x,y,w,start,seconds,phase,depth:g.depth,alpha:g.alpha,style:items.length%3,
        wind:rng.R(5,19),seed:rng.R(0,tau),sway:rng.R(1.4,3.1)+band*.8,rate:rng.R(.47,.8)});
    }
  }
  function stack(planes){
    const list=planes.slice();
    for(const [band,g] of bands.entries()){
      const i=list.findIndex(p=>p.name===g.before);
      if(i<0)throw Error('卷四霄灯缺少远景定位层 '+g.before);
      list.splice(i,0,...items.filter(p=>p.band===band));
    }
    return list;
  }
  function draw(c,p,t,point,amount){
    if(!amount)return;
    // 初始构图取试映的灯位。重映和减弱动态共用这一帧。
    t+=LA_SKY_POSE;
    const turn=p.phase+t/p.seconds,flight=floor(turn),u=turn-flight;
    const a=t*p.rate+p.seed,b=t*.28,curl=t*.91+p.seed*2;
    const wind=p.wind*(u-p.phase)+p.sway*(sin(a)-sin(p.seed))+sin(b)*(2+p.band);
    const x=p.x+wind+sin(flight*2.41+p.seed)*sin(flight*1.49)*15;
    const y=p.start-(p.start+26)*u;
    const w=p.w*(1+.22*(p.phase-u));
    // 升到顶边前隐入夜色，远离标题、控制和月盘。重生只在完全不可见的区间发生。
    const safe=smooth((y-53)/35);
    const header=1-(1-safe)*max(smooth((331-x)/34),smooth((x-747)/37));
    const moon=smooth((hypot(x-laX(1030),y-laY(182))-22-w*.61)/19);
    const opacity=amount*p.alpha*smooth(u/.19)*smooth((1-u)/.19)*header*moon;
    if(opacity<.003)return;
    const [cx,cy]=point(480,0,p.depth);
    const tilt=-.035-.046*cos(a)-.029*cos(b)+.03*sin(curl);
    const fire=.62+.18*sin(t*3.1+p.seed)+.09*cos(t*6.6+p.seed*7)+.07*sin(t*8.7+p.seed*3);
    const {paper,halo,shine}=textures[p.style];
    c.save();c.translate(cx+x-480,cy+y);c.rotate(tilt);
    c.imageSmoothingEnabled=true;
    const alpha=c.globalAlpha*opacity;
    const size=w*5+3;
    c.globalAlpha=alpha*(.68+.32*fire);
    c.drawImage(halo,-size*.5,-size*.5+w*.29,size,size);
    c.globalAlpha=alpha;
    c.imageSmoothingEnabled=false;
    const k=w/26;
    c.drawImage(paper,-15*k,-19*k,30*k,40*k);
    c.globalAlpha=alpha*fire;
    c.drawImage(shine,-15*k,-19*k,30*k,40*k);
    if(w>5){
      c.globalAlpha=alpha*(.56+fire*.42);
      c.fillStyle='#fff7b6';
      c.fillRect(-1.6*k,14*k,3.2*k,(3+fire*4)*k);
    }
    c.restore();
  }
  return {items,stack,draw};
}
