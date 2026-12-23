'use strict';
// 《灯火丰年》· 从灯笼锦仿制图版到夜市长街。图版内窗按 1422:972 等比，纹样坐标使用原图像素。
// 长街取一点透视：街面上一点 (xw, h, z) 投到 (480 + xw / z, 176 + (253 - h) / z)。z 为纵深，街口 z = 1。
const LANTERN_VERSE = '千灯悬穗影，岁稔满锦城。';
const LANTERN_WINDOW = { x:54, y:35.85, w:492, h:336.3, sourceW:1422, sourceH:972 };
const LANTERN_BACK = 142, LANTERN_FRONT = 449;
// 近楼山墙高出卷面，裁切只沿卷面两侧斜边，不在上方留缺口。
const LANTERN_BORDER = [[-30,-60],[990,-60],[990,143],[780,143],[878,429],[82,429],[180,143],[-30,143]];
const LANTERN_MOTIFS = [
  {id:'frame',tag:'方框宫灯',name:'方框里的宫灯',x:668,y:506,zoom:2.35,thumb:200,
   crop:[498,420,340,181],rings:[[668,506,42,66],[283,506,42,66]],
   desc:'红色方框中央，一顶深色华盖压在八角灯身上，灯下收成短座。街口那盏宫灯和檐下的一排灯，都照这个轮廓来画。'},
  {id:'round',tag:'团窠圆灯',name:'团窠里的圆灯',x:475,y:318,zoom:2.3,thumb:176,
   crop:[325,238,300,160],rings:[[475,318,40,66],[865,313,40,66]],
   desc:'圆形团窠里也挂着一盏灯。蓝色灯身下垂着红白相间的竖条，像一排流苏。灯摊上转动的走马灯，取的是这一盏。'},
  {id:'tassel',tag:'灯旁垂穗',name:'灯旁两串垂饰',x:236,y:516,zoom:2.85,thumb:112,
   crop:[163,462,188,100],rings:[[236,516,14,46],[333,516,14,46]],
   desc:'宫灯两侧各垂一串：上为白色花头，中间一个黄结，末端收成白色铃形。报道说灯笼锦的流苏一般由谷穗变形而来，画卷把它画成了檐下金黄的谷穗。'},
  {id:'bee',tag:'黄色小纹',name:'八角格里的黄色小纹',x:210,y:244,zoom:3.0,thumb:80,
   crop:[160,206,132,70],rings:[[210,244,24,20],[340,248,24,20]],
   desc:'八角绿格里散着几枚黄色小纹，左右张开，形似展翅的小虫。报道说灯笼锦饰以蜜蜂，但这里的黄纹是否就是蜂纹，报道没有说明，暂且存疑。'},
  {id:'grid',tag:'十字连格',name:'方灯与圆灯的连格',x:475,y:512,zoom:1.6,thumb:420,
   crop:[190,300,570,303],rings:[[475,512,30,30],[290,512,92,92],[670,518,92,95],[475,305,82,82]],
   desc:'紫色十字带把方框和团窠连在一起，交点是一枚蓝心方块。横着看是方灯，竖着看是圆灯，一盏隔一盏，长街两侧的灯也这样排下去。'}
].map(m=>({...m,u:m.x/1422,v:m.y/972}));
const LANTERN_HUES = [
  {name:'灯红',hex:'#a62c2b',at:[600,580],note:'方框里的深红地，到长街上成了宫灯的灯面和檐下的朱漆。'},
  {name:'穗黄',hex:'#e6a83c',at:[214,248],note:'取样点落在黄色小纹上。画卷把这种暖黄给了谷穗流苏和绕灯的金蜂。'},
  {name:'连格紫',hex:'#3a2346',at:[420,512],note:'十字带的暗紫退进长街的夜色，屋瓦、远塔和人影都用它压暗。'},
  {name:'灯青',hex:'#4d6a96',at:[478,325],note:'团窠圆灯的蓝色灯身，到了画里是走马灯的灯罩和水洼里的冷光。'}
];
const LANTERN_LABELS = [
  {m:0,x:775,y:214,d:.43,dx:-112,dy:-50,title:'街口宫灯',sub:'方框宫灯'},
  {m:1,x:738,y:318,d:.43,dx:-108,dy:44,title:'走马圆灯',sub:'团窠圆灯'},
  {m:3,x:520,y:115,d:.2,dx:-126,dy:-44,title:'绕灯金蜂',sub:'黄色小纹（待核）'},
  {m:2,x:285,y:264,d:.1,dx:-92,dy:58,title:'檐下谷穗',sub:'灯旁垂穗'}
];
// 火星从街口宫灯出发，沿右檐走到牌坊，再从左檐回到谷穗灯，最后横掠字灯。
const LANTERN_PATH = [
  [760,196],[666,260],[613,236],[578,220],[556,210],[542,204],[480,193],
  [417,204],[401,212],[376,223],[338,240],[285,264],[306,186],[360,113],[440,117],[520,117],[600,117]
];
const LANTERN_PATH_N = LANTERN_PATH.length - 1;
// 街口宫灯：单独挂在近处灯杆上，放大到 1.55 倍，与灯摊、走马灯拉开距离。
const LANTERN_ENTRY = {x:760,y:196,s:1.55,d:.43};
const LANTERN_STAGE_U = [6/LANTERN_PATH_N, 11/LANTERN_PATH_N, 1];
function lanternAt(xw,h,z){return [480+xw/z,176+(253-h)/z]}
function _lanternCR(a,b,c,d,u){return b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(-a+3*b-3*c+d)))}
function lanternPathAt(u){
  const n=LANTERN_PATH.length,t=clamp(u)*(n-1),i=min(n-2,floor(t)),f=t-i;
  const a=LANTERN_PATH[max(0,i-1)],b=LANTERN_PATH[i],c=LANTERN_PATH[i+1],d=LANTERN_PATH[min(i+2,n-1)];
  return [_lanternCR(a[0],b[0],c[0],d[0],f),_lanternCR(a[1],b[1],c[1],d[1],f)];
}
// 横绳系在两座近楼屋顶的挑杆上，字灯挂在绳下 30 像素。四盏字灯同属第三段，按阅读顺序自左向右依次亮起。
const LANTERN_ROPE = x => 66+(x-226)/508*4+20*(1-((x-480)/254)**2);
const LANTERN_WORDS = [['五',360,2,13/LANTERN_PATH_N],['谷',440,2,14/LANTERN_PATH_N],['丰',520,2,15/LANTERN_PATH_N],['登',600,2,1]];
// 字灯点阵：18×18 手绘像素字。不用系统字体，各平台笔画一致，笔画不粘连。
const LANTERN_GLYPHS = {
  '五':[
    '..................','..##############..','......###.........','......###.........',
    '......###.........','......###########.','......###......##.','......###......##.',
    '......###......##.','......###......##.','......###......##.','......###......##.',
    '......###......##.','......###......##.','##################','..................',
    '..................','..................'],
  '谷':[
    '..................','..###........###..','.###..........###.','###............###',
    '..................','........##........','.......####.......','......##..##......',
    '.....##....##.....','....##......##....','...##........##...','..................',
    '....##########....','....##......##....','....##......##....','....##......##....',
    '....##########....','..................'],
  '丰':[
    '..................','........###.......','........###.......','..##############..',
    '..##############..','........###.......','........###.......','........###.......',
    '....##########....','....##########....','........###.......','........###.......',
    '........###.......','##################','##################','........###.......',
    '........###.......','..................'],
  '登':[
    '..................','..###........###..','...###......###...','.....###..###.....',
    '......######......','.....###..###.....','....###....###....','..###........###..',
    '..................','..##############..','..................','....##########....',
    '....##......##....','....##......##....','....##########....','.....##....##.....',
    '..##############..','..................']
};

