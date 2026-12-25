'use strict';
// 卷二 · 花树双禽。画卷在 960 × 540 的逻辑像素网格上展开。各画层使用独立的随机序列。
const GARDEN_VERSE = '花枝轻了又重，两只鸟隔着春风相认。';
const GARDEN_BACK = 257, GARDEN_FRONT = 429;
const gardenD = y => clamp(2 * (y - GARDEN_BACK) / (GARDEN_FRONT - GARDEN_BACK) - 1, -1, 1);
// The lady, clickable fan and study pointer share the same sprite origin.
const GARDEN_LADY = {x:304, y:266, fanX:69, fanY:28};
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
  // Split scene into distinct depth strata so dragging produces natural HD-2D parallax
  // while keeping every root, hoof, foot and abutment grounded on the scroll plane.
  const hall=card(), bridge=card(), eastGround=card(), eastNear=card();
  const westShrubs=card(), westGround=card(), treeTrunk=card(), tree=card(), twig=card();
  const frontMid=card(), front=card(), willowTrunk=card(), willow=card();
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
  // Deeper shaded pine palette behind the lady so her sunlit gown & fan read as a clear focal point.
  const deepGreen=['#0d202c','#143138','#1f4745','#365f48','#5c7c4e','#8ca25c'];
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
  // A red waterside hall on its own depth plane behind the yard, deer and willow.
  {
    const r=createRng(22391);
    for(let x=625;x<796;x+=11) {
      const h=r.I(16,44);
      foliage(hall,r,x,248-h/3,19,h,green,-.6);
    }
    rect(hall,638,231,116,75,'#432235');
    rect(hall,648,241,90,51,ramp(hall,241,51,['#8f3a35','#f68845','#ffcb77','#c96443']));
    for(let x=649;x<740;x+=9){
      rect(hall,x,239,2,52,'#723035');
      for(let y=247;y<268;y+=8) path(hall,[x,y,x+5,y-5,x+9,y,x+5,y+5,x,y],'#8a3430');
    }
    rect(hall,644,272,95,3,'#7c302b');rect(hall,644,279,95,3,'#872c2b');
    rect(hall,642,237,95,9,'#542230');
    rect(hall,639,236,111,4,'#962e2e');
    for (const x of [636,665,714,744])post(hall,x,234,63);
    for(const x of [647,733]) lantern(hall,x,261);
    rect(hall,626,293,130,4,'#de8752');rect(hall,621,297,141,7,'#522837');
    rect(hall,618,304,148,3,'#2a182d99');
    for(let x=632;x<751;x+=12){
      if(x>676&&x<707)continue;
      rect(hall,x,282,3,12,'#69212f');rect(hall,x,281,3,2,'#fac071');
      rect(hall,x,285,12,2,'#b7352d');rect(hall,x,287,12,1,'#611e2f');
    }
    for(let i=0;i<7;i++){
      rect(hall,675-i*2,294+i*3,35+4*i,3,'#73454a');
      rect(hall,675-i*2,294+i*3,35+4*i,1,'#eba25b');
    }
    rect(hall,661,315,63,3,'#2714299e');
    roof(hall,691,232,82,29,true);
    for(let i=0;i<6;i++){
      const x=670+i*8;
      rect(hall,x,218,6,1,'#5b6363');
    }
    rect(hall,678,235,26,10,'#4f2028');rect(hall,679,236,24,7,'#213640');
    for(const x of [684,691,698]) diamond(hall,x,239,2,'#c5934f');
    for(let i=0;i<18;i++) {
      const x=r.I(740,797),y=r.I(275,313);
      foliage(hall,r,x,y,13,r.I(13,25),i%3?green:rose,-.4);
    }
    // The willow is rooted on the near verge (y≈343), in front of the hall and deer.
    // Lower trunk/roots live in `willowTrunk` (clipped cleanly inside the scroll frame),
    // upper crown/fronds live in `willow` (free to overhang outside the frame), BOTH at WILLOW_D!
    oval(willowTrunk,754,344,24,4,'#34182ca8');
    oval(willowTrunk,760,343,22,3,'#4821336e');
    path(willowTrunk,[734,344,747,333,753,315,758,319,756,333,769,343],'#362133',5);
    path(willowTrunk,[733,344,749,334,751,318,755,318,753,334,766,342],'#713236',3);
    path(willowTrunk,[736,343,747,334,748,328,752,315],'#d27146');
    path(willowTrunk,[757,327,756,338,752,343],'#291c32',2);
    path(willowTrunk,[753,319,762,276],'#291e31',8);
    path(willowTrunk,[749,315,758,276],'#794335',2);
    path(willow,[762,276,765,264,762,217,773,191,775,167],'#291e31',8);
    path(willow,[758,276,761,264,759,217,769,191,775,167],'#794335',2);
    path(willow,[763,235,754,195,724,171,682,165],'#3c2932',5);
    path(willow,[760,220,753,191,708,160,689,160],'#906043',2);
    for(let j=0;j<24;j++){
      const x=r.I(680,812),y=round(157+(x-711)**2/230)+r.I(-11,10),h=r.I(5,15);
      foliage(willow,r,x,y,r.I(8,22),h,green);
      for(let i=0;i<5;i++){
        const px=x+r.I(-10,12),length=r.I(13,px>759?68:35);
        const a=r.R(0,6);
        for(let k=0;k<length;k++){
          const sx=px+sin(k*.095+a)*3-k*.13;
          const tone=clamp(round(2+sin(k*.23+a)+r.R(-.7,1)),0,5);
          if(r.rand()>.15) rect(willow,sx,y+k,r.I(1,2),2,green[tone]);
          if(r.rand()<.35)line(willow,sx,y+k,sx-2,y+k+3,green[min(5,tone+1)]);
        }
      }
    }
    // Separate arched bridge layer with naturally tapered stone footings and soft bank contact shadows.
    for(let x=415;x<=652;x++){
      const u=(x-541)/112,a=round(281+31*u*u);
      const b=abs(u)<.68?round(331-37*sqrt(1-(u/.68)**2)):331;
      const endFade=abs(u)>.88?clamp((1-abs(u))/.12):1;
      const footY=abs(u)<.68?b:round(331-(1-endFade)*7);
      rect(bridge,x,a,1,max(1,footY-a),'#71444a');
      rect(bridge,x,a,1,max(1,footY-a-4),'#ad7360');
      rect(bridge,x,a-1,1,3,'#ffd68d');
      rect(bridge,x,a+2,1,2,'#9f5647');
      if(abs(u)<.68){
        rect(bridge,x,b-6,1,2,'#f6b579');
        rect(bridge,x,b-1,1,2,'#2d1a30');
      } else {
        // Stepped stone foundation courses + subtle organic grounding edge into the shore.
        rect(bridge,x,footY-3,1,3,'#52323e');
        rect(bridge,x,footY,1,2,'#26142ba0');
      }
      if(x%10===0)rect(bridge,x,a+5,1,4,'#835346');
      if(abs(u)<.94){
        rect(bridge,x,a-10,1,2,'#8d2a35');dot(bridge,x,a-11,'#ff9f56');
        rect(bridge,x,a-6,1,1,'#b93531');
        if((x-541)%14===0) {
          rect(bridge,x-1,a-14,3,14,'#882938');rect(bridge,x-1,a-14,1,13,'#ffa658');
          diamond(bridge,x,a-15,2,'#ffbc5c');
        }
      }
    }
    // Natural bank stones & soft feathered contact shadows anchoring both bridge abutments.
    glow(bridge,430,329,22,5,'#20112692');
    glow(bridge,635,330,22,5,'#20112692');
    for(const [sx,sy,sw,sh] of [[417,327,7,5],[429,332,6,4],[646,329,7,5],[634,333,6,4]]){
      oval(bridge,sx,sy,sw,sh,'#3d2c3c');
      oval(bridge,sx-1,sy-1,max(2,sw-2),max(1,sh-2),'#735d64');
      dot(bridge,sx-2,sy-2,'#c79e7a');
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
    // Continuous earth, grass and footpaths on both banks; extended slightly back under the hall & rear shrubs
    // so dragging at any diagonal extreme never reveals blank seams between layers.
    for(const [c,edge,sign] of [[eastGround,eastBank,1],[westGround,westBank,-1]]){
      for(let y= sign===1?292:280;y<=408;y++){
        const x=round(curve(edge,y)+r.I(-6,6)+5*sin(y*.6));
        const walk=sign>0?334:371;
        const d=abs(y-walk);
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
    // Bridge-to-bank contact shadows painted directly onto both shores at the bridge landings.
    glow(westGround,427,326,28,11,'#1c0f24b5');
    oval(westGround,424,328,19,5,'#23122ac2');
    glow(eastGround,641,328,30,11,'#1c0f24b5');
    oval(eastGround,639,329,21,5,'#23122ac2');
    // Hall terrace shadow on the ground immediately in front of the hall steps.
    glow(eastGround,692,313,72,9,'#23112688');

    // Rear shrubs behind the crabapple tree and lady — on their own mid-back depth layer (`westShrubs`).
    // Keep clear of the bridge's left stone landing (x > 416) so bushes never float onto masonry.
    for(let x=122;x<418;x+=13){
      const y=294+sin(x*.08)*6+turf.I(-3,3);
      const behindLady=x>270&&x<418;
      foliage(westShrubs,turf,x,y,turf.I(11,21),turf.I(8,15),behindLady?deepGreen:(x>360?grass:green),behindLady?-.72:-.45);
    }
    for(let i=0;i<56;i++){
      const x=r.I(131,416),y=round(314+sin(x*.06)*11+r.R(-13,9));
      const behindLady=x>268&&x<416;
      foliage(westShrubs,r,x,y,r.I(7,19),r.I(6,13),behindLady?(i%9?deepGreen:rose):(i%6?green:rose),behindLady?-.65:0);
    }
    for(let i=0;i<30;i++){
      const x=turf.I(114,407),y=340+sin(x*.08)*5+turf.I(-4,3);
      const behindLady=x>268&&x<410;
      foliage(westShrubs,turf,x,y,turf.I(7,14),turf.I(4,9),behindLady?deepGreen:(i%7?green:azalea),behindLady?-.85:-.6);
    }
    // Gentle cool dusk vignette behind the lady's upper silhouette to elevate figure/ground contrast.
    glow(westShrubs,352,326,76,34,'#121b2d5a');

    // East yard mid-back shrubs flanking the pavilion steps & bridge landing.
    for(let i=0;i<39;i++){
      const x=r.I(586,798),y=round(318+sin(x*.05)*2+r.R(-4,3));
      if(x>=665&&x<=712)continue;
      foliage(eastGround,r,x,y,r.I(6,18),r.I(4,11),i%5?green:azalea);
    }
    for(let i=0;i<28;i++){
      const x=r.I(104,316),y=r.I(343,369);
      foliage(westGround,r,x,y,18,10,i%3?green:azalea,-.2);
    }
    for(let x=85;x<=150;x+=7){
      const y=366+turf.I(-6,7);
      foliage(westGround,turf,x,y,13,turf.I(6,14),x%4?green:azalea,-.16,true);
      meadow(westGround,turf,x-1,y+5,14,2,true);
    }
    for(let i=0;i<150;i++){
      const x=turf.I(112,404),y=turf.I(341,362);
      meadow(westGround,turf,x,y,turf.I(2,8),1,i%16===0);
    }
    for(let i=0;i<28;i++){
      const x=turf.I(731,785),y=345+turf.I(-3,3);
      meadow(willowTrunk,turf,x,y,turf.I(4,12),1,i%6===0);
    }
    for(let i=0;i<58;i++){
      const x=turf.I(615,815),y=turf.I(329,341);
      rect(eastGround,x,y,turf.I(1,4),1,turf.pick(['#ffc77e','#f49879','#ffda9c','#aa644a']));
    }
    glow(westGround,235,366,82,12,'#3a1637ad');
    glow(westGround,340,368,65,11,'#f5b86147');
    for(let y=313;y<405;y+=3){
      const x=round(curve(westBank,y))+r.I(-11,1);
      if(y<355||y>384)rocks(westGround,r,x,y,r.I(4,13),r.I(4,10));
      if(y<355||y>383)meadow(westGround,r,x-4,y,11,2,r.rand()<.41);
      const a=round(curve(eastBank,y))+r.I(0,12);
      if(y<=324||y>344)rocks(eastGround,r,a,y,r.I(4,12),r.I(4,12));
      if(y>347||y<323)meadow(eastGround,r,a+6,y,12,1,r.rand()<.31);
    }
    // Downstage shadows and patches of light cross the path at an angle.
    for(let i=0;i<110;i++){
      const x=r.I(257,393),y=r.I(358,382);
      rect(westGround,x,y,r.I(8,21),r.I(1,2),r.pick(['#552e4b52','#8935403c','#63354934']));
    }
    for(let i=0;i<50;i++){
      const x=r.I(315,401),y=r.I(361,377);
      rect(westGround,x,y,r.I(2,5),1,r.pick(['#ef8184','#ffe1a3','#ffb199']));
    }
    for(let i=0;i<260;i++){
      const x=r.I(78,879);
      if(x>468&&x<659)continue;
      const bg=x<=480?westGround:eastGround, y=x<=480?381:350;
      const a=curve(x<480?westBank:eastBank,y);
      if (x<=480?x>a-20:x<a+10)continue;
      meadow(bg,r,x,r.I(y,y+22),r.I(4,16),1,i%9===0);
    }
    // Near-east flowering shrubs separated onto `eastNear` for distinct near-bank parallax.
    for(let i=0;i<32;i++){
      const x=r.I(680,838),y=r.I(355,394);
      foliage(eastNear,r,x,y,14,9,i%3?green:rose,-.1,true);
    }
    // Split foreground into mid-near (`frontMid`) and closest scroll-edge (`front`).
    for(const [x,y] of [[172,389],[217,397],[343,400],[745,393],[803,383]]){
      foliage(frontMid,r,x,y,27,14,azalea,-.3,true);
    }
    for(const [x,y,u,v] of [[779,391,27,19],[707,402,29,14],[252,406,33,14]]){
      rocks(frontMid,r,x,y,u,v);
      for(let j=0;j<5;j++)meadow(frontMid,r,x+r.I(-u,u),y+1,r.I(8,20),1,r.rand()<.4);
    }
    for(let i=0;i<125;i++){
      const x=r.I(70,886), f=abs(x-540);
      const h=round(3+f*.044*(1+.3*sin(x*.088)));
      if(f>68) foliage(front,r,x,410-h*.26,17,h,r.rand()<.88?green:azalea,-.8);
      if(f>60)meadow(front,r,x,408,r.I(7,h+11),0,i%5===0);
    }
    for(const [x,y,u,v] of [[394,411,21,11],[651,407,13,6],[427,404,10,7]]){
      rocks(front,r,x,y,u,v);
      for(let j=0;j<6;j++)meadow(front,r,x+r.I(-u,u),y+1,r.I(8,22),1,r.rand()<.4);
    }
  }
  // Reflections sampled from architecture; golden sun path concentrated directly below the setting sun
  // (x ≈ 554) and fading smoothly into deeper cool teal toward both banks.
  {
    const r=createRng(66369),source=card();
    source.drawImage(sky.canvas,-240,-160);
    for (const c of [hills,city,court,hall,bridge,eastGround,westShrubs,westGround])source.drawImage(c.canvas,0,0);
    rect(lake,0,278,960,132,ramp(lake,279,131,['#9b6b68','#824b60','#5f4460','#3b4864','#1c4152','#122a40']));
    for(let y=282;y<410;y++){
      const d=y-282;
      for (let x=297;x<748;x+=12) {
        const axis=x<436?301:x>603?320:286;
        const sy=round(axis-abs(y-axis)*1.38+r.I(-3,3));
        const offset=r.I(-1,1)*round(1+d*.048);
        const bankFade=clamp(1-abs(x-548)/265,.35,1);
        lake.globalAlpha=r.R(.14,.42)*bankFade;
        lake.drawImage(source.canvas,x+offset,sy,12,1,x,y,12,1);
      }
    }
    lake.globalAlpha=1;
    lake.save();lake.globalCompositeOperation='source-atop';
    // Focused golden sun reflection column centered beneath the setting sun (x=554),
    // tapering gently toward both shaded banks.
    glow(lake,554,328,74,94,'#ffaa6298');
    glow(lake,555,346,38,88,'#ffd46e68');
    glow(lake,556,312,24,42,'#fff0a858');
    // Subtle dark shade under the arch & along both banks so water brightens toward the sun column.
    glow(lake,406,356,74,64,'#14223b68');
    glow(lake,672,364,76,58,'#14223b5e');
    glow(lake,541,304,64,14,'#22142b52');
    lake.restore();
    for(let i=0;i<1400;i++){
      const x=r.I(338,730),y=r.I(292,408);
      const nearSun=clamp(1-abs(x-554)/130);
      const col=nearSun>.45?r.pick(['#fec47e4c','#f696713c','#9ac6b448']):r.pick(['#24446756','#241b4554','#6c9a9238']);
      rect(lake,x,y,r.I(1,12),1,col);
    }
    // Soft crabapple blossom reflection along the western pond margin (subtle near shore).
    for(let i=0;i<115;i++){
      const y=r.I(296,396),spread=18+(y-296)*.36;
      const x=round(396+r.gaussian()*spread);
      if(x<350||x>472)continue;
      rect(lake,x,y,r.I(2,9),1,r.pick(['#ec8b8c2c','#ffbfa826','#c8627422']));
    }
    // Concentrated shimmering sun-path ribbons directly under x=554, widening gently toward the front.
    for(let i=0;i<440;i++) {
      const y=r.I(290,407), tY=(y-290)/117;
      const sigma=9+tY*24;
      const x=554+r.gaussian()*sigma;
      if(abs(x-554)>sigma*2.15)continue;
      const core=abs(x-554)<(8+tY*10);
      rect(lake,x,y,r.I(core?2:1,core?13:7),1,core?r.pick(['#fff5c4cc','#ffe298ba','#ffd175a8']):r.pick(['#ffbe6c84','#f0965e68','#ffd88e70']));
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

  // Two shorter, well-proportioned flowering boughs continue the crabapple fork so the twin birds
  // meet slightly left of center (~424) without over-stretching the branch silhouette.
  {
    const r=createRng(126105);
    drawWood(tree,r,[
      [296,210,4.0,328,210,3.5,354,214,2.9,376,216,2.3,396,213,1.5,410,208,.9],
      [368,215,1.2,386,221,1.0,398,219,.75],
      [277,240,5.0,308,241,4.4,342,245,3.8,376,248,3.2,414,242,2.5],
      [372,247,2.0,394,254,1.4,412,262,.84]
    ]);
    const crabapple=gardenSprite('crabapple');
    // Split crabapple at foot=226 ONLY for clipContours vs overhanging crown; BOTH layers render
    // at the exact same tree-root depth `gardenD(364)` so trunk and canopy never shear apart.
    const foot=226;
    treeTrunk.drawImage(crabapple,0,foot,crabapple.width,crabapple.height-foot,
      116,54+foot,crabapple.width,crabapple.height-foot);
    tree.drawImage(crabapple,0,0,crabapple.width,foot,116,54,crabapple.width,foot);
    const bank=createRng(5892);
    for(let i=0;i<28;i++){
      const x=bank.I(139,306),y=round(364+.067*(x-182))+bank.I(-2,3);
      if(x<250)meadow(treeTrunk,bank,x,y,bank.I(2,6),1);
      else rect(westGround,x,y,bank.I(1,5),1,bank.pick(['#f99879','#ffce99','#714140','#964a4b']));
    }
    for(const [x,y,w,h] of [
      [352,216,7,4],[409,208,6,4],[396,220,4,2],
      [338,245,9,5],[395,247,8,5],[412,262,7,5]
    ]) foliage(tree,r,x,y,w,h,pale,.47,true);
    tree.save();
    tree.globalCompositeOperation='source-atop';
    glow(tree,488,145,117,83,'#ffc16b48');
    tree.restore();

    // Separate flexible end of the branch. Pivots around [414, 242] and supports right perch [476, 214].
    drawWood(twig,r,[
      [414,242,2.5,438,235,2.2,460,222,1.9,478,216,1.6,498,213,1.2,516,208,.85],
      [444,234,1.6,468,233,1.3,486,237,1.0,501,234,.8],
      [496,213,1.1,506,203,.95,519,198,.8]
    ]);
    for(const [x,y,w,h] of [[449,233,8,5],[488,238,7,4],[503,234,5,4],[509,206,7,5],[519,198,6,5],[527,201,3,2]]){
      foliage(twig,r,x,y,w,h,pale,.62,true);
    }
  }
  return {sky,hills,city,court,lake,hall,bridge,eastGround,eastNear,westShrubs,westGround,treeTrunk,tree,twig,frontMid,front,willowTrunk,willow};
}
