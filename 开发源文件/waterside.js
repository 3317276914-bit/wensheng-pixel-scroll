'use strict';

// 江岸与花木。窗景使用同一幅江面，雨雪读取绘制时留下的室外遮挡信息。
function createWaterside(ink,OBJ,state){
  const {W,H,put,read,row,box,stroke:L,chain,polygon:P,disk:D,arc,wash,choose,region,
    mix,tone,weather,pixel,outside}=ink;
  const C=336;
  const season=()=>state.mood===4;
  const palette=[
    // zenith, horizon, sun, far hills, foothills, pine, roofs, river, reflected light
    [0xae6777,0xffd089,0xfffac8,0xe68e78,0xab5e66,0x69415b,0x412d47,0xbc6d69,0xffce73],
    [0x151d4c,0xbd8091,0xfffbd4,0x735286,0x443b71,0x282453,0x1c1b3c,0x404374,0xf6db9e],
    [0x506680,0xbac9c7,0xd8ebd8,0x91a6ac,0x677c8e,0x385063,0x21344a,0x547783,0xd8c9ab],
    [0x61afca,0xffe4a1,0xffffd7,0xc4b28f,0x8da093,0x426e71,0x294353,0x77afa6,0xffe58c],
    [0x6575a0,0xffcab3,0xfffcd9,0xaca3bd,0x767ca1,0x474e74,0x2d3355,0x677ca4,0xffddad]
  ];
  function skyline(){
    const rng=createRng(33899);
    const [sky,low,sun,far,near,tree,tile,water,glint]=palette[state.mood];
    const night=state.mood===1,rain=state.mood===2,ice=season(),day=state.mood===3;
    const sx=day?335:night?321:309,sy=day?82:night?91:94;
    choose(OBJ.WINDOW,333,112);region(1);
    // Crop different parts of the same skyline for the two glazed elevations.
    P([45,131,224,51,448,51,627,131,627,241,45,241],
      (x,y)=>mix(sky,low,clamp((y-56)/63)**.9));
    if(night){
      for(let k=0;k<92;k++)put(rng.I(225,447),rng.I(56,114),rng.pick([0xffd99b,0xd399a0,0xb3b2e3]));
      for(const [x,y] of [[275,85],[300,74],[350,79],[369,88],[390,86]]){
        L(x-1,y,x+1,y,0xffd897);L(x,y-1,x,y+1,0xfff9c9);
      }
    }
    if(!rain){
      wash(sx,sy,65,54,glint,night?.29:.62);
      D(sx,sy,night?8:11,night?8:11,sun);
      if(night)D(sx+3,sy-3,7,7,mix(sky,low,.43));
    }
    for(let k=0;k<47;k++){
      const x=rng.I(206,436),y=rng.I(69,118);
      const w=rng.I(5,28);
      row(x,x+w,y,night?0xd48ba3:sun,rng.R(.16,.46));
      if(k%3===0)row(x+5,x+w+11,y+1,low,.58);
    }
    const ridge=(layer,index,heights,col)=>{
      let j=1;
      for(let x=45;x<=627;x++){
        while(heights[j][0]<x)j++;
        const [u,a]=heights[j-1],[v,b]=heights[j];
        const f=(x-u)/(v-u);
        const y=round(a+(b-a)*f+sin((x+index*27)*.34)*1.5+sin(x*.67)+rng.R(-.85,.85));
        const snow=ice?clamp(112-y,0,14)*.52:rng.rand()*.15;
        for(let z=y;z<index;z++){
          const t=(z-y)/(index-y);
          let color=mix(col,low,.25*t);
          if(ice&&layer<2 && z-y<snow*(.44+.31*sin(x*.32)+rng.rand()*.36)){
            color=mix(col,0xfff4ed,f<.5?.93:.63);
          }else if(z===y && !night && !rain)color=mix(col,glint,layer===0?.57:.17);
          put(x,z,color);
        }
      }
    };
    ridge(0,137,[[45,125],[219,81],[260,101],[270,92],[284,105],[302,110],[316,104],
      [320,106],[338,91],[350,105],[362,99],[372,104],[391,90],[400,93],[419,79],[627,128]],far);
    ridge(1,137,[[45,162],[219,111],[253,100],[274,110],[283,107],[307,119],[327,116],
      [347,106],[356,112],[386,102],[401,112],[422,97],[497,142],[627,121]],near);
    ridge(2,137,[[45,160],[229,100],[259,115],[278,111],[316,129],[370,120],[400,108],
      [433,94],[550,157],[627,120]],tree);
    const top=134;
    for(let x=45;x<627;x++){
      const depth=abs(x-C),h=round(clamp((depth-18)*.13,0,15)+rng.R(0,4));
      for(let j=0;j<=h;j++){
        put(x,top-j,rng.rand()<.34?tree:tile);
        if(ice&&j===h)put(x,top-j,mix(near,0xebf7ff,.7));
      }
    }
    // Tiled silhouettes on the far bank and a small riverside tower.
    function roof(x,y,w,h){
      P([x-w,y-1,x-w+3,y-1,x,y-h,x+w-3,y-1,x+w,y-1,x+w-2,y+1,x-w+2,y+1],tile);
      if(ice)chain([x-w,y-2,x-w+3,y-2,x,y-h,x+w-3,y-2,x+w,y-2],0xfdf5eb);
      else if(!night)L(x-w+1,y-2,x,y-h,near);
    }
    for(const [x,y,r] of [[264,126,11],[276,127,8],[389,127,12],[401,124,10],[416,124,14],[252,121,13]]){
      box(x-r+3,y,r*2-5,134-y,tile);roof(x,y,r,5);
      for(let u=x-r+4;u<x+r-2;u+=4)box(u,y+2,2,2,night||ice?0xffc266:near);
    }
    const towerX=382;
    L(towerX,90,towerX,124,tile);
    for(let i=0;i<5;i++){
      const y=122-i*6,r=9-i;
      box(towerX-r+3,y,r*2-5,6,tile);roof(towerX,y,r+1,i===4?5:3);
      for(let j=-1;j<2;j++)box(towerX+j*3,y+2,1,2,night||ice?0xffd171:far);
    }
    // Warm path of the low sun broken by distant ripples.
    for(let y=top;y<185;y++){
      const c=mix(water,tile,(y-top)/55);
      row(200,472,y,c);
      for(let n=0;n<26;n++){
        const x=rng.I(218,451);
        row(x,x+rng.I(1,7),y,rng.pick([low,tile,sun]),rng.R(.05,.37));
      }
      const rx=rng.I(1,12);
      if(!rain)row(sx-rx+rng.I(-6,2),sx+rx,y,sun,rng.R(.28,.93));
      if(ice||night)row(382+rng.I(-4,0),382+rng.I(0,5),y,0xffbc57,rng.R(.23,.86));
    }
    // Arched bridge, water visible below it.
    for(let x=255;x<=303;x++){
      const y=round(130-7*sin((x-255)*PI/48));
      const k=round(137-sqrt(max(0,1-((x-279)/13)**2))*10);
      L(x,y,x,k,tile);
      put(x,y-1,ice?0xf9e9e5:near);
      if(x%4===0)L(x,y-3,x,y,tile);
      put(x,y-3,tile);
    }
    if(!rain&&!ice){
      for(const [x,y] of [[344,99],[352,96],[356,99]]){
        chain([x-2,y-1,x,y,x+2,y-1],tree);
      }
    }
    // Moored sampan.
    P([345,141,361,141,358,144,348,144],tile);
    D(353,140,4,2,tree);L(359,138,363,144,tile);put(351,140,0xffdc85);
    for(let s of [-1,1]){
      const xx=x=>C+s*x;
      for(let i=0;i<80;i++){
        const x=xx(rng.I(88,276)),y=rng.I(99,181)+.37*max(0,abs(x-C)-118);
        D(x,y,rng.I(4,17),rng.I(3,11),rng.pick([tree,tile,near]));
      }
    }
    region();choose();
  }
  // Sample the far bank independently of the position of a window. Its horizon
  // stays level even though the sill and the rafters follow the floor axes.
  function openView(){
    ink.reset();skyline();
    const w=550,h=118,frame=new Uint32Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)frame[y*w+x]=read(58+x,63+y);
    return (x,y)=>frame[clamp(round(y-63),0,h-1)*w+clamp(round(x-58),0,w-1)];
  }
  function plum(x,y,k=1,exposed=false){
    const rng=createRng(7773+x*64+y),ice=season()&&exposed;
    const dusk=state.mood===1;
    const X=u=>round(x+k*u),Y=v=>round(y+k*v);
    const bud=(u,v,r)=>{
      const colors=dusk?[0x632649,0x984064,0xec7b8e,0xffbfaa]:ice?
        [0x841d44,0xbf3052,0xf96876,0xffafad]:[0x862f48,0xc44b56,0xf88379,0xffc9a3];
      const c=rng.I(1,2);
      for(let j=0;j<5;j++){
        const a=j*tau/5+.6;
        D(u+r*cos(a),v+r*sin(a),r*.95,r*.86,colors[c-(sin(a)>.55)]);
      }
      put(u,v,0xffdf90);put(u-1,v-1,colors[3]);
    };
    if(exposed)region(3);
    const boughs=[
      [[0,0,-9,-23,1,-49,-5,-72,2,-92,17,-112,23,-134],9],
      [[-6,-23,13,-42,19,-67,35,-82,58,-88,77,-106],5],
      [[0,-52,-11,-63,-23,-88,-21,-114],5],
      [[1,-90,-10,-111,-3,-136,9,-150],4],
      [[2,-94,33,-112,56,-114,71,-122],3],
      [[18,-65,38,-69,53,-66,63,-69],2],
      [[-16,-81,-31,-86,-38,-102],2],
      [[-6,-66,13,-84,14,-95],2],
      [[17,-110,33,-119,45,-141],2],
      [[52,-87,56,-99,59,-112],2]
    ];
    const tips=[];
    for(const [pts,w] of boughs){
      for(let i=2;i<pts.length;i+=2){
        const u=pts[i-2],v=pts[i-1],a=pts[i],b=pts[i+1];
        const width=max(1,round(w*k*(1-(i-2)/pts.length)));
        L(X(u),Y(v),X(a),Y(b),0x301b30,width+1);
        L(X(u),Y(v),X(a),Y(b),w>4?0x643a39:0x502a35,width);
        if(width>=3)L(X(u)+1,Y(v),X(a)+1,Y(b),0xa56346);
        if(ice&&abs(a-u)>6)L(X(u),Y(v)-width*.5,X(a),Y(b)-width*.5,0xd5dfef,max(1,round(width*.6)));
        if(i>=pts.length-4)tips.push([X(a),Y(b)]);
      }
    }
    for(const [u,v] of tips){
      const sprays=ice?4:8;
      for(let n=0;n<sprays;n++){
        const a=u+round(k*rng.R(-15,14)),b=v+round(k*rng.R(-13,6));
        L(u,v,a,b,rng.pick([0x3a2231,0x60313a,0x70303e]));
        const r=max(1,k*rng.R(.6,1.85));
        if(rng.rand()<.8)bud(a,b,r);
        put(a+1,b+3,0xffb188);put(a-2,b+2,0xc24652);
        if(ice&&n%3===1){
          D(a,b-r-1,2+r,1.5,0x9eacd0);D(a,b-r-2,r+1,1,0xe9f3fc);
        }
      }
    }
    region();
  }
  function bamboo(){
    const rng=createRng(1002),night=state.mood===1;
    const ice=season(),green=night?[0x142334,0x184141,0x2f5a57,0x587763]:
      ice?[0x24374f,0x27535a,0x4c747a,0x93a49a]:[0x1d3541,0x2a5551,0x598256,0xa7a956];
    region(3);
    for(const [base,dx,height] of [[628,-29,137],[635,-14,153],[632,14,133],[619,-50,113],[627,26,101],[636,-7,115]]){
      const xu=k=>round(803+(base-620)*.4+dx*k*.52);
      for(let j=0;j<height;j++){
        const x=xu(j/height),y=333-j;
        row(x-1,x+1,y,j%18===0?green[0]:green[1]);
        put(x-1,y,j%18===1?green[3]:green[2]);
      }
      for(let j=54;j<height+18;j+=18){
        const x=xu(min(1,j/height)),y=333-min(j,height);
        for(let s of [-1,1]){
          const u=x+s*rng.I(5,12),v=y-rng.I(5,15);
          L(x,y,u,v,green[1]);
          for(let m=0;m<6;m++){
            const b=v+rng.I(-6,5),a=u+rng.I(-3,4),len=rng.I(5,13),end=a+s*len;
            const slope=rng.R(-.5,1.45);
            const endY=b+len*slope;
            const c=green[rng.I(0,3)];
            L(u,v,a,b,green[1]);
            P([a,b,a+len*.44*s,b+len*slope*.32-3,end,endY,a+s*len*.45,b+len*slope*.44+1],c);
            L(a,b,end,endY,c);
            if(ice&&m%2===0)L(a,b-1,a+len*.65*s,b+len*slope*.54-2,0xdce8fa);
          }
        }
      }
    }
    region();
  }
  function weatherFX(clock,still){
    const rain=state.mood===2,snow=season();
    if(!still){
      for(let j=0;j<395;j++){
        const u=(j*5137+71)%W,v=round((j*71)%140+138),k=v*W+u;
        if(weather[k]!==1||v<(u>500?235:141))continue;
        const wave=sin(j*331.2+clock*(1.5+j%7*.19));
        if(wave<.38)continue;
        for(let i=-1;i<=j%6;i++)if(weather[k+i]===weather[k])pixel(u+i,v,snow?0xc2dffc:0xffdfa1,(wave-.38)*.47);
      }
    }
    if(!rain&&!snow)return;
    const count=rain?1800:1530;
    for(let j=0;j<count;j++){
      const layer=j%3;
      const seed=(j*3709)%1049;
      const speed=rain?109+seed%61:8+layer*7+seed%6;
      const phase=clock*(.46+.2*layer)+j*31;
      const x=round(((j*1487+seed*2.1)+(snow?(sin(phase)*6+clock*(layer+1)*1.5):-clock*22))%W+W)%W;
      const y=round(((j*83.55+seed*145)%H+clock*speed)%H);
      const a=weather[y*W+x];
      if(!a){
        // The foreground remains dry. Only the air beyond the cutaway shows flakes.
        const edge=clamp(min(x,W-1-x,y,H-1-y)/35);
        if(snow&&j%5<3){
          const amount=edge*(.17+layer*.21+.07*sin(phase));
          outside(x,y,0xf5fbff,amount);
          if(layer===2&&j%4===0){
            outside(x+1,y,0xeaf4ff,amount*.76);
            outside(x,y+1,0xeaf4ff,amount*.72);
            outside(x+1,y+1,0xeaf4ff,amount*.55);
          }
        }
        if(rain&&j%4===0)for(let n=0;n<layer+4;n++){
          outside(x+(n<3?1:0),y+n,0xb0d2ea,edge*(.05+n*.015));
        }
        continue;
      }
      if(rain){
        for(let n=0;n<4+layer;n++){
          const u=x+(n<3?1:0),v=y+n;
          if(weather[v*W+u]===a)pixel(u,v,0xcbf2ff,.12+n*.047);
        }
      }else{
        const opacity=.53+layer*.14+.08*sin(phase*1.7);
        pixel(x,y,0xfffaf9,opacity);
        if(layer===2&&j%5<2)for(const [u,v] of [[x,y-1],[x,y+1],[x-1,y],[x+1,y]]){
          if(weather[v*W+u]===a)pixel(u,v,0xe3f4ff,opacity*.49);
        }
      }
    }
  }
  return {openView,plum,bamboo,weatherFX};
}
