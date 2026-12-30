'use strict';
// 卷五 · 分景片烘焙冷暖两组像素。树、雪坡和远山各自受光，保留纸景转动时的遮挡。
function snowSolstice(art) {
  const rng=createRng(50217),lerp=(x,y,u)=>x+(y-x)*u;
  const sky=sheet(1440,860);
  sky.translate(240,160);
  rect(sky,-240,-160,1440,860,ramp(sky,-36,450,
    ['#0c112d','#201739','#602447','#cb4c58','#ffc67a','#fb9678','#974264','#302040','#0c1029']));
  glow(sky,356,154,305,136,'#ffe2a4ea');
  for(let i=0;i<62;i++){
    const x=rng.I(-20,970),y=rng.I(65,225),w=rng.I(12,80);
    for(let j=0;j<7;j++)rect(sky,x+rng.I(-32,20),y+rng.I(-4,3),w*rng.R(.2,1),rng.I(1,2),
      j<4?'#56294223':y<92?'#ffce8f42':'#fff1bc68');
  }
  for(const s of [-1,1])glow(sky,480+540*s,198,399,293,'#10162ce8');
  glow(sky,480,480,720,212,'#101629fc');
  sky.resetTransform();
  // 留住雪夜蓝紫的边缘。日出只照亮山口，天幕两侧仍能看清金丝与烟花。
  for(const c of [sky,art.sky]){
    c.save();c.translate(240,160);
    for(const x of [-65,1025])glow(c,x,190,445,425,'#070c27ed');
    rect(c,-240,-160,1440,320,ramp(c,-40,200,['#080e27ca','#090d2899','#11103600']));
    glow(c,480,524,1030,154,'#080e21d9');
    if(c===art.sky){
      pixelGlow(c,266,98,95,76,'#89c4ff65',8,1.68);
      pixelGlow(c,266,98,39,38,'#cedeffaa',7,1.52);
      oval(c,266,98,15,15,'#adceef');
      oval(c,265,97,14,14,'#daebfa');
      oval(c,264,96,12,12,'#e3f1fd');
      rect(c,217,102,87,2,'#28345283');
      rect(c,244,106,65,1,'#324c7284');
    }
    c.restore();
  }
  const solarSky=sheet(1440,860);
  const skySource=art.sky.canvas;
  let skyStep=-1;
  function illuminate(a) {
    const f=round(a*96);
    if(skyStep===f)return;
    skyStep=f;
    const c=solarSky;
    c.drawImage(skySource,0,0);
    if(!f)return;
    c.save();c.globalAlpha=f/96;c.drawImage(sky.canvas,0,0);
    c.restore();
  }
  // 斜射晨光按原像素明度分色。雪顶偏蜜色，松针和背光岩面仍保留青紫。
  function facet(src,ground=false) {
    const c=card(),im=src.getImageData(0,0,960,540),p=im.data;
    for(let i=0;i<p.length;i+=4){
      if(!p[i+3])continue;
      const x=(i/4)%960,y=floor(i/3840);
      const v=(p[i]+2*p[i+1]+p[i+2])/1020;
      const beam=ground ? .68+.14*sin(.04*x-.066*y)+.11*cos(x*.095-y*.126):.84;
      const k=beam*clamp(1.15-abs(x-360)/780);
      const shot=ground&&v>.44&&(((x+y)%4===0)||((x-y)%9===0))?8:0;
      p[i]=p[i]*.91+k*(27+v*123)+shot;
      p[i+1]=p[i+1]*.83+k*(4+v*63)+shot;
      p[i+2]=p[i+2]*.74+18+shot;
    }
    c.putImageData(im,0,0);
    return c;
  }
  const gold={};
  for(const key of ['farRidge','westPine','fence','slope','plumTrunk','front']) gold[key]=facet(art[key],key==='slope');
  function draw(c,key,a,dx=0) {
    c.drawImage(art[key].canvas,dx,0);
    if(a>0){c.save();c.globalAlpha*=a;c.drawImage(gold[key].canvas,dx,0);c.restore()}
  }
  // 受光的一侧先开花，簇间留缝。每一层都长在原有梅枝上。
  const petals=Array.from({length:4},()=>card());
  for(const [x,y,r] of art.plumBlossoms){
    const layer=petals[clamp(floor((x-355)/127),0,3)];
    for(let j=0;j<8;j++){
      const ax=x+rng.gaussian()*10,ay=y+rng.gaussian()*7;
      snowPlumFlower(layer,ax,ay,rng.R(2.1,5.6),rng.R(.28,.95),rng.R(0,tau));
      dot(layer,ax,ay,'#ffdf99');
    }
  }
  function bloom(c,a) {
    c.save();
    petals.forEach((v,i)=>{c.globalAlpha=smooth((a-.17*i)*2.1);if(c.globalAlpha>0)c.drawImage(v.canvas,0,0)});
    c.restore();
  }
  // 喜鹊落脚的外挑细枝，避开树冠暗面。
  for(const c of [art.plumTrunk,gold.plumTrunk]){
    path(c,[487,115,449,95,418,98,404,88,388,88],'#30192b',3);
    path(c,[484,112,450,93,418,96,403,86,388,86],'#d18a66');
    path(c,[456,100,428,86,417,70],'#432035',2);
    for(const [x,y] of [[387,87],[405,91],[418,71],[423,85],[452,97]])snowPlumFlower(c,x,y,4,.48,0);
  }
  function flight(f){
    const p=snowAt(.56);
    return [lerp(p.x-36,395,f)+sin(f*PI)*108,lerp(p.y-55,80,f)-sin(f*PI)*71];
  }
  function bird(c,f,t,chirp){
    if(f<=0)return;
    const land=f>=1,wing=sin(14*PI*f);
    const [x,y]=flight(f).map(round);
    c.save();c.translate(x,y);
    const s=.56+.66*smooth(f*2.1);
    c.scale(s,s);
    const ink='#101627';
    if(land){
      for(const dx of [-3,2])line(c,dx,3,dx+1,7,ink);
      c.rotate(.033*sin(t*3));
    }else{
      c.rotate(-.54*sin(f*PI));
      if(f>.555)c.scale(-1,1);
    }
    const tip=round((land?13:7)+1.5*sin(t*3));
    path(c,[-3,-1,-18,tip-5,-29,tip],ink,3);
    path(c,[-6,1,-19,tip-1,-25,tip+2],'#1d5068',2);
    oval(c,0,0,9,5,ink);oval(c,1,2,6,3,'#fff4db');
    oval(c,6,-4,4,4,ink);dot(c,7,-5,'#ffe5aa');
    line(c,9,-4,14,-4-(chirp?2:0),'#3b2032',2);
    if(chirp)line(c,9,-4,13,-3,'#582435');
    if(land){
      rect(c,8,-5,1,1,'#fbedca');
      oval(c,-4,-1,6,3,'#1f354d');rect(c,-7,-3,6,2,'#f8f5eb');
    }else{
      for(let j=0;j<7;j++){
        line(c,2-j,0,-6-j*2,round((-18+j)*wing),ink,3);
        line(c,2-j,-1,-j-3,round(-9*wing),j<3?'#f9f8fc':'#36748b',2);
      }
    }
    c.restore();
  }
  return {sky:solarSky,illuminate,draw,bloom,bird,flight};
}
