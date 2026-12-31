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
    // 直接比较屏幕侧边的山脊和云层，连开场被其他画布遮住的情况也能检出。
    const {width,height}=page.viewportSize();
    const margin=()=>page.screenshot({clip:{
      x:Math.floor(width*.018),y:Math.floor(height*.19),
      width:Math.floor(width*.085),height:Math.floor(height*.31)
    }});
    let entrySky;
    if(n===6){
      await page.waitForFunction(()=>window.__WENSHENG__.state.rain.ready);
      await page.evaluate(()=>window.__WENSHENG__.seekIntro(1.2));
      await page.waitForSelector('#stream-plate:visible');
      entrySky=await margin();
      await shot('6-plate');
      if(!touch){
        for(const sec of [3.1,3.76,4.31]){
          await page.evaluate(at=>window.__WENSHENG__.seekIntro(at),sec);
          assert.ok(entrySky.equals(await margin()),'展卷时雨城天幕发生变化 '+sec);
        }
      }
    }
    await page.evaluate(() => window.__WENSHENG__.skipIntro());
    await page.waitForSelector('main.season-active #season-view:visible');
    if(entrySky) assert.ok(entrySky.equals(await margin()),'开场与立景的雨城天幕不一致');
    const r=await page.locator('#season-view').boundingBox();
    // 独立的画面参考坐标，已计入卷五左右镜像与两卷的装裱留白。
    const xy=(x,y)=>[r.x+r.width*x/1280,r.y+r.height*y/720];
    const press=(x,y)=>touch?page.touchscreen.tap(...xy(x,y)):page.mouse.click(...xy(x,y));
    const sky=page.locator('canvas[data-season-sky]');
    assert.ok(await sky.isVisible());
    assert.ok(await sky.evaluate(el=>el.nextElementSibling.id==='season-view'&&getComputedStyle(el).pointerEvents==='none'));
    const sampleSky=()=>sky.evaluate(el=>el.getContext('2d').getImageData(0,125,el.width,1).data.join());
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
        assert.equal(await sampleSky(),atRest);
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
    if (n===5) {
      if(touch) await press(729,490);
      else {
        await page.mouse.move(...xy(729,490));await page.mouse.down();
        await page.mouse.move(...xy(870,172),{steps:8});await page.mouse.up()
      }
    } else {
      await press(923,362);
      assert.equal((await state()).dye,2);
      if(touch)await press(666,294);
      else{
        const angle=(await state()).angle;
        await page.mouse.move(...xy(666,294));await page.mouse.down();
        await page.mouse.move(...xy(767,309),{steps:7});
        assert.ok(Math.abs((await state()).angle-angle)>1);
        await page.mouse.up()
      }
    }
    await page.waitForFunction(()=>{
      const s=window.__WENSHENG__.state;
      return (s.rain||s.snow).completed
    });
    assert.notEqual(await sampleSky(),atRest);
    if(n===5&&!touch)assert.equal((await state()).site5,2);
    await shot(n+'-done');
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
    await page.click('#back-ws');
    await page.waitForFunction(()=>window.__WENSHENG__.state.workshopMode==='hall');
    assert.ok(await sky.isHidden());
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
