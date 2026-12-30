'use strict';
// 日出时，五瓣金梅从日轮向外舒展。云与星在后，远山和真梅压住日轮下缘。
function snowDawn(quiet) {
  const r=createRng(12631);
  const disk=sheet(232,232),halo=sheet(232,232);
  for(const c of [disk,halo])c.translate(116,116);
  const at=(a,d)=>[d*cos(a),d*sin(a)];
  pixelGlow(halo,0,0,114,114,'#ff823097',12,1.26);
  for(let i=0;i<160;i++){
    const a=tau*i/160-PI/2;
    const d=60+9*cos(5*(a+PI/2));
    const end=d+(i%8===0?18:i%2===0?8:3)+r.R(0,4);
    line(halo,...at(a,d-9),...at(a,end),i%4?'#ffb64e59':'#ffdc7acd');
    if(i%8===0)diamond(halo,...at(a,end+3),1.6,'#ffdf8c');
  }
  for(let k=0;k<5;k++){
    halo.save();halo.rotate(k*tau/5);
    const petal=new Path2D('M0 -28 C-12 -36 -42 -43 -26 -63 C-16 -77 -4 -73 0 -70 C4 -73 16 -77 26 -63 C42 -43 12 -36 0 -28Z');
    const grad=halo.createLinearGradient(0,-70,0,-35);
    grad.addColorStop(0,'#ffab2c45');grad.addColorStop(.35,'#ff682d8c');grad.addColorStop(1,'#fff7b633');
    halo.fillStyle=grad;halo.fill(petal);
    halo.strokeStyle='#ffc767';halo.lineWidth=1.4;halo.stroke(petal);
    halo.scale(.89,.94);halo.strokeStyle='#ffe4959e';halo.stroke(petal);
    for(let j=-2;j<=2;j++){
      const dx=j*8,y=-62+abs(j)*3;
      line(halo,0,-38,dx,y,'#ffce6ca3');
      oval(halo,dx,y,1.6,1.6,'#fff6b4');
    }
    halo.restore();
  }
  // 金边内的色线与云气分开绘制，留下朱金渐层。
  for(const [d,col] of [[45,'#ffbc58'],[44,'#da5822'],[42,'#ffdf8a'],[40,'#af4421']]) oval(disk,0,0,d,d,col);
  for(let y=-38;y<=38;y++){
    const w=round(sqrt(38*38-y*y));
    const phase=(y+38)/76;
    const g=round(216-phase*114+8*sin(y*.28)),b=round(107-67*phase);
    rect(disk,-w,y,w*2+1,1,'rgb(255,'+g+','+b+')');
    for(let j=0;j<4;j++)dot(disk,r.I(-w,w),y,j%2?'#fff0a832':'#cb653430');
  }
  for(let i=0;i<60;i++)dot(disk,...at(i*tau/60,43),'#fff5aa',i%5?1:2);
  for(const [x,y,w] of [[-52,13,48],[-54,17,69],[10,6,42],[-12,26,73],[19,-12,31],[-46,-9,12]]){
    rect(disk,x,y,w,1,'#ffeda0c4');
    rect(disk,x+w*.2,y+2,w*.68,1,'#bd433972');
  }
  function rise(c,t,sun){
    if(sun<=0)return;
    c.save();c.translate(335,round(201-94*sun));
    c.globalAlpha=smooth(sun*1.55);
    const k=.56+.44*sun;
    c.scale(k,k);
    c.save();
    const open=smooth((sun-.15)/.85);
    const swell=.5+.5*open+.024*sin(t*1.35);
    c.scale(swell,swell);c.rotate(-.28*(1-open));
    c.globalAlpha*=open;
    c.drawImage(halo.canvas,-116,-116);c.restore();
    c.drawImage(disk.canvas,-116,-116);
    for(let j=0;j<5;j++){
      const a=tau*j/5-PI/2;
      const f=.5+.5*cos(2.3*t+j*1.256);
      c.globalAlpha=f*open;
      const [x,y]=at(a,71*swell);
      pixelGlow(c,x,y,15,15,'#ffa628d0');gleam(c,x,y,1+f*2,'#fff6be');
    }
    c.restore();
  }

  // 每只喜鹊的近翅、远翅和尾羽分别摆动。收翅时只剩窄小的侧影。
  function magpie(c,x,y,size,phase,bank,opacity) {
    c.save();c.translate(round(x),round(y));c.rotate(bank);c.scale(size,size);
    c.globalAlpha=opacity;
    const ink='#101629';
    function wing(back){
      const a=phase+(back ? .45 : 0),flap=sin(a);
      const span=24*flap;
      const sweep=6*cos(a);
      c.save();
      c.translate(back?-3:1,0);
      for(let i=0;i<9;i++){
        const x=3+i*2;
        const dx=-12+3.7*i+sweep+i*i*.09;
        const dy=span*(1.12-i*.053)+.95*i;
        const midX=-7+i*1.6+sweep*.4,midY=-span*.6-1;
        line(c,x*.4,0,midX,midY,ink,4);
        line(c,midX,midY,dx,-dy,ink,3);
        line(c,midX,midY,dx,-dy+1,back?'#364767':i<3?'#62d7d7':'#26759b',1);
        if(i<6)line(c,midX,midY,midX+(dx-midX)*.62,midY-(dy+midY)*.62,back?'#9aabc1':'#fff1ce',2);
        dot(c,dx,-dy,'#ffcb72',1);
      }
      path(c,[0,1,-8+sweep*.4,-span*.6-2,-13+sweep,-span*1.12],'#ffe9b0');
      c.restore();
    }
    wing(true);
    for(let j=0;j<3;j++){
      const tip=5+sin(phase*.5)*2+j*3;
      line(c,6,1,36-j*3,tip,ink,4);
      line(c,8,1,36-j*3,tip,j===0?'#eda961':'#32869b',1);
    }
    oval(c,0,0,12,6,ink);oval(c,-1,2,7,4,'#ffedd2');
    wing(false);
    oval(c,-9,-3,5,5,ink);dot(c,-11,-4,'#ffcf65',2);
    line(c,-13,-4,-19,-3,'#e6a058',2);
    path(c,[-13,-7,-9,-8,-5,-7,0,-6],'#ffebad');
    c.restore();
  }
  function flock(c,elapsed) {
    if(elapsed<=0)return;
    // 从树冠右后方升起，掠过金日再没入松林。近处两只速度更快。
    const t=quiet?1.91:elapsed%10.4;
    const group=[[0,0,.44,0],[.46,-20,.66,1.7],[.92,16,.37,4.6],[1.42,4,1,2.4],
      [1.92,-16,.54,.5],[2.38,26,.76,3.9],[2.8,-3,.38,4.8]];
    for (const [lag,dy,scale,a] of group) {
      const progress=(t-lag)/(5.1-1.32*scale);
      if(progress<0||progress>1)continue;
      const x=861-806*progress;
      const y=59+dy+82*(2*progress-1)**2+sin(progress*10+a)*8;
      const opacity=smooth(progress*8)*smooth((1-progress)*8);
      const wing=progress*38+a+1.3*sin(progress*10+a);
      magpie(c,x,y,scale*(.86+.22*sin(progress*PI)),wing,.33-.74*progress,opacity);
    }
  }
  return {rise,flock};
}

