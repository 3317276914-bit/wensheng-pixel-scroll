'use strict';
/* ============================================================================
 * 卷四《灯火丰年》街景烘焙资产
 * 原则：
 *  1. 100% 纯 Canvas 像素原语（整数坐标 rect/dot/line/poly/lsScan + Bayer 离散色阶），不内嵌任何位图。
 *  2. 统一一点透视：灭点 VP=(480,192)，y_card = 192 + (224 - 56*h)*u，x_card = 480 + xOff*u。
 *     x 与 h 无关 → 柱与窗竖边严格竖直，檐口/屋脊/地面线统一收束于灭点。
 *  3. 锦框轮廓与卷三 STREAM_BORDER 一致，由 lantern.js 在 render 时统一 clipContours。
 * ==========================================================================*/

const LANTERN_VERSE = '千灯悬穗影，岁稔满锦城。';
const LANTERN_WINDOW = { x: 54, y: 35.85, w: 492, h: 336.3, sourceW: 1422, sourceH: 972 };
const LANTERN_BACK = 142, LANTERN_FRONT = 449;
const LANTERN_BORDER = [[-30, -60], [980, -60], [980, 76], [798, 76], [780, 143], [878, 429], [82, 429], [180, 143], [162, 76], [-30, 76]];

const LANTERN_MOTIFS = [
  {id:'frame',tag:'方框宫灯',name:'方框里的宫灯',x:668,y:506,zoom:2.35,thumb:200,
   crop:[498,420,340,181],rings:[[668,506,42,66],[283,506,42,66]],
   desc:'红色方框中央，一顶深色华盖压在八角灯身上，灯下收成短座。街口那盏宫灯和檐下的一排灯，都照这个轮廓来画。'},
  {id:'round',tag:'团窠圆灯',name:'团窠里的圆灯',x:475,y:318,zoom:2.3,thumb:176,
   crop:[325,238,300,160],rings:[[475,318,40,66],[865,313,40,66]],
   desc:'圆形团窠里也挂着一盏灯。蓝色灯身下垂着红白相间的竖条，像一排流苏。灯摊上转动的走马灯，取的是这一盏。'},
  {id:'tassel',tag:'灯旁垂穗',name:'灯旁两串垂饰',x:236,y:516,zoom:2.85,thumb:112,
   crop:[163,462,188,100],rings:[[236,516,14,46],[333,516,14,46]],
   desc:'宫灯两侧各垂一串：上为白色花头，中间一个黄结，末端收成白色铃形。报道说灯笼锦的流苏一般由谷穗变形而来，画卷把它画成了檐下金黄的谷穗。'},
  {id:'bee',tag:'黄色小纹',name:'八角格里的黄色小纹',x:210,y:244,zoom:3.0,thumb:80,
   crop:[160,206,132,70],rings:[[210,244,24,20],[340,248,24,20]],
   desc:'八角绿格里散着几枚黄色小纹，左右张开，形似展翅的小虫。报道说灯笼锦饰以蜜蜂，但这里的黄纹是否就是蜂纹，报道没有说明，暂且存疑。'},
  {id:'grid',tag:'十字连格',name:'方灯与圆灯的连格',x:475,y:512,zoom:1.6,thumb:420,
   crop:[190,300,570,303],rings:[[475,512,30,30],[290,512,92,92],[670,518,92,95],[475,305,82,82]],
   desc:'紫色十字带把方框和团窠连在一起，交点是一枚蓝心方块。横着看是方灯，竖着看是圆灯，一盏隔一盏，长街两侧的灯也这样排下去。'}
].map(m => ({ ...m, u: m.x / 1422, v: m.y / 972 }));

const LANTERN_HUES = [
  {name:'灯红',hex:'#a62c2b',at:[600,580],note:'方框里的深红地，到长街上成了宫灯的灯面和檐下的朱漆。'},
  {name:'穗黄',hex:'#e6a83c',at:[214,248],note:'取样点落在黄色小纹上。画卷把这种暖黄给了谷穗流苏和绕灯的金蜂。'},
  {name:'连格紫',hex:'#3a2346',at:[420,512],note:'十字带的暗紫退进长街的夜色，屋瓦、远塔和人影都用它压暗。'},
  {name:'灯青',hex:'#4d6a96',at:[478,325],note:'团窠圆灯的蓝色灯身，到了画里是走马灯的灯罩和水洼里的冷光。'}
];

/* ── 一点透视核心公式与开间数据（绘制、挂灯、命中、标签共用） ── */
const LA_HORIZON_Y = 192, LA_GROUND_SPAN = 224, LA_H_SCALE = 56;
const laPt = (xOff, h, u) => [round(480 + xOff * u), round(LA_HORIZON_Y + (LA_GROUND_SPAN - LA_H_SCALE * h) * u)];
const laUForY = y => (y - LA_HORIZON_Y) / LA_GROUND_SPAN;
const laPersonH = yFoot => max(9, round(53.2 * laUForY(yFoot)));

// 开间 u 区间：共享边界连续无裂缝；Bay0 最内柱 x=377 留出牌楼外柱 386 与三间门洞
const LA_U_EDGES = [0.245, 0.33, 0.45, 0.62, 1.12];
const LA_BAY_KIND = {
  left:  ['hall', 'tower', 'hall', 'tower'],
  right: ['tower', 'hall', 'tower', 'hall']
};
const LA_BAYS = [];
for (const side of [-1, 1]) {
  const arr = LA_BAY_KIND[side < 0 ? 'left' : 'right'];
  for (let k = 0; k < 4; k++) {
    const kind = arr[k];
    LA_BAYS.push({
      side, k, kind,
      u0: LA_U_EDGES[k], u1: LA_U_EDGES[k + 1],
      layer: 'houses' + k,
      hE: kind === 'tower' ? 3.56 : 2.06,
      hR: kind === 'tower' ? 4.70 : 3.22
    });
  }
}
const LA_XOFF_C = 420, LA_XOFF_E = 366, LA_XOFF_R = 528;
const LA_BANNER_SPECS = [
  { side: -1, kind: 'wine', variant: 0, uB: 0.318, w: 24, h: 40, layer: 'houses1' },
  { side: 1, kind: 'tea', variant: 2, uB: 0.40, w: 22, h: 42, layer: 'houses1' }
];

/* ── 主焦点灯位常量 ── */
const LANTERN_ENTRY = { x: 714, y: 154, s: 1.95, d: 0.08, hookX: 714, hookY: 65 };
const LANTERN_TASSEL_LAMP = { x: 308, y: 316, s: 1.06, d: 0.05, hookX: 306, hookY: 272 };
const LANTERN_SPIN = { x: 704, y: 382 - lsMetricsSpin(1.25).footYOff, s: 1.25, d: 0.05, footY: 382 };

// 头顶「五谷丰登」横绳：左端系在 x=252 木立杆顶（避开导出海报左上标题区），右端系在街口竹灯杆顶 (764,44)
const LANTERN_ROPE_D = 0.045;
const LANTERN_ROPE_X0 = 252, LANTERN_ROPE_X1 = 764;
const LANTERN_ROPE = x => 42 + 12 * sin(PI * clamp((x - LANTERN_ROPE_X0) / (LANTERN_ROPE_X1 - LANTERN_ROPE_X0)));
const LANTERN_WORD_S = 1.56;
const LANTERN_WORD_METRICS = lsRoundMetrics(LANTERN_WORD_S); // rx=16, ry=17, capH=4, topYOff=-22
const LANTERN_WORD_CORD = 16; // 挂绳净长：灯顶环在 cy-22 → 灯心 cy = hookY + 16 + 22 = hookY + 38

/* ── 火星行走路径（檐下灯串 → 牌楼 → 谷穗灯 → 字灯横绳，全部取自真实灯位邻域） ── */
const LANTERN_PATH = (() => {
  const ry = x => round(LANTERN_ROPE(x)) + 8; // 横绳与顶环之间的净空走廊（y≈59..62）
  return [
    [LANTERN_ENTRY.x, LANTERN_ENTRY.y],       // 主宫灯灯心 (714,154)
    [668, 176], [626, 192], [584, 182],       // 右侧檐灯走廊（向街尾牌楼推进）
    [536, 168], [480, 169], [424, 170],       // 掠过牌楼檐下（大额枋上方、匾字之上）
    [380, 190], [348, 216],                   // 左侧檐灯走廊（向近处谷穗宫灯推进）
    [LANTERN_TASSEL_LAMP.x + 3, LANTERN_TASSEL_LAMP.y - 6], // 谷穗宫灯落点
    [334, 268], [344, 188], [358, ry(358)],   // 穿过灯右与酒旗间的 20px 净空升至横绳下
    [365, ry(360)], [445, ry(440)], [525, ry(520)], [605, ry(600)],
    [648, 56]
  ];
})();
const LANTERN_PATH_N = LANTERN_PATH.length - 1;

