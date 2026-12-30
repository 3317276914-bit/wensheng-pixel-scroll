'use strict';
// 《锦城听雨》· 从《晚清三绝之雨丝锦》图版到川西青瓦挑檐夜雨庭院。
// 图版原尺寸 576×385，放入 600×408 装裱内窗 504×336.875（等比 1.4961），所有纹样与取色坐标使用原图像素。
const RAIN_VERSE = '彩经如细雨，夜落锦官城。';
const RAIN_WINDOW = { x: 48, y: 35.5625, w: 504, h: 336.875, sourceW: 576, sourceH: 385 };
const RAIN_BACK = 144, RAIN_FRONT = 448;
const RAIN_BORDER = [[-30, -60], [990, -60], [990, 74], [798, 74], [780, 144], [878, 429], [82, 429], [180, 144], [162, 74], [-30, 74]];

const RAIN_MOTIFS = [
  {
    id: 'rain', tag: '白经雨丝', name: '白经与彩经雨丝过渡', x: 192, y: 238, zoom: 2.55, thumb: 112,
    crop: [110, 172, 168, 90], rings: [[192, 238, 20, 66], [326, 86, 20, 60]],
    desc: '彩条边缘并不一刀切齐，而是按比例渐次增减白经与彩经根数，在竖向织出如细雨垂丝般的柔和晕裥。'
  },
  {
    id: 'bloom', tag: '重瓣大菊', name: '八枚缎地纬浮大菊', x: 315, y: 178, zoom: 2.25, thumb: 136,
    crop: [208, 114, 214, 114], rings: [[315, 178, 56, 48], [134, 174, 52, 46]],
    desc: '素白纬线以浮长组织跨过墨翠与素白彩条，织出层层卷瓣的盛开大菊，底色变幻而花形清朗不断。'
  },
  {
    id: 'spider', tag: '松针细菊', name: '细瓣放射针菊', x: 272, y: 92, zoom: 2.60, thumb: 108,
    crop: [188, 38, 176, 94], rings: [[272, 92, 38, 34], [96, 92, 36, 34]],
    desc: '大菊上方伴生一朵细瓣丝菊，针状长瓣向四周舒展，细密白纬在深翠缎地上格外清隽。'
  },
  {
    id: 'stripe', tag: '彩条晕裥', name: '玫红·墨翠·绛红彩条', x: 90, y: 252, zoom: 1.70, thumb: 184,
    crop: [16, 178, 326, 174], rings: [[90, 252, 48, 58], [248, 252, 46, 56], [430, 252, 46, 56]],
    desc: '全幅以纵向彩条分段排布，玫红、墨翠、绛红之间皆以素白经条与雨丝衔接，为晚清蜀锦三绝之代表。'
  },
  {
    id: 'branch', tag: '折枝花叶', name: '垂枝菊蕾与锯齿叶', x: 414, y: 304, zoom: 2.25, thumb: 138,
    crop: [306, 240, 214, 114], rings: [[414, 304, 52, 48], [228, 326, 54, 48]],
    desc: '斜展枝茎串联大菊、小蕾与锯齿菊叶，顺对角方向重复呼应，为画卷庭院雨菊的构图母题。'
  }
].map(m => ({ ...m, u: m.x / 576, v: m.y / 385 }));

const RAIN_HUES = [
  { name: '玫红', hex: '#c23654', note: '左侧玫红缎地经线，在雨院中化作廊下暖红纱灯与细雨里的绯红光带。' },
  { name: '墨翠', hex: '#1d6854', note: '中央深邃的墨翠缎地，转译为雨打青竹、石苔与清冷的翠色雨帘。' },
  { name: '雨白', hex: '#e2ecee', note: '过渡白经与纬浮白菊，在画卷里化成青瓦垂落的银白雨丝与湿润白菊。' },
  { name: '绛红', hex: '#6c2529', note: '右侧沉郁的绛红缎地，移作润湿的朱褐檐柱、木梁与青石水洼暗影。' }
];

const RAIN_LABELS = [
  { m: 0, x: 478, y: 126, d: 0.34, dx: -116, dy:  28, title: '檐下雨丝', sub: '白经渐染' },
  { m: 3, x: 528, y: 214, d: -0.04, dx:  96, dy: -26, title: '彩帘分带', sub: '红翠绛晕裥' },
  { m: 1, x: 660, y: 282, d: 0.12, dx:  78, dy:  28, title: '雨中白菊', sub: '缎地纬浮花' },
  { m: 2, x: 274, y: 244, d: -0.10, dx: -92, dy:  26, title: '翠竹细菊', sub: '细瓣映雨' }
];

// Sculpted pixel-art white weft-float chrysanthemum with natural tilt, buds, & layered celadon-to-ivory petals!
function rainChrysanthemum(c, x, y, r = 10, lit = 0, spider = false, tilt = 0.80, phase = 0) {
  x = round(x); y = round(y);
  if (lit > 0.04) pixelGlow(c, x, y, r * 2.2, r * 1.9, '#b8e8ee42', 4, 1.6, lit);
  if (spider) {
    oval(c, x, y + 1, r * 0.88, r * 0.68 * tilt, '#08202699');
    const n = max(11, round(r * 1.55));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau + phase + 0.18;
      const len = r * (0.74 + 0.26 * sin(i * 2.7 + phase));
      const ex = round(x + cos(a) * len), ey = round(y + sin(a) * len * tilt);
      const mx = round(x + cos(a + 0.16) * len * 0.56), my = round(y + sin(a + 0.16) * len * 0.48 * tilt);
      line(c, x, y + 1, ex, ey + 1, '#264b54', 1);
      line(c, x, y, mx, my, '#6f9aa2', 1);
      line(c, mx, my, ex, ey, i % 3 === 0 ? '#dceff2' : '#aacbd0', 1);
      dot(c, ex, ey, lit > 0.3 ? '#f4fcfd' : '#cee5e8', 1);
    }
    oval(c, x, y, max(2, r * 0.25), max(1.5, r * 0.2 * tilt), '#5d7c5b');
    dot(c, x - 1, y - 1, '#dde8b0', r > 8 ? 2 : 1);
    return;
  }
  oval(c, x, y + 2, r * 1.02, r * 0.78 * tilt, '#082026b0');
  const rings = [
    { count: max(9, round(r * 1.02)), rad: r * 0.96, pw: max(1.8, r * 0.21), col: '#446872', tip: '#769da6', off: phase },
    { count: max(7, round(r * 0.82)), rad: r * 0.68, pw: max(1.6, r * 0.20), col: '#7da4ac', tip: '#b8d4d8', off: phase + 0.34 },
    { count: max(5, round(r * 0.60)), rad: r * 0.40, pw: max(1.4, r * 0.18), col: '#bad7dc', tip: lit > 0.3 ? '#f5fcfd' : '#e0eff2', off: phase + 0.68 }
  ];
  for (const rg of rings) {
    for (let i = 0; i < rg.count; i++) {
      const a = (i / rg.count) * tau + rg.off;
      const px = round(x + cos(a) * rg.rad * 0.65);
      const py = round(y + sin(a) * rg.rad * 0.56 * tilt);
      const tx = round(x + cos(a) * rg.rad);
      const ty = round(y + sin(a) * rg.rad * 0.82 * tilt);
      oval(c, px, py + 1, rg.pw * 1.12, rg.pw * 0.88 * tilt, '#25424b');
      oval(c, px, py, rg.pw, rg.pw * 0.8 * tilt, rg.col);
      line(c, px, py, tx, ty, rg.tip, max(1, round(rg.pw * 0.62)));
      dot(c, tx, ty, sin(a) < 0.15 ? '#ebf6f8' : rg.tip, 1);
    }
  }
  oval(c, x, y, max(1.8, r * 0.24), max(1.4, r * 0.2 * tilt), '#567458');
  oval(c, x, y - 0.5, max(1.4, r * 0.17), max(1.1, r * 0.14 * tilt), '#c6d898');
  dot(c, x - 1, y - 1, '#f3f2c4', 1);
}

