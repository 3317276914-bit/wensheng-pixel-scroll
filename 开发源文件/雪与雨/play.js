// Interaction targets use original coordinates, independent of the displayed pixel ratio.
const snowSites=[
 ['ice','冰梅',707,603,86,59,'轻点红梅，让它飞回枝头'],
 ['branch','梅枝',588,174,400,148,'拂过梅枝，抖落积雪'],
 ['pinecone','松鼠',1321,599,50,45,'轻点松鼠，看它穿过雪竹爬上梅树'],
 ['snowleaf','雪竹',224,563,75,98,'轻拂竹叶，听风穿过雪岸'],
 ['house','暖亭',1376,279,139,106,'轻点暖亭，收放灯火'],
 ['cage','金笼',1211,501,66,66,'轻点金笼，放鸟归梅'],
 ['ram','白羊',1087,577,100,80,'轻抚白羊，看呼气凝霜'],
 ['birds','云鹤',931,414,104,53,'轻唤远鹤，结伴越过雪山'],
 ['frost','冰纹',668,581,298,94,'在冰面上划一笔，画出梅枝']
], rainSites=[
 ['bell','风铎',364,248,79,151,'轻拨左窗风铎，听雨声点亮两岸'],
 ['silk','彩经',553,655,110,52,'点一枚线轴，换江中的锦色'],
 ['bridge','桥灯',825,422,207,59,'沿石桥划过五盏灯，奏一段檐雨'],
 ['moon','云月',1138,139,76,55,'轻点月亮，拨开云雾'],
 ['spire','远塔',536,221,75,115,'点远塔，唤一阵急雨'],
 ['wind','垂柳',617,419,60,87,'轻拂柳梢，改变风向'],
 ['windows','人家',472,531,121,86,'轻点水阁，明灭临江窗灯'],
 ['chrys','白菊',332,581,105,103,'轻触白菊，让菊纹开进江中'],
 ['watch','倚窗人',1248,577,126,151,'轻点倚窗人，送一盏菊灯过桥'],
 ['river','江声',845,599,247,70,'横划江面，奏一段五音']
];
const dialog=document.querySelector('dialog');
let sites=[],traces=[],launch=ice,birdAt=-20,birdOut=false,historyNotes=[],queue=[],stormAt=-30,windOn=false,spin=1,rainClock=0,feedback='',expires=0,hover='',seen=new Set(),lastCode='',lastTap=-10;
const isOpen=k=>k!=='frost'||done;
function currentSites(){
 return sites.filter(s=>isOpen(s[0])&&!(s[0]==='ice'&&done)).map(s=>{
  if(s[0]==='pinecone')return squirrelSite(s);
  if(s[0]==='bell')return [s[0],s[1],...bellPoint(),s[4],s[5],s[6]];
  if(s[0]==='cage'){
   const [x,y]=posed(J.cage,1211,501);return [s[0],s[1],x,y,51,47,s[6]]
  }
  if(s[0]!=='birds')return s;
  const a=cranePath(0,idleTime()),b=cranePath(1,idleTime());
  return [s[0],s[1],(a.x+b.x)/2,(a.y+b.y)/2,62,41,s[6]]
 })
}
function guidance(k){
 if(k==='ram'&&done&&!quiet)return '再抚白羊，唤醒一湖梅影';
 if(k==='branch'&&done&&birdOut&&birdPath.final===null)return '轻点三处梅花，引鹊落枝';
 if(k==='branch'&&done)return '轻拂梅枝，落一阵花雨';
 if(k==='cage'&&birdOut)return '轻唤枝上小鸟，飞回金笼';
 if(k==='bell'&&done)return historyNotes.length?'再拨风铎，听刚才的旋律':'再拨风铎，听两岸相和';
 if(k==='pinecone'&&onPlum)return '再点松鼠，唤它回到左岸';
 if(k==='watch')return '轻点倚窗人，送一盏菊灯过桥';
 if(k==='wind'&&windOn)return '再拂柳梢，让斜雨归直';
 if(k==='spire'&&time-stormAt<7)return '再点远塔，让雨势渐缓';
 return sites.find(s=>s[0]===k)?.[6]
}
function announce(msg,duration=2){
 feedback=msg;expires=time+duration;label()
}
function label(){
 const cues=rain?['轻拨左窗风铎，听雨声点亮两岸','一声铎响，雨过石桥','万家灯火，次第照江','彩经如雨，白菊浮江','划过石桥奏曲，再拨风铎重听']:['轻点冰上红梅，看它飞回枝头','一梅归枝，满树将醒','枝上梅开，冰下成锦','冬至阳生，曙光满山',birdPath.home&&birdOut?'轻点金笼唤回喜鹊，或在冰上画梅':birdOut?'轻点三处梅花，或在冰上画梅':'在冰上画梅，或轻点金笼放鸟'];
 let msg=cues[phase];
 if(phase===0||phase===4||rain&&expires>time){
  if(hints) msg='轻触标记探索画卷　·　'+seen.size+' / '+currentSites().length;
  if(hover&&guidance(hover))msg=guidance(hover);
  if(expires>time)msg=feedback;
 }
 if(host){host.status(msg,phase,seen.size);return}
 if(msg!==$('go').textContent)$('go').textContent=msg;
 document.querySelectorAll('.progress i').forEach((el,i)=>el.classList.toggle('on',phase>i));
 cv.setAttribute('aria-label',names[+rain]+' · '+msg);
 $('hint').setAttribute('aria-pressed',!!hints);
 $('hint').querySelector('span').textContent=hints?'收起':'探景';
 $('move').querySelector('span').textContent='拖动空处，换个角度';
}
function reset(){
 runAt=-40;score5=waterBeat=0;clearRoute();
 age=-1;phase=0;done=false;events=[];traces=[];queue=[];historyNotes=[];drag=null;
 target=theta=pitchGoal=pitchView=gesture=active=hints=weather=flash=gust=expires=0;
 resetWinter();time=last=0;ramTap=shakeAt=birdAt=stormAt=-30;lit=true;lamp=spin=1;dye=-1;birdOut=windOn=false;hover=feedback='';seen.clear();hush();
 rainReset();resetPlum();sites=rain?rainSites:snowSites;launch=ice;updateAccess();label()
}
async function select(volume){
 const id=++loadId;ready=false;rain=host?volume===6:location.hash!=='#v5';const title=names[+rain];
 if(!host){
 document.title='纹生 · '+title;$('chapter').textContent=title;$('number').textContent=rain?'卷六':'卷五';
 for(const n of [5,6])$('v'+n).setAttribute('aria-pressed',String(n===5+Number(rain)));
 }
 reset();let pair=await Promise.all(art[title].map(async src=>{let i=new Image();i.src=src;await i.decode();return i}));
 if(id!==loadId)return;
 await trimReady;if(id!==loadId)return;
 pixelStage();pics=rain?pair:pair.map(openMountainPass);
 prepareLayers();if(gl&&!rain){makeMesh();pics.forEach((p,i)=>upload(i,p))}
 ready=true;effects(0);render(0);
}
function begin(start=ice){
 if(!ready||age>=0)return;
 if(host)host.hideHints();
 launch=start;age=gesture=hints=expires=0;phase=1;hover='';label();note(rain?659:523);updateAccess();
 if(rain){awakenStreet();seen.add('bell');queue=[];initiateBell(bell.v);if(!quiet)for(let i=0;i<5;i++)queue.push({i,at:time+.73+.161*i,instrument:'bridge'})}
 else {pulse('chime',706,602);note(1046,.21,.054);duration5=clamp(hypot(bud[0]-start[0],bud[1]-start[1])/365,.16,1.05);if(!quiet)note(1318,duration5);beginSolstice()}
}
function nextPhase(i){
 phase=i;if(i===4){done=true;host?.collect();hover='';updateAccess();note(587.33);note(rain?880:1046,.17)}
 label();
 if(quiet||i===4)return;
 if(i===2){if(rain){echoAt=time;rustle(1120,2.6,.077,.052,-.47)}note(rain?493.88:659);if(!rain){shakeAt=time}}
 if(i===3){if(rain){echoAt=time;rustle(2330,1.5,.059)}note(rain?392:784);if(!rain){twitter(.23,.54);pulse('flock',935,415)}}
}
function keep(i,instrument){
 const prev=historyNotes.at(-1),delay=prev?clamp(time-prev.at,.115,.68):0;
 historyNotes.push({i,delay,instrument,at:time});
 if(historyNotes.length>12)historyNotes.shift();
}
function extra(k,x,y){
 if(!ready||(!rain&&age>=0&&!done)||!k)return;
 seen.add(k);expires=0;
 if(k==='ice'){seen.delete('ice');begin();return}
 if(rain)return townAction(k,x,y);
 switch(k){
  case 'pinecone':case 'snowleaf':shakeSnow(k);break;
  case 'house':
   lit=!lit;note(lit?493.88:293.66,.02,.066,2,.6);
   if(!rain&&lit)pulse('lantern',1374,286);
   announce(lit?'雪亭掌灯':'静候月色入亭');break;
  case 'cage':
   if(time-birdAt<2.55)break;
   if(!birdOut)clearRoute();else birdPath.point=perchedPosition();
   birdAt=time-(quiet?2.6:0);birdOut=!birdOut;pulse('chime',1211,500);
   twitter(birdOut?.55:-.2);twitter(birdOut?-.1:.57,quiet?.55:2.34);
   announce(birdOut?(done?'点三处发光的梅花，引鹊落枝':'小鸟归枝，轻触它可唤回'):'金笼又闻啼声',2.65);break;
  case 'birds':
   events=events.filter(e=>e.kind!=='flock');
   pulse('flock',931,414);tone(763,0,.043,.99,.3,525,.19);tone(647,.51,.036,.84,-.35,517,.12);
   announce('一行白鹤越过雪岭');break;
  case 'ram':
   ramTap=time;pulse('puff',1016,554);rustle(810,.92,.16,0,.3);note(1174.66,.36,.033,1.31,.35);
   if(done&&!quiet){runAt=time+.37;announce('风过雪岸，梅影满湖',3)}else announce('白羊轻嗅，呵气成霜');break;
  case 'branch':
   if(tapBough(x,y))break;
   shakeAt=time;pulse(done?'branch':'powder',clamp(x,286,966),clamp(y,120,302));
   rustle(done?3150:1930,1.26,.11,0,-.44);if(done){note(880);note(659,.15)}
   announce(done?'梅香落雪':'积雪簌簌，枝上露红');break;
 }
 label()
}
function paintFrost(x,y,newLine=false){
 x=clamp(x,418,993);y=clamp(y,521,681);
 let path=traces.at(-1);
 if(!path||newLine){
  traces.push(path={at:time,path:[],buds:[],distance:99});
  if(traces.length>10)traces.shift();
  seen.add('frost');announce('指尖留梅，数息后融入冰面',2.4)
 }
 let last=path.path.at(-1),dx=last?hypot(x-last[0],y-last[1]):0;
 if(last&&dx<3)return;
 if(last&&dx>23){const steps=Math.ceil(dx/16);for(let i=1;i<steps;i++)paintFrost(last[0]+(x-last[0])*i/steps,last[1]+(y-last[1])*i/steps);paintFrost(x,y);return}
 path.distance+=dx;path.path.push([x,y]);path.at=time;if(path.path.length>400)path.path.shift();
 if(path.distance>48&&path.buds.length<55){
  let i=path.buds.length;path.buds.push([x,y,time,i]);path.distance=0;
  if(i%3===0)note([1046,1318,1568,1760][i/3%4],0,.033,1.5,x/833-1)
 }
}
function strike(key,x,y,force=false){
 const roof=key==='bridge',i=clamp(Math.floor(roof?(x-669)/62:(x-624)/88),0,4);
 if(!force&&active===i)return;
 let a=force?i:active+Math.sign(i-active);queue=[];seen.add(key);
 for(;;){
  if(roof)playBridge(a);else playRiver(a,true,a===i?x:undefined,y);
  if(a===i)break;a+=Math.sign(i-a)
 }
 active=i;announce(tones[i]+'　·　再拨风铎重听',1.35)
}
function atSite(x,y){
 if(!rain&&age>=0&&!done)return '';
 if(hints){for(const [key,,cx,cy] of currentSites()){const [tx,ty]=guideText(key,cx,cy);if(Math.abs(x-tx)<48&&Math.abs(y-ty)<28)return key}}
 if(!rain){
  if(!done&&age<0&&hypot(x-931,y-288)<47)return 'ice';
  if(birdOut&&time-birdAt>=2.55){const [u,v]=perchedPosition();if(hypot(x-u,y-v)<34)return 'cage'}
  if(atSquirrel(x,y))return 'pinecone';
  if(craneDistance(x,y)<49)return 'birds';
 }
 if(!rain&&done&&x>396&&x<989&&y>=517&&y<697)return 'frost';

 if(rain){
  if(x>=450&&x<=657&&y>594&&y<706)return 'silk';
  if(x>657&&x<1018&&Math.abs(y-townY(bridgeDeck((x-ox)/sx)))<48)return 'bridge';
  if(x>609&&x<1098&&y>536&&y<655&&x>679-(y-542)*1.05)return 'river';
  if(x>1054&&x<1140&&y>421&&y<539)return 'wind';
  if(x>1110&&x<1376&&y>519&&y<740)return 'watch';
 }
 for(const [k,,cx,cy,rx,ry] of currentSites()){
  if(k==='frost'||k==='river'||k==='bridge'||k==='silk')continue;
  if(hypot((x-cx)/rx,(y-cy)/ry)<=1)return k
 }

 if(!rain&&x>251&&x<1015&&y<316&&y>104)return 'branch';
 return ''
}
function pos(e){
 // Undo the phone rotation first, then map the mirrored snow scene back to its original art.
 const r=cv.getBoundingClientRect(),turned=isTurned();
 const x=turned?(e.clientY-r.top)*W/r.height:(e.clientX-r.left)*W/r.width;
 const y=turned?(r.right-e.clientX)*H/r.width:(e.clientY-r.top)*H/r.height;
 const v=(y-stageY(0))/heightScale();
 return [836+((rain?x:W-x)-836)/widthAt(v),v]
}
cv.onpointerdown=e=>{
 if(!ready||drag||e.button!==0||!e.isPrimary)return;
 const [x,y]=pos(e),key=atSite(x,y);listen();awakenStreet();
 hover='';expires=0;
 drag={x,y,id:e.pointerId,key,move:0,px:x,py:y,fired:false,stamp:performance.now()};
 cv.setPointerCapture(e.pointerId);
 if(key==='river'||key==='bridge')strike(key,x,y,true);
 if(key==='frost')paintFrost(x,y,true);
 if(key==='ice'){resetPlum();announce('松手，梅花就会自己飞回枝头',2)}
 if(key==='bell'){bell.v=0;announce(done?'松手，让江上再响起刚才的曲子':'松手，一声风铎唤醒锦江')}
 label()
}
cv.onpointermove=e=>{
 if(!ready)return;
 let [x,y]=pos(e);
 if(!drag){
  let h=e.pointerType==='touch'?'':atSite(x,y);
  if(hover!==h){hover=h;label()}
  cv.style.cursor=h?'pointer':'grab';return
 }
 if(drag.id!==e.pointerId||drag.fired)return;
 const d=drag,k=d.key,dx=x-d.x,dy=y-d.y;d.move=Math.max(d.move,hypot(dx,dy));
 if(k==='ice'){
  if(d.move>18&&d.y>493)holdPlum(d,x,y);
 }else if(k==='bell'){
  moveBell(d,dx,dy);
 }else if(k==='river'||k==='bridge')strike(k,x,y);
 else if(k==='frost')paintFrost(x,y);
 else if((k==='wind'||k==='branch'||k==='snowleaf')&&d.move>28){
  extra(k,d.x,d.y);d.fired=true
 }else if(!k){
  target=Math.tanh(dx/285)*.073;
  pitchGoal=Math.tanh(dy/235)*.035;
 }
}
function finish(e,cancel){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,k=d.key;
 drag=null;target=pitchGoal=gesture=0;
 if(cancel){if(k==='ice')resetPlum();if(k==='bell')bell.v=0;expires=0;label();return}
 if(d.fired||k==='river'||k==='bridge'||k==='frost')return;
 if(k==='ice'){if(d.move>18&&d.y>493)begin([d.px,d.py]);else begin();return}
 if(k==='bell')bell.v=clamp((d.v||0)*-.5-bell.angle*1.9,-2.6,2.6);
 if(k&&(d.move<32||k==='bell'||k==='silk'))extra(k,k==='silk'?pos(e)[0]:d.x,d.y);
 else if(!k&&d.move<12&&!done&&age<0)announce(rain?'拨一拨左窗的风铎，或点「探景」':'试试冰上的红梅，或点「探景」')
}
cv.onpointerup=e=>finish(e,false);cv.onpointercancel=cv.onlostpointercapture=e=>finish(e,true);
cv.onpointerleave=()=>{hover='';if(!drag)label()};
function keyboardAction(s){
 const [k,,x,y]=s;
 if(k==='bridge'||k==='river'){strike(k,x,y,true);return}
 if(k==='frost'){for(let i=0;i<6;i++)paintFrost(507+i*52,603+25*sin(i),!i);return}
 extra(k,x,y)
}
function updateAccess(){
 if(host){host.pins();return}
 const a=$('targets');a.replaceChildren();
 if(!rain&&!done&&age>=0)return;
 for(const s of currentSites()){
  const b=document.createElement('button');b.textContent=guidance(s[0]);b.onclick=()=>keyboardAction(s);
  b.onfocus=()=>{hover=s[0];label()};b.onblur=()=>{hover='';label()};a.appendChild(b)
 }
}
if(!host){
$('go').onclick=()=>{
 if(hover){let s=sites.find(q=>q[0]===hover);if(s)keyboardAction(s);return}
 if(!done)begin();else if(rain){awakenStreet();initiateBell();replay()}else keyboardAction(snowSites[6])
};
$('again').onclick=reset;
$('hint').onclick=()=>{hints=+!hints;hover='';expires=0;label()};
$('v5').onclick=()=>location.hash='v5';$('v6').onclick=()=>location.hash='v6';window.onhashchange=select;
cv.onkeydown=e=>{
 if(e.key===' '||e.key==='Enter'){e.preventDefault();$('go').click()}
 if(e.key==='r')reset();if(e.key==='h')$('hint').click()
};
$('origin').onclick=()=>{
 dialog.querySelector('h2').textContent=rain?'锦城听雨 · 雨丝锦':'踏雪寻梅 · 太子绵羊锦';
 const ps=dialog.querySelectorAll('p');
 ps[0].textContent=rain?'晚清三绝之雨丝锦　·　成都博物馆刊载':'明 · 太子绵羊锦（复制）　·　成都蜀锦织绣博物馆藏';
 dialog.querySelector('img').src=silk[+rain];
 ps[1].textContent=rain?'彩经与白经宽窄相间，像密密疏疏的雨脚。轻拨风铎，让锦江两岸渐次亮灯。点窗台上的线轴换色，沿石桥或江面划出五音，再拨风铎重听最近十二音。':'冬至过后，白昼渐长。借羊与阳的谐音，骑羊太子寄托着冬至阳生的祝愿。送落梅回枝，细看骑羊纹如何顺着枝干织成。冰上可以画梅，金笼里的小鸟也能在枝头和笼间往返。';
 dialog.showModal()
};
}
function guideText(k,x,y){
 let dy=cv.clientWidth<570?45:33,dx=0;
 if(k==='cage'){dx=49;dy=34}
 if(k==='ram')dy=-42;if(k==='pinecone')dy=57;
 if(k==='river')dy=-48;
 if(k==='silk')dy=56;if(k==='watch')dx=-35;
 if(k==='bell')dx=74;if(k==='bridge')dy=60;if(k==='moon')dy=-58;
 return [x+dx,y-dy]
}
function drawGuide(){
 if(!ready||age>=0&&!done&&!rain)return;
 c.save();c.textAlign='center';c.textBaseline='middle';
 let tiny=cv.clientWidth<570;
 for(const s of currentSites()){
  const [k,title,x,y]=s,over=hover===k,main=(k==='ice'||k==='bell')&&!done;
  if(main&&rain&&!hints&&age<0){spark(x+32,y-21,7,.68+.25*sin(3*idleTime()));continue}if(main&&rain&&!hints)continue;
  if(main&&!hints&&!over&&!drag){spark(x,y-6,7+1.4*sin(idleTime()*3),.57);continue}
  if(!hints&&!over)continue;
  if(over&&!hints){glow(x,y,27,.29);spark(x+7,y-10,4,.84);continue}
  const r=tiny?16:10;
  if(over)glow(x,y,29,.53);
  const col=seen.has(k)?'#b4e9d8':'#ffe6ad';
  c.save();c.translate(x,y);c.rotate(PI/4);c.lineWidth=2;
  c.fillStyle=seen.has(k)?'#144e49ec':'#53281de0';c.fillRect(-r,-r,r*2,r*2);
  c.strokeStyle=col;c.strokeRect(-r,-r,r*2,r*2);
  c.fillStyle=col;c.fillRect(-r*.4,-r*.4,r*.8,r*.8);c.restore();
  if(hints){
   let size=tiny?38:22;const [tx,ty]=guideText(k,x,y);
   c.save();c.translate(tx,ty);
   if(!rain)c.scale(-1,1); // Keep the labels readable after projecting the snow scene.
   c.font='600 '+size+'px "Songti SC",serif';c.shadowColor='#041023';c.shadowBlur=8;
   c.strokeStyle='#061224cb';c.lineWidth=6;c.lineJoin='round';c.strokeText(title,0,0);
   c.fillStyle=col;c.fillText(title,0,0);c.restore();
  }
 }
 c.restore()
}
function effects(t,guides=true){
 poseScene(idleTime());
 c.clearRect(0,0,W,H);c.save();c.beginPath();
 // These paths lie just inside the upper edges of the physical rollers.
 if(rain){c.rect(112,42,1448,729)}
 else{c.moveTo(225,34);c.lineTo(1447,34);c.lineTo(1447,415);c.lineTo(1555,709);c.lineTo(117,709);c.lineTo(225,415)}
 c.closePath();c.clip();
 events=events.filter(e=>time-e.at<(e.kind==='flock'?6.1:4.5));
 traces=traces.filter(e=>time-e.at<7.2);
 if(!rain)snowFX(t,idleTime());
 c.globalAlpha=1;if(guides&&!drag)drawGuide();c.restore()
}
const sceneTime=()=>age<0?0:quiet?1:clamp(rain?age/5.42:story5()/sunriseLength);
let last=0;
function advanceSky(ts){
 if(!last||document.hidden){last=ts;return}
 const dt=clamp((ts-last)/1000,0,.12);
 time+=dt;if(rain&&!quiet)rainClock+=dt;
 last=ts
}
function tick(ts){
 if(!host)requestAnimationFrame(tick);
 if(!ready||document.hidden||dialog?.open){last=ts;return}
 if(quiet&&!drag&&ts-last<50)return;
 const dt=clamp((ts-last)/1000,0,.12);time+=dt;last=ts;
 const ease=1-exp(-dt*(drag?15:10));
 theta+=(target-theta)*ease;
 pitchView+=(pitchGoal-pitchView)*ease;
 if(!drag&&Math.abs(theta)<.00003)theta=0;
 if(!drag&&Math.abs(pitchView)<.00003)pitchView=0;
 lamp+=(Number(lit)-lamp)*(1-exp(-dt*5));gust+=(Number(windOn)-gust)*(1-exp(-dt*3));
 const storm=time-stormAt;
 weather=smooth(storm*1.5)*(1-smooth((storm-4.4)/2.6));
 flash=quiet?0:exp(-Math.pow((storm-.5)*5,2))*.53;
 if(!quiet&&rain)rainClock+=dt*(1+weather*.49);
 if(mist&&rain)mist.g.gain.setTargetAtTime(.049+.031*weather+.016*gust-.019*well,audio.currentTime,.2);
 if(age>=0)age+=dt;stormTick(dt);solsticeSounds();
 if(expires>0&&time>expires){expires=0;label()}
 while(queue.length&&queue[0].at<=time){
  const q=queue.shift();if(q.instrument==='bridge')playBridge(q.i,false);else playRiver(q.i,false);
 }
 const t=sceneTime();
 if(age>=0){let desired=t>=1?4:t>=(rain?.62:.541)?3:t>=(rain?.3:1.05/sunriseLength)?2:1;while(phase<desired)nextPhase(phase+1)}
 effects(t);render(t)
}

const main=document.querySelector('main'),portrait=matchMedia('(max-aspect-ratio:1/1)');
function isTurned(){return portrait.matches&&main.classList.contains('turn')}
function fit(){
 if(!portrait.matches)main.classList.remove('turn');
 $('full').setAttribute('aria-label',portrait.matches?(isTurned()?'还原':'横屏'):document.fullscreenElement?'退出全屏':'全屏')
}
if(!host){
$('full').onclick=async()=>{
 if(portrait.matches){main.classList.toggle('turn');fit();return}
 try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}
 catch(e){announce('当前窗口未开放全屏，可用浏览器放大画面')}
}
document.addEventListener('fullscreenchange',fit);portrait.addEventListener('change',fit);fit();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();drag=null;target=pitchGoal=0}});
if(!host){select();requestAnimationFrame(tick)}