function _lanternCR(a, b, c, d, u) {
  return b + 0.5 * u * ((c - a) + u * ((2 * a - 5 * b + 4 * c - d) + u * (-a + 3 * b - 3 * c + d)));
}
const LANTERN_DENSE = (() => {
  const pts = [], n = LANTERN_PATH.length, totalSeg = 360;
  for (let s = 0; s <= totalSeg; s++) {
    const f = (s / totalSeg) * LANTERN_PATH_N;
    const i = min(n - 2, floor(f)), u = f - i;
    const p0 = LANTERN_PATH[max(0, i - 1)], p1 = LANTERN_PATH[i], p2 = LANTERN_PATH[i + 1], p3 = LANTERN_PATH[min(n - 1, i + 2)];
    pts.push([_lanternCR(p0[0], p1[0], p2[0], p3[0], u), _lanternCR(p0[1], p1[1], p2[1], p3[1], u), (i + u) / LANTERN_PATH_N]);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = max(1, cum[cum.length - 1]);
  for (let i = 0; i < cum.length; i++) cum[i] /= total;
  return { pts, cum };
})();
function lanternPathAt(u) {
  u = clamp(u);
  const { pts, cum } = LANTERN_DENSE;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < u) lo = m + 1; else hi = m; }
  const i1 = max(1, lo), i0 = i1 - 1;
  const span = max(1e-6, cum[i1] - cum[i0]), t = clamp((u - cum[i0]) / span);
  return [lsLerp(pts[i0][0], pts[i1][0], t), lsLerp(pts[i0][1], pts[i1][1], t)];
}
function lanternNearestU(x, y) {
  const { pts, cum } = LANTERN_DENSE;
  let best = 1e18, bu = 0;
  for (let i = 0; i < pts.length; i++) {
    const d = (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2;
    if (d < best) { best = d; bu = cum[i]; }
  }
  return bu;
}
const LANTERN_STAGE_U = [
  lanternNearestU(480, 169),
  lanternNearestU(LANTERN_TASSEL_LAMP.x + 4, LANTERN_TASSEL_LAMP.y - 6),
  lanternNearestU(605, round(LANTERN_ROPE(600)) + 8)
];
const LANTERN_WORDS = [
  ['五', 360, 2, lanternNearestU(365, round(LANTERN_ROPE(360)) + 8)],
  ['谷', 440, 2, lanternNearestU(445, round(LANTERN_ROPE(440)) + 8)],
  ['丰', 520, 2, lanternNearestU(525, round(LANTERN_ROPE(520)) + 8)],
  ['登', 600, 2, lanternNearestU(605, round(LANTERN_ROPE(600)) + 8)]
];

const LANTERN_GLYPHS = {
  '五': [
    '................',
    '.#############..',
    '.#############..',
    '......##........',
    '......##........',
    '......##........',
    '..##########....',
    '..##########....',
    '.....##...##....',
    '.....##...##....',
    '.....##...##....',
    '.....##...##....',
    '###############.',
    '###############.',
    '................',
    '................'
  ],
  '谷': [
    '.....#...#......',
    '....##...##.....',
    '...##.....##....',
    '..##...##..###..',
    '.##...###...##..',
    '.....##.##......',
    '....##...##.....',
    '...##.....###...',
    '###############.',
    '.#.#########.#..',
    '...##.....##....',
    '...##.....##....',
    '...#########....',
    '...#########....',
    '...##.....##....',
    '................'
  ],
  '丰': [
    '.......##.......',
    '.......##.......',
    '..############..',
    '..############..',
    '.......##.......',
    '.......##.......',
    '...##########...',
    '...##########...',
    '.......##.......',
    '.......##.......',
    '.##############.',
    '.##############.',
    '.......##.......',
    '.......##.......',
    '.......##.......',
    '................'
  ],
  '登': [
    '................',
    '.#####.##.##....',
    '.#####..###.....',
    '....##..##..##..',
    '.##.#....####...',
    '..##########....',
    '.###.#####.####.',
    '###.........##..',
    '.#.#########....',
    '...##.....##....',
    '...#########....',
    '...#########....',
    '....##...##.....',
    '.#############..',
    '.#############..',
    '................'
  ]
};
// 匾额「丰年」11×13 手工像素字（横平竖直、描金立体）
const LANTERN_PLAQUE_GLYPHS = {
  '丰': [
    '.....#.....',
    '.....#.....',
    '..#######..',
    '.....#.....',
    '.....#.....',
    '.#########.',
    '.....#.....',
    '.....#.....',
    '###########',
    '.....#.....',
    '.....#.....',
    '.....#.....',
    '.....#.....'
  ],
  '年': [
    '....#......',
    '...#.......',
    '..#######..',
    '...#..#....',
    '...#..#....',
    '..#######..',
    '......#....',
    '......#....',
    '###########',
    '......#....',
    '......#....',
    '......#....',
    '......#....'
  ]
};

/* ── 研习场景标签（m 严格 0,1,2,3 对应 LANTERN_MOTIFS 索引） ── */
const LANTERN_LABELS = [
  { m: 0, x: LANTERN_ENTRY.x, y: LANTERN_ENTRY.y, d: LANTERN_ENTRY.d, dx: -88, dy: -42, title: '街口宫灯', sub: '方框宫灯' },
  { m: 1, x: LANTERN_SPIN.x, y: LANTERN_SPIN.y, d: LANTERN_SPIN.d, dx: 72, dy: 6, title: '走马圆灯', sub: '团窠圆灯' },
  { m: 2, x: LANTERN_TASSEL_LAMP.x, y: LANTERN_TASSEL_LAMP.y + 4, d: LANTERN_TASSEL_LAMP.d, dx: -74, dy: -36, title: '檐下谷穗', sub: '灯旁垂穗' },
  { m: 3, x: 400, y: 88, d: LANTERN_ROPE_D, dx: -64, dy: -40, title: '绕灯金蜂', sub: '黄色小纹（待核）' }
];

/* ── 晚霞色阶 LUT（sky 与 far 共用同一 cardY 色阶 → 接缝完全不可见） ── */
const LA_SKY_STOPS = [
  [-160, '#0a1026'], [-60, '#101a3a'], [-10, '#1b254c'], [24, '#2b2c56'],
  [52, '#4d365f'], [80, '#7c3f65'], [104, '#a84866'], [122, '#d05c64'],
  [138, '#c65664'], [160, '#84405d'], [190, '#452e4e'], [232, '#231d38'],
  [300, '#14162c'], [400, '#0c1228'], [700, '#0c1228']
];
const LA_SKY_PAL = LA_SKY_STOPS.map(s => lpHex(s[1]));
function laSkyBaseRGB(yCard) {
  const y = clamp(yCard, -160, 700);
  let i = 0;
  while (i < LA_SKY_STOPS.length - 2 && y > LA_SKY_STOPS[i + 1][0]) i++;
  const [y0] = LA_SKY_STOPS[i], [y1] = LA_SKY_STOPS[i + 1];
  const t = clamp((y - y0) / max(1, y1 - y0));
  const a = LA_SKY_PAL[i], b = LA_SKY_PAL[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
// 直接写相邻离散色阶（4 档色阶 + Bayer 选档），干净像素块感
function laSkyChannel(v, thr) {
  const levels = [6, 10, 14, 18, 24, 30, 38, 48, 60, 74, 90, 108, 126, 146, 168, 190, 212, 232, 250];
  let i = 0;
  while (i < levels.length - 2 && v > levels[i + 1]) i++;
  const a = levels[i], b = levels[i + 1];
  return thr / 64 < (v - a) / max(1, b - a) ? b : a;
}
function laPaintSkyPixels(c, w, h, originCardX, originCardY, withStars) {
  const img = c.createImageData(w, h), d = img.data;
  for (let py = 0; py < h; py++) {
    const yc = py + originCardY;
    const rgb = laSkyBaseRGB(yc);
    for (let px = 0; px < w; px++) {
      const xc = px + originCardX;
      const b4 = BAYER4[((py & 3) << 2) | (px & 3)];
      const thr = b4 * 4 + (((px >> 2) + (py >> 2)) & 3); // 0..63 微抖动相位
      const idx = (py * w + px) * 4;
      d[idx] = laSkyChannel(rgb[0], thr);
      d[idx + 1] = laSkyChannel(rgb[1], thr);
      d[idx + 2] = laSkyChannel(rgb[2], thr);
      d[idx + 3] = 255;
      if (withStars && yc < 74) {
        // 稀疏星点（card 坐标散列，跨 sky/far 一致）
        const gx = floor(xc), gy = yc;
        const hsh = ((gx * 73856093) ^ (gy * 19349663)) >>> 0;
        const fade = clamp((74 - yc) / 74);
        if (hsh % 173 === 0 && ((hsh >> 8) % 100) / 100 < fade * 0.95) {
          d[idx] = 214; d[idx + 1] = 222; d[idx + 2] = 255;
        }
      }
    }
  }
  c.putImageData(img, 0, 0);
}

/* ── 晚霞像素云、弯月、远城屋顶与双塔剪影 ── */
function laDrawCloudPixelScan(c, cx, cy, rx, ry, colFn) {
  const xa = Math.ceil(cx - rx), xb = Math.floor(cx + rx);
  const ya = Math.ceil(cy - ry), yb = Math.floor(cy + ry);
  for (let yy = max(0, ya); yy <= min(c.canvas.height - 1, yb); yy++) {
    const ny = (yy - cy) / max(1, ry);
    for (let xx = max(0, xa); xx <= min(c.canvas.width - 1, xb); xx++) {
      const nx = (xx - cx) / max(1, rx);
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const col = colFn(xx, yy, sqrt(d2), ny, nx);
      if (col) { c.fillStyle = col; c.fillRect(xx, yy, 1, 1); }
    }
  }
}

function laDrawDuskCloud(c, cx, cy, w, h, seed, tier = 0) {
  const rng = createRng(seed);
  // 每团云由 5~8 片扁长椭圆层叠组成，左右两端逐渐变小变稀（羽化成雾丝，无平顶横杆）
  const puffs = [];
  const n = 5 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n; // 0..1 沿云长度
    const env = sin(PI * clamp(f, 0.05, 0.95)); // 中部饱满、两端收窄
    const px = round(cx + (f - 0.5) * w * 0.86 + rng.R(-4, 4));
    const py = round(cy + sin(f * PI) * h * 0.12 + rng.R(-1.2, 1.2));
    const prx = max(5, round(w * 0.14 * (0.45 + 0.65 * env)));
    const pry = max(2, round(h * 0.46 * (0.38 + 0.62 * env)));
    puffs.push({ x: px, y: py, rx: prx, ry: pry, edge: env });
  }
  const hexOf = rgb => 'rgb(' + round(clamp(rgb[0], 0, 255)) + ',' + round(clamp(rgb[1], 0, 255)) + ',' + round(clamp(rgb[2], 0, 255)) + ')';
  // 低云与高空云分别取与环境接近的玫瑰紫调，不做过暗的紫黑团
  for (let layer = 0; layer < 3; layer++) {
    for (const pf of puffs) {
      const rx = pf.rx * (layer === 0 ? 1.05 : layer === 1 ? 0.88 : 0.66);
      const ry = pf.ry * (layer === 0 ? 1.0 : layer === 1 ? 0.72 : 0.45);
      const oy = layer === 0 ? 0 : layer === 1 ? -0.6 : 0.5;
      laDrawCloudPixelScan(c, pf.x, pf.y + oy, rx, ry, (xx, yy, d, ny) => {
        const skyC = laSkyBaseRGB(yy);
        // 边缘按 Bayer 概率羽化融进天空（外圈渐隐，云心无硬轮廓）
        const edgeAlpha = layer === 0 ? clamp((1.02 - d) * 2.2) * (0.4 + 0.6 * pf.edge) : 1;
        if (layer === 0 && lsBayer(xx + seed, yy) > edgeAlpha) return null;
        // 云顶略深紫、云底映暖橘珊瑚
        const warmMix = layer === 2 ? (tier ? 0.52 : 0.26) : layer === 1 ? (tier ? 0.3 : 0.14) : (tier ? 0.12 : 0.06);
        const warmC = tier ? [255, 158, 104] : [214, 112, 108];
        const shade = layer === 0 ? 0.92 : layer === 1 ? 0.96 : 1.0;
        return hexOf([
          (skyC[0] * (1 - warmMix) + warmC[0] * warmMix) * shade,
          (skyC[1] * (1 - warmMix) + warmC[1] * warmMix) * shade,
          (skyC[2] * (1 - warmMix) + warmC[2] * warmMix) * shade
        ]);
      });
    }
  }
  // 云底落金细碎亮丝（只画在中段饱满处，1px 断点）
  for (const pf of puffs) {
    if (pf.edge < 0.55) continue;
    for (let dx = -round(pf.rx * 0.5); dx <= round(pf.rx * 0.5); dx += 3) {
      if (((dx + seed) & 3) === 0) continue;
      const xx = pf.x + dx;
      const ny = dx / pf.rx;
      const yy = round(pf.y + sqrt(max(0, 1 - ny * ny)) * pf.ry * 0.72);
      const skyC = laSkyBaseRGB(yy);
      const cMix = tier ? [255, 186, 116] : [232, 124, 104];
      dot(c, xx, yy, hexOf([skyC[0] * 0.35 + cMix[0] * 0.65, skyC[1] * 0.35 + cMix[1] * 0.65, skyC[2] * 0.35 + cMix[2] * 0.65]));
    }
  }
}

function laDrawMoon(c, x, y) {
  for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) {
    const out = hypot(dx, dy), cut = hypot(dx - 5.2, dy + 3.4);
    if (out > 10.2 || cut <= 9.2) continue;
    const rim = min(10.2 - out, cut - 9.2);
    dot(c, x + dx, y + dy, rim < 0.8 ? '#e8b888' : out < 8.4 && lsBayer(x + dx, y + dy) > 0.62 ? '#ffe6a4' : '#fff4cf');
  }
}

function laDrawPagoda(c, x, baseY, tiers, scale) {
  x = round(x);
  let y = round(baseY);
  const palBody = '#1b1e38', palRim = '#7a4f6c', palRoof = '#15182e', palHi = '#3c3558';
  for (let t = 0; t < tiers; t++) {
    const f = 1 - t / (tiers + 0.8);
    const hw = round((13 * scale) * f + 4 * scale);
    const bodyW = round(hw * 0.62), bodyH = max(3, round(5 * scale * f + 2));
    // 塔身
    rect(c, x - bodyW, y - bodyH, bodyW * 2, bodyH, palBody);
    rect(c, x - bodyW, y - bodyH, 1, bodyH, palRim);
    dot(c, x, y - bodyH + 1, '#0d1024'); // 壶门
    // 塔檐（四角微翘的三角形平檐）
    const ew = hw + max(2, round(3 * scale));
    y -= bodyH;
    poly(c, [x - ew - 2, y - 3, x - ew + 2, y, x + ew - 2, y, x + ew + 2, y - 3, x + round(ew * 0.55), y - 4, x - round(ew * 0.55), y - 4], palRoof);
    line(c, x - ew - 1, y - 3, x - ew + 3, y - 1, palHi, 1);
    line(c, x - ew - 1, y - 3, x + ew - 2, y, palRim, 1);
    y -= 2;
  }
  // 塔刹
  line(c, x, y - round(11 * scale), x, y, '#2c2c4c', 2);
  line(c, x, y - round(11 * scale), x, y - 2, '#8e6c82', 1);
  for (const dy of [-3, -6, -8]) dot(c, x - 2, y + dy, '#363558'), dot(c, x - 1, y + dy, '#4e4468');
  dot(c, x, y - round(11 * scale) - 1, '#ffd484');
}

function laPaintSkyStaticBodies(c) {
  // 在任意已按卡片坐标对齐的 context 上绘制静态晚霞天光、弯月、薄云（sky 与 far 同源）
  pixelGlow(c, 480, 166, 258, 38, '#ff925869', 6, 1.6, 1);
  pixelGlow(c, 480, 172, 158, 22, '#ffbe6c7d', 5, 1.5, 1);
  pixelGlow(c, 480, 176, 92, 13, '#ffe28a80', 4, 1.4, 1);
  // 弯月挂在左竿和「五」字灯之间，再往上会被竿顶和「锦馆」按钮挡住。
  pixelGlow(c, 304, 88, 30, 30, '#ffe0b02c', 5, 1.5, 1);
  laDrawMoon(c, 304, 88);
  // 十字亮星
  for (const [sx, sy] of [[170, 24], [420, 12], [548, 18], [698, 26], [842, 38]]) {
    dot(c, sx, sy, '#fff2c8', 2);
    dot(c, sx - 2, sy, '#d8d8f4'); dot(c, sx + 2, sy, '#d8d8f4');
    dot(c, sx, sy - 2, '#d8d8f4'); dot(c, sx, sy + 2, '#d8d8f4');
  }
  // 高空薄云（字灯中央 x∈[316,644]、y<70 留干净深靛夜空）
  laDrawDuskCloud(c, 44, 78, 210, 12, 11, 0);
  laDrawDuskCloud(c, 928, 76, 230, 13, 23, 0);
  laDrawDuskCloud(c, 206, 104, 130, 9, 29, 0);
  laDrawDuskCloud(c, 798, 102, 140, 9, 37, 0);
  // 左右两侧晚霞金边低云（远离字灯）
  laDrawDuskCloud(c, 8, 140, 210, 16, 41, 1);
  laDrawDuskCloud(c, 124, 162, 150, 11, 47, 1);
  laDrawDuskCloud(c, 48, 116, 160, 11, 73, 1);
  laDrawDuskCloud(c, 954, 138, 220, 16, 59, 1);
  laDrawDuskCloud(c, 836, 162, 150, 11, 67, 1);
  laDrawDuskCloud(c, 966, 114, 170, 11, 83, 1);
}

function laBuildFarArt(skyCtx) {
  // far/farLit 使用偏移画布 (OX,OY)=(-60,-60) 配合 translate(60,60)：所有绘制统一用卡片坐标！
  const W = 1140, H = 620, ox = -60, oy = -60;
  const far = sheet(W, H), farLit = sheet(W, H);
  const c = far, g = farLit;
  c.save(); g.save();
  c.translate(-ox, -oy); g.translate(-ox, -oy);

  // 1) 直接拷贝外圈 sky 的天色（同一像素）→ clipContours 内外接缝 100% 同色无缝
  c.drawImage(skyCtx.canvas, -240, -160);

  // 2) 远城屋顶天际线（只画到地平线 y_card≈208，绝不伸进 y>210 的街面）
  const rng = createRng(202612);
  for (let xx = -80; xx < 1060; ) {
    const bw = rng.R(14, 28) | 0, bh = rng.R(9, 21) | 0;
    const yb = round(204 - abs(xx - 480) * 0.012), yt = yb - bh;
    poly(c, [xx, yb, xx + bw, yb, xx + bw, yt + 4, xx + (bw >> 1), yt, xx, yt + 4], '#2d284c');
    line(c, xx, yt + 4, xx + (bw >> 1), yt, '#6e4a68', 1);
    xx += bw - 2;
  }
  // 街尾城墙与雉堞（横贯远景，牌楼两侧可见）
  rect(c, -80, 196, 1220, 14, '#201d38');
  line(c, -80, 196, 1140, 196, '#7a526e', 1);
  for (let xx = -80; xx < 1140; xx += 8) rect(c, xx, 193, 4, 3, '#2a2444');
  for (let xx = -76; xx < 1130; xx += 14) {
    rect(c, xx, 199, 2, 3, '#312946');
    if (rng.rand() < 0.5) dot(g, xx, 199, '#e8983c');
  }
  // 近排民居屋顶（地平线 y∈[199,210]，屋顶小、点窗疏密有致）
  for (let xx = -70; xx < 1060; ) {
    const bw = rng.R(16, 30) | 0, topY = 202 + rng.R(-4, 3);
    const yt = round(topY);
    poly(c, [xx - 3, yt + 4, xx + (bw >> 1), yt - 3, xx + bw + 3, yt + 4], '#1e1c36');
    rect(c, xx, yt + 4, bw, max(2, 211 - (yt + 4)), '#25203c');
    line(c, xx - 2, yt + 4, xx + (bw >> 1), yt - 3, '#8c5a70', 1);
    const cols = max(1, round(bw / 7));
    for (let wi = 0; wi < cols; wi++) {
      const wxp = xx + 4 + wi * 7;
      if (wxp + 2 > xx + bw - 2 || yt + 6 >= 210) continue;
      rect(c, wxp, yt + 6, 2, 2, '#342944');
      if (rng.rand() < 0.55) rect(g, wxp, yt + 6, 2, 2, rng.rand() < 0.4 ? '#ffd06a' : '#ee9c3c');
    }
    xx += bw - 3;
  }

  // 双塔剪影（卡片坐标：左塔 x=236 远离「五」灯；右塔 x=648 嵌在「登」右缘 616 与主灯左缘 678 之间的净空）
  laDrawPagoda(c, 236, 205, 7, 0.96);
  laDrawPagoda(c, 648, 205, 7, 0.90);
  for (const [px, pb, tiers, sc] of [[236, 205, 7, 0.96], [648, 205, 7, 0.90]]) {
    let yy = pb;
    for (let t = 0; t < tiers; t++) {
      const f = 1 - t / (tiers + 0.8);
      const hw = round(13 * sc * f + 4 * sc), bodyH = max(3, round(5 * sc * f + 2));
      yy -= bodyH;
      const ew = hw + max(2, round(3 * sc));
      if (t % 2 === 0) {
        dot(g, px - ew, yy - 2, '#ff6a38'); dot(g, px + ew, yy - 2, '#ff6a38');
      }
      yy -= 2;
    }
  }

  c.restore(); g.restore();
  return { far: far, farLit: farLit, farOx: ox, farOy: oy };
}

/* ── 湿石板长街：中间一条御道，两侧错缝小石；灯光按落点逐像素铺开 ── */
const LA_GROUND_TOP = 209, LA_GROUND_BOT = 446;
const LA_STONE_COOL = ['#14132a', '#1b1932', '#24203b', '#2e2845', '#393050', '#47395b', '#584466', '#6e5070', '#8a5f7a', '#aa7280', '#cc8a84'];
const LA_STONE_WARM = ['#1a1226', '#24162b', '#321d30', '#452836', '#5b343a', '#76433c', '#94553c', '#b46c3e', '#d28a44', '#eaac54', '#f8ce74', '#ffeaa8'];
const LA_POOL_COOL = ['#2b2342', '#8c5674', '#c47482', '#9a5a80', '#64487c', '#3f406f', '#2b3563', '#222b54'];
const LA_POOL_WARM = ['#3a2236', '#94524e', '#c87a50', '#96525c', '#623f66', '#413762', '#2e2f58', '#252849'];

function laHash(a, b) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function laNoise(x, y) {
  const xi = floor(x), yi = floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  return lsLerp(
    lsLerp(laHash(xi, yi), laHash(xi + 1, yi), fx),
    lsLerp(laHash(xi, yi + 1), laHash(xi + 1, yi + 1), fx), fy);
}

// 石行从近到远排，近处一行 16px，远处不低于 3px，否则石缝会糊成一片灰。
function laStoneRows() {
  const rows = [], rng = createRng(9107);
  for (let y = LA_GROUND_BOT, ri = 0; y > LA_GROUND_TOP; ri++) {
    const h = max(3, round(LA_GROUND_SPAN * laUForY(y) * 0.07));
    const cuts = ri % 2 ? [-72, -60, 0, 60, 72] : [-72, -60, -31, 30, 60, 72];
    for (const s of [-1, 1]) {
      let x = 72 + rng.R(12, 50);
      while (x < 384) { cuts.push(s * x); x += rng.R(34, 60); }
      cuts.push(s * 398, s * 440, s * 6000);
    }
    cuts.sort((a, b) => a - b);
    rows.push({ y0: y - h, y1: y, ri, cuts });
    y -= h;
  }
  return rows;
}

// 灯光两张图：light 是地上的光池，gleam 是湿石板映出的竖向灯影。
function laStreetLight(lamps, carried) {
  const W = 960, H = LA_GROUND_BOT - LA_GROUND_TOP;
  const light = new Float32Array(W * H), gleam = new Float32Array(W * H), carry = new Float32Array(W * H);
  const pool = (x, y, rx, ry, a, to = light) => {
    const xa = max(0, floor(x - rx * 1.7)), xb = min(W - 1, Math.ceil(x + rx * 1.7));
    const ya = max(0, floor(y - ry * 1.7 - LA_GROUND_TOP)), yb = min(H - 1, Math.ceil(y + ry * 1.7 - LA_GROUND_TOP));
    for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) {
      const d2 = ((xx - x) / rx) ** 2 + ((yy + LA_GROUND_TOP - y) / ry) ** 2;
      if (d2 < 2.9) to[yy * W + xx] += a * (Math.exp(-1.6 * d2) - 0.0097);
    }
  };
  const streak = (x, y0, y1, w, a, id) => {
    for (let yy = max(LA_GROUND_TOP, round(y0)); yy < min(LA_GROUND_BOT, y1); yy++) {
      const t = (yy - y0) / (y1 - y0), step = yy > 300 ? yy >> 1 : yy;
      const fade = pow(1 - t, 1.15) * clamp(t * 7 + 0.35);
      const half = w * 0.5 * (1 - 0.3 * t) * (0.5 + 0.72 * laHash(step, id));
      const cx = x + (laHash(step, id + 71) - 0.5) * w * 0.34;
      const amp = a * fade * (laHash(step, id + 37) < 0.24 ? 0.22 : 1);
      for (let xx = max(0, Math.ceil(cx - half)); xx <= min(W - 1, cx + half); xx++) {
        gleam[(yy - LA_GROUND_TOP) * W + xx] += amp * (1 - 0.55 * abs(xx - cx) / max(1, half));
      }
    }
  };
  lamps.forEach((l, i) => {
    if (l.layer === 'paifang') return;
    const u = abs(l.x - 480) / 393, foot = LA_HORIZON_Y + LA_GROUND_SPAN * u;
    pool(l.x - l.side * 20 * u, foot, 92 * u + 12, 29 * u + 4, 0.62);
    streak(l.x - l.side * 4 * u, foot + 1, foot + 84 * u + 12, 14 * u + 4, 0.82, 100 + i * 11);
  });
  pool(480, 226, 130, 24, 0.86);
  pool(480, 266, 92, 70, 0.4);
  streak(408, 222, 270, 27, 0.6, 3);
  streak(480, 222, 306, 78, 0.86, 5);
  streak(552, 222, 270, 27, 0.6, 7);
  pool(LANTERN_ENTRY.x - 24, 396, 178, 50, 0.84);
  pool(LANTERN_TASSEL_LAMP.x + 14, 408, 136, 40, 0.78);
  pool(480, 330, 270, 76, 0.44);
  LANTERN_WORDS.forEach(([, wx], i) => streak(wx, 312, 438, 23, 0.72, 21 + i * 13));
  for (const p of carried) pool(p.x, p.y, 34 * p.u + 9, 9 * p.u + 3, 0.95, carry);
  return { light, gleam, carry };
}

