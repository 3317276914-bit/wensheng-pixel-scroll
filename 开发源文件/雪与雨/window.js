// 楼窗都落在卷内同一块木台上。窗棂以铰链为轴开启，花瓶压住锦边，
// 人物的手腕靠着槛面。落雨只在敞开的窗外。
let woodenWing,windowFoot,windowDeck,lintel,threadTray;
const paneLayers=[silkBase,lattice,windBell,windowSill,silkThreads,vaseFlowers,watcher];
const bellAnchor=[364,130],ladyLeft=1128,ladyBase=742,ladyHeight=315;
const threads=[485,553,621];
function strokeWood(g,pts,w,col){
 g.lineWidth=w;g.strokeStyle=col;g.beginPath();for(const a of pts)g.lineTo(...a);g.stroke()
}
function grain(g,x,y,w,h,horizontal=false){
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);
 if(horizontal){g.transform(0,1,1,0,0,0);[w,h]=[h,w]}
 const f=g.createLinearGradient(0,0,w,0);
 for(const [p,col] of [[0,'#170e1e'],[.05,'#58302b'],[.12,'#8c442d'],[.23,'#673024'],[.41,'#371923'],[.61,'#2b1621'],[.78,'#4a1c1f'],[.87,'#793427'],[.943,'#c67a40'],[.968,'#f4b766'],[1,'#351728']])f.addColorStop(p,col);
 g.fillStyle=f;g.fillRect(0,0,w,h);
 for(let i=0;i<Math.ceil(h*w/142);i++){
  g.fillStyle=i%4?'#180e1876':'#ffbc662c';
  const ry=Math.floor(rng(i+37)*h),rx=Math.floor(rng(i+71)*w);
  g.fillRect(rx,ry,1+Number(i%12===0),Math.round(rng(i+44)*103)+6)
 }
 g.restore()
}
function gilded(g,pts,thick){
 for(const [r,k,y] of [[thick+3,'#0b101d',2],[thick+1,'#2d1219',0],[thick-1,'#813826',0],[1.4,'#dc9c56',-.5]]){
  strokeWood(g,pts.map(([x,v])=>[x,v+y]),r,k)
 }
}
function makeWing(){
 return sprite(160,620,g=>{
  g.fillStyle='#160f20a3';g.fillRect(2,4,153,613);
  g.lineJoin='round';
  // 冰裂纹格心，两头为回纹木裙。暗边和内沿受光分开画。
  for(const [x,w] of [[1,21],[136,24],[29,7],[120,7]])grain(g,x,0,w,620);
  for(const [y,h] of [[0,27],[74,11],[540,13],[594,26]])grain(g,0,y,160,h,true);
  for(const y of [40,568]){
   for(let x=23;x<130;x+=37){
    gilded(g,[[x,y+18],[x,y],[x+28,y],[x+28,y+20],[x+9,y+20],[x+9,y+8],[x+18,y+8]],4)
   }
  }
  const rail=(pts,w)=>gilded(g,pts,w);
  for(const v of [95,248,401]){
   const half=v+65;
   for(let s of [1,-1]){
    const h=n=>80+n*s;
    rail([[h(46),v],[h(16),v],[h(16),v+20],[h(34),v+20],[h(34),v+8]],4);
    rail([[h(46),half],[80,half-46],[h(-46),half],[80,half+46],[h(46),half]],5);
    rail([[80,half],[h(28),half-28]],4);
    rail([[h(41),v+140],[h(13),v+140],[h(13),v+116],[h(35),v+116],[h(35),v+128]],4)
   }
   rail([[80,v-9],[80,half-44]],4);rail([[80,half+44],[80,v+148]],4);
   rail([[52,half+28],[80,half],[108,half+28]],4);
   g.fillStyle='#e2aa57';g.fillRect(75,half-5,10,10);
   g.fillStyle='#6c3022';g.fillRect(77,half-3,6,6)
  }
  for(const y of [89,496]){
   g.fillStyle='#251822';g.fillRect(1,y,24,36);
   grain(g,0,y,19,31);g.fillStyle='#d39858';g.fillRect(1,y+6,18,2);g.fillRect(1,y+24,18,2)
  }
  const shade=g.createLinearGradient(0,0,0,620);
  shade.addColorStop(0,'#06152be5');shade.addColorStop(.3,'#03122b3c');shade.addColorStop(.86,'#030a1c39');shade.addColorStop(1,'#54221524');
  g.fillStyle=shade;g.fillRect(0,0,160,620)
 })
}
function makeLintel(){
 return sprite(260,173,g=>{
  g.beginPath();g.moveTo(5,5);g.lineTo(250,5);g.lineTo(250,19);
  g.bezierCurveTo(106,26,81,49,42,148);g.lineTo(6,168);g.closePath();
  g.fillStyle='#200f1cbd';g.fill();
  grain(g,7,3,238,15,true);grain(g,219,0,20,27);grain(g,18,17,176,12,true);
  gilded(g,[[21,163],[49,129],[49,107],[83,107],[83,70],[117,70],[117,44],[159,44],[159,32],[215,32],[223,16]],7);
  gilded(g,[[26,121],[30,86],[65,86],[65,55],[98,55],[98,33],[136,33]],5);
  for(const [x,y,r] of [[43,55,21],[131,26,9],[25,110,7]]){
   g.save();g.translate(x,y);
   for(let i=0;i<8;i++){
    g.rotate(PI/4);
    g.beginPath();g.ellipse(0,-r*.625,r*.182,r*.42,0,0,PI*2);g.fillStyle='#763a2b';g.fill();g.lineWidth=1.48;g.strokeStyle='#e4ab61';g.stroke()
   }
   g.fillStyle='#efa854';g.fillRect(-3,-3,6,6);g.restore()
  }
 })
}
function prepareWindow(spools){
 woodenWing=makeWing();lintel=makeLintel();
 windowFoot=sprite(W,H,g=>{
  // 压在窗槛下的暗木沿，左右收进卷杆，转动时也不露出底色。
  g.fillStyle='#241522';g.beginPath();g.moveTo(180,643);g.lineTo(1492,643);g.lineTo(1535,743);g.lineTo(137,743);g.closePath();g.fill();
  frameOnSilk(g,836,back(),front,rearHalf(),frontHalf,1,0);
 });
 windowDeck=sprite(W,117,g=>{
  // 槛面上的木纹线汇向城河的消失点。面板在画轴上面，底部仍留出锦边。
  g.beginPath();g.moveTo(238,12);g.lineTo(1434,12);g.lineTo(1493,87);g.lineTo(1493,99);g.lineTo(179,99);g.lineTo(179,87);g.closePath();g.clip();
  const top=g.createLinearGradient(0,13,0,97);
  for(const [v,color] of [[0,'#dda360'],[.023,'#743424'],[.065,'#391d23'],[.094,'#c86a36'],[.15,'#693022'],[.44,'#311726'],[.48,'#ffe3a2'],[.51,'#431927'],[.74,'#271422'],[.9,'#140e1c'],[1,'#662823']])top.addColorStop(v,color);
  g.fillStyle=top;g.fillRect(140,0,1402,110);
  const shine=g.createLinearGradient(216,0,1456,0);
  for(const [v,c] of [[0,'#130f20cc'],[.19,'#ffa64567'],[.27,'#ffaa4308'],[.59,'#6895ac47'],[.77,'#f99c3539'],[1,'#140d22de']])shine.addColorStop(v,c);
  g.fillStyle=shine;g.fillRect(169,13,1334,40);
  for(let i=0;i<1400;i++){
   g.fillStyle=i%5?'#2d101e5e':'#ffc4714c';
   g.fillRect(155+1322*rng(i+77),15+35*rng(i+111),rng(i+117)*88,1)
  }
  grain(g,149,54,1380,11,true);grain(g,149,89,1380,9,true);
  for(let x=100;x<1512;x+=44){
   strokeWood(g,[[x,84],[x,69],[x+32,69],[x+32,83],[x+9,83],[x+9,74],[x+22,74],[x+22,79]],1.34,'#a96337');
   g.fillStyle='#d49751';g.fillRect(x+36,74,3,3)
  }
 });
 threadTray=threads.map((x,i)=>makeSilk(spools,i));
}
function galleryPlane(g,foot,floor=false){
 const yaw=theta*1.37,pitch=Math.asin(.36)+pitchView*1.4;
 const co=cos(yaw),si=sin(yaw),sa=sin(pitch),ca=cos(pitch);
 const z=(foot-617)/.36,cy=617+co*z*sa-1150*theta*theta-335*Math.max(pitchView,0);
 g.save();g.translate(836+si*z,cy);
 g.transform(co,-si*sa,floor?si/.36:0,floor?co*sa/.36:ca/.9329523,0,0);
 g.translate(-836,-foot)
}
function silkBase(g){
 galleryPlane(g,617,true);g.drawImage(windowFoot,0,0);g.restore()
}
const openPane=t=>smooth((t-.04)/.43);
function lattice(g,T,t){
 const opening=openPane(t);
 for(const side of [-1,1]){
  const left=side===-1,x=left?213:1459;
  galleryPlane(g,681);g.translate(x,675);g.scale(-side,1);
  const w=117-43*opening+(left?-1:1)*sin(theta*1.37)*125;
  const foreshorten=.095+.044*opening;
  // 横档与袍袖后方的窗柱独立，远边上抬，向窗内敞开。
  g.save();g.transform(w/160,-foreshorten*431/160,0,1,0,0);
  for(let i=0;i<40;i++){
   const k=i/40,h=573*(1-foreshorten*k);
   g.drawImage(woodenWing,4*i,0,4,620,4*i,-h,4.9,h)
  }
  g.restore();
  g.drawImage(lintel,-3,-573,left?209:188,left?148:133);
  g.restore()
 }
}
function windowSill(g,T){
 galleryPlane(g,684,true);g.drawImage(windowDeck,0,643);g.restore()
}
function vaseFlowers(g,T,t){
 galleryPlane(g,685);
 g.save();g.translate(339,682);g.scale(1,.21);g.fillStyle='#150e21b3';
 g.beginPath();g.ellipse(5,0,71,38,0,0,2*PI);g.fill();g.restore();
 g.translate(339,679);g.rotate(-.008*breeze-.015*gust);
 g.drawImage(cityVase,-83,-182,182,182);
 lampSpot(g,11,-128,84,.105+.41*bellCurve((time-bloomAt-.2)/.55));
 g.restore()
}

