'use strict';
// 每组景片围绕自己的接缝旋转。直线用原稿两端点描述，单位为原稿像素。
// 接在土台或檐架上的部件先转到局部位置，再随承重件一起投影。只由开卷进度决定，收卷可逐帧逆行。
function createStarFolds(specs,X,Y,depth) {
  const byName=new Map(), hinges=[], identity=[1,0,0,1,0,0];
  function join(id,axis,start,end,lean,ids=[id],parent=null,d){
    const [u0,v0,u1,v1]=Array.isArray(axis)?axis:[0,axis,1671,axis];
    const m=(Y(v1)-Y(v0))/(X(u1)-X(u0)),q=Y(v0)-m*X(u0);
    // 岸、岩台是贴着卷面的斜坡，前后两行有不同的景深。树、草和人马则在脚点处竖起。
    const terrain=['bank','rock'].includes(specs[id].kind);
    const h={id,m,q,axis:[u0,v0,u1,v1],start,end,lean,ids,parent,d,terrain,local:identity,s:0,cos:1};
    hinges.push(h);
    for(const key of ids){
      if(!specs[key]||byName.has(key))throw Error('卷一折线重复或图层缺失 '+key);
      byName.set(key,h);
    }
    return h;
  }
  // 分别以东西山脚为轴。主峰先露，暗色山脊与林带按远近先后合拢。
  join('peaksE',[785,467,1377,477],.016,.448,.064,undefined,null,-1.97);
  join('peaksW',[252,480,802,466],.047,.475,-.090,undefined,null,-1.78);
  join('rangesW',[280,472,784,479],.082,.494,-.078,undefined,null,-1.59);
  join('rangesE',[786,476,1394,468],.100,.504,.068,undefined,null,-1.49);
  join('hazeE',[780,481,1380,474],.122,.522,.075,undefined,null,-1.35);
  join('hazeW',[242,477,820,483],.146,.547,-.085,undefined,null,-1.27);
  join('forestW',[241,482,820,491],.158,.554,-.038,undefined,null,-1.08);
  join('forestE',[847,491,1440,476],.174,.57,.036,undefined,null,-.99);
  // 远滩、沙洲、水湾和坡脚均有自己的斜岸线。近岸转平时隐藏在前沿织带后方。
  const farW=join('farW',[170,496,730,506],.068,.296,-.03);
  const farE=join('farE',[964,507,1518,486],.085,.306,.032);
  const sand=join('sandW',[194,541,620,527],.116,.35,-.13);
  const hill=join('bluff',[1002,520,1416,498],.131,.37,.12);
  const bend=join('curve',[121,563,430,581],.166,.384,-.09);
  const shoal=join('strandE',[1038,520,1511,557],.175,.403,.104);
  const meadow=join('terrace',[119,641,333,626],.194,.42,-.08);
  const slope=join('slope',[1156,675,1511,610],.206,.448,.07);
  const west=join('frontW',[112,734,857,739],.238,.475,-.06);
  const east=join('frontE',[837,737,1517,732],.267,.49,.047);
  // 夯土台接在东岸高坡。后垛、积薪与朱旗跟随台顶折线，前墙遮住火根。
  join('scree',[1049,511,1195,504],.242,.45,.18,undefined,hill);
  const fort=join('tower',[1233,461,1353,459],.259,.61,.136,['tower'],hill,depth(Y(459)));
  join('deck',352,.355,.673,-.095,['deck','flag'],fort,depth(Y(459)));
  join('eastFar',481,.248,.535,.12,undefined,farE);
  join('eastPine',493,.296,.576,-.117,undefined,hill);
  join('farTreeW',512,.287,.558,-.157,undefined,farW);
  join('pairBack',502,.314,.606,-.11,undefined,sand);
  join('pairFront',505,.356,.637,.175,undefined,sand);
  join('reedFar',533,.367,.576,.12,undefined,shoal);
  join('bendTree',573,.408,.675,-.145,undefined,bend);
  join('reedWest',629,.446,.696,.133,undefined,meadow);
  join('highStep',[1311,663,1526,641],.397,.646,.119,undefined,slope);
  join('westCrag',[109,713,401,702],.416,.674,-.11,['westCrag','rootStone'],west);
  join('reedTurn',624,.426,.687,.092,undefined,meadow);
  join('reedPath',663,.503,.752,-.12,undefined,west);
  join('reedBright',[1141,689,1204,652],.453,.73,.123,undefined,east);
  join('lowStep',[1209,716,1459,726],.507,.747,.167,undefined,east);
  join('willow',646,.445,.825,.163,undefined,east);
  join('trunk',674,.482,.901,-.183,['trunk','low','west','east','crown'],west);
  join('reedLake',709,.543,.804,.16,undefined,west);
  join('reedFront',727,.577,.82,-.127,undefined,east);
  join('tuftWest',722,.612,.845,-.119,undefined,west);
  join('tuftEast',728,.629,.858,.112,undefined,east);
  join('steed',695,.612,.943,.152,['tail','mane','steed'],west);
  join('walker',691,.662,.989,-.127,['walker','scarf','lamp'],west);
  for(const [id,s] of Object.entries(specs)){
    if(!byName.has(id)&&!['border','sky','water','road','lining'].includes(s.kind))throw Error('未登记的卷一景片 '+id);
  }
  function update(opening){
    for(const h of hinges){
      const t=clamp((opening-h.start)/(h.end-h.start));
      if(t>=1&&(!h.parent||h.parent.local===identity)){
        h.local=identity;h.s=1;h.cos=0;continue;
      }
      const angle=Math.PI*.5*(t*.60+smooth(t)*.40);
      h.s=Math.sin(angle);h.cos=Math.cos(angle);
      // 在轴的切向和法向上分解距离。正交投影之后，轴上两端点始终固定。
      const {m,q}=h, u=(m*(1-h.s)+h.lean*h.cos)/(1+m*m), v=h.s-1+m*u;
      const [a,b,c,d,x,y]=h.parent?.local||identity;
      const sx=a*u+c*v,sy=b*u+d*v;
      h.local=[a-m*sx,b-m*sy,c+sx,d+sy,x-q*sx,y-q*sy];
    }
  }
  function axisDepth(h,x,y=h.m*x+h.q) {
    if(h.terrain)return depth(y);
    if(h.d!==undefined)return h.d;
    const p=h.parent?.local||identity;
    return depth(p[1]*x+p[3]*(h.m*x+h.q)+p[5]);
  }
  function project(c,h,point,paint){
    if(h.s<.002)return;
    const [x,y]=point(480,0,axisDepth(h,480,0)),[r,b]=point(580,0,axisDepth(h,580,0));
    const [u,v]=h.terrain?point(480,100,depth(100)):[x,y+100];
    c.save();c.transform((r-x)/100,(b-y)/100,(u-x)/100,(v-y)/100,x,y);c.translate(-480,0);
    if(h.local!==identity)c.transform(...h.local);
    c.globalAlpha*=Math.min(1,h.s*5);
    paint(c,h);c.restore();
  }
  // 与画景时共用相同的父子变换，提灯及烽火的光晕不会比承托它的景片先升起。
  function pin(id,x,y,point){
    const h=byName.get(id),[a,b,c,d,e,f]=h.local;
    const u=a*x+c*y+e,v=b*x+d*y+f;
    return [...point(u,v,axisDepth(h,u,v)),h.s];
  }
  function snapshot(){
    return hinges.map(h=>({id:h.id,start:h.start,end:h.end,s:h.s,axis:h.axis,
      parent:h.parent?.id||null,depth:axisDepth(h,X(specs[h.id].foot[0]))}));
  }
  return {update,project,pin,axisDepth,byName,hinges,snapshot};
}
