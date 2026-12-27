'use strict';
// 《灯火丰年》单文件离线验收，可给一个本地 HTML 路径。仅使用临时浏览器上下文。
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const file=pathToFileURL(path.resolve(__dirname,process.argv[2]||'../纹生·星汉长明.html')).href;
const out=path.resolve(__dirname,process.env.LANTERN_SHOTS||'../验证记录/卷四灯火丰年/验收');
fs.mkdirSync(out,{recursive:true});
const executablePath=[process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&fs.existsSync(p));
// 原图（1422 × 972）上的独立参考点。改图后必须复核，不从被测程序读取期望坐标。
const [SW,SH]=[1422,972];
const references=[
  ['frame',2.35,[[668,506],[283,506]]],
  ['round',2.30,[[475,318],[865,313]]],
  ['tassel',2.85,[[236,516],[333,516]]],
  ['bee',3.00,[[210,244],[340,248]]],
  ['grid',1.60,[[475,512],[290,512],[670,518],[475,305]]]
];
const centers=references.map(([,,rings])=>rings[0]);
const hues=[[600,580],[214,248],[420,512],[478,325]];
const photoHash='38e59f1a175ac1eb51188f96e99613f53a8d5c480da4eaa38028efb8d904c34e';
// 宫(D4) → 商(E4) → 角(F#4) → 徵(B4)：街口宫灯一声，三段灯火各一声。
const scale=[293.66,329.63,369.99,493.88];

