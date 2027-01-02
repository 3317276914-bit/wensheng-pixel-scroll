// 踏雪寻梅 · 影先寻梅。镜头坐标、湖面坐标与关节均以 1672×941 表示。
function createMirror(host,images,classic){
'use strict';
const W=1672,H=941,cv=host.canvas,PI=Math.PI,{sin,cos,exp,hypot}=Math;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=t=>(t=clamp(t),t*t*(3-2*t));
const rng=i=>{let r=sin(523.74*i+11)*36292;return r-Math.floor(r)};
const mode=new URLSearchParams(location.search).get('motion');
const quiet=mode==='off'||(mode!=='on'&&matchMedia('(prefers-reduced-motion:reduce)').matches);
const rain=true,endStreet=()=>{};
/*AUDIO*/
function sheet(w=W,h=H){
 const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')
}
const g=sheet(),sky=sheet(),screen=g.canvas,back=sky.canvas;
screen.dataset.seasonAir='';back.dataset.seasonSky='';
screen.style.cssText='pointer-events:none;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100%,177.77778dvh);height:auto;aspect-ratio:16/9';
back.style.cssText='pointer-events:none;position:absolute;inset:0;width:100%;height:100%;z-index:-1';
screen.hidden=back.hidden=true;
cv.after(screen);cv.before(back);
let skyCache="",time=0,age=-1,phase=0,last=0,ready=false,generation=0,progress=0,dye=-1,done=false;
let pressed=null,yaw=0,tilt=0,dx=0,dy=0,lit=true,shake=-50,sniff=-50;
let message='',until=0,score=0,seen=new Set(),secret=null,shine=-1,hover='',guide=false;
const t=()=>quiet?0:time,at=(start,len,p=age)=>smooth((p-start)/len),arc=(a,b)=>sin(PI*at(a,b));
const bloom=8.21,end=11.32;
let legs=[],reachHand,art=null,land=[],lake=[],nightIce,plum,body,face,robe,arm,child,cage,pole,over=sheet(),breeze=0;
const glow=(ctx,x,y,r,a,col='#ffc255',ratio=1)=>{
 if(a<.002||r<=0)return;
 ctx.save();ctx.translate(x,y);ctx.scale(1,ratio);ctx.globalCompositeOperation='screen';ctx.globalAlpha*=clamp(a);
 const h=ctx.createRadialGradient(0,0,0,0,0,r);h.addColorStop(0,'#fffee1');h.addColorStop(.22,col+'cf');h.addColorStop(1,col+'00');
 ctx.fillStyle=h;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()
};
function line(ctx,pts,w,col){
 ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(x,y);
 ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()
}
function oval(ctx,x,y,w,h,color,angle=0){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,2*PI);ctx.fill()
}
function sprite(i,x,y,w,h,path,removeBlue=false){
 const s=sheet(w,h);s.translate(-x,-y);s.clip(new Path2D(path));s.drawImage(art[i],0,0);
 if(removeBlue){
  const data=s.getImageData(0,0,w,h),p=data.data;
  for(let j=0;j<p.length;j+=4)p[j+3]*=smooth((p[j]+24-p[j+2])/49);
  s.putImageData(data,0,0)
 }
 return {im:s.canvas,x,y}
}
function puppet(){
 legs=[
 sprite(1,571,493,62,66,'M601 497L632 496L628 514L604 523L591 530L585 540L592 552L578 555L575 544L581 530L582 517L590 507Z'),
 sprite(1,616,500,42,54,'M625 500L654 505L636 527L650 550L637 551L620 529L623 515Z'),
 sprite(1,691,496,28,63,'M692 500L713 498L712 523L706 538L711 554L698 554L695 542L700 526Z'),
 sprite(1,712,495,25,61,'M712 504L731 500L726 523L727 540L734 551L721 551L717 539L719 524Z')
 ];
 reachHand=sprite(1,672,367,60,51,'M674 392L693 385L704 376L710 375L718 368L730 370L728 376L714 387L709 398L679 414Z');
 body=sprite(0,478,433,149,92,'M605 444L611 448Q620 466 640 467L635 497L613 517L591 518L562 517L551 516L540 521L527 517L501 522L497 508L496 492L487 497Q484 478 511 455L560 441Z');
 face=sprite(0,600,418,80,86,'M603 448Q627 414 654 424Q672 430 670 447L677 460Q675 472 659 467L653 472L645 499L612 497L606 477Z');
 robe=sprite(0,506,391,104,121,'M557 396L580 398L590 420L591 432L605 447L600 494L586 509L526 509L518 478L509 451L521 443L534 439L545 424Z');
 child=sprite(0,552,350,54,71,'M556 397L558 386L565 381L573 383L569 374L572 365L568 363L577 358L582 359L587 351L596 353L598 358L604 361L600 365L606 378L597 392L588 399L589 417L581 414L571 401Z');
 arm=sprite(0,560,397,66,43,'M564 413Q567 391 580 405L587 417L599 411L607 409L611 413L598 424L592 436L579 435Z');
 pole=sprite(0,416,356,151,46,'M419 365L441 359L477 360L542 382L561 387L555 396L455 379L422 376Z',true);
 cage=sprite(0,494,381,39,54,'M496 432L497 405L505 395L511 382L517 393L529 402L531 431Z',true);
 plum=sprite(0,680,221,46,45,'M693 237Q687 226 702 227L709 235Q723 232 719 246L712 250Q709 263 700 258Q689 261 686 251Q678 237 693 237Z',true)
}
// 将远景和镜面分离，山口不带入角色或行进中的残影。
function patch(ctx,src,from,to,fade=12){
 const [x,y,w,h]=to,p=sheet(w,h);p.drawImage(src,...from,0,0,w,h);
 p.globalCompositeOperation='destination-in';
 for(let i=0;i<2;i++){
  const length=i?h:w,d=Math.min(.45,fade/length),u=p.createLinearGradient(0,0,i?0:w,i?h:0);
  u.addColorStop(0,'#0000');u.addColorStop(d,'#000');u.addColorStop(1-d,'#000');u.addColorStop(1,'#0000');p.fillStyle=u;p.fillRect(0,0,w,h)
 }
 ctx.drawImage(p.canvas,x,y)
}
const icePath=new Path2D('M258 429L462 386L588 381L1080 381L1203 437L1391 450L1510 740H160Z');
function prepare(){
 puppet();
 land=[];lake=[];
 for(let i=0;i<2;i++){
  const s=art[i],ctx=sheet();ctx.drawImage(s,0,0);
  if(!i){
   patch(ctx,s,[640,334,112,85],[405,334,240,85],13);
   patch(ctx,s,[682,304,90,72],[766,304,166,72],14);
   patch(ctx,s,[668,386,81,111],[469,386,171,111]);
  }else{
   patch(ctx,s,[870,254,60,68],[757,254,119,68],10);
   patch(ctx,s,[862,298,62,27],[756,299,120,35],9);
   patch(ctx,s,[826,317,36,42],[728,313,104,46],12);
   patch(ctx,s,[839,313,20,21],[782,309,51,31],6);
   patch(ctx,s,[480,330,51,75],[535,330,115,75]);
   patch(ctx,s,[489,332,51,82],[618,337,106,78]);
   patch(ctx,s,[922,384,96,85],[530,384,259,85]);
  }
  const ice=sheet();ice.drawImage(s,0,0);
  // 选取同一行的水纹，重建行进路线下方的空白冰面。
  if(i===0){
   patch(ice,s,[685,380,89,189],[423,373,282,201],12);
   patch(ice,s,[680,519,95,91],[449,511,234,107],11);
   patch(ice,s,[994,484,114,73],[769,480,184,85],11);
   patch(ice,s,[666,536,120,84],[766,529,197,94],12);
   patch(ice,s,[723,574,62,39],[784,596,166,65],9);
   patch(ice,s,[978,539,41,47],[867,549,86,84],19);
  }else{
   patch(ice,s,[946,376,116,189],[521,371,278,199],14);
   patch(ice,s,[980,498,122,126],[530,514,270,161],16);
   patch(ice,s,[944,524,112,88],[523,614,270,136],16);
   // 近岸镜面由同一水平线的色与微波连续延伸，防止角色前进后露出重影。
   const pool=sheet(680,360);
   for(let y=0;y<360;y++){
    const Y=380+y;
    const sx=995+12*sin(y*.58)+3*cos(y*1.89);
    pool.drawImage(s,sx,Y,220,1,0,y,680,1);
    pool.fillStyle='rgba(34,45,96,'+(.49+.18*rng(y+128))+')';pool.fillRect(0,y,680,1)
   }
   const light=pool.createLinearGradient(0,0,680,0);
   light.addColorStop(0,'#36487b17');light.addColorStop(.52,'#2136757b');light.addColorStop(1,'#ffc78853');
   pool.fillStyle=light;pool.fillRect(0,0,680,360);
   pool.globalCompositeOperation='destination-in';
   const mist=pool.createLinearGradient(0,0,680,0);
   mist.addColorStop(0,'#0000');mist.addColorStop(.24,'#000');mist.addColorStop(.68,'#000');mist.addColorStop(.94,'#0000');
   pool.fillStyle=mist;pool.fillRect(0,0,680,360);
   const vert=pool.createLinearGradient(0,0,0,360);
   vert.addColorStop(0,'#0000');vert.addColorStop(.2,'#000');vert.addColorStop(.97,'#000');vert.addColorStop(1,'#0000');
   pool.fillStyle=vert;pool.fillRect(0,0,680,360);
   ice.drawImage(pool.canvas,202,380);
   glow(ice,842,433,194,.31,'#ff974d',.76)
  }
  if(i){glow(ctx,765,311,151,.35,'#ffad65',.56)}
  ctx.save();ctx.globalCompositeOperation='destination-out';
  for(const X of [0,W]){
   const fog=ctx.createRadialGradient(X,463,69,X,463,197);
   fog.addColorStop(0,'#000');fog.addColorStop(1,'#0000');
   ctx.fillStyle=fog;ctx.fillRect(X-200,262,400,410)
  }
  ctx.restore();
  cutScene(ctx,i);land.push(ctx.canvas);lake.push(ice.canvas)
 }
 const ni=sheet();ni.drawImage(lake[0],0,0);
 ni.save();ni.clip(icePath);
 const v=ni.createLinearGradient(0,414,0,744);
 v.addColorStop(0,'#0c1d4700');v.addColorStop(.17,'#172951');v.addColorStop(.46,'#283d70');v.addColorStop(1,'#18224a');
 ni.fillStyle=v;ni.fillRect(0,412,W,332);
 ni.globalCompositeOperation='screen';ni.globalAlpha=.114;
 for(let y=449;y<743;y+=2){
  const sy=400-(y-449)*1.15;
  ni.drawImage(land[0],0,sy,W,2.5,3*sin(y*.314),y,W,2)
 }
 ni.globalCompositeOperation='source-over';
 ni.globalAlpha=.28;
 for(let j=0;j<114;j++){
  const y=432+rng(j+538)*255;
  ni.fillStyle='#ffa779';ni.fillRect(832+(rng(313+j)-.5)*(744-y)*.77,y,4+21*rng(j+13),1.55)
 }
 for(let j=0;j<1500;j++){
  ni.globalAlpha=rng(j)*.14;
  ni.fillStyle=j%4?'#95b1ed':'#ffe4ba';ni.fillRect(210+1250*rng(j+91),466+284*rng(j+143),1+38*rng(j+44),.6+rng(j+22))
 }
 ni.globalAlpha=.34;
 for(let j=0;j<18;j++){
  let x=320+916*rng(j+738),y=476+247*rng(j+37),pts=[[x,y]];
  for(let k=0;k<12;k++){x+=(rng(j+88)>.5?1:-1)*(4+15*rng(k+j*4));y+=17*(rng(j+69*k)-.48);pts.push([x,y])}
  line(ni,pts,.87,'#c2dcff')
 }
 ni.restore();nightIce=ni.canvas;

}

