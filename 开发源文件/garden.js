'use strict';

// 卷二的鸟、鹿与游人有各自的关节和关键帧，枝、爪、绶带共用落脚坐标。
function gardenBird(flap, nod, open, variant) {
  // Painterly Tang Gongbi auspicious songbird (唐代花鸟画青鸾/含绶鸟):
  // Soft colored outlines harmonized with the crabapple tree & Tang lady,
  // sloping natural songbird silhouette, silky flowing S-curved phoenix tail plumes,
  // scalloped cerulean/kingfisher wing with subtle woven gold brocade quatrefoil.
  const c=sheet(120,96), side=variant===1;
  const ink='#2a1a30';
  const rim=side?'#173a48':'#193352';
  const deep=side?'#163e4d':'#1a395e';
  const mid=side?'#237184':'#286196';
  const bright=side?'#47ada4':'#4796bf';
  const hi=side?'#97dfd0':'#91d2e3';
  const bOutline='#7a3d3d';
  const bDeep=side?'#a65848':'#ad5b48';
  const bMid=side?'#d98659':'#de8d5c';
  const bWarm=side?'#f3ba78':'#f5c07c';
  const bCream='#ffe7b6', bIvory='#fff9e6';
  const gold='#e8a94e', sun='#ffe796', coral='#e05e56';
  const xs=60, ys=56;
  const pts=a=>a.map((n,i)=>n+(i%2?ys:xs));
  const fill=(p,col)=>poly(c,pts(p),col);
  const pen=(p,col,w=1)=>path(c,pts(p),col,w);
  const spot=(x,y,w,h,col)=>oval(c,xs+x,ys+y,w,h,col);
  const px=(x,y,col)=>dot(c,xs+x,ys+y,col);
  const flying=flap!==null;
  const lift=flying?round(sin(flap*PI/4)*19):0;

  // 1. Far wing (flight) or delicate slender golden legs gripping the perch at y=0
  if(flying){
    fill([2,-13,-5,-19,-18,-23-lift,-25,-20-lift,-19,-16-round(lift*.75),-8,-14-round(lift*.5),4,-11],rim);
    fill([2,-13,-5,-18,-17,-22-lift,-22,-19-lift,-16,-16-round(lift*.75),-7,-14-round(lift*.5),3,-11],deep);
    pen([1,-14,-7,-19,-16,-21-lift],bright);
    pen([-2,-7,-7,-5,-10,-6],bOutline);
    px(-9,-6,gold);
  }else{
    for(const x of [-2,3]){
      pen([x,-7,x-1,-3,x,-1],bOutline,2);
      pen([x,-7,x-1,-3,x,-1],gold);
      pen([x-2,0,x,0,x+2,0],ink);
      px(x,0,sun);px(x+1,0,gold);
    }
  }

  // 2. Silky flowing S-curved phoenix tail ribbons (柔婉长尾绶羽) — smooth painterly plumes, no stiff sticks
  const plumes=flying
    ? [[-12,-10,-25,-12-round(lift*.08),-41,-10-round(lift*.15)],
       [-13,-8,-27,-7-round(lift*.1),-46,-5-round(lift*.16)],
       [-12,-7,-23,-4-round(lift*.08),-37,-1-round(lift*.12)]]
    : [[-11,-9,-21,-4,-31,3,-41,5],
       [-12,-7,-20,1,-29,12,-39,17],
       [-11,-6,-18,2,-24,10,-30,13]];
  plumes.forEach((ctrl,i)=>{
    const shaft=[];
    const N=16;
    if(ctrl.length===6){
      const [x0,y0,cx,cy,x1,y1]=ctrl;
      for(let k=0;k<=N;k++){
        const u=k/N, v=1-u;
        shaft.push(round(v*v*x0+2*u*v*cx+u*u*x1), round(v*v*y0+2*u*v*cy+u*u*y1));
      }
    }else{
      const [x0,y0,x1,y1,x2,y2,x3,y3]=ctrl;
      for(let k=0;k<=N;k++){
        const u=k/N, v=1-u;
        shaft.push(
          round(v*v*v*x0+3*v*v*u*x1+3*v*u*u*x2+u*u*u*x3),
          round(v*v*v*y0+3*v*v*u*y1+3*v*u*u*y2+u*u*u*y3)
        );
      }
    }
    const tx=shaft[shaft.length-2], ty=shaft[shaft.length-1];
    // Soft cerulean-indigo outline on upper part, tapering gently to a 1px silk streamer
    pen(shaft.slice(0,14),rim,3);
    pen(shaft.slice(12),deep,2);
    pen(shaft.slice(0,22),i===1?mid:deep,2);
    pen(shaft,i===1?bright:mid,1);
    pen(shaft.slice(4,22),i===1?hi:bright,1);
    if(i===1) pen(shaft.slice(16),sun,1);
    // Soft flared teardrop peacock-brocade feather tip (凤翎眼 — rounded, never boxy +)
    spot(tx,ty,3,2,rim);
    spot(tx,ty,2,1,i===1?gold:bright);
    px(tx,ty,i===1?bIvory:hi);
    px(tx+1,ty-1,i===1?sun:bright);
  });

  // 3. Natural sloping songbird body & softly shaded warm peach-ivory chest (no boxy posture!)
  const head=nod?2:0;
  const hx=10+head, hy=-22+head;
  // Soft rump/lower-tail-covert transition
  fill([-16,-9,-10,-15,-4,-14,-7,-7,-15,-5],rim);
  fill([-15,-9,-10,-14,-5,-13,-8,-8,-14,-6],deep);

  // Graceful teardrop avian torso flowing naturally into neck & head
  fill([-13,-10,-6,-18,4,-20,12,-16,14,-11,10,-6,1,-5,-9,-6],bOutline);
  fill([-12,-10,-6,-17,4,-19,11,-16,13,-11,9,-7,1,-6,-8,-7],bDeep);
  fill([-9,-10,-4,-17,4,-19,11,-15,13,-11,9,-7,1,-7,-7,-8],bMid);
  fill([-3,-14,4,-18,11,-15,13,-11,9,-8,2,-8,-2,-10],bWarm);
  fill([2,-16,10,-15,12,-11,9,-8,3,-9,1,-12],bCream);
  fill([5,-15,10,-14,11,-11,8,-9,5,-11],bIvory);
  // Delicate feathered breast highlight flecks
  for(const [bx,by] of [[2,-9],[6,-9],[9,-10],[4,-12],[8,-13]]) px(bx,by,bIvory);
  pen([3,-7,8,-8,11,-10],sun);

  // 4. Smoothly curved nape & poised small round head (organic S-flow from crown to back)
  fill([-2,-18,3,-21,hx-2,hy-4,hx+4,hy-2,hx+4,hy+5,12,-13,6,-13],rim);
  fill([-1,-17,3,-20,hx-1,hy-3,hx+3,hy-1,hx+3,hy+5,11,-13,7,-13],mid);
  pen([1,-18,5,hy+4,hx,hy+2],bright);
  // Warm sunlit throat blending seamlessly from cheek down into ivory breast
  fill([7,-14,9,hy+6,hx+3,hy+3,hx+3,hy+6,12,-12],bCream);
  pen([9,-13,11,hy+6,hx+3,hy+4],bIvory);
  // Delicate Tang beaded collar (颈珠)
  for(let i=0;i<3;i++) px(5+i*2,hy+6+round(sin(i)),i===1?bIvory:sun);

  // Rounded head with soft cerulean crown, warm white cheek arc & glossy eye
  spot(hx,hy,5,4,rim);
  spot(hx,hy,4,3,mid);
  pen([hx-3,hy-2,hx,hy-3,hx+3,hy-2],bright);
  pen([hx-1,hy-3,hx+1,hy-3],hi);
  // Crisp ivory brow arc + luminous cheek crescent
  pen([hx-3,hy-1,hx,hy-2,hx+3,hy-1],bIvory);
  pen([hx-1,hy+2,hx+2,hy+2],hi);
  // Dark jewel eye + bright 1px catchlight
  px(hx+1,hy,ink);px(hx+2,hy,ink);
  px(hx+2,hy-1,bIvory);

  // Delicate silky curved dual crest (轻盈双凤冠 — soft sweeping arc, not stiff rods)
  const cLift=side?2:0;
  const cr1=[hx-2,hy-3,hx-6,hy-6-cLift,hx-11,hy-6-cLift,hx-14,hy-8-cLift];
  const cr2=[hx-3,hy-2,hx-7,hy-4,hx-11,hy-4-round(cLift*.5)];
  pen(cr1,rim,1);
  px(hx-7,hy-6-cLift,bright);px(hx-10,hy-6-cLift,hi);
  px(hx-13,hy-7-cLift,sun);px(hx-14,hy-8-cLift,bIvory);
  pen(cr2,deep,1);
  px(hx-9,hy-4,bright);px(hx-11,hy-4-round(cLift*.5),sun);

  // Slender delicate golden beak (tip right at (hx+10, hy) for silk ribbon)
  fill([hx+4,hy-1,hx+10,hy,hx+4,hy+2],bOutline);
  pen([hx+5,hy-1,hx+9,hy],sun);
  px(hx+6,hy-1,bIvory);
  pen([hx+5,hy+1,hx+8,hy+(open?3:1)],gold);
  if(open) px(hx+6,hy+1,coral);

  // 5. Painterly layered teardrop wing angled naturally along the sloping back
  if(flying){
    const high=lift>0, edge=-14-lift;
    fill([4,-16,-4,-20,-21,edge-5,-31,edge-2,-29,edge+3,-16,edge+8,-2,-10,5,-10],rim);
    fill([3,-15,-4,-19,-20,edge-4,-28,edge-1,-26,edge+3,-15,edge+7,-2,-11,4,-11],deep);
    for(let j=0;j<6;j++){
      const midY=-12+j*2, ey=edge+(high?j*2:-j);
      pen([-2,-15,-12,midY,-27-j,ey],rim,2);
      pen([-2,-15,-12,midY,-27-j,ey],j%2?mid:bright,1);
      px(-27-j,ey,j%2?bIvory:sun);
    }
    pen([2,-16,-8,-19,-19,edge-3],hi);
  }else{
    // Sloping almond folded wing with soft colored outline & sunlit upper shoulder
    fill([4,-16,-2,-19,-11,-18,-19,-14,-23,-10,-19,-8,-10,-8,1,-11,5,-13],rim);
    fill([3,-16,-2,-18,-11,-17,-18,-13,-21,-10,-18,-9,-10,-9,1,-12,4,-13],deep);
    fill([3,-16,-2,-18,-10,-17,-17,-13,-14,-11,-7,-10,1,-12,4,-14],mid);
    // Sunlit upper wing shoulder & two scalloped feather tiers
    pen([-16,-15,-9,-17,-2,-17,3,-15],bright);
    pen([-13,-16,-6,-17,1,-16],hi);
    pen([-20,-12,-14,-12,-7,-11,0,-12],bright);
    pen([-21,-10,-16,-10,-11,-9],hi);
    // Soft warm golden-cream wingbar & primary tips
    for(const [fx,fy] of [[-20,-11],[-18,-9],[-15,-9]]) px(fx,fy,bCream);
    for(let i=0;i<3;i++) pen([-9-i*4,-15,-12-i*4,-12],deep);
  }

  // Subtle Tang brocade floral quatrefoil (锦纹花钿) woven delicately onto upper covert
  px(-6,-14,deep);
  px(-8,-14,bCream);px(-4,-14,bCream);px(-6,-16,bCream);px(-6,-12,bCream);
  px(-6,-14,gold);
  return c.canvas;
}