// 宫灯取锦上方框灯：华盖、八角灯身、短座，两侧垂饰。kind 1 为圆灯笼。
function lanternLamp(c,x,y,s=1,lit=0,kind=0,ears=0,sway=0,earLen=16){
  x=round(x);y=round(y);
  const k=v=>max(1,round(v*s));
  if(lit>.02)pixelGlow(c,x,y+k(2),k(34),k(30),'#ff8f3a8c',5,1.45,lit);
  const on=lit>.35;
  if(kind===1){
    const rx=k(11),ry=k(13);
    oval(c,x,y,rx+1,ry,'#3b0d14');
    oval(c,x,y,rx,ry-1,on?'#f2552f':'#7e1f25');
    oval(c,x-k(2),y-k(1),max(1,rx-k(4)),max(1,ry-k(4)),on?'#ff8a45':'#952a2b');
    if(on)oval(c,x-k(2),y-k(2),max(1,k(4)),max(1,k(6)),'#ffd47e');
    for(const dx of [-.55,0,.55])line(c,x+round(rx*dx),y-ry+1,x+round(rx*dx*1.08),y+ry-1,on?'#c2372a':'#5d161c');
    rect(c,x-k(6),y-ry-k(2),k(12),k(3),'#d79a3e');rect(c,x-k(6),y+ry-1,k(12),k(3),'#d79a3e');
    if(s>.5){rect(c,x-k(6),y-ry-k(2),k(12),1,'#ffe39a');}
    for(let i=-1;i<=1;i++)line(c,x+i*k(2),y+ry+k(2),x+i*k(3)+round(sway),y+ry+k(9),i?'#e6a83c':'#ffd27a');
    return;
  }
  const bw=k(10),bh=k(12),cut=k(4);
  // 华盖
  poly(c,[x-k(14),y-bh-k(1),x+k(14),y-bh-k(1),x+k(9),y-bh-k(9),x-k(9),y-bh-k(9)],'#211526');
  rect(c,x-k(14),y-bh-k(2),k(28),max(1,k(2)),'#d89b3f');
  if(s>.45){rect(c,x-k(8),y-bh-k(9),k(16),1,'#5e4a6c');for(const i of [-1,1])dot(c,x+i*k(14),y-bh,'#ffcf6a',k(2))}
  // 八角灯身
  const body=on?'#ff6d35':'#7d2027',core=on?'#ffc86e':'#a1332f';
  poly(c,[x-bw,y-bh+cut,x-bw+cut,y-bh,x+bw-cut,y-bh,x+bw,y-bh+cut,x+bw,y+bh-cut,x+bw-cut,y+bh,x-bw+cut,y+bh,x-bw,y+bh-cut],'#3a0d13');
  poly(c,[x-bw+1,y-bh+cut,x-bw+cut,y-bh+1,x+bw-cut,y-bh+1,x+bw-1,y-bh+cut,x+bw-1,y+bh-cut,x+bw-cut,y+bh-1,x-bw+cut,y+bh-1,x-bw+1,y+bh-cut],body);
  rect(c,x-k(5),y-k(7),k(10),k(14),core);
  if(on)rect(c,x-k(3),y-k(5),k(5),k(9),'#fff2b8');
  if(s>.4){line(c,x-k(5),y-bh+1,x-k(5),y+bh-1,on?'#d24c2a':'#5c171d');line(c,x+k(5),y-bh+1,x+k(5),y+bh-1,on?'#d24c2a':'#5c171d')}
  // 短座
  rect(c,x-k(7),y+bh,k(14),k(3),'#d89b3f');rect(c,x-k(4),y+bh+k(3),k(8),k(2),'#7a4a2a');
  // 两侧垂饰：白花头、黄结、铃形穗端
  for(const side of [-1,1]){
    const px=x+side*k(15)+round(sway*.4);
    line(c,x+side*k(13),y-bh-k(1),px,y-k(4),'#cfa56a');
    if(ears){
      lanternEar(c,px,y-k(4),k(earLen),sway*.6+side,on?ears:0,s);
    }else{
      dot(c,px-k(1),y-k(4),'#f1e6d0',k(3));
      dot(c,px-k(1),y+k(1),'#f0b43c',k(2));
      line(c,px,y+k(3),px,y+k(9),'#cfa56a');
      oval(c,px,y+k(11),k(2),k(2),'#f1e6d0');
    }
  }
}
// 谷穗：一根穗轴向下垂，两侧谷粒斜排。
function lanternEar(c,x,y,len,sway=0,glint=0,s=1){
  const n=max(3,round(len/2));
  let px=x,py=y;
  for(let i=0;i<n;i++){
    const f=i/n,nx=x+sway*f*f*2+sin(f*2.4)*len*.12,ny=y+f*len;
    dot(c,nx,ny,'#b7822e');
    if(i>1){
      const col=glint>.2&&(i+round(glint*9))%4===0?'#fff3b4':i%2?'#f0bd4f':'#d99a36';
      dot(c,nx-1,ny,col);dot(c,nx+1,ny-1,col);
      if(s>.6&&i%2)dot(c,nx-2,ny-1,'#c88a30');
    }
    px=nx;py=ny;
  }
  dot(c,px,py+1,'#ffe08a');
}
function lanternBee(c,x,y,flap=0,dir=1,lit=1){
  x=round(x);y=round(y);
  // 翅膀：一上一下扇动。
  const up=flap>.5?-3:-1;
  c.save();c.globalAlpha*=.82;
  rect(c,x-2,y+up,3,2,'#f4f1ff');rect(c,x+1,y+up-(flap>.5?1:0),3,2,'#dad8ff');
  rect(c,x-1,y+up-1,2,1,'#ffffff');
  c.restore();
  // 身体：金色，带两道黑环。
  rect(c,x-3,y-1,7,3,'#f0b23a');
  rect(c,x-1,y-1,1,3,'#2a1a14');rect(c,x+2,y-1,1,3,'#2a1a14');
  // 头与触角。
  rect(c,x+dir*4,y-1,2,3,'#2a1a14');
  dot(c,x+dir*5,y-2,'#2a1a14');dot(c,x+dir*6,y-3,'#2a1a14');
  // 尾刺。
  dot(c,x-dir*4,y,'#2a1a14');
  if(lit>.5)dot(c,x,y,'#fff2a6');
}

