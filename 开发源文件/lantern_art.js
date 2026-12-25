'use strict';
/* ============================================================================
 * 卷四《灯火丰年》古城长街与城楼烘焙资产
 * 原则：
 *  1. 100% 纯 Canvas 像素原语（整数坐标 rect/dot/line/poly/lsScan + Bayer 离散色阶），不内嵌任何位图。
 *  2. 视角下压至街面平视仰望：地面铺展在画卷下段（LANTERN_BACK=276 → LANTERN_FRONT=449），
 *     两侧五进连续街屋沿单一灭点 (480, 236) 近大远小、屋檐错落，视线收束进中央城墙门洞。
 *  3. 中央以青砖城墙、拱形门洞与重檐歇山两层城楼为主视觉焦点，「五谷丰登」四盏字灯直接挂在城楼下檐。
 *  4. 所有立件各成一片（laCard），按落脚点深度取视差（laD），与卷面街石同步转动不打滑。
 * ==========================================================================*/

const LANTERN_VERSE = '千灯悬穗影，岁稔满锦城。';
const LANTERN_WINDOW = { x: 54, y: 35.85, w: 492, h: 336.3, sourceW: 1422, sourceH: 972 };
const LANTERN_BACK = 276, LANTERN_FRONT = 449;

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
  {name:'连格紫',hex:'#3a2346',at:[420,512],note:'十字带的暗紫退进长街的夜色，屋瓦、城楼瓦面与远山都用它压暗。'},
  {name:'灯青',hex:'#4d6a96',at:[478,325],note:'团窠圆灯的蓝色灯身，到了画里是走马灯的灯罩和水洼里的冷光。'}
];

/* ── 地面与街景统一投影：卷面为石板街道，视线平视收向中央城楼门洞 (480, 236) ── */
const LA_VP_Y = 236;
const LA_VY = LA_VP_Y;
const laS = y => clamp((y - LA_VP_Y) / (LANTERN_FRONT - LA_VP_Y), 0.16, 1.15);
const laX = (X, y) => 480 + X * laS(y);
const laP = (X, y, Z = 0) => [laX(X, y), y - Z * laS(y)];
// 卷面真实视差深度（与 world.js 画卷梯形完全同式），保证立件脚下零打滑
const laD = y => clamp(2 * (y - LANTERN_BACK) / (LANTERN_FRONT - LANTERN_BACK) - 1, -1, 1);
const laScrollHalfW = y => 306 + 108 * clamp((y - LANTERN_BACK) / (LANTERN_FRONT - LANTERN_BACK));
const LA_PERSON = 42;
const laRectQ = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];

const LANTERN_BORDER = (() => {
  const w = y => laScrollHalfW(y) - 4, t = LANTERN_BACK + 4, b = 436;
  return [[-60, -80], [1020, -80], [1020, t], [480 + w(t), t], [480 + w(b), b], [480 - w(b), b], [480 - w(t), t], [-60, t]];
})();

// 中央城墙与城楼位置（门洞落地在 y = 288）
const LA_GATE_Y = 288;
const LA_GATE_D = laD(LA_GATE_Y);

// 两侧连续五进古街建筑（紧接城墙一直铺到前景摊铺之前 y=408，近大远小、一二层错落、屋檐连绵）
// 前景粮摊(y=418..430)、灯摊(y=414..428)、走马灯与街口主宫灯(y=432)立于前排铺面之前，绝不被建筑遮挡
const LA_STREET_ROWS = [
  // 左街 5 进（由远及近：一二层与檐高有机错落，首进紧贴城墙，末进为前景「米」铺靠背）
  { id: 'l0', side: -1, y0: 286, y1: 304, curb: -214, outer: -420, floors: 1, h1: 118, roofH: 50, bays: 2, door: [0], lamps: [1] },
  { id: 'l1', side: -1, y0: 302, y1: 324, curb: -220, outer: -425, floors: 2, h1: 96, h2: 88, roofH: 54, bays: 2, door: [1], lamps: [0, 2], upper: [1] },
  { id: 'l2', side: -1, y0: 322, y1: 348, curb: -226, outer: -430, floors: 1, h1: 122, roofH: 52, bays: 2, door: [0], lamps: [1, 2], banner: { kind: 'rice', variant: 1, w: 18, h: 32, Z: 88 } },
  { id: 'l3', side: -1, y0: 346, y1: 376, curb: -232, outer: -435, floors: 2, h1: 100, h2: 96, roofH: 58, bays: 3, door: [1], lamps: [1, 2], upper: [0, 2], banner: { kind: 'wine', variant: 0, w: 22, h: 38, Z: 146 } },
  { id: 'l4', side: -1, y0: 374, y1: 408, curb: -240, outer: -430, floors: 2, h1: 98, h2: 82, roofH: 52, bays: 2, door: [0], lamps: [0, 1], upper: [0, 1], sign: '米', harvest: true },
  // 右街 5 进（由远及近：与左街高低错落呼应，末进为灯摊与街口宫灯的「灯」铺背景）
  { id: 'r0', side: 1, y0: 286, y1: 304, curb: 214, outer: 420, floors: 2, h1: 94, h2: 84, roofH: 50, bays: 2, door: [1], lamps: [1], upper: [1] },
  { id: 'r1', side: 1, y0: 302, y1: 324, curb: 220, outer: 425, floors: 1, h1: 118, roofH: 50, bays: 2, door: [0], lamps: [0, 1] },
  { id: 'r2', side: 1, y0: 322, y1: 348, curb: 226, outer: 430, floors: 2, h1: 98, h2: 92, roofH: 56, bays: 2, door: [1], lamps: [0, 2], upper: [0, 1], banner: { kind: 'tea', variant: 2, w: 20, h: 36, Z: 144 } },
  { id: 'r3', side: 1, y0: 346, y1: 376, curb: 232, outer: 435, floors: 1, h1: 120, roofH: 52, bays: 3, door: [1], lamps: [0, 2] },
  { id: 'r4', side: 1, y0: 374, y1: 408, curb: 240, outer: 430, floors: 2, h1: 98, h2: 86, roofH: 54, bays: 2, door: [1], lamps: [0, 2], upper: [0, 1], sign: '灯' }
];

// 沿街灯柱：顺着两条透视马路边线收向城门洞
const LA_POSTS = [
  [172, 378], [172, 342], [172, 312],
  [-172, 312], [-172, 342], [-172, 378], [-172, 416]
];

/* ── 主焦点灯位常量 ── */
const LANTERN_ENTRY = { x: 642, y: 344, s: 1.46, d: laD(432), hookX: 642, hookY: 292, poleX: 682, footY: 432 };
const LANTERN_TASSEL_LAMP = { x: 288, y: 356, s: 0.94, d: laD(416), hookX: 288, hookY: 322, poleX: 266, footY: 416 };
const LANTERN_SPIN = { x: 742, y: 404 - lsMetricsSpin(0.96).footYOff, s: 0.96, d: laD(426), footY: 404 };

// 「五谷丰登」四盏字灯直接挂在中央城楼下重檐之下（无违和高杆横绳，与城楼建筑融为一体）
const LANTERN_ROPE_D = LA_GATE_D;
const LANTERN_ROPE_X0 = 342, LANTERN_ROPE_X1 = 618;
const LANTERN_ROPE = x => 160 + 2 * sin(PI * clamp((x - LANTERN_ROPE_X0) / (LANTERN_ROPE_X1 - LANTERN_ROPE_X0)));
const LANTERN_WORD_S = 1.38;
const LANTERN_WORD_CORD = 9;
const LANTERN_WORD_X = [374, 444, 516, 586];

/* ── 火星行走路径 [x, y, 落脚深度]：街口宫灯 → 右街连檐 → 城楼 → 左街连檐 → 谷穗灯 → 城楼下檐「五谷丰登」 ── */
const LANTERN_PATH = (() => {
  const ry = x => round(LANTERN_ROPE(x)) + 14, dG = LA_GATE_D;
  return [
    [LANTERN_ENTRY.x, LANTERN_ENTRY.y, LANTERN_ENTRY.d],
    [688, 348, laD(416)], [656, 306, laD(378)], [618, 272, laD(346)],
    [588, 246, laD(318)], [554, 224, dG],
    [522, 166, dG], [480, 146, dG], [438, 166, dG],
    [406, 224, dG], [372, 246, laD(318)], [342, 272, laD(346)],
    [304, 306, laD(378)], [278, 340, laD(406)],
    [LANTERN_TASSEL_LAMP.x + 2, LANTERN_TASSEL_LAMP.y - 6, LANTERN_TASSEL_LAMP.d],
    [318, 278, laD(340)], [344, 212, dG], [358, ry(358), dG],
    [378, ry(374), dG], [448, ry(444), dG], [520, ry(516), dG], [590, ry(586), dG], [608, ry(608), dG]
  ];
})();
const LANTERN_PATH_N = LANTERN_PATH.length - 1;

