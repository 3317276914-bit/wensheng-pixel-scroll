'use strict';
// 离线验证卷五、卷六的触控路径。传入本地单文件时直接跳转，否则从两张直达页进入。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const executablePath = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome','/usr/bin/chromium']
  .find(p => p && existsSync(p));
async function check(browser, v, viewport) {
  const snow = v === 5;
  const name = snow ? 'snow' : 'rain';
  const href = process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href + '#v' + v :
    pathToFileURL(resolve(__dirname, '..', snow ? '卷五·踏雪寻梅.html' : '卷六·锦城听雨.html')).href;
  const p = await browser.newPage({offline:true, hasTouch:true, isMobile:true, viewport});
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  p.on('request',r => {if (!/^(file|blob|data):/.test(r.url())) errors.push(r.url())});
  p.setDefaultTimeout(22000);
  await p.goto(href);
  await p.waitForFunction(v => window.__WENSHENG__?.state?.volume === v,v);
  await p.evaluate(() => window.__WENSHENG__.skipIntro());
  await p.waitForFunction(() => window.__WENSHENG__.state.opening === 1 && !document.querySelector('#targets').inert);
  // 跳过片头后，首帧渲染才会把热点放到画卷上的实际位置。
  const target = p.locator(snow ? '#plum' : '#basin');
  await target.waitFor({state:'visible'});
  const r = await target.boundingBox();
  assert(r.width>0 && r.height>0);
  const x = r.x + r.width/2, y = r.y + r.height/2;
  const cdp = await p.context().newCDPSession(p);
  const touch = (type,dx = 0) => cdp.send('Input.dispatchTouchEvent',{type,
    touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{x:x+dx, y}]});
  const state = () => p.evaluate(name => window.__WENSHENG__.state[name],name);
  await touch('touchStart');
  if (snow) await touch('touchMove',-13);
  await touch('touchCancel');
  await p.waitForTimeout(120);
  assert.equal((await state())[snow?'riderActive':'weaving'],false);
  if (!snow) {
    await p.touchscreen.tap(x,y);
    await p.waitForFunction(()=>window.__WENSHENG__.state.rain.rippleCount>0,null,{timeout:2400});
    const s = await state();
    assert(!s.weaving && s.rippleCount>0, '短点只泛起水纹');
  }
  await touch('touchStart');
  if (snow) {
    for (let n=1;n<=5;n++) await touch('touchMove',-21*n);
  } else {
    await p.waitForFunction(()=>window.__WENSHENG__.state.rain.drops>=1);
    assert(!(await state()).weaving,'接到第一滴雨时仍在等候');
    await p.waitForFunction(()=>window.__WENSHENG__.state.rain.weaving);
  }
  await touch('touchEnd');
  await p.waitForFunction(name=>window.__WENSHENG__.state[name].completed,name);
  const s = await state();
  assert.deepEqual(s.activated,[true,true,true]);
  if (snow) {
    assert(s.printCount>9 && s.snowCap<.3);
    await p.waitForFunction(()=>window.__WENSHENG__.state.snow.fireworkAge>2.2);
    const settled = await state();
    await touch('touchStart');
    for(let i=1;i<=5;i++) await touch('touchMove',-21*i);
    await touch('touchEnd');
    const again=await state();
    assert(again.fireworkAge<settled.fireworkAge,'横拂梅枝应重演花火');
    assert(again.completed && !again.walking && again.riderU===settled.riderU);
    assert.equal(again.printCount,settled.printCount,'重演时白羊不再迈步');
    assert.equal(again.trailPower,0,'重演花火时不出现拖尾');
  }
  else {
    assert(s.rainU>=.92);
    const pearl=async i=>{
      const b=await p.locator('#pearl'+i).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2};
    };
    const first=await pearl(0),last=await pearl(4),middle=await pearl(2);
    const stroke=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
    await stroke('touchStart',first);
    await stroke('touchMove',last);
    await p.waitForTimeout(110);
    await stroke('touchMove',middle);
    await stroke('touchEnd');
    assert.deepEqual((await state()).phrase,[0,1,2,3,4,3,2],'快速拨雨与折返不能漏音');
    await p.touchscreen.tap(x,y);
    assert((await state()).echo,'点莲花重听刚才的雨曲');
    const k=(last.x-first.x)/336;
    await stroke('touchStart',{x:x-120*k,y:y+26*k});
    await stroke('touchMove',{x:x+124*k,y:y+37*k});
    assert((await state()).luring,'划过水面可以引鱼');
    assert(Math.abs(await p.evaluate(()=>window.__WENSHENG__.state.yaw))<.1,'引鱼时不旋转画卷');
    await stroke('touchCancel');
    await p.waitForFunction(()=>!window.__WENSHENG__.state.rain.luring);
    await p.locator('#again').click();
    assert.deepEqual((await state()).phrase,[]);
    assert(!(await state()).echo);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',v,viewport.width, snow?'横拂红梅':'按住荷缸', '中断、完成、离线');
  await p.close();
}
(async()=>{
  const browser = await chromium.launch({headless:true,chromiumSandbox:true,executablePath,args:['--disable-webgl']});
  try {
    for (const v of [5,6]) for(const viewport of [{width:390,height:844},{width:844,height:390}]) await check(browser,v,viewport);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