function lanternScroll(){
  const mount=sheet(600,408), silk=sheet(800,460);
  for(const c of [mount,silk]){
    const w=c.canvas.width,h=c.canvas.height,wm=c===mount?54:24,hm=c===mount?36:30;
    const grain=createRng(1214);
    rect(c,0,0,w,h,'#2a0f1d');
    for(let y=0;y<h;y+=2)rect(c,0,y,w,1,'#3d1a2a55');
    for(let i=0;i<5200;i++)rect(c,grain.I(0,w),grain.I(0,h),1,grain.I(1,3),'#ffd8a018');
    for(const y of [1,3,hm-2,h-hm+1,h-4,h-2])rect(c,0,y,w,1,'#d8a352');
    for(let x=8;x<w;x+=26)for(const y of [hm/2,h-hm/2]){
      diamond(c,x,y,4,'#6a2a52');diamond(c,x,y,2,'#3a6aa0');dot(c,x,y,'#ffe7a8');
      for(const s of [-1,1])rect(c,x+s*6-(s<0?6:0),y,6,1,'#c98c3e');
    }
    for(const x of [0,w-wm]){
      for(const dx of [2,4,wm-4,wm-2])rect(c,x+dx,0,1,h,'#d8a352');
      const mid=x+wm/2;
      for(let y=hm+24;y<h-hm-6;y+=46){
        if(c===mount)lanternLamp(c,mid,y,.62,0);
        else{oval(c,mid,y,4,5,'#a62c2b');rect(c,mid-3,y-6,6,1,'#e6a83c');rect(c,mid-3,y+5,6,1,'#e6a83c')}
      }
    }
  }
  rect(silk,24,30,752,400,'#22101d');
  const image=new Image();
  const scroll={silk,brocade2D:mount,image,onImageReady:null};
  image.onload=()=>{
    const {x,y,w,h}=LANTERN_WINDOW;
    mount.imageSmoothingEnabled=true;mount.imageSmoothingQuality='high';
    mount.drawImage(image,x,y,w,h);
    mount.imageSmoothingEnabled=false;
    scroll.onImageReady?.();
  };
  image.src=LANTERN_PHOTO;
  return scroll;
}

