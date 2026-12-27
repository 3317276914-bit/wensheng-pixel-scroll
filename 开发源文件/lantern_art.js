'use strict';
// 卷四 · 灯火丰年。织物原版、灯面字模与新灯市共用的装裱。
const LANTERN_VERSE = '千灯悬穗影，岁稔满锦城。';
const LANTERN_WINDOW = { x: 54, y: 35.85, w: 492, h: 336.3, sourceW: 1422, sourceH: 972 };

const LANTERN_MOTIFS = [
  {id:'frame',tag:'方框宫灯',name:'方框里的宫灯',x:668,y:506,zoom:2.35,thumb:200,
   crop:[498,420,340,181],rings:[[668,506,42,66],[283,506,42,66]],
   desc:'红色方框中央，一顶深色华盖压在八角灯身上，灯下收成短座。街口那盏宫灯和檐下的一排灯，都照这个轮廓来画。'},
  {id:'round',tag:'团窠圆灯',name:'团窠里的圆灯',x:475,y:318,zoom:2.3,thumb:176,
   crop:[325,238,300,160],rings:[[475,318,40,66],[865,313,40,66]],
   desc:'圆形团窠里也挂着一盏灯。蓝色灯身下垂着红白相间的竖条，像一排流苏。绸铺前转动的走马灯，取的是这一盏。'},
  {id:'tassel',tag:'灯旁垂穗',name:'灯旁两串垂饰',x:236,y:516,zoom:2.85,thumb:112,
   crop:[163,462,188,100],rings:[[236,516,14,46],[333,516,14,46]],
   desc:'宫灯两侧各垂一串饰物，上为白色花头，中间一个黄结，末端收成白色铃形。报道说灯笼锦的流苏一般由谷穗变形而来。画中银杏枝头垂着灯穗，绸铺旁还放着一束谷穗。'},
  {id:'bee',tag:'黄色小纹',name:'八角格里的黄色小纹',x:210,y:244,zoom:3.0,thumb:80,
   crop:[160,206,132,70],rings:[[210,244,24,20],[340,248,24,20]],
   desc:'八角绿格里散着几枚黄色小纹，左右张开，形似展翅的小虫。报道说灯笼锦饰以蜜蜂，但这里的黄纹是否就是蜂纹，报道没有说明，暂且存疑。'},
  {id:'grid',tag:'十字连格',name:'方灯与圆灯的连格',x:475,y:512,zoom:1.6,thumb:420,
   crop:[190,300,570,303],rings:[[475,512,30,30],[290,512,92,92],[670,518,92,95],[475,305,82,82]],
   desc:'紫色十字带把方框和团窠连在一起，交点是一枚蓝心方块。横着看是方灯，竖着看是圆灯，一盏隔一盏，长街两侧的灯也这样排下去。'}
].map(m => ({ ...m, u: m.x / 1422, v: m.y / 972 }));

const LANTERN_HUES = [
  {name:'灯红',hex:'#a62c2b',at:[600,580],note:'方框里的深红地，到长街上成了宫灯的灯面和檐下的朱漆。'},
  {name:'穗黄',hex:'#e6a83c',at:[214,248],note:'取样点落在黄色小纹上。画卷把这种暖黄给了谷穗流苏和绕灯的金蜂。'},
  {name:'连格紫',hex:'#3a2346',at:[420,512],note:'十字带的暗紫退进长街的夜色，屋瓦、远塔和街心石板都用它压暗。'},
  {name:'灯青',hex:'#4d6a96',at:[478,325],note:'团窠圆灯的蓝色灯身，到了画里是走马灯的蓝绢灯罩和青瓦上的月色。'}
];


