// 冬至阳生。枝上红梅触发全景，随后冰面上的金线按三种步幅织出奔羊。
// 羊、梅、折返纹取意于太子绵羊锦。日轮与三道金影均为画卷演绎。
const sunriseLength=7.06;
let runAt=-40,returnWeave=false,score5=0,solarPattern,spiritFlock;
const hoofBeat=[-1,-1,-1];
const story5=()=>age<0?-1:age<duration5?1.05*age/duration5:age-duration5+1.05;
function solsticeLens(){
 if(quiet||rain||age<0||done)return 0;
 const u=story5();
 return .036*smooth(u/1.08)*(1-smooth((u-1.08)/.51))-.007*bellCurve((u-1.64)/.23)+.022*bellCurve((u-3.83)/.91)
}
function beginSolstice(){
 runAt=time+duration5+.96;returnWeave=false;score5=0;hoofBeat.fill(-1);
 if(quiet)return;
 tone(261.63,.01,.132,2.2,0,523.25,.28);
 rustle(1850,.99,.116,.12,-.18);
}
const solsticeScore=[
 [1.05,130.81,.199,5],[1.09,523,.101,3.8],[1.2,783.99,.052,2.8],
 [1.39,987.77,.053,2.3],[1.64,1318.51,.045,2.4],[1.9,1568,.041,2.2],
 [2.13,196,.094,3.2],[2.37,392,.093,2.1],[2.73,493.88,.112,2.2],
 [3.07,587.33,.087,2.2],[3.43,783.99,.076,2.61],[3.7,880,.072,2.91],
 [3.99,146.83,.166,4.51],[4.18,293.66,.118,4.5],[4.25,440,.072,4.15],[4.47,659.25,.05,3.45],
 [4.97,1174.66,.053,3.88],[5.36,392,.12,4],[5.6,523,.09,4.1],[5.91,784,.06,4.2],[6.17,1046,.047,4.05]
];
function solsticeSounds(){
 if(rain||quiet||age<0)return;
 const u=story5(),run=time-runAt;
 while(score5<solsticeScore.length&&solsticeScore[score5][0]<=u){
  const [at,hz,vol,len]=solsticeScore[score5++];
  note(hz,0,vol,len,.62*sin(.88*at-.51));
  if(score5===1){rustle(158,2.48,.34);rustle(2600,1.43,.134,0,-.55)}
  if(score5===13){
   rustle(183,4.2,.39);rustle(1235,2.37,.126,.13);
   tone(196,.02,.23,4.9,.12,392,.67);tone(392,.02,.077,3.89,.17,784,.66)
  }
 }
 if(run<0||run>4.55)return;
 // 与冰面梅纹共用落点和步幅，按真实位置左右分配声像。重奏时只重启蹄声。
 ramTracks.forEach(({span,cycles,delay},j)=>{
  const step=Math.floor((run-delay)*cycles/span-.158);
  if(step<0||step>=cycles||step<=hoofBeat[j])return;
  hoofBeat[j]=step;
  const {x,k}=ramGround(j,(step+.158)/cycles),p=clamp((836-x)/610,-.66,.66);
  const gain=(j?.087:.122)*k;
  tone(140+j*25,0,gain,.22,p,58,.006);
  tone(357+j*76,.054,gain*.43,.175,p,143,.005);
  rustle(1835,.25,gain*.71,.018,p)
 })
}
function fitRamColors(g){
 // 纵纹从背脊到胸腹，渐变从明黄过渡到金红。背披用原锦的朱红、雪青与鹅黄。
 const p=g.createLinearGradient(0,-82,0,-24);
 p.addColorStop(0,'#fffbd8');p.addColorStop(.24,'#ffe598');p.addColorStop(.64,'#ffcc63');p.addColorStop(1,'#bd5421');
 return p
}
function braid(g,x,y,r,a=0,col='#bd6121',stroke=1.23){
 g.save();g.translate(x,y);g.rotate(a);g.beginPath();
 for(let i=0;i<33;i++){
  const q=i/32,s=r*(1-q*.95),u=q*2.82*PI;
  g.lineTo(s*cos(u),s*sin(u))
 }
 g.strokeStyle=col;g.lineWidth=stroke;g.stroke();g.restore()
}
function ramSurface(toneIndex){
 const tile=sprite(520,404,g=>{
  g.scale(2.5,2.5);g.translate(104,135);g.lineJoin='round';g.lineCap='round';
  const fleece=new Path2D('M-51 -65 Q-37 -85 -14 -80 Q-3 -84 9 -81 Q28 -86 40 -76 Q64 -75 64 -54 Q70 -44 58 -34 Q53 -24 41 -29 Q29 -17 16 -26 Q0 -20 -10 -28 Q-16 -20 -25 -26 Q-37 -20 -40 -31 Q-52 -34 -51 -48 Z');
  g.fillStyle=fitRamColors(g);g.fill(fleece);
  g.strokeStyle='#9d4117';g.lineWidth=4;g.stroke(fleece);g.strokeStyle='#fff6b0';g.lineWidth=2.6;g.stroke(fleece);
  g.save();g.clip(fleece);
  for(let i=0;i<30;i++){
   let x=(i%10)*12-46,y=-67+Math.floor(i/10)*16,r=6+2*rng(i+71);
   braid(g,x,y,r,i*2.44,'#cc7329',1.66);braid(g,x-1,y-1,r,i*2.44,'#ffefa6',.83)
  }
  g.restore();
  // 对称团花背毯和垂穗，远近三只的色块有别。
  const cloth=new Path2D('M-20 -80 Q5 -86 33 -80 L29 -43 Q8 -32 -22 -44Z');
  g.fillStyle=['#992139','#145477','#bc4f20'][toneIndex];g.fill(cloth);
  g.lineWidth=3;g.strokeStyle='#fff2aa';g.stroke(cloth);
  g.save();g.translate(5,-60);
  for(let i=0;i<5;i++){
   g.rotate(2*PI/5);
   g.fillStyle='#ffd16c';g.beginPath();g.ellipse(0,-8,4.35,7.4,0,0,2*PI);g.fill();
   g.fillStyle='#fffcd1';g.fillRect(-1.6,-13,3.2,4.2)
  }
  g.restore();
  for(let i=0;i<7;i++){
   const x=-19+7.6*i,y=-41+4*sin(i*.51);
   g.fillStyle='#a64823';g.fillRect(x-1,y,3,8);g.fillStyle='#ffdc63';g.fillRect(x,y,1.5,7);
   g.fillStyle='#fff3ab';g.fillRect(x-.5,y+4,3,3)
  }
  g.lineWidth=1.58;g.strokeStyle='#fff7ce';
  g.beginPath();g.moveTo(-37,-78);g.bezierCurveTo(-30,-62,-33,-48,-49,-42);g.stroke()
 });
 return tile
}
function ramFace(){
 return sprite(260,244,g=>{
  g.scale(2.44,2.44);g.translate(58,52);g.lineJoin='round';g.lineCap='round';
  const plume=new Path2D('M-8 -18 Q-21 -19 -23 -7L-38 6 Q-43 14 -35 17L-25 18L-16 15 Q-12 32 4 33 Q18 33 22 19 Q40 12 34 -8L13 -22Z');
  const light=g.createLinearGradient(-28,-17,17,26);
  light.addColorStop(0,'#fffee0');light.addColorStop(.6,'#ffdc79');light.addColorStop(1,'#da702d');
  g.fillStyle=light;g.fill(plume);g.lineWidth=3.75;g.strokeStyle='#962d23';g.stroke(plume);
  g.lineWidth=2.45;g.strokeStyle='#fff9bc';g.stroke(plume);
  g.fillStyle='#75412a';g.beginPath();g.ellipse(-21,-.8,3.2,2.8,-.33,0,2*PI);g.fill();
  g.fillStyle='#200f24';g.fillRect(-22,-3,2.62,3.2);g.fillStyle='#fff9cc';g.fillRect(-22,-2.6,1.16,1.16);
  g.fillStyle='#783722';g.fillRect(-39,7,5,3);
  g.strokeStyle='#8d4c22';g.lineWidth=1.64;g.beginPath();g.moveTo(-36,11);g.lineTo(-33,14);g.lineTo(-25,13);g.stroke();
  for(let i=0;i<3;i++)braid(g,-5+11*i,16+6*sin(i*2),7,i*1.48,'#ce6820',1.61);
  // 螺角用三层金线绕成，外缘始终留一条亮边。
  for(const [color,w,y] of [['#962e1a',14,1],['#fffabc',12,0],['#fcaa32',8,0],['#c05913',3,1],['#ffe589',1.8,-2]]){
   braid(g,7,-4+y,26,2.47,color,w)
  }
  for(let i=0;i<17;i++){
   const u=i*.326+2.52,r=25-i*.816;
   g.save();g.translate(7+r*cos(u),-4+r*sin(u));g.rotate(u);
   g.fillStyle='#ffe796';g.fillRect(-4,-1,7,1.64);g.restore()
  }
  g.fillStyle='#ffb727';g.beginPath();g.ellipse(31,2,9,4.2,-.17,0,2*PI);g.fill();
  g.lineWidth=2;g.strokeStyle='#fff5ae';g.stroke()
 })
}
function makeRamStride(){
 const limbs=[0,1,2].map(ramSurface),mask=ramFace();
 const stage=sprite(268,234,()=>{}),g=stage.getContext('2d');
 const seg=(a,b,w,col)=>{
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()
 };
 // 支撑相内，蹄相对白羊向后移动的路程恰好抵消身体的前行量。
 // 腾空后才提蹄向前探。前肢先折腕，后肢由膝与飞节反向屈伸。
 function leg(fore,far,q,y,rise,stride){
  const off=fore?(far?.085:0):(far?.341:.268);
  const u=(q-off+1)%1,land=.228,a=clamp((u-land)/(1-land));
  const planted=u<land,swing=sin(a*PI);
  const root=fore?-32:40,advance=stride*land*.5;
  const dx=planted?(u/land*2-1)*advance:advance*(1-2*smooth(a))+
   (fore?-1:1)*sin(a*2*PI)*10+(fore?-12:13)*swing;
  const h=y+rise;
  const hoofX=root+dx+(far?4:-3),hoofY=planted?0:rise*.73-swing*(fore?18:14);
  const hip=[root,h-38],ground=[hoofX,hoofY-3.6];
  const knee=fore?[root+.58*dx-4-swing*15,h-19-swing*5]:[root-10+.29*dx,h-29+2*cos(a*PI)];
  const ankle=fore?[hoofX-.29*dx+6*swing,hoofY-10]:[root+.75*dx+7+5*swing,hoofY-13];
  const line=[hip,knee,ankle,ground];
  for(let i=0;i<3;i++){
   const w=[12,7,5.8][i];
   seg(line[i],line[i+1],w+2.5,far?'#98401b':'#ffed9b');
   seg(line[i],line[i+1],w,far?'#d57325':'#db7625');
   seg(line[i],line[i+1],w*.57,far?'#ffc755':'#fff3b4')
  }
  g.fillStyle=far?'#bb5420':'#8b311c';g.beginPath();
  g.moveTo(hoofX+3,hoofY-5);g.lineTo(hoofX+1,hoofY);g.lineTo(hoofX-9,hoofY);g.lineTo(hoofX-5,hoofY-6);g.closePath();g.fill();
  g.strokeStyle='#ffdf75';g.lineWidth=1.48;g.stroke()
 }
 return (id,q,stride)=>{
  const lift=clamp((q-.568)/.432),rise=(returnWeave?-19:-37)*4*lift*(1-lift),lean=.084*sin((q-.12)*2*PI);
  const y=4.3*cos((q-.16)*2*PI);
  g.clearRect(0,0,268,234);g.save();g.translate(135,204);g.lineJoin='round';g.lineCap='round';
  for(let far of [true,false]){
   leg(true,far,q,y,rise,stride);leg(false,far,q,y,rise,stride)
  }
  g.translate(0,y+rise-53);g.rotate(lean);g.translate(0,53);
  g.save();g.translate(53,-65);g.rotate(.18+.46*sin(q*2*PI));
  g.fillStyle='#f9af3b';g.strokeStyle='#fff3ab';g.lineWidth=2.6;
  g.beginPath();g.ellipse(10,0,14,6,.42,0,PI*2);g.fill();g.stroke();g.restore();
  g.drawImage(limbs[id],-104,-135,208,161.6);
  g.translate(-47,-69+3*sin(q*2*PI));g.rotate(.17*sin(q*2*PI+.4));
  g.drawImage(mask,-58,-52,260/2.44,100);
  g.restore();return stage
 }
}

