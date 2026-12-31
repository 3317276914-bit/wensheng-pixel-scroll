// 远城、石桥和锦江处在卷台之后；落在卷内的石街、织坊、柳树和人物各有自己的落脚线。
let riverside,cityShop,bridgeArt,riverArt,lanternGlow,quay,riverStrip;
// 河面、灯影、两艘船、拱桥行人、远雨和云雾独立更新，共用开场与展开后的镜头。
const cityLayers=[
 (g,T)=>softClouds(g,T,true),riverFlow,panelLights,
 (g,T)=>skiff(g,T,1),drawBridge,(g,T)=>skiff(g,T,0),(g,T,mix)=>sheets(g,T,0,mix)
];
const bank={left:294,top:42,scale:.72};
const cityX=x=>bank.left+x*bank.scale,cityY=y=>bank.top+y*bank.scale;
function prepareCity(city,shop){
 riverside=city;cityShop=shop;
 quay=buildQuay();
 if(gl){upload(6,cityShop);upload(7,quay)}
 lanternGlow=sprite(96,96,g=>{
  const light=g.createRadialGradient(48,48,1,48,48,48);
  light.addColorStop(0,'#fff9bb');light.addColorStop(.12,'#ffcd68c7');
  light.addColorStop(.41,'#ff9a3656');light.addColorStop(1,'#ffa33900');
  g.fillStyle=light;g.fillRect(0,0,96,96)
 });
 // 挖出三个桥洞，另留两侧石岸。船有沿桥前行及穿洞两条水路。
 bridgeArt=sprite(934,230,g=>{
  g.translate(0,-350);
  const edge=new Path2D('M57 509L105 497L218 461L332 414L435 389L495 389L562 390L672 421L802 455L899 490L934 492V568H0V505Z M184 570V549C186 474 307 475 325 550V570Z M370 570V549C384 400 591 401 630 549V570Z M688 570V553C693 491 790 480 807 551V570Z');
  // 夜航灯与桥柱保留在轮廓上方。
  g.save();g.clip(edge,'evenodd');g.drawImage(city,0,0);g.restore();
  for(const [x,y] of bridgeLights)g.drawImage(city,x-7,y-8,14,36,x-7,y-8,14,36);
  const sides=g.createLinearGradient(0,0,926,0);
  sides.addColorStop(0,'#0000');sides.addColorStop(.14,'#000');sides.addColorStop(.86,'#000');sides.addColorStop(1,'#0000');
  g.globalCompositeOperation='destination-in';g.fillStyle=sides;g.fillRect(0,350,934,230)
 });
 riverStrip=sprite(W,117,()=>{}).getContext('2d');
 riverArt=sprite(2172,157,g=>g.drawImage(city,0,567,2172,157,0,0,2172,157));
}
const bridgeLights=[[164,456],[338,411],[447,380],[562,384],[673,422],[802,459]];
function citySky(day){
 const sky=layer(),g=sky.getContext('2d');
 g.fillStyle=day?'#051728':'#071829';g.fillRect(0,0,W,H);
 const roof=sprite(W,593,q=>{
  const {left,top,scale}=bank;
  // 远城延伸至画幅两端。用暗处的鳞瓦衔接画卷外的留白，而不复制标志性的城楼与高塔。
  q.drawImage(riverside,1616,0,556,724,-33,top-4,413,529);
  const shore=sprite(2172,724,s=>{
   s.drawImage(riverside,0,0);
   // 桥背后的沿河店铺比桥面略暗，透过桥洞仍可见成排的窗灯。
   s.save();
   const fill=new Path2D('M69 481L259 404L377 351L601 353L814 423L935 472L929 570H63Z');
   s.clip(fill);
   s.drawImage(riverside,864,292,1121,274,60,341,889,226);
   s.fillStyle='#3654767d';s.fillRect(20,322,943,248);s.restore();
   s.globalCompositeOperation='destination-in';
   const fade=s.createLinearGradient(0,0,102,0);fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
   s.fillStyle=fade;s.fillRect(0,0,2172,724)
  });
  q.drawImage(shore,left,top,2172*scale,724*scale);
  q.globalCompositeOperation='destination-in';
  const f=q.createLinearGradient(0,top-4,0,top+724*scale);
  f.addColorStop(0,'#0000');f.addColorStop(.15,'#000');f.addColorStop(.83,'#000');f.addColorStop(.99,'#0000');
  q.fillStyle=f;q.fillRect(0,0,W,593);
 });
 g.drawImage(roof,0,0);
 const fog=g.createLinearGradient(0,10,0,565);
 for(const [v,col] of (day?[[0,'#0414248c'],[.32,'#11757546'],[.50,'#df86512c'],[.71,'#4c535c1e'],[1,'#071925e8']]:
  [[0,'#0617338a'],[.35,'#1a465733'],[.58,'#6fa7b929'],[.78,'#13345020'],[1,'#071425c9']]))fog.addColorStop(v,col);
 g.fillStyle=fog;g.fillRect(0,0,W,575);
 // 一盏盏窗灯沿河铺开。转伞后雨幕变成金线，天光从高塔后透过。
 if(day){
  const sun=g.createRadialGradient(781,247,18,781,247,478);
  sun.addColorStop(0,'#ffe7ae60');sun.addColorStop(.38,'#f1a46647');sun.addColorStop(1,'#ff8f6500');
  g.globalCompositeOperation='screen';g.fillStyle=sun;g.fillRect(170,0,1310,471);
  g.globalCompositeOperation='source-over';
  const p=g.getImageData(0,0,W,565),d=p.data;
  for(let i=0;i<d.length;i+=4){
   const hi=smooth((d[i]-d[i+2]*.81-12)/69);
   d[i]=d[i]*.91+hi*46;d[i+1]=d[i+1]*1.01+hi*23;d[i+2]=d[i+2]*.94+hi*6
  }
  g.putImageData(p,0,0)
 }
 const hem=g.createLinearGradient(0,0,W,0);
 for(const [pos,col] of [[0,'#041020db'],[.15,'#05152889'],[.29,'#07132110'],[.55,'#07132104'],[.83,'#07132243'],[1,'#030d21de']])hem.addColorStop(pos,col);
 g.fillStyle=hem;g.fillRect(0,0,W,H);
 const base=g.createLinearGradient(0,405,0,572);
 base.addColorStop(0,'#06152500');base.addColorStop(1,'#061525');g.fillStyle=base;g.fillRect(0,405,W,H);
 return sky
}
function lampSpot(g,x,y,r,a){
 if(a<.005)return;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp(a);
 g.drawImage(lanternGlow,x-r,y-r,2*r,2*r);g.restore()
}
function bridgeDeck(x){
 return 403+Math.pow(Math.min(1,Math.abs(x-488)/396),1.68)*95
}
function crossing(g,T,j){
 const dir=j%2?1:-1,u=(T*(.043+.009*rng(j))+[.17,.29,.43,.84,.68][j])%1;
 const x=149+681*(dir>0?u:1-u),step=sin(T*8.93+j*14),y=bridgeDeck(x);
 g.save();g.translate(x,y-Math.abs(step)*1.22);
 g.globalAlpha=smooth(u*18)*smooth((1-u)*18);
 const k=.96+.22*rng(j+84);g.scale(dir*k,k);
 function line(col,w,x0,y0,x1,y1){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()
 }
 for(let h of [-1,1])line('#182635',3,h*2,-15,h*step*6,0);
 g.fillStyle='#10223c';g.fillRect(-4,-28,8,9);
 g.fillStyle='#e3ad75';g.fillRect(2,-26,3,4);
 g.fillStyle=['#1a444b','#9f4127','#346987','#192b43','#975a36'][j];
 g.beginPath();g.moveTo(-4,-20);g.lineTo(4,-21);g.lineTo(10,-5);g.lineTo(-8,-5);g.fill();
 line('#f5c698',1,5,-35,5,-14);line('#242338',3,0,-19,5,-14);
 const color=['#edac5e','#aa2731','#c9d2c0','#e0a768','#9c2234'][j];
 g.translate(4,-29);g.rotate(.09+.047*step);
 g.fillStyle='#1a2d44';g.beginPath();g.ellipse(0,1,18,3,0,0,2*PI);g.fill();
 g.fillStyle=color;g.beginPath();g.moveTo(-18,0);g.quadraticCurveTo(0,-21,18,0);g.fill();
 line('#fff1b9',1,-12,-4,0,-10);line('#492733',2,0,-10,0,-13);g.restore()
}
function drawBridge(g,T,mix){
 g.save();
 // 石桥比城墙更近。卷台转动时保持塔与天空固定，仅桥面和江上人物发生少量视差。
 g.translate(bank.left-theta*268,bank.top-pitchView*116);
 g.scale(bank.scale,bank.scale);
 for(let j=0;j<5;j++)crossing(g,T,j);
 g.drawImage(bridgeArt,0,350);
 if(mix>0||well>0){
  g.save();g.globalCompositeOperation='screen';
  for(let j=0;j<26;j++){
   const x=185+23*j;
   const q=Math.max(.32*mix,.86*well*bellCurve((j/25-(time-echoAt)*.89)*5));
   g.strokeStyle='#ffc869';g.globalAlpha=q;g.lineWidth=1.96;
   g.beginPath();g.moveTo(x,bridgeDeck(x)+9);g.lineTo(x+22,bridgeDeck(x+22)+9);g.stroke()
  }
  g.restore()
 }
 for(const [i,[x,y]] of bridgeLights.entries()){
  // 五音与五盏桥灯逐一对应，檐下、石街和拱桥回放共用同一组落点。
  const note=i&&!quiet?exp(-3.1*Math.max(0,time-rainNotes[i-1])):0;
  const passing=quiet?0:bellCurve((age-2.02-i*.158)/.24);
  const litUp=Math.max(note,passing);
  lampSpot(g,x,y,29+litUp*68,.38+.17*sin(T*4+i)+.32*mix+.64*litUp);
  if(litUp>.03||mix>.1){
   g.save();g.globalCompositeOperation='screen';
   const amp=.18*mix+.82*litUp;
   g.fillStyle='#ffdc88';g.globalAlpha=amp;
   g.fillRect(x-2,y-7,4,15);
   for(let j=0;j<19;j++){
    const v=j/18,dx=sin(2.6*j+i+T*4.77)*(2+v*8);
    g.globalAlpha=amp*(1-v)*(.56+.29*sin(4*j+T*5.3));
    g.fillRect(x+dx-6,571+v*68,12+4*cos(j*.87+T*2.5),1.9)
   }
   g.restore()
  }
 }
 g.restore()
}
function cityLife(g,T,mix){
 if(weather>.01){
  g.save();g.fillStyle='#001937';g.globalAlpha=.37*weather;
  g.fillRect(0,0,W,511);g.restore()
 }
 for(const draw of cityLayers)draw(g,T,mix);
}

