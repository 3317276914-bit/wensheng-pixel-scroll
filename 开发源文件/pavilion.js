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
function plank(twist,shade,across=11,offset=0){
  const knots=[.01,.05,-.013,.08,-.055,.018,-.02,.059,.023,-.038,.076];
  return (f,g,x,y)=>{
    const u=x*.5+y,v=y-x*.5;
    const t=(twist?u:v)+720+offset,l=(twist?v:u)+600;
    const board=floor(t/across),joint=(l+board*23)%63,pos=t%across;
    const k=knots[(board*13+floor((l+board*23)/63)*7)%11];
    const grain=(floor(l*2.6)+floor(t*7.65)*7+board*12)%73;
    let amount=pos<.92?-.185:pos<1.85?.131:joint<1?-.14:k;
    if(grain<7&&pos>2)amount-=.044;
    if(pos>4&&grain>69)amount+=.058;
    return tone(shade,amount);
  };
}
function platform(x,y,w,d,z,wood,twist=false,foundation=-9){
  cube(x,y,foundation,w,d,z-foundation-2,ink);
  const skirt=(width,h)=>(a,b)=>{
    const f=a*width%15;
    return f<2?0x4c2d36:b<.08||b>.94?0x673c3c:f<3?0x905041:
      h>18?0x814638:0x653637;
  };
  const h=z-foundation-6;
  right(x+w+.1,y,foundation+2,d,h,skirt(d,h));
  left(x,y+d+.1,foundation+2,w,h,skirt(w,h));
  cube(x-.25,y-.25,z-4,w+.5,d+.5,2,walnut);
  cube(x-.5,y-.5,z-2,w+1,d+1,2,[plank(twist,wood),0x9f5234,0xce7545]);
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
    cube(u-.5,v-.5,l-1.5,a+1,d+1,1.5,[0xe99957,0xad5536,0xc76739]);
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
  platform(-2,-2,x+2,y+2,9,0xc08a61);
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
    return mix(linen,0x482738,.25*(1-fade)+.06*g);
  });
  T(.2,start,base+13.5,1.5,width,1.75,pine);
  T(-1,start,top-7,3.5,width,5,edge);
  T(-10,start-1,top-1,13,width+2,4,edge);
  T(-10,start-1,top+2,13,width+2,1,[0xad6d54,0x815244,0x905442]);
  for(const q of [start,end]){
    T(-9,q-2,base-9,12,4,top-base+11,edge);
    T(2,q-1,base,1.5,2,top-base-7,pine);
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
    const col=west?panorama(315+(x-324)*1.18,93+(y-105)*1.14):
      panorama(421+(x-724)*1.07,90+(y-194)*1.12);
    const stripe=(x+y*.41)%57;
    return mix(col,0xfff8e0,stripe<2?.12:stripe<8?.055:.016);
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
        const t=l/h,j=side===1?1.05:.82,span=j*(5+19*(t-.29)**2+8*max(0,t-.6));
        for(let i=0;i<=span;i++){
          const u=start+side*(2.7-i+sin(t*3.1)*1.4);
          const n=5.5+1.25*sin(i*1.36-t*.63);
          const fold=.52+.29*sin(i*1.24+t*2)+.11*cos(i*3.5);
          let c=mix(0xb67866,0xffedbe,fold);
          if(i>span-1)c=0xffcf8b;
          if(l>=-4+sin(i*1.39)*1.2)T(n,u,z+l,1.2,1.2,1.39,[c,c,c]);
        }
      }
      const a=z+h*.26;
      T(7,start-3.8,a,2,8,2.2,brass);
      bar(xyz(8,start,a),xyz(10,start-5*side,a-8),0xc77f46);
      ball(...xyz(10,start-5*side,a-8),1.4,1.6,0xfaca68);
    }
    lighting.linen(false);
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