function lanternTrim(c,y,w,h){
  const cy=y+round(h/2),amp=h*.2;
  rect(c,0,y,w,h,'#43131f');
  for(let k=2;k<h-2;k+=2)rect(c,0,y+k,w,1,'#5c1c2866');
  for(const k of [1,2,h-3,h-2])rect(c,0,y+k,w,1,k===2||k===h-3?'#a8642c':'#ecc070');
  for(let x=0;x<w;x++){
    const v=sin(x*PI/24)*amp;
    rect(c,x,round(cy+v)-1,1,2,'#c98c3e');rect(c,x,round(cy-v)-1,1,2,'#8a5a3a');
  }
  for(let x=0;x<=w;x+=48){
    rect(c,x-4,cy-round(h*.3),8,2,'#ecc070');rect(c,x-4,cy+round(h*.3)-2,8,2,'#ecc070');
    oval(c,x,cy,10,round(h*.24),'#2a0d18');oval(c,x,cy,9,round(h*.21),'#b42a22');
    oval(c,x,cy,6,round(h*.18),'#ee6a30');oval(c,x,cy,3,round(h*.13),'#ffe08c');
    for(const s of [-1,1])rect(c,x+s*13-1,cy-1,2,3,'#ffe19a');
    diamond(c,x+24,cy,8,'#2a0d18');diamond(c,x+24,cy,7,'#7a3a6a');
    diamond(c,x+24,cy,4,'#4d86c0');rect(c,x+23,cy-1,2,3,'#fff0b8');
  }
}
function lanternScroll(){
  const mount=sheet(600,408),silk=sheet(800,460);
  for(const c of [mount,silk]){
    const w=c.canvas.width,h=c.canvas.height,wm=c===mount?54:24,hm=c===mount?36:30;
    const grain=createRng(1214);
    rect(c,0,0,w,h,'#2a0f1d');
    for(let y=0;y<h;y+=2)rect(c,0,y,w,1,'#3d1a2a55');
    lanternTrim(c,0,w,hm);lanternTrim(c,h-hm,w,hm);
    for(let i=0;i<5200;i++)rect(c,grain.I(0,w),grain.I(0,h),1,grain.I(1,3),'#ffd8a018');
    for(const x of [0,w-wm]){
      if(c===silk)rect(c,x,0,wm,h,'#43131f');
      for(const dx of [2,4,wm-4,wm-2])rect(c,x+dx,0,1,h,'#d8a352');
      const mid=x+wm/2;
      for(let y=hm+24;y<h-hm-6;y+=46){
        if(c===mount)lanternLamp(c,mid,y,.62,0);
        else{oval(c,mid,y,4,5,'#a62c2b');rect(c,mid-3,y-6,6,1,'#e6a83c');rect(c,mid-3,y+5,6,1,'#e6a83c')}
      }
    }
  }
  rect(silk,24,30,752,400,'#22101d');
  {
    const {x:wx,y:wy,w:ww,h:wh}=LANTERN_WINDOW;
    rect(mount,wx,wy,ww,wh,'#4a1e2c');
    for(let ry=wy+18;ry<wy+wh-10;ry+=42){
      for(let rx=wx+22+(((round((ry-wy)/42)%2)*24));rx<wx+ww-14;rx+=48){
        poly(mount,[rx-13,ry-10,rx+13,ry-10,rx+17,ry-5,rx+17,ry+6,rx+13,ry+11,rx-13,ry+11,rx-17,ry+6,rx-17,ry-5],'#6a2e3c');
        poly(mount,[rx-11,ry-8,rx+11,ry-8,rx+14,ry-4,rx+14,ry+5,rx+11,ry+9,rx-11,ry+9,rx-14,ry+5,rx-14,ry-4],'#562432');
        dot(mount,rx,ry,'#9c5438',3);
        for(const sd of [-1,1])dot(mount,rx+sd*20,ry,'#c89244');
      }
    }
  }
  // 立景底绢只含自绘纹样。拖动视角后导出，图版也不会从地面边缘露出来。
  for(let y=42;y<418;y+=44){
    for(let x=46;x<764;x+=56){
      const ox=x+((floor(y/44)%2)*26);
      poly(silk,[ox-14,y-10,ox+14,y-10,ox+18,y-4,ox+18,y+8,ox+14,y+14,ox-14,y+14,ox-18,y+8,ox-18,y-4],'#3a182c');
      poly(silk,[ox-12,y-8,ox+12,y-8,ox+15,y-3,ox+15,y+7,ox+12,y+12,ox-12,y+12,ox-15,y+7,ox-15,y-3],'#4c1d30');
      rect(silk,ox-3,y-5,6,12,'#7a2830');rect(silk,ox-1,y-5,2,12,'#b8792e');
      for(const sd of [-1,1])dot(silk,ox+sd*22,y,'#c89a44');
    }
  }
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


// 原画坐标只用作摆放参考。桌面与手机共用同一套落脚深度和光源锚点。
const LA_K=.532, LA_KY=.50, LA_CX=835, LA_EDGE=789, LA_PAVING_END=428.85;
const LA_TOP=LA_PAVING_END-LA_KY*LA_EDGE;
const laX=u=>480+(u-LA_CX)*LA_K, laY=v=>LA_TOP+v*LA_KY;
const LA_HALF=433, LA_BACK_HALF=312;
const LANTERN_BACK=338, LANTERN_FRONT=450;
const laRatio=y=>(y-LANTERN_BACK)/(LANTERN_FRONT-LANTERN_BACK);
const laWidth=y=>LA_BACK_HALF+(LA_HALF-LA_BACK_HALF)*laRatio(y);
const laD=y=>-1+2*laRatio(y);
const laFoot=v=>laD(laY(v));
const LANTERN_BG='#070e26';
const LANTERN_BORDER=[[24,LANTERN_BACK-24],[936,LANTERN_BACK-24],[936,LANTERN_FRONT+18],[24,LANTERN_FRONT+18]];
const LA_SCENE=laStageObjects(LANTERN_OBJECTS);
const LA_INDEX=new Map(LA_SCENE.map(o=>[o.name,o]));
const laDepth=z=>z>4?laFoot(z):z;
function laDepthAt(o,u) {
  if(o.hang)return laDepthAt(LA_INDEX.get(o.hang[0]),o.hang[1]);
  if(!o.rail)return laDepth(o.z);
  const [x0,v0,x1,v1]=o.rail;
  return laDepth(v0)+(laDepth(v1)-laDepth(v0))*(u-x0)/(x1-x0);
}
function laAt(name,u,v){
  const obj=LA_INDEX.get(name);
  return {x:laX(u),y:laY(v),d:laDepthAt(obj,u)};
}
const laAnchor=id=>laAt(id,...LA_INDEX.get(id).light);
const LANTERN_ENTRY=laAnchor('entry');
const LANTERN_TASSEL_LAMP=laAnchor('tassel');
const LANTERN_SPIN=laAnchor('spin');
const LANTERN_ARCH=laAt('pagoda',879,326);
const LANTERN_WORDS=[...'五谷丰登'].map((ch,i)=>({ch,...laAnchor('word'+i)}));
const LANTERN_LABELS=[
  {m:0,...LANTERN_ENTRY,dx:61,dy:-49,title:'树下宫灯',sub:'方框宫灯'},
  {m:1,...LANTERN_SPIN,dx:50,dy:-48,title:'绸铺走马灯',sub:'团窠圆灯'},
  {m:2,...LANTERN_TASSEL_LAMP,dx:-66,dy:-44,title:'银杏垂穗',sub:'灯旁垂穗'},
  {m:3,...laAt('word3',1021,424),dx:80,dy:-57,title:'绕灯金蜂',sub:'黄色小纹（待核）'}
];


// 远天在街市之外继续延伸。织云用成对细金线勾勒，云腹只留一层很淡的赭色。
function laNightSky() {
  const skies=[],rng=createRng(41967);
  function layer(name,title,x,y,w,h){
    const ctx=sheet(w*2,h*2);
    ctx.scale(2,2);ctx.translate(-x,-y);
    skies.push({name,title,zone:'天幕',lit:ctx.canvas,x,y,w,h});
    return ctx;
  }
  laPaintNight(layer);
  let c;

  function thread(path, x1,y1,x2,y2, opacity, weight=.65) {
    const g=c.createLinearGradient(x1,y1,x2,y2);
    for (const [f,color] of [[0,'#ad5d4714'],[.19,'#e9894c75'],[.39,'#ffc175'],[.58,'#f78b44'],[.8,'#d1654199'],[1,'#9c523824']]) g.addColorStop(f,color);
    c.save(); c.globalAlpha=opacity;
    const p=new Path2D(path);
    c.fillStyle='#d975452b'; c.fill(p);
    c.lineJoin='round'; c.strokeStyle=g; c.lineWidth=weight; c.stroke(p);
    c.restore();
  }
  function cloud(x,y,k,flip,opacity) {
    c.save(); c.translate(x,y); c.scale(flip*k,k);
    glow(c,56,1,49,22,'#ff974524');
    thread('M-52 11 C-28 13 -16 -10 11 -7 C10 -18 38 -31 53 -23 C57 -27 74 -26 80 -19 C56 -22 52 -9 62 -9 C78 -10 83 -2 96 1 C115 5 126 -3 150 2 C170 7 166 10 189 12 C160 17 153 5 138 8 C104 18 113 23 78 15 C55 10 53 19 42 15 C26 8 25 12 12 16 C3 18 -6 11 -23 16 Z',-32,12,140,-32,opacity);
    thread('M-35 10 C-2 7 -1 -10 25 -2 C11 -15 47 -24 57 -22 C38 -18 33 -7 52 -6 C70 -5 72 7 95 6 C116 6 119 -3 158 6 C132 3 127 12 107 14 C75 15 71 5 55 9 C50 11 47 14 35 8 C11 0 14 16 -10 11 Z',-29,9,115,-11,opacity*.82,.54);
    thread('M-19 14 C0 4 12 5 24 8 C42 13 48 4 37 2 C29 0 33 -5 47 -3 C39 0 49 1 55 1 C65 2 68 9 92 10 C62 12 59 3 49 10 C38 18 32 9 17 11 Q8 16 -19 14',-27,10,111,-5,opacity*.7,.43);
    c.restore();
  }
  c=layer('giltWest','西侧下祥云',-58,290,266,89);
  cloud(4,335,.92,1,.95);
  c=layer('giltEast','东侧祥云',712,257,344,105);
  cloud(970,306,1.21,-1,.78);
  c=layer('giltTop','西侧上祥云',-106,238,276,87);
  cloud(-42,284,1.04,1,.38);
  c=layer('giltHigh','高空金线云',720,76,255,110);
  c.save(); c.translate(852,127); c.scale(.87,.93);
  thread('M-127 19 C-78 13 -56 16 -66 10 C-90 4 -53 -5 -21 -5 C-54 -8 -21 -32 35 -36 C-20 -23 -8 -17 24 -15 C47 -12 57 -1 26 5 C-18 14 3 29 40 23 C57 20 75 11 108 13 C65 16 59 37 32 39 C-14 43 -40 24 -13 10 C16 -5 -32 -2 -49 2 C-80 11 -13 24 -127 19',-110,6,59,-23,.47);
  c.restore();
  // 下沿的云气避开中部题诗和左下操作提示。
  for(const side of [1,-1]){
    c=layer(side===1?'giltSW':'giltSE',side===1?'卷下左云纹':'卷下右云纹',side===1?-40:427,438,580,135);
    c.save();
    c.translate(side===1?0:960,side===1?493:500);
    c.scale(side,side===1?.91:.78);
    thread('M-30 -17 C12 -26 47 -32 71 -14 C87 -4 132 -20 171 -4 C210 13 221 -2 260 15 C294 32 314 16 354 23 C395 29 429 39 503 26 C462 42 394 33 347 28 C307 25 284 38 245 20 C222 9 199 16 185 19 C145 28 203 5 168 4 C135 3 132 -9 106 -6 C35 3 90 -40 -30 -17',32,-13,429,30,.78,.88);
    thread('M52 -14 C88 6 123 -12 160 -4 C192 3 173 10 185 8 C206 6 225 2 251 16 C230 13 215 10 206 14 C186 20 157 22 176 14 C192 7 171 8 158 3 C136 -6 70 8 52 -14',67,-11,312,21,.69,.61);
    glow(c,213,9,81,16,'#ff853720');
    for(let i=0;i<870;i++){
      const x=219+rng.gaussian()*61,y=10+.148*(x-219)+rng.gaussian()*9;
      c.globalAlpha=rng.R(.03,.58); c.fillStyle='#fcb476';c.fillRect(x,y,.5,.5);
    }
    c.restore();
  }
  return laPixelSky(skies);
}

// 锦边按半个像素落针，牡丹与菱花交替。两端为同一只金轴头的镜像。
function laBrocade() {
  const width=round(LA_HALF*4), c=sheet(width,49), r=createRng(876);
  const mid=width/2;
  const gold=['#8c3721','#c66a28','#f4a740','#ffd275','#fff2ab'];
  const base=c.createLinearGradient(0,0,0,48);
  for(const [p,col] of [[0,'#37152a'],[.12,'#ad2420'],[.42,'#99161b'],[.67,'#811423'],[.92,'#4b0e23'],[1,'#230d21']]) base.addColorStop(p,col);
  rect(c,0,0,width,49,base);
  for(let i=0;i<12100;i++)rect(c,r.I(0,width-1),r.I(3,45),r.I(1,3),1,r.pick(['#ff9b4b2a','#35112333','#ffcd4440']));
  for(const [y,h,col] of [[0,2,'#451223'],[2,1,'#ffc668'],[3,2,'#c87838'],[5,1,'#fff0a1'],[6,1,'#62231b'],[9,1,'#ea913d'],[35,1,'#ef9340'],[38,1,'#6f2719'],[39,1,'#f7a93f'],[40,1,'#ffe69a'],[41,2,'#9d4624'],[45,1,'#7a3026']])rect(c,0,y,width,h,col);
  for(let x=1;x<width-6;x+=6) {
    rect(c,x,6,2,2,gold[1]); rect(c,x+1,7,2,1,gold[3]);
    rect(c,x,37,2,1,gold[1]); rect(c,x+1,36,2,1,gold[2]);
  }
  function petal(x,y,angle,len,rad,light) {
    const cs=cos(angle),sn=sin(angle);
    for(let i=0;i<len;i++) {
      const a=sin(PI*(i+.32)/len), h=round(rad*a**.64);
      for(let j=-h;j<=h;j++){
        const edge=abs(j)===h||i===len-1, tone=clamp(round(1.3+light+1.8*i/len-.32*j+r.R(-.6,.5)),0,4);
        rect(c,round(x+cs*i-sn*j),round(y+(sn*i+cs*j)*.66),2,1,gold[edge?min(4,tone+1):tone]);
      }
    }
  }
  const unit=(width-36)/26;
  for(let k=-13;k<=13;k++){
    const x=round(mid+k*unit), y=22;
    for (const sd of [-1,1]) {
      for(let i=13;i<unit*.5+1;i++){
        const yy=round(y+sin((i-13)*.27)*3.8*(k%2?-1:1));
        rect(c,round(x+sd*i),yy,2,2,gold[r.I(1,3)]);
      }
      for(const sy of [-1,1])petal(x+sd*16,y+sy*2,atan2(sy,sd*1.45),11,2,-.7);
      rect(c,x+sd*29,y-1,2,2,gold[3]);
    }
    if(k%2===0) {
      for(let j=0;j<8;j++)petal(x,y,j*tau/8,j%2?13:15,3.5,.12);
      oval(c,x,y,6,4,'#b6401a'); oval(c,x,y,4,3,'#f98920');
      rect(c,x-2,y-1,4,3,'#fff6b5');
    } else {
      for(const sz of [12,10,8,6,4]) {
        const col=({12:'#a34422',10:'#fdbd57',8:'#d34622',6:'#ef8745',4:'#ffe693'})[sz];
        poly(c,[x-1.2*sz,y,x,y-.79*sz,x+1.2*sz,y,x,y+.79*sz],col);
      }
      rect(c,x-1,y-1,3,3,'#ab3923');
      for(const side of [-1,1])rect(c,x+side*8-2,y-2,4,4,'#f8d372');
    }
  }
  for(let x=0;x<width;x+=2){
    const shine=sin(x*.012)**8*.13+.04;
    c.globalAlpha=shine;
    rect(c,x,2,2,40,'#fff093');
  }
  c.globalAlpha=1;
  const cap=sheet(54,54);
  const rings=[[26,'#341527'],[24,'#67211a'],[23,'#ffb64c'],[21,'#f8dc75'],[19,'#ac4620'],[16,'#78241d'],[14,'#f5922c'],[12,'#ffd477'],[10,'#97311a'],[7,'#642218'],[5,'#ffc658']];
  for(const [rad,col] of rings) {
    const oct=[];
    for(let j=0;j<8;j++){
      const a=(j+.5)*PI/4;
      oct.push(round(27+rad*cos(a)),round(27+rad*sin(a)));
    }
    poly(cap,oct,col);
    if(rad===19||rad===10) {
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        line(cap,27+(rad-3)*cos(a),27+(rad-3)*sin(a),27+rad*cos(a),27+rad*sin(a),j<4?'#c46b28':'#ffc356',2);
      }
    }
    if(rad===23||rad===12)line(cap,27-rad*.38,27-rad*.92,27+rad*.38,27-rad*.92,'#ffedaa',2);
  }
  rect(cap,24,23,5,3,'#fff2ac');
  return {face:c.canvas,cap:cap.canvas};
}

