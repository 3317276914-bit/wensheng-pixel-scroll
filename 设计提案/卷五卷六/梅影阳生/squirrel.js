// 松鼠只在竹叶完全遮住它时换岸。相机转动时固定到脚下雪石或梅干的深度。
const nutTile=sprite(144,144,()=>{}),nutG=nutTile.getContext('2d');
const journeyTime=5.35;
let nutPose=null,onPlum=false,journeyAt=-50;
function sendSquirrel(){
 if(time-journeyAt<journeyTime)return;
 onPlum=!onPlum;
 journeyAt=time-(quiet?journeyTime:0);
 hover='';updateAccess();
 announce(onPlum?'竹影一动，松鼠上梅梢':'松鼠下树，钻回雪竹',quiet?2:journeyTime);
 if(quiet)return;
 const leave=onPlum?.49:journeyTime-2.19,enter=onPlum?1.53:journeyTime-.79;
 snowStart[+onPlum]=time+leave;snowStart[+!onPlum]=time+enter;
 const side=onPlum?1:-1;
 rustle(2020,.83,.13,leave,.67*side);
 rustle(2640,.86,.12,enter,-.67*side);
 for(const [j,at] of [2.39,3.13,3.83,4.51].entries()){
  rustle(920+j*80,.2,.067,onPlum?at:journeyTime-at,-.52)
 }
 note(onPlum?987:659,journeyTime-.22,.046,1.21,-.41*side)
}
function squirrelSite(s){
 const x=nutPose?.x??(onPlum?415:1321),y=nutPose?.y??(onPlum?261:620);
 return [s[0],s[1],x,y-20,s[4],s[5],s[6]]
}
function atSquirrel(x,y){
 return nutPose&&hypot(x-nutPose.x,y-nutPose.y+20)<42
}
// 路线按原画的树根、弯干与枝杈落点绘制。每一段先蹬足，再收爪。
const climbRoute=[
 [1.53,206,614],[1.99,233,532],[2.22,252,526],[2.56,292,503],
 [2.94,304,460],[3.21,336,436],[3.62,383,409],[3.94,386,372],
 [4.27,367,344],[4.59,378,307],[5.02,415,261]
];
function nutPath(u){
 const dir=onPlum?1:-1;
 if(u<.95){
  const q=clamp((u-.12)/.74),launch=smooth(q),hop=sin(PI*q);
  return {x:1321+107*launch,y:622+52*launch-33*hop,foot:620+48*launch,
   facing:q>0?dir:-1,hop,pounce:bellCurve((u-.11)/.08),climb:0}
 }
 if(u<climbRoute[0][0])return null;
 const [px,py]=posed(J.plum,415,261);
 if(u>=5.02)return {x:px,y:py,foot:534,facing:1,climb:0,hop:0,pounce:bellCurve((u-5.07)/.081)};
 const i=climbRoute.findIndex(p=>p[0]>u),[a,x0,y0]=climbRoute[i-1],[b,x1,y1]=climbRoute[i];
 const f=(u-a)/(b-a),q=.28*f+.72*smooth(f),leap=sin(PI*f),fall=1-smooth((u-2.53)/.43);
 const x=x0+(x1-x0)*q+(px-415)*smooth((u-4.6)/.42);
 const y=y0+(y1-y0)*q-(i===3?13:3)*leap+(py-261)*smooth((u-4.6)/.42);
 const climb=smooth((u-2.24)/.42)*(1-smooth((u-4.65)/.37));
 // 相邻两段共享拐点处的朝向，转过树干的弯处时头尾不跳帧。
 const angle=j=>Math.atan2(climbRoute[j][2]-climbRoute[j-1][2],climbRoute[j][1]-climbRoute[j-1][1]);
 const center=angle(i),before=i>1?angle(i-1):center,after=i+1<climbRoute.length?angle(i+1):center;
 const slope=center+.5*(before-center)*(1-smooth(f*2))+.5*(after-center)*smooth(2*f-1);
 return {x,y,foot:534+28*fall,facing:dir,hop:leap,pounce:0,climb,slope}
}
function drawClimber(g,T,p){
 const reach=p.hop,run=sin(T*18),dir=p.facing;
 // 在树皮上四足交替抓握，尾部反向跟随躯干的倾角。
 g.rotate(p.slope+(dir<0?PI:0));
 g.scale(2.2,2.2*dir);g.translate(0,-3);
 g.save();g.translate(-6,0);g.rotate(-.97+.22*reach+.09*sin(T*6));
 g.drawImage(brushTail,-13,-18);g.restore();
 for(const i of [-1,1]){
  g.fillStyle=fur.d;g.fillRect(-8+2*run*i,4*i-2,5,4);
  g.fillStyle=fur.y;g.fillRect(4+3*reach-i*run,4*i-1,5,3)
 }
 g.drawImage(haunch,-11,-5);
 g.save();g.rotate(PI/2);g.drawImage(chest,-6,-7-3*reach);g.restore();
 g.save();g.translate(8+3*reach,0);g.rotate(.21*run);g.drawImage(faceFur,-5,-8);g.restore()
}
function squirrel(T){
 const elapsed=clamp(time-journeyAt,0,journeyTime);
 const u=onPlum?elapsed:journeyTime-elapsed;
 const p=nutPose=nutPath(u);
 if(!p)return;
 const g=nutG;
 g.clearRect(0,0,144,144);g.save();g.imageSmoothingEnabled=false;
 g.translate(72,72);
 const {facing,hop,pounce,climb}=p;
 // 蹬上树干时从后足过渡到四爪之间的支点。
 g.translate(0,climb>.55?-18*(1-smooth((climb-.55)/.45)):0);
 if(climb>.55){drawClimber(g,T,p);g.restore();return}
 const sniff=quiet?0:bellCurve((T%5.4-2.38)/.37);
 const eating=onPlum&&u>=5&&time-journeyAt<journeyTime+1.85;
 g.globalAlpha=.39*(1-.87*hop);g.fillStyle='#374172';
 g.beginPath();g.ellipse(0,1,21,4,0,0,PI*2);g.fill();
 g.globalAlpha=1;g.scale(facing*2.35,2.35);
 g.save();g.translate(-4,-3);g.rotate(.12+.14*sin(T*2.7)+.26*sniff-.46*hop);
 g.drawImage(brushTail,-13,-18);g.restore();
 g.drawImage(haunch,-9,-10);
 g.save();g.rotate(.42*hop+.15*sniff+.21*pounce-.31*climb);
 g.translate(0,.44*sin(T*3.4)+1.54*pounce);g.drawImage(chest,-6,-14);
 g.save();g.translate(3,-13+1.45*sniff+(eating?.61*sin(T*19):0));g.rotate(.19*sniff-.15*hop+.09*sin(T*2.2));
 g.drawImage(faceFur,-6,-10);
 if(!quiet&&T%3.77>3.62){g.fillStyle=fur.o;g.fillRect(1,-4,3,2);g.fillStyle=fur.k;g.fillRect(1,-3,3,1)}
 g.restore();
 if(onPlum&&(u>1.5&&u<2.55||eating)){
  g.fillStyle='#8f1737';g.fillRect(5,-12,4,4);
  g.fillStyle='#f82838';g.fillRect(5,-12,3,3);
  g.fillStyle='#ffe2a1';g.fillRect(6,-12,1,1)
 }
 g.restore();g.restore()
}
