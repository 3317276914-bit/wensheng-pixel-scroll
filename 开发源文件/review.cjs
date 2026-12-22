const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert');

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p));
}

(async () => {
  const executablePath = findChrome();
  const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: ['--disable-webgl'] });
  try {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, acceptDownloads: true, offline: true });
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) errors.push(r.url()); });

    const outDir = path.resolve(__dirname, '..', '验证记录');
    fs.mkdirSync(outDir, { recursive: true });
    const dest = path.join(outDir, '平面版');
    const snap = async (name, opt = {}) => page.screenshot({ path: dest + name + '.png', ...opt });
    const targetHtml = path.resolve(__dirname, process.argv[2] || '../纹生·星汉长明.html');

    await page.goto(pathToFileURL(targetHtml).href);
    await page.waitForFunction(() => window.__WENSHENG__.state.workshopMode === 'hall');
    await snap('织坊');
    await page.locator('#ws-shelf-btn').click();
    await page.locator('.ws-book[data-vol="1"]').click();
    await page.waitForTimeout(1600);
    await snap('2D织锦');
    await page.waitForFunction(() => !document.querySelector('#targets').inert);
    assert(await page.evaluate(() => {
      const s = window.__WENSHENG__.state;
      return typeof THREE === 'undefined' && s.opening === 1 && s.ctx instanceof CanvasRenderingContext2D && !(window.screen instanceof CanvasRenderingContext2D);
    }));
    assert.equal(await page.locator('#fire').getAttribute('aria-pressed'), 'false');
    await snap('正面');

    await page.locator('#sound').click(); assert(await page.evaluate(() => !window.__WENSHENG__.state.enabled));
    await page.locator('#sound').click(); assert(await page.evaluate(() => window.__WENSHENG__.state.enabled));
    await page.locator('#full').click(); await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 3000 });
    await page.locator('#full').click(); await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 3000 });

    for (const id of ['#star0', '#star1', '#star2', '#star3', '#star4', '#fire']) await page.locator(id).click({ timeout: 3000 });
    await page.mouse.move(720, 401); await page.waitForTimeout(1600);
    await snap('烽燧', { clip: { x: 845, y: 181, width: 295, height: 240 } });
    await snap('旅马', { clip: { x: 160, y: 172, width: 500, height: 390 } });

    const download = page.waitForEvent('download', { timeout: 5000 });
    await page.locator('#save').click();
    await (await download).saveAs(dest + '导出.png');
    await page.waitForTimeout(2400);

    for (const [x, y] of [[1, 1], [-1, -1], [-1, 1], [1, -1]]) {
      await page.mouse.move(720, 430);
      await page.mouse.down();
      await page.mouse.move(720 - x * 370, 430 + y * 180);
      await page.waitForTimeout(820);
      const bounds = await page.evaluate(() => {
        const s = window.__WENSHENG__.state;
        return { yaw: s.yaw, tilt: s.tilt, bb: [-1, 1].flatMap(side => [-1, 1].map(p => s.atEdge(p < 0 ? 257 : 429, side))) };
      });
      console.log(bounds);
      assert(Math.abs(bounds.yaw - x * 15) < 0.1 && Math.abs(bounds.tilt - y * 5) < 0.1);
      assert(bounds.bb.every(([bx, by]) => bx > 0 && bx < 960 && by > 0 && by < 540));
      await snap('转角' + x + '_' + y);
      await page.mouse.up();
      await page.waitForFunction(() => { const s = window.__WENSHENG__.state; return Math.abs(s.yaw) < 0.05 && Math.abs(s.tilt) < 0.05; });
    }
    await page.waitForTimeout(1600);
    assert(await page.evaluate(() => { const s = window.__WENSHENG__.state; return s.yaw === 0 && s.tilt === 0 && s.lit.every(Boolean) && s.fire; }));
    await page.locator('#again').click(); await page.waitForTimeout(1850);
    assert(await page.evaluate(() => { const s = window.__WENSHENG__.state; return !s.lit.some(Boolean) && !s.fire; }));
    await page.waitForFunction(() => !document.querySelector('#targets').inert);
    await page.locator('#star2').focus(); await page.keyboard.press('Enter');
    assert(await page.evaluate(() => window.__WENSHENG__.state.lit[2]));
    await page.locator('#again').click();
    await page.locator('#hint').click();
    for (const id of ['#horse', '#lake', '#tree', '#fire']) await page.locator(id).click({ timeout: 3500 });
    assert(await page.evaluate(() => Object.values(window.__WENSHENG__.state.effects).every(v => v > 0)));
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400);
    await snap('竖屏');
    assert.equal(errors.length, 0, errors.join('\n'));
    console.log('PASS');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
