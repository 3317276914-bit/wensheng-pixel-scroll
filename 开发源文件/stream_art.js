'use strict';
// 卷三《浣花春晓》· 统一原画坐标系、织锦研习基准、流溪水轨与 29 层真像素精灵加载器。
// 学术图版窗 LUOHUA_WINDOW、5 个纹样坐标 STREAM_MOTIFS 与 4 个色签 STREAM_HUES 严守原图 576×450 基准。
const STREAM_VERSE = '一瓣牵水线，满溪落花锦。';
const LUOHUA_WINDOW = { x: 60, y: 16.5, w: 480, h: 375, sourceW: 576, sourceH: 450 };

// 1672×941 实绘原画 → 960×540 逻辑舞台的唯一共享映射（对齐卷一 star.js 工艺）
const STREAM_SX = 0.532;
const STREAM_SY = 0.492;
const STREAM_Y0 = 10;
const streamX = x => 480 + (x - 836) * STREAM_SX;
const streamY = y => STREAM_Y0 + y * STREAM_SY;
const STREAM_BACK = 213;         // streamY(412.6) 上沿金锦中线
const STREAM_FRONT = 438;        // streamY(870)   下沿绛红锦边中线
const STREAM_REAR_HALF = 323.5;  // (836 - 228) * STREAM_SX
const STREAM_FRONT_HALF = 405.4; // (836 - 74)  * STREAM_SX
const streamD = y => clamp(2 * (y - STREAM_BACK) / (STREAM_FRONT - STREAM_BACK) - 1, -1.35, 1.15);

const STREAM_BORDER = [
  [-60, -90], [1020, -90], [1020, 213], [840, 213],
  [930, 520], [30, 520], [120, 213], [-60, 213]
];

const STREAM_MOTIFS = [
  { id: 'bloom', tag: '五瓣花', name: '五瓣绛花', x: 381, y: 207, zoom: 2.25,
    crop: [253, 137, 255, 136], rings: [[381, 207, 44, 60], [151, 188, 45, 61]],
    desc: '沿着红花外缘数一圈，五瓣围住一枚深色花心。点落枝头的花，它会顺着水线去找下一朵。' },
  { id: 'heart', tag: '花蕊', name: '花瓣里的细蕊', x: 149, y: 166, zoom: 2.8,
    crop: [78, 134, 150, 80], rings: [[149, 166, 27, 23], [383, 184, 27, 24]],
    desc: '从花心向外看，浅色细线伸进花瓣，末端收成小点。溪面花朵亮起时，先亮的也是花心。' },
  { id: 'foam', tag: '卷浪', name: '花间卷浪', x: 292, y: 201, zoom: 2.65,
    crop: [170, 135, 244, 130], rings: [[292, 201, 34, 54], [488, 207, 36, 50]],
    desc: '两朵花之间，几道浅线向内打卷。画卷里，水流碰上青石，也在石旁卷起一小簇浪。' },
  { id: 'wave', tag: '曲水', name: '并行曲水纹', x: 242, y: 126, zoom: 2.30,
    crop: [124, 64, 236, 126], rings: [[242, 126, 68, 37], [306, 282, 70, 29]],
    desc: '一束细线贴着花缘转弯，弯过一朵，又托起下一朵。木桥下的水线也这样成束穿行。' },
  { id: 'repeat', tag: '错列', name: '隔行错开的花', x: 256, y: 349, zoom: 1.78,
    crop: [61, 134, 403, 215], rings: [[151, 188, 44, 61], [381, 207, 44, 60], [256, 349, 46, 58]],
    desc: '从中排两朵花的空隙向下看，下一排的花补在了中间。溪湾的落花也顺着两道水线错开。' }
].map(m => ({ ...m, u: m.x / 576, v: m.y / 450 }));

const STREAM_HUES = [
  { name: '绛红', hex: '#942e36', note: '锦上花瓣的深红，移到枝头和漂流的落花上。' },
  { name: '浅赭', hex: '#c39868', note: '花蕊与卷浪的浅色轮廓，在画里成了水上细碎的晨光。' },
  { name: '黛青', hex: '#295967', note: '画卷把曲线之间的暗色留给深水，让花和水线更清楚。' },
  { name: '石绿', hex: '#70965c', note: '溪岸的苔色来自画卷想象，衬出从锦上走来的红花。' }
];

