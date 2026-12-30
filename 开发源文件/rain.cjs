'use strict';
// 《锦城听雨》单文件离线验收，可给一个本地 HTML 路径。仅使用临时浏览器上下文。
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const file=pathToFileURL(path.resolve(__dirname,process.argv[2]||'../纹生·星汉长明.html')).href;
const out=path.resolve(__dirname,process.env.RAIN_SHOTS||'../验证记录/卷六锦城听雨/验收');
fs.mkdirSync(out,{recursive:true});
const executablePath=[process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&fs.existsSync(p));
// 原图（576×385）上的独立参考点。改图后必须复核，不从被测程序读取期望坐标。
const references=[
  ['rain',2.55,[[192,238],[326,86]]],
  ['bloom',2.25,[[315,178],[134,174]]],
  ['spider',2.60,[[272,92],[96,92]]],
  ['stripe',1.70,[[90,252],[248,252],[430,252]]],
  ['branch',2.25,[[414,304],[228,326]]]
];
const centers=references.map(([,,rings])=>rings[0]);
const photoHash='6742ff27a5e7b057170d320506ff0f3f94691c36543024fc2193aaa80da86003';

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
  const state=()=>page.evaluate(()=>window.__WENSHENG__.state.rain);
  const ready=()=>page.waitForFunction(()=>{
    const s=window.__WENSHENG__.state;
    return s.volume===6 && !s.inWorkshop && s.opening===1 && !document.querySelector('#targets').inert;
  });
  const skip=async()=>{await page.evaluate(()=>window.__WENSHENG__.skipIntro());await ready()};
  const fold=f=>page.waitForFunction(f=>window.__WENSHENG__.state.studyFold===f,f);
  const zoom=z=>page.waitForFunction(z=>{
    const s=window.__WENSHENG__.state;
    return s.studyFold===1 && s.artZoom===z && !document.querySelector('#stream-plate').hidden;
  },z);
  const stage=i=>page.waitForFunction(i=>window.__WENSHENG__.state.rain.activated.filter(Boolean).length===i,i);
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
      const delta=Math.hypot(sx-w*x/576,sy-h*y/385);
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
    assert.equal(dl.suggestedFilename(),'纹生·锦城听雨.png');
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
    await page.addInitScript(()=>{
      window.notes=[];
      const set=AudioParam.prototype.setValueAtTime;
      AudioParam.prototype.setValueAtTime=function(value,...rest){
        if([293.66,493.88,369.99,429].includes(value))window.notes.push(value);
        return set.call(this,value,...rest);
      };
    });
    await page.goto(file+'#v6',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#stream-plate').naturalWidth>0);
    const plate=await page.evaluate(()=>{
      const img=document.querySelector('#stream-plate');
      return [img.naturalWidth,img.naturalHeight,img.src.split(',')[1]];
    });
    assert.deepEqual(plate.slice(0,2),[576,385]);
    assert.equal(createHash('sha256').update(Buffer.from(plate[2],'base64')).digest('hex'),photoHash);
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.renderMode),gl?'WebGL2 HD-2D':'Canvas 2D');
    await page.waitForFunction(()=>!document.querySelector('#stream-plate').hidden);
    await snap('开卷');
    await ready();
    assert.equal(await page.locator('#targets .target').count(),10);
    assert.equal(await page.locator('#targets [id^=pearl]').count(),5);
    assert.equal(await page.locator('#star0,#branch,#bough,#lamp,#plum').count(),0);
    assert.deepEqual(await saved(),[]);
    await snap('雨院初景');
    if(gl){
      for(const side of [-1,1]){
        await page.mouse.move(720,518);await page.mouse.down();
        await page.mouse.move(720+side*425,518-side*202,{steps:5});
        await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)>14);
        await snap(side<0?'右转':'左转');
        await page.mouse.up();await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)<.12);
      }
      assert.equal((await state()).weaving,false);
    }
    await press('#sound');
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.enabled),false);
    await press('#sound');
    await press('#hint');assert.equal(await page.locator('#targets.show').count(),1);
    await press('#hint');
    await page.evaluate(()=>window.notes.length=0);
    if(gl){await page.focus('#eaves');await page.keyboard.press('Enter')}
    else await press('#eaves');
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
    assert.deepEqual(await saved(),[6]);
    assert.deepEqual(await page.evaluate(()=>window.notes),[293.66,493.88,369.99,429]);
    assert.equal(await page.locator('#beads .lit').count(),3);
    await page.waitForFunction(()=>!window.__WENSHENG__.state.rain.weaving);
    if(gl)await page.mouse.move(2,4);
    await snap('彩经成帘');
    await exportImage();
    console.log('PASS',label,'三段进度、声音调度、动效和导出');
    if(!quiet){
      const before=(await state()).rippleCount;
      await spot(358,362);await spot(566,356);
      assert((await state()).rippleCount>=Math.min(10,before+2),'两处水洼空水面应当独立响应涟漪');
      assert.equal((await state()).flowerCount,2,'成锦后点两处水面应展开两朵菊纹');
    }
    await page.focus('#pearl1');await page.keyboard.press('Enter');
    await page.focus('#pearl3');await page.keyboard.press('Enter');
    assert.deepEqual((await state()).phrase,[1,3]);
    await page.focus('#basin');await page.keyboard.press('Enter');
    assert((await state()).echo);
    await press('#decode');await fold(0);
    await page.waitForTimeout(410);await lightLayout();
    await snap('透纹对照');
    await press('.stream-call[data-index="0"]');await zoom(2.55);
    assert.equal(await page.getAttribute('.la-dot-btn.on','data-mi'),'0');
    await snap('白经雨丝');
    await press('#lh-deep');await fold(1);await deepLayout();await zoom(1);
    assert.equal(await page.locator('.v-tab').count(),4);
    await rings(0);
    await snap('析纹');
    await press('#vis-light');await zoom(2.55);
    assert.equal(await page.getAttribute('.la-dot-btn.on','data-mi'),'0');
    await press('#lh-zoom-back');await zoom(1);
    await geometry('.la-dot-btn',centers);
    await snap('锦面');
    if(!quiet){
      for(const [i,ref] of references.entries()){
        await press('.la-dot-btn[data-mi="'+i+'"]');await zoom(ref[1]);
        assert.equal(await page.locator('.la-dot-btn[tabindex="0"]').count(),1);
        const dist=await page.evaluate(([x,y])=>{
          const r=document.querySelector('#stream-plate').getBoundingClientRect();
          return Math.hypot(r.left+x/576*r.width-innerWidth/2,r.top+y/385*r.height-innerHeight/2);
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
    await press('#g-look');await rings(0);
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
      const same=await page.evaluate(([x,y])=>{
        const src=document.createElement('canvas');src.width=576;src.height=385;
        const g=src.getContext('2d');g.drawImage(document.querySelector('#stream-plate'),0,0);
        const orig=g.getImageData(x-2,y-2,5,5).data;
        const patch=document.querySelector('#g-swatch canvas').getContext('2d').getImageData(20,252,1,1).data;
        return [0,1,2].every(ch=>patch[ch]===Math.round([...orig].filter((v,n)=>n%4===ch).reduce((a,b)=>a+b,0)/25));
      },[[62,168],[236,166],[170,148],[436,84]][i]);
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
    await press('[data-tab=yi]');await press('[data-ans=dye]');await fold(1);
    assert.match(await page.innerText('#vis-quiz-ans'),/不是染出来的/);
    await press('[data-ans=warp]');
    assert.match(await page.innerText('#vis-quiz-ans'),/答对了/);
    await page.waitForFunction(()=>document.querySelector('.g-ring')?.getAttribute('rx')>0);
    await geometry('.g-ring',references[0][2]);
    await snap('寻意');
    await press('#vis-return');await ready();
    if(touch){
      await press('#decode');await page.waitForTimeout(380);await lightLayout();await snap('横屏透纹');
      await press('.stream-call[data-index="3"]');await zoom(1.70);await snap('横屏彩条');
      await press('#lh-close');await ready();
    }
    console.log('PASS',label,'原图、透纹、五处定位、实读配色和问答');
    await press('#back-ws');
    await page.waitForFunction(()=>window.__WENSHENG__.state.workshopMode==='hall');
    await press('#ws-jinpu-btn');
    assert.equal(await page.locator('.jp-item.done').count(),1);
    assert.match(await page.innerText('#jp-enter-v6'),/重游/);
    await press('#jp-enter-v6');await skip();
    assert((await state()).completed);
    await press('#again');await skip();
    assert.deepEqual((await state()).activated,[false,false,false]);
    assert.deepEqual(await saved(),[6]);
    await spot(350,118);
    assert((await state()).weaving,'挑檐青瓦应可轻触落雨');
    await press('#again');await skip();
    await press('#bamboo');await press('#chrys');await press('#basin');
    assert((await state()).completed);
    await page.reload();await skip();
    assert.deepEqual(await saved(),[6]);
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.collectedCount),1);
    if(!touch){
      await page.evaluate(()=>localStorage.setItem('wensheng_jinpu_v1','[1,2,3,5]'));
      await page.reload();await skip();
      await press('#decode');await press('.lh-tab[data-m="artifact"]');await zoom(1);
      assert.deepEqual(await saved(),[1,2,3,5]);
      await press('#lh-deep');await press('[data-tab=yi]');
      await press('[data-tab=guan]');await press('[data-tab=yi]');
      assert.deepEqual(await saved(),[1,2,3,5,6]);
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
  const selected=cases.filter(item=>!process.env.RAIN_CASE||process.env.RAIN_CASE===item[0]);
  assert(selected.length,'未知 RAIN_CASE');
  for(const item of selected){
    try{await check(...item)}catch(e){console.error(item[0],e);process.exitCode=1}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
