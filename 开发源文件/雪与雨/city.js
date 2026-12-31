// 卷六。屋脊、拱桥、堤岸和水面使用一张连续的锦江地形。以 1804 × 872 为城内坐标，
// 远山以上不随转动移动。向下按离观察者的距离增加视差，没有单独拼接的前街。
const townW=1804,townH=872,ox=16,oy=77,sx=.945,sy=.864;
const townX=x=>ox+sx*x,townY=y=>oy+sy*y;
const riverPath=new Path2D('M777 556 Q782 449 864 449 Q949 451 958 553 L1038 560L1084 572L1086 594L1144 611L1217 689L1221 718L1271 754L1341 763L1505 871H327L321 746L405 702L458 685L464 659L528 666L578 640L628 593L704 557Z M1018 418L1095 398L1143 397L1157 403L1200 403L1162 426L1127 443L1082 467Z');
const moon=[1189,66],arcSpots=[[725,429],[796,397],[861,392],[923,401],[991,428]];
const tower=[[550,110],[550,143],[550,177],[550,211]];
const bankLights=[
 [235,582,52],[313,775,26],[415,443,39],[467,528,49],[516,515,22],[550,507,41],[593,469,23],
 [456,373,23],[728,377,31],[755,378,28],[987,385,26],[1080,307,23],[1159,507,27],
 [1190,528,42],[1221,469,27],[1248,550,19],[1277,581,36],[1356,515,31],[1411,484,18],
 [1586,314,52],[1564,254,30],[1604,614,33],[1645,641,58],[1505,813,48],[1118,369,26],
 [754,289,16],[397,247,15],[909,306,10],[1126,296,15],[1257,276,19],[773,207,32]
];
let townBase,townLight,townSurface,lanternGlow,townFade,banks,cityHand,cityBell,cityVase;
function prepareCity(city,person,brass,flowers,spools){
 // 独立的 CPU 透视投影同时服务 WebGL 与无加速环境。先清空前一卷留下的颜色。
 if(gl)gl.clear(gl.COLOR_BUFFER_BIT);else flat.clearRect(0,0,W,H);
 const resizeForStage=(source,w)=>sprite(w,Math.round(w*source.height/source.width),(g,a,b)=>{
  g.imageSmoothingQuality='high';g.drawImage(source,0,0,a,b)
 });
 cityHand=resizeForStage(person,568);cityBell=resizeForStage(brass,245);cityVase=resizeForStage(flowers,342);
 townSurface=sprite(townW,townH,()=>{}).getContext('2d',{alpha:false});
 townBase=sprite(townW,townH,g=>g.drawImage(city,0,0));
 townLight=sprite(townW,townH,g=>g.drawImage(city,0,0));
 lanternGlow=sprite(96,96,g=>{
  const light=g.createRadialGradient(48,48,1,48,48,48);
  light.addColorStop(0,'#fffbd7');light.addColorStop(.13,'#ffbf5cb9');
  light.addColorStop(.47,'#ff8d2e46');light.addColorStop(1,'#ffa23700');
  g.fillStyle=light;g.fillRect(0,0,96,96)
 });
 // 彩经与白经从河心分带。日常的湿瓦偏青，钟声传过时才显出暖色的檐边。
 const cold=townBase.getContext('2d'),warm=townLight.getContext('2d');
 const q=cold.getImageData(0,0,townW,townH),p=warm.getImageData(0,0,townW,townH),d=q.data,e=p.data;
 for(let y=0,j=0;y<townH;y++){
  const sky=1-smooth((y-69)/275),haze=bellCurve((y-236)/96);
  for(let x=0;x<townW;x++,j+=4){
   const r=d[j],g=d[j+1],b=d[j+2];
   const lamp=smooth((r-.84*b-26)/87),silence=(.37+.27*sin(x*.036+y*.004))*lamp;
   const edge=(x<320||x>1484)?smooth((320-Math.min(x,townW-x))/309):0;
   const shade=(1-.35*edge);
   d[j]=(r*(.78-silence)+4*haze)*shade;d[j+1]=(g*(.86-silence*.85)+4*haze)*shade;
   d[j+2]=(b*(.948-.36*silence)+8*haze)*shade;
   const warmth=sky*smooth((g-31)/174),shine=smooth((g-80)/120);
   e[j]=(r*1.13+lamp*44+warmth*62+16*haze+shine*5)*shade;
   e[j+1]=(g*1.04+lamp*32+warmth*27+5*haze)*shade;
   e[j+2]=(b*.955+lamp*7-warmth*13+5*haze)*shade
  }
 }
 cold.putImageData(q,0,0);warm.putImageData(p,0,0);
 const moonlight=warm.createRadialGradient(...moon,10,...moon,435);
 moonlight.addColorStop(0,'#fff9ca78');moonlight.addColorStop(.44,'#ffad7038');moonlight.addColorStop(1,'#ffa76900');
 warm.fillStyle=moonlight;warm.fillRect(680,0,1000,458);
 // 这些光色贴合窗洞和屋脊，船只、行人和水波仍单独绘制。
 banks=bankLights.map(([x,y,r])=>[x,y,r,hypot((x-865)*.8,(y-479)*1.32)]);
 townFade=sprite(W,H,g=>{
  const sides=g.createLinearGradient(0,0,W,0);
  for(const [u,k] of [[0,1],[.042,.96],[.148,.43],[.25,0],[.76,0],[.878,.54],[.962,.965],[1,1]])sides.addColorStop(u,'rgba(5,17,32,'+k+')');
  g.fillStyle=sides;g.fillRect(0,0,W,H);
  const fade=g.createLinearGradient(0,0,0,H);
  for(const [u,k] of [[0,1],[.056,1],[.083,.73],[.112,.14],[.136,.045],[.264,0],[.62,0],[.707,.17],[.767,.79],[.812,1],[1,1]])fade.addColorStop(u,'rgba(5,17,32,'+k+')');
  g.fillStyle=fade;g.fillRect(0,0,W,H);
  const dark=g.createLinearGradient(0,0,0,H);
  dark.addColorStop(0,'#05112000');dark.addColorStop(.48,'#05112000');dark.addColorStop(.77,'#051120fb');dark.addColorStop(1,'#051120');
  for(const x of [0,W]){
   g.save();g.translate(x,0);g.scale(x?-1:1,1);
   g.beginPath();g.moveTo(0,0);g.lineTo(202,0);g.lineTo(286,515);g.lineTo(126,758);g.lineTo(0,792);g.closePath();
   g.fillStyle=dark;g.fill();g.restore()
  }
 });
 prepareWindow(spools);prepareBrocade()
}
function lampSpot(g,x,y,r,a){
 if(a<.005)return;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp(a);
 g.drawImage(lanternGlow,x-r,y-r,2*r,2*r);g.restore()
}
// 钟声穿城，先过拱桥，再照亮近处水阁，最后传到高塔与月下的山岭。
function illuminate(g,T,t){
 g.drawImage(townBase,0,0);
 if(t>.065){
  const u=smooth((t-.065)/.728),r=12+1164*u;
  if(u>=.997)g.drawImage(townLight,0,0);
  else{
   g.save();g.beginPath();g.arc(861,471,r,0,2*PI);g.clip();g.globalAlpha=.78+.22*smooth(u*6);
   g.drawImage(townLight,0,0);
   const f=g.createRadialGradient(861,471,0,861,471,r);
   f.addColorStop(0,'#ffa65300');f.addColorStop(.86,'#ffa65300');f.addColorStop(.96,'#ffcb6a1c');f.addColorStop(1,'#ffdd9b00');
   g.fillStyle=f;g.fillRect(0,0,townW,townH);g.restore()
  }
 }
 if(weather>.001){
  g.fillStyle='rgba(9,30,57,'+weather*.27+')';g.fillRect(0,0,townW,townH)
 }
 const wave=smooth((t-.065)/.728)*1164;
 for(const [i,[x,y,r,delay]] of banks.entries()){
  const pulse=quiet?0:bellCurve((delay-wave)/79)*smooth(t*8);
  const stir=bellCurve((time-streetAt-.14-i*.035)/.24);
  const strength=clamp(.18+.082*sin(T*2.7+i*11)+.56*smooth((wave-delay)/109)+.81*pulse+stir);
  lampSpot(g,x,y,r*(1.17+1.32*pulse+stir),lamp*strength)
 }
 if(lamp<.996){
  const dim=g.createLinearGradient(0,282,0,680);
  dim.addColorStop(0,'#01112600');dim.addColorStop(.62,'#0516378f');dim.addColorStop(1,'#061d3300');
  g.save();g.globalAlpha=1-lamp;g.fillStyle=dim;g.fillRect(0,0,1804,686);g.restore()
 }
 for(const [i,[x,y]] of tower.entries()){
  let k=quiet?0:bellCurve((age-2.67+.16*i)/.27)+bellCurve((time-stormAt-.14*i)/.23);
  lampSpot(g,x,y,42+k*57,.31+.1*sin(2*T+i*1.33)+.4*t+.58*k)
 }
}
function cloudPass(g,T,t){
 softClouds(g,T,true);
 g.save();
 const moonPhase=moonGlow();
 g.globalCompositeOperation='screen';
 const light=g.createRadialGradient(...moon,9,...moon,142+188*moonPhase);
 light.addColorStop(0,'#fffecdba');light.addColorStop(.24,'#ffe9ad48');light.addColorStop(1,'#76f6ff00');
 g.globalAlpha=.32+.25*t+.76*moonPhase;
 g.fillStyle=light;g.fillRect(814,0,728,448);
 g.globalCompositeOperation='source-over';
 for(let i=0;i<6;i++){
  g.globalAlpha=(.3+.07*sin(.73*T+i))*(i<2?1-.95*moonPhase:1);
  const x= [760,1060,215,1040,-22,558][i]+sin(.17*T+i*2.26)*182+(i===0?-215:i===1?194:0)*moonPhase;
  const y=[-9,11,143,212,238,249][i];
  g.drawImage(mistBand,x,y,720+i*37,105+i*3)
 }
 if(flash>.001){
  g.globalCompositeOperation='screen';g.globalAlpha=flash;
  const f=g.createRadialGradient(560,80,5,560,80,866);
  f.addColorStop(0,'#c6e1ff');f.addColorStop(1,'#619eff00');
  g.fillStyle=f;g.fillRect(0,0,1580,812)
 }
 g.restore()
}
function bridgeDeck(x){
 const a=Math.min(1,Math.abs(x-855)/190);
 return 400+Math.pow(a,1.57)*74
}
function crossing(g,T,j){
 const dir=j%2?1:-1,u=(T*(.039+.007*rng(j))+[.23,.59,.04,.74][j])%1;
 const x=665+394*(dir>0?u:1-u),step=sin(T*8.8+j*14),y=bridgeDeck(x);
 g.save();g.translate(x,y-Math.abs(step)*.54);
 g.globalAlpha=smooth(u*13)*smooth((1-u)*13);
 const k=.52+.09*rng(j+88);g.scale(dir*k,k);
 const line=(col,w,x0,y0,x1,y1)=>{
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()
 };
 for(const h of [-1,1])line('#172536',3,h*2,-15,h*step*6,0);
 g.fillStyle='#162534';g.fillRect(-4,-28,8,9);
 g.fillStyle='#edbb97';g.fillRect(2,-26,3,4);
 g.fillStyle=['#1a444b','#a95028','#2e5477','#1f3340'][j];
 g.beginPath();g.moveTo(-4,-20);g.lineTo(4,-21);g.lineTo(10,-5);g.lineTo(-8,-5);g.fill();
 line('#f4c698',1,5,-35,5,-12);line('#102238',3,0,-19,5,-14);
 const color=['#f6b150','#bf1328','#e3e1bf','#a41d2a'][j];
 g.translate(4,-29);g.rotate(.094+.047*step);
 g.fillStyle='#192c47';g.beginPath();g.ellipse(0,1,19,3.2,0,0,2*PI);g.fill();
 g.fillStyle=color;g.beginPath();g.moveTo(-19,0);g.quadraticCurveTo(0,-22,19,0);g.fill();
 line('#fff2ac',1,-12,-5,0,-10);line('#462234',2,0,-10,0,-14);g.restore()
}
function lanternBridge(g,T,t){
 for(let j=0;j<4;j++)crossing(g,T,j);
 const shine=smooth((t-.14)/.32);
 for(const [i,[x,y]] of arcSpots.entries()){
  const q=Math.max(bellCurve((time-rainNotes[i])/.44),quiet?0:bellCurve((age-.8-i*.147)/.24));
  lampSpot(g,x,y,(i%4===0?41:20)+82*q,.34+.13*sin(T*3.47+i)+.53*shine+.8*q);
  if(i%4!==0){
   g.save();g.globalAlpha=clamp(.42+q+shine*.5);
   g.fillStyle='#ffcc69';g.fillRect(x-3,y-3,6,6);g.fillStyle='#fff8c6';g.fillRect(x-1,y-2,3,4);g.restore()
  }
 }
 if(shine>0||well>0){
  g.save();g.globalCompositeOperation='screen';g.lineWidth=1.7;
  for(let i=0;i<57;i++){
   const x=656+7*i,wake=quiet?0:bellCurve((x-651-413*(time-echoAt))*.025);
   g.globalAlpha=clamp(.4*shine+.8*wake);g.strokeStyle='#ffbc58';
   g.beginPath();g.moveTo(x,bridgeDeck(x)+18);g.lineTo(x+7,bridgeDeck(x+7)+18);g.stroke()
  }
  g.restore()
 }
}