// 蹄的支撑期在世界坐标保持不动，膝关节和飞节各自折转。主角和镜中角色共享骨架。
const actor=sheet(304,262),echo=sheet(304,262);
let entered=0;
function waiting(){
 const z=age<0?t():entered,fade=quiet?0:1-at(0,.56);
 const v=quiet?1:at(0,3.65,z),p=(z+5.6)%9.2;
 const bow=fade*at(1.15,.89,p)*(1-at(2.69,.85,p));
 const look=fade*at(4.32,.87,p)*(1-at(6.49,.83,p));
 const paw=fade*at(1.36,.5,p)*(1-at(2.47,.44,p));
 return {v,bow,look,paw,fade,slow:sin(PI*v)*fade}
}
function stepAt(u){
 const x=at(.23,1.95,u),z=at(6.24,1.54,u);
 const idle=waiting();
 return {lift:Math.max(idle.slow,sin(PI*x),sin(PI*z)),x:475+105*x+84*z-94*(1-idle.v)*(1-x)}
}
function piece(h,s,px,py,rot=0,x=0,y=0){
 h.save();h.translate(px+x,py+y);h.rotate(rot);h.drawImage(s.im,s.x-px,s.y-py);h.restore()
}
function leg(h,front,far,q,speed,paw){
 const p=(q+(front?.25:0)+(far?.5:0)+2)%1,r=clamp((p-.55)/.45);
 const reach=(p<.55?.275-p:-.275+smooth(r)*.55)*54*speed;
 const lift=sin(PI*r)*speed;
 const id=(front?2:0)+(far?1:0),leg=legs[id];
 const hip=[510,532,602,621][id],anchor=[608,633,704,722][id];
 h.save();h.translate(hip,502);
 if(front&&!far){h.rotate(-.43*paw);h.scale(1,1-.22*paw)}
 h.rotate(-Math.atan2(reach,48));h.scale(1,(1-.26*lift)/cos(Math.atan2(reach,48)));
 h.drawImage(leg.im,leg.x-anchor,leg.y-503);h.restore()
}
function rider(h,u,mirrored,flap){
 const idle=waiting(),{x,lift}=stepAt(u),extra=mirrored?at(2,1.92,u):0;
 const speed=mirrored?Math.max(lift,sin(PI*extra)):lift;
 const shift=x+278*extra,q=(shift-475)/54;
 const bounce=sin(q*4*PI)*3.25*speed+sin(t()*2.13)*(1.34+.8*idle.fade)+idle.bow*3;
 const gaze=Math.max(handLift(),at(5.58,1.16)*(1-.82*at(12.1,1.82))),dip=Math.max(1-cos(PI*at(.3,1.4)),0)*.5*(1-gaze);
 const sniffing=Math.max(0,1-(time-sniff)*.53)*sin((time-sniff)*4);
 h.clearRect(0,0,304,262);h.save();h.translate(-396,-313);
 for(let far of [true,false]){leg(h,false,far,q,speed,0);leg(h,true,far,q,speed,idle.paw)}
 h.translate(0,bounce);
 piece(h,body,563,481);
 piece(h,face,614,475, .44*idle.bow-.143*idle.look+.062*sin(t()*2.04)+.235*dip-.16*gaze+.168*sniffing+.06*speed*cos(q*PI*2));
 h.translate(0,bounce*.45);
 piece(h,robe,552,447,.012*sin(t()*2));
 const turns=-.37*idle.look+.157*idle.bow-.63*gaze+.084*dip+.025*sin(t()*1.76);
 piece(h,child,578,396,turns);
 const sw=.082*sin(t()*2.3)+.18*speed*sin(q*PI*2);
 piece(h,pole,554,391,.015*sin(t()*1.83));
 h.save();h.translate(512,383-1.1*sin(t()*1.83));h.rotate(sw);h.translate(-512,-383);
 if(flap<.25){oval(h,512,416,7,5,'#1a2237');oval(h,517,411,4,4,'#14203d')}
 piece(h,cage,512,385);
 h.strokeStyle='#ffca55';h.lineWidth=2;h.strokeRect(525,404,4+14*flap,21);h.restore();
 // 手臂随鸟起身，由肩到手腕伸出。
 h.save();h.translate(574,409);h.rotate(-.37*gaze-.07*speed-.24*idle.look+.19*idle.bow);h.scale(1+.19*gaze,1);
 h.drawImage(arm.im,arm.x-574,arm.y-409);h.restore();
 h.save();h.globalAlpha=gaze;h.drawImage(reachHand.im,579,381);h.restore();
 h.restore();
 return shift
}
function reflection(x,amount,source,ghost){
 const height=.638+.116*amount;
 g.save();g.clip(icePath);
 for(let j=0;j<235;j+=2){
  const y=552+j*height,z=sin(j*.64+3*t())+sin(j*.19-2*t());
  g.globalAlpha=(.59+.41*amount)*(1-j/(575+420*amount))*(1-.1*sin(j*4+t()))*ghost;
  g.drawImage(source,0,238-j,304,2,x-184+z*(.31+(2.17-1.68*amount)*j/233),y,304,height*2+.63)
 }
 g.restore()
}
function position(a){
 const sec=(a-5.32);
 const bez=(v,A,B,C,D)=>[0,1].map(i=>A[i]*(1-v)**3+3*B[i]*v*(1-v)**2+3*C[i]*v*v*(1-v)+D[i]*v**3);
 if(sec<1.48)return bez(clamp(sec/1.48),[515,413],[542,195],[756,491],[938,593]);
 if(sec<2.89)return bez(smooth((sec-1.48)/1.41),[938,593],[1161,438],[888,255],[739,249]);
 return bez(smooth((sec-3.04)/1.13),[739,249],[660,310],[765,347],[810,296])
}
function magpie(x,y,scale,dir,wing,lean,flower){
 g.save();g.translate(x,y);g.scale(scale*dir,scale);g.rotate(lean);g.lineCap='round';
 function feather(path,color){g.fillStyle=color;g.fill(new Path2D(path))}
 function wings(far){
  g.save();g.translate(-1,-4);g.scale(far?.76:1,wing*(far?1.35:1));
  g.rotate(far?.19:-.18);
  feather('M8 0Q0 -24 -38 -61L-30 -42L-46 -56L-35 -36L-51 -45L-37 -29L-49 -34Q-35 -11 -10 -1Z',far?'#273454':'#101f3c');
  feather('M3 -1L-10 -22L-33 -40L-22 -24L-38 -28Q-23 -9 3 -1',far?'#7897a9':'#e7e9df');
  for(let i=0;i<5;i++)line(g,[[0,-4],[-33-i*2,-51+6*i]],1.1,'#5683aa');
  g.restore()
 }
 wings(true);
 feather('M-13 0L-85 25L-63 26L-24 13L-64 30L1 9Z','#0a2444');
 line(g,[[-18,6],[-73,25]],3,'#227398');
 oval(g,0,0,25,12,'#142037',-.31);oval(g,4,5,18,7,'#fff1c9',-.28);wings(false);
 oval(g,19,-8,10,10,'#0e1a30');oval(g,22,-10,1.6,1.6,'#ffd378');
 feather('M26 -10L42 -8L27 -5Z','#713c1f');
 if(flower){line(g,[[37,-8],[49,-9]],1.5,'#824211');flowerAt(g,51,-10,12,.3,1)}
 g.restore()
}
function flowerAt(h,x,y,r,a,o){
 h.save();h.globalAlpha*=clamp(o);h.translate(x,y);h.rotate(a);
 h.drawImage(plum.im,-r*1.17,-r*1.09,2.26*r,2.26*r);h.restore()
}
function ringAt(x,y,r,alpha,color='#ffde99'){
 g.save();g.strokeStyle=color;g.globalAlpha=clamp(alpha);g.lineWidth=1.55;g.beginPath();g.ellipse(x,y,r,r*.214,0,0,2*PI);g.stroke();g.restore()
}
function snow(h,near,day){
 const z=t();
 for(let i=near?0:122;i<(near?122:335);i++){
  const k=rng(i+177),speed=near?64+48*k:18+40*k;
  const y=(rng(i+43)*767+speed*z)%767,x=(W*1.3+rng(i+3)*W-(z*speed*.36)%W+18*sin(i+z*1.7))%W;
  const a=smooth(y/94)*smooth((737-y)/115)*(.41+.49*k)*(1-day*.81);
  if(a<.01)continue;
  h.globalAlpha=a;
  oval(h,x,y,near?1.3+1.8*k:.6+1.2*k,near?1.7+k:1,'#edf9ff');
  if(near&&i%6===0)glow(h,x,y,11,.38,'#c6e7ff')
 }
 h.globalAlpha=1
}

