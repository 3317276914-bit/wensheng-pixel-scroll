const rng=i=>{let r=sin(523.74*i+11)*36292;return r-Math.floor(r)};
function glow(x,y,r,o,color='#ffc456'){
 if(o<=0||r<=0)return;
 c.globalAlpha=clamp(o);let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fffce6');g.addColorStop(.28,color);g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
}
function dot(x,y,s,o,col='#fff7da'){
 c.globalAlpha=clamp(o);c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),s,s)
}
function spark(x,y,r,o){
 glow(x,y,r*3,o*.55);c.fillStyle='#fff8c9';c.globalAlpha=clamp(o);c.fillRect(x-r,y-1,2*r,2);c.fillRect(x-1,y-r,2,r*2)
}
function ring(x,y,r,o,col='#fff3b8',aspect=.18){
 c.lineWidth=1.65;c.globalAlpha=clamp(o);c.strokeStyle=col;c.beginPath();c.ellipse(x,y,r,r*aspect,0,0,2*PI);c.stroke()
}
function petal(x,y,a,s){
 c.save();c.translate(x,y);c.rotate(a);c.scale(s,.6*s);c.fillStyle='#ac233f';c.fillRect(-4,-3,9,6);c.fillStyle='#fa4053';c.fillRect(-3,-4,6,6);c.fillStyle='#ffac85';c.fillRect(-2,-4,3,2);c.restore()
}
function pulse(kind,x,y,data={},delay=0){
 events.push({kind,x,y,at:time+delay,...data});
 if(events.length>100)events.shift()
}
function inkLine(points,w,col,alpha=1){
 c.globalAlpha=clamp(alpha);c.beginPath();c.lineWidth=w;c.strokeStyle=col;
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
}
function plum(x,y,r,turn,opacity=1){
 if(r<.3)return;
 c.save();c.translate(x,y);c.rotate(turn);c.globalAlpha=opacity;
 for(let i=0;i<5;i++){
  c.rotate(PI*.4);c.fillStyle='#b82c36';c.beginPath();c.ellipse(0,-r*.54,r*.38,r*.49,0,0,PI*2);c.fill();
  let g=c.createLinearGradient(0,-r,0,0);g.addColorStop(0,'#ffd8ab');g.addColorStop(.15,'#fc7054');g.addColorStop(.53,'#e03736');g.addColorStop(1,'#831635');
  c.fillStyle=g;c.beginPath();c.ellipse(-r*.03,-r*.57,r*.341,r*.427,.14,0,PI*2);c.fill();
 }
 for(let i=0;i<10;i++){
  c.rotate(PI*.2);inkLine([[0,0],[0,-r*.31]],Math.max(.65,r*.033),'#ffc055',opacity);
  c.fillStyle='#fff8bb';c.fillRect(-r*.04,-r*.38,r*.08,r*.08)
 }
 c.restore()
}
// A red plum travels to its parent branch. The last part of the trajectory follows a curved stem.
const targets5=[[931,288],[690,198],[492,161],[309,201]];
const paths5=[
 [[931,288],[861,281],[756,267],[674,244],[561,274],[487,315],[412,292]],
 [[690,198],[629,224],[592,208],[555,246],[527,263],[488,309],[412,292]],
 [[492,161],[477,193],[435,202],[414,221],[409,247],[392,284],[412,292]],
 [[309,201],[343,202],[384,204],[414,221],[409,247],[392,284],[412,292]]
];
const ice=[707,603];
let bud=targets5[0],site5=0,tail5=[],duration5=1.05;
function resetPlum(){site5=0;bud=targets5[0];duration5=1.05;tail5=[]}
function holdPlum(d,x,y){
 d.px=clamp(x,242,1320);d.py=clamp(y,91,674);
 let nearest=0,best=Infinity;
 for(let i=0;i<4;i++){
  const [u,v]=targets5[i],dist=hypot(u-d.px,v-d.py);
  if(dist<best){best=dist;nearest=i}
 }
 if(d.py<428&&site5!==nearest){
  site5=nearest;bud=targets5[site5];note([1046,880,784,659][site5],0,.032,.8);
 }
 tail5.push([d.px,d.py,time]);if(tail5.length>35)tail5.shift();
}
function flight(u,source=ice){
 const [x,y]=source,s=smooth(u),lift=Math.min(1,hypot(bud[0]-x,bud[1]-y)/355);
 return [x+(bud[0]-x)*s-lift*(91*sin(PI*s)+47*sin(2*PI*s)),y+(bud[1]-y)*s-46*lift*sin(PI*s)]
}
function icePlum(x,y,r,turn,opacity=1){
 if(!plumArt)return plum(x,y,r,turn,opacity);
 c.save();c.translate(x,y);c.rotate(turn);c.globalAlpha=opacity;
 c.drawImage(plumArt,-r*1.15,-r*1.11,r*2.3,r*2.26);
 c.restore()
}
function drawPlumFlight(){
 const carried=drag?.key==='ice'&&drag.move>18&&drag.y>493&&!drag.fired;
 if(age<0&&!carried){
  const u=idleTime(),h=.54+.46*sin(u*2.75);
  glow(...ice,39+10*h,.32+.14*h,'#ffab68');
  c.save();c.translate(707,619);c.scale(1,-.36);icePlum(0,0,19,.16*sin(1.24*u),.36);c.restore();
  for(let j=0;j<2;j++){
   let v=(u*.55+j*.5)%1;
   ring(707,612,19+v*33,.38*sin(v*PI),'#ffe5a6',.174)
  }
  icePlum(707,602-2*h,21.6+.92*h,.16*sin(1.24*u));
  return
 }
 if(!carried&&(age<0||age>1.36||quiet))return;
 let p=carried?[drag.px,drag.py]:flight(age/duration5,launch);
 let u=carried?.25:clamp(age/duration5),shine=carried?1:1-smooth((age-.93)/.38);
 if(!carried){
  if(age<.88){
   const lift=smooth(age/.88);
   for(let i=0;i<3;i++)ring(707,608,19+lift*(110-20*i),.78*(1-lift),['#fff4a8','#ffd686','#ffd6bd'][i],.22)
  }
  c.save();c.lineCap='round';
  // 花后紧跟两股金丝，前端收在花萼，末端逐渐变细消隐。
  for(let k of [-1,1]){
   let last=null;
   for(let j=0;j<=27;j++){
    const a=u-.011*j;if(a<0)break;
    let [x,y]=flight(a,launch),q=j/27;
    const pt=[x+k*sin(q*PI)*13*cos(a*26),y+q*11+k*sin(q*PI)*8*sin(a*26)];
    if(last)inkLine([last,pt],(2.5-2.27*q),k<0?'#fff4b6':'#ff9567',shine*(1-q)*.94);
    last=pt
   }
  }
  c.restore();
  for(let i=1;i<=24;i++){
   const a=u-.01*i;if(a<=0)continue;let [x,y]=flight(a,launch);
   if(i%5===0)glow(x,y,8,.34*(1-i/24)*shine);
   dot(x+8*sin(62*a),y+3*cos(a*38),3,(1-i/24)*shine);
  }
 }else{
  targets5.forEach(([x,y],i)=>{
   const selected=i===site5;
   glow(x,y,selected?56:25,selected?.56:.19);
   spark(x,y,selected?10:4,selected?.96:.72)
  });
  for(let [x,y,at] of tail5){
   let dt=(time-at)*2.5;
   if(dt>=1)continue;
   glow(x+14*dt*sin(x),y+19*dt,10*(1-dt),.44*(1-dt),'#ffba89');
   dot(x,y+14*dt,2,1-dt)
  }
 }
 glow(...p,49,.49*shine);
 icePlum(...p,23+10*sin(u*PI),u*4.31+time*.46,shine);
 if(!carried&&u>=1){
  const k=clamp((age-duration5)/.77);
  for(let i=0;i<20;i++){
   let a=i*2.4,r=(27+58*rng(i))*k,px=p[0]+r*cos(a),py=p[1]+r*sin(a)+36*k*k;
   c.globalAlpha=(1-k)*.96;
   if(i%3)petal(px,py,a+3*k,1.19);else spark(px,py,4,1-k)
  }
 }
}
function iceArea(){
 c.beginPath();c.moveTo(350,586);c.lineTo(511,562);c.lineTo(590,497);c.lineTo(907,496);c.lineTo(1007,539);c.lineTo(1004,635);c.lineTo(799,704);c.lineTo(580,700);c.lineTo(462,637);c.closePath();c.clip()
}