// 三道织金羊纹跟随白羊的呼气出现，步幅略有差异。每道剪影沿自己的冰面轨迹前进。
const ramTracks=[
 {span:3.19,delay:0,cycles:4,width:591,scale:1.02,depth:593,arch:34},
 {span:3.38,delay:.78,cycles:5,width:533,scale:.67,depth:530,arch:6},
 {span:3.03,delay:1.356,cycles:4,width:535,scale:.87,depth:660,arch:23}
];
function ramGround(j,u){
 const {width,scale,depth,arch}=ramTracks[j];
 // 再抚白羊，中排从老梅处反向奔回。位置、蹄声、身形、倒影与落点同时翻转。
 const dir=returnWeave&&j===0?-1:1;
 const x=1026-width*(dir===1?u:1-u),far=smooth((u-.63)/.37);
 const v=smooth(u/(j===1?.22:.336)),crossY=[597,522,667][j];
 const y=returnWeave?crossY+5*sin(PI*u*2+j)-far*(j===2?16:4):623+(depth-623)*v-56*far+8*sin(u*PI*2+j);
 const k=scale*(.73+.32*sin(PI*u)-.091*far)*(returnWeave?.9:1);
 return {x,y,k,dir,arch:arch*far*(returnWeave?.13:1)}
}
function burnish(x,y,rx,ry,alpha,heat='#ffc044'){
 if(alpha<.004||rx<=0||ry<=0)return;
 c.save();c.translate(x,y);c.scale(1,ry/rx);c.globalCompositeOperation='screen';
 glow(0,0,rx,alpha,heat);c.restore()
}
function hoofIce(story){
 c.save();iceArea();
 for(let j of [1,0,2]){
  const {span,delay,cycles}=ramTracks[j];
  for(let i=0;i<cycles;i++){
   const u=(i+.158)/cycles,dt=story-u*span-delay;
   if(dt<0||dt>2.26)continue;
   const {x,y,k,dir}=ramGround(j,u),nx=x-31*k*dir,a=clamp(1-dt/2.24);
   const room=rippleRoom(nx,y);
   if(room<5)continue;
   const s=Math.min(room,21+112*(1-exp(-dt*3.27))*k);
   burnish(nx,y,s,s*.26,a*.45);
   for(let m=0;m<3;m++)ring(nx,y,s*(.68+.16*m),a*a*(.64-.13*m),'#ffe988',.21);
   c.save();c.translate(nx,y);c.scale(1,.315);c.rotate(.69*i);
   for(let l=0;l<5;l++){
    c.rotate(.4*PI);const span=s*.54;
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-span*.5,-span*.58,-span*.23,-span,0,-span);
    c.bezierCurveTo(span*.23,-span,span*.5,-span*.58,0,0);
    c.lineWidth=1.6;c.strokeStyle='#ffdf73';c.globalAlpha=a*.79;c.stroke()
   }
   c.restore();
   const b=smooth(dt/.38)*a;
   c.save();c.translate(nx,y);c.scale(1,.41);
   icePlum(0,0,Math.min(room*.54,19*k)*b,.3+i,.88*b);c.restore()
  }
 }
 c.restore()
}
// 金屑从落蹄处带起，速度与影子的方向一致，逐渐落回冰面。
function hoofWake(j,u,elapsed){
 const {cycles,span}=ramTracks[j],n=Math.min(cycles-1,Math.floor(u*cycles));
 for(let r=Math.max(0,n-1);r<=n;r++){
  const v=(r+.21)/cycles,life=elapsed-span*v;
  if(life<0||life>.744)continue;
  const a=ramGround(j,v);
  for(let h=0;h<22;h++){
   const i=h+73*r+7*j,p=clamp((life-rng(i)*.12)/(.28+rng(i+9)*.398));
   if(p<=0||p>=1)continue;
   const x=a.x+a.dir*(22+(rng(i+3)-.44)*65+p*rng(i+51)*83);
   const y=a.y-4*41*p*(1-p)*rng(i+55)+6*p;
   if(h%5===0)spark(x,y,3.3,(1-p)*.88);
   else dot(x,y,1+2*rng(i+31),1-p,h%3?'#fffac3':'#ffbd4e')
  }
 }
}
function goldenRams(){
 const story=time-runAt;
 if(quiet||story<-.68||story>5.66)return;
 if(!spiritFlock)spiritFlock=makeRamStride();
 const [x0,y0]=posed(J.neck,1016,553);
 const shimmer=bellCurve((story+.064)/.41)+.71*bellCurve((story-.95)/.47);
 if(shimmer>.013){
  burnish(x0-31,y0+12,97,81,.57*shimmer);
  for(let j=0;j<38;j++){
   const v=clamp((story+.4-rng(j+11)*1.33)/.75);
   if(v===0||v===1)continue;
   const x=x0-87*v,y=y0-23*sin(v*PI)+34*v+(rng(j)-.5)*45*v;
   if(j%6===0)spark(x,y,5,sin(PI*v));
   else dot(x,y,2.4,sin(PI*v),'#ffdc72')
  }
 }
 if(returnWeave)giltStroke([[365,450],[358,482],[369,508],[415,541],[483,557]],story+.34,.61,2.9,true);
 hoofIce(story);
 for(const j of [1,0,2]){
  const {span,delay,width,cycles}=ramTracks[j];
  const elapsed=story-delay,u=elapsed/span;
  if(u<=0||u>=1.13)continue;
  hoofWake(j,u,elapsed);
  if(u>=1)continue;
  const {x,y,k,arch,dir}=ramGround(j,u);
  const alpha=smooth(u/.146)*(1-smooth((u-.782)/.216));
  const q=(u*cycles)%1.0;
  const stride=width/(cycles*k);
  const canvas=spiritFlock(j,q,stride);
  const foot=y-arch;
  // 倒影只在冰上，向下渐短；角和毯子在反光里仍有各自的颜色。
  c.save();iceArea();c.translate(x,y+arch*.31);c.scale(k*dir,-k*.387);
  c.globalAlpha=alpha*.44;
  for(let r=40;r<201;r+=7){
   c.drawImage(canvas,0,r,268,7,-135+3*cos(.47*r-5*elapsed),r-204,268,7)
  }
  c.restore();
  burnish(x,y,91*k,13*k,alpha*(.27+.44*bellCurve((q-.22)/.16)));
  burnish(x,foot-k*60,122*k,97*k,.42*alpha);
  c.save();c.translate(x,foot);c.scale(k*dir,k);c.globalAlpha=alpha;
  c.shadowBlur=9;c.shadowColor='#ff8f10';c.drawImage(canvas,-135,-204);
  c.shadowBlur=0;c.globalCompositeOperation='screen';
  c.globalAlpha=.078*alpha+.14*alpha*bellCurve((q-.57)/.13);c.drawImage(canvas,-135,-204);c.restore();
  const w=clamp((u-.81)/.18);
  if(w>0){
   for(let r=0;r<34;r++){
    const px=x-dir*((52+65*w)*rng(r)+w*25),py=foot-(62+98*w)*rng(r+8);
    if(r%5===0)spark(px,py,5.5,sin(PI*w));
    else dot(px,py,2.64,sin(w*PI),'#ffdb6c')
   }
  }
 }
}
// 天边一轮日晕，从内到外是五瓣折枝梅、五瓣花萼与织金放射纹。
function makeSolarPattern(){
 return sprite(840,840,g=>{
  g.translate(420,420);g.lineCap='round';g.lineJoin='round';
  const trace=(w,col,alpha)=>{g.globalAlpha=alpha;g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  for(const [r,w,a] of [[107,4,.91],[120,2,.88],[125,1,.93],[238,1.6,.79],[246,2.8,.82],[318,1.2,.54]]){
   g.beginPath();g.arc(0,0,r,0,PI*2);trace(w,'#ffdd77',a)
  }
  for(let i=0;i<165;i++){
   g.rotate(2*PI/165);const f=i%33-16,n=cos(f*PI/16.5);
   g.beginPath();g.moveTo(0,-129);
   g.lineTo(0,-(196+34*n+11*cos(f*.553)));
   trace(i%3?1.24:2.3,i%4?'#ffc04c':'#fffab7',.42);
   g.beginPath();g.moveTo(0,-254);
   g.lineTo(0,-(281+(i%3===0?51:34)*rng(i+6)));
   trace(1.66,'#ffec93',.62);
   if(i%3===0){
    g.beginPath();g.arc(0,-243,i%11?3.74:6.77,0,2*PI);
    g.globalAlpha=.98;g.fillStyle='#fffbd2';g.fill()
   }
  }
  for(let i=0;i<5;i++){
   g.rotate(2*PI/5);
   g.beginPath();g.moveTo(0,-108);g.bezierCurveTo(-233,-168,-154,-387,0,-337);
   g.bezierCurveTo(154,-387,233,-168,0,-108);
   trace(4.2,'#ffc451',.86);trace(1.6,'#fffed5',.97);
   for(let dir of [1,-1]){
    g.save();g.scale(dir,1);
    g.beginPath();g.moveTo(0,-128);g.bezierCurveTo(193,-193,125,-357,0,-323);
    trace(1.7,'#ffe18a',.91);
    g.globalAlpha=.89;braid(g,52,-287,27,-1.3,'#fff3b0',2.5);
    g.beginPath();g.moveTo(109,-144);g.quadraticCurveTo(164,-180,178,-238);
    g.quadraticCurveTo(130,-235,109,-144);trace(2.78,'#ffdc65',.91);
    g.restore()
   }
   g.beginPath();g.moveTo(0,-272);g.quadraticCurveTo(-28,-309,0,-376);g.quadraticCurveTo(28,-309,0,-272);
   trace(2.1,'#fff7aa',.93);
   g.beginPath();g.arc(0,-387,4,0,2*PI);g.fillStyle='#ffeda1';g.fill()
  }
 })
}

function dawnSky(g,T,t){
 if(t<.15)return;
 const f=quiet?1:story5(),climb=smooth((t-.35)/.4);
 const surge=quiet?0:bellCurve((f-4.51)/.82);
 const glowUp=quiet?.43:surge+.42*smooth((t-.49)/.22);
 const anchorX=844,anchorY=421;
 if(!solarPattern)solarPattern=makeSolarPattern();
 // 光轮在岭后升起，山脊和前景另外照明。朝阳永远不会盖住骑羊人与树干。
 g.save();
 const ridge=new Path2D('M0 0H1672V360L1445 386L1290 394L1188 392L1153 371L1109 407L1064 379L1025 409L989 393L938 413L903 405L877 427L843 439L807 421L750 413L690 399L674 414L619 395L549 411L460 395L329 385L130 371L0 384Z');
 g.clip(ridge);
 const v=g.createRadialGradient(anchorX,anchorY,33,anchorX,anchorY,738);
 v.addColorStop(0,'#fff5acfd');v.addColorStop(.12,'#ffcd72dc');v.addColorStop(.35,'#ff7a4b78');v.addColorStop(.66,'#db186e48');v.addColorStop(1,'#601a7400');
 g.globalCompositeOperation='screen';g.fillStyle=v;g.globalAlpha=clamp(glowUp);
 g.fillRect(40,0,1600,535);
 g.translate(anchorX,anchorY+94*(1-climb));
 const intensity=.57*climb+.39*surge;
 for(let i=0;i<102;i++){
  const a=PI*(1.024+i*.94/102)+.0052*sin(T*.56+i*3.1),width=(i%4?.003:.009)+.036*rng(i+22);
  const radius=(271+635*rng(i+35))*(.46+.65*climb+.21*surge);
  g.save();g.rotate(a);
  const shine=g.createLinearGradient(0,0,radius,0);
  shine.addColorStop(0,'#fffbd2');shine.addColorStop(.26,'#ffd16797');shine.addColorStop(.71,'#ff98603a');shine.addColorStop(1,'#ff847500');
  g.globalAlpha=clamp(.128*intensity+.195*surge)*(.47+.48*rng(i+74))*(.88+.1*cos(i+T*1.96));
  g.fillStyle=shine;g.beginPath();g.moveTo(0,0);g.lineTo(radius,-radius*width*.52);g.lineTo(radius,radius*width*.52);g.fill();g.restore()
 }
 if(intensity>.002){
  g.save();g.rotate((1-climb)*-.63+.011*sin(T*.25));
  const r=60+144*climb+103*surge;
  g.globalAlpha=clamp(intensity);g.drawImage(solarPattern,-r,-r,2*r,2*r);g.restore()
 }
 g.restore();
 // 暖光沿雪岭升高，向左右消退；日出时有一线折射落在湖面。
 g.save();g.globalCompositeOperation='screen';
 g.translate(anchorX,anchorY+6);g.scale(1,.128);
 const q=g.createRadialGradient(0,0,1,0,0,603);
 q.addColorStop(0,'#ffffe1');q.addColorStop(.19,'#ffdd77af');q.addColorStop(1,'#ff793300');
 g.fillStyle=q;g.globalAlpha=clamp((.1*climb+surge*.59));g.fillRect(-644,-644,1288,1288);
 g.restore()
}
function giltStroke(stem,start,lifetime,size,tip=false){
 if(start<0||start>lifetime*1.32)return;
 const pass=start/lifetime;
 c.save();c.lineCap='round';c.lineJoin='round';
 const n=(stem.length-1);
 for(let j=1;j<=n;j++){
  const u=(j-1)/n,v=j/n;
  if(pass<u)break;
  const a=stem[j-1],b=stem[j],k=clamp((pass-u)/(v-u));
  const px=a[0]+(b[0]-a[0])*k,py=a[1]+(b[1]-a[1])*k;
  const light=clamp(1-(pass-v)*1.41)*smooth((1.32-pass)/.41);
  inkLine([a,[px,py]],size*3.11,'#ff6c14',.42*light);
  inkLine([a,[px,py]],size,'#ffeb79',.84*light);
  inkLine([[a[0],a[1]-1],[px,py-1]],size*.42,'#fffdea',light);
  if(k<1||j===n&&tip){
   glow(px,py,size*8,light*.53,'#ffdb43');spark(px,py,size*1.9,light)
  }
 }
 c.restore()
}
const bloomPositions=[
 [930,286,33],[991,264,18],[1042,297,10],[853,267,27],[827,236,19],[906,198,18],
 [815,156,29],[771,130,20],[704,200,29],[638,162,26],[589,116,26],[576,158,21],
 [534,188,30],[476,148,25],[428,126,19],[371,170,26],[339,196,26],[284,215,27],
 [208,285,20],[159,306,13],[441,449,19],[399,422,12],[478,432,15],[496,290,17]
];
function bloomingCrown(u){
 if(u<-.015||u>3.2||quiet)return;
 const [bx,by]=bud;
 const pulse=bellCurve((u-.227)/.264);
 if(u>0&&u<1.21){
  const s=1-exp(-u*5),r=41+124*s;
  burnish(bx,by,r,r,pulse*.94);
  if(!solarPattern)solarPattern=makeSolarPattern();
  c.save();c.globalCompositeOperation='screen';c.translate(bx,by);
  c.rotate(.72*s-.62);c.globalAlpha=(1-smooth((u-.34)/.84))*.88;
  c.drawImage(solarPattern,-r,-r,2*r,2*r);c.restore();
  icePlum(bx,by,23+14*pulse,.92*pulse)
 }
 const root=[...paths5[site5],[390,319],[386,354],[374,395],[349,432],[309,471],[331,520]];
 giltStroke(root,u,1.56,3.4);
 const routes=[
  [[565,273],[523,255],[472,224],[424,214],[391,200],[336,209],[281,204],[235,190]],
  [[666,247],[652,212],[626,164],[663,139],[705,114]],
  [[413,308],[375,273],[310,284],[274,320],[216,320],[170,293]],
  [[764,267],[773,238],[816,212],[859,204],[916,187],[971,203]],
  [[346,434],[376,450],[402,465],[452,450],[505,415]]
 ];
 for(const item of routes){
  const d=hypot(item[0][0]-bx,item[0][1]-by);
  giltStroke(item,u-d*.00181,.92,2.12,true)
 }
 // 每一朵从原枝上的花心展开。接近镜头时先展开外轮，再露出金蕊。
 for(const [i,[x,y,r]] of bloomPositions.entries()){
  const delay=hypot((x-bx)*.96,(y-by)*1.23)*.00258;
  const p=(u-delay)/.94;
  if(p<=0||p>=1)continue;
  const s=smooth(p/.48),a=1-smooth((p-.49)/.51),tilt=sin(i*3.7);
  const f=s*(1+.19*sin(p*6));
  burnish(x,y,2.57*r,2.34*r,.61*sin(p*PI),'#ff9128');
  icePlum(x,y,(r+7)*f,tilt*(1.31-s),a);
  for(let j=0;j<5;j++){
   const k=j*.4*PI+i;
   spark(x+cos(k)*s*r*1.16,y+sin(k)*s*r*1.16,2.1+2*(j%2),a*s*.9)
  }
 }
}
function dawnPetals(g,T,t){
 if(quiet||t<.12||t>=1&&story5()>8.9)return;
 const u=story5();
 g.save();
 for(let i=0;i<213;i++){
  const [sx,sy]=bloomPositions[i%bloomPositions.length];
  const d=hypot(sx-bud[0],sy-bud[1]);
  const start=1.19+.0022*d+.54*rng(i+13)+1.38*Math.pow(rng(i+26),3);
  const depth=1.13+1.07*rng(i+2),near=rng(i+81)>.9;
  const stage=(u-start)/(3.52+1.047*rng(i)*depth);
  if(stage<0||stage>1)continue;
  // 先掠过枝梢，再顺风从画卷内侧越过镜头。重瓣比小瓣下坠更快。
  const x=stageX(sx,sy)+stage*(381+579*rng(i+5))+
   158*sin(1.66*PI*stage+i*.77)*stage+105*sin(PI*stage)*cos(i*3.71+3*stage);
  const y=stageY(sy)+stage*stage*(440+342*rng(i+142))-157*sin(PI*stage)*rng(i+35)+51*sin(i+stage*10)*stage;
  const a=smooth(stage/.08)*smooth((1-stage)/.22)*smooth((747-y)/105)*smooth((y-21)/96)*smooth(Math.min(x,W-x)/124);
  if(a<.01)continue;
  g.save();g.translate(x,y);g.rotate(1.75*sin(7.67*stage+i)+stage*(13+i%8));
  const r=(near?7.85:3.15)*depth*(.45+1.21*stage);
  g.scale(r,r*(.17+.83*Math.abs(cos(10*stage+i*2.32))));
  g.fillStyle=i%5?'#b8113c':'#ed6b34';g.globalAlpha=a*(near?.86:.96);
  g.beginPath();g.moveTo(1,0);g.bezierCurveTo(.05,-1.37,-1.73,-.51,-.86,-.07);g.bezierCurveTo(-1.43,.71,.21,.85,1,0);g.fill();
  g.fillStyle=i%5?'#fe5365':'#ffc575';g.beginPath();
  g.moveTo(.88,-.07);g.quadraticCurveTo(-.54,-.85,-1,-.28);g.quadraticCurveTo(-.26,.23,.88,-.07);g.fill();
  g.fillStyle='#ffd19b';g.fillRect(-.79,-.49,.45,.15);g.restore()
 }
 g.restore()
}

function iceEmbroidery(t,T){
 if(t<.55)return;
 const woven=smooth((t-.55)/.39),rush=quiet?0:bellCurve((story5()-4.98)/.58);
 c.save();iceArea();
 burnish(807,577,359,88,.32*rush);
 const f=1-smooth((t-.85)/.15)*.26,dip=quiet?0:2.15*sin(T*1.53);
 // 冰下的折枝按左右交替的方向生长，光纹跟随远近改变枝条和花朵的尺度。
 for(let i=0;i<3;i++){
  const p=clamp((woven-.118*i)*1.32);if(!p)continue;
  const center=725+55*(i%2),half=232+21*i,y=534+i*64;
  let old=null;
  for(let j=0;j<=124*p;j++){
   const u=j/124,flow=Math.abs(u*2-1),alpha=smooth((p-u)*16)*smooth((1-flow)*5)*f;
   const lobe=sin(PI*4*u+i),x=center+(u*2-1)*half*(i===1?-1:1);
   const v=y+16*lobe+5*sin(PI*8*u)+dip+.66*cos(j*3.7+T*3.47);
   if(old){
    inkLine([old,[x,v]],2.78,'#ad4823',.53*alpha);
    inkLine([[old[0],old[1]-1.1],[x,v-1.1]],1.31,'#fff2a0',.94*alpha)
   }
   old=[x,v];
   if(j%25===11){
    const r=12+4.47*i+3.46*cos(i+12*u);
    c.save();c.translate(x,v-5);c.scale(1,.58);icePlum(0,0,r,.61*i,.92*alpha);c.restore();
    if(alpha>.41)spark(x,v-6,4,.42*alpha*(.68+.32*cos(3.38*T+j)))
   }else if(j%6===1){
    c.save();c.translate(x,v);c.rotate(.51*Math.sign(cos(j*4+i)));
    c.globalAlpha=.88*alpha;c.fillStyle=j%2?'#ffe57c':'#f1c55a';c.beginPath();c.ellipse(0,-1,6.8,1.78,0,0,PI*2);c.fill();c.restore()
   }
  }
 }
 for(let i=0;i<87;i++){
  const p=rng(i+292),x=831+((i%7)-3)*23*p+15*sin(i*7.2+T*1.27);
  const a=(.53+.33*sin(i+4*T))*woven;
  dot(x,500+p*169,1+rng(i+36)*3,a,'#ffffc8')
 }
 c.restore()
}
function solsticeFX(t,T){
 if(age<0)return;
 iceEmbroidery(t,T);
 drawFrost(traces);
 if(quiet)return;
 const p=story5();
 bloomingCrown(p-1.05);
 goldenRams();
 // 余晖从山口沿冰湖推向镜头。保留近岸和骑者的暗部，不做整屏闪白。
 if(p>3.26&&p<6.21){
  const f=bellCurve((p-4.66)/.62);
  burnish(845,371,377,107,f*.48,'#ffab36');
  burnish(842,377,249,68,f*.44,'#ffdc87');
  burnish(842,505+92*smooth((p-4.2)/1.26),73,82,f*.52,'#ffe792');
  for(let i=0;i<33;i++){
   const q=(p-3.26)/2.95-rng(i+52)*.52;
   if(q<0||q>.53)continue;
   const a=q/.53,x=838+(rng(i+77)-.5)*(366+572*a),y=508-126*a-204*rng(i)*sin(a*PI);
   spark(x,y,6*(1-a),sin(PI*a)*.82)
  }
 }
}
