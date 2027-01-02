// 山口只有一副底景，双鹤在可单独遮挡的中景飞行。冰梅由前景绘制，起飞后只剩冰纹。
let plumArt;
function openMountainPass(image,i){
 if(i===0){
  // 让冰上和枝头是同一朵梅。只保留花萼范围内的花瓣和花心。
  plumArt=sprite(58,57,g=>{
   g.beginPath();
   g.moveTo(19,19);g.bezierCurveTo(7,-3,44,-3,40,19);
   g.bezierCurveTo(59,5,62,36,44,36);g.bezierCurveTo(58,53,29,59,28,41);
   g.bezierCurveTo(19,58,-1,46,11,33);g.bezierCurveTo(-7,24,11,6,19,19);g.fill();
   g.globalCompositeOperation='source-in';g.drawImage(image,901,261,58,57,0,0,58,57);
   // 枝条从花瓣边缘经过，保留朱红花瓣，不随冰梅一起带走棕色枝条。
   const tile=g.getImageData(0,0,58,57),p=tile.data;
   for(let k=0;k<p.length;k+=4)p[k+3]*=smooth((p[k]-94)/62);
   g.putImageData(tile,0,0)
  })
 }
 const plate=layer(),g=plate.getContext('2d');
 g.drawImage(image,0,0);
 function feather(x,y,w,h,dx,dy){
  const chip=Object.assign(document.createElement('canvas'),{width:w,height:h}),q=chip.getContext('2d');
  q.drawImage(image,x+dx,y+dy,w,h,0,0,w,h);
  q.globalCompositeOperation='destination-in';
  q.scale(1,h/w);const halo=q.createRadialGradient(w/2,w/2,.31*w,w/2,w/2,.5*w);
  halo.addColorStop(0,'#000');halo.addColorStop(1,'#0000');
  q.fillStyle=halo;q.fillRect(0,0,w,w);g.drawImage(chip,x,y)
 }
 feather(868,398,77,58,-88,1);
 feather(916,382,71,58,63,0);
 feather(657,565,102,94,-58,0);
 return plate
}
function cranePath(j,T){
 // 斜椭圆投影的长轴沿山谷，转向时缩短身体投影。快扇两次，接一段滑翔。
 const a=.92+T*.398+j*.24,u=sin(a),v=cos(a);
 const scale=.79+.142*u-j*.068,flap=sin(8.57*T+j*2.43+.7*sin(T*.87));
 const effort=.28+.72*smooth((sin(1.71*T+j*.78)+.54)*1.4);
 const beat=.36+.9*flap*effort;
 const x=838+201*v+8*sin(2*a+j),y=389+29*u+14*v-16*j+4*sin(2.18*T+j)-3*beat;
 return {x,y,beat,scale,heading:-u,lean:-.16*v+.046*flap}
}
function craneDistance(x,y){
 let best=Infinity;
 for(let j=0;j<2;j++){
  const p=cranePath(j,idleTime());best=Math.min(best,hypot(x-p.x,y-p.y))
 }
 return best
}
function drawCranes(T){
 const g=cranes;
 g.clearRect(0,0,W,H);
 function bird({x,y,beat,scale,heading,lean}){
  g.save();g.translate(x,y);g.rotate(lean);g.scale(heading<0?-scale:scale,scale);
  const turn=.23+.77*Math.abs(heading);
  const poly=(points,col)=>{
   g.fillStyle=col;g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();g.fill()
  };
  const line=(pts,w,col)=>{
   g.beginPath();g.lineWidth=w;g.strokeStyle=col;for(const p of pts)g.lineTo(...p);g.stroke()
  };
  function wing(side){
   const far=side<0,reach=side*(1-turn)*28,fold=far?.81:1;
   const tip=fold*beat*23,elbow=-9*turn+reach*.45,outer=-21*turn+reach;
   const hy=-6.3-tip*.47;
   poly([[5*turn,-1],[elbow,hy],[outer-6,-tip-4],[outer+2,-tip*.72-1],[elbow-3,hy+6],[-8*turn,2]],far?'#7286ab':'#f7eee0');
   poly([[elbow-1,hy+2],[outer-9,-tip-4],[outer-6,-tip],[outer-8,-tip],[outer-3,-tip+2],[outer-4,-tip+4],[elbow-3,hy+7]],far?'#344972':'#1f3758');
   line([[elbow+7,hy+4],[elbow-1,hy],[outer-6,-tip-4]],1.25,'#f7f1ee');
  }
  g.lineCap='round';g.lineJoin='round';
  wing(-1);
  for(const d of [-1,1])line([[-7*turn,1],[-22*turn,d+4],[-30*turn-1,d*1.7+4]],1.55,'#2d3f60');
  g.scale(turn,1);
  poly([[-18,3],[-9,-3],[1,-4],[10,-2],[16,-4],[11,1],[1,4],[-8,4]],'#405583');
  poly([[-16,1],[-8,-3],[3,-4],[10,-2],[6,1],[-6,2]],'#fff4df');
  line([[6,0],[12,-1],[20,-6],[24,-6]],3.1,'#262e47');
  line([[7,-1],[14,-3],[20,-7],[23,-7]],1.38,'#fff3df');
  line([[23,-6],[31,-6]],1.27,'#6b3944');
  g.fillStyle='#e74836';g.fillRect(20,-9,4,2);
  g.scale(1/turn,1);wing(1);g.restore()
 }
 // 一队白鹤从亭后飞越山口，和常驻双鹤共用远景层，在梅枝的空隙间显露。
 for(const e of events){
  if(e.kind!=='flock')continue;
  g.save();
  for(let j=0;j<7;j++){
   const u=(time-e.at-.22*j)/4.36;
   if(u<=0||u>=1)continue;
   const mt=sin(PI*u),bank=cos(PI*u),pair=j%2===1;
   const x=1174-824*u,y=426-74*u-(pair?129:77)*mt-9*j+5*sin(j+u*PI*3);
   const scale=(.32+.354*mt)*(1-.041*j);
   const flap=sin(12.53*T+2.32*j+.4*sin(T*1.73));
   const beat=.31+flap*(.48+.54*bank*bank);
   g.globalAlpha=.94*smooth(u/.14)*smooth((1-u)/.19);
   bird({x,y,scale,beat,heading:-.94,lean:.085+.28*bank+.034*flap})
  }
  g.restore()
 }
 farBank(g,T,sceneTime());
 bird(cranePath(1,T));bird(cranePath(0,T))
}
function frostBreath(T){
 if(quiet)return;
 const [snoutX,snoutY]=posed(J.neck,1015,555);
 const [eyeX,eyeY]=posed(J.neck,1034,539);
 const [faceX,faceY]=posed(J.face,1129,464);
 // 眨眼和羊鼻处的雾气跟随关节，不随手势在雪地上飘移。
 const blink=(x,y,size,offset)=>{
  const d=T+offset;
  if(d%4.71>.15&&Math.abs(d%8.6-2.6)>.065)return;
  inkLine([[x-size,y],[x+size,y]],size*1.6,'#edb887');
  inkLine([[x-size,y-.7],[x,y+.5],[x+size,y-.6]],1.23,'#482735')
 };
 blink(eyeX,eyeY,3,1.27);blink(faceX,faceY,2.1,2.13);
 for(let j=0;j<2;j++){
  const at=j?(T+2.2)%4.37:(T+.34)%3.77;
  if(at>1.97)continue;
  for(let i=0;i<10;i++){
   const q=(at-i*.052)/1.36;
   if(q<=0||q>1)continue;
   const size=j?.56:1,tx=j?faceX-4:snoutX,ty=j?faceY+6:snoutY;
   const x=tx-size*(9+76*q+q*11*sin(i*.8))+breeze*q*15;
   const y=ty+size*(2-33*q*q+11*q*cos(i*2.4));
   glow(x,y,size*(4+24*q),(.085+.038*cos(i))*sin(PI*q),'#d6eeff')
  }
 }
}
function snowScape(T,t){
 drawCranes(T);
 frostBreath(T);
 const [lampX,lampY]=posed(J.cage,1210,501);
 glow(lampX,lampY,28,.16+.08*sin(T*2.61));
 if(!birdOut&&time-birdAt>2.55){
  // 一只小雀栖在笼内，格栅覆在前方。
  c.save();c.translate(lampX,lampY+6);c.rotate(joints[J.cage*4+1]);
  c.globalAlpha=.94;winterBird(0,0,.36+.012*cos(T*5),-1,.13*sin(T*3.34),0,1);
  for(let i=-2;i<=2;i++)inkLine([[i*6,-12],[i*6,11]],1.3,'#edb446',.86);
  c.restore()
 }
 if(quiet)return;
 // 天光在冰裂纹上游移，风扫过树梢时才簌簌落雪。
 for(let i=0;i<68;i++){
  const u=(rng(i+810)+T*(.24+.13*rng(i)))%1;
  const v=rng(i+411),x=730+156*(rng(i+31)-.52)+44*t+76*(v-.5),y=490+96*v;
  const a=sin(PI*u);
  c.globalAlpha=.42*a*a;c.fillStyle=t>.66?'#ffeca4':'#ffeae1';
  c.fillRect(x,y,2+Math.round(15*rng(i+4)),1+i%2)
 }
 for(let i=0;i<83;i++){
  const start=rng(i+11)*1.27,s=(T+5.96-start)%6.76,u=s/(2.37+.62*rng(i));
  if(u<0||u>1)continue;
  const [x,y]=[[323,153],[475,201],[610,128],[816,197],[944,238],[1327,177],[1467,148]][i%7];
  const dx=90*(rng(i+93)-.5)+78*u+23*sin(u*4+i)*u;
  const dy=u*(126+153*u);
  const a=sin(PI*Math.pow(u,.67));
  if(t>.35&&i%4===0){c.globalAlpha=a;petal(x+dx,y+dy,i+u*9,.92)}
  else dot(x+dx,y+dy,1+i%4,a*.85,'#f3fbff')
 }
}