// Lanterns are real turned objects, with bronze collars, silk ribs and a tassel.
function lantern(u,v,z,r,on,paper=true,hanging=false){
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
  if(hanging){
    bar([u,v,z-6],[u,v,z],0xd37c2e);
    ball(u,v,z-5,1.6,1.7,0xffc053);
    cube(u-1,v-1,z-12,2,2,6,0xbc3927);
  }else shade(u-r,v-r,z,2*r,2*r,6,.6);
  if(on){
    shine(u,v,z+a+2,r*(hanging?16:12),hanging?1.16:.96,paper?'lantern':'silk',r);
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
  river.plum(...view(14,343,25),.72,true);
  space.finish();
}
// Calico with separate head, paws and articulated tail. A low resting pose
// leaves both ears, the three patches and the curl of the tail in silhouette.
function calico(t,still,hover){
  const [cx,cy]=view(...catSite);
  const left=state.catHappyUntil-t;
  const awake=left>0;
  const elapsed=3.6-left;
  const lift=awake?(still?1:smooth01(min(elapsed*3,left*2.9))):0;
  const breath=still?0:round(.54+.65*sin(t*2.3));
  const sleepy=!awake && !hover;
  const lean=awake&&!still?round(1.45*sin(elapsed*3.5)):0;
  const dusk=state.mood===1?.14:state.mood===2?.08:0;
  const colors={
    d:0x532f36,k:0x39303a,K:0x51404a,u:0x78616a,o:0xdd692e,O:0xffa54b,
    y:0xffca75,s:0xc58865,b:0xe8b18a,w:0xffe6bf,W:0xfff7e0,
    p:0xf69886,n:0xb95251,i:0x37212c
  };
  for(const key in colors)colors[key]=tone(colors[key],-dusk);
  // Map each authored sprite cell to whole pixels. Keep the lifted head and
  // wagging tail on the cat's own hit mask at every zoom level.
  function dot(u,v,key){
    const x0=round(u*1.24),x1=round((u+1)*1.24),y0=round(v*1.24),y1=round((v+1)*1.24);
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)pixel(cx+x,cy+y,colors[key],1,OBJ.CAT);
  }
  function oval(u,v,w,h,c){
    for(let k=-h;k<=h;k++){
      const l=round(w*sqrt(max(0,1-k*k/((h+.12)*(h+.12)))));
      for(let j=-l;j<=l;j++)dot(u+j,v+k,c);
    }
  }
  function stamp(u,v,rows){
    rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)
      if(row[i]!=='.')dot(u+i,v+j,row[i]);
    });
  }
  // Contact shadow sits inside the rim of the cushion.
  for(let v=-4;v<8;v++)for(let u=-25;u<26;u++){
    const f=clamp(1-(u/26)**2-((v-1)/6.5)**2);
    if(f)pixel(cx+u,cy+v,0x512d36,f*.72,OBJ.CAT);
  }
  const dy=-breath-round(2*lift);
  oval(5,-6+dy,15,9,'d');oval(5,-6+dy,14,8,'b');
  oval(5,-7+dy,14,7,'w');oval(3,-8+dy,12,6,'W');
  oval(11,-9+dy,7,5,'o');oval(10,-10+dy,6,4,'O');
  oval(9,-11+dy,4,2,'y');oval(15,-6+dy,4,4,'o');
  oval(2,-11+dy,5,3,'K');oval(2,-12+dy,4,2,'u');
  oval(2,-10+dy,3,3,'K');oval(17,-3+dy,3,4,'k');
  for(const x of [-8,0]){
    oval(x,1,4,2,'d');oval(x,0,3,2,'w');oval(x-1,-1,2,1,'W');dot(x,1,'b');
  }
  // Down the haunch and around the paws, white-tipped with two black bands.
  const tail=[];
  for(let j=0;j<17;j++){
    const u=18-j*.93+sin(j*.27)*2.6;
    const swish=still?0:sin(t*(awake?5:1.9))*max(0,(j-10)/5);
    const v=-4+min(7,j*.89)+sin(j*.52)+swish;
    tail.push([round(u),v]);
    oval(round(u),round(v),2,2,'d');
  }
  for(let j=0;j<tail.length;j++){
    const [u,v]=tail[j];
    const c=j<4?'K':j<8?'O':j<11?'k':j<14?'O':'W';
    oval(round(u),round(v-.4),2,1,c);dot(round(u),round(v+1),j<13?'o':'b');
  }
  const x=-20+lean+round(2*lift),y=-14-round(lift*6)-(still?0:breath>0?1:0);
  stamp(x,y,[
    '.dd............dd.',
    '.dOdd........ddKd.',
    '.dpOOdd....ddKKpd.',
    '.dpyOOOddddKKuKpd.',
    '.dppyyyOOwWKKppKd.',
    '.dOyOOOyWWWWKKKKd.',
    '.dOOooOWWWWWwKkKd.',
    'dOOOOWWWWWWWWWuKKd',
    'dOOOWWWWWWWWWWWKKd',
    'dswWWWWWWWWWWWWWbd',
    'dwpbWWWWnnWWWWbpwd',
    '.dWWWWWWssWWWWWWd.',
    '.dbWWWwiWWiwWWWbd.',
    '..dswwWWWWWWwwbd..',
    '...ddbbwwwwbbdd...',
    '.....dddddddd.....'
  ]);
  const blink=!still&&awake&&(elapsed<.26||elapsed>1.1&&elapsed<2.4||left<.5);
  for(const k of [5,12]){
    if(sleepy||blink){
      dot(x+k-1,y+(blink?9:8),'i');dot(x+k,y+(blink?8:9),'i');dot(x+k+1,y+(blink?9:8),'i');
    }else{
      oval(x+k,y+8,1,1,'i');dot(x+k-1,y+7,'W');
    }
  }
  for(const s of [-1,1]){dot(x+8+10*s,y+10,'s');dot(x+8+11*s,y+11,'w')}
  if(awake&&!still&&elapsed>.35&&elapsed<1.7){
    const h=round((elapsed-.35)*6);
    stamp(x+10,y-6-h,['.pp.pp.','pWWppnp','pppppnn','.pppnn.','..pnn..','...n...']);
  }
}
const smooth01=t=>(t=clamp(t))*t*(3-2*t);


