'use strict';

// 卷二的鸟、鹿与游人有各自的关节和关键帧，枝、爪、绶带共用落脚坐标。
function gardenBird(flap, nod, open, variant) {
  const c=sheet(108,87), side=variant===1;
  const outline='#222139',deep='#183a5a',blue=side?'#187697':'#2465a7',teal=side?'#4eaeaa':'#4ba9ca';
  const cream='#fff3bb',gold='#f5a643',sun='#ffde7d',green='#24615b';
  const xs=53,ys=52;
  const pts=a=>a.map((n,i)=>n+(i%2?ys:xs));
  const fill=(p,col)=>poly(c,pts(p),col);
  const pen=(p,col,w)=>path(c,pts(p),col,w);
  const spot=(x,y,w,h,col)=>oval(c,xs+x,ys+y,w,h,col);
  const flying=flap!==null;
  const lift=flying?round(sin(flap*PI/4)*23):0;
  if(flying){
    fill([0,-12,-9,-20,-16,-24-lift,-4,-19-lift,6,-13,7,-9],deep);
    pen([2,-14,-6,-20,-14,-23-lift],teal);
    pen([-1,-6,-8,-4,-11,-7],outline);
  }else{
    for(const x of [-4,4]){
      pen([x-1,-9,x+1,-5,x,-1,x+4,0],outline,2);
      pen([x,-7,x+1,-4,x,0,x+3,0],gold);
      pen([x,-2,x-3,-1,x-3,1],outline);
    }
  }
  // Three separate, curved tail feathers. They fold for flight.
  const tips=flying?[[-40,-14],[-44,-10],[-37,-6]]:[[-41,1],[-39,11],[-33,side?17:20]];
  tips.forEach(([a,b],i)=>{
    if(flying)b-=round(lift*.15);
    const shaft=[];
    for(let k=0;k<=9;k++){
      const u=k/9,v=1-u;
      shaft.push(round(-8*v*v+2*u*v*(a+12+i*5)+u*u*a),
        round(-13*v*v+2*u*v*(b-(flying?3:2))+u*u*b));
    }
    pen(shaft,outline,5);
    pen(shaft,i===1?teal:green,3);
    pen(shaft,i===1?cream:teal);
    spot(a,b,2,2,deep);
    spot(a,b,1,1,i===1?sun:teal);
    spot(a,b,0,0,cream);
  });
  spot(-1,-14,15,10,outline);
  spot(0,-14,14,9,side?'#e58842':'#efa34c');spot(6,-13,8,7,cream);
  pen([-9,-7,2,-6,9,-8,13,-14],sun);
  const head=nod?3:0;
  const hx=11+head, hy=-26+head;
  fill([0,-19,3,hy+2,hx+4,hy-3,hx+4,hy+6,13,-10,8,-11],outline);
  fill([1,-17,5,hy+2,hx+3,hy-2,hx+3,hy+6,12,-10,9,-11],green);
  spot(hx,hy,7,6,outline);spot(hx,hy,6,5,blue);
  const crest=side?4:0;
  pen([hx+3,hy-4,hx-3,hy-4,hx-10,hy-9-crest,hx-12,hy-8-crest],outline,2);
  pen([hx-1,hy-5,hx-7,hy-8-crest,hx-10,hy-10-crest],gold);
  pen([hx-2,hy-4,hx-8,hy-7,hx-12,hy-6],teal);
  spot(hx-11,hy-9-crest,2,1,side?teal:blue);
  spot(hx-10,hy-10-crest,0,0,cream);
  fill([hx+5,hy-2,hx+15,hy+1,hx+4,hy+2],outline);
  pen([hx+6,hy,hx+13,hy+1],sun);
  pen([hx+6,hy+2,hx+11,hy+(open?4:2)],gold);
  pen([hx-5,hy-2,hx,hy-3,hx+4,hy-2],cream);
  spot(hx+2,hy,2,2,outline);spot(hx+3,hy-1,0,0,'#ffffde');
  pen([hx-4,hy+2,hx+2,hy+4,hx+5,hy+3],teal);
  pen([hx+5,hy+2,hx+1,hy+5,12,-13],cream,2);
  for(let i=0;i<5;i++)spot(4+i*2,hy+6+round(sin(i*.7)*2),1,1,i%2?sun:cream);
  if(flying){
    const high=lift>0;
    const edge=-14-lift;
    fill([4,-15,-4,-19,-23,edge-5,-32,edge-2,-31,edge+4,-17,edge+10,-2,-9,4,-9],deep);
    for(let j=0;j<6;j++) {
      const end= -11+j*2;
      const ey=edge+(high?j*2:-j);
      pen([-3,-14,-12,end,-29-j,ey],outline,4);
      pen([-3,-14,-12,end,-29-j,ey],j%2?blue:teal,2);
      spot(-29-j,ey,1,1,j%2?cream:gold);
    }
  }else{
    fill([4,-17,-4,-22,-15,-19,-24,-20,-30,-25,-29,-19,-21,-12,-8,-8,2,-10,6,-14],outline);
    fill([4,-17,-4,-21,-16,-18,-26,-20,-21,-14,-8,-9,1,-11,5,-14],blue);
    pen([-26,-20,-18,-18,-9,-19,0,-19,4,-16],teal,2);
    pen([-24,-17,-17,-14,-8,-11,1,-12],teal);
    pen([-23,-16,-19,-15,-15,-13],cream);
    for(let i=0;i<3;i++)pen([-11-i*3,-16,-14-i*3,-14],deep);
  }
  // Wing cross, echoed from the textile.
  diamond(c,xs-5,ys-15,4,deep);
  pen([-8,-15,-2,-15],cream);pen([-5,-18,-5,-12],cream);
  spot(-5,-15,1,1,gold);
  return c.canvas;
}