// 仅在桥洞、河道内采样被风与雨折动的光。用原画的水色，岸边石墙和船身始终清晰。
function currentFlow(g,T,t){
 const mix=smooth((t-.13)/.55);
 g.save();g.clip(riverPath);
 const river=t>.53?townLight:townBase;
 g.globalAlpha=.71;
 for(let y=405;y<801;y+=3){
  const v=clamp((y-421)/334),a=T*2.14-y*.28,wx=.67*sin(y*.756+T*3.82)+1.09*sin(a)+.8*cos(y*.182+T*1.09);
  const k=(1+.9*weather)*(.24+.76*v),width=320+v*734;
  g.drawImage(river,866-width*.5+wx*k,y+(.98*sin(a)+.44*cos(y*.6-T*2.75))*k,width,3,866-width*.5,y,width,3)
 }
 g.globalCompositeOperation='screen';
 for(let i=0;i<225;i++){
  const u=rng(i+137),y=414+345*u,x=[496,585,676,743,788,876,958,1006,1071,1125,1172][i%11]+42*u*(rng(i+4)-.5)+7*sin(i+T*3.2);
  const a=sin(T*(1.3+rng(i))+.035*y+5*i);
  g.fillStyle=i%5===2?'#95fff0':'#ffcb68';g.globalAlpha=(.19+.13*a+.2*mix)*(.46+.5*rng(i));
  g.fillRect(Math.round(x),Math.round(y),2+Math.round((a+1)*10*u),1+i%2)
 }
 const moonlight=moonGlow();
 if(moonlight>.02){
  g.globalAlpha=.26*moonlight;
  for(let i=0;i<119;i++){
   const y=412+i*3,x=1111-i*1.42+8*sin(i*1.4+T*3.9),d=6+(.8+sin(T*3.77+i*.6)*.5)*i*.65;
   g.fillStyle=i%3?'#c9fbff':'#fff8c2';g.fillRect(x-d,y,2*d,2)
  }
 }
 g.restore()
}
function waterPatter(g,T,t){
 g.save();g.clip(riverPath);
 const count=quiet?22:124+Math.floor(84*weather),clk=quiet?.37:rainClock;
 g.lineWidth=1.2;
 for(let j=0;j<4;j++){
  g.beginPath();g.globalAlpha=(.11+.067*j)*(1+weather*.58);g.strokeStyle=j===2||j===3&&t>.3?dropsWarm:dropsCool;
  for(let i=j;i<count;i+=4){
   const x=421+886*rng(i+3023),y=409+346*rng(i+9);
   const z=.21+.85*smooth((y-369)/371),p=(clk*(.82+.79*rng(i))+rng(i+522))%1;
   if(p>.82)continue;
   const s=(1+14*p)*z;
   g.moveTo(x+s,y);g.ellipse(x,y,s,s*(.17+.08*z),0,.01,PI*(2-.58*p));
   if(p<.18){g.moveTo(x-1,y);g.lineTo(x-1.8,y-4.6*z);g.lineTo(x,y);g.lineTo(x+2,y-3*z)}
  }
  g.stroke()
 }
 for(const e of events){
  if(e.kind!=='tone')continue;
  const u=(time-e.at)/1.48;if(u<0||u>1)continue;
  const x=e.x,y=e.y,light=colors[e.i%3];
  for(let h=0;h<3;h++){
   const size=12+u*132-h*12;if(size<=0)continue;
   g.beginPath();g.ellipse(x,y,size,size*.214,0,0,2*PI);
   g.strokeStyle=h?light:'#fffbe2';g.lineWidth=2.35-h*.53;g.globalAlpha=.96*(1-u);g.stroke()
  }
  for(let i=0;i<9;i++){
   const k=clamp(u*2.7-rng(i)*.14);
   g.globalAlpha=1-k;g.fillStyle='#ffedac';
   g.fillRect(x+k*87*(rng(i+3)-.5),y-155*k*(1-k)*rng(i+20),2,2+4*(1-k))
  }
 }
 g.restore()
}
function sail(T,j){
 // 近船从月桥下转向左前方，沿对角线变大。岸边的三艘系泊船保留在系缆处。
 const p=(T*(j?.035:.043)+(j?.72:.39))%1;
 const u=j?1-p:p;
 const x=j?896+203*u:817-183*u+21*sin(u*5.1),y=493+249*u;
 return {x,y:y+1.6*sin(T*1.93+j),dir:-1,k:.28+.69*u,a:smooth(p*12)*smooth((1-p)*8)}
}