function laBuildPuddles() {
  const mask = sheet(960, 540), inner = sheet(960, 540), cool = sheet(960, 540), warm = sheet(960, 540);
  const puddles = [
    { cx: 436, cy: 286, rx: 38, ry: 8, seed: 3, glow: [[440, 13]] },
    { cx: 546, cy: 324, rx: 50, ry: 10, seed: 11, glow: [[520, 15], [586, 11]] },
    { cx: 462, cy: 386, rx: 64, ry: 12, seed: 21, glow: [[438, 19], [512, 17]] }
  ].map(p => {
    const pts = [], rng = createRng(p.seed * 97), ph1 = rng.R(0, 6), ph2 = rng.R(0, 6);
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * tau;
      const rr = 1 + 0.05 * sin(a * 3 + ph1) + 0.07 * sin(a * 5 + ph2) + 0.05 * cos(a * 8);
      pts.push(round(p.cx + cos(a) * p.rx * rr), round(p.cy + sin(a) * p.ry * rr));
    }
    return { ...p, pts };
  });
  const rim = [];
  for (const p of puddles) {
    poly(mask, p.pts, '#ffffff');
    const x0 = p.cx - p.rx - 14, y0 = p.cy - p.ry - 5, w = p.rx * 2 + 28, h = p.ry * 2 + 10;
    for (let yy = y0; yy < y0 + h; yy++) for (let xx = x0; xx < x0 + w; xx++) {
      const ny = clamp((yy - p.cy + p.ry) / (p.ry * 2));
      const f = clamp(ny * 6.6 + (laNoise(xx / 15, yy / 1.6 + p.seed) - 0.5) * 1.9 + lsBayer(xx, yy) - 0.5, 0, 7);
      dot(cool, xx, yy, LA_POOL_COOL[floor(f)]);
      dot(warm, xx, yy, LA_POOL_WARM[floor(f)]);
    }
    // 倒影沿字灯正下方拉长，每行断开、宽窄不一，和石板上的灯影接得上。
    for (const [gx, gw] of p.glow) for (let yy = p.cy - p.ry; yy <= p.cy + p.ry; yy++) {
      if (laHash(yy, gx) < 0.26) continue;
      const half = gw * 0.5 * (0.35 + 0.75 * laHash(yy, gx + 5)), cx = gx + (laHash(yy, gx + 9) - 0.5) * 5;
      for (let xx = Math.ceil(cx - half); xx <= cx + half; xx++) {
        const d = abs(xx - cx) / half;
        dot(warm, xx, yy, d < 0.4 ? '#fff0b6' : d < 0.74 ? '#ffc65c' : '#e0813e');
        if (d < 0.6) dot(cool, xx, yy, '#d08a7c');
      }
    }
    const img = mask.getImageData(x0, y0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img[(y * w + x) * 4 + 3] > 127;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) rim.push([x0 + x, y0 + y, 0]);
      else if (!on(x, y + 1)) rim.push([x0 + x, y0 + y, 1]);
      else dot(inner, x0 + x, y0 + y, '#ffffff');
    }
  }
  return { puddles, mask, inner, cool, warm, rim };
}