// Brocade scroll mounting & silk border (strictly clean of photo on silk for 1920x1080 export!)
function rainScroll() {
  const mount = sheet(600, 408), silk = sheet(800, 460);
  for (const c of [mount, silk]) {
    const w = c.canvas.width, h = c.canvas.height;
    const wm = c === mount ? 48 : 24, hm = c === mount ? 34 : 30;
    const grain = createRng(6609);
    rect(c, 0, 0, w, h, '#0e1d26');
    for (let x = 0; x < w; x += 2) rect(c, x, 0, 1, h, '#1d3b4648');
    for (let i = 0; i < 6400; i++) rect(c, grain.I(0, w), grain.I(0, h), 1, grain.I(2, 6), grain.rand() > 0.72 ? '#e0f0f218' : '#2a5a5c1c');
    for (const y of [1, 3, hm - 2, h - hm + 1, h - 4, h - 2]) rect(c, 0, y, w, 1, '#c8a86a');
    for (let x = 0; x < w; x += 24) {
      for (const y of [hm / 2, h - hm / 2]) {
        diamond(c, x, y, 3, '#a4834e');
        diamond(c, x, y, 2, x % 48 === 0 ? '#8c283c' : '#1d6854');
        dot(c, x, y, '#eef6f6');
        for (let j = 1; j < 21; j++) {
          const v = sin(j * PI / 10) * 2;
          dot(c, x + 2 + j, y + v, '#d8b468');
          dot(c, x + 2 + j, y - v, '#467470');
        }
      }
    }
    for (const x of [0, w - wm]) {
      for (const dx of [2, 4, wm - 4, wm - 2]) rect(c, x + dx, 0, 1, h, '#c8a86a');
      const mid = x + wm / 2;
      for (let y = 26; y < h - 16; y += 38) {
        const a = wm * 0.28;
        path(c, [mid, y - 18, mid + a, y, mid, y + 18, mid - a, y, mid, y - 18], '#8a734a');
        if (c === mount) rainChrysanthemum(c, mid, y, 6.2, 0, false);
        else diamond(c, mid, y, 4, (y / 38) % 2 ? '#c23654' : '#257c64');
      }
    }
  }
  rect(silk, 24, 22, 752, 408, '#0b1821');
  // 前缘沿卷轴的透视纵向压缩，双股金线把锦上的团花串起来。
  rect(silk,10,431,780,27,'#0b3941');
  for(const y of [431,434,456,458])rect(silk,10,y,780,1,'#c48445');
  for(let x=16;x<795;x+=48){
    for(let i=0;i<48;i++){
      const dy=sin(i*PI/24)*6;
      for(const sign of [-1,1]){
        rect(silk,x+i,445+dy*sign,1,2,sign<0?'#eab866':'#98604a');
      }
      if(i%6===3)dot(silk,x+i,445,'#edb561');
    }
    diamond(silk,x+24,445,4,'#ffba62');
    diamond(silk,x+24,445,2,'#b34040');
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      line(silk,x,445,x+7*cos(a),445+7*sin(a),i%2?'#f5e7c7':'#89beb0',2);
    }
    diamond(silk,x,445,3,'#ffa954');
  }
  const image = new Image();
  const scroll = { silk, brocade2D: mount, image, onImageReady: null };
  image.onload = () => {
    const { x, y, w, h } = RAIN_WINDOW;
    mount.imageSmoothingEnabled = true; mount.imageSmoothingQuality = 'high';
    mount.drawImage(image, x, y, w, h);
    mount.imageSmoothingEnabled = false;
    scroll.onImageReady?.();
  };
  image.src = RAIN_PHOTO;
  return scroll;
}