function skiff(g,T,j){
 const {x,y,dir,k,a}=sail(T,j),stroke=sin(2.3*T+j*4);
 g.save();
 g.clip(riverPath);g.translate(x,y);g.scale(k*dir,k);
 g.transform(.88,j?-.17:.165,0,1,0,0);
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

// 雨水沿瓦面交接处下落。近处可见一滴的伸长和断开，远处只保留成片的细线。
function roofDrips(g,T){
 const eaves=[[409,501,562,476,592],[1138,479,1251,510,572],[343,365,451,397,463],[468,410,598,449,500]];
 g.save();g.lineWidth=1.08;
 for(const [x1,y1,x2,y2,bottom] of eaves){
  g.beginPath();
  for(let j=0;j<29;j++){
   const f=rng(j+x1),u=((quiet?.44:rainClock)*(.97+.74*rng(j))+rng(j+y1))%1;
   const x=x1+f*(x2-x1),y=y1+f*(y2-y1),s=Math.max(0,u-.32)/.68,d=s*s*(bottom-y);
   g.moveTo(x+d*rainSlope(T)*.36,y+d);g.lineTo(x+d*rainSlope(T)*.36,y+d+(s>0?4+6*s:u*9))
  }
  g.strokeStyle='#b1d5e8';g.globalAlpha=.37+.22*weather;g.stroke()
 }
 g.restore()
}
function willowTips(g,T){
 g.save();g.lineJoin='round';g.lineCap='round';g.lineWidth=2;
 for(const [x,y,w,h] of [[322,502,103,128],[644,372,115,99],[1149,444,69,91],[1403,555,128,144],[1021,339,62,54],[1277,365,87,66]]){
  for(let i=0;i<27;i++){
   const u=rng(i+x),X=x+(u-.51)*w,Y=y+Math.abs(u-.5)*h*.57-9;
   const k=h*(.46+.57*rng(i+32)),d=(.63*rng(i+4)+.4)*k*(.034*sin(T*1.71+u*3+x)-.058*breeze-.159*gust-.045);
   g.strokeStyle=['#c3dc73','#5bae80','#103a37','#94cb79'][i%4];g.globalAlpha=[.38,.5,.67,.34][i%4];
   g.beginPath();g.moveTo(X,Y);
   g.bezierCurveTo(X+2,Y+k*.44,X+d*.41,Y+.83*k,X+d,Y+k);g.stroke();
   for(let j=1;j<7;j++){
    const v=.45+.088*j;
    g.fillStyle=g.strokeStyle;g.fillRect(X+d*v*v+1.1*sin(j+i),Y+k*v,1.5,2.5+j%3)
   }
  }
 }
 g.restore()
}
// 整个城景按相同的非线性景深转动。山与月留在原处，桥与穿桥的船坐标完全相连。
const townDepth=y=>smooth((y-113)/649);
function townLoc(x,y){
 const d=townDepth((y-oy)/sy),roll=sin(theta*1.34);
 return [x+theta*(-390*d+436*d*d),y-pitchView*285*d-roll*(x-836)*.174*d]
}
function cityProjection(g,image){
 if(!theta&&!pitchView){g.drawImage(image,ox,oy,townW*sx,townH*sy);return}
 // 按连续深度将河道和房屋一起投影。分带的上下边在共享坐标中计算，没有水岸的水平断缝。
 const step=6;
 for(let y=0;y<townH-1;y+=step){
  const y2=Math.min(y+step,townH),h=y2-y,Y=townY(y),bottom=townY(y2);
  const [x0,y0]=townLoc(ox,Y),[xr,yr]=townLoc(townX(townW),Y),[xb,yb]=townLoc(ox,bottom);
  g.save();g.transform((xr-x0)/townW,(yr-y0)/townW,(xb-x0)/h,(yb-y0)/h,x0,y0);
  g.drawImage(image,0,y,townW,h+.8,0,0,townW,h+.8);g.restore()
 }
}
const cityLayers=[
 illuminate,cloudPass,currentFlow,showBrocade,willowTips,lanternBridge,
 waterPatter,(g,T)=>skiff(g,T,1),(g,T)=>skiff(g,T,0),chrysLamps,
 roofDrips,(g,T,t)=>sheets(g,T,0,t)
];
function paintTown(t,T){
 if(!townSurface)return;
 const aspect=host?cv.parentElement.clientWidth/Math.max(1,cv.parentElement.clientHeight):W/H;
 const w=Math.min(3200,Math.max(W,Math.round(H*aspect))),h=Math.min(3800,Math.max(H,Math.round(W/aspect)));
 const key=[w,h,Math.round(t*135),Math.floor(T*32),Math.floor(theta*1555),Math.floor(pitchView*1693),
   Math.floor(weather*30),Math.floor(lamp*64),Math.floor(gust*60),Math.floor(moonGlow()*53),
   dye,quiet&&Math.round(time*15),rainNotes.join('/'),riverLamps.length,pathLight].join('|');
 if(key===skyKey)return;skyKey=key;
 if(skyScreen.width!==w)skyScreen.width=w;
 if(skyScreen.height!==h)skyScreen.height=h;
 const g=skyG;
 g.fillStyle='#051120';g.fillRect(0,0,w,h);
 g.save();g.translate(Math.floor((w-W)/2),Math.floor((h-H)/2));
 g.beginPath();g.rect(0,0,W,H);g.clip();
 const urban=townSurface;
 for(const paint of cityLayers){urban.save();paint(urban,T,t);urban.restore()}
 g.save();g.translate(0,oy);g.scale(1,-1);g.drawImage(townBase,0,0,townW,19,ox,-.6,townW*sx,oy+1);g.restore();
 cityProjection(g,urban.canvas);
 g.drawImage(townFade,0,0);
 g.restore()
}
