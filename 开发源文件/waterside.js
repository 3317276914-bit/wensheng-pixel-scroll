'use strict';

// 江岸与花木。窗景使用同一幅江面，雨雪读取绘制时留下的室外遮挡信息。
function createWaterside(ink,OBJ,state){
  const {W,H,put,read,row,box,stroke:L,chain,polygon:P,disk:D,arc,wash,choose,region,
    mix,tone,weather,pixel,outside}=ink;
  const season=()=>state.mood===4;
  const bank=128,dx=251,dy=97;
  // 天顶、天际、日月、远岭、近岭、林影、黛瓦、江水、碎光、霞云
  const palette=[
    [0x645286,0xffb872,0xfff7c4,0xd78975,0x92617b,0x52405f,0x32243f,0x686180,0xffdc82,0xff9673],
    [0x0d1949,0x8182be,0xffffdc,0x545c98,0x333e79,0x1c2950,0x14182f,0x234576,0xadccfc,0x5661a1],
    [0x455f7c,0xdae1d4,0xdcf2ef,0x91afb7,0x638392,0x345465,0x24364d,0x47818a,0xd1eff2,0xb7c6cf],
    [0x4198ce,0xffe8ad,0xfffee0,0x98bec2,0x64989e,0x336c72,0x263e52,0x429da4,0xfff1a2,0xfff7d9],
    [0x525e96,0xffcfbc,0xfffdde,0xb0a9c7,0x777fa8,0x474e74,0x293153,0x657ea6,0xf9d8bb,0xd3c4db]
  ];
  const orb=[[322,100],[329,90],[321,94],[339,85],[318,101]];
  let lastMood=-1,landscape;
  function skyline(){
    const rng=createRng(33899);
    const [sky,low,sun,far,near,tree,tile,water,glint,cloud]=palette[state.mood];
    const night=state.mood===1,rain=state.mood===2,ice=season(),day=state.mood===3;
    const [sx,sy]=orb[state.mood],lit=night?0xffb55e:day?0xfce4a6:0xffbc69;
    // 一像素一采样，云的亮边与树梢不再被窗格二次缩放。
    for(let y=0;y<=bank;y++){
      const t=clamp((y-48)/74);
      const c=mix(sky,low,t**1.55);
      row(200,586,y,c);
      if(!rain&&!night)row(200,586,y,cloud,.27*clamp(1-abs(y-93)/23));
    }
    if(night)for(let j=0;j<126;j++){
      const x=rng.I(229,552),y=rng.I(39,104);
      put(x,y,sun,rng.R(.24,.94));
    }
    // 绉云的底部用平直的断线，轮廓以成组的像素块向上堆叠。
    function cloudBank(cx,cy,w,h){
      const c0=mix(read(cx,cy),cloud,night?.38:.85);
      const shine=mix(c0,rain||night?low:sun,night?.2:rain?.35:.7);
      for(let i=-w;i<=w;i++){
        const q=i/w,g=1-q*q;
        const thick=round(g*h*(.73+.27*cos(i*.41)+.20*sin(i*.86))+.3*sin(i*1.71));
        if(thick<1)continue;
        const y=cy-thick;
        box(cx+i,y,1,thick,c0,.83);
        if(i<-1||sin(i*.32)>.15)put(cx+i,y,shine,.78);
      }
      row(cx-w-6,cx+w+3,cy,shine,.65);
      row(cx-w*.6,cx+w+10,cy+2,c0,.65);
    }
    for(const a of [[300,78,23,6],[274,95,24,10],[367,87,30,10],[430,82,22,5],
      [497,74,32,10],[519,103,19,6],[294,105,13,4]])cloudBank(...a);
    for(let i=0;i<58;i++){
      const x=rng.I(230,550),y=rng.I(72,113);
      row(x,x+rng.I(1,12),y,night?cloud:mix(cloud,sun,.54),rng.R(.1,.51));
    }
    if(!rain){
      const r=night?7:day?7:8;
      wash(sx,sy,night?24:50,night?23:34,glint,night?.4:.57);
      wash(sx,sy,r*2,r*2,sun,.63);
      D(sx,sy,r,r,sun);
      if(night){
        D(sx-2,sy+2,2,2,0xe2bc91,.33);
        D(sx+2,sy-3,3,1.5,0xc5b892,.43);
        put(sx-4,sy-3,0xecdebf);
      }else{
        row(sx-16,sx-4,sy+4,low,.62);
        row(sx-6,sx+18,sy+7,low,.52);
      }
    }
    // 山脊亮面、山腰岚气和两岸不同距离的树林。
    for(let layer=0;layer<3;layer++){
      const c=[far,near,tree][layer];
      let grit=0,last=0;
      for(let x=205;x<581;x++){
        grit=grit*.76+rng.R(-.96,.96);
        const a=x*.048+layer*11;
        const wave=sin(a)+.51*cos(2.1*a)+.28*sin(.23*x+layer*7);
        const pass=clamp(1-abs(x-323)/35);
        const y=round([101,111,121][layer]+wave*(6-layer)+pass*(12-layer*1.5)+grit);
        const ridge=mix(c,low,.22*pass);
        box(x,y,1,bank-y+1,ridge);
        const n=ice?3:1;
        if(layer===2&&y<bank-1){
          const h=rng.I(0,4);
          box(x,y-h,1,h+2,mix(ridge,tile,.21));
          if(x%6===0)D(x,y-h,2,1.6,ridge);
          if(ice||x%4===0)put(x,y-h,ice?0xd4dcfc:low,ice?.92:.33);
        }else if(y<last||ice)box(x,y,1,n,ice?0xe7eaff:low,ice?.7:.35);
        last=y;
      }
      if(layer<2)for(let y=100;y<129;y++){
        const strength=clamp((y-102-layer*7)/14);
        row(210,579,y,rain?0xd3e3eb:low,strength*(rain?.68:night?.21:.42));
      }
    }
    // 江楼的檐、斗拱、窗纸逐级缩小，晨光下瓦面偏青，暮雪时屋脊覆白。
    function roof(x,y,w,h,hero=false){
      const wall=hero?mix(tile,0xbb6140,day?.62:.41):mix(tree,near,.36);
      box(x-w+2,y,w*2-3,h,wall);
      for(let k=-w+3;k<=w-3;k+=4){
        box(x+k,y+1,2,max(1,h-2),lit,hero?(night?.98:.8):.29+.45*rng.rand());
        if(hero&&night)put(x+k,y+2,0xffffb0);
      }
      row(x-w+1,x+w-1,y+h,tile);
      const pitch=hero?5:3;
      for(let i=-w;i<=w;i++){
        const q=abs(i)/w,curl=q>.73?round((q-.73)*11):0;
        const a=y-2-round(pitch*(1-q)**2)-curl;
        box(x+i,a,1,y-a+1,tile);
        put(x+i,a,ice?0xe4efff:mix(near,lit,hero?.59:.24));
        if(i%3===0&&curl===0)put(x+i,a+1,near,.66);
        put(x+i,y+1-curl,hero?0xb96738:tile);
      }
      if(hero){
        row(x-w+1,x+w-1,y+h-1,0xb66440);
        for(const s of [-1,1])put(x+s*w,y-6,lit);
      }
    }
    for(const x of [223,238,252,263,345,359,373,401,424,443,456,496,514,534,549,565])
      roof(x,122-rng.I(0,5),rng.I(6,12),8);
    const tx=476;
    box(tx-9,98,19,28,tile);
    L(tx,87,tx,100,tile);put(tx,87,lit);
    for(let n=0;n<3;n++){
      const y=98+8*n;
      roof(tx,y,8+3*n,n===2?11:7,true);
      if(n>0)for(let i=-1;i<=1;i++){
        const a=tx+4*i;
        box(a-1,y-6,2,2,lit);
        if(night)put(a,y-6,0xffffb3);
      }
    }
    for(const xx of [tx-11,tx+11])box(xx,113,2,12,tile);
    for(const x of [tx-6,tx+7])box(x,114,1,8,tile);
    if(!day)wash(tx,110,18,18,lit,night?.24:.1);
    for(const x of [234,243,256,344,356,367,387,439,454,495,505,529,540]){
      const y=rng.I(116,124),c=ice?0xa1adce:night?0x2a3055:day?0x407573:0x934b54;
      L(x,y,x-1,128,tile,2);
      for(let j=0;j<15;j++){
        const u=rng.I(-6,6),v=rng.I(-5,3)+round(abs(u)*.4);
        D(x+u,y+v,3,2,mix(c,tile,(v+6)/13));
        if(v<0)row(x+u-1,x+u+1,y+v-2,ice?0xe3edff:low,ice?.83:.43);
      }
    }
    // 西窗石拱桥，保留拱孔内的远岸和水面。
    for(let x=261;x<=320;x++){
      const d=(x-292)/27,top=round(115+10*d*d);
      if(top>127)continue;
      const base=abs(d)<.45?round(129-10*sqrt(1-(d/.45)**2)):129;
      if(base<128)box(x,base,1,129-base,mix(near,low,.53));
      box(x,top,1,base-top,tile);
      put(x,top,mix(near,low,.7));put(x,base-1,mix(near,glint,.3));
      if(x%6===0)box(x,top-3,1,4,tile);
      put(x,top-3,ice?0xe4edff:tree);
      if(x%4===2)put(x,top+2,near,.48);
    }
    for(const x of [281,297,310]){
      const y=round(115+10*((x-292)/27)**2);
      L(x,y-7,x,y,tile);
      box(x-1,y-8,3,3,lit);
      row(x-1,x+1,y-9,tile);put(x,y-7,0xfff8bc);
      if(!day)wash(x,y-6,6,7,lit,.42);
    }
    row(206,573,bank,tile,.65);
    // 水面用倒映的岸线作底，逐行错开。低空的金光只出现在碎浪上。
    for(let y=bank+1;y<208;y++){
      const d=y-bank,w=clamp(d/53),c=mix(water,tile,w*.48);
      const ref=bank-1-round(d*.85+sin(d*1.56)*1.3);
      const swing=round(rng.R(-2,2)*(1+w));
      for(let x=209;x<=575;x++){
        const back=read(x+swing+round(sin(x*.19+d)*1.4),ref);
        let value=mix(c,back,.56-w*.39);
        const f=clamp(1-abs(x-sx+swing)/(14+d*.23));
        value=mix(value,glint,(rain?.13:night?.45:.71)*f*f);
        put(x,y,value);
      }
      for(let j=0;j<27;j++){
        const x=rng.I(222,565);
        row(x,x+rng.I(1,7),y,j%3===0?tile:mix(glint,water,.38),rng.R(.08,.46));
      }
      if(d<47)for(let j=0;j<3;j++){
        const x=sx+round(rng.R(-.5,.5)*(12+d*.43));
        row(x,x+rng.I(1,6),y,j===0?sun:glint,rng.R(.36,.97)*(rain?.31:1));
      }
    }
    for(const x of [281,297,310,356,470,482,513,535]){
      for(let d=1;d<27;d+=rng.I(2,5)){
        const u=x+rng.I(-3,3);
        row(u,u+rng.I(1,3),bank+d,lit,(1-d/32)*(day?.25:.86));
      }
    }
  }
  function openView(){
    if(lastMood!==state.mood){
      ink.reset();skyline();
      landscape=ink.ground.slice(0,208*W);lastMood=state.mood;
    }
    return (x,y,west)=>landscape[west?y*W+x:(y-dy)*W+x-dx];
  }
  // 西露台的探枝梅。按原生像素落笔，根颈对准花池土面 (73,145)。
  // 侧枝先落墨，主干回锋压在上面，留出枝间的透空和右侧挂锦的位置。
  let plumX=0,plumY=0;
  function plum(x,y){
    const ox=round(x)-73,oy=round(y)-145,m=state.mood,snow=season();
    plumX=ox;plumY=oy;
    const shade=[0, .28, .17, .06, .13][m];
    const paint=(c,weight=1)=>mix(c,m===3?0xfff1bb:m===2?0x315766:0x303263,shade*weight);
    const [deep,bark,ochre,amber]=
      [0x422333,0x794339,0x975a40,0xce8953].map(c=>paint(c));
    region(3);
    const dot=(u,v,c)=>put(ox+u,oy+v,c);
    const stroke=(c,...pts)=>chain(pts.map((n,i)=>n+(i%2?oy:ox)),c);
    // 每一节给出 (横坐标、纵坐标、半径)。沿枝干截面取色，右上迎窗，左下映着暮色。
    // 同一枝的转弯处只取轴心最近的一节，避免每次落笔都多压上一道深色边。
    const stride=136,section=new Float32Array(stride*154);
    function limb(...pts){
      section.fill(2);
      for(let i=3;i<pts.length;i+=3){
        const x=pts[i-3],y=pts[i-2],r=pts[i-1],ex=pts[i],ey=pts[i+1],er=pts[i+2];
        const dx=ex-x,dy=ey-y,len2=dx*dx+dy*dy,w=Math.ceil(max(r,er));
        for(let b=min(y,ey)-w;b<=max(y,ey)+w;b++){
          for(let a=min(x,ex)-w;a<=max(x,ex)+w;a++){
            const t=clamp(((a-x)*dx+(b-y)*dy)/len2);
            const u=a-x-t*dx,v=b-y-t*dy,radius=max(.64,r+(er-r)*t);
            const d=(u*u+v*v)/(radius*radius),index=b*stride+a;
            if(d>1||d>=section[index])continue;
            section[index]=d;
            const side=(u*.83-v*.57)/radius;
            const grain=.066*sin(side*13+b*.28)+.045*cos(a*4.8-b*1.9);
            const light=.39+side*.61+.10*sin(.31*a+.12*b)+grain;
            const c=light<.55?mix(deep,bark,light/.55):mix(bark,amber,(light-.55)*1.6);
            dot(a,b,c);
          }
        }
      }
    }
    // 长枝一低一高。上梢朝窗，左梢越过围栏，短枝沿节交替生长。
    limb(66,105,4,76,97,3.6,82,86,2.4,91,78,2,103,75,1.7,109,67,1,119,62,.4);
    limb(83,86,1.8,87,72,1.4,86,66,1,92,54,.4);
    limb(100,76,1.1,109,79,.8,117,77,.35);
    limb(55,80,3.1,44,73,2.6,32,72,1.8,21,78,1.2,10,77,.4);
    limb(36,72,1.3,29,65,.9,25,58,.3);
    limb(49,58,2.6,40,47,1.8,31,45,1.1,24,49,.7,12,52,.3);
    limb(44,50,1.4,40,39,1,44,27,.35);
    limb(57,49,1.7,61,35,1.3,56,24,.7,57,14,.3);
    limb(73,38,1.8,86,38,1.2,96,32,.8,109,31,.35);
    limb(73,144,7.1,70,134,6.1,63,125,6.6,60,119,5.9,61,115,5.5,67,106,5.2,
      69,98,5.5,66,91,5,55,81,4.6,49,73,4.1,48,64,3.8,52,55,3.4,
      59,49,2.9,71,43,2.5,78,35,2,81,26,1.5,91,19,.9,95,10,.25);
    // 根、疤结与朝向窗户的断续亮边。
    limb(73,139,4,68,145,2.8,62,146,.35);
    limb(73,141,3.8,80,143,1.5,85,142,.35);
    limb(63,111,2.4,55,109,1.8,51,103,.9,44,99,.4);
    // 节疤、裂隙与短促的反光，避开两侧的外轮廓。
    for(const fissure of [[71,140,69,134,66,131],[61,123,59,119,60,116],
      [66,105,68,101,67,96],[63,90,58,86,56,82],[48,71,48,66,50,61],
      [54,54,58,50],[75,97,78,93]])stroke(mix(deep,bark,.28),...fissure);
    for(const ridge of [[75,141,73,137],[68,129,66,126],[63,121,64,117],
      [69,106,70,103],[69,95,67,91],[64,88,61,85],[52,74,51,71],
      [54,56,58,52],[84,85,88,81]])stroke(mix(ochre,amber,.56),...ridge);
    for(const [u,v] of [[61,118],[66,97]]){
      D(ox+u,oy+v,1.4,2.2,deep);
      stroke(ochre,u+1,v-2,u+2,v,u+1,v+1);
      dot(u,v+2,bark);
    }
    // 羊角短梢和细长的新梢单独勾线，不从同一个点向外放射。
    for(const twig of [
      [79,31,74,24,75,15,71,10],[75,20,69,17,67,13],[87,22,97,21,105,16,110,16],
      [93,15,90,11,90,6],[90,36,96,38,107,36,114,39],[97,32,101,26,101,23],
      [62,36,68,33,69,27],[57,24,51,20,48,15],[58,18,63,12,64,8],
      [41,37,34,33,29,34,25,32],[42,34,49,29,50,24],[31,45,28,41,27,37],
      [21,50,15,46,10,46],[16,51,12,55,6,56],[38,46,34,53,30,54],
      [48,64,55,64,62,59,67,57,72,57],[60,61,60,55],[67,57,73,50,78,49],
      [43,74,39,66,40,60],[23,77,19,71,18,66,13,61],[29,65,33,60],
      [33,72,27,81,23,90,17,94],[27,82,20,84,15,82],[12,77,8,74,5,74],
      [47,76,41,81,34,83,32,88],[39,82,40,88,37,94],
      [87,71,80,65,78,61],[88,62,95,58,103,57,106,52],[90,59,90,51,87,48],
      [102,76,103,68,105,63,105,56],[110,66,113,58,117,52],[117,63,122,59,124,54],
      [108,79,111,83,117,85],[116,77,120,73],[83,89,94,87,99,90,108,89,111,86],
      [98,89,100,95,105,98],[61,110,53,108,46,109,41,106,35,106,31,103],
      [46,108,44,101,40,98],[64,88,62,78,66,71,65,66],[63,76,70,74,73,70]
    ])stroke(mix(deep,bark,.16),...twig);
    for(const tip of [[89,18,90,13,90,8],[58,22,61,16,64,12],[74,22,75,16,72,11],
      [60,61,66,58,71,58],[38,90,37,94],[21,49,15,46,11,46],[60,108,55,108,50,109],
      [90,58,90,52],[63,78,67,71],[67,75,72,71],[121,60,123,55]])stroke(bark,...tip);

    // 花苞、侧开、半开和五瓣正面。用两层胭脂托起受光的粉白花瓣。
    const flowers=[
      ['.32','143','.0.'],
      ['.44.3','15543','13332','.202.','..0..'],
      ['..44...','..553..','5543454','4436333','.23232.','.43043.','.21.21.'],
      ['...455...','..45554..','.3344434.','555323555','454262344','.3322232.','.4541344.','.342.243.','..1...1..']
    ];
    const colors=[
      [0x461f36,0x6b203b,0x83203e,0xa62847,0xd44555,0xf2716a,0xfb995b],
      [0x671d37,0x91203c,0xbe2d48,0xe9495c,0xff786d,0xffb29a,0xffcf65],
      [0x90213e,0xb42645,0xe14956,0xff786c,0xffad94,0xffe6c9,0xffdc54],
      [0xaf374c,0xd14655,0xd84356,0xff958a,0xffc9b4,0xfff0d5,0xffd64a]
    ].map(row=>row.map((c,i)=>paint(c,i>=4?.61:1)));
    function bloom(u,v,size,tint,flip=0){
      const stamp=flowers[size],cs=colors[tint],r=stamp.length>>1;
      for(let j=0;j<stamp.length;j++)for(let i=0;i<stamp[j].length;i++){
        const p=stamp[j][i];
        if(p!=='.')dot(u+(flip?r-i:i-r),v+j-r,cs[p]);
      }
    }
    // 一组花有两三朵朝前的花冠，疏密、大小和开向沿枝交错。
    function spray(u,v,side,bright=2){
      const flower=(a,b,s,c)=>bloom(u+a*side,v+b,s,c,side<0);
      flower(-4,2,2,0);flower(3,4,1,0);flower(6,-1,2,0);
      flower(-7,-1,1,1);flower(3,-4,1,1);
      flower(5,1,1,bright-1);flower(-1,-1,2,bright);
      flower(-5,4,0,1);flower(9,-3,0,2);
    }
    for(const [u,v] of [[24,52],[30,50],[36,49],[38,55],[45,49],[53,48],[56,44],
      [58,28],[64,26],[68,23],[71,29],[85,31],[89,34],[86,26],[94,28],[99,22],
      [24,73],[34,77],[37,76],[88,67],[93,65],[98,65],[104,65],[109,64],[111,69],
      [94,83],[103,82],[99,85],[38,107]])bloom(u,v,2,0);
    for(const pos of [
      [55,24,-1],[71,35,1],[82,26,-1,3],[94,20,1],[98,33,1],
      [39,40,-1],[23,49,1,3],[43,52,1],[64,54,1],
      [31,73,-1],[15,75,1],[39,81,1],[24,86,-1,3],
      [90,63,1],[103,69,-1],[110,61,1,3],[108,79,1],[96,86,-1]
    ])spray(...pos);
    for(const [u,v,s,c] of [
      [59,15,1,2],[72,19,1,1],[78,22,1,2],[88,16,2,1],[92,25,1,2],[65,25,2,1],
      [76,32,3,3],[66,31,2,2],[59,37,1,1],[86,37,2,2],[104,31,1,3],
      [31,35,1,2],[44,32,2,1],[33,46,2,2],[18,52,2,1],[11,54,1,2],
      [39,45,3,3],[49,48,1,1],[55,59,1,1],[70,54,1,3],[37,52,2,1],[54,44,2,1],
      [17,69,1,1],[27,66,2,2],[36,70,2,1],[30,76,3,3],[22,79,1,2],
      [9,77,1,1],[19,92,1,1],[37,90,1,2],[43,78,2,1],
      [88,55,1,2],[96,59,2,2],[103,55,1,1],[87,69,1,1],[102,64,3,3],
      [117,63,2,2],[114,77,2,2],[120,74,1,1],[102,80,2,2],[106,88,1,2],
      [99,94,1,1],[51,107,1,1],[42,105,2,2],[35,104,1,1],[47,101,1,1],
      [64,74,1,1],[67,71,1,2],[70,74,0,1]
    ])bloom(u,v,s,c,(u+v)%2);
    for(const [u,v] of [
      [90,6],[95,11],[71,11],[68,14],[64,8],[49,16],[107,16],[101,24],[112,38],
      [25,32],[45,27],[28,38],[10,46],[7,56],[77,49],[54,64],[39,61],[14,62],
      [6,74],[16,83],[36,94],[78,61],[87,48],[106,52],[117,52],[124,54],
      [122,59],[117,85],[111,86],[105,98],[50,100],[41,99],[31,103],[65,66],[73,70]
    ])bloom(u,v,0,u%3?2:1);
    // 苔台环住根颈，亮面只留在靠窗一边。
    for(const [u,v,r] of [[77,144,5],[68,145,4],[63,145,3],[82,143,3],[72,147,3]]){
      D(ox+u,oy+v,r,2,paint(0x293036));
      D(ox+u,oy+v-1,r-1,1.6,paint(0x516044));
      stroke(paint(0x939044),u-1,v-2,u+1,v-3,u+2,v-2);
      dot(u+1,v-3,paint(0xcfb266));
    }
    if(snow){
      const cap=(...points)=>{
        stroke(0x8790bb,...points.map((n,i)=>n+(i%2?2:0)));
        stroke(0xc2d5ed,...points.map((n,i)=>n+(i%2?1:0)));
        stroke(0xfafaff,...points);
      };
      cap(49,20,53,19,57,19,60,21);cap(78,20,83,19,87,19,91,18,94,18);
      cap(92,29,95,28,102,28,105,29);cap(57,44,62,42,68,40,71,38);
      cap(30,39,34,37,42,36,45,37);cap(13,48,20,45,23,45,27,46);
      cap(14,73,18,72,21,73);cap(27,70,30,69,39,69,44,71,46,71);
      cap(60,50,65,49,68,50);cap(83,60,88,59,92,58);
      cap(93,75,99,73,102,73);cap(105,58,111,57,116,58);
      cap(107,76,110,75,116,75);cap(92,84,96,82,100,83);
      cap(58,77,61,80,64,82,65,83);cap(75,94,78,90,79,87);
      cap(54,106,56,107,60,107);cap(62,143,67,142,70,143);cap(76,142,81,141);
    }
    region();
  }
  // 竹丛藏在东墙之后。远竹细而冷，近竹略向江面倾斜，长枝穿过短枝的空隙。
  function bamboo(){
    const rng=createRng(1002),ice=season(),m=state.mood;
    const tint=[0x73403e,0x10274b,0x335465,0xffee90,0x3f5781][m];
    const green=[0x1c343e,0x284d48,0x356859,0x538452,0x86a254,0xb5bc65]
      .map(c=>mix(c,tint,[.19,.44,.28,.11,.36][m]));
    function blade(x,y,dx,dy,w,lit){
      const bend=rng.R(1,3.1),n=Math.ceil(hypot(dx,dy)*1.6);
      const upright=abs(dy)>abs(dx),frost=abs(dx)>9&&rng.rand()<.38&&ice;
      for(let j=0;j<=n;j++){
        const t=j/n,a=x+dx*t,b=y+dy*t-bend*sin(t*PI);
        const radius=floor(w*sin(pow(t,.74)*PI));
        for(let k=-radius;k<=radius;k++){
          const c=green[lit+(k<0?1:k>0?-1:0)];
          put(a+(upright?k:0),b+(upright?0:k),c);
        }
        if(frost&&t>.22&&t<.73)put(a,b-radius-1,0xc3d4e4);
      }
    }
    function spray(x,y,dx,dy,light){
      const side=Math.sign(dx),n=abs(dx),bend=rng.R(2.5,5);
      const tip=t=>y+dy*t-4*bend*t*(1-t);
      for(let j=1;j<=n;j++)L(x+side*(j-1),tip((j-1)/n),x+side*j,tip(j/n),green[light-1]);
      const count=round(3+n*.22),scale=clamp(n/16,.66,1.12);
      for(let j=0;j<count;j++){
        const t=.18+.82*(j+rng.R(0,.26))/count;
        const a=x+dx*t,b=tip(t);
        const up=j%2===0&&t<.72;
        const reach=up?rng.R(4,10):rng.R(.2,6)+5*t;
        const fall=up?-rng.R(4,9):rng.R(7,16)-t*5;
        blade(a,b,side*reach*scale,fall*scale,rng.R(1.45,2.36)*scale,clamp(light+rng.I(-1,1),1,4));
      }
      blade(x+dx,y+dy,side*12*scale,rng.R(1,7),1.76*scale,light);
    }
    region(3);
    // 枝节按各杆的实际高度排布，右端留出一圈背景。
    for(const [base,tip,top,bow,lit,twigs] of [
      [806,753,120,4,1,[[120,-18,-6],[134,13,-8],[146,-11,-6],[154,14,-8]]],
      [810,806,108,1,2,[[108,-15,-10],[116,12,-4],[131,-21,-7],[158,10,-11]]],
      [808,773,99,9,3,[[99,-14,-6],[110,11,-11],[128,-24,-9],[146,-10,-5],[160,18,-15]]],
      [814,826,150,-4,2,[[150,10,-8],[155,-15,-3],[169,10,2],[180,-18,-8],[191,-13,-9],[209,8,-4]]],
      [811,835,206,3,2,[[206,-12,-8],[218,6,1],[233,-13,-5],[252,10,-7]]]
    ]){
      const span=310-top;
      const stalk=h=>round(base+(tip-base)*(310-h)/span+bow*sin(PI*(310-h)/span));
      for(let h=310;h>=top;h--){
        const x=stalk(h);
        put(x,h,green[lit-1]);
        if(h>top+8)put(x+1,h,green[lit]);
        if(h>top+43&&lit>1)put(x-1,h,green[lit-1]);
      }
      for(const [h,dx,dy] of twigs){
        const x=stalk(h);
        row(x-1,x+1,h,green[lit+1]);
        spray(x,h,dx,dy,lit);
      }
    }
    region();
  }
  // 室外动景共用窗户的逐像素遮挡。船从窗框后划过，倒影也不会落到窗台上。
  function windowPixel(x,y,c,a=1){
    x=round(x);y=round(y);
    if(weather[x+y*W]===1)pixel(x,y,c,a);
  }
  function waterline(x,y,length,c,a=1){
    for(let i=0;i<length;i++)windowPixel(x+i,y,c,a);
  }
  function waves(t){
    const mood=state.mood,colors=palette[mood],sky=colors[1],light=colors[8],deep=colors[6];
    const rain=mood===2;
    for(let i=0;i<370;i++){
      const west=i%2===0,k=i*137.513;
      const x=(west?245:664)+((i*43)%149)+round(2.6*sin(t*.8+k));
      const d=1+(i*73%37),y=bank+(west?0:dy)+d;
      if(weather[x+y*W]!==1)continue;
      const near=west&&abs(x-orb[mood][0])<13+d*.16;
      const swell=sin(t*(.99+i%7*.16)+k)+.37*sin(k*2.1-t*.65);
      const f=clamp((swell-.12)*.8);
      if(f>0)waterline(x,y,1+round((i%5)*f),near||i%3?light:sky,f*(near?.86:.45));
      else if(swell<-.6)waterline(x,y,2+i%3,deep,-swell*.25);
      if(rain&&i%4===0){
        const p=(k+t*.86)%1;
        const w=round(p*4),a=.65*(1-p);
        for(const s of [-1,1])waterline(x+w*s,y,2,light,a);
        waterline(x-w*.5,y+1,w,light,a*.5);
      }
    }
  }
  function sampan(t){
    // A sculling boat, an oiled canopy, a lamp on the bow and a broken wake.
    const x=round(363-(t*3.05+34)%141),y=139+round(.57*sin(t*1.7)+.62*sin(t*.53));
    const night=state.mood===1,dark=night?0x181633:0x382439;
    const tan=night?0xb66c3e:0xd78a4e,shine=night?0xffcd68:0xffe298;
    const dots=(u,v,n,c,a)=>waterline(x+u,y+v,n,c,a);
    for(let j=0;j<10;j++){
      const phase=(t*.58+j*.37)%1;
      dots(8+round(phase*15),round(phase*3+j%2),2+j%4,shine,(1-phase)*.5);
    }
    for(let d=1;d<8;d++){
      const bend=round(sin(t*1.8+d*9)*1.8);
      dots(-9+d+bend,d,18-2*d,dark,.66-.08*d);
      if(d%2)dots(-8+bend,d,3,shine,.55-d*.053);
    }
    dots(-11,-2,22,dark);dots(-10,-1,20,dark);dots(-8,0,15,dark);
    dots(-10,-2,18,tan,.74);dots(-12,-3,3,dark);dots(9,-3,3,dark);
    dots(-4,-3,10,dark);dots(-4,-4,10,dark);
    dots(-3,-5,8,dark);dots(-2,-6,6,dark);dots(-1,-7,4,dark);
    dots(-2,-6,5,tan,.83);dots(-3,-5,1,tan);dots(-4,-4,1,tan);
    dots(1,-4,2,0xf99745);dots(1,-3,2,shine,.76);
    for(let i=3;i<=8;i++)dots(-8,-i,1,dark);
    dots(-9,-8,4,dark);dots(-7,-7,2,0xff8031);dots(-7,-6,2,shine);
    if(night)for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
      const a=clamp(1-(i*i+j*j)/12);
      if(a)windowPixel(x-6+i,y-6+j,shine,a*.41);
    }
    const arm=sin(t*2.15);
    for(let j=0;j<7;j++)dots(6+j,round(-5+j*(.73+.19*arm)),1,dark);
    if(arm>.27)dots(11,1,4,shine,.73);
  }
  function egrets(t){
    if(state.mood===1||state.mood===2)return;
    const phase=(t+2)%31;
    if(phase>17)return;
    const bird=state.mood===3?0xfff6d7:0x563347;
    for(let j=0;j<3;j++){
      const x=round(391-phase*10+j*8);
      const y=round(91+sin(phase*.61)*3-j*3+cos(.55*phase+j));
      const f=sin(t*5.4+j*1.84);
      windowPixel(x,y,bird,.97);
      windowPixel(x-1,y,bird,.85);
      for(const s of [-1,1]){
        windowPixel(x+s,y+round(f-.28),bird,.95);
        windowPixel(x+2*s,y+round(1.9*f),bird,.83);
      }
    }
  }
  // 按枝头和花池落点配对。每一瓣有一次侧翻，停在苔面或木板上才淡出。
  const drifts=[[93,28,100,138,1.36,6.4],[42,76,58,153,3.41,5.2],[106,65,93,155,16.3,6.8]];
  function plumFall(t){
    const m=state.mood;
    const light=m===1?0xffacbc:0xffcfc0,dark=m===1?0xdb6c89:0xed6380;
    for(const [x,y,end,floorY,delay,duration] of drifts){
      const age=(t+28-delay)%28;
      if(age>=duration+2.3)continue;
      const f=clamp(age/duration),air=sin(f*PI);
      const wobble=age*2.88+x+(m===2?.3:0);
      const u=plumX+round(x+(end-x)*f+air*(8*sin(wobble*.71)+6*cos(wobble*.48)));
      const v=plumY+round(y+(floorY-y)*f+air*2.7*sin(wobble*1.7));
      const fade=clamp((duration+2.3-age)*.83);
      const tip=f===1?0:round(cos(wobble));
      const dot=(a,b,c,alpha)=>{
        if(!read(a,b))outside(a,b,c,alpha*fade);else pixel(a,b,c,alpha*fade);
      };
      dot(u,v,dark,.96);dot(u+1,v+tip,light,.97);
      if(abs(cos(wobble))<.74||f===1)dot(u-1,v,dark,.78);
      if(f<1&&sin(wobble)>.36)dot(u,v-1,light,.81);
    }
  }
  // 小水珠在玻璃上先凝住再滑下，丝线般的水痕局限在玻璃内，避开窗棂和灯穗。
  function rainOnGlass(t){
    for(let i=0;i<19;i++){
      const east=i%2===1;
      const x=east?677+i*53%113:262+i*47%131;
      const y0=round(east?187+(x-666)*.5:95-(x-270)*.5);
      const age=(t+i*9.74)%(8.5+i%6);
      if(age>6)continue;
      const f=clamp((age-1.95)/2.9);
      const y=y0+round(11+i*37%18+(19+i%9)*f*f);
      const opacity=clamp(age*1.5)*clamp(6-age);
      const shine=(u,v,col,a)=>{
        if(weather[v*W+u]===1)pixel(u,v,col,a*opacity);
      };
      for(let j=1;j<min(14,round(f*f*24));j++)
        shine(x,y-j,0xc3ebfa,.25*(1-j/14));
      shine(x,y-1,0xe4f5ff,.67);
      shine(x,y,0x3f697c,.56);
      shine(x+1,y,0xe0f4ff,.39);
    }
  }
  function weatherFX(clock,still){
    const rain=state.mood===2,snow=season();
    if(!still){waves(clock);egrets(clock);plumFall(clock)}
    sampan(clock);
    if(!rain&&!snow)return;
    if(rain)rainOnGlass(clock);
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
