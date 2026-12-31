// Project a ribbed paper surface into the actor layer. The point where the hand grips the shaft stays fixed.
const cap={x:877,y:281,r:160,angle:.03,omega:0,lean:-.073,turn:0,tilt:0,bounce:0,impulse:0,free:false};
const canopy=document.createElement('canvas');canopy.width=328;canopy.height=180;
const paint=canopy.getContext('2d'),frame=paint.createImageData(328,180);
const beads=[],pools=[];
let fabricMap,floralMap,afterTone=0,haloAt=-20,canopyKey="";
// A dye front follows the paper, even if the visitor turns the parasol mid-wash.
const absorption=new Uint8Array(768*768);
const pigment=new Float32Array(256*4),previousPigment=pigment.slice();
let dyeAt=null;
function startWash(i){
 previousPigment.set(pigment);
 dyeAt=time;
 dye=dye===i?-1:i
}
function updateWash(){
 if(dyeAt===null)return;
 const elapsed=quiet?2:time-dyeAt;
 for(let band=0;band<256;band++){
  const j=band*4,k=smooth((elapsed-.64*band/255)/.29);
  for(let i=0;i<3;i++){
   pigment[j+i]=previousPigment[j+i]*(1-k)+(i===dye?k:0)
  }
  // Soft wet paper highlight, confined to the transition between the pigments.
  pigment[j+3]=previousPigment[j+3]*(1-k)+k*(1-k)*.54;
 }
 if(elapsed>=.94)dyeAt=null
}
function makePaper(){
 let disk=document.createElement('canvas');disk.width=disk.height=768;
 let g=disk.getContext('2d',{willReadFrequently:true});g.translate(384,384);
 const ribs=36,tau=2*PI,w=tau/ribs;
 const ring=(r,line,col)=>{g.strokeStyle=col;g.lineWidth=line;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()};
 const ray=(a,b,weight,col)=>{g.lineWidth=weight;g.strokeStyle=col;g.beginPath();g.moveTo(a,0);g.lineTo(b,0);g.stroke()};
 g.fillStyle='#ec2516';g.fillRect(-384,-384,768,768);
 for(let i=0;i<ribs;i++){
  let z=g.createLinearGradient(0,0,0,67);
  const v=i%3;
  z.addColorStop(0,'#941326');z.addColorStop(.13,'#df231c');z.addColorStop(.6,['#f7381d','#f93d1e','#e93317'][v]);z.addColorStop(.9,'#e62211');z.addColorStop(1,'#bc1324');
  g.beginPath();g.moveTo(0,0);g.arc(0,0,384,0,w);g.closePath();g.fillStyle=z;g.fill();
  g.rotate(w);
 }
 for(const [r,d,col] of [[365,20,'#b51724'],[374,5,'#fbcd77'],[357,3,'#fcab4f'],[350,2,'#f68035'],[86,13,'#aa1421'],[79,3,'#ffc564'],[93,3,'#ffbb61'],[48,17,'#8c2322'],[60,3,'#f9be62'],[39,6,'#ffd991']])ring(r,d,col);
 for(let i=0;i<ribs;i++){
  ray(0,381,5,'#7e1621');g.rotate(.008);ray(27,382,2.9,'#ffbd69');
  g.rotate(w/2-.008);ray(60,376,1.4,'#ff8f4677');
  g.fillStyle='#fdd178';g.beginPath();g.ellipse(366,0,4,10,0,0,tau);g.fill();
  g.rotate(w/2)
 }
 let pix=g.getImageData(0,0,768,768);fabricMap=pix.data;
 for(let i=0;i<pix.data.length;i+=4){
  const pixel=i>>2,x=pixel%768-383.5,y=(pixel/768|0)-383.5;
  const a=Math.atan2(y,x),radius=Math.sqrt(x*x+y*y)/381;
  let r=(rng(i+32)-.5)*25;
  const alongFold=1-.052*cos(ribs*a)-.024*sin(7*a+radius*3)-.016*cos(4*a);
  absorption[pixel]=Math.round(255*clamp(radius*alongFold*.94+r*.0008));
  for(let j=0;j<3;j++)pix.data[i+j]+=r
 }
 g.clearRect(-384,-384,768,768);
 function blossom(x,y,r,n){
  g.save();g.translate(x,y);g.rotate(n);
  for(let h=0;h<3;h++){
   let num=20-h*4;
   for(let i=0;i<num;i++){
    let len=r*(1-h*.245)*(.76+rng(n+i+h)*.24),width=len*.13;
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-width,-len*.67,-2*width,-len*1.1,width*.4,-len);
    g.bezierCurveTo(1.8*width,-len*.98,0,-len*.62,0,0);
    g.fillStyle=['#ffcf88','#ffe4a0','#fff0cb'][h];g.fill();
    g.strokeStyle='#af5129';g.lineWidth=.9;g.stroke();g.rotate(tau/num)
   }
  }
  g.fillStyle='#ffe497';g.beginPath();g.arc(0,0,r*.18,0,tau);g.fill();g.restore()
 }
 for(let i=0;i<3;i++){
  g.save();g.rotate(i*tau/3+.77);
  g.strokeStyle='#ffce74';g.lineWidth=3.3;
  g.beginPath();g.moveTo(-174,-243);g.bezierCurveTo(-88,-87,-49,-328,167,-243);g.stroke();
  for(let k=0;k<11;k++){
   g.save();g.translate(-123+k*24,-221-32*sin((k-4)*.42));g.rotate(.35*sin(k)+.54);
   g.fillStyle='#ffde8d';g.beginPath();g.ellipse(0,0,7,19,.8*(k%2?1:-1),0,tau);g.fill();g.restore()
  }
  blossom(-109,-183,59,5);blossom(14,-244,91,8);blossom(121,-185,43,17);g.restore()
 }
 floralMap=g.getImageData(0,0,768,768).data;
}
function capPos(dx,dy){
 let a=cap.lean;
 return [877+dx*cos(a)-(dy+cap.y-362)*sin(a),362+dx*sin(a)+(dy+cap.y-362)*cos(a)]
}
function rim(a,r=1){
 return capPos(cap.r*r*cos(a),cap.r*r*(.387+cap.tilt)*sin(a))
}
function drawCanopy(t){
 if(!fabricMap)makePaper();
 const angle=cap.angle,R=cap.r,rad=.387+cap.tilt,height=.277,ca=cos(angle),sa=sin(angle);
 const px=frame.data;
 const petalMix=smooth((t-.045)/.24),tinted=dye>=0||dyeAt!==null;
 // 静止伞面不必每帧重新计算 59,040 条相机射线；旋转/染色时保持实时更新。
 const key=[Math.round(angle*150),Math.round(rad*1000),Math.round(petalMix*120),dye,+lit].join('/');
 if(dyeAt!==null||key!==canopyKey){
  canopyKey=dyeAt===null?key:"";px.fill(0);
  // For each camera ray find the visible intersection with the curved hood.
  for(let j=0;j<180;j++){
   const y=(j-96)/R;
   for(let i=3;i<325;i++){
    const x=(i-164)/R;
    let q=rad*rad+4*height*(y+height*(1-x*x));
    if(q<0)continue;
    const z=(Math.sqrt(q)-rad)/(2*height),rr=x*x+z*z;
    if(rr>1)continue;
    const u=x*ca+z*sa,v=z*ca-x*sa,f=((383.5+u*381|0)+(383.5+v*381|0)*768)*4;
    const id=(i+328*j)*4;
    const lampLight=lit?.19:.09;
    let shade=.897+x*lampLight-.14*z-.14*rr+.155*Math.cos(rr*2.3-1.93);
    const gloss=.9*Math.max(0,1-q*6)+.32*Math.max(0,1-10*((x-.57)*(x-.57)+(z+.32)*(z+.32)));
    let bloom=floralMap[f+3]/255*petalMix;
    let r=fabricMap[f],g=fabricMap[f+1],b=fabricMap[f+2];
    if(tinted&&r>g*2.05){
     const j=4*absorption[f>>2],rose=pigment[j],ivory=pigment[j+1],jade=pigment[j+2],wetEdge=pigment[j+3];
     g+=-.28*g*rose+(.72*r-.59*g)*ivory+(.58*r-.67*g)*jade+wetEdge*198;
     b+=.24*r*rose+(.49*r-.43*b)*ivory+(.5*r-.56*b)*jade+wetEdge*143;
     r=r*(1+.025*ivory-.925*jade)+wetEdge*235
    }
    px[id]=(r+(floralMap[f]-r)*bloom)*shade+gloss*242;
    px[id+1]=(g+(floralMap[f+1]-g)*bloom)*shade+gloss*209;
    px[id+2]=(b+(floralMap[f+2]-b)*bloom)*shade+gloss*183;
    px[id+3]=255;
   }
  }
  paint.putImageData(frame,0,0);
 }
 c.save();c.globalAlpha=1;c.translate(877,362);c.rotate(cap.lean);c.translate(0,cap.y-362);
 inkLine([[0,-48],[0,83-cap.bounce]],5,'#75381c');inkLine([[-1,-48],[-1,83-cap.bounce]],2,'#ffcf76');
 c.fillStyle='#702024';c.beginPath();c.ellipse(0,2,R,rad*R,0,0,2*PI);c.fill();
 c.drawImage(canopy,-164,-96);
 for(let i=0;i<36;i++){
  let a=angle+i*PI/18,x=cos(a)*R,y=sin(a)*rad*R;
  if(sin(a)>-.54){
   c.fillStyle='#813b26';c.fillRect(x-2,y-1,5,5);
   c.fillStyle='#fff1bb';c.fillRect(x-2,y-2,4,3)
  }
 }
 c.translate(0,-height*R);c.fillStyle='#95291e';c.fillRect(-4,-17,8,15);
 for(let [y,r,h,col] of [[0,14,6,'#7f2619'],[-3,13,4,'#ffcc65'],[-7,7,4,'#9d5026'],[-11,6,4,'#ffd581'],[-16,5,5,'#8f4825'],[-20,4,4,'#ffe6a3']]){
  c.fillStyle=col;c.beginPath();c.ellipse(0,y,r,h,0,0,2*PI);c.fill()
 }
 c.restore();
 for(let i=0;i<20;i++){
  let a=angle+i*PI/10, k=(idleTime()*(.55+rng(i))+.12*i)%1;
  if(sin(a)<-.2)continue;
  let [x,y]=rim(a);dot(x-1,y+2,2+k*2,.93,'#fff9df');
  if(k>.91)spark(x,y+4,3,.61)
 }
}
function shakeParasol(dx,dy){
 let dragAngle=dx*.018;
 const now=performance.now(),delta=Math.max(.008,(now-drag.stamp)*.001);
 const speed=(dragAngle-(drag.turn||0))/delta;
 cap.omega=.67*cap.omega+.33*clamp(speed,-19,19);cap.angle+=dragAngle-(drag.turn||0);
 drag.turn=dragAngle;drag.stamp=now;
 cap.turn=clamp(dx/740,-.146,.146);cap.tilt=clamp(dy*.00069,-.084,.067);
 if(Math.abs(dx)>3)spin=dx>0?1:-1;
 if(Math.abs(speed)>1.7&&now-(drag.shed||0)>54){sling(6,spin,clamp(Math.abs(speed)*.08,.22,.78));drag.shed=now}
}
function sling(count,dir,power){
 if(quiet)return;
 for(let i=0;i<count;i++){
  const j=i+beads.length*3+13,a=cap.angle+rng(j)*PI*2;
  let [x,y]=rim(a);
  const v=(196+224*rng(j+9))*power*dir,floor=622+77*rng(j+33);
  let vx=-sin(a)*v+cos(a)*(130+50*power),vy=(cos(a)*v*.43-107-117*rng(j+2))*power;
  beads.push({x,y,vx,vy,at:time+rng(j+3)*.126,floor,size:1+2.4*rng(j+21),i:j})
 }
 if(beads.length>290)beads.splice(0,beads.length-290)
}
function cast(){
 let rate=clamp(Math.abs(cap.omega)*.74+4.8,6.2,16.2);
 cap.omega=spin*rate;cap.impulse=-65;cap.turn=spin*.11;haloAt=time;
 sling(109,spin,.65+rate/34);
 rustle(3650,.8,.117,0,spin*.24)
}
function moveCap(dt){
 if(!rain)return;
 if(drag?.key!=='parasol'){
  cap.angle+=dt*cap.omega;cap.omega*=exp(-2.34*dt);cap.turn*=exp(-3.3*dt);cap.tilt*=exp(-4.2*dt)
 }
 const spring=(1-exp(-13*dt));
 cap.lean+=(-.075+cap.turn+.048*gust+(quiet?0:.023*sin(time*1.62)+.016*breeze)-cap.lean)*spring;
 cap.impulse+=(-125*cap.bounce-9*cap.impulse)*Math.min(dt,.045);
 cap.bounce+=cap.impulse*Math.min(dt,.045);
 cap.y=281+cap.bounce+(quiet?0:1.46*sin(1.56*time));
}
function flyWater(){
 for(let i=beads.length-1;i>=0;i--){
  let d=beads[i],u=time-d.at;if(u<0)continue;
  const x=d.x+d.vx*u,y=d.y+d.vy*u+630*u*u;
  if(y>d.floor||x<192||x>1490){
   if(x>485&&x<1232&&d.i%4===0)pools.push({x,y:d.floor,at:time,i:d.i});
   beads.splice(i,1);continue
  }
  let size=d.size+clamp(u*2)*.52;
  const bright=d.i%4===1;
  if(u<.16&&sin(d.i)<-.45)continue;
  if(x>850&&x<984&&y>349&&y<618&&d.i%3)continue;
  const col=bright?'#ffe6a5':'#bdf4ff';
  inkLine([[x-d.vx*.018,y-(d.vy+1260*u)*.017],[x,y]],size*.55,col,.82);
  dot(x,y,size,.94,'#fffae8');if(bright)glow(x,y,6,.46)
 }
 for(let j=pools.length-1;j>=0;j--){
  const e=pools[j],d=time-e.at;
  if(d>1){pools.splice(j,1);continue}
  ring(e.x,e.y,2+53*d,(1-d)*.81,'#ffebc0',.21);
  if(d<.27){dot(e.x-28*d,e.y-12*sin(d*10),3,.76);dot(e.x+46*d,e.y-9*sin(d*10),2,.77)}
 }
}
