// 五音分别落在五个石栏望柱上。桥上拨雨、江上划水、风铎重奏共用一份节奏。
const colors=['#ff8393','#ffe7aa','#7bffdf'],tones=['宫','商','角','徵','羽'];
const rainNotes=new Float64Array(5),riverLamps=[];
let echoAt=-20,well=0,boltAt=-20,boltIndex=0,bloomAt=-20,streetAt=-20,releaseAt=-20;
let moonAt=-20,pathLight=false,dropsCool='#b6e3fe',dropsWarm='#ffecaa';
let threadWash,previousDye=-1,flowerSilk,waterLily;
function rainReset(){
 rainNotes.fill(-30);boltAt=echoAt=bloomAt=moonAt=streetAt=releaseAt=-30;
 rainClock=well=0;pathLight=false;previousDye=-1;riverLamps.length=0;
 dropsCool='#b6e3fe';dropsWarm='#fff1c6';
 Object.assign(bell,{angle:0,v:0,cord:0,omega:0,pull:0,hit:-20})
}
function moonGlow(){
 return pathLight?smooth((time-moonAt)/.98):1-smooth((time-moonAt)/.98)
}
function initiateBell(flick=0){
 bell.hit=time;bell.v=quiet?0:flick||-1.62;bell.omega=quiet?0:.38;
 tone(329.63,0,.126,4.8,-.48);tone(660.7,0,.071,3.4,-.49);
 tone(989.44,.006,.055,4.3,-.6);tone(1672.4,.012,.029,1.1,-.63);
 rustle(4630,.57,.062,0,-.56);
}
function moveBell(d,dx,dy){
 d.v=clamp((dx-(d.last||0))/42,-2.8,2.8);
 d.last=dx;bell.angle=-.69*Math.tanh(dx/106);bell.pull=29*Math.tanh(dy/72);
 bell.cord=-.22*Math.tanh(dx/65);bell.omega=bell.v=0
}
function stormTick(dt){
 if(!rain)return;
 well=smooth((time-echoAt)/.24)*(1-smooth((time-echoAt-.27)/1.18));
 if(drag?.key==='bell')return;
 bell.pull*=exp(-dt*9);
 const wind=quiet?0:-.029*breeze-.063*gust+.014*sin(time*2.13);
 const n=Math.ceil(90*dt)||1,step=dt/n;
 for(let i=0;i<n;i++){
  const acc=(wind-bell.angle)*25-bell.v*1.74;
  bell.v+=acc*step;bell.angle+=bell.v*step;
  bell.omega+=(-1.42*acc-76*bell.cord-3.64*bell.omega-.26*breeze)*step;
  bell.cord+=bell.omega*step
 }
}
function playBridge(i,remember=true){
 const [x,y]=arcSpots[i];
 pulse('tone',x,567+.57*Math.abs(x-864),{i},quiet?0:.19);
 rainNotes[i]=time;droplet(i);if(remember)keep(i,'bridge')
}
function playRiver(i,remember=true,x=townX(626+115*i),y=townY(627)){
 pulse('tone',(x-ox)/sx,(y-oy)/sy,{i});rainNotes[i]=time;
 slateNote(i);if(remember)keep(i,'river')
}
function replay(){
 let delta=.21;queue=[];echoAt=time;
 const phrase=historyNotes.length?historyNotes:[0,2,3,4,2,1,0].map(i=>({i,delay:.318,instrument:'bridge'}));
 phrase.forEach(({i,delay,instrument},j)=>{
  if(j)delta+=delay;
  queue.push({i,at:time+delta,instrument})
 });
 announce(historyNotes.length?'江上回音　·　'+phrase.map(q=>tones[q.i]).join(' '):'沿着拱桥划一曲，再拨铜铎重听',delta+.57)
}
function chooseDye(x){
 const i=clamp(Math.round((x-threads[0])/68),0,2);
 boltAt=time;boltIndex=i;previousDye=dye;dye=dye===i?-1:i;
 dropsCool=['#ffc9ce','#ececfd','#adf9fb'][dye]||'#b6e3fe';
 dropsWarm=colors[dye]||'#fff1c6';
 note([440,554.37,659.25][dye]||330);rustle(1900,.75,.032);
 announce(['玫红入江，映一川胭脂','素色入江，映一川月白','墨翠入江，映一川碧玉'][dye]||'江水还原，雨色如初')
}
function floatLight(solo=true){
 releaseAt=time;
 if(riverLamps.length>=16)riverLamps.shift();
 const index=riverLamps.length;
 riverLamps.push({at:time,side:solo?1:-1,i:index,color:dye});
 note(solo?554.37:659.25,.1,.067,2.4,.33);
 note(880,.48,.039,1.67,-.12)
}
function townAction(k,x,y){
 if(k==='bell'){
  if(age<0)return begin();
  initiateBell();replay();return
 }
 switch(k){
  case 'windows':
   lit=!lit;streetAt=time;note(lit?493.88:293.66,.02,.066,2,-.45);
   announce(lit?'临水人家，次第掌灯':'一街灯息，雨声更近');break;
  case 'silk':chooseDye(x);break;
  case 'watch':
   floatLight();announce('一盏菊灯，顺水过桥');break;
  case 'moon':
   pathLight=!pathLight;moonAt=time;
   note(pathLight?880:587);tone(440,.26,.071,3.91,.31);
   announce(pathLight?'云开一隙，月色落进江心':'云影轻合，月藏山后');break;
  case 'wind':
   windOn=!windOn;rustle(1030,1.9,.124,0,.64);
   announce(windOn?'柳风起，雨脚斜':'风定，檐雨垂直');break;
  case 'chrys':
   bloomAt=time;floatLight(false);
   [659,880,1108].forEach((n,i)=>note(n,i*.24,.052,2,-.54));
   announce('窗前秋菊，江上浮花');break;
  case 'spire':
   stormAt=time-stormAt<7?-30:time;
   if(stormAt>=0){rustle(118,2.9,.44,.19,.16);rustle(79,3.9,.36,.64);rustle(4600,6.2,.095,.08)}
   announce(stormAt<0?'雨势渐收':'塔后远雷，急雨入城');break
 }
 label()
}
// 四幅织物纹理共享相同的经纬位置，换色只改变彩经。水面透视在逐行取样时加入。
function prepareBrocade(){
 const base=[['#852141','#e35765','#fff6d5','#135852','#099b88','#f7d99f','#8b132d'],['#6a0f35','#bd1844','#ffd69d','#af1b37','#fe4575','#fff6bb','#681841'],['#81789a','#fff6cc','#f7d899','#d69161','#ede6ff','#fffdeb','#898b92'],['#103249','#089374','#b5f6cf','#22675b','#119593','#ebfbdc','#163c4c']];
 threadWash=base.map(list=>sprite(780,10,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,0);
  list.forEach((color,i)=>grad.addColorStop(i/(list.length-1),color));
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=2){
   const prop=Math.pow(.5+.5*cos(i*PI/65),7);
   g.fillStyle=rng(i+93)<prop?'#fffbd8bf':'#0212264c';g.fillRect(i,0,1,10)
  }
 }));
 flowerSilk=sprite(254,254,(g,w,h)=>{
  g.translate(127,127);g.lineJoin='round';
  for(let j=0;j<5;j++){
   let n=[24,18,13,10,8][j];
   for(let i=0;i<n;i++){
    const r=(115-21*j)*(1+.094*cos(7.6*i+j)+.034*sin(5*i)),width=.086*r+.46;
    g.rotate(2*PI/n);
    g.beginPath();g.moveTo(-1,0);
    g.bezierCurveTo(-width*1.27,-.38*r,-width*1.54,-r,-1,-r);
    g.bezierCurveTo(.84*width,-1.14*r,1.36*width,-.43*r,1,0);
    g.fillStyle=['#fdc0729e','#fbdf94ba','#fff1b9e6','#fff9d6','#f6ca82'][j];g.fill();
    g.lineWidth=1.61;g.strokeStyle='#fff7cd';g.stroke();
    g.beginPath();g.moveTo(0,-4);g.quadraticCurveTo(-width*.7,-r*.44,1,-r*.94);
    g.lineWidth=2.97;g.strokeStyle='#9e421ecb';g.stroke()
   }
  }
  g.beginPath();g.arc(0,0,12,0,2*PI);g.fillStyle='#ff8e22';g.fill();
  for(let i=0;i<20;i++){
   g.fillStyle='#fff9b6';g.fillRect(9*cos(i*2.4)*i/20,9*sin(i*2.4)*i/20,3,3)
  }
 });
 waterLily=sprite(132,98,g=>{
  g.translate(66,73);
  for(let j=0;j<2;j++){
   for(let i=-3;i<=3;i++){
    g.save();g.rotate(i*(j?.46:.32));g.translate(0,j?-17:-20);
    g.fillStyle=j?'#ffa232':'#9f3314';g.beginPath();g.ellipse(0,-4,9,j?15:21,0,0,2*PI);g.fill();
    g.lineWidth=1.53;g.strokeStyle='#ffeb96';g.stroke();g.restore()
   }
  }
  g.fillStyle='#f8c361';g.fillRect(-22,-11,44,5);
  g.fillStyle='#fff4ab';g.beginPath();g.ellipse(0,-35,8,13,-.09,0,2*PI);g.fill();
  g.fillStyle='#fffbeb';g.beginPath();g.ellipse(0,-31,6,7,0,0,2*PI);g.fill()
 })
}