function _lanternCR(a, b, c, d, u) {
  return b + 0.5 * u * ((c - a) + u * ((2 * a - 5 * b + 4 * c - d) + u * (-a + 3 * b - 3 * c + d)));
}
const LANTERN_DENSE = (() => {
  const pts = [], n = LANTERN_PATH.length, totalSeg = 480;
  for (let s = 0; s <= totalSeg; s++) {
    const f = (s / totalSeg) * LANTERN_PATH_N;
    const i = min(n - 2, floor(f)), u = f - i;
    const p0 = LANTERN_PATH[max(0, i - 1)], p1 = LANTERN_PATH[i], p2 = LANTERN_PATH[i + 1], p3 = LANTERN_PATH[min(n - 1, i + 2)];
    pts.push([_lanternCR(p0[0], p1[0], p2[0], p3[0], u), _lanternCR(p0[1], p1[1], p2[1], p3[1], u), lsLerp(p1[2], p2[2], u)]);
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
  return [0, 1, 2].map(k => lsLerp(pts[i0][k], pts[i1][k], t));
}
function lanternNearestU(x, y, uMin = 0, uMax = 1) {
  const { pts, cum } = LANTERN_DENSE;
  let best = 1e18, bu = uMin;
  for (let i = 0; i < pts.length; i++) {
    if (cum[i] < uMin || cum[i] > uMax) continue;
    const d = (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2;
    if (d < best) { best = d; bu = cum[i]; }
  }
  return bu;
}
const LANTERN_WORD_U = LANTERN_WORD_X.map(x => lanternNearestU(x + 4, round(LANTERN_ROPE(x)) + 14, 0.72));
const LANTERN_STAGE_U = [
  lanternNearestU(480, 146, 0.20, 0.55),
  lanternNearestU(LANTERN_TASSEL_LAMP.x + 2, LANTERN_TASSEL_LAMP.y - 6, 0.45, 0.78),
  LANTERN_WORD_U[3]
];
const LANTERN_WORDS = ['五', '谷', '丰', '登'].map((ch, i) => [ch, LANTERN_WORD_X[i], 2, LANTERN_WORD_U[i]]);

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
    '...#.......',
    '..#........',
    '.#########.',
    '#....#.....',
    '.....#.....',
    '..#######..',
    '..#..#.....',
    '..#..#.....',
    '###########',
    '.....#.....',
    '.....#.....',
    '.....#.....',
    '.....#.....'
  ]
};

/* ── 研习场景标签（m 严格 0,1,2,3 对应 LANTERN_MOTIFS 索引） ── */
const LANTERN_LABELS = [
  { m: 0, x: LANTERN_ENTRY.x, y: LANTERN_ENTRY.y, d: LANTERN_ENTRY.d, dx: -82, dy: 24, title: '街口宫灯', sub: '方框宫灯' },
  { m: 1, x: LANTERN_SPIN.x, y: LANTERN_SPIN.y, d: LANTERN_SPIN.d, dx: 56, dy: -36, title: '走马圆灯', sub: '团窠圆灯' },
  { m: 2, x: LANTERN_TASSEL_LAMP.x, y: LANTERN_TASSEL_LAMP.y + 4, d: LANTERN_TASSEL_LAMP.d, dx: -72, dy: -38, title: '檐下谷穗', sub: '灯旁垂穗' },
  { m: 3, x: 480, y: 186, d: LA_GATE_D, dx: -92, dy: -46, title: '绕灯金蜂', sub: '黄色小纹（待核）' }
];

/* ── 暮色华灯天幕（地平线随视角下压落在 y ≈ 240，上方夜空更舒展大气） ── */
const LA_SKY_STOPS = [
  [-160, '#090e24'], [-50, '#0e1736'], [10, '#162146'], [58, '#252a54'],
  [104, '#44325c'], [148, '#743d63'], [184, '#a64a64'], [214, '#d46364'],
  [236, '#e27d66'], [260, '#8d435c'], [290, '#442c4c'], [330, '#221c36'],
  [410, '#0e1228'], [700, '#0b1128']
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
      const thr = b4 * 4 + (((px >> 2) + (py >> 2)) & 3);
      const idx = (py * w + px) * 4;
      d[idx] = laSkyChannel(rgb[0], thr);
      d[idx + 1] = laSkyChannel(rgb[1], thr);
      d[idx + 2] = laSkyChannel(rgb[2], thr);
      d[idx + 3] = 255;
      if (withStars && yc < 110) {
        const gx = floor(xc), gy = yc;
        const hsh = ((gx * 73856093) ^ (gy * 19349663)) >>> 0;
        const fade = clamp((110 - yc) / 110);
        if (hsh % 167 === 0 && ((hsh >> 8) % 100) / 100 < fade * 0.95) {
          d[idx] = 216; d[idx + 1] = 226; d[idx + 2] = 255;
        }
      }
    }
  }
  c.putImageData(img, 0, 0);
}

function laDrawCloudPixelScan(c, cx, cy, rx, ry, colFn) {
  const xa = Math.ceil(cx - rx), xb = Math.floor(cx + rx);
  const ya = Math.ceil(cy - ry), yb = Math.floor(cy + ry);
  for (let yy = max(0, ya); yy <= min(c.canvas.height - 1, yb); yy++) {
    const ny = (yy - cy) / max(1, ry);
    for (let xx = xa; xx <= xb; xx++) {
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
  const puffs = [];
  const n = 5 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const env = sin(PI * clamp(f, 0.05, 0.95));
    const px = round(cx + (f - 0.5) * w * 0.86 + rng.R(-4, 4));
    const py = round(cy + sin(f * PI) * h * 0.12 + rng.R(-1.2, 1.2));
    const prx = max(5, round(w * 0.14 * (0.45 + 0.65 * env)));
    const pry = max(2, round(h * 0.46 * (0.38 + 0.62 * env)));
    puffs.push({ x: px, y: py, rx: prx, ry: pry, edge: env });
  }
  const hexOf = rgb => 'rgb(' + round(clamp(rgb[0], 0, 255)) + ',' + round(clamp(rgb[1], 0, 255)) + ',' + round(clamp(rgb[2], 0, 255)) + ')';
  for (let layer = 0; layer < 3; layer++) {
    for (const pf of puffs) {
      const rx = pf.rx * (layer === 0 ? 1.05 : layer === 1 ? 0.88 : 0.66);
      const ry = pf.ry * (layer === 0 ? 1.0 : layer === 1 ? 0.72 : 0.45);
      const oy = layer === 0 ? 0 : layer === 1 ? -0.6 : 0.5;
      laDrawCloudPixelScan(c, pf.x, pf.y + oy, rx, ry, (xx, yy, d) => {
        const skyC = laSkyBaseRGB(yy);
        const edgeAlpha = layer === 0 ? clamp((1.02 - d) * 2.2) * (0.4 + 0.6 * pf.edge) : 1;
        if (layer === 0 && lsBayer(xx + seed, yy) > edgeAlpha) return null;
        const warmMix = layer === 2 ? (tier ? 0.52 : 0.26) : layer === 1 ? (tier ? 0.3 : 0.14) : (tier ? 0.12 : 0.06);
        const warmC = tier ? [255, 162, 108] : [214, 114, 110];
        const shade = layer === 0 ? 0.92 : layer === 1 ? 0.96 : 1.0;
        return hexOf([
          (skyC[0] * (1 - warmMix) + warmC[0] * warmMix) * shade,
          (skyC[1] * (1 - warmMix) + warmC[1] * warmMix) * shade,
          (skyC[2] * (1 - warmMix) + warmC[2] * warmMix) * shade
        ]);
      });
    }
  }
  for (const pf of puffs) {
    if (pf.edge < 0.55) continue;
    for (let dx = -round(pf.rx * 0.5); dx <= round(pf.rx * 0.5); dx += 3) {
      if (((dx + seed) & 3) === 0) continue;
      const xx = pf.x + dx, ny = dx / pf.rx;
      const yy = round(pf.y + sqrt(max(0, 1 - ny * ny)) * pf.ry * 0.72);
      const skyC = laSkyBaseRGB(yy), cMix = tier ? [255, 186, 116] : [232, 124, 104];
      dot(c, xx, yy, hexOf([skyC[0] * 0.35 + cMix[0] * 0.65, skyC[1] * 0.35 + cMix[1] * 0.65, skyC[2] * 0.35 + cMix[2] * 0.65]));
    }
  }
}

function laDrawMoon(c, x, y) {
  for (let dy = -11; dy <= 11; dy++) for (let dx = -11; dx <= 11; dx++) {
    const out = hypot(dx, dy), cut = hypot(dx - 5.5, dy + 3.6);
    if (out > 11.2 || cut <= 10.0) continue;
    const rim = min(11.2 - out, cut - 10.0);
    dot(c, x + dx, y + dy, rim < 0.8 ? '#e8b888' : out < 9.2 && lsBayer(x + dx, y + dy) > 0.62 ? '#ffe6a4' : '#fff4cf');
  }
}

function laDrawPagoda(c, x, baseY, tiers, scale) {
  x = round(x); let y = round(baseY);
  const palBody = '#1b1e38', palRim = '#7a4f6c', palRoof = '#15182e', palHi = '#3c3558';
  for (let t = 0; t < tiers; t++) {
    const f = 1 - t / (tiers + 0.8);
    const hw = round((13 * scale) * f + 4 * scale);
    const bodyW = round(hw * 0.62), bodyH = max(3, round(5 * scale * f + 2));
    rect(c, x - bodyW, y - bodyH, bodyW * 2, bodyH, palBody);
    rect(c, x - bodyW, y - bodyH, 1, bodyH, palRim);
    dot(c, x, y - bodyH + 1, '#0d1024');
    const ew = hw + max(2, round(3 * scale));
    y -= bodyH;
    poly(c, [x - ew - 2, y - 3, x - ew + 2, y, x + ew - 2, y, x + ew + 2, y - 3, x + round(ew * 0.55), y - 4, x - round(ew * 0.55), y - 4], palRoof);
    line(c, x - ew - 1, y - 3, x - ew + 3, y - 1, palHi, 1);
    line(c, x - ew - 1, y - 3, x + ew - 2, y, palRim, 1);
    y -= 2;
  }
  line(c, x, y - round(11 * scale), x, y, '#2c2c4c', 2);
  line(c, x, y - round(11 * scale), x, y - 2, '#8e6c82', 1);
  dot(c, x, y - round(11 * scale) - 1, '#ffd484');
}

function laPaintSkyStaticBodies(c) {
  // 城楼背后暮色余晖
  pixelGlow(c, 480, 224, 300, 56, '#ff925866', 6, 1.6, 1);
  pixelGlow(c, 480, 232, 188, 34, '#ffbe6c7c', 5, 1.5, 1);
  pixelGlow(c, 480, 238, 112, 20, '#ffe28a82', 4, 1.4, 1);
  pixelGlow(c, 266, 76, 34, 34, '#ffe0b02e', 5, 1.5, 1);
  laDrawMoon(c, 266, 76);
  for (const [sx, sy] of [[170, 28], [392, 22], [568, 20], [728, 32], [858, 48], [642, 46]]) {
    dot(c, sx, sy, '#fff2c8', 2);
    dot(c, sx - 2, sy, '#d8d8f4'); dot(c, sx + 2, sy, '#d8d8f4');
    dot(c, sx, sy - 2, '#d8d8f4'); dot(c, sx, sy + 2, '#d8d8f4');
  }
  for (const [x, y, w, h, seed, tier] of [
    [60, 126, 220, 13, 11, 0], [912, 122, 240, 14, 23, 0], [218, 152, 140, 10, 29, 0], [776, 146, 150, 10, 37, 0],
    [16, 198, 220, 16, 41, 1], [140, 222, 160, 12, 47, 1], [946, 196, 220, 16, 59, 1], [820, 220, 160, 12, 67, 1]
  ]) laDrawDuskCloud(c, x, y, w, h, seed, tier);
}

const LA_PAGODAS = [[86, 7, 0.98], [876, 7, 0.88]];
function laPaintSkyline(c, g) {
  const foot = LANTERN_BACK + 4, X0 = -240, X1 = 1200;
  const ridge = (x, seed, amp, base) => round(base - amp * (0.55 * laNoise(x / 58, seed) + 0.3 * laNoise(x / 21, seed + 9) + 0.15 * laNoise(x / 6, seed + 17)));
  for (let x = X0; x < X1; x++) {
    const a = ridge(x, 3, 34, foot - 6), b = ridge(x, 41, 22, foot);
    for (let y = a; y < foot; y++) if (lsBayer(x, y) < 0.78) dot(c, x, y, y === a ? '#7c4866' : '#64405f');
    for (let y = b; y < foot; y++) dot(c, x, y, y === b ? '#5c3a5e' : '#482f55');
  }
  const rng = createRng(202612);
  const row = (base, wMin, wMax, hMin, hMax, body, roof, rim, win) => {
    for (let x = X0; x < X1;) {
      const w = rng.R(wMin, wMax) | 0, h = rng.R(hMin, hMax) | 0, yt = base - h;
      if (rng.rand() < 0.2) {
        const r = w * 0.36 | 0;
        oval(c, x + (w >> 1), base - r, r + 2, r, body);
        x += w - 4;
        continue;
      }
      rect(c, x + 1, yt + 3, w - 2, h - 3, body);
      poly(c, [x - 2, yt + 4, x + 3, yt, x + w - 3, yt, x + w + 2, yt + 4], roof);
      line(c, x + 3, yt, x + w - 4, yt, rim, 1);
      if (win) for (let wx = x + 4; wx < x + w - 4; wx += 5) {
        rect(c, wx, yt + 6, 2, 2, '#3c2c4c');
        if (rng.rand() < 0.72 * smooth(clamp(min(wx + 40, 1000 - wx) / 120))) rect(g, wx, yt + 6, 2, 2, rng.rand() < 0.4 ? '#ffd670' : '#f09c40');
      }
      x += w + (rng.rand() < 0.3 ? rng.R(2, 8) | 0 : -1);
    }
  };
  row(foot - 4, 12, 24, 10, 16, '#3c294c', '#352546', '#74466a', false);
  for (const [px, tiers, sc] of LA_PAGODAS) {
    laDrawPagoda(c, px, foot - 2, tiers, sc);
    let yy = foot - 2;
    for (let t = 0; t < tiers; t++) {
      const f = 1 - t / (tiers + 0.8), ew = round(13 * sc * f + 4 * sc) + max(2, round(3 * sc));
      yy -= max(3, round(5 * sc * f + 2));
      if (t % 2 === 0) { dot(g, px - ew, yy - 2, '#ff8a48', 2); dot(g, px + ew - 1, yy - 2, '#ff8a48', 2); }
      yy -= 2;
    }
  }
  row(foot + 2, 16, 32, 10, 15, '#292140', '#221c38', '#8a5470', true);
  for (let x = X0; x < X1; x++) for (let y = foot + 2; y < foot + 26; y++) {
    if (lsBayer(x, y) < 0.92 * (1 - (y - foot - 2) / 24)) dot(c, x, y, '#292140');
  }
}

function laBuildFarArt({ sky, windows }) {
  const W = 1140, H = 360, farOx = -60, farOy = -60, far = sheet(W, H), farLit = sheet(W, H);
  far.drawImage(sky.canvas, -240 - farOx, -160 - farOy);
  farLit.drawImage(windows.canvas, -240 - farOx, -160 - farOy);
  return { sky, far, farTiles: laSliceAlphaTiles(farLit, 64), farOx, farOy };
}

/* ── 湿青石板街道：沿同一灭点 (480, 236) 收束进中央城门洞 ── */
const LA_GROUND_TOP = LANTERN_BACK, LA_GROUND_BOT = 446;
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

// 街心御道 ±48，夹石到 58；店前石沿 186～198，两侧铺石直抵屋脚
const LA_LANE = 48, LA_CURB = 186;
const laRowY = i => LA_VP_Y + (LANTERN_FRONT - LA_VP_Y) / (1 + i * 0.045);
function laStoneRows() {
  const rows = [], rng = createRng(9107);
  for (let ri = 0; laRowY(ri) > LA_GROUND_TOP && ri < 120; ri++) {
    const cuts = ri % 2 ? [-58, -LA_LANE, 0, LA_LANE, 58] : [-58, -LA_LANE, -24, 24, LA_LANE, 58];
    for (const s of [-1, 1]) {
      let x = 58 + rng.R(12, 32);
      while (x < LA_CURB - 12) { cuts.push(s * x); x += rng.R(26, 40); }
      cuts.push(s * LA_CURB, s * (LA_CURB + 12));
      x = LA_CURB + 12 + rng.R(12, 28);
      while (x < 460) { cuts.push(s * x); x += rng.R(24, 38); }
      cuts.push(s * 6000);
    }
    cuts.sort((a, b) => a - b);
    rows.push({ y0: round(laRowY(ri + 1)), y1: round(laRowY(ri)), ri, cuts });
  }
  return rows;
}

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
      const t = (yy - y0) / max(1, y1 - y0), step = yy >> 1;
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
    if (l.upper) return;
    const s = laS(l.fy);
    if (l.layer === 'gate') { streak(l.fx, l.fy, l.fy + 58, 12, 0.72, 100 + i * 11); return; }
    const post = l.layer.startsWith('post');
    pool(l.fx, l.fy + 2, (post ? 58 : 48) * s, (post ? 18 : 14) * s, post ? 0.68 : 0.62);
    streak(l.fx, l.fy + 2, l.fy + 46 * s, 12 * s, 0.75, 100 + i * 11);
  });
  // 城门洞内透出的暖光与御道长影
  pool(480, 294, 88, 26, 1.05);
  streak(480, 288, 378, 34, 0.85, 53);
  pool(LANTERN_ENTRY.x, 426, 140, 38, 0.95);
  streak(LANTERN_ENTRY.x, 404, 446, 28, 0.88, 61);
  pool(LANTERN_TASSEL_LAMP.x, 416, 100, 28, 0.82);
  streak(LANTERN_TASSEL_LAMP.x, 418, 446, 20, 0.68, 67);
  pool(480, 352, 155, 54, 0.40);
  LANTERN_WORDS.forEach(([, wx], i) => streak(480 + (wx - 480) * 0.72, 294, 396, 15, 0.62, 21 + i * 13));
  for (const p of carried) pool(p.x, p.y, 26 * p.s, 8 * p.s, 0.88, carry);
  return { light, gleam, carry };
}

