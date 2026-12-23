'use strict';
// Offline acceptance test for the packaged volume. Optional argument points to a different local build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(path.resolve(__dirname,process.argv[2]||'../纹生·星汉长明.html')).href;
const executablePath=[process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&fs.existsSync(p));
const out=path.resolve(__dirname,process.env.GARDEN_SHOTS||'../验证记录/卷二花树双禽/验收');
fs.mkdirSync(out,{recursive:true});

async function check({gl,touch,quiet=false}){
  const browser=await chromium.launch({executablePath,headless:true,
    args:gl?['--enable-unsafe-swiftshader']:['--disable-webgl']});
  const label=(gl?'WebGL2':'Canvas')+(touch?'触屏':'桌面')+(quiet?'减弱动态':'');
  const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,
    reducedMotion:quiet?'reduce':'no-preference',
    viewport:touch?{width:390,height:844}:{width:1440,height:810}});
  const errors=[];
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url())});
  const snapshot=name=>page.screenshot({path:path.join(out,label+'-'+name+'.png')});
  const press=selector=>touch?page.tap(selector):page.click(selector);
  const state=()=>page.evaluate(()=>{
    const {volume,renderMode,lit,fire,garden,collectedCount,enabled}=window.__WENSHENG__.state;
    return {volume,renderMode,lit,fire,garden,collectedCount,enabled};
  });
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wensheng_jinpu_v1')||'[]'));
  const phase=value=>page.waitForFunction(s=>window.__WENSHENG__.state.garden?.phase===s,value);
  const waitFold=value=>page.waitForFunction(f=>{
    const s=window.__WENSHENG__.state;
    return s.infoVisActive&&s.studyFold===f;
  },value);
  const ready=()=>page.waitForFunction(()=>!document.querySelector('#targets').inert&&window.__WENSHENG__.state.opening===1);
  const open=async(id,playIntro=false)=>{
    await page.waitForFunction(expected=>{
      const s=window.__WENSHENG__.state;
      return !s.inWorkshop&&s.volume===expected;
    },id);
    if(!playIntro)await page.evaluate(()=>window.__WENSHENG__.skipIntro());
    await ready();
    assert.equal(await page.locator('#targets .target').count(),id===2?6:9);
    assert.equal(await page.locator(id===2?'#star0':'#branch').count(),0);
  };
  const back=async()=>{
    await press('#back-ws');
    await page.waitForFunction(()=>window.__WENSHENG__.state.workshopMode==='hall');
  };
  async function inert(){
    const before=await state();
    assert(await page.evaluate(()=>{
      const group=document.querySelector('#targets');
      for(const button of group.children){button.focus();button.click()}
      return group.inert&&!group.contains(document.activeElement);
    }));
    assert.deepEqual(await state(),before);
  }
  async function layout(){
    assert(await page.evaluate(()=>{
      const drawer=document.getElementById('vis-drawer'),scene=document.querySelector('#scene');
      const a=drawer.getBoundingClientRect(),b=scene.getBoundingClientRect();
      return drawer.scrollWidth<=drawer.clientWidth+1 && a.left>=-1 && a.bottom<=innerHeight+1
        && a.right<=innerWidth+1 && (a.left>=b.right-1||a.top>=b.bottom-1);
    }),'The image and study desk should not overlap');
  }
  try {
    // Count actual scheduled chirps by pitch, without substituting the app's audio handlers.
    await page.addInitScript(()=>{
      window.chirps=[];
      const schedule=AudioParam.prototype.setValueAtTime;
      AudioParam.prototype.setValueAtTime=function(value,...args){
        if([1410,1730].includes(value))window.chirps.push(value);
        return schedule.call(this,value,...args);
      };
    });
    if(touch)await page.addInitScript(()=>{
      if(!localStorage.getItem('wensheng_jinpu_v1'))localStorage.setItem('wensheng_jinpu_v1','[1]');
    });
    await page.goto(file+(touch?'#v2':'#v1'));
    if(!touch){
      await open(1);await press('#star0');await press('#fire');await back();
      await press('#ws-shelf-btn');
      assert.equal(await page.locator('.ws-book.ready').count(),6);
      await press('.ws-book[data-vol="2"]');
    }
    await open(2,!touch);
    assert.equal((await state()).renderMode,gl?'WebGL2 HD-2D':'Canvas 2D');
    assert.equal((await state()).collectedCount,Number(touch));
    assert.equal((await state()).garden.phase,'waiting');
    assert.deepEqual(await page.evaluate(async()=>{
      const image=new Image();image.src=TANG_PHOTO;await image.decode();
      return [image.naturalWidth,image.naturalHeight];
    }),[740,506]);
    assert.equal(await page.locator('#beads .lit').count(),1);
    if(!touch){
      await page.mouse.move(4,6);
      await snapshot('空枝');
      // Check both parallax extremes while still holding the pointer.
      for(const side of [-1,1]){
        await page.mouse.move(720,565);await page.mouse.down();
        await page.mouse.move(720+side*440,565-side*205,{steps:4});
        await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)>14);
        await snapshot(side===1?'左转':'右转');
        await page.mouse.up();
        await page.waitForFunction(()=>Math.abs(window.__WENSHENG__.state.yaw)<.1);
      }
      await press('#branch');await phase('flying');await press('#again');
      await open(2);assert.equal((await state()).garden.phase,'waiting');
      await press('#branch');await phase('flying');
      await press('#decode');await press('#lh-deep');await waitFold(1);await inert();
      assert.deepEqual(await saved(),[]);
      await page.keyboard.press('Escape');await ready();
      await press('#again');await open(2);
    }
    await press('#sound');
    assert.equal((await state()).enabled,false);
    await press('#song');
    assert.equal((await state()).garden.phase,'waiting');
    await press('#sound');await press('#hint');
    assert.equal(await page.locator('#targets.show').count(),1);await press('#hint');
    await press('#hallLamp');
    assert.equal((await state()).garden.light,false);
    await press('#bloom');assert((await state()).garden.petals>0);
    await press('#fan');assert((await state()).garden.fanAt>=0);
    await press('#pond');assert((await state()).garden.ripples>0);
    await press('#hallLamp');
    await page.evaluate(()=>window.chirps.length=0);
    if(touch)await press('#branch');
    else {await page.focus('#branch');await page.keyboard.press('Enter')}
    if(!quiet){
      await phase('flying');
      await press('#branch');
      assert.equal((await state()).collectedCount,Number(touch));
      await page.waitForTimeout(940);
      await snapshot('循声');
    }
    await phase('paired');
    assert.deepEqual(await page.evaluate(()=>window.chirps),[1410,1730]);
    assert.equal(await page.locator('#branch').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#beads .lit').count(),2);
    assert.deepEqual(await saved(),touch?[1,2]:[2]);
    if(!quiet){
      await page.waitForFunction(()=>window.__WENSHENG__.state.garden.ripples>=2);
      await snapshot('落花');
    }
    if(!touch)await page.mouse.move(2,1);
    await page.waitForTimeout(1800);
    await snapshot('双鸟归枝');
    const download=page.waitForEvent('download');
    await press('#save');
    const result=await download;
    assert.equal(result.suggestedFilename(),'纹生·花树双禽.png');
    const png=fs.readFileSync(await result.path());
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1920,1080]);
    assert(png.length>55000);
    await result.saveAs(path.join(out,label+'-导出.png'));
    await press('#decode');await press('#lh-deep');await waitFold(1);await layout();await inert();
    assert.equal(await page.locator('#toast.on').count(),0);
    await snapshot('观锦');
    await press('#g-look');await press('#g-bright');
    for(const id of ['pair','ribbon','seat','roundel','cross']){
      await press('[data-motif="'+id+'"]');
      await page.waitForFunction(()=>document.querySelector('.g-ring')?.getAttribute('rx')>0);
      assert.equal(await page.locator('.g-ring').count(),id==='pair'?2:1);
      assert.equal(await page.locator('.v-motif[aria-pressed="true"]').getAttribute('data-motif'),id);
      assert(await page.evaluate(()=>Array.from(document.querySelectorAll('.g-ring')).every(e=>{
        const s=e.closest('svg').getBoundingClientRect(),b=e.getBoundingClientRect();
        return b.left>=s.left && b.right<=s.right && b.top>=s.top && b.bottom<=s.bottom;
      })));
      if(id==='pair'||id==='seat')await snapshot('析纹-'+id);
    }
    await press('#g-bright');
    assert.equal(await page.locator('.g-lens canvas.brighter').count(),0);
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await page.waitForTimeout(500);await layout();
      await snapshot('横屏图版');
    }
    await press('#vis-mode-btn');await waitFold(0);await inert();
    assert.equal(await page.locator('.g-call').count(),3);
    await snapshot('留景');
    await press('[data-tab=se]');
    for(const [i,name] of ['黄','绿','蓝'].entries()){
      await press('[data-dye="'+i+'"]');
      assert((await page.innerText('#g-dye-note')).includes(name));
    }
    await press('[data-tab=yi]');await press('[data-ans=branch]');await waitFold(1);
    assert.match(await page.innerText('#vis-quiz-ans'),/花枝是/);
    await press('[data-ans=seat]');
    assert.match(await page.innerText('#vis-quiz-ans'),/答对了/);
    assert.equal(await page.locator('.g-ring').count(),1);
    await press('#vis-return');await ready();
    await press('#hallLamp');await back();await press('#ws-jinpu-btn');
    assert.equal(await page.locator('.jp-item.done').count(),touch?2:1);
    assert.match(await page.innerText('#jp-enter-v2'),/重游/);
    if(!touch){
      await press('#jp-enter-v1');await open(1);
      assert.deepEqual((await state()).lit,[true,false,false,false,false]);
      assert((await state()).fire);
      assert.equal(await page.locator('#fire').getAttribute('aria-pressed'),'true');
      await press('#decode');await press('[data-tab=yi]');await press('#vis-close');
      await ready();await back();await press('#ws-jinpu-btn');
      assert.equal(await page.locator('.jp-item.done').count(),2);
    }
    await press('#jp-enter-v2');await open(2);
    assert.equal((await state()).garden.phase,'paired');
    assert.equal((await state()).garden.light,false);
    await press('#again');await open(2);
    assert.equal((await state()).garden.phase,'waiting');
    assert.equal((await state()).garden.light,true);
    assert.equal((await state()).garden.petals,0);
    await page.reload();
    assert.equal((await state()).collectedCount,2);
    assert.deepEqual((await saved()).sort(),[1,2]);
    // The study-only route awards volume two once, even without calling the bird.
    await page.evaluate(()=>{
      localStorage.setItem('wensheng_jinpu_v1','[1]');
      location.hash='v2';
    });
    await page.reload();await open(2);
    assert.equal((await state()).collectedCount,1);
    await press('#decode');await press('#lh-deep');await press('[data-tab=yi]');await press('[data-tab=guan]');await press('[data-tab=yi]');
    assert.equal((await state()).garden.phase,'waiting');
    assert.deepEqual(await saved(),[1,2]);
    assert.deepEqual(errors,[]);
    console.log('PASS',label,'entry, scene, audio, study, export, progress and replay');
  }finally{
    if(errors.length)console.error(errors);
    await browser.close();
  }
}
(async()=>{
  await check({gl:true,touch:false});
  await check({gl:false,touch:true});
  await check({gl:false,touch:true,quiet:true});
})().catch(err=>{console.error(err);process.exitCode=1});