function riverFlow(target,T,mix){
 // 每一排波纹按离岸距离获得不同的波长、相位和反光。江水在城下，石阶倒影在卷上。
 const g=riverStrip;
 g.clearRect(0,0,W,117);g.save();
 const x=bank.left,y=0,scale=bank.scale;
 for(let row=0;row<112;row+=2){
  const v=row/112;
  const a=sin(row*.42-T*2.46)+.82*sin(1.56*row+T*4.52);
  g.globalAlpha=(1-smooth((row-82)/27))*(.65+.28*mix);
  g.drawImage(riverArt,0,Math.min(154,row/scale+a*v+2),2172,3,x+a*(1+3*v),y+row,2172*scale,2.4)
 }
 for(let j=0;j<150;j++){
  const u=rng(j+679),v=rng(j+191);
  const glow=.48+.42*sin(T*(1.31+u*2.91)+j*4.6);
  const px=364+u*958+8*sin(T*.76+v*14),py=y+v*86;
  g.fillStyle=j%4===0?'#ffe9ae':'#96dbf3';
  g.globalAlpha=(.18+.1*mix)*glow;g.fillRect(px,py,1+v*(5+12*rng(j+8)),1.36);
 }
 // 水面两端和远城一起隐入夜色，画卷后方不出现横截面。
 g.globalCompositeOperation='destination-in';g.globalAlpha=1;
 const wall=g.createLinearGradient(0,0,W,0);
 wall.addColorStop(.18,'#0000');wall.addColorStop(.32,'#000');wall.addColorStop(.63,'#000');wall.addColorStop(.88,'#0000');
 g.fillStyle=wall;g.fillRect(0,0,W,117);
 g.restore();target.drawImage(g.canvas,0,cityY(567))
}
const riverWindows=[[738,187,49],[741,230,48],[741,278,55],[741,319,49],[1500,291,54],
 [1529,230,41],[1436,465,57],[1074,474,36],[1152,479,44],[932,343,22],[537,319,11],
 [286,359,17],[253,293,22],[1724,398,22],[1107,372,37],[1118,404,31],[1291,443,41]];