function laBuildGround(lamps, carried) {
  const W = 960, H = LA_GROUND_BOT - LA_GROUND_TOP;
  const ground = sheet(960, 540), groundWarm = sheet(960, 540);
  const wet = laBuildPuddles(), { light, gleam, carry } = laStreetLight(lamps, carried);
  const coolPal = LA_STONE_COOL.map(lpHex), warmPal = LA_STONE_WARM.map(lpHex);
  const coolImg = ground.createImageData(W, H), warmImg = groundWarm.createImageData(W, H);
  const put = (img, i, rgb) => { img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255; };

  for (const row of laStoneRows()) {
    const rowH = row.y1 - row.y0;
    for (let y = max(row.y0, LA_GROUND_TOP); y < row.y1; y++) {
      const u = (y + 0.5 - LA_HORIZON_Y) / LA_GROUND_SPAN, near = clamp((y - LA_GROUND_TOP) / 220);
      const joint = y === row.y1 - 1, lip = y === row.y0;
      let k = 0;
      for (let x = 0; x < W; x++) {
        const off = (x + 0.5 - 480) / u;
        while (k < row.cuts.length - 2 && off >= row.cuts[k + 1]) k++;
        const inStone = (off - row.cuts[k]) * u;
        const lane = abs(row.cuts[k] + row.cuts[k + 1]) < 124 && abs(off) < 60, curb = abs(off) > 60 && abs(off) < 72;
        const tone = laHash(k * 7 + row.ri * 131, 17), grit = laHash(x, y);
        const shine = smooth(clamp((laNoise(x / 44, y / 8) - 0.46) * 3.4));
        const seam = (joint || inStone < 1) && grit > 0.07;

        let rel = (tone - 0.5) * 1.35 + (lane ? 0.42 : 0) + (curb ? -0.45 : 0);
        if (lip && !seam) rel += 0.62;
        else if (rowH > 5 && y === row.y0 + 1 && grit > 0.55) rel += 0.3;
        if (inStone >= 1 && inStone < 2 && rowH > 4) rel += 0.28;
        if (rowH > 7 && y > row.y1 - 4) rel -= 0.24;
        if (grit < 0.035) rel -= 0.8; else if (grit > 0.975) rel += 0.6;
        if (rowH > 9 && tone > 0.86 && abs(inStone - 9 - (y - row.y0) * 0.9 - 2 * laHash(y, k)) < 0.6) rel -= 1.1;
        if (seam) rel -= 1.7;
        rel -= 1.5 * smooth(clamp((abs(off) - 372) / 40));
        for (const p of wet.puddles) {
          const d = hypot((x - p.cx) / (p.rx * 1.22), (y - p.cy) / (p.ry * 1.5));
          if (d < 1) rel -= 0.85 * (1 - d) + 0.35;
        }

        const dash = laHash((x + ((y * 5) & 7)) >> 3, y) > 0.56 ? 1 : 0.25;
        const thr = lsBayer(x, y) - 0.5, i = (y - LA_GROUND_TOP) * W + x;
        const dusk = Math.exp(-(((x - 480) / (84 + 250 * near)) ** 2)) * (2.7 * (1 - near) ** 1.6 + 0.35);
        const cv = 2.75 + 1.1 * (1 - near) ** 2 + dusk + rel + shine * dash * (0.75 + dusk * 0.42);
        const lit = min(1.25, light[i]), gl = min(1.3, gleam[i]);
        const wv = 2.35 + rel * (0.8 + lit * 0.3) + lit * 4.7 + carry[i] * 1.4 + shine * dash * (0.35 + lit * 1.5) + gl * (seam ? 1.5 : 3.9) * (0.72 + shine * 0.5);
        // 行人手里的灯一直亮着，石板未受檐灯时也有几小片暖光。
        const own = carry[i] > 0.12 + lsBayer(x + 1, y + 2) * 0.42;
        put(coolImg, i * 4, own ? warmPal[clamp(round(2.6 + rel * 0.8 + carry[i] * 3.4 + thr), 0, 8)] : coolPal[clamp(round(cv + thr), 0, coolPal.length - 1)]);
        put(warmImg, i * 4, warmPal[clamp(round(wv + thr), 0, warmPal.length - 1)]);
      }
    }
  }
  ground.putImageData(coolImg, 0, LA_GROUND_TOP);
  groundWarm.putImageData(warmImg, 0, LA_GROUND_TOP);

  // 远端几行压进牌坊脚下的暮色，不露出一条直边。
  lsScan(ground, [-20, 209, 980, 209, 980, 216, -20, 216], (xx, yy) => lsBayer(xx, yy) < (216 - yy) * 0.13 ? '#2c2440' : null);
  lsScan(groundWarm, [-20, 209, 980, 209, 980, 216, -20, 216], (xx, yy) => lsBayer(xx, yy) < (216 - yy) * 0.13 ? '#4a2c38' : null);

  const grng = createRng(5588);
  for (let i = 0; i < 120; i++) {
    const gx = round(grng.R(108, 330)), gy = round(grng.R(404, 424));
    dot(ground, gx, gy, grng.rand() < 0.5 ? '#b98a3a' : '#8c642e');
    dot(groundWarm, gx, gy, '#f4c862');
    if (i % 9 === 0) { line(ground, gx, gy, gx + 3, gy - 1, '#a67c34', 1); line(groundWarm, gx, gy, gx + 3, gy - 1, '#ffd878', 1); }
  }

  ground.drawImage(laClipTo(wet.cool, wet.mask), 0, 0);
  groundWarm.drawImage(laClipTo(wet.warm, wet.mask), 0, 0);
  for (const [x, y, low] of wet.rim) {
    if (low) { if (laHash(x >> 2, y) > 0.3) { dot(ground, x, y, '#b87888'); dot(groundWarm, x, y, '#ffcf80'); } }
    else { dot(ground, x, y, '#15132a'); dot(groundWarm, x, y, '#1f1528'); }
  }
  return { ground, groundWarm, puddleMask: wet.mask, puddleInner: wet.inner, puddleCool: wet.cool, puddleWarm: wet.warm, puddles: wet.puddles };
}

function laClipTo(src, mask) {
  const c = sheet(960, 540);
  c.drawImage(src.canvas, 0, 0);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(mask.canvas, 0, 0);
  return c.canvas;
}

/* ── 牌楼（四柱三间三楼，正脊宽平、彩绘梁枋、描金「丰年」匾、抱鼓石） ── */
function laPaintGlyph(c, rows, x0, y0, col, shadowCol) {
  x0 = round(x0); y0 = round(y0);
  if (shadowCol) {
    for (let r = 0; r < rows.length; r++)
      for (let k = 0; k < rows[r].length; k++)
        if (rows[r][k] === '#') dot(c, x0 + k + 1, y0 + r + 1, shadowCol);
  }
  for (let r = 0; r < rows.length; r++)
    for (let k = 0; k < rows[r].length; k++)
      if (rows[r][k] === '#') dot(c, x0 + k, y0 + r, col);
}

function laBuildPaifang() {
  const paifang = sheet(960, 540), paifangLit = sheet(960, 540);
  const c = paifang, g = paifangLit;
  const baseY = 224, cols = [386, 430, 530, 574];

  // 0) 三间门洞内的街尾深处暖雾与灯火（画在牌楼背侧，透过门洞可见）
  for (const [x0, x1, y0] of [[390, 426, 199], [434, 526, 201], [534, 570, 199]]) {
    lsScan(c, [x0, y0, x1, y0, x1, baseY, x0, baseY], (xx, yy) => {
      const ny = (yy - y0) / (baseY - y0);
      return ny < 0.35 ? '#2c203c' : ny < 0.75 ? '#3a2840' : '#4e3244';
    });
    lsScan(g, [x0, y0, x1, y0, x1, baseY, x0, baseY], (xx, yy) => {
      const nx = (xx - x0) / (x1 - x0), ny = (yy - y0) / (baseY - y0);
      const d = hypot((nx - 0.5) * 0.85, (ny - 0.82) * 0.95);
      // 门内深处透出暖灯色阶（醇厚蜂蜜琥珀金，配深紫红木棂格对比清晰、不泛奶白）
      return lsRamp(['#321e36', '#5c303c', '#944a34', '#cc7c3c', '#eea648', '#f8c96c'], clamp(1.12 - d * 1.5));
    });
    // 深处灯影点点（排在木棂格之前画，让棂格自然遮挡灯点形成前后景）
    for (let i = 0; i < 8; i++) {
      const lx = round(x0 + 4 + ((i * 13) % max(6, x1 - x0 - 8))), ly = round(y0 + 7 + (i * 7) % max(6, baseY - y0 - 11));
      dot(g, lx, ly, i % 2 ? '#fff0b8' : '#ffb054');
      dot(g, lx, ly + 1, '#e07834');
    }
    // 门扇木棂格（深紫檀木色竖棂与横档压在灯光之上，呈现透过门格看见内街灯火的层次）
    for (let xx = x0 + 4; xx < x1 - 2; xx += 5) rect(g, xx, y0 + 3, 1, baseY - y0 - 3, '#462430');
    rect(g, x0 + 1, y0 + 9, x1 - x0 - 2, 1, '#462430');
    rect(g, x0 + 1, y0 + 17, x1 - x0 - 2, 1, '#462430');
    rect(g, x0, y0, x1 - x0, 2, '#2c1826');
  }
  // 四柱迎光面的暖红高光（严格落在纯红柱身 x∈[cx-4,cx+3]、y∈[182,216] 内，不碰额枋彩绘与「丰年」匾）
  for (const cx of cols) {
    rect(g, cx - 2, 182, 2, baseY - 182 - 8, '#c83424');
    rect(g, cx - 1, 182, 1, baseY - 182 - 8, '#f06440');
  }

  // 1) 次间左右楼顶（宽脊缓坡，先画在底层）
  lsRoofQuad(c, [366, 172], [424, 172], [352, 187], [444, 187], { sag: 2, hornL: 7, hornR: 2, cols: 20, uy: 5, ridgeH: 3, sagR: 0.4 });
  lsRoofQuad(c, [536, 172], [594, 172], [516, 187], [608, 187], { sag: 2, hornL: 2, hornR: 7, cols: 20, uy: 5, ridgeH: 3, sagR: 0.4 });

  // 2) 四柱朱漆柱身（从平板枋后一直落到抱鼓石）
  for (const cx of cols) {
    rect(c, cx - 4, 182, 8, baseY - 182 - 6, '#2c080c');
    rect(c, cx - 3, 182, 6, baseY - 182 - 6, LP.redDark);
    rect(c, cx - 1, 182, 3, baseY - 182 - 6, LP.red);
    rect(c, cx - 1, 182, 1, baseY - 182 - 6, '#dc4430');
    rect(c, cx + 2, 182, 1, baseY - 182 - 6, '#7c1618');
  }

  // 3) 次间平板枋与小额枋、雀替
  for (const [bx0, bx1] of [[380, 432], [528, 580]]) {
    rect(c, bx0, 189, bx1 - bx0, 6, LP.redDeep);
    rect(c, bx0, 189, bx1 - bx0, 1, LP.goldLit);
    rect(c, bx0, 193, bx1 - bx0, 1, LP.gold);
    lsBeamQuad(c, [bx0, 195, bx1, 195, bx1, 200, bx0, 200], { segs: 4, large: false });
  }
  // 雀替（梁下雕花托木）
  for (const cx of cols) {
    for (const sd of [-1, 1]) {
      if ((cx === 386 && sd < 0) || (cx === 574 && sd > 0)) continue;
      poly(c, [cx + sd * 3, 200, cx + sd * 11, 200, cx + sd * 3, 205], '#4e1a16');
      dot(c, cx + sd * 5, 201, LP.goldLit); dot(c, cx + sd * 7, 200, LP.tealLit);
    }
  }

  // 4) 明间大额枋与平板枋（贯通四柱）
  lsBeamQuad(c, [380, 188, 580, 188, 580, 197, 380, 197], { segs: 14, large: true });
  rect(c, 378, 183, 204, 5, LP.redDeep);
  rect(c, 378, 183, 204, 1, '#f4c45c');
  rect(c, 378, 186, 204, 1, '#b8842c');
  // 大额枋下雀替
  for (const cx of [386, 430, 530, 574]) {
    for (const sd of [-1, 1]) {
      if ((cx === 386 && sd < 0) || (cx === 574 && sd > 0)) continue;
      poly(c, [cx + sd * 3, 197, cx + sd * 12, 197, cx + sd * 3, 203], '#3c1412');
      dot(c, cx + sd * 5, 199, '#e6b44a'); dot(c, cx + sd * 8, 198, '#437a66');
    }
  }

  // 5) 明间斗拱与垫拱板（封满檐下空间并做青绿描金彩绘）
  rect(c, 394, 164, 172, 19, '#18282e');
  for (let px = 398; px < 560; px += 12) {
    rect(c, px, 166, 8, 8, (px >> 2) % 2 ? '#23444a' : '#3c2028');
    dot(c, px + 4, 169, '#c89c3c');
  }
  lsDougongRow(c, 394, 566, 174, 9, { step: 11 });
  // 次间斗拱
  lsDougongRow(c, 358, 426, 184, 6, { step: 10 });
  lsDougongRow(c, 534, 602, 184, 6, { step: 10 });

  // 6) 中央明间大顶（宽正脊 + 四角垂脊 + 宝顶）
  lsRoofQuad(c, [426, 143], [534, 143], [392, 161], [568, 161], { sag: 2.5, hornL: 8, hornR: 8, cols: 38, uy: 6, ridgeH: 4, sagR: 0.5 });
  for (const [a, b] of [[[426, 144], [395, 159]], [[534, 144], [565, 159]]]) {
    line(c, a[0], a[1], b[0], b[1], '#151c30', 3);
    line(c, a[0], a[1] - 1, b[0], b[1] - 1, '#7c90bc', 1);
    dot(c, round(lsLerp(a[0], b[0], 0.45)), round(lsLerp(a[1], b[1], 0.45)) - 2, '#e8bc54');
    dot(c, round(lsLerp(a[0], b[0], 0.68)), round(lsLerp(a[1], b[1], 0.68)) - 2, '#d8a444');
  }
  // 宝顶火珠
  poly(c, [475, 141, 485, 141, 483, 136, 477, 136], '#8c5c1c');
  rect(c, 477, 136, 6, 1, '#f4c45c');
  oval(c, 480, 133, 3, 3, '#e6b44a');
  dot(c, 479, 132, '#fff0b0', 2);

  // 7) 匾额「丰年」（紫檀地双层描金框，阴刻投影立体金字）
  rect(c, 451, 179, 58, 22, '#2c180c');
  rect(c, 452, 180, 56, 20, '#e8b84c');
  rect(c, 453, 181, 54, 18, '#9c6c24');
  rect(c, 454, 182, 52, 16, '#141226');
  // 框内细金纹上下栏
  for (let xx = 456; xx < 504; xx += 4) { dot(c, xx, 183, '#b88c38'); dot(c, xx, 196, '#8c6428'); }
  laPaintGlyph(c, LANTERN_PLAQUE_GLYPHS['丰'], 464, 183, '#ffe082', '#5c3810');
  laPaintGlyph(c, LANTERN_PLAQUE_GLYPHS['年'], 485, 183, '#ffe082', '#5c3810');

  // 柱身金箍
  for (const cx of cols) {
    rect(c, cx - 3, 202, 6, 2, '#c89434');
    rect(c, cx - 3, 213, 6, 2, '#b8842c');
  }
  // 8) 抱鼓石夹杆石（稳立地面 y=224）
  for (const cx of cols) {
    rect(c, cx - 8, baseY - 7, 16, 7, '#22263c');
    rect(c, cx - 8, baseY - 7, 16, 2, '#525c80');
    rect(c, cx - 6, baseY - 5, 12, 4, '#3a4260');
    oval(c, cx, baseY - 8, 5, 5, '#3e4868');
    oval(c, cx - 1, baseY - 9, 4, 4, '#6e7ea6');
    dot(c, cx - 2, baseY - 10, '#b4c2e2', 2);
    rect(c, cx - 9, baseY - 1, 18, 1, '#141828');
  }

  return { paifang, paifangLit, layerInfoPaifang: { d: -0.07, base: baseY } };
}

