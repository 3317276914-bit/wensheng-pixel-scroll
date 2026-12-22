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
    const pg = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, offline: true, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const errors = [];
    const outDir = path.resolve(__dirname, '..', '验证记录');
    fs.mkdirSync(outDir, { recursive: true });
    const dir = path.join(outDir, '平面版');
    const targetHtml = path.resolve(__dirname, process.argv[2] || '../纹生·星汉长明.html');

    pg.on('pageerror', e => errors.push(e.message));
    await pg.goto(pathToFileURL(targetHtml).href);
    await pg.evaluate(() => { window.__WENSHENG__.openVolume(1); window.__WENSHENG__.skipIntro(); });
    console.log('Ready in ms', await pg.evaluate(() => performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd));

    for (const [width, height] of [[390, 844], [844, 390], [320, 570]]) {
      await pg.setViewportSize({ width, height });
      await pg.evaluate(() => window.__WENSHENG__.skipIntro());
      await pg.waitForFunction(() => !document.querySelector('#targets').inert);
      await pg.waitForTimeout(300);
      const result = await pg.evaluate(() => {
        const s = window.__WENSHENG__.state;
        return {
          canvas: !!s.ctx && !!s.ctx.getImageData,
          targets: s.pins.map(({ b }) => {
            const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            return [b.id, document.elementFromPoint(x, y)?.id];
          })
        };
      });
      const sizes = await pg.evaluate(() => {
        const s = window.__WENSHENG__.state;
        return [innerWidth, innerHeight, s.main.clientWidth, s.main.clientHeight, visualViewport.width, visualViewport.height, visualViewport.scale, document.documentElement.scrollWidth];
      });
      console.log('Viewport', sizes);
      assert(sizes[2] === width && sizes[3] === height && Math.abs(sizes[6] - 1) < 0.01);
      assert(result.canvas);
      assert(result.targets.every(([a, b]) => a === b), JSON.stringify(result.targets));
      for (const id of ['star0', 'star1', 'star2', 'star3', 'star4', 'horse', 'lake', 'tree', 'fire']) {
        await pg.locator('#' + id).tap({ timeout: 3000 });
      }
      await pg.waitForTimeout(300);
      assert(await pg.evaluate(() => { const s = window.__WENSHENG__.state; return s.lit.every(Boolean) && s.fire && Object.values(s.effects).every(v => v >= 0); }));
      await pg.screenshot({ path: dir + '触屏' + width + '.png' });

      const touch = await pg.context().newCDPSession(pg);
      const send = (type, x, y) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
      await send('touchStart', width * 0.54, height * 0.49);
      await send('touchMove', width * 0.16, height * 0.7);
      await pg.waitForFunction(() => { const s = window.__WENSHENG__.state; return s.yaw > 13 && s.tilt > 4; }, {}, { timeout: 2000 });
      await send('touchEnd');
      await pg.waitForFunction(() => { const s = window.__WENSHENG__.state; return Math.abs(s.yaw) < 0.05 && Math.abs(s.tilt) < 0.05; }, {}, { timeout: 2500 });
      await pg.locator('#again').tap();
      await pg.waitForTimeout(200);
      assert(await pg.evaluate(() => { const s = window.__WENSHENG__.state; return !s.lit.some(Boolean) && !s.fire; }));
      console.log('Touch passed', width, height);
    }
    assert.equal(errors.length, 0, errors.join(' '));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