// 走马灯沿用原画木架，只让灯纸内侧的剪影转动。
function laSilkLantern(){
  const steed=new Path2D('M-9 -1 Q-11 -5 -15 -3 L-12 -2 -16 0 Q-13 1 -10 -1 L-8 1 -12 6 -9 10 -7 10 -9 7 -5 4 -8 9 -6 10 -3 5 3 5 8 9 11 9 7 5 10 4 12 6 13 5 10 2 6 2 8 -3 12 -2 13 -4 10 -7 9 -10 8 -8 6 -10 6 -7 1 -4 4 -4 1 -1 -5 -2 Z');
  return (c,angle,light)=>{
    c.save();
    c.translate(0,-3);
    c.beginPath();c.rect(-19,-15,39,30);c.clip();
    for(const off of [PI,0]){
      const t=angle+off;
      for(let i=0;i<3;i++){
        const a=t+i*tau/3;
        if(cos(a)<0)continue;
        c.save();c.translate(round(25*sin(a)),off?-1:1);
        c.scale((off?.62:.93)*(.6+.4*cos(a)),off?.6:.85);
        c.fillStyle=off?'#bd470c94':'#7b180de6';c.fill(steed);c.restore();
      }
    }
    c.restore();

    if(light>0){c.save();c.globalAlpha=light;glow(c,-3,-1,28,24,'#ffb32935');c.restore();}
  };
}

