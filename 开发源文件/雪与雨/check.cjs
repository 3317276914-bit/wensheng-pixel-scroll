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
    await page.evaluate(() => window.__WENSHENG__.skipIntro());
    await page.waitForSelector('main.season-active #season-view:visible');
    const r=await page.locator('#season-view').boundingBox();
    // 独立的画面参考坐标，已计入卷五左右镜像与两卷的装裱留白。
    const xy=(x,y)=>[r.x+r.width*x/1280,r.y+r.height*y/720];
    const press=(x,y)=>touch?page.touchscreen.tap(...xy(x,y)):page.mouse.click(...xy(x,y));
    if (!touch) {
      await page.click('#hint');
      for (const dir of [-1,1]) {
        await page.mouse.move(...xy(618,300));await page.mouse.down();
        await page.mouse.move(...xy(618+dir*345,300+dir*194),{steps:5});
        await page.waitForFunction(()=>{
          const s=window.__WENSHENG__.state,a=s.snow||s.rain;
          return Math.abs(a.tilt)>.051 && Math.abs(a.pitch)>.02
        });
        assert.equal(Math.sign((await state()).tilt),n===5?-dir:dir);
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
      if(touch) await press(734,479);
      else {
        await page.mouse.move(...xy(734,479));await page.mouse.down();
        await page.mouse.move(...xy(891,138),{steps:8});await page.mouse.up()
      }
    } else {
      await press(980,311);
      assert.equal((await state()).dye,2);
      await press(669,229);
    }
    await page.waitForFunction(()=>{
      const s=window.__WENSHENG__.state;
      return (s.rain||s.snow).completed
    });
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
