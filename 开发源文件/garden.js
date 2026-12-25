'use strict';

// 卷二的鸟、鹿与游人有各自的关节和关键帧，枝、爪、绶带共用落脚坐标。
function gardenBird(flap, nod, open, variant) {
  // Refined Tang Gongbi auspicious bird (唐代花鸟画绶带鸟/青鸾): slender sculpted silhouette,
  // tapering layered tail streamers with brocade ocelli, swept crest, and warm dusk-lit plumage.
  const c=sheet(108,87), side=variant===1;
  const ink='#261b33';
  const deep=side?'#173f4d':'#183552';
  const primary=side?'#1e7588':'#245e98';
  const sheen=side?'#4baea6':'#4799be';
  const highlight=side?'#94d9c4':'#8fd0d6';
  const breastDark=side?'#c4643c':'#cf713d';
  const breastMid=side?'#e7954b':'#f0a352';
  const gold='#f5bc69', sun='#ffe08a', cream='#fff4d2', coral='#e46a5c';
  const xs=53,ys=52;
  const pts=a=>a.map((n,i)=>n+(i%2?ys:xs));
  const fill=(p,col)=>poly(c,pts(p),col);
  const pen=(p,col,w=1)=>path(c,pts(p),col,w);
  const spot=(x,y,w,h,col)=>oval(c,xs+x,ys+y,w,h,col);
  const flying=flap!==null;
  const lift=flying?round(sin(flap*PI/4)*22):0;

  // 1. Far wing (flight) or slender golden perched legs & dainty gripping claws
  if(flying){
    fill([1,-13,-7,-19,-18,-23-lift,-24,-21-lift,-12,-17-round(lift*.7),4,-11],ink);
    fill([1,-13,-6,-18,-17,-22-lift,-21,-20-lift,-10,-16-round(lift*.7),3,-11],deep);
    pen([0,-14,-9,-19,-17,-22-lift],sheen);
    // Tucked claws in flight
    pen([-1,-7,-6,-5,-10,-6],ink);
    dot(c,xs-9,ys-6,gold);
  }else{
    for(const x of [-3,3]){
      pen([x,-9,x+1,-5,x,-1],ink,2);
      pen([x,-8,x+1,-5,x,-1],gold);
      // Three delicate toes gripping the branch at y=0
      pen([x-3,0,x,0,x+3,0],ink);
      dot(c,x+xs,ys,sun);dot(c,x+xs+2,ys,gold);dot(c,x+xs-2,ys,breastDark);
    }
  }

  // 2. Three slender, gracefully tapering long tail plumes (长尾羽) with delicate brocade ocelli
  const tips=flying?[[-41,-15],[-45,-10],[-38,-5]]:[[-43,-1],[-40,12],[-31,side?20:23]];
  tips.forEach(([a,b],i)=>{
    if(flying) b-=round(lift*.16);
    const shaft=[];
    const ctrlX=a+14+i*5, ctrlY=b-(flying?3:1);
    for(let k=0;k<=11;k++){
      const u=k/11, v=1-u;
      shaft.push(round(-7*v*v+2*u*v*ctrlX+u*u*a), round(-11*v*v+2*u*v*ctrlY+u*u*b));
    }
    // Tapering width: slender near base (3px) -> fine (2px) -> delicate shaft (1px)
    pen(shaft.slice(0,12),ink,3);
    pen(shaft.slice(10),ink,2);
    pen(shaft.slice(0,16),i===1?sheen:primary,2);
    pen(shaft,i===1?highlight:sheen,1);
    if(i===1) pen(shaft.slice(8),sun,1);
    // Delicate teardrop brocade ocellus (孔雀翎眼) at each streamer tip
    spot(a,b,3,2,ink);
    spot(a,b,2,1,i===1?gold:primary);
    spot(a+1,b,1,1,i===1?sun:highlight);
    dot(c,xs+a+1,ys+b,cream);
  });

  // 3. Sleek, sculpted avian torso (graceful Tang Gongbi breast curve, no chunky oval)
  fill([-13,-13,-8,-19,2,-21,11,-17,14,-11,10,-6,-1,-5,-11,-8],ink);
  fill([-12,-13,-7,-18,2,-20,10,-16,13,-11,9,-7,-1,-6,-10,-9],breastDark);
  fill([-9,-12,-4,-17,3,-19,10,-15,12,-11,8,-7,0,-7,-8,-9],breastMid);
  fill([1,-17,9,-15,11,-11,8,-8,2,-8,0,-12],sun);
  fill([4,-16,9,-14,10,-11,7,-9,3,-10],cream);
  // Subtle scalloped warm breast plumage
  for(const [bx,by] of [[2,-11],[5,-10],[8,-12],[4,-14],[7,-14]]) dot(c,xs+bx,ys+by,cream);
  pen([-7,-8,1,-7,8,-8,12,-12],gold);

  // 4. Slender arched neck, poised head, swept dual crest (双羽冠) & tapered golden beak
  const head=nod?3:0;
  const hx=10+head, hy=-25+head;
  // Smooth S-curved neck
  fill([1,-19,4,hy+2,hx+3,hy-1,hx+4,hy+5,12,-12,7,-12],ink);
  fill([2,-18,5,hy+2,hx+2,hy,hx+3,hy+5,11,-12,8,-12],primary);
  pen([5,-16,7,hy+5,hx+1,hy+3],sheen);
  pen([8,-14,10,hy+6,hx+2,hy+4],cream);
  // Collar feather stipple (颈羽锦点)
  for(let i=0;i<4;i++) dot(c,xs+4+i*2,ys+hy+6+round(sin(i*.9)*1.2),i%2?sun:cream);

  // Refined oval head
  spot(hx,hy,6,5,ink);
  spot(hx,hy,5,4,primary);
  pen([hx-4,hy-2,hx,hy-4,hx+3,hy-2],sheen);
  // Crisp white Gongbi eyebrow crescent (眉纹) & jewel eye
  pen([hx-4,hy-1,hx,hy-2,hx+4,hy-1],cream);
  spot(hx+2,hy,1,1,ink);
  dot(c,xs+hx+2,ys+hy-1,cream); // bright eye glint
  pen([hx-2,hy+2,hx+2,hy+3,hx+4,hy+2],highlight);

  // Swept-back slender Tang crest (双羽冠, slightly more ornate on Bird 1)
  const cLift=side?4:1;
  pen([hx+1,hy-4,hx-5,hy-6-round(cLift*.4),hx-12,hy-9-cLift],ink,2);
  pen([hx,hy-4,hx-6,hy-7-round(cLift*.4),hx-12,hy-9-cLift],gold);
  pen([hx-1,hy-3,hx-7,hy-5,hx-13,hy-6-round(cLift*.4)],ink);
  pen([hx-2,hy-3,hx-8,hy-5,hx-12,hy-6-round(cLift*.4)],highlight);
  dot(c,xs+hx-12,ys+hy-9-cLift,cream);
  dot(c,xs+hx-13,ys+hy-6-round(cLift*.4),sun);

  // Slender tapered golden beak (tip stays right at (22..25, -25..-22) for ribbon anchor!)
  fill([hx+4,hy-2,hx+14,hy,hx+4,hy+2],ink);
  pen([hx+5,hy-1,hx+13,hy],sun);
  pen([hx+5,hy+1,hx+11,hy+(open?3:1)],gold);
  if(open) dot(c,xs+hx+7,ys+hy+1,coral);

  // 5. Layered sculpted wing (graceful fanned primaries in flight; sleek layered coverts when perched)
  if(flying){
    const high=lift>0;
    const edge=-14-lift;
    fill([4,-16,-4,-20,-22,edge-5,-32,edge-2,-31,edge+3,-17,edge+9,-2,-10,5,-10],ink);
    fill([3,-15,-4,-19,-21,edge-4,-29,edge-1,-28,edge+3,-16,edge+8,-2,-11,4,-11],deep);
    for(let j=0;j<6;j++){
      const midY=-12+j*2;
      const ey=edge+(high?j*2:-j);
      pen([-2,-15,-12,midY,-29-j,ey],ink,3);
      pen([-2,-15,-12,midY,-29-j,ey],j%2?primary:sheen,1);
      dot(c,xs-29-j,ys+ey,j%2?cream:sun);
    }
    pen([2,-16,-8,-19,-20,edge-3],highlight);
  }else{
    fill([4,-17,-4,-21,-15,-19,-25,-21,-29,-24,-28,-18,-20,-12,-7,-9,2,-11,5,-14],ink);
    fill([3,-17,-4,-20,-15,-18,-25,-20,-26,-17,-19,-13,-7,-10,1,-12,4,-14],deep);
    fill([3,-17,-4,-20,-14,-18,-22,-19,-18,-14,-7,-11,1,-13,4,-15],primary);
    // Layered scalloped wing coverts & sunlit feather edges
    pen([-24,-20,-16,-18,-8,-19,0,-19,4,-16],sheen);
    pen([-22,-18,-15,-17,-7,-18,1,-17],highlight);
    pen([-25,-17,-18,-14,-8,-11,1,-12],sheen);
    pen([-23,-16,-19,-15,-15,-13],cream);
    for(let i=0;i<3;i++) pen([-12-i*4,-16,-15-i*4,-14],ink);
  }

  // Delicate Tang brocade floral cross emblem (锦纹花钿) echoed from the textile
  diamond(c,xs-5,ys-15,3,deep);
  pen([-7,-15,-3,-15],cream);pen([-5,-17,-5,-13],cream);
  dot(c,xs-5,ys-15,gold);
  return c.canvas;
}