function gardenLady(c,x,y,phase,fan) {
  c.save();c.translate(x-40,y-66);
  const wine='#70253a',ink='#302339',blush='#ec705d',silk='#ffc886',milk='#fff0bf';
  const drift=sin(phase*2.8)*2;
  oval(c,36,65,26,3,'#38243573');
  // The long silk scarf recedes behind the sleeves, then returns across the skirt.
  for(let i=0;i<=36;i++) {
    const v=i/36,sy=31+v*14+sin(phase*3+v*6)*v*4+v*v*4;
    rect(c,39-i,sy,2,4-v*2,'#a62d42');dot(c,39-i,sy,silk);
  }
  poly(c,[38,23,44,24,46,32,49,44,57,61,53,64,27,66,13,64,23,59,33,33],ink);
  poly(c,[34,28,44,28,47,41,55,61,44,64,17,64,25,59],wine);
  poly(c,[35,33,43,32,44,44,52,60,43,62,23,63,28,58],blush);
  poly(c,[40,34,43,34,46,51,50,61,45,61],silk);
  path(c,[36,35,30,51,23,60],wine,2);path(c,[38,36,35,53,33,62],'#a5353b',3);
  path(c,[42,39,41,52,44,61],'#eb5045',2);
  path(c,[20,63,35,62,43,62,54,60],'#fdb558',2);
  for(let i=0;i<7;i++)diamond(c,27+i*4,58+round(cos(i*.6)),1,milk);
  poly(c,[31,22,38,18,46,21,48,28,43,34,34,32],ink);
  poly(c,[33,22,39,20,45,21,46,27,43,32,34,31],'#347375');
  path(c,[38,21,44,26,45,22],milk);rect(c,33,30,13,3,'#c13433');rect(c,33,30,13,1,silk);
  const fx=56+round(fan*3),fy=19+round(fan*6);
  line(c,fx,fy,48,33,'#88322d',2);line(c,fx,fy,48,33,silk);
  oval(c,fx,fy,6,7,'#b8663c');oval(c,fx,fy,5,6,milk);
  path(c,[fx-3,fy+4,fx,fy+1,fx+1,fy-2],'#bb8050');
  for(const [i,j] of [[-2,0],[2,-2],[0,-3]])dot(c,fx+i,fy+j,blush,2);
  oval(c,50,28,3,2,silk);
  poly(c,[35,24,39,24,44,29,49,26,52,31,47,36,43,40,35,39,32,34],'#195263');
  poly(c,[34,24,38,24,44,31,48,27,50,31,41,37,35,37,33,32],'#72ada2');
  path(c,[35,24,39,26,45,32,49,28],milk,2);
  path(c,[31,24,33,31,42,36,47,34,50+drift,44,47+drift,51],'#d94149',3);
  path(c,[31,24,35,31,42,35,47,33,51+drift,44],silk);
  rect(c,38,17,5,6,'#f4a268');
  oval(c,39,13,6,7,ink);oval(c,41,14,4,5,silk);
  poly(c,[43,10,47,14,45,15,44,18,41,18,40,12],milk);
  rect(c,43,13,2,1,ink);dot(c,43,15,blush);dot(c,45,16,wine);
  oval(c,37,11,5,5,ink);oval(c,34,15,4,5,ink);
  oval(c,37,6,5,5,ink);oval(c,39,4,4,3,ink);
  path(c,[35,4,39,2,42,3],'#614051');
  path(c,[30,10,38,7,44,8],'#fac373');
  diamond(c,33,9,3,'#ed5653');diamond(c,33,9,1,milk);
  line(c,32,10,30+drift,18,'#d48151');dot(c,30+drift,18,milk,2);
  dot(c,39,16,milk,2);
  c.restore();
}