/* ── 侧街木楼开间（一点透视连续铺面 + 2px 实木窗棂 + 腰檐平座） ── */
function laQuadOrdered(pA, pB) {
  // pA, pB 为 [top, bot] 两点；按屏幕 x 排成 [TL, TR, BR, BL]
  if (pA[0][0] <= pB[0][0]) return [pA[0][0], pA[0][1], pB[0][0], pB[0][1], pB[1][0], pB[1][1], pA[1][0], pA[1][1]];
  return [pB[0][0], pB[0][1], pA[0][0], pA[0][1], pA[1][0], pA[1][1], pB[1][0], pB[1][1]];
}
function laWallQuad(xOff, hT, hB, uA, uB) {
  return laQuadOrdered(
    [laPt(xOff, hT, uA), laPt(xOff, hB, uA)],
    [laPt(xOff, hT, uB), laPt(xOff, hB, uB)]
  );
}

function laPaintDoorBay(baseC, litC, latC, xOff, uA, uB, hTop, seed) {
  const q = laWallQuad(xOff, hTop, 0.08, uA, uB);
  // 门内暗室
  lsScan(baseC, q, '#1b0d12');
  // 半卷竹帘（上部 18% 垂下竹帘，横丝细点）
  const qBlind = lsSubQuad(q, 0.06, 0, 0.94, 0.20);
  lsScan(baseC, qBlind, (xx, yy) => (yy % 2 ? '#6e5232' : '#4c3622'));
  lsScan(latC, qBlind, (xx, yy) => (yy % 2 ? '#7e603c' : '#543c26'));
  // 室内暖光（烛火从屋内深处照出，非死白）
  lsScan(litC, q, (xx, yy) => {
    const [xL, yT, xR] = [q[0], q[1], q[2]];
    const nx = (xx - min(xL, xR)) / max(1, abs(xR - xL)), ny = (yy - yT) / max(1, q[5] - yT);
    const d = hypot(nx - 0.5, ny - 0.62);
    if (ny < 0.22) return yy % 2 ? '#b8783a' : '#7a4824';
    return d < 0.32 ? '#ffca68' : d < 0.6 ? '#ee9a3c' : '#c06c28';
  });
  // 屋内柜枱剪影与货架瓶罐轮廓（在 base 与 lit 都画，让门洞有生活层次）
  const [cL, cT, cR, cB] = [
    lsQuadPt(q, 0.12, 0.66)[0], lsQuadPt(q, 0.12, 0.66)[1],
    lsQuadPt(q, 0.88, 0.66)[0], lsQuadPt(q, 0.88, 1.0)[1]
  ];
  const yCount = round(lsLerp(lsQuadPt(q, 0, 0.7)[1], lsQuadPt(q, 1, 0.7)[1], 0.5));
  for (const cc of [baseC, litC]) {
    poly(cc, [q[0] + 3, yCount, q[2] - 3, yCount, q[4] - 2, q[5], q[6] + 2, q[7]], cc === baseC ? '#2c1614' : '#7c421e');
  }
  // 门内货架剪影
  for (let i = 0; i < 3; i++) {
    const p = lsQuadPt(q, 0.24 + i * 0.26, 0.45);
    rect(litC, round(p[0]) - 2, round(p[1]) - 4, 4, 5, '#8c4820');
    rect(baseC, round(p[0]) - 2, round(p[1]) - 4, 4, 5, '#3a1c14');
  }
  // 门框：左右 3px 朱漆门框 + 上槛 + 高门槛（全画在 latC 与 baseC，中间保持透明让室内暖光透出）
  for (const c of [baseC, latC]) {
    line(c, q[0], q[1], q[6], q[7], '#4c1416', 3);
    line(c, q[2], q[3], q[4], q[5], '#4c1416', 3);
    line(c, q[0], q[1], q[2], q[3], '#3c1012', 4);
    // 门槛
    line(c, q[6], q[7] - 1, q[4], q[5] - 1, '#7c341e', 3);
  }
  line(latC, q[0] - 1, q[1], q[6] - 1, q[7], '#b83828', 1);
  line(latC, q[2] + 1, q[3], q[4] + 1, q[5], '#c43c2a', 1);
  // 一扇半开木门扇（贴在靠外一侧 22% 宽，木拼板 + 铜铺首）
  const leaf = lsSubQuad(q, 0.03, 0.2, 0.25, 0.98);
  lsScan(baseC, leaf, (xx, yy) => ((xx + yy) % 4 === 0 ? '#4e2218' : '#5e2a1c'));
  lsScan(latC, leaf, (xx, yy) => ((xx + yy) % 4 === 0 ? '#5e2a1e' : '#743422'));
  const kp = lsQuadPt(q, 0.19, 0.52);
  dot(latC, kp[0], kp[1], '#e6b44a', 2); dot(baseC, kp[0], kp[1], '#b8842c', 2);
}

// 檐灯和门窗把木墙照暖，离灯越远越稀；柱子单独上色，这里要让开。
function laWashWall(litC, xOff, hT, hB, bay, glows, cols, pal) {
  const span = cols.map(u => [laPt(xOff, 0, u)[0], max(3, round(6.4 * u)) * 0.5 + 1.5]);
  lsScan(litC, laWallQuad(xOff, hT, hB, bay.u0, bay.u1), (xx, yy) => {
    for (const [cx, half] of span) if (abs(xx - cx) <= half) return null;
    let g = 0.1;
    for (const [gx, gy, r] of glows) g += 0.95 * Math.exp(-(((xx - gx) / r) ** 2 + ((yy - gy) / (r * 1.15)) ** 2) * 1.5);
    const i = floor(min(0.999, g) * pal.length + lsBayer(xx, yy) - 0.35 - (yy % 5 === 0 ? 0.9 : 0));
    return i < 0 ? null : pal[min(pal.length - 1, i)];
  });
}

function laPaintWindowBay(baseC, litC, latC, xOff, uA, uB, hT, hB, nV, nH, hFloor = 0.08) {
  // 窗间木板墙底
  lsScan(baseC, laWallQuad(xOff, hT + 0.08, hB - 0.08, uA, uB), '#361c1e');
  const q = laWallQuad(xOff, hT, hB, uA, uB);
  lsWinQuad(baseC, litC, latC, q, { barsV: nV, barsH: nH });
  // 窗下槛墙木板纹
  lsScan(baseC, laWallQuad(xOff, hB - 0.03, hFloor, uA, uB), (xx, yy) => (yy % 4 === 0 ? '#241216' : '#3a1e20'));
}

function laDrawColumn(baseC, latC, xOff, uCol, hTop, warmSide) {
  const [cx, yg] = laPt(xOff, 0, uCol);
  const yt = laPt(xOff, hTop, uCol)[1];
  const cw = max(3, round(6.4 * uCol));
  const x0 = cx - (cw >> 1);
  // 石墩柱础
  const ph = max(3, round(5 * uCol));
  rect(baseC, x0 - 2, yg - ph, cw + 4, ph, '#2b2e46');
  rect(baseC, x0 - 2, yg - ph, cw + 4, 2, '#525878');
  rect(baseC, x0 - 2, yg - ph, cw + 4, 1, '#7c84a6');
  rect(latC, x0 - 2, yg - ph, cw + 4, ph, '#2e314a');
  rect(latC, x0 - 2, yg - ph, cw + 4, 1, '#666e90');
  // 朱漆柱三段色阶 + 暗描边
  const yTopCol = yt - 2, hCol = yg - ph - yTopCol;
  rect(baseC, x0 - 1, yTopCol, cw + 2, hCol, '#2e0a0e');
  rect(baseC, x0, yTopCol, cw, hCol, LP.redDark);
  rect(baseC, x0 + (warmSide > 0 ? cw - 2 : 1), yTopCol, max(1, cw - 3), hCol, LP.red);
  rect(baseC, x0 + (warmSide > 0 ? cw - 1 : 1), yTopCol + 2, 1, hCol - 4, '#d84430');
  // 柱头金箍
  rect(latC, x0, yTopCol + 2, cw, 2, '#b8842c');
}

// 檐底望板：椽子一明一暗，灯光从下往上照。
const laSoffitGlow = (xx, yy) => xx % 4 === 0 ? '#6e3020' : lsBayer(xx, yy) < 0.4 ? '#c8743a' : xx % 4 === 1 ? '#a64e28' : '#b86030';

function laPaintRoofAndEave(baseC, litC, latC, bay) {
  const { side, u0, u1, kind } = bay;
  const hE = bay.hE, xOffE = side * LA_XOFF_E, xOffR = side * LA_XOFF_R;
  const [uL, uR] = side < 0 ? [u1, u0] : [u0, u1];
  const rL = laPt(xOffR, bay.hR, uL), rR = laPt(xOffR, bay.hR, uR);
  const eL = laPt(xOffE, hE, uL), eR = laPt(xOffE, hE, uR);
  const wL = laPt(side * LA_XOFF_C, hE - 0.07, uL), wR = laPt(side * LA_XOFF_C, hE - 0.07, uR);

  // 檐底望板（soffit：檐尖连回墙面，彻底封死墙与檐之间的天空）
  const soffit = [eL[0], eL[1], eR[0], eR[1], wR[0], wR[1], wL[0], wL[1]];
  lsScan(baseC, soffit, '#1c1018');
  // 椽子端头排点（沿檐口平行线排布）
  const nRafters = max(8, round(abs(eR[0] - eL[0]) / 4));
  for (let i = 0; i <= nRafters; i++) {
    const f = i / nRafters;
    const ex = round(lsLerp(eL[0], eR[0], f)), ey = round(lsLerp(eL[1], eR[1], f));
    const wx = round(lsLerp(wL[0], wR[0], f)), wy = round(lsLerp(wL[1], wR[1], f));
    line(baseC, ex, ey + 2, round(lsLerp(ex, wx, 0.75)), round(lsLerp(ey, wy, 0.75)), i % 2 ? '#4e261e' : '#6e3426', 1);
    dot(baseC, ex + (wx > ex ? 1 : -1), ey + 3, '#8a4a32');
  }

  // 屋面瓦顶（内置正脊鸱吻、叠瓦横垄、筒瓦垄、瓦当滴水）
  lsRoofQuad(baseC, rL, rR, eL, eR, {
    sag: 2.0, hornL: 4, hornR: 4, sagR: 0.5, ridgeH: max(3, round(4 * ((u0 + u1) * 0.5))),
    cols: max(12, round(abs(eR[0] - eL[0]) / 6)), uy: 4
  });
  // 点亮后在檐底沿和筒瓦上叠一层暖灯反照色带（latC 不盖屋面细节）
  const warmBand = [eL[0], eL[1] + 1, eR[0], eR[1] + 1, wR[0], wR[1] - 2, wL[0], wL[1] - 2];
  lsScan(litC, warmBand, laSoffitGlow);
  // 檐下斗拱沿透视线排布（不拉水平假斗拱）
  const spanPx = abs(wR[0] - wL[0]);
  const nDG = max(3, round(spanPx / 13));
  for (let i = 0; i <= nDG; i++) {
    const uu = lsLerp(uL, uR, i / nDG);
    const p = laPt(side * (LA_XOFF_C - 4), hE - 0.22, uu);
    const px = round(p[0]), py = round(p[1]), s = uu > 0.7 ? 2 : 1;
    for (const c of [baseC, latC]) {
      rect(c, px - 2 * s, py, 5 * s - 1, s * 2, '#8c3024');
      rect(c, px - s, py - s, 3 * s, s, '#c83e2a');
      dot(c, px, py - s * 2, '#e6b44a', s);
      dot(c, px - 2 * s, py, '#3c6862');
    }
  }
}