// Draw fine moving details on the native grid before the scroll's perspective transform.
const deerBuf = sheet(56, 48);
const deerHeadBuf = sheet(28, 28);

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
  // Graceful Tang-style sika deer (梅花鹿) facing left: rendered into pure-integer offscreen
  // buffers (including a separately rotated head buffer) so zero scanlines ever drop on any GPU.
  const g=deerBuf;
  g.clearRect(0,0,56,48);
  g.save();g.translate(6,2);
  const ink='#2f1c2b',shade='#662e34',chest='#a8482c',amber='#d97a38',sun='#f4b35e',cream='#fff0c2';
  const walk=smooth(travel*18)*smooth((1-travel)*18);

  // Soft ground shadow
  oval(g,26,38,17,2,'#4a243958');

  // Helper for anatomically tapered deer legs (muscular upper thigh -> slender 1px shin -> dainty hoof)
  function leg(idx,isFar){
    const u=(travel*5.5+idx*.5+(idx>=2?.22:0))%1;
    const stride=(u<.5?u-.25:.25-smooth((u-.5)*2)*.5)*18*walk;
    const isHind=idx>=2;
    const hipX=isHind?(isFar?33:35):(isFar?18:20);
    const hipY=isHind?21:22;
    const kneeX=hipX+(isHind?2.5:-.5)+stride*.45;
    const kneeY=isHind?29:30;
    const hoofX=hipX+(isHind?-.5:0)+stride;
    const hoofY=37-max(0,-sin(u*tau))*4.5*walk;
    line(g,hipX,hipY,kneeX,kneeY,isFar?shade:chest,2);
    if(!isFar) line(g,hipX-1,hipY,kneeX-1,kneeY,amber);
    line(g,kneeX,kneeY,hoofX,hoofY,isFar?shade:amber);
    if(!isFar) dot(g,kneeX,kneeY,sun);
    rect(g,hoofX-1,hoofY,2,1,ink);
  }

  // Far legs behind torso
  leg(0,true);leg(2,true);

  // Sculpted torso: proud chest, subtle dipped back, smooth rounded rump, tucked ivory belly
  poly(g,[16,22,18,16,24,16,31,15,36,16,39,19,38,24,33,24,26,24,18,24],ink);
  poly(g,[17,22,19,17,25,17,31,16,36,17,38,20,37,23,31,23,24,23,18,23],chest);
  poly(g,[18,20,20,17,26,17,32,16,36,17,37,20,35,22,25,22,19,21],amber);
  path(g,[19,17,25,17,32,16,36,17],sun);
  path(g,[21,16,27,16,33,15,35,16],cream);
  path(g,[18,23,23,23,29,23,34,22],cream);
  for(const [sx,sy] of [[22,19],[25,18],[28,19],[31,18],[34,19],[26,21],[31,20]]){
    dot(g,sx,sy,cream);
  }
  const wag=sin(time*2.6)>.75?1:0;
  poly(g,[38,18,41,19-wag,41,22-wag,39,22,38,20],cream);
  line(g,39,18,40,20-wag,chest);

  // Near legs in front of torso
  leg(1,false);leg(3,false);

  // Graceful arched S-neck & refined deer head drawn into an untransformed head buffer,
  // then blitted with smooth shoulder rotation so poly() never runs under a rotation matrix.
  const nod=round(sin(time*1.6+travel*10*PI)*.6);
  const graze=smooth((travel-.947)/.053)*smooth((sin(time*1.04)+.6)*1.1);
  const h=deerHeadBuf;
  h.clearRect(0,0,28,28);
  poly(h,[16,22,14,15,12,9+nod,15,8+nod,18,14,22,20],ink);
  poly(h,[16,21,14,15,13,9+nod,15,9+nod,18,15,21,20],amber);
  line(h,15,9+nod,18,16,sun);
  line(h,13,11+nod,16,20,cream);
  line(h,13,7+nod,12,4+nod,shade,2);
  line(h,15,7+nod,18,4+nod,ink,2);
  line(h,15,7+nod,17,5+nod,sun);
  dot(h,16,5+nod,cream);
  poly(h,[11,7+nod,15,7+nod,16,10+nod,13,12+nod,7,12+nod,6,10+nod],ink);
  poly(h,[11,8+nod,15,8+nod,15,10+nod,12,11+nod,7,11+nod,7,10+nod],amber);
  line(h,9,8+nod,13,8+nod,sun);
  line(h,8,11+nod,11,11+nod,cream);
  dot(h,6,10+nod,ink);
  dot(h,11,9+nod,'#22121e');

  g.save();
  g.translate(18,20);
  if(graze>0.001) g.rotate(-1.68*graze);
  g.drawImage(h.canvas,-18,-20);
  g.restore();
  g.restore();
  c.drawImage(g.canvas,round(x)-30,round(y)-40);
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
  const shimmers=Array.from({length:102},()=>[r.I(392,686),r.I(293,403),r.R(0,tau),r.I(1,8)]);
  const perches=[[400,219],[522,219]];
  const anchors=[
    ['branch','轻点空枝，引来另一只鸟',522,213,.46,78],
    ['song','听枝头鸟鸣',400,204,.46,61],
    ['bloom','摇落一阵花雨',285,140,.46,105],
    ['fan','轻摇团扇',l.x+l.fanX,l.y+l.fanY,.46,68],
    ['pond','轻点池水，看锦鲤',523,362,.04,68],
    ['hallLamp','点亮或熄灭水榭宫灯',689,261,-.15,62]
  ];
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
      if(x>500 && i<3 && !quiet) {
        petal.pond=true;
        petal.dx=rand.I(487,568)-petal.x;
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
        petals(549,211,9);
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
      petals(543,211,quiet?4:22);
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
      if(a<.2)continue;
      rect(c,x+sin(p+clock)*5,y,w*a,1,abs(x-544)<32?'#fff1bcbb':'#f6bd917d');
    }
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
    for(let j=1;j<=19;j++){
      const s=j/19;
      const u=round(x+(.7-sin(s*5.75+wave*.46)*3.6)*s*dir-(moving?17*s*s:0));
      const v=round(y+j*(moving?.57:1)+sin(wave+s*6)*s*1.7);
      line(c,lx,ly,u,v,'#92283b',3);
      line(c,lx,ly,u,v,'#f07837');
      if(j%4===0)dot(c,u,v,'#fff2ab',2);
      lx=u;ly=v;
    }
    line(c,lx,ly,lx-3,ly+4,'#d04a37',2);
    line(c,lx,ly,lx+2,ly+4,'#f5b554',2);
  }
  function bird(c,id,bend){
    const [x,y0]=perches[id],y=round(y0+(id?bend:0));
    const vocal=t-(id?answer:call),singing=vocal>=0&&vocal<.72;
    const chirp=singing&&sin(vocal*24)>.08;
    const nod=(!quiet&&((t+id*2.32)%5.4)<.42)||(!quiet&&paired&&(t-launched-flight)<.23);
    c.save();c.translate(x,y);
    if(id)c.scale(-1,1);
    c.drawImage(featherSets[id][Number(nod)+Number(chirp)*2],-53,-52);
    ribbon(c,nod?25:22,nod?-22:-25,id?-1:1,false,id);
    if(singing&&!quiet) {
      for(let k=0;k<2;k++){
        const u=clamp((vocal-k*.19)/.51),d=round(30+u*10);
        c.globalAlpha=sin(u*PI)*.88;
        path(c,[d,-32,d+2,-30,d+2,-26,d,-24],'#fff1ad');
      }
    }
    c.restore();
  }
  function firstLanding(c,u){
    if(quiet||u>=1||paired||flying()){bird(c,0,0);return}
    if(u<=0)return;
    const w=1-(1-u)**1.45;
    c.save();c.globalAlpha*=smooth(u*4);
    c.translate(round(314+86*w),round(156+63*u-21*sin(u*PI)));
    const s=.72+.28*smooth(u);
    c.scale(s,s);
    c.drawImage(wings[0][round(u*8*2.85)%8],-53,-52);
    ribbon(c,22,-25,1,true,0);
    c.restore();
  }
  function fly(c){
    if(!flying()||quiet)return;
    const u=clamp((t-launched-.32)/(flight-.32));
    if(!u)return;
    const w=1-(1-u)**1.55;
    const x=round(771+(522-771)*w);
    const y=round(176+43*u-91*sin(PI*u)+sin(u*PI*6)*4);
    const scale=.38+.62*smooth(u);
    const wing=round((u*6.75+u*u*.56)*8)%8;
    c.save();c.globalAlpha*=smooth(u/.1);
    c.translate(x,y);c.scale(-scale,scale);
    c.rotate(Math.atan2(43-91*PI*cos(PI*u),325)*.48);
    c.drawImage(wings[1][wing],-53,-52);
    ribbon(c,22,-25,1,true,1);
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
  function render({ctx,onCard,clipContours,hover,guides,study,arrival}) {
    const clock=quiet?0:t;
    const a=art;
    ctx.save();clipContours(ctx);
    const panel=(layer,d,y)=>onCard(d,y,c=>c.drawImage(layer.canvas,0,0));
    panel(a.hills,-.96,283);panel(a.city,-.64,286);
    onCard(.04,408,c=>{c.drawImage(a.lake.canvas,0,0);water(c)});
    panel(a.court,-.39,290);
    onCard(-.15,330,c=>{
      c.drawImage(a.east.canvas,0,0);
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
    const walkT=paired?max(0,t-launched-flight-.4):0;
    const travel=quiet?Number(paired):smooth(walkT/6.4);
    onCard(-.05,336,c=>{
      gardenDeer(c,714-92*travel,336+round(2*sin(travel*PI)),travel,clock);
    });
    panel(a.west,.46,374);
    panel(a.front,.84,408);
    ctx.restore();
    // The foliage is intentionally outside the landscape's sloping side mask.
    panel(a.willow,-.15,317);
    onCard(.46,374,c=>{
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
      const bend=!quiet&&paired&&age<1.8?round(8.3*sin(age*14)*Math.exp(-3.1*age)):0;
      c.save();
      c.transform(1,bend/68,0,1,0,-454*bend/68);
      c.drawImage(a.twig.canvas,0,0);c.restore();
      firstLanding(c,arrival);
      if(paired)bird(c,1,bend);
      else fly(c);
      if(!paired&&!flying()&&!study&&guides){
        const p=quiet?.75:.58+.42*sin(t*3.1);
        pixelGlow(c,520,215,29,18,'#ffac389c',6,1.5,p);
        gleam(c,520,214,hover==='branch'?4:round(1+2*p),'#fff8ce');
        if(p>.6)gleam(c,528,209,1,'#fff0ba');
      }
      const hand=t-fan;
      lady(c,clock,!quiet&&hand<2.5?sin(hand*8)*(1-hand/2.5):0);
      sprinkle(c,false);
    });
    if(!study&&rain.some(f=>f.pond))onCard(.04,408,c=>sprinkle(c,true));
  }
  function mask(c,onCardCtx){
    const cut=(plate,d,y)=>onCardCtx(c,d,y,g=>g.drawImage(plate.canvas,0,0));
    cut(art.lake,.04,408);
    c.globalCompositeOperation='destination-out';
    cut(art.court,-.39,290);cut(art.east,-.15,330);cut(art.west,.46,374);cut(art.front,.84,408);
    cut(art.tree,.46,374);
  }
  return {
    scroll,anchors,activate,tick,reset,render,mask,
    get sky(){return art.sky},
    get paired(){return paired}, get flying(){return flying()},get light(){return light},
    get age(){return t},get rings(){return rings},
    get progress(){return paired?smooth((t-launched-flight)/1.1):0},
    get state(){return {phase:paired?'paired':flying()?'flying':'waiting',light,petals:rain.length,ripples:rings.length,fanAt:fan,callAt:call}}
  };
}
