const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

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
    const pg = await browser.newPage({ viewport: { width: 1368, height: 1242 }, offline: true, reducedMotion: 'reduce' });
    pg.on('pageerror', e => console.error(e));
    const outDir = path.resolve(__dirname, '..', '验证记录');
    fs.mkdirSync(outDir, { recursive: true });
    const dir = path.join(outDir, '平面版');
    const targetHtml = path.resolve(__dirname, process.argv[2] || '../纹生·星汉长明.html');

    await pg.goto(pathToFileURL(targetHtml).href);
    await pg.evaluate(() => { window.__WENSHENG__.openVolume(1); window.__WENSHENG__.skipIntro(); });
    await pg.screenshot({ path: dir + '原尺寸.png' });
    const detail = await pg.evaluate(() => {
      const s = window.__WENSHENG__.state;
      const d = sheet(1000, 475);
      d.fillStyle = '#1a1a38'; d.fillRect(0, 0, 1000, 475);
      d.drawImage(s.view, s.X - 225, s.Y + 298, 135, 102, 0, 0, 625, 475);
      d.drawImage(s.view, s.X + 133, s.Y + 157, 125, 155, 625, 0, 375, 465);
      return d.canvas.toDataURL();
    });
    fs.writeFileSync(dir + '细节.png', Buffer.from(detail.split(',')[1], 'base64'));
    const atlas = await pg.evaluate(() => {
      const s = window.__WENSHENG__.state;
      const emblem = card(), companions = card();
      emblem.drawImage(s.watchBank.canvas, 0, 0); s.signal(emblem);
      companions.drawImage(s.pathArt.canvas, 0, 0); s.boughs(companions); s.company(companions);
      const rows = [
        ['雪峰', s.ridges[0], 98, 282], ['远山', s.ridges[1], 154, 282], ['山谷', s.ridges[2], 184, 282], ['林岭', s.ridges[3], 212, 282],
        ['远岸', s.far, 226, 292], ['湖面与倒影', s.lake, 286, 410], ['烽燧与高坡', emblem, 162, 350],
        ['中景沙洲与远道', s.mid, 243, 390], ['近岸与胡杨林', s.near, 247, 410], ['前坡与草石', s.front, 335, 410], ['古道、胡杨与旅人', companions, 185, 410]
      ];
      const height = rows.reduce((h, [, , y1, y2]) => h + y2 - y1 + 30, 165);
      const d = sheet(1240, height), c = d.canvas;
      rect(d, 0, 0, 1240, height, ramp(d, 0, height, ['#171c37', '#10152c', '#1a1a33']));
      const title = (str, x, y, size, color) => { d.fillStyle = color; d.font = size + 'px "STKaiti","KaiTi",serif'; d.fillText(str, x, y); };
      title('星汉长明  ·  山水分层', 52, 62, 40, '#ffe2a8');
      title('纹生   /   卷一', 1008, 62, 24, '#e5b77d');
      title('从远到近排列，省略星空、卷轴和交互提示。', 53, 101, 20, '#c3bcd3');
      let y = 126;
      rows.forEach(([name, layer, y1, y2], j) => {
        const h = y2 - y1 + 30, cy = y + h * 0.5;
        rect(d, 52, y, 1136, 1, '#bc967846');
        title(String(j + 1).padStart(2, '0'), 57, cy + 7, 21, '#dda674');
        title(name, 101, cy + 8, 22, '#f4d6a4');
        d.save(); d.translate(277, y + 15 - y1);
        if (j !== 10) { d.beginPath(); s.border.forEach(([bx, by], i) => d[i ? 'lineTo' : 'moveTo'](bx, by)); d.closePath(); d.clip(); }
        d.drawImage(layer.canvas, 0, y1, 960, y2 - y1, 0, y1, 960, y2 - y1);
        d.restore(); y += h;
      });
      rect(d, 52, y, 1136, 1, '#bc967846');
      return c.toDataURL();
    });
    fs.writeFileSync(dir + '分层.png', Buffer.from(atlas.split(',')[1], 'base64'));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