function laBuildPuddles() {
  const mask = sheet(960, 540), inner = sheet(960, 540), cool = sheet(960, 540), warm = sheet(960, 540);
  const puddles = [
    { cx: 480, cy: 318, rx: 32, ry: 6, seed: 3, glow: [[480, 14]] },
    { cx: 528, cy: 356, rx: 46, ry: 8, seed: 11, glow: [[510, 14], [552, 11]] },
    { cx: 438, cy: 408, rx: 58, ry: 10, seed: 21, glow: [[416, 17], [456, 15]] }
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
    for (let y = max(row.y0, LA_GROUND_TOP); y < min(row.y1, LA_GROUND_BOT); y++) {
      const s = laS(y + 0.5), near = clamp((y - LA_GROUND_TOP) / H);
      const joint = y === row.y1 - 1, lip = y === row.y0;
      let k = 0;
      const half = laScrollHalfW(y), xa = Math.ceil(480 - half), xb = floor(480 + half);
      for (let x = max(0, xa); x < min(W, xb); x++) {
        const X = (x + 0.5 - 480) / s;
        while (k < row.cuts.length - 2 && X >= row.cuts[k + 1]) k++;
        const inStone = (X - row.cuts[k]) * s;
        const lane = abs(X) < LA_LANE, border = abs(X) >= LA_LANE && abs(X) < 58;
        const curb = abs(X) >= LA_CURB && abs(X) < LA_CURB + 12;
        const tone = laHash(k * 7 + row.ri * 131, 17), grit = laHash(x, y);
        const shine = smooth(clamp((laNoise(x / 44, y / 8) - 0.46) * 3.4));
        const seam = (joint || inStone < 1) && grit > 0.07;

        let rel = (tone - 0.5) * 1.35 + (lane ? 0.46 : 0) + (border ? -0.52 : 0) + (curb ? 0.54 : 0) + (abs(X) > LA_CURB + 12 ? -0.35 : 0);
        if (lip && !seam) rel += 0.62;
        else if (rowH > 5 && y === row.y0 + 1 && grit > 0.55) rel += 0.3;
        if (inStone >= 1 && inStone < 2 && rowH > 4) rel += 0.28;
        if (rowH > 7 && y > row.y1 - 4) rel -= 0.24;
        if (grit < 0.035) rel -= 0.8; else if (grit > 0.975) rel += 0.6;
        if (seam) rel -= 1.7;
        rel -= 1.3 * smooth(clamp((abs(x - 480) - half + 24) / 28));
        for (const p of wet.puddles) {
          const d = hypot((x - p.cx) / (p.rx * 1.22), (y - p.cy) / (p.ry * 1.5));
          if (d < 1) rel -= 0.85 * (1 - d) + 0.35;
        }

        const dash = laHash((x + ((y * 5) & 7)) >> 3, y) > 0.56 ? 1 : 0.25;
        const thr = lsBayer(x, y) - 0.5, i = (y - LA_GROUND_TOP) * W + x;
        const dusk = Math.exp(-(((x - 480) / (96 + 185 * near)) ** 2)) * (2.0 * (1 - near) ** 1.6 + 0.35);
        const cv = 2.7 + 0.8 * (1 - near) ** 2 + dusk + rel + shine * dash * (0.75 + dusk * 0.42);
        const lit = min(1.25, light[i]), gl = min(1.3, gleam[i]);
        const wv = 2.3 + rel * (0.8 + lit * 0.3) + lit * 4.7 + carry[i] * 1.4 + shine * dash * (0.35 + lit * 1.5) + gl * (seam ? 1.5 : 3.9) * (0.72 + shine * 0.5);
        const own = carry[i] > 0.12 + lsBayer(x + 1, y + 2) * 0.42;
        put(coolImg, i * 4, own ? warmPal[clamp(round(2.6 + rel * 0.8 + carry[i] * 3.4 + thr), 0, 8)] : coolPal[clamp(round(cv + thr), 0, coolPal.length - 1)]);
        put(warmImg, i * 4, warmPal[clamp(round(wv + thr), 0, warmPal.length - 1)]);
      }
    }
  }
  ground.putImageData(coolImg, 0, LA_GROUND_TOP);
  groundWarm.putImageData(warmImg, 0, LA_GROUND_TOP);

  const grng = createRng(5588);
  for (let i = 0; i < 110; i++) {
    const gx = round(grng.R(128, 320)), gy = round(grng.R(414, 434));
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

/* ── 立件裁切烘焙器 ── */
const _laScratch = [];
function laScratch(i) {
  if (!_laScratch[i]) {
    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 540;
    _laScratch[i] = cv.getContext('2d', { willReadFrequently: true });
    _laScratch[i].imageSmoothingEnabled = false;
  }
  _laScratch[i].clearRect(0, 0, 960, 540);
  return _laScratch[i];
}
function laCrop(src) {
  const px = new Uint32Array(src.getImageData(0, 0, 960, 540).data.buffer);
  let x0 = 960, y0 = 540, x1 = -1, y1 = -1;
  for (let y = 0; y < 540; y++) for (let x = 0; x < 960; x++) if (px[y * 960 + x]) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    y1 = y;
  }
  if (x1 < 0) return null;
  const c = sheet(x1 - x0 + 1, y1 - y0 + 1);
  c.drawImage(src.canvas, -x0, -y0);
  return { c: c.canvas, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function laCard(id, foot, paint, more = {}) {
  const c = laScratch(0), g = laScratch(1), a = laScratch(2);
  paint(c, g, a);
  const d = more.d !== undefined ? more.d : laD(foot);
  return { id, foot, d, base: laCrop(c), lit: laCrop(g), lat: laCrop(a), ...more };
}
function laBox(c, X0, X1, y, D, Z, col, z0 = 0) {
  const q = (...pts) => pts.flatMap(p => p.map(round));
  const X = X0 > 0 ? X0 : X1 < 0 ? X1 : null;
  if (X !== null) poly(c, q(laP(X, y, Z), laP(X, y - D, Z), laP(X, y - D, z0), laP(X, y, z0)), col.side);
  poly(c, q(laP(X0, y - D, Z), laP(X1, y - D, Z), laP(X1, y, Z), laP(X0, y, Z)), col.top);
  poly(c, q(laP(X0, y, Z), laP(X1, y, Z), laP(X1, y, z0), laP(X0, y, z0)), col.front);
  if (col.rim) line(c, round(laX(X0, y)), round(laP(X0, y, Z)[1]), round(laX(X1, y)) - 1, round(laP(X0, y, Z)[1]), col.rim, 1);
}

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

/* ── 中央古城墙、拱形门洞与重檐歇山两层城楼 ── */
function laPaintCityGateTower(baseC, litC, latC) {
  const yWallBot = LA_GATE_Y + 2, yWallTop = 224;
  const xL = 212, xR = 748;

  // 1) 青砖古城墙（收分梯形城台，砖缝交错，垛口女墙）
  const wallQ = [xL + 8, yWallTop, xR - 8, yWallTop, xR, yWallBot, xL, yWallBot];
  lsScan(baseC, wallQ, (xx, yy) => {
    const row = Math.floor((yy - yWallTop) / 5);
    const brick = Math.floor((xx + (row & 1) * 7) / 14);
    const seamY = (yy - yWallTop) % 5 === 0;
    const seamX = (xx + (row & 1) * 7) % 14 === 0;
    if (seamY || seamX) return '#15192e';
    const h = laHash(brick * 17, row * 31);
    const dist = abs(xx - 480) / 260;
    const idx = clamp(floor((0.68 - dist * 0.25 + (h - 0.5) * 0.45) * 4), 0, 3);
    return ['#242b46', '#2e3758', '#3c466a', '#4e5a80'][idx];
  });
  // 点灯后城墙受下方灯火与门洞暖光映照
  lsScan(litC, wallQ, (xx, yy) => {
    const dArch = hypot((xx - 480) / 108, (yy - 266) / 52);
    const topGlow = expDecay((yy - yWallTop) / 28) * expDecay(abs(xx - 480) / 155);
    const g = max(topGlow * 0.72, dArch < 1.3 ? (1.3 - dArch) * 0.78 : 0);
    if (g < 0.14 || lsBayer(xx, yy) > g) return null;
    return g > 0.55 ? '#9c5838' : '#64383a';
  });
  function expDecay(v) { return Math.exp(-v * v); }

  // 城墙顶沿石板与雉堞女墙（垛口）
  rect(baseC, xL + 4, yWallTop - 2, xR - xL - 8, 4, '#56648c');
  rect(baseC, xL + 4, yWallTop + 2, xR - xL - 8, 2, '#1d2238');
  for (let mx = xL + 10; mx < xR - 18; mx += 22) {
    // 城楼主体范围以外画垛口，城楼脚下做平座栏杆
    if (mx > 336 && mx < 612) continue;
    rect(baseC, mx, yWallTop - 11, 14, 10, '#2c3554');
    rect(baseC, mx, yWallTop - 12, 14, 2, '#6c7ca6');
    rect(baseC, mx + 6, yWallTop - 7, 2, 4, '#14182b'); // 射孔
  }
  // 城墙根条石基座
  rect(baseC, xL - 2, yWallBot - 5, xR - xL + 4, 5, '#1d2238');
  rect(baseC, xL - 2, yWallBot - 5, xR - xL + 4, 1, '#58648a');

  // 2) 中央拱形城门洞（门洞向内退深，灯火透出御道，朱漆铜钉大门向内敞开）
  const archL = 434, archR = 526, archSpring = 266, archRad = 46;
  const archPts = [];
  for (let i = 0; i <= 24; i++) {
    const a = PI + (i / 24) * PI;
    archPts.push(round(480 + cos(a) * archRad), round(archSpring + sin(a) * (archRad * 0.62)));
  }
  archPts.push(archR, yWallBot, archL, yWallBot);
  // 拱券石外圈（砖石发券）
  const rimPts = [];
  for (let i = 0; i <= 24; i++) {
    const a = PI + (i / 24) * PI;
    rimPts.push(round(480 + cos(a) * (archRad + 8)), round(archSpring + sin(a) * ((archRad + 8) * 0.62)));
  }
  rimPts.push(archR + 8, yWallBot, archL - 8, yWallBot);
  lsScan(baseC, rimPts, (xx, yy) => {
    const ang = atan2((yy - archSpring) / 0.62, xx - 480);
    return (floor(ang * 9) & 1) ? '#465278' : '#354062';
  });
  // 门洞深处（退远拱券砖顶 + 城内远街温暖雾光与点点远灯，不画生硬实心黄圆）
  lsScan(baseC, archPts, (xx, yy) => {
    const ny = clamp((yy - (archSpring - archRad * 0.62)) / (yWallBot - (archSpring - archRad * 0.62)));
    const nx = abs(xx - 480) / archRad;
    if (ny < 0.34) return nx > 0.6 ? '#140e1d' : '#241828';
    const v = clamp((ny - 0.25) * 0.85 - nx * 0.45);
    return v > 0.35 ? '#482624' : v > 0.15 ? '#2e1a22' : '#1b111e';
  });
  lsScan(litC, archPts, (xx, yy) => {
    const ny = clamp((yy - (archSpring - archRad * 0.62)) / (yWallBot - (archSpring - archRad * 0.62)));
    const nx = abs(xx - 480) / archRad;
    // 门洞内两侧有石壁阴影，中央深处透出城内灯市暖霞
    const haze = clamp(1.15 - hypot(nx * 1.15, (ny - 0.72) * 1.25));
    const idx = floor(haze * 5 + lsBayer(xx, yy) - 0.3);
    if (idx < 0) return null;
    return ['#5e2620', '#8c3f24', '#bc642c', '#e29642', '#f6c86e'][min(4, idx)];
  });
  // 门洞深处远影屋檐与小串灯（提示城内仍是繁华闹市）
  rect(baseC, 452, 272, 56, 16, '#2a1622');
  rect(litC, 456, 276, 48, 12, '#9a4c28');
  for (const [lx, ly] of [[458, 272], [468, 268], [480, 266], [492, 268], [502, 272]]) {
    dot(litC, lx, ly, '#ffe694', 2);
  }
  // 敞开在洞口两侧的朱漆铜钉城门扇
  for (const [dx0, dx1] of [[archL + 2, archL + 13], [archR - 13, archR - 2]]) {
    for (const c of [baseC, latC]) {
      rect(c, dx0, archSpring - 4, dx1 - dx0, yWallBot - archSpring + 4, c === latC ? '#7c1a1a' : '#4a1014');
      for (let py = archSpring; py < yWallBot - 4; py += 6) {
        dot(c, dx0 + 3, py, '#e8b84c'); dot(c, dx1 - 4, py, '#e8b84c');
      }
    }
  }
  // 门洞深处远影灯串（提示城内仍是繁华闹市）
  for (const [lx, ly] of [[466, 266], [480, 262], [494, 266]]) {
    dot(litC, lx, ly, '#fff4be', 2);
  }

  // 3) 城楼须弥座与平座栏杆（承托城楼一层）
  const tL = 342, tR = 618, yF1Bot = 222, yF1Top = 160;
  rect(baseC, tL - 8, yF1Bot - 5, tR - tL + 16, 7, '#5c6688');
  rect(baseC, tL - 6, yF1Bot - 4, tR - tL + 12, 5, '#3b4260');
  rect(baseC, tL - 8, yF1Bot - 6, tR - tL + 16, 1, '#98a6cc');

  // 4) 城楼一层（五开间朱漆列柱、满堂雕花格扇窗、青绿彩画大额枋、斗拱与重檐下顶）
  lsScan(baseC, laRectQ(tL, yF1Top, tR, yF1Bot - 5), (xx, yy) => yy % 6 === 0 ? '#241016' : '#3a181e');
  const cols1 = [348, 400, 452, 508, 560, 612];
  const f1Glows = cols1.map(cx => [cx, 192, 34]);
  laWashWall(litC, laRectQ(tL, yF1Top, tR, yF1Bot - 5), f1Glows, LA_WALL_GLOW);
  for (let i = 0; i < cols1.length - 1; i++) {
    const bx0 = cols1[i] + 5, bx1 = cols1[i + 1] - 5;
    if (i === 2) laPaintWindowBay(baseC, litC, latC, laRectQ(bx0, 174, bx1, yF1Bot - 8), 4, 3);
    else laPaintWindowBay(baseC, litC, latC, laRectQ(bx0, 176, bx1, 206), 3, 2, yF1Bot - 6);
  }
  for (const cx of cols1) laDrawColumn(baseC, latC, cx, yF1Top + 4, yF1Bot - 5, 6);
  // 城楼平座朱漆栏杆
  for (const [c, pCol, rCol] of [[baseC, '#5c1e1c', '#7c2822'], [latC, '#922a22', '#be3c2a']]) {
    rect(c, tL - 6, yF1Bot - 15, tR - tL + 12, 2, rCol);
    rect(c, tL - 6, yF1Bot - 7, tR - tL + 12, 2, pCol);
    for (let rx = tL - 4; rx <= tR + 4; rx += 6) rect(c, rx, yF1Bot - 14, 1, 8, pCol);
    for (const cx of cols1) { rect(c, cx - 2, yF1Bot - 17, 4, 12, rCol); dot(c, cx, yF1Bot - 18, '#f0c054'); }
  }
  // 城楼一层青绿彩画大额枋与斗拱
  lsBeamQuad(baseC, laRectQ(tL - 4, yF1Top + 6, tR + 4, yF1Top + 14), { segs: 16, large: true });
  lsScan(litC, laRectQ(tL - 4, yF1Top + 6, tR + 4, yF1Top + 14), (xx, yy) => lsBayer(xx, yy) < 0.36 ? '#f0a44c' : null);
  lsDougongRow(baseC, tL - 4, tR + 4, yF1Top - 2, 9, { step: 11 });

  // 城楼下重檐（宽展飞檐，直接承挂「五谷丰登」四盏字灯！）
  const eave1L = [312, 158], eave1R = [648, 158], ridge1L = [364, 134], ridge1R = [596, 134];
  laPunch([litC, latC], [ridge1L, ridge1R, eave1R, eave1L]);
  lsRoofQuad(baseC, ridge1L, ridge1R, eave1L, eave1R, { sag: 2.6, hornL: 9, hornR: 9, cols: 48, uy: 6, ridge: false });
  // 下重檐垂脊与金饰
  for (const [a, b] of [[ridge1L, eave1L], [ridge1R, eave1R]]) {
    line(baseC, a[0], a[1], b[0], b[1] - 3, '#131a2e', 4);
    line(baseC, a[0], a[1] - 1, b[0], b[1] - 4, '#7d92bc', 1);
  }
  lsScan(litC, laRectQ(322, 157, 638, 162), laSoffitGlow);

  // 5) 城楼二层（三开间高阁、雕花格窗、平座回廊、「丰年」御匾、重檐歇山大顶）
  const uL = 376, uR = 584, yF2Bot = 138, yF2Top = 104;
  lsScan(baseC, laRectQ(uL, yF2Top, uR, yF2Bot), (xx, yy) => yy % 6 === 0 ? '#261218' : '#3e1a22');
  const cols2 = [382, 434, 526, 578];
  laWashWall(litC, laRectQ(uL, yF2Top, uR, yF2Bot), cols2.map(cx => [cx, 122, 32]), LA_WALL_GLOW);
  for (let i = 0; i < cols2.length - 1; i++) {
    laPaintWindowBay(baseC, litC, latC, laRectQ(cols2[i] + 5, 113, cols2[i + 1] - 5, 132), i === 1 ? 4 : 2, 1, yF2Bot);
  }
  for (const cx of cols2) laDrawColumn(baseC, latC, cx, yF2Top + 2, yF2Bot, 5);
  // 二层平座栏杆
  for (const [c, pCol, rCol] of [[baseC, '#5c1e1c', '#7c2822'], [latC, '#962e24', '#c4422c']]) {
    rect(c, uL - 6, yF2Bot - 8, uR - uL + 12, 2, rCol);
    for (let rx = uL - 4; rx <= uR + 4; rx += 5) rect(c, rx, yF2Bot - 7, 1, 7, pCol);
  }
  lsBeamQuad(baseC, laRectQ(uL - 2, yF2Top + 2, uR + 2, yF2Top + 9), { segs: 10, large: false });
  lsDougongRow(baseC, uL - 2, uR + 2, yF2Top - 5, 8, { step: 10 });

  // 城楼歇山主顶（宽正脊、双鸱吻、中央宝顶，气势雄伟）
  const rTopL = [408, 74], rTopR = [552, 74], eTopL = [350, 102], eTopR = [610, 102];
  laPunch([litC, latC], [rTopL, rTopR, eTopR, eTopL]);
  lsRoofQuad(baseC, rTopL, rTopR, eTopL, eTopR, { sag: 3.0, hornL: 10, hornR: 10, cols: 44, uy: 6, ridgeH: 4, sagR: 0.6 });
  for (const [a, b] of [[rTopL, eTopL], [rTopR, eTopR]]) {
    line(baseC, a[0], a[1], b[0], b[1] - 3, '#131a2e', 4);
    line(baseC, a[0], a[1] - 1, b[0], b[1] - 4, '#889ec9', 1);
    dot(baseC, round(lsLerp(a[0], b[0], 0.55)), round(lsLerp(a[1], b[1], 0.55)) - 2, '#f0c258');
  }
  // 城楼正脊中央鎏金宝顶
  poly(baseC, [474, 72, 486, 72, 484, 67, 476, 67], '#8c5c1c');
  rect(baseC, 476, 67, 8, 1, '#f6c860');
  oval(baseC, 480, 63, 3, 4, '#e6b44a');
  dot(baseC, 479, 62, '#fff4be', 2);

  // 城楼「丰年」描金大匾（高悬二层檐下正中，点灯后边缘泛暖金）
  for (const c of [baseC, latC]) {
    rect(c, 451, 105, 58, 22, '#2c180c');
    rect(c, 452, 106, 56, 20, c === latC ? '#f4c85e' : '#c49234');
    rect(c, 453, 107, 54, 18, '#8a5c1c');
    rect(c, 454, 108, 52, 16, '#141226');
    for (let xx = 456; xx < 504; xx += 4) { dot(c, xx, 109, '#b88c38'); dot(c, xx, 122, '#8c6428'); }
    laPaintGlyph(c, LANTERN_PLAQUE_GLYPHS['丰'], 464, 109, c === latC ? '#fff09c' : '#e8c468', '#5c3810');
    laPaintGlyph(c, LANTERN_PLAQUE_GLYPHS['年'], 485, 109, c === latC ? '#fff09c' : '#e8c468', '#5c3810');
  }
}

/* ── 两侧连续退远街屋（真正面向街心的斜透视铺面 + 错落飞檐 + 临街山墙厚重立面） ── */
const LA_PLANK = (xx, yy) => (yy % 5 === 0 ? '#261316' : '#3a1e20');
const LA_WALL_GLOW = ['#4a2422', '#642f24', '#843f26', '#a4552c', '#c06c34'];
const LA_UPPER_GLOW = ['#5c3a40', '#7a4a42', '#9c6244', '#bc7c4a'];
const laSoffitGlow = (xx, yy) => xx % 4 === 0 ? '#6e3020' : lsBayer(xx, yy) < 0.4 ? '#c8743a' : xx % 4 === 1 ? '#a64e28' : '#b86030';

function laPunch(layers, pts) {
  for (const c of layers) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    poly(c, pts.flatMap(p => p.map(round)), '#000');
    c.restore();
  }
}

function laDrawColumn(baseC, latC, cx, yT, yB, w) {
  const x0 = cx - (w >> 1), ph = 3;
  for (const c of [baseC, latC]) {
    rect(c, x0 - 2, yB - ph, w + 4, ph, '#2b2e46');
    rect(c, x0 - 2, yB - ph, w + 4, 1, c === latC ? '#8a7f86' : '#7c84a6');
  }
  const h = max(2, yB - ph - yT);
  rect(baseC, x0 - 1, yT, w + 2, h, '#2e0a0e');
  rect(baseC, x0, yT, w, h, LP.redDark);
  rect(baseC, x0 + 1, yT, max(1, w - 2), h, LP.red);
  rect(latC, x0, yT, w, h, '#8c1c1a');
  rect(latC, x0 + 1, yT, max(1, w - 2), h, '#b82a20');
  rect(latC, x0 + 1, yT + 2, 1, max(1, h - 4), '#dc4a30');
  rect(latC, x0, yT + 2, w, 1, '#c89034');
}

function laWashWall(litC, q, glows, pal) {
  lsScan(litC, q, (xx, yy) => {
    let g = 0.14;
    for (const [gx, gy, r] of glows) g += 0.95 * Math.exp(-(((xx - gx) / r) ** 2 + ((yy - gy) / (r * 1.15)) ** 2) * 1.5);
    const i = floor(min(0.999, g) * pal.length + lsBayer(xx, yy) - 0.35 - (yy % 5 === 0 ? 0.9 : 0));
    return i < 0 ? null : pal[min(pal.length - 1, i)];
  });
}

function laPaintDoorBay(baseC, litC, latC, q) {
  const x0 = min(q[0], q[6]), x1 = max(q[2], q[4]), yT = min(q[1], q[3]), yB = max(q[5], q[7]);
  const w = max(6, x1 - x0), h = max(8, yB - yT);
  lsScan(baseC, q, '#1b0d12');
  lsScan(litC, q, (xx, yy) => {
    const nx = (xx - x0) / w, ny = (yy - yT) / h, d = hypot(nx - 0.5, ny - 0.56);
    const idx = floor(clamp(1.05 - d * 1.1) * 4 + lsBayer(xx, yy) - 0.35);
    return idx < 0 ? '#5c261c' : ['#863a20', '#b45c26', '#dc8a34', '#f2ba58'][min(3, idx)];
  });
  // 门框四边（严格贴合透视四边形）
  for (const [c, col] of [[baseC, '#441214'], [latC, '#8a221c']]) {
    line(c, q[0], q[1], q[2], q[3], col, 2);
    line(c, q[2], q[3], q[4], q[5], col, 2);
    line(c, q[4], q[5], q[6], q[7], col, 2);
    line(c, q[6], q[7], q[0], q[1], col, 2);
  }
  // 店内温暖柜台剪影
  const ct = lsSubQuad(q, 0.08, 0.68, 0.92, 0.96);
  lsScan(baseC, ct, '#2c1614');
  lsScan(litC, ct, '#6e381c');
}

function laPaintWindowBay(baseC, litC, latC, q, nV, nH, yFloor) {
  lsWinQuad(baseC, litC, latC, q, { barsV: nV, barsH: nH });
  if (yFloor) {
    const pan = [q[6], q[7] + 2, q[4], q[5] + 2, q[4], yFloor, q[6], yFloor];
    lsScan(baseC, pan, '#2a1418');
    lsScan(litC, pan, (xx, yy) => lsBayer(xx, yy) < 0.5 ? '#6e3426' : '#582a22');
  }
}

// 绘制一进沿街斜透视铺面（面向街心的主立面 + 面向镜头的近端山墙 + 斜挑飞檐）
function laPaintStreetBuilding(h, lamps) {
  const { side, y0, y1, curb, outer, floors, h1, h2 = 0, roofH, bays } = h;
  const tower = floors === 2;
  const totalH = h1 + (tower ? h2 : 0);
  const foot = y1;
  const midY = round(y0 * 0.35 + y1 * 0.65);

  // 将任意 (进深插值 t∈[0,1], 离地高度 Z) 映射到沿街面屏幕坐标
  const fPt = (t, Z) => laP(curb, lsLerp(y0, y1, t), Z);
  // 近端面向镜头的外山墙边缘（收束在画卷宽度之内，给远景双塔与夜色留呼吸感）
  const outXAt = y => 480 + side * min(abs(outer * laS(y)), laScrollHalfW(y) - 6);
  const gPt = (y, Z) => [outXAt(y), y - Z * laS(y)];

  const card = laCard(h.id, foot, (baseC, litC, latC) => {
    const q = (...pts) => pts.flatMap(p => p.map(round));

    // A) 面向镜头的近端传统宋式山墙（青砖夯墙 + 穿斗木构梁柱 + 细密花格窗，不画巨型现代方窗！）
    const pC0 = fPt(1, 0), pCT = fPt(1, totalH);
    const pO0 = gPt(y1, 0), pOT = gPt(y1, totalH);
    const gablePeakX = (pCT[0] + pOT[0]) * 0.5 + side * 4;
    const gablePeakY = pCT[1] - roofH * laS(y1) * 0.88;
    const gablePoly = q(pC0, pCT, [gablePeakX, gablePeakY], pOT, pO0);
    lsScan(baseC, gablePoly, (xx, yy) => {
      if (yy < pCT[1]) return yy % 4 === 0 ? '#180f18' : '#261722'; // 山花木板
      const row = floor(yy / 5), brick = floor((xx + (row & 1) * 6) / 12);
      if (yy % 5 === 0 || (xx + (row & 1) * 6) % 12 === 0) return '#1a121c';
      return laHash(brick, row) < 0.45 ? '#2c1c28' : '#362230';
    });
    lsScan(litC, gablePoly, (xx, yy) => {
      const nearStreet = clamp(1 - abs(xx - pC0[0]) / max(28, abs(pO0[0] - pC0[0])));
      return nearStreet > 0.25 && lsBayer(xx, yy) < nearStreet * 0.56 ? '#5e3026' : null;
    });
    // 山墙外沿朱柱、穿斗中柱与夯石基脚
    const xMinG = round(min(pC0[0], pO0[0])), xMaxG = round(max(pC0[0], pO0[0])), gW = xMaxG - xMinG;
    rect(baseC, xMinG, round(y1) - 6, gW, 6, '#282e46');
    rect(baseC, xMinG, round(y1) - 6, gW, 1, '#68749a');
    for (const f of [0.06, 0.50, 0.94]) {
      const cx = round(xMinG + gW * f);
      laDrawColumn(baseC, latC, cx, round(pCT[1]), round(y1) - 4, 4);
    }
    // 最前排 l4 / r4 山墙：开精致宋式双联格窗（与前方粮摊、灯摊和谐成背景，不抢主焦点！）
    if ((h.id === 'l4' || h.id === 'r4') && gW > 70) {
      const midG = round((xMinG + xMaxG) * 0.5);
      // 底层一左一右两扇窄木格窗（避开下方粮摊/灯摊，只露温暖木格微光）
      const y1T = round(y1 - h1 * laS(y1) * 0.72), y1B = round(y1 - h1 * laS(y1) * 0.28);
      laPaintWindowBay(baseC, litC, latC, laRectQ(xMinG + 14, y1T, midG - 10, y1B), 3, 2);
      laPaintWindowBay(baseC, litC, latC, laRectQ(midG + 10, y1T, xMaxG - 14, y1B), 3, 2);
      // 二层雕花栏杆与三开间精致花格窗
      if (tower) {
        const y2B = round(y1 - (h1 + 14) * laS(y1)), y2T = round(y1 - (totalH - 12) * laS(y1));
        laPaintWindowBay(baseC, litC, latC, laRectQ(xMinG + 16, y2T, midG - 8, y2B), 4, 2);
        laPaintWindowBay(baseC, litC, latC, laRectQ(midG + 8, y2T, xMaxG - 16, y2B), 4, 2);
        // 一二层间山墙小挑檐（彻底打破平箱感！）
        const yBelt = round(y1 - h1 * laS(y1));
        rect(baseC, xMinG - 4, yBelt - 3, gW + 8, 5, '#19223a');
        rect(baseC, xMinG - 4, yBelt - 4, gW + 8, 2, '#6276a4');
        rect(baseC, xMinG - 2, yBelt + 2, gW + 4, 2, '#4a1816');
      }
    }
    // 山墙梁枋与山花人字博风板（宋式悬山韵味）
    for (const Z of tower ? [h1, totalH] : [totalH]) {
      const a = fPt(1, Z), b = gPt(y1, Z);
      line(baseC, a[0], a[1], b[0], b[1], '#4c1818', 3);
      line(latC, a[0], a[1], b[0], b[1], '#8c2c22', 2);
    }
    line(baseC, pCT[0], pCT[1], gablePeakX, gablePeakY, '#141c30', 4);
    line(baseC, pOT[0], pOT[1], gablePeakX, gablePeakY, '#141c30', 4);
    line(baseC, pCT[0], pCT[1] - 1, gablePeakX, gablePeakY - 1, '#7a90ba', 1);
    line(baseC, pOT[0], pOT[1] - 1, gablePeakX, gablePeakY - 1, '#7a90ba', 1);
    // 山花正中悬鱼木雕
    rect(baseC, round(gablePeakX) - 2, round(gablePeakY) + 3, 4, 7, '#a8742a');
    dot(baseC, round(gablePeakX), round(gablePeakY) + 9, '#f2c862', 2);

    // B) 面向街心的主斜透视立面（店铺大门、暖窗、红柱、彩画额枋全部沿街退远！）
    const wall1 = q(fPt(0, h1), fPt(1, h1), fPt(1, 0), fPt(0, 0));
    lsScan(baseC, wall1, LA_PLANK);
    const glows1 = [];
    for (let i = 0; i < bays; i++) {
      const mp = fPt((i + 0.5) / bays, h1 * 0.48);
      glows1.push([mp[0], mp[1], 32 * laS(lsLerp(y0, y1, (i + 0.5) / bays))]);
    }
    laWashWall(litC, wall1, glows1, LA_WALL_GLOW);

    // 底层台基石沿
    const plinth = q(fPt(0, 7), fPt(1, 7), fPt(1, 0), fPt(0, 0));
    lsScan(baseC, plinth, '#303652');
    line(baseC, ...fPt(0, 7), ...fPt(1, 7), '#7c86ac', 1);

    // 底层各开间门窗（沿透视梯形逐间绘制）
    for (let i = 0; i < bays; i++) {
      const t0 = (i + 0.14) / bays, t1 = (i + 0.86) / bays;
      if (h.door.includes(i)) {
        laPaintDoorBay(baseC, litC, latC, q(fPt(t0, h1 * 0.78), fPt(t1, h1 * 0.78), fPt(t1, 7), fPt(t0, 7)));
      } else {
        laPaintWindowBay(baseC, litC, latC, q(fPt(t0, h1 * 0.76), fPt(t1, h1 * 0.76), fPt(t1, h1 * 0.30), fPt(t0, h1 * 0.30)), 2, 2);
      }
    }
    // 底层朱漆立柱与彩画额枋
    for (let i = 0; i <= bays; i++) {
      const t = i / bays, topP = fPt(t, h1 * 0.90), botP = fPt(t, 6);
      const cw = max(2, round(4.5 * laS(lsLerp(y0, y1, t))));
      laDrawColumn(baseC, latC, round(botP[0]), round(topP[1]), round(botP[1]), cw);
    }
    lsBeamQuad(baseC, q(fPt(0, h1 * 0.92), fPt(1, h1 * 0.92), fPt(1, h1 * 0.80), fPt(0, h1 * 0.80)), { segs: bays * 3 });

    // C) 若为二层阁楼：画挑出腰檐、二层白墙暖窗、平座木栏杆
    if (tower) {
      const wall2 = q(fPt(0, totalH), fPt(1, totalH), fPt(1, h1), fPt(0, h1));
      lsScan(baseC, wall2, (xx, yy) => yy % 7 === 0 ? '#342432' : '#483444');
      const glows2 = [];
      for (let i = 0; i < bays; i++) {
        const mp = fPt((i + 0.5) / bays, h1 + h2 * 0.52);
        glows2.push([mp[0], mp[1], 28 * laS(lsLerp(y0, y1, (i + 0.5) / bays))]);
      }
      laWashWall(litC, wall2, glows2, LA_UPPER_GLOW);
      for (let i = 0; i < bays; i++) {
        const t0 = (i + 0.14) / bays, t1 = (i + 0.86) / bays;
        laPaintWindowBay(baseC, litC, latC, q(fPt(t0, h1 + h2 * 0.78), fPt(t1, h1 + h2 * 0.78), fPt(t1, h1 + h2 * 0.24), fPt(t0, h1 + h2 * 0.24)), 2, 1);
      }
      for (let i = 0; i <= bays; i++) {
        const t = i / bays, topP = fPt(t, totalH - 4), botP = fPt(t, h1);
        laDrawColumn(baseC, latC, round(botP[0]), round(topP[1]), round(botP[1]), max(2, round(4 * laS(lsLerp(y0, y1, t)))));
      }
      // 二层挑台栏杆
      const rT0 = fPt(0, h1 + 18), rT1 = fPt(1, h1 + 18), rB0 = fPt(0, h1 + 2), rB1 = fPt(1, h1 + 2);
      for (const [c, col] of [[baseC, '#7c2e22'], [latC, '#b0482e']]) {
        line(c, rT0[0], rT0[1], rT1[0], rT1[1], col, 2);
        line(c, rB0[0], rB0[1], rB1[0], rB1[1], col, 2);
        const posts = max(6, bays * 4);
        for (let k = 0; k <= posts; k++) {
          const u = k / posts;
          line(c, lsLerp(rT0[0], rT1[0], u), lsLerp(rT0[1], rT1[1], u), lsLerp(rB0[0], rB1[0], u), lsLerp(rB0[1], rB1[1], u), col, 1);
        }
      }
      // 朝街心探出的斜挑腰檐（一二层之间的重檐瓦垄！）
      const wR0 = fPt(0, h1 + 4), wR1 = fPt(1, h1 + 4);
      const wE0 = laP(curb - side * 26, y0, h1 - 12), wE1 = laP(curb - side * 26, y1 + 2, h1 - 12);
      const waistQ = side < 0 ? [wR0, wR1, wE0, wE1] : [wR1, wR0, wE1, wE0];
      laPunch([litC, latC], [wR0, wR1, wE1, wE0]);
      lsRoofQuad(baseC, waistQ[0], waistQ[1], waistQ[2], waistQ[3], { sag: 1.2, hornL: 3, hornR: 3, cols: 14, uy: 4, ridge: false });
      lsScan(litC, q(wE0, wE1, [wE1[0], wE1[1] + 5], [wE0[0], wE0[1] + 5]), laSoffitGlow);
    }

    // D) 斜透视主屋顶：从朝外侧屋脊斜倾覆盖向街心飞檐（视角压低后只见优雅斜檐与翘角，不见呆板大平面！）
    const eaveIn0 = laP(curb - side * 32, y0 - 2, totalH - 10);
    const eaveIn1 = laP(curb - side * 34, y1 + 4, totalH - 10);
    const ridgeOut0 = [lsLerp(fPt(0, totalH)[0], gPt(y0, totalH)[0], 0.58), fPt(0, totalH + roofH)[1]];
    const ridgeOut1 = [lsLerp(fPt(1, totalH)[0], gPt(y1, totalH)[0], 0.58), fPt(1, totalH + roofH)[1]];
    const roofArgs = side < 0 ? [ridgeOut0, ridgeOut1, eaveIn0, eaveIn1] : [ridgeOut1, ridgeOut0, eaveIn1, eaveIn0];
    laPunch([litC, latC], [ridgeOut0, ridgeOut1, eaveIn1, eaveIn0]);
    lsRoofQuad(baseC, roofArgs[0], roofArgs[1], roofArgs[2], roofArgs[3], {
      sag: 1.8, hornL: 6, hornR: 6, cols: max(12, bays * 6), uy: 5, ridgeH: 3, sagR: 0.5
    });
    // 近端垂脊与飞翘檐角
    line(baseC, ridgeOut1[0], ridgeOut1[1], eaveIn1[0], eaveIn1[1] - 3, '#131a2e', 4);
    line(baseC, ridgeOut1[0], ridgeOut1[1] - 1, eaveIn1[0], eaveIn1[1] - 4, '#889ec9', 1);
    lsScan(litC, q(eaveIn0, eaveIn1, [eaveIn1[0], eaveIn1[1] + 5], [eaveIn0[0], eaveIn0[1] + 5]), laSoffitGlow);

    // 铺面招牌（「米」/「灯」）、檐下晒粮、挑旗杆
    if (h.sign) {
      const sp = fPt(0.55, h1 * 0.84), sx = round(sp[0]), sy = round(sp[1]);
      for (const c of [baseC, latC]) {
        rect(c, sx - 11, sy, 22, 19, '#2c1612');
        rect(c, sx - 10, sy + 1, 20, 17, '#c89434');
        rect(c, sx - 9, sy + 2, 18, 15, '#5e1412');
        if (h.sign === '米') lsPixelGlyph(c, '米', sx - 8, sy + 2, '#f8d878');
        else diamond(c, sx, sy + 9, 5, '#f8d878');
      }
    }
    if (h.harvest) {
      const hp = fPt(0.28, h1 * 0.86);
      for (const c of [baseC, latC]) {
        lsCornBunch(c, round(hp[0]), round(hp[1]), 14, 0);
        lsChiliString(c, round(hp[0]) + 10, round(hp[1]) + 2, 16, 0, 5);
      }
    }
    if (h.banner) {
      const b = h.banner, bp = fPt(0.65, b.Z), bx = round(bp[0]), by = round(bp[1]), dir = -side;
      for (const c of [baseC, latC]) {
        line(c, bx, by, bx + dir * (b.w + 8), by, '#2c1612', 3);
        line(c, bx, by - 1, bx + dir * (b.w + 8), by - 1, '#985c34', 1);
      }
    }
  }, { d: laD(midY) });

  // 在斜挑飞檐下挂一排透视缩放的宫灯与圆灯
  const hang = (idx, Z, upper, sz) => {
    const t = clamp((idx + 0.35) / (bays + 0.5), 0.14, 0.88);
    const yy = lsLerp(y0, y1, t), s = laS(yy);
    const [hx, hy] = laP(curb - side * 24, yy, Z - 10);
    const palace = (idx + (side > 0 ? 1 : 0) + (upper ? 1 : 0)) % 3 === 1;
    lamps.push(laLamp(h.id, round(hx), round(hy) + 3, max(3, round(5 * s)), max(0.32, sz * s),
      palace ? 'palace' : 'round', round(hx), round(yy) + 2, side, { upper, pal: (idx + (upper ? 1 : 0)) % 4 === 3 ? 1 : 0 }));
  };
  for (const i of h.lamps || []) hang(i, tower ? h1 - 2 : totalH, false, 0.62);
  for (const i of h.upper || []) hang(i, totalH, true, 0.54);
  return card;
}

/* ── 灯位生成 ── */
function laLamp(layer, hookX, hookY, cordLen, s, kind, fx, fy, side, more = {}) {
  const m = kind === 'palace' ? lsPalaceMetrics(s) : lsRoundMetrics(s);
  const y = hookY + cordLen - (kind === 'palace' ? m.topOff : m.topYOff);
  const [a, b] = side > 0 || layer === 'gate' ? [0, LANTERN_STAGE_U[0]] : [LANTERN_STAGE_U[0], LANTERN_STAGE_U[1]];
  return {
    x: hookX, y, hookX, hookY, cordLen, s, kind, pal: 0, layer, u: lanternNearestU(hookX, y, a, b),
    lit: 0.08, kick: 0, om: 0, th: 0, phase: hookX * 0.07 + hookY * 0.03, side, fx, fy, ...more
  };
}

/* ── 街灯杆、粮摊、灯摊与街口主宫灯 ── */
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
const laShadow = (c, x, y, rx, ry, a = 0.55) => oval(c, round(x), round(y), rx, ry, 'rgba(10,7,20,' + a + ')');

function laPostCard(X, y, i, lamps) {
  const s = laS(y), x = round(laX(X, y)), sd = X > 0 ? -1 : 1, top = round(y - 74 * s), arm = round(11 * s), hx = x + sd * arm;
  const card = laCard('post' + i, y, c => {
    laShadow(c, x, y, max(3, round(6 * s)), 2);
    rect(c, x - 3, y - 4, 6, 4, '#2b2e46'); rect(c, x - 3, y - 4, 6, 1, '#7c84a6');
    rect(c, x - 2, top, 4, max(4, y - 4 - top), '#22100e');
    rect(c, x - 1, top, 2, max(4, y - 4 - top), '#6a3222'); rect(c, x - 1, top, 1, max(4, y - 4 - top), '#a85a3c');
    rect(c, min(x, hx) - 1, top + 3, arm + 3, 2, '#2c1612'); rect(c, min(x, hx) - 1, top + 3, arm + 3, 1, '#8c5230');
    poly(c, [x - 5, top + 1, x + 5, top + 1, x + 2, top - 3, x - 2, top - 3], '#26304c');
    dot(c, x - 1, top - 5, '#e6b44a', 2);
  });
  lamps.push(laLamp('post' + i, hx, top + 5, max(3, round(4 * s)), max(0.36, 0.64 * s), 'round', hx, y, X > 0 ? 1 : -1));
  return card;
}

function laGrainCards() {
  const y = 418, X0 = -362, X1 = -254, Z = 18, s = laS(y), xa = round(laX(X0, y)), xb = round(laX(X1, y));
  const front = round(y - Z * s);
  const table = laCard('grain', y, c => {
    lsPerson(c, 196, 398, round(LA_PERSON * laS(398)), { robe: 'blue', view: 'front', hair: 'cap', sash: '#c89634', lightDir: 1 });
    laShadow(c, (xa + xb) / 2, y, (xb - xa) / 2 + 3, 3, 0.6);
    laBox(c, X0, X1, y, 16, Z, { front: '#3c1412', top: '#8a4c2c', side: '#2a0f0e', rim: '#c47c46' });
    rect(c, xa + 1, front + 2, xb - xa - 2, max(2, y - front - 4), '#6e221a');
    for (let i = 0; i < 3; i++) {
      const w = (xb - xa - 8) / 3, px = round(xa + 4 + i * w), pw = max(4, round(w) - 4), py = front + 3, ph = max(4, y - front - 6);
      rect(c, px, py, pw, ph, '#8a5a28'); rect(c, px + 1, py + 1, max(2, pw - 2), max(2, ph - 2), '#5c1814');
      diamond(c, px + (pw >> 1), py + (ph >> 1), 3, '#d8a444');
    }
    const at = yy => round(yy - Z * laS(yy));
    lsBarrel(c, 174, at(406), 15, 10, 11, LP.wheat);
    lsBarrel(c, 214, at(406), 14, 9, 19, LP.rice);
    lsBasket(c, 240, at(408), 7, 7, LP.date, 31);
    lsWinnowTray(c, 194, at(412), 10, 3, LP.rice, 13);
    lsMound(c, 228, at(414), 7, 5, LP.wheat, 35);
    for (let i = 0; i < 16; i++) dot(c, 170 + ((i * 23) % 70), at(415) - ((i * 7) % 4), i % 2 ? '#f4cc6c' : '#d8a444');
  });
  const sacks = laCard('sacks', 430, c => {
    lsSack(c, 162, 424, 17, 17, 47);
    lsSack(c, 146, 430, 18, 18, 41);
    lsSack(c, 178, 430, 17, 16, 43);
    lsWinnowTray(c, 216, 427, 13, 4, LP.wheat, 17);
    lsBasket(c, 250, 428, 10, 9, LP.rice, 44);
  });
  const T = LANTERN_TASSEL_LAMP;
  const tassel = laCard('tassel', T.footY, c => {
    laShadow(c, T.poleX, T.footY, 7, 2);
    rect(c, T.poleX - 5, T.footY - 5, 10, 5, '#2b2e46'); rect(c, T.poleX - 5, T.footY - 5, 10, 1, '#7c84a6');
    laBambooPole(c, T.poleX, T.footY - 5, T.poleX, 308, 3);
    line(c, T.poleX - 5, 320, T.hookX + 5, 320, '#22150e', 4);
    line(c, T.poleX - 5, 319, T.hookX + 5, 319, '#8c6a3c', 2);
    line(c, T.poleX + 1, 332, T.hookX - 3, 321, '#5c4426', 2);
    rect(c, T.poleX - 3, 317, 6, 5, '#a82820'); rect(c, T.poleX - 3, 317, 6, 1, '#ee4832');
    rect(c, T.poleX - 1, 304, 3, 4, '#e6b44a');
    lsBasket(c, T.x + 2, 422, 11, 9, LP.wheat, 45);
  });
  return [table, sacks, tassel];
}

const LA_RACK = { y: 336, x0: 706, x1: 836, foot: 414 };
function laLampStallCard() {
  const y = 428, X0 = 248, X1 = 374, Z = 18, s = laS(y), xa = round(laX(X0, y)), xb = round(laX(X1, y));
  const front = round(y - Z * s), R = LA_RACK;
  return laCard('stall', y, c => {
    for (const x of [R.x0, R.x1]) { laShadow(c, x, R.foot, 6, 2); laBambooPole(c, x, R.foot, x, R.y - 5, 3); }
    laBambooPole(c, R.x0 - 8, R.y, R.x1 + 8, R.y, 3);
    line(c, R.x0 + 2, R.y + 13, R.x0 + 13, R.y + 1, '#5c6c30', 2);
    line(c, R.x1 - 2, R.y + 13, R.x1 - 13, R.y + 1, '#5c6c30', 2);
    for (const x of [R.x0, R.x1]) { rect(c, x - 3, R.y - 2, 6, 5, '#b82822'); dot(c, x, R.y, '#f05a3c'); }
    for (let xx = R.x0 - 6; xx <= R.x1 + 6; xx += 4) dot(c, xx, R.y + 2 + round(sin(xx * 0.09) * 1.4), (xx >> 2) % 2 ? '#e6b44a' : '#d43828');
    lsPerson(c, 800, 408, round(LA_PERSON * laS(408)), { robe: 'rose', view: 'front', hair: 'bun', sash: '#c89634', lightDir: -1 });
    laShadow(c, (xa + xb) / 2, y, (xb - xa) / 2 + 4, 3, 0.62);
    for (const X of [X0 + 3, X1 - 3]) { const p = laP(X, y - 16); rect(c, round(p[0]) - 2, p[1] - 15, 3, 15, '#2a120e'); }
    laBox(c, X0, X1, y, 16, Z, { front: '#4c1a14', top: '#8a4a2a', side: '#30100e', rim: '#c4824c' }, Z - 4);
    for (const x of [xa + 1, xb - 5]) { rect(c, x, front + 4, 4, max(2, y - front - 4), '#3c1c14'); rect(c, x + 1, front + 4, 2, max(2, y - front - 4), '#6e3820'); }
    rect(c, xa + 10, front + 1, max(10, xb - xa - 20), 13, '#982420');
    rect(c, xa + 10, front + 1, max(10, xb - xa - 20), 1, '#e8b84c'); rect(c, xa + 10, front + 12, max(10, xb - xa - 20), 1, '#c89634');
    for (let i = 0; i < 4; i++) { const gx = round(xa + 22 + i * max(10, xb - xa - 44) / 3); diamond(c, gx, front + 7, 3, '#e6b44a'); dot(c, gx, front + 7, '#8c1c18'); }
    rect(c, 820, front - 5, 11, 3, '#d8c298'); rect(c, 822, front - 7, 8, 2, '#b82822');
  });
}

function laHeroPoleCard() {
  const E = LANTERN_ENTRY, x = E.poleX, y = E.footY, top = 278;
  return laCard('hero', y, c => {
    laShadow(c, x, y, 10, 3, 0.6);
    poly(c, [x - 9, y + 1, x + 9, y + 1, x + 7, y - 7, x - 7, y - 7], '#2b2e46');
    rect(c, x - 7, y - 7, 14, 2, '#6c7496'); rect(c, x - 8, y - 2, 16, 1, '#454c6a');
    laBambooPole(c, x, y - 7, x, top, 5);
    rect(c, x - 4, top + 6, 8, 3, '#b82822'); rect(c, x - 2, top - 5, 4, 5, '#e8b84c'); dot(c, x - 2, top - 5, '#ffe89a', 2);
    const ax = E.hookX - 9, ay = E.hookY - 2;
    line(c, x + 7, ay, ax, ay, '#22150e', 5);
    line(c, x + 7, ay - 1, ax, ay - 1, '#6e5230', 3);
    line(c, x + 6, ay - 2, ax, ay - 2, '#a88450', 1);
    line(c, x - 2, ay + 28, x - 26, ay + 2, '#22150e', 4);
    line(c, x - 2, ay + 28, x - 26, ay + 2, '#5e4528', 2);
    for (const [bx, by] of [[x, ay], [E.hookX, ay], [x, ay + 26]]) { rect(c, bx - 3, by - 3, 6, 6, '#8c1e1a'); rect(c, bx - 3, by - 3, 6, 1, '#d83a2c'); }
  });
}

/* ── 行人：沿街向城门洞渐远缩小，近大远小，提灯映照湿石板 ── */
const LA_WALKERS = [
  [468, 294, 'back', 'ochre', 'cap', null], [492, 296, 'left', 'plum', 'bun', 'round'],
  [452, 302, 'right', 'green', 'cap', 'round'], [508, 304, 'left', 'rose', 'bun', 'lotus'],
  [440, 314, 'back', 'teal', 'bun', 'round'], [514, 316, 'back', 'indigo', 'scholar', null],
  [538, 326, 'left', 'crimson', 'doubleBun', 'rabbit'], [456, 328, 'back', 'brown', 'elder', 'staff'],
  [496, 336, 'left', 'orange', 'bun', 'round'], [422, 342, 'right', 'plum', 'bun', 'lotus'],
  [544, 348, 'front', 'cream', 'elder', 'round'], [478, 354, 'back', 'red', 'doubleBun', 'round'],
  [392, 358, 'right', 'blue', 'cap', null], [434, 370, 'left', 'rose', 'bun', 'rabbit'],
  [512, 374, 'front', 'indigo', 'topknot', null], [364, 382, 'right', 'crimson', 'scholar', 'round'],
  [492, 388, 'left', 'teal', 'cap', 'round'], [404, 396, 'right', 'ochre', 'bun', null],
  [566, 398, 'left', 'orange', 'bun', 'rabbit'], [346, 408, 'back', 'cream', 'elder', 'staff'],
  [518, 412, 'back', 'purple', 'doubleBun', 'lotus'], [596, 418, 'left', 'green', 'topknot', null],
  [356, 428, 'right', 'blue', 'bun', 'round'], [566, 430, 'left', 'rose', 'scholar', null]
];
function laWalkerCards(carried) {
  return LA_WALKERS.map(([x, y, view, robe, hair, lamp], i) => {
    const s = laS(y), ph = max(14, round(LA_PERSON * s));
    if (lamp && lamp !== 'staff') carried.push({ x: x + (view === 'left' || view === 'back' ? -1 : 1) * ph * 0.42, y: y + 1, s });
    return laCard('walker' + i, y, c => lsPerson(c, x, y, ph, {
      view, robe, hair, lamp, lightDir: lamp ? undefined : (x < 480 ? 1 : -1),
      collar: view === 'back' ? '#c8b494' : undefined, breeze: 0.4
    }));
  });
}

// 城楼下檐挂钩点（保留 'rope' 卡片 ID 与 lantern.js 衔接，去掉独立高杆，仅在下檐绘金挂扣）
function laRopeCard() {
  return laCard('rope', LA_GATE_Y + 1, c => {
    for (const [, wx] of LANTERN_WORDS) {
      const wy = round(LANTERN_ROPE(wx));
      rect(c, wx - 2, wy - 2, 5, 3, '#b82822');
      dot(c, wx, wy - 1, '#ffe08a');
    }
  }, { d: LA_GATE_D });
}

/* ── 外圈天空：四边抖动淡入深靛底色 ── */
const LANTERN_BG = '#0b1128';
function laBuildOuterSky() {
  const sky = sheet(1440, 860), c = sky;
  laPaintSkyPixels(c, 1440, 860, -240, -160, true);
  c.save();
  c.translate(240, 160);
  laPaintSkyStaticBodies(c);
  const windows = sheet(1440, 860);
  windows.translate(240, 160);
  laPaintSkyline(c, windows);
  c.restore();
  c.fillStyle = LANTERN_BG;
  for (let y = 0; y < 860; y++) {
    const v = min(y / 96, (859 - y) / 96);
    for (let x = 0; x < 1440; x++) {
      const e = min(v, min(x, 1439 - x) / 84);
      if (e < 1 && lsBayer(x, y) >= smooth(e)) c.fillRect(x, y, 1, 1);
    }
  }
  return { sky, windows };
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
  const lamps = [], carried = [];
  const cards = [
    laCard('gate', LA_GATE_Y, (c, g, a) => laPaintCityGateTower(c, g, a), { d: LA_GATE_D }),
    ...LA_STREET_ROWS.map(h => laPaintStreetBuilding(h, lamps)),
    ...LA_POSTS.map(([X, y], i) => laPostCard(X, y, i, lamps)),
    ...laGrainCards(), laLampStallCard(), laHeroPoleCard(), laRopeCard(), ...laWalkerCards(carried)
  ].sort((a, b) => a.foot - b.foot);
  // 城楼二层檐角四盏宫灯 + 门洞两侧灯
  for (const [hx, hy] of [[360, 102], [434, 102], [526, 102], [600, 102], [428, 250], [532, 250]]) {
    lamps.push(laLamp('gate', hx, hy, 5, hy < 150 ? 0.48 : 0.44, 'round', hx, LA_GATE_Y + 2, hx < 480 ? -1 : 1));
  }
  const banners = LA_STREET_ROWS.filter(h => h.banner).map(h => {
    const b = h.banner, bp = laP(h.curb, lsLerp(h.y0, h.y1, 0.65), b.Z), dir = -h.side;
    return { ...b, layer: h.id, x: dir > 0 ? round(bp[0]) + 4 : round(bp[0]) - 4 - b.w, y: round(bp[1]) + 1 };
  });
  return {
    ...laBuildFarArt(laBuildOuterSky()), cards, lamps, banners, ...laBuildGround(lamps, carried),
    fishLamp: { hookX: 770, hookY: LA_RACK.y + 1, x: 770, y: LA_RACK.y + 22, s: 0.84 },
    grainTargetY: 410, grainGroundY: 422
  };
}