// 透纹对照 4 枚景中标签（精准锚定新原画花树、分水青石、拱桥水线、回湾清潭，四角分散零遮挡）
const STREAM_LABELS = [
  { m: 0, x: 660, y: 102, d: streamD(250), dx: -118, dy: 12,  title: '枝头红花', sub: '五瓣围心' },
  { m: 2, x: 479, y: 248, d: streamD(263), dx: -118, dy: -40, title: '石边浪花', sub: '花间卷浪' },
  { m: 3, x: 452, y: 328, d: streamD(332), dx: 118,  dy: -36, title: '桥下水线', sub: '并行曲水' },
  { m: 4, x: 325, y: 376, d: streamD(376), dx: -102, dy: -16, title: '回湾落花', sub: '隔行错列' }
];

// 贴合新原画《浣花春晓》溪谷真实河道的主水流线：瀑布深潭 → 绕分水青石 → 穿宋式拱桥 → 汇左下清潭
const STREAM_PATH = [
  [592, 262, 28], [534, 268, 36], [486, 268, 42], [448, 288, 44],
  [450, 326, 48], [412, 356, 54], [344, 376, 62], [268, 392, 60], [186, 408, 52]
];
// 四条错落有致的落花水轨（主道、北岸绕石道、右岸浣锦湾道、S 形曲水道）
const STREAM_TRACKS = [
  STREAM_PATH,
  [[578, 248, 24], [520, 242, 30], [472, 236, 32], [430, 256, 36], [436, 314, 42], [386, 350, 48], [312, 366, 54], [238, 382, 50], [164, 398, 44]],
  [[614, 274, 26], [588, 300, 34], [548, 318, 38], [492, 324, 42], [456, 336, 46], [418, 370, 52], [358, 392, 56], [286, 406, 52], [216, 418, 44]],
  [[602, 266, 26], [544, 280, 34], [494, 262, 38], [458, 294, 42], [444, 332, 46], [396, 362, 52], [326, 382, 58], [250, 398, 54], [174, 412, 46]]
];

function _streamCR(a, b, c, d, u) {
  return b + .5 * u * ((c - a) + u * ((2 * a - 5 * b + 4 * c - d) + u * (-a + 3 * b - 3 * c + d)));
}
function streamTrackAt(trackIdx, u) {
  const pts = STREAM_TRACKS[trackIdx % STREAM_TRACKS.length] || STREAM_PATH;
  const t = clamp(u) * (pts.length - 1), i = min(pts.length - 2, floor(t)), f = t - i;
  const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(i + 2, pts.length - 1)];
  const at = k => _streamCR(a[k], b[k], c[k], d[k], f);
  return { x: at(0), y: at(1), w: at(2), u };
}
function streamAt(u) { return streamTrackAt(0, u); }
const STREAM_SAMPLES = Array.from({ length: 241 }, (_, i) => streamAt(i / 240));
const STREAM_NORTH_SAMPLES = Array.from({ length: 161 }, (_, i) => streamTrackAt(1, i / 160));
const STREAM_SOUTH_SAMPLES = Array.from({ length: 161 }, (_, i) => streamTrackAt(2, i / 160));

