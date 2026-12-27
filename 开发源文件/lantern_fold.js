'use strict';
// 卷四纸景。每个物件仍有自己的图层和景深，装在同一折页上的部件只共享折线与转角。
// 时间取自开卷进度，反向拖动、收卷、重播和跳过片头都无需追赶上一次姿态。
function makeLanternFolds(objects) {
  const byName=new Map(), folds=[];
  const identity=[1,0,0,1,0,0];
  function hinge(id,axis,start,end,lean,parts,parent) {
    const [x0,v0,x1,v1]=Array.isArray(axis)?axis:[0,axis,1670,axis];
    const m=(laY(v1)-laY(v0))/(laX(x1)-laX(x0)), q=laY(v0)-m*laX(x0);
    const fold={id,m,q,start,end,lean,parent,local:identity,s:0,cos:1};
    folds.push(fold);
    for(const name of parts){
      if(byName.has(name)||!LA_INDEX.has(name))throw Error('检查卷四折线 · '+name);
      byName.set(name,fold);
    }
    return fold;
  }
  const names=(...zones)=>objects.filter(o=>zones.includes(o.zone)).map(o=>o.name);
  // 廊桥背侧还有一折，先从后沿揭起山巅，再由戏楼带着山脚继续升起。
  const theatre=hinge('theatre',632,.226,.621,0,[
    ...names('戏楼木构','戏台纵深','帷幕','戏台灯','廊桥','四盏字灯')
  ]);
  hinge('ridge',367,.184,.588,-.064,[
    'cloudWest','cloudPeak','cloudEast','farBank','summit','peakWing','peakGarden',
    'secondHall','thirdHall','fourthHall','fifthHall','pineSlope','eastTiny','eastMid','eastLow','pineBank'
  ],theatre);
  hinge('grove',444,.233,.586,.055,['cloudLow','westRidge','westHall'],theatre);
  // 高阁的折槽设在桥面。桥底抬起时，上层的转轴也跟着移动。
  hinge('tower',407,.254,.654,.056,['tower'],theatre);
  hinge('hall',407,.265,.663,-.056,['hall'],theatre);
  hinge('pagoda',371,.241,.634,0,['pagoda'],theatre);
  hinge('peachesW',458,.267,.602,.036,['peachW1','peachW2','peachW3'],theatre);
  hinge('peachesE',460,.278,.611,-.036,['peachE1','peachE2','peachE3'],theatre);
  // 墙脚的两端深度不同，按真实的斜折线立起。檐灯、挑篷和幌子随屋架。
  hinge('wShop3',[550,659,632,638],.326,.626,.174,['wShop3','wShade3','wWall3','wWall4']);
  hinge('eShop3',[1138,639,1224,661],.343,.642,-.174,['eShop3','eShade3','eWall4','eWall5']);
  hinge('wShop2',[411,696,578,656],.375,.713,.202,['wShop2','wShade2','wWall1','wWall2']);
  hinge('eShop2',[1195,660,1330,693],.391,.734,-.202,['eShop2','eShade2','eWall3']);
  hinge('east',[1292,690,1511,741],.427,.813,-.234,
    ['east','eShade1','sign','scarlet','azure','eWall1','eWall2']);
  hinge('west',[252,709,466,680],.447,.796,.226,['west','wShade1']);
  // 银杏和树灯使用树根一条折线。脚边的花木与湖石另起。
  hinge('tree',763,.529,.938,.137,['tree','crown','bough','twigLight','canopyLight','tassel','garden']);
  hinge('rocks',781,.658,.915,.034,['rockWest','rockMain','rockEast','moss']);
  hinge('fruitCase',[325,733,481,723],.599,.840,.11,
    ['fruitCase','basket','fruitBig','fruitLamp1','fruitLamp2','fruitLamp3']);
  hinge('eBoxFar',702,.569,.792,-.095,['eBoxFar','folds']);
  hinge('silkCase',[1292,715,1482,737],.618,.856,-.116,['silkCase','rollRed','rollBlue']);
  for(const [name,start] of [
    ['planterW',.441],['planterE',.454],['floorW',.479],['floorE',.488],
    ['wPotFar',.515],['wGround',.537],['wPot',.571],['eGround',.556],
    ['peonyW',.711],['peonyE',.745],['spin',.726],['grain',.758],['entry',.779]
  ]) {
    const o=LA_INDEX.get(name);
    hinge(name,o.contact[1],start,start+.221,o.contact[0]>835?-.072:.072,[name]);
  }
  // 每根绳的两端都取挂钩的实时投影。中间的穗灯和莲花灯只借用绳上挂点，不沿斜绳拉长。
  const wires=new Map();
  for(const [id,l,y0,r,y1] of [
    ['cordW','tree',260,'tower',324],['cordCW','tower',319,'pagoda',302],
    ['cordCE','pagoda',305,'hall',328],['cordE','hall',325,'east',282]
  ]) {
    const [x0,z0,x1,z1]=LA_INDEX.get(id).rail;
    wires.set(id,{a:byName.get(l),b:byName.get(r),x0:laX(x0),y0:laY(y0),x1:laX(x1),y1:laY(y1),
      z0:laDepth(z0),z1:laDepth(z1)});
  }
  for(const p of objects){
    if(!(p.ground||byName.has(p.name)||wires.has(p.hang?.[0]||p.name)))throw Error('缺少卷四折线 · '+p.name);
  }
  // 绕折线转动的正交投影。竖向高度投影为 sin(θ)，向侧面伸出的部分为 cos(θ)。
  // 任意高度的点到折线的距离乘以同一个转角，折线上的点始终固定。
  function update(opening,point){
    for(const f of folds){
      const t=clamp((opening-f.start)/(f.end-f.start));
      if(t===1&&(!f.parent||f.parent.local===identity)){f.local=identity;f.s=1;f.cos=0;continue;}
      const angle=PI*.5*t, lift=sin(angle);
      f.s=lift;f.cos=cos(angle);
      const {m,q}=f, k=f.lean*f.cos, v=lift-m*k;
      const [a,b,c,d,e,g]=f.parent?.local||identity;
      f.local=[a+(c+k)*m,b+(d-v)*m,-k,v,e+(c+k)*q,g+(d-v)*q];
    }
    for(const wire of wires.values()){
      const {a,b,x0,x1,y0,y1,z0,z1}=wire;
      const hook=(f,x,y,d)=>{
        const [u,v,w,h,dx,dy]=f.local;
        return point(u*x+w*y+dx,v*x+h*y+dy,d);
      };
      const [left,top]=hook(a,x0,y0,z0),[right,bottom]=hook(b,x1,y1,z1);
      const s=Math.min(a.s,b.s);
      const ax=(right-left)/(x1-x0),ay=(bottom-top-s*(y1-y0))/(x1-x0);
      wire.s=s;
      wire.matrix=[ax,ay,0,s,left-ax*x0,top-ay*x0-s*y0];
    }
  }
  function project(c,p,point,draw){
    const wire=wires.get(p.hang?.[0]||p.name);
    if(wire){
      if(wire.s<.002)return;
      c.save();
      if(p.hang){
        const u=laX(p.hang[1]),[a,b,,d,e,f]=wire.matrix;
        const [x,y]=point(u,0,p.d),[x1,y1]=point(u+1,0,p.d);
        c.transform(x1-x,y1-y,0,d,e+(a-x1+x)*u,f+(b-y1+y)*u);
      }else c.transform(...wire.matrix);
      draw(c);c.restore();return;
    }
    const fold=byName.get(p.name);
    if(fold.s<.002)return;
    const x0=p.rail?laX(p.rail[0]):0,x1=p.rail?laX(p.rail[2]):960;
    const [x,y]=point(x0,0,p.rail?laDepth(p.rail[1]):p.d);
    const [r,b]=point(x1,0,p.rail?laDepth(p.rail[3]):p.d);
    const u=(r-x)/(x1-x0),v=(b-y)/(x1-x0);
    c.save();
    if(p.deck){
      // 后缘接后壁，前缘接台唇。位移随台面纵向位置插值，侧视也不会把木板抽离台阶。
      const rear=laStageFoot(0,0),front=laStageFoot(0,1);
      const [rx,ry]=point(x0,0,rear.d), h=front.y-rear.y;
      const ax=(x-rx)/h,ay=(y-ry)/h;
      c.transform(u,v,ax,1+ay,rx-u*x0-ax*rear.y,ry-v*x0-ay*rear.y);
    }else c.transform(u,v,0,1,x-u*x0,y-v*x0);
    if(fold.local!==identity)c.transform(...fold.local);
    draw(c,fold);c.restore();
  }
  return {update,project,byName};
}
