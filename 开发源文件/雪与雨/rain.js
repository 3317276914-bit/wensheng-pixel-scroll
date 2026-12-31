const colors=['#ff7183','#ffdfa9','#5afacc'],tones=['宫','商','角','徵','羽'],tiles=[1025,1117,1210,1312,1418];
let stone=1,pathLight=true,well=0,echoAt=-10,wet=2,strokeX=820,strokeY=644;
const rainNotes=new Float64Array(5);
let loomAt=-10, boltAt=-10, boltIndex=0;
const reflectedInk=new Float32Array(3);
let dropsCool, dropsWarm, dropsEave, reflectedStrength=0;
function tintWater(){
 // Only the outer pleats are reflected. Average them to soften the change in the rain.
 let rose=0,ivory=0,jade=0;
 for(let i=160*4;i<256*4;i+=4){
  rose+=pigment[i];ivory+=pigment[i+1];jade+=pigment[i+2]
 }
 rose/=96;ivory/=96;jade/=96;
 reflectedInk[0]=rose+.95*ivory+.04*jade;
 reflectedInk[1]=.13*rose+.91*ivory+.93*jade;
 reflectedInk[2]=.32*rose+.73*ivory+.79*jade;
 reflectedStrength=clamp(rose+ivory+jade);
 const plain=1-reflectedStrength;
 const tint=(r,g,b)=>'rgb('+Math.round(plain*r+255*rose+255*ivory+90*jade)+','+
  Math.round(plain*g+113*rose+223*ivory+250*jade)+','+
  Math.round(plain*b+131*rose+169*ivory+204*jade)+')';
 dropsCool=tint(187,234,255);dropsWarm=tint(255,223,151);dropsEave=tint(222,255,255)
}
const eaveY=x=>291-(x-977)*.177;
function stormTick(dt){
 if(!rain)return;
 moveCap(dt);
 wet=Math.min(2,wet+dt);
 stone+=(Number(pathLight)-stone)*(1-exp(-dt*6));
 well=smooth((time-echoAt)/.24)*(1-smooth((time-echoAt-.27)/1.18));
}
function rainReset(){
 rainNotes.fill(-10);loomAt=boltAt=-10;rainClock=0;
 dyeAt=null;previousPigment.fill(0);pigment.fill(0);tintWater();
 stone=1;pathLight=true;wet=2;well=0;echoAt=haloAt=-20;beads.length=pools.length=0;
 Object.assign(cap,{angle:.03,omega:0,lean:-.075,turn:0,tilt:0,bounce:0,impulse:0,y:281})
}
function playRoof(i,remember=true){
 const x=tiles[i],y=eaveY(x),col=colors[dye<0?1:dye];
 pulse('drop',x,y,{floor:541+.13*(x-990),col,i});
 rainNotes[i]=time;droplet(i);if(remember)keep(i,'roof');
}
function playRoad(i,remember=true,x=480+i*182,y=673){
 x=clamp(x,453,1209);y=clamp(y,626,694);
 wet=0;strokeX=x;strokeY=y;
 rainNotes[i]=time;pulse('pool',x,y,{i});slateNote(i);if(remember)keep(i,'street')
}
function replay(){
 let delta=.21;queue=[];echoAt=time;
 const phrase=historyNotes.length?historyNotes:[0,2,3,4,2,1,0].map(i=>({i,delay:.3,instrument:'roof'}));
 phrase.forEach(({i,delay,instrument},j)=>{
  if(j)delta+=delay;
  queue.push({i,at:time+delta,instrument})
 });
 announce(historyNotes.length?'雨巷回声　·　'+phrase.map(q=>tones[q.i]).join(' '):'听一段檐雨，再沿屋檐划出自己的旋律',delta+.53)
}
function chooseDye(x){
 const i=x<1292?1:x<1358?2:0;
 boltAt=time;boltIndex=i;startWash(i);
 note([440,554.37,659.25][dye]||330);rustle(1900,.75,.032);
 announce(['玫红洇开，水映胭脂','素白洇开，雨丝如银','墨翠洇开，碧影入水'][dye]||'朱伞如初')
}
function chrys(x,y,r,u,aspect=1){
 const a=clamp((1-u)*4);if(a<=0||u<0)return;
 c.save();c.translate(x,y);c.scale(1,aspect);
 glow(0,0,r*1.14,.26*a,'#ffd484');
 for(let j=0;j<3;j++) {
  let n=16-3*j,s=smooth((u-.05*j)/.26)*r*(1-.245*j);
  if(s<.01)continue;
  for(let i=0;i<n;i++){
   c.rotate(2*PI/n);
   let len=s*(.87+.13*cos(i*30+j));
   c.beginPath();c.moveTo(0,0);
   c.bezierCurveTo(-.17*s,-len*.27,-.17*s,-len,.03*s,-len);
   c.quadraticCurveTo(.195*s,-len*.83,0,0);
   c.fillStyle=['#f4cc83','#fff0be','#fff9d7'][j];c.globalAlpha=a*(.57+.18*j);c.fill();
   inkLine([[0,0],[-.039*s,-len*.51],[.016*s,-len*.89]],.9,'#a45a26',a*.67)
  }
 }
 glow(0,0,8,a);c.restore()
}
function paintRain(t,T){
 const clr=dropsEave;
 sheets(c,T,1,t);
 rainPavement(T,t);eaveFalls(T,t);canopyRunoff(T,t);
 for(let i=0;i<5;i++){
  const x=tiles[i],y=eaveY(x),u=.5+.45*cos(i+T*3);
  const hot=hover==='roof'||drag?.key==='roof';
  const a=hot?.93:.47;
  glow(x,y,hot?19:8,a);
  inkLine([[x,y-4],[x,y+u*17]],2.1,clr||'#d9f5fb',a);
  c.globalAlpha=a;c.fillStyle=clr||'#dbffff';c.beginPath();c.ellipse(x,y+u*17,hot?5:2,hot?8:4,0,0,2*PI);c.fill()
 }
}
function wave(t,T){
 if(quiet||t<.15||t>.87)return;
 for(let j=0;j<160;j++){
  const offset=j/159,k=(t-.178-rng(21+j)*.022-Math.abs(offset-.52)*.068)/.314;
  if(k<0||k>1.0)continue;
  let y=709-k*258,x=608+(1-k)*(230+(offset-.5)*791)+k*(offset-.5)*172;
  if(x>850&&x<986&&y<616)continue;
  const col=colors[dye]||['#ff9395','#ffdfa2','#a6ffe1','#ffe2ad','#ff8181'][Math.floor(offset*4.99)];
  inkLine([[x,y],[x+(x-608)*.115,y+30]],1.25,col,.62*sin(PI*k));
  dot(x,y,2,1);if(j%8===0)spark(x,y,5,sin(PI*k))
 }
 // 从面前的锦面回到桥边，光只走过实际织物、石阶和檐口。
 if(t>.39&&t<.86){
  const f=smooth((t-.39)/.47),x=1468-491*f,y=eaveY(x);
  for(let j=0;j<6;j++){
   const u=x+j*10;
   inkLine([[u,eaveY(u)],[u+10,eaveY(u+10)]],2.15,'#ffda86',.86*(1-j/6)*sin(PI*f));
  }
  glow(x,y,39,.59*sin(PI*f));
 }
}
function threadShine(T){
 if(quiet)return;
 const u=(time-boltAt)/1.04;
 if(u>=0&&u<1){
  // 颜色沿选中的锦缎一寸寸向下洇，再映入灯下积水。
  const [l,r,y0,y1]=[[1361,1422,270,451],[1236,1289,285,494],[1297,1353,278,478]][boltIndex];
  const light=colors[boltIndex],p=smooth(u);
  c.save();c.beginPath();c.rect(l,y0,r-l,y1-y0);c.clip();
  c.globalCompositeOperation='screen';
  for(let j=0;j<18;j++){
   const x=l+(r-l)*j/18,y=y0+(y1-y0)*p+8*sin(j*.56+T*2.3);
   inkLine([[x,y-23],[x,y]],2.6,light,.18*sin(PI*u));
   inkLine([[x,y],[x,y+5]],2.7,'#fff5c4',.64*sin(PI*u))
  }
  c.restore();
  if(u>.29)glow(1144,646,77,.23*sin(PI*(u-.29)/.71),light)
 }
 if(!lit)return;
 // 织机明灭时梭子穿过经线；平时每隔一阵走一趟。
 const f=(T-loomAt+5.38)%6.5;
 const cycle=time-loomAt<1.2?time-loomAt:f;
 if(cycle<0||cycle>=1.17)return;
 const x=1074+51*(.5-.5*cos(2*PI*smooth(cycle/1.17))),y=385+1.9*sin(cycle*5.4);
 glow(x,y,11,.48);
 inkLine([[1070,y],[1129,y]],1,'#ffd69e',.69);
 inkLine([[x-5,y],[x,y-1],[x+5,y]],2.5,'#fcd67b',.98)
}
function rainFX(t,T){
 if(dyeAt!==null){updateWash();tintWater()}
 paintRain(t,T);wave(t,T);threadShine(T);
 if(!gl){
  if(reflectedStrength>0){
   c.save();c.translate(874,663);c.scale(1,.19);
   const sheen=c.createRadialGradient(0,0,42,0,0,224);
   sheen.addColorStop(0,dropsCool);sheen.addColorStop(1,'transparent');
   c.fillStyle=sheen;
   for(let y=-217;y<219;y+=13){
    c.globalAlpha=(.094+.038*sin(.09*y+T*2))*reflectedStrength;
    c.fillRect(-224,y,448,11)
   }
   c.restore()
  }
  if(!lit){c.globalAlpha=.6;c.fillStyle='#081b32';c.fillRect(1011,305,215,149)}
  if(!pathLight){c.globalAlpha=.87;c.fillStyle='#151f42';c.fillRect(341,493,57,36)}
 }
 if(hover==='roof'||drag?.key==='roof'){
  c.font='600 20px "Songti SC",serif';c.textAlign='center';
  tiles.forEach((x,i)=>{if(hints||drag&&active===i)return;c.save();c.globalAlpha=.88;c.fillStyle='#ffefc9';c.shadowColor='#1e0f0c';c.shadowBlur=8;
   c.fillText(tones[i],x,eaveY(x)-17);c.restore()})
 }
 if(pathLight)glow(367,511,63,.13+.049*sin(4.1*T));
 if(lit)glow(1045,329,55,.17+.087*cos(3.3*T));
 glow(607,310,85,t*.14+well*.49);
 if(gust>.05){
  for(let i=0;i<23;i++){
   let u=(rng(i)+T*(.35+rng(i)*.39))%1;
   c.save();c.translate(479-260*u+101*cos(i),234+323*u+62*sin(i));c.rotate(1.1+sin(7*u+i));c.scale(.62,1);
   c.fillStyle=i%3?'#8bc788':'#ffda68';c.globalAlpha=gust*sin(PI*u);c.beginPath();c.ellipse(0,0,3,11,0,0,PI*2);c.fill();c.restore()
  }
 }
 for(let e of events){
  const {kind,x,y,at}=e,d=time-at;if(d<0)continue;
  if(kind==='pool'&&d<1.34){
   let u=d/1.34;
   for(let j=0;j<3;j++)ring(x,y,(1-j*.21)*(5+102*u),.88*(1-u),j===1?'#f5fdff':colors[e.i%3],.205);
   glow(x,y,47,.65*exp(-6*d));for(let j=0;j<10;j++){
    let a=2*PI*j/10,py=y+sin(a)*8*d-160*d+452*d*d;
    if(py<y)dot(x+113*d*cos(a),py,2,1,'#f2ffff')
   }
   const rise=62*smooth(d*2);
   glow(x,y-rise,19,.44*sin(u*PI));
   c.globalAlpha=clamp(1-u);c.font='600 25px "Songti SC",serif';c.fillStyle='#fff1c9';c.textAlign='center';c.fillText(tones[e.i],x,y-rise);
  }else if(kind==='chrys'){
   chrys(x,y,e.size,d/3.6);
   chrys(759+(x-1361)*2.25,657+sin(14*x)*9,e.size*1.31,(d-.32)/3.8,.41)
  }else if(kind==='drop'&&d<1.6){
   const u=clamp(d/.55);
   if(u<1){
    let py=y+(e.floor-y)*u*u;
    inkLine([[x,y],[x,py]],2,e.col,.91-u*.88);glow(x,py,15,.72,e.col);dot(x-2,py,5,1)
   }else{let v=clamp((d-.55)/1.05);ring(x,e.floor,v*77,.9*(1-v),e.col,.28)}
   glow(x,y,54,.72*exp(-d*3),e.col);
   c.globalAlpha=clamp(1-d);c.font='bold 27px "Songti SC",serif';c.fillStyle='#fff5ce';c.textAlign='center';c.fillText(tones[e.i],x,y-15-30*u)
  }else if(kind==='lume'&&d<1.5){
   for(let i=0;i<5;i++)glow(487+39*i,544+28*i,35,clamp(1-3*Math.abs(d-i*.11)))
  }
 }
 const background=c;
 c=umbrella;c.clearRect(0,0,W,H);
 drawCanopy(t);capRain(T,t);
 c=background;flyWater()
}