// 精工五瓣绛花（共用于织锦研习色卡、水纹错列花朵与漂流落花）
function streamFlower(c, x, y, r = 5, lit = 0, angle = 0, squash = .87) {
  x = round(x); y = round(y);
  if (lit > .02) pixelGlow(c, x, y, r * 3.0, r * 2.1, '#ffbb589c', 5, 1.45, lit);
  const petal = (n, dx, dy, col, scale) => {
    const a = angle - PI / 2 + n * tau / 5;
    oval(c, round(x + r * .58 * cos(a) + dx), round(y + r * .58 * sin(a) * squash + dy),
      max(1, round(r * scale)), max(1, round(r * scale * squash)), col);
  };
  for (let i = 0; i < 5; i++) petal(i, 0, 1, '#4d1527', .50);
  for (let i = 0; i < 5; i++) petal(i, 0, 0, i % 2 ? '#b52639' : '#d43845', .44);
  for (let i = 0; i < 5; i++) {
    const a = angle - PI / 2 + i * tau / 5;
    const px = round(x + r * .62 * cos(a)), py = round(y + r * .62 * sin(a) * squash);
    oval(c, px - round(cos(a) * .6), py - round(sin(a) * .6), max(1, round(r * .24)), max(1, round(r * .22 * squash)), i % 2 ? '#ec5351' : '#f56c5c');
    const rimX = round(x + r * .82 * cos(a)), rimY = round(y + r * .82 * sin(a) * squash);
    dot(c, rimX, rimY, lit > .35 ? '#ffda94' : '#ffa382', r > 6 ? 2 : 1);
    if (r >= 5) {
      const sx = round(x + r * .52 * cos(a)), sy = round(y + r * .52 * sin(a) * squash);
      line(c, x, y, sx, sy, lit > .3 ? '#ffe391' : '#efb168');
      dot(c, sx, sy, lit > .3 ? '#fff8c4' : '#ffd97d', 1);
    }
  }
  oval(c, x, y, r > 5 ? 2 : 1, r > 6 ? 2 : 1, '#6b1d26');
  dot(c, x, y, lit > .25 ? '#fffcd0' : '#ffd26b', r > 4 ? 2 : 1);
  if (r >= 6) {
    for (let i = 0; i < 5; i++) {
      const a = angle - PI / 2 + i * tau / 5 + .31;
      dot(c, round(x + r * .32 * cos(a)), round(y + r * .32 * sin(a) * squash), '#ffebb0');
    }
  }
}

// 精工花间卷浪（呼应《落花流水锦》中排两花之间的翻卷浪花，共用于研习识色与溪心分水石）
function streamFoam(c, x, y, s = 1, ink = '#f4f0cc') {
  const drawCurl = (a, b, sign, r, col, thick) => {
    const pts = [x + (a + sign * 4) * s, y + 7.5 * s, x + (a - sign * 2.2) * s, y + (b + 4.2) * s];
    for (let i = 0; i <= 15; i++) {
      const t = i / 15, theta = 2.35 + t * 6.4, rad = r * (1 - .82 * t) * s;
      pts.push(x + a * s + sign * rad * cos(theta), y + b * s + rad * sin(theta));
    }
    path(c, pts, col, thick);
  };
  for (const [a, b, sign, r] of [[-5.5, 1.2, -1, 4.6], [1.2, -4.2, 1, 5.6], [6.8, 3.2, 1, 3.5]]) {
    drawCurl(a, b + 1, sign, r, '#1b5c5b', max(1, round(2 * s)));
    drawCurl(a, b, sign, r, '#88d2ba', max(1, round(1.4 * s)));
    drawCurl(a, b - .6, sign, r * .92, ink, 1);
  }
  for (const [dx, dy] of [[-8, -1], [-2, -8], [6, -6], [10, 2], [0, 6]]) {
    dot(c, round(x + dx * s), round(y + dy * s), ink, s > 1.1 ? 2 : 1);
  }
}