// Draw fine moving details on the native grid before the scroll's perspective transform.
const deerBuf = sheet(72, 58);
const deerHeadBuf = sheet(34, 34);

function createGardenLady(){
  const l=GARDEN_LADY, gown=gardenSprite('lady');
  const g=sheet(105,126);
  const blush='#ed7f7b', gold='#f4af5c', pearl='#ffedbe', ink='#3c1e32';

  // Free end of the silk stole. Each fold lags the shoulder a little more.
  function stole(phase,fan){
    const knots=[[36,46,2.1],[31,50,2.5],[22,53,2.9],[17,58,3.6],
      [15,63,2.7],[14,69,2.5],[11,73,3.1],[5,77,2.6],[1,79,.4]];
    const points=knots.map(([x,y,w],i)=>{
      const s=i/(knots.length-1);
      return [x+s*(2.4*sin(phase*2.1-5*s)-1.5*fan),y+s*(3.6*cos(phase*2.1-5*s)+2*fan),w];
    });
    for(const [offset,width,col] of [[0,1,'#622041'],[-.05,.76,'#b7375a'],[.24,.49,'#e8566c'],[.52,.18,'#ff9e79']]){
      for(let i=1;i<points.length;i++){
        const [x,y,w]=points[i-1], [u,v,h]=points[i],n=Math.ceil(hypot(u-x,v-y)*1.5);
        for(let k=0;k<n;k++){
          const t=k/n, r=w+(h-w)*t;
          const dy=offset*r*cos(i*.98+t);
          oval(g,round(x+(u-x)*t),round(y+(v-y)*t+dy),max(0,round(width*r*.72)),max(0,round(width*r)),col);
        }
      }
    }
  }

  function silkFan(wave){
    const fx=l.fanX+round(4*wave),fy=l.fanY+round(1.5*wave*wave);
    const rx=7-round(abs(wave)*2);
    // Thumb is the pivot. A narrow crescent on the far rim catches the sunset.
    line(g,68,38,fx,fy+4,'#7b3932',2);
    line(g,68,37,fx,fy+4,gold);
    oval(g,fx,fy,rx,7,'#924940');
    oval(g,fx,fy,rx-1,6,'#d2955a');
    oval(g,fx,fy,rx-1,5,'#f5ca8e');
    oval(g,fx,fy-1,rx-2,4,'#ffdeae');
    path(g,[fx-1,fy+5,fx,fy+2,fx+2,fy,fx+2,fy-3],'#8a4743');
    path(g,[fx,fy+2,fx-2,fy+1,fx-3,fy-1],'#a2573e');
    for(const [dx,dy] of [[-3,0],[2,-2],[1,2]]){
      const x=fx+round(dx*rx/7);
      dot(g,x,fy+dy,'#af3444',2);
      dot(g,x-1,fy+dy,blush);
      dot(g,x,fy+dy-1,'#ec9377');
      dot(g,x,fy+dy,pearl);
    }
    rect(g,fx-2,fy-7,5,1,'#edb26a');
    dot(g,fx+rx-1,fy-3,pearl);
    rect(g,66,37,4,1,'#f9bb90');dot(g,69,36,pearl);
  }

  return (c,phase,fan)=>{
    g.clearRect(0,0,g.canvas.width,g.canvas.height);
    g.save();g.translate(9,4);
    glow(g,46,106,44,6,'#371731b3');
    oval(g,51,107,25,1,'#3a1c36a6');
    // Suspended gold chains behind the chignon, above the loose hair.
    for(const [x,y] of [[38,25],[40,22]]){
      const u=x+round(1.1*sin(phase*2.15)+fan);
      line(g,x,14,u,y,ink,2);
      line(g,x,14,u,y,'#c77748');
      dot(g,u,y-3,gold);rect(g,u-1,y,2,2,'#dd4e51');dot(g,u,y,pearl);
    }
    g.drawImage(gown,0,0);
    stole(phase,fan);
    // Eyelashes, lip, flowers and the fine gold edging are only one pixel wide.
    rect(g,55,21,2,1,ink);dot(g,57,20,'#804142');
    dot(g,54,22,'#f8a18a');dot(g,56,23,'#db6762');
    dot(g,48,21,gold);dot(g,48,22,pearl);
    path(g,[40,13,44,10,49,6],gold);
    for(const [x,y] of [[39,13],[45,8],[49,5]]){
      rect(g,x-1,y,3,1,'#ff9c8d');rect(g,x,y-1,1,3,'#ffd3aa');dot(g,x,y,pearl);
    }
    silkFan(fan);
    g.restore();
    c.drawImage(g.canvas,l.x-9,l.y-4);
  };
}