function gardenDeer(c,x,y,travel,time) {
  // A doe facing left. Offset the hind pair from the front pair, fixing the hooves
  // to the path during their weight-bearing half-cycle.
  c.save();c.translate(round(x)-26,round(y)-38);
  oval(c,30,38,23,3,'#542d414e');
  oval(c,27,38,17,2,'#4d273c46');
  const shade='#65333a',sun='#f1a457',cream='#ffe2a5';
  const walk=smooth(travel*18)*smooth((1-travel)*18);
  for(let j=0;j<4;j++){
    const u=(travel*6+j*.5+(j>=2?.21:0))%1;
    const stride=(u<.5?u-.25:.25-smooth((u-.5)*2)*.5)*22;
    const hip=(j>1?35:19)+(j%2?1:-1),hoof=hip+stride*walk+(j%2?1:-2);
    const tip=37-max(0,-sin(u*tau))*5*walk;
    const knee=(hip+hoof)/2+(j<2?-1:2);
    path(c,[hip,21,knee,29,hoof,tip],j%2?'#a75534':shade,2);
    if(j%2)path(c,[hip-1,21,knee-1,29,hoof-1,tip],sun);
    rect(c,hoof-2,tip,3,1,'#3d2433');
  }
  const nod=round(1+sin(time*1.8+travel*12*PI));
  oval(c,28,19,14,7,shade);oval(c,27,18,13,6,'#a54a2a');oval(c,31,18,10,5,'#e88738');
  path(c,[17,22,26,24,32,23],cream);
  path(c,[15,18,18,13,29,12,36,13,40,16],cream);
  for(let j=0;j<7;j++)dot(c,23+j*2,15+j%3,cream,j%2?1:2);
  path(c,[39,17,44,15,45,12],cream,2);
  // Pivot at the shoulder as the deer reaches the water.
  const graze=smooth((travel-.947)/.053)*smooth((sin(time*1.04)+.6)*1.1);
  c.translate(18,19);c.rotate(-1.78*graze);c.translate(-18,-19);
  oval(c,12,8+nod,6,5,shade);
  poly(c,[14,4+nod,19,15,24,20,17,23,11,11+nod],shade);
  poly(c,[14,6+nod,20,16,23,19,17,21,11,9+nod],sun);
  line(c,11,10+nod,17,21,cream);
  oval(c,11,8+nod,5,4,'#e28c46');
  line(c,11,6+nod,6,1+nod,shade,2);line(c,13,6+nod,19,1+nod,cream,3);
  line(c,14,6+nod,19,1+nod,shade);
  line(c,8,8+nod,4,11+nod,sun,3);rect(c,4,12+nod,5,1,cream);
  dot(c,3,10+nod,'#211c29',2);dot(c,9,7+nod,'#281f27',2);dot(c,10,7+nod,'#fffbdc');
  c.restore();
}

function createGarden(audio, onPair, quiet) {
  const art=createGardenArt();
  const scroll=gardenScroll();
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
    ['fan','轻摇团扇',355,337,.46,51],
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
      gardenDeer(c,755-132*travel,336+round(2*sin(travel*PI)),travel,clock);
    });
    panel(a.west,.46,374);
    panel(a.front,.84,408);
    ctx.restore();
    // The foliage is intentionally outside the landscape's sloping side mask.
    panel(a.willow,-.15,317);
    onCard(.46,374,c=>{
      const dt=t-lastBloom;
      const sway=!quiet&&dt<1.6?round(2.7*sin(dt*12)*Math.exp(-2.2*dt)):0;
      c.save();
      if(sway)c.transform(1,0,-sway/232,1,374*sway/232,0);
      c.drawImage(a.tree.canvas,0,0);
      c.restore();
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
      gardenLady(c,355,373,clock,hand<2.5?sin(hand*8)*(1-hand/2.5):0);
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
