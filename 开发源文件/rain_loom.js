'use strict';
// 卷六 · 屋檐、推窗、江城、灯舟和水上织纹保持独立，与天井共用视差坐标。
function createRainLoom(art,night) {
  const r=createRng(668051),town=card(),door=card(),weft=card(),curtain=card(),mirror=card();
  const green=['#082022','#123a35','#185144','#18654f','#3f8c68','#86af71','#c9c881'];
  // 城市只在两扇木格窗之间露出。石桥与灯舟各有水线，塔尖落在中间一格。
  rect(town,281,124,398,165,ramp(town,140,126,['#0b2b45','#26728a','#71c9c5','#f4c7a2','#37758b']));
  for(let k=0;k<3;k++){
    for(let x=281;x<681;x++){
      const y=179+k*15+sin(x*.031+k*6)*10+9*sin(x*.063-k*3)+3*cos(x*.264)+r.I(-1,2);
      rect(town,x,y,1,255-y,['#316f83','#23556c','#123e52'][k]);
    }
    for(let i=0;i<36;i++)rect(town,r.I(302,625),r.I(191,205)+k*15,r.I(14,55),r.I(1,3),'#b4ebdc30');
  }
  pixelGlow(town,502,205,112,53,'#9afcea93',8,1.4);
  function roof(c,x,y,w,ht){
    for(let i=-w;i<=w;i++){
      const a=abs(i/w),b=y-round(5*a**4),h=max(1,round(ht*(1-a**3)));
      rect(c,x+i,b-h,1,h+2,'#111f31');
      if(i%4===0)rect(c,x+i,b-h,1,h,'#385365');
      dot(c,x+i,b-h,'#849f9c');
      dot(c,x+i,b,'#cf8847');
      if(i%3===0)dot(c,x+i,b+1,'#ffd488');
    }
  }
  for(const [x,y,w] of [[397,210,13],[532,168,18],[606,195,15]]){
    line(town,x,y-20,x,y,'#17253a',2);
    dot(town,x-1,y-17,'#ffdc83',2);
    for(let i=0;i<5;i++){
      const a=x-w-i,b=y+11*i;
      rect(town,a+5,b,(w+i-5)*2,14,'#452939');
      for(let j=a+7;j<x+w+i-7;j+=4)rect(town,j,b+2,2,4,r.pick(['#ffb659','#f67733','#ffda91']));
      roof(town,x,b,w+i,i?6:12);
    }
    pixelGlow(town,x,y+23,36,37,'#f5984b55');
  }
  for(let x=291;x<660;x+=r.I(21,36)){
    const y=r.I(216,234);
    rect(town,x-17,y,34,40,'#142c39');
    for(let i=0;i<6;i++){
      rect(town,x-15+i*5,y+4,3,r.I(4,8),r.pick(['#ff9841','#f5c16a','#ffcf8d','#563538']));
      dot(town,x+i*5-16,y+12,'#d05436',2);
    }
    roof(town,x,y,21,9);
    pixelGlow(town,x,y+8,24,12,'#ff854338');
  }
  rect(town,281,244,400,41,ramp(town,244,37,['#42758a','#175363','#123b50','#0b2936']));
  for(let i=0;i<640;i++){
    const x=r.I(285,662),y=r.I(244,281);
    rect(town,x,y,r.I(1,13),1,sin(x*.146+y*.08)>.55?r.pick(['#fed488a1','#ee7e4766','#ffcc6670']):r.pick(['#9ad3d780','#102e4a90']));
  }
  for(let i=-130;i<=130;i++){
    const x=465+i,y=round(245-26*Math.exp(-((i/77)**2)));
    const base=abs(i)<30?round(247-sqrt(900-i*i)*.63):248;
    rect(town,x,y,1,base-y,'#142b38');
    dot(town,x,base-2,'#67969b');
    rect(town,x,y,1,2,'#699097');
    dot(town,x,y-5,'#ca9c67');
    if(i%10===0)rect(town,x,y-7,2,7,'#9bb9b5');
    if(i%40===0){dot(town,x,y-10,'#ff9342',4);pixelGlow(town,x,y-8,11,11,'#ffab64a8')}
  }

  // 月窗花格。两边的菱花小窗保留暖光，中间一对屏门横向退到柱后。
  function lattice(c,x,y,w,h) {
    rect(c,x,y,w,h,'#231920');
    rect(c,x+2,y+2,w-4,h-4,'#79433a');
    rect(c,x+5,y+5,w-10,h-10,ramp(c,y,h,['#542a2b','#d57a41','#f2ae5c','#a74c32','#502729']));
    for(let j=7;j<w-4;j+=7){
      rect(c,x+j,y+4,2,h-8,'#482329');
      dot(c,x+j,y+4,'#d38645');
    }
    for(let j=12;j<h-4;j+=17)rect(c,x+3,y+j,w-6,2,'#51232a');
    for(let j=10;j<w-7;j+=14)for(let k=21;k<h-9;k+=17){
      diamond(c,x+j,y+k,6,'#4a2329');diamond(c,x+j,y+k,4,'#b56138');diamond(c,x+j,y+k,2,'#ffca6e');
    }
    for(const a of [1,w-4])rect(c,x+a,y,1,h,'#ce8052');
  }
  for(const x of [277,618]) lattice(art.courtyardWall,x,171,65,98);
  rect(door,330,145,300,141,ramp(door,145,141,['#122a36','#3f6b75','#76948c','#41615e','#122932']));
  for(let i=0;i<1600;i++)rect(door,r.I(330,626),r.I(149,278),r.I(1,5),r.I(1,3),r.pick(['#02232918','#dbd3a31c']));
  for(const x of [335,563])lattice(door,x,160,62,104);
  const wx=480,wy=212;
  pixelGlow(door,wx,wy,106,74,'#ff954eb5',10,1.3);
  for(const [rad,col] of [[62,'#102130'],[59,'#936147'],[57,'#efad69'],[56,'#412730'],[51,'#99562f'],[49,'#ffe3a1']]){
    oval(door,wx,wy,rad,rad,col);
  }
  door.save();door.beginPath();door.arc(wx,wy,49,0,tau);door.clip();
  rect(door,428,160,104,105,ramp(door,161,106,['#752a29','#ec8749','#ffda8c','#ea8b4d','#ffce7b','#8f4739']));
  oval(door,464,193,14,14,'#fff1b0');
  for(let k=0;k<3;k++)for(let x=428;x<532;x++){
    let y=212+k*15+sin(.08*x+2*k)*9+sin(.27*x-.2*k)*3;
    rect(door,x,y,1,266-y,['#c45d38','#923539','#572433'][k])
  }
  // 竹叶贴着窗沿探入暖色山水，让出中间的天空。
  const bambooRng=createRng(6831);
  for(const [x,y,span,up] of [[428,246,17,81],[434,256,13,67],[532,250,-19,87],[526,255,-7,65]]){
    const ink=up>74?'#492435':'#8e4035';
    line(door,x,y,x+span,y-up,ink,2);
    for(let k=1;k<5;k++){
      const px=round(x+span*k/5),py=round(y-up*k/5);
      const d=(k%2===0?-1:1)*Math.sign(span);
      const tip=px+d*bambooRng.I(8,19),ty=py-bambooRng.I(4,10);
      line(door,px-1,py,px+2,py,'#db9352');
      line(door,px,py,tip,ty,ink);
      for(let j=0;j<5;j++){
        const ax=tip-d*j*2,ay=ty+j;
        const dx=d*bambooRng.I(4,11),dy=bambooRng.I(4,12)*(j===1?-1:1);
        poly(door,[ax,ay,ax+dx*.6,ay+dy*.2,ax+dx,ay+dy,ax+dx*.34,ay+dy*.6],ink);
      }
    }
  }
  for(const [x,y,k] of [[491,189,4],[501,183,3],[495,179,2]]){
    path(door,[x-k,y-1,x-2,y-1,x,y+1,x+2,y-1,x+k,y-2],'#7e4030');
  }
  door.restore();
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    diamond(door,480+54*cos(a),212+54*sin(a),i%4?1:2,'#f3ba69')
  }
  rect(door,479,146,2,132,'#45262b');
  for(const x of [331,396,557,625])rect(door,x,150,4,125,'#3e2225');
  for(const y of [148,265,272]){
    rect(door,330,y,301,5,'#471c21');rect(door,330,y+1,301,1,'#b76636');
  }
  // 桥头的秋树遮住城脚，树冠不遮挡石桥中拱。
  for(const side of [-1,1]){
    for(let i=0;i<180;i++){
      const x=480+side*r.I(95,158),y=r.I(215,258)+sin(.11*x)*6;
      const col=r.pick(['#192435','#21434a','#2f5555','#814032','#bc492e']);
      oval(town,x,y,4,3,col);
      for(let k=0;k<6;k++)dot(town,x+r.I(-5,4),y-r.I(0,4),r.pick(['#df773b','#ffb861','#72a699','#224539']),1);
    }
  }
  for(let i=0;i<700;i++){
    const x=r.I(332,628),y=r.I(150,276);
    dot(town,x,y,i%3?'#06243335':'#dbfaee44');
  }
  pixelGlow(town,468,240,68,32,'#a0edee4d',8,1.5);
  pixelGlow(town,538,201,44,35,'#fd99462e',6,1.6);
  function open(c,amount,t,travel) {
    c.drawImage(art.courtyardWall.canvas,0,0);
    c.save();c.beginPath();c.rect(330,143,300,136);c.clip();
    c.drawImage(town.canvas,0,0);
    pixelGlow(c,530,198,95,64,'#fba02e83',8,1.5,amount);
    pixelGlow(c,421,212,81,43,'#f7652c84',7,1.5,amount);
    const bx=round(362+travel*185),by=round(262+sin(t*2));
    for(let i=0;i<9;i++)rect(c,bx-39-i*5,by+sin(i+t*3)*1.7+2,20,1,'#ffecae80');
    for(let i=0;i<24;i++)rect(c,bx+12+sin(t*2+i)*4,by+4+i*.53,2+i%4,1,'#ffaf54b0');
    poly(c,[bx-39,by-6,bx-20,by-2,bx+18,by-2,bx+39,by-7,bx+27,by+3,bx-29,by+3],'#0d1725');
    line(c,bx-32,by-3,bx+31,by-3,'#ce8140');
    rect(c,bx-22,by-16,37,13,'#5f3430');
    rect(c,bx-18,by-14,27,10,'#f9a24e');
    for(let i=-16;i<10;i+=6)rect(c,bx+i,by-14,2,11,'#623332');
    roof(c,bx-3,by-16,24,7);
    rect(c,bx-16,by-11,25,1,'#9a4129');
    rect(c,bx-24,by-5,40,2,'#442832');
    rect(c,bx-25,by-3,42,1,'#f4b856');
    for(let i=-15;i<14;i+=5)dot(c,bx+i,by,'#c17f4b');
    // 船头撑篙人及竹篙。
    const reach=sin(t*2.8),tip=bx-42+9*reach;
    line(c,bx-23+reach*3,by-14,tip,by+3,'#ecac69');
    rect(c,tip-4,by+3,9,1,'#ffebad');
    line(c,bx-24,by-5,bx-28,by-11,'#121728',3);
    oval(c,bx-29,by-13,2,2,'#301824');
    poly(c,[bx-34,by-14,bx-29,by-18,bx-24,by-14],'#e7a540');
    rect(c,bx+20,by-17,2,14,'#3d2024');
    oval(c,bx+21,by-11,3,4,'#ff5a25');
    pixelGlow(c,bx+20,by-11,22,19,'#ffb343bb');
    const shift=round(amount*149);
    c.drawImage(door.canvas,330,143,150,136,330-shift,143,150,136);
    c.drawImage(door.canvas,480,143,150,136,480+shift,143,150,136);
    c.restore();
    rect(c,321,276,318,4,'#221d25');
    rect(c,324,276,310,1,'#cb8454');
    for(const x of [322,630]){
      rect(c,x,145,9,134,'#231822');
      rect(c,x+2,145,4,132,'#793327');
      rect(c,x+5,145,1,132,'#f2aa65');
    }
    pixelGlow(c,477,204,122,91,'#ffac4933',7,1.7,1-amount);
  }
  // 湿瓦与梁底木作，宫灯投下的暖光和檐外冷光分开。
  const e=art.eaves;
  e.save();e.globalCompositeOperation='source-atop';
  for(let x=123;x<840;x++){
    const a=(x-427)/307,b=sin(x*.24)*1.8;
    for(let k=0;k<6;k++){
      const y=69+9*k-5*a*a;
      const spec=clamp(.35+.3*cos(x*.21)+.26*sin(x*.04+k*.3)+.19*sin(x*.08));
      e.globalAlpha=spec*.48;
      rect(e,x,y+b*.4,1,r.I(1,2),'#79bac4');
      rect(e,x,y+3,1,2,'#317585');
    }
  }
  e.globalAlpha=1;
  glow(e,474,81,238,60,'#72e7ea3a');
  for(const x of [227,737])glow(e,x,131,118,50,'#f780426e');
  e.restore();
  for(let i=0;i<18;i++){
    let x=215+i*31;
    rect(e,x,133,30,13,'#301825');
    rect(e,x,135,30,1,'#bc7044');
    rect(e,x,145,30,1,'#ac673e');
    for(let k=0;k<29;k++){
      dot(e,x+k,140+3*sin(k*PI/14),'#dda457');
      dot(e,x+k,140-3*sin(k*PI/14),'#875635');
    }
    diamond(e,x+14,140,4,'#318383');diamond(e,x+14,140,2,'#ffdf8f');
  }
  for(const s of [-1,1]){
    const x=480+s*286;
    for(const y of [154,161,358,365,393]){
      rect(e,x-10,y,20,4,'#34141c');
      rect(e,x-9,y+1,18,2,'#b46a39');rect(e,x-3,y+1,7,1,'#ffd389');
    }
    for(let i=0;i<7;i++){
      const a=x-s*(14+i*8);
      rect(e,a-4,144,8,7+(6-i)*5,'#391b23');
      rect(e,a-2,145,4,4+(6-i)*5,'#8a4329');
      diamond(e,a,146+(6-i)*5,2,'#d59a57');
    }
    for(let q=0;q<14;q++){
      const a=480+s*(184+r.I(-24,20)),h=r.I(8,50);
      for(let j=0;j<h;j+=3){
        const b=a+sin(j*.14+q)*5;
        line(e,b,145+j,b-2,149+j,'#1d503f');
        const l=r.I(4,10);
        line(e,b,145+j,b+j%2*10-5,145+j+l,r.pick(green),3);
        dot(e,b,145+j,'#97ac6b');
      }
    }
  }
  // 彩经与白经在边缘逐根换位。水中的花纹用水面蒙版扣掉石头和缸身。
  // 始终保留瓦当旁的细水，点亮后让雨丝的颜色落在屋瓦上。
  const glaze=card();
  glaze.drawImage(e.canvas,0,0);
  glaze.globalCompositeOperation='source-in';
  const sheen=glaze.createLinearGradient(166,0,795,0);
  ['#b92243','#ff426c','#ffb4ac','#2fa798','#23c5ab','#51cca6','#faabb1','#c92747','#841530'].forEach((v,i)=>sheen.addColorStop(i/8,v));
  rect(glaze,92,57,789,365,sheen);
  glaze.globalCompositeOperation='source-atop';
  for(let i=0;i<2300;i++)rect(glaze,r.I(130,827),r.I(68,124),r.I(1,4),1,'#fbeeb365');
  glaze.globalCompositeOperation='source-over';
  const ribbon=['#ab284b','#cb2852','#e65773','#f1a4a7','#e9d1bb','#8bcec0','#32b291','#087468','#085451','#147963','#45b397','#b6e2c4','#dfc8af','#be4652','#9c1d36','#702039'];
  for(let x=199;x<762;x++){
    const i=clamp(floor((x-198)/35)+r.I(-1,1)*Number(r.rand()<.29),0,15);
    const col=ribbon[i];
    const y0=147+round(sin(x*.034)*5),h=163+round(sin(x*.053)*15);
    const a=clamp((abs(x-480)-101)/74);
    curtain.globalAlpha=(.06+.91*a)*r.R(.38,.9);
    rect(curtain,x,y0,1,h,ramp(curtain,y0,h,[col,col+'c0',col+'60',col+'05']));
    if(r.rand()<.16)rect(curtain,x,y0,1,h*r.R(.3,.92),'#f2efe6b4');
  }
  // 白纬花枝跨过彩经的分界，靠近绢面两侧时逐渐隐去。
  curtain.globalAlpha=.76;
  for(const d of [-1,1]){
    const x=480+d*187;
    path(curtain,[x-24*d,157,x-10*d,187,x,202,x+d*13,242,x+d*34,263],'#ffe1b4',1);
    for(let j=0;j<7;j++){
      const y=181+10*j,a=x-10*d+5*j*d;
      line(curtain,a,y,a-14*d,y-8,'#ffd8b6',2);
      line(curtain,a,y,a+13*d,y-9,'#ffe2bb');
    }
    for(const [k,y,n] of [[-13,186,13],[14,227,20],[42,255,8]]){
      for(let j=0;j<26;j++){
        const a=j*tau/26,b=n*(.84+.18*sin(j*5));
        const u=x+k*d;
        path(curtain,[u,y,u+b*cos(a+.25)*.7,y+b*sin(a+.25)*.7,u+b*cos(a),y+b*sin(a)],j%3?'#ffe9d3':'#ffe1a1');
      }
    }
  }
  for(let y=286;y<410;y++){
    for(let x=252;x<=690;x++){
      const u=x+sin(y*.12+x*.023)*11+18*sin(y*.17)+(x-474)*.32;
      const k=clamp(floor((u-198)/35),0,15);
      const col=ribbon[k],v=sin(.042*x+y*.24+sin(.1*y)),b=(x%3?1:.78)*(.74+.19*v);
      weft.globalAlpha=b;
      dot(weft,x,y,col);
      if(v>.86)dot(weft,x,y,'#ffe1bf52');
      if(y%3===0)dot(weft,x,y,'#170d283d');
      if(r.rand()<.03)rect(weft,x,y,r.I(1,4),1,'#fff5d44e');
    }
  }
  weft.globalAlpha=1;
  for(let x=281;x<667;x++){
    const y=365+9*sin(x*.037);
    rect(weft,x,y,2,1,'#f6d394');
    if(x%16===0){
      const h=x%32===0?1:-1;
      line(weft,x,y,x+10,y-h*6,'#fae4ac',2);line(weft,x+3,y,x+13,y-h*4,'#fff7cd');
    }
  }
  for(const [x,y,w] of [[329,346,22],[382,361,18],[468,369,47],[554,347,21],[608,357,26]]){
    night.broider(weft,x,y,w,.45,x*.03,w<22);
  }
  for(let j=0;j<1700;j++){
    const x=r.I(254,693),y=r.I(294,401);
    const dist=abs(x-475+sin(y*.4)*9);
    const warm=dist<r.R(22,62)||abs(x-300)<16||abs(x-661)<25;
    mirror.globalAlpha=r.R(.16,.55);
    rect(mirror,x,y,r.I(2,12),1,warm?r.pick(['#ff8949','#ffda86','#ff9961']):r.pick(['#0a2733','#47adac','#349192','#7acecb']));
  }
  for(const c of [mirror,weft]){
    c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.drawImage(art.puddleMask.canvas,0,0);c.globalCompositeOperation='source-over';
  }
  function pool(c,a,time){
    c.save();c.globalAlpha=.9-.67*a;c.drawImage(mirror.canvas,0,0);
    if(a>0){
      c.globalAlpha=.84*a;
      for(let j=291;j<410;j+=2){
        const dx=round(1.6*sin(j*.49+time*2.3)+sin(time+j*.12));
        c.drawImage(weft.canvas,250,j,450,2,250+dx,j,450,2);
      }
    }
    c.restore();
  }
  return {open,curtain,pool,glaze};
}