function camera(foot){
 // 同一地面投影，立景以落脚线决定深度。相机只在视线追鸟时轻轻靠近。
 const y=foot??615,a=yaw*.137,C=cos(a),S=sin(a),scale=quiet?1:1+.037*arc(1.8,4.6)+.023*arc(6.27,2.9);
 g.translate(836,506);g.scale(scale,scale);g.translate(0,109);
 g.transform(C,-.36*S,foot==null?S/.36:0,foot==null?C+.082*tilt:1,(y-615)*S/.36,(y-615)*(C+.082*tilt));
 g.translate(-836,-y)
}
function withPlane(foot,paint){
 g.save();camera(foot);paint();g.restore()
}
function setSky(d){
 const aspect=host.wide?cv.parentElement.clientWidth/cv.parentElement.clientHeight:W/H;
 const w=Math.min(3600,Math.max(W,Math.round(H*aspect))),h=Math.min(3800,Math.max(H,Math.round(W/aspect)));
 if(back.width!==w)back.width=w;if(back.height!==h)back.height=h;
 const key=w+':'+h+':'+Math.round(d*100);
 if(skyCache===key)return;skyCache=key;
 const left=(w-W)/2,top=(h-H)/2;
 sky.save();sky.fillStyle='#040e24';sky.fillRect(0,0,w,h);sky.translate(left,top);
 // 远天在开卷与交互时共用，左右延展夜色。
 function skyPart(im,a){
  if(!a)return;sky.globalAlpha=a;
  sky.drawImage(im,0,0,W,454,0,0,W,454);
  if(left>0){
   sky.drawImage(im,0,0,4,454,-left,0,left+.4,454);
   sky.drawImage(im,W-4,0,4,454,W-.5,0,left+1,454)
  }
 }
 skyPart(planes[0].heaven,1);skyPart(planes[1].heaven,d);
 sky.globalAlpha=1;
 const edge=sky.createLinearGradient(0,317,0,454);edge.addColorStop(0,'#08142a00');edge.addColorStop(1,'#040e24');
 sky.fillStyle=edge;sky.fillRect(-left,317,w,167);
 if(top>0){const f=sky.createLinearGradient(0,0,0,86);f.addColorStop(0,'#09152b');f.addColorStop(1,'#09152b00');sky.fillStyle=f;sky.fillRect(-left,-1,w,89)}
 sky.restore()
}
function dawnWash(s,src,x,y,r,blur){
 s.save();s.clearRect(0,0,W,H);s.drawImage(src,0,0);
 s.globalCompositeOperation='destination-in';const l=s.createRadialGradient(x,y,Math.max(0,r-blur),x,y,r);
 l.addColorStop(0,'#fff');l.addColorStop(1,'#fff0');s.fillStyle=l;s.fillRect(0,0,W,H);s.restore()
}
// 远天、山脊、对岸、亭岛和梅树分别取景。天幕不保留近景的第二份轮廓。
const planes=[];
function cutScene(ctx,day){
 const h=460,src=ctx.canvas;
 const peak=sheet(W,h),hill=sheet(W,h),hut=sheet(W,h),tree=sheet(W,h),heaven=sheet(W,h);
 const srcPixels=ctx.getImageData(0,0,W,h),p=srcPixels.data;
 const empty=heaven.createImageData(W,h),data=empty.data;
 // 从无遮挡的天隙取同高处的色彩。远山从山口向两侧续出，填补转动后露出的部分。
 for(let y=0;y<h;y++){
  const Y=Math.min(y,280),row=Y*W;
  for(let x=0;x<W;x++){
   const j=4*(y*W+x),edge=x<836?32:W-40;
   const mix=smooth(Math.abs(x-810)/810),a=4*(row+edge+(x%21)),b=4*(row+589+(x%13));
   for(let k=0;k<3;k++)data[j+k]=p[a+k]*mix+p[b+k]*(1-mix);
   data[j+3]=255
  }
 }
 heaven.putImageData(empty,0,0);
 const base=sheet(W,h);
 base.filter='blur(12px)';base.drawImage(heaven.canvas,0,0);base.filter='none';
 const feather=(c,path,soft,source=src)=>{
  const mask=sheet(W,h);mask.filter='blur('+soft+'px)';mask.fill(new Path2D(path));
  c.save();c.drawImage(mask.canvas,0,0);c.globalCompositeOperation='source-in';c.drawImage(source,0,0);c.restore()
 };
 // 月牙及画幅两侧原有星空保留在最远处。
 heaven.drawImage(base.canvas,0,0);
 const stars=sheet(W,h);
 feather(stars,'M-60 -60H1740V262L1500 257L1480 88L694 36L614 195L534 183L472 135L363 79L136 102L117 260H-60Z',13);
 heaven.drawImage(stars.canvas,0,0);
 if(!day){
  const moon=sheet(W,h);feather(moon,'M488 96H570V176H488Z',6);heaven.drawImage(moon.canvas,0,0)
 }
 for(let j=0;j<105;j++){
  const x=164+1314*rng(j+287),y=56+174*rng(j+160);
  oval(heaven,x,y,.45+rng(j),.45+rng(j),'#d9eaff94')
 }
 // 雪峰只在这一层取一次。以树线为界，山脚下延用雾色，不复制对岸或水纹。
 const treeLine=day?[[510,335],[615,340],[715,351],[777,365],[846,375],[936,376],[1000,365],[1080,355],[1150,343]]
                   :[[510,337],[625,352],[743,359],[849,370],[953,364],[1090,349],[1150,341]];
 function boundary(x){
  const i=treeLine.findIndex(([a])=>a>=x);
  if(i<=0)return treeLine[i===0?0:treeLine.length-1][1];
  const [a,b]=treeLine[i-1],[c,d]=treeLine[i];
  return Math.round(b+(x-a)*(d-b)/(c-a))
 }
 const range=sheet(W,h);
 // 从画幅两端向山口延展原本的暗岭，保持天空和山势连续。
 for(const [sx,sw,tx,tw] of [[0,142,0,820],[1503,169,820,852]]){
  range.drawImage(art[day],sx,293,sw,164,tx,293,tw,164)
 }
 // 天光和山麓的薄雾填满俯仰时山与岸之间的空隙。
 const horizon=range.createLinearGradient(0,293,0,306);
 horizon.addColorStop(0,'#0000');horizon.addColorStop(1,'#000');
 range.save();range.globalCompositeOperation='destination-in';range.fillStyle=horizon;range.fillRect(0,0,W,h);range.restore();
 const haze=sheet(W,h),light=haze.createLinearGradient(0,237,0,435);
 const stops=day?['#745584','#bf849d','#f7bd9e','#ce93a1','#a78eae','#5e618e','#303c64']:['#414d84','#716896','#e3a08e','#737db3','#858fcd','#535f93','#2b406e'];
 for(const [i,a] of [0,.18,.32,.48,.62,.83,1].entries())light.addColorStop(a,stops[i]);
 haze.fillStyle=light;haze.fillRect(0,237,W,200);
 fadeSides(haze,363,664,1025,1310);
 range.drawImage(haze.canvas,0,0);
 const summit=sheet(W,h);summit.drawImage(src,0,0);
 if(day){
  patch(summit,src,[1003,348,28,19],[1038,348,30,19],5);
  patch(summit,src,[899,293,31,24],[940,286,36,32],7)
 }
 const central=sheet(W,h);
 // 上缘绕开梅梢，左右绕开亭岛的石壁和梅树的根部。
 const edge=day?'M521 269L554 274L587 307L633 318L702 320L745 309L845 253L950 277L1062 295L1138 298L1144 387H559L541 323Z'
               :'M526 272L697 260L750 288L841 283L929 274L1069 287L1155 297L1140 387H558L537 317Z';
 feather(central,edge,2,summit.canvas);
 // 山口两侧及山脚的雾气只衔接颜色，不再混入第二道山脊。
 function fadeSides(c,left,start,end,right){
  const grad=c.createLinearGradient(left,0,right,0);
  grad.addColorStop(0,'#0000');grad.addColorStop((start-left)/(right-left),'#000');
  grad.addColorStop((end-left)/(right-left),'#000');grad.addColorStop(1,'#0000');
  c.save();c.globalCompositeOperation='destination-in';c.fillStyle=grad;c.fillRect(0,0,W,h);c.restore()
 }
 function soften(c,top,reverse=false){
  const mask=sheet(W,h);
  for(let x=370;x<1278;x++){
   const y=top(x),r=reverse?14:22;
   const grad=mask.createLinearGradient(0,y-r,0,y);
   grad.addColorStop(0,reverse?'#000':'#0000');grad.addColorStop(1,reverse?'#0000':'#000');
   mask.fillStyle=grad;mask.fillRect(x,0,1,h)
  }
  c.save();c.globalCompositeOperation='destination-in';c.drawImage(mask.canvas,0,0);c.restore()
 }
 soften(central,boundary,true);
 fadeSides(central,538,608,1077,1144);
 // 渐变仅覆盖山巅之上的空白，不用山体来填补天空。
 central.save();central.globalCompositeOperation='destination-in';
 const air=central.createLinearGradient(0,day?271:263,0,day?311:292);
 air.addColorStop(0,'#0000');air.addColorStop(1,'#000');
 central.fillStyle=air;central.fillRect(0,0,W,h);central.restore();
 range.drawImage(central.canvas,0,0);
 range.save();range.globalCompositeOperation='destination-in';
 const fade=range.createLinearGradient(0,257,0,455);
 fade.addColorStop(0,'#0000');fade.addColorStop(.15,'#000');fade.addColorStop(.6,'#000');fade.addColorStop(1,'#0000');
 range.fillStyle=fade;range.fillRect(0,0,W,h);range.restore();
 peak.drawImage(range.canvas,0,0);
 // 对岸独立裁切。底部接湖面，左右收在近岸岩石背后。
 const coast=sheet(W,h);coast.drawImage(src,0,0);
 if(day){
  patch(coast,src,[732,359,43,32],[704,359,36,32],6);
  patch(coast,src,[1003,348,28,19],[1038,348,30,19],5)
 }
 // 右岸伸出的红梅归入树层。
 patch(coast,src,[1082,340,44,43],[1125,336,81,53],7);
 for(let x=364;x<1280;x++){
  const y=boundary(x);
  const X=x<520?520+(x-520)*.53:x>1115?1115+(x-1115)*.76:x;
  const bottom=Math.round(397+Math.max(0,545-x)*.15+Math.max(0,x-1040)*.21);
  hill.drawImage(coast.canvas,Math.round(X),y,1,bottom-y,x,y,1,bottom-y)
 }
 soften(hill,x=>boundary(x)+21);
 fadeSides(hill,377,551,1100,1210);
 // 在树冠外沿用局部色差提取细枝和雪粒，树干与亭身保持实心。
 const detail=ctx.getImageData(0,0,W,h),rgba=detail.data;
 for(let y=65;y<453;y++)for(let x=101;x<1518;x++){
  if(y>283){
   const j=(y*W+x)*4;
   // 树根和松石之外留出天隙，轮廓按离岸距离淡出。
   if(x>1292&&y<375){
    const foliage=smooth((y-317-Math.max(x-1370,0)*.75)/14);
    const trunk=1-smooth((x-1292-.7*(y-292))/51);
    rgba[j+3]*=Math.max(foliage,trunk,1-smooth((y-283)/14))
   }
   if(x<284&&y>292){
    const stones=smooth((y-304-Math.max(240-x,0)*.61)/16);
    rgba[j+3]*=Math.max(stones,smooth((x-220)/64),1-smooth((y-292)/19))
   }
   if(x<570&&x>Math.max(245-(y-314)*.9,174))continue;
   if(x>1120&&x<1353+(y-308)*.65&&y>300)continue;
   if(x<570||x>1290){
    // 岸外只保留竹叶与岩石，剔除画中相邻的远山、卷杆。
    rgba[j+3]*=smooth((p[j]+p[j+1]+p[j+2]-179)/96);
    if(y>=432&&(x<298||x>1390))rgba[j+3]=0;
    continue
   }
  }
  const j=(y*W+x)*4;
  if(y<211&&p[j]>117&&p[j+1]>111&&Math.abs(p[j+2]-p[j])<47&&p[j+2]>=p[j]){
   let dark=0;
   for(const step of [5,-5,5*W,-5*W])if(p[j+step*4]<58)dark++;
   if(dark===4){rgba[j+3]=0;continue}
  }
  let contrast=0;
  for(const off of [-4,4,-W*4,W*4]){
   const q=j+off*4;
   contrast=Math.max(contrast,Math.abs(p[j]-p[q])+Math.abs(p[j+1]-p[q+1])+Math.abs(p[j+2]-p[q+2]))
  }
  const insideHut=x>294&&x<450&&y>207;
  const clearSky=(x<200&&y<227)||(x>1296&&y<156)||(x>570&&x<708&&y<198)
   ||(x>1330&&y<205&&(!day||p[j]<70))||(x<198&&y<256)||(x>556&&x<755&&y<196&&p[j]<75)
   ||(x>1380&&y>296)||(x<178&&y>284);
  rgba[j+3]*=clearSky?0:insideHut?1:smooth((contrast-29)/57)
 }
 // 对比度判断会把雪线当成积雪。沿下垂的梅枝和松亭石阶再裁一次。
 for(let y=260;y<=377;y++)for(let x=108;x<1460;x++){
  const j=4*(y*W+x);
  if(x<563){
   if((x<234&&y<318&&y>288)||(x<196&&y>264&&y<330))rgba[j+3]=0;
   if(x<269&&y>=283&&y<313&&p[j+2]>p[j]+15)rgba[j+3]*=smooth((p[j+2]-139)/58);
   if(x>452&&y<290&&y>268)rgba[j+3]=0;
   if(x>453&&y>=290&&y<303&&x>488+(y-290)*2.6)rgba[j+3]=0;
  }
  if(x>=562&&x<1014&&y>262){
   const red=p[j]>p[j+1]*1.38&&p[j]>p[j+2]*1.15;
   const dark=p[j+1]<79&&p[j+2]<94;
   const outside=day?(x<598||(y>293&&p[j+1]>130)):(y>287||(x<742&&y>264));
   if(outside||(!red&&!dark))rgba[j+3]=0;
  }
  if(x>1316&&y>266&&y<318&&p[j+2]>p[j]+12)rgba[j+3]=0;
  if(x>1288&&y>277&&y<315&&p[j+2]>p[j]+12)rgba[j+3]*=smooth((y-289-(x-1288)*.55)/8);
  if(x<255&&y>291&&y<318)rgba[j+3]*=smooth((x-229)/18);
  if(x>1120&&x<1188&&y>289&&y<327)rgba[j+3]=0;
  if(x>1120&&x<1248&&y>326&&y<378&&x<1200+1.36*(y-326)){
   const twig=p[j]>1.13*p[j+1]&&p[j]>p[j+2]*.94;
   if(!twig)rgba[j+3]=0;
  }
 }
 const wood=sheet(W,h);wood.putImageData(detail,0,0);
 feather(hut,'M111 415L124 218L206 106L355 89L386 130L470 146L568 231L563 262L462 272L449 291L480 291L488 295L504 295L526 306L531 320L545 331L548 341L487 361L436 373L451 404L398 410L348 418L280 435L247 450Z',1.3,wood.canvas);
 feather(tree,'M561 187L722 113L998 54L1317 64L1480 169L1464 266L1385 303L1500 411L1472 444L1391 449L1100 427L1143 417L1167 392L1188 391L1210 375L1124 375L1135 327L1226 334L1196 310L1187 290L1147 281L1110 290L1071 278L1055 258L1000 276L957 282L937 254L868 248L742 322L580 322Z',1.15,wood.canvas);
 planes.push({heaven:heaven.canvas,peak:peak.canvas,hill:hill.canvas,hut:hut.canvas,tree:tree.canvas})
}
const morningEdge=sheet(W,460);
function landscape(key,d){
 const night=planes[0][key],morning=planes[1][key];
 if(d===0||d===1){g.drawImage(d?morning:night,0,0);return}
 if(key==='hut'){
  g.drawImage(night,0,0);g.globalAlpha=d;g.drawImage(morning,0,0);g.globalAlpha=1;return
 }
 // 晨光从日出的位置向两边推开，仅在光沿内过渡。两侧同一位置只有一套山形。
 const r=d*968,edge=morningEdge;
 const wash=edge.createRadialGradient(878,331,Math.max(0,r-70),878,331,r+.01);
 wash.addColorStop(0,'#fff');wash.addColorStop(1,'#fff0');
 function expose(c,im,op){
  c.save();c.clearRect(0,0,W,460);c.drawImage(im,0,0);
  c.globalCompositeOperation=op;c.fillStyle=wash;c.fillRect(0,0,W,460);c.restore()
 }
 expose(edge,night,'destination-out');
 expose(over,morning,'destination-in');
 edge.save();edge.globalCompositeOperation='lighter';edge.drawImage(over.canvas,0,0);edge.restore();
 g.drawImage(edge.canvas,0,0);
 if(key==='peak'){
  const strength=.72*at(0,.06,d)*(1-at(.34,.19,d));
  for(const x of [878-r+35,878+r-35])glow(g,x,328,97,strength,'#ffd39a',.9)
 }
}
function crown(){
 const fall=time-Math.max(shake,secret?.landed??-50);
 const sway=quiet?0:.0036*breeze+.015*sin(fall*15)*exp(-3*fall)+.011*sin((age-bloom)*14)*exp(-2*Math.abs(age-bloom));
 g.translate(1409,436);g.transform(1+.052*yaw,0,-.086*yaw,1,0,0);g.rotate(sway);g.translate(-1409,-436)
}
function terrain(d){
 // 天际线不随卷面倾倒。远山缓移，对岸逐渐进入地面透视。
 g.save();g.translate(-18*yaw,-9*tilt);g.translate(836,310);g.scale(1.04,1);g.translate(-836,-310);
 landscape('peak',d);g.restore();
 withPlane(null,()=>{
  g.clip(new Path2D('M234 424H1432L1590 739Q1613 793 1541 793H133Q64 793 81 737Z'));g.drawImage(art[0],0,424,W,375,0,424,W,375)
 });
 withPlane(389,()=>landscape('hill',d));
 withPlane(405,()=>{
  g.translate(250,433);g.transform(1-.035*yaw,0,.052*yaw,1,0,0);g.translate(-250,-433);
  landscape('hut',d);
  if(lit)glow(g,365,291,108,.16+.04*sin(t()*3),'#ff9626');
  else{g.fillStyle='#141833c9';g.fillRect(303,254,118,81)}
 });
 withPlane(434,()=>{
  crown();
  const reveal=at(bloom-.1,1.98);
  if(reveal<1)g.drawImage(planes[0].tree,0,0);
  if(reveal>0&&reveal<1){
   dawnWash(over,planes[1].tree,694,248,1+reveal*1024,193);g.drawImage(over.canvas,0,0)
  }else if(reveal)g.drawImage(planes[1].tree,0,0)
 })
}