// 铜铎与流苏串联成两节摆。上端固定在雀替，手指松开后保留切线方向的速度。
const bell={angle:0,v:0,cord:0,omega:0,pull:0,hit:-20};
const bellPoint=()=>[bellAnchor[0]-sin(bell.angle)*116,bellAnchor[1]+cos(bell.angle)*116+bell.pull];
function windBell(g,T,t){
 galleryPlane(g,681);
 const [x,y]=bellPoint(),left=time-bell.hit;
 const shine=quiet?.46:.52+.13*sin(3*T);
 if(!done||left<2)lampSpot(g,x,y,93,age<0?shine:.5*bellCurve(left/.53));
 g.translate(...bellAnchor);g.rotate(bell.angle);
 g.fillStyle='#ce4a26';g.fillRect(-1.6,-13,3.4,18+bell.pull);
 g.translate(0,bell.pull);
 const h=273,w=h*cityBell.width/cityBell.height,split=Math.round(cityBell.height*.615),pin=h*split/cityBell.height;
 g.drawImage(cityBell,0,0,cityBell.width,split,-w/2,0,w,pin);
 g.translate(0,pin-1);g.rotate(bell.cord);
 g.drawImage(cityBell,0,split,cityBell.width,cityBell.height-split,-w/2,0,w,h-pin);
 g.restore()
}
// 手腕始终贴在槛上。肩膀呼吸，颈部在听见铜铎或放灯时独立侧向水面。
function watcher(g,T,t){
 galleryPlane(g,729);
 const h=ladyHeight,w=h*cityHand.width/cityHand.height,top=ladyBase-h;
 const lean=quiet?0:bellCurve((time-releaseAt-1)/.88)+bellCurve((age-1.23)/.91);
 const breath=quiet?0:sin(T*1.83+.217);
 const light=.18+.21*t+.34*lean;
 lampSpot(g,ladyLeft+82,top+109,132,light);
 const bow=(y)=>{
  const f=1-smooth((y-88)/105),chest=1-smooth((y-177)/70);
  return [chest*(1.23*breath+1.34*sin(T*1.06)-2.1*lean)-f*(5.2*lean+.78*sin(T*1.47)),
   chest*(-1.74*breath+1.56*lean)+f*(2.1*lean-.96*sin(T*1.37))]
 };
 const limb=(y,end)=>{
  const [dx,dy]=bow(y),[ex,ey]=bow(end);
  const dh=end-y;
  g.save();g.transform(1,0,(ex-dx)/dh,1+(ey-dy)/dh,ladyLeft+dx,top+y+dy);
  g.drawImage(cityHand,0,y*cityHand.height/h,cityHand.width,(dh+.57)*cityHand.height/h,0,0,w,dh+.57);
  g.restore()
 };
 limb(0,88);for(let y=88;y<248;y+=8)limb(y,y+8);limb(248,h);
 const [dx,dy]=bow(54);
 lampSpot(g,ladyLeft+w*.755+dx,top+dy+48,19,light+.08*cos(T*4));
 // 金钗末梢的坠珠轻轻迟滞于头部。
 g.translate(ladyLeft+w*.692+dx,top+dy+57);
 g.rotate(.052*sin(T*2.81)-.036*breeze-.12*lean);
 strokeWood(g,[[0,0],[-1,24]],.96,'#f3b445');g.fillStyle='#ffe9a2';g.fillRect(-2,22,3,6);
 g.restore()
}
function makeSilk(spools,i){
 const width=spools.width/3;
 return sprite(156,156,g=>{
  g.imageSmoothingQuality='high';g.drawImage(spools,width*i,0,width,spools.height,0,0,156,156);
  // 清除窄缝中图集的半透明底色，不影响木轴内的反光。
  const pix=g.getImageData(0,0,156,156),d=pix.data;
  for(let j=3;j<d.length;j+=4)d[j]=255*smooth((d[j]-69)/129);
  g.putImageData(pix,0,0)
 })
}
function silkThreads(g,T,t){
 galleryPlane(g,683);
 for(let j=0;j<3;j++){
  const x=threads[j],chosen=j===dye,dy=(chosen?4:0)+4*bellCurve((time-boltAt-.21)/.24)*(j===boltIndex);
  if(chosen)lampSpot(g,x,646,64,.67);
  const v=j===0?0:j===1?6:1;
  g.fillStyle='#1a0f1cd4';g.beginPath();g.ellipse(x+5,672+v,35,7,0,0,2*PI);g.fill();
  g.drawImage(threadTray[j],x-36,603+v-dy,72,72);
  g.beginPath();g.moveTo(x+20,658-dy);g.bezierCurveTo(x+35,669,x+19,689,x+56,685);
  g.bezierCurveTo(x+73,684,x+81,698,x+106,690);
  g.strokeStyle=colors[j];g.lineWidth=chosen?2:1.16;g.globalAlpha=chosen?.99:.67;g.stroke();g.globalAlpha=1;
 }
 g.restore()
}
function windowScene(g,t,T){
 g.clearRect(0,0,W,H);g.save();
 const rise=host?smooth((unfold-.05)/.91):1;
 g.save();g.beginPath();g.rect(75,75,W-150,645);g.clip();
 sheets(g,T,1,t);sheets(g,T,2,t);g.restore();
 // 展卷时木栏从绢边升起。室外城景始终可见，人物和花器前后分开。
 if(rise<1){
  g.translate(836,709);g.scale(.935+.065*rise,.18+.82*rise);g.translate(-836,-709);
  g.globalAlpha=smooth(rise*2.7)
 }
 for(const draw of paneLayers)draw(g,T,t);
 if(rise>.96)g.drawImage(fx,0,0);
 g.restore()
}