async function check(label,touch,quiet=false){
  const gl=!touch;
  const browser=await chromium.launch({executablePath,headless:true,
    args:gl?['--enable-unsafe-swiftshader']:['--disable-webgl']});
  const page=await browser.newPage({offline:true,isMobile:touch,hasTouch:touch,
    viewport:touch?{width:390,height:844}:{width:1440,height:810},
    reducedMotion:quiet?'reduce':'no-preference'});
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url())});
  const snap=name=>page.screenshot({path:path.join(out,label+'-'+name+'.png')});
  const press=sel=>touch?page.tap(sel):page.click(sel);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wensheng_jinpu_v1')||'[]'));
  const state=()=>page.evaluate(()=>window.__WENSHENG__.state.lantern);
  const ready=()=>page.waitForFunction(()=>{
    const s=window.__WENSHENG__.state;
    return s.volume===4 && !s.inWorkshop && s.opening===1 && !document.querySelector('#targets').inert;
  });
  const skip=async()=>{await page.waitForFunction(()=>!!window.__WENSHENG__?.skipIntro);await page.evaluate(()=>window.__WENSHENG__.skipIntro());await ready()};
  const fold=f=>page.waitForFunction(f=>window.__WENSHENG__.state.studyFold===f,f);
  const zoom=z=>page.waitForFunction(z=>{
    const s=window.__WENSHENG__.state;
    return s.studyFold===1 && s.artZoom===z && !document.querySelector('#stream-plate').hidden;
  },z);
  const stage=i=>page.waitForFunction(i=>window.__WENSHENG__.state.lantern.activated.filter(Boolean).length===i,i);
  async function spot(x,y){
    const [sx,sy]=await page.evaluate(([x,y])=>{
      const {X,Y,W,H,view}=window.__WENSHENG__.state,b=view.getBoundingClientRect();
      return [b.left+(X+x-480)*b.width/W,b.top+(Y+y)*b.height/H];
    },[x,y]);
    await (touch?page.touchscreen.tap(sx,sy):page.mouse.click(sx,sy));
  }
  async function geometry(selector,expected){
    const result=await page.evaluate(selector=>{
      const img=document.querySelector('#stream-plate').getBoundingClientRect();
      return Array.from(document.querySelectorAll(selector),e=>{
        const a=e.getBoundingClientRect();
        return [a.left+a.width/2-img.left,a.top+a.height/2-img.top,img.width,img.height];
      });
    },selector);
    assert.equal(result.length,expected.length,selector);
    result.forEach(([sx,sy,w,h],i)=>{
      const [x,y]=expected[i];
      const delta=Math.hypot(sx-w*x/SW,sy-h*y/SH);
      assert(delta<1.6,selector+' '+i+' offset '+delta+'px');
    });
  }
  async function lightLayout(){
    await page.waitForFunction(()=>{
      const labels=[...document.querySelectorAll('.stream-call')];
      return labels.length===4&&labels.every(e=>e.style.left&&e.style.top&&e.style.opacity==='1');
    });
    const valid=await page.evaluate(()=>{
      const rects=[...document.querySelectorAll('.stream-call')].map(e=>e.getBoundingClientRect());
      const hud=document.querySelector('#light-hud').getBoundingClientRect();
      return rects.every((r,i)=>r.left>=0&&r.right<=innerWidth&&r.bottom<hud.top&&
        rects.every((s,j)=>j===i||s.right<=r.left||r.right<=s.left||s.bottom<=r.top||r.bottom<=s.top))&&
        [...document.querySelectorAll('.stream-call canvas')].every(c=>c.getContext('2d').getImageData(36,36,1,1).data[3]===255);
    });
    assert(valid,'四个标签必须位于工具栏上方、互不遮挡且含有图版局部');
  }
  // 对照原始画布的同一批像素。用实际云时刻计算金线云纹的屏幕位置，镜头转动不能带动天幕。
  const sky=()=>page.evaluate(()=>{
    const {ctx,X,Y,W,yaw,tilt,lantern}=window.__WENSHENG__.state,k=ctx.canvas.width/W;
    const flight=laSkyLanterns(),air=sheet(ctx.canvas.width,ctx.canvas.height);
    const sky=sheet(ctx.canvas.width,ctx.canvas.height);
    const layers=window.testSky??=laNightSky(),paint=laCloudPainter(layers);
    sky.translate((X-480)*k,Y*k);sky.scale(k/LA_GRID,k/LA_GRID);sky.imageSmoothingEnabled=false;
    for(const p of layers)paint(sky,p,lantern.cloudTime);
    air.scale(k,k);
    const point=(x,y,d)=>[X-16*d*yaw/15,Y+3.8*d*tilt/5];
    for(const p of flight.items)flight.draw(air,p,lantern.skyLanternTime,point,1);
    // 半径按 704×396 的实际像素计。只取月盘的中上部，避开转角时掠过月盘右下缘的山云。
    return [[481,72,24],[581,120,8],[743,32,23],[25,330,8],[222,505,8]].map(([x,y,r],index)=>{
      const box=[Math.round((X+x-480)*k)-r,Math.round((Y+y)*k)-r,r*2,r*2];
      const raw=ctx.getImageData(...box).data,mask=air.getImageData(...box).data;
      const expected=new Uint32Array(sky.getImageData(...box).data.buffer);
      return Array.from(new Uint32Array(raw.buffer),(pixel,i)=>{
        const a=i*4+3;
        if(mask[a]||mask[a-4]||mask[a+4]||mask[a-8*r]||mask[a+8*r])return null;
        if(index>=3&&pixel!==expected[i])throw Error('金线云纹偏离当前时刻的天幕位置 '+index+' / '+i);
        return pixel;
      });
    });
  });
  async function checkFlight(){
    const sample=()=>page.evaluate(()=>{
      const {ctx,X,Y,W,lantern}=window.__WENSHENG__.state,k=ctx.canvas.width/W;
      const sky=ctx.getImageData(Math.round((X-46)*k),Math.round((Y+8)*k),Math.round(305*k),Math.round(118*k)).data;
      let hash=0;
      for(let i=0;i<sky.length;i+=4)hash=(Math.imul(hash,31)+sky[i])|0;
      return [lantern.skyLanternTime,hash];
    });
    const before=await state(),a=await sample();
    assert.equal(before.skyLanternCount,26);
    assert.equal(before.audienceCount,19);
    assert(before.audienceVisible&&!before.performanceStarted);
    assert.equal(before.performanceDuration,17.05);
    assert.equal(before.performanceLayers,15);
    assert.deepEqual([before.ribbonCount,before.ribbonLayers,before.ribbonProgress],[2,9,0]);
    assert.equal(before.lampCount,44);
    assert.equal(before.curtainProgress,0);
    assert.deepEqual([before.pixelWidth,before.pixelHeight],[704,396]);
    if(gl)assert.deepEqual(await page.evaluate(()=>{
      const {view}=window.__WENSHENG__.state;
      return [view.width,view.height,getComputedStyle(view).imageRendering];
    }),[1408,792,'pixelated']);
    await page.waitForFunction(age=>window.__WENSHENG__.state.lantern.age>=age+.32,before.age);
    const b=await sample();
    if(quiet)assert.deepEqual(b,a,'减弱动态时霄灯与天幕保持静止');
    else {
      assert(b[0]>a[0],'未点灯时霄灯应持续升空');
      assert.notEqual(b[1],a[1],'画面应出现霄灯运动');
    }
    const end=await state();
    assert.equal(end.cloudTime,quiet?0:end.skyLanternTime,'云灯共享同一时钟');
    assert.equal(end.ribbonTime,0,'合幕时流锦不进场');
    assert.equal((await state()).litLamps,0);
  }
  async function scrollContinuity(){
    const paper=await page.evaluate(()=>{
      const folds=makeLanternFolds(LA_SCENE);
      const point=(x,y)=>[x,y];
      let drift=0,home=0;
      const hinges=new Set(folds.byName.values());
      for(let i=0;i<=60;i++){
        folds.update(i/60,point);
        for(const h of hinges){
          const [a,b,c,d,e,f]=h.local;
          const [u,v,w,k,l,n]=h.parent?.local||[1,0,0,1,0,0];
          for(const x of [148,480,823]){
            const y=h.m*x+h.q;
            drift=Math.max(drift,Math.abs((a-u)*x+(c-w)*y+e-l),Math.abs((b-v)*x+(d-k)*y+f-n));
          }
          if(i===60)home=Math.max(home,Math.abs(a-1),Math.abs(b),Math.abs(c),Math.abs(d-1),Math.abs(e),Math.abs(f));
        }
      }
      const h=name=>folds.byName.get(name);
      const links=h('tree')===h('tassel')&&h('crown')===h('tree')&&h('word0')===h('bridge')
        &&h('east')===h('sign')&&h('wShade1')===h('west');
      const sequence=['summit','theatre','wShop3','west','tree','entry'].map(n=>h(n).start);
      return {drift,home,links,ordered:sequence.every((s,i)=>!i||s>sequence[i-1])};
    });
    assert(paper.drift<1e-6&&paper.home<1e-6,'折线须固定在父页上，完全展开时须回到原坐标');
    assert(paper.links&&paper.ordered,'挂件随主件翻起，按远近分段展开');
    const missing=await page.evaluate(()=>{
      const app=window.__WENSHENG__, times=[];
      for(const sec of [3.5,3.6,3.8,4,4.2,4.45,4.7,app.state.INTRO_END]){
        app.seekIntro(sec);
        const {ctx,X,Y,W}=app.state,k=ctx.canvas.width/W;
        for(const side of [-1,1]){
          const a=ctx.getImageData(Math.round((X+side*433-9)*k),Math.round((Y+441)*k),18*k,18*k).data;
          let gold=0;
          for(let i=0;i<a.length;i+=4)if(a[i]>170&&a[i+1]>85&&a[i]>a[i+2]*1.4)gold++;
          if(gold<.1*a.length/4)times.push([sec,side]);
        }
      }
      return times;
    });
    assert.deepEqual(missing,[],'景片显现时，两根卷杆的金轴头应始终可见');
  }
  async function deepLayout(){
    await page.waitForFunction(()=>{
      const box=document.querySelector('#vis-drawer'),d=box.getBoundingClientRect(),s=document.querySelector('#scene').getBoundingClientRect();
      return d.right<=innerWidth+1&&d.bottom<=innerHeight+1&&box.scrollWidth<=box.clientWidth+1&&
        (d.left>=s.right-1||d.top>=s.bottom-1);
    });
  }
  async function exportImage(){
    const [dl]=await Promise.all([page.waitForEvent('download'),press('#save')]);
    assert.equal(dl.suggestedFilename(),'纹生·灯火丰年.png');
    const png=fs.readFileSync(await dl.path());
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1920,1080]);
    assert(png.length>80000);
    await dl.saveAs(path.join(out,label+'-导出.png'));
  }
  async function rings(i){
    await page.waitForFunction(()=>document.querySelector('.g-ring')?.getAttribute('rx')>0);
    await geometry('.g-ring',references[i][2]);
    assert.equal(await page.getAttribute('[data-motif][aria-pressed="true"]','data-motif'),references[i][0]);
    assert(await page.evaluate(()=>document.querySelector('.g-lens canvas').getContext('2d').getImageData(310,165,1,1).data[3]===255));
  }
  try{
    // 只监听真实 Web Audio 调度，保留原生执行。
    await page.addInitScript(scale=>{
      window.notes=[];
      const set=AudioParam.prototype.setValueAtTime;
      AudioParam.prototype.setValueAtTime=function(value,...rest){
        if(scale.includes(value))window.notes.push(value);
        return set.call(this,value,...rest);
      };
    },scale);
    await page.goto(file+'#v4');
    await page.waitForFunction(()=>document.querySelector('#stream-plate').naturalWidth>0);
    const plate=await page.evaluate(()=>{
      const img=document.querySelector('#stream-plate');
      return [img.naturalWidth,img.naturalHeight,img.src.split(',')[1],img.alt];
    });
    assert.deepEqual(plate.slice(0,2),[SW,SH]);
    assert.equal(createHash('sha256').update(Buffer.from(plate[2],'base64')).digest('hex'),photoHash);
    assert.match(plate[3],/仿制/);
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.renderMode),gl?'WebGL2 HD-2D':'Canvas 2D');
    await page.waitForFunction(()=>!document.querySelector('#stream-plate').hidden);
    assert.match(await page.getAttribute('#skip-hint','data-caption'),/仿制/);
    await snap('开卷');
    await ready();
    assert.equal(await page.locator('#targets .target').count(),5);
    assert.equal(await page.locator('#lamp').count(),1);
    assert.equal(await page.locator('#star0,#branch,#bough').count(),0);
    assert.deepEqual(await saved(),[]);
    assert.equal((await state()).litLamps,0);
    assert.deepEqual([(await state()).objectCount,(await state()).skyCount],[156,17],'灯市与天幕分层载入');
    await checkFlight();
    await snap('长街');
    if(gl){
      await scrollContinuity();
      const fixed=await sky();
      for(const side of [-1,1]){
        await page.mouse.move(720,518);await page.mouse.down();
        await page.mouse.move(720+side*425,518-side*202,{steps:5});
        await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)>14);
        const current=await sky();
        for(const [i,patch] of current.entries()){
          const both=patch.map((v,j)=>v!==null&&fixed[i][j]!==null?j:-1).filter(j=>j>=0);
          assert(both.length>=196,'背景取样区域被过多动态物体覆盖 '+i);
          if(i<3)assert(both.every(j=>patch[j]===fixed[i][j]),'月轮与星河应保持原位 '+i);
          else assert(both.some(j=>patch[j]!==fixed[i][j]),'金线云纹未随时间流动 '+i);
        }
        await snap(side<0?'右转':'左转');
        await page.mouse.up();await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)<.12);
      }
      assert.equal((await state()).heroCount,0);
    }
    await press('#sound');
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.enabled),false);
    await press('#sound');
    await press('#hint');assert.equal(await page.locator('#targets.show').count(),1);
    await press('#hint');
    await page.evaluate(()=>window.notes.length=0);
    if(gl){await page.focus('#lamp');await page.keyboard.press('Enter')}
    else await press('#lamp');
    assert((await state()).mainLit);
    if(!quiet){
      await stage(1);
      assert.deepEqual(await saved(),[]);
      assert.equal(await page.locator('#beads .lit').count(),1);
      assert.equal((await state()).litWords,'','第一段点亮时字灯应当还没亮');
      await press('#decode');
      const paused=await state();
      await lightLayout();
      await page.waitForTimeout(340); // 跨过灯光渐亮时段，确认研习时演出确实暂停。
      assert(await page.evaluate(()=>document.querySelector('#targets').inert));
      assert.equal((await state()).age,paused.age);
      await press('#lh-close');
      await stage(2);
      assert.equal((await state()).curtainProgress,0);
      assert.equal(await page.locator('#beads .lit').count(),2);
      assert.deepEqual(await saved(),[]);
    }
    await stage(3);
    assert((await state()).completed);
    assert.deepEqual(await saved(),[4]);
    assert.deepEqual(await page.evaluate(()=>window.notes),scale);
    assert.equal(await page.locator('#beads .lit').count(),3);
    if(!quiet){
      await page.waitForFunction(()=>window.__WENSHENG__.state.lantern.curtainProgress>.34);
      const opening=await state();
      assert(opening.performanceStarted&&opening.performanceTime>0&&opening.performanceTime<2.28);
      assert.equal(opening.ribbonProgress,opening.curtainProgress,'锦缎与帘幕同时展开');
      assert(opening.ribbonTime<0,'红幕拉开的过程中，锦缎仍在首次显影');
      assert(opening.fullLight&&opening.litLamps===44&&opening.curtainProgress<.9,'须在最后一灯亮稳后开幕');
      if(gl)await snap('徐徐开幕');
    }
    await page.waitForFunction(()=>window.__WENSHENG__.state.lantern.stageReady);
    const lit=await state();
    assert(lit.stageReady&&lit.curtainProgress===1);
    assert(lit.performanceReady&&lit.performanceStarted);
    assert.equal(lit.audienceSheets,19);
    assert.equal(lit.performanceDone,quiet);
    assert.equal(lit.ribbonProgress,1);
    assert(quiet?lit.ribbonTime===0:lit.ribbonTime>=-1e-6&&lit.ribbonTime<lit.cloudTime,'锦缎从开幕结束计时，减弱动态时静止');
    assert(quiet?lit.skyLanternTime===0:lit.skyLanternTime>=3,'点灯不重置霄灯时间');
    assert.equal(lit.litWords,'五谷丰登');
    assert.equal(lit.wordOrder,'五谷丰登','字灯应当按阅读顺序依次亮起');
    assert(lit.lampCount>=10&&lit.litLamps===lit.lampCount,'满街宫灯应当都已点亮：'+lit.litLamps+' / '+lit.lampCount);
    if(gl)await page.mouse.move(2,4);
    assert.equal(await page.locator('#lp-entry,#lp-panel,#lp-dialog').count(),0);
    if(!quiet)await page.waitForFunction(()=>window.__WENSHENG__.state.lantern.performanceIdle>1.4,null,{timeout:80000});
    const end=await state();
    assert(end.performanceDone&&end.performanceTime===end.performanceDuration);
    assert.equal(end.fireworksActive,!quiet);
    assert(end.districtLevels.every(x=>x===1));
    await snap('千灯满城');
    await exportImage();
    const post=await state();
    assert.equal(post.performanceTime,17.05);
    assert(quiet?post.performanceIdle===0:post.performanceIdle>=end.performanceIdle);
    console.log('PASS',label,'三段灯火、声音调度、动效和导出');
    if(!quiet){
      await page.waitForFunction(()=>window.__WENSHENG__.state.lantern.leafGusts===0);
      await spot(430,411);await spot(513,415);
      assert((await state()).leafGusts>=2,'两处石板应独立响应落叶');
      assert.equal((await state()).rippleCount,0,'石板路不应产生水波');
    }
    await press('#decode');await fold(0);
    await lightLayout();
    await snap('透纹对照');
    await press('.stream-call[data-index="2"]');await zoom(2.85);
    assert.equal(await page.getAttribute('.la-dot-btn.on','data-mi'),'2');
    await snap('灯旁垂穗');
    await press('#lh-deep');await fold(1);await deepLayout();await zoom(1);
    assert.equal(await page.locator('.v-tab').count(),4);
    await rings(2);
    await snap('析纹');
    await press('#vis-light');await zoom(2.85);
    assert.equal(await page.getAttribute('.la-dot-btn.on','data-mi'),'2');
    await press('#lh-zoom-back');await zoom(1);
    await geometry('.la-dot-btn',centers);
    await snap('锦面');
    if(!quiet){
      for(const [i,ref] of references.entries()){
        await press('.la-dot-btn[data-mi="'+i+'"]');await zoom(ref[1]);
        assert.equal(await page.locator('.la-dot-btn[tabindex="0"]').count(),1);
        const dist=await page.evaluate(([x,y,SW,SH])=>{
          const r=document.querySelector('#stream-plate').getBoundingClientRect();
          return Math.hypot(r.left+x/SW*r.width-innerWidth/2,r.top+y/SH*r.height-innerHeight/2);
        },[...centers[i],SW,SH]);
        assert(dist<3.0,ref[0]+'放大偏移 '+dist+' px');
        if(i===3)await snap('黄色小纹');
        if(i===0&&!touch)await page.keyboard.press('Escape');
        else await press('#lh-zoom-back');
        await zoom(1);
      }
      await press('.lh-tab[data-m="scene"]');await fold(0);
      await press('.lh-tab[data-m="artifact"]');await zoom(1);
      await geometry('.la-dot-btn',centers);
    }
    await press('#lh-deep');await deepLayout();await fold(1);
    await press('[data-tab=guan]');
    assert.equal(await page.getAttribute('.g-credits a','href'),'http://www.eeo.com.cn/2025/0819/745617.shtml');
    assert.match(await page.innerText('.g-credits'),/宋·灯笼锦（仿制）/);
    await snap('观锦');
    await press('#g-look');await rings(2);
    for(const [i,[id]] of references.entries()){
      await press('[data-motif="'+id+'"]');await rings(i);
    }
    await press('#g-bright');
    assert.equal(await page.locator('.g-lens canvas.brighter').count(),1);
    await press('#g-bright');
    await press('[data-tab=se]');
    for(let i=0;i<4;i++){
      await press('[data-dye="'+i+'"]');
      assert.equal((await state()).focus,i);
      // 画面实际色块必须匹配独立读取的原图均值。
      const same=await page.evaluate(([x,y,SW,SH])=>{
        const src=document.createElement('canvas');src.width=SW;src.height=SH;
        const g=src.getContext('2d');g.drawImage(document.querySelector('#stream-plate'),0,0);
        const orig=g.getImageData(x-2,y-2,5,5).data;
        const patch=document.querySelector('#g-swatch canvas').getContext('2d').getImageData(20,252,1,1).data;
        return [0,1,2].every(ch=>patch[ch]===Math.round([...orig].filter((v,n)=>n%4===ch).reduce((a,b)=>a+b,0)/25));
      },[...hues[i],SW,SH]);
      assert(same,'图版取色 '+i);
    }
    await snap('识色');
    await press('#vis-mode-btn');await fold(0);
    assert.equal(await page.locator('.g-call').count(),4);
    await snap('留景');
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await page.waitForTimeout(400);await deepLayout();await snap('横屏留景');
    }
    await press('[data-tab=yi]');
    assert.match(await page.innerText('#vis-drawer'),/蜂纹，报道没有说明/);
    await press('[data-ans=fair]');await fold(1);
    assert.match(await page.innerText('#vis-quiz-ans'),/报道没有提到灯会的时间/);
    await press('[data-ans=pun]');
    assert.match(await page.innerText('#vis-quiz-ans'),/答对了/);
    await page.waitForFunction(()=>document.querySelector('.g-ring')?.getAttribute('rx')>0);
    await geometry('.g-ring',references[2][2]);
    await snap('寻意');
    await press('#vis-return');await ready();
    if(touch){
      await press('#decode');await lightLayout();await snap('横屏透纹');
      await press('.stream-call[data-index="3"]');await zoom(3);await snap('横屏黄纹');
      await press('#lh-close');await ready();
    }
    console.log('PASS',label,'原图、透纹、五处定位、实读配色和问答');
    await press('#back-ws');
    await page.waitForFunction(()=>window.__WENSHENG__.state.workshopMode==='hall');
    await press('#ws-jinpu-btn');
    assert.equal(await page.locator('.jp-item.done').count(),1);
    assert.match(await page.innerText('#jp-enter-v4'),/重游/);
    await press('#jp-enter-v4');await skip();
    assert((await state()).completed);
    await press('#again');await skip();
    assert.deepEqual((await state()).activated,[false,false,false]);
    assert.equal((await state()).performanceStarted,false);
    assert.equal((await state()).performanceTime,0);
    assert.equal((await state()).mainLit,false);
    assert.equal((await state()).curtainProgress,0);
    assert.deepEqual(await saved(),[4]);
    await spot(210,400);
    assert((await state()).heroCount>0,'树下方框宫灯的灯身应可点燃');
    await press('#again');await skip();
    await press('#lamp');assert((await state()).heroCount>0);
    await press('#arch');await press('#tassel');await press('#bees');
    assert((await state()).completed);
    await press('#spin');
    await page.reload();await skip();
    assert.deepEqual(await saved(),[4]);
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.collectedCount),1);
    if(!touch){
      // 新的临时本地存储场景，只有前两卷已完成。
      await page.evaluate(()=>localStorage.setItem('wensheng_jinpu_v1','[1,2]'));
      await page.reload();await skip();
      await press('#decode');await press('.lh-tab[data-m="artifact"]');await zoom(1);
      assert.deepEqual(await saved(),[1,2]);
      await press('#lh-deep');await press('[data-tab=yi]');
      await press('[data-tab=guan]');await press('[data-tab=yi]');
      assert.deepEqual(await saved(),[1,2,4]);
      assert.equal((await state()).completed,false);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',label,'回馆、重映、刷新与独立入谱，未请求外部资源');
  }catch(e){
    await snap('失败现场').catch(()=>{});
    throw e;
  }finally{
    if(errors.length)console.error(errors);
    await browser.close();
  }
}
(async()=>{
  const cases=[['桌面WebGL2',false],['触屏Canvas',true],['减弱动态',true,true]];
  const selected=cases.filter(item=>!process.env.LANTERN_CASE||process.env.LANTERN_CASE===item[0]);
  assert(selected.length,'未知 LANTERN_CASE');
  for(const item of selected){
    try{await check(...item)}catch(e){console.error(item[0],e);process.exitCode=1}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