function iceArt(d){
 g.save();g.clip(icePath);
 g.drawImage(nightIce,0,0);
 const arrival=at(3.7,1.9),fade=at(7.45,2.91);
 if(arrival>0){
  if(arrival<1){
   dawnWash(over,lake[0],968,609,1+arrival*976,112);g.drawImage(over.canvas,0,0)
  }else g.drawImage(lake[0],0,0)
 }
 if(fade){g.globalAlpha=fade;g.drawImage(lake[1],0,0);g.globalAlpha=1}
 if(!quiet){
  const z=t();
  for(let i=0;i<119;i++){
   const y=398+321*rng(93+i),x=(i%4===0?860+(rng(i)-.5)*(y-246):241+1181*rng(i))+7*sin(z*1.2+i);
   g.globalAlpha=(.14+.14*sin(z*2.1+3*i))*(.4+d*.48);g.fillStyle=i%4?'#e3eaff':'#fff3af';
   g.fillRect(x,y,8+22*rng(i+19),1.4)
  }
  g.globalAlpha=1
 }
 if(arrival&&!quiet&&fade<1){
  for(let i=0;i<62;i++){
   const u=rng(i+22),x=457+856*u,y=708-196*u*u+21*sin(i*2.36),l=sin(PI*(t()*.58+i));
   glow(g,x,y,15+11*u,arrival*(1-fade)*.45*l*l,'#ff7843')
  }
 }
 for(let i=0;i<9;i++){
  const x=330+i*41,y=507+45*sin(i*.208)+(i%2?6:-4);
  if(x>stepAt(age).x-71)break;
  if(!d){oval(g,x,y,5,2,'#9aaad3');continue}
  g.save();g.translate(x,y);g.scale(1,.57);flowerAt(g,0,0,9,1+i,.8*d);g.restore()
 }
 if(age>2&&age<5.62){
  for(let j=0;j<8;j++){
   const u=age-2-.232*j;
   if(u<0||u>1.99)continue;
   const x=597+278*at(0,1.92,.232*j),y=551-3*(j%2);
   ringAt(x,y,12+u*52,.74*(1-u/2));glow(g,x,y,36,.4*(1-u/2),'#fdcb70',.25)
  }
 }
 flock(true);
 g.restore()
}
function petals(d){

 if(quiet)return;
 for(let i=0;i<144;i++){
  const born=(age-bloom)-rng(i)*1.1,again=time-shake-rng(i)*.88;
  const p=Math.min(born>=0?born:90,again>=0?again:90)/(1.54+2.19*rng(265+i));
  if(p<=0||p>=1)continue;
  const x=672+695*rng(i+181)-219*p+59*p*sin(i+7*p),y=141+115*rng(i+26)+420*p*p;
  const a=sin(PI*p)*smooth((735-y)/67);
  g.save();g.translate(x,y);g.rotate(i+8*p);g.globalAlpha=a;
  if(i%3===0&&age>bloom){g.scale(1,.24+.8*Math.abs(sin(i+12*p)));oval(g,0,0,4+i%7,3+i%4,'#bc1631');oval(g,-1,1,3+i%7,2,'#ff675c')}
  else{
   const r=1+5*rng(i+92);oval(g,0,0,r,r*.75,'#eef7ff');glow(g,0,0,r*3,.3,'#dbedff')
  }
  g.restore()
 }
 if(d>.8)for(let j=0;j<12;j++){
  const u=(t()*.15+rng(j))%1;
  g.save();g.globalAlpha=.85*sin(PI*u);oval(g,716+582*rng(j+16)-u*223,159+u*481,6,1+2*Math.abs(sin(j+u*12)),'#ec3650',j+u*5);g.restore()
 }
}