// 2D 展卷与研习原锦图版画布（600×408，内窗 LUOHUA_WINDOW = 60, 16.5, 480×375，不侵入任何像素）
function streamScroll() {
  const mount = sheet(600, 408), silk = sheet(800, 460);
  for (const c of [mount, silk]) {
    const w = c.canvas.width, h = c.canvas.height, wm = c === mount ? 60 : 26, hm = c === mount ? 16 : 26;
    const grain = createRng(946);
    rect(c, 0, 0, w, h, '#133136');
    for (let y = 0; y < h; y += 2) rect(c, 0, y, w, 1, '#274f5166');
    for (let i = 0; i < 4200; i++) rect(c, grain.I(0, w), grain.I(0, h), 1, grain.I(1, 3), '#ffe0a518');
    // 上下绛红描金花卉织锦边
    for (const y0 of [0, h - hm]) {
      rect(c, 0, y0, w, hm, '#6f1d2a');
      rect(c, 0, y0 + 2, w, hm - 4, '#8c2633');
      for (const dy of [0, 2, hm - 3, hm - 1]) rect(c, 0, y0 + dy, w, 1, dy === 0 || dy === hm - 1 ? '#e5b360' : '#c78842');
      const cy = y0 + hm / 2;
      for (let x = 12; x < w; x += 28) {
        for (let j = -12; j <= 12; j++) {
          const sy = cy + sin(j * PI / 12) * (hm * .22);
          dot(c, x + j, sy, '#d49b4a');
          dot(c, x + j, cy * 2 - sy, '#a66e38');
        }
        diamond(c, x, cy, hm > 20 ? 5 : 3, '#5c1724');
        diamond(c, x, cy, hm > 20 ? 4 : 2, '#eab85c');
        diamond(c, x, cy, hm > 20 ? 2 : 1, '#b82a38');
        dot(c, x, cy, '#fff0b0');
        diamond(c, x + 14, cy, 2, '#f2c974');
      }
    }
    // 左右青碧金莲卷草侧边
    for (const x of [0, w - wm]) {
      rect(c, x, hm, wm, h - hm * 2, '#14373c');
      for (let y = hm; y < h - hm; y += 2) rect(c, x, y, wm, 1, '#21525466');
      for (const dx of [1, 3, wm - 4, wm - 2]) rect(c, x + dx, 0, 1, h, dx === 1 || dx === wm - 2 ? '#ecc06d' : '#a7733a');
      const mid = x + wm / 2;
      for (let y = hm + 18; y < h - hm - 10; y += 30) {
        for (let j = -13; j <= 13; j++) {
          const sx = mid + sin(j * PI / 13) * (wm * .22);
          dot(c, sx, y + j, '#3d7d74');
          dot(c, mid * 2 - sx, y + j, '#cf9d4d');
        }
        if (wm >= 40) {
          diamond(c, mid, y, 7, '#0f272b');
          diamond(c, mid, y, 6, '#e2b25c');
          diamond(c, mid, y, 4, '#245d5d');
          diamond(c, mid, y, 2, '#b82c3a');
          dot(c, mid, y, '#fff1b5');
        } else {
          diamond(c, mid, y, 4, '#e2b25c');
          dot(c, mid, y, '#b82c3a', 2);
        }
      }
    }
    if (c === mount) {
      for (const [bx, by, bw, bh, col] of [
        [LUOHUA_WINDOW.x - 3, LUOHUA_WINDOW.y - 2.5, LUOHUA_WINDOW.w + 6, LUOHUA_WINDOW.h + 5, '#4c141d'],
        [LUOHUA_WINDOW.x - 2, LUOHUA_WINDOW.y - 1.5, LUOHUA_WINDOW.w + 4, LUOHUA_WINDOW.h + 3, '#ecc170'],
        [LUOHUA_WINDOW.x - 1, LUOHUA_WINDOW.y - .5, LUOHUA_WINDOW.w + 2, LUOHUA_WINDOW.h + 1, '#9c6835']
      ]) {
        rect(c, bx, by, bw, 1, col); rect(c, bx, by + bh - 1, bw, 1, col);
        rect(c, bx, by, 1, bh, col); rect(c, bx + bw - 1, by, 1, bh, col);
      }
    }
  }
  const image = new Image(), out = { brocade2D: mount, silk, image, onImageReady: null };
  function paint() {
    mount.save();
    mount.imageSmoothingEnabled = true; mount.imageSmoothingQuality = 'high';
    mount.drawImage(image, LUOHUA_WINDOW.x, LUOHUA_WINDOW.y, LUOHUA_WINDOW.w, LUOHUA_WINDOW.h);
    mount.restore();
    out.onImageReady?.();
  }
  image.onload = paint;
  image.src = LUOHUA_PHOTO;
  if (image.complete && image.naturalWidth) paint();
  return out;
}