function panelLights(g,T,mix){
 for(const [i,[x,y,r]] of riverWindows.entries()){
  const window=sin(.76*T+i*3.86)+.52*sin(1.67*T+2.7*i);
  const wake=quiet?0:bellCurve((age-2.57-.0007*Math.abs(x-630)-(330-y)*.0025)/.35);
  const key=clamp(.34+.19*window+.31*mix)+.86*wake;
  lampSpot(g,cityX(x),cityY(y),r,key*.52)
 }
 g.save();
 g.globalAlpha=.2+.12*sin(.522*T);
 g.drawImage(mistBand,209+67*sin(T*.28),288,640,87);
 g.restore()
}
function sail(T,j){
 const speed=j?.036:.029;
 const p=(T*speed+(j?.742:.291))%1;
 const x=j?1150-875*p:268+p*1080;
 const y=cityY(577)+(j?4:39)+2.1*sin(T*2.08+j);
 return {x,y,dir:j?-1:1,k:j?.54:.91,a:smooth(p*8)*smooth((1-p)*8)}
}
function skiff(g,T,j){
 const {x,y,dir,k,a}=sail(T,j),stroke=sin(2.3*T+j*4);
 g.save();
 g.translate(x,y);g.scale(k*dir,k);
 const line=(x,y,u,v,w,col)=>{
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 };
 g.globalAlpha=a;
 // 水线、船灯的破碎倒影和桨叶溅起的水波。
 for(let i=0;i<23;i++){
  const h=i*.98,dx=4*sin(i*5.3+T*4.7),len=13+11*sin(i*1.52+T*4.23);
  g.globalAlpha=a*(1-i/23)*(.49+.28*sin(i+T));
  g.fillStyle=i%3?'#ffb85c':'#ffdc95';g.fillRect(24+dx-len*.5,h,len,1.11);
  g.fillStyle='#8ad4f6';g.fillRect(-74-i*2+10*dx,h*.31,5+i,1)
 }
 g.globalAlpha=a;g.rotate(.019*sin(2.36*T));
 const hull=new Path2D('M-72 -14 Q-16 -6 39 -13L70 -23L52 -5Q23 1 -49 0Z');
 g.fillStyle='#122235';g.fill(hull);
 line(-68,-13,40,-12,2.3,'#b96731');line(40,-12,69,-22,2,'#e08a42');
 line(-48,-3,51,-6,1.45,'#635344');
 // 竹篷采用带弧度的分节篾片，舱下保留暖色灯光。
 g.beginPath();g.moveTo(-32,-13);g.quadraticCurveTo(-32,-42,-16,-42);g.lineTo(9,-42);g.quadraticCurveTo(24,-42,27,-13);g.closePath();
 const shade=g.createLinearGradient(0,-42,0,-14);
 shade.addColorStop(0,'#d89448');shade.addColorStop(.15,'#75442b');shade.addColorStop(.32,'#ab6530');shade.addColorStop(1,'#281d21');
 g.fillStyle=shade;g.fill();
 for(let i=-24;i<13;i+=7){
  g.beginPath();g.moveTo(i+8,-41);g.quadraticCurveTo(i-1,-39,i,-13);
  g.lineWidth=1.55;g.strokeStyle='#422c29';g.stroke();
  line(i+4,-39,i+10,-41,1.23,'#d69851')
 }
 g.fillStyle='#35262a';g.beginPath();g.ellipse(18,-25,9.7,14,0,0,PI*2);g.fill();
 line(34,-13,31,-49,2,'#532c23');line(30,-49,42,-49,2,'#b08752');
 const lamp=40+2.5*sin(T*2.87);
 line(41,-49,lamp,-43,1.3,'#4d2325');g.fillStyle='#ff601e';g.fillRect(lamp-4,-43,8,13);
 g.fillStyle='#fff2a7';g.fillRect(lamp-3,-41,6,9);lampSpot(g,lamp,-36,28,a*.9);
 // 船夫随桨前倾，桨尾描出一圈水痕。
 g.globalAlpha=a;
 const shoulder=-47+stroke*4,handle=shoulder-7+5*stroke;
 line(-48,-13,shoulder,-32,8,'#152535');line(-47,-14,-52,-21,3,'#825333');
 line(shoulder,-32,handle,-26,4,'#8e5937');
 g.fillStyle='#171c28';g.fillRect(shoulder-3,-38,7,8);
 g.fillStyle='#ab6e37';g.beginPath();g.moveTo(shoulder-11,-37);g.lineTo(shoulder,-45);g.lineTo(shoulder+11,-37);g.fill();
 line(shoulder-10,-37,shoulder+10,-37,1.5,'#dda45f');
 line(handle+5,-33,-71-11*stroke,3+stroke*2,2.1,'#9e6b38');
 g.globalAlpha=.6*a;g.beginPath();g.strokeStyle='#d7effa';g.lineWidth=1;
 g.ellipse(-73-11*stroke,2,9+stroke*4,2.3,0,0,PI*2);g.stroke();
 g.restore()
}