function laPaintBay(layers, bay) {
  const { side, u0, u1, kind, layer } = bay;
  const { b: baseC, l: litC, a: latC } = layers[layer];
  const xOff = side * LA_XOFF_C;
  const spanPx = abs(laPt(xOff, 0, u0)[0] - laPt(xOff, 0, u1)[0]);
  const nWash = kind === 'hall' ? (spanPx >= 120 ? 3 : spanPx >= 52 ? 2 : 1) : (spanPx >= 115 ? 3 : 2);
  const wash = (hT, hB, hGlow, pal) => {
    const glows = [], cols = [u0 + 0.008, u1 - 0.015];
    for (let i = 0; i < nWash; i++) {
      const u = lsLerp(u0, u1, (i + 0.5) / nWash), p = laPt(xOff, hGlow, u);
      glows.push([p[0], p[1], 46 * u + 6]);
      if (i) cols.push(lsLerp(u0, u1, i / nWash));
    }
    for (const f of u1 - u0 < 0.1 ? [0.52] : [0.3, 0.72]) {
      const u = lsLerp(u0, u1, f), p = laPt(side * 393, bay.hE - 0.3, u);
      glows.push([p[0], p[1], 50 * u + 6]);
    }
    laWashWall(litC, xOff, hT, hB, bay, glows, cols, pal);
  };

  if (kind === 'hall') {
    // 单层铺面：木板壁 + 门窗 + 旋子额枋 + 屋面
    lsScan(baseC, laWallQuad(xOff, 1.84, 0, u0, u1), (xx, yy) => (yy % 5 === 0 ? '#261316' : '#3a1e20'));
    wash(1.84, 0.08, 0.9, ['#4a2422', '#642f24', '#843f26', '#a4552c', '#c06c34']);
    const nSub = spanPx >= 120 ? 3 : spanPx >= 52 ? 2 : 1;
    for (let i = 0; i < nSub; i++) {
      const ua = lsLerp(u0, u1, i / nSub), ub = lsLerp(u0, u1, (i + 1) / nSub);
      const isDoor = nSub === 1 || i === (nSub >> 1);
      if (isDoor) laPaintDoorBay(baseC, litC, latC, xOff, lsLerp(ua, ub, 0.14), lsLerp(ua, ub, 0.86), 1.62, 100 + i);
      else laPaintWindowBay(baseC, litC, latC, xOff, lsLerp(ua, ub, 0.14), lsLerp(ua, ub, 0.86), 1.62, 0.42, spanPx > 100 ? 3 : 2, 2);
      if (i > 0) laDrawColumn(baseC, latC, xOff, ua, 1.84, -side);
    }
    // 石阶沿墙根
    lsScan(baseC, laWallQuad(xOff + side * 6, 0.08, 0, u0, u1), '#2c3048');
    // 额枋彩绘
    lsBeamQuad(baseC, laWallQuad(xOff, 1.88, 2.02, u0, u1), { segs: max(4, round(spanPx / 18)), large: spanPx > 100 });
    laPaintRoofAndEave(baseC, litC, latC, bay);
    // 最外近端转角封边柱
    if (bay.k === 3) laDrawColumn(baseC, latC, xOff, u1 - 0.015, 2.04, -side);
  } else {
    // 二层酒楼：一层铺面 + 腰檐 + 平座栏杆 + 二层槛窗 + 斗拱大屋面
    lsScan(baseC, laWallQuad(xOff, 1.86, 0, u0, u1), (xx, yy) => (yy % 5 === 0 ? '#241216' : '#381d1f'));
    lsScan(baseC, laWallQuad(xOff, 3.52, 2.2, u0, u1), (xx, yy) => {
      const shade = yy > laPt(xOff, 3.3, (u0 + u1) * 0.5)[1] ? '#3c2c38' : '#4e3a46';
      return (yy % 11 === 0) ? '#382834' : shade;
    });
    wash(1.84, 0.08, 0.9, ['#4a2422', '#642f24', '#843f26', '#a4552c', '#c06c34']);
    wash(3.36, 2.44, 2.9, ['#5c3a40', '#7a4a42', '#9c6244', '#bc7c4a']);
    const nSub = spanPx >= 115 ? 3 : 2;
    for (let i = 0; i < nSub; i++) {
      const ua = lsLerp(u0, u1, i / nSub), ub = lsLerp(u0, u1, (i + 1) / nSub);
      const isDoor = (i === (nSub >> 1));
      if (isDoor) laPaintDoorBay(baseC, litC, latC, xOff, lsLerp(ua, ub, 0.15), lsLerp(ua, ub, 0.85), 1.66, 200 + i);
      else laPaintWindowBay(baseC, litC, latC, xOff, lsLerp(ua, ub, 0.15), lsLerp(ua, ub, 0.85), 1.66, 0.44, spanPx > 110 ? 3 : 2, 2);
      // 二层槛窗
      laPaintWindowBay(baseC, litC, latC, xOff, lsLerp(ua, ub, 0.14), lsLerp(ua, ub, 0.86), 3.34, 2.50, 3, 2, 2.3);
      if (i > 0) {
        laDrawColumn(baseC, latC, xOff, ua, 1.88, -side);
        // 二层柱
        laDrawColumn(baseC, latC, xOff, ua, 3.54, -side);
      }
    }
    // 额枋彩绘（一层上）
    lsBeamQuad(baseC, laWallQuad(xOff, 1.84, 1.96, u0, u1), { segs: max(4, round(spanPx / 18)) });
    // 腰檐（裙檐：靠墙 h=2.2 → 外挑 h=1.98）
    {
      const [uL, uR] = side < 0 ? [u1, u0] : [u0, u1];
      const rL = laPt(side * LA_XOFF_C, 2.22, uL), rR = laPt(side * LA_XOFF_C, 2.22, uR);
      const eL = laPt(side * 378, 1.98, uL), eR = laPt(side * 378, 1.98, uR);
      lsRoofQuad(baseC, rL, rR, eL, eR, { sag: 1.6, hornL: 3, hornR: 3, cols: max(12, round(abs(eR[0] - eL[0]) / 6)), uy: 4, ridgeH: 2, ridge: false });
      const sof = [eL[0], eL[1], eR[0], eR[1], laPt(side * LA_XOFF_C, 1.94, uR)[0], laPt(side * LA_XOFF_C, 1.94, uR)[1], laPt(side * LA_XOFF_C, 1.94, uL)[0], laPt(side * LA_XOFF_C, 1.94, uL)[1]];
      lsScan(baseC, sof, '#1c1016');
      lsScan(litC, [eL[0], eL[1] + 1, eR[0], eR[1] + 1, laPt(side * LA_XOFF_C, 1.94, uR)[0], laPt(side * LA_XOFF_C, 1.94, uR)[1] - 2, laPt(side * LA_XOFF_C, 1.94, uL)[0], laPt(side * LA_XOFF_C, 1.94, uL)[1] - 2], laSoffitGlow);
    }
    // 平座栏杆（站在腰檐脊上的木栏杆：上下横杆 + 望柱）
    const railBaseQ = laWallQuad(xOff, 2.44, 2.22, u0, u1);
    lsScan(latC, lsSubQuad(railBaseQ, 0, 0.0, 1, 0.25), '#7c3424');
    lsScan(latC, lsSubQuad(railBaseQ, 0, 0.68, 1, 1.0), '#5e261c');
    // 栏杆竖棂（按屏幕整数 x 画 1px 竖杆）
    {
      const xA = min(railBaseQ[0], railBaseQ[2]), xB = max(railBaseQ[0], railBaseQ[2]);
      for (let xx = round(xA); xx <= round(xB); xx += 4) {
        const t = (xx - railBaseQ[0]) / max(1, railBaseQ[2] - railBaseQ[0]);
        const yt = round(lsLerp(railBaseQ[1], railBaseQ[3], t)), yb = round(lsLerp(railBaseQ[7], railBaseQ[5], t));
        rect(latC, xx, yt, 1, yb - yt + 1, '#8c3c28');
        rect(baseC, xx, yt, 1, yb - yt + 1, '#6e2c20');
      }
    }
    // 二层上额枋
    lsBeamQuad(baseC, laWallQuad(xOff, 3.36, 3.52, u0, u1), { segs: max(4, round(spanPx / 18)) });
    laPaintRoofAndEave(baseC, litC, latC, bay);
    if (bay.k === 3) laDrawColumn(baseC, latC, xOff, u1 - 0.015, 3.52, -side);
  }
  // 每进起始边界柱（共享边界只画一次，由近层覆盖远层，保持干净）
  laDrawColumn(baseC, latC, xOff, u0 + 0.008, kind === 'tower' ? 3.52 : 2.02, -side);
}

/* ── 左侧粮摊与右侧灯摊（全部整数像素陈设，落地脚位严格贴合透视地面） ── */
function laBambooPole(c, x0, y0, x1, y1, w = 4) {
  line(c, x0, y0, x1, y1, '#22150e', w + 2);
  line(c, x0, y0, x1, y1, '#5e462a', w);
  line(c, x0 - 1, y0, x1 - 1, y1, '#9c7a4c', 1);
  const len = hypot(x1 - x0, y1 - y0), n = max(2, round(len / 24));
  for (let i = 1; i < n; i++) {
    const f = i / n, nx = round(x0 + (x1 - x0) * f), ny = round(y0 + (y1 - y0) * f);
    rect(c, nx - (w >> 1), ny - 1, w + 1, 2, '#382616');
    dot(c, nx - 1, ny - 1, '#c8a060');
  }
}