function iceBranch(line,alpha){
 const p=line.path;
 if(p.length<2)return;
 c.save();c.lineCap='round';c.lineJoin='round';
 for(let j=1;j<p.length;j++){
  let [x,y]=p[j-1],[u,v]=p[j],m=1-j/p.length;
  const dx=u-x,dy=v-y,r=Math.min(5,hypot(dx,dy)*.18),sway=sin(j*2.1)*r;
  const twig=[[x,y],[x+.41*dx+sway,y+.41*dy+sway],[u,v]];
  inkLine(twig,1.4+3.1*m,'#422244',alpha*.83);
  inkLine(twig.map(([a,b])=>[a,b-1.4]),.8+1.15*m,'#ffd77e',alpha);
 }
 c.restore()
}
function drawFrost(lines){
 c.save();iceArea();
 for(const line of lines){
  let alpha=1-smooth((time-line.at-5)/2.2);
  if(!alpha)continue;
  iceBranch(line,alpha);
  line.buds.forEach(([x,y,at,i])=>{
   let u=smooth((time-at)/.39);
   const dx=i%2?11:-11,dy=-8-8*rng(i+6);
   const ty=y+dy*u,tx=x+dx*u;
   inkLine([[x,y],[tx,ty+5*u],[tx,ty]],2.3,'#692439',alpha);
   inkLine([[x,y],[tx,ty+5*u],[tx,ty]],1.15,'#ffdd85',alpha);
   c.save();c.translate(x,y);c.rotate(.7*i);
   c.fillStyle='#ffd478';c.beginPath();c.ellipse(0,5*u,2*u,6*u,-.42,0,2*PI);c.fill();c.restore();
   if(i%2===0)plum(x-8*u,y+9*u,5*u,-i,alpha);
   if(u<1)glow(x,y,20,(1-u)*alpha);
   plum(x+dx*u,y+dy*u,(9+6*rng(i))*u,i*.78,alpha)
  })
 }
 c.restore()
}
function winterBird(x,y,scale,sw,tilt,beat,rest=0){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(sw*scale,scale);
 const poly=(pts,fill)=>{c.beginPath();for(const [u,v] of pts)c.lineTo(u,v);c.closePath();c.fillStyle=fill;c.fill()};
 const oval=(l,t,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(l,t,w,h,0,0,2*PI);c.fill()};
 const wing=(back)=>{
  const tip=(back?1.4:.92)*beat;
  poly([[3,-1],[-3,-tip*15-3],[-23,-tip*24-2],[-18,-tip*16],[-23,-tip*16],[-14,-tip*7],[-10,0]],back?'#2a3755':'#1a2c4c');
  if(!back){
   poly([[0,-2],[-4,-tip*12-2],[-13,-tip*17],[-10,-tip*7]],'#508ab4');
   poly([[0,-1],[-8,-3-tip*7],[-11,-tip*7],[-7,0]],'#e2f6f5');
  }
 };
 if(!rest)wing(true);
 poly([[-2,0],[-35,6],[-32,9],[-20,8],[-33,13],[-20,11],[-3,4]],'#19314b');
 oval(-2,0,12,6,'#233953');oval(1,2,8,4,'#fff0d9');
 if(rest){poly([[5,-4],[-4,-6],[-17,2],[-4,1]],'#184f73');oval(-5,-2,5,2,'#92d1db')}
 else wing(false);
 oval(8,-4,6.7,6.7,'#18243a');poly([[13,-5],[20,-3],[13,-2]],'#d69646');oval(10,-5,1.2,1.2,'#fff4ce');
 if(rest){inkLine([[-2,4],[-1,9],[3,9]],1.2,'#332a36');inkLine([[4,4],[6,9],[9,9]],1.2,'#332a36')}
 c.restore()
}
function birdPosition(){
 const u=clamp((time-birdAt)/2.55);
 const v=birdOut?u:1-u;
 return [1209-447*v-85*sin(v*PI*2),492-295*v-150*sin(v*PI),u]
}
function flyingBird(){
 if(!birdOut&&time-birdAt>2.55)return;
 const [x,y,u]=birdPosition();
 if(u===1&&!birdOut)return;
 const rest=u===1;
 c.globalAlpha=1;
 winterBird(x,y,1.35-.22*sin(PI*u),rest||!birdOut?1:-1,rest?0:(-.28+.68*cos(PI*(birdOut?u:1-u)))*(birdOut?1:-1),sin(2*PI*5.2*time),rest)
}
function showFlock(d){
 for(let j=0;j<7;j++){
  let t=(d-.24*j)/4.25;if(t<=0||t>=1)continue;
  let x=1098-811*t+20*j,y=432-(189+13*j)*sin(2.11*t)-42*t+22*cos(j*3.55),s=.36+.64*sin(PI*t);
  c.save();c.translate(x,y);c.scale(-s,s);c.globalAlpha=clamp(Math.min(t,1-t)*9);
  const wing=sin(2*PI*t*(4+j*.15)+j);
  for(let side of [-1,1]){
   c.fillStyle=side===1?'#faf3df':'#a8b4d0';
   c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(7,-13*wing,-20*side,-26*wing-3);c.lineTo(-18*side,-18*wing);c.lineTo(-9,3);c.fill();
   inkLine([[-20*side,-25*wing-2],[-22*side,-22*wing],[-18*side,-17*wing]],2.5,'#41405c',c.globalAlpha);
  }
  inkLine([[-29,3],[-7,1]],1.3,'#353554',c.globalAlpha);
  inkLine([[-12,1],[5,0],[13,-3],[18,-3]],3.5,'#f9e8d8',c.globalAlpha);
  inkLine([[13,-3],[23,-4]],1.5,'#492f46',c.globalAlpha);
  c.restore()
 }
}
function snowFX(t,T){
 snowScape(T,t);
 drawFrost(traces);
 if(!quiet&&age>1&&age<3.78){
  let f=(age-1)/2.78;
  const way=[...paths5[site5],[365,335],[330,415],[288,452],[322,506]];
  for(let j=0;j<33;j++){
   let u=(f*1.2-j/135)*10;if(u<0||u>=10)continue;
   let i=Math.floor(u),[x,y]=way[i],[x1,y1]=way[i+1],v=u-i;
   let px=x+(x1-x)*v,py=y+(y1-y)*v;
   if(j===0)spark(px,py,9,1);
   else if(j%5===0)glow(px,py,16,.42*(1-j/33));
   dot(px,py,3,1-j/33)
  }
  for(let i=0;i<62;i++){
   let x=251+768*rng(i+71),y=109+212*rng(i+5),a=1-Math.abs(f-Math.abs(x-bud[0])/835)/.13;
   if(a>0)spark(x,y,4,a)
  }
 }
 if(!quiet)glow(845,371,161,.36*sin(smooth((t-.58)/.38)*PI));
 if(lit)glow(1374,286,66,.085+.02*cos(T*2));
 if(!gl&&!lit){c.globalAlpha=.67;c.fillStyle='#151f42';c.fillRect(1328,254,84,91)}
 for(let e of events){
  let {kind,x,y,at}=e;const d=time-at;if(kind==='puff')[x,y]=posed(J.neck,1016,554);if(d<0)continue;
  if(kind==='branch'||kind==='powder'){
   for(let i=0;i<54;i++){
    const u=(d-rng(i+3)*.43)*(.31+.18*rng(i+8));
    if(u<0||u>1)continue;
    const px=x+161*(rng(i)-.5)+u*105+41*sin(u*5+i),py=y+u*(681-y);
    c.globalAlpha=sin(PI*u);
    if(kind==='branch')petal(px,py,u*10+i,.72+rng(i+12)*.92);
    else dot(px,py,2+Math.round(5*rng(i)),sin(PI*u),'#fffaff')
   }
  }else if(kind==='puff'){
   for(let i=1;i<22;i++){
    const u=(d-i*.018)/1.25;
    if(u<0||u>1)continue;
    glow(x-112*u+8*cos(i),y-24*u-28*u*u+14*sin(i)*u,5+24*u,.15*sin(PI*u),'#e4f6ff')
   }
  }else if(kind==='flock')showFlock(d);
  else if(kind==='lantern'){
   for(let i=0;i<8;i++)glow(1374-i*2+8*cos(i),358+i*13,17,clamp(1-4*Math.abs(d-i*.1)))
  }else if(kind==='chime')glow(x,y,37,clamp(.51*exp(-3*d)*(1+cos(9*d))));
 }
 flyingBird();drawPlumFlight()
}
