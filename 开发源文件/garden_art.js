'use strict';
// 卷二 · 花树双禽。画卷在 960 × 540 的逻辑像素网格上展开。各画层使用独立的随机序列。
const GARDEN_VERSE = '花枝轻了又重，两只鸟隔着春风相认。';
const TANG_WINDOW = { x:54, y:36, w:492, h:336, sourceW:740, sourceH:506 };

function gardenScroll() {
  // This trim belongs to the new scroll. The photo is kept whole inside the mat.
  const mount = sheet(600,408), silk = sheet(800,460);
  function trim(c, h, width) {
    const bg='#163942', mid='#2e6461', rim='#b67d3e', gold='#ecc276', light='#ffe3a0';
    rect(c,0,0,width,h,bg);
    for (const y of [1,3,h-4,h-2]) rect(c,0,y,width,1,y===3||y===h-4?rim:gold);
    const cy=round(h/2);
    for (let x=0;x<=width;x+=40) {
      for (const k of [-1,1]){
        for(let i=0;i<20;i++){
          const y=cy+round(k*sin(i*.157)*h*.24);
          rect(c,x+i*2-19,y,3,h===36?1:2,rim);
          if(i%3===0)dot(c,x+i*2-19,y+k*3,light);
        }
        oval(c,x+k*15,cy,3,2,mid);
        dot(c,x+k*14,cy,gold);
      }
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        oval(c,x+cos(a)*6,cy+sin(a)*h*.137,2,h===36?2:3,i%2?rim:gold);
      }
      diamond(c,x,cy,5,'#843b38');
      diamond(c,x,cy,3,light);dot(c,x,cy,rim);
      diamond(c,x+20,cy,3,gold);diamond(c,x+20,cy,1,'#903738');
    }
  }
  for (const c of [mount,silk]){
    const w=c.canvas.width,h=c.canvas.height;
    rect(c,0,0,w,h,'#123543');
    const band=sheet(w,w===600?36:54);
    trim(band,band.canvas.height,w);
    c.drawImage(band.canvas,0,0);
    c.drawImage(band.canvas,0,h-band.canvas.height);
    const edge=w===600?54:26;
    for(const s of [-1,1]){
      const x=s<0?0:w-edge;
      for (let y=0;y<h;y+=24){
        const cx=x+edge/2;
        diamond(c,cx,y,11,'#32645e');diamond(c,cx,y,8,'#d09851');
        diamond(c,cx,y,6,'#642f33');diamond(c,cx,y,3,'#f1c87d');
        for(const i of [-1,1]) if(edge>26) diamond(c,cx+i*13,y+12,4,'#a78146');
      }
      for(const i of [1,3,edge-4,edge-2])rect(c,x+i,0,1,h,'#e3b267');
    }
    const r=createRng(67822);
    for(let i=0;i<15600;i++)rect(c,r.I(0,w),r.I(0,h),1,3,r.pick(['#ffd78a17','#1d12202b']));
  }
  const image=new Image();
  image.onload=()=>{
    const {x,y,w,h}=TANG_WINDOW;
    mount.imageSmoothingEnabled=true;
    mount.imageSmoothingQuality='high';
    mount.drawImage(image,x,y,w,h);
    mount.imageSmoothingEnabled=false;
  };
  image.src=TANG_PHOTO;
  return {silk,brocade2D:mount,image};
}