function laBuildFrontAndPeople() {
  const front = sheet(960, 540), c = front;
  const lamps = [];
  const banners = [];

  /* ───── 左：庆丰粮摊（x∈[96,304]，摊脚 y=410 落在透视地面上） ───── */
  // 地面接触暗部
  oval(c, 194, 408, 102, 6, 'rgba(8,6,16,0.65)');
  // 摊后两位木柱（后侧略高营造纵深）
  laBambooPole(c, 112, 252, 112, 360, 3);
  laBambooPole(c, 286, 252, 286, 360, 3);

  // 摊主（青布短打、布帽男掌柜，站在柜台之后双脚落地）
  lsPerson(c, 176, 398, 52, { robe: 'blue', view: 'front', hair: 'cap', sash: '#c89634', lightDir: 1 });
  // 摊主手持木斗勺
  rect(c, 192, 352, 6, 4, '#8c5a2c');
  line(c, 192, 353, 184, 358, '#c49650', 1);

  // 柜台柜身（前板 y=368..402，台面后沿 y=356 前沿 y=368）
  poly(c, [104, 356, 282, 356, 288, 368, 98, 368], '#6e3a22');
  poly(c, [108, 358, 278, 358, 282, 366, 104, 366], '#8a4c2c');
  line(c, 100, 368, 286, 368, '#c47c46', 2);
  // 前板朱漆雕花
  rect(c, 98, 369, 190, 33, '#3c1412');
  rect(c, 100, 371, 186, 29, '#6e221a');
  for (let i = 0; i < 3; i++) {
    const px = 105 + i * 62;
    rect(c, px, 374, 54, 22, '#8a5a28');
    rect(c, px + 1, 375, 52, 20, '#4c1614');
    rect(c, px + 3, 377, 48, 16, '#6c201a');
    // 面板金漆团花
    diamond(c, px + 27, 385, 6, '#d8a444');
    diamond(c, px + 27, 385, 3, '#7c241c');
    dot(c, px + 27, 385, '#ffe08c');
  }
  rect(c, 98, 402, 190, 6, '#2c1010');
  line(c, 98, 402, 288, 402, '#7c3c22', 1);

  // 台面陈设：粮斗、粮堆、笸箩红枣、米斗
  lsBarrel(c, 128, 364, 26, 17, 11, null);
  lsMound(c, 128, 348, 11, 8, LP.wheat, 12);
  lsWinnowTray(c, 168, 361, 15, 5, LP.rice, 13);
  lsBarrel(c, 214, 363, 25, 16, 19, null);
  lsMound(c, 214, 348, 10, 7, LP.rice, 21);
  lsBasket(c, 250, 364, 11, 10, LP.date, 31);
  lsBasket(c, 148, 363, 10, 9, LP.rice, 33);
  lsMound(c, 189, 362, 8, 7, LP.millet || LP.wheat, 35);
  // 第二只米升插着木刮板
  rect(c, 118, 344, 2, 9, '#8a542c'); dot(c, 118, 343, '#c89650', 3);
  // 零散谷粒洒在台面上
  for (let i = 0; i < 26; i++) {
    const gx = 120 + ((i * 23) % 110), gy = 359 + ((i * 7) % 6);
    dot(c, gx, gy, i % 2 ? '#f4cc6c' : '#d8a444');
  }

  // 粮摊后方街灯木竿（顶端 x=LANTERN_ROPE_X0=252, y=40 系头顶横绳，避开左上标题；竿身立在后场，红白棚顶自然遮挡中段）
  {
    const px = LANTERN_ROPE_X0, yTop = 40, yBot = 362;
    line(c, px + 2, yBot, px, yTop, '#22100e', 8);
    line(c, px + 2, yBot, px, yTop, '#6a3222', 6);
    line(c, px - 1, yBot, px - 3, yTop, '#a85a3c', 1);
    for (const by of [84, 148, 212, 244]) {
      const bx = round(px + 2 * (1 - (by - yTop) / (yBot - yTop)));
      rect(c, bx - 4, by, 8, 3, '#3a2424');
      dot(c, bx - 3, by, '#d8a444'); dot(c, bx + 1, by, '#d8a444');
    }
    // 杆顶红绸箍、居中金顶珠、木挂栓与向右迎风的金红飘带
    rect(c, px - 4, 46, 8, 6, '#b02420');
    dot(c, px - 3, 47, '#ee4832', 3);
    rect(c, px - 6, 41, 12, 3, '#7c3c22');
    rect(c, px - 2, 34, 5, 5, '#e6b44a');
    rect(c, px - 1, 35, 2, 2, '#fff0b0');
    poly(c, [px + 4, 46, px + 14, 48, px + 24, 55, px + 20, 57, px + 11, 51, px + 3, 51], '#d42c24');
    poly(c, [px + 4, 50, px + 12, 54, px + 16, 63, px + 12, 62, px + 7, 55, px + 3, 54], '#a8201c');
  }
  // 红白麻布条纹布棚（前低后高四坡感，穗边垂花）
  const awnTopY = 250, awnBotY = 272;
  poly(c, [102, awnTopY, 292, awnTopY, 306, awnBotY, 92, awnBotY], '#2c1014');
  // 条纹斜带（沿 x 分段着色）
  for (let sx = 0; sx < 210; sx += 14) {
    const u0 = sx / 210, u1 = min(1, (sx + 14) / 210);
    const xt0 = round(104 + (290 - 104) * u0), xt1 = round(104 + (290 - 104) * u1);
    const xb0 = round(92 + (306 - 92) * u0), xb1 = round(92 + (306 - 92) * u1);
    const col = ((sx / 14) | 0) % 2 ? '#c9b48c' : '#a82c26';
    const colDark = ((sx / 14) | 0) % 2 ? '#a89068' : '#86201c';
    poly(c, [xt0, awnTopY, xt1, awnTopY, xb1, awnBotY, xb0, awnBotY], col);
    poly(c, [xt0, awnTopY, xt0 + 2, awnTopY, xb0 + 2, awnBotY, xb0, awnBotY], colDark);
  }
  // 顶杆与棚布高光折痕
  rect(c, 100, awnTopY - 2, 196, 3, '#3c2016');
  line(c, 102, awnTopY - 2, 294, awnTopY - 2, '#b87c44', 1);
  // 前垂穗边（燕尾小旗边，红白相间）
  for (let sx = 0; sx < 214; sx += 7) {
    const px = 92 + sx;
    const stripe = ((sx / 7) | 0) % 2;
    poly(c, [px, awnBotY - 1, px + 7, awnBotY - 1, px + 7, awnBotY + 4, px + 3, awnBotY + 8, px, awnBotY + 4], stripe ? '#b83028' : '#d8c298');
    dot(c, px + 3, awnBotY + 7, stripe ? '#ff6a44' : '#f4e4c0');
  }
  // 檐下暗影（增加布棚体积感）
  rect(c, 108, awnBotY + 8, 178, 2, 'rgba(20,8,16,0.45)');
  // 前柱（撑在柜台外沿地面）
  laBambooPole(c, 104, 270, 104, 408, 4);
  laBambooPole(c, 290, 270, 290, 408, 4);

  // 梁下挂丰收小景：左侧两束谷穗 + 右前玉米辫 + 辣椒串（与谷穗宫灯位置错开）
  rect(c, 118, awnBotY + 4, 5, 3, '#c82820');
  lsGrainEar(c, 119, awnBotY + 7, 22, -4, 0.1, 0, 1);
  lsGrainEar(c, 121, awnBotY + 7, 25, 0, 0.1, 0, 2);
  lsGrainEar(c, 123, awnBotY + 7, 21, 4, 0.1, 0, 3);
  lsCornBunch(c, 264, awnBotY + 4, 22, 1);
  lsChiliString(c, 276, awnBotY + 4, 24, 0, 5);
  // 梁下左段再垂一束扎把金麦穗
  rect(c, 134, awnBotY + 4, 6, 3, '#c82820');
  for (let k = 0; k < 5; k++) lsGrainEar(c, 135 + k * 1.3, awnBotY + 7, 20 + (k % 2) * 4, (k - 2) * 3, 0.1, 0, k);

  // 台下麻袋垛与筐（落地 y=412..415，错层叠放）
  lsSack(c, 118, 414, 28, 27, 41);
  lsSack(c, 146, 415, 24, 21, 43);
  lsSack(c, 130, 396, 22, 18, 47);
  lsBasket(c, 254, 414, 12, 11, LP.wheat, 44);
  // 谷穗宫灯正下方地上放一只接穗箩筐（粒粒归仓）
  lsBasket(c, LANTERN_TASSEL_LAMP.x, 414, 15, 12, LP.wheat, 45);

  // 挑梁竹竿（暖褐竹杆+斜撑，与灯同层保证不脱钩）
  line(c, 288, 274, LANTERN_TASSEL_LAMP.hookX + 5, LANTERN_TASSEL_LAMP.hookY - 1, '#22150e', 5);
  line(c, 288, 273, LANTERN_TASSEL_LAMP.hookX + 5, LANTERN_TASSEL_LAMP.hookY - 1, '#7c5c34', 3);
  line(c, 292, 290, LANTERN_TASSEL_LAMP.hookX + 2, LANTERN_TASSEL_LAMP.hookY + 1, '#5c4426', 2); // 斜撑
  dot(c, LANTERN_TASSEL_LAMP.hookX, LANTERN_TASSEL_LAMP.hookY, '#e6b44a', 2);
  // 粮摊小幌子「丰」木牌挂在左前柱上（不写错字：手绘 11×13 金漆「丰」）
  rect(c, 96, 288, 17, 22, '#2c1612');
  rect(c, 97, 289, 15, 20, '#c89434');
  rect(c, 98, 290, 13, 18, '#5e1412');
  laPaintGlyph(c, ['...#...', '#######', '...#...', '.#####.', '..###..', '#######', '...#...', '...#...'], 103, 294, '#f8d878');

  /* ───── 右：灯彩摊（木桌台面 y=376..386，桌腿落地 y=418） ───── */
  oval(c, 762, 418, 102, 6, 'rgba(8,6,16,0.68)');
  // 竹灯架后柱（从桌后地面升到横杆 y=238）
  laBambooPole(c, 676, 392, 676, 236, 4);
  laBambooPole(c, 846, 394, 846, 236, 4);
  // 灯架顶横杆与斜撑
  laBambooPole(c, 662, 238, 858, 238, 4);
  line(c, 676, 256, 692, 238, '#5c6c30', 2);
  line(c, 846, 256, 830, 238, '#5c6c30', 2);
  // 绑绳红结
  for (const bx of [676, 846]) { rect(c, bx - 3, 236, 6, 5, '#b82822'); dot(c, bx, 238, '#f05a3c'); }

  // 木桌结构（先画桌腿，后画桌面，桌围布搭在桌面前沿）
  rect(c, 672, 384, 7, 34, '#3c1c14'); rect(c, 673, 384, 3, 34, '#6e3820');
  rect(c, 845, 384, 7, 34, '#3c1c14'); rect(c, 846, 384, 3, 34, '#6e3820');
  poly(c, [672, 376, 850, 376, 856, 386, 666, 386], '#7c4226');
  line(c, 668, 386, 854, 386, '#c4824c', 2);
  rect(c, 668, 387, 186, 16, '#4c1a14');
  // 朱红描金桌围布（垂在桌前，金线团花）
  rect(c, 702, 386, 120, 20, '#982420');
  rect(c, 702, 386, 120, 2, '#e8b84c');
  rect(c, 702, 402, 120, 2, '#c89634');
  for (const gx of [722, 762, 802]) {
    diamond(c, gx, 396, 5, '#e6b44a'); dot(c, gx, 396, '#8c1c18');
  }

  // 桌上静态陈设（走马灯为动态件，绘于 drawForegroundDynamic；兔灯/荷灯也动态以便点亮发光，底座画在桌面上）
  // 木托底座位置
  oval(c, 770, 383, 13, 2, 'rgba(20,10,12,0.5)');
  rect(c, 758, 383, 24, 2, '#5e2c1a'); rect(c, 758, 383, 24, 1, '#a86c3c');
  // 烛台小铜盘与纸灯笼料叠（摆在荷灯右侧不重叠）
  rect(c, 830, 383, 18, 2, '#8c5e24');
  rect(c, 832, 381, 12, 4, '#b82822'); rect(c, 833, 381, 10, 1, '#e85c3c');
  rect(c, 834, 378, 14, 3, '#d8c298');

  // 招牌小灯串横挂竹架上：一排细红穗彩绳
  for (let xx = 666; xx <= 854; xx += 4) {
    const yy = 240 + round(sin((xx - 666) / 188 * PI * 2) * 1.5);
    dot(c, xx, yy, (xx >> 2) % 2 ? '#e6b44a' : '#d43828');
  }

  /* ───── 檐下灯串与幌子数据 ───── */
  for (const bay of LA_BAYS) {
    const us = bay.u1 - bay.u0 < 0.1 ? [0.52] : [bay.side > 0 && bay.k === 3 ? 0.37 : 0.30, 0.72];
    us.forEach((f, idx) => {
      const uu = lsLerp(bay.u0, bay.u1, f);
      const hp = laPt(bay.side * 393, bay.hE - 0.035, uu);
      const isPalace = (bay.k + (bay.side > 0 ? 1 : 0) + idx) % 3 === 1;
      const s = isPalace ? (0.46 + 0.46 * uu) : (0.44 + 0.44 * uu);
      const cordLen = round(7 + 8 * uu);
      const ringY = hp[1] + cordLen;
      const m = isPalace ? lsPalaceMetrics(s) : lsRoundMetrics(s);
      const cy = ringY - (isPalace ? m.topOff : m.topYOff);
      lamps.push({
        x: hp[0], y: cy, hookX: hp[0], hookY: hp[1], cordLen, s,
        kind: isPalace ? 'palace' : 'round',
        pal: (bay.k + idx) % 4 === 2 ? 1 : 0,
        layer: bay.layer, u: lanternNearestU(hp[0] - bay.side * 18, hp[1] + 16),
        lit: 0.08, kick: 0, om: 0, th: 0, phase: hp[0] * 0.07, side: bay.side,
        layerD: { houses0: -0.05, houses1: -0.025, houses2: 0, houses3: 0.03 }[bay.layer]
      });
    });
  }
  // 牌楼四盏小红灯（挂在平板枋与次间额枋底沿实色木头上）
  for (const [hx, hy, pal] of [[364, 193, 0], [596, 193, 0], [440, 189, 0], [520, 189, 0]]) {
    const s = 0.5, m = lsRoundMetrics(s), cordLen = 8;
    lamps.push({
      x: hx, y: hy + cordLen - m.topYOff, hookX: hx, hookY: hy, cordLen, s,
      kind: 'round', pal, layer: 'paifang', u: lanternNearestU(hx, hy),
      lit: 0.08, kick: 0, om: 0, th: 0, phase: hx * 0.11, side: hx < 480 ? -1 : 1, layerD: -0.07
    });
  }

  // 幌子（墙面伸出横挑臂，运行期在 Lat 之后绘制旗身 → 不遮窗棂结构；檐灯在幌子之后再画更自然）
  for (const { side, kind, variant, uB, w, h, layer } of LA_BANNER_SPECS) {
    const pm = laPt(side * LA_XOFF_C, 1.52, uB), pt = laPt(side * 384, 1.52, uB);
    const x = pt[0] - (w >> 1) + (side > 0 ? 4 : -4);
    banners.push({ layer, side, kind, variant, w, h, x, y: round(pt[1]) + 1, mountX: pm[0], mountY: pm[1], tipX: pt[0] + (side < 0 ? 3 : -3), tipY: round(pt[1]) });
  }

  /* ───── 人群（严格按透视地面落点、朝向与提灯道具自然错开） ───── */
  const pFar = sheet(960, 540), pMid = sheet(960, 540), pNear = sheet(960, 540);
  // [x, yFoot, view, robe, hair, lamp, targetCanvas]
  const peopleSpecs = [
    // 牌楼明间门洞里走出的细小身影（脚 y=227..229 高于柱础底 224 稍下、远离柱身 430/530）
    [470, 227, 'front', 'ochre', 'cap', null, pFar],
    [492, 229, 'left', 'plum', 'bun', 'round', pFar],
    // 远街（yFoot 248..266）
    [372, 256, 'left', 'crimson', 'doubleBun', 'rabbit', pFar],
    [590, 258, 'right', 'teal', 'bun', 'round', pFar],
    [422, 262, 'back', 'ochre', 'elder', null, pFar],
    [516, 262, 'back', 'indigo', 'scholar', null, pFar],
    [396, 250, 'right', 'green', 'cap', null, pFar],
    [556, 252, 'left', 'rose', 'bun', 'lotus', pFar],
    // 中街（yFoot 270..292）
    [382, 273, 'left', 'plum', 'bun', 'lotus', pMid],
    [604, 280, 'right', 'green', 'scholar', 'round', pMid],
    [490, 270, 'back', 'red', 'doubleBun', 'round', pMid],
    [452, 282, 'right', 'brown', 'cap', null, pMid],
    [534, 286, 'left', 'blue', 'bun', null, pMid],
    [392, 288, 'front', 'cream', 'elder', 'round', pMid],
    [578, 276, 'back', 'orange', 'topknot', null, pMid],
    // 近街开阔步道（yFoot 298..342，避开三处水洼核心与摊位）
    [338, 308, 'right', 'blue', 'bun', 'round', pNear],
    [618, 312, 'left', 'rose', 'doubleBun', 'lotus', pNear],
    [412, 328, 'back', 'cream', 'elder', null, pNear],
    [566, 336, 'left', 'orange', 'bun', 'rabbit', pNear],
    [364, 332, 'right', 'crimson', 'scholar', null, pNear],
    [610, 336, 'left', 'teal', 'cap', 'round', pNear],
    [488, 336, 'front', 'indigo', 'topknot', null, pNear],
    [292, 330, 'right', 'ochre', 'elder', 'staff', pNear],
    [656, 326, 'left', 'purple', 'bun', 'rabbit', pNear]
  ];
  const carried = [];
  for (const [px, yf, view, robe, hair, lamp, target] of peopleSpecs) {
    const u = laUForY(yf);
    // 严格校验在街道走廊内（柱面 xOff=±420 之内 14px）
    const lim = LA_XOFF_C * u - 14;
    const cx = clamp(px, round(480 - lim), round(480 + lim));
    const ph = laPersonH(yf);
    oval(target, cx, yf + 1, max(4, ph * 0.27), max(1, ph * 0.055), 'rgba(12,8,24,0.55)');
    if (lamp && lamp !== 'staff') carried.push({ x: cx + (view === 'left' || view === 'back' ? -1 : 1) * ph * 0.42, y: yf + 1, u });
    lsPerson(target, cx, yf, ph, {
      view, robe, hair, lamp,
      lightDir: lamp ? undefined : (cx < 480 ? 1 : -1),
      collar: view === 'back' ? '#c8b494' : undefined,
      breeze: 0.4
    });
  }

  // 鱼灯挂在灯架横杆下，避开前面的竹灯杆。
  const fishLamp = { hookX: 742, hookY: 240, x: 742, y: 272, s: 1.05, d: 0.05 };

  return { front, lamps, banners, carried, peopleFar: pFar, peopleMid: pMid, peopleNear: pNear, fishLamp };
}