// 两侧木楼按纵深由远及近绘制，近楼的山墙压住远楼。檐下灯位、灯串和窗纸亮面单独存放，由画卷按进度点亮。
function createLanternArt(){
  const sky=sheet(1440,860),far=card(),ground=card(),puddleMask=card(),houses=card(),windows=card(),
    people=card(),front=card(),stallGlow=card(),paifang=card();
  const r=createRng(140508),{I,R,pick,rand}=r;
  const lamps=[],strings=[],banners=[];
  const P=(xw,h,z)=>lanternAt(xw,h,z);

  // 天色：黄昏掌灯时分。上方还是深靛，越靠近街尾越暖，留着一抹没退尽的暮色余晖。
  sky.translate(240,160);
  rect(sky,-240,-160,1440,860,ramp(sky,-160,860,['#080a26','#14153c','#2c2358','#55306a','#8a4468','#b05c4c','#3a1c2a','#120a16']));
  glow(sky,480,182,640,132,'#ff9a5a5c');glow(sky,480,178,320,70,'#ffc27a70');glow(sky,480,176,130,32,'#ffe2a860');
  // 暮色里只剩几颗亮星，暗的已经被天光吃掉。
  for(let i=0;i<150;i++){
    const x=I(-200,1160),y=I(-150,90),b=rand();
    if(b<.55)continue;
    dot(sky,x,y,b>.93?'#fff1cf':b>.78?'#d8d0ff88':'#a89ce050');
  }
  glow(sky,652,52,92,92,'#ffe9b832');
  oval(sky,652,52,13,13,'#f8e4b8');oval(sky,650,50,11,11,'#fff4d6');
  for(const [x,y] of [[647,47],[656,56],[651,57]])dot(sky,x,y,'#e8d2a8',2);
  // 晚霞：几道被余晖染红的薄云。
  for(let j=0;j<7;j++){
    const y=92+j*12,x=R(230,720),w=R(120,280);
    for(let i=0;i<w;i++)dot(sky,x+i,y+sin(i*.05+j)*3,j%2?'#c8584a4c':'#f09a6a3e');
  }
  sky.resetTransform();
  rect(sky,0,0,1440,120,ramp(sky,0,120,['#06040f','#06040f00']));
  rect(sky,0,560,1440,300,ramp(sky,560,300,['#120c1c00','#120c1cf0','#120c1c']));
  for(const side of [1,-1]){
    const left=side===1?0:1440,fade=sky.createLinearGradient(left,0,left+side*260,0);
    fade.addColorStop(0,'#120c1c');fade.addColorStop(1,'#120c1c00');
    rect(sky,side===1?0:1180,0,260,860,fade);
  }

  // 街尾：远楼、塔影、牌坊。
  {
    const q=createRng(5150);
    glow(far,480,178,150,40,'#ff9a5a40');
    // 塔影
    for(let i=0;i<7;i++){
      const y=170-i*10,w=15-i*1.6;
      rect(far,548-w*.55,y-6,w*1.1,7,'#1d1430');
      path(far,[548-w-3,y-5,548-w,y-7,548+w,y-7,548+w+3,y-5],'#2a2244');
      rect(far,548-w,y-7,w*2,1,'#463a66');
      if(i%2===0){dot(far,548-w-2,y-4,'#ffb45a');dot(far,548+w+2,y-4,'#ffb45a')}
    }
    line(far,548,104,548,96,'#463a66');dot(far,548,95,'#ffd27a');
    for(const s of [-1,1]){
      for(let z=14;z>5.2;z-=q.R(.9,1.6)){
        const z1=max(5.2,z-q.R(.8,1.4)),H=q.R(250,320);
        const a=P(s*350,0,z),b=P(s*350,0,z1),cc=P(s*350,H,z1),d=P(s*350,H,z);
        poly(far,[...a,...b,...cc,...d],'#24172c');
        const e=P(s*290,H-30,z),f=P(s*290,H-30,z1);
        poly(far,[...d,...cc,...f,...e],'#171024');
        line(far,...e,...f,'#3a2e52');
        for(let n=0;n<3;n++){
          const zz=z1+(z-z1)*q.R(.2,.8),[wx,wy]=P(s*350,q.R(60,200),zz);
          dot(far,wx,wy,q.pick(['#ffb45a','#ff9a4a','#ffd27a']),zz<7?2:1);
        }
      }
    }
    glow(far,480,186,170,56,'#ff9a5a70');glow(far,480,176,90,30,'#ffd27a60');
  }
  for(const [x,u] of [[440,6/LANTERN_PATH_N],[480,6/LANTERN_PATH_N],[520,6/LANTERN_PATH_N]])lamps.push({x,y:191,s:.4,kind:1,stage:0,u,side:0,z:5.2});

  // 牌坊单独一层，画在木楼之后：它立在街尾正中，远楼的屋檐不该把它盖住。
  {
    // 牌坊：四柱三间，中间高。朱漆描金，柱脚有抱鼓石，枋下悬灯。柱身加粗加高，远看也能认出。
    const z=5.2,pp=(xw,h)=>P(xw,h,z);
    for(const xw of [-300,-110,110,300]){
      const tall=xw===-300||xw===300?192:240;
      const [x0,y0]=pp(xw-13,0),[x1,y1]=pp(xw+13,tall);
      rect(paifang,x0,y1,x1-x0,y0-y1,'#8a2020');rect(paifang,x0,y1,max(1,x1-x0-1),y0-y1,'#d8452e');
      rect(paifang,x0,y1,1,y0-y1,'#f6b85a');
      rect(paifang,x0-1,y0-3,x1-x0+2,3,'#7a6a80');
    }
    const bar=(x0,x1,h0,h1,col)=>{const [a,b]=pp(x0,h1),[c2,d]=pp(x1,h0);rect(paifang,a,b,c2-a,d-b,col)};
    bar(-310,310,166,182,'#b8342a');bar(-118,118,214,236,'#c83c2e');
    bar(-118,118,232,236,'#f6b85a');bar(-310,310,180,182,'#e0a548');
    for(const [x0,x1,h0,lift] of [[-322,-98,194,5],[98,322,194,5],[-136,136,240,8]]){
      const [a,b]=pp(x0,h0),[c2]=pp(x1,h0),[,top]=pp(0,h0+32);
      poly(paifang,[a-lift,b-lift+1,c2+lift,b-lift+1,c2-3,top,a+3,top],'#2c2646');
      line(paifang,a-lift,b-lift+1,c2+lift,b-lift+1,'#6a6498');
      line(paifang,a+3,top,c2-3,top,'#8a84b8');
      dot(paifang,a-lift-1,b-lift,'#8a84b8');dot(paifang,c2+lift+1,b-lift,'#8a84b8');
    }
    const [px0,py0]=pp(-40,242),[px1,py1]=pp(40,272);
    rect(paifang,px0,py1,px1-px0,py0-py1,'#1a1428');rect(paifang,px0,py1,px1-px0,1,'#f6b85a');
    rect(paifang,px0,py0-1,px1-px0,1,'#f6b85a');
    for(let i=0;i<4;i++)dot(paifang,px0+3+i*4,py1+2,'#ffe08a');
  }
  // 湿石板街面，逐像素写入。
  {
    const img=ground.createImageData(960,540),d=img.data;
    const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
    const stone=['#16111c','#1e1822','#272029','#332a33','#40343c','#4e4044','#5d4d4c','#6e5b55'].map(hex);
    const hash=(a,b)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)};
    for(let y=178;y<446;y++){
      const z=253/(y-176),zr=(z-1)/.1,row=floor(zr);
      const ya=176+253/(1+.1*row),yb=176+253/(1+.1*(row+1)),tall=ya-yb;
      for(let x=36;x<924;x++){
        const xw=(x-480)*z,u=xw/92+(row&1)*.5,col=floor(u),fu=u-col;
        let v=2.2+hash(row,col)*1.6+sin(x*.9+y*1.7)*.2;
        const wet=clamp(1-abs(xw)/330)*clamp((z-1)/2.5);
        v+=wet*1.2;
        if(tall>2.6&&(ya-y<1.05||min(fu,1-fu)*92/z<.75))v-=1.6;
        else if(tall>2.6&&ya-y<2.1)v+=.6;
        if(z>6)v=1.6+wet;
        v+=(BAYER4[((y&3)<<2)+(x&3)]/16-.5)*.9;
        const [cr,cg,cb]=stone[clamp(floor(v),0,7)],i=(y*960+x)*4;
        d[i]=cr;d[i+1]=cg;d[i+2]=cb;d[i+3]=255;
      }
    }
    ground.putImageData(img,0,0);
    // 雨后水洼。世界坐标的椭圆按纵深压扁，边缘起伏。
    const pools=[[-130,1.22,120,.07],[160,1.6,96,.09],[-40,2.3,82,.13],[230,1.08,74,.05],[70,3.2,70,.2],[-250,1.85,56,.09],[-210,1.12,52,.04]];
    pools.forEach(([xw,z,rw,rz],n)=>{
      const pts=[];
      for(let i=0;i<28;i++){
        const a=i/28*tau,w=1+.16*sin(3*a+n*1.7)+.08*sin(5*a+n);
        pts.push(...P(xw+rw*cos(a)*w,0,z+rz*sin(a)*(1+.12*cos(2*a+n))));
      }
      poly(puddleMask,pts,'#fff');
      poly(ground,pts,'#100c24');
      const [cx,cy]=P(xw,0,z);
      ground.save();ground.beginPath();
      for(let i=0;i<pts.length;i+=2)ground[i?'lineTo':'moveTo'](pts[i],pts[i+1]);
      ground.closePath();ground.clip();
      const ry=rz*253/(z*z);
      rect(ground,cx-rw,cy-ry-2,rw*2/z+rw,ry*2+4,ramp(ground,cy-ry,ry*2,['#2c2050','#1a1438','#0e0b20']));
      for(let k=0;k<rw/2;k++)rect(ground,cx+R(-rw,rw)/z,cy+R(-ry,ry),I(2,8),1,pick(['#3a2e6044','#5a4a8a33','#ffd28a14']));
      ground.restore();
      for(let i=0;i<pts.length;i+=2){
        const up=pts[i+1]<cy;
        dot(ground,pts[i],pts[i+1],up?'#4a4470':'#090714');
      }
    });
  }

  // 木楼。左右各五座，屋高错落，近处一座立到画外的天空里。
  const HOUSES=[[-1,1.3,1.78,420,0],[-1,1.78,2.45,372,1],[-1,2.45,3.3,404,0],[-1,3.3,4.3,350,1],[-1,4.3,5.2,326,0],
    [1,1.3,1.92,398,1],[1,1.92,2.6,430,0],[1,2.6,3.5,362,1],[1,3.5,4.4,384,0],[1,4.4,5.2,318,1]];
  const W=350;
  const wood=['#170a0e','#2a1216','#45201c','#6a3222','#9a5230','#c97a44'];
  function house(s,z0,z1,H,style,idx){
    const c=houses,q=createRng(900+idx*37);
    const Q=(xw,h,z)=>P(s*xw,h,z);
    const face=(xw,h0,h1,za,zb,col,g=c)=>poly(g,[...Q(xw,h0,za),...Q(xw,h0,zb),...Q(xw,h1,zb),...Q(xw,h1,za)],col);
    const beam=(xw,h,za,zb,col,w=1,g=c)=>line(g,...Q(xw,h,za),...Q(xw,h,zb),col,w);
    const post=(xw,h0,h1,z,col,w=1)=>line(c,...Q(xw,h0,z),...Q(xw,h1,z),col,w);
    const top=H-62,lw=z=>max(1,round(11/z));
    // 朝向画面的山墙，只在近楼屋顶之上露出。
    poly(c,[...Q(W,0,z0),...Q(W+460,0,z0),...Q(W+460,top,z0),...Q(W+150,H+26,z0),...Q(W-76,H-80,z0)],'#1a0f1e');
    line(c,...Q(W-76,H-80,z0),...Q(W+150,H+26,z0),'#3a3458',max(1,round(3/z0)));
    line(c,...Q(W+150,H+26,z0),...Q(W+460,top,z0),'#2a2442',max(1,round(2/z0)));
    for(let n=0;n<16;n++){const [x,y]=Q(W+q.R(20,440),q.R(20,top-20),z0);rect(c,x,y,q.I(2,6),1,'#2a1a2a')}
    // 墙体与一层铺面
    face(W,0,top,z0,z1,'#2a161f');
    face(W,6,138,z0+.03,z1-.03,'#3a1a17');
    face(W,6,78,z0+.03,z1-.03,'#5c2a1c');
    face(W,6,40,z0+.03,z1-.03,'#7a3a22');
    for(const h of [98,70])beam(W,h,z0+.04,z1-.04,'#2a1210',max(1,round(3/z0)));
    for(let n=0;n<(z1-z0)*40;n++){
      const zz=q.R(z0+.05,z1-.05),h=q.pick([100,72]),[x,y]=Q(W,h+q.R(2,12),zz);
      rect(c,x,y,max(1,round(5/zz)),max(1,round(6/zz)),q.pick(['#c98a3a','#a62c2b','#e6c27a','#6a8a5a','#8a5a9a']));
    }
    face(W,0,40,z0+.03,z1-.03,'#2c1410');beam(W,40,z0+.03,z1-.03,'#a8643a',max(1,round(3/z0)));
    face(W,138,152,z0,z1,'#4a1e18');beam(W,151,z0,z1,'#c97a44');
    for(let zz=z0+.06;zz<z1-.04;zz+=.07)dot(c,...Q(W,145,zz),'#e0a548',max(1,round(3/zz)));
    for(const zz of [z0,(z0+z1)/2,z1]){
      post(W,0,top,zz,wood[0],lw(zz));
      const [x0,y0]=Q(W,0,zz),[,y1]=Q(W,top,zz);
      rect(c,x0-s*round(lw(zz)/2+1),y1,1,y0-y1,'#7a3a26');
    }
    // 一层腰檐。视点高于腰檐，看得到瓦面。
    const e0=z0-.025,e1=z1+.025;
    poly(c,[...Q(W-58,150,e0),...Q(W-58,150,e1),...Q(W,180,e1),...Q(W,180,e0)],'#211e34');
    for(let zz=e0;zz<e1;zz+=max(.022,zz*zz*.011)){
      line(c,...Q(W-58,150,zz),...Q(W,180,zz),'#34304e');
    }
    beam(W-58,150,e0,e1,'#575080',max(1,round(3/z0)));beam(W-58,147,e0,e1,'#0d0a18');
    for(let zz=e0;zz<e1;zz+=max(.03,zz*zz*.014))dot(c,...Q(W-58,149,zz),'#6e6898',max(1,round(3/zz)));
    {
      const [tx,ty]=Q(W-62,150,e0),k=1.6/z0;
      path(c,[tx,ty,tx-s*4*k,ty-2*k,tx-s*7*k,ty-7*k],'#575080',max(1,round(2*k)));
      dot(c,tx-s*7*k,ty-8*k,'#8a84b8',max(1,round(2*k)));
    }
    // 二层：灰泥墙、木构、格窗、栏杆
    face(W,180,top,z0,z1,'#35212b');
    for(const h of [186,top-6])beam(W,h,z0,z1,'#4a2218',max(1,round(4/z0)));
    const wa=z0+.05,wb=z1-.05;
    face(W,200,top-18,wa,wb,'#6e3a22');face(W,200,top-18,wa,wb,'#ffb768',windows);
    for(let zz=wa;zz<=wb+.001;zz+=max(.035,zz*zz*.012)){
      line(c,...Q(W,200,zz),...Q(W,top-18,zz),'#2a1410');
      line(windows,...Q(W,200,zz),...Q(W,top-18,zz),'#2a1410');
    }
    for(let h=200;h<=top-18;h+=14){beam(W,h,wa,wb,'#2a1410');beam(W,h,wa,wb,'#2a1410',1,windows)}
    for(const zz of [wa,wb]){post(W,196,top-14,zz,'#4a2218',max(1,round(4/zz)))}
    if(style===1){
      face(W-18,180,206,z0,z1,'#2a1210');
      for(let zz=z0;zz<=z1;zz+=max(.03,zz*zz*.012))line(c,...Q(W-18,182,zz),...Q(W-18,204,zz),'#7a4426');
      beam(W-18,206,z0,z1,'#c27a42',max(1,round(3/z0)));beam(W-18,190,z0,z1,'#5a2a1c');
    }
    // 二层屋檐。视点低于屋檐，看到檐底椽子和上翘的檐角。
    const f0=z0-.06,f1=z1+.06;
    poly(c,[...Q(W,top,f0),...Q(W,top,f1),...Q(W-78,H-84,f1),...Q(W-78,H-84,f0)],'#140c1a');
    for(let zz=f0;zz<f1;zz+=max(.03,zz*zz*.012))line(c,...Q(W,top,zz),...Q(W-78,H-84,zz),'#2c1c26');
    poly(c,[...Q(W-78,H-84,f0),...Q(W-78,H-84,f1),...Q(W-78,H-74,f1),...Q(W-78,H-74,f0)],'#2a263e');
    poly(c,[...Q(W-78,H-74,f0),...Q(W-78,H-74,f1),...Q(W+150,H+26,f1),...Q(W+150,H+26,f0)],'#1b1830');
    for(let zz=f0;zz<f1;zz+=max(.026,zz*zz*.01))line(c,...Q(W-78,H-74,zz),...Q(W+150,H+26,zz),'#26223e');
    beam(W+150,H+26,f0,f1,'#4a4470',max(1,round(3/z0)));beam(W+150,H+28,f0,f1,'#6e6898');
    for(let zz=f0;zz<f1;zz+=max(.03,zz*zz*.013))dot(c,...Q(W-78,H-80,zz),'#5e5888',max(1,round(3/zz)));
    for(const zz of [f0,f1]){
      const [tx,ty]=Q(W-82,H-80,zz),k=1.5/zz;
      path(c,[tx,ty,tx-s*5*k,ty-3*k,tx-s*9*k,ty-10*k,tx-s*8*k,ty-15*k],'#4a4470',max(1,round(2.4*k)));
      dot(c,tx-s*8*k,ty-16*k,'#8a84b8',max(1,round(2*k)));
      const [rx,ry]=Q(W+150,H+26,zz);
      path(c,[rx,ry,rx-s*2*k,ry-6*k,rx+s*2*k,ry-10*k],'#4a4470',max(1,round(2*k)));
    }
    // 店招
    if(idx%3!==1){
      const zb=z0+.06,[ax,ay]=Q(W-24,128,zb),[bx,by]=Q(W-58,56,zb);
      const x0=min(ax,bx),w=abs(bx-ax);
      rect(c,x0,ay,w,by-ay,'#8c2226');rect(c,x0,ay,w,1,'#e6a83c');rect(c,x0,by-1,w,1,'#e6a83c');
      for(let n=0;n<3;n++)rect(c,x0+w*.3,ay+(by-ay)*(.2+n*.25),max(1,w*.4),max(1,(by-ay)*.12),'#f1d08a');
      line(c,x0+w/2,ay,...Q(W-41,150,zb),'#2a1410');
      banners.push([x0,ay,w,by-ay]);
    }
    // 檐下宫灯
    const zm=(z0+z1)/2,[lx,ly]=Q(300,118,zm),[,hy]=Q(300,150,zm);
    lamps.push({x:lx,y:ly,s:1/zm,kind:0,stage:s<0?1:0,u:0,side:s,z:zm,hook:hy,ears:s<0});
    // 屋檐灯串
    for(let zz=f0+.05;zz<f1-.04;zz+=max(.07,zz*.042)){
      const [x,y]=Q(W-78,H-96,zz);
      strings.push({x,y,s:.42/zz,stage:s<0?1:0,side:s,z:zz,hook:Q(W-78,H-84,zz)[1]});
    }
  }
  [...HOUSES].map((h,i)=>[...h,i]).sort((a,b)=>b[1]-a[1]).forEach(([s,z0,z1,H,style,i])=>house(s,z0,z1,H,style,i));
  // 檐下灯按火星经过的路径点编号。
  for(const l of lamps)if(l.kind===0){
    let best=0;
    LANTERN_PATH.forEach(([x,y],i)=>{if(hypot(x-l.x,y-l.y)<hypot(LANTERN_PATH[best][0]-l.x,LANTERN_PATH[best][1]-l.y))best=i});
    l.u=best/LANTERN_PATH_N;
  }

  // 行人：整条街的赏灯人。提灯的孩子、并肩的两人、挑担的货郎、二层凭栏的看客。
  function figure(x,y,h,dir,robe,lamp,o={}){
    const k=h/40;
    oval(people,x,y,round(9*k),max(1,round(2*k)),'#0a0812a0');
    const sh=y-h*.78,hem=y-h*.1;
    poly(people,[x-6*k,hem,x+6*k,hem,x+4*k,sh,x-4*k,sh],robe);
    poly(people,[x-6*k,hem,x-4*k,sh,x-2*k,sh,x-4*k,hem],'#120a16');
    line(people,x+dir*4*k,sh+2*k,x+dir*4.5*k,sh+12*k,'#7a3a2a',max(1,round(k)));
    rect(people,x-3*k,hem,2*k,h*.1,'#0c0810');rect(people,x+1*k,hem,2*k,h*.1,'#0c0810');
    oval(people,x,y-h*.88,max(1,round(3.6*k)),max(1,round(4*k)),'#1a1018');
    rect(people,x-3.6*k,y-h*.98,7.2*k,max(1,2*k),'#0c0810');
    line(people,x+dir*3*k,sh+1,x+dir*3*k,hem-2,'#c86a3a');
    if(o.pole){
      // 挑担：一根扁担横在肩上，两头各挂一只筐。
      const py=sh+k,hw=13*k;
      line(people,x-hw,py,x+hw,py,'#8a5a30',max(1,round(k)));
      for(const s of [-1,1]){
        const bx=x+s*hw;
        line(people,bx,py,bx,py+9*k,'#3a2a2a');
        rect(people,bx-4*k,py+9*k,8*k,max(1,round(4*k)),'#7a4a22');
        rect(people,bx-4*k,py+9*k,8*k,1,'#c88a30');
        if(o.pole==='lamp'){
          oval(people,bx,py+7*k,max(1,round(3*k)),max(1,round(3*k)),'#f26a3a');
          pixelGlow(people,bx,py+7*k,round(9*k),round(8*k),'#ffb45a70',4,1.6);
        }
      }
    }
    if(lamp){
      const lx=x+dir*7*k,ly=sh+16*k;
      line(people,x+dir*4.5*k,sh+12*k,lx,ly-4*k,'#3a2a2a');
      pixelGlow(people,lx,ly,round(10*k),round(9*k),'#ffb45a70',4,1.6);
      if(lamp==='rabbit'){oval(people,lx,ly,round(4*k),round(3*k),'#fff0dc');dot(people,lx+dir*3*k,ly-1,'#e23a2a');line(people,lx-dir*k,ly-3*k,lx-dir*2*k,ly-6*k,'#fff0dc')}
      else if(lamp==='lotus'){oval(people,lx,ly,round(4*k),round(3*k),'#ffc8c8');oval(people,lx,ly,round(2*k),round(2*k),'#e07080')}
      else{oval(people,lx,ly,round(3*k),round(4*k),'#f26a3a');rect(people,lx-2*k,ly-4*k,4*k,1,'#e6a83c')}
    }
  }
  // 二层凭栏的看客：只露出栏杆以上的半身。
  function balcony(s,z,robe){
    const [x,y]=P(s*336,206,z),k=1/z;
    rect(people,x-round(4.5*k),y-round(20*k),max(2,round(9*k)),round(20*k),robe);
    oval(people,x,y-round(24*k),max(1,round(3.4*k)),max(1,round(3.8*k)),'#1a1018');
    rect(people,x-round(3.4*k),y-round(28*k),max(2,round(6.8*k)),max(1,round(2*k)),'#0c0810');
  }
  {
    const ROBES=['#7a2a2a','#2a4a6a','#4a2a4a','#5a3a22','#3a5a4a','#8a5a2a','#6a2a3a','#3a2e48','#9a4a2a','#2a5a5a'];
    // [横向位置, 纵深, 朝向, 袍色序号, 手里的灯, 挑担]
    const crowd=[
      [-250,5.0,1,0,'round'],[210,4.9,-1,1,0],[-60,4.8,1,2,0],[90,4.7,-1,3,'lotus'],
      [-170,4.4,1,4,'round'],[-140,4.35,1,5,0],[160,4.3,-1,6,0],[260,4.2,-1,7,'rabbit'],
      [-40,3.9,1,8,0],[10,3.85,-1,9,'round'],[-230,3.7,1,0,'lotus'],[120,3.6,-1,2,0],[152,3.55,-1,3,0],
      [-110,3.3,1,5,'rabbit'],[-80,3.25,1,6,0],[200,3.1,-1,4,0],[-190,3.0,1,7,'round'],
      [60,2.7,-1,8,0],[96,2.65,-1,9,'lotus'],[-150,2.5,1,1,'rabbit'],[-30,2.35,1,0,0],[130,2.2,-1,2,'round'],
      [-200,2.1,1,3,0],
      [-90,1.75,1,4,'rabbit'],[-58,1.7,1,5,0],[40,1.6,-1,6,'round'],[76,1.55,-1,7,0],
      [-20,1.42,1,8,'lotus'],[150,1.38,-1,9,0]
    ];
    crowd.sort((a,b)=>b[1]-a[1]);
    for(const [xw,z,dir,rc,lamp] of crowd){
      const [x,y]=P(xw,0,z);
      figure(x,y,78/z,dir,ROBES[rc],lamp);
    }
    // 挑担的货郎，一前一后从街心走过。
    {const [x,y]=P(-120,0,2.9);figure(x,y,78/2.9,1,'#5a3a22',0,{pole:'lamp'})}
    {const [x,y]=P(180,0,2.25);figure(x,y,78/2.25,-1,'#3a5a4a',0,{pole:'basket'})}
    // 跑在街口的孩子。
    {const [x,y]=P(-170,0,1.5);figure(x,y,54/1.5,1,'#9a4a2a','rabbit')}
    // 二层凭栏。
    balcony(-1,2.1,'#7a2a2a');balcony(-1,3.8,'#2a4a6a');balcony(1,1.6,'#8a5a2a');balcony(1,3.05,'#6a2a3a');balcony(1,4.8,'#3a5a4a');
  }

  // 横跨街道的灯串：五道，由近及远排开，把视线一路引向街尾。暗的画在 spans，亮的画在 spanLit。
  const spans=card(),spanLit=card();
  for(const [z,n] of [[1.62,5],[2.2,6],[2.95,7],[3.8,8],[4.7,9]]){
    const k=1/z,y0=P(0,300,z)[1],sag=30/z,xl=P(-350,300,z)[0],xr=P(350,300,z)[0];
    let px=xl,py=y0;
    for(let i=1;i<=48;i++){
      const f=i/48,x=xl+(xr-xl)*f,y=y0+sag*4*f*(1-f);
      line(spans,px,py,x,y,'#2a1a22');
      px=x;py=y;
    }
    for(let i=1;i<n;i++){
      const f=i/n,x=xl+(xr-xl)*f,y=y0+sag*4*f*(1-f);
      const col=pick(['#c4302a','#e6a83c','#f2552f','#e6a83c','#d9402e']);
      for(const c of [spans,spanLit]){
        rect(c,x-1,y,1,round(5*k),'#2a1a22');
        oval(c,x,y+round(8*k),max(1,round(4*k)),max(1,round(5*k)),c===spanLit?col:'#5a161c');
      }
      oval(spanLit,x,y+round(8*k),max(1,round(2*k)),max(1,round(3*k)),'#ffe08a');
      pixelGlow(spanLit,x,y+round(8*k),round(17*k),round(15*k),'#ff9a4a88',4,1.5);
    }
  }

  // 街口前景：左为谷物摊，右为灯杆与灯摊。前景可伸出卷面。
  {
    // 灯杆：挑杆抬到 132，街口宫灯单独悬在灯摊上方，不再和摊子挤在一起。
    oval(front,828,431,11,3,'#0a0812');rect(front,820,420,16,10,'#3a3448');rect(front,820,420,16,2,'#6a6488');
    rect(front,825,128,6,294,'#24100f');rect(front,825,128,2,294,'#7a3a26');rect(front,830,128,1,294,'#120808');
    rect(front,752,132,78,4,'#24100f');rect(front,752,132,78,1,'#9a5230');
    path(front,[808,136,800,146,790,138],'#24100f',2);path(front,[792,136,786,144,778,137],'#24100f',2);
    diamond(front,828,124,4,'#e0a548');dot(front,828,124,'#fff0b0');
    // 灯摊
    for(const x of [688,792]){rect(front,x-2,268,5,164,'#2a1410');rect(front,x-2,268,1,164,'#8a4a2a')}
    poly(front,[676,256,804,256,798,270,682,270],'#701a22');
    for(let x=682;x<800;x+=12)poly(front,[x,257,x+6,257,x+6,269,x,269],'#e6a83c');
    rect(front,676,255,128,2,'#ffd27a');
    for(let x=682;x<800;x+=6)rect(front,x,270,3,3,x%12?'#701a22':'#e6a83c');
    rect(front,684,272,112,4,'#3a1c16');
    rect(front,680,374,124,7,'#4a2418');rect(front,680,374,124,1,'#b8763e');
    for(const x of [686,798])rect(front,x,381,4,50,'#2a1410');
    for(const [x,col] of [[700,'#c4302a'],[722,'#e6a83c'],[784,'#c4302a']]){
      oval(front,x,366,7,8,'#3a0d14');oval(front,x,366,6,7,col);rect(front,x-4,357,8,2,'#d79a3e');
      pixelGlow(stallGlow,x,366,15,13,'#ff9a4a66',4,1.6);
    }
    // 兔儿灯
    oval(front,754,365,10,7,'#efe4d0');oval(front,760,360,5,4,'#efe4d0');
    line(front,758,356,756,348,'#efe4d0',2);line(front,762,356,763,349,'#efe4d0',2);
    dot(front,762,360,'#e23a2a');for(const x of [748,760])rect(front,x,372,4,3,'#2a1410');
    // 荷花灯与鱼灯挂在横梁上
    line(front,706,276,706,288,'#cfa56a');
    for(let i=0;i<6;i++){const a=PI+i*PI/5;poly(front,[706,298,706+cos(a)*10,298+sin(a)*8,706+cos(a+.3)*7,298+sin(a+.3)*5],i%2?'#f0a0a8':'#ffc8c8')}
    oval(front,706,299,8,3,'#e07080');pixelGlow(stallGlow,706,294,16,14,'#ffb4a070',4,1.5);
    line(front,772,276,772,290,'#cfa56a');
    oval(front,772,298,10,5,'#ff8a3a');poly(front,[780,298,788,292,788,304],'#ffb24a');dot(front,766,297,'#2a1410');
    for(let i=0;i<3;i++)dot(front,770+i*3,300,'#ffe08a');
    pixelGlow(stallGlow,772,298,18,13,'#ff9a4a70',4,1.5);
    // 谷物摊
    rect(front,92,398,142,8,'#4a2418');rect(front,92,398,142,1,'#b8763e');
    for(const x of [98,226])rect(front,x,406,5,26,'#2a1410');
    for(const [x,y,w] of [[128,392,26],[192,394,23]]){
      oval(front,x,y+3,w,8,'#3a1c10');oval(front,x,y,w,7,'#7a4a22');
      for(let j=-w+3;j<w-2;j+=3)line(front,x+j,y-2,x+j*.9,y+5,'#5a3418');
      oval(front,x,y-4,w-4,6,'#c88a30');oval(front,x-2,y-6,w-9,4,'#e6a83c');
      for(let n=0;n<26;n++)dot(front,x+R(-w+6,w-6),y-4+R(-4,3),pick(['#ffd27a','#f0bd4f','#b7822e']));
    }
    oval(front,232,388,12,15,'#5a4a3a');oval(front,230,384,10,12,'#7a6a52');rect(front,224,372,12,3,'#3a2a20');
    for(let n=0;n<11;n++){
      const x=104+n*2.2,ht=I(34,48);
      line(front,x,398,x+(n-5)*.8,398-ht,'#b7822e');
      lanternEar(front,x+(n-5)*.8,398-ht,10,(n-5)*.6,0,.8);
    }
    rect(front,100,372,26,3,'#c4302a');
    rect(front,140,300,3,98,'#2a1410');rect(front,140,300,62,3,'#2a1410');rect(front,200,300,3,92,'#2a1410');
    for(let n=0;n<7;n++)lanternEar(front,148+n*8,303,I(16,24),R(-1,1),0,1);
    rect(front,140,300,62,1,'#9a5a30');
    pixelGlow(stallGlow,170,330,58,40,'#ffb45a3a',4,1.6);
  }

  // 掌灯后罩在街面上的暖光：街心最亮，向两侧和远处退开。叠在街面与木楼之上。
  const warm=card();
  {
    const g=warm.createLinearGradient(0,176,0,446);
    g.addColorStop(0,'#4a2412');g.addColorStop(.4,'#7a3c18');g.addColorStop(1,'#3a1c0c');
    rect(warm,0,176,960,270,g);
    glow(warm,480,300,320,120,'#ff9a4a78');
    glow(warm,480,236,230,74,'#ffb45a66');
  }

  // 画外光照的蒙版：前景、行人遮住水洼。
  return {sky,far,ground,puddleMask,houses,windows,people,front,paifang,spans,spanLit,stallGlow,warm,lamps,strings,banners};
}
