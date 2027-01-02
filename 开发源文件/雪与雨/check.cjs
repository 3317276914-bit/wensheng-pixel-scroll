'use strict';
// 合订页回归。只操作临时浏览器中的离线文件，不读写日常浏览器的锦谱。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const file = pathToFileURL(path.resolve(__dirname, '../../纹生·星汉长明.html')).href;
const executablePath = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium']
  .find(p => p && fs.existsSync(p));

async function check(browser, touch) {
  const page = await browser.newPage({
    offline: true, hasTouch: touch, reducedMotion: touch ? 'reduce' : 'no-preference',
    viewport: touch ? { width:844, height:390 } : { width:1280, height:720 }
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) });
  const shot = async tag => {
    if (process.env.SEASON_SHOTS) await page.screenshot({
      path:path.resolve(process.env.SEASON_SHOTS, (touch?'touch':'desk')+'-'+tag+'.png')
    });
  };
  const state = () => page.evaluate(() => {
    const s=window.__WENSHENG__.state;
    return s.rain || s.snow;
  });
  async function enter(n) {
    await page.goto(file+'#v'+n);
    await page.waitForFunction(n => window.__WENSHENG__?.state.volume===n, n);
    // 减少动态时逐像素比较卷前与卷后的天幕。正常播放允许云、雨和行舟移动。
    const {width,height}=page.viewportSize();
    const margin=()=>page.screenshot({clip:{
      x:Math.floor(width*.018),y:Math.floor(height*.19),
      width:Math.floor(width*.085),height:Math.floor(height*.31)
    }});
    let entrySky;
    {
      await page.waitForFunction(()=>{const s=window.__WENSHENG__.state;return (s.rain||s.snow).ready});
      await page.evaluate(()=>window.__WENSHENG__.seekIntro(1.2));
      await page.waitForSelector('#stream-plate:visible');
      entrySky=await margin();
      await shot(n+'-plate');
      if(touch){
        for(const sec of [3.1,3.76,4.31]){
          await page.evaluate(at=>window.__WENSHENG__.seekIntro(at),sec);
          assert.ok(entrySky.equals(await margin()),'展卷时卷后天幕发生变化 '+sec);
        }
      }
    }
    await page.evaluate(() => window.__WENSHENG__.skipIntro());
    await page.waitForSelector('main.season-active #season-view:visible');
    if(entrySky&&touch) assert.ok(entrySky.equals(await margin()),'开场与立景的卷后天幕不一致');
    const r=await page.locator('#season-view').boundingBox();
    // 独立的画面参考坐标，已计入卷五左右镜像与两卷的装裱留白。
    const xy=(x,y)=>[r.x+r.width*x/1280,r.y+r.height*y/720];
    const press=(x,y)=>touch?page.touchscreen.tap(...xy(x,y)):page.mouse.click(...xy(x,y));
    const sky=page.locator('canvas[data-season-sky]');
    assert.ok(await sky.isVisible());
    assert.ok(await sky.evaluate(el=>el.nextElementSibling.id==='season-view'&&getComputedStyle(el).pointerEvents==='none'));
    const sampleSky=()=>sky.evaluate(el=>{
      const g=el.getContext('2d'),p=g.getImageData(0,118,el.width,48).data;
      let rgb=[0,0,0];
      for(let i=0;i<p.length;i+=4)for(let j=0;j<3;j++)rgb[j]+=p[i+j]*4/p.length;
      return rgb
    });
    const delta=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])));
    const air=page.locator('canvas[data-season-air]');
    await page.waitForTimeout(230);
    const weatherSample=()=>air.evaluate(el=>{
      const p=el.getContext('2d').getImageData(260,180,260,120).data;
      let sum=0;for(let i=3;i<p.length;i+=4)sum+=p[i];
      return sum
    });
    const frost=await weatherSample();await page.waitForTimeout(475);
    if(!touch)assert.notEqual(await weatherSample(),frost,'雪雨应在未触发主交互时下落');
    if(touch)assert.equal(await weatherSample(),frost,'减少动态时近景应静止');
    const atRest=await sampleSky();
    assert.ok((await state()).layerCount >= (n===5?20:17));
    if (!touch) {
      await page.click('#hint');
      for (const dir of [-1,1]) {
        await page.mouse.move(...xy(618,624));await page.mouse.down();
        await page.mouse.move(...xy(618+dir*345,396),{steps:5});
        await page.waitForFunction(()=>{
          const s=window.__WENSHENG__.state,a=s.snow||s.rain;
          return Math.abs(a.tilt)>.051 && Math.abs(a.pitch)>.02
        });
        assert.equal(Math.sign((await state()).tilt),n===5?-dir:dir);
        assert.ok(delta(await sampleSky(),atRest)<14,'天幕应维持原有构图和色调');
        await shot(n+(dir<0?'-left':'-right'));
        await page.mouse.up();
        await page.waitForFunction(()=>{
          const s=window.__WENSHENG__.state,a=s.snow||s.rain;
          return Math.max(Math.abs(a.tilt),Math.abs(a.pitch))<.00005
        });
      }
      await page.click('#hint');
    }
    assert.equal((await state()).phase,0);
    await shot(n+'-open');
    if(n===5){
      await press(1063,462);
      assert((await state()).sites.includes('snowleaf'),'雪竹');
      await press(303,488);
      assert((await state()).sites.includes('pinecone'),'松鼠');
      if(!touch)await page.waitForTimeout(6200);
      await shot('squirrel');
      if(touch)await press(921,229);
    }
    if (n===5) {
      if(touch) await press(729,490);
      else {
        await page.mouse.move(...xy(729,490));await page.mouse.down();
        await page.mouse.move(...xy(870,172),{steps:8});await page.mouse.up()
      }
    } else {
      // 三色丝轴和风铎的位置从成品取样，独立于画面的点位表。
      await press(423,496);assert.equal((await state()).dye,1);
      await press(371,496);assert.equal((await state()).dye,0);
      await press(371,496);assert.equal((await state()).dye,-1);
      await press(475,496);assert.equal((await state()).dye,2);
      if(touch)await press(279,191);
      else{
        const angle=(await state()).angle;
        await page.mouse.move(...xy(279,191));await page.mouse.down();
        await page.mouse.move(...xy(375,211),{steps:7});
        assert.ok(Math.abs((await state()).angle-angle)>.4);
        await page.mouse.up()
      }
    }
    await page.waitForFunction(()=>{
      const s=window.__WENSHENG__.state;
      return (s.rain||s.snow).completed
    });
    assert.ok(delta(await sampleSky(),atRest)>2,'成锦后天光变化');
    if(n===5&&!touch)assert.equal((await state()).site5,2);
    await shot(n+'-done');
    if(n===5){
      await press(474,475);
      assert.ok((await state()).sites.includes('ram'),'点白羊');
      assert.equal((await state()).run,false);
      assert.equal((await state()).returning,false);
      await press(700,496);assert.ok((await state()).strokes);
      await press(381,418);assert.ok((await state()).birdOut);
      await press(576,262);await press(1009,210);await press(778,169);
      await page.waitForFunction(()=>window.__WENSHENG__.state.snow.perched);
      assert.equal((await state()).perches,3);
      await shot(n+'-return');await press(381,418);assert.equal((await state()).birdOut,false);
    }
    await page.click('#decode');await page.click('.lh-deep');
    await page.waitForFunction(()=>window.__WENSHENG__.state.studyFold===1);
    await page.click('#vis-close');
    await page.waitForFunction(()=>document.querySelector('main.season-active') && window.__WENSHENG__.state.studyFold===0);
    assert.ok((await state()).completed);
    if(!touch){
      const [download] = await Promise.all([page.waitForEvent('download'),page.click('#save')]);
      const png=fs.readFileSync(await download.path());
      assert.equal(png.readUInt32BE(16),1920);assert.equal(png.readUInt32BE(20),1080);
    }
    await page.click('#again');await page.evaluate(()=>window.__WENSHENG__.skipIntro());
    await page.waitForSelector('main.season-active');
    assert.equal((await state()).phase,0);
    assert.equal((await state()).dye,-1);
    if(n===6){
      for(const [x,y] of [[537,345],[586,322],[635,317],[680,324],[727,345]])await press(x,y);
      assert.deepEqual((await state()).notes,[0,1,2,3,4]);
      await press(279,191);assert.ok((await state()).sites.includes('bell'),'风铎回音');
    }
    if(n===5&&!touch){
      await press(729,490);
      await page.waitForFunction(()=>window.__WENSHENG__.state.snow.phase>=2);
      assert.equal((await state()).returning,false,'重映不会再触发金羊');
      assert.equal((await state()).site5,0,'点击冰梅应自动选中枝头');
      // 破晓过程中仍能按住空白处侧转，梅影和花纹应贴着冰面。
      await page.mouse.move(...xy(618,624));await page.mouse.down();
      await page.mouse.move(...xy(891,570),{steps:4});
      await page.waitForFunction(()=>{
        const a=window.__WENSHENG__.state.snow;
        return a.phase>=3&&Math.abs(a.tilt)>.042
      });
      await page.waitForTimeout(340);
      await shot('5-solstice');
      await page.mouse.up();
    }
    await page.click('#back-ws');
    await page.waitForFunction(()=>window.__WENSHENG__.state.workshopMode==='hall');
    assert.ok(await sky.isHidden());assert.ok(await air.isHidden());
    assert.equal(await page.evaluate(()=>window.__WENSHENG__.state.collectedCount),n-4);
    assert.deepEqual(errors,[]);
    console.log(touch?'触屏':'桌面','卷'+n,'通过');
  }
  try { await enter(5);await enter(6) } finally { await page.close() }
}
(async()=>{
  const browser=await chromium.launch({executablePath,headless:true,chromiumSandbox:true,args:['--enable-unsafe-swiftshader']});
  try { await check(browser,false);await check(browser,true) } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