function createGardenArt() {
  const ink='#292039';
  const sky=sheet(1440,860), hills=card(), city=card(), lake=card(), court=card();
  const east=card(), west=card(), tree=card(), twig=card(), front=card(), willow=card();
  // Broken runs, a dark mass and a sunward edge, so a crown remains legible at 1x.
  function foliage(g,r,x,y,w,h,pal,light=0,petals=false) {
    const blobs=[];
    for(let i=0;i<18;i++) {
      const a=r.R(0,tau), d=sqrt(r.rand())*.8;
      const xx=x+cos(a)*d*w, yy=y+sin(a)*d*h;
      blobs.push([round(xx),round(yy),max(2,round(w*r.R(.21,.47))),max(2,round(h*r.R(.24,.54)))]);
    }
    blobs.sort((a,b)=>b[1]-a[1]);
    for(const [a,b,u,v] of blobs) oval(g,a,b,u,v,pal[0]);
    for(const [a,b,u,v] of blobs) {
      const hue=clamp(round(1+(y-b)/h*1.55+light+r.R(-.5,.5)),0,pal.length-3);
      const shade=pal[hue];
      oval(g,a,b-1,u,v-1,shade);
      const count=round(u*v*.85)+7;
      for(let i=0;i<count;i++){
        const q=r.R(0,tau), t=sqrt(r.rand())*1.22;
        const dx=cos(q)*t,dy=sin(q)*t;
        const sx=a+dx*u,sy=b+dy*v;
        const l=clamp(round(hue+.37-dy*1.45+dx*.65+r.R(-1.1,.9)),0,pal.length-1);
        rect(g,sx,sy,r.I(1,3),r.I(1,2),pal[l]);
        if (petals&&l>1&&r.rand()<.115){
          const c=pal[min(pal.length-1,l+1)];
          rect(g,sx-1,sy,3,1,c);rect(g,sx,sy-1,1,3,c);
          dot(g,sx,sy,r.rand()<.55?'#e2835f':'#ffdc8f');
        }
      }
    }
  }
  const green=['#142f3b','#1c4546','#2d6456','#588151','#99af62','#e2c971'];
  const grass=['#222738','#353b40','#455746','#738452','#aba452','#efd879'];
  const azalea=['#482333','#7c2c3e','#ad394d','#e36161','#ff9790','#fff0b1'];
  const rose=['#602e47','#933c56','#c55669','#e97a79','#ffa08c','#ffc29d','#ffe5ba'];
  const pale=['#7c405b','#b85667','#e57980','#f6998a','#ffbcaa','#ffddbb','#fff2d7'];
  // Last light beyond the garden. A luminous horizon runs through the open fork of the tree.
  {
    const r=createRng(44712);
    sky.translate(240,160);
    rect(sky,-240,-160,1440,860,ramp(sky,-40,548,[
      '#0c162b','#192a4a','#374b70','#7d6385','#c9858d','#f3a07e','#ffd195',
      '#cd7469','#6a3f5d','#272642','#131a30','#0c162b']));
    glow(sky,514,174,510,224,'#ffca8e7c');
    glow(sky,554,176,296,144,'#ffe49da6');
    glow(sky,558,166,168,122,'#ffbc7a52');
    for(let i=0;i<640;i++){
      let x=r.I(-240,1200),y=r.I(-100,603);
      if((y<109||y>400)&&r.rand()>.27)dot(sky,x,y,r.pick(['#ffe9be55','#f6d9bf44','#ffd7b98a','#d5e8ff54']));
    }
    for(const [x,y,w,h] of [[389,74,134,14],[852,128,123,14],[154,121,120,17],[644,119,91,11],[913,172,199,15],[234,177,205,14],[442,152,98,6],[548,187,130,7],[91,216,220,9],[864,210,139,10]]){
      // Narrow parallel lines catch a different amount of sunlight on each terrace of cloud.
      for(let i=0;i<55;i++){
        const dx=r.gaussian()*.45;
        const o=r.I(-2,2)-h*(1-dx*dx)*r.rand();
        const m=w*r.R(.04,.45);
        const c=o<-h*.46?'#8a688226':o<-2?'#f29a8536':'#ffd89c64';
        rect(sky,x+dx*w-m/2,y+o,m,r.I(1,3),c);
      }
      for(let i=0;i<10;i++)rect(sky,x+r.R(-.9,.6)*w,y+r.I(-3,5),r.I(4,48),1,'#ffe8b466');
    }
    pixelGlow(sky,558,166,78,70,'#ffe6a89e',11,1.35);
    oval(sky,558,166,24,24,'#ffce7c');
    oval(sky,558,166,21,21,'#ffe7a2');
    oval(sky,558,166,16,16,'#fff6cb');
    oval(sky,558,166,10,10,'#fffce6');
    rect(sky,526,178,78,2,'#f6a4789c');rect(sky,516,174,36,1,'#f6ac7ea8');
    rect(sky,544,158,86,1,'#ffecae84');rect(sky,536,184,64,1,'#ffd99a78');
    for(let s of [-1,1]) {
      glow(sky,480+s*558,272,353,279,'#141d36b8');
      glow(sky,480+s*540,249,280,255,'#121a33ad');
      glow(sky,480+s*489,284,288,174,'#14192ea8');
    }
    glow(sky,548,351,402,133,'#d7655336');
    sky.resetTransform();
  }
  // Folds in the mountain range are shaded on the side facing away from the sun.
  function ridge(c,r,pts,top,base,level){
    const lo=min(...pts.filter((_,i)=>i%2));
    const col=ramp(c,lo,282-lo,[top,base]);
    let drift=0,prevY=272;
    for(let x=146;x<815;x++){
      drift=clamp(drift+r.R(-2,2),-3,3);
      const amp=clamp(min((x-155)/84,(806-x)/84));
      const yy=round(272+(curve(pts,x)-272+drift+sin(x*.12)*1.9+sin(x*.037)*3)*amp);
      rect(c,x,yy,1,300-yy,col);
      const sunFace=(x<558&&yy>prevY)||(x>=558&&yy<prevY);
      if(sunFace&&abs(x-558)<220)rect(c,x,yy,1,level<2?2:1,level===0?'#ffe5b864':level===1?'#ffdca84e':'#ffc68a38');
      if(r.rand()<.5){
        const length=round(r.R(1,10));
        line(c,x,yy+1,x+(x<540?-1:1)*length*.67,yy+length,'#ffdaaa2c');
      }
      if(level>0&&r.rand()<.56)rect(c,x,yy-r.I(0,level*2),r.I(1,2),level*2+1,top);
      prevY=yy;
    }
  }
  {
    const r=createRng(19117);
    ridge(hills,r,[145,246,234,174,292,201,377,146,433,181,460,163,520,200,555,193,612,151,635,164,664,123,721,180,784,193,815,245],'#9b6e87','#f4a480',0);
    for(let i=0;i<36;i++)rect(hills,r.I(290,720),r.I(192,226),r.I(16,68),1,'#ffe0a828');
    ridge(hills,r,[145,254,243,194,301,179,428,213,462,202,520,218,583,189,612,198,691,161,759,190,811,248],'#8e607c','#f4b687',1);
    pixelGlow(hills,546,197,154,76,'#ffd89a96',9,1.75);
    ridge(hills,r,[146,254,252,216,285,194,344,210,389,226,464,234,513,238,623,217,695,179,792,209,813,265],'#625473','#ea9c7f',2);
    for(let i=0;i<115;i++)rect(hills,r.I(236,735),r.I(216,258),r.I(6,86),1,i%3?'#ffd89928':'#f6b69224');
    glow(hills,533,222,118,84,'#ffe59b94');
  }
  function distantTower(c,x,y,n,scale,col,lit){
    line(c,x,y,x,y-10*scale,col);
    for(let j=0;j<3;j++)dot(c,x-1,y-2-j*3*scale,lit,2);
    for(let i=0;i<n;i++){
      const h=round((7.5+i*.72)*scale),b=round((6+i*1.56)*scale);
      rect(c,x-b*.56,y,b*1.12,h+1,col);
      rect(c,x-b*.55,y+2,round(b*.32),h-1,lit);
      for(let a=-1;a<=1;a++)rect(c,x+a*round(b*.35),y+2,1,h-4,'#4a384977');
      poly(c,[x-b,y-3,x-b*.65,y-2,x-b*.32,y-6,x,y-(i?6:10),x+b*.3,y-6,x+b*.7,y-2,x+b,y-3,x+b-1,y,x-b+1,y+1],col);
      path(c,[x-b-1,y-4,x-b+1,y-2,x,y-1,x+b-1,y-2,x+b+1,y-4],col);
      line(c,x-b,y,x,y+1,lit);
      y+=h;
    }
  }
  {
    const r=createRng(4020);
    distantTower(city,591,203,5,1.07,'#774659','#ffd38c');
    distantTower(city,305,201,6,.8,'#6a4b61','#e98163');
    for(let i=0;i<43;i++){
      const x=r.I(205,744),y=r.I(246,266),w=r.I(6,17);
      rect(city,x-w*.8,y,w*1.6,276-y,r.pick(['#995b58','#be7860','#e0946a']));
      for(let j=x-w+4;j<x+w-2;j+=4)rect(city,j,y+2,2,5,'#744052');
      poly(city,[x-w-1,y-2,x-w+2,y-2,x-w*.48,y-6,x+w*.5,y-6,x+w-1,y-2,x+w,y-3,x+w,y,x-w,y],'#664757');
    }
    for(let x=180;x<=781;x+=6){
      const h=r.I(7,15)+abs(x-490)*.03;
      foliage(city,r,x,273-h,11,h,['#503d53','#775259','#965b58','#b47161','#dfa475']);
    }
    rect(city,179,267,603,30,'#925952');
    glow(city,530,247,159,46,'#ffbf8485');
  }

  // Courtyard beyond the water. Roof rafters and tiles are individual rows of pixels.
  function roof(c,x,y,w,h,top=false) {
    const r=createRng(x+473*y);
    const eave=u=>round(y-8*u**4-4*abs(u)**10);
    const spine=u=>round(y-h-4*u*u);
    for(let i=-w;i<=w;i++){
      const u=i/w, m=clamp((abs(u)-.48)/.52), a=eave(u);
      const b=round(spine(u)+(a-spine(u)-1)*(m**.77));
      rect(c,x+i,b,1,a-b+2,r.pick(['#24334a','#1c3144','#223549','#243449']));
      rect(c,x+i,a+1,1,4,'#291d2e');
      dot(c,x+i,a+2,i%3===0?'#d77842':'#7b4138');
      if(i%4===0)line(c,x+i,b,x+i+2*u,a-1,'#405465');
      if(i%4===0)dot(c,x+i,a,'#917661');
      if(i<0&&m>0)dot(c,x+i,b,'#ffbf77',2);
      else if(m>0)dot(c,x+i,b,'#466070');
    }
    for(const s of [-1,1]){
      const end=x+w*s;
      path(c,[end-s*7,y-9,end,y-12,end+s*3,y-17,end+s*1,y-10,end-s*4,y-6],ink,2);
      path(c,[end-s*5,y-10,end,y-13,end+s*2,y-17],'#de9055');
      line(c,end-5*s,y-2,end-5*s,y+4,'#c4804f');
      diamond(c,end-5*s,y+6,2,'#e9a858');
    }
    const k=round(w*.49);
    for(let i=-k;i<=k;i++){
      const yy=spine(i/w);
      rect(c,x+i,yy-2,1,4,'#412634');
      dot(c,x+i,yy-3,'#d58756');
      if(i%4===0)dot(c,x+i,yy,'#97613e');
    }
    for(const s of [-1,1]){
      const q=x+s*k;
      path(c,[q-s*3,y-h,q+s*3,y-h-2,q+s*5,y-h-8,q,y-h-5,q-s*2,y-h],ink,2);
      path(c,[q-s*6,y-h-4,q+s*1,y-h-4,q+s*5,y-h-8],'#e4a15d');
    }
    if(top){
      line(c,x,y-h-13,x,y-h-1,'#733e33',2);
      diamond(c,x,y-h-9,3,'#ffc573');
    }
  }
  function post(c,x,y,h) {
    rect(c,x-4,y,9,h,'#55232d');
    rect(c,x-3,y,4,h,'#973632');rect(c,x-3,y,1,h,'#dc6340');
    rect(c,x-5,y+h-4,11,4,'#4b3441');rect(c,x-5,y+h-5,11,2,'#ae7555');
    for(let i=0;i<3;i++){
      const w=9-i*2;
      rect(c,x-w,y+i*3,w*2,3,'#682334');rect(c,x-w,y+i*3,w*2,1,'#ba623d');
      rect(c,x-w+1,y+i*3+1,2,2,'#f3aa56');
    }
    rect(c,x-4,y+10,8,2,'#be7947');
  }
  function lantern(c,x,y) {
    line(c,x,y-16,x,y+13,'#72222a');
    rect(c,x-1,y+6,2,8,'#c64732');rect(c,x-1,y+9,2,2,'#fa9854');
    oval(c,x,y,6,8,'#7e282c');
    oval(c,x,y,5,7,'#df4631');
    oval(c,x-1,y,4,7,'#ff8b41');
    rect(c,x-2,y-6,3,13,'#ffcd66');
    for(const d of [-8,7]) rect(c,x-3,y+d,7,2,'#853d27');
    pixelGlow(c,x,y,22,26,'#ffa33299',8,1.7);
  }
  {
    const r=createRng(8546);
    const muted=['#34404c','#485250','#65684c','#959057','#d6a761'];
    rect(court,152,270,675,22,'#5a493e');
    rect(court,165,259,614,21,'#cc835d');rect(court,165,277,615,6,'#865554');
    for (let x=166;x<775;x+=33) {
      rect(court,x,259,4,20,'#7d3943');
      rect(court,x+1,259,1,20,'#b14a3e');
      rect(court,x,263,33,3,'#9f5243');
      if(x%2) {
        oval(court,x+18,271,5,5,'#934938');oval(court,x+18,271,4,4,'#eda563');
        for(const j of [-2,0,2])rect(court,x+18+j,267,1,9,'#853f36');
      }
    }
    rect(court,155,256,644,5,'#3e3342');
    for(let x=156;x<795;x+=3)rect(court,x,254,2,4,'#765059');
    for(let x=154;x<823;x+=8) {
      const v=sin(x*.08);
      foliage(court,r,x,283+r.I(-2,2),r.I(6,14),r.I(4,9),v>.3?muted:grass);
      if (x<420||x>596) foliage(court,r,x,258+v*6,r.I(7,16),r.I(8,22),r.rand()>.4?rose:muted,-.35);
    }
    for(let i=0;i<130;i++){
      const x=r.I(180,778),y=r.I(284,291);
      rect(court,x,y,r.I(2,12),1,r.pick(['#ecc27a','#7c4d44','#ba835d','#533848']));
    }
    glow(court,532,265,163,42,'#ffbb6b77');
  }
  // A red waterside hall, with the open bays looking back out onto the sky.
  {
    const r=createRng(22391);
    for(let x=625;x<796;x+=11) {
      const h=r.I(16,44);
      foliage(east,r,x,248-h/3,19,h,green,-.6);
    }
    rect(east,638,231,116,75,'#432235');
    rect(east,648,241,90,51,ramp(east,241,51,['#8f3a35','#f68845','#ffcb77','#c96443']));
    for(let x=649;x<740;x+=9){
      rect(east,x,239,2,52,'#723035');
      for(let y=247;y<268;y+=8) path(east,[x,y,x+5,y-5,x+9,y,x+5,y+5,x,y],'#8a3430');
    }
    rect(east,644,272,95,3,'#7c302b');rect(east,644,279,95,3,'#872c2b');
    rect(east,642,237,95,9,'#542230');
    rect(east,639,236,111,4,'#962e2e');
    for (const x of [636,665,714,744])post(east,x,234,63);
    for(const x of [647,733]) lantern(east,x,261);
    rect(east,626,293,130,4,'#de8752');rect(east,621,297,141,7,'#522837');
    for(let x=632;x<751;x+=12){
      if(x>676&&x<707)continue;
      rect(east,x,282,3,12,'#69212f');rect(east,x,281,3,2,'#fac071');
      rect(east,x,285,12,2,'#b7352d');rect(east,x,287,12,1,'#611e2f');
    }
    for(let i=0;i<7;i++){
      rect(east,675-i*2,294+i*3,35+4*i,3,'#73454a');
      rect(east,675-i*2,294+i*3,35+4*i,1,'#eba25b');
    }
    roof(east,691,232,82,29,true);
    for(let i=0;i<6;i++){
      const x=670+i*8;
      rect(east,x,218,6,1,'#5b6363');
    }
    rect(east,678,235,26,10,'#4f2028');rect(east,679,236,24,7,'#213640');
    for(const x of [684,691,698]) diamond(east,x,239,2,'#c5934f');
    for(let i=0;i<18;i++) {
      const x=r.I(740,797),y=r.I(275,313);
      foliage(east,r,x,y,13,r.I(13,25),i%3?green:rose,-.4);
    }
    // The willow is rooted on the near verge, in front of the deer's path.
    oval(willow,765,343,24,3,'#48213359');
    path(willow,[737,344,750,333,756,315,761,319,759,333,772,343],'#362133',5);
    path(willow,[736,344,752,334,754,318,758,318,756,334,769,342],'#713236',3);
    path(willow,[739,343,750,334,751,328,755,315],'#d27146');
    path(willow,[760,327,759,338,755,343],'#291c32',2);
    path(willow,[756,319,768,264,765,217,776,191,778,167],'#291e31',8);
    path(willow,[752,315,764,264,762,217,772,191,778,167],'#794335',2);
    path(willow,[766,235,757,195,727,171,685,165],'#3c2932',5);
    path(willow,[763,220,756,191,711,160,692,160],'#906043',2);
    for(let j=0;j<24;j++){
      const x=r.I(683,815),y=round(157+(x-714)**2/230)+r.I(-11,10),h=r.I(5,15);
      foliage(willow,r,x,y,r.I(8,22),h,green);
      for(let i=0;i<5;i++){
        const px=x+r.I(-10,12),length=r.I(13,px>762?68:35);
        const a=r.R(0,6);
        for(let k=0;k<length;k++){
          const sx=px+sin(k*.095+a)*3-k*.13;
          const tone=clamp(round(2+sin(k*.23+a)+r.R(-.7,1)),0,5);
          if(r.rand()>.15) rect(willow,sx,y+k,r.I(1,2),2,green[tone]);
          if(r.rand()<.35)line(willow,sx,y+k,sx-2,y+k+3,green[min(5,tone+1)]);
        }
      }
    }
    // The bridge is cut out. Only its stonework occludes the rippling pond.
    for(let x=415;x<=652;x++){
      const u=(x-541)/112,a=round(281+31*u*u);
      const b=abs(u)<.68?round(331-37*sqrt(1-(u/.68)**2)):331;
      rect(east,x,a,1,max(1,b-a),'#71444a');
      rect(east,x,a,1,max(1,b-a-5),'#ad7360');
      rect(east,x,a-1,1,3,'#ffd68d');
      rect(east,x,a+2,1,2,'#9f5647');
      if(abs(u)<.68)rect(east,x,b-6,1,2,'#f6b579');
      if(x%10===0)rect(east,x,a+5,1,4,'#835346');
      if(abs(u)<.94){
        rect(east,x,a-10,1,2,'#8d2a35');dot(east,x,a-11,'#ff9f56');
        rect(east,x,a-6,1,1,'#b93531');
        if((x-541)%14===0) {
          rect(east,x-1,a-14,3,14,'#882938');rect(east,x-1,a-14,1,13,'#ffa658');
          diamond(east,x,a-15,2,'#ffbc5c');
        }
      }
    }
  }

  // Shoals, spring grass, warm stones and dappled light. Keep clear ground for both walkers.
  function rocks(c,r,x,y,w,h){
    const a=r.I(-3,3);
    poly(c,[x-w,y-2,x-w*.6,y-h*.81,x+a,y-h,x+w*.61,y-h*.8,x+w,y,x+w*.3,y+2,x-w*.76,y+1],'#292535');
    poly(c,[x-w*.84,y-3,x-w*.55,y-h*.8,x+a,y-h,x+w*.65,y-h*.71,x+w*.82,y-4,x+w*.32,y-6,x-w*.1,y-2],'#514052');
    poly(c,[x-w*.57,y-h*.8,x+a,y-h,x+w*.62,y-h*.72,x+w*.38,y-h*.47,x-w*.39,y-h*.47],'#847076');
    line(c,x-w*.52,y-h*.74,x+a,y-h,'#dab284');
    for(let i=0;i<w;i++)dot(c,x+r.I(-w*.4,w*.42),y+r.I(-h,-h*.55),r.pick(['#787947','#4e5845','#89705c']));
  }
  function meadow(c,r,x,y,h,start=1,flower=false){
    for(let i=0;i<7;i++){
      const dx=r.I(-6,6),dy=r.I(h*.35,h);
      const col=green[r.I(start,min(5,start+2))];
      line(c,x,y,x+dx*.51,y-dy*.68,col);
      line(c,x+dx*.51,y-dy*.68,x+dx,y-dy,col);
      if(flower&&i%3===0){
        const p=r.pick(['#ffa891','#ec5861','#ffce69','#ffdfaa']);
        rect(c,x+dx-1,y-dy,3,2,p);dot(c,x+dx,y-dy-1,'#fff0be');
      }
    }
  }
  {
    const r=createRng(371090);
    const turf=createRng(45112);
    const eastBank=[275,581,297,552,307,544,314,569,321,595,326,627,331,609,335,583,342,601,346,644,355,675,364,647,373,677,387,725,411,741];
    const westBank=[273,423,291,471,301,486,310,480,318,456,327,421,338,411,346,434,350,413,356,386,361,394,369,449,375,457,382,433,391,464,406,491];
    for(const [c,edge,sign] of [[east,eastBank,1],[west,westBank,-1]]){
      for(let y= sign===1?303:280;y<=408;y++){
        const x=round(curve(edge,y)+r.I(-6,6)+5*sin(y*.6));
        const walk=sign>0?334:371;
        const d=abs(y-walk);
        // The edge of the footpath meanders between the two banks. Draw flecks of
        // sun in broken bands so the shaded grass does not read as a second lake.
        const warm=d<9?r.pick(['#c88d68','#d3946a','#d99b6d']):'#c98c64';
        for(let off=0;off<430;){
          const u=x+sign*off, step=turf.I(3,10);
          const depth=abs(y-walk-1.9*sin(u*.07)-1.1*sin(u*.136))+turf.R(-2.1,2.1);
          const value=sin((u+1.5*y)*.048)+.6*cos((u-2*y)*.14)+turf.R(-.47,.47);
          const color=depth<8?(value<-.33?'#b67a5d':value>.95?'#e6ad71':warm)
            :depth<12?(value<-.35?'#635441':'#928047')
            :depth<22?(value<-.4?'#2a413d':value>.76?'#717345':'#485d44')
            :value>.6?'#374940':'#213740';
          rect(c,u,y,sign*step,1,color);
          off+=step;
        }
        for(let i=0;i<(d<12?36:19);i++){
          const a=r.I(0,260);
          const col=r.pick(d<9?['#f9cc81aa','#91444066','#93564b44','#ffd39266']:['#9282447f','#75824970','#454645bd','#292b3c55','#be7e4e56']);
          rect(c,x+sign*a,y,r.I(1,9),1,col);
        }
        rect(c,x,y,r.I(3,20)*sign,1,r.pick(['#85524a','#402d3d','#574247','#eba764']));
      }
    }
    for(let x=122;x<452;x+=13){
      const y=294+sin(x*.08)*6+turf.I(-3,3);
      foliage(west,turf,x,y,turf.I(11,21),turf.I(8,15),x>360?grass:green,-.45);
    }
    for(let i=0;i<60;i++){
      const x=r.I(131,455),y=round(314+sin(x*.06)*11+r.R(-13,9));
      foliage(west,r,x,y,r.I(7,19),r.I(6,13),i%6?green:rose);
    }
    for(let i=0;i<39;i++){
      const x=r.I(586,798),y=round(318+sin(x*.05)*2+r.R(-4,3));
      if(x>=665&&x<=712)continue;
      foliage(east,r,x,y,r.I(6,18),r.I(4,11),i%5?green:azalea);
    }
    for(let i=0;i<28;i++){
      const x=r.I(104,316),y=r.I(343,369);
      foliage(west,r,x,y,18,10,i%3?green:azalea,-.2);
    }
    for(let i=0;i<30;i++){
      const x=turf.I(114,407),y=340+sin(x*.08)*5+turf.I(-4,3);
      foliage(west,turf,x,y,turf.I(7,14),turf.I(4,9),i%7?green:azalea,-.6);
    }
    for(let x=85;x<=150;x+=7){
      const y=366+turf.I(-6,7);
      foliage(west,turf,x,y,13,turf.I(6,14),x%4?green:azalea,-.16,true);
      meadow(west,turf,x-1,y+5,14,2,true);
    }
    for(let i=0;i<150;i++){
      const x=turf.I(112,404),y=turf.I(341,362);
      meadow(west,turf,x,y,turf.I(2,8),1,i%16===0);
    }
    for(let i=0;i<28;i++){
      const x=turf.I(734,788),y=345+turf.I(-3,3);
      meadow(willow,turf,x,y,turf.I(4,12),1,i%6===0);
    }
    for(let i=0;i<58;i++){
      const x=turf.I(615,815),y=turf.I(329,341);
      rect(east,x,y,turf.I(1,4),1,turf.pick(['#ffc77e','#f49879','#ffda9c','#aa644a']));
    }
    glow(west,235,366,82,12,'#3a1637ad');
    glow(west,340,368,65,11,'#f5b86147');
    for(let y=313;y<405;y+=3){
      const x=round(curve(westBank,y))+r.I(-11,1);
      if(y<355||y>384)rocks(west,r,x,y,r.I(4,13),r.I(4,10));
      if(y<355||y>383)meadow(west,r,x-4,y,11,2,r.rand()<.41);
      const a=round(curve(eastBank,y))+r.I(0,12);
      if(y<=324||y>344)rocks(east,r,a,y,r.I(4,12),r.I(4,12));
      if(y>347||y<323)meadow(east,r,a+6,y,12,1,r.rand()<.31);
    }
    // Downstage shadows and patches of light cross the path at an angle.
    for(let i=0;i<110;i++){
      const x=r.I(257,393),y=r.I(358,382);
      rect(west,x,y,r.I(8,21),r.I(1,2),r.pick(['#552e4b52','#8935403c','#63354934']));
    }
    for(let i=0;i<50;i++){
      const x=r.I(315,401),y=r.I(361,377);
      rect(west,x,y,r.I(2,5),1,r.pick(['#ef8184','#ffe1a3','#ffb199']));
    }
    for(let i=0;i<260;i++){
      const x=r.I(78,879);
      if(x>468&&x<659)continue;
      const bg=x<=480?west:east, y=x<=480?381:350;
      const a=curve(x<480?westBank:eastBank,y);
      if (x<=480?x>a-20:x<a+10)continue;
      meadow(bg,r,x,r.I(y,y+22),r.I(4,16),1,i%9===0);
    }
    for(let i=0;i<32;i++){
      const x=r.I(680,838),y=r.I(355,394);
      foliage(east,r,x,y,14,9,i%3?green:rose,-.1,true);
    }
    for(let i=0;i<125;i++){
      const x=r.I(70,886), f=abs(x-540);
      const h=round(3+f*.044*(1+.3*sin(x*.088)));
      if(f>68) foliage(front,r,x,410-h*.26,17,h,r.rand()<.88?green:azalea,-.8);
      if(f>60)meadow(front,r,x,408,r.I(7,h+11),0,i%5===0);
    }
    for(const [x,y,u,v] of [[252,406,33,14],[394,411,21,11],[707,402,29,14],[651,407,13,6],[427,404,10,7],[779,391,27,19]]){
      rocks(front,r,x,y,u,v);
      for(let j=0;j<6;j++)meadow(front,r,x+r.I(-u,u),y+1,r.I(8,22),1,r.rand()<.4);
    }
    for(const [x,y] of [[172,389],[217,397],[343,400],[745,393],[803,383]]){
      foliage(front,r,x,y,27,14,azalea,-.3,true);
    }
  }
  // Reflections are sampled in narrow strips from the architecture. Each bank has a
  // different waterline, with the undersurface of the bridge open to the far shore.
  {
    const r=createRng(66369),source=card();
    source.drawImage(sky.canvas,-240,-160);
    for (const c of [hills,city,court,east,west])source.drawImage(c.canvas,0,0);
    rect(lake,0,278,960,132,ramp(lake,279,131,['#ad776c','#955466','#714e66','#48526c','#214b5a','#163348']));
    for(let y=282;y<410;y++){
      const d=y-282;
      for (let x=297;x<748;x+=12) {
        const axis=x<436?301:x>603?320:286;
        const sy=round(axis-abs(y-axis)*1.38+r.I(-3,3));
        const offset=r.I(-1,1)*round(1+d*.048);
        lake.globalAlpha=r.R(.16,.47);
        lake.drawImage(source.canvas,x+offset,sy,12,1,x,y,12,1);
      }
    }
    lake.globalAlpha=1;
    lake.save();lake.globalCompositeOperation='source-atop';
    glow(lake,541,339,122,101,'#ffa3659c');
    glow(lake,546,359,34,84,'#ffb55249');
    lake.restore();
    for(let i=0;i<2000;i++){
      const x=r.I(338,730),y=r.I(292,408);
      rect(lake,x,y,r.I(1,14),1,r.pick(['#f6967142','#9ac6b462','#241b4552','#fec47e56','#24446750']));
    }
    // Soft crabapple blossom reflection along the western pond margin.
    for(let i=0;i<165;i++){
      const y=r.I(294,398),spread=22+(y-294)*.45;
      const x=round(388+r.gaussian()*spread);
      if(x<342||x>486)continue;
      rect(lake,x,y,r.I(2,11),1,r.pick(['#ec8b8c38','#ffbfa832','#c862742c','#ffd9b62a']));
    }
    for(let i=0;i<395;i++) {
      const y=r.I(294,407),x=550+r.gaussian()*(13+(y-303)*.32);
      rect(lake,x,y,r.I(1,11),1,r.pick(['#ffdda7ab','#ff9c63a4','#fff0aa99','#ffcc699a']));
    }
  }

  // An old flowering crabapple. C1 Catmull-Rom splines + unified multi-pass wood
  // rendering fuse every branch fork seamlessly (zero puppet-joint seams or kinks).
  function sampleLimb(a) {
    const pts=[];
    for(let i=0;i<a.length;i+=3) pts.push({x:a[i],y:a[i+1],w:a[i+2]});
    const raw=[];
    const cr=(p0,p1,p2,p3,t)=>{
      const t2=t*t, t3=t2*t;
      return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);
    };
    for(let i=0;i<pts.length-1;i++){
      const p0=pts[max(0,i-1)], p1=pts[i], p2=pts[i+1], p3=pts[min(pts.length-1,i+2)];
      const segLen=max(2,round(hypot(p2.x-p1.x,p2.y-p1.y)*1.35));
      for(let j=0;j<(i===pts.length-2?segLen+1:segLen);j++){
        const t=j/segLen;
        raw.push({
          X:cr(p0.x,p1.x,p2.x,p3.x,t),
          Y:cr(p0.y,p1.y,p2.y,p3.y,t),
          d:max(.75,p1.w+(p2.w-p1.w)*t)
        });
      }
    }
    const steps=[];
    for(let i=0;i<raw.length;i++){
      const prev=raw[max(0,i-1)], next=raw[min(raw.length-1,i+1)];
      const tx=next.X-prev.X, ty=next.Y-prev.Y, tl=max(.001,hypot(tx,ty));
      const nx0=-ty/tl, ny0=tx/tl;
      const {X,Y,d}=raw[i];
      // Aim sun normal smoothly toward the setting sun at (558, 166).
      const sx=558-X, sy=166-Y, sl=max(1,hypot(sx,sy));
      const dotN=(nx0*sx+ny0*sy)/sl;
      const sign=dotN>=0?1:-1;
      steps.push({X,Y,d,nx:sign*nx0,ny:sign*ny0,sunAmt:abs(dotN)});
    }
    return steps;
  }
  function drawWood(c,r,limbList) {
    const allSteps=[];
    for(const l of limbList) for(const s of sampleLimb(l)) allSteps.push(s);
    // 1. Unified deep-plum silhouette across all limbs so forks fuse organically.
    for(const {X,Y,d} of allSteps) oval(c,round(X),round(Y),max(1,round(d)),max(1,round(d)),'#2b182c');
    // 2. Unified stepped bark planes (mid-plum -> warm mahogany -> ochre-bark).
    for(const {X,Y,d,nx,ny} of allSteps){
      if(d<1.3) continue;
      oval(c,round(X+nx*d*.15),round(Y+ny*d*.15),max(1,round(d*.78)),max(1,round(d*.78)),'#4c2638');
    }
    for(const {X,Y,d,nx,ny} of allSteps){
      if(d<2.1) continue;
      oval(c,round(X+nx*d*.34),round(Y+ny*d*.34),max(1,round(d*.5)),max(1,round(d*.5)),'#74383e');
    }
    for(const {X,Y,d,nx,ny} of allSteps){
      if(d<3.3) continue;
      oval(c,round(X+nx*d*.52),round(Y+ny*d*.52),max(1,round(d*.25)),max(1,round(d*.25)),'#a15242');
    }
    // 3. Broken warm sunset rim light & subtle longitudinal bark grain on thick trunk.
    allSteps.forEach(({X,Y,d,nx,ny,sunAmt},n)=>{
      if(d<1.15) return;
      if(sunAmt>.24 && (n%2===0 || d>4) && r.rand()<.72){
        const rx=round(X+nx*(d-.45)), ry=round(Y+ny*(d-.45));
        dot(c,rx,ry,d>5?'#f5ab62':'#e48b55',1);
        if(d>6 && n%6===0) dot(c,round(X+nx*(d-1.2)),round(Y+ny*(d-1.2)),'#ffd18b',1);
      }
      if(d>4.8 && n%5===0){
        const bx=round(X-nx*d*.22+r.R(-.8,.8)), by=round(Y-ny*d*.22);
        rect(c,bx,by,1,r.I(2,4),'#261428a8');
        if(r.rand()<.4) rect(c,bx+round(nx*2),by,1,2,'#b8634870');
      }
    });
  }

  // Restored painterly pixel-art crabapple canopy (broken textured clusters, sunlit rose/pale florets,
  // airy breathing gaps, and hanging golden sunset buds) paired with the smooth Catmull-Rom limbs above.
  {
    const r=createRng(126105);
    const crowns=[
      [166,216,34,22],[193,197,47,30],[211,239,26,22],[224,160,44,22],
      [142,169,26,18],[176,159,31,24],[245,139,56,28],[305,159,42,21],
      [280,105,38,19],[322,90,46,23],[358,112,47,22],[400,106,34,17],
      [420,137,28,17],[468,121,31,15],[502,123,22,13],[344,190,28,14],
      [294,198,27,20],[257,175,38,20],[168,243,19,13],[380,145,20,14]
    ];
    // Back shadow blossom depth peeking softly behind the boughs
    for(const [x,y,w,h] of crowns) foliage(tree,r,x+2,y+9,w*.97,h*.89,rose,-.92,true);

    // Calligraphic S-curved crabapple trunk & flowing boughs (smooth monotonic taper, zero kinks).
    const limbs=[
      // Main trunk & ascending eastern crown bough
      [234,358,13,242,324,11.2,243,288,10,253,254,9,278,232,7.6,310,204,6,342,170,4.6,382,144,3.5,428,125,2.4,474,117,1.6,514,116,.9],
      // Root buttresses gripping the warm earth smoothly
      [235,350,10.5,219,362,6,202,371,2.6,190,374,1],
      [237,352,10,256,363,5.5,280,367,2.4,304,365,1],
      [242,354,6,254,366,3.2,273,371,1],
      // Left sweeping bough & secondary forks
      [244,294,8.6,222,262,6.8,210,226,5.2,208,192,3.8,192,168,2.6,162,162,1.6,120,165,.9],
      [212,240,4.4,188,224,3.1,168,200,2.2,148,186,1.4,134,172,.9],
      [210,224,3.4,186,218,2.5,164,222,1.7,150,240,.9],
      // Upper central crown forks
      [250,258,7.2,246,220,5.6,236,182,4.2,246,148,3,276,120,2.1,294,91,.9],
      [256,238,4.6,272,202,3.3,280,174,2.2,300,155,.9],
      [298,214,4.8,306,180,3.8,308,148,2.8,324,116,2.1,334,90,1.4,350,74,.9],
      [346,166,3.2,366,130,2.4,394,108,1.7,432,92,.9],
      [372,150,2.5,404,156,1.8,434,150,1.3,456,138,.9],
      [410,130,2.2,446,130,1.6,474,142,1.2,498,142,.9],
      // Bird-0 perch limb (sweeping arc cleanly supporting perch at [400, 219])
      [272,238,7.2,312,236,5.4,352,226,3.9,384,222,2.8,408,220,2.1,428,218,1.5,440,213,.9],
      [330,231,3.5,346,213,2.5,358,197,1.7,376,187,.9],
      // Lower-right bough flowing smoothly into the flexible twig pivot at [454, 245]
      [280,240,6.4,326,251,4.8,376,254,3.7,420,250,3.0,456,245,2.5],
      [404,252,2.2,424,256,1.6,442,265,.9],
      // Low left graceful sprig
      [234,284,3.8,206,274,2.5,182,277,1.7,166,289,.9]
    ];
    drawWood(tree,r,limbs);

    // Rich textured pixel-art blossom clusters with slender interior twigs & sunward translucency
    for(const [x,y,w,h] of crowns){
      const cnt=round(w*.24);
      for(let j=0;j<cnt;j++){
        const a=r.R(0,tau), l=sqrt(r.rand());
        const u=x+cos(a)*w*l, v=y+sin(a)*h*l;
        if(j%3===1) path(tree,[x,y+5,u-7,v+4,u+4,v-2],'#412239');
        foliage(tree,r,u,v,r.I(6,16),r.I(4,10),v<y-4||x>382?pale:rose,clamp((y-v)/21,-1,1),true);
      }
    }

    // Accent blossom clusters on branch knuckles (leaving bird perches crisp and unobstructed)
    for(const [x,y,w,h] of [
      [288,234,17,9],[185,281,18,8],[164,290,12,6],[297,217,8,6],
      [357,220,10,6],[373,228,8,5],[427,250,9,5],[330,253,11,7],
      [439,212,5,4],[445,267,7,5],[425,168,9,5],[482,143,9,5],[507,146,5,4]
    ]){
      foliage(tree,r,x,y,w,h,x>330?pale:rose,.35,true);
    }
    // Airy scattered petals softening outer canopy silhouette
    for(let i=0;i<72;i++){
      const [x,y,w,h]=r.pick(crowns);
      dot(tree,x+r.R(-1.3,1.3)*w,y+r.R(-1.3,1.6)*h,r.pick(['#ffdeb5','#f68a87','#fff4c1']),r.I(1,2));
    }
    // Soft grass tufts anchoring the roots into the warm earth
    for(let i=0;i<35;i++) meadow(tree,r,r.I(183,283),r.I(365,375),r.I(6,16),1,i%4===0);
    // Sunlit crown-edge sprigs & warm golden tips
    const bud=createRng(38140);
    for(const [x,y,w,h] of [[121,166,8,5],[350,75,8,5],[338,82,11,5],[416,97,10,5],[433,92,6,4],[376,187,4,3],[499,142,8,4]]){
      foliage(tree,bud,x,y,w,h,x<200?rose:pale,.55,true);
      for(let j=0;j<4;j++){
        const u=x+bud.I(-w,w),v=y+bud.I(-h,h);
        line(tree,u,v,u+3,v-3,'#87354d');
        dot(tree,u+3,v-3,'#ffb689',2);
      }
    }

    // Subtle warm golden sunset wash clipped strictly to the tree silhouette
    tree.save();tree.globalCompositeOperation='source-atop';
    glow(tree,511,130,123,83,'#ffc46952');
    glow(tree,274,298,68,59,'#ed7e4938');
    tree.restore();

    // Separate flexible end of the branch. Pivots around [454, 245] and supports perch [522, 219].
    drawWood(twig,r,[
      [454,245,2.5,482,238,2.2,506,226,1.9,524,221,1.7,545,218,1.3,566,214,.9],
      [488,236,1.7,514,235,1.4,534,240,1.1,550,237,.85],
      [544,218,1.2,554,207,1,569,201,.85]
    ]);
    for(const [x,y,w,h] of [[493,235,9,5],[535,242,8,4],[552,237,5,4],[558,210,7,6],[569,201,6,5],[578,203,3,2]]){
      foliage(twig,r,x,y,w,h,pale,.62,true);
    }
  }
  return {sky,hills,city,court,lake,east,west,tree,twig,front,willow};
}
