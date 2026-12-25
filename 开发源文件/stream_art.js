'use strict';
// 《浣花春晓》· 从馆方复原织造图到溪涧。图版内窗按 576:450 等比，坐标使用原图像素。
const STREAM_VERSE = '一瓣牵水线，满溪落花锦。';
const LUOHUA_WINDOW = { x:60, y:16.5, w:480, h:375, sourceW:576, sourceH:450 };
const STREAM_BACK = 142, STREAM_FRONT = 449;
const streamD = y => clamp(2 * (y - STREAM_BACK) / (STREAM_FRONT - STREAM_BACK) - 1, -1, 1);
const STREAM_BORDER = [[-30,-60],[980,-60],[980,76],[798,76],[780,143],[878,429],[82,429],[180,143],[162,76],[-30,76]];
const STREAM_MOTIFS = [
  {id:'bloom',tag:'五瓣花',name:'五瓣绛花',x:381,y:207,zoom:2.25,
   crop:[253,137,255,136],rings:[[381,207,44,60],[151,188,45,61]],
   desc:'沿着红花外缘数一圈，五瓣围住一枚深色花心。点落枝头的花，它会顺着水线去找下一朵。'},
  {id:'heart',tag:'花蕊',name:'花瓣里的细蕊',x:149,y:166,zoom:2.8,
   crop:[78,134,150,80],rings:[[149,166,27,23],[383,184,27,24]],
   desc:'从花心向外看，浅色细线伸进花瓣，末端收成小点。溪面花朵亮起时，先亮的也是花心。'},
  {id:'foam',tag:'卷浪',name:'花间卷浪',x:292,y:201,zoom:2.65,
   crop:[170,135,244,130],rings:[[292,201,34,54],[488,207,36,50]],
   desc:'两朵花之间，几道浅线向内打卷。画卷里，水流碰上青石，也在石旁卷起一小簇浪。'},
  {id:'wave',tag:'曲水',name:'并行曲水纹',x:242,y:126,zoom:2.30,
   crop:[124,64,236,126],rings:[[242,126,68,37],[306,282,70,29]],
   desc:'一束细线贴着花缘转弯，弯过一朵，又托起下一朵。木桥下的水线也这样成束穿行。'},
  {id:'repeat',tag:'错列',name:'隔行错开的花',x:256,y:349,zoom:1.78,
   crop:[61,134,403,215],rings:[[151,188,44,61],[381,207,44,60],[256,349,46,58]],
   desc:'从中排两朵花的空隙向下看，下一排的花补在了中间。溪湾的落花也顺着两道水线错开。'}
].map(m=>({...m,u:m.x/576,v:m.y/450}));
const STREAM_HUES = [
  {name:'绛红',hex:'#942e36',note:'锦上花瓣的深红，移到枝头和漂流的落花上。'},
  {name:'浅赭',hex:'#c39868',note:'花蕊与卷浪的浅色轮廓，在画里成了水上细碎的晨光。'},
  {name:'黛青',hex:'#295967',note:'画卷把曲线之间的暗色留给深水，让花和水线更清楚。'},
  {name:'石绿',hex:'#70965c',note:'溪岸的苔色来自画卷想象，衬出从锦上走来的红花。'}
];
const STREAM_LABELS = [
  {m:0,x:608,y:116,d:streamD(264),dx:-93,dy:-22,title:'枝头红花',sub:'五瓣围心'},
  {m:2,x:543,y:240,d:streamD(232),dx:99,dy:-18,title:'石边浪花',sub:'花间卷浪'},
  {m:3,x:415,y:292,d:streamD(288),dx:-100,dy:-54,title:'桥下水线',sub:'并行曲水'},
  {m:4,x:306,y:346,d:streamD(346),dx:99,dy:18,title:'回湾落花',sub:'隔行错列'}
];

const STREAM_PATH = [
  [646,183,26],[608,217,43],[532,249,50],[495,270,52],[450,300,55],
  [378,316,61],[308,343,69],[245,378,68],[158,413,56]
];
// Four distinct organic water channels inside the creek (main, sunlit north shallow,
// south basket-side bend, and S-weaving stone path) for multi-track blossom drift.
const STREAM_TRACKS = [
  STREAM_PATH,
  [[628,184,22],[580,206,30],[504,228,36],[448,252,40],[386,278,44],[316,302,48],[244,344,50],[178,382,46],[126,416,40]],
  [[658,194,24],[622,232,34],[566,264,40],[516,292,42],[462,320,46],[394,344,50],[328,366,52],[268,396,48],[204,424,42]],
  [[638,188,24],[594,224,34],[520,256,42],[464,274,44],[422,306,48],[354,332,52],[288,354,54],[222,388,50],[146,418,44]]
];
function _streamCR(a,b,c,d,u) {
  return b + .5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(-a+3*b-3*c+d)));
}
function streamTrackAt(trackIdx, u){
  const pts = STREAM_TRACKS[trackIdx % STREAM_TRACKS.length] || STREAM_PATH;
  const t=clamp(u)*(pts.length-1), i=min(pts.length-2,floor(t)), f=t-i;
  const a=pts[max(0,i-1)], b=pts[i], c=pts[i+1], d=pts[min(i+2,pts.length-1)];
  const at=k=>_streamCR(a[k],b[k],c[k],d[k],f);
  return {x:at(0),y:at(1),w:at(2),u};
}
function streamAt(u){ return streamTrackAt(0, u); }
const STREAM_SAMPLES=Array.from({length:481},(_,i)=>streamAt(i/480));
const STREAM_NORTH_SAMPLES=Array.from({length:241},(_,i)=>streamTrackAt(1,i/240));
const STREAM_SOUTH_SAMPLES=Array.from({length:241},(_,i)=>streamTrackAt(2,i/240));

