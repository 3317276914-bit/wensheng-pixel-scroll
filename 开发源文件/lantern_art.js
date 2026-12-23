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
  {m:0,x:760,y:196,d:.43,dx:-112,dy:-50,title:'街口宫灯',sub:'方框宫灯'},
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
    // 小灯笼轮着换色：朱、金、绯、青、紫，挂满檐下才像灯会。
    let b0='#f2552f',b1='#ff8a45',hi='#ffd47e',rim='#3b0d14',rib='#c2372a';
    if(s<.62){
      const set=[['#c4302a','#f0603a','#ffc870','#4a0c12','#8a1f24'],
                 ['#d8902a','#f8b84a','#fff0b0','#4a2a0c','#9a6414'],
                 ['#c8426a','#f06a8a','#ffc8d0','#420c1c','#8a2844'],
                 ['#2e8a74','#54b294','#c8f0d8','#0c2a24','#1e5a4c'],
                 ['#7a52a8','#a87ad0','#e8d0ff','#22103a','#4a2c70']][((x*7+y*3)%5+5)%5];
      [b0,b1,hi,rim,rib]=set;
    }
    oval(c,x,y,rx+1,ry,rim);
    oval(c,x,y,rx,ry-1,b0);
    oval(c,x-k(1),y-k(1),max(1,rx-k(3)),max(1,ry-k(3)),b1);
    if(on){
      oval(c,x-k(2),y-k(2),max(1,k(5)),max(1,k(7)),hi);
      oval(c,x-k(3),y-k(3),max(1,k(2)),max(1,k(3)),'#fff6d8');
    }else{
      oval(c,x-k(2),y-k(2),max(1,rx-k(6)),max(1,ry-k(6)),b1);
    }
    for(const dx of [-.55,0,.55])line(c,x+round(rx*dx),y-ry+2,x+round(rx*dx*1.08),y+ry-2,rib);
    rect(c,x-k(6),y-ry-k(2),k(12),k(3),'#d79a3e');rect(c,x-k(6),y+ry-1,k(12),k(3),'#b8752c');
    if(s>.5)rect(c,x-k(5),y-ry-k(2),k(8),1,'#ffe39a');
    if(s>.35)dot(c,x,y-ry-k(1),'#ffe9b0');
    for(let i=-1;i<=1;i++)line(c,x+i*k(2),y+ry+k(2),x+i*k(3)+round(sway),y+ry+k(9),i?'#e6a83c':'#ffd27a');
    return;
  }
  const bw=k(10),bh=k(12),cut=k(4);
  // 华盖
  poly(c,[x-k(14),y-bh-k(1),x+k(14),y-bh-k(1),x+k(9),y-bh-k(9),x-k(9),y-bh-k(9)],'#1e1324');
  rect(c,x-k(14),y-bh-k(2),k(28),max(1,k(2)),'#d89b3f');
  rect(c,x-k(14),y-bh-k(2),k(28),1,'#ffe39a');
  if(s>.45){
    rect(c,x-k(8),y-bh-k(9),k(16),1,'#5e4a6c');
    for(const i of [-1,1]){
      dot(c,x+i*k(14),y-bh,'#ffcf6a',k(2));
      path(c,[x+i*k(14),y-bh-k(1),x+i*k(18),y-bh-k(4),x+i*k(21),y-bh-k(2)],'#4a3a60',max(1,round(k(2))));
      dot(c,x+i*k(21),y-bh-k(2),'#ffcf6a');
    }
    rect(c,x-k(2),y-bh-k(11),k(4),k(3),'#d89b3f');dot(c,x,y-bh-k(12),'#ffe39a');
  }
  // 八角灯身
  const body=on?'#ff6d35':'#7d2027',core=on?'#ffc86e':'#a1332f';
  poly(c,[x-bw,y-bh+cut,x-bw+cut,y-bh,x+bw-cut,y-bh,x+bw,y-bh+cut,x+bw,y+bh-cut,x+bw-cut,y+bh,x-bw+cut,y+bh,x-bw,y+bh-cut],'#3a0d13');
  poly(c,[x-bw+1,y-bh+cut,x-bw+cut,y-bh+1,x+bw-cut,y-bh+1,x+bw-1,y-bh+cut,x+bw-1,y+bh-cut,x+bw-cut,y+bh-1,x-bw+cut,y+bh-1,x-bw+1,y+bh-cut],body);
  rect(c,x-k(5),y-k(7),k(10),k(14),core);
  if(on)rect(c,x-k(3),y-k(5),k(5),k(9),'#fff2b8');
  if(s>.4){line(c,x-k(5),y-bh+1,x-k(5),y+bh-1,on?'#d24c2a':'#5c171d');line(c,x+k(5),y-bh+1,x+k(5),y+bh-1,on?'#d24c2a':'#5c171d')}
  if(s>1.2){
    // 大宫灯：描金上下沿与小画屏
    rect(c,x-k(6),y-bh+cut,k(12),1,'#ffcf6a');rect(c,x-k(6),y+bh-cut-1,k(12),1,'#ffcf6a');
    for(const i of [-1,1]){
      rect(c,x+i*k(7)-k(2),y-k(3),k(4),k(5),on?'#ffe0a0':'#b04a34');
      dot(c,x+i*k(7),y-k(1),on?'#c23a2c':'#6a1a1c');
      dot(c,x+i*k(7),y-k(7),'#ffd27a');
    }
  }
  // 短座
  rect(c,x-k(7),y+bh,k(14),k(3),'#d89b3f');rect(c,x-k(7),y+bh,k(14),1,'#ffe39a');
  rect(c,x-k(4),y+bh+k(3),k(8),k(2),'#7a4a2a');
  if(s>.7)for(let i=-2;i<=2;i++)line(c,x+i*k(3),y+bh+k(5),x+i*k(3)+round(sway),y+bh+k(11),i?'#e6a83c':'#ffd27a');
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
  const mount=sheet(600,408),silk=sheet(800,460);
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
  const F=LP,R0=F.robes;

  // ── 天幕：黄昏掌灯时分 ───────────────────────────────────
  sky.save();sky.translate(240,160);
  rect(sky,-240,-160,1440,860,ramp(sky,-96,374,F.sky.slice(0,8)));
  glow(sky,480,176,600,120,'#ff9a5a4a');
  glow(sky,480,174,330,72,'#ffbe6e66');
  glow(sky,480,170,150,34,'#ffe1a084');
  // 高处亮星
  for(let i=0;i<300;i++){
    const x=R(-200,1160),y=R(-150,108),b=rand();
    if(b<.62)continue;
    dot(sky,x,y,b>.93?'#fff1cf':b>.8?'#cdd4ffa0':'#9aa6e866',b>.965?2:1);
  }
  // 晚霞云带：上暗下亮，被街尾余晖染红
  function cloudBand(cx,cy,w,th,seed,warm){
    const q=createRng(seed),n=max(4,round(w/16));
    for(let i=0;i<n;i++){
      const f=(i+.5)/n,x=cx-w/2+f*w+q.R(-5,5);
      oval(sky,x,cy+q.R(-th*.15,th*.25),q.R(w/n*.9,w/n*1.7),th*q.R(.55,1),q.pick(F.cloudDark));
    }
    for(let i=0;i<n;i++){
      const f=(i+.5)/n,x=cx-w/2+f*w+q.R(-5,5);
      oval(sky,x,cy-th*.22+q.R(-2,2),q.R(w/n*.75,w/n*1.45),th*q.R(.35,.75),q.pick(F.cloudMid));
    }
    for(let i=0;i<n;i++){
      const f=(i+.5)/n,x=cx-w/2+f*w+q.R(-4,4);
      oval(sky,x,cy+th*.5+q.R(-1,2),q.R(w/n*.55,w/n*1.15),max(1,th*.26),q.pick(F.cloudWarm));
    }
    if(warm)for(let i=0;i<n;i+=1){
      const f=(i+.5)/n,x=cx-w/2+f*w;
      rect(sky,x-6+q.I(-2,2),cy+th*.66+q.I(-1,1),q.I(6,16),1,q.pick(F.cloudLit));
    }
  }
  // 天顶的薄云丝
  for(let j=0;j<7;j++){
    const y=24+j*11,x=R(120,740),w=R(120,300);
    for(let i=0;i<w;i+=1){ if((i+j)&1)dot(sky,x+i,y+sin(i*.05+j)*2.5,j%2?'#241f5244':'#352a6240'); }
  }
  cloudBand(190,84,240,20,301,true);
  cloudBand(735,78,230,18,302,true);
  cloudBand(470,126,430,26,303,true);
  cloudBand(330,104,190,14,304,false);
  cloudBand(640,148,300,18,305,true);
  cloudBand(130,136,170,12,306,false);
  cloudBand(830,128,180,14,307,false);
  cloudBand(480,158,520,13,308,true);
  // 月：右上弯月，右半边被天光吃掉
  pixelGlow(sky,632,54,64,64,'#ffe0a434',4,1.7);
  oval(sky,632,54,15,15,'#f4d9a2');
  oval(sky,630,52,13,13,'#fff3cf');
  {
    const bgc=sky.getImageData(668+240,34+160,1,1).data;
    oval(sky,641,49,13,14,`rgb(${bgc[0]},${bgc[1]},${bgc[2]})`);
  }
  // 地平线附近被染红的碎霞
  for(let j=0;j<6;j++){
    const y=150+j*5,x=R(180,700),w=R(60,180);
    for(let i=0;i<w;i+=2)dot(sky,x+i,y+sin(i*.07+j)*1.5,j%2?'#f09a6a66':'#c8584a55');
  }
  sky.restore();
  sky.save();
  rect(sky,0,0,1440,120,ramp(sky,0,120,['#05071a','#05071a00']));
  rect(sky,0,338,1440,522,ramp(sky,338,150,['#3a2450','#140f26','#090614']));
  for(const side of [1,-1]){
    const left=side===1?0:1440,fade=sky.createLinearGradient(left,0,left+side*250,0);
    fade.addColorStop(0,'#120c1c');fade.addColorStop(1,'#120c1c00');
    rect(sky,side===1?0:1190,0,250,860,fade);
  }
  sky.restore();

  // ── 街尾：远楼、双塔 ──────────────────────────────────────
  {
    const q=createRng(5150);
    glow(far,480,180,200,46,'#ff9a5a4c');
    glow(far,480,172,100,28,'#ffd27a60');
    for(const s of [-1,1]){
      for(let z=16;z>5.2;z-=q.R(.8,1.3)){
        const z1=max(5.2,z-q.R(.65,1.1)),H=q.R(256,332)*q.R(.8,1);
        const a=P(s*380,0,z),b=P(s*380,0,z1),cc=P(s*380,H,z1),dd=P(s*380,H,z);
        poly(far,[...a,...b,...cc,...dd],q.pick(['#1d142e','#221831','#261a30']));
        // 瓦顶：挑檐与屋脊
        const e=P(s*316,H-26,z),f=P(s*316,H-26,z1),g=P(s*430,H+6,z1),h2=P(s*430,H+6,z);
        poly(far,[...dd,...cc,...f,...e],'#191026');
        poly(far,[...e,...f,...g,...h2],'#302a52');
        line(far,...e,...f,'#5a5488');
        line(far,...h2,...g,'#221c40');
        // 檐灯与窗火
        for(let n=0;n<3;n++){
          const zz=z1+(z-z1)*q.R(.15,.85),[wx,wy]=P(s*380,q.R(70,210),zz);
          if(wy>172&&wy<214)dot(far,Math.round(wx),Math.round(wy),q.pick(['#ffb45a','#ff9a4a','#ffd27a','#ff7a3a']),q.I(1,2));
        }
        for(let n=0;n<4;n++){
          const zz=z1+(z-z1)*q.R(.1,.9),[wx,wy]=P(s*316,H-28,zz);
          if(wy>168&&wy<218)dot(far,Math.round(wx),Math.round(wy),q.pick(['#ffb45a','#ffd27a']));
        }
      }
    }
    // 主塔（街尾偏右）
    const tx=548;
    for(let i=0;i<8;i++){
      const y=172-i*9,w=13-i*1.15;
      rect(far,tx-w*.6,y-6,w*1.2,7,'#1a1230');
      poly(far,[tx-w-4,y-5,tx-w,y-8,tx+w,y-8,tx+w+4,y-5],'#2c2448');
      line(far,tx-w-4,y-5,tx+w+4,y-5,'#4a4272');
      if(i%2===0){dot(far,Math.round(tx-w-3),y-3,'#ffb45a');dot(far,Math.round(tx+w+3),y-3,'#ffd27a')}
    }
    line(far,tx,100,tx,92,'#4a4272');dot(far,tx,91,'#ffe0a0');
    // 侧塔（街尾偏左）
    for(let i=0;i<5;i++){
      const y=176-i*7,w=7-i*.9;
      rect(far,412-w*.6,y-5,w*1.2,6,'#1a1230');
      poly(far,[412-w-3,y-4,412-w,y-6,412+w,y-6,412+w+3,y-4],'#282042');
      line(far,412-w-3,y-4,412+w+3,y-4,'#463e6c');
      if(i%2===0)dot(far,412+w+3,y-2,'#ffb45a');
    }
    glow(far,480,184,210,44,'#ff9a5a44');
    glow(far,480,192,110,22,'#ffb45a33');
  }

  // ── 牌坊：四柱三间，朱漆描金，立在街尾正中 ────────────────
  {
    const z=5.2,pp=(xw,h)=>P(xw,h,z);
    const bar=(x0,x1,h0,h1,col)=>{const [a,b]=pp(x0,h1),[c2,d2]=pp(x1,h0);rect(paifang,min(a,c2),min(b,d2),abs(c2-a)+1,abs(d2-b)+1,col)};
    const roof=(x0,x1,h,rise)=>{
      const [a,b]=pp(x0,h),[c2]=pp(x1,h),[,top]=pp(0,h+rise);
      const ax=min(a,c2),bx=max(a,c2);
      // 檐下阴影
      poly(paifang,[ax-4,b-1,bx+4,b-1,bx+2,b+2,ax-2,b+2],'#17122c');
      // 瓦面
      poly(paifang,[ax-6,b-2,ax+2,top+3,bx-2,top+3,bx+6,b-2],'#2a2648');
      for(let i=1;i<7;i++){
        const t=i/7,lx=ax-6+(ax+2-(ax-6))*t,ly=b-2+(top+3-(b-2))*t,rx=bx+6+(bx-2-(bx+6))*t;
        line(paifang,lx,ly,rx,ly,i%2?'#221e40':'#35305a');
      }
      line(paifang,ax-6,b-2,ax+2,top+3,'#5c5688');
      line(paifang,bx+6,b-2,bx-2,top+3,'#5c5688');
      line(paifang,ax+2,top+2,bx-2,top+2,'#6a6498');
      rect(paifang,ax+2,top+1,max(1,round((bx-ax)*.5)),1,'#8a84b8');
      dot(paifang,ax+2,top+1,'#ffd27a');dot(paifang,bx-2,top+1,'#ffd27a');
      // 飞檐翘角
      path(paifang,[ax-6,b-2,ax-10,b-4,ax-12,b-8,ax-11,b-11],'#4a4470',2);
      path(paifang,[bx+6,b-2,bx+10,b-4,bx+12,b-8,bx+11,b-11],'#4a4470',2);
      dot(paifang,ax-11,b-11,'#ffd27a');dot(paifang,bx+11,b-11,'#ffd27a');
      // 檐口金线
      line(paifang,ax-5,b-1,bx+5,b-1,'#e6b24a');
    };
    // 柱
    for(const xw of [-300,-110,110,300]){
      const tall=(xw===-300||xw===300)?196:244;
      const [x0,y0]=pp(xw-15,0),[x1,y1]=pp(xw+15,tall);
      // 抱鼓石
      const [sx0]=pp(xw-36,0),[sx1]=pp(xw+36,0);
      rect(paifang,sx0,y0-3,sx1-sx0+1,4,'#585076');
      rect(paifang,sx0+1,y0-5,sx1-sx0-1,3,'#8a82aa');
      rect(paifang,sx0+2,y0-6,sx1-sx0-3,1,'#b8b0d8');
      // 柱身
      rect(paifang,x0,y1,x1-x0,y0-y1,'#6a1418');
      rect(paifang,x0+1,y1+1,max(1,x1-x0-2),y0-y1-1,'#b8342a');
      rect(paifang,x0+2,y1+2,max(1,x1-x0-4),y0-y1-2,'#d8452e');
      rect(paifang,x0,y1,1,y0-y1,'#ff8a5a');
      rect(paifang,x0-1,y1-1,x1-x0+2,2,'#e6b24a');
    }
    // 额枋
    bar(-312,312,166,182,'#a82a24');bar(-312,312,180,183,'#f6b85a');bar(-312,312,165,167,'#5a1014');
    bar(-118,118,214,238,'#c23a2c');bar(-118,118,234,238,'#f6b85a');bar(-118,118,213,215,'#6a1418');
    // 斗拱
    for(let xw=-308;xw<=308;xw+=16){const [x,y]=pp(xw,186);rect(paifang,x-1,y,3,3,xw%32?'#d8452e':'#f6b85a')}
    for(let xw=-112;xw<=112;xw+=16){const [x,y]=pp(xw,242);rect(paifang,x-1,y,3,3,xw%32?'#d8452e':'#f6b85a')}
    roof(-332,-92,190,32);
    roof(92,332,190,32);
    roof(-142,142,240,40);
    // 匾额：描金框，中间四枚金纹（字在字灯上）
    {
      const [x0,y0]=pp(-44,232),[x1,y1]=pp(44,204);
      rect(paifang,x0,y0,x1-x0+1,y1-y0+1,'#f6b85a');
      rect(paifang,x0+1,y0+1,x1-x0-1,y1-y0-1,'#1a1428');
      rect(paifang,x0+1,y0+1,x1-x0-1,1,'#6a2a1c');
      for(let i=0;i<4;i++){const cx=x0+3+i*4;rect(paifang,cx,y0+3,2,2,'#ffd27a');dot(paifang,cx,y0+5,'#e6a83c')}
    }
    // 牌坊檐下三盏圆灯（挂在额枋下）
    for(const x of [446,480,514])lamps.push({x,y:198,s:.42,kind:1,stage:0,u:6/LANTERN_PATH_N,side:0,z:5.2});
  }

  // ── 湿石板街面：逐像素写入 ────────────────────────────────
  {
    const img=ground.createImageData(960,540),d=img.data;
    const stone=F.stone.map(lpHex),warmTint=[226,136,78];
    const hash=(a,b)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)};
    for(let y=176;y<452;y++){
      const zd=max(1,253/max(1,y-176));
      const row=floor((zd-1)/.082),r0=1+.082*row,r1=r0+.082;
      const ya=176+253/r0,yb=176+253/r1,tall=ya-yb;
      for(let x=18;x<942;x++){
        const xw=(x-480)*zd;
        const slabW=74+hash(row,3)*26;
        const u=xw/slabW+(row&1)*.5+hash(row,11)*.3,col=floor(u),fu=u-col;
        let v=1.4+hash(row,col)*2.0+hash(col,row)*.8;
        const edge=(tall>2.2&&(ya-y<1.05))||(min(fu,1-fu)*slabW/zd<.72&&tall>1.6);
        if(edge)v-=1.7;
        else if(tall>3&&ya-y<2.2)v+=.8;
        // 街心的湿痕：越靠中间、越近远处越亮
        const wet=clamp(1-abs(x-480)/300)*clamp((y-176)/150)*.9;
        v+=wet*1.1;
        if(hash(x*1.7,y*2.3)>.985)v-=.8;
        v+=(BAYER4[((y&3)<<2)+(x&3)]/16-.5)*.85;
        const c=stone[clamp(floor(v),0,7)];
        // 暮色和远处的灯暖
        const t=clamp((1-abs(x-480)/300)*clamp((y-176)/90))*.3;
        const i=(y*960+x)*4;
        d[i]=round(c[0]+(warmTint[0]-c[0])*t);
        d[i+1]=round(c[1]+(warmTint[1]-c[1])*t);
        d[i+2]=round(c[2]+(warmTint[2]-c[2])*t);
        d[i+3]=255;
      }
    }
    ground.putImageData(img,0,0);
    // 雨后水洼：世界坐标的椭圆按纵深压扁，边缘起伏。
    const pools=[[-130,1.22,120,.07],[160,1.6,96,.09],[-40,2.3,82,.13],[230,1.08,74,.05],[70,3.2,70,.2],[-250,1.85,56,.09],[-210,1.12,52,.04]];
    pools.forEach(([xw,z,rw,rz],n)=>{
      const pts=[];
      for(let i=0;i<28;i++){
        const a=i/28*tau,w=1+.16*sin(3*a+n*1.7)+.08*sin(5*a+n);
        pts.push(...P(xw+rw*cos(a)*w,0,z+rz*sin(a)*(1+.12*cos(2*a+n))));
      }
      poly(puddleMask,pts,'#fff');
      poly(ground,pts,'#0e0a22');
      const [cx,cy]=P(xw,0,z);
      ground.save();ground.beginPath();
      for(let i=0;i<pts.length;i+=2)ground[i?'lineTo':'moveTo'](pts[i],pts[i+1]);
      ground.closePath();ground.clip();
      const ry=rz*253/(z*z);
      rect(ground,cx-rw,cy-ry-2,rw*2/z+rw,ry*2+4,ramp(ground,cy-ry,ry*2,['#3a2e68','#221a48','#0f0c22']));
      for(let k=0;k<rw/2;k++)rect(ground,cx+R(-rw,rw)/z,cy+R(-ry,ry),I(2,8),1,pick(['#3a2e6044','#5a4a8a33','#ffd28a22','#ff9a4a18']));
      ground.restore();
      for(let i=0;i<pts.length;i+=2){
        const up=pts[i+1]<cy;
        dot(ground,pts[i],pts[i+1],up?'#4a4470':'#090714');
      }
    });
  }

  // ── 木楼：左右各五座 ──────────────────────────────────────
  const HOUSES=[[-1,1.30,1.80,432,0],[-1,1.80,2.46,378,1],[-1,2.46,3.30,406,0],[-1,3.30,4.30,352,1],[-1,4.30,5.20,326,0],
    [1,1.30,1.92,402,1],[1,1.92,2.60,434,0],[1,2.60,3.50,364,1],[1,3.50,4.40,386,0],[1,4.40,5.20,320,1]];
  const W=350;
  // 格窗棂条
  function lattice(g,x0,y0,x1,y1,pat,col){
    const w=x1-x0,h=y1-y0;
    if(w<3||h<3)return;
    g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();
    if(pat===0){
      const nx=max(1,round(w/5)),ny=max(2,round(h/6));
      for(let i=1;i<nx;i++)line(g,x0+w*i/nx,y0,x0+w*i/nx,y1,col);
      for(let i=1;i<ny;i++)line(g,x0,y0+h*i/ny,x1,y0+h*i/ny,col);
    }else if(pat===1){
      for(let i=1;i<4;i++)line(g,x0+w*i/4,y0,x0+w*i/4,y1,col);
      line(g,x0,y0+h*.32,x1,y0+h*.32,col);
      line(g,x0,y0+h*.68,x1,y0+h*.68,col);
    }else if(pat===2){
      for(let i=-12;i<12;i++){
        line(g,x0+i*8,y0,x0+i*8+h,y1,col);
        line(g,x0+i*8,y0,x0+i*8-h,y1,col);
      }
    }else{
      line(g,x0+w/2,y0,x0+w/2,y1,col);
      line(g,x0,y0+h/2,x1,y0+h/2,col);
    }
    g.restore();
  }
  function house(s,z0,z1,H,style,idx){
    const c=houses,q=createRng(900+idx*37),wq=createRng(2900+idx*53);
    const Q=(xw,h,z)=>P(s*xw,h,z);
    const face=(xw,h0,h1,za,zb,col,g=c)=>poly(g,[...Q(xw,h0,za),...Q(xw,h0,zb),...Q(xw,h1,zb),...Q(xw,h1,za)],col);
    const beam=(xw,h,za,zb,col,w=1,g=c)=>line(g,...Q(xw,h,za),...Q(xw,h,zb),col,w);
    const post=(xw,h0,h1,z,col,w=1)=>line(c,...Q(xw,h0,z),...Q(xw,h1,z),col,w);
    const top=H-62,lw=z=>max(1,round(11/z));
    // 朝向画面的山墙，只在近楼屋顶之上露出。
    poly(c,[...Q(W,0,z0),...Q(W+460,0,z0),...Q(W+460,top,z0),...Q(W+150,H+26,z0),...Q(W-76,H-80,z0)],'#1a0f1e');
    for(let n=0;n<22;n++){const [x,y]=Q(W+q.R(10,450),q.R(10,top-10),z0);rect(c,x,y,q.I(2,7),1,'#2a1a2a')}
    // ── 墙体底色与木板纹 ──
    face(W,0,top,z0,z1,'#2a161f');
    face(W,6,140,z0+.03,z1-.03,'#3a1a17');
    face(W,6,70,z0+.03,z1-.03,'#4c2419');
    // 板壁竖纹
    const plankStep=zz=>max(.022,zz*zz*.0075);
    for(let zz=z0+.04;zz<z1-.02;zz+=plankStep(z0+.3)){
      const w=max(1,round(1/zz))*1;
      line(c,...Q(W,154,zz),...Q(W,top-2,zz),q.pick(['#1c0d16','#23111a','#301622']),w);
      line(c,...Q(W,10,zz),...Q(W,138,zz),q.pick(['#2a1310','#3a1c15','#44211a']),w);
    }
    // 腰线
    for(const h of [98,70])beam(W,h,z0+.04,z1-.04,'#2a1210',max(1,round(3/z0)));
    beam(W,140,z0+.03,z1-.03,'#5a2a1c',max(1,round(3/z0)));
    beam(W,141,z0+.03,z1-.03,'#a85a2c',max(1,round(1.4/z0)));
    // ── 一层铺面：一开间一开间地画 ──
    {
      const s0=z0+.055,s1=z1-.055, bays=max(2,round((z1-z0)/.19));
      for(let b=0;b<bays;b++){
        const za=s0+(s1-s0)*b/bays+.006, zb=s0+(s1-s0)*(b+1)/bays-.006;
        if(zb-za<.02)continue;
        const xa=Q(W,0,za)[0],xb=Q(W,0,zb)[0];
        const x0=min(xa,xb),x1=max(xa,xb);
        const [,y0]=Q(W,116,za),[,y1]=Q(W,14,za);
        if(x1-x0<3)continue;
        const kind=(b*2+idx*3)%5;
        if(kind===0||kind===2||kind===4){
          // 敞开的铺面：屋内透出暖光，摆着货架与柜台
          rect(c,x0-1,y0-1,x1-x0+2,y1-y0+2,'#1e0c0c');
          rect(windows,x0,y0,x1-x0,y1-y0,'#ff9a3c');
          rect(windows,x0+1,y0+1,max(1,x1-x0-2),max(1,y1-y0-2),'#ffb552');
          rect(windows,x0+round((x1-x0)*.25),y0+2,max(1,round((x1-x0)*.5)),max(1,y1-y0-4),'#ffd27a');
          // 货架横档
          for(let r=1;r<3;r++)rect(windows,x0+1,y0+round((y1-y0)*r/3),x1-x0-2,1,'#a8501f');
          // 架上瓶罐
          for(let n=0;n<3;n++){
            const gx=x0+2+n*max(3,round((x1-x0-3)/3)),gy=y0+round((y1-y0)*(.32+.3*(n%2)));
            if(gx<x1-2)rect(windows,gx,gy,max(1,round((x1-x0)*.12)),max(2,round((y1-y0)*.18)),'#7a2a1c');
          }
          // 柜台
          rect(c,x0-1,y1-3,x1-x0+2,4,'#5c2c1c');rect(c,x0-1,y1-3,x1-x0+2,1,'#c88a3e');
          // 店内人影（偶尔）
          if((b+idx)%2===0){
            const px=x0+round((x1-x0)*.62);
            rect(windows,px-1,y1-14,3,11,'#4a1a12');
            dot(windows,px,y1-16,'#3a120e',3);
          }
        }else{
          // 木板门：竖板与门钉
          rect(c,x0,y0,x1-x0,y1-y0,'#2a1310');
          for(let xx=x0+1;xx<x1;xx+=max(3,round((x1-x0)/6)))rect(c,xx,y0,1,y1-y0,'#180a0c');
          rect(c,x0,y0,x1-x0,2,'#3c1c14');
          rect(c,x0+round((x1-x0)/2)-2,y1-16,max(2,round((x1-x0)/3)),2,'#8a7a5a'); // 门环
        }
        // 开间立柱
        line(c,...Q(W,6,za),...Q(W,150,za),'#2a1210',max(1,round(3/za)));
        line(c,...Q(W,6,za),...Q(W,150,za),'#84401f',1);
      }
    }
    // 铺面檐口横枋
    beam(W,150,z0+.02,z1-.02,'#4a1e18',max(1,round(4/z0)));
    beam(W,152,z0+.02,z1-.02,'#c97a44');
    for(let zz=z0+.06;zz<z1-.04;zz+=.055)dot(c,...Q(W,146,zz),'#e0a548',max(1,round(3/zz)));
    // 腰檐（视点高于腰檐，看得到瓦面）
    const e0=z0-.025,e1=z1+.025;
    poly(c,[...Q(W-58,150,e0),...Q(W-58,150,e1),...Q(W,180,e1),...Q(W,180,e0)],'#1e1b30');
    for(let zz=e0;zz<e1;zz+=max(.022,zz*zz*.011))line(c,...Q(W-58,150,zz),...Q(W,180,zz),'#34304e');
    for(let t=.3;t<1;t+=.3){
      const hu=150+30*t;
      beam(W-58+58*t,hu,e0,e1,'#2a2646');
    }
    beam(W-58,150,e0,e1,'#575080',max(1,round(3/z0)));beam(W-58,147,e0,e1,'#0d0a18');
    beam(W-58,151,e0,e1,'#e6b24a');
    for(let zz=e0;zz<e1;zz+=max(.03,zz*zz*.014))dot(c,...Q(W-58,149,zz),'#8a84b8',max(1,round(3/zz)));
    {
      const [tx,ty]=Q(W-62,150,e0),k=1.6/z0;
      path(c,[tx,ty,tx-s*4*k,ty-2*k,tx-s*7*k,ty-7*k],'#575080',max(1,round(2*k)));
      dot(c,tx-s*7*k,ty-8*k,'#ffd27a',max(1,round(2*k)));
    }
    // 二层墙面与木构
    face(W,180,top,z0,z1,'#3a2028');
    for(const h of [186,top-6])beam(W,h,z0,z1,'#4a2218',max(1,round(4/z0)));
    beam(W,187,z0,z1,'#8a4a2a');
    // 二层格窗
    const bh0=198,bh1=top-18, wa=z0+.05,wb=z1-.05;
    {
      const bays=max(2,round((z1-z0)/.17));
      for(let b=0;b<bays;b++){
        const za=wa+(wb-wa)*b/bays+.012, zb=wa+(wb-wa)*(b+1)/bays-.012;
        if(zb-za<.02)continue;
        const xs=[Q(W,bh0,za)[0],Q(W,bh0,zb)[0]],ys=[Q(W,bh1,za)[1],Q(W,bh1,zb)[1]];
        const x0=min(xs[0],xs[1]),x1=max(xs[0],xs[1]),y0=min(ys[0],ys[1]),y1=max(ys[0],ys[1]);
        if(x1-x0<3||y1-y0<3)continue;
        const pat=(b+idx)%4, bright=(b*3+idx)%3;
        // 窗框
        rect(c,x0-1,y0-1,x1-x0+2,y1-y0+2,'#24100e');
        rect(c,x0-1,y0-1,x1-x0+2,1,'#6a3220');
        // 窗纸暖光
        const paper=[['#e88a34','#ffab4a','#ffd27a'],['#d87a2c','#f09a3e','#ffb955'],['#f0943a','#ffb552','#ffe08a']][bright];
        rect(windows,x0,y0,x1-x0,y1-y0,paper[0]);
        rect(windows,x0+1,y0+1,max(1,x1-x0-2),max(1,y1-y0-2),paper[1]);
        rect(windows,x0+round((x1-x0)*.2),y0+round((y1-y0)*.2),max(1,round((x1-x0)*.6)),max(1,round((y1-y0)*.6)),paper[2]);
        lattice(windows,x0,y0,x1,y1,pat,'#3a1a10');
        lattice(c,x0,y0,x1,y1,pat,'#1e0c0c');
        // 窗内剪影：花瓶或人影
        if((b*5+idx)%3===0){
          const sx=x0+round((x1-x0)*.66);
          rect(windows,sx-1,y1-round((y1-y0)*.42),3,round((y1-y0)*.42),'#5a2214');
          oval(windows,sx,y1-round((y1-y0)*.5),3,3,'#5a2214');
        }
        pixelGlow(windows,(x0+x1)/2,(y0+y1)/2,max(4,round((x1-x0)*.9)),max(4,round((y1-y0)*1.1)),'#ff9a4a38',3,1.6);
        // 窗下板
        rect(c,x0,y1+1,x1-x0,max(1,round(3/z0)),'#2a1310');
      }
    }
    // 二层栏杆（挑台）
    if(style===1){
      face(W-18,180,206,z0,z1,'#2a1210');
      for(let zz=z0;zz<=z1;zz+=max(.03,zz*zz*.012)){
        line(c,...Q(W-18,182,zz),...Q(W-18,204,zz),'#7a4426');
        line(c,...Q(W-20,182,zz),...Q(W-20,204,zz),'#c27a42');
      }
      beam(W-18,206,z0,z1,'#c27a42',max(1,round(3/z0)));beam(W-18,190,z0,z1,'#5a2a1c');
      // 栏杆垂花柱
      for(let zz=z0+.03;zz<z1;zz+=.12){const [x,y]=Q(W-19,186,zz);dot(c,x,y,'#e6b24a',max(1,round(2/zz)))}
    }
    // 二层屋檐（仰视：檐底椽子与上翘檐角）
    const f0=z0-.06,f1=z1+.06;
    poly(c,[...Q(W,top,f0),...Q(W,top,f1),...Q(W-78,H-84,f1),...Q(W-78,H-84,f0)],'#120b18');
    for(let zz=f0;zz<f1;zz+=max(.03,zz*zz*.012))line(c,...Q(W,top,zz),...Q(W-78,H-84,zz),'#2c1c26');
    // 檐口
    poly(c,[...Q(W-78,H-84,f0),...Q(W-78,H-84,f1),...Q(W-78,H-74,f1),...Q(W-78,H-74,f0)],'#2a263e');
    line(c,...Q(W-78,H-74,f0),...Q(W-78,H-74,f1),'#6a6498');
    line(c,...Q(W-78,H-82,f0),...Q(W-78,H-82,f1),'#3a3458');
    // 屋面瓦垄
    poly(c,[...Q(W-78,H-74,f0),...Q(W-78,H-74,f1),...Q(W+150,H+26,f1),...Q(W+150,H+26,f0)],'#1a1730');
    for(let zz=f0;zz<f1;zz+=max(.026,zz*zz*.010))line(c,...Q(W-78,H-74,zz),...Q(W+150,H+26,zz),'#131026');
    for(let i=1;i<7;i++){
      const t=i/7,hu=H-74+(H+26-(H-74))*t,xu=W-78+(W+150-(W-78))*t;
      beam(xu,hu,f0,f1,i%2?'#232042':'#2c2850');
    }
    // 正脊
    beam(W+150,H+26,f0,f1,'#4a4470',max(1,round(3/z0)));
    beam(W+150,H+27,f0,f1,'#8a84b8');
    // 瓦当
    for(let zz=f0;zz<f1;zz+=max(.03,zz*zz*.013))dot(c,...Q(W-78,H-78,zz),'#8e88bc',max(1,round(3/zz)));
    // 翘角
    for(const zz of [f0,f1]){
      const [tx,ty]=Q(W-82,H-80,zz),k=1.5/zz;
      path(c,[tx,ty,tx-s*5*k,ty-3*k,tx-s*9*k,ty-10*k,tx-s*8*k,ty-15*k],'#4a4470',max(1,round(2.4*k)));
      dot(c,tx-s*8*k,ty-16*k,'#ffd27a',max(1,round(2*k)));
      const [rx,ry]=Q(W+150,H+26,zz);
      path(c,[rx,ry,rx-s*2*k,ry-6*k,rx+s*2*k,ry-10*k],'#4a4470',max(1,round(2*k)));
      dot(c,rx+s*2*k,ry-11*k,'#ffd27a',max(1,round(1.6*k)));
    }
    // 店招：朱红布幌，描金边
    if(idx%3!==1){
      const zb=z0+.06,[ax,ay]=Q(W-24,128,zb),[bx,by]=Q(W-58,56,zb);
      const x0=min(ax,bx),w=abs(bx-ax);
      rect(c,x0,ay,w,by-ay,'#8c2226');rect(c,x0,ay,w,1,'#e6a83c');rect(c,x0,by-1,w,1,'#e6a83c');
      rect(c,x0+1,ay+1,w-2,by-ay-2,'#a62c2b');
      for(let n=0;n<3;n++){const cy=ay+(by-ay)*(.22+n*.24);diamond(c,x0+w*.5,cy,max(1,round(w*.2)),'#f1d08a');dot(c,x0+w*.5,cy,'#8c2226')}
      line(c,x0+w/2,ay,...Q(W-41,150,zb),'#2a1410');
      banners.push([x0,ay,w,by-ay]);
    }
    // 檐下宫灯
    const zm=(z0+z1)/2,[lx,ly]=Q(300,120,zm),[,hy]=Q(300,150,zm);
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

  // ── 行人：整条街的赏灯人 ──────────────────────────────────
  function figure(g,x,y,h,dir,robe,lamp,o={}){
    const k=h/100,[dk,md,lt]=robe;
    const skirt=y-1*k,sh=y-76*k,waist=y-46*k;
    oval(g,x,y-2*k,11*k,max(1,round(2*k)),'#0a0714aa');
    // 鞋
    rect(g,x-4.6*k,y-2*k,3.6*k,max(1,round(1.8*k)),'#0c0810');
    rect(g,x+1*k,y-2*k,3.6*k,max(1,round(1.8*k)),'#0c0810');
    // 袍身
    poly(g,[x-11*k,skirt,x+11*k,skirt,x+8.4*k,waist,x+9.4*k,sh,x-9.4*k,sh,x-8.4*k,waist],md);
    poly(g,[x-11*k,skirt,x-6.4*k,skirt,x-4.2*k,sh,x-9.4*k,sh,x-8.4*k,waist],dk);
    poly(g,[x+6.2*k,skirt,x+11*k,skirt,x+8.2*k,waist,x+6*k,waist],dk);
    if(dir>0)rect(g,x+5.2*k,sh+2*k,max(1,round(1.1*k)),waist-sh,lt);
    else rect(g,x-6.3*k,sh+2*k,max(1,round(1.1*k)),waist-sh,lt);
    // 腰封
    rect(g,x-8.2*k,waist-1*k,16.4*k,3*k,o.sash||'#241512');
    rect(g,x-8.2*k,waist-1*k,16.4*k,max(1,round(.9*k)),'#d8a24a');
    // 领口
    if(o.view==='back'){
      rect(g,x-max(.5,round(.5*k)),sh+1*k,max(1,round(k)),waist-sh-1*k,'#00000030');
      oval(g,x,y-86*k,4.6*k,5*k,LP.hair[0]);
      dot(g,x,y-93*k,LP.hair[0],max(1,round(2.6*k)));
    }else{
      line(g,x-dir*3.6*k,sh+.5*k,x+dir*0.4*k,sh+14*k,lt);
      line(g,x+dir*3.4*k,sh+.5*k,x+dir*0.4*k,sh+14*k,dk);
      rect(g,x-1.8*k,sh-4*k,3.6*k,4.5*k,LP.skin[0]);
      const hy=y-86*k;
      if(o.hat==='douli'){
        poly(g,[x-11*k,hy-2.5*k,x+11*k,hy-2.5*k,x,hy-12*k],'#c89a5a');
        line(g,x-11*k,hy-2.5*k,x+11*k,hy-2.5*k,'#8a5c2c');
        line(g,x-4*k,hy-6*k,x+4*k,hy-6*k,'#a67a3c');
        rect(g,x-3.6*k,hy-1.5*k,7.2*k,5.4*k,LP.skin[0]);
      }else{
        oval(g,x,hy,4.4*k,5*k,LP.skin[1]);
        oval(g,x-dir*.9*k,hy-2.2*k,4.6*k,3.6*k,LP.hair[0]);
        dot(g,x,hy-6.6*k,LP.hair[0],max(1,round(2.7*k)));
        if(o.bun==='woman')dot(g,x+1*k,hy-8.6*k,'#e6b24a',max(1,round(1.3*k)));
        if(o.bun==='kid'){dot(g,x-3.4*k,hy-5.8*k,LP.hair[0],max(1,round(2*k)));dot(g,x+3.4*k,hy-5.8*k,LP.hair[0],max(1,round(2*k)))}
        dot(g,x+dir*2.3*k,hy-.2*k,'#2a1a14',max(1,round(1*k)));
      }
    }
    // 挑担
    if(o.pole){
      const py=sh-.5*k,hw=16*k;
      line(g,x-hw,py+1*k,x+hw,py,'#8a5a30',max(1,round(1.2*k)));
      for(const sd of [-1,1]){
        const bx=x+sd*hw;
        line(g,bx,py,bx,py+10*k,'#3a2a2a',max(1,round(.8*k)));
        poly(g,[bx-5.6*k,py+10*k,bx+5.6*k,py+10*k,bx+4*k,py+18*k,bx-4*k,py+18*k],'#7a4a22');
        rect(g,bx-5.6*k,py+10*k,11.2*k,max(1,round(1.2*k)),'#c88a30');
        if(o.pole==='lamp'){
          oval(g,bx,py+8*k,3.4*k,3.8*k,'#f26a3a');
          pixelGlow(g,bx,py+8*k,round(10*k),round(9*k),'#ffb45a99',4,1.5);
        }else for(let n=-1;n<=1;n++)dot(g,bx+n*2.6*k,py+8.6*k,n?'#e6a83c':'#ffd27a',max(1,round(2*k)));
      }
    }
    // 手灯
    if(lamp){
      const hx=x+dir*12*k,hy2=waist+9*k;
      line(g,x+dir*8*k,waist+4*k,hx-dir*1.8*k,hy2-6*k,'#3a2a2a',max(1,round(.9*k)));
      if(lamp==='rabbit'){
        pixelGlow(g,hx,hy2,round(12*k),round(11*k),'#ffd9a099',4,1.5);
        oval(g,hx,hy2,4.2*k,3*k,'#fff0dc');oval(g,hx+dir*3*k,hy2-2.2*k,2.4*k,2.2*k,'#fff6e6');
        line(g,hx+dir*2.4*k,hy2-4*k,hx+dir*1.6*k,hy2-8.4*k,'#fff0dc',max(1,round(1.2*k)));
        line(g,hx+dir*3.8*k,hy2-4*k,hx+dir*4.4*k,hy2-8*k,'#fff0dc',max(1,round(1.2*k)));
        dot(g,hx+dir*4.2*k,hy2-2.2*k,'#e23a2a',max(1,round(.9*k)));
      }else if(lamp==='lotus'){
        pixelGlow(g,hx,hy2,round(11*k),round(10*k),'#ffb4a099',4,1.5);
        for(let i=0;i<5;i++){
          const a=PI+ i*PI/4;
          poly(g,[hx,hy2+1*k,hx+cos(a)*4.6*k,hy2+sin(a)*3.8*k,hx+cos(a+.35)*3*k,hy2+sin(a+.35)*2.4*k],i%2?'#f0a0a8':'#ffd0d4');
        }
        oval(g,hx,hy2+.6*k,2.8*k,1.6*k,'#e07080');
      }else{
        pixelGlow(g,hx,hy2,round(10*k),round(10*k),'#ffb45a99',4,1.5);
        oval(g,hx,hy2,3*k,3.8*k,'#f26a3a');oval(g,hx-1*k,hy2-1*k,1.4*k,1.8*k,'#ffc870');
        rect(g,hx-2.4*k,hy2-4.2*k,4.8*k,max(1,round(1.2*k)),'#e6a83c');
        rect(g,hx-2.4*k,hy2+3.6*k,4.8*k,max(1,round(1.2*k)),'#c88a2e');
      }
    }
  }
  // 二层凭栏的看客：只露出栏杆以上的半身。
  function balcony(s,z,robe){
    const [x,y]=P(s*336,206,z),k=1/z;
    rect(people,x-round(4.5*k),y-round(20*k),max(2,round(9*k)),round(20*k),robe);
    oval(people,x,y-round(25*k),max(1,round(3.4*k)),max(1,round(3.8*k)),LP.skin[1]);
    oval(people,x,y-round(27*k),max(2,round(7*k)),max(1,round(3.4*k)),LP.hair[0]);
    dot(people,x,y-round(30.4*k),LP.hair[0],max(1,round(2*k)));
  }
  {
    // [横向世界坐标, 纵深, 朝向, 袍号, 灯]
    const crowd=[
      // 远处：密集的小人影把长街填满
      [-260,5.0,1,1,'round'],[-180,4.95,-1,4,0],[-95,4.9,1,6,'lotus'],[10,4.88,-1,8,0],[95,4.8,1,0,0],
      [175,4.78,-1,2,'round'],[255,4.7,1,5,0],[-215,4.6,-1,3,0],[-60,4.55,1,7,'round'],[60,4.5,-1,9,0],
      [135,4.45,1,10,'lotus'],[225,4.4,-1,6,0],[-150,4.3,1,8,'rabbit'],[-25,4.25,-1,0,0],[45,4.2,1,4,'round'],
      [105,4.15,-1,2,0],[190,4.1,1,9,'round'],[260,4.05,-1,3,0],
      // 中景
      [-235,3.6,1,5,'round'],[-165,3.52,1,7,0],[-95,3.46,-1,1,'lotus'],[-30,3.4,1,4,0],[35,3.35,-1,8,'round'],
      [95,3.3,1,3,0],[150,3.24,-1,0,'rabbit'],[215,3.2,1,6,0],[-190,3.0,-1,9,0],[-120,2.95,1,2,'round'],
      [-48,2.9,1,10,0],[20,2.86,-1,5,'lotus'],[88,2.8,1,7,0],[152,2.76,-1,4,'round'],[228,2.7,1,1,0],
      // 近景
      [-205,2.45,1,3,'lotus'],[-128,2.4,-1,6,0],[-62,2.34,1,0,'round'],[8,2.3,-1,8,0],[78,2.26,1,2,'rabbit'],
      [142,2.2,-1,5,0],[205,2.16,1,9,'round'],[-170,1.95,1,7,0],[-36,1.9,-1,1,'lotus'],[55,1.88,1,10,0],[125,1.84,-1,4,0]
    ];
    crowd.sort((a,b)=>b[1]-a[1]);
    for(const [xw,z,dir,rc,lamp] of crowd){
      const [x,y]=P(xw,0,z);
      figure(people,x,y,96/z,dir,R0[rc],lamp);
    }
    // 挑担的货郎
    {const [x,y]=P(-95,0,1.78);figure(people,x,y,96/1.78,1,R0[4],0,{pole:'basket'})}
    {const [x,y]=P(120,0,2.12);figure(people,x,y,96/2.12,-1,R0[3],0,{pole:'lamp'})}
    {const [x,y]=P(262,0,1.62);figure(people,x,y,96/1.62,-1,R0[5],0,{pole:'basket',hat:'douli'})}
    // 街口跑动的孩子
    {const [x,y]=P(-175,0,1.32);figure(people,x,y,56/1.32,1,R0[10],'rabbit',{bun:'kid'})}
    {const [x,y]=P(-35,0,1.52);figure(people,x,y,58/1.52,-1,R0[6],'round',{bun:'kid'})}
    // 二层凭栏看客
    balcony(-1,2.1,'#7a2a2a');balcony(-1,3.8,'#2a4a6a');balcony(1,1.6,'#8a5a2a');balcony(1,3.05,'#6a2a3a');balcony(1,4.8,'#3a5a4a');
  }

  // ── 横跨街道的灯串：五道，由近及远排开 ────────────────────
  const spans=card(),spanLit=card();
  for(const [z,n] of [[1.62,7],[2.2,8],[2.95,9],[3.8,10],[4.7,11]]){
    const k=1/z,y0=P(0,300,z)[1],sag=32/z,xl=P(-350,300,z)[0],xr=P(350,300,z)[0];
    let px=xl,py=y0;
    for(let i=1;i<=48;i++){
      const f=i/48,x=xl+(xr-xl)*f,y=y0+sag*4*f*(1-f);
      line(spans,px,py,x,y,'#2a1a22');
      px=x;py=y;
    }
    const tint=[['#c4302a','#f0603a','#ffc870','#5a1418','#ff9a4a'],
                ['#d8902a','#f8b84a','#fff0b0','#6a4a14','#ffd27a'],
                ['#c8426a','#f06a8a','#ffc8d0','#5a1c2a','#ff9aa8'],
                ['#2e8a74','#54b294','#c8f0d8','#143a30','#7ad8b8'],
                ['#7a52a8','#a87ad0','#e8d0ff','#2a1a44','#c49af0']];
    for(let i=1;i<n;i++){
      const f=i/n,x=xl+(xr-xl)*f,y=y0+sag*4*f*(1-f);
      const tc=tint[i%5],ty=round(y+8*k),rx=max(1,round(4*k)),ry=max(1,round(5*k));
      rect(spans,x-1,y,1,round(5*k),'#2a1a22');
      oval(spans,x,ty,rx,ry,tc[3]);
      rect(spans,x-rx,ty-ry+1,rx*2,max(1,round(1.2*k)),'#c88a2e');
      oval(spanLit,x,ty,rx,ry,tc[0]);
      oval(spanLit,x-round(k),ty-round(k),max(1,rx-2),max(1,ry-2),tc[1]);
      oval(spanLit,x-round(k),ty-round(k),max(1,round(rx*.5)),max(1,round(ry*.5)),tc[2]);
      rect(spanLit,x-rx,ty-ry+1,rx*2,max(1,round(1.2*k)),'#e6b24a');
      rect(spanLit,x-1,ty+ry,max(2,round(1.4*k)),max(2,round(3*k)),tc[4]);
      pixelGlow(spanLit,x,ty,round(17*k),round(15*k),'#ff9a4a88',4,1.5);
    }
  }

  // ── 街口前景：左谷物摊、右灯摊与灯杆 ──────────────────────
  {
    const q=createRng(7712),pick2=q.pick;
    const R2=(a,b)=>a+q.rand()*(b-a),I2=(a,b)=>floor(R2(a,b+1));
    // 灯杆（挑杆在 y=132，街口宫灯由演出层挂在 760,196）
    oval(front,826,433,15,4,'#0a0716');
    rect(front,818,420,18,12,'#3a3448');rect(front,818,420,18,3,'#6a6488');rect(front,818,429,18,2,'#241f30');
    rect(front,822,128,7,294,'#1e0d0c');rect(front,822,128,2,294,'#8a4428');rect(front,826,128,1,294,'#b0622f');rect(front,829,128,1,294,'#0e0608');
    rect(front,750,130,82,4,'#1e0d0c');rect(front,750,130,82,1,'#9a5230');
    path(front,[815,138,806,148,795,140],'#1e0d0c',2);path(front,[800,138,792,147,782,139],'#1e0d0c',2);
    diamond(front,825,124,4,'#e0a548');dot(front,825,124,'#fff0b0');
    // 灯杆上的幌子
    {
      const bx=846,by=176;
      rect(front,bx,by,15,62,'#8a2226');rect(front,bx,by,15,2,'#e6b24a');rect(front,bx,by+60,15,2,'#e6b24a');
      for(let i=0;i<3;i++){diamond(front,bx+7,by+14+i*16,4,'#f1d08a');dot(front,bx+7,by+14+i*16,'#8a2226')}
      line(front,bx+7,134,bx+7,by,'#2a1410');
      line(front,bx,by+62,bx+7,by+68,'#e6a83c');line(front,bx+14,by+62,bx+7,by+68,'#e6a83c');
    }

    // 右侧灯摊
    for(const x of [684,796]){rect(front,x-3,268,6,164,'#2a1410');rect(front,x-3,268,1,164,'#9a5230');rect(front,x+1,268,1,164,'#12080a')}
    poly(front,[668,256,812,256,804,272,676,272],'#701a22');
    for(let x=674;x<804;x+=16)poly(front,[x,257,x+8,257,x+7,271,x,271],'#e6b24a');
    rect(front,666,253,148,3,'#8a2226');rect(front,666,253,148,1,'#ffd27a');
    for(let x=672;x<808;x+=8)rect(front,x,272,4,3,x%16?'#701a22':'#e6b24a');
    // 台面
    rect(front,670,356,140,7,'#4a2418');rect(front,670,356,140,1,'#c88a3e');rect(front,670,361,140,2,'#2a140e');
    for(const x of [676,798]){rect(front,x,363,5,69,'#2a1410');rect(front,x,363,1,69,'#8a4a2a')}
    // 摊上挂灯：小圆灯一排
    for(const [x,y,r] of [[686,292,5],[700,302,4],[774,300,4],[790,292,5]]){
      line(front,x,272,x,y-r-2,'#cfa56a');
      lanternLamp(front,x,y,r/11,0.2,1);
    }
    // 兔儿灯（白兔灯坐在台面上）
    {
      const x=706,y=336;
      pixelGlow(front,x,y,22,18,'#ffd9a044',4,1.5);
      oval(front,x,y,13,9,'#e8dcc8');oval(front,x+9,y-8,7,6,'#f2e8d4');
      line(front,x+6,y-12,x+3,y-22,'#f2e8d4',3);line(front,x+11,y-12,x+12,y-21,'#f2e8d4',3);
      dot(front,x+12,y-8,'#e23a2a',2);dot(front,x-4,y-1,'#d8c8b0',2);
      rect(front,x-10,y+8,5,2,'#b8a888');rect(front,x+7,y+8,5,2,'#b8a888');
      // 点亮后的亮层（stallGlow）
      oval(stallGlow,x,y,11,7,'#ffe9b6cc');oval(stallGlow,x+9,y-8,6,5,'#fff2d2ee');
      dot(stallGlow,x+12,y-8,'#e23a2a',2);pixelGlow(stallGlow,x,y,20,16,'#ffcf8a66',4,1.5);
    }
    // 鱼灯（挂）
    {
      line(front,772,272,772,286,'#cfa56a');
      oval(front,772,298,11,6,'#ff8a3a');oval(front,770,296,7,3,'#ffb24a');
      poly(front,[781,298,790,291,790,305],'#ffb24a');dot(front,764,298,'#2a1410',2);
      for(let i=0;i<4;i++)dot(front,768+i*3,301,'#ffe08a');
      rect(stallGlow,766,296,10,4,'#ffd27a88');oval(stallGlow,771,297,3,2,'#fff2c0');
      pixelGlow(stallGlow,772,298,20,14,'#ff9a4a70',4,1.5);
    }
    // 荷花灯（挂）
    {
      line(front,694,272,694,286,'#cfa56a');
      for(let i=0;i<6;i++){const a=PI+i*PI/5;poly(front,[694,300,694+cos(a)*11,300+sin(a)*9,694+cos(a+.32)*8,300+sin(a+.32)*6],i%2?'#f0a0a8':'#ffc8c8')}
      oval(front,694,301,9,3,'#e07080');
      for(let i=0;i<3;i++)oval(stallGlow,694,299+i,6-i,2,'#ffd0d0'+(i?'99':'ee'));
      pixelGlow(stallGlow,694,298,18,15,'#ffb4a070',4,1.5);
    }
    // 小台面货：果篮与几盏备卖的小灯
    {
      oval(front,790,350,13,5,'#3a1c10');oval(front,790,348,12,4,'#8a5a2a');
      for(let n=0;n<9;n++)dot(front,781+n*2.3,345+((n%3)-1),'#e6a83c',2);
      for(const [x,col] of [[674,0],[806,1]]){oval(front,x,350,6,7,'#3a0d14');oval(front,x,350,5,6,col?'#c4302a':'#e6a83c');rect(front,x-4,343,8,2,'#d79a3e')}
    }

    // 左侧谷物摊：斜纹布棚、木台、竹匾粮堆、挂穗
    for(const x of [48,232]){rect(front,x-3,320,6,170,'#2a1410');rect(front,x-3,320,1,170,'#9a5230')}
    for(let i=0;i<17;i++){
      const x0=30+i*12,y0=318+i*2;
      poly(front,[x0,y0,x0+12,y0+2,x0+12,y0+30,x0,y0+28],i%2?'#a62c2b':'#e6c27a');
    }
    for(let i=0;i<17;i++){const x0=30+i*12,y0=346+i*2;poly(front,[x0,y0,x0+12,y0+2,x0+6,y0+8],i%2?'#e6c27a':'#a62c2b')}
    line(front,28,316,248,352,'#c89a5a',2);line(front,28,345,248,379,'#8a5a30',2);
    // 木台
    rect(front,26,398,224,9,'#4a2418');rect(front,26,398,224,2,'#c88a3e');rect(front,26,405,224,2,'#2a140e');
    for(const x of [38,238])rect(front,x,407,6,40,'#2a1410');
    // 竹匾粮堆
    const grains=[['#e8c25a','#c8962e','#8a6218'],['#c0502a','#8a2e18','#5a1c0c'],['#e8dcc0','#c8b88c','#8a7a54'],['#c89a4a','#96682a','#5e3c12']];
    for(const [bx,by,bw,gi] of [[68,394,24,0],[124,390,26,1],[186,392,24,2],[226,398,17,3]]){
      oval(front,bx,by+2,bw,bw*.42,'#3a1c10');
      oval(front,bx,by,bw-1,bw*.4,'#8a5a2a');
      const [a2,b2,c2]=grains[gi];
      oval(front,bx,by-6,bw-5,bw*.34,c2);oval(front,bx-2,by-8,bw-10,bw*.26,b2);
      for(let n=0;n<bw*4;n++)dot(front,bx+R2(-bw+5,bw-5),by-6+R2(-bw*.35,bw*.25),pick2([a2,b2,b2]));
      rect(front,bx-bw+2,by-2,bw*2-4,1,'#c88a30');
    }
    // 靠墙的粮袋与陶瓮
    oval(front,238,378,12,15,'#5a4a3a');oval(front,236,374,10,12,'#7a6a52');rect(front,230,362,12,3,'#3a2a20');
    line(front,246,370,252,360,'#c88a30');
    // 挂在棚下的谷穗与红纸签
    for(let n=0;n<9;n++){
      const x=64+n*9,ht=I2(18,28);
      lanternEar(front,x,346+ (x-30)*.1,ht,(n-4)*.5,0,.9);
    }
    for(const x of [52,208]){rect(front,x,346,5,22,'#c4302a');rect(front,x,346,5,2,'#e6b24a');rect(front,x,362,5,2,'#e6b24a')}
    pixelGlow(stallGlow,170,330,64,42,'#ffb45a33',4,1.6);

    // 近景人物（压在最前，与摊位同层）
    {const [x,y]=P(-255,0,1.16);figure(front,x,y,104/1.16,1,R0[2],'round',{view:'back'})}
    {const [x,y]=P(-95,0,1.08);figure(front,x,y,112/1.08,1,R0[8],0,{view:'back'})}
    {const [x,y]=P(55,0,1.1);figure(front,x,y,108/1.1,-1,R0[6],'lotus')}
    {const [x,y]=P(150,0,1.16);figure(front,x,y,100/1.16,-1,R0[4],0)}
    {const [x,y]=P(-160,0,1.3);figure(front,x,y,58/1.3,1,R0[10],'rabbit',{bun:'kid'})}
  }

  // ── 掌灯后的暖光层：街心最亮，向两侧和远处退开 ──────────
  const warm=card();
  {
    const g=warm.createLinearGradient(0,176,0,446);
    g.addColorStop(0,'#3a1c12');g.addColorStop(.45,'#5a2e16');g.addColorStop(1,'#2a140c');
    rect(warm,0,176,960,270,g);
    glow(warm,480,300,300,105,'#ff9a4a66');
    glow(warm,480,236,210,60,'#ffb45a55');
    glow(warm,330,300,120,58,'#ff8a4a44');
    glow(warm,640,300,120,58,'#ff8a4a44');
    glow(warm,480,410,180,40,'#ff9a4a33');
  }

  // 画外光照的蒙版：前景、行人遮住水洼。
  return {sky,far,ground,puddleMask,houses,windows,people,front,paifang,spans,spanLit,stallGlow,warm,lamps,strings,banners};
}