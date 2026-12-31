const colors=['#ff7183','#ffdfa9','#5afacc'],tones=['宫','商','角','徵','羽'],tiles=[1025,1117,1210,1312,1418];
let stone=1,pathLight=true,well=0,echoAt=-10,wet=2,strokeX=820,strokeY=644,firstRun=0;
const ends=[489,612,729,837,1045];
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
const eaveY=x=>308-(x-1025)*.148;
function stormTick(dt){
 if(!rain)return;
 moveCap(dt);
 wet=Math.min(2,wet+dt);
 stone+=(Number(pathLight)-stone)*(1-exp(-dt*6));
 well=smooth((time-echoAt)/.24)*(1-smooth((time-echoAt-.27)/1.18));
}
function rainReset(){
 dyeAt=null;previousPigment.fill(0);pigment.fill(0);tintWater();
 stone=1;pathLight=true;wet=2;well=0;echoAt=haloAt=-20;beads.length=pools.length=0;
 Object.assign(cap,{angle:.03,omega:0,lean:-.075,turn:0,tilt:0,bounce:0,impulse:0,y:281})
}
function playRoof(i,remember=true){
 const x=tiles[i],y=eaveY(x),col=colors[dye<0?1:dye];
 pulse('drop',x,y,{floor:541+.13*(x-990),col,i});
 droplet(i);if(remember)keep(i,'roof');
}
function playRoad(i,remember=true,x=480+i*182,y=673){
 x=clamp(x,453,1209);y=clamp(y,626,694);
 wet=0;strokeX=x;strokeY=y;
 pulse('pool',x,y,{i});slateNote(i);if(remember)keep(i,'street')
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
 const i=x<1272?1:x<1350?2:0;
 startWash(i);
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
 const clr=dropsEave,drift=gust*176;
 for(let i=1;i<420+weather*355;i++){
  const u=(rng(i+79)+rainClock*(.54+.62*rng(i+81)))%1;
  const y=46+u*644,x=135+rng(i)*1420-u*drift;
  if(Math.abs(x-878)<141&&y>283&&y<610&&i%8)continue;
  const opacity=(.102+.27*rng(i+50)+weather*.178)*sin(PI*u)*smooth((y-46)/87);
  const h=5+15*rng(i+18)+t*5+weather*9;
  const warm=t>rng(i+9);
  const col=i%5===0?'#fffcea':rng(i+7)<.59?(warm?dropsWarm:dropsCool):(warm?'#ffdf97':'#bbeaff');
  if(gust>.04)inkLine([[x,y],[x-h*gust*.28,y+h]],i%2+1,col,opacity);
  else {c.globalAlpha=clamp(opacity);c.fillStyle=col;c.fillRect(x,y,1+(i%7===1),h)}
 }
 for(let i=0;i<18+weather*15;i++){
  const u=(rng(i+4)+T*(.56+.62*rng(i)))%1,y=492+205*rng(i+10),x=650+(y-482)*.6+(rng(i+15)-.5)*(y-358)*2.52;
  if(x>846&&x<1011&&y<625||x<480||x>1180)continue;
  ring(x,y,2+u*33,.61*(1-u),t>.7?'#ffe0aa':'#caffff')
 }
 for(let i=0;i<31;i++){
  const x=1004+i*14,y=eaveY(x),u=(T*(.74+.57*rng(i+3))+rng(i+386))%1;
  const k=u*u;dot(x-22*gust*k,y+209*k,i%3?2:3,.84*sin(PI*u),clr||'#deffff')
 }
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
 if(t>.46){
  for(let j=0;j<91;j++){
   const a=rng(j+80)*PI*2,d=(t-.46-rng(j)*.071)*3;
   if(d<=0||d>1)continue;
   const x=617+877*d*cos(a),y=404+343*d*sin(a);
   if(x>720&&x<1016&&y>211&&y<615)continue;
   if(j%4===0)spark(x,y,5,sin(d*PI));else dot(x,y,3,sin(d*PI));
  }
 }
}
function rainFX(t,T){
 if(dyeAt!==null){updateWash();tintWater()}
 paintRain(t,T);wave(t,T);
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
  if(!lit){c.globalAlpha=.52;c.fillStyle='#122445';c.fillRect(1076,197,230,56)}
  if(!pathLight){c.globalAlpha=.87;c.fillStyle='#151f42';c.fillRect(341,493,57,36)}
 }
 if(hover==='roof'||drag?.key==='roof'){
  c.font='600 20px "Songti SC",serif';c.textAlign='center';
  tiles.forEach((x,i)=>{if(hints||drag&&active===i)return;c.save();c.globalAlpha=.88;c.fillStyle='#ffefc9';c.shadowColor='#1e0f0c';c.shadowBlur=8;
   c.fillText(tones[i],x,eaveY(x)-17);c.restore()})
 }
 if(pathLight)glow(367,511,63,.13+.049*sin(4.1*T));
 glow(614,422,85,t*.31+well*.45);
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
 drawCanopy(t);
 c=background;flyWater()
}
