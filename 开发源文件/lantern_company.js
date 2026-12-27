'use strict';
// 卷四演出只跟随主画卷推进。载入其他卷时不解码狮衣和看客图集。
let laCompanyBank;
function laLoadCompany(){
  if(laCompanyBank)return laCompanyBank;
  LanternDelivery.lions();
  LanternDelivery.people();
  LanternDelivery.attach();
  const frames=LanternDelivery.frames();
  const crowd=window.WenshengCrowd,lions=window.WenshengLionPoles;
  let loaded=0,ready=false;
  const loading=Promise.allSettled(frames.map(o=>crowd.loadSheet(o).then(()=>loaded++)));
  const artReady=lions.ready.then(()=>{ready=true;});
  laCompanyBank={
    crowd,lions,frames,ready:Promise.all([artReady,loading]),
    get readyForStage(){return ready;},get sheets(){return loaded;}
  };
  return laCompanyBank;
}
function laCreateCompany(quiet){
  const bank=laLoadCompany(),show=bank.lions.create({reducedMotion:quiet});
  const audience=window.createLanternAudience({fps:20});
  // 正片的果摊比试看图靠后，树下宫灯和走马灯更靠前。让顾客站到案角外，保留两处触灯位置。
  const marks={orange:[347,543],basket:[419,568],rabbit:[340,608],guide:[390,608],
    haw:[453,586],scholar:[488,603],elder:[522,574],clap:[554,604],point:[592,584],
    clacker:[635,604],carp:[774,596],fan:[811,607],skip:[854,609],cheer:[892,578],
    kerchief:[932,604],weaver:[973,568],granny:[996,602],mill:[1042,612]};
  for(const [id,[x,y]] of Object.entries(marks))audience.crowd.set(id,{x,y});
  const names=[
    ['left1','西 · 近台梅花桩'],['right1','东 · 近台梅花桩'],
    ['left2','西 · 转身梅花桩'],['right2','东 · 转身梅花桩'],
    ['drum','八角朱金鼓台'],['left3','西 · 鼓上高桩'],['right3','东 · 鼓上高桩'],
    ['redShadow','朱狮 · 落影'],['jadeShadow','青狮 · 落影'],
    ['red','朱狮'],['redDust','朱狮 · 落桩金屑'],['redPaper','朱狮 · 下联'],
    ['jade','青狮'],['jadeDust','青狮 · 落桩金屑'],['jadePaper','青狮 · 上联']
  ];
  const layers=names.map(([id,title])=>({name:'lion-'+id,title,zone:'双狮登桩',lion:id}));
  const patrons=audience.crowd.actors.map(p=>audience.crowd.get(p.id)).sort((a,b)=>a.y-b.y).map(p=>({
    name:'patron-'+p.id,title:p.name,zone:'灯市看客',patron:p.id,stall:p.stall,
    area:p.area,action:p.action,foot:bank.crowd.projectPoint(p.x,p.y,'volume')
  }));
  function arrange(stack){
    const list=[];
    for(const p of stack){
      for(const o of patrons)if(o.stall===p.name)list.push(o);
      list.push(p);
    }
    return list.concat(layers,patrons.filter(o=>!o.stall));
  }

  let phase=0;
  // 在逛灯市时一帧只预备一位看客。首个观演画格和开幕狮头已进入绘制缓存，避免同帧切换 19 张大图。
  let prep=0,warming;
  function prepare(){
    if(quiet||show.started||prep>patrons.length||bank.sheets<patrons.length||!bank.readyForStage)return;
    if(!warming){
      const a=document.createElement('canvas');a.width=176;a.height=144;
      warming=a.getContext('2d',{willReadFrequently:true});
    }
    const c=warming;
    c.save();
    if(prep<patrons.length){
      c.translate(88,126);
      audience.crowd.paintOne(c,patrons[prep].patron,.05,{local:true,part:'body'});
    }else{
      c.translate(88,102);c.scale(.46,.46);c.translate(-882,-591);
      show.paint(c,.01,{useCurtain:false});
    }
    c.restore();
    if(++prep>patrons.length)warming=null;
  }
  const loop=bank.crowd.loop;
  const wrap=t=>((t+5.5)%loop+loop)%loop-5.5;
  const duration=show.duration;
  // 点灯前循环逛街。自动点灯渐次对齐首帧，手动点齐时保留街上原姿，随第一跳衔接到同一拍。
  function market(age,mainAt,intro){
    if(quiet)return 0;
    const phase=mainAt<0?0:wrap(mainAt)*clamp((age-mainAt)/intro);
    return age-intro-phase;
  }
  function advance(dt,age,cue,flags,street){
    if(!show.started){
      if(age<cue||!bank.readyForStage)return;
      if(!show.updateLights(flags,true))return;
      phase=wrap(street-(age-cue));
      if(abs(phase)<.08)phase=0;
      dt=min(dt,max(0,age-cue));
    }
    show.tick(dt);
  }
  function reset(){
    show.reset();phase=0;audience.crowd.reset();
    for(const [id,[x,y]] of Object.entries(marks))audience.crowd.set(id,{x,y});
  }
  function ambient(street){
    return show.started?show.time+phase*clamp(1-show.time/3.6):street;
  }
  // 演出原坐标 1670 × 942。台口中心 (882,591) 落在幕脚后方一格。
  // 木桩按脚座投影。升高的桩盘、狮脚、影子与吐联须使用同一深度，包括转动视角时。
  const stage=laStageFoot(0,(LA_STAGE.hem-1-LA_STAGE.back)/(LA_STAGE.front-LA_STAGE.back));
  const depths=[stage.d,laFoot(644),laFoot(668),laFoot(666)];
  const top=[591,566,519,470];
  function depth(id,y,t){
    if(id==='drum'||id==='left3'||id==='right3')return depths[3];
    if(id.startsWith('left')||id.startsWith('right'))return laFoot(y);
    const j=id.startsWith('red')?(t<4.992?1:t<8.015?2:3):(t<5.194?1:t<8.068?2:3);
    const f=clamp((top[j-1]-y)/(top[j-1]-top[j]));
    return depths[j-1]+(depths[j]-depths[j-1])*f;
  }
  function actors(frame,back){
    const {ctx,point,time:t,opening,filter}=frame;
    if(t<=0||opening<=.83||back&&t>=3.895||!back&&t<=1.74)return;
    const project=(c,id,x,y)=>{
      const red=id.startsWith('red'),jade=id.startsWith('jade');
      const onStage=red?t<3.475:jade&&t<3.895;
      if(id==='curtain'||back!==onStage||!filter('lion-'+id))return false;
      const d=depth(id,y,t);
      const [cx,cy]=point(stage.x,stage.y,d),[xx,xy]=point(stage.x+1,stage.y,d);
      c.transform((xx-cx)*LA_K,(xy-cy)*LA_K,0,LA_KY,cx,cy);
      c.translate(-882,-591);
    };
    ctx.save();
    ctx.globalAlpha*=smooth((opening-.83)/.17);
    // 只使用正片两扇独立的红幕。狮子各自离台后才越过台唇，在前排观众身后落桩。
    show.paint(ctx,t,{project,useCurtain:false,idle:frame.idle});
    ctx.restore();
  }
  function frame(ctx,point,opening,filter,time,life,idle=show.idleTime){
    return {ctx,point,opening,filter,time,idle,ambient:life,visible:id=>filter('patron-'+id)};
  }
  function before(name,f){
    audience.before(name,f);
    if(name==='stage')actors(f,true);
  }
  function front(f){
    actors(f,false);
    audience.front(f);
  }
  return {
    bank,show,audience,layers,patrons,arrange,market,prepare,advance,ambient,reset,frame,before,front,
    get idleTime(){return show.idleTime;},
    get silkTime(){return quiet||!show.started?0:show.time+show.idleTime-LA_STAGE.duration;},
    get curtain(){return clamp(show.time/LA_STAGE.duration);},
    get state(){
      return {performanceTime:show.time,performanceDuration:duration,performanceState:show.state,
        performanceStarted:show.started,performanceDone:show.done,performanceIdle:show.idleTime,
        performanceReady:bank.readyForStage,performanceLayers:layers.length,
        audienceCount:patrons.length,audienceSheets:bank.sheets,audienceVisible:true};
    }
  };
}