// 叩雪听梅。三个花心随树移动，鸟脚落在各自下方的横枝。
const tips=[[701,249,736,244,587],[952,166,982,182,784],[1325,230,1282,246,988]];
const twig=i=>'twig'+i;
const hand=[719,375],nest=[1104,212];
function nextTap(){
 if(!done)return 'ice';
 if(!secret||secret.home)return 'cage';
 const i=tips.findIndex((_,i)=>!secret.visited.has(i)&&!secret.queue.includes(i)&&secret.to!==i);
 return i<0?'':twig(i)
}
function summon(){
 if(secret&&secret.end!==null&&!secret.home)return;
 if(secret&&!secret.home){announce('轻点发亮的梅花，引鹊落枝');return}
 const v=clamp((age-9.65)/4.3);
 const start=secret?hand:v<.93?[810+463*v,296-221*v+29*sin(PI*v*2)]:[588,401];
 secret={queue:[],visited:new Map(),from:start,pos:start,to:null,end:null,home:false,dir:1,started:time};
 guide=false;host.hideHints();host.pins();hop(-1);announce('轻点三处梅花，听鹊叩雪',2.2)
}
function hop(i){
 const s=secret;
 s.from=s.pos;s.to=i;s.depart=time;
 s.goal=i===-2?hand:i===-1?nest:tips[i].slice(2,4);
 const delta=s.goal[0]-s.from[0];
 s.dir=delta>0?1:-1;s.duration=quiet?0:i===-2?1.58:.42+Math.abs(delta)*.00088;
 if(!quiet)rustle(1470,.39,.082,0,s.from[0]/836-1);
 if(quiet)advance()
}
function choose(i){
 const s=secret;
 if(!s||s.end!==null||s.queue.includes(i)||s.to===i)return;
 if(s.visited.has(i)){twitter(tips[i][0]/836-1);return}
 s.queue.push(i);note(tips[i][4]*2,0,.043,.55,tips[i][0]/836-1);
 if(s.to===null)hop(s.queue.shift())
}
function advance(){
 const s=secret;
 if(!s||s.home)return;
 if(s.to!==null&&time-s.depart>=s.duration){
  const i=s.to;s.to=null;s.pos=s.goal;s.landed=time;
  if(i===-2){s.home=true;twitter(-.14);host.pins();announce('喜上眉梢，鹊归掌心',3);return}
  if(i>=0){
   const [x,,,,f]=tips[i],pan=x/836-1;
   s.visited.set(i,time);
   rustle(2890,.81,.13,0,pan);note(f,0,.101,2,pan);
   tone(f*2.8,.14,.041,.24,pan,f*3.6,.035);tone(f*3.3,.29,.036,.19,pan,f*2.6,.033);
   if(s.visited.size===tips.length){
    s.end=time;guide=false;host.hideHints();announce('一枝春动，群鹊来朝',3.8);
    if(!quiet){
     twitter(.52,.41);twitter(-.54,1.23);
     for(const [j,f] of [294,440,587,784,988,1175,1568].entries())note(f,.11+j*.135,.082,3,.6-j*.19)
    }
   }else announce(s.visited.size===1?'一枝雪落，另两枝在等它':'还有一枝梅未醒',1.5)
   host.pins()
  }
 }
 if(s.to!==null)return;
 if(s.end!==null){if(quiet||time-s.end>=1.95)hop(-2)}
 else if(s.queue.length&&(quiet||time-s.landed>.13))hop(s.queue.shift())
}
function handLift(){
 if(!secret)return 0;
 return secret.home?1:secret.end===null?0:at(1.81,1.27,time-secret.end)
}
function snowBough(i){
 const [x,y]=tips[i],s=secret,hit=s.visited.get(i),z=t();
 const lit=hit!==undefined,u=lit?time-hit:0,pulse=.5+.5*cos(z*3.74-i*1.7);
 const bright=s.to===i||s.queue.includes(i)||hover===twig(i);
 const a=lit?quiet?0:1-at(.28,.93,u):bright?1:.32+.56*pulse;
 glow(g,x,y,lit?103:65,a*.95,'#ffad28');
 if(!lit||a>0){
  g.save();g.translate(x,y);g.rotate(.08*sin(z*1.7+i));
  g.strokeStyle='#fff7b3';g.lineWidth=2;g.globalAlpha=.42+.57*a;
  const r=19+5*a+(lit?23*u:0);
  if(lit)g.globalAlpha=a;
  for(let k=0;k<5;k++){
   g.rotate(PI*.4);g.beginPath();g.moveTo(-.59*r,-.74*r);
   g.bezierCurveTo(-r,-1.61*r,r,-1.61*r,.59*r,-.74*r);g.stroke()
  }
  g.restore()
 }
 flowerAt(g,x,y,lit?24+7*a:17+4*a,.2*i,lit?.9:.8);
 glow(g,x,y,16,.58+.41*a);
 if(!lit||u>2.5||quiet)return;
 for(let k=0;k<44;k++){
  const r=rng(k+43*i),v=u-r*.32;
  if(v<0)continue;
  const p=x+(rng(k+57)-.5)*131-27*v+16*sin(v*3+k),q=y+9+v*v*(58+105*r)+r*19;
  if(q>468)continue;
  g.save();g.globalAlpha=(1-at(.65,1.45,v))*(1-at(386,80,q))*.95;
  if(k%9===0)flowerAt(g,p,q,5+3*r,k+v*3,.97);
  else oval(g,p,q,1.3+3*r,1+2.7*r,'#ecf6ff',k);
  g.restore()
 }
}
function flock(reflect){
 if(!secret||secret.end===null||quiet)return;
 const u=time-secret.end;
 if(u>4.8)return;
 for(let i=0;i<13;i++){
  const v=(u-.096*i-rng(i)*.34)/(2.36+.73*rng(17+i));
  if(v<=0||v>=1)continue;
  const near=i%4===0,frac=sin(PI*v);
  const x=1260-1165*v+126*sin(PI*v*2+i*.31);
  const y=227-156*v+frac*((near?241:106)+62*rng(i+34))+60*sin(v*PI*2+i*.7);
  const scale=.19+(near?.62:.21)*frac;
  g.save();g.globalAlpha=at(0,.14,v)*(1-at(.8,.2,v));
  if(reflect){
   if(!near){g.restore();continue}
   g.translate(0,856);g.scale(1,-.62);g.globalAlpha*=.33
  }
  magpie(x,y,scale,-1,.2+.73*sin(19*u+i*4),.51*cos(PI*v),false);
  g.restore()
 }
}
function drawSecret(){
 const s=secret;
 if(!s){if(done)withPlane(553,()=>glow(g,596,412,43,.35+.3*cos(t()*3.7)));return}
 withPlane(434,()=>{crown();for(let i=0;i<tips.length;i++)snowBough(i)});
 withPlane(468,()=>flock(false));
 const flying=s.to!==null,v=flying?clamp((time-s.depart)/s.duration):1,k=smooth(v);
 const ease=sin(PI*v),home=s.home||s.to===-2;
 const x=s.from[0]+(s.goal[0]-s.from[0])*k;
 const y=s.from[1]+(s.goal[1]-s.from[1])*k-(home?54:Math.min(97,s.goal[1]*.47))*ease;
 const perch=home?k:0;
 withPlane(434+119*perch,()=>{
  if(!home)crown();
  const lean=flying?-.45*cos(v*PI):-.32+.058*sin(t()*4);
  const feet=1-clamp(ease*4),size=.74-.16*perch;
  const b=y+perch*1.94*sin(t()*2.13)+feet*1.2*sin(t()*3.6);
  if(feet>.01)for(const j of [-4,4])line(g,[[x+j,b+4],[x+j-1,b+13],[x+j+4,b+13]],1.8,'#583318');
  magpie(x,b,size,s.dir,flying?.22+.74*sin((time-s.depart)*25):.035,lean,home&&!s.home)
 })
}