// 小尺寸像素花和翻卷的水沫共用于开卷、行水、收景。
function streamFlower(c,x,y,r=5,lit=0,angle=0,squash=.87){
  x=round(x);y=round(y);
  if(lit>.02)pixelGlow(c,x,y,r*3,r*2,'#ffb552a1',5,1.45,lit);
  const petal=(n,dx,dy,col,scale)=>{
    const a=angle-PI/2+n*tau/5;
    oval(c,round(x+r*.6*cos(a)+dx),round(y+r*.6*sin(a)*squash+dy),
         max(1,round(r*scale)),max(1,round(r*scale*squash)),col);
  };
  for(let i=0;i<5;i++)petal(i,0,1,'#631f34',.47);
  for(let i=0;i<5;i++){
    petal(i,0,0,i%2?'#ce3445':'#e6494d',.41);
    const a=angle-PI/2+i*tau/5;
    const px=round(x+r*.73*cos(a)), py=round(y+r*.73*sin(a)*squash);
    dot(c,px-1,py-1,lit>.4?'#ffca86':'#ff8c75',r>6?2:1);
    if(r>=6)line(c,x,y,round(x+r*.48*cos(a)),round(y+r*.48*sin(a)*squash),'#ff9361');
  }
  oval(c,x,y,r>5?2:1,r>6?2:1,'#9b3435');
  dot(c,x-1,y-1,lit>.25?'#fffdbe':'#ffcf69',r>4?2:1);
  if(r>6){dot(c,x+2,y,'#ffe9a6');dot(c,x,y+2,'#ffcf69')}
}
function streamFoam(c,x,y,s=1,ink='#e6f5cc'){
  for(const [a,b,sign,r] of [[-5,1,-1,4],[1,-4,1,5],[6,3,1,3]]){
    const pts=[x+(a+sign*3)*s,y+8*s,x+(a-sign*2)*s,y+(b+4)*s];
    for(let i=0;i<=13;i++){
      const t=i/13,theta=2.42+t*6.2,rad=r*(1-.84*t)*s;
      pts.push(x+a*s+sign*rad*cos(theta),y+b*s+rad*sin(theta));
    }
    path(c,pts,ink);
  }
}
function streamScroll(){
  const mount=sheet(600,408), silk=sheet(800,460);
  for(const c of [mount,silk]){
    const w=c.canvas.width,h=c.canvas.height,wm=c===mount?60:24,hm=c===mount?16:30;
    const grain=createRng(946);
    rect(c,0,0,w,h,'#142e30');
    for(let y=0;y<h;y+=2)rect(c,0,y,w,1,'#31424066');
    for(let i=0;i<5600;i++)rect(c,grain.I(0,w),grain.I(0,h),1,grain.I(1,3),'#ffe0a51a');
    for(const y of [1,3,hm-2,h-hm+1,h-4,h-2])rect(c,0,y,w,1,'#c8955c');
    for(let x=0;x<w;x+=22)for(const y of [hm/2,h-hm/2]){
      diamond(c,x,y,3,'#a77343');diamond(c,x,y,2,'#742633');dot(c,x,y,'#ffd78d');
      for(let j=1;j<19;j++){const v=sin(j*PI/9)*2;dot(c,x+2+j,y+v,'#dfa852');dot(c,x+2+j,y-v,'#8f6743')}
    }
    for(const x of [0,w-wm]){
      for(const dx of [2,4,wm-4,wm-2])rect(c,x+dx,0,1,h,'#d2a65e');
      const mid=x+wm/2;
      for(let y=24;y<h-14;y+=38){
        const a=wm*.28;
        path(c,[mid,y-19,mid+a,y,mid,y+19,mid-a,y,mid,y-19],'#a36c40');
        if(c===mount){streamFlower(c,mid,y,7);dot(c,mid-1,y+14,'#e6b266',2)}
        else diamond(c,mid,y,4,'#c8543c');
      }
    }
  }
  // 立景底绢只含自绘边饰。即使导出时拖动视角，图版也不会混入分享图。
  rect(silk,24,22,752,407,'#163734');
  const image=new Image();
  const scroll={silk,brocade2D:mount,image,onImageReady:null};
  image.onload=()=>{
    const {x,y,w,h}=LUOHUA_WINDOW;
    mount.imageSmoothingEnabled=true;mount.imageSmoothingQuality='high';
    mount.drawImage(image,x,y,w,h);
    mount.imageSmoothingEnabled=false;
    scroll.onImageReady?.();
  };
  image.src=LUOHUA_PHOTO;
  return scroll;
}


