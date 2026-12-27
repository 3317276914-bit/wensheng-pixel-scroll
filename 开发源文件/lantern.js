'use strict';
// 卷四 · 以卷轴前沿和石街为共同基准，灯火、触控与研习取同一组坐标。
function createLantern(audio, onChange = () => {}, quiet = false) {
  const art = createLanternArt();
  const scroll = lanternScroll();
  const folds = makeLanternFolds(LA_SCENE);
  const company=laCreateCompany(quiet),show=company.show;
  const lerp = (a,b,t) => a+(b-a)*t;

  const cfg = {
    win: LANTERN_WINDOW, backY: LANTERN_BACK, frontY: LANTERN_FRONT, border: LANTERN_BORDER,
    motifs: LANTERN_MOTIFS, verse: LANTERN_VERSE, photo: LANTERN_PHOTO,
    alt: '灯笼锦（仿制），图源经济观察网', bg: LANTERN_BG, num: '卷四', title: '灯火丰年',
    docTitle: '纹生 · 卷四 灯火丰年', caption: '灯笼锦（仿制）　·　图源经济观察网',
    skip: '轻触画卷，入街观灯', hint: '轻点树下宫灯、桥楼、树梢垂灯、字灯或走马灯',
    sound: '长街灯会与五音', soundOn: '已开启长街灯会与五音', place: '长街', lead: 'lamp',
    exportTitle: '卷四  ·  灯火丰年', exportSub: '取意《灯笼锦》（仿制）', file: '纹生·灯火丰年.png'
  };

  const pins=[
    ['lamp','点亮左前方树下的宫灯，照亮长街',LANTERN_ENTRY,48,24,26],
    ['arch','拱桥楼台 · 点亮沿街檐灯',LANTERN_ARCH,48,112,24],
    ['tassel','银杏宫灯 · 灯旁垂穗',LANTERN_TASSEL_LAMP,44,24,49],
    ['bees','五谷丰登字灯 · 绕灯金蜂',laAt('word1',884,413),42,69,17],
    ['spin','绸铺走马灯 · 团窠圆灯',LANTERN_SPIN,42,21,24]
  ];
  const anchors=pins.map(([id,label,{x,y,d},size])=>[id,label,x,y,d,size]);
  // 每盏灯的发光中心取自该物件的锚点。空中的莲花灯通过牵绳插值跟随挂点。
  const order=[
    'entry','fruitBig','fruitLamp1','fruitLamp2','fruitLamp3','wGround','floorW',
    'columnLampW','pendantW','pendantE','columnLampE','floorE','eWall5','eWall4',
    'eWall3','eGround','eWall2','eWall1','spin','wWall4','wWall3','wWall2','wWall1',
    'cordE6','cordE5','cordE4','cordE3','cordE2','cordE1','cordCE3','cordCE2','cordCE1',
    'cordCW2','cordCW1','cordW3','cordW2','cordW1','tassel','canopyLight','twigLight'
  ];
  const stages=[1.03,2.02,3.36],wordTimes=[2.44,2.69,2.94,3.19];
  const lamps=LA_SCENE.filter(o=>o.light).map(o=>{
    const time=o.word===undefined?order.indexOf(o.name)*1.95/(order.length-1):wordTimes[o.word];
    return {name:o.name,...laAnchor(o.name),r:o.light[2]*LA_K,time,word:o.word,phase:o.phase};
  });
  const lampMap=new Map(lamps.map(l=>[l.name,l]));
  const activated=[false,false,false],at=[-100,-100,-100],litAt=[-100,-100,-100,-100],wordOrder=[];
  const gusts=[], light={...LANTERN_ENTRY,amt:.07};
  let age=0, mainAt=-100, completedAt=-100, spinAt=-100, beesAt=-100;
  let mainLit=false, completed=false, focusHue=-1, finale=0, spinAngle=0;
  let brightAt=Infinity;
  const underway=()=>completed?!show.done:mainLit;
  const streetClock=(now=age)=>company.market(now,mainAt,max(stages[2],wordTimes[3]+.31)+LA_STAGE.wait);
  function lightWord(i) {
    if(litAt[i]>=0)return;
    litAt[i]=age; wordOrder.push(LANTERN_WORDS[i].ch);
  }
  function stage(i) {
    if(activated[i])return;
    activated[i]=true; at[i]=age;
    if(i===1)audio?.playInteraction('grain',-.45);
    if(i===2){
      audio?.playInteraction('bees',.1);
      LANTERN_WORDS.forEach((_,j)=>lightWord(j));
      beesAt=age;
    }
    audio?.playStar(i+1,.73);
    if(!completed && activated.every(Boolean)){
      completed=true; completedAt=age;
      // 以实际最后一盏灯的亮稳时刻计。三段可以任意顺序手动触发，同一场只开一次。
      brightAt=max(age,...lamps.map(l=>lampTime(l)+(l.word===undefined ? .28 : .31)));
      audio?.playInteraction('festival',0);
      onChange(true);
    } else onChange(false);
  }
  function tick(dt) {
    age+=dt;
    company.prepare();
    if (mainLit && !completed) {
      const delta=age-mainAt;
      for(let j=0;j<4;j++)if(delta>=wordTimes[j]) lightWord(j);
      for(let i=0;i<3;i++)if(delta>=stages[i]) stage(i);
    }
    if(!quiet && age-spinAt<2)spinAngle+=dt*8*(1-(age-spinAt)/2);
    finale=completed?smooth((age-completedAt)/.82):0;
    if(completed){
      const last=company.curtain,done=show.done;
      company.advance(dt,age,quiet?brightAt:brightAt+LA_STAGE.wait,activated,streetClock());
      if((!last&&company.curtain>0)||(last<1&&company.curtain===1)||done!==show.done)onChange(false);
    }
    light.amt=mainLit?.12:.045;
    while(gusts.length && age-gusts[0].born>1.48)gusts.shift();
  }
  function reset(){
    activated.fill(false);at.fill(-100);litAt.fill(-100);
    mainLit=completed=false; mainAt=completedAt=spinAt=beesAt=-100;
    brightAt=Infinity;company.reset();
    age=finale=spinAngle=0; focusHue=-1; gusts.length=wordOrder.length=0;light.amt=.07;
  }
  function activate(id,x,y){
    if(id==='lamp'){
      if(mainLit||completed)return;
      mainAt=age;
      mainLit=true;
      audio?.playStar(4,.62);
      audio?.playInteraction('lantern',-.68);
      onChange(false);
    }else if(id==='arch')stage(0);
    else if(id==='tassel')stage(1);
    else if(id==='bees'){beesAt=age;stage(2);}
    else if(id==='spin'){
      spinAt=age;if(quiet)spinAngle+=PI/3;
      audio?.playInteraction('spin',.42);
    }else if(id==='pond' && Number.isFinite(x) && Number.isFinite(y)) {
      gusts.push({x,y,born:age});
      if(gusts.length>8)gusts.shift();
    }
  }
  function hit(local){
    for(const [name,,p,,w,h] of pins){
      const [x,y]=typeof local==='function'?local(p.d):local;
      if(abs(x-p.x)<=w && abs(y-p.y)<=h)return name;
    }
    for(const l of lamps) {
      const [x,y]=typeof local==='function'?local(l.d):local;
      if(hypot(x-l.x,y-l.y)<max(9,l.r*.47))return ['tassel','canopyLight','twigLight'].includes(l.name)?'tassel':'lamp';
    }
    return '';
  }
  function lampTime(l){
    if(l.word!==undefined)return litAt[l.word]<0?Infinity:litAt[l.word];
    return min(mainLit?mainAt+l.time:Infinity,activated[l.phase]?at[l.phase]:Infinity);
  }
  // 自动点亮与手动触发可以相遇，已亮的门窗不能因切入下一区而重新从黑场淡入。
  const districtStart=[.34,1.24,2.18];
  function districtLevel(i){
    return max(mainLit?smooth((age-mainAt-districtStart[i])/.72):0,
               activated[i]?smooth((age-at[i])/.52):0);
  }
  const litLevel=l=>smooth((age-lampTime(l)+.05)/.33);

  // 同一张卷面从竖直展卷连续放平。街面、卷杆、锦边共用这个变换，
  // 每个立景的脚下用 laD(y) 取同一位置，拖动画卷时不会滑出底座。
  function onScroll(ctx,point,back,front,lay,paint) {
    const [tx,ty]=point(480,back,-lay);
    const [bx,by]=point(480,front,lay);
    const [rx,ry]=point(480+LA_HALF,front,lay);
    const span=front-back;
    ctx.save();
    ctx.transform((rx-bx)/LA_HALF,(ry-by)/LA_HALF,(bx-tx)/span,(by-ty)/span,tx,ty);
    ctx.translate(-480,-back);
    paint(ctx);
    ctx.restore();
  }
  function ground(ctx,point,paint) {
    onScroll(ctx,point,LANTERN_BACK,LANTERN_FRONT,1,paint);
  }
  function mask(c,onCardCtx,point){
    if(!point)return;
    ground(c,point,m=>{
      const road=[635,637,1130,637,1191,666,1264,708,1303,756,1385,766,1385,787,363,787,368,749,485,727,540,680,594,661];
      // 触控取 alpha，水面着色器取红色。黑色实心区域可点，却不会触发水波。
      poly(m,road.map((n,i)=>i%2?laY(n):laX(n)),'#000000');
    });
  }

  // 整幅绢面只做一次透明度混合，防止相邻采样行重叠导致开合时出现横纹。
  function projectCloth(c,src,g) {
    const {curTopW:a,curBotW:b,curBackY:top,curFrontY:end}=g;
    const span=end-top;
    if(!g.lay){
      c.drawImage(src,src.width/2-a,0,a*2,src.height,480-a,top,a*2,span);
      return;
    }
    const n=Math.ceil(2*span);
    for(let i=0;i<n;i++){
      const v=(i+.5)/n, w=lerp(a,b,v);
      c.drawImage(src,0,i*src.height/n,src.width,src.height/n,480-w,top+span*i/n,w*2,span/n+.5);
    }
  }

  const scrollParts=[
    ['baseShadow','卷下投影'],['silk','卷面底绢'],['face','前沿织锦'],
    ['westFar','左后轴头'],['westRoll','左卷杆'],['westNear','左前轴头'],
    ['eastFar','右后轴头'],['eastRoll','右卷杆'],['eastNear','右前轴头']
  ].map(([name,title])=>({name,title,zone:'装裱'}));
  function roll(c,g,side,rod,visible) {
    const id=side<0?'west':'east';
    const {curBackY:top,curFrontY:end,curTopW:a,curBotW:b,lay}=g;
    const dx=side*(b-a), dy=end-top, len=hypot(dx,dy);
    const near=7.25+3.75*lay,far=7.25-.8*lay;
    const cap=(w,y,r)=>{
      c.save();c.translate(480+side*w,y);c.scale(-side,1);
      c.drawImage(art.trim.cap,-r,-r,r*2,r*2);c.restore();
    };
    if(visible(id+'Far'))cap(a,top,far+1);
    if(visible(id+'Roll')){
      c.save();
      c.translate(480+side*a,top);c.rotate(atan2(dy,dx));
      const band=(p,q,colour)=>{
        c.fillStyle=colour;
        c.beginPath();c.moveTo(0,far*p);c.lineTo(len,near*p);
        c.lineTo(len,near*q);c.lineTo(0,far*q);c.closePath();c.fill();
      };
      band(-1.05,1.05,'#4b1820');
      for(let i=0;i<24;i++){
        const h=2*lerp(far,near,(i+.5)/24);
        c.drawImage(rod,rod.width*i/24,0,rod.width/24,rod.height,i*len/24,-h/2,len/24+.48,h);
      }
      band(-.97,-.88,'#f5a742c4');band(.8,.93,'#581323a8');
      band(-.51,-.42,'#ffca7855');band(.15,.27,'#f3a34728');
      for(const f of [.036,.065,.916,.95]){
        const r=lerp(far,near,f);
        rect(c,f*len,-r,2.2,2*r,'#a84519');
        rect(c,f*len,-r,1.25,2*r-.5,'#ffbd57');
        rect(c,f*len,-r*.58,1.25,r*.5,'#fff4ba');
      }
      c.restore();
    }
    if(visible(id+'Near'))cap(b,end,8+5.5*lay);
  }

  let restingSilk,restingPrint;
  function laidSheet(src,g){
    const c=sheet(4*LA_HALF,2*(LANTERN_FRONT-LANTERN_BACK));
    c.scale(2,2);c.translate(LA_HALF-480,-LANTERN_BACK);
    c.imageSmoothingEnabled=true;
    projectCloth(c,src,g);
    return c.canvas;
  }
  const seeEverything=()=>true;
  function drawScroll(ctx,point,g,opening,rod,visible=seeEverything) {
    const {curBackY:top,curFrontY:end,curTopW:a,curBotW:b,lay}=g;
    const print=art.planes && lay===1 ? 1-smooth((opening-.16)/.09) : 1;
    onScroll(ctx,point,top,end,lay,c=>{
      c.imageSmoothingEnabled=!!lay;
      if (lay && visible('baseShadow')) {
        c.save();c.globalAlpha=lay*.68;
        glow(c,480,end+2,b*1.07,26,'#02030ee6');
        c.restore();
      }
      if (lay && visible('silk')) {
        poly(c,[480-a,top,480+a,top,480+b,end+3*lay,480-b,end+3*lay],'#421327');
      }
      if(print<1 && visible('silk')) {
        restingSilk??=laidSheet(scroll.silk.canvas,g);
        c.drawImage(restingSilk,480-b,top,2*b,end-top);
      }
      if(print>0 && visible('silk')) {
        c.save();
        c.globalAlpha=print;
        if(lay===1&&scroll.image.naturalWidth){
          restingPrint??=laidSheet(scroll.brocade2D.canvas,g);
          c.drawImage(restingPrint,480-b,top,2*b,end-top);
        }else projectCloth(c,scroll.brocade2D.canvas,g);
        c.restore();
      }
      if(lay && visible('face')) {
        // 近沿从原装裱下边生长；向内收两端，始终与斜杆相接。
        c.save();c.globalAlpha=smooth((lay-.25)/.75);
        const h=(LANTERN_FRONT-LA_PAVING_END)*lay;
        const inset=h*(b-a)/(end-top);
        c.beginPath();
        c.moveTo(480-b+inset,end-h);c.lineTo(480+b-inset,end-h);
        c.lineTo(480+b,end+3*lay);c.lineTo(480-b,end+3*lay);c.closePath();c.clip();
        c.drawImage(art.trim.face,480-b,end-h,2*b,h+3*lay);
        c.restore();
      }
      for(const side of [-1,1])roll(c,g,side,rod,visible);
    });
  }

  // 灯芯和字模共用灯罩上的像素坐标，随同一条折线转动。
  function character(c,i){
    const level=litAt[i]<0?0:smooth((age-litAt[i])/.31);
    art.pixels.seal(c,i,level);
  }
  function goldBee(c,i,study) {
    if(!study&&age-beesAt>=1.8)return;
    const f=quiet||study?0:(age-beesAt)*4+i*2;
    c.save();c.translate(laX(i?1021:748)+cos(f)*5,laY(424)+sin(f*1.7)*4);c.scale(.8,.8);
    lanternBee(c,0,0,cos(f*6),i?1:-1,1);c.restore();
  }


  // 触碰干燥石街时，几枚扇形银杏叶贴地掠过。叶片与阴影一起投影到卷面。
  function scatterLeaves(c){
    for(const gust of gusts){
      const t=clamp((age-gust.born)/1.48);
      c.save();
      c.globalAlpha=smooth((1-t)/.36);
      for(let i=0;i<5;i++){
        const p=clamp(t*(1.46-i*.08)),dir=i%2?1:-1;
        const dx=dir*(i+2+(quiet?0:(11+i*4)*(1-(1-p)**3)));
        const x=gust.x+dx,y=gust.y+sin(1.9*i)*4;
        const lift=quiet?0:abs(sin(p*PI*2))*(1-p)*(9+i);
        c.fillStyle='#1f11237a';c.fillRect(round(x-1),round(y),4,1);
        c.save();c.translate(round(x),round(y-lift-1));
        c.scale(.55,.48);c.rotate(dir*(i*.69+(quiet?0:p*2.4)));
        rect(c,-4,-2,8,2,'#e38a22');rect(c,-3,0,6,1,'#ae4e16');
        rect(c,-4,-3,3,1,'#ffda70');rect(c,1,-3,3,1,'#ffc146');
        rect(c,-1,1,2,2,'#c7892c');c.restore();
      }
      c.restore();
    }
  }
  function paintPlane(c,p,study,hinge,curtain=company.curtain,airTime=quiet?0:age) {
    const {name,phase,box,lit,dusk}=p,l=lampMap.get(name);
    const mix=phase<0?1:l?litLevel(l):districtLevel(phase);
    c.save();
    c.imageSmoothingEnabled=false;
    if(p.curtain||name==='stageShade'){
      art.stage.animate(c,p,curtain,mix);
      c.restore();return;
    }
    if(LA_CLOUDS[name]&&airTime){
      const [dx,dy]=laCloudShift(name,airTime);
      c.imageSmoothingEnabled=true;
      c.translate(dx/LA_GRID,dy/LA_GRID);
    }
    if(name==='ground'){
      const far=laWidth(LANTERN_BACK)-11, near=laWidth(LA_PAVING_END)-13;
      c.beginPath();
      c.moveTo(480-far,LANTERN_BACK);c.lineTo(480+far,LANTERN_BACK);
      c.lineTo(480+near,LA_PAVING_END);c.lineTo(480-near,LA_PAVING_END);
      c.closePath();c.clip();
    }
    const [x,y,width,height]=box;
    const alpha=c.globalAlpha;
    const edge=p.paper&&hinge?.cos>0;
    if(edge){
      // 切边的厚度按纸片对视线的夹角投影，站直后不在原图上描边。
      c.globalAlpha=.78*hinge.cos;
      c.drawImage(p.paper.edge,x,y-.95*hinge.cos/max(.23,hinge.s),width,height);
      c.globalAlpha=alpha;
    }
    if(mix<1)c.drawImage(dusk,x,y,width,height);
    if(mix>0){
      c.globalAlpha=alpha*mix;
      c.drawImage(lit,x,y,width,height);
      c.globalAlpha=alpha;
    }
    if(edge){
      c.globalAlpha=.23*hinge.cos*hinge.cos;
      c.drawImage(p.paper.shade,x,y,width,height);
      c.globalAlpha=alpha;
    }
    if(l)art.pixels.light(c,l,litLevel(l));
    if(p.word!==undefined)character(c,p.word);
    if(p.word===0||p.word===3)goldBee(c,p.word===3?1:0,study);
    if(name==='ground'){
      const shade=c.createLinearGradient(0,LA_PAVING_END-8,0,LA_PAVING_END);
      shade.addColorStop(0,'#190d2000');shade.addColorStop(1,'#240c1c77');
      rect(c,50,LA_PAVING_END-8,860,8,shade);
    }
    if(name==='roundel')scatterLeaves(c);
    if(name==='spin'){
      const elapsed=age-spinAt;
      c.save();c.translate(LANTERN_SPIN.x,LANTERN_SPIN.y);
      c.scale(.60,.49);
      art.spinner(c,spinAngle,clamp(1-elapsed/2));
      c.restore();
    }
    c.restore();
  }
  function drawSky(c,x,y,visible=seeEverything,skyTime=quiet?0:age,after=quiet&&show.done?1.73:company.idleTime){
    c.save();c.imageSmoothingEnabled=false;
    c.translate(x,y);
    c.scale(1/LA_GRID,1/LA_GRID);
    for(const p of art.skies)if(visible(p.name)){
      if(p.firework){if(after>0)art.fireworks.paint(c,p,after);}
      else art.clouds(c,p,skyTime);
    }
    c.restore();
  }

  // 折起中的景片在石板上投下扁平剪影。折线与景片同源，影子只落在卷面内。
  function paperShadows(c,visible){
    const far=LA_BACK_HALF-11,near=laWidth(LA_PAVING_END)-13;
    c.beginPath();c.moveTo(480-far,LANTERN_BACK);c.lineTo(480+far,LANTERN_BACK);
    c.lineTo(480+near,LA_PAVING_END);c.lineTo(480-near,LA_PAVING_END);c.closePath();c.clip();
    for(const p of art.planes){
      if(!p.paper||!visible(p.name))continue;
      const h=folds.byName.get(p.name);
      if(h.parent||h.s===0||h.cos===0)continue;
      const {m,q,lean,s,cos:flat}=h;
      const u=lean*flat*.66, v=.11*s+.04*flat+m*u;
      c.save();c.transform(1+u*m,(1+v)*m,-u,-v,u*q,(1+v)*q);
      c.globalAlpha=.48*flat*s;
      c.drawImage(p.paper.shade,...p.box);
      c.restore();
    }
  }

  // 只有水平的铺地在绢面放平时接替原图。所有立景绕各自折线作刚性转动。
  function render({ctx,onCard,point,opening,hover,study,guides,visible=seeEverything,airTime=quiet?0:age,
    curtain=company.curtain,silkTime=company.silkTime,performanceTime=show.time,idleTime=company.idleTime,
    audienceTime=company.ambient(streetClock(airTime))}) {
    if(!art.planes||opening<=.12)return;
    folds.update(opening,point);
    const stone=smooth((opening-.12)/.074);
    const air=smooth((opening-.21)/.44);
    const f=company.frame(ctx,point,opening,visible,performanceTime,audienceTime,idleTime);
    for (const p of art.stack) {
      // 柜台和台口只标记绘制顺序。切到单人或隐藏柜台时，前一层的角色仍可独立显示。
      company.before(p.name,f);
      if(!visible(p.name))continue;
      if(p.flyingSilk){
        art.brocade.draw(ctx,p,silkTime,point,opening,curtain);
        continue;
      }
      if(p.air){
        art.flight.draw(ctx,p,airTime,point,air);
        continue;
      }
      if(p.ground){
        ground(ctx,point,c=>{c.globalAlpha=stone;paintPlane(c,p,study);});
        if(p.name==='roundel'&&opening<1)ground(ctx,point,c=>paperShadows(c,visible));
        continue;
      }
      const hinge=folds.byName.get(p.name);
      if(p.contact&&hinge.s>0)ground(ctx,point,c=>{
        c.globalAlpha=hinge.s;
        const [u,v,w,h]=p.contact;
        glow(c,laX(u),laY(v),w*LA_K,h*LA_KY,'#1a0e2792');
        glow(c,laX(u),laY(v),w*.37,h*.24,'#130d1e80');
      });
      folds.project(ctx,p,point,(c,h)=>paintPlane(c,p,study,h,curtain,airTime));
    }
    company.front(f);
    if (study && focusHue>=0) {
      const samples=[
        [[748,487,'drapeW'],[354,551,'wShade1'],[1560,482,'sign']],
        [[398,464,'tassel'],[1537,685,'grain'],[304,326,'canopyLight']],
        [[874,305,'pagoda'],[888,490,'screen'],[1216,340,'pineBank']],
        [[1335,710,'spin'],[1422,632,'rollBlue'],[1366,610,'azure']]
      ][focusHue];
      for(const [x,y,n] of samples)onCard(laAt(n,x,y).d,0,c=>{

        c.lineWidth=1;c.strokeStyle='#ffe6a9';c.beginPath();
        const pos=laAt(n,x,y);
        c.ellipse(pos.x,pos.y,19,17,0,0,tau);c.stroke();
      },false);
    }
    if(guides && !study && hover) {
      const pin=pins.find(([id])=>id===hover);
      if(pin){
        const p=pin[2];
        onCard(p.d,0,c=>{
          c.globalCompositeOperation='screen';
          glow(c,p.x,p.y,27,27,'#ffbe4147');
        },false);
      }
    }
  }

  return {
    cfg,anchors,scroll,scrollParts,art,drawSky,drawScroll,groundDepth:laD,rings:[],light,activated,
    company,
    get completed(){return completed;},get progress(){return finale;},get age(){return age;},
    get state(){
      const words=LANTERN_WORDS.filter((_,i)=>litAt[i]>=0).map(p=>p.ch).join('');
      return {
        objectCount:art.planes?.length||0,skyCount:art.skies.length,
        skyLanternCount:art.flight.items.length,skyLanternTime:quiet?0:age,
        ribbonCount:art.brocade.spans,ribbonLayers:art.brocade.items.length,
        ...company.state,audienceTime:company.ambient(streetClock()),
        ribbonProgress:company.curtain,ribbonTime:company.silkTime,
        cloudTime:quiet?0:age,curtainProgress:company.curtain,stageReady:company.curtain===1,
        fullLight:completed&&age>=brightAt,districtLevels:districtStart.map((_,i)=>districtLevel(i)),
        fireworksActive:company.idleTime>0,
        pixelWidth:LA_PIXEL_WIDTH,pixelHeight:LA_PIXEL_HEIGHT,
        heroCount:underway()?1:0,rippleCount:0,leafGusts:gusts.length,focus:focusHue,mainLit,completed,
        activated:activated.slice(),litLamps:lamps.filter(l=>age>=lampTime(l)).length,
        lampCount:lamps.length,litWords:words,wordOrder:wordOrder.join(''),age
      };
    },
    render, mask,
    reveal(){},lift(){},tick,hit,activate,reset,
    setColorHighlight(i){focusHue=Number.isInteger(i)&&i>=0&&i<4?i:-1;}
  };
}