/* ── 头顶横绳与左侧系绳立杆（与四字灯同层 d=LANTERN_ROPE_D） ── */
function laBuildRopeCanvas() {
  const rope = sheet(960, 540), c = rope;
  // path() 要求扁平坐标数组 [x0,y0,x1,y1,...]（landscape.js:149 步进 i+=2），严禁嵌套对！
  const pts = [];
  for (let x = LANTERN_ROPE_X0; x <= LANTERN_ROPE_X1; x += 4) pts.push(x, round(LANTERN_ROPE(x)));
  pts.push(LANTERN_ROPE_X1, round(LANTERN_ROPE(LANTERN_ROPE_X1)));
  // 连续麻绳：3px 深褐外芯 + 1px 暖麻金芯，弧线清晰连贯不点断
  path(c, pts, '#1f1110', 3);
  path(c, pts, '#c49052', 1);
  const lx = LANTERN_ROPE_X0, ly = round(LANTERN_ROPE(LANTERN_ROPE_X0));
  poly(c, [lx - 6, ly - 2, lx + 6, ly - 2, lx + 7, ly + 4, lx - 7, ly + 4], '#b82822');
  dot(c, lx - 4, ly - 1, '#f45c3c'); dot(c, lx + 3, ly - 1, '#f45c3c');
  line(c, lx - 5, ly + 4, lx - 7, ly + 11, '#d83224', 1);
  line(c, lx + 5, ly + 4, lx + 7, ly + 10, '#d83224', 1);
  // 四字灯挂钩处的细红绳绑扎 + 挂钩之间的小金穗结
  for (const [, wx] of LANTERN_WORDS) {
    const wy = round(LANTERN_ROPE(wx));
    rect(c, wx - 2, wy - 2, 4, 3, '#b82822');
    dot(c, wx - 1, wy - 2, '#f45c3c');
  }
  for (const gx of [400, 480, 560]) {
    const gy = round(LANTERN_ROPE(gx));
    dot(c, gx, gy, '#e6b44a');
    poly(c, [gx - 2, gy + 1, gx + 2, gy + 1, gx, gy + 4], gx === 480 ? '#d43828' : '#e6b44a');
  }
  return rope;
}

/* ── 外圈天空：四边用抖动淡进底色，竖屏和超宽屏才看不出画布边 ── */
const LANTERN_BG = '#0b1128';
function laBuildOuterSky() {
  const sky = sheet(1440, 860), c = sky;
  // world.js 画在 (X-720, Y-160)，卡片 (x,y) 对应画布像素 (x+240, y+160)
  laPaintSkyPixels(c, 1440, 860, -240, -160, true);
  c.save();
  c.translate(240, 160);
  laPaintSkyStaticBodies(c);
  c.restore();
  c.fillStyle = LANTERN_BG;
  for (let y = 0; y < 860; y++) {
    const v = min(y / 96, (859 - y) / 96);
    for (let x = 0; x < 1440; x++) {
      const e = min(v, min(x, 1439 - x) / 84);
      if (e < 1 && lsBayer(x, y) >= smooth(e)) c.fillRect(x, y, 1, 1);
    }
  }
  return sky;
}

function lanternTrim(c,y,w,h){
  const cy=y+round(h/2),amp=h*.2;
  rect(c,0,y,w,h,'#43131f');
  for(let k=2;k<h-2;k+=2)rect(c,0,y+k,w,1,'#5c1c2866');
  for(const k of [1,2,h-3,h-2])rect(c,0,y+k,w,1,k===2||k===h-3?'#a8642c':'#ecc070');
  for(let x=0;x<w;x++){
    const v=sin(x*PI/24)*amp;
    rect(c,x,round(cy+v)-1,1,2,'#c98c3e');rect(c,x,round(cy-v)-1,1,2,'#8a5a3a');
  }
  for(let x=0;x<=w;x+=48){
    rect(c,x-4,cy-round(h*.3),8,2,'#ecc070');rect(c,x-4,cy+round(h*.3)-2,8,2,'#ecc070');
    oval(c,x,cy,10,round(h*.24),'#2a0d18');oval(c,x,cy,9,round(h*.21),'#b42a22');
    oval(c,x,cy,6,round(h*.18),'#ee6a30');oval(c,x,cy,3,round(h*.13),'#ffe08c');
    for(const s of [-1,1])rect(c,x+s*13-1,cy-1,2,3,'#ffe19a');
    diamond(c,x+24,cy,8,'#2a0d18');diamond(c,x+24,cy,7,'#7a3a6a');
    diamond(c,x+24,cy,4,'#4d86c0');rect(c,x+23,cy-1,2,3,'#fff0b8');
  }
}
function lanternScroll(){
  const mount=sheet(600,408),silk=sheet(800,460);
  for(const c of [mount,silk]){
    const w=c.canvas.width,h=c.canvas.height,wm=c===mount?54:24,hm=c===mount?36:30;
    const grain=createRng(1214);
    rect(c,0,0,w,h,'#2a0f1d');
    for(let y=0;y<h;y+=2)rect(c,0,y,w,1,'#3d1a2a55');
    lanternTrim(c,0,w,hm);lanternTrim(c,h-hm,w,hm);
    for(let i=0;i<5200;i++)rect(c,grain.I(0,w),grain.I(0,h),1,grain.I(1,3),'#ffd8a018');
    for(const x of [0,w-wm]){
      if(c===silk)rect(c,x,0,wm,h,'#43131f');
      for(const dx of [2,4,wm-4,wm-2])rect(c,x+dx,0,1,h,'#d8a352');
      const mid=x+wm/2;
      for(let y=hm+24;y<h-hm-6;y+=46){
        if(c===mount)lanternLamp(c,mid,y,.62,0);
        else{oval(c,mid,y,4,5,'#a62c2b');rect(c,mid-3,y-6,6,1,'#e6a83c');rect(c,mid-3,y+5,6,1,'#e6a83c')}
      }
    }
  }
  rect(silk,24,30,752,400,'#22101d');
  {
    const {x:wx,y:wy,w:ww,h:wh}=LANTERN_WINDOW;
    rect(mount,wx,wy,ww,wh,'#4a1e2c');
    for(let ry=wy+18;ry<wy+wh-10;ry+=42){
      for(let rx=wx+22+(((round((ry-wy)/42)%2)*24));rx<wx+ww-14;rx+=48){
        poly(mount,[rx-13,ry-10,rx+13,ry-10,rx+17,ry-5,rx+17,ry+6,rx+13,ry+11,rx-13,ry+11,rx-17,ry+6,rx-17,ry-5],'#6a2e3c');
        poly(mount,[rx-11,ry-8,rx+11,ry-8,rx+14,ry-4,rx+14,ry+5,rx+11,ry+9,rx-11,ry+9,rx-14,ry+5,rx-14,ry-4],'#562432');
        dot(mount,rx,ry,'#9c5438',3);
        for(const sd of [-1,1])dot(mount,rx+sd*20,ry,'#c89244');
      }
    }
  }
  // 立景底绢只含自绘纹样。拖动视角后导出，图版也不会从地面边缘露出来。
  for(let y=42;y<418;y+=44){
    for(let x=46;x<764;x+=56){
      const ox=x+((floor(y/44)%2)*26);
      poly(silk,[ox-14,y-10,ox+14,y-10,ox+18,y-4,ox+18,y+8,ox+14,y+14,ox-14,y+14,ox-18,y+8,ox-18,y-4],'#3a182c');
      poly(silk,[ox-12,y-8,ox+12,y-8,ox+15,y-3,ox+15,y+7,ox+12,y+12,ox-12,y+12,ox-15,y+7,ox-15,y-3],'#4c1d30');
      rect(silk,ox-3,y-5,6,12,'#7a2830');rect(silk,ox-1,y-5,2,12,'#b8792e');
      for(const sd of [-1,1])dot(silk,ox+sd*22,y,'#c89a44');
    }
  }
  const image=new Image();
  const scroll={silk,brocade2D:mount,image,onImageReady:null};
  image.onload=()=>{
    const {x,y,w,h}=LANTERN_WINDOW;
    mount.imageSmoothingEnabled=true;mount.imageSmoothingQuality='high';
    mount.drawImage(image,x,y,w,h);
    mount.imageSmoothingEnabled=false;
    scroll.onImageReady?.();
  };
  image.src=LANTERN_PHOTO;
  return scroll;
}

function laSliceAlphaTiles(srcCtx, tile = 64) {
  const W = srcCtx.canvas.width, H = srcCtx.canvas.height;
  const out = [];
  for (let ty = 0; ty < H; ty += tile) {
    for (let tx = 0; tx < W; tx += tile) {
      const tw = min(tile, W - tx), th = min(tile, H - ty);
      const data = srcCtx.getImageData(tx, ty, tw, th).data;
      let has = false;
      for (let i = 3; i < data.length; i += 16) { if (data[i] > 0) { has = true; break; } }
      if (!has) {
        for (let i = 3; i < data.length; i += 4) { if (data[i] > 0) { has = true; break; } }
      }
      if (has) {
        const tc = sheet(tw, th);
        tc.drawImage(srcCtx.canvas, tx, ty, tw, th, 0, 0, tw, th);
        out.push({ x: tx, y: ty, w: tw, h: th, c: tc.canvas });
      }
    }
  }
  return out;
}

function createLanternArt() {
  const sky = laBuildOuterSky();
  const { far, farLit, farOx, farOy } = laBuildFarArt(sky);
  const fp = laBuildFrontAndPeople();
  const street = laBuildGround(fp.lamps, fp.carried);
  const { paifang, paifangLit, layerInfoPaifang } = laBuildPaifang();

  const layerInfo = {
    paifang: layerInfoPaifang,
    houses0: { d: -0.05, base: 252 },
    houses1: { d: -0.025, base: 276 },
    houses2: { d: 0, base: 312 },
    houses3: { d: 0.03, base: 360 },
    peopleFar: { d: -0.035, base: 262 },
    peopleMid: { d: -0.01, base: 286 },
    peopleNear: { d: 0.02, base: 324 },
    rope: { d: LANTERN_ROPE_D, base: 90 },
    front: { d: 0.05, base: 398 }
  };

  const layers = {};
  const artOut = { sky, far, farLit, farOx, farOy, ...street, layerInfo, paifang, paifangLit };
  for (const key of ['houses0', 'houses1', 'houses2', 'houses3']) {
    const b = sheet(960, 540), l = sheet(960, 540), a = sheet(960, 540);
    layers[key] = { b, l, a };
    artOut[key] = b;
    artOut[key + 'Lit'] = l;
    artOut[key + 'Lat'] = a;
  }
  // 按 k=0..3 由远及近烘焙到各自层画布
  for (const bay of LA_BAYS) laPaintBay(layers, bay);
  // 先把幌子挂臂烘进 Lat（fp 稍后返回坐标，这里按同一公式烘臂）
  for (const { side, uB } of LA_BANNER_SPECS) {
    const tipOff = side < 0 ? 3 : -3;
    const pm = laPt(side * LA_XOFF_C, 1.52, uB), pt = laPt(side * 384, 1.52, uB);
    const latC = layers.houses1.a;
    line(latC, pm[0], pm[1] + 8, pt[0], pt[1], '#2c1612', 3);
    line(latC, pm[0], pm[1] + 1, pt[0] + tipOff, pt[1], '#7c4428', 2);
    dot(latC, pm[0], pm[1], '#e6b44a', 2);
    dot(latC, pt[0] + tipOff, pt[1], '#d8a444', 2);
  }

  artOut.front = fp.front;
  artOut.lamps = fp.lamps;
  artOut.banners = fp.banners;
  artOut.peopleFar = fp.peopleFar;
  artOut.peopleMid = fp.peopleMid;
  artOut.peopleNear = fp.peopleNear;
  artOut.fishLamp = fp.fishLamp;
  artOut.ropeCard = laBuildRopeCanvas();
  artOut.grainTargetY = 398; // 谷粒落入接穗箩筐冒尖粮堆的高度

  // 稀疏 alpha 图层切片（只贴非空小砖块，避免每帧多次全幅 960×540 透明混合）
  artOut.tiles = {};
  for (const key of ['houses0', 'houses1', 'houses2', 'houses3']) {
    artOut.tiles[key + 'Lit'] = laSliceAlphaTiles(layers[key].l, 64);
    artOut.tiles[key + 'Lat'] = laSliceAlphaTiles(layers[key].a, 64);
  }
  artOut.tiles.farLit = laSliceAlphaTiles(farLit, 64);
  artOut.tiles.paifangLit = laSliceAlphaTiles(paifangLit, 64);

  return artOut;
}