function animate(t,hover,still){
  begin();
  const clock=still?0:t;
  river.weatherFX(clock,still);
  for(const m of effects){
    const {x,y}=m;
    if(m.kind==='light'){
      const r=m.size,f=.055+.024*sin(clock*2.6+x)+.018*cos(clock*4.1+y);
      for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
        const k=1-(u*u+v*v)/(r*r);
        if(k>0)pixel(x+u,y+v,0xffed8d,k*k*f);
      }
    }else if(m.kind==='steam'||m.kind==='smoke'){
      const smoke=m.kind==='smoke',h=smoke?29:14;
      for(let i=0;i<h;i++){
        const f=i/h,w=x+sin(clock*1.6-f*8)*(1.1+2*f)+(smoke?f*6:0);
        pixel(w,y-i,0xfff2d4,(smoke?.52:.61)*(1-f));
        pixel(w+1,y-i,0xffefd5,.29*(1-f));
      }
    }else if(m.kind==='shuttle'){
      const a=round(13*sin(clock*1.74));
      for(let j=-6;j<=6;j++){
        const u=x+a+j,v=y+round((a+j)*.37);
        pixel(u,v,0x78302c);
        pixel(u,v-1,0xc24b29);
        if(abs(j)<5)pixel(u,v-2,0xffdf7e);
      }
    }
  }
  if(!still)lighting.motes(clock);
  calico(t,still,hover===OBJ.CAT);
  present(hover);
}
return {bake,animate,positions,stopIds};
}