// ==================== 29 层真像素精灵异步解码 + 双时辰（薄雾微明 cool ↔ 晓日春明 day）烘焙 ====================
function createStreamSprites(onReady) {
  const pieces = {};
  const state = { pieces, ready: false, failed: false, loaded: null };

  // 参照卷一 star.js twilight()：保留亭窗/木灯的琥珀暖光与红花的深绛，只把天雾、山岚、溪水与竹岸调入微明青晓。
  function makePreDawn(id, spec, srcCtx) {
    if (spec.kind === 'border' || spec.kind === 'cloud' || spec.kind === 'crane' || spec.kind === 'silk') return null;
    const w = srcCtx.canvas.width, h = srcCtx.canvas.height;
    const im = srcCtx.getImageData(0, 0, w, h), d = im.data;
    const out = sheet(w, h);
    const isSky = spec.kind === 'sky';
    const isWater = id === 'water';
    const isLampBearer = id === 'pavilion' || id === 'bridgeLampL' || id === 'bankMidL';
    const isTree = spec.kind === 'tree';

    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const v = .28 * r + .58 * g + .14 * b;
      let nr, ng, nb;
      if (isSky) {
        // 开篇静景即有宋画天青微熹的清润朝岚，保留淡杏金地平微光；待三段完成后再绽放满天晓霞流锦！
        const warm = clamp((r - b - 16) / 115);
        nr = r * (.80 - .10 * warm) + b * .10 + 7;
        ng = g * (.88 - .04 * warm) + b * .08 + 7;
        nb = b * .98 + v * .13 + warm * 18 + 8;
      } else if (isWater) {
        nr = r * .78 + b * .10;
        ng = g * .92 + b * .07;
        nb = b * 1.03 + v * .06 + 5;
      } else if (isLampBearer) {
        // 亭内纸窗、悬灯与桥头木灯的暖金像素 100% 留暖发光，其余青瓦木构清润典雅！
        const lampGlow = clamp((r - 150) / 65) * clamp((g - 100) / 70) * clamp((168 - b) / 80);
        const cr = r * .82 + b * .06;
        const cg = g * .88 + b * .07;
        const cb = b * .97 + v * .09 + 4;
        nr = cr + (r - cr) * lampGlow;
        ng = cg + (g - cg) * lampGlow;
        nb = cb + (b - cb) * lampGlow;
      } else if (isTree) {
        // 绛花开篇即保鲜明宝石红，枝干与暗影微带晨露清凉
        const bloom = clamp((r - g - 16) / 76);
        nr = r * (.86 + .11 * bloom) + b * .04;
        ng = g * .86 + b * .06;
        nb = b * .95 + v * .08 + 3;
      } else {
        // 竹林、石桥、青石、瀑布与花岸：清润晨雾（约 14% 冷调），开篇静态便足够赏心悦目！
        nr = r * .84 + b * .06;
        ng = g * .91 + b * .06;
        nb = b * .98 + v * .07 + 4;
      }
      d[i] = clamp(round(nr), 0, 255);
      d[i + 1] = clamp(round(ng), 0, 255);
      d[i + 2] = clamp(round(nb), 0, 255);
    }
    out.putImageData(im, 0, 0);
    return out.canvas;
  }

  async function loadOne([id, spec]) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + spec.png;
    await img.decode();
    const tile = sheet(spec.w, spec.h);
    tile.drawImage(img, 0, 0);
    const cool = makePreDawn(id, spec, tile);
    // 为可立折景片预烘焙纸景阴影 shade 与折起顶部亮边 edge（对齐卷一 star.js！）
    let shade = null, edge = null;
    if (spec.fold && !spec.terrain && spec.kind !== 'sky') {
      const m = sheet(spec.w, spec.h);
      m.drawImage(img, 0, 0);
      m.globalCompositeOperation = 'source-in';
      m.fillStyle = '#0c1c28';
      m.fillRect(0, 0, spec.w, spec.h);
      shade = m.canvas;

      const e = sheet(spec.w, spec.h);
      e.drawImage(img, 0, 0);
      e.globalCompositeOperation = 'destination-out';
      e.drawImage(img, 0, 1);
      e.globalCompositeOperation = 'source-in';
      e.fillStyle = '#f8d284';
      e.fillRect(0, 0, spec.w, spec.h);
      edge = e.canvas;
    }
    pieces[id] = {
      spec,
      day: tile.canvas,
      cool,
      shade,
      edge,
      box: [streamX(spec.x), streamY(spec.y), spec.w * 2 * STREAM_SX, spec.h * 2 * STREAM_SY]
    };
  }

  if (typeof STREAM_PIECES !== 'undefined') {
    state.loaded = Promise.all(Object.entries(STREAM_PIECES).map(loadOne)).then(() => {
      state.ready = true;
      onReady?.();
    });
    state.loaded.catch(err => {
      state.failed = true;
      console.error('卷三景片解码失败', err);
    });
  } else {
    state.failed = true;
  }
  return state;
}
