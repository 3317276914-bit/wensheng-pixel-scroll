'use strict';

// 临江锦馆。读锦区与织坊沿经纬两个方向延伸，窗前书案、中央主展厅、
// 东侧织坊和水边低台各有标高。所有展品都摆在地面坐标中。
function createPavilion(engine,OBJ,silk,state,space=createTerrace(engine,state)){
const {view,pick,face,cube,up,left,right,bar,spot,ball,lathe,shade,shine,marker,
       expose,emit,lighting,sockets:effects}=space;
const {positions,tone,mix,begin,present,pixel}=engine;
const river=createWaterside(engine,OBJ,state);
const stopIds=[OBJ.VITRINE,OBJ.PEDESTAL_2,OBJ.PEDESTAL_3,OBJ.PEDESTAL_4,OBJ.PEDESTAL_5,OBJ.PEDESTAL_6];
const catSite=[202,315,18];
const displayLamp=[256,104,49.3];
const ice=()=>state.mood===4;
const walnut=[0xae7653,0x503137,0x804632],oak=[0xe6ac71,0x976047,0xc17e52],
  honey=[0xf4bd73,0xb86c44,0xe69050],rose=[0xab4e34,0x5b2129,0x862d2c],
  ink=[0x673c3a,0x35202c,0x4a2530],brass=[0xffda81,0xa85e32,0xde8d3d],
  lacquer=[0xc55938,0x6e2228,0x98362b],jade=[0x6ba294,0x1d404a,0x335b57],
  celadon=[0xc3dbb5,0x65867b,0x80b498];
const palette={walnut,oak,honey,rose,ink,brass,lacquer,jade,celadon};

// Align a panel to a left or right bay. q runs along the wall, n into the room.
function frame(axis){
  const north=axis==='north';
  const xyz=(n,q,z)=>north?[q,n,z]:[n,q,z];
  const timber=(n,q,z,d,w,h,c)=>cube(...xyz(n,q,z),north?w:d,north?d:w,h,c);
  const surface=(n,q,z,w,h,c)=>north?left(q,n,z,w,h,c):right(n,q,z,w,h,c);
  return {xyz,timber,surface};
}
// 沿长边排板。每块板的榫缝、木结和纤维在木材坐标中连续。
function plank(twist,shade,across=11,offset=0){
  const warm=[.018,.075,-.014,.095,-.065,.04,-.023,.072,.022,-.046,.055];
  return (f,g,x,y)=>{
    const u=x*.5+y,v=y-x*.5;
    const t=(twist?u:v)+720+offset,l=(twist?v:u)+600;
    const board=floor(t/across),len=70+(board*31)%23;
    const j=l+board*37,end=j%len,pos=t%across,id=board*13+floor(j/len)*7;
    const k=warm[id%warm.length];
    if(pos<1)return tone(shade,k-.236);
    if(pos<1.75)return tone(shade,k+.162);
    if(end<1)return tone(shade,k-.17);
    if(end<2)return tone(shade,k+.09);
    const dx=(end-15-id%43)*.22,dy=pos-3-id%5;
    const knot=id%4===0?clamp(1-(dx*dx+dy*dy)*.075):0;
    const flow=pos+.37*sin(l*.063+board*7)+.19*sin(l*.134+id)+knot*dy*.97;
    const fiber=sin(flow*3.67+id*5.61),fade=sin(l*.085+board*7);
    let v0=k+.027*fiber+.026*cos(flow*.95)+.015*fade;
    if(fiber>.84&&fade>-.28)v0+=.045;
    if(fiber<-.81&&fade<.51)v0-=.057;
    if(knot>.89)v0-=.24;
    else if(knot>.62)v0+=.07;
    else if(knot>.46)v0-=.1;
    return tone(shade,v0);
  };
}
function platform(x,y,w,d,z,wood,twist=false,foundation=-9){
  cube(x,y,foundation,w,d,z-foundation-2,ink);
  const skirt=(width,h)=>(a,b)=>{
    const d=a*width,t=b*h,f=d%15;
    if(t<1.2||h-t<1.1)return 0x4c2930;
    if(t<2.15)return 0xa76642;
    if(h-t<2.3)return 0x92563c;
    if(f<1.4)return 0x4d2b30;
    if(f<2.38)return 0x9b5740;
    if(d%60<4.8){
      if(abs(t-h*.5)<1.2&&d%60>2.7)return 0xe2a558;
      return 0x663536;
    }
    return tone(h>18?0x82452e:0x703735,.024*cos(d*2.5+b*2)-.084*b);
  };
  const h=z-foundation-6;
  right(x+w+.1,y,foundation+2,d,h,skirt(d,h));
  left(x,y+d+.1,foundation+2,w,h,skirt(w,h));
  cube(x-.25,y-.25,z-4,w+.5,d+.5,2,walnut);
  space.material(1);
  cube(x-.5,y-.5,z-2,w+1,d+1,2,[plank(twist,wood),0x9f5234,0xce7545]);
  space.material();
  for(const end of [false,true]){
    const start=[x+w,y+d,z+.2];
    bar(start,[end?x:x+w,end?y+d:y,z+.2],0xefab64);
  }
}
function steps(x,y,w,n,z0,z1,alongV){
  const h=(z1-z0)/n;
  for(let j=0;j<n;j++){
    const u=x+(alongV?0:j*7),v=y+(alongV?j*7:0);
    const a=alongV?w:7,d=alongV?7:w,l=z0+(j+1)*h;
    cube(u,v,0,a,d,l-1.2,walnut);
    space.material(1);
    cube(u-.5,v-.5,l-1.5,a+1,d+1,1.5,[plank(!alongV,0xde9556,13,j*2),0x984832,0xad5e39]);
    space.material();
    bar([u+a,v+d,l+.1],[alongV?u:u+a,alongV?v+d:v,l+.1],0xffbf71);
  }
}
function rail(x,y,z,len,alongV,count=3,exterior=false){
  const {xyz,timber:T}=frame(alongV?'west':'north');
  const n=alongV?x:y,start=alongV?y:x;
  const metal=[0x8b7965,0x332c35,0x484046];
  if(exterior)expose(3);
  for(let j=0;j<2;j++)T(n-.6,start,z+4+j*6,1.2,len,1.2,metal);
  for(let j=0;j<=count;j++){
    const t=start+j*len/count;
    T(n-1.1,t-1,z,2.2,2,14,metal);
    T(n-1.5,t-1.5,z+1,3,3,1,walnut);
    T(n-1.25,t-1.25,z+12,2.5,2.5,1,brass);
  }
  T(n-1.9,start-1,z+13,3.8,len+2,2.3,walnut);
  if(exterior&&ice())T(n-1.6,start-1,z+15.4,3.1,len+2,1.6,[0xe1eeff,0x8fa5ce,0xb5cbea]);
  expose();
}
// A single rectangular slab establishes the silhouette. The gallery, loom
// and reading platforms change height only inside its two uninterrupted edges.
const floorSize={x:416,y:368};
function floorPlan(){
  const {x,y}=floorSize;
  platform(-2,-2,x+2,y+2,9,0xc28758);
  // The loom and library have short internal stairs. The outer slab is uncut.
  platform(175,-2,x-175,106,34,0xb98457,true,9);
  steps(140,26,53,5,9,34,false);
  steps(262,104,49,5,34,9,true);
  rail(175,2,34,21,true,1);rail(175,82,34,22,true,1);
  rail(175,104,34,displayLamp[0]-175,false,4);rail(317,104,34,95,false,4);
  rail(x-4,5,34,98,true,4,true);
  platform(1,142,71,158,18,0xc79267,true,9);
  steps(72,185,57,2,18,9,false);
  rail(1,300,9,67,true,3,true);
  rail(x-3,106,9,132,true,6,true);
  shade(175,3,9,x-175,101,15,.59);shade(2,143,9,70,157,13,.57);
  shade(0,0,9,175,6,24,.55);shade(0,0,9,7,145,19,.54);
  shade(175,0,34,x-175,6,19,.62);
}

// A timber-lined gallery and a taller loom studio. The wall cut meets the
// clerestory at the rear corner. A thin cap catches snow above the window.
function wing(axis,start,end,top,base,color,studio=false){
  const {timber:T,surface:F}=frame(axis),width=end-start;
  const edge=[0x9d5c48,0x522c33,0x633435];
  const pine=[0xab7759,0x714138,0x91543a];
  T(-9,start-1,base-10,9,width+2,top-base+10,edge);
  F(.15,start,base,width,top-base,(f,g)=>{
    const h=g*(top-base),u=f*width;
    const fade=clamp((top-base-h-3)/16)*clamp(u/8)*clamp((width-u)/7);
    if(h<=14){
      const wood=studio?0x6b4438:0x9e6243;
      return h<2||h>13?0x5e3a32:u%7<1?tone(wood,-.21):u%7<2?tone(wood,.12):wood;
    }
    const linen=studio&&u<83?u%5<1?0x926343:u%5<3?0xbf8559:0xaa714e:color;
    const grain=sin(floor(h)*87.15+floor(u)*14.16)*.013+.011*cos(u*.24+h*.04);
    return mix(linen,0x482738,.23*(1-fade)+.046*g+grain);
  });
  T(.2,start,base+13.5,1.5,width,1.75,pine);
  T(-1,start,top-7,3.5,width,5,edge);
  T(-10,start-1,top-1,13,width+2,4,edge);
  T(-10,start-1,top+2,13,width+2,1,[0xad6d54,0x815244,0x905442]);
  T(2.7,start,top-4.5,.9,width,1,[0xc68954,0x985639,0xb27948]);
  for(const q of [start,end]){
    T(-9,q-2,base-9,12,4,top-base+11,edge);
    T(2,q-1,base,1.5,2,top-base-7,pine);
    for(const level of [base+5,top-10])T(2,q-2,level,1.8,4,1.8,brass);
  }
  if(ice()){
    expose(3);
    for(let i=0;i<width;i++){
      const h=1.3+sin(i*.24)*.33+.41*cos(i*.8);
      T(-10,start+i,top+3,8+sin(i*.47),1,h,[0xe4eeff,0x9aaac6,0xabb6dc]);
    }
    expose();
  }
}
function windowBay(axis,q,z,w,h,panorama,west){
  const {xyz,timber:T,surface:F}=frame(axis);
  const dark=[0x84553e,0x482733,0x573637],sun=[0xe3b986,0x8e5745,0xbb865b];
  pick(OBJ.WINDOW,...(west?xyz(4,q+w*.47,z+h*.48):[]));
  T(.3,q-2,z-2,2.1,w+4,h+4,dark);
  // Bronze sash. The tall west window has a three-centred arch and a fanlight.
  const open=(a,b,inset=0)=>{
    const v=(1-b)*h;
    if(v>=20)return true;
    const u=(a-.5)*w;
    return (u/(w*.5-inset))**2+((20-v)/(20-inset))**2<=1;
  };
  F(2.6,q,z,w,h,(a,b)=>{
    if(!west||open(a,b))return 0x593a31;
    return open(a,b,-2.2)?0xb97a4c:0xd99c6f;
  });
  expose(1);
  F(2.9,q+1,z+1,w-2,h-2,(a,b,x,y)=>{
    if(west&&!open(a,b,.6))return null;
    const col=panorama(x,y,west);
    const stripe=(x+y*.41)%57;
    return mix(col,0xfff8e0,stripe<2?.072:stripe<8?.033:.008);
  });
  expose();
  // Projected mullions, sill and a rolled linen blind.
  lighting.openBay(axis,q+1,z+1,w-2,h-2,west?open:null);
  const stops=west?[.21,.62,.84]:[.33,.65];
  for(const f of stops){
    const barHeight=west?h-20+18*sqrt(1-(f*2-1)**2):h;
    T(3,q+w*f-1,z,2.1,2,barHeight,dark);
    T(5,q+w*f-.27,z,.7,.65,barHeight,sun);
  }
  for(const k of [0,w-2])T(2.6,q+k,z,2,2,west?h-12:h,walnut);
  const y=west?z+h-14:z+h-18;
  T(3,q,y,2.4,w,1.9,dark);
  T(4,q,y+.2,1,w,.8,sun);
  T(.3,q-2,z-2.8,9,w+4,3.5,oak);
  T(1,q-2,z,9,w+4,1.1,honey);
  if(!west){
    for(let j=0;j<5;j++)T(3,q,z+h-2*j-1.5,3,w,1.65,[0xffdc9e,0xba8258,0xddab71]);
    for(let v of [.12,.89]){
      bar(xyz(6,q+w*v,z+h),xyz(6,q+w*v,z+h-18),0x704330);
      ball(...xyz(6,q+w*v,z+h-18),1.3,1.7,0xc59356);
    }
  }else{
    lighting.linen(true);
    for(const side of [-1,1]){
      const start=side>0?q+w:q;
      for(let l=-7;l<=h-1;l++){
        const t=l/h,j=side===1?1.05:.82,span=j*(5+18*(t-.29)**2+8*max(0,t-.6)+2.2*clamp(.24-t)*4);
        for(let i=0;i<=span;i++){
          const u=start+side*(2.7-i+sin(t*3.1)*1.4);
          const n=5.5+1.25*sin(i*1.36-t*.63);
          const fold=.55+.27*sin(i*1.19+t*2.5)+.095*cos(i*3.5);
          let c=mix(0xb28273,0xfff1cf,fold);
          const hem=-4.6+sin(i*1.39)*1.1+3.3*(i/span)**2;
          if(i>span-1||l<hem+1)c=0xffcf8b;
          if(l>=hem)T(n,u,z+l,1.2,1.2,1.39,[c,c,c]);
        }
      }
      const a=z+h*.26;
      T(7,start-3.8,a,2,8,2.2,brass);
      bar(xyz(8,start,a),xyz(10,start-5*side,a-8),0xc77f46);
      ball(...xyz(10,start-5*side,a-8),1.4,1.6,0xfaca68);
    }
    lighting.linen(false);
    for(const [s,n] of [[72,7],[77,5.4],[111,7.3]]){
      const tip=xyz(n,s,z+1.42);
      bar(tip,xyz(n+1.6,s-1.7,z+1.44),0xbb324b);
      spot(...xyz(n+.6,s,z+1.63),0xff9c9b,2);
    }
  }
  lighting.closeBay();
  pick();
}
function shell(view){
  wing('west',-9,167,122,9,0xeed3ae);
  wing('west',167,300,111,18,0x577775);
  wing('north',0,175,122,9,0xebc3a5);
  wing('north',175,414,151,34,0xe9c491,true);
  windowBay('west',9,32,150,80,view,true);
  windowBay('north',261,64,137,74,view,false);
}

// 柱头固定灯。两盏悬灯另按悬点和穗线的偏角绘制。
function lantern(u,v,z,r,on,paper=true){
  const light=paper?0xffea88:0xffb335;
  const color=(f,h)=>{
    const q=abs(f);
    const body=on?mix(light,paper?0xd86d27:0xca3223,q*q*.84):mix(0x964133,0x4f2531,q);
    return abs(sin(f*10))>.93?tone(body,-.12):body;
  };
  const a=r*(paper?1.25:1);
  lathe(u,v,z,[0,r*.7,1,r*.76,2,r*.75],[0x793c2e,0xb67235,0x562730]);
  emit(on?(paper?1:2):-1);
  lathe(u,v,z+1.7,[0,r*.62,a*.42,r*.95,a*1.68,r*.95,2*a,r*.6],[color,color,color,0xdca04e]);
  emit();
  lathe(u,v,z+1.7+2*a,[0,r*.71,1.6,r*.77,2,r*.53],[0x76362c,0xb5682c,0x653428]);
  shade(u-r,v-r,z,2*r,2*r,6,.6);
  if(on){
    shine(u,v,z+a+2,r*14,.93,paper?'lantern':'silk',r);
    marker('light',u,v,z+a+2,round(r*2.24));
  }
}
const exhibits=createExhibits(engine,space,river,OBJ,silk,state,
  {frame,palette,lantern,stopIds,catSite,displayLamp});
function bake(){
  const image=river.openView();
  space.begin();
  river.bamboo();
  floorPlan();
  shell(image);
  exhibits();
  river.plum(...view(14,343,25));
  const {x,y}=floorSize;
  space.finish([view(-2,y,-9),view(x,y,-9),view(x,-2,-9)]);
}
// 守馆小三花。每格对应展馆画布上的一个像素，边缘、花斑和五官分别配色。
// 各部件共享爪垫上的落点，头抬起时露出胸毛、红绳和小铜铃。
const catInk={
  x:0x422132,d:0x743436,l:0xb9653f,s:0xd78960,b:0xf0b67f,
  w:0xffdda5,W:0xffedc5,F:0xfff9df,c:0xfffef4,
  o:0xc85527,O:0xed762b,a:0xffa340,A:0xffcf6e,
  k:0x322234,K:0x493344,u:0x6e4953,U:0x9f6860,
  e:0xab3b45,p:0xf27271,P:0xffaf8e,i:0x281832,
  h:0x385457,g:0x517c69,G:0xaed780,t:0x854127,r:0x762231,
  y:0xffc539,H:0xfff8a6,R:0xd3322b
};
const catSprites={
  head: [
    '...........lllldddd..........',
    '........lAAAAAwwuUuuK........',
    '......laaaAOaAWwuuKuuKk......',
    '.....laaOOoOAWFWwKuKKKKk.....',
    '....lAOooOoaWFFFFwKuuKkkk....',
    '...laOooOOaWFFFFFFwKKuKukk...',
    '...aOoOAaaWFFFFFFFFwKKKUKko..',
    '..lAOaaOaWFFFFFFFFFFwuKKKuk..',
    '..lAAOaWWFFFFFFFFFFFFwKKKKux.',
    '...lOaWWFFFFFFFFFFFFFWwKKKkx.',
    '.lAOaaWWFFFFFFFFFFFFFFWwKukx.',
    '.laaWWFFFFFFFFFFFFFFFFWwwwbkx',
    '..lWWWFFFFFFFFFFFFFFFFWwWbbx.',
    'lAWWWWWWWWFFFFFFFFFWWWWWwwwbx',
    '.lWWWWWWWWWWWFFFWWWWWWWwwbbx.',
    'lwWWWWWWWWWWWWWWWWWWWWWwwbbbx',
    '.lwWWWWWWWWWWWWWWWWWWWwwbbbx.',
    '..lbwwwwWWWWWWWWWWWWwwwbbbx..',
    '....lbbwwwwWWWWWWwwwbbssdx...',
    '......ldsbbbwwwwbbbsdddx.....',
    '.........ddllssssdd..........'
  ],
  leftEar: [
    '..dd.......',
    '.lAAd......',
    '.lAaald....',
    '.lAePaad...',
    '.lAepPaad..',
    '.lApPpPOol.',
    '.lAPPPbOoOa',
    '.lapPAaaOoO',
    'laAwAOOOOoo',
    'laaaOOOoOo.'
  ],
  rightEar: [
    '........kk.',
    '......kUUx.',
    '.....kUuKx.',
    '....kUuePx.',
    '...kUKePPx.',
    '..kUKepPpk.',
    '.kUKKPppuk.',
    'kUKKUbPpuk.',
    'uKukKuuKKx.',
    'KKKukKKKkx.'
  ],
  body: [
    '..............ddxxxxxxxd',
    '...........dlAAAAAAaaaaOdd',
    '........ddwAAaaAaaOOOOOOOodd',
    '......duUUuwWaaOOOOOOoOOoooox',
    '....duUuuKuwAAOoooOOooOoOOOood',
    '...lUuuKKKUKAwAOoooooOooOOOaOod',
    '..dUuKKKKKKKuWaaOoooooooOOooOoox',
    '.dUuKKKKKkKKKuWAaaaOOoOOOooooooox',
    'duKKKukKKkkKuuWWwaaaAOoooooodoooox',
    'xKKKuuKkkkkKKWwWWWwAaaaAAooxKKKoodx',
    'xKkuuKKkkkKUwWWFFFFWWaaaooKuKKKkKox',
    'xuKuKKKkkkuwwWFFFFFFFFWWwuKKKkukKkx',
    'xKkKuuKKuwWwwWFFFFFWWWwwKKKKKKkKKkx',
    'xkuKuwwwWWwwWWWWWWWWwwwwbKuKKkkKKkx',
    'xkuUwWWWWwwwwWWWWWWwwbwsbbkKkkkKukx',
    'dbWFFWWwwwwwwWWWWwwwbbsbbkkkKKKukx',
    'lwWWWWwwwwwwwwwbbwwbbssssbkKKKUkx',
    'dbbwwwwbbbwbbwwwbbbbssslllsKKukx',
    '.dsbbbbbsbbsssssbsslllddlluukx',
    '..ldsssssbsssslllldllldddxxx',
    '...dllssssllllllddlldddxxx',
    '.....dddlllllllllllddxxx',
    '........xdxxxxxxddxxx'
  ],
  paw: [
    '..ldlld...',
    '.lAWWWwd..',
    'lAFFFWWwd.',
    'lWWWWWWwbx',
    'lbwbwbwwbx',
    '.lsbbbsbx.',
    '..ldssdx..',
    '...xxxx...'
  ],
  belly: [
    '......UAwwwwbsl..',
    '....UwWWWWWWWwbs.',
    '...uWFFFFFFWWWwb.',
    '..wWFFFFFFFFWwwbb',
    '.bWFFFFFFFWWWWWwb',
    'bWFFFFFFWWWWWWwbb',
    'wwWWWWWWWWWWwwbs.',
    'bwwwwWWWWwwbbss..',
    'sbbbbbwwbbbbsl...'
  ],
  sleepyPaw: [
    '...lwwl....',
    '.lwWPPWwl..',
    'lwppWWppWl.',
    'bWppWWppWw.',
    'bWWWppWWWb.',
    'lWwppppWbs.',
    '.lwppppWsl.',
    '.lwwwbwbld.',
    '..lsbbbd...',
    '....ddd....'
  ],
  tail: [
    '......................kk...',
    '.....................kUuk..',
    '....................kuuuKk.',
    '....................kuKKKk.',
    '..................dkUKKKkk.',
    '................dAaauKKkkx.',
    '..............dOOOAaaKKkux.',
    '...........kudAOOOaAOkukx..',
    '.......dduuUUKooOOOookkx...',
    '....ddAbOauuKKKOOOookkx....',
    '..ldAAaaOOaKKKkoooookx.....',
    '.lAWWwaaOOOkkkkooooxx......',
    'lAWWWWwaOOokkkkxxxx........',
    'lwwwwwbaoodxxxx............',
    '.lsbbbbxxxx................',
    '..ddddd....................'
  ],
  chest: [
    '.........ddd.......',
    '.....dlbWWbll......',
    '....dwWWWWwwwl.....',
    '...dwWFFFWWwwbd....',
    '..dwwWWWWWwwbbdl...',
    '.lbwwWWWWwwbbbbbds.',
    '.lwwwwwwwbbbbbbbsss',
    'lswwwwwwbbbbbbbssss',
    'lbwwwwwbbbsbbbslll.',
    'dssbbbbsssssllldd..',
    '.ldddllllllllldd...',
    '..xxxxxxxxxxxx.....'
  ],
  bell: [
    '.ttt.',
    'tHyyt',
    'Hyaya',
    'tyRyt',
    '.ttt.'
  ],
  open: [
    '.iii.',
    'iciih',
    'iiiii',
    'giiig',
    '.gGg.'
  ],
  close: [
    'i...i',
    '.iii.'
  ],
  happy: [
    '.iii.',
    'i...i'
  ],
  half: [
    'iiiii',
    '.gii.'
  ],
  heart: [
    '.ee.ee.',
    'ePPpepe',
    'ePppppe',
    'epppppe',
    '.epppe.',
    '..epe..',
    '...e...'
  ],
  groomPaw: [
    '..dlld..',
    '.lFWFWd.',
    'lFWbFWwd',
    'lWWWWWWb',
    'lWWWWwws',
    '.bwwbbsd',
    '..dbbd..'
  ],
  flatPaw: [
    '..lddddl...',
    '.lAWFWWwd..',
    'lAFFFWWWwd.',
    'lbwbwwbwwbx',
    '.lsbbsbbsx.',
    '..ldsssdx..',
    '...xxxxx...'
  ],
  drowsy: [
    '.iii.',
    'iciih',
    'giiig',
    '.gGg.'
  ],
  rightEye: [
    '.iii.',
    'hicii',
    'hiiii',
    'ggiii',
    '.gGg.'
  ],
  leftEye: [
    '.iii.',
    'ciiih',
    'iiiih',
    'iiigg',
    '.gGg.'
  ],
  midHeart: [
    '.p.p.',
    'pPpep',
    'epppe',
    '.epe.',
    '..e..'
  ],
  tinyHeart: [
    'p.p',
    'pep',
    '.e.'
  ]
};
const catColors=[0,.18,.09,0,.115].map((a,m)=>{
  const colors={};
  for(const key in catInk){
    // 夜里左侧的落地灯仍照亮猫脸，只有背光面被窗外的冷色压暗。
    const c=catInk[key],bright='WFAcyHP'.includes(key);
    colors[key]=mix(c,m===2?0x344356:0x332853,a*(bright?.54:1));
  }
  return colors;
});
// 姿态以秒为单位。眼睑、耳尖、肩背和爪子各有起落点，画到最后才取整。
const smooth01=t=>(t=clamp(t))*t*(3-2*t);
const catMotion={time:-1,end:0,pose:null,from:null,attention:0,dx:0,dy:0};
function catPose(t,still,hover){
  const s=catMotion,end=state.catHappyUntil||0,pet=end>t,age=3.6+t-end;
  const dt=s.time<0||t<s.time?0:min(t-s.time,.12);
  const pulse=(u,a,b,c,d)=>smooth01((u-a)/(b-a))*smooth01((d-u)/(d-c));
  const aim=hover&&!still?1:0;
  if(t<s.time||still){
    s.attention=s.dx=s.dy=0;
    s.pose=s.from=null;
  }
  // 眼神先追到指尖，头慢半拍。移开后给它一点时间再闭眼。
  s.attention+=(aim-s.attention)*(1-Math.exp(-dt*(aim?6.8:3.65)));
  const follow=1-Math.exp(-dt*9);
  s.dx+=((state.catAimX||0)*aim-s.dx)*follow;
  s.dy+=((state.catAimY||0)*aim-s.dy)*follow;
  if(end!==s.end)s.from=pet?s.pose:null;
  s.end=end;s.time=t;
  const clock=still?0:t,phase=still||pet?0:max(0,t-end)%32;
  const cycle=(a,b,c,d)=>pulse(phase,a,b,c,d);
  const touch=(a,b,c,d)=>pet?pulse(age,a,b,c,d):0;
  const attention=s.attention;
  const wake=cycle(5.56,6.46,12.94,14.55),watch=cycle(20.1,21.24,22.81,24.15);
  // 睡熟后先转肩、再侧过脑袋，前爪伸到垫沿，翻出另一只爪的肉垫。
  const roll=cycle(25.22,26.64,28.43,30.04)*(1-attention);
  const dream=cycle(25.74,26.91,27.54,28.73)*(1-attention);
  const reach=cycle(4.67,5.75,6.37,7.24)+dream,stretch=cycle(4.9,5.99,6.49,7.68);
  // 抬爪，三次快慢不同的舔毛，沿脸侧抹一下，再把前爪放回垫子。
  const groom=cycle(7.58,8.42,11.91,12.64);
  const lick=cycle(8.53,8.86,9.01,9.32)+cycle(9.41,9.73,9.87,10.17)+cycle(10.46,10.86,11.01,11.36);
  const rub=cycle(11.28,11.68,11.79,12.24);
  const smile=touch(1.03,1.29,2.13,2.49);
  const nuzzle=touch(1.03,1.58,1.72,2.3);
  const eager=touch(.06,.54,2.67,3.57);
  const awake=max(wake,watch,eager,attention);
  const blink=max(cycle(6.8,6.94,7.12,7.32),cycle(12.77,12.94,13.1,13.38),
    cycle(22.12,22.22,22.33,22.55),touch(2.59,2.71,2.76,2.93),
    attention*cycle(2.16,2.3,2.39,2.61),attention*cycle(17.37,17.49,17.64,17.87),
    attention*cycle(28.34,28.48,28.61,28.84));
  const nearSleep=max(cycle(7.6,8.07,12.19,12.6),stretch*(1-wake));
  const breath=.5-.5*cos(clock*2.1+.26*sin(clock*.65));
  const lift=max(wake*.79,watch*.53,attention*.34,eager);
  const pose={
    rise:lift*7-1.6*reach*(1-wake)-2.85*lick-1.32*nuzzle+.85*rub+.44*breath*lift-1.04*s.dy+roll,
    lean:-2*reach-1.48*groom+1.7*watch-1.92*nuzzle+1.67*s.dx+1.4*lift-1.3*roll,
    lids:clamp(awake*(1-blink)*(1-nearSleep)*(1-smile)),
    smile,reach,stretch,groom,lick,rub,roll,dream,
    gaze:s.dx+.76*watch,earL:cycle(3.2,3.33,3.41,3.72)+cycle(18.12,18.28,18.4,18.75)
      +touch(.01,.15,.18,.48)+.5*max(0,-s.dx)+.58*nuzzle,
    earR:cycle(3.51,3.65,3.71,4.04)+cycle(20,20.16,20.28,20.6)
      +touch(.14,.27,.33,.59)+.55*max(0,s.dx)+.58*nuzzle,
    back:breath*1.19+stretch*1.71+.34*lift+1.62*roll,
    tail:.66*sin(clock*1.31)+.29*sin(clock*2.23)+1.46*reach-1.16*stretch+1.38*roll
      -2.04*cycle(17.19,17.48,17.68,18.37)+1.3*watch
      +2.65*touch(.23,.74,.91,1.36)-2.07*touch(1.02,1.45,1.68,2.08)+1.58*touch(1.84,2.31,2.42,3.17),
    pressL:touch(.71,.98,1.18,1.43)+touch(1.65,1.9,2.06,2.35),
    pressR:touch(1.18,1.42,1.64,1.95)+touch(2.09,2.33,2.43,2.77),
    bell:.68*sin(clock*3)*lift+1.21*touch(.26,.56,.61,.9)-1.12*touch(.65,.9,1,1.43)
  };
  // 保留被打断时的姿势。连点时从当前帧接续，不能把抬着的前爪瞬移回去。
  if(still){
    for(const key in pose)pose[key]=0;
    pose.rise=pet?7:0;pose.lean=pet?1.4:0;pose.lids=pet||hover?1:0;
  }else if(pet&&s.from){
    const a=s.from;
    const f=smooth01(age/(.34+.3*a.groom+.24*a.roll));
    // 从当前高度直接迎向下一次抚摸，连点时不重复低头蓄力。
    const liftTime=.52+.14*a.groom;
    for(const key in pose){
      const head=key==='rise'||key==='lean';
      const blend=head?smooth01((age-.035)/liftTime):f;
      const target=key==='rise'?7+.44*breath-1.04*s.dy:
        key==='lean'?1.4+1.67*s.dx:pose[key];
      pose[key]=a[key]+(target-a[key])*blend;
    }
    if(age>=liftTime+.035)s.from=null;
  }
  s.pose=pose;
  return pose;
}
function calico(t,still,hover){
  const [px,py]=view(...catSite),cx=round(px),cy=round(py);
  const colors=catColors[state.mood],parts=catSprites;
  const p=catPose(t,still,hover);
  const {reach,stretch,groom,lick,rub,roll,dream}=p;
  const rise=round(p.rise),x=-26+round(p.lean),y=-19-rise;
  let tilt=0;
  const slant=u=>round(tilt*(u-x-14));
  function inkDot(x,y,key){pixel(cx+x,cy+y+slant(x),colors[key],1,OBJ.CAT)}
  // 耳尖逐行偏转，耳根留在头上。背和尾巴沿纵列起伏，不拉伸五官。
  function stamp(rows,x,y,offset,tip=0){
    for(let v=0;v<rows.length;v++){
      const line=rows[v],dx=tip?round(tip*(1-v/(rows.length-1))**2):0;
      for(let u=0;u<line.length;u++){
        const key=line[u];
        if(key!=='.')inkDot(x+u+dx,y+v+(offset?offset(u):0),key);
      }
    }
  }
  for(let j=-5;j<=11;j++)for(let i=-28;i<=28;i++){
    const f=clamp(1-(i/28)**2-((j-2.1)/9)**2);
    if(f)pixel(cx+i,cy+j,0x49233a,.57*f,OBJ.CAT);
  }
  stamp(parts.body,-8,-20,u=>-round(p.back*clamp(1-abs(u-16)/18)));
  // 抬头时露出来的胸前白毛盖住肩与前腿的交界。
  const shoulder=-18+round(.52*p.lean);
  for(let i=rise;i>0;i-=4)stamp(parts.chest,shoulder,-9-i);
  stamp(parts.chest,shoulder,-9);
  if(roll>.12){
    const rows=round(roll*parts.belly.length);
    stamp(parts.belly.slice(0,rows),-4,-3-rows);
  }
  stamp(parts.tail,1,-8,u=>round((p.tail-.45)*clamp(1-u/18)**1.65));
  const pawX=round((-23-5*reach)*(1-groom)+(x+10)*groom-4*rub);
  const pawY=round(-2+reach*2-5*groom-5*rub+1.64*p.pressL);
  // 一条连续的臂线从肩窝伸到爪背。舔毛时这只爪子会沿原路收起。
  const front=pawX+4;
  for(let u=front;u<=-12;u++){
    const f=(u-front)/max(1,-12-front),v=round((pawY+2)*(1-f)-2*f);
    const fur=f>.62?'bbbssld':f>.27?'wwwwbsl':'WWWWwbs';
    for(let j=0;j<fur.length;j++)inkDot(u,v-3+j,fur[j]);
  }
  if(groom<.32)stamp(p.pressL>.61?parts.flatPaw:parts.paw,pawX,pawY);
  const curledX=-12-round(2*stretch)+round(12*roll);
  const curledY=-1+round(stretch+1.64*p.pressR-4*roll-2*dream);
  if(roll<.48)stamp(p.pressR>.61?parts.flatPaw:parts.paw,curledX,curledY);
  tilt=-.147*roll;
  for(let i=0;i<10;i++){
    const u=x+16+i,v=y+20-round(i*i*.045);
    inkDot(u,v+1,'r');inkDot(u,v,'R');inkDot(u,v-1,'p');
  }
  stamp(parts.bell,x+20+round(p.bell),y+19+round(abs(p.bell)*.62));
  stamp(parts.leftEar,x+1,y-5,null,-2.65*p.earL);
  stamp(parts.rightEar,x+17,y-6,null,2.65*p.earR);
  stamp(parts.head,x,y);
  // 向外看时瞳心只偏一格，两眼共用同一开合进度。
  const gaze=round(p.gaze);
  for(const i of [8,19]){
    const a=x+i-2;
    if(p.smile>.52)stamp(parts.happy,a,y+11);
    else if(p.lids<.19)stamp(parts.close,a,y+11);
    else if(p.lids<.44)stamp(parts.half,a,y+11);
    else if(p.lids<.77)stamp(parts.drowsy,a,y+10);
    else stamp(gaze>0?parts.rightEye:gaze<0?parts.leftEye:parts.open,a,y+9);
  }
  stamp(['.PPP.','PPPP.'],x+2,y+14);
  stamp(['.PPP.','.PPPP'],x+20,y+14);
  stamp(['..pep..','...e...','i..i..i','.ii.ii.'],x+10,y+13);
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const u=x+14+side*(12+j);
    pixel(cx+u,cy+y+slant(u)+14-(j>1?1:0),colors.w,.87,OBJ.CAT);
    pixel(cx+u,cy+y+slant(u)+15+(j>1?1:0),colors.b,.81,OBJ.CAT);
  }
  tilt=0;
  if(roll>=.48)stamp(roll>.74?parts.sleepyPaw:parts.paw,curledX,curledY);
  if(groom>=.32){
    stamp(parts.groomPaw,pawX,pawY);
    if(lick>.32)stamp(lick>.68?['ep','pp','Pe']:['ep','Pe'],x+13,y+16);
  }
  const age=t-state.catHappyUntil+3.6;
  if(!still&&state.catHappyUntil>t&&age>.33&&age<1.94){
    const f=(age-.33)/1.61;
    const heart=f<.08||f>.86?parts.tinyHeart:f<.18||f>.72?parts.midHeart:parts.heart;
    const hx=cx-11+round(1.68*sin(f*PI))-floor(heart.length/2);
    const hy=cy-33-round(12*f)-floor(heart.length/2);
    const alpha=clamp(min(f*10,(1-f)*7));
    for(let v=0;v<heart.length;v++)for(let u=0;u<heart[v].length;u++){
      const c=heart[v][u];
      if(c!=='.')pixel(hx+u,hy+v,colors[c],alpha);
    }
  }
}