// 100% procedural Sichuan night-rain courtyard pixel art built with Vol 2 & Vol 3 HD-2D multi-tone pixel craft!
function createRainArt() {
  const sky = sheet(1440, 860), courtyardWall = card(), bamboo = card();
  const courtyard = card(), puddleMask = card(), chrysLayer = card();
  const eaves = card(), lantern = card(), frontRail = card();

  const jade = ['#06191e', '#0b2b2c', '#14423b', '#22614d', '#3a845f', '#64aa76', '#a0cf99'];
  const deep = ['#051319', '#092227', '#103435', '#1a4c44', '#2c6c56', '#4c8e6c', '#7ab68b'];
  const warmMoss = ['#0a1e20', '#163532', '#265143', '#42744e', '#6d985a', '#9fc06f', '#d3df95'];

  function leaf(c, x, y, dx, dy, a, b) {
    const sx = x + dx * 0.52, sy = y + dy * 0.40 - 1;
    poly(c, [x, y, sx - 1, sy - 1, x + dx, y + dy, sx + 1, sy + 2], a);
    line(c, x, y, sx, sy, b);
  }

  function foliage(g, r, x, y, w, h, pal = deep, level = 0) {
    const blobs = [];
    for (let i = 0; i < 16; i++) {
      const a = r.R(0, tau), d = sqrt(r.rand()) * 0.82;
      blobs.push([round(x + cos(a) * d * w), round(y + sin(a) * d * h),
        max(2, round(w * r.R(0.22, 0.46))), max(2, round(h * r.R(0.26, 0.54)))]);
    }
    blobs.sort((a, b) => b[1] - a[1]);
    for (const [ax, by, u, v] of blobs) oval(g, ax, by, u, v, pal[0]);
    for (const [ax, by, u, v] of blobs) {
      const hue = clamp(round(1.3 + (y - by) / max(1, h) * 1.4 + level + r.R(-0.5, 0.5)), 0, pal.length - 3);
      oval(g, ax, by - 1, u, max(1, v - 1), pal[hue]);
      const cnt = round(u * v * 0.65) + 7;
      for (let i = 0; i < cnt; i++) {
        const q = r.R(0, tau), t = sqrt(r.rand()) * 1.15;
        const dx = cos(q) * t, dy = sin(q) * t;
        const l = clamp(round(hue + 0.3 - dy * 1.35 + dx * 0.5 + r.R(-1.0, 0.8)), 0, pal.length - 1);
        rect(g, ax + dx * u, by + dy * v, r.I(1, 3), r.I(1, 2), pal[l]);
      }
    }
  }

  function tuft(c, r, x, y, h, pal = jade, count = 11) {
    for (let k = 0; k < count; k++) {
      const dx = r.R(-1, 1) * h, dy = -h * r.R(0.42, 1.12) + abs(dx) * 0.42;
      const j = r.I(1, 4);
      leaf(c, x + r.I(-3, 3), y, dx, dy, pal[j], pal[min(6, j + 1)]);
    }
  }

  function rock(c, r, x, y, w, h, warm = false, wet = false) {
    const pal = warm
      ? ['#0d1c26', '#182f3c', '#294452', '#42606d', '#68828d', '#98aeb2']
      : ['#08151d', '#112531', '#1e3846', '#314e5c', '#506f7b', '#7f9ba2'];
    const a = r.I(-3, 4), left = x - w, right = x + w, ty = y - h;
    oval(c, x + 2, y + 1, w + 4, max(2, h * 0.3), '#030d14b8');
    poly(c, [left - 1, y - 1, left + 1, y - h * 0.42, x - w * 0.58, ty + h * 0.14, x + a, ty, x + w * 0.78, ty + h * 0.28, right + 1, y - h * 0.32, right, y + 1, x + w * 0.38, y + 3, x - w * 0.76, y + 2], pal[0]);
    poly(c, [left, y - 2, left + 2, y - h * 0.42, x - w * 0.55, ty + h * 0.2, x + a, ty + 2, x + w * 0.54, ty + h * 0.3, x + w * 0.3, y - 2, x - w * 0.34, y + 1], pal[2]);
    poly(c, [x + w * 0.18, y - 1, x + w * 0.26, ty + h * 0.38, right, y - h * 0.35, right - 3, y, x + w * 0.44, y + 1], pal[1]);
    poly(c, [left, y - h * 0.36, x - w * 0.61, ty + h * 0.14, x + a, ty, right - w * 0.24, ty + h * 0.26, right, y - h * 0.4, x + w * 0.18, ty + h * 0.53, x - w * 0.6, ty + h * 0.61], pal[3]);
    poly(c, [left + 2, y - h * 0.39, x - w * 0.55, ty + h * 0.15, x + a, ty, x + w * 0.22, ty + h * 0.1, x - w * 0.39, ty + h * 0.46], pal[4]);
    line(c, x - w * 0.52, ty + h * 0.14, x + a, ty, pal[5]);
    for (let k = 0; k < w * 0.9; k++) {
      const u = r.R(-0.85, 0.85);
      rect(c, x + w * u, ty + h * (0.36 + abs(u) * 0.26) + r.R(-0.08, 0.24) * h, r.I(1, 4), 1, pal[r.I(1, 3)]);
    }
    if (w > 14) path(c, [x - w * 0.38, ty + h * 0.46, x - w * 0.26, ty + h * 0.62, x - w * 0.33, y - 2], pal[0]);
    for (let k = 0; k < w * 1.45; k++) {
      const f = r.R(-0.82, 0.72), sx = x + f * w, sy = ty + abs(f) * h * 0.38 + sin(f * 10) * 1.3 + r.R(-2, h * 0.26);
      const mp = warm ? warmMoss : jade;
      rect(c, sx, sy, r.I(1, 3), r.I(1, 2), mp[clamp(round(3.4 - (sy - ty) / max(1, h) * 3 + r.R(-1, 2)), 1, 6)]);
    }
    if (wet) {
      line(c, left - 2, y + 1, x - w * 0.45, y + 3, '#6faeb6aa');
      rect(c, x - w * 0.45, y + 3, w * 0.72, 1, '#a9d7dc88');
    }
  }

  function bambooStalk(c, r, x, y, h, lean, base, lit, detail, withLeaves = true) {
    const segs = max(5, round(h / 20)), width = detail ? r.I(2, 4) : r.I(2, 5);
    for (let k = 0; k < segs; k++) {
      const f = k / segs, f2 = (k + 1) / segs;
      const px = x + lean * f * f, py = y - f * h;
      const nx = x + lean * f2 * f2, ny = y - f2 * h;
      const d = max(1, round(width * (1 - f * 0.58)));
      line(c, px, py, nx, ny, base, d);
      if (detail) {
        line(c, px - 1, py, nx - 1, ny, lit);
        rect(c, nx - d / 2 - 1, ny, d + 2, 1, '#081d1d');
        rect(c, nx - d / 2, ny - 1, d, 1, '#84c59888');
      }
      if (!withLeaves || k < 2 || r.rand() < 0.28) continue;
      const side = r.rand() < 0.5 ? -1 : 1;
      const bx = nx + side * r.R(8, 26), by = ny - r.R(3, 10);
      line(c, nx, ny, bx, by, base);
      for (let n = 0; n < 7; n++) {
        const a = n * 0.40 - 0.65, len = r.R(8, 22);
        const colA = detail && r.rand() < 0.4 ? lit : base;
        const colB = detail && r.rand() < 0.35 ? '#7ec396' : lit;
        leaf(c, bx + side * r.I(-4, 5), by + r.I(-2, 3), side * cos(a) * len, sin(a) * len * 0.65 + 7, colA, colB);
      }
    }
  }

  function distantPagoda(c, x, y, n, scale, col, lit, winCol, baseY) {
    line(c, x, y, x, y - 12 * scale, col);
    dot(c, x, y - 9 * scale, lit, 2);
    let cy = y, lastB = 10;
    for (let i = 0; i < n; i++) {
      const h = round((9 + i * 0.9) * scale), b = round((7.5 + i * 2.0) * scale);
      lastB = b;
      rect(c, x - b * 0.56, cy, b * 1.12, h + 1, col);
      rect(c, x - b * 0.52, cy + 2, max(1, round(b * 0.24)), h - 2, lit);
      if (i >= 1 && i <= n - 1) {
        rect(c, x - 2, cy + round(h * 0.34), 4, max(2, round(h * 0.38)), winCol);
        pixelGlow(c, x, cy + round(h * 0.52), 14 * scale, 10 * scale, '#f0945a28', 4, 1.5);
      }
      poly(c, [x - b, cy - 2, x - b * 0.6, cy - 2, x - b * 0.28, cy - 6, x, cy - (i ? 6 : 10),
        x + b * 0.28, cy - 6, x + b * 0.6, cy - 2, x + b, cy - 2, x + b - 1, cy + 1, x - b + 1, cy + 1], col);
      line(c, x - b, cy, x + b, cy, lit);
      cy += h;
    }
    // Solid stone pagoda base extending seamlessly into the distant wooded ridge (never floating!)
    const padH = max(18, baseY - cy + 18);
    rect(c, x - lastB * 0.66, cy, lastB * 1.32, padH, col);
    rect(c, x - lastB * 0.78, cy + 6, lastB * 1.56, padH, col);
  }

  // 1) Atmospheric Chengdu night-rain sky (1440×860): hazy cloud-veiled moon, grounded distant pagodas & glowing city lights!
  {
    const r = createRng(6601);
    sky.translate(240, 160);
    rect(sky, -240, -160, 1440, 860, ramp(sky, -120, 780, [
      '#040c15', '#081826', '#10293b', '#1b3e50', '#275060', '#183444', '#0b1c2a', '#040d15'
    ]));
    // Soft moonlit rain-cloud glow & warm distant Chengdu lantern horizon reflection
    glow(sky, 540, 68, 500, 220, '#5a94a246');
    glow(sky, 480, 198, 560, 140, '#3266723a');
    glow(sky, 160, 270, 280, 140, '#cf6a522a');
    glow(sky, 820, 260, 300, 140, '#d8824e2c');

    // Drifting stormy night-rain cloud strata
    for (const [cx, cy, cw, ch] of [
      [130, 22, 220, 24], [460, 10, 280, 26], [830, 28, 240, 22],
      [60, 82, 250, 22], [350, 74, 210, 18], [670, 68, 260, 22], [960, 94, 230, 20],
      [210, 134, 240, 18], [580, 126, 220, 16], [880, 148, 260, 18]
    ]) {
      for (let i = 0; i < 55; i++) {
        const dx = r.gaussian() * 0.45;
        const o = r.I(-2, 3) - ch * (1 - dx * dx) * r.rand();
        const m = cw * r.R(0.06, 0.44);
        const col = o < -ch * 0.45 ? '#07162244' : o < -2 ? '#29506234' : '#5889993c';
        rect(sky, cx + dx * cw - m / 2, cy + o, m, r.I(1, 3), col);
      }
    }

    // Painterly cloud-veiled rainy night moon (Bayer dither glow + cloud streaks crossing the moon disc!)
    pixelGlow(sky, 646, 36, 92, 66, '#96cad644', 8, 1.5);
    pixelGlow(sky, 646, 36, 36, 28, '#d4eef442', 5, 1.4);
    oval(sky, 646, 36, 12, 11, '#cde6ec3a');
    oval(sky, 646, 36, 8, 7, '#ebf7fa4c');
    // Wispy dark cloud bands drifting right across the moon so it never looks like a flat circle!
    for (const [my, mw, mcol] of [[30, 44, '#132d3d88'], [35, 32, '#1a384870'], [41, 56, '#0f273694'], [45, 38, '#16334478']]) {
      rect(sky, 646 - mw / 2 + r.I(-8, 8), my, mw, r.I(2, 3), mcol);
    }

    // Layered misty distant Sichuan hills & tree ridges grounding both pagodas solidly!
    const hillY = x => round(226 + sin(x * 0.0052) * 24 + cos(x * 0.0125) * 14 + sin(x * 0.028) * 5);
    for (let x = -220; x < 1180; x++) {
      const h1 = hillY(x);
      rect(sky, x, h1, 1, 460 - h1, '#0b1e2c');
      const h2 = round(262 + sin(x * 0.008 + 1.4) * 18 + cos(x * 0.021) * 9);
      rect(sky, x, h2, 1, 460 - h2, '#081723');
    }
    // Atmospheric background rain-bamboo silhouettes framing the outer world
    for (let i = 0; i < 66; i++) {
      const bx = r.I(-190, 1140), by = r.I(255, 490);
      bambooStalk(sky, r, bx, by, r.I(150, 290), r.I(-32, 32), '#0d263352', '#264d5938', false, true);
    }
    // Grounded misty Chengdu pagodas nestled onto tree-clad ridges (NEVER floating!)
    distantPagoda(sky, 892, 152, 5, 1.06, '#0c202e', '#346172', '#ee9c58bb', 252);
    distantPagoda(sky, 62, 178, 4, 0.90, '#0b1d2a', '#2e5868', '#e280589e', 262);
    for (const [fx, fy, fw, fh] of [[62, 248, 44, 18], [892, 238, 52, 22], [848, 252, 36, 16], [108, 256, 36, 16]]) {
      foliage(sky, r, fx, fy, fw, fh, deep, -0.55);
    }
    // Distant Chengdu tiled courtyard roofs with warm glowing lantern windows through the rain
    for (const [rx, ry, rw, rh, lit] of [
      [-92, 276, 86, 26, true], [12, 264, 74, 24, true], [96, 278, 62, 20, true],
      [838, 266, 76, 24, true], [932, 256, 92, 28, true], [1042, 274, 80, 24, false]
    ]) {
      rect(sky, rx - rw * 0.8, ry, rw * 1.6, 195, '#071420');
      poly(sky, [rx - rw - 6, ry + 2, rx - rw * 0.5, ry - rh, rx + rw * 0.5, ry - rh, rx + rw + 6, ry + 2], '#0d2232');
      line(sky, rx - rw - 6, ry + 2, rx - rw * 0.5, ry - rh, '#2c556688');
      line(sky, rx - rw * 0.5, ry - rh, rx + rw * 0.5, ry - rh, '#3a6a7b99');
      if (lit) {
        for (let wx = rx - rw * 0.5; wx <= rx + rw * 0.4; wx += 17) {
          rect(sky, wx, ry + 14, 7, 10, '#cf6e4266');
          rect(sky, wx + 1, ry + 15, 5, 8, '#f6be7274');
          pixelGlow(sky, wx + 3, ry + 19, 15, 13, '#e88b4e24', 4, 1.6);
        }
      }
    }

    // 临水屋檐退向远景，保留两边留白。
    for(const x of [0,960])glow(sky,x,270,242,218,'#061624cd');
    // 46 subtle volumetric diagonal night-rain mist shafts
    for (let j = 0; j < 46; j++) {
      const sx = r.I(-140, 1060), ww = r.R(4, 28);
      const gr = sky.createLinearGradient(sx, -120, sx + 30, 440);
      gr.addColorStop(0, '#9bd4de00'); gr.addColorStop(0.45, '#9bd4de09'); gr.addColorStop(1, '#9bd4de00');
      sky.fillStyle = gr; sky.beginPath();
      sky.moveTo(sx, -120); sky.lineTo(sx + ww, -120);
      sky.lineTo(sx + 24 + ww * 1.4, 460); sky.lineTo(sx + 18, 460); sky.closePath(); sky.fill();
    }
    for (let i = 0; i < 220; i++) {
      rect(sky, r.I(-210, 1170), r.I(-110, 560), 1, r.I(6, 18), r.pick(['#88bec81c', '#b6e2ea18', '#52829020']));
    }
    // Seamless edge fade into #06121b on all 4 sides
    sky.resetTransform();
    rect(sky, 0, 0, 1440, 150, ramp(sky, 0, 150, ['#06121b', '#06121ba8', '#06121b00']));
    rect(sky, 0, 520, 1440, 340, ramp(sky, 520, 340, ['#06121b00', '#06121be8', '#06121b', '#06121b']));
    for (const side of [1, -1]) {
      const left = side === 1 ? 0 : 1440;
      const fd = sky.createLinearGradient(left, 0, left + side * 230, 0);
      fd.addColorStop(0, '#06121b'); fd.addColorStop(1, '#06121b00');
      rect(sky, side === 1 ? 0 : 1210, 0, 230, 860, fd);
    }
  }

  // 2) Weathered Sichuan Courtyard Wall (粉墙黛瓦), Back Garden Foliage, Warm Neighboring Pavilions & Moon-Window (d = -0.32)
  {
    const r = createRng(6602);
    // Lush misty courtyard treetops rising behind the garden wall (denser on left & right for organic balance!)
    for (let x = 172; x <= 790; x += 20) {
      const h = r.I(22, 46) + (x < 330 || x > 610 ? 18 : 0);
      foliage(courtyardWall, r, x, 166 - h * 0.25, r.I(18, 32), h, deep, -0.30);
    }
    // Neighboring upturned blue-tile courtyard pavilion peeking warmly over the back-right wall
    poly(courtyardWall, [634, 156, 668, 134, 758, 134, 786, 156], '#102534');
    for (let tx = 644; tx <= 776; tx += 7) line(courtyardWall, tx, 136, tx + 3, 156, '#2b4f60');
    line(courtyardWall, 666, 134, 760, 134, '#507b8a');
    rect(courtyardWall, 676, 154, 68, 18, '#172a36');
    for (const wx of [688, 708, 726]) {
      rect(courtyardWall, wx, 156, 9, 10, '#df8448aa');
      rect(courtyardWall, wx + 2, 158, 5, 6, '#ffe09caa');
      pixelGlow(courtyardWall, wx + 4, 160, 18, 12, '#f5ab5c42', 4, 1.5);
    }

    // Main weathered Sichuan whitewashed lime-plaster wall (x = 166..794, y = 168..282)
    for (let y = 168; y <= 282; y++) {
      const v = clamp((y - 168) / 114);
      for (let x = 166; x <= 794; x += 2) {
        const damp = sin(x * 0.042 + y * 0.025) * 0.5 + cos(x * 0.095 - y * 0.06) * 0.35 + r.R(-0.22, 0.22);
        const topShadow = y < 178 ? -0.9 : 0;
        const botMoss = y > 260 ? -0.75 : 0;
        const val = 2.6 - v * 1.1 + damp * 0.9 + topShadow + botMoss;
        const pal = ['#1a2e3a', '#263d4a', '#354f5c', '#476370', '#587580'];
        rect(courtyardWall, x, y, 2, 1, pal[clamp(round(val), 0, 4)]);
      }
    }
    // Warm subtle rose-amber bounce glow cast by the veranda lanterns onto the left & right wall plaster!
    pixelGlow(courtyardWall, 240, 212, 84, 56, '#e0625624', 6, 1.6);
    pixelGlow(courtyardWall, 718, 212, 74, 48, '#e286501f', 6, 1.6);

    // Rainwater streaks dripping down the aged plaster beneath the tile coping
    for (let i = 0; i < 64; i++) {
      const sx = r.I(172, 788), sy = r.I(172, 186), len = r.I(18, 68);
      rect(courtyardWall, sx, sy, r.I(1, 3), len, r.pick(['#17293458', '#1d334048', '#223e4444']));
    }
    // Subtle plaster pilasters dividing the wall into 3 graceful bays
    for (const px of [166, 368, 592, 782]) {
      rect(courtyardWall, px, 168, 12, 114, '#243a47');
      rect(courtyardWall, px + 2, 168, 6, 114, '#3c5765');
      rect(courtyardWall, px + 2, 168, 1, 114, '#5e7c89');
      rect(courtyardWall, px - 1, 266, 14, 16, '#1b2e3a');
    }
    // Carved dark-granite dado plinth along wall base (墙裙石基) + damp mossy crevices
    rect(courtyardWall, 166, 266, 628, 16, '#1a2c38');
    rect(courtyardWall, 166, 266, 628, 2, '#4a6875');
    for (let x = 166; x < 794; x += 28) {
      rect(courtyardWall, x, 266, 1, 16, '#0d1a23');
      if (r.rand() < 0.65) {
        for (let m = 0; m < 6; m++) rect(courtyardWall, x + r.I(2, 24), 268 + r.I(0, 12), r.I(2, 6), r.I(1, 3), r.pick(['#163a35', '#235648', '#39775a']));
      }
    }
    // Cascading wet ivy & hanging garden vine tendrils breaking the horizontal wall coping naturally!
    for (const [vx, vy, cnt] of [[358, 172, 22], [388, 172, 14], [588, 172, 16], [614, 172, 26], [748, 172, 18]]) {
      for (let i = 0; i < cnt; i++) {
        const dx = r.R(-18, 18), dy = r.R(0, 44);
        leaf(courtyardWall, vx + dx, vy + dy, r.R(-7, 7), r.R(4, 12), r.pick(['#123b34', '#1d5445', '#2e7256']), '#64aa78');
      }
    }
    // Individually tiled Sichuan courtyard wall coping (黛瓦墙帽)
    rect(courtyardWall, 160, 158, 640, 14, '#11222e');
    rect(courtyardWall, 160, 155, 640, 3, '#3c5c6b');
    for (let tx = 164; tx <= 794; tx += 8) {
      rect(courtyardWall, tx, 157, 4, 14, '#1c3444');
      rect(courtyardWall, tx + 1, 157, 2, 13, '#355667');
      rect(courtyardWall, tx + 4, 158, 4, 12, '#0d1c27');
      oval(courtyardWall, tx + 2, 170, 3, 2, '#4a7080');
      dot(courtyardWall, tx + 2, 169, '#88b4c0', 1);
      if (tx % 24 === 0) rect(courtyardWall, tx + 4, 160, 3, 4, '#24584988');
    }

    // Center ornate carved wooden circular moon-window (冰裂纹暖光花窗 at x = 480, y = 218)
    const wx = 480, wy = 218, wr = 29;
    pixelGlow(courtyardWall, wx, wy, 92, 74, '#ee944c54', 6, 1.65);
    oval(courtyardWall, wx, wy + 1, wr + 6, wr + 6, '#142430');
    oval(courtyardWall, wx, wy, wr + 4, wr + 4, '#2d4756');
    oval(courtyardWall, wx, wy, wr + 2, wr + 2, '#547382');
    oval(courtyardWall, wx, wy, wr - 1, wr - 1, '#983d2c');
    oval(courtyardWall, wx, wy, wr - 5, wr - 5, '#d86e38');
    oval(courtyardWall, wx, wy - 1, wr - 10, wr - 10, '#f7b25a');
    oval(courtyardWall, wx, wy - 2, wr - 16, wr - 16, '#ffe4a2');
    oval(courtyardWall, wx, wy - 2, 7, 7, '#fff7d4');
    // Subtle scholar-room bamboo silhouette inside warm window
    line(courtyardWall, wx + 8, wy + 22, wx + 13, wy - 12, '#8b3e2e44', 2);
    leaf(courtyardWall, wx + 11, wy - 2, -12, 4, '#8b3e2e44', '#8b3e2e22');
    leaf(courtyardWall, wx + 12, wy - 8, -10, -4, '#8b3e2e44', '#8b3e2e22');
    // Carved dark-rosewood ice-crackle lattice mullions
    const rimInk = '#2e161b', rimHi = '#6e342d';
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, a2 = a + PI / 4;
      const x1 = wx + cos(a) * (wr - 2), y1 = wy + sin(a) * (wr - 2);
      const x2 = wx + cos(a) * 11, y2 = wy + sin(a) * 11;
      const mx = wx + cos((a + a2) / 2) * 19, my = wy + sin((a + a2) / 2) * 19;
      line(courtyardWall, x2, y2, x1, y1, rimInk, 2);
      line(courtyardWall, x2, y2, mx, my, rimInk, 1);
      line(courtyardWall, mx, my, wx + cos(a2) * 11, wy + sin(a2) * 11, rimInk, 1);
      dot(courtyardWall, round(mx), round(my), rimHi, 1);
    }
    const oct = [];
    for (let i = 0; i <= 8; i++) oct.push(wx + cos(i * PI / 4) * 11, wy + sin(i * PI / 4) * 11);
    path(courtyardWall, oct, rimInk, 2);
    courtyardWall.strokeStyle = rimInk; courtyardWall.lineWidth = 2;
    courtyardWall.beginPath(); courtyardWall.arc(wx, wy, wr - 1, 0, tau); courtyardWall.stroke();

    // Carved scholar-garden window lattice in the right bay (breaks symmetry with left lush bamboo!)
    const rx = 682, ry = 216;
    rect(courtyardWall, rx - 18, ry - 18, 36, 36, '#1f3340');
    rect(courtyardWall, rx - 16, ry - 16, 32, 32, '#2d4654');
    rect(courtyardWall, rx - 12, ry - 12, 24, 24, '#7e3a2c48');
    pixelGlow(courtyardWall, rx, ry, 28, 24, '#e68c482a', 4, 1.5);
    path(courtyardWall, [rx - 12, ry - 12, rx + 12, ry + 12], '#182934', 1);
    path(courtyardWall, [rx + 12, ry - 12, rx - 12, ry + 12], '#182934', 1);
    diamond(courtyardWall, rx, ry, 9, '#243a47');
    diamond(courtyardWall, rx, ry, 6, '#b8683e72');
    dot(courtyardWall, rx, ry, '#ffe09c90', 2);
  }

  // 3) Lush Sichuan Rain-Bamboo Grove, Mossy Rockery & Spider Chrysanthemums (d = -0.10)
  {
    const r = createRng(6603);
    for (let x = 192; x <= 352; x += 18) {
      foliage(bamboo, r, x, 276 + r.I(-6, 6), r.I(14, 24), r.I(10, 18), deep, -0.1);
    }
    rock(bamboo, r, 222, 284, 30, 19, false, false);
    rock(bamboo, r, 282, 288, 24, 15, true, false);
    rock(bamboo, r, 330, 286, 18, 12, false, false);
    // 18 multi-node Sichuan bamboo culms swaying gently in the rain
    for (let i = 0; i < 18; i++) {
      const bx = 196 + i * 8.0 + r.R(-4, 4);
      const by = 278 + r.R(-6, 14);
      const bh = r.I(94, 166);
      const lean = r.R(-14, 26);
      const frontCulm = i % 3 !== 0;
      bambooStalk(bamboo, r, bx, by, bh, lean,
        frontCulm ? '#123d35' : '#0b292a',
        frontCulm ? '#458e6c' : '#255a4c', true, true);
    }
    // Cascading rain-heavy bamboo foliage fans catching warm lantern rim light
    for (const [fx, fy] of [[218, 174], [248, 162], [282, 178], [312, 196], [236, 216], [272, 224], [300, 242]]) {
      for (const dir of [-1, 1]) {
        const ex = fx + dir * r.I(14, 28), ey = fy - r.I(4, 14);
        line(bamboo, fx, fy, ex, ey, '#1a4f42', 1);
        for (let n = 0; n < 8; n++) {
          const a = r.R(-0.3, 1.3), len = r.I(10, 20), t = r.R(0.2, 1.0);
          const ox = fx + (ex - fx) * t, oy = fy + (ey - fy) * t;
          const j = r.I(2, 5);
          leaf(bamboo, ox, oy, dir * cos(a) * len, 5 + sin(a) * len, jade[j], jade[min(6, j + 1)]);
        }
      }
    }
    // Right-back accent bamboo & ferns peeking behind the right chrysanthemum rockery
    for (let i = 0; i < 6; i++) {
      bambooStalk(bamboo, r, 712 + i * 10, 284 + r.I(-4, 8), r.I(86, 136), r.R(-24, 6), '#0d2f2d', '#2e6954', true, true);
    }
    foliage(bamboo, r, 732, 276, 36, 18, deep, -0.2);
    // Rain-drenched needle spider chrysanthemums blooming at the foot of the bamboo!
    tuft(bamboo, r, 248, 284, 15, jade, 12);
    tuft(bamboo, r, 292, 288, 13, warmMoss, 10);
    rainChrysanthemum(bamboo, 258, 266, 10.5, 0.15, true, 0.78, 0.2);
    rainChrysanthemum(bamboo, 294, 276, 8.6, 0.1, true, 0.72, 1.1);
    rainChrysanthemum(bamboo, 236, 280, 7.8, 0.1, false, 0.76, 0.6);
  }

  // 4) Rain-Slicked Blue-Flagstone Courtyard, Organic Mirror Rainwater Pool, Stepping Stones & Lotus Rain-Vat (d = 0.04)
  {
    const r = createRng(6604);
    const rows = [278, 294, 312, 333, 358, 388, 422, 449];
    for (let j = 0; j < rows.length - 1; j++) {
      const y0 = rows[j], y1 = rows[j + 1];
      const vMid = clamp(((y0 + y1) * 0.5 - 278) / 170);
      const lx0 = round(160 - vMid * 76), rx0 = round(800 + vMid * 76);
      const cols = 10;
      const step = (rx0 - lx0) / cols;
      for (let k = 0; k < cols; k++) {
        const sx0 = round(lx0 + (k + (j % 2 ? 0.35 : 0)) * step - (j % 2 ? step * 0.35 : 0));
        const sx1 = round(sx0 + step);
        const stoneShade = r.I(0, 2);
        const pal = stoneShade === 0 ? ['#142532', '#1c3140', '#274050']
          : stoneShade === 1 ? ['#162836', '#1f3646', '#2b4657']
          : ['#12222f', '#192d3c', '#243c4b'];
        for (let y = y0; y < y1; y++) {
          const v = clamp((y - 278) / 170);
          const minX = round(156 - v * 74), maxX = round(804 + v * 74);
          const a = max(minX, sx0), b = min(maxX, sx1);
          if (b <= a) continue;
          const isTop = y === y0 + 1;
          const isJoint = y === y0;
          rect(courtyard, a, y, b - a, 1, isJoint ? '#09151e' : isTop ? pal[2] : pal[1]);
          if (!isJoint) {
            for (let x = a; x < b; x += 3) {
              const n = sin(x * 0.12 + y * 0.19) + cos(x * 0.27 - y * 0.08) + r.R(-0.6, 0.6);
              if (n > 0.85) rect(courtyard, x, y, r.I(1, 3), 1, '#3b5c6e66');
              else if (n < -0.95) rect(courtyard, x, y, r.I(1, 3), 1, '#0c1a2477');
            }
          }
        }
        if (sx0 > lx0 + 4) {
          line(courtyard, sx0, y0, sx0 + (sx0 - 480) * 0.06, y1, '#08131c', 1);
          if (r.rand() < 0.45) rect(courtyard, sx0 - 1, y0 + r.I(2, max(3, y1 - y0 - 2)), 3, 2, '#1d4d4277');
        }
      }
    }
    // Warm rose-amber lantern sheen & golden moon-window glow spilled onto wet flagstones
    glow(courtyard, 236, 310, 128, 48, '#e0605430');
    glow(courtyard, 720, 310, 114, 42, '#dc7b4c24');
    glow(courtyard, 480, 330, 158, 56, '#eba05426');

    // Organic mirror rainwater pool (天井积水) hugging the sunken center courtyard
    const topEdge = [258, 322, 294, 306, 354, 298, 418, 294, 480, 292, 548, 295, 608, 300, 658, 310, 694, 326];
    const botEdge = [258, 366, 292, 384, 348, 398, 416, 405, 480, 407, 554, 404, 616, 396, 668, 382, 694, 358];
    const poolTop = x => curve(topEdge, x) + sin(x * 0.09) * 2.2 + cos(x * 0.21) * 1.1;
    const poolBot = x => curve(botEdge, x) + cos(x * 0.08) * 2.4 + sin(x * 0.19) * 1.2;
    const waterPal = ['#091924', '#0d2433', '#133143', '#1a4054', '#245266', '#33687a', '#4a8494'];
    for (let x = 258; x <= 694; x++) {
      const a = round(poolTop(x)), b = round(poolBot(x));
      if (b <= a) continue;
      rect(courtyard, x, a - 2, 1, 2, '#0b1923');
      rect(courtyard, x, b + 1, 1, 2, '#3a5d6e88');
      rect(puddleMask, x, a, 1, b - a + 1, '#ffffff');
      for (let y = a; y <= b; y++) {
        const edge = clamp(min(y - a, b - y) / 16);
        const moonRef = Math.exp(-((x - 480) ** 2) / 3600) * 1.65;
        const lanRef = Math.exp(-((x - 285) ** 2) / 3400) * 0.75;
        const sh = sin(x * 0.05 + y * 0.24) * 0.5 + cos(y * 0.55 - x * 0.03) * 0.4;
        const idx = clamp(floor(0.9 + edge * 2.1 + moonRef + lanRef + sh + r.R(-0.2, 0.2)), 0, waterPal.length - 1);
        dot(courtyard, x, y, waterPal[idx]);
      }
      // Shimmering warm golden mirror reflection of the moon-window in the dark rainwater
      if (abs(x - 480) < 38) {
        for (let y = a + 8; y < min(b - 4, 396); y += 3) {
          const fw = clamp(1 - abs(x - 480) / 38) * (0.40 + 0.32 * sin(y * 0.55 + x * 0.2));
          if (fw > 0.20 && r.rand() < fw) rect(courtyard, x, y, r.I(2, 6), 1, y < 352 ? '#f4b86844' : '#cf784830');
        }
      }
      // Warm rose lantern shimmer on left puddle edge
      if (x >= 264 && x <= 340) {
        for (let y = a + 10; y < min(b - 6, 376); y += 4) {
          if (r.rand() < 0.22 * clamp(1 - abs(x - 294) / 46)) rect(courtyard, x, y, r.I(2, 5), 1, '#e65a6a2a');
        }
      }
    }
    for (let i = 0; i < 420; i++) {
      const sx = r.I(266, 686), sy = r.I(298, 402);
      if (sy > poolTop(sx) + 3 && sy < poolBot(sx) - 3) {
        rect(courtyard, sx, sy, r.I(2, 11), 1, r.pick(['#69a4b02e', '#9fd0d622', '#07152038']));
      }
    }

    // Curved mossy blue-flagstone garden stepping slabs (青石汀步) crossing the lower rainwater pool!
    const steppingStones = [
      [304, 374, 24, 9], [358, 386, 26, 9], [418, 392, 28, 10],
      [536, 388, 25, 9], [592, 376, 23, 8]
    ];
    for (const [sx, sy, sw, sh] of steppingStones) {
      oval(courtyard, sx + 1, sy + 4, sw + 3, sh + 1, '#05111a99');
      oval(courtyard, sx, sy + 2, sw, sh, '#162936');
      oval(courtyard, sx, sy, sw, sh - 1, '#2a4554');
      oval(courtyard, sx - 2, sy - 1, sw - 5, sh - 3, '#3f6070');
      line(courtyard, sx - sw + 5, sy - sh + 3, sx + sw - 7, sy - sh + 3, '#729ba688', 1);
      // Tiny emerald moss tufts hugging the stone rim + clean exclusion from puddleMask so stones stay solid!
      for (let m = 0; m < 6; m++) rect(courtyard, sx + r.I(-sw + 3, sw - 5), sy + r.I(-1, sh - 2), r.I(2, 4), 2, r.pick(['#1c5143', '#2e6e58']));
      puddleMask.save();
      puddleMask.globalCompositeOperation = 'destination-out';
      oval(puddleMask, sx, sy, sw - 1, sh - 1, '#ffffff');
      puddleMask.restore();
    }

    // Sculpted Sichuan carved stone lotus rain-vat (青石荷瓣接雨大缸) with emerald lotus pads & a pale lotus bud!
    const bx = 468, by = 324;
    oval(courtyard, bx + 2, by + 20, 44, 14, '#030c14cc');
    // Stepped octagonal stone pedestal resting on a flat garden slab
    oval(courtyard, bx, by + 17, 40, 12, '#162632');
    oval(courtyard, bx, by + 14, 37, 11, '#243a48');
    // Deep carved lotus-petal stone vat belly (fluted stone ribs + damp moss)
    oval(courtyard, bx, by + 9, 34, 13, '#1f3543');
    oval(courtyard, bx, by + 4, 35, 13, '#314d5c');
    oval(courtyard, bx, by, 35, 11, '#496a79');
    oval(courtyard, bx, by - 2, 34, 10, '#688c99');
    for (let dx = -28; dx <= 28; dx += 7) {
      line(courtyard, bx + dx, by + 4, bx + dx * 0.90, by + 16, '#13232e', 1);
      line(courtyard, bx + dx + 2, by + 5, bx + dx * 0.90 + 2, by + 15, '#54788688', 1);
    }
    for (let i = 0; i < 24; i++) {
      rect(courtyard, bx + r.I(-30, 28), by + r.I(6, 17), r.I(2, 5), r.I(1, 2), r.pick(['#16443b', '#286450', '#4f916c']));
    }
    // Exclude stone vat body from WebGL2 water ripple mask, keeping ONLY the brimming water inside the rim!
    puddleMask.save();
    puddleMask.globalCompositeOperation = 'destination-out';
    oval(puddleMask, bx, by + 7, 36, 16, '#ffffff');
    puddleMask.restore();
    // Brimming dark-emerald rainwater inside the stone lotus vat
    oval(courtyard, bx, by - 2, 27, 7.8, '#103142');
    oval(courtyard, bx - 2, by - 3, 20, 5.2, '#205264');
    oval(courtyard, bx, by - 2, 11, 3.0, '#3a788890');
    oval(puddleMask, bx, by - 2, 25, 6.8, '#ffffff');
    path(courtyard, [bx - 27, by - 5, bx - 14, by - 10, bx + 4, by - 11, bx + 23, by - 6], '#a8cfd8bb', 1);
    // Rain-washed emerald lotus leaves (田田青荷) & a delicate pink-ivory lotus bud leaning gracefully from the vat!
    const drawLotusLeaf = (lx, ly, lw, lh, stemX, stemY) => {
      line(courtyard, stemX, stemY, lx, ly + 2, '#133d34', 2);
      oval(courtyard, lx, ly + 2, lw, lh, '#0c2b26');
      oval(courtyard, lx, ly, lw, lh, '#1d5646');
      oval(courtyard, lx - 1, ly - 1, lw * 0.72, lh * 0.68, '#367d5d');
      dot(courtyard, lx - 2, ly - 1, '#86c696', 2);
      line(courtyard, lx, ly, lx + lw * 0.6, ly + 1, '#143c32', 1);
    };
    drawLotusLeaf(bx - 16, by - 9, 10, 4.5, bx - 10, by - 2);
    drawLotusLeaf(bx + 15, by - 12, 11, 5.0, bx + 8, by - 2);
    drawLotusLeaf(bx + 22, by - 4, 8, 3.8, bx + 14, by - 1);
    // Tiny pink-ivory lotus bud rising beside the right lotus pad (echoes the rose stripe of 《雨丝锦》!)
    line(courtyard, bx + 4, by - 2, bx + 6, by - 16, '#1e5746', 1);
    poly(courtyard, [bx + 3, by - 15, bx + 6, by - 23, bx + 9, by - 15, bx + 6, by - 13], '#d85c74');
    poly(courtyard, [bx + 4, by - 16, bx + 6, by - 22, bx + 8, by - 16], '#f7a6b2');
    dot(courtyard, bx + 6, by - 21, '#fff2f4', 1);

    // Sculpted stone garden curbs & mossy rockery framing the left and right flowerbeds
    const bedRocks = [
      [198, 304, 24, 15, false], [230, 306, 20, 12, true], [254, 314, 14, 9, false],
      [182, 356, 22, 14, false], [216, 376, 26, 13, true], [258, 378, 19, 11, false],
      [632, 306, 24, 14, true], [676, 312, 30, 18, false], [726, 306, 28, 17, true],
      [760, 326, 22, 14, false], [734, 354, 26, 15, true], [764, 366, 22, 13, false],
      [692, 336, 18, 11, false]
    ];
    for (const [rx, ry, rw, rh, wm] of bedRocks) rock(courtyard, r, rx, ry, rw, rh, wm, ry > 304 && rx > 220 && rx < 710);
    for (const [fx, fy, fw, fh] of [
      [216, 298, 28, 12], [236, 364, 30, 13], [196, 342, 22, 11],
      [664, 300, 36, 15], [716, 304, 34, 15], [744, 342, 32, 14], [696, 324, 24, 11]
    ]) {
      foliage(courtyard, r, fx, fy, fw, fh, deep, 0.15);
      tuft(courtyard, r, fx, fy + 2, 14, jade, 10);
    }

    // Warm mossy carved stone garden lantern (青石小石灯笼) tucked beside the lower-left rockery for rich warm/cool balance!
    const slx = 204, sly = 342;
    pixelGlow(courtyard, slx, sly - 10, 48, 30, '#f0a04c42', 5, 1.6);
    oval(courtyard, slx, sly + 3, 12, 4, '#040d14aa');
    rect(courtyard, slx - 7, sly - 2, 14, 5, '#253c4a');
    rect(courtyard, slx - 4, sly - 7, 8, 6, '#365260');
    // Glowing candle chamber
    rect(courtyard, slx - 5, sly - 15, 10, 8, '#1b2f3c');
    rect(courtyard, slx - 3, sly - 14, 6, 6, '#f4ac54');
    rect(courtyard, slx - 2, sly - 13, 4, 4, '#fff2bc');
    // Miniature upturned stone lantern roof cap + moss
    poly(courtyard, [slx - 10, sly - 15, slx - 6, sly - 21, slx + 6, sly - 21, slx + 10, sly - 15], '#3d5a68');
    line(courtyard, slx - 9, sly - 15, slx + 9, sly - 15, '#7ba2ad', 1);
    dot(courtyard, slx, sly - 22, '#628894', 2);
    rect(courtyard, slx - 6, sly - 18, 4, 2, '#2d6e56');
  }

  // 湿青石上的树荫与灯影。
  for(const [x,y,w,h] of [[272,314,92,64],[704,324,108,82],[447,285,140,40]]){
    pixelGlow(courtyard,x,y,w,h,'#ff8e393b',9,1.38);
  }
  // 5) Lush Rain-Washed White Weft-Float Chrysanthemum Beds with Varied Tilts & Buds (d = 0.12)
  {
    const r = createRng(6605);
    const drawChrysBed = (bx, by, fw, fh, blooms) => {
      foliage(chrysLayer, r, bx, by + 6, fw, fh, jade, 0.25);
      tuft(chrysLayer, r, bx - fw * 0.45, by + 10, 18, deep, 10);
      tuft(chrysLayer, r, bx + fw * 0.42, by + 12, 16, warmMoss, 9);
      for (const [fx, fy, fr, sp, tilt, ph] of blooms) {
        path(chrysLayer, [bx + (fx - bx) * 0.3, by + 14, (bx + fx) * 0.5, (by + fy) * 0.5 - 3, fx, fy], '#1a5041', 2);
        const mx = (bx + fx) * 0.5, my = (by + fy) * 0.5 + 4;
        leaf(chrysLayer, mx, my, -11, -3, '#184b3e', '#458b68');
        leaf(chrysLayer, mx, my, 11, -2, '#1d5a49', '#5aa176');
        rainChrysanthemum(chrysLayer, fx, fy, fr, 0.15, sp, tilt, ph);
      }
      // Small unopened ivory-jade chrysanthemum buds tucked around the foliage
      for (let k = 0; k < 4; k++) {
        const ux = bx + r.I(-fw * 0.65, fw * 0.65), uy = by + r.I(-12, 8);
        oval(chrysLayer, ux, uy + 1, 3.2, 2.6, '#1c4d41');
        oval(chrysLayer, ux, uy, 2.4, 2.0, '#b6d4d8');
        dot(chrysLayer, ux, uy - 1, '#eff8fa', 1);
      }
    };
    drawChrysBed(676, 294, 60, 25, [
      [682, 248, 10.2, true,  0.76, 0.1],
      [632, 258, 8.5,  true,  0.72, 0.9],
      [656, 272, 14.2, false, 0.80, 0.3],
      [702, 286, 12.2, false, 0.72, 1.2],
      [624, 292, 10.0, false, 0.68, 2.0],
      [730, 304, 9.2,  false, 0.74, 0.7],
      [672, 304, 7.6,  false, 0.66, 1.7]
    ]);
    drawChrysBed(238, 358, 42, 18, [
      [230, 344, 11.0, false, 0.78, 0.4],
      [262, 360, 9.2,  false, 0.70, 1.3],
      [212, 368, 8.8,  true,  0.76, 2.1],
      [248, 374, 7.0,  false, 0.68, 0.9]
    ]);
  }

  // 6) Architectural Sichuan Veranda: Sweeping Upturned Blue-Tile Eaves & Inset Columns Strictly Inside Scroll Borders! (d = 0.34)
  {
    const r = createRng(6606);
    const ink = '#0d1924';
    function column(c, cx, topY, botY) {
      const h = botY - topY;
      oval(c, cx, botY + 2, 17, 5, '#040e16bb');
      rect(c, cx - 13, botY - 8, 26, 9, '#223644');
      rect(c, cx - 11, botY - 12, 22, 5, '#3b5867');
      rect(c, cx - 10, botY - 12, 20, 2, '#6d919e');
      // Cylindrical garnet-lacquered timber shaft (x=192 & x=768 stay 100% INSIDE the slanted brocade scroll!)
      rect(c, cx - 9, topY, 18, h - 11, '#2a0d13');
      rect(c, cx - 7, topY, 14, h - 11, '#4c1820');
      rect(c, cx - 5, topY, 9, h - 11, '#6f262b');
      rect(c, cx + (cx < 480 ? 2 : -4), topY, 4, h - 11, '#9e3e3c');
      rect(c, cx + (cx < 480 ? 5 : -5), topY, 1, h - 11, '#e49280aa');
      for (let i = 0; i < 3; i++) {
        const bw = 15 - i * 3;
        rect(c, cx - bw, topY + i * 3, bw * 2, 3, '#3b141b');
        rect(c, cx - bw + 1, topY + i * 3, bw * 2 - 2, 1, '#9e443c');
        rect(c, cx - bw + 2, topY + i * 3 + 1, 3, 2, '#e6a85c');
      }
    }
    // Placed cleanly inside the top scroll width (180..780), so they NEVER cross or break the slanted silk brocade edges!
    column(eaves, 194, 128, 424);
    column(eaves, 766, 128, 424);

    // Ornate carved timber architrave beam (额枋) spanning cleanly between columns with outward eaves overhangs above
    rect(eaves, 174, 120, 612, 16, '#270d12');
    rect(eaves, 176, 122, 608, 11, '#4d1920');
    rect(eaves, 178, 122, 604, 2, '#843436');
    rect(eaves, 178, 134, 604, 2, '#18070a');
    for (let x = 208; x < 752; x += 28) {
      rect(eaves, x, 125, 20, 5, '#193b37');
      rect(eaves, x + 2, 126, 16, 3, '#2d6255');
      dot(eaves, x + 10, 127, '#ddb05e', 2);
      line(eaves, x, 125, x + 20, 125, '#c89852', 1);
      line(eaves, x, 130, x + 20, 130, '#8d6238', 1);
    }
    // Scrolling carved wooden queti corner brackets (雀替) on inward faces of both columns
    for (const side of [-1, 1]) {
      const bx = side < 0 ? 203 : 757;
      const dir = -side;
      poly(eaves, [bx, 135, bx + dir * 46, 135, bx + dir * 30, 150, bx + dir * 13, 162, bx, 174], '#3d131a');
      poly(eaves, [bx, 137, bx + dir * 38, 137, bx + dir * 24, 148, bx + dir * 10, 158, bx, 166], '#6e252a');
      path(eaves, [bx + dir * 4, 142, bx + dir * 20, 142, bx + dir * 11, 152, bx + dir * 4, 154], '#dca858', 1);
      oval(eaves, bx + dir * 10, 145, 3, 2, '#eebe68');
    }
    // Shadowed wooden rafters peeking beneath the overhanging eaves lip
    for (let x = 150; x <= 810; x += 12) {
      rect(eaves, x, 114, 5, 8, '#361319');
      rect(eaves, x + 1, 115, 2, 6, '#763030');
    }

    // Sweeping Upturned Sichuan Blue-Tile Eaves Roof (飞檐翘角 rising gracefully above the back scroll edge!)
    const midX = 480, halfW = 374;
    const eaveY = u => round(122 - 12 * (u ** 4) - 8 * (abs(u) ** 10));
    const ridgeY = u => round(66 - 6 * (u ** 2));
    for (let dx = -halfW; dx <= halfW; dx++) {
      const u = dx / halfW;
      const x = midX + dx;
      const bot = eaveY(u);
      const slopeInset = clamp((abs(u) - 0.78) / 0.22);
      const top = round(ridgeY(u) + (bot - ridgeY(u) - 4) * (slopeInset ** 0.85));
      const tileCol = r.pick(['#112432', '#152b3b', '#122635', '#172f40']);
      rect(eaves, x, top, 1, bot - top + 2, tileCol);
      for (let ty = top + 8; ty < bot - 3; ty += 9) {
        dot(eaves, x, ty, '#0a1822');
        dot(eaves, x, ty + 1, '#32566866');
      }
      rect(eaves, x, bot + 1, 1, 4, '#0c1822');
      if (abs(dx) % 14 === 0 && slopeInset < 0.82) {
        const lean = round(u * 10);
        line(eaves, x - lean, top + 2, x, bot, '#0a1721', 4);
        line(eaves, x - lean, top + 2, x, bot, '#274556', 3);
        line(eaves, x - lean - 1, top + 2, x - 1, bot, '#598394', 1);
        oval(eaves, x, bot + 1, 4.5, 3.6, '#152b3a');
        oval(eaves, x, bot + 1, 3.2, 2.4, '#3f687a');
        dot(eaves, x - 1, bot, '#96c4d0', 1);
        poly(eaves, [x + 4, bot + 2, x + 7, bot + 6, x + 10, bot + 2], '#2b4c5d');
        if (abs(dx) % 42 === 0) rect(eaves, x + 3, bot - 12, 4, 5, '#255c4b88');
      }
    }
    // Sweeping upturned corner eaves finials (翘角) + hanging bronze wind-chimes (风铃)
    for (const s of [-1, 1]) {
      const endX = midX + s * halfW;
      const endY = eaveY(s);
      path(eaves, [endX - s * 22, endY + 5, endX - s * 4, endY - 2, endX + s * 10, endY - 14, endX + s * 4, endY - 3, endX - s * 12, endY + 8], ink, 3);
      path(eaves, [endX - s * 18, endY + 4, endX - s * 2, endY - 3, endX + s * 9, endY - 14], '#7eaab8', 1);
      line(eaves, endX - s * 4, endY + 4, endX - s * 4, endY + 14, '#8d6844', 1);
      poly(eaves, [endX - s * 4 - 3, endY + 19, endX - s * 4, endY + 13, endX - s * 4 + 3, endY + 19], '#cc9f58');
      line(eaves, endX - s * 4, endY + 19, endX - s * 4, endY + 26, '#c84852', 1);
    }
    // Carved top roof ridge beam (正脊) + upturned ridge finials (吻兽)
    const rk = round(halfW * 0.78);
    for (let dx = -rk; dx <= rk; dx++) {
      const x = midX + dx, ry = ridgeY(dx / halfW);
      rect(eaves, x, ry - 3, 1, 6, '#1a303f');
      dot(eaves, x, ry - 3, '#729ba8');
      if (abs(dx) % 8 === 0) dot(eaves, x, ry, '#3f687a');
    }
    for (const s of [-1, 1]) {
      const q = midX + s * rk, ry = ridgeY(s * 0.78);
      path(eaves, [q - s * 4, ry, q + s * 4, ry - 2, q + s * 7, ry - 11, q + s * 1, ry - 6, q - s * 3, ry], ink, 2);
      path(eaves, [q - s * 2, ry - 2, q + s * 4, ry - 5, q + s * 7, ry - 11], '#7eaab8', 1);
    }
  }

  // 7) Hanging Sichuan Rose-Crimson Silk Palace Lanterns (left hero at 248,174 + right companion at 712,176)
  {
    function drawPalaceLantern(c, lx, ly, scale = 1) {
      const w = round(10 * scale), h = round(13 * scale);
      line(c, lx, 134, lx, ly - h - 4, '#6e4e38', 1);
      diamond(c, lx, ly - h - 6, 2, '#c89b56');
      poly(c, [lx - w - 3, ly - h + 1, lx - w + 2, ly - h - 4, lx + w - 2, ly - h - 4, lx + w + 3, ly - h + 1], '#2e1017');
      rect(c, lx - w + 1, ly - h - 2, (w - 1) * 2, 2, '#d8a656');
      oval(c, lx, ly, w + 1, h + 1, '#4a121d');
      oval(c, lx, ly, w, h, '#a8223e');
      oval(c, lx, ly, w - 2, h - 1, '#dc405c');
      oval(c, lx - 1, ly, w - 4, h - 3, '#f7887a');
      rect(c, lx - 3, ly - h + 3, 5, (h - 3) * 2, '#ffd890');
      line(c, lx - round(w * 0.45), ly - h + 1, lx - round(w * 0.45), ly + h - 1, '#42121b', 1);
      line(c, lx + round(w * 0.45), ly - h + 1, lx + round(w * 0.45), ly + h - 1, '#42121b', 1);
      rect(c, lx - w, ly + h - 1, w * 2, 4, '#2e1017');
      rect(c, lx - w + 2, ly + h - 1, (w - 2) * 2, 2, '#d8a656');
      line(c, lx, ly + h + 3, lx, ly + h + round(17 * scale), '#c8344c', 2);
      line(c, lx - 2, ly + h + 5, lx - 3, ly + h + round(14 * scale), '#eab462', 1);
      line(c, lx + 2, ly + h + 5, lx + 3, ly + h + round(14 * scale), '#eab462', 1);
    }
    drawPalaceLantern(lantern, 248, 174, 1.53);
    drawPalaceLantern(lantern, 712, 176, 1.28);
  }

  // 8) Foreground Veranda Wet Stone Threshold & Carved Corner Railings Strictly Inside Scroll Frame (d = 0.44)
  {
    const r = createRng(6608);
    for (const [rx0, rx1, dir] of [[116, 186, 1], [774, 844, -1]]) {
      rect(frontRail, rx0 - 6, 420, (rx1 - rx0) + 12, 10, '#142633');
      line(frontRail, rx0 - 5, 421, rx1 + 5, 421, '#4f7688aa', 1);
      // Low carved lacquered wooden veranda railing (美人靠) connecting neatly into the inset column!
      rect(frontRail, rx0, 400, rx1 - rx0, 4, '#3b141b');
      rect(frontRail, rx0, 400, rx1 - rx0, 1, '#a44840');
      rect(frontRail, rx0, 415, rx1 - rx0, 3, '#2b0e14');
      for (let px = rx0; px <= rx1; px += 14) {
        rect(frontRail, px, 402, 3, 18, '#4e1a21');
        rect(frontRail, px, 402, 1, 18, '#8a3536');
      }
      const nx = dir > 0 ? rx0 : rx1;
      rect(frontRail, nx - 3, 392, 6, 30, '#361218');
      rect(frontRail, nx - 2, 392, 3, 28, '#7a2b30');
      diamond(frontRail, nx, 390, 3, '#dca858');
    }
    // 雨打菊丛，两侧疏密错开，前排伸出廊柱。
    for(const [x,y,w,h,n] of [[156,385,37,26,18],[229,395,44,23,13],[739,381,87,28,40],[813,395,35,21,20]]){
      for(let i=0;i<n;i++){
        const u=x+r.R(-w,w),v=y+r.R(-h,h);
        foliage(frontRail,r,u,v,r.I(10,26),r.I(10,17),i%3?jade:deep,.6);
        tuft(frontRail,r,u,v,r.I(14,36),jade,10);
      }
    }
    for(const [x,y,w,f] of [[139,363,18,0],[156,397,12,0],[211,379,12,1],[258,404,9,0],
      [687,357,16,1],[715,375,20,0],[718,324,28,0],[791,375,22,1],[824,386,14,0],[770,400,16,0],[744,293,15,1],[677,388,11,0]]){
      path(frontRail,[x+6,y+19,x-5,y+12,x,y],'#457d58',3);
      leaf(frontRail,x,y+17,-19,-10,'#236349','#64a367');
      rainChrysanthemum(frontRail,x,y,w,.54,!!f,.9,r.R(0,tau));
    }
    for(const x of [147,228,724,793,826]){
      for(let k=0;k<7;k++){
        const px=x+r.I(-19,19);
        foliage(frontRail,r,px,414+r.I(-4,7),17,11,deep,.37);
        tuft(frontRail,r,px,420,16,warmMoss);
      }
    }
    // Delicate mossy rain-ferns tucked organically near the lower-left and lower-right stone corners
    tuft(frontRail, r, 146, 424, 14, jade, 8);
    tuft(frontRail, r, 814, 424, 14, jade, 8);
  }

  return { sky, courtyardWall, bamboo, courtyard, puddleMask, chrysLayer, eaves, lantern, frontRail };
}
