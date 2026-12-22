'use strict';

// 展器和织作。尺寸、朝向和投影在一处指定，标签锚点、棱边和纹样取自同一个展品。
function createExhibits(engine,space,river,OBJ,silk,state,kit){
  const {view,pick,face,cube,up,left,right,bar,spot,ball,lathe,shade,shine,marker,expose}=space;
  const {mix,tone}=engine;
  const {frame,palette,lantern,stopIds,catSite,displayLamp}=kit;
  const {walnut,oak,honey,rose,ink,brass,lacquer,jade,celadon}=palette;
  const black=0x39212c,gold=0xf6b558,ivory=0xffecb5;
  const textile=(id,u,v)=>{
    const {data:src,w,h}=silk(id),ix=clamp(floor(u*w),0,w-1),iy=clamp(floor(v*h),0,h-1);
    const j=(ix+iy*w)*4;
    return src[j]<<16|src[j+1]<<8|src[j+2];
  };
  function border(id,a,b,w,h){
    const x=a*w,y=b*h,k=min(x,w-x,y,h-y);
    if(k<1.4)return 0x47202d;
    if(k<2.5)return 0xecac55;
    if(k<4.6)return 0x973026;
    if(k<5.9)return 0xffda83;
    if(k<7)return 0x542139;
    if(k<9)return id===1?0xffe1ac:0xb66940;
    return textile(id,(x-9)/(w-18),(y-9)/(h-18));
  }
  function center(){
    const u=201,v=206,z=9;
    // A stepped brocade medallion. The ring of pearls is inlaid into the wood.
    shade(u-47,v-47,z,94,94,31,.6);
    lathe(u,v,z,[0,61,2,62,4,62,6,60.5,7,60,8,59],
      [0x392831,0x4b413e,0xb97941,0x433534,0xc58c55,0x3f5251,
       (i,j)=>{
        const r=hypot(i,2*j)*Math.SQRT1_2;
        const a=atan2(j*2,i);
        if(r>57)return r>58?0x3b3838:0xc59359;
        if(r<49)return 0x3b5854;
        const crest=abs(cos(a*24));
        if(abs(r-52-crest*2.5)<.92||abs(r-53+crest*2.5)<.92)return 0xdbaa69;
        return r<50?0xd59655:0x254445;
      }]);
    for(let i=0;i<48;i++){
      const a=i*tau/48;
      spot(u+52*cos(a),v+52*sin(a),z+8.4,0xffdd84);
    }
    const x=u-41,y=v-29;
    pick(OBJ.VITRINE,u,v,62);
    cube(x-3,y-3,17,88,64,3,ink);
    cube(x-2,y-2,20,86,62,2,brass);
    cube(x,y,22,82,58,3,walnut);
    cube(x+1,y+1,25,80,56,12,rose);
    cube(x,y,37,82,58,2,brass);cube(x-2,y-2,39,86,62,3,ink);
    cube(x-1,y-1,42,84,60,2,walnut);
    // Lacquered skirt with mortised brass corner pieces and a central label.
    for(let offset of [2,8,71,77])cube(x+offset,y-.3,24,3,58.6,14,oak);
    for(const axis of ['north','west']){
      const {surface:F}=frame(axis),north=axis==='north';
      const d=north?y+57.25:x+81.25,w=north?82:58;
      F(d,(north?x:y)+1,26,w-2,10,(a,b)=>{
        const xx=a*w;
        if(xx<4||xx>w-4||abs(b-.5)>.38)return 0x985335;
        if(abs(abs(xx%14-7)*.66+abs(b-.5)*12-4)<.88)return 0xc78245;
        return 0x733337;
      });
    }
    cube(u-12,y+57.6,25,24,1,12,ink);
    left(u-11,y+58.7,26,22,10,(a,b)=>abs(b-.5)>.38||a<.05||a>.95?0xa35e31:
      (b>.58&&b<.72||b>.28&&b<.4&&a<.68)&&a>.16&&a<.84?0x9e562f:0xf3cc84);
    // A genuine inclined surface. The frame, glass and sample have identical slopes.
    const w=88,d=58,angle=25;
    const top=[u-w/2,v-d/2,44+angle];
    right(u+w*.5,v-d/2,43,d,angle+1,(a,b)=>b>1-a?null:0x6b3030);
    for(const a of [0,w-2])cube(top[0]+a,top[1],43,2,2,angle+1,brass);
    face(top,[w,0,0],[0,d,-angle],(a,b)=>{
      const c=border(1,a,b,w,d);
      const f=a*.86+b*.4;
      const glass=f>.39&&f<.45?.097:f>.46&&f<.47?.13:f>.98?.055:.008;
      return mix(c,0xfff9dc,glass);
    },1);
    bar(top,[top[0]+w,top[1],top[2]],0xffdda1);
    bar([u-w*.5,v+d*.5,44],[u+w*.5,v+d*.5,44],0xffc768);
    for(const a of [-1,1])for(const b of [-1,1]){
      const i=u+w*.5*a,j=v+d*.5*b,h=b===-1?69:44;
      ball(i,j,h,2,2,0xc08640);spot(i,j,h+1,0xffefbc);
    }
    pick();
    if(state.trackLightsOn){
      shine(u-16,v+12,105,110,.87,'gallery');
      shine(u+30,v+19,92,74,.38,'gallery');
    }
  }
  function wallScroll(axis,id,q,z,w,h){
    const {surface:F,timber:T,xyz}=frame(axis);
    pick(stopIds[id-1],...xyz(6,q+w/2,z+h/2));
    T(2.8,q-1,z-1,2,w+2,h+1,ink);
    F(5.2,q,z,w,h,(a,b)=>border(id,axis==='west'?1-a:a,1-b,w,h));
    for(const y of [z,z+h]){
      T(4,q-4,y-1.5,3,w+8,3.4,walnut);
      T(6,q-4,y+.6,1,w+8,.9,oak);
      for(const u of [q-4,q+w+2])T(3.5,u,y-1.7,4,2,4,brass);
    }
    for(const u of [q+2,q+w-2]){
      bar(xyz(5,u,z),xyz(5,u,z-7),0xb87c38);
      T(4,u-1,z-11,2,3,6,0xb8472c);
    }
    shine(...xyz(38,q+w*.47,z+h*.67),89,.42,'gallery');
    pick();
  }
  function smallRoll(id,x,y,z){
    const w=64,d=39;
    pick(stopIds[id-1],x+w/2,y+d/2,z+22);
    if(state.trackLightsOn)shine(x+w*.5,y+d*.5,z+54,77,.62,'gallery');
    shade(x,y,z,w,d,13,.63);
    furniture(x,y,z,w,d,13,walnut);
    cube(x-1,y-1,z+13,w+2,d+2,2,brass);
    right(x+w,y,z+15,d,12,(a,b)=>b<=1-a?0x813332:null);
    face([x,y,z+27],[w,0,0],[0,d,-12],(a,b)=>border(id,a,b,80,54),1);
    for(const u of [x,x+w]){
      bar([u,y-2,z+28],[u,y+d+2,z+15],0x723a31,3);
      bar([u,y-2,z+29],[u,y+d+2,z+16],0xe9944b);
      ball(u,y+d+3,z+15,2,2,0xffbd65);
    }
    pick();
  }
  function fabricStand(x,y,z){
    // A free-standing cloth sample in a slim pegged frame with silk tassels.
    pick(OBJ.PEDESTAL_6,x+29,y+15,z+26);
    if(state.trackLightsOn)shine(x+29,y+40,z+38,63,.52,'gallery');
    shade(x,y,z,58,28,10,.64);
    for(const u of [x+1,x+54]){
      cube(u-2,y,z,7,27,2,ink);
      cube(u-1,y+1,z+2,5,25,1.6,walnut);
      cube(u,y+11,z+2,3,4,49,walnut);
      cube(u-.5,y+10.5,z+47,4,5,2,brass);
      cube(u,y+11,z+51,3,4,1.6,oak);
      bar([u+1,y+3,z+4],[u+1,y+12,z+16],0x95523a,2);
    }
    for(const t of [11,48]){
      cube(x-3,y+12,z+t,64,3,3,walnut);
      bar([x-3,y+15,z+t+2.2],[x+61,y+15,z+t+2.2],0xdd9455);
    }
    left(x+5,y+15.2,z+10,48,38,(u,v)=>border(6,u,1-v,90,62));
    for(let u=x+5;u<x+53;u+=2){
      bar([u,y+15,z+10],[u,y+15,z+6-u%3],u%4?0xd3914b:0xe5b264);
    }
    pick();
    a.plant(x+8,y+26,z,.51,2,-1,0x6f9491);
  }
  function furniture(x,y,z,w,d,h,wood){
    shade(x,y,z,w,d,7,.49);
    for(const a of [x+1,x+w-4])for(const b of [y+1,y+d-4]){
      cube(a,b,z,3,3,h-2,wood);
      cube(a-.5,b-.5,z+2,4,4,1.5,oak);
    }
    cube(x+1,y+1,z+h-6,w-2,d-2,4,wood);
    cube(x-1,y-1,z+h-3,w+2,d+2,3,wood);
  }
  function cushion(){
    const [x,y]=catSite;
    pick(OBJ.CAT,x,y,23);
    shade(x-14,y-14,9,28,28,14,.69);
    lathe(x,y,9,[0,19,2,22.5,4,22.5,5,22,6,21,7,20,8,18],[0x57212a,0x3c695e,0xf4bd61,0x387265,0x579d86,0x9ec798,0x7bac87]);
    pick();
  }

  function loom(){
    // Treadles in front of the warp, overhead harness and a cloth beam.
    const x=287,y=23,z=34;
    pick(OBJ.LOOM,x+35,y+34,z+44);
    shade(x,y,z,72,67,16,.68);
    cube(x-5,y-4,z,81,69,2,ink);
    cube(x-4,y-3,z+2,79,67,1.5,oak);
    for(const i of [x,x+64]){
      cube(i,y,z+3,5,64,6,walnut);
      for(const j of [y+1,y+32,y+57]){
        const h=j===y+57?24:63;
        cube(i,j,z+6,5,5,h,walnut);
        cube(i+.4,j+4.5,z+7,1,1,h-1,oak);
        cube(i-.4,j-.4,z+h+2,6,6,2,oak);
      }
      cube(i,y,z+27,5,64,5,oak);
      cube(i,y-3,z+67,6,46,5,walnut);
      bar([i+3,y+58,z+10],[i+3,y+34,z+27],0x6c3526,3);
    }
    for(let j of [-1,14,32,57]){
      cube(x+1,y+j,z+10,66,3,4,walnut);
      if(j<45)cube(x-2,y+j,z+67,73,5,5,oak);
    }
    // Spaced upper beams, paired harness cords and small wooden pulleys.
    for(let i=x+8;i<x+64;i+=7){
      cube(i,y-2,z+71,2.5,43,1.7,walnut);
      bar([i,y-2,z+73],[i,y+39,z+73],0xd3945f);
      for(let q of [14,28]){
        const u=i+1,v=y+q;
        ball(u,v,z+73,2.2,2.2,0x6c3b35);
        ball(u,v,z+73.5,1.35,1.35,0xf4bc77);
        bar([u,v,z+69],[u,v,z+31],q===14?0xbb763c:0xe6a85d);
        bar([u+1.75,v,z+70],[u+1.75,v,z+32],q===14?0xedc276:0xffdb93);
      }
    }
    for(const [j,h] of [[12,40],[23,49],[31,57]])cube(x+4,y+j,z+h,60,2.5,2,walnut);
    face([x+4,y,z+24],[60,0,0],[0,56,6],(a,b)=>{
      const n=floor(a*60);
      if(b>.49){
        const t=abs((n+4)%15-7)+abs((b-.74)*63);
        return t>6&&t<8||n<3||n>56?0xf8c066:t<4?0xbb4230:n%3===1?0x1a4555:0x255663;
      }
      return n%4===1?0x945538:n%5===2?0xe18b3f:0xffdb8c;
    },1);
    cube(x-2,y+55,z+28,72,4,4,walnut);
    bar([x+4,y+59,z+31.8],[x+64,y+59,z+31.8],0xe2aa68);
    for(let i=0;i<11;i++){
      const q=x+7+i*5;
      bar([q,y+59.6,z+27],[q+2,y+59.6,z+25],0xcf9f56);
    }
    left(x+5,y+59.5,z+20,59,11,(f,g)=>{
      const stitch=abs(f*59%11-5.5)+abs(g-.57)*12;
      return f<.05||f>.95||g<.14?0xd89042:stitch<1.6?0xca5e3e:stitch<2.8?0xffd184:0x2c5861;
    });
    for(let i=0;i<8;i++)cube(x+13+i*5,y+41,z+5,3,17+i%2*2,2,walnut);
    cube(x+1,y+31,z+29,67,3,3,oak);
    marker('shuttle',x+33,y+40,z+32);
    shine(x+39,y+52,z+55,79,.42,'gallery');
    pick();
    furniture(x+17,y+66,z,37,9,10,walnut);
    a.pad(x+18,y+66,z+10,35,9,4,0x396866);
  }
  function displayFour(){
    const x=390,y=188,on=state.ped4LanternOn;
    pick(OBJ.PEDESTAL_4,x+2,y,37);
    furniture(x-17,y-31,9,34,62,9,walnut);
    cube(x-18,y-32,18,36,64,1.8,walnut);
    for(const dy of [-28,25]){
      cube(x-2,y+dy,19.8,4,3,52,walnut);
      cube(x-2.5,y+dy-.5,20,5,4,2.7,brass);
      cube(x-2.5,y+dy-.5,67,5,4,2.3,brass);
    }
    cube(x-2.5,y-33,71,5,66,3,walnut);
    bar([x+2.5,y-33,73],[x+2.5,y+33,73],0xf2ae5d);
    right(x+1.8,y-25,21,50,31,(s,t)=>border(4,1-s,1-t,80,56));
    cube(x-1.5,y-30,51,4,60,2,brass);
    for(const offset of [-13,13]){
      bar([x,y+offset,71],[x,y+offset,66],0x8d5132);
      lantern(x,y+offset,54,5.2,on,false);
    }
    pick();
  }
  function fixedLamps(){
    // This light shares the rail cap. No floor stand can intersect the dais.
    const [x,y,z]=displayLamp;
    pick(OBJ.TRACK_LIGHTS,x,y,z+10);
    lathe(x,y,z,[0,3,.9,3.2,2,2,3.4,3],[0x704335,0xc67c3e,0x815033,0xfecc67]);
    lantern(x,y,z+3.4,6,state.trackLightsOn);
    for(const [u,v,h,end] of [[12,165,71,117],[157,9,74,114]]){
      pick(OBJ.PILLAR_LANTERN,u,v,h+8);
      bar([u,v,h],[u,v,end],0x7c4228,2);
      bar([u,v,end],[u>100?u:2,u>100?2:v,end],0x8c5132,2);
      lantern(u,v,h,6.4,state.pillarLanternOn,false,true);
    }
    pick();
  }
  const a=createAtelier(engine,space,kit);
  // 在同一件布上连续排纹，织物经过椅面后垂落，末端是松散的穗。
  function throwOver(x,y,z,w,d,drop,ground,weft){
    function fabric(u,t){
      const edge=min(t,1-t)*d;
      if(edge<1||abs(edge-2)<.52)return weft;
      const lozenge=abs((u+2)%8-4)+abs((t*d+2)%8-4);
      return tone(lozenge<1.45?weft:ground,.086*sin(t*d*1.1)+.034*cos(u*2));
    }
    up(x,y,z,w,d,(u,t)=>fabric(u*w,t));
    right(x+w,y,z-drop,d,drop,(t,s)=>tone(fabric(w+(1-s)*drop,t),s<.14?.15:-.23));
    for(let i=1;i<d;i+=2)bar([x+w,y+i,z-drop],[x+w+.5,y+i,z-drop-2-i%3],weft);
  }
  function windowSeat(){
    a.books('north',3,37,9,101,21,1);
    a.albums(98,6,30.5,2);
    a.ceramic(88,11,30.5,2.6);
    a.plant(54,11,30.5,.67,0,3,0x5f9087);
    a.plant(149,12,9,1.17,1,-1,0xd27a4e);
    a.floorVase(19,23,9,1.24,0x386370,1);
    a.mat(12,41,9,72,86,0x40706b,0xe4bd82,true);
    shade(11,53,9,28,66,9,.76);
    // Three cushions, a padded back, two arms and a woven ochre throw.
    for(const x of [13,35])for(const y of [55,115])cube(x,y,9,3,3,6,walnut);
    cube(10,52,13,29,68,5,walnut);
    a.pad(10,53,17,7,66,19,0xe4bb8d);
    for(let i=0;i<3;i++)a.pad(16,57+19*i,17,23,19.1,7,0xf3d9ab);
    for(const y of [52,114])a.pad(11,y,17,28,5.7,12,0xd2aa81);
    throwOver(17,88,24.3,22.3,17,10,0xcf683b,0xffda83);
    a.pillow(17,65,24,16,0x426c75,1);
    a.pillow(18,78,24,11,0xde9b4f);
    a.pillow(18,98,24,15,0x9c4b3c,1);
    shade(52,71,9,23,32,7,.6);
    furniture(52,70,9,23,34,12,walnut);
    cube(51,69,20.6,25,36,1.6,oak);
    a.tea(54,72,22.2);a.bound(56,90,22.2,11,9,0x345865,true);
    a.tableLamp(20,133,9,38,8);

    // Suspended planter at the far end of the glazing.
    for(const v of [133,144])bar([10,138,116],[10,v,91],0xb78650);
    a.plant(10,138,86,.73,0,-1,0xffd294);a.trailing(14,139,92,25);
  }
  function library(){
    a.books('west',8,257,18,30,39,2);
    a.plant(14,276,57.5,.67,1,1,0x887880);
    a.trailing(22,283,58,21,0);a.albums(9,260,57.5,2,10);
    pick(OBJ.CODEX_CASE,39,218,39);
    furniture(19,182,18,29,72,18,walnut);
    cube(18,181,35.6,31,74,2,oak);
    a.mat(19,198,37.6,30,39,0x39605c,0xeeae61);
    a.ledger(27,210,38);a.albums(26,240,37.6,3,14);
    a.tableLamp(26,191,37.6,7,6.1);
    lathe(24,232,38,[0,3,1,3,7,3.3],[0xae632e,0x536f6c,0x482d32]);
    for(let k=0;k<4;k++){
      const x=21+k*2,y=229+k,h=50+((k+1)*7)%5;
      bar([24,232,43],[x,y,h],k%2?0xca8446:0x603432);
      bar([x,y,h],[x+.5,y,h+2],0x392d32);
    }
    a.ceramic(39,201,37.7,2.6);
    pick();
    furniture(50,209,18,14,22,6,walnut);
    a.pad(50,209,24,14,22,4,0xb3503e);
    a.plant(36,279,18,.94,0,-1,0x4c7c7b);
  }
  function dyeStudio(){
    const hues=[0x2c487e,0xe7ad4d,0x3c847b,0xae3934,0x273957,0x6392a6];
    pick(OBJ.RACK,222,7,89);
    cube(194,4,118,55,4,3,walnut);
    bar([193,8,120],[250,8,120],0xe8aa64);
    for(let i=0;i<6;i++){
      const q=196+8.4*i,h=[47,55,52,58,48,54][i],col=hues[i];
      cube(q,6,118,7.9,3,4,brass);
      left(q,8,119-h,7.9,h,(a,b)=>{
        const thread=abs(a-.5),y=b*h;
        if(thread>.44||y<1||abs(y-7)<.8)return 0xebbf70;
        if(abs(y-4)+thread*6<1.7||abs(y-15)+thread*7<1.4)return 0xf3c479;
        return tone(col,.1*cos(a*9)-.06*cos(a*18));
      });
      for(let j=1;j<8;j+=2)bar([q+j,8,119-h],[q+j,8,116-h-j%3],0xdb9660);
    }
    pick();
    a.basket(264,50,34,9);
    pick(OBJ.DYE_CASE,224,42,56);
    furniture(200,26,34,41,25,15,walnut);
    cube(199,25,48.7,43,27,1.9,oak);
    for(let i=0;i<6;i++){
      const x=204+(i%4)*8,y=32+(i>3?10:0);
      a.spool(x,y,50.6,3.6,[11,14,13,11,8,9][i],hues[i]);
    }
    for(let i=0;i<3;i++){
      const x=219+i*6;
      lathe(x,44,50.6,[0,1.9,2,2.6,4,2.8],[0x59403d,0xffcf8d,hues[2*i]]);
    }
    a.tableLamp(236,32,50.6,9,4.8,state.dyeLightOn);
    pick();
    a.plant(389,20,34,1.4,1,3,0x588179);
    a.basket(374,64,34,9);
    a.plant(188,88,34,1.02,1,2,0xd4905c);
    a.plant(271,6,65,.63,0,-1,0x4b7878);
    a.trailing(273,10,66,17,1);
  }
  function teaCorner(){
    a.mat(160,289,9,84,73,0x355959,0xe9b667,true);
    furniture(181,347,9,49,14,7,walnut);
    a.pad(181,347,16,49,14,5,0xdfbc91);
    up(198,346.8,21.2,15,14.5,(s,t)=>min(s,1-s)<.13?0xf3b875:0x984336);
    left(198,361.4,13.6,15,7.8,(s,t)=>min(s,1-s)<.13||t<.22?0xe0a967:0x8f3432);
    for(let i=199;i<213;i+=2)bar([i,361.4,13.6],[i,361.4,11.6],0xf2bd77);
    a.basket(253,332,9,7.3);

    pick(OBJ.INCENSE,146,293,34);
    furniture(135,283,9,22,21,13,walnut);
    cube(134,282,22,24,23,1.7,oak);
    a.mat(138,284,23.7,16,18,0x48475b,0xda9754);
    lathe(146,293,24,[0,3,1,3,2,2.3,4,5.4,7,5,8,5.6,9,4,11,2.8],
      [0x67392e,0xdda752,0x425757,0x5c7d71,0xb58346,0x6d5134,0x8c7950,0xf6ba5b]);
    ball(146,293,36,1.4,1.5,0xc59651);
    if(state.incenseOn){
      marker('smoke',146,293,38,8);
      shine(146,293,38,25,.25);
    }
    pick();
    a.tableLamp(165,334,9,15,6.4);
  }
  function veranda(){
    // One inset planter to the west, a low run of linen drawers to the east.
    shade(7,309,9,23,45,10,.63);
    cube(7,309,9,23,45,14,walnut);cube(6,308,22,25,47,3,oak);
    up(9,311,25.2,19,41,0x482d32);
    for(let v=311;v<=350;v+=8.3)cube(29.5,v,10,1.2,2,12,ink);
    expose(3);
    a.sprig(16,317,25,.61,1,3);a.sprig(23,328,25,.58,0,0);
    a.sprig(20,347,25,.56,1,1);
    if(state.mood===4){
      cube(6,308,25,25,2,1.4,0xd6e7f5);cube(6,309,25,2,44,1.5,0xe8f4ff);
      cube(6,352,25,24,2,1.5,0xc7d8ed);
    }
    expose();
    a.plant(37,346,9,.76,0,2,0x4c685e);
    a.books('north',338,304,9,75,18,1);
    a.albums(313,340,27.4,3,14);
    a.tableLamp(347,345,27.4,9,7.4);
    a.floorVase(370,345,27.4,1.01,0x3c6a74,0);
    a.plant(395,259,9,1.23,1,-1,0xc68558);
  }
  function annex(){
    windowSeat();library();dyeStudio();teaCorner();veranda();
  }
  return function install(){
    wallScroll('west',2,184,47,84,56);
    wallScroll('north',3,46,39,91,60);
    center();cushion();
    smallRoll(5,303,258,9);
    fabricStand(67,311,9);
    loom();displayFour();fixedLamps();
    annex();
  };
}
