'use strict';
// 《浣花春晓》单文件离线验收，可给一个本地 HTML 路径。仅使用临时浏览器上下文。
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const file=pathToFileURL(path.resolve(__dirname,process.argv[2]||'../纹生·星汉长明.html')).href;
const out=path.resolve(__dirname,process.env.STREAM_SHOTS||'../验证记录/卷三浣花春晓/验收');
fs.mkdirSync(out,{recursive:true});
const executablePath=[process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&fs.existsSync(p));
// 原图上的独立参考点。改图后必须复核，不从被测程序读取期望坐标。
const references=[
  ['bloom',2.25,[[381,207],[151,188]]],
  ['heart',2.80,[[149,166],[383,184]]],
  ['foam',2.65,[[292,201],[488,207]]],
  ['wave',2.30,[[242,126],[306,282]]],
  ['repeat',1.78,[[151,188],[381,207],[256,349]]]
];
// 错列以最下方一朵为缩放中心，上排两朵同时提供对照。
const centers=references.map(([id,,rings])=>id==='repeat'?rings[2]:rings[0]);
const photoHash='02e636a8089e896975824dac7db06a3e767cb4e340a9e5136a5326125e65feb6';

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
  const state=()=>page.evaluate(()=>window.__WENSHENG__.state.stream);
  const ready=()=>page.waitForFunction(()=>{
    const s=window.__WENSHENG__.state;
    return s.volume===3 && !s.inWorkshop && s.opening===1 && !document.querySelector('#targets').inert;
  });
  const skip=async()=>{await page.evaluate(()=>window.__WENSHENG__.skipIntro());await ready()};
  const fold=f=>page.waitForFunction(f=>window.__WENSHENG__.state.studyFold===f,f);
  const zoom=z=>page.waitForFunction(z=>{
    const s=window.__WENSHENG__.state;
    return s.studyFold===1 && s.artZoom===z && !document.querySelector('#stream-plate').hidden;
  },z);
  const stage=i=>page.waitForFunction(i=>window.__WENSHENG__.state.stream.activated.filter(Boolean).length===i,i);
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
      const delta=Math.hypot(sx-w*x/576,sy-h*y/450);
      assert(delta<1.6,selector+' '+i+' offset '+delta+'px');
    });
  }
  async function lightLayout(){
    await page.waitForFunction(()=>document.querySelectorAll('.stream-call').length===4);
    const valid=await page.evaluate(()=>{
      const rects=[...document.querySelectorAll('.stream-call')].map(e=>e.getBoundingClientRect());
      const hud=document.querySelector('#light-hud').getBoundingClientRect();
      return rects.every((r,i)=>r.left>=0&&r.right<=innerWidth&&r.bottom<hud.top&&
        rects.every((s,j)=>j===i||s.right<=r.left||r.right<=s.left||s.bottom<=r.top||r.bottom<=s.top))&&
        [...document.querySelectorAll('.stream-call canvas')].every(c=>c.getContext('2d').getImageData(36,36,1,1).data[3]===255);
    });
    assert(valid,'四个标签必须位于工具栏上方、互不遮挡且含有图版局部');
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
    assert.equal(dl.suggestedFilename(),'纹生·浣花春晓.png');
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
    // 只监听真实 Web Audio 调度，保留原生执行。末音的滑音从 429 Hz 起。
    await page.addInitScript(()=>{
      window.notes=[];
      const set=AudioParam.prototype.setValueAtTime;
      AudioParam.prototype.setValueAtTime=function(value,...rest){
        if([293.66,493.88,369.99,429].includes(value))window.notes.push(value);
        return set.call(this,value,...rest);
      };
    });
    await page.goto(file+'#v3');
    await page.waitForFunction(()=>document.querySelector('#stream-plate').naturalWidth>0);
    const plate=await page.evaluate(()=>{
      const img=document.querySelector('#stream-plate');
      return [img.naturalWidth,img.naturalHeight,img.src.split(',')[1]];
    });
    assert.deepEqual(plate.slice(0,2),[576,450]);
    assert.equal(createHash('sha256').update(Buffer.from(plate[2],'base64')).digest('hex'),photoHash);
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.renderMode),gl?'WebGL2 HD-2D':'Canvas 2D');
    await page.waitForFunction(()=>!document.querySelector('#stream-plate').hidden);
    await snap('开卷');
    await ready();
    assert.equal(await page.locator('#targets .target').count(),5);
    assert.equal(await page.locator('#targets .target:not([hidden])').count(),1,'主交互完成前仅显示花枝主交互点');
    assert.equal(await page.locator('#star0,#branch').count(),0);
    // 未点击花枝前，提前点击桥面不应触发水纹或轨迹
    await spot(452,270);
    assert.deepEqual((await state()).activated,[false,false,false]);
    assert.equal((await state()).heroCount,0);
    assert.deepEqual(await saved(),[]);
    await snap('春溪');
    if(gl){
      for(const side of [-1,1]){
        await page.mouse.move(720,518);await page.mouse.down();
        await page.mouse.move(720+side*425,518-side*202,{steps:5});
        await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)>14);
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
    if(gl){await page.focus('#bough');await page.keyboard.press('Enter')}
    else await press('#bough');
    if(!quiet){
      await stage(1);
      assert.deepEqual(await saved(),[]);
      assert.equal(await page.locator('#beads .lit').count(),1);
      await press('#decode');
      const paused=await state();
      await page.waitForTimeout(340);
      await lightLayout();
      assert(await page.evaluate(()=>document.querySelector('#targets').inert));
      assert.equal((await state()).age,paused.age);
      await press('#lh-close');
      await stage(2);
      assert.equal(await page.locator('#beads .lit').count(),2);
      assert.deepEqual(await saved(),[]);
    }
    await stage(3);
    assert((await state()).completed);
    assert.equal(await page.locator('#targets .target:not([hidden])').count(),5,'主交互完成后解锁全部 5 个交互点');
    assert.deepEqual(await saved(),[3]);
    assert.deepEqual(await page.evaluate(()=>window.notes),[293.66,493.88,369.99,429]);
    assert.equal(await page.locator('#beads .lit').count(),3);
    await page.waitForFunction(()=>window.__WENSHENG__.state.stream.heroCount===0);
    // 主交互完成后自由连点花枝与其余热点，应沿多条不同轨道飘流落花
    await press('#bough');await press('#bough');await press('#bridge');await press('#basket');
    const freeState=await state();
    assert(freeState.heroCount>=3,'自由点击应按用户点击次数生出多朵落花');
    assert(freeState.tracksUsed.length>=2,'自由落花应沿多条不同轨迹飘动');
    await page.waitForFunction(()=>window.__WENSHENG__.state.stream.heroCount===0);
    if(gl)await page.mouse.move(2,4);
    await snap('水纹织成');
    await exportImage();
    console.log('PASS',label,'三段进度、声音调度、动效和导出');
    if(!quiet){
      await page.waitForFunction(()=>window.__WENSHENG__.state.stream.rippleCount===0);
      await spot(366,303);await spot(355,326);
      assert((await state()).rippleCount>=2,'两处空水面应当独立响应');
    }
    await press('#decode');await fold(0);
    await page.waitForTimeout(410);await lightLayout();
    await snap('透纹对照');
    await press('.stream-call[data-index="2"]');await zoom(2.65);
    assert.equal(await page.getAttribute('.la-dot-btn.on','data-mi'),'2');
    await snap('花间卷浪');
    await press('#lh-deep');await fold(1);await deepLayout();await zoom(1);
    assert.equal(await page.locator('.v-tab').count(),4);
    await rings(2);
    await snap('析纹');
    await press('#vis-light');await zoom(2.65);
    assert.equal(await page.getAttribute('.la-dot-btn.on','data-mi'),'2');
    await press('#lh-zoom-back');await zoom(1);
    await geometry('.la-dot-btn',centers);
    await snap('锦面');
    if(!quiet){
      for(const [i,ref] of references.entries()){
        await press('.la-dot-btn[data-mi="'+i+'"]');await zoom(ref[1]);
        assert.equal(await page.locator('.la-dot-btn[tabindex="0"]').count(),1);
        const dist=await page.evaluate(([x,y])=>{
          const r=document.querySelector('#stream-plate').getBoundingClientRect();
          return Math.hypot(r.left+x/576*r.width-innerWidth/2,r.top+y/450*r.height-innerHeight/2);
        },centers[i]);
        assert(dist<3.0,ref[0]+'放大偏移 '+dist+' px');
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
    assert.equal(await page.getAttribute('.g-credits a','href'),'https://www.cdmuseum.com/xinwen/202011/1995.html');
    await snap('观锦');
    await press('#g-look');await rings(3);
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
      const same=await page.evaluate(([x,y])=>{
        const src=document.createElement('canvas');src.width=576;src.height=450;
        const g=src.getContext('2d');g.drawImage(document.querySelector('#stream-plate'),0,0);
        const orig=g.getImageData(x-2,y-2,5,5).data;
        const patch=document.querySelector('#g-swatch canvas').getContext('2d').getImageData(20,252,1,1).data;
        return [0,1,2].every(ch=>patch[ch]===Math.round([...orig].filter((v,n)=>n%4===ch).reduce((a,b)=>a+b,0)/25));
      },[[367,182],[148,170],[232,141],[294,193]][i]);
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
    await press('[data-tab=yi]');await press('[data-ans=bridge]');await fold(1);
    assert.match(await page.innerText('#vis-quiz-ans'),/木桥画在溪上/);
    await press('[data-ans=foam]');
    assert.match(await page.innerText('#vis-quiz-ans'),/答对了/);
    await page.waitForFunction(()=>document.querySelector('.g-ring')?.getAttribute('rx')>0);
    await geometry('.g-ring',references[2][2]);
    await snap('寻意');
    await press('#vis-return');await ready();
    if(touch){
      await press('#decode');await page.waitForTimeout(380);await lightLayout();await snap('横屏透纹');
      await press('.stream-call[data-index="3"]');await zoom(2.3);await snap('横屏曲水');
      await press('#lh-close');await ready();
    }
    console.log('PASS',label,'原图、透纹、五处定位、实读配色和问答');
    await press('#back-ws');
    await page.waitForFunction(()=>window.__WENSHENG__.state.workshopMode==='hall');
    await press('#ws-jinpu-btn');
    assert.equal(await page.locator('.jp-item.done').count(),1);
    assert.match(await page.innerText('#jp-enter-v3'),/重游/);
    await press('#jp-enter-v3');await skip();
    assert((await state()).completed);
    await press('#again');await skip();
    assert.deepEqual((await state()).activated,[false,false,false]);
    assert.equal(await page.locator('#targets .target:not([hidden])').count(),1,'重映后应重新锁定次级交互点');
    assert.deepEqual(await saved(),[3]);
    await spot(718,76);
    assert((await state()).heroCount>0,'冠部应可点落花');
    await stage(3);
    assert((await state()).completed);
    assert.equal(await page.locator('#targets .target:not([hidden])').count(),5);
    await press('#basket');await press('#foam');await press('#bridge');await press('#pool');
    assert((await state()).heroCount>0);
    await page.reload();await skip();
    assert.deepEqual(await saved(),[3]);
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.collectedCount),1);
    if(!touch){
      // 新的临时本地存储场景，只有前两卷已完成。
      await page.evaluate(()=>localStorage.setItem('wensheng_jinpu_v1','[1,2]'));
      await page.reload();await skip();
      await press('#decode');await press('.lh-tab[data-m="artifact"]');await zoom(1);
      assert.deepEqual(await saved(),[1,2]);
      await press('#lh-deep');await press('[data-tab=yi]');
      await press('[data-tab=guan]');await press('[data-tab=yi]');
      assert.deepEqual(await saved(),[1,2,3]);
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
  const selected=cases.filter(item=>!process.env.STREAM_CASE||process.env.STREAM_CASE===item[0]);
  assert(selected.length,'未知 STREAM_CASE');
  for(const item of selected){
    try{await check(...item)}catch(e){console.error(item[0],e);process.exitCode=1}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