function draw(){
 if(!ready)return;
 const d=at(8.36,2.32),z=t();breeze=sin(z*1.77)+.48*sin(z*3.49);
 setSky(d);
 g.clearRect(0,0,W,H);
 terrain(d);
 const opening=at(5.04,.47),pos=rider(actor,age,false,opening);
 // 影羊停在花边消隐。蹄下倒影直接取本帧的骑者，恢复时不做位置插值。
 const separated=at(2,1.92),away=1-at(4.06,1.16),home=at(5.22,1.01);
 const ghostX=away&&separated?rider(echo,age,true,opening):pos;
 const split=separated*away;
 withPlane(null,()=>{
  iceArt(d);
  g.save();
  g.clip(new Path2D('M157 732L222 562L282 596L288 634L333 666L401 722L434 741H157Z M1212 741L1308 705L1373 639L1406 586L1438 578L1512 740Z'));
  g.translate(836,740);g.transform(1,0,.064*yaw+.014*breeze,1+.025*tilt,0,0);g.translate(-836,-740);
  g.drawImage(art[1],0,0);g.restore();
  glow(g,pos,551,100,.23,'#bbdeff',.13);
  if(away)reflection(ghostX,separated,separated?echo.canvas:actor.canvas,away*(.91+.09*separated));
  if(home)reflection(pos,0,actor.canvas,.91*home);
  if(split>0){
   glow(g,ghostX,612,138,.214*split,'#f8c466',.62);
   for(let j=0;j<63;j++){
    const u=(j/63+z*.23)%1;
    const x=pos+(ghostX-pos)*u,y=554+u*(28+33*rng(j+62))+8*sin(z*4+j);
    glow(g,x,y,3+4*rng(j+18),sin(PI*u)*split*.9,'#ffe896')
   }
  }
  if(age<6.84){
   const f=at(-.001,2.4),x=852+111*f,y=581+27*f-58*sin(PI*f);
   glow(g,x,y,49, .58+.15*sin(z*3.48),'#ff8d35');
   if(age<0)for(let i=0;i<2;i++){const v=(z*.43+i*.5)%1;ringAt(x,y+9,24+v*46,.56*sin(PI*v))}
   flowerAt(g,x,y+sin(z*3)*3,20+4*sin(z*2.5),.24*sin(z*2.39)+PI*2*f,.97);
   if(age>3.49&&age<5.67){const u=at(3.49,2.18);glow(g,959,606,182,sin(PI*u)*.83,'#ff6633',.57);for(let i=0;i<4;i++)ringAt(952,605,34+u*(245+i*20),(1-u)*.81)}
  }
 });
 withPlane(553,()=>{
  g.save();g.globalAlpha=.33;oval(g,pos,553,98,7,'#00081c');g.restore();
  g.drawImage(actor.canvas,pos-184,313);
  if(!quiet){
   const idle=waiting();
   for(let i=0;i<12;i++){
    const u=(z*.36+i*.019)%1;
    glow(g,pos+95+76*u,452+idle.bow*29-idle.look*9-48*u*u+12*sin(i)*u,4+27*u,.117*sin(PI*u),'#cbe8ff')
   }
  }
 });
 withPlane(444,()=>{
  const now=age;
  if(now>5.32&&!secret){
   const [x,y]=position(now),f=at(5.32,.27,now),carry=now>=6.79&&now<8.22;
   const k=now<7.36?1:now<8.93?-1:1;
   const a=sin((now-5.32)*27),lean=.33*sin((now-5.32)*4);
   if(now<9.65){
    if(carry)glow(g,x,y,64,.61,'#ff962d');
    magpie(x,y,.32+f*.49,k,a*.78+.17,lean,carry)
   }else{
    const v=clamp((now-9.65)/4.3);
    if(v<1){g.save();g.globalAlpha=1-smooth((v-.69)/.31);
     magpie(810+463*v,296-221*v+29*sin(PI*v*2),.81-.56*v,1,.27+.65*sin(now*24),-.14,false);g.restore()}
   }
  }
  if(age>7.92&&age<10.78){
   glow(g,701,239,131,.95*arc(7.92,1.55),'#ffba52');
   // 花信沿着主干和次枝向两侧传递，光只停在真实的花蕊上。
   const buds=[[669,244,22],[729,206,22],[759,219,15],[802,174,15],[838,143,24],[868,115,18],[910,132,16],[940,136,20],[975,182,19],[1021,129,23],[1063,118,22],[1109,149,18],[1150,196,21],[1184,172,25],[1222,141,19],[1258,194,20],[1289,172,14],[1360,223,18]];
   for(const [x,y,r] of buds){
    const v=(age-bloom-hypot(x-680,(y-242)*.8)*.00194)/.88;
    if(v<0||v>=1)continue;
    glow(g,x,y,4.9*r,.71*sin(v*PI),'#ff9341');
    flowerAt(g,x,y,r*(.72+.52*sin(PI*v)),.25-v*.59,sin(PI*v))
   }
   glow(g,874,354,243,.53*arc(8.9,1.88),'#ff9636',.61)
  }
  if(age<0)glow(g,700,242,40,.24+.18*sin(z*2.45),'#ff934b')
 });
 petals(d);snow(g,true,d);
 for(let i=0;i<2;i++){
  const a=z*.228+i*.21;
  magpie(838-202*cos(a),329+19*sin(a)-21*i,.23+.066*sin(a),sin(a)>0?1:-1,.2+.76*sin(z*6+i),0,false)
 }
 drawSecret();
 if(shine>=0){const [x,y]=[[pos-27,435],[pos+47,487],[pos-67,412],[702,239]][shine];ringAt(x,y,56,1);glow(g,x,y,72,.45)}
 if(guide)for(const [,title,x,y] of pins()){
  const a=x*W/960,b=y*H/540;
  glow(g,a,b,43,.65);g.save();g.fillStyle='#161834de';g.strokeStyle='#ffd998';g.lineWidth=2;g.beginPath();g.arc(a,b,14,0,2*PI);g.fill();g.stroke();
  g.font='bold 24px "Songti SC",serif';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#102039';g.strokeText(title,a,b-26);g.fillStyle='#fff0c9';g.fillText(title,a,b-26);g.restore()
 }
}
const cues=['轻点冰上红梅，随白羊寻春','听，白羊停了，蹄声还在','冰下花先开，雪中春未至','喜鹊衔梅，唤醒枝头','金笼轻响，似有鹊声相和'];
function pins(){
 if(phase>0&&!done)return [];
 const x=stepAt(age).x;
 const points=[['house','亭中灯火',357,295],['ram','轻抚白羊',x+54,465],['cage',done?'叩笼唤鹊':'笼中鸟鸣',x-68,411]];
 if(!done)points.unshift(['ice','点梅寻春',851,584]);
 if(secret&&secret.end===null)tips.forEach(([a,b],i)=>{if(!secret.visited.has(i))points.push([twig(i),['梅梢','高枝','横枝'][i],a,b])});
 else points.push(['branch','轻拂梅枝',1105,188]);
 return points.map(([k,n,x,y])=>[k,n,x*960/W,y*540/H,0,42])
}
function label(){
 const m=time<until?message:((!phase||done)&&hover?pins().find(p=>p[0]===hover)?.[1]:null)||(secret?(secret.home?'再叩金笼，唤鹊听梅':'轻点发亮的梅花，引鹊落枝'):cues[phase]);
 host.status(m,phase,seen.size)
}
function announce(m,len=1.86){message=m;until=time+len;label()}
function center(){pressed=null;dx=dy=yaw=tilt=0;hover='';cv.style.cursor='grab'}
function reset(){
 age=-1;time=last=score=phase=progress=until=0;done=false;guide=false;lit=true;secret=null;seen.clear();center();hush();
 sniff=shake=-50;shine=-1;host.pins();label()
}
function play(){
 if(!ready||age>=0)return;
 host.hideHints();hover='';until=0;entered=t();age=0;phase=1;score=0;guide=false;host.pins();label();
 note(523);rustle(2010,1.7,.092);tone(196,.035,.12,2.53,0,294,.4);
 if(quiet)age=end+4
}
const musicLine=[[.37,784],[.82,988],[1.64,523],[2.62,659],[3.24,784],[3.71,131],[3.77,523],[4.09,784],[4.34,988],[4.6,1175],[5.11,1568],[5.67,784],[6.78,440],[6.83,880],[7.15,1174],[7.42,1318],[7.76,1568],[8.19,196],[8.33,392],[8.45,784],[8.68,1175],[9.23,659],[10,523],[10.07,784],[10.12,1046]];
function soundStep(prev){
 if(age<0||quiet||prev>end)return;
 while(score<musicLine.length&&age>=musicLine[score][0]){
  const [a,f]=musicLine[score++];note(f,0,f<300?.201:.079,3.53,.46*sin(a*1.83));
  if(a===3.71)rustle(129,2.1,.36);
  if(a===5.11)twitter(-.41);
  if(a===8.19){twitter(.34);rustle(143,3.7,.35);rustle(2930,2.55,.109);tone(261,.12,.14,4.02,0,523,.45)}
 }
 for(const a of [.59,.94,1.23,1.5,1.9,2.33,2.65,2.96,3.24,3.53,3.77,6.61,6.99,7.28,7.61]){
  if(prev<a&&age>=a){
   const ice=a>2&&a<4,p=ice?.34*(a-2):-.42;
   tone(ice?266:141,0,.103,.24,p,76,.007);
   rustle(ice?2260:1250,.22,.081,0,p);
   if(ice)note(987,.055,.038,.83,p)
  }
 }
}
function tick(ts){
 if(!ready)return;
 const dt=last?clamp((ts-last)/1000,0,.12):0;last=ts;
 if(document.hidden)return;
 time+=dt;
 yaw+=(dx-yaw)*(1-exp(-dt*12));tilt+=(dy-tilt)*(1-exp(-dt*12));
 if(age>=0){
  const prev=age;age+=dt;soundStep(prev);
  const next=age>=end?4:age>=6.78?3:age>=3.7?2:1;
  if(phase!==next){
   phase=next;
   if(next===4){done=true;host.collect();host.pins()}
   label()
  }
 }
 if(until&&time>until){until=0;label()}
 advance();
 draw()
}
function site(x,y){
 const X=stepAt(age).x;
 if(age>=0&&!done)return '';
 if(!done&&(hypot(x-852,y-581)<77||hypot(x-701,y-244)<55))return 'ice';
 if(hypot(x-(X-68),y-413)<42)return 'cage';
 if(hypot(x-X-9,y-469)<104)return 'ram';
 if(x>224&&x<466&&y>168&&y<368)return 'house';
 if(secret&&secret.end===null&&y>68&&y<325&&x>585&&x<1440){
  const distances=tips.map(([a,b])=>hypot(x-a,y-b));
  return twig(distances.indexOf(Math.min(...distances)))
 }
 if(x>612&&x<1374&&y>86&&y<309)return 'branch';
 return ''
}
function activate(k){
 if(!ready||!k)return;
 if(k==='ice'){play();return}
 if(k.startsWith('twig')){choose(+k.slice(4));return}
 seen.add(k);
 switch(k){
 case 'house':lit=!lit;note(lit?493:329);announce(lit?'亭中灯暖':'月照空亭');break;
 case 'ram':sniff=time;rustle(756,.9,.166);announce('白羊低头嗅雪');break;
 case 'cage':twitter(-.42);if(done)summon();else announce('梅枝轻颤，笼中鸟啼');break;
 case 'branch':shake=time;rustle(2600,1.65,.15);announce(done?'落梅似雪':'积雪簌簌落下');break;
 }
}
function point(e){
 const r=cv.getBoundingClientRect();
 if(host.turned?.())return [(e.clientY-r.top)*W/r.height,(r.right-e.clientX)*H/r.width];
 return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]
}
function down(e){
 if(!ready||!e.isPrimary||e.button||pressed)return;
 const [x,y]=point(e),k=site(x,y);listen();pressed={k,id:e.pointerId,x,y,moved:false};
 cv.setPointerCapture(e.pointerId);
}
function move(e){
 const [x,y]=point(e);
 if(!pressed){
  const k=e.pointerType==='mouse'?site(x,y):'';
  cv.style.cursor=k?'pointer':'grab';if(hover!==k){hover=k;label()}return
 }
 if(e.pointerId!==pressed.id)return;
 const {x:a,y:b,k}=pressed;
 if(hypot(x-a,y-b)>16)pressed.moved=true;
 if(k==='branch'&&pressed.moved&&!pressed.hit){activate(k);pressed.hit=true}
 else if(pressed.moved&&k!=='branch'){dx=Math.tanh((x-a)/306);dy=Math.tanh((y-b)/201)}
}
function up(e){
 if(!pressed||pressed.id!==e.pointerId)return;
 const {k,moved}=pressed;pressed=null;dx=dy=0;
 if(!moved)activate(k)
}
const hooks={onpointerdown:down,onpointermove:move,onpointerup:up,onpointercancel:center,onlostpointercapture:()=>{if(pressed)center()},onpointerleave:()=>{hover='';label()}};
async function load(n,enabled){
 const gen=++generation;
 music=enabled;ready=false;
 cv.style.opacity='0';Object.assign(cv,hooks);
 reset();
 if(!art){
  art=await Promise.all(images.map(async src=>{let im=new Image();im.src=src;await im.decode();return im}));
  prepare()
 }
 if(gen!==generation)return;
 ready=true;back.hidden=false;draw();host.pins();label()
}
function present(u,live){
 progress=u;
 screen.hidden=cv.hidden=!ready||u<.001;
 cv.style.pointerEvents=ready&&live?'auto':'none';
 screen.style.opacity=smooth(u/.31);
 if(!live){last=0;if(ready&&u>0)draw()}
}
function stop(){
 generation++;ready=false;center();hush();screen.hidden=cv.hidden=back.hidden=true;
 cv.style.opacity='1';for(const k of Object.keys(hooks))cv[k]=null
}
return {load,stop,tick,present,reset,center,activate,nextTap,pins,label,
 tracking(){},highlight(i){shine=i},setSound(v){music=v;if(!v)hush()},pause(){center();hush();last=0},
 hint(){guide=!guide;return guide},get ready(){return ready},get moving(){return Math.abs(yaw)+Math.abs(tilt)>.015},
 get coversPrint(){return progress>=.28},geometry:()=>({rear:248,front:433,a:335,z:401}),
 trim(...args){return classic?.trim(...args)},
 capture(){center();draw();const s=sheet();s.drawImage(back,(back.width-W)/2,(back.height-H)/2,W,H,0,0,W,H);s.drawImage(screen,0,0);return s.canvas},
 get state(){return {ready,phase,age,completed:done,perches:secret?.visited.size||0,perched:!!secret?.home,called:!!secret,sites:[...seen],tilt:yaw,pitch:tilt,lit,birdOut:age>5.32,activated:[phase>=1,phase>=2,phase>=3]}}
}
}
