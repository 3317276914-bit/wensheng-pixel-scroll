'use strict';
// 卷一 · 昆仑星湖。独立景片共用一个图版坐标系。脚点按地面纵坐标换算深度，
// 让提灯、落影、湖面命中、研习标注与远近视差在拖动时一同移动。
function createStarArt() {
  const X = x => 480 + (x - 836) * .52;
  const Y = y => 1 + y * .548;
  const depth = y => (y - 257) / 86 - 1;
  const pieces = {};
  const positions = {
    stars: [[347,97,405,327],[409,79,441,347],[480,67,479,363],[550,79,517,347],[613,97,558,327]],
    tree: [165,247,depth(Y(674)),131], horse: [370,349,depth(Y(695)),61],
    fire: [X(1290),Y(347),depth(Y(459)),52], lake: [479,355,depth(355),86],
    walker: [X(533),Y(691)], lamp: [X(564),Y(648),depth(Y(691))]
  };
  // 各种材质对暮色的响应。雪坡从橘金转为冰蓝，近景保留灯火、红巾和胡杨金边。
  // 每张图仅在解码时做一次双时辰着色，两个端点共用轮廓及透明度。
  function twilight(id, spec, c) {
    const w=c.canvas.width,h=c.canvas.height;
    const im=c.getImageData(0,0,w,h), data=im.data;
    const night=sheet(w,h);
    const peak=spec.kind==='ridge',lake=id==='water';
    const actor=['walker','steed','tail','scarf','mane','lamp'].includes(id);
    const tree=spec.kind==='tree'||spec.kind==='grass'||['trunk','low','east','west','crown','willow'].includes(id);
    for(let i=0;i<data.length;i+=4) {
      if(!data[i+3])continue;
      const r=data[i],g=data[i+1],b=data[i+2],v=.28*r+.58*g+.14*b;
      const x=spec.x+(i/4)%w,y=spec.y+floor(i/(4*w));
      let a=.65*r+.04*g, m=.71*g+.08*b, z=.84*b+.18*v+4;
      const amber=clamp((r-b)/72);
      if(peak) {
        const sun=clamp((v-95)/138);
        const warm=clamp((r-b+32)/92);
        const s=warm,ice=.95;
        a=r*(.66-.30*s)+.20*b+sun*ice*54;
        m=g*(.80-.26*s)+.09*b+sun*ice*69;
        z=b*.88+v*.18+s*42+sun*ice*72;
      } else if(lake) {
        const band=clamp((r-g+22)/48);
        a=.47*r+.14*b; m=.72*g+.15*b;
        z=.95*b+.13*v+amber*48+band*9;
      } else if(actor||tree) {
        const bright=clamp((r-90)/130);
        const h=actor ? .23+.66*bright : .04+.53*bright;
        a+=(r-a)*h; m+=(g-m)*h; z+=(b-z)*h;
      } else if(['road','bank','rock'].includes(spec.kind)){
        const q=clamp(1-hypot((x-559)/153,(y-698)/73));
        a+=(r-a)*q; m+=(g-m)*q; z+=(b-z)*q;
      }
      data[i]=a;data[i+1]=m;data[i+2]=z;
    }
    night.putImageData(im,0,0);
    return night.canvas;
  }
  // 以下顺序也用于 PSD 与分层参照。交互命中、落影和水面遮挡共用同一张折线表。
  const scroll=createStarScroll(pieces);
  const heaven=createStarSky(pieces,positions.stars);
  const wind=createStarWind(pieces,X,Y);
  const lake=createStarLake(pieces,wind);
  const folds=createStarFolds(StarPieces,X,Y,depth);
  const mountains=['peaksE','peaksW','rangesW','rangesE','hazeE','hazeW','forestW','forestE'];
  const farBanks=['farW','farE'];
  const nearBanks=['sandW','bluff','curve','strandE','terrace','slope','frontW','frontE'];
  const banks=[...farBanks,...nearBanks];
  const relief=['scree','highStep','westCrag','rootStone','lowStep'];
  const little=['eastFar','farTreeW','eastPine','pairBack','pairFront','reedFar','bendTree','reedWest'];
  const shoreGrass=['reedTurn','reedPath','reedBright','reedLake','reedFront','tuftWest','tuftEast'];
  const foreground=['willow','trunk','low','west','east','crown'];
  const journey=['tail','mane','steed','walker','scarf','lampLight','lamp'];
  const labels={contacts:'地面 · 树石与烽燧投影',groundLight:'行旅 · 地面灯光与落影',lampLight:'手灯 · 暖晕',fuel:'烽燧 · 台内积薪'};
  const stars=['辰星','太白','岁星','荧惑','镇星'].map((s,i)=>{labels['star'+i]='星辰 · '+s;return 'star'+i});
  Object.assign(labels,heaven.names,{shoreMist:'远岸 · 山脚薄雾'});
  const groups=[
    ['星汉',heaven.ids],['山峦',mountains],['湖光',['underbank','water']],['两岸',[...farBanks,'shoreMist',...nearBanks,'road']],
    ['石台',relief],['地影',['contacts']],['岸树',little],['芦草',shoreGrass],
    ['行旅',['groundLight']],['装裱',scroll.ids],['烽燧',['deck','flag','fuel','tower']],
    ['胡杨',foreground],['行旅',journey],['五星',stars]
  ];
  const proof=groups.flatMap(([zone,keys])=>keys.map(key=>{
    const spec=StarPieces[key],h=folds.byName.get(key==='fuel'?'deck':key==='lampLight'?'lamp':key);
    const anchor=scroll.ids.includes(key)?scroll.anchor(key):spec?.foot?.length?[X(spec.foot[0]),Y(spec.foot[1])]
      :key.startsWith('star')?positions.stars[Number(key.slice(4))].slice(0,2)
      :key==='lampLight'?positions.lamp.slice(0,2):key==='groundLight'?[positions.lamp[0],positions.lamp[1]+23]
      :key==='fuel'?positions.fire.slice(0,2):null;
    return {key,name:spec?.title||labels[key],zone,anchor:anchor?.map(n=>Math.round(n*2))||null,
      fold:h?{id:h.id,parent:h.parent?.id||null,axis:h.axis.map((v,i)=>round(2*(i%2?Y(v):X(v)))),start:h.start,end:h.end}:null};
  }));
  if(proof.length!==Object.keys(StarPieces).length+Object.keys(labels).length||
      new Set(proof.map(o=>o.key)).size!==proof.length||proof.some(o=>!o.name))throw Error('卷一图层表与实景不符');
  let ready=false,failed=false;
  async function load([id,spec]) {
    const img=new Image();
    img.src='data:image/png;base64,'+spec.png;
    await img.decode();
    const tile=sheet(spec.w,spec.h);
    tile.drawImage(img,0,0);
    const dark=spec.kind==='border'||spec.kind==='sky'||id==='lamp'?null:twilight(id,spec,tile);
    let shade=null,edge=null;
    if(folds.byName.has(id)&&spec.kind!=='ridge'&&spec.kind!=='bank'){
      const m=sheet(spec.w,spec.h);
      m.drawImage(img,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#160e29';
      m.fillRect(0,0,spec.w,spec.h);shade=m.canvas;
      const e=sheet(spec.w,spec.h);
      e.drawImage(img,0,0);e.globalCompositeOperation='destination-out';e.drawImage(img,0,1);
      e.globalCompositeOperation='source-in';e.fillStyle='#f6ba5b';e.fillRect(0,0,spec.w,spec.h);
      edge=e.canvas;
    }
    const rim=id==='tower'?makeRim(tile.canvas,spec):null;
    pieces[id]={spec,rim,day:tile.canvas,dark,shade,edge,box:[X(spec.x),Y(spec.y),.52*spec.w,.548*spec.h]};
    wind.prepare(id);
  }
  const loaded=Promise.all(Object.entries(StarPieces).map(load)).then(()=>{ready=true;});
  loaded.catch(err=>{failed=true;console.error('昆仑景片载入失败',err)});
  let blue=0,time=0,opening=0,quiet=false,nod=0,shake=0;
  const lights=Array(5).fill(0);
  function begin(state) {
    opening=state.opening;folds.update(opening);
    quiet=state.quiet;
    time=quiet?0:state.t;
    blue=0;
    for(let i=0;i<lights.length;i++){
      lights[i]=state.lit[i]?(quiet?1:smooth((state.t-state.when[i])/1.35))*smooth(opening/.8):0;
      blue+=lights[i]/5;
    }
    wind.update(time,blue,opening,quiet);
  }
  function put(c,id,matte=false) {
    if(wind.animate(c,id,matte))return;
    const {day,dark,box:rect}=pieces[id];
    if(!matte&&dark&&blue>=.9999){c.drawImage(dark,...rect);return}
    c.drawImage(day,...rect);
    if(!matte&&dark&&blue>.001){
      c.save();c.globalAlpha*=blue;c.drawImage(dark,...rect);c.restore();
    }
  }
  function sky(c,x,y,point) {
    // 两峰的平均景深只带动谷口光源。高空、远星和云的运动仍以天幕为准。
    const [u,v]=point?point(461,204,-1.875):[x-19,y+204];
    heaven.paint(c,x,y,blue,time,quiet,opening,null,lights,u-x+480,v-y);
  }
  // 斜卷面有两个切向量。从同一个 point 取样，不按屏幕列猜测边缘位置。
  function ground(c,point,fn) {
    const [a,b]=point(480,257,-1),[u,v]=point(580,257,-1),[j,k]=point(480,429,1);
    c.save();
    c.transform((u-a)/100,(v-b)/100,(j-a)/172,(k-b)/172,a,b);
    c.translate(-480,-257);fn(c);c.restore();
  }
  function pivot(c,id,angle,matte=false) {
    const [x,y]=pieces[id].spec.foot;
    c.save();c.translate(X(x),Y(y));c.rotate(angle);c.translate(-X(x),-Y(y));
    put(c,id,matte);
    if(id==='tail'||id==='mane')wind.hairs(c,id==='tail');
    c.restore();
  }
  function trees(c,matte=false) {
    put(c,'trunk',matte);
    for(const [i,k] of ['low','west','east','crown'].entries()){
      pivot(c,k,(-.009*wind.drag(X(pieces[k].spec.foot[0]),.22+i*.035)+.033*shake)*(1+i*.13),matte);
    }
  }
  function lampGlow(c) {
    const [lx,ly]=wind.lampPoint();
    const glow=.87+(quiet?0:sin(time*6.1)*.09+.04*cos(time*9.7));
    pixelGlow(c,lx,ly,27,28,'#ff9628a6',6,1.95,glow);
  }
  function traveller(c,matte=false) {
    put(c,'walker',matte);
    put(c,'scarf',matte);
    if(!matte)lampGlow(c);
    pivot(c,'lamp',wind.lampAngle(),matte);
  }
  function horse(c,matte=false) {
    pivot(c,'tail',wind.tailAngle(),matte);
    pivot(c,'mane',-.31*nod,matte);
    put(c,'steed',matte);
  }
  function shadows(c) {
    const [x,y]=wind.lampPoint();
    pixelGlow(c,x,y+22,68,13,'#ff9c3ec9',7,1.54,.85);
    pixelGlow(c,x,y+23,33,6,'#ffe68fe6',6,1.5,.83);
    // 同一盏灯向两侧投影，先画袍摆和马腹的软影，再按两脚四蹄补接触阴影。
    pixelGlow(c,X(524),Y(700),24,8,'#2612358f',6,1.32);
    pixelGlow(c,X(644),Y(699),38,9,'#201235a8',6,1.18);
    for(const [px,py,r] of [[519,691,4],[546,692,5],[601,692,3],[618,688,3],[637,699,3],[657,697,3]]){
      const fall=(px-564)*.011;
      for(let j=0;j<9;j++){
        const tx=X(px)+j*fall*1.7;
        rect(c,tx-r,Y(py)+j,r*2+j*.45,1,'rgba(36,20,51,'+(.49-j*.054)+')');
      }
      oval(c,X(px),Y(py),r+1,1.1,'#281637b8');
    }
  }
  // 先铺后垛、旗与薪柴，最后画前垛。火根和柴堆下沿在垛口的缝隙中露出。
  function firewood(c,heat=0){
    const [x,y]=positions.fire;
    c.save();c.translate(x,y);c.scale(.52,.548);
    const burning=heat>.45, shade=burning?'#531e28':'#3b2330';
    oval(c,0,6,18,3,shade);
    // 暗面的横柴、交错的薪束与亮端面，各自保留断开的细边。
    for(const [u,v,r,b] of [[-14,3,10,-5],[-9,-6,16,3],[-17,-2,15,6],[14,-5,-11,4],[-11,1,12,2]]){
      for(let i=-1;i<4;i++)line(c,u,v+i,r,b+i,shade);
      line(c,u,v,r,b,burning?'#e65a22':'#b15b32');
      line(c,u,v-1,r,b-1,burning?'#ffac35':'#eb9d4c');
      oval(c,u,v+1,2,2,shade);
      rect(c,u-1,v,2,2,burning?'#ff9825':'#c4793c');
      dot(c,u-1,v,'#fcca72');
    }
    for(const [u,v] of [[-9,-8],[-6,-6],[-3,-10],[2,-9],[6,-7],[10,-6]]){
      line(c,u,v,round(u*.52),-1,'#593038');
      line(c,u+1,v,round(u*.52)+1,-1,burning?'#f47728':'#d98543');
    }
    if(heat>0){
      c.globalAlpha*=heat;pixelGlow(c,0,1,19,9,'#ff6b22d9',5,1.78);
      for(const dx of [-11,-6,-2,4,10])rect(c,dx,1+dx%3,3,1,'#ffdd6e');
    }
    c.restore();
  }
  // 从台身的透明轮廓取内沿。火光留在朝火的一面，保留夯土明暗与垛口缺口。
  function makeRim(day,s){
    const w=s.w,h=25,mask=sheet(w,h);
    mask.drawImage(day,0,0);
    const img=mask.getImageData(0,0,w,h),a=img.data;
    const silhouette=a.slice();
    for(let x=0;x<w;x++){
      let first=0;
      while(first<h&&!a[(first*w+x)*4+3])first++;
      const d=Math.abs(s.x+x-1290);
      const side=x>0&&x<w-1;
      for(let y=h-1;y>=first;y--){
        const j=(y*w+x)*4;
        const edge=side&&(!silhouette[j-1]||!silhouette[j+7]);
        const v=y-first,light=clamp(1-d/40)*(v<2 ? 1 : edge ? .9 : .49*Math.exp(-v/6));
        a[j]=255;a[j+1]=v<2?215:119;a[j+2]=v<2?92:36;a[j+3]*=light;
      }
    }
    mask.putImageData(img,0,0);return mask.canvas;
  }
  function clipGround(c,point) {
    const {back,front,rearHalf:a,frontHalf:b}=scroll;
    const v=(407-back)/(front-back),end=a+(b-a)*v;
    const high=233,t=(high-back)/(front-back),top=a+(b-a)*t;
    c.beginPath();
    for(const [i,[x,y,d]] of [[480-top,high,2*t-1],[480+top,high,2*t-1],[480+end,407,2*v-1],[480-end,407,2*v-1]].entries()){
      const [u,w]=point(x,y,d);if(!i)c.moveTo(u,w);else c.lineTo(u,w);
    }
    c.closePath();c.clip();
  }
  const upright=(c,point,key,fn)=>folds.project(c,folds.byName.get(key),point,fn);
  function stand(c,point,key,matte=false){
    upright(c,point,key,(q,h)=>{
      if(!matte&&h.cos>.03){
        const p=pieces[key];
        if(p.edge){
          q.save();q.globalAlpha*=.68*h.cos;
          q.drawImage(p.edge,p.box[0],p.box[1]-.82/Math.max(h.s,.18),p.box[2],p.box[3]);
          q.restore();
        }
      }
      put(q,key,matte);
      if(!matte&&h.cos>.02&&pieces[key].shade){
        q.save();q.globalAlpha*=.26*h.cos*h.cos;
        q.drawImage(pieces[key].shade,...pieces[key].box);q.restore();
      }
    });
  }
  // 为每件立景投接触影，并在翻起途中把它的轮廓投回卷上。两个根点固定在原处。
  const casts=['tower','willow','trunk','crown','east','west','low','steed','walker',...little,...shoreGrass,...relief];
  function contacts(c){
    for(const id of ['tower','willow','trunk',...little,...shoreGrass,...relief]){
      const {spec}=pieces[id],h=folds.byName.get(id);
      if(h.s<=.004||id==='rootStone')continue;
      const [u,v]=spec.foot,x=X(u),y=Y(v);
      const r=Math.min(spec.w*.27,id==='tower'?45:id==='trunk'?69:spec.kind==='rock'?54:30);
      c.save();c.globalAlpha*=h.s*.53;
      pixelGlow(c,x,y+1,Math.max(6,r),Math.max(2,Math.min(7,r*.17)),'#28142dc0',4,1.58);
      c.restore();
    }
  }
  function paperShadows(c) {
    for(const key of casts){
      const h=folds.byName.get(key),p=pieces[key];
      if(!p.shade||h.s<=.02||h.cos<=.01)continue;
      const {m,q}=h,k=-h.lean*.72*h.cos,v=.13*h.s+.044*h.cos+k*m;
      c.save();c.transform(1+k*m,(1+v)*m,-k,-v,k*q,(1+v)*q);
      c.globalAlpha*=.5*h.s*h.cos;c.drawImage(p.shade,...p.box);c.restore();
    }
  }
  // 路面沿水湾铺开，以一小段斜向渐变收尾。蒙版与湖水遮挡共用这一帧的路面。
  let roadFrame;
  function trail(c,matte=false){
    if(opening<=.19)return;
    if(opening>=.57){put(c,'road',matte);return}
    const {day,dark,box,spec}=pieces.road;
    const q=roadFrame||(roadFrame=sheet(spec.w,spec.h));
    if(!matte||q.last!==opening){
      q.clearRect(0,0,spec.w,spec.h);q.drawImage(day,0,0);
      if(dark&&blue>.001){q.save();q.globalAlpha=blue;q.drawImage(dark,0,0);q.restore()}
      const t=smooth((opening-.19)/.38),y=-46+(spec.h+92)*t;
      const bend=Math.sin(3.25*Math.PI*t+.4)*5;
      const brush=q.createLinearGradient(spec.w*.5-bend,y-23,spec.w*.5+bend,y+23);
      brush.addColorStop(0,'#fff');brush.addColorStop(.32,'#ffffffd9');
      brush.addColorStop(.65,'#ffffff49');brush.addColorStop(1,'#ffffff00');
      q.save();q.globalCompositeOperation='destination-in';q.fillStyle=brush;
      q.fillRect(0,0,spec.w,spec.h);q.restore();q.last=opening;
    }
    c.drawImage(q.canvas,...box);
  }
  function waterMask(c,point) {
    if(opening<.34)return;
    c.save();clipGround(c,point);
    ground(c,point,q=>put(q,'water',true));
    c.globalCompositeOperation='destination-out';
    for(const id of banks)stand(c,point,id,true);
    ground(c,point,q=>trail(q,true));
    for(const id of [...relief,...little,...shoreGrass,'willow'])stand(c,point,id,true);
    upright(c,point,'trunk',q=>trees(q,true));
    upright(c,point,'steed',q=>horse(q,true));
    upright(c,point,'walker',q=>traveller(q,true));
    c.restore();
  }
  function draw({ctx,point,g,print,introTime,studyFold,onCard,waterLight,flame,fire,leaves,effects,t}) {
    const treeAge=t-effects.tree,horseAge=t-effects.horse;
    shake=treeAge>=0&&treeAge<2&&!quiet?sin(treeAge*11)*Math.exp(-treeAge*1.62):0;
    nod=horseAge>=0&&horseAge<2.4?sin(horseAge*PI/2.4):0;
    scroll.backCloth(ctx,point,g,print,opening,introTime,studyFold);
    if(opening<=0){scroll.over(ctx,point,g);return}
    for(const id of mountains)stand(ctx,point,id);
    if(!quiet&&opening>.32)onCard(-.84,255,c=>{
      c.globalAlpha*=smooth((opening-.32)/.29);
      for(let i=0;i<4;i++){
        const x=440+44*sin(time*.055)-9*i,y=185+4*abs(i-1)+2*sin(time*.84+i);
        const wing=round(1.7*cos(time*3.3+i));
        path(c,[x-3,y-wing,x,y,x+3,y-wing],'#3b3358');
      }
    },false);
    ctx.save();clipGround(ctx,point);
    ground(ctx,point,c=>{
      c.globalAlpha*=smooth((opening-.04)/.21);
      put(c,'underbank');
      if(opening>.28){
        lake.draw(c,time,blue,opening,quiet);
        waterLight(c,blue,lake.reflection);
      }else put(c,'water');
    });
    for(const id of farBanks)stand(ctx,point,id);
    ctx.restore();
    onCard(-1,257,c=>heaven.shoreMist(c,time,blue,opening,wind),false);
    ctx.save();clipGround(ctx,point);
    for(const id of nearBanks)stand(ctx,point,id);
    ground(ctx,point,q=>trail(q));
    for(const id of relief)stand(ctx,point,id);
    ground(ctx,point,c=>{
      contacts(c);
      if(opening<1)paperShadows(c);
      if(opening>.59){c.save();c.globalAlpha*=smooth((opening-.59)/.29);shadows(c);c.restore()}
    });
    ctx.restore();
    for(const id of little)stand(ctx,point,id);
    for(const id of shoreGrass)stand(ctx,point,id);
    // 近枝可以经过后端卷杆，臂下的卷杆和花形轴头仍与前沿严丝合缝。
    scroll.over(ctx,point,g);
    const heat=fire?smooth((t-effects.fire)/.45):0;
    stand(ctx,point,'deck');
    upright(ctx,point,'deck',(c,h)=>{
      firewood(c,heat);
      if(heat>0&&h.s>.10)flame(c,positions.fire[0],positions.fire[1]+2,true,wind);
      put(c,'flag');
    });
    stand(ctx,point,'tower');
    if(heat>0)upright(ctx,point,'tower',c=>{
      const {rim,box}=pieces.tower;
      c.globalAlpha*=heat*folds.byName.get('deck').s*(quiet?1:.9+.1*sin(t*8.5));
      c.drawImage(rim,box[0],box[1],box[2],rim.height*.548);
    });
    stand(ctx,point,'willow');
    upright(ctx,point,'willow',c=>wind.fall(c,false,[],t));
    upright(ctx,point,'trunk',c=>{trees(c);wind.fall(c,true,leaves,t)});
    upright(ctx,point,'steed',c=>horse(c));
    upright(ctx,point,'walker',c=>traveller(c));
    if(!quiet&&opening>.9)onCard(.28,343,c=>wind.motes(c),false);
  }
  function lightPoint(id,point) {
    const [x,y]=id==='lamp'?wind.lampPoint():positions[id];
    return folds.pin(id==='fire'?'deck':'walker',x,y,point);
  }
  function hit(toLocal) {
    for(const [key,ids,foot] of [['tree',['low','west','east','trunk','crown'],674],['horse',['steed','mane','tail'],695],['fire',['tower','deck','flag'],459]]){
      const [px,py]=toLocal(depth(Y(foot)));
      for(const id of ids) {
        const {spec:s,day}=pieces[id];
        const x=floor((px-X(s.x))/.52),y=floor((py-Y(s.y))/.548);
        if(x>=0&&x<s.w&&y>=0&&y<s.h&&day.getContext('2d').getImageData(x,y,1,1).data[3]>80)return key;
      }
    }
  }
  // 供原尺寸 PSD 和透明稿共用的静帧画笔，所有参数均使用世界坐标。
  function drawProof(c,id) {
    if(['underbank','water','road',...banks,...relief].includes(id)){
      c.save();clipGround(c,(x,y)=>[x,y]);put(c,id);c.restore();
    }
    else if(heaven.ids.includes(id))heaven.paint(c,480,0,0,0,true,1,id);
    else if(id==='shoreMist')heaven.shoreMist(c,0,0,1);
    else if(id==='contacts')contacts(c);
    else if(scroll.ids.includes(id))scroll.proof(c,id);
    else if(id==='groundLight')shadows(c);
    else if(id==='lampLight')lampGlow(c);
    else if(id==='fuel')firewood(c);
    else if(id.startsWith('star')){
      const i=Number(id.slice(4)),[x,y]=positions.stars[i];
      const sc=[.85,.98,1.34,.98,.88][i];
      pixelGlow(c,x,y,round(18*sc),round(18*sc),'#b6dfff55',4,1.9);
      diamond(c,x,y,round(2.6*sc),'#b3ddff');
      gleam(c,x,y,round(6.5*sc),'#f0f9ff');
      diamond(c,x,y,round(1.6*sc),'#fffde6');
    } else put(c,id);
  }
  return {begin,sky,draw,hit,lightPoint,waterMask,depth,positions,loaded,drawProof,scroll,proof,folds,wind,get failed(){return failed},get ready(){return ready;},get blue(){return blue;},pieces};
}
