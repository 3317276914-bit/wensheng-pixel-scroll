const sunriseLength=7.06;
let runAt=-40,score5=0,solarPattern;
const story5=()=>age<0?-1:age<duration5?1.05*age/duration5:age-duration5+1.05;
function solsticeLens(){
 if(quiet||rain||age<0||done)return 0;
 const u=story5();
 return .036*smooth(u/1.08)*(1-smooth((u-1.08)/.51))-.007*bellCurve((u-1.64)/.23)+.022*bellCurve((u-3.83)/.91)
}
function beginSolstice(){
 runAt=time+duration5+.96;score5=waterBeat=0;clearRoute();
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
 const u=story5();
 while(score5<solsticeScore.length&&solsticeScore[score5][0]<=u){
  const [at,hz,vol,len]=solsticeScore[score5++];
  note(hz,0,vol,len,.62*sin(.88*at-.51));
  if(score5===1){rustle(158,2.48,.34);rustle(2600,1.43,.134,0,-.55)}
  if(score5===13){
   rustle(183,4.2,.39);rustle(1235,2.37,.126,.13);
   tone(196,.02,.23,4.9,.12,392,.67);tone(392,.02,.077,3.89,.17,784,.66)
  }
 }
 waterNotes()
}
function braid(g,x,y,r,a=0,col='#bd6121',stroke=1.23){
 g.save();g.translate(x,y);g.rotate(a);g.beginPath();
 for(let i=0;i<33;i++){
  const q=i/32,s=r*(1-q*.95),u=q*2.82*PI;
  g.lineTo(s*cos(u),s*sin(u))
 }
 g.strokeStyle=col;g.lineWidth=stroke;g.stroke();g.restore()
}
function burnish(x,y,rx,ry,alpha,heat='#ffc044'){
 if(alpha<.004||rx<=0||ry<=0)return;
 c.save();c.translate(x,y);c.scale(1,ry/rx);c.globalCompositeOperation='screen';
 glow(0,0,rx,alpha,heat);c.restore()
}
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
 lakeBloom(t,T);
 if(age<0)return;
 iceEmbroidery(t,T);
 drawFrost(traces);
 if(quiet)return;
 const p=story5();
 bloomingCrown(p-1.05);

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