function showBrocade(g,T,t){
 const ripple=smooth((t-.206)/.54),bathe=smooth((t-.15)/.59);
 const swatch=quiet?1:clamp((time-boltAt)/1.35);
 const breezeOff=T*2.84;
 if(bathe===0&&swatch===1&&dye<0)return;
 g.save();g.clip(riverPath);
 // 从桥洞向窗下织来。雨纹、菊瓣和灯影共享河流的近大远小。
 for(let y=419;y<771;y+=3){
  const z=clamp((y-442)/295),yarn=clamp((y-461)/276);
  const woven=smooth((ripple*1.26-.91*yarn)/.28)*.86*bathe;
  const u=smooth((swatch*1.34-.82*(1-z))/.42);
  const spread=146+z*683+z*z*180;
  const x=860+14*sin(8.42*z+T*.51)+sin(y*.51+breezeOff+sin(y*.07))*5.47;
  const shade=(.6+.4*z)*(.84+.13*cos(y*.56+T*1.91)+.1*sin(y*.81));
  for(const [idx,k] of [[previousDye,1-u],[dye,u]]){
   if(k<.01||idx<0&&woven<.01)continue;
   g.globalAlpha=k*shade*(woven+(idx<0?0:.48*(1-woven)));
   g.drawImage(threadWash[idx+1],x-spread/2,y,spread,3.4)
  }
 }
 g.save();g.globalCompositeOperation='screen';
 if(ripple>0&&ripple<1){
  const y0=449+ripple*285;
  lampSpot(g,859,y0,116,.7*sin(PI*ripple));
  for(let i=-112;i<=112;i++){
   const u=i/112,y=y0-62*u*u+3*sin(i*3.1);
   const x=860+(.5+1.5*ripple)*196*u;
   const len=(14+31*rng(i+45))*sin(PI*ripple);
   g.strokeStyle=(dye<0?colors[(i+114)%3]:colors[dye]);g.globalAlpha=.54*clamp(2-2*Math.abs(u));
   g.lineWidth=1.31;g.beginPath();g.moveTo(x,y);g.lineTo(x-44*u,y-len);g.stroke()
  }
 }
 const blooms=[[879,512,33],[804,553,47],[955,577,62],[710,609,56],[855,636,85],[1067,654,63],[621,682,73],[1172,708,52]];
 g.globalCompositeOperation='source-over';
 for(const [i,[x,y,r]] of blooms.entries()){
  const before=quiet?0:bellCurve((time-bloomAt-.32*i-.5)/1.15);
  const f=Math.max(before,smooth((t-.35-i*.052)/.22));
  if(f<=.001)continue;
  const s=r*(.27+.73*f);
  g.save();g.translate(x+3*sin(T*1.46+i),y+1.43*cos(T*2.16+i));g.scale(1,.36+.11*r/113);
  g.rotate(i*1.72+.033*sin(1.43*T+i));g.globalAlpha=f*(.81+.082*sin(T*1.37+i));
  g.drawImage(flowerSilk,-s,-s,2*s,2*s);
  g.restore()
 }
 g.restore();g.restore()
}
function chrysLamps(g,T,t){
 g.save();g.clip(riverPath);
 function one(u,side,i,opacity,selected){
  const x=862+side*(31+u*(142+94*rng(i+9))+19*sin(u*5.16+i));
  const y=484+278*u+1.52*sin(T*2.7+i),k=.18+.47*u,a=opacity*smooth(u*15)*smooth((1-u)*8);
  if(a<.006)return;
  g.save();g.translate(x,y);g.scale(k,k);
  g.fillStyle=colors[selected]||'#ffcc77';
  for(let j=0;j<19;j++){
   g.globalAlpha=a*(1-j/19)*.8;const d=14+10*cos(T*3.3+j*2.23);
   g.fillRect(-d/2+4*sin(j+T*3.19),j*2.1,d,2.1)
  }
  g.globalAlpha=a;g.rotate(.058*sin(2*T+i));g.drawImage(waterLily,-66,-73);
  lampSpot(g,0,-27,75,a*(.86+.14*sin(T*5+i)));g.restore()
 }
 if(t>.55)for(let i=0;i<12;i++){
  const z=quiet?1:smooth((t-.55-i*.017)/.15);
  const u=quiet?.071+i*.06:((age-3.1)*.085+.067*i+rng(i)*.035)%1;
  one(u,i%2?1:-1,i,z,dye)
 }
 for(const {at,i,side,color} of riverLamps){
  const u=(time-at)/9.8;
  if(u>=0&&u<1)one(quiet?.64:1-u,side,i,.96,color)
 }
 g.restore()
}