// 石街临水的一侧是低石矶，中央留出下船的踏步。檐雨与积水在这条线上分开。
function buildQuay(){
 return sprite(W,124,g=>{
  g.translate(0,-375);
  const line=(x,y,x1,y1,w,color)=>{
   g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.strokeStyle=color;g.lineWidth=w;g.stroke()
  };
  const quad=(pts,col)=>{
   g.fillStyle=col;g.beginPath();for(const point of pts)g.lineTo(...point);g.fill()
  };
  function pillar(x,y){
   const grad=g.createLinearGradient(x-9,y,x+9,y);
   for(const [a,col] of [[0,'#233e50'],[.13,'#568598'],[.28,'#29455d'],[.78,'#192c39'],[.88,'#416175'],[1,'#1c394e']])grad.addColorStop(a,col);
   g.fillStyle=grad;g.fillRect(x-8,y-43,16,45);
   for(const [dy,w,h] of [[-42,20,6],[-7,21,6],[-2,25,4]]){
    g.fillStyle=grad;g.fillRect(x-w/2,y+dy,w,h);
    g.fillStyle='#75a6b6';g.fillRect(x-w/2,y+dy,w,1.32);
    g.fillStyle='#102835';g.fillRect(x-w/2,y+dy+h,w,1.31)
   }
   quad([[x-11,y-43],[x-4,y-50],[x+5,y-50],[x+11,y-43]],'#436276');
   line(x-9,y-44,x-4,y-50,1.5,'#99d7e4');line(x-4,y-50,x+6,y-50,1.5,'#75adbf')
  }
  // 街面是前方石材，远景反光从石矶的上沿到背后自然延伸。
  for(let i=0;i<3;i++){
   const y=436+i*10;
   g.fillStyle=i%2?'#193446':'#224859';g.fillRect(539-i*22,y,283+i*48,18);
   line(539-i*22,y,822+i*25,y,2.2,'#5c97aa');
   line(539-i*22,y+6,822+i*25,y+6,3,'#102433');
   for(let j=0;j<92;j++){
    g.fillStyle=j%4===0?'#d6b18177':'#77b0c663';g.fillRect(557+rng(i+j+120)*243,y+1+4*rng(j+267),1+8*rng(j+392),1)
   }
  }
  for(const [a,b] of [[260,555],[792,1210]]){
   const n=Math.ceil((b-a)/71);
   for(let i=0;i<n;i++){
    const x=a+i*(b-a)/n,w=(b-a)/n;
    const cap='#38586e',y=432+(rng(i+59)-.5)*2;
    g.fillStyle=i%2?'#1a3144':'#142b3c';g.fillRect(x,y+11,w,24);
    quad([[x+2,y],[x+w-3,y],[x+w+1,y+14],[x-3,y+14]],cap);
    line(x+2,y,x+w-3,y,1.7,'#6790a2');
    line(x,y+14,x+w-3,y+14,2,'#91c9db');
    line(x+5,y+17,x+w,y+17,2,'#375664');
    for(let j=0;j<47;j++){
     const u=rng(j+73+i*9),v=rng(j+i+168);
     g.fillStyle=v<.47?'#a1dfeb54':'#09233266';
     g.fillRect(x+3+u*(w-8),y+2+v*25,2+12*rng(j),1.15)
    }
   }
   g.beginPath();g.moveTo(a+15,408);g.quadraticCurveTo((a+b)/2,453,b-17,408);
   g.lineWidth=3.4;g.strokeStyle='#101e2b';g.stroke();g.lineWidth=1;g.strokeStyle='#8abcc4';g.stroke();
   pillar(a+16,440);pillar(b-18,440)
  }
  // 湿石和街面的交界。
  const blend=g.createLinearGradient(0,457,0,489);blend.addColorStop(0,'#1f394b');blend.addColorStop(1,'#1f394b00');
  g.fillStyle=blend;g.fillRect(269,457,865,33);
  for(let i=0;i<3;i++){
   const y=459+8*i;line(337,y,1133,y,1.1,'#76adc566');
   for(let j=0;j<63;j++){
    g.fillStyle=j%3?'#a1e5ff69':'#f5d19447';
    g.fillRect(355+731*rng(j+167+i*30),y+5*rng(j+130),4+19*rng(j+402),1)
   }
  }
 })
}
