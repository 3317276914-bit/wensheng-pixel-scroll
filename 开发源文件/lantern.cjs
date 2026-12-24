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
  const skip=async()=>{await page.evaluate(()=>window.__WENSHENG__.skipIntro());await ready()};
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
    await snap('长街');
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
    assert.deepEqual(await saved(),[4]);
    assert.deepEqual(await page.evaluate(()=>window.notes),scale);
    assert.equal(await page.locator('#beads .lit').count(),3);
    await page.waitForFunction(()=>window.__WENSHENG__.state.lantern.heroCount===0);
    const lit=await state();
    assert.equal(lit.litWords,'五谷丰登');
    assert.equal(lit.wordOrder,'五谷丰登','字灯应当按阅读顺序依次亮起');
    assert(lit.lampCount>=10&&lit.litLamps===lit.lampCount,'满街宫灯应当都已点亮：'+lit.litLamps+' / '+lit.lampCount);
    if(gl)await page.mouse.move(2,4);
    await snap('千灯满城');
    await exportImage();
    console.log('PASS',label,'三段灯火、声音调度、动效和导出');
    if(!quiet){
      await page.waitForFunction(()=>window.__WENSHENG__.state.lantern.rippleCount===0);
      await spot(462,386);await spot(536,325);
      assert((await state()).rippleCount>=2,'两处水洼应当独立响应');
    }
    await press('#decode');await fold(0);
    await page.waitForTimeout(410);await lightLayout();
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
      await press('#decode');await page.waitForTimeout(380);await lightLayout();await snap('横屏透纹');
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
    assert.equal((await state()).mainLit,false);
    assert.deepEqual(await saved(),[4]);
    await spot(714,158);
    assert((await state()).heroCount>0,'街口宫灯的灯身应可点燃');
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