// 一张水域轮廓同时管水色、触控和折射。陆地的岩石、灌木、竹林、木桥与前景按纵深严格分层，
// 拖动时自然拉开前中后空间层次，同时所有脚点与卷面贴合不留缝隙。
function createStreamArt(){
  const sky=sheet(1440,860), ground=card(), lake=card(), creekMask=card(), woods=card(), falls=card();
  // Granular depth-sorted bank, bamboo, stone & foreground strata (back -> front):
  const bankFar=card(), bambooFar=card(), stonesFar=card(), bambooMid=card(), bankMid=card();
  const stonesMid=card(), nearLeft=card(), nearRight=card(), stonesNear=card();
  const basket=card(), boughs=card(), front=card();
  // Bridge split into deck+piers (`bridgeDeck`, blitted smoothly along `streamD(y)` with zero stair-steps)
  // plus parametric post anchor geometry (`bridgePosts`) so vertical railing posts & handrails connect seamlessly in 3D.
  const bridgeDeck=card(), bridge=card();
  const bridgePosts={front:[],back:[]};
  const r=createRng(728235), {I,R,pick,rand}=r;
  // Route any rock/bush/tuft cleanly to its depth-matched layer based on ground contact y & side
  const bankLayerFor=(x,y)=> y<232 ? bankFar : y<326 ? bankMid : x<465 ? nearLeft : nearRight;
  const moss=['#102d30','#1c4439','#326047','#588147','#86a64c','#c0ca61','#f1df89'];
  const shade=['#0b2128','#0e3035','#18483d','#296148','#4c824d','#789947','#a1b55b'];
  const light=['#1a3b32','#345d3c','#54833e','#84a544','#acc34e','#d6df71','#f9ed9c'];
  const leaf=(c,x,y,dx,dy,a,b)=>{
    const sx=x+dx*.52,sy=y+dy*.40-1;
    poly(c,[x,y,sx-1,sy-1,x+dx,y+dy,sx+1,sy+2],a);
    line(c,x,y,sx,sy,b);
  };
  function bush(c,x,y,w,h,pal=shade,level=0){
    for(let k=0;k<14;k++){
      const a=R(0,tau),rad=sqrt(rand()),dx=cos(a)*rad,dy=sin(a)*rad;
      const xx=round(x+dx*w*.86),yy=round(y+dy*h*.8),u=round(w*R(.22,.46)),v=round(h*R(.28,.55));
      const t=clamp(round(1.4+level-dy*1.35-dx*.42+R(-.65,.65)),0,4);
      oval(c,xx,yy,u,v,pal[max(0,t-1)]);
      for(let l=0;l<u*v*.36+8;l++){
        const ang=R(0,tau),q=sqrt(rand()),vx=cos(ang)*q,vy=sin(ang)*q;
        const px=xx+vx*u, py=yy+vy*v, i=clamp(round(t-vy*1.1-vx*.42+R(-1,.72)),0,6);
        rect(c,px,py,I(1,4),I(1,2),pal[i]);
        if(rand()<.12)rect(c,px+1,py-1,2,1,pal[min(6,i+1)]);
      }
    }
  }
  function tuft(c,x,y,h,pal=shade,count=12){
    for(let k=0;k<count;k++){
      const dx=R(-1,1)*h,dy=-h*R(.45,1.15)+abs(dx)*.44;
      const j=I(1,4);leaf(c,x+I(-3,3),y,dx,dy,pal[j],pal[j+1]);
      if(k%4===0)line(c,x+dx*.5,y+dy*.45-1,x+dx,y+dy,pal[j+1]);
    }
  }
  function rock(c,x,y,w,h,sun=0,wet=false){
    const pal=sun?['#1b3535','#304b42','#506353','#807d58','#b6a46b','#d8c287']:['#10252b','#19393a','#2f4c49','#47645a','#738571','#a8a880'];
    const a=I(-4,5), left=x-w, right=x+w,ty=y-h;
    const crown=[left,y-h*.36,x-w*.61,ty+h*.14,x+a,ty,right-w*.24,ty+h*.26,right,y-h*.4,x+w*.18,ty+h*.53,x-w*.6,ty+h*.61];
    oval(c,x+2,y+1,w+4,h*.28,'#05171cb0');
    poly(c,[left-1,y-1,left+1,y-h*.42,x-w*.58,ty+h*.13,x+a,ty,x+w*.78,ty+h*.29,right+1,y-h*.32,right,y+1,x+w*.39,y+3,x-w*.78,y+2],pal[0]);
    poly(c,[left,y-2,left+2,y-h*.42,x-w*.55,ty+h*.2,x+a,ty+2,x+w*.54,ty+h*.3,x+w*.3,y-2,x-w*.34,y+1],pal[2]);
    poly(c,[x+w*.18,y-1,x+w*.26,ty+h*.38,right,y-h*.35,right-3,y,x+w*.44,y+1],pal[1]);
    poly(c,crown,pal[3]);
    poly(c,[left+2,y-h*.39,x-w*.55,ty+h*.15,x+a,ty,x+w*.22,ty+h*.1,x-w*.39,ty+h*.46],pal[4]);
    for(let k=0;k<w*.82;k++){
      const u=R(-.88,.87),px=x+w*u,py=ty+h*(.38+abs(u)*.26)+R(-.1,.24)*h;
      rect(c,px,py,I(1,5),1,pal[I(1,3)]);
    }
    if(w>15)path(c,[x-w*.42,ty+h*.48,x-w*.31,ty+h*.62,x-w*.37,y-2],pal[1]);
    for(let k=0;k<w*1.5;k++){
      const f=R(-.84,.7),sx=x+f*w,sy=ty+abs(f)*h*.39+sin(f*11)*1.4+R(-2,h*.27);
      const shades=sun?light:shade;
      rect(c,sx,sy,I(1,4),I(1,2),shades[clamp(round(3.5-(sy-ty)/h*3+R(-1.1,2.3)),1,6)]);
    }
    if(w>14)tuft(c,x+w*.31,ty+h*.25,min(12,w*.4),sun?moss:shade,7);
    if(wet){
      line(c,left-2,y+1,x-w*.54,y+3,'#87d2aa');
      rect(c,x-w*.54,y+3,w*.74,1,'#c4e3bf');rect(c,x+w*.3,y+3,w*.5,1,'#659d84');
      rect(c,right,y-1,4,1,'#c6e5c7');
    }
  }

  // 竹影随水色退入暗部。柔光跟随竹冠，卷面外不再截出几块亮色矩形。
  sky.translate(240,160);
  rect(sky,-240,-160,1440,860,ramp(sky,-110,760,['#06171e','#0c272b','#193936','#0d2b30','#07181f','#04141a']));
  glow(sky,380,118,446,270,'#70b69c55');glow(sky,361,108,260,190,'#ffe6a743');
  function bamboo(c,x,y,h,lean,base,lit,detail,foliage=true){
    const segments=max(5,round(h/21)),width=detail?I(2,4):I(2,6);
    for(let k=0;k<segments;k++){
      const f=k/segments,f2=(k+1)/segments,px=x+lean*f*f, py=y-f*h;
      const nx=x+lean*f2*f2, ny=y-h*f2, d=max(1,round(width*(1-f*.65)));
      line(c,px,py,nx,ny,base,d);
      if(detail){line(c,px-1,py,nx-1,ny,lit);rect(c,nx-d/2-1,ny,d+2,1,base)}
      if(!foliage||k<2||rand()<.32)continue;
      const side=rand()<.5?-1:1;
      const bx=nx+side*R(7,26),by=ny-R(4,11);
      line(c,nx,ny,bx,by,base);
      for(let n=0;n<6;n++){
        const a=n*.45-.82, len=R(6,23);
        leaf(c,bx+side*I(-4,5),by+I(-2,2),side*cos(a)*len,sin(a)*len*.6+6,detail&&rand()<.36?lit:base,base);
      }
    }
  }
  for(let i=0;i<82;i++){
    const x=I(-115,1090), y=I(208,480);
    bamboo(sky,x,y,y+I(70,160),I(-50,50),x>150&&x<600?'#12363346':'#071d246b','#48675055',false);
  }
  for(let j=0;j<56;j++){
    const x=I(80,540),ww=R(3,43),g=sky.createLinearGradient(x,-114,x+130,370);
    g.addColorStop(0,'#f2e6a300');g.addColorStop(.41,'#f2e6a30b');g.addColorStop(1,'#f2e6a300');
    sky.fillStyle=g;sky.beginPath();sky.moveTo(x,-120);sky.lineTo(x+ww,-120);
    sky.lineTo(x+220+ww*1.8,400);sky.lineTo(x+206,400);sky.closePath();sky.fill();
  }
  glow(sky,480,478,521,73,'#031019d4');
  for(const x of [-15,966]) glow(sky,x,217,320,420,'#03121abe');
  for(let j=0;j<236;j++)dot(sky,I(60,872),I(-18,440),pick(['#ffcf593d','#fde99544','#bde7b13b']));
  // 大画幅、分栏和竖屏都以同一底色接出画幅边缘。
  sky.resetTransform();
  rect(sky,0,0,1440,166,ramp(sky,0,166,['#07161e','#07161eab','#07161e00']));
  rect(sky,0,506,1440,354,ramp(sky,506,354,['#07161e00','#07161eeb','#07161e','#07161e']));
  for(const side of [1,-1]){
    const left=side===1?0:1440;
    const fade=sky.createLinearGradient(left,0,left+side*240,0);
    fade.addColorStop(0,'#07161e');fade.addColorStop(1,'#07161e00');
    rect(sky,side===1?0:1200,0,240,860,fade);
  }

  // 溪谷的后缘不画天际线。竹根、矮灌木和石壁落在同一块高岸。
  for(let x=188;x<786;x+=I(7,19)){
    const warm=x<510&&x>235;
    bamboo(woods,x,172+I(-8,16),I(75,143),I(-40,38),warm?'#234d3b':'#0d312f',warm?'#71934a':'#2e5a41',true);
  }
  for(let x=182;x<790;x+=16){
    const y=128+sin(x*.031)*12+cos(x*.066)*7;
    bush(woods,x,y,I(18,32),I(11,28),x>276&&x<515?moss:shade,R(-1,.2));
  }
  for(let x=191;x<777;x+=I(23,40)){
    const y=173+I(-4,13);
    rock(woods,x,y,I(22,42),I(24,49),x>296&&x<482);
  }
  // 由上游到回湾逐渐展开。两侧岸线独立起伏，不做等宽管道。
  const top=[48,396,108,364,143,353,184,308,203,302,235,315,260,299,283,268,306,259,330,239,356,240,382,227,420,220,458,203,485,194,523,186,548,160,587,155,632,165,672,162,703,180,724,216,786,247,902,342];
  const bottom=[48,456,212,475,292,444,323,412,351,392,385,398,409,376,452,370,485,362,501,344,544,328,592,317,617,295,631,277,690,255,710,226,724,216,786,177,902,118];
  const ledge=x=>curve(top,x)+3.6*sin(x*.15)+2.7*sin(x*.41)+sin(x*.86);
  const shelf=x=>curve(bottom,x)+3.7*cos(x*.12)+2*sin(x*.32)+sin(x*.74);
  rect(ground,14,141,910,310,'#142f2e');
  for(let x=42;x<925;x++){
    const a=round(ledge(x)), b=round(shelf(x));
    for(let y=147;y<434;y++){
      const sunny=clamp(1.0-abs(x-320)/245), near=min(abs(y-a),abs(y-b));
      if(y>=a&&y<=b)continue;
      const f=sin(x*.066+y*.033)+.68*sin(y*.116-x*.027)+.44*cos(x*.26+y*.135)+R(-.38,.36);
      const band=near<6?0:near<14?1:2;
      const idx=clamp(floor(band+f+sunny*1.5),0,5);
      dot(ground,x,y,(x<508?moss:shade)[idx]);
    }
    if(b<=a) continue;
    rect(creekMask,x,a,1,b-a+1,'#fff');
    const pal=['#102c32','#12403f','#174f4b','#22675b','#2f816a','#439d7b','#64b38b','#91c992','#bdd899','#e2e7b0'];
    for(let y=a;y<=b;y++){
      const edge=clamp(min(b-y,y-a)/19);
      const lit=clamp(1.2-abs((x-y*.42)-154)/215);
      const beams=.74*sin((x-y*.39)*.049)+.37*sin((x-y*.42)*.12);
      const shallows=.57*cos(.063*x+.12*y)+.45*sin(.07*y-.081*x)+.3*sin(x*.20+y*.54);
      const dapple=.4*sin(.09*x+.28*y+.8*cos(y*.98))+.28*cos(y*1.04+x*.037);
      const v=1+2.35*edge+lit*3.35+lit*beams+shallows+dapple+R(-.12,.12);
      dot(lake,x,y,pal[clamp(floor(v),0,pal.length-1)]);
    }
  }
  lake.save();
  lake.globalCompositeOperation='source-atop';
  for(let k=0;k<400;k++){
    const x=I(110,730),y=I(178,432);
    if(y>ledge(x)+23&&y<shelf(x)-19&&rand()>.12)continue;
    const w=I(2,10);
    oval(lake,x,y,w,max(1,w*.48),'#0a393b50');oval(lake,x-1,y-1,w*.76,max(1,w*.34),'#bed38444');
  }
  for(let k=0;k<2900;k++){
    const x=I(96,735),y=I(155,429);
    rect(lake,x,y,I(2,17),1,pick(['#042d3630','#d8edaf31','#b3eecc26','#58bfa532']));
  }
  for(let i=0;i<40;i++){
    const x=R(100,490),y=R(120,410);
    line(lake,x,y,x+R(20,100),y+R(90,220),'#f9e99f04',I(3,12));
  }
  glow(lake,314,341,188,93,'#e8e7943a');
  lake.restore();

  for(let i=0;i<2;i++){
    for(let x=102;x<719;x+=I(12,29)){
      const y=i?shelf(x)+I(0,6):ledge(x)+I(0,5);
      if(y>430||(x>587&&x<680&&i===0))continue;
      const sun=x<486&&x>150;
      const w=I(8,24);
      const tgt=bankLayerFor(x,y);
      rock(tgt,x,y,w,w*R(.48,1.0),sun,true);
      if(rand()>.23)tuft(tgt,x,y-w*.52,I(7,20),sun?light:moss);
    }
  }
  for(const [x,y,w,h] of [[215,240,49,34],[266,213,35,24],[228,265,16,14],[307,218,28,31],[394,207,22,22],[741,267,42,35],[707,311,39,29],[657,347,36,24],[552,399,35,20]]){
    rock(bankLayerFor(x,y),x,y,w,h,x<420);
  }
  for(let i=0;i<170;i++){
    const x=I(94,855),y=I(158,427);
    if(y>ledge(x)-14&&y<shelf(x)+23||x>325&&x<400&&y>191||x>530&&x<625&&y>276)continue;
    const warm=x<470&&x>180;
    const tgt=bankLayerFor(x,y);
    if(i%4===0)rock(tgt,x,y,I(8,23),I(8,19),warm);
    else bush(tgt,x,y,I(7,26),I(6,15),warm?moss:shade,rand()*.66);
    tuft(tgt,x,y-3,I(7,23),warm?light:moss);
  }
  // Split left bamboo grove into back (`bambooFar`, y<232) and closer foreground stalks (`bambooMid`)
  // so bamboo layers visibly separate in depth during drag.
  for(let j=0;j<18;j++){
    const bx=I(168,284), by=I(193,275);
    bamboo(by<234?bambooFar:bambooMid,bx,by,I(76,161),I(-38,35),'#154034','#73a34e',true);
  }
  for(let j=0;j<7;j++){
    const bx=I(691,775), by=I(203,282);
    bamboo(by<238?bambooFar:bankMid,bx,by,I(85,158),I(-22,21),'#113334','#3a6046',true);
  }

  // 风过竹梢，竹叶分成几束在明处转折，竹根落进苔丛。
  {
    const q=createRng(29279);
    for(const [x,y] of [[197,137],[215,92],[232,111],[248,140],[259,76],[279,93],[223,178],[214,124],[193,170],[261,160],[287,131],[252,186],[217,218]]){
      const tgt=y<145?bambooFar:bambooMid;
      for(const dir of [-1,1]){
        const endX=x+dir*q.I(17,36),endY=y-q.I(7,18);
        line(tgt,x,y,endX,endY,'#355e37',2);
        for(let n=0;n<10;n++){
          const a=q.R(-.5,1.26),len=q.I(11,24),t=q.R(.2,1.04);
          const ox=x+(endX-x)*t,oy=y+(endY-y)*t;
          const col=pickLeaf(q,n);
          leaf(tgt,ox,oy,dir*cos(a)*len,4+sin(a)*len,col[0],col[1]);
        }
      }
    }
    function pickLeaf(q,n){
      const pal=n<4?shade:moss;
      const j=q.I(1,4);
      return [pal[j],pal[min(6,j+2)]];
    }
  }
  // 三级跌水下缘渐宽，落水点沉进同一块潭面。
  for(const [x,y,w,h] of [[602,170,25,39],[674,183,31,47],[599,186,19,25],[680,197,17,30]])rock(falls,x,y,w,h,false);
  for(const [x,y,w,h] of [[646,129,17,18],[637,144,23,20],[630,160,33,28]]){
    for(let i=-w;i<=w;i++){
      const f=abs(i)/w,off=I(0,3),c=f>.83?'#2f6760':pick(['#579e83','#87bd94','#70b092','#b0cf9f']);
      line(falls,x+i,y+off,x+i-6,y+h+off,c,2);
      if(rand()>.36)line(falls,x+i-2,y+off+3,x+i-5,y+h-I(1,7),'#d1edc190');
    }
    for(let k=0;k<24;k++)oval(falls,x+R(-w,w)-5,y+h+R(-2,2),I(2,6),I(1,2),pick(['#d6ebbd','#82bc9f','#f0eabd']));
    if(y<155)rock(falls,x+9,y+h+2,14,5,0,true);
  }
  // Stream boulders separated into 3 distinct depth strata (far, mid, near) so rocks pull apart in 3D.
  for(const [x,y,w,h] of [[556,233,21,15],[573,222,10,7],[517,218,11,7],[375,331,13,9],[347,348,9,7],[244,335,19,11],[228,345,9,6],[296,408,13,7],[314,400,8,5],[186,385,15,9]]){
    const tgt=y<260?stonesFar:y<365?stonesMid:stonesNear;
    rock(tgt,x,y,w,h,x<420,true);
    for(let n=0;n<7;n++)rect(tgt,x+I(-w-7,w+2),y+I(3,7),I(1,5),1,n%2?'#f7f6cf':'#86b89c');
  }

  // 两座石基各自落在对应深度的岸层上，木桥按纵深拆成 6 段斜切切片，两端石墩严密贴合岸边。
  rock(bankFar,361,222,37,21,1);
  rock(nearRight,550,368,43,24,0);
  for(const [x,y] of [[331,193],[338,201]]){
    oval(bankFar,x,y,11,4,'#3b4c39');oval(bankFar,x-1,y-2,10,4,'#969060');
  }
  for(const [x,y] of [[567,375],[585,384],[606,392]]){
    oval(nearRight,x,y,11,4,'#3b4c39');oval(nearRight,x-1,y-2,10,4,'#969060');
  }
  const deck=t=>[358+t*192,207+t*151-sin(t*PI)*14];
  function plankAt(t,d,dy=0){const [x,y]=deck(t);return [round(x+d),round(y-.65*d+dy)]}
  const drawDeckBoth=fn=>{ fn(bridge); fn(bridgeDeck); };
  lake.save();lake.globalCompositeOperation='source-atop';
  poly(lake,[340,222,362,209,561,374,534,393],'#051f2a70');
  poly(lake,[344,224,368,211,550,374,535,386],'#1231385b');
  lake.restore();
  for(const t of [.17,.76]){
    for(const d of [-9,8]){
      const [x,y]=plankAt(t,d),h=round(16+sin(t*PI)*18);
      drawDeckBoth(g=>{
        rect(g,x-4,y,8,h,'#302226');rect(g,x-3,y,4,h-1,'#744531');
        rect(g,x-3,y,1,h-3,'#af7242');
        oval(g,x,y+h,8,2,'#163836');rect(g,x-5,y+h+1,9,1,'#abcea5');
      });
    }
  }
  const bar=(d,dy,ink,w)=>{
    for(let k=0;k<32;k++){
      const t0=k/32, t1=(k+1)/32;
      drawDeckBoth(g=>line(g,...plankAt(t0,d,dy),...plankAt(t1,d,dy),ink,w));
    }
  };
  bar(-10,5,'#341f21',8);bar(-11,4,'#83442e',3);bar(10,4,'#3a2720',7);
  for(let j=0;j<37;j++){
    const a=j/37,b=(j+.945)/37,w=I(11,13);
    const tone=j<13||j>20&&j<26;
    const plankCol=tone?pick(['#af6d3d','#b7824b','#c08d51']):pick(['#794431','#945433','#9b613e']);
    drawDeckBoth(g=>{
      poly(g,[...plankAt(a,-w),...plankAt(a,w),...plankAt(b,w),...plankAt(b,-w)],plankCol);
      line(g,...plankAt(a,-w),...plankAt(a,w),'#492426');
      line(g,...plankAt(a,-w,1),...plankAt(a,w,1),tone?'#edbd76':'#c1874d');
      line(g,...plankAt(b,-w),...plankAt(b,-w,4),'#673725',2);
      if(j%3===0)line(g,...plankAt(a+.016,-7),...plankAt(a+.016,3),'#774329');
      dot(g,...plankAt(a+.01,8),'#4a2c21',2);
    });
  }
  for(const side of [1,-1]){
    const list=side===1?bridgePosts.back:bridgePosts.front;
    let prev=null;
    for(let j=0;j<=6;j++){
      const tj=j/6, [x,y]=plankAt(tj,side*10), h=side===1?19:10;
      list.push({x,y,h,d:streamD(y)});
      rect(bridge,x-2,y-h,5,h+4,'#3a2121');rect(bridge,x-1,y-h,3,h+2,'#99553a');
      rect(bridge,x-2,y-h,1,h,'#ce8447');rect(bridge,x-3,y-h-2,7,3,'#6a3021');
      rect(bridge,x-3,y-h-2,6,1,'#ffc16c');rect(bridge,x-2,y-3,5,2,'#e7a750');
      if(prev){
        const [u,v]=prev;
        path(bridge,[u,v,(u+x)/2,(v+y-h+4)/2+3,x,y-h+4],'#542e23',side===1?3:2);
        path(bridge,[u,v-1,(u+x)/2,(v+y-h+4)/2+2,x,y-h+3],'#d89754');
      }
      prev=[x,y-h+4];
    }
  }
  for(const [x,y] of [[397,229],[422,246],[500,303]]){
    drawDeckBoth(g=>streamFlower(g,x,y,3));
  }

  // 濯锦篮连同支撑石座落在同一深度层，拖动时不打滑。
  rock(basket,631,316,43,25,1);
  const bx=628,by=298;
  oval(basket,bx,by+8,24,6,'#142122ac');
  oval(basket,bx,by,19,11,'#64361f');oval(basket,bx,by-1,18,10,'#c17f3e');
  for(let j=-16;j<17;j+=3)line(basket,bx+j,by,bx+j*.86,by+7,'#794122');
  for(let j=0;j<3;j++)path(basket,[bx-17,by+j*2,bx-6,by+3+j*2,bx+8,by+3+j*2,bx+17,by+j*2],'#e7ae52');
  oval(basket,bx,by-4,19,7,'#f1c871');oval(basket,bx,by-4,17,5,'#694021');
  poly(basket,[637,293,625,290,612,294,600,303,589,307,595,318,610,313,618,301,637,295],'#821e30');
  poly(basket,[635,292,618,293,609,302,593,308,597,314,610,310,617,299,631,296],'#ce3942');
  path(basket,[631,292,617,295,609,305,595,311],'#ff9763');
  path(basket,[613,294,614,281,620,275,630,274,639,279,644,293],'#603b25',3);
  path(basket,[612,292,614,281,620,275,630,274,639,279,643,292],'#fad789');
  for(let i=0;i<6;i++)dot(basket,600+i*3,312-i*2,'#ffcb75',2);


  // 石阶处的水脉在两级石缝间错开。
  {
    const q=createRng(6627);
    for(const [x,y,w,h] of [[648,153,14,7],[614,162,10,6],[672,168,16,9],[659,180,11,7],[595,182,7,5]]){
      oval(falls,x,y,w,h,'#244640');
      poly(falls,[x-w,y,x-w*.4,y-h,x+1,y-h-1,x+w,y-2,x+2,y+1],'#4f7962');
      rect(falls,x-w*.5,y-h,w*.9,2,'#8eaf66');
    }
    for(let n=0;n<90;n++){
      const x=q.I(590,666),y=q.I(185,194);
      rect(falls,x,y,q.I(2,7),1,q.pick(['#cceac8','#72c3ad','#96d7ba','#b7dfc9']));
    }
  }
  // 贴岸的老树。根、干、枝在同一视差层，震动只施加在树冠附近。
  const bark=['#201e28','#3f2929','#674033','#92573a','#be7949','#e9a956'];
  function limb(points){
    const pts=[];
    for(let k=0;k<points.length-1;k++){
      const a=points[max(0,k-1)],b=points[k],c=points[k+1],d=points[min(k+2,points.length-1)];
      const steps=round(hypot(c[0]-b[0],c[1]-b[1]))+1;
      for(let i=0;i<steps;i++){
        const at=j=>_streamCR(a[j],b[j],c[j],d[j],i/steps);
        pts.push([round(at(0)),round(at(1)),max(1,round(at(2)))]);
      }
    }
    for(let k=0;k<4;k++)for(const [x,y,w] of pts){
      if(w<k+1)continue;
      const rr=max(1,round(w*(1-k*.23)));
      oval(boughs,x-round(k*w*.12),y-round(k*w*.13),rr,rr,bark[k]);
    }
    for(const [x,y,w] of pts){
      if(rand()<.48)rect(boughs,x-w*.62,y-w*.72,I(1,4),1,pick([bark[4],bark[3],'#8b9045']));
      if(w>4&&rand()<.36)rect(boughs,x+I(-3,4),y+I(-4,4),I(2,5),1,bark[I(1,3)]);
      if(w>5&&rand()<.23)rect(boughs,x-w*.63,y-w*.8,3,2,pick(moss));
    }
  }
  const limbs=[
    [[762,257,16],[747,232,21],[751,205,15],[729,177,14],[731,153,11],[694,122,10],[664,115,7],[625,121,5],[596,109,3],[557,111,1]],
    [[751,211,13],[767,177,10],[761,145,8],[740,120,7],[737,86,4],[723,65,1]],
    [[740,121,6],[710,93,4],[671,87,3],[646,71,1]],
    [[694,124,6],[676,100,5],[637,91,3],[604,73,2],[583,79,1]],
    [[660,115,5],[629,135,3],[597,144,2],[585,154,1]],
    [[618,118,4],[598,98,3],[558,91,2],[514,102,1]],
    [[762,156,7],[786,130,5],[798,106,2],[817,94,1]],
    [[725,171,5],[712,180,4],[686,174,2],[666,182,1]],
    [[741,228,11],[725,245,7],[708,247,4],[689,257,1]],
    [[756,235,10],[774,241,6],[797,260,2]]
  ];
  const crowns=[[529,99,22,10],[559,90,25,12],[580,108,20,10],[611,114,32,15],[598,78,19,10],[625,86,25,13],[657,82,22,11],[687,88,25,15],[718,73,22,15],[741,84,22,14],[775,122,22,14],[804,100,21,12],[685,168,20,9],[589,143,18,9],[702,117,18,12]];
  for(const [x,y,w,h] of crowns)bush(boughs,x,y+3,w,h,['#39182a','#632037','#8c2332','#aa2c39','#c94442','#ec5752','#ff8e74']);
  limbs.forEach(limb);
  for(const [x,y,w,h] of crowns){
    for(let j=0;j<21;j++){
      const a=R(0,tau),f=sqrt(rand()),sx=x+cos(a)*w*f,sy=y+sin(a)*h*f;
      if(j%4===1)leaf(boughs,sx,sy,R(-9,9),R(-9,6),'#436439','#77a04f');
      else if(j%4===0)streamFlower(boughs,sx,sy,I(3,6),0,a);
      else for(let i=0;i<7;i++){
        rect(boughs,sx+R(-4,4),sy+R(-4,4),I(1,4),I(1,3),pick(sy>y?['#9b233b','#d33344','#6b2635']:['#e9464a','#fa6a54','#ff8f73']));
      }
    }
  }
  for(const [x,y,s] of [[608,116,10],[592,109,6],[628,92,7],[701,84,7],[562,82,6],[575,143,6],[752,79,8],[796,115,6]]){
    streamFlower(boughs,x,y,s,.45,.6,1);
  }
  for(const [x,y,w,h] of [[760,264,36,17],[729,264,25,14],[784,263,20,14],[697,271,22,12]]){
    rock(boughs,x,y,w,h,0);tuft(boughs,x-7,y-9,18);
  }
  // 桥头碎花与湿岸前景：将不同纵深的石头与灌木分配到对应深度层，避免所有近景黏在一起。
  for(let x=65;x<921;x+=I(12,25)){
    if(x>=144&&x<316)continue;
    const y=421+I(-5,8),h=I(7,23);
    rock(front,x,y,I(15,32),h,false);
    bush(front,x+6,y-3,I(9,24),h*.62,shade,-.5);
    tuft(front,x,y-5,I(11,29),moss);
  }
  for(const [x,y,w,h] of [[151,330,38,22],[180,299,36,17],[665,381,33,19],[687,350,18,11],[755,376,48,20],[825,395,44,22]]){
    const tgt=y<340?bankMid:(x<465?nearLeft:nearRight);
    bush(tgt,x,y,w,h,moss);tuft(tgt,x-9,y,29,light);
  }
  for(let i=0;i<120;i++){
    const [x,y]=pick([[308,211],[488,185],[198,283],[660,340],[830,385],[735,276],[752,364],[481,401],[612,401],[185,320]]);
    const px=x+R(-37,37),py=y+R(-11,12);
    const tgt=bankLayerFor(px,py);
    if(i%7===0)streamFlower(tgt,px,py,I(2,4));else rect(tgt,px,py,I(1,3),I(1,2),pick(['#e95353','#f7ce73','#ee8b5b','#c64047']));
  }
  // 用草叶、碎花和不同高度的枝丛压住前后岸的接缝。
  for(const [x,y,w,h] of [[219,265,29,14],[280,235,20,11],[318,180,24,13],[378,152,20,8],[429,167,27,9],[748,332,28,14],[788,303,21,18],[686,393,24,13],[719,399,32,19],[731,378,19,10],[695,303,16,12],[186,366,18,8]]){
    const pal=x<500?moss:shade;
    const tgt=bankLayerFor(x,y);
    bush(tgt,x,y,w,h,pal,.5);
    for(let i=0;i<5;i++){
      const fx=x+R(-w*.82,w*.86),fy=y+R(-h,h*.55);
      if(i%2===0)tuft(tgt,fx,fy,I(10,16),pal,7);
      dot(tgt,fx,fy-4,i%2?'#f3c275':'#ec8252',2);
    }
  }
  // 林影倒映在水域内。细碎的水平切片与溪流主纹保持不同的明度。
  lake.save();lake.globalCompositeOperation='source-atop';
  for(let y=0;y<84;y++){
    lake.globalAlpha=.29*(1-y/84);
    lake.drawImage(boughs.canvas,495,165-y,280,1,494+I(-5,5),183+y,280,1);
  }
  lake.restore();
  return {sky,ground,woods,lake,creekMask,falls,bankFar,bambooFar,stonesFar,bambooMid,bankMid,stonesMid,nearLeft,nearRight,stonesNear,bridge,bridgeDeck,bridgePosts,basket,boughs,front,crowns};
}