function snowFestival(quiet) {
  const rng=createRng(46271), dawn=snowDawn(quiet);
  // 云头卷丝与细碎雪星在远山后。边角压暗，中间留出月与日的位置。
  const sky=sheet(1440,700);
  sky.translate(240,160);
  for(let i=0;i<1940;i++){
    const x=rng.I(-190,1150),y=round(45+sin(.008*x)*39+rng.gaussian()*53);
    if(hypot(x-266,y-98)<28)continue;
    dot(sky,x,y,rng.pick(['#f8d09298','#fef7e75d','#a7c8ff8c','#ffbf854f','#e8ddff55']),i%83===0?2:1);
  }
  function clouds(x,y,s,side){
    sky.save();sky.translate(x,y);sky.scale(s*side,s);
    const d='M-96 26Q-50 26 -29 6C-4 -19 31 -10 24 5C22 12 6 15 7 5C8 2 13 1 12 6 M24 7C45 12 49 -21 30 -24C38 -50 72 -40 65 -21C61 -7 41 -13 49 -23C51 -25 55 -24 55 -21 M65 -21C84 -32 115 -6 92 5C77 11 69 -3 81 -4 M95 3Q118 2 130 17Q137 22 160 21L85 23Q22 18 -26 37L35 31Q56 28 84 30';
    const cloud=new Path2D(d);
    for(let i=5;i>=0;i--){
      sky.strokeStyle=i===0?'#ffc676ad':i===4?'#ffbe7249':'#ff9b5226';
      sky.lineWidth=i===0?1.45:1;
      sky.stroke(cloud);
      sky.translate(1,-2);
    }
    sky.restore();
  }
  clouds(-26,265,1.15,1);clouds(1008,224,1.05,-1);
  sky.globalAlpha=.45;
  clouds(213,476,.58,1);clouds(749,477,.62,-1);
  sky.globalAlpha=1;
  clouds(823,314,.58,1);clouds(171,174,.59,-1);
  const stars=Array.from({length:74},()=>[rng.I(-52,1010),rng.I(6,199),rng.R(0,tau)]);
  function heaven(c,t,sun) {
    c.save();
    c.globalAlpha=.62+.25*sun;
    c.drawImage(sky.canvas,-240,-160);
    for(const [x,y,phase] of stars) {
      const f=.52+.48*sin(t*1.8+phase);
      c.globalAlpha=f*f*.89;
      if(f>.91) gleam(c,x,y,1.45,'#fff1ca');
      else dot(c,x,y,'#e0f3ff',2);
    }
    c.restore();
  }
  // 绣球灯用透光的五瓣外壳与金属花心。不同高度的流苏各有摆动。
  function makeLamp(on) {
    const c=sheet(42,48);c.translate(21,24);
    const edge=on?'#fc9139':'#864545',ink='#501c32';
    for(const s of [-1,1]){
      path(c,[-9,14*s,-11,16*s,0,19*s,11,16*s,9,14*s],ink,3);
      rect(c,-9,16*s-1,19,2,on?'#ffca68':'#cf7d50');
    }
    for(let j=0;j<5;j++){
      const a=tau*j/5-PI/2,x=round(cos(a)*8),y=round(sin(a)*8);
      oval(c,x,y,9,9,ink);
      oval(c,x,y,8,8,edge);
      oval(c,x,y,7,7,on?'#ff5c23':'#a52c40');
      oval(c,x,y,6,6,on?'#ed6027':'#c93c42');
      line(c,0,0,round(x*1.78),round(y*1.78),on?'#ffe990':'#ff9651');
    }
    for(const [r,cold,warm] of [[11,'#a62437','#ffbd53'],[9,'#7c1931','#a83a23'],[8,'#ec5e39','#ff8230'],[5,'#ffab58','#ffca58']]){
      oval(c,0,0,r,r,on?warm:cold);
    }
    for(let j=0;j<5;j++){
      const a=j*tau/5-PI/2;
      oval(c,round(5*cos(a)),round(5*sin(a)),3,3,on?'#ffe9a4':'#fb9352');
      dot(c,round(5*cos(a)),round(5*sin(a)),on?'#ff8a37':'#b12a31',2);
    }
    diamond(c,0,0,4,on?'#ffffff':'#ffe49a');
    for(const s of [-1,1]){
      rect(c,-8,16*s,17,2,'#69232a');
      rect(c,-6,16*s,13,1,'#ffc868');
      diamond(c,0,19*s,2,on?'#ffdb7e':'#d58146');
    }
    return c.canvas;
  }
  const cold=makeLamp(false),hot=makeLamp(true);
  // 挂点、垂距、前后景深、亮灯延时。背枝先画，让树冠盖住绳头和一部分灯罩。
  // 灯身与流苏按深度一起缩放，镜头移动时只改变绳子的投影角，不挪动枝上的悬点。
  const pine=[[143,202,34,.08,.04],[184,209,43,-.34,.28],[269,198,26,-.24,.5]];
  const plum=[[391,163,38,-.27,.04],[451,147,55,-.14,.32],[534,140,38,.23,.48],
    [658,214,33,.40,.71],[696,151,35,.29,.99],[774,180,66,.68,1.18],[833,178,29,-.18,1.38]];
  function lamps(c,isPine,t,elapsed,point,behind,shake=0) {
    const group=isPine?pine:plum;
    const plane=isPine?-.05:.22;
    const [bx,by]=point(480,0,plane);
    for(const [x,y,h,depth,delay] of group) {
      if((depth<plane)!==behind)continue;
      const k=.56/(1-.78*depth);
      const [px,py]=point(480,0,depth);
      const lean=-Math.atan2(px-bx,h+py-by);
      const strength=clamp(.79+depth*.43);
      const dt=elapsed-delay;
      const lit=elapsed<0 ? 0 : quiet?1:smooth(dt/.41);
      const flash=!quiet&&dt>=0&&dt<1?sin(dt*PI)**3:0;
      const pulse=.89+.10*cos(t*3+delay*6);
      c.save();c.translate(x,y);
      c.rotate(lean);
      if(!quiet)c.rotate(.048*sin(t*(2.24-.75*k)+delay*4)+shake*.2);
      c.globalAlpha=strength;
      line(c,0,-4,0,h-10*k,'#5a1631',k>.7?2:1);
      line(c,0,0,0,h-14*k,lit>.5?'#ffd578':'#d45644');
      diamond(c,0,(h-15*k)*.47,2,'#ffd98c');
      c.translate(0,h);c.scale(k,k);
      pixelGlow(c,0,0,59,57,'#ff5225bf',7,1.63,.29+lit*.65);
      c.drawImage(cold,-21,-24);
      c.globalAlpha=lit*strength;
      if(lit)c.drawImage(hot,-21,-24);
      c.globalAlpha=strength;
      c.save();c.translate(0,19);
      if(!quiet)c.rotate(.12*sin(t*2.2+x)+.3*shake);
      diamond(c,0,4,3,'#881a30');diamond(c,0,4,2,'#fbba46');
      for(let j=-2;j<=2;j++)line(c,j*.64,7,j*1.35,19+cos(j)*4,j%2?'#b51c34':'#f44529');
      rect(c,-2,8,5,2,'#ffbe6d');
      c.restore();
      if(lit>0){
        pixelGlow(c,0,0,39,35,'#ffac3324',7,1.4,lit*pulse);
        if(flash>0){
          pixelGlow(c,0,0,56,53,'#ff9934bb',7,1.6,flash);
          gleam(c,0,0,8*flash,'#fff9af');
        }
      }
      c.restore();
    }
  }
  // 用前后两股金丝绕着喜鹊上升。落枝之后，细线末端逐渐散成星点。
  function feather(c,flight,u) {
    if(quiet||u<0||u>1.68)return;
    c.save();
    for(let j=0;j<58;j++){
      const f=u-j/91;
      if(f<0||f>1)continue;
      const [x,y]=flight(f),a=1-j/58;
      c.globalAlpha=a*a;
      if(j%5===0)pixelGlow(c,x,y,15,14,'#ffc25fa9');
      for(const s of [-1,1]){
        const dx=s*sin(f*19)*j*.21,dy=s*cos(f*13)*j*.12;
        dot(c,x+dx,y+dy,s<0?'#fff6b1':'#ffb952',j<20?3:2);
      }
      if(j%6===0)gleam(c,x+sin(f*21)*j*.46,y+cos(j)*j*.35,1.8,'#ffe9ae');
    }
    c.restore();
  }

  // 每一丛梅心先透金，再露出浅色复瓣。高光随风错开，晚霞里保留暗枝。
  const buds=[];
  for(let j=0;j<138;j++){
    const [x,y,r]=rng.pick([[412,150,29],[477,110,32],[542,91,42],[608,132,30],[535,148,42],[686,173,53],[729,140,34],[783,194,40],[505,219,42],[593,213,33],[818,181,24],[794,228,17]]);
    const a=x+rng.R(-r,r);
    buds.push([a,y+rng.R(-13,8),rng.R(1.6,5.3),rng.R(0,tau),(a-370)*.003+rng.R(0,.44)]);
  }
  function blossom(c,t,elapsed) {
    if(elapsed<0)return;
    c.save();
    for(const [x,y,r,phase,delay] of buds) {
      const u=elapsed-delay;
      if(!quiet&&u<=0)continue;
      const glow=.5+.5*sin(phase+t*1.75);
      const power=quiet?1:smooth(u/.5);
      const hot=quiet?0:sin(PI*clamp(u/1.3));
      c.globalAlpha=power*(.41+.44*glow);
      if(r>3.5)pixelGlow(c,x,y,13,12,'#ff97378f',6,1.41,.62+hot*.36);
      if(r>3)for(let j=0;j<5;j++){
        const a=tau*j/5+phase;
        oval(c,x+cos(a)*r*.69,y+sin(a)*r*.68,1.56,1.42,j%2?'#ffac56':'#ffe2a5');
      }
      dot(c,x,y,'#fffada',2);
      if(hot>.66||glow>.961)gleam(c,x,y,r*.54,'#fff9d9');
    }
    c.restore();
  }
  // 山后梅焰。每朵外轮廓由五瓣曲线采样，另有一圈花蕊和垂金。
  const palettes=[
    ['#fffce2','#ffda74','#ff7e35','#ff9a38a6'],
    ['#ffe9c7','#ffadb0','#ff567a','#fb496785'],
    ['#e3fffd','#95f9fa','#559de4','#57d7ff7e']
  ];
  const blooms=[
    [0,101,132,43,0],[.36,826,107,43,1],[1.32,214,111,22,2],[2.48,903,181,24,0],
    [3.38,64,174,33,1],[4.22,769,77,29,0],[5.51,173,121,29,0],[6.01,865,137,45,2],
    [7.93,81,134,42,1],[8.25,727,80,21,1],[9.71,894,157,38,0],[10.38,211,115,23,2]
  ].map(([at,x,y,r,color])=>{
    const rot=rng.R(-.24,.24)-PI/2;
    const sparks=[];
    for(let i=0;i<156;i++){
      const ring=i<90, core=i>=132;
      const a=(ring?i/90:rng.rand())*tau;
      const petals=.55+.47*sqrt(.5+.5*cos(5*a));
      const reach=r*(ring?petals*rng.R(.965,1.04):core?rng.R(.12,.31):rng.R(.42,.92));
      sparks.push([cos(a+rot)*reach,sin(a+rot)*reach,rng.R(1.45,2.52)*(core ? .66 : 1),rng.R(9,26),rng.R(0,tau)]);
    }
    return {x,y,r,at,sparks,pal:palettes[color]};
  });
  function fireworks(c,elapsed) {
    if(elapsed<0)return;
    c.save();
    for(const {x,y,r,at,sparks,pal} of blooms){
      const dt=(quiet?1.05:elapsed%12)-at;
      if(dt<0||dt>2.97)continue;
      if(dt<.43){
        const f=dt/.43;
        for(let i=0;i<17;i++){
          const u=max(0,f-i*.014);
          c.globalAlpha=1-i/17;
          dot(c,x-13*(1-u)+2*sin(tau*u),y+137*(1-u)**2,pal[i>3?1:0],i>5?1:2);
        }
        c.globalAlpha=1;
        continue;
      }
      const t=dt-.43;
      c.globalAlpha=1;
      pixelGlow(c,x,y,66,64,pal[3],7,1.47,Math.exp(-2.6*t));
      if(t<.36)gleam(c,x,y,8*(1-t/.36),pal[0]);
      const fly=1-Math.exp(-3.62*t);
      for(const [dx,dy,life,g,a] of sparks) {
        if(t>life)continue;
        const b=t/life,shine=.7+.3*cos(a+t*16);
        const px=x+dx*fly+2*t*t,py=y+dy*fly+g*t*t*.43;
        const power=(1-smooth((b-.41)/.59))*(.25+.75*shine);
        const old=max(0,t-.137),tail=1-Math.exp(-3.62*old);
        c.globalAlpha=power*.56;
        line(c,x+dx*tail+2*old*old,y+dy*tail+g*old*old*.43,px,py,pal[2]);
        c.globalAlpha=power;
        dot(c,px,py,b<.35?pal[0]:pal[1],shine>.72?2:1);
        if(shine>.88 && b<.74)pixelGlow(c,px,py,6,6,pal[3]);
      }
    }
    c.restore();
  }

  // 只采样过去一小段雪径。后蹄附近最亮，越远越细，收步时从尾端收回。
  const spray=Array.from({length:98},(_,i)=>[i/98,rng.R(.65,1.38),rng.R(-1,1),rng.R(0,tau)]);
  function track(c,steps,ride,t,power) {
    if(!power)return;
    const length=min(ride,.30)*power;
    const head=snowAt(ride);
    const tip=head.x-18;
    const knot=steps[steps.length-1];
    const throb=knot?Math.exp(-5*(t-knot.born)):0;
    c.save();
    const dx=.8*sin(t*7);
    // 溅雪的雾光和靠地的反射分开，金芯沿弧线穿过冰蓝的尾焰。
    const points=[];
    for(let i=0;i<=56;i++){
      const q=i/56;
      const p=snowAt(ride-q*length);
      const x=p.x-18-12*q*power;
      const y=p.y+4-10*q+sin(10*q-t*4.7)*q*6;
      points.push([x,y]);
      if(!(i%3)){
        c.globalAlpha=power*(1-q)**1.45;
        pixelGlow(c,x,y,26,17,'#1cbeffaa',7,1.56);
        pixelGlow(c,x,p.y+7,22,6,'#84eaff61',5,1.48);
      }
    }
    for(let band=0;band<6;band++){
      let last;
      for(let i=0;i<points.length;i++){
        const q=i/56, u=1-q;
        const [x,base]=points[i];
        const y=base+(band===0?0:sin(7*q-t*4.1+band*1.3)*(1+11*q)+q*(band-3)*2.9);
        if(last){
          c.globalAlpha=power*u**1.18*(band===0 ? .92 : .69);
          line(c,last[0],last[1],x,y,['#c2ffff','#34b4f8','#6ef6ff','#fff6be','#ffc561','#8deaff'][band],max(1,round(u*(band===0?5:2))));
        }
        last=[x,y];
      }
    }
    // 两缕金色弧光从后蹄扬起，闪光沿弧向外走，末端散进雪雾。
    for(let j=0;j<2;j++){
      const phase=t*(j?6:4.7)+j*PI;
      let prev;
      for(let i=0;i<points.length;i++){
        const q=i/56, lift=sin(PI*q);
        const [x,y]=points[i];
        const py=y-2-lift*(9+j*4+6*sin(phase-8*q));
        if(prev){
          const flash=(.5+.5*cos(phase-12*q))**4;
          c.globalAlpha=power*(1-q**1.2)*(.47+.53*flash);
          line(c,prev[0],prev[1],x,py,j?'#ffbd54':'#fff7b5',flash>.71?2:1);
          if(flash>.985)gleam(c,x,py,3+throb,'#fffce6');
        }
        prev=[x,py];
      }
    }
    for(const [start,speed,s,a] of spray){
      const q=(start+t*.61*speed)%1;
      const [x,y]=points[floor(q*56)];
      const life=sin(PI*q)**.72;
      const px=x+5*sin(a+t*3)*life;
      const py=y-life*(11+19*s)+3*cos(q*10+a);
      const gold=s>.38;
      c.globalAlpha=power*life*(.73+.23*cos(q*14+a));
      if(s>.86){
        rect(c,px,py,2+2*abs(sin(a+q*7)),2,'#fa4154');dot(c,px+1,py-1,'#ffce93');
      }else if(a>5.15){
        gleam(c,px,py,life*3.25,gold?'#fff3b3':'#dfffff');
      }else{
        rect(c,px,py,1+speed,1.4,gold?'#ffd06b':'#8befff');
      }
    }
    c.globalAlpha=power;
    pixelGlow(c,tip,head.y+dx+3,24,15,'#b6ffffef',7,1.2,.78+.22*throb);
    for(let j=steps.length-1;j>=0;j--){
      const p=steps[j],f=(t-p.born)/.47;
      if(f>1)break;
      for(let k=0;k<12;k++){
        const px=p.x-f*(9+2.7*k),py=p.y-4*f*(1-f)*(7+9*abs(cos(k*4)))+f*(k-7);
        c.globalAlpha=power*(1-f);
        dot(c,px,py,k%3?'#ceffff':'#fff4a6',k%2?1:2);
      }
    }
    c.restore();
  }

  const drift=Array.from({length:104},()=>[rng.R(425,863),rng.R(70,205),rng.R(0,1),rng.R(-1,1),rng.R(0,tau)]);
  function petals(c,t,sun) {
    if(!sun)return;
    c.save();
    for(const [a,b,o,v,q] of drift){
      const f=(t*(.12+.03*v)+o)%1;
      const x=a-f*246+v*f*72+28*sin(f*6+q), y=b+f*235+15*sin(f*12+q);
      if(y>428||x<123)continue;
      const glint=.5+.5*cos(f*19+q);
      c.globalAlpha=sin(PI*f)*sun*(v>0 ? .93 : .79);
      if(v>.22){
        const w=1+3*glint;
        rect(c,x,y,w,2,q>3?'#ec2f45':'#ff745e');
        dot(c,x+1,y-1,'#ffd1a4',2);
      }else if(glint>.96)gleam(c,x,y,v<-.5?2:1,'#fff7bb');
      else dot(c,x,y,'#ffe597',q>3?2:1);
    }
    c.restore();
  }
  function edging(c,t,power) {
    if(!power)return;
    c.save();
    c.globalCompositeOperation='screen';
    for(let i=0;i<17;i++){
      const x=98+49*i;
      const bright=.5+.5*cos(i*.63-t*2.4);
      c.globalAlpha=power*(.26+.7*bright**4);
      pixelGlow(c,x,440,40,9,'#ff8d2cab',5,1.53);
      if(bright>.96)gleam(c,x+8,439,2,'#ffe795');
    }
    c.restore();
  }
  return {heaven,dawn,fireworks,lamps,feather,blossom,track,petals,edging};
}