// 后景雪在亭与梅枝后，近景雪用独立透明画布覆盖前景，过绢边渐隐，不进入底部操作区。
const veil=layer(),airG=veil.getContext('2d');
veil.dataset.seasonAir='';veil.setAttribute('aria-hidden','true');veil.hidden=true;
veil.style.cssText='pointer-events:none;position:absolute;'+(host?
 'left:50%;top:50%;transform:translate(-50%,-50%);width:min(100%,177.77778dvh);height:auto;aspect-ratio:16/9':
 'inset:0;width:100%;height:100%');
cv.after(veil);
function sprite(w,h,paint){
 const v=Object.assign(document.createElement('canvas'),{width:w,height:h});
 paint(v.getContext('2d'),w,h);return v
}
const flakes=[0,1,2,3].map(i=>sprite(32,32,(g)=>{
 const radius=[2,4,6,11][i],b=g.createRadialGradient(16,16,0,16,16,radius);
 b.addColorStop(0,'#ffffff');b.addColorStop(.24,'#f5fcffd5');b.addColorStop(.59,'#e0efff2b');b.addColorStop(1,'#c4e3ff00');
 g.fillStyle=b;g.fillRect(0,0,32,32);
 if(i!==3){
  const r=i+1;g.fillStyle='#fbffff';g.fillRect(16-r,15,2*r,2);g.fillRect(15,16-r,2,2*r)
 }
}));
const mistBand=sprite(640,114,(g,w,h)=>{
 for(let i=0;i<102;i++){
  const x=77+rng(i+22)*(w-154),y=51+23*sin(x*.018)+rng(i+4)*31,r=19+rng(i)*68;
  g.save();g.translate(x,y);g.scale(1,.22+rng(i+16)*.17);
  const b=g.createRadialGradient(0,0,0,0,0,r);
  b.addColorStop(0,'#d1eaff50');b.addColorStop(1,'#b2d3ff00');g.fillStyle=b;g.fillRect(-r,-r,r*2,r*2);g.restore()
 }
});
function softClouds(g,T,storm=false){
 g.save();
 for(let i=0;i<7;i++){
  const rate=storm?16+i*2:7+i,space=W+1300;
  const x=(i*405+388+rate*T)%space-1000;
  const y=storm?84+57*(i%5):116+48*(i%6);
  g.globalAlpha=(storm?.135:.15)+.062*sin(i+T*.56);
  g.drawImage(mistBand,x,y,storm?1072:812,storm?162:88);
 }
 g.restore()
}
const drift=Array.from({length:586},(_,i)=>{
 const depth=i<302?0:i<472?1:i<560?2:3;
 return {x:rng(i+79)*(W+64),y:rng(i+630)*739,k:rng(i+498)*6.28,speed:[41,74,116,171][depth]*(.75+.67*rng(i+1222)),
  arc:[7,12,19,26][depth]*(.8+rng(i+191)),opacity:[.55,.86,.94,.78][depth]*(.6+.39*rng(i+83)),depth}
});
function snowFall(g,T,t,near){
 // 横风对所有雪花有共同的积分位移。每片雪另有不同的迎风面积、翻滚和落速。
 const start=near?302:0,end=near?drift.length:302,air=T*17-18*cos(1.26*T)-9*cos(.93*T-.49);
 g.save();
 for(let i=start;i<end;i++){
  const {x,y,k,speed,arc,opacity,depth}=drift[i];
  const u=(y+speed*T)%739;
  const side=air*(.46+depth*.47)+arc*(sin(T*1.39+k)+.53*sin(T*2.38+k*3));
  const a=(x+side+W+64)%(W+64)-32,b=u+5*sin(k*3+T*2.04);
  const fade=smooth((b-19)/90)*smooth(((near?735:592)-b)/111)*smooth(Math.min(a,W-a)/166);
  const alpha=opacity*fade*(.83+.17*sin(T*2.43+k))*(1-t*.66)*(depth===3?.69:1);
  if(alpha<.04)continue;
  g.globalAlpha=alpha;
  if(!depth){g.fillStyle='#eaf7ff';g.fillRect(Math.round(a),Math.round(b),1+(i%2),2)}
  else g.drawImage(flakes[depth-(i%3===0?1:0)],Math.round(a)-16,Math.round(b)-16)
 }
 g.restore()
}
let stillAirKey='';
function paintAir(t){
 veil.hidden=cv.hidden;
 if(veil.hidden)return;
 if(rain){windowScene(airG,t,idleTime());stillAirKey="";return}
 // 减少动态时固定同一层雪雨，仍响应换卷、染色、风向和雨势的主动操作。
 const key=quiet?[t].join('/'):'';
 if(key&&key===stillAirKey)return;
 stillAirKey=key;
 const T=idleTime(),g=airG;
 g.clearRect(0,0,W,H);g.save();
 g.translate(W,0);g.scale(-1,1);snowFall(g,T,t,true);dawnPetals(g,T,t)
 g.restore()
}
// 每一层按固定雨滴落速积分。近景掠过镜前，近雨在木窗与人物后方，远雨在城内形成轻雾。
const rainField=Array.from({length:1824},(_,i)=>{
 const d=i<1056?0:i<1584?1:2;
 return {x:rng(i+713)*1910-143,y:rng(i+131)*792,
  speed:[446,672,971][d]*(.78+.58*rng(i+15)),len:[10,19,38][d]*(.57+.79*rng(i+2001))}
});
function rainSlope(T){
 return -.126-.047*sin(T*.91)-.037*sin(T*2.23)-.28*gust+.018*breeze
}
function sheets(g,T,depth,t){
 const [first,last]=[[0,1056],[1056,1584],[1584,1824]][depth];
 const wind=rainSlope(T),height=[555,705,734][depth];
 const clock=quiet?0:depth===0?T:rainClock;
 g.save();
 for(let j=0;j<6;j++){
  g.lineWidth=[.86,1.44,1.68][depth]*(j%2?.8:1.09);
  g.strokeStyle=t>.32&&j%3===0?dropsWarm||'#ffe8a4':j===5?'#ffffff':dropsCool||'#bde9ff';
  g.globalAlpha=[.23,.39,.37][depth]*(.57+.11*j)*(1+.58*weather);
  g.beginPath();
  for(let i=first+j;i<last;i+=6){
   const p=rainField[i],y=(p.y+p.speed*clock)%(height+65)-65;
   const x=p.x+(y-height*.37)*wind+11*sin(T*.64+i);
   if(x<1||x>W||depth!==0&&(x<48||x>W-48))continue;
   if(!depth&&(y>508&&i%3||y<63&&(x<576||x>1318)))continue;
   if(depth===2&&(x<496||x>1320)&&y<105)continue;
   const len=p.len*(1+.39*weather)*clamp((height-y)/48);
   g.moveTo(x,y);g.lineTo(x+len*wind,y+len)
  }
  g.stroke()
 }
 g.restore()
}