// 同一阵风先吹过窗纱，再带动染架上的丝穗。帘头和束带处位移为零。
function breeze(t){
  return .37*sin(.93*t)+.22*sin(1.71*t+.76)+.4*sin(.47*t+1.61);
}
// 灯架固定在梁上。绢灯只偏移一格，穗子随惯性晚半拍，拾取范围随实际灯身移动。
const lanternRadii=[1,3,5,6,6,7,8,8,9,9,9,9,9,9,9,8,8,7,6,6,5,3];
function pendant(x,y,span,t,hover){
  const on=state.pillarLanternOn;
  const id=OBJ.PILLAR_LANTERN;
  const h=span-21,phase=x*.046;
  const breath=state.mood===4?.76:state.mood===2?1.13:1;
  const swing=u=>breath*(.69*sin(u*1.47+phase)+.32*sin(u*.76+x)+.28*breeze(u+phase));
  const offset=swing(t),cx=x+round(offset);
  const tip=swing(t-.44)*1.46+.65*sin(t*2.38+phase);
  const brass=on?0xffb349:0x976248,bronze=on?0x934123:0x603134;
  const ink=(u,v,col,edge=false)=>pixel(u,v,hover&&edge?mix(col,0xffe69e,.82):col,1,id);
  if(on){
    const flicker=.44+.021*cos(t*2.97+phase)+.012*sin(t*4.55);
    for(let j=-28;j<=28;j++)for(let i=-25;i<=25;i++){
      const d=i*i/650+j*j/830;
      if(d<1)pixel(cx+i,y-10+j,0xff9c32,(1-d)**3*flicker);
    }
  }
  for(let j=1;j<=h;j++){
    const cord=x+round(offset*j/h);
    ink(cord,y-span+j,bronze,true);
    if(j>h-5)ink(cord-1,y-span+j,j===h-3?brass:bronze);
  }
  for(let j=0;j<lanternRadii.length;j++){
    const radius=lanternRadii[j],v=y+j-21;
    for(let i=-radius;i<=radius;i++){
      const u=cx+i,p=abs(i),edge=p===radius;
      let col;
      if(j<=4||j>=18){
        const line=j===3||j===18||j===20;
        col=edge?bronze:i===-2?(on?0xffd477:0xc88b52):line?brass:p<3?mix(bronze,brass,.4):bronze;
      }else{
        const d=(p/radius)**2*.82+((j-11)/9)**2*.5;
        col=on?mix(0xfff7ac,0xec5521,d):mix(0xaa5339,0x642932,d);
        if(edge)col=on?0xcf5421:0x522235;
        else if(p===5)col=mix(col,bronze,.42);
        else if(p===4)col=mix(col,on?0xfff6da:0xd88550,.52);
        if((abs(j-11)+p===3&&p!==0)||(j===11&&p===0))col=on?0xffac43:0xd88247;
      }
      ink(u,v,col,edge);
    }
  }
  for(let j=1;j<=13;j++){
    const u=cx+round(tip*(j/13)**1.58);
    const knot=j>=4&&j<=6;
    ink(u,y+j,j<7?brass:on?0xef5722:0x932e2c,true);
    if(knot||j>6){
      ink(u-1,y+j,knot?brass:on?0xff9842:0xc75b34,true);
      ink(u+1,y+j,knot?bronze:0x943032,true);
    }
  }
}
function gauze(t){
  const {weather,W}=engine;
  const hue=[0xffe5ad,0xbccaf4,0xd6e9e6,0xfff5cc,0xe2ebff][state.mood];
  const wind=state.mood===2?1.23:state.mood===4?.6:1;
  for(const side of [-1,1]){
    const start=side===1?159:9,k=side===1?1.05:.82;
    for(let l=-2;l<80;l++){
      const u=l/80,dist=abs(u-.26);
      const loose=clamp(dist*(u<.26?4.2:2.6))*clamp((1-u)*4.8);
      const gust=breeze(t+u*1.25+side*.61)*wind;
      const edge=k*(5+19*(u-.29)**2+8*max(0,u-.6));
      const root=408.5-start+side*(edge-2.7-sin(u*3.1)*1.4);
      const width=3.1+loose*(7.55+gust*5.3);
      for(let i=-2;i<=width;i++){
        const x=round(root+side*i);
        const y=round(142.25+(408.5-x)*.5-32-l-loose*gust*2.5*max(0,i/width));
        if(weather[x+y*W]!==1)continue;
        const f=i/width;
        const fold=.5+.5*cos(10.8*f+u*3.8+gust*.84);
        const hem=i>width-1,stitch=i>width-3&&(l+4)%5===1;
        const a=hem?.57:stitch?.45:.109+fold*.236+clamp(1-f)*.139;
        pixel(x,y,hue,a);
      }
    }
  }
}
function vapor(x,y,t,smoke){
  const h=smoke?37:21,span=smoke?5.6:3.9;
  const c=state.mood===1?0xcbdffb:smoke?0xffebdf:0xfff9e9;
  for(let strand=0;strand<(smoke?2:3);strand++){
    const time=t/span+strand*.34;
    for(let i=0;i<h;i++){
      const f=i/h,u=time-f;
      const pulse=.5+.5*cos(u*tau);
      const curl=sin(t*.91-f*6.7+strand*1.23)*(.5+f*3.8);
      const dx=curl+f*(smoke?4.6:2.1)+breeze(t-f*2)*f*5+sin(u*11)*.64;
      const alpha=(1-f**1.54)*(.107+pulse*pulse*.43)*(smoke?.74:.87);
      const xx=x+dx,yy=y-i;
      pixel(xx,yy,c,alpha);
      pixel(xx+1,yy,c,alpha*.63);
      if(f>.22)pixel(xx-1,yy,c,alpha*.49);
      if(f>.4)pixel(xx+2,yy,c,alpha*.28);
    }
  }
}
function shuttle(x,y,t){
  // 每一梭有加速、缓停与打纬的空隙，织机不能匀速来回滑动。
  const beat=t%8.7;
  let q=-1;
  for(let i=0;i<4;i++)q+=(i%2?-2:2)*smooth01((beat-i*1.29)/.69);
  const offset=round(15*q);
  for(let j=-6;j<=6;j++){
    const u=x+offset+j,v=y+round((offset+j)*.5);
    if(engine.objId[v*engine.W+u]!==OBJ.LOOM)continue;
    pixel(u,v,0x572634);
    if(abs(j)<6)pixel(u,v-1,0xc86936);
    if(abs(j)<4)pixel(u,v-2,j<0?0xffda8c:0xffb554);
    if(abs(j)<3)pixel(u,v-1,0x802734);
  }
}
function animate(t,hover,still){
  begin();
  const clock=still?0:t;
  river.weatherFX(clock,still);
  gauze(clock);
  if(!still)lighting.motes(clock);
  for(const m of effects){
    const {x,y}=m;
    if(m.kind==='leaf'){
      const gust=clamp((cos(clock*.46+x*.019)-.18)*1.4);
      const tip=gust*(1.4*sin(3.3*clock+y)+.76*breeze(clock+x*.027));
      const green=engine.read(x,y);
      for(let j=0;j<=8;j++){
        const length=j*.56,bend=(j/8)**2*(.9+tip);
        const u=x+m.dx*length,v=y+m.dy*length+bend;
        pixel(u,v,green);
        if(j<4)pixel(u,v+1,tone(green,-.17));
      }
    }else if(m.kind==='pendant'){
      pendant(x,y,m.size,clock,hover===OBJ.PILLAR_LANTERN);
    }else if(m.kind==='light'){
      const r=m.size,f=.062+.018*sin(clock*2.6+x)+.015*cos(clock*4.1+y);
      for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
        const k=1-(u*u+v*v)/(r*r);
        if(k>0)pixel(x+u,y+v,0xffed8d,k*k*f);
      }
    }else if(m.kind==='steam'||m.kind==='smoke'){
      vapor(x,y,clock,m.kind==='smoke');
    }else if(m.kind==='shuttle'){
      shuttle(x,y,clock);
    }else if(m.kind==='fringe'){
      const fall=m.size,gust=breeze(clock-1.53+(x-590)*.027);
      const color=state.mood===1?0xaf7851:0xeab365;
      for(let j=0;j<fall;j++){
        const u=x+round((gust*1.9+sin(x)*.48)*(j/fall)**2);
        pixel(u,y+j,color,1,OBJ.RACK);
        if(j===fall-1)pixel(u,y+j,0xffd486,.42);
      }
    }
  }
  // 悬停时先描坐垫边缘，避免轮廓线从脸颊或尾巴上穿过去。
  const catHover=hover===OBJ.CAT;
  if(catHover)engine.outline(hover);
  calico(t,still,catHover);
  present(catHover?0:hover);
}
return {bake,animate,positions,stopIds};
}
