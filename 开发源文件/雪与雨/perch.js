// 保留金笼放鸟、点鸟唤回。成锦后喜鹊还能依次踏过三处花枝。
const roosts=[[930,286],[638,162],[284,215]],firstPerch=[762,197],palm=[1096,489];
let birdPath;
function clearRoute(){
 birdPath={to:null,visited:new Set(),queue:[],point:firstPerch,land:-60,final:null,home:false}
}
function tapBough(x,y){
 if(!done||!birdOut||birdPath.final!==null)return false;
 const a=roosts.map(([u,v])=>hypot(x-u,y-v)),i=a.indexOf(Math.min(...a));
 if(a[i]>144)return false;
 const s=birdPath;
 if(s.visited.has(i)||s.queue.includes(i)||s.to===i)return false;
 s.queue.push(i);note([1046,1318,1568][i],0,.06,.78,(836-x)/680);
 announce('喜鹊点梅，听一枝雪落');
 return true
}
function onBranch(i){
 const s=birdPath; s.to=i;s.from=s.point;s.depart=time;
 s.dest=i<0?palm:[roosts[i][0]-12,roosts[i][1]-23];
 s.span=quiet?0:i<0?1.62:.38+Math.abs(s.dest[0]-s.from[0])*.00095;
 if(!quiet)rustle(1200,.43,.071,0,.21)
}
function moveBird(){
 const s=birdPath;
 if(!done||!birdOut||time-birdAt<2.55||s.home)return;
 if(s.to===null){
  if(s.final!==null){if(quiet||time-s.final>1.38)onBranch(-1)}
  else if(s.queue.length&&(quiet||time-s.land>.14))onBranch(s.queue.shift())
 }
 if(s.to===null||time-s.depart<s.span)return;
 const i=s.to;s.point=s.dest;s.to=null;s.land=time;
 if(i<0){s.home=true;twitter(-.35);announce('喜上眉梢，轻点金笼唤它归来',3);return}
 s.visited.add(i);shakeAt=time;
 const [x,y]=roosts[i];pulse('powder',x,y);
 const pan=(836-x)/690;
 note([523,659,784][i],0,.123,2.2,pan);twitter(pan,.11);
 if(s.visited.size===3){
  s.final=time;announce('一枝春动，群鹊来朝',3.2);
  if(!quiet){twitter(.58,.84);twitter(-.49,1.75);[294,440,587,784,1175].forEach((n,j)=>note(n,.28+j*.21,.072,2.6))}
 }else announce(s.visited.size===1?'还有两枝梅在等它':'再唤醒一枝梅')
}
function perchedPosition(){
 const s=birdPath;
 if(s.to===null)return s.home?posed(J.rider,...palm):s.point;
 const v=clamp((time-s.depart)/Math.max(.001,s.span)),u=smooth(v);
 return [s.from[0]+u*(s.dest[0]-s.from[0]),s.from[1]+u*(s.dest[1]-s.from[1])-sin(v*PI)*(s.to<0?53:69)]
}
function showRoute(){
 const s=birdPath;
 if(!done||!birdOut)return;
 if(s.final===null)roosts.forEach(([x,y],i)=>{
  if(s.visited.has(i))return;
  const glowUp=.64+.31*sin(idleTime()*3.4+i);
  burnish(x,y,58,48,glowUp*.71,'#ff9133');
  spark(x,y,6+3*glowUp,glowUp)
 });
 if(s.final!==null&&!quiet){
  for(let j=0;j<10;j++){
   const v=(time-s.final-.136*j)/(2.35+.54*rng(j+31));
   if(v<=0||v>=1)continue;
   const wave=sin(v*PI),x=306+1084*v+108*sin(PI*2*v+j);
   const y=215+wave*(j%3===0?252:133)+66*sin(j+v*PI*2)-88*v;
   c.save();c.globalAlpha=smooth(v/.15)*(1-smooth((v-.82)/.18));
   winterBird(x,y,.32+wave*(j%3===0?1.14:.47),1,.53*cos(v*PI),sin(time*22+4*j));c.restore()
  }
 }
}
function drawWinterBird(){
 moveBird();showRoute();
 if(!birdOut&&time-birdAt>2.55)return;
 let [x,y,u]=birdPosition();
 const s=birdPath;
 const perched=u===1&&birdOut;
 if(perched)[x,y]=perchedPosition();
 else if(!birdOut&&s){
  const f=1-smooth(u);
  x+=(s.point[0]-firstPerch[0])*f;y+=(s.point[1]-firstPerch[1])*f
 }
 const rest=perched&&s.to===null;
 const dir=perched?(s.home||s.to===-1?1:s.to===null?1:Math.sign(s.dest[0]-s.from[0])||1):birdOut?-1:1;
 c.globalAlpha=1;
 const lean=rest?.06*sin(idleTime()*3.2):perched?-.17:(-.28+.68*cos(PI*(birdOut?u:1-u)))*(birdOut?1:-1);
 winterBird(x,y,s.home?1.06:1.35-.22*sin(PI*u),dir,lean,sin(2*PI*5.2*time),rest)
}