// 较厚的纸片在翻折时有窄窄的一道切边。只从这件物品本身的轮廓取样。
const LA_PAPER=new Set(['pineSlope','theatre','tower','hall','pagoda','railing',
  'wShop3','wShop2','west','eShop3','eShop2','east','tree','crown','bough','garden',
  'fruitCase','silkCase','eBoxFar','grain','peonyE','peonyW','entry','spin','rockMain']);
function laPaperMaterial(sprite){
  const cut=colour=>{
    const c=sheet(sprite.width,sprite.height);
    c.drawImage(sprite,0,0);c.globalCompositeOperation='source-in';
    c.fillStyle=colour;c.fillRect(0,0,c.canvas.width,c.canvas.height);
    return c.canvas;
  };
  return {edge:cut('#f5b95c'),shade:cut('#130d23')};
}
// 每一张 PNG 仅包含一件物品及其在相邻景片后方的遮挡余量。
// 初始色只压低灯纸和内檐亮度，保留银杏、瓦面、锦屏和地面的颜色。
async function laPreparePlane(spec,pixels,stage) {
  const {src,...o}=spec;
  let material;
  if(o.stagePart)material=stage.material(o);
  else{
    const image=new Image();
    image.src=src;
    try{await image.decode();}
    catch{throw Error('卷四图层未能载入 '+o.name);}
    material=pixels.material(o,image);
  }
  const {lit,box}=material;
  if(o.place)box.splice(0,4,...o.place.map(n=>n/LA_GRID));
  else if(o.move){
    box[0]+=round(o.move[0]*LA_K*LA_GRID)/LA_GRID;
    box[1]+=round(o.move[1]*LA_KY*LA_GRID)/LA_GRID;
  }
  let dusk=null;
  if(o.phase>=0&&!o.curtain&&o.name!=='stageShade'){
    const {width:w,height:h}=lit, c=sheet(w,h);
    c.drawImage(lit,0,0);
    const frame=c.getImageData(0,0,w,h),rgba=frame.data;
    const density=o.word!==undefined ? .61 : o.light ? .44 : o.ground ? .055 :
      o.zone==='古树'||o.zone==='树下' ? .08 : o.zone==='山寺' ? .12 : .23;
    for(let i=0;i<rgba.length;i+=4){
      if(!rgba[i+3])continue;
      const hot=clamp((rgba[i]-rgba[i+2]+24)/132);
      const k=density*(.17+.83*hot);
      rgba[i]+=k*(23-rgba[i]);
      rgba[i+1]+=k*(23-rgba[i+1]);
      rgba[i+2]+=k*(53-rgba[i+2]);
    }
    c.putImageData(frame,0,0);
    dusk=c.canvas;
  }
  const paper=LA_PAPER.has(o.name)?laPaperMaterial(lit):null;
  return {...o,lit,dusk,paper,box,d:o.stagePart?o.z:laDepthAt(o,o.x0+o.w*.5)};
}
function createLanternArt(){
  const pixels=makeLanternPixels();
  const art={pixels,stage:makeLanternStage(),skies:laNightSky(),flight:laSkyLanterns(),trim:laBrocade(),spinner:laSilkLantern(),planes:null};
  art.fireworks=laFireworks(art.skies);
  art.clouds=laCloudPainter(art.skies);
  art.brocade=laFlyingBrocade();
  art.ready=Promise.all(LA_SCENE.map(p=>laPreparePlane(p,pixels,art.stage))).then(planes=>{
    art.stack=art.brocade.stack(art.flight.stack(planes));
    art.planes=planes;
  });
  return art;
}
