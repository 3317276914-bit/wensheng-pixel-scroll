'use strict';
// Run after build.cjs. Test the exact old hotspot positions, not just CSS opacity.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const url = pathToFileURL(path.resolve(__dirname, process.argv[2] || '../纹生·星汉长明.html')).href;
const executablePath = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
const out = path.resolve(__dirname, '../验证记录/研习隔离');

async function run(browser, touch) {
  const page = await browser.newPage({ offline: true, viewport: touch ? {width: 844, height: 390} : {width: 1600, height: 900},
    hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const read = () => page.evaluate(() => {
    const { lit, fire, effects } = window.__WENSHENG__.state;
    return { lit, fire, effects };
  });
  const noHotspots = async () => {
    assert(await page.evaluate(() => {
      const group = document.querySelector('#targets');
      const all = Array.from(group.children);
      all.forEach(b => { b.focus(); b.click(); });
      return group.inert && !group.contains(document.activeElement) &&
        all.every(b => b.getClientRects().length === 0) && document.querySelector('#bubble').hidden;
    }));
  };
  const doTap = async (x, y) => {
    if (touch) await page.touchscreen.tap(x, y);
    else {
      await page.mouse.move(x, y);
      assert(!await page.isVisible('#bubble'));
      await page.mouse.click(x, y);
    }
  };
  try {
    await page.goto(url + '#v1');
    await page.evaluate(() => window.__WENSHENG__.skipIntro());
    await page.waitForFunction(() => document.querySelector('#horse').style.left);
    const points = await page.locator('.target').evaluateAll(nodes => nodes.map(b => {
      const r = b.getBoundingClientRect();
      return [b.id, r.x + r.width / 2, r.y + r.height / 2];
    }));
    assert.equal(points.length, 9);
    await page.click('#hint');
    if (!touch) {
      await page.hover('#horse');
      assert.equal(await page.innerText('#bubble'), '轻抚马儿');
    }
    const before = await read();
    await page.evaluate(() => document.querySelector('#decode').click());
    await noHotspots();
    await page.waitForFunction(() => window.__WENSHENG__.state.studyFold === 1);
    await page.waitForTimeout(200);
    for (const mode of ['观锦', '留景对照']) {
      if (mode === '留景对照') {
        await page.click('#vis-mode-btn');
        await page.waitForFunction(() => window.__WENSHENG__.state.studyFold === 0);
      }
      await noHotspots();
      const drawer = await page.locator('#vis-drawer').boundingBox();
      for (const [, x, y] of points) if (x < drawer.x || y < drawer.y) await doTap(x, y);
      if (!touch) {
        await page.mouse.down(); await page.mouse.move(110, 390); await page.mouse.up();
        assert(await page.evaluate(() => Math.abs(window.__WENSHENG__.state.yaw) < 0.05));
        await page.screenshot({path:path.join(out, mode + '.png')});
      }
      assert.deepEqual(await read(), before);
    }
    await page.click('[data-tab="xi"]');
    await page.click('[data-ans="2"]');
    await page.waitForFunction(() => window.__WENSHENG__.state.studyFold === 1);
    assert(await page.isVisible('#vis-quiz-ans'));
    assert.equal(await page.locator('.va-spot').count(), 2);
    await page.click('[data-tab="se"]');
    await page.click('.v-planet[data-idx="2"]');
    assert.deepEqual((await read()).lit, [false,false,true,false,false]);
    await noHotspots();
    if (touch) await page.tap('#vis-close');
    else await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#targets').inert);
    await page.click('#fire');
    assert((await read()).fire);
    await page.focus('#horse'); await page.keyboard.press('Enter');
    assert((await read()).effects.horse > 0);
    assert.deepEqual(errors, []);
    console.log('PASS', touch ? 'touch' : 'mouse & keyboard', 'study, compare, quiz, sound, return');
  } finally { await page.close(); }
}

(async () => {
  fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({executablePath, headless:true, args:process.env.TEST_GL ? [] : ['--disable-webgl']});
  try {
    await run(browser, false);
    await run(browser, true);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