function gardenDeer(c,x,y,travel,time) {
  // Graceful Tang Gongbi sika deer (梅花鹿) facing left: articulated hock/knee joints,
  // sculpted chest & haunches, delicate forked antlers, cupped blush ears, sunset rim light,
  // and natural sika spots rendered into pure-integer offscreen buffers.
  const g=deerBuf;
  g.clearRect(0,0,72,58);
  g.save();g.translate(8,6);
  const ink='#341929', deep='#652c32', russet='#9a402e', chest='#c46036', amber='#e49048', sun='#f6c26e', cream='#fff1c9', blush='#eab094';
  const walk=smooth(travel*18)*smooth((1-travel)*18);

  // Soft grounded shadow directly under all four hooves
  oval(g,31,44,19,3,'#3c1d3068');
  oval(g,31,44,13,2,'#2a132458');

  // Anatomically articulated slender deer legs (crisp 1px-2px delicate legs without thick dark outlines)
  function leg(idx,isFar){
    const u=(travel*5.2+idx*.5+(idx>=2?.24:0))%1;
    const stride=(u<.5?u-.25:.25-smooth((u-.5)*2)*.5)*16*walk;
    const isHind=idx>=2;
    const restOff=isFar?(isHind?3:3.5):(isHind?-1.5:-2);
    const hipX=isHind?(isFar?39:42):(isFar?21:23);
    const hipY=isHind?25:27;
    const jointX=hipX+(isHind?3.2:-.5)+stride*.48+(1-walk)*restOff*.4;
    const jointY=isHind?34:35;
    const hoofX=hipX+(isHind?.6:-.6)+stride+(1-walk)*restOff;
    const hoofY=43-max(0,-sin(u*tau))*4.2*walk;
    const upperCol=isFar?deep:russet;
    const shinCol=isFar?deep:chest;
    // Tapered muscular upper leg (2px) -> ultra-slender lower shin (1px) -> dainty dark hoof
    line(g,hipX,hipY,jointX,jointY,upperCol,2);
    if(!isFar) line(g,hipX-1,hipY,jointX-1,jointY,amber);
    line(g,jointX,jointY,hoofX,hoofY,shinCol,1);
    if(!isFar){
      dot(g,round(jointX)-1,round(jointY),sun);
      dot(g,round((jointX+hoofX)*.5)-1,round((jointY+hoofY)*.5),amber);
    }
    rect(g,round(hoofX)-1,round(hoofY)-1,2,2,ink);
    dot(g,round(hoofX)-1,round(hoofY)-1,deep);
  }

  // Far legs behind torso
  leg(0,true);leg(2,true);

  // Sculpted torso: proud chest, gentle sway-back, rounded haunches, white belly & rump patch
  poly(g,[17,27,19,21,24,20,31,20,38,19,43,21,45,25,43,29,37,29,28,30,20,29],ink);
  poly(g,[18,27,20,22,24,21,31,21,38,20,42,22,44,25,42,28,36,28,28,29,21,28],russet);
  poly(g,[19,26,21,22,25,21,31,21,38,20,42,22,43,25,40,27,30,28,21,27],chest);
  poly(g,[20,24,22,22,26,21,32,21,38,20,42,22,41,24,33,25,23,25],amber);
  // Warm sunset rim along dorsal ridge & rounded shoulder/croup
  path(g,[21,21,26,21,32,21,38,20,42,21],sun);
  path(g,[23,20,29,20,36,20,40,20],cream);
  // Soft ivory chest, tucked belly & heart-shaped white rump patch
  path(g,[21,28,26,29,33,29,38,28],cream);
  path(g,[23,27,31,28,36,27],sun);
  poly(g,[42,23,44,24,44,27,42,27],cream);
  // Delicate natural cluster of sika fawn spots (梅花斑)
  for(const [sx,sy,col] of [[25,24,cream],[28,23,cream],[31,24,sun],[34,22,cream],[37,23,cream],[40,24,sun],[29,26,sun],[35,25,cream]]){
    dot(g,sx,sy,col);
  }
  // Cute fluffy leaf tail with white underside & chestnut top
  const wag=sin(time*2.6)>.72?1:0;
  poly(g,[44,22,48,21-wag,49,24-wag,46,26,44,25],ink);
  poly(g,[44,23,48,22-wag,48,24-wag,45,25],cream);
  line(g,44,22,47,22-wag,chest);

  // Near legs in front of torso
  leg(1,false);leg(3,false);

  // Graceful arched neck, poised deer head, cupped ears & delicate forked velvet antlers
  const nod=round(sin(time*1.6+travel*10*PI)*.55);
  const graze=smooth((travel-.947)/.053)*smooth((sin(time*1.04)+.6)*1.1);
  const h=deerHeadBuf;
  h.clearRect(0,0,34,34);
  // Slender S-curved neck
  poly(h,[18,28,16,20,14,13+nod,18,12+nod,21,18,25,25],ink);
  poly(h,[19,27,17,20,15,13+nod,18,13+nod,20,19,24,25],chest);
  poly(h,[19,25,17,19,16,14+nod,18,14+nod,20,19,23,24],amber);
  line(h,17,14+nod,20,21,sun);
  // Ivory throat & chest front
  line(h,15,16+nod,18,24,cream);
  line(h,16,17+nod,19,25,sun);

  // Cleanly separated delicate forked antlers (1px graceful tines) + cupped ears
  path(h,[15,10+nod,14,6+nod,12,4+nod],deep,1);
  dot(h,14,7+nod,russet);dot(h,12,4+nod,sun);
  path(h,[17,10+nod,18,6+nod,17,3+nod],russet,1);
  line(h,18,7+nod,20,5+nod,sun);
  dot(h,17,3+nod,cream);dot(h,20,5+nod,cream);

  // Clean leaf-shaped ears angled gently back so they stay distinct from the antlers
  poly(h,[17,11+nod,22,9+nod,22,11+nod,18,13+nod],deep);
  line(h,18,11+nod,21,10+nod,amber);
  dot(h,20,11+nod,blush);
  line(h,14,10+nod,12,8+nod,deep);dot(h,13,9+nod,russet);

  // Refined tapered deer head & delicate dark muzzle
  poly(h,[12,11+nod,17,11+nod,18,14+nod,14,16+nod,8,16+nod,6,14+nod,8,12+nod],deep);
  poly(h,[12,12+nod,16,12+nod,17,14+nod,14,15+nod,8,15+nod,7,14+nod,9,13+nod],amber);
  line(h,10,12+nod,15,12+nod,sun);
  dot(h,13,12+nod,cream);
  line(h,9,15+nod,13,15+nod,cream);
  dot(h,7,14+nod,ink);
  dot(h,12,13+nod,'#1d0e1a');
  dot(h,12,12+nod,cream);

  g.save();
  g.translate(21,26);
  if(graze>0.001) g.rotate(-1.58*graze);
  g.drawImage(h.canvas,-21,-26);
  g.restore();
  g.restore();
  c.drawImage(g.canvas,round(x)-39,round(y)-48);
}