// 街面积水。每个落点先有一滴短促的溅水，再有两道贴着街面散开的椭圆波。
function rainPavement(T,t){
 const amount=64+Math.floor(34*weather);
 for(let i=0;i<amount;i++){
  const u=(rng(i+136)+(1.03+.92*rng(i+64))*rainClock)%1;
  const y=481+220*rng(i+823),k=clamp((y-474)/203);
  const x=537-k*124+(434+352*k)*rng(i+374);
  if(x>858&&x<1005&&y<627||x>1008&&y<575||x<514&&y<535)continue;
  const radius=(3+u*(14+19*k))*(.56+.71*rng(i+12));
  const col=t>.36&&i%4===0?dropsWarm:dropsCool;
  ring(x,y,radius,(1-u)*(.47+.22*k),col,.166+.083*k);
  if(u>.2&&i%2===0)ring(x,y,radius*.61,.35*(1-u),'#f4ffff',.184);
  if(u<.24){
   const v=u/.24,s=sin(PI*v);
   dot(x-1,y-1,2+2*k,s*.9,'#ffffff');
   for(let d of [-1,1])inkLine([[x+d*v*6,y-2-s*(4+7*k)],[x+d*(v*6+1),y-s*(4+6*k)]],1.35,(i%2?col:'#ffefca'),1-v)
  }
 }
 if(quiet)return;
 // 伞下的人在街面留出干处，水滴落在裙摆两边，而非穿过人影。
 for(let i=0;i<11;i++){
  const x=520+57*i,u=(T*.78+rng(i+112))%1;
  const y=654+31*rng(i+54)+3*u;
  inkLine([[x-8*u,y],[x+12*u,y]],1.6,'#fffbeb',sin(PI*u)*.58);
 }
}
function eaveFalls(T,t){
 const color=t>.45?dropsWarm:dropsEave,wind=rainSlope(T);
 for(let i=0;i<32;i++){
  const x=989+14.05*i,y=eaveY(x)-3+2*sin(.53*i);
  const u=(rainClock*(.8+.73*rng(i+422))+rng(i+386))%1;
  const flow=i%6===0||i===3||i===22;
  const floor=515+(x-984)*.129;
  if(flow){
   // 瓦沟出水分成一段亮水线和数枚加速的水珠。
   const length=38+16*sin(T*4.33+i)+22*weather;
   inkLine([[x-1,y-7],[x,y+4],[x+wind*length*.22,y+length]],1.67,color,.51);
   inkLine([[x+2,y+5],[x+2+wind*length*.25,y+length*.78]],.92,'#c3eefa',.76);
   for(let j=0;j<4;j++){
    const f=(u+j*.25)%1,v=f*f*(floor-y);
    if(v<length-6)continue;
    const dx=wind*v*.38;
    inkLine([[x+dx,y+v-9-10*f],[x+dx-1,y+v]],1.7,color,.64*(1-smooth((f-.92)*12)))
   }
  }
  const speed=u*u,dy=(floor-y)*speed;
  const px=x+wind*dy*.45;
  if(u<.86)inkLine([[px,y+dy],[px+.5,y+dy+3+11*u]],1.47,color,.82*(1-u*.52));
  if(u>.85){
   const v=(u-.85)/.15;
   ring(x+wind*(floor-y)*.42,floor,3+v*18,.66*(1-v),color,.28)
  }
 }
}
function capRain(T,t){
 const shade=t>.48?dropsWarm:dropsEave;
 c.save();c.lineCap='round';
 // 半径和高度沿用纸伞的抛物面方程。水沿旋转中的同一根伞骨走到伞缘。
 for(let i=0;i<29;i++){
  const a=cap.angle+(i*13%36)*PI/18;
  const front=sin(a),f=(rainClock*(1+rng(i+64)*.87)+rng(i+321))%1;
  if(front<-.47)continue;
  function point(r){
   return capPos(cos(a)*cap.r*r,cap.r*(front*r*(.387+cap.tilt)-.277*(1-r*r)))
  }
  const start=.25+.52*rng(i+1);
  const p=point(start+(1-start)*f*f),q=point(start+(1-start)*Math.pow(Math.max(0,f-.12),2));
  if(f<.22){
   const v=f/.22;
   c.save();c.translate(...p);c.rotate(.28*cos(a));
   ring(0,0,1+v*9,.86*(1-v),shade,.32);
   for(let j of [-1,1])dot(j*6*v,-8*sin(v*PI),1.8,.87*(1-v));
   c.restore()
  }else{
   inkLine([q,p],1.09,shade,.54);
   dot(p[0]-1,p[1]-1,1.7+f,.97,'#f5ffff')
  }
 }
 c.restore()
}
function canopyRunoff(T,t){
 const shade=t>.45?dropsWarm:dropsEave;
 for(let i=0;i<23;i++){
  const k=(rainClock*(.91+.65*rng(i+124))+rng(i+41))%1;
  // 离开伞骨后水珠保持切向速度，同时受横风和重力影响。
  const a=(.045+.915*(i/22))*PI;
  const [x,y]=rim(a),v=k*k;
  const dx=clamp(-cap.omega*9*sin(a),-36,36)*k+rainSlope(T)*v*65+13*k*cos(a);
  const dy=303*v;
  if(x+dx>860&&x+dx<987&&dy>23)continue;
  if(k>.067&&k<.94){
   inkLine([[x+dx,y+dy],[x+dx-.66,y+dy+4+10*k]],i%4?1.58:2.4,shade,.83*(1-smooth((k-.68)*3.6)));
   if(i%3===0)dot(x+dx-1,y+dy+6+8*k,2,.78*(1-k),'#fbffff')
  }
 }
}