function createGarden(audio, onPair, quiet) {
  const art=createGardenArt();
  const scroll=gardenScroll();
  const lady=createGardenLady(), l=GARDEN_LADY;
  const featherSets=[0,1].map(i=>Array.from({length:4},(_,n)=>gardenBird(null,n&1,n>1,i)));
  const wings=[0,1].map(i=>Array.from({length:8},(_,n)=>gardenBird(n,false,false,i)));
  const r=createRng(206805);
  const flakes=Array.from({length:44},()=>({
    x:r.I(137,507), y:r.I(101,210), phase:r.rand(), roll:r.R(0,tau),speed:r.R(.065,.134),
    color:r.pick(['#ffcfb7','#ffc0a5','#f69296','#ffe4bd','#ffbcba'])
  }));
  const shimmers=Array.from({length:112},()=>{
    const y=r.I(292,404), tY=(y-292)/112, spread=14+tY*30;
    const x=clamp(round(554+r.gaussian()*spread),446,668);
    return [x,y,r.R(0,tau),r.I(2,9)];
  });
  // Perches shifted slightly left of center (~425) so the crabapple branch silhouette stays natural.
  const perches=[[374,214],[476,214]];
  const TREE_D=gardenD(360), LADY_D=gardenD(371), HALL_D=gardenD(298);
  const BRIDGE_D=gardenD(316), SHRUB_D=gardenD(322), DEER_D=gardenD(336), WILLOW_D=gardenD(344);
  const EAST_NEAR_D=gardenD(376), FRONT_MID_D=gardenD(392), FRONT_D=gardenD(408);
  const anchors=[
    ['branch','轻点空枝，引来另一只鸟',476,208,TREE_D,78],
    ['song','听枝头鸟鸣',374,200,TREE_D,61],
    ['bloom','摇落一阵花雨',278,138,TREE_D,105],
    ['fan','轻摇团扇',l.x+l.fanX,l.y+l.fanY,LADY_D,68],
    ['pond','轻点池水，看锦鲤',530,362,gardenD(362),68],
    ['hallLamp','点亮或熄灭水榭宫灯',689,261,HALL_D,62]
  ];
  const lakeBuf=sheet(960,540);
  const flight=2.32;
  let t=0, launched=-100, paired=false, light=true, rain=[], rings=[];
  let call=-99, fan=-99, lastBloom=-99, answer=-99;
  const flying=()=>launched>=0&&!paired;
  function reset() {
    t=0;launched=-100;paired=false;light=true;rain=[];rings=[];
    call=fan=lastBloom=answer=-99;
  }
  function petals(x,y,n) {
    const rand=createRng(round(t*130)+x);
    for(let i=0;i<n;i++){
      const f=rand.pick(flakes);
      const petal={...f,x:x+rand.I(-27,29),y:y+rand.I(-15,16),
        start:t+rand.R(0,.56),dx:rand.R(-33,92),dy:rand.I(88,169),duration:rand.R(2.2,4.4)};
      // Only a few blossoms reach open water. The rest vanish into the shrubs.
      if(x>450 && i<3 && !quiet) {
        petal.pond=true;
        petal.dx=rand.I(472,562)-petal.x;
        petal.dy=rand.I(327,385)-petal.y;
        petal.duration=2.15+i*.53;
      }
      rain.push(petal);
    }
    rain=rain.slice(-90);
  }
  function ripple(x,y,fish=true){
    rings.push({x,y,born:t,fish,scale:clamp((y-295)/107,.53,1)*(fish?1:.47)});
    rings=rings.slice(-6);
    if(fish)audio.playInteraction('lake',clamp((x-486)/164,-1,1));
  }
  function activate(id,x,y) {
    if(id==='branch'){
      if(flying())return;
      if(paired){
        call=t;answer=t+.59;
        audio.playBirds('pair');
        petals(496,208,9);
      }else{
        call=launched=t;
        audio.playBirds('call');
      }
    }else if(id==='song'){
      if(t-call<.55)return;
      call=t;answer=paired?t+.59:-99;
      audio.playBirds(paired?'pair':'call');
    }else if(id==='bloom'||id==='fan'){
      if(id==='fan')fan=t;
      lastBloom=t;
      petals(id==='fan'?368:285,id==='fan'?146:128,id==='fan'?20:40);
      audio.playInteraction('tree');
    }else if(id==='pond'){
      ripple(x??523,y??362);
    }else if(id==='hallLamp'){
      light=!light;audio.playInteraction('lamp');
    }
  }
  function tick(dt){
    t+=dt;
    if(flying()&&t-launched>=(quiet?.32:flight)){
      paired=true;
      launched=t-flight;
      answer=t;
      petals(492,208,quiet?4:22);
      audio.playBirds('answer');
      onPair();
    }
    rain=rain.filter(f=>{
      if(t<f.start+f.duration)return true;
      if(f.pond)ripple(f.x+f.dx,f.y+f.dy,false);
      return false;
    });
    rings=rings.filter(w=>t-w.born<2.45);
  }
  function water(c) {
    const clock=quiet?0:t;
    for(const [x,y,p,w] of shimmers) {
      const a=sin(clock*2.5+p);
      if(a<.22)continue;
      const dist=abs(x-554);
      const fade=clamp(1-dist/110,.18,1);
      c.globalAlpha=fade;
      rect(c,x+sin(p+clock)*4,y,w*a,1,dist<24?'#fff4c4cc':dist<54?'#ffd5889c':'#d8a27c60');
    }
    c.globalAlpha=1;
    if(light){
      const pulse=.85+.15*sin(clock*3.1);
      pixelGlow(c,644,328,36,24,'#ff9a3e38',6,1.8,pulse);
      for(let j=0;j<18;j++){
        const u=j/17,ry=round(304+u*58);
        const sway=sin(clock*2.4+j*1.17)*(1.6+u*2.4);
        const w=round((11-u*5)+sin(clock*3.4+j)*2);
        c.globalAlpha=(.52-.28*u)*pulse;
        rect(c,round(646+sway-w/2),ry,max(2,w),1,j%3===0?'#ffe59a':'#ff9d4c');
      }
      c.globalAlpha=1;
    }
    for(let i=0;i<28;i++) {
      const x=438+((i*101+clock*2.8)%240),y=330+(i*59%76);
      rect(c,x,y+sin(clock*2+i),i%3+1,1,i%2?'#ffbaa0':'#e6857f');
    }
    for(const w of rings) {
      const dt=t-w.born,s=smooth(dt/2.45);
      c.save();c.globalAlpha*=1-s;
      if(w.fish){
        const dir=w.x<550?1:-1;
        const x=round(w.x+dir*(dt*35-22)),y=round(w.y+5*sin(dt*3));
        c.save();c.translate(x,y);c.scale(dir,1);
        const flip=round(sin(dt*14)*3);
        path(c,[-19,flip-2,-13,flip,-19,flip+2],'#ffd997',2);
        line(c,-13,flip,-4,0,'#ef713e',3);
        oval(c,0,0,10,3,'#ff8243');oval(c,3,-1,4,2,'#ffe7b0');
        oval(c,-6,1,2,2,'#ffd391');dot(c,7,-1,'#773338');c.restore();
      }else{
        rect(c,w.x+dt*2,w.y+sin(dt*4),4,1,'#ffa29a');
        dot(c,w.x+1+dt*2,w.y-1+sin(dt*4),'#ffe0b2',2);
      }
      for(let k=0;k<(w.fish?3:2);k++) {
        const a=dt-k*.23;
        if(a<0)continue;
        const radius=(a*27+4)*w.scale;
        for(let i=0;i<66;i++){
          const v=i*.095;
          if(sin(i*.56+k*2)<-.3)continue;
          rect(c,w.x+cos(v)*radius,w.y+sin(v)*radius*.28,2,1,i%5===0?'#fff3bb':'#ffd29396');
        }
      }
      c.restore();
    }
  }
  function ribbon(c,x,y,dir,moving,id){
    const wave=(quiet?0:t*3.9)+id*2;
    let lx=x,ly=y;
    for(let j=1;j<=18;j++){
      const s=j/18;
      const u=round(x+(.8-sin(s*5.2+wave*.46)*3.1)*s*dir-(moving?16*s*s:0));
      const v=round(y+j*(moving?.54:.92)+sin(wave+s*5.4)*s*1.5);
      line(c,lx,ly,u,v,'#8f2438',2);
      line(c,lx,ly,u,v,j%3?'#e45a3c':'#f4964e',1);
      if(j%4===0)dot(c,u,v,'#fff2b0',1);
      lx=u;ly=v;
    }
    line(c,lx,ly,lx-2,ly+3,'#c83c34',1);
    line(c,lx,ly,lx+2,ly+3,'#f6bc5e',1);
  }
  function bird(c,id,bend){
    const [x,y0]=perches[id],y=round(y0+(id?bend:0));
    const vocal=t-(id?answer:call),singing=vocal>=0&&vocal<.72;
    const chirp=singing&&sin(vocal*24)>.08;
    const nod=(!quiet&&((t+id*2.32)%5.4)<.42)||(!quiet&&paired&&(t-launched-flight)<.23);
    c.save();c.translate(x,y);
    if(id)c.scale(-1,1);
    c.drawImage(featherSets[id][Number(nod)+Number(chirp)*2],-60,-56);
    ribbon(c,nod?21:19,nod?-19:-21,id?-1:1,false,id);
    if(singing&&!quiet) {
      for(let k=0;k<2;k++){
        const u=clamp((vocal-k*.19)/.51),d=round(28+u*10);
        c.globalAlpha=sin(u*PI)*.88;
        path(c,[d,-29,d+2,-27,d+2,-23,d,-21],'#fff1ad');
      }
    }
    c.restore();
  }
  function firstLanding(c,u){
    if(quiet||u>=1||paired||flying()){bird(c,0,0);return}
    if(u<=0)return;
    const w=1-(1-u)**1.45;
    c.save();c.globalAlpha*=smooth(u*4);
    c.translate(round(290+84*w),round(152+62*u-21*sin(u*PI)));
    const s=.72+.28*smooth(u);
    c.scale(s,s);
    c.drawImage(wings[0][round(u*8*2.85)%8],-60,-56);
    ribbon(c,19,-21,1,true,0);
    c.restore();
  }
  function fly(c){
    if(!flying()||quiet)return;
    const u=clamp((t-launched-.32)/(flight-.32));
    if(!u)return;
    const w=1-(1-u)**1.55;
    const x=round(764+(476-764)*w);
    const y=round(172+42*u-88*sin(PI*u)+sin(u*PI*6)*4);
    const scale=.38+.62*smooth(u);
    const wing=round((u*6.75+u*u*.56)*8)%8;
    c.save();c.globalAlpha*=smooth(u/.1);
    c.translate(x,y);c.scale(-scale,scale);
    c.rotate(Math.atan2(42-88*PI*cos(PI*u),315)*.48);
    c.drawImage(wings[1][wing],-60,-56);
    ribbon(c,19,-21,1,true,1);
    c.restore();
  }
  function sprinkle(c,waterDrops){
    if(!waterDrops&&!quiet)for(const f of flakes){
      const u=(t*f.speed+f.phase)%1;
      const x=f.x+u*94+17*sin(u*9+f.roll),y=f.y+u*188+sin(t*1.1+f.roll)*3;
      if(u<.05||u>.92)continue;
      rect(c,x,y,2+cos(f.roll+t*3),1,f.color);
      if(f.phase<.47)dot(c,x+1,y+1,f.color);
    }
    for(const f of rain){
      if(!!f.pond!==waterDrops)continue;
      const u=(t-f.start)/f.duration;
      if(u<0)continue;
      const x=f.x+u*f.dx+(quiet?0:sin(u*11+f.roll)*9*(waterDrops?sin(u*PI):1));
      const y=f.y+f.dy*(u*.59+.41*u*u);
      c.save();if(!waterDrops)c.globalAlpha*=1-smooth((u-.8)/.2);
      rect(c,x,y,2+sin(u*30+f.roll),2,f.color);
      dot(c,x+1,y-1,'#ffe3bf');c.restore();
    }
  }
  // Blit flat ground/water planes row-by-row using the scroll plane's own depth `gardenD(y)`
  // so every standing element stays welded to the ground with zero foot-slip or seam gaps at ±15°/±5°.
  function blitGround(place, canvas, y0, y1, animated=false){
    for(let y=y0;y<y1;y+=4){
      const h=min(6,y1-y+2);
      place(gardenD(y+2),y,c=>{c.imageSmoothingEnabled=false;c.drawImage(canvas,0,y,960,h,0,y,960,h)},animated);
    }
  }
  function render({ctx,onCard,clipContours,hover,guides,study,arrival,opening=1}) {
    const clock=quiet?0:t;
    const a=art;
    const flatStrip=opening>=0.995;
    ctx.save();clipContours(ctx);
    const panel=(layer,d,y)=>onCard(d,y,c=>c.drawImage(layer.canvas,0,0));
    panel(a.hills,-.96,283);
    panel(a.city,-.72,286);
    panel(a.court,gardenD(290),290);
    // Water surface + animated shimmers/koi/petals rendered flat onto the scroll plane.
    lakeBuf.clearRect(0,0,960,540);
    lakeBuf.drawImage(a.lake.canvas,0,0);
    water(lakeBuf);
    if(!study&&rain.some(f=>f.pond))sprinkle(lakeBuf,true);
    if(flatStrip) blitGround(onCard,lakeBuf.canvas,278,410,false);
    else onCard(.04,408,c=>c.drawImage(lakeBuf.canvas,0,0));

    // Continuous west & east ground strips welded to the scroll plane (zero gaps behind shrubs/trees/people).
    if(flatStrip){
      blitGround(onCard,a.eastGround.canvas,292,410,false);
      blitGround(onCard,a.westGround.canvas,280,410,false);
    }else{
      panel(a.eastGround,DEER_D,340);
      panel(a.westGround,LADY_D,374);
    }

    // Back-to-front standing planes: Pavilion -> Bridge -> Rear West Shrubs -> Deer -> Crabapple Trunk -> East Near -> Foreground
    onCard(HALL_D,304,c=>{
      c.drawImage(a.hall.canvas,0,0);
      for(const x of [647,733]){
        if(light) {
          pixelGlow(c,x,261,37,38,'#ff9734a0',9,2,.88+.12*sin(clock*3.6+x));
          oval(c,x,261,3,5,'#ffec92');
        }else{
          oval(c,x,261,6,7,'#8e3432');
          rect(c,x-2,255,2,13,'#b64132');
        }
      }
      if(!light)rect(c,638,242,101,51,'#30223b78');
    });
    panel(a.westShrubs,SHRUB_D,334);
    panel(a.bridge,BRIDGE_D,318);

    const walkT=paired?max(0,t-launched-flight-.4):0;
    const travel=quiet?Number(paired):smooth(walkT/6.4);
    onCard(DEER_D,336,c=>{
      gardenDeer(c,714-92*travel,336+round(2*sin(travel*PI)),travel,clock);
    });
    // Willow trunk base stays clipped cleanly inside the scroll frame at WILLOW_D.
    panel(a.willowTrunk,WILLOW_D,344);
    // Crabapple trunk base shares the exact same depth as the overhanging canopy (`TREE_D`).
    panel(a.treeTrunk,TREE_D,364);
    // Lady stands on her own plane at her exact footpath depth (`LADY_D`) ahead of the tree & rear shrubs.
    onCard(LADY_D,371,c=>{
      const hand=t-fan;
      lady(c,clock,!quiet&&hand<2.5?sin(hand*8)*(1-hand/2.5):0);
    });
    panel(a.eastNear,EAST_NEAR_D,378);
    panel(a.frontMid,FRONT_MID_D,396);
    panel(a.front,FRONT_D,408);
    ctx.restore();

    // Tall overhanging foliage renders outside the scroll's side border clip at its exact root depth.
    panel(a.willow,WILLOW_D,344);
    onCard(TREE_D,364,c=>{
      const dt=t-lastBloom;
      const sway=!quiet&&dt<1.6?round(2.7*sin(dt*12)*Math.exp(-2.2*dt)):0;
      if(sway){
        // Only the crown gives in the gust. The two load-bearing limbs stay put.
        c.drawImage(a.tree.canvas,0,198,960,342,0,198,960,342);
        c.save();c.transform(1,0,-sway/106,1,198*sway/106,0);
        c.drawImage(a.tree.canvas,0,0,960,198,0,0,960,198);
        c.restore();
      }else c.drawImage(a.tree.canvas,0,0);
      const age=t-launched-flight;
      const bend=!quiet&&paired&&age<1.8?round(7.4*sin(age*14)*Math.exp(-3.1*age)):0;
      c.save();
      c.transform(1,bend/64,0,1,0,-414*bend/64);
      c.drawImage(a.twig.canvas,0,0);c.restore();
      firstLanding(c,arrival);
      if(paired)bird(c,1,bend);
      else fly(c);
      if(!paired&&!flying()&&!study&&guides){
        const p=quiet?.75:.58+.42*sin(t*3.1);
        pixelGlow(c,476,210,27,17,'#ffac389c',6,1.5,p);
        gleam(c,476,209,hover==='branch'?4:round(1+2*p),'#fff8ce');
        if(p>.6)gleam(c,484,204,1,'#fff0ba');
      }
      sprinkle(c,false);
    });
  }
  function mask(c,onCardCtx){
    const cut=(plate,d,y)=>onCardCtx(c,d,y,g=>g.drawImage(plate.canvas,0,0));
    blitGround((...args)=>onCardCtx(c,...args),art.lake.canvas,278,410,false);
    c.globalCompositeOperation='destination-out';
    cut(art.court,gardenD(290),290);
    blitGround((...args)=>onCardCtx(c,...args),art.eastGround.canvas,292,410,false);
    blitGround((...args)=>onCardCtx(c,...args),art.westGround.canvas,280,410,false);
    cut(art.hall,HALL_D,304);
    cut(art.bridge,BRIDGE_D,318);
    cut(art.westShrubs,SHRUB_D,334);
    cut(art.treeTrunk,TREE_D,364);
    cut(art.eastNear,EAST_NEAR_D,378);
    cut(art.frontMid,FRONT_MID_D,396);
    cut(art.front,FRONT_D,408);
    cut(art.tree,TREE_D,364);
    c.globalCompositeOperation='source-over';
  }
  return {
    scroll,anchors,activate,tick,reset,render,mask,groundDepth:gardenD,
    get sky(){return art.sky},
    get paired(){return paired}, get flying(){return flying()},get light(){return light},
    get age(){return t},get rings(){return rings},
    get progress(){return paired?smooth((t-launched-flight)/1.1):0},
    get state(){return {phase:paired?'paired':flying()?'flying':'waiting',light,petals:rain.length,ripples:rings.length,fanAt:fan,callAt:call}}
  };
}
