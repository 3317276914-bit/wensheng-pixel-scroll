'use strict';
/* ============================================================================
 * 卷四《灯火丰年》街景烘焙资产
 * 原则：
 *  1. 100% 纯 Canvas 像素原语（整数坐标 rect/dot/line/poly/lsScan + Bayer 离散色阶），不内嵌任何位图。
 *  2. 街面就是摊开的画卷。横向与进深由两根画轴的交点推出，见 laS / laX / laP；
 *     楼、坊、杆、摊、人一律先定落脚点，再从那里往上画，不另设灭点。
 *  3. 立着的东西各成一片（laCard），转动画卷时取落脚处的深度，脚不离地。
 * ==========================================================================*/

const LANTERN_VERSE = '千灯悬穗影，岁稔满锦城。';
const LANTERN_WINDOW = { x: 54, y: 35.85, w: 492, h: 336.3, sourceW: 1422, sourceH: 972 };
const LANTERN_BACK = 200, LANTERN_FRONT = 449;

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

/* ── 卷面投影：地面就是摊开的画卷，所有东西都按落脚点站在卷面上 ── */
// world.js 把卷面画成半宽 306 收到 414 的梯形，两条边线的交点就是整幅画的灭点。
// X 是以卷前沿为准的横向距离，y 是落脚点在画面上的纵坐标，Z 是离地高度。
const LA_VY = LANTERN_BACK - 306 * (LANTERN_FRONT - LANTERN_BACK) / 108;
const laS = y => (y - LA_VY) / (LANTERN_FRONT - LA_VY);
const laX = (X, y) => 480 + X * laS(y);
const laP = (X, y, Z = 0) => [laX(X, y), y - Z * laS(y)];
// 卷轴转动时，卷面远端和近端各向一边错开；立着的东西取落脚处的深度，才不会在卷面上打滑。
const laD = y => 2 * (y - LANTERN_BACK) / (LANTERN_FRONT - LANTERN_BACK) - 1;
const LA_PERSON = 36;
const laRectQ = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];

const LANTERN_BORDER = (() => {
  const w = y => 306 + 108 * (y - LANTERN_BACK) / (LANTERN_FRONT - LANTERN_BACK) - 5, t = LANTERN_BACK + 6, b = 433;
  return [[-60, -80], [1020, -80], [1020, t], [480 + w(t), t], [480 + w(b), b], [480 - w(b), b], [480 - w(t), t], [-60, t]];
})();

// lamps / upper 是挂灯的柱号；被前一座屋挡住的柱子不挂。
const LA_HOUSES = [
  { id: 'l1', kind: 'tower', x0: -294, x1: -170, y: 264, bays: 3, door: [1], lamps: [3], upper: [0, 1, 2, 3] },
  { id: 'r1', kind: 'hall', x0: 166, x1: 290, y: 262, bays: 3, door: [1], lamps: [0, 1] },
  { id: 'l2', kind: 'hall', x0: -354, x1: -190, y: 322, bays: 3, door: [2], lamps: [2, 3], banner: { kind: 'wine', variant: 0, w: 22, h: 38, Z: 50 } },
  { id: 'r2', kind: 'tower', x0: 198, x1: 350, y: 324, bays: 3, door: [0], lamps: [0, 1], upper: [0, 1, 2, 3], banner: { kind: 'tea', variant: 2, w: 20, h: 38, Z: 116 } },
  { id: 'l3', kind: 'hall', x0: -394, x1: -238, y: 380, bays: 3, door: [1, 2], lamps: [0, 1, 3], sign: true, harvest: true },
  { id: 'r3', kind: 'hall', x0: 258, x1: 394, y: 374, bays: 3, door: [1], lamps: [0, 3] }
];
// 街灯从街口排到牌坊，左右各站一列。右列少一根，给街口宫灯让位。
const LA_POSTS = [[116, 356], [116, 318], [116, 284], [-116, 284], [-116, 318], [-116, 358], [-116, 402]];
const LA_GATE_Y = 240;

/* ── 主焦点灯位常量 ── */
const LANTERN_ENTRY = { x: 622, y: 321, s: 1.5, d: laD(428), hookX: 622, hookY: 268, poleX: 666, footY: 428 };
const LANTERN_TASSEL_LAMP = { x: 288, y: 350, s: 0.92, d: laD(408), hookX: 288, hookY: 316, poleX: 270, footY: 408 };
const LANTERN_SPIN = { x: 738, y: 400 - lsMetricsSpin(1).footYOff, s: 1, d: laD(424), footY: 400 };

// 「五谷丰登」横绳系在牌坊前的两根灯杆上
const LA_POLE_X = 146, LA_POLE_Y = 272;
const LANTERN_ROPE_D = laD(LA_POLE_Y);
const LANTERN_ROPE_X0 = round(laX(-LA_POLE_X, LA_POLE_Y)), LANTERN_ROPE_X1 = round(laX(LA_POLE_X, LA_POLE_Y));
const LANTERN_ROPE = x => 42 + 9 * sin(PI * clamp((x - LANTERN_ROPE_X0) / (LANTERN_ROPE_X1 - LANTERN_ROPE_X0)));
const LANTERN_WORD_S = 1.56;
const LANTERN_WORD_CORD = 14;
const LANTERN_WORD_X = [390, 450, 510, 570];

/* ── 火星行走路径 [x, y, 落脚深度]：右侧檐灯 → 牌坊 → 左侧檐灯 → 谷穗灯 → 灯杆 → 横绳 ── */
const LANTERN_PATH = (() => {
  const ry = x => round(LANTERN_ROPE(x)) + 8, dR = LANTERN_ROPE_D;
  return [
    [LANTERN_ENTRY.x, LANTERN_ENTRY.y, LANTERN_ENTRY.d],
    [690, 330, laD(376)], [722, 338, laD(376)], [700, 296, laD(326)], [650, 282, laD(326)],
    [632, 232, laD(262)], [588, 206, laD(LA_GATE_Y)],
    [536, 184, laD(LA_GATE_Y)], [480, 172, laD(LA_GATE_Y)], [424, 184, laD(LA_GATE_Y)],
    [372, 206, laD(262)], [332, 232, laD(266)],
    [314, 284, laD(322)], [262, 304, laD(330)], [246, 334, laD(380)],
    [LANTERN_TASSEL_LAMP.x + 2, LANTERN_TASSEL_LAMP.y - 8, LANTERN_TASSEL_LAMP.d],
    [340, 270, laD(300)], [364, 170, dR], [366, 90, dR], [372, ry(372), dR],
    [395, ry(390), dR], [455, ry(450), dR], [515, ry(510), dR], [575, ry(570), dR], [592, 50, dR]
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
const LANTERN_WORD_U = LANTERN_WORD_X.map(x => lanternNearestU(x + 5, round(LANTERN_ROPE(x)) + 8, 0.7));
const LANTERN_STAGE_U = [
  lanternNearestU(480, 172),
  lanternNearestU(LANTERN_TASSEL_LAMP.x + 2, LANTERN_TASSEL_LAMP.y - 8),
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
  { m: 0, x: LANTERN_ENTRY.x, y: LANTERN_ENTRY.y, d: LANTERN_ENTRY.d, dx: -78, dy: 26, title: '街口宫灯', sub: '方框宫灯' },
  { m: 1, x: LANTERN_SPIN.x, y: LANTERN_SPIN.y, d: LANTERN_SPIN.d, dx: 62, dy: -34, title: '走马圆灯', sub: '团窠圆灯' },
  { m: 2, x: LANTERN_TASSEL_LAMP.x, y: LANTERN_TASSEL_LAMP.y + 4, d: LANTERN_TASSEL_LAMP.d, dx: -70, dy: -40, title: '檐下谷穗', sub: '灯旁垂穗' },
  { m: 3, x: 420, y: 88, d: LANTERN_ROPE_D, dx: -84, dy: -26, title: '绕灯金蜂', sub: '黄色小纹（待核）' }
];

/* ── 晚霞色阶 LUT（sky 与 far 共用同一 cardY 色阶 → 接缝完全不可见） ── */
const LA_SKY_STOPS = [
  [-160, '#0a1026'], [-60, '#101a3a'], [-10, '#1b254c'], [30, '#2b2c56'],
  [66, '#4d365f'], [98, '#7c3f65'], [126, '#a84866'], [148, '#d05c64'],
  [166, '#c65664'], [186, '#84405d'], [212, '#452e4e'], [250, '#231d38'],
  [312, '#14162c'], [400, '#0c1228'], [700, '#0c1228']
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
  pixelGlow(c, 480, 188, 268, 40, '#ff925869', 6, 1.6, 1);
  pixelGlow(c, 480, 194, 168, 24, '#ffbe6c7d', 5, 1.5, 1);
  pixelGlow(c, 480, 198, 98, 14, '#ffe28a80', 4, 1.4, 1);
  pixelGlow(c, 284, 92, 30, 30, '#ffe0b02c', 5, 1.5, 1);
  laDrawMoon(c, 284, 92);
  for (const [sx, sy] of [[170, 24], [420, 12], [548, 18], [698, 26], [842, 38]]) {
    dot(c, sx, sy, '#fff2c8', 2);
    dot(c, sx - 2, sy, '#d8d8f4'); dot(c, sx + 2, sy, '#d8d8f4');
    dot(c, sx, sy - 2, '#d8d8f4'); dot(c, sx, sy + 2, '#d8d8f4');
  }
  for (const [x, y, w, h, seed, tier] of [
    [44, 96, 210, 12, 11, 0], [928, 92, 230, 13, 23, 0], [196, 126, 130, 9, 29, 0], [806, 118, 140, 9, 37, 0],
    [8, 160, 210, 16, 41, 1], [124, 184, 150, 11, 47, 1], [48, 136, 160, 11, 73, 1],
    [954, 158, 220, 16, 59, 1], [836, 184, 150, 11, 67, 1], [966, 134, 170, 11, 83, 1]
  ]) laDrawDuskCloud(c, x, y, w, h, seed, tier);
}

// 远城沿天际线铺开，脚下化进暮霭里。画在外圈天空上，卷里卷外是同一张，宽屏和转角都不断线。
const LA_PAGODAS = [[92, 7, 0.98], [872, 7, 0.82]];
function laPaintSkyline(c, g) {
  const foot = LANTERN_BACK + 4, X0 = -240, X1 = 1200;
  const ridge = (x, seed, amp, base) => round(base - amp * (0.55 * laNoise(x / 58, seed) + 0.3 * laNoise(x / 21, seed + 9) + 0.15 * laNoise(x / 6, seed + 17)));
  for (let x = X0; x < X1; x++) {
    const a = ridge(x, 3, 30, foot - 4), b = ridge(x, 41, 20, foot);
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
        // 两端的窗不点，免得灯光在贴图边缘齐刷刷断掉
        if (rng.rand() < 0.72 * smooth(clamp(min(wx + 40, 1000 - wx) / 120))) rect(g, wx, yt + 6, 2, 2, rng.rand() < 0.4 ? '#ffd670' : '#f09c40');
      }
      x += w + (rng.rand() < 0.3 ? rng.R(2, 8) | 0 : -1);
    }
  };
  row(foot - 3, 12, 24, 9, 15, '#3c294c', '#352546', '#74466a', false);
  for (const [px, tiers, sc] of LA_PAGODAS) {
    laDrawPagoda(c, px, foot - 1, tiers, sc);
    let yy = foot - 1;
    for (let t = 0; t < tiers; t++) {
      const f = 1 - t / (tiers + 0.8), ew = round(13 * sc * f + 4 * sc) + max(2, round(3 * sc));
      yy -= max(3, round(5 * sc * f + 2));
      if (t % 2 === 0) { dot(g, px - ew, yy - 2, '#ff8a48', 2); dot(g, px + ew - 1, yy - 2, '#ff8a48', 2); }
      yy -= 2;
    }
  }
  row(foot + 3, 16, 32, 9, 14, '#292140', '#221c38', '#8a5470', true);
  for (let x = X0; x < X1; x++) for (let y = foot + 3; y < foot + 26; y++) {
    if (lsBayer(x, y) < 0.92 * (1 - (y - foot - 3) / 23)) dot(c, x, y, '#292140');
  }
}

function laBuildFarArt({ sky, windows }) {
  const W = 1140, H = 300, farOx = -60, farOy = -60, far = sheet(W, H), farLit = sheet(W, H);
  far.drawImage(sky.canvas, -240 - farOx, -160 - farOy);
  farLit.drawImage(windows.canvas, -240 - farOx, -160 - farOy);
  return { sky, far, farTiles: laSliceAlphaTiles(farLit, 64), farOx, farOy };
}

/* ── 湿石板街面就是卷面：石缝横向按进深等距，纵向收向两根画轴的交点 ── */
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

// 街心御道 ±38，夹石到 46；店前台沿 118～126，再往外是铺面前的小石。
const LA_LANE = 38, LA_CURB = 118;
// 1/laS 与真实进深成正比，每行石头的进深都一样。
const laRowY = i => LA_VY + (LANTERN_FRONT - LA_VY) / (1 + i * 0.0125);
function laStoneRows() {
  const rows = [], rng = createRng(9107);
  for (let ri = 0; laRowY(ri) > LA_GROUND_TOP; ri++) {
    const cuts = ri % 2 ? [-46, -LA_LANE, 0, LA_LANE, 46] : [-46, -LA_LANE, -19, 19, LA_LANE, 46];
    for (const s of [-1, 1]) {
      let x = 46 + rng.R(8, 26);
      while (x < LA_CURB - 10) { cuts.push(s * x); x += rng.R(22, 34); }
      cuts.push(s * LA_CURB, s * (LA_CURB + 8));
      x = LA_CURB + 8 + rng.R(8, 26);
      while (x < 404) { cuts.push(s * x); x += rng.R(20, 32); }
      cuts.push(s * 6000);
    }
    cuts.sort((a, b) => a - b);
    rows.push({ y0: round(laRowY(ri + 1)), y1: round(laRowY(ri)), ri, cuts });
  }
  return rows;
}

// 灯光两张图：light 是地上的光池，gleam 是湿石板映出的竖向灯影。落点都取灯杆或檐柱的脚下。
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
      const t = (yy - y0) / (y1 - y0), step = yy >> 1;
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
    if (l.layer === 'gate') { streak(l.fx, l.fy, l.fy + 52, 11, 0.7, 100 + i * 11); return; }
    const post = l.layer.startsWith('post');
    pool(l.fx, l.fy + (post ? 2 : 6), (post ? 60 : 50) * s, (post ? 20 : 16) * s, post ? 0.66 : 0.6);
    streak(l.fx, l.fy + 3, l.fy + 48 * s, 12 * s, 0.76, 100 + i * 11);
  });
  pool(480, 226, 118, 22, 0.8);
  pool(480, 256, 128, 30, 0.7);
  pool(LANTERN_ENTRY.x, 422, 150, 42, 0.95);
  streak(LANTERN_ENTRY.x, 398, 446, 30, 0.9, 61);
  pool(LANTERN_TASSEL_LAMP.x, 410, 104, 32, 0.8);
  streak(LANTERN_TASSEL_LAMP.x, 416, 446, 20, 0.7, 67);
  pool(480, 318, 170, 62, 0.42);
  LANTERN_WORDS.forEach(([, wx], i) => streak(480 + (wx - 480) * 1.04, 286, 402, 19, 0.7, 21 + i * 13));
  for (const p of carried) pool(p.x, p.y, 26 * p.s, 8 * p.s, 0.9, carry);
  return { light, gleam, carry };
}

function laBuildPuddles() {
  const mask = sheet(960, 540), inner = sheet(960, 540), cool = sheet(960, 540), warm = sheet(960, 540);
  const puddles = [
    { cx: 462, cy: 304, rx: 34, ry: 7, seed: 3, glow: [[452, 12]] },
    { cx: 540, cy: 350, rx: 44, ry: 9, seed: 11, glow: [[514, 14], [570, 11]] },
    { cx: 430, cy: 408, rx: 54, ry: 11, seed: 21, glow: [[408, 17], [450, 15]] }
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
    // 倒影竖着拉长，每行断开、宽窄不一，和石板上的灯影接得上。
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
      // 街面只铺到画轴为止，卷外留给远天。
      const half = 306 + 108 * (y - LANTERN_BACK) / (LANTERN_FRONT - LANTERN_BACK), xa = Math.ceil(480 - half), xb = floor(480 + half);
      for (let x = max(0, xa); x < min(W, xb); x++) {
        const X = (x + 0.5 - 480) / s;
        while (k < row.cuts.length - 2 && X >= row.cuts[k + 1]) k++;
        const inStone = (X - row.cuts[k]) * s;
        const lane = abs(X) < LA_LANE, border = abs(X) >= LA_LANE && abs(X) < 46;
        const curb = abs(X) >= LA_CURB && abs(X) < LA_CURB + 8;
        const tone = laHash(k * 7 + row.ri * 131, 17), grit = laHash(x, y);
        const shine = smooth(clamp((laNoise(x / 44, y / 8) - 0.46) * 3.4));
        const seam = (joint || inStone < 1) && grit > 0.07;

        let rel = (tone - 0.5) * 1.35 + (lane ? 0.44 : 0) + (border ? -0.5 : 0) + (curb ? 0.5 : 0) + (abs(X) > LA_CURB + 8 ? -0.3 : 0);
        if (lip && !seam) rel += 0.62;
        else if (rowH > 5 && y === row.y0 + 1 && grit > 0.55) rel += 0.3;
        if (inStone >= 1 && inStone < 2 && rowH > 4) rel += 0.28;
        if (rowH > 7 && y > row.y1 - 4) rel -= 0.24;
        if (grit < 0.035) rel -= 0.8; else if (grit > 0.975) rel += 0.6;
        if (rowH > 7 && tone > 0.88 && abs(inStone - 7 - (y - row.y0) * 0.9 - 2 * laHash(y, k)) < 0.6) rel -= 1.1;
        if (seam) rel -= 1.7;
        rel -= 1.4 * smooth(clamp((abs(X) - 376) / 34));
        for (const p of wet.puddles) {
          const d = hypot((x - p.cx) / (p.rx * 1.22), (y - p.cy) / (p.ry * 1.5));
          if (d < 1) rel -= 0.85 * (1 - d) + 0.35;
        }

        const dash = laHash((x + ((y * 5) & 7)) >> 3, y) > 0.56 ? 1 : 0.25;
        const thr = lsBayer(x, y) - 0.5, i = (y - LA_GROUND_TOP) * W + x;
        const dusk = Math.exp(-(((x - 480) / (120 + 220 * near)) ** 2)) * (1.9 * (1 - near) ** 1.8 + 0.3);
        const cv = 2.75 + 0.8 * (1 - near) ** 2 + dusk + rel + shine * dash * (0.75 + dusk * 0.42);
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

  // 粮摊前后散落的谷粒
  const grng = createRng(5588);
  for (let i = 0; i < 110; i++) {
    const gx = round(grng.R(118, 316)), gy = round(grng.R(409, 427));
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

/* ── 立件：每座屋、每根杆、每个人单独成片，按落脚点前后排 ── */
// 先在整幅坐标里画，再裁到有像素的范围。willReadFrequently 让整幅读回留在内存里。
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
// 返回 {id, foot, d, base, lit, lat}：base 常驻，lit 随灯亮起叠加，lat 压在窗光上面。
function laCard(id, foot, paint, more = {}) {
  const c = laScratch(0), g = laScratch(1), a = laScratch(2);
  paint(c, g, a);
  return { id, foot, d: laD(foot), base: laCrop(c), lit: laCrop(g), lat: laCrop(a), ...more };
}
// 摆在卷面上的方正物件：正面、顶面和朝街心的一侧，三个面都由同一投影算出。
function laBox(c, X0, X1, y, D, Z, col, z0 = 0) {
  const q = (...pts) => pts.flatMap(p => p.map(round));
  const X = X0 > 0 ? X0 : X1 < 0 ? X1 : null;
  if (X !== null) poly(c, q(laP(X, y, Z), laP(X, y - D, Z), laP(X, y - D, z0), laP(X, y, z0)), col.side);
  poly(c, q(laP(X0, y - D, Z), laP(X1, y - D, Z), laP(X1, y, Z), laP(X0, y, Z)), col.top);
  poly(c, q(laP(X0, y, Z), laP(X1, y, Z), laP(X1, y, z0), laP(X0, y, z0)), col.front);
  if (col.rim) line(c, round(laX(X0, y)), round(laP(X0, y, Z)[1]), round(laX(X1, y)) - 1, round(laP(X0, y, Z)[1]), col.rim, 1);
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

// 门洞敞开，走得进人，也看得见牌坊后面的街。
function laPaintGate(c, g) {
  const baseY = LA_GATE_Y + 4, cols = [386, 430, 530, 574];
  c.save(); g.save();
  c.translate(0, -4); g.translate(0, -4);

  // 次间左右楼顶（宽脊缓坡，先画在底层）
  lsRoofQuad(c, [366, 172], [424, 172], [352, 187], [444, 187], { sag: 2, hornL: 7, hornR: 2, cols: 20, uy: 5, ridgeH: 3, sagR: 0.4 });
  lsRoofQuad(c, [536, 172], [594, 172], [516, 187], [608, 187], { sag: 2, hornL: 2, hornR: 7, cols: 20, uy: 5, ridgeH: 3, sagR: 0.4 });

  const hCol = baseY - 182 - 6;
  for (const cx of cols) {
    rect(c, cx - 4, 182, 8, hCol, '#2c080c');
    rect(c, cx - 3, 182, 6, hCol, LP.redDark);
    rect(c, cx - 1, 182, 3, hCol, LP.red);
    rect(c, cx - 1, 182, 1, hCol, '#dc4430');
    rect(c, cx + 2, 182, 1, hCol, '#7c1618');
    // 点亮后柱身迎光的一道亮红，只落在柱子上
    rect(g, cx - 2, 198, 2, hCol - 18, '#c83424');
    rect(g, cx - 1, 198, 1, hCol - 18, '#f06440');
  }

  // 次间平板枋与小额枋、雀替
  for (const [bx0, bx1] of [[380, 432], [528, 580]]) {
    rect(c, bx0, 189, bx1 - bx0, 6, LP.redDeep);
    rect(c, bx0, 189, bx1 - bx0, 1, LP.goldLit);
    rect(c, bx0, 193, bx1 - bx0, 1, LP.gold);
    lsBeamQuad(c, [bx0, 195, bx1, 195, bx1, 200, bx0, 200], { segs: 4, large: false });
    for (let x = bx0; x < bx1; x += 2) dot(g, x, 200, '#ffb45c');
  }
  const bracket = (cx, y, w, h, col, a, b) => {
    for (const sd of [-1, 1]) {
      if ((cx === 386 && sd < 0) || (cx === 574 && sd > 0)) continue;
      poly(c, [cx + sd * 3, y, cx + sd * w, y, cx + sd * 3, y + h], col);
      dot(c, cx + sd * 5, y + 1, a); dot(c, cx + sd * 7, y, b);
    }
  };
  for (const cx of cols) bracket(cx, 200, 11, 6, '#4e1a16', LP.goldLit, LP.tealLit);

  // 明间大额枋与平板枋（贯通四柱）
  lsBeamQuad(c, [380, 188, 580, 188, 580, 197, 380, 197], { segs: 14, large: true });
  rect(c, 378, 183, 204, 5, LP.redDeep);
  rect(c, 378, 183, 204, 1, '#f4c45c');
  rect(c, 378, 186, 204, 1, '#b8842c');
  for (const cx of [430, 530]) bracket(cx, 197, 13, 7, '#3c1412', '#e6b44a', '#437a66');

  // 明间斗拱与垫拱板
  rect(c, 394, 164, 172, 19, '#18282e');
  for (let px = 398; px < 560; px += 12) {
    rect(c, px, 166, 8, 8, (px >> 2) % 2 ? '#23444a' : '#3c2028');
    dot(c, px + 4, 169, '#c89c3c');
  }
  lsDougongRow(c, 394, 566, 174, 9, { step: 11 });
  lsDougongRow(c, 358, 426, 184, 6, { step: 10 });
  lsDougongRow(c, 534, 602, 184, 6, { step: 10 });

  // 中央明间大顶（宽正脊、四角垂脊、宝顶）
  lsRoofQuad(c, [426, 143], [534, 143], [392, 161], [568, 161], { sag: 2.5, hornL: 8, hornR: 8, cols: 38, uy: 6, ridgeH: 4, sagR: 0.5 });
  for (const [a, b] of [[[426, 144], [395, 159]], [[534, 144], [565, 159]]]) {
    line(c, a[0], a[1], b[0], b[1], '#151c30', 3);
    line(c, a[0], a[1] - 1, b[0], b[1] - 1, '#7c90bc', 1);
    dot(c, round(lsLerp(a[0], b[0], 0.45)), round(lsLerp(a[1], b[1], 0.45)) - 2, '#e8bc54');
    dot(c, round(lsLerp(a[0], b[0], 0.68)), round(lsLerp(a[1], b[1], 0.68)) - 2, '#d8a444');
  }
  poly(c, [475, 141, 485, 141, 483, 136, 477, 136], '#8c5c1c');
  rect(c, 477, 136, 6, 1, '#f4c45c');
  oval(c, 480, 133, 3, 3, '#e6b44a');
  dot(c, 479, 132, '#fff0b0', 2);

  // 匾额「丰年」
  rect(c, 451, 179, 58, 22, '#2c180c');
  rect(c, 452, 180, 56, 20, '#e8b84c');
  rect(c, 453, 181, 54, 18, '#9c6c24');
  rect(c, 454, 182, 52, 16, '#141226');
  for (let xx = 456; xx < 504; xx += 4) { dot(c, xx, 183, '#b88c38'); dot(c, xx, 196, '#8c6428'); }
  laPaintGlyph(c, LANTERN_PLAQUE_GLYPHS['丰'], 464, 183, '#ffe082', '#5c3810');
  laPaintGlyph(c, LANTERN_PLAQUE_GLYPHS['年'], 485, 183, '#ffe082', '#5c3810');

  // 柱身金箍与抱鼓石
  for (const cx of cols) {
    rect(c, cx - 3, 206, 6, 2, '#c89434');
    rect(c, cx - 3, baseY - 16, 6, 2, '#b8842c');
    rect(c, cx - 8, baseY - 7, 16, 7, '#22263c');
    rect(c, cx - 8, baseY - 7, 16, 2, '#525c80');
    rect(c, cx - 6, baseY - 5, 12, 4, '#3a4260');
    oval(c, cx, baseY - 8, 5, 5, '#3e4868');
    oval(c, cx - 1, baseY - 9, 4, 4, '#6e7ea6');
    dot(c, cx - 2, baseY - 10, '#b4c2e2', 2);
    rect(c, cx - 9, baseY - 1, 18, 1, '#141828');
  }
  c.restore(); g.restore();
}

/* ── 临街木楼 ── */
const LA_PLANK = (xx, yy) => (yy % 5 === 0 ? '#261316' : '#3a1e20');
const LA_WALL_GLOW = ['#4a2422', '#642f24', '#843f26', '#a4552c', '#c06c34'];
const LA_UPPER_GLOW = ['#5c3a40', '#7a4a42', '#9c6244', '#bc7c4a'];

function laPaintDoorBay(baseC, litC, latC, q) {
  const [x0, yT, x1, , , yB] = q, w = x1 - x0, h = yB - yT, X = f => round(x0 + w * f), Yv = f => round(yT + h * f);
  lsScan(baseC, q, '#1b0d12');
  // 半卷竹帘
  const blind = laRectQ(x0, yT, x1, Yv(0.2));
  lsScan(baseC, blind, (xx, yy) => (yy % 2 ? '#6e5232' : '#4c3622'));
  lsScan(latC, blind, (xx, yy) => (yy % 2 ? '#7e603c' : '#543c26'));
  lsScan(litC, q, (xx, yy) => {
    const nx = (xx - x0) / w, ny = (yy - yT) / h, d = hypot(nx - 0.5, ny - 0.62);
    return d < 0.32 ? '#ffca68' : d < 0.6 ? '#ee9a3c' : '#c06c28';
  });
  // 柜台和货架在未点灯和点灯两张里都画，门洞里才有东西。
  for (const [c, counter, jar] of [[baseC, '#2c1614', '#3a1c14'], [litC, '#7c421e', '#8c4820']]) {
    rect(c, x0 + 2, Yv(0.72), w - 4, yB - Yv(0.72), counter);
    for (let i = 0; i < 3; i++) rect(c, X(0.32 + i * 0.2) - 1, Yv(0.5) - 3, 3, 4, jar);
    rect(c, X(0.24), Yv(0.5) + 1, round(w * 0.62), 1, jar);
  }
  const leaf = laRectQ(x0 + 1, Yv(0.2), X(0.24), yB);
  lsScan(baseC, leaf, (xx, yy) => ((xx + yy) % 4 === 0 ? '#4e2218' : '#5e2a1c'));
  lsScan(latC, leaf, (xx, yy) => ((xx + yy) % 4 === 0 ? '#5e2a1e' : '#743422'));
  for (const c of [baseC, latC]) {
    rect(c, x0 - 1, yT - 2, 3, h + 2, '#4c1416');
    rect(c, x1 - 2, yT - 2, 3, h + 2, '#4c1416');
    rect(c, x0 - 1, yT - 2, w + 2, 3, '#3c1012');
    rect(c, x0 - 1, yB - 2, w + 2, 2, '#7c341e');
    dot(c, X(0.24) - 3, Yv(0.56), c === latC ? '#e6b44a' : '#b8842c', 2);
  }
  rect(latC, x0 - 1, yT, 1, h - 2, '#b83828');
  rect(latC, x1, yT, 1, h - 2, '#c43c2a');
}

function laPaintWindowBay(baseC, litC, latC, q, nV, nH, yFloor) {
  lsWinQuad(baseC, litC, latC, q, { barsV: nV, barsH: nH });
  if (yFloor) {
    const pan = laRectQ(q[0], q[5] + 3, q[2], yFloor);
    lsScan(baseC, pan, '#2a1418');
    rect(baseC, q[0] + 2, q[5] + 5, q[2] - q[0] - 4, max(1, yFloor - q[5] - 7), '#452226');
    lsScan(litC, pan, (xx, yy) => lsBayer(xx, yy) < 0.5 ? '#6e3426' : '#582a22');
  }
}

function laDrawColumn(baseC, latC, cx, yT, yB, w) {
  const x0 = cx - (w >> 1), ph = 3;
  for (const c of [baseC, latC]) {
    rect(c, x0 - 2, yB - ph, w + 4, ph, '#2b2e46');
    rect(c, x0 - 2, yB - ph, w + 4, 1, c === latC ? '#8a7f86' : '#7c84a6');
  }
  const h = yB - ph - yT;
  rect(baseC, x0 - 1, yT, w + 2, h, '#2e0a0e');
  rect(baseC, x0, yT, w, h, LP.redDark);
  rect(baseC, x0 + 1, yT, max(1, w - 2), h, LP.red);
  rect(latC, x0, yT, w, h, '#8c1c1a');
  rect(latC, x0 + 1, yT, max(1, w - 2), h, '#b82a20');
  rect(latC, x0 + 1, yT + 2, 1, h - 4, '#dc4a30');
  rect(latC, x0, yT + 2, w, 1, '#c89034');
}

// 檐灯和门窗把木墙照暖，离灯越远越稀。
function laWashWall(litC, q, glows, pal) {
  lsScan(litC, q, (xx, yy) => {
    let g = 0.12;
    for (const [gx, gy, r] of glows) g += 0.95 * Math.exp(-(((xx - gx) / r) ** 2 + ((yy - gy) / (r * 1.15)) ** 2) * 1.5);
    const i = floor(min(0.999, g) * pal.length + lsBayer(xx, yy) - 0.35 - (yy % 5 === 0 ? 0.9 : 0));
    return i < 0 ? null : pal[min(pal.length - 1, i)];
  });
}

// 檐口底边：椽子一明一暗，灯光从下往上照。
const laSoffitGlow = (xx, yy) => xx % 4 === 0 ? '#6e3020' : lsBayer(xx, yy) < 0.4 ? '#c8743a' : xx % 4 === 1 ? '#a64e28' : '#b86030';

const LA_HOUSE_D = 40, LA_PLINTH = 4;
// 屋面压住的墙不能再透出灯光：点灯层叠在常驻层上面，得把屋面这一块挖掉。
function laPunch(layers, pts) {
  for (const c of layers) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    poly(c, pts.flatMap(p => p.map(round)), '#000');
    c.restore();
  }
}
// 从高处看下来，出檐会挡住墙头，望板看不见，只露檐口那道边。
function laPaintRoof(baseC, litC, latC, h, eave, ridge) {
  const { y } = h, s = laS(y), ov = 7;
  const yR = y - LA_HOUSE_D / 2, yE = y + 9, X0 = h.x0 - ov, X1 = h.x1 + ov;
  const r0 = laP(X0, yR, ridge), r1 = laP(X1, yR, ridge), e0 = laP(X0, yE, eave), e1 = laP(X1, yE, eave);
  const side = h.x0 > 0 ? -1 : 1;
  laPunch([litC, latC], [r0, r1, e1, e0]);
  lsRoofQuad(baseC, r0, r1, e0, e1, { sag: 1.4, hornL: 4, hornR: 4, sagR: 0.6, ridgeH: 3, cols: max(12, round((e1[0] - e0[0]) / 6)), uy: 4 });
  // 垂脊和博风板顺着屋面两边走
  for (const [a, b, sd] of [[r0, e0, -1], [r1, e1, 1]]) {
    const ex = b[0], ey = b[1] - 4;
    if (sd === side) line(baseC, a[0] + sd * 2, a[1] + 3, ex + sd * 2, ey + 3, '#5a281c', 2);
    line(baseC, a[0], a[1], ex, ey, '#131a2e', 4);
    line(baseC, a[0], a[1] - 1, ex, ey - 1, '#50628e', 2);
    line(baseC, a[0], a[1] - 2, ex, ey - 2, '#8b9dc6', 1);
  }
  const N = 24, band = [];
  for (let i = 0; i <= N; i++) { const u = i / N; band.push(lsLerp(e0[0], e1[0], u), e0[1] + 1.4 * 4 * u * (1 - u) - 4 * ((1 - u) ** 3 + u ** 3) + 1); }
  for (let i = N; i >= 0; i--) band.push(band[i * 2], band[i * 2 + 1] + 4);
  lsScan(litC, band, laSoffitGlow);
  return { eaveY: round(e0[1] + 4), s };
}

function laPaintHouse(h, lamps) {
  const { y, x0, x1, bays, kind } = h, s = laS(y), tower = kind === 'tower';
  const inner = x0 > 0 ? x0 : x1, sideIn = x0 > 0 ? -1 : 1;
  const cx = i => round(laX(lsLerp(x0 + 2, x1 - 2, i / bays), y));
  const Yz = Z => round(y - Z * s);
  const topZ = tower ? 126 : 66, eave = tower ? 126 : 70, ridge = tower ? 160 : 103;
  const foot = y + LA_PLINTH;
  const colW = max(3, round(4.6 * s));

  const card = laCard(h.id, foot, (baseC, litC, latC) => {
    const quad = (...pts) => pts.flatMap(p => p.map(round));
    // 朝街心的山墙：往灭点收，只露窄窄一条。
    const side = quad(laP(inner, y, topZ), laP(inner, y - LA_HOUSE_D / 2, ridge - 5), laP(inner, y - LA_HOUSE_D, topZ), laP(inner, y - LA_HOUSE_D), laP(inner, y));
    lsScan(baseC, side, (xx, yy) => yy % 5 === 0 ? '#1a0d12' : '#2b161a');
    lsScan(litC, side, (xx, yy) => {
      const n = (y - yy) / (topZ * s);
      return yy % 5 === 0 || lsBayer(xx, yy) < 0.3 + n * 0.5 ? '#46221e' : '#744026';
    });
    for (const Z of tower ? [47, 80, 118] : [47]) {
      const [ax, ay] = laP(inner, y, Z), [bx, by] = laP(inner, y - LA_HOUSE_D, Z);
      line(baseC, ax, ay, bx, by, '#6e1c1a', 2);
      line(latC, ax, ay, bx, by, '#8e2a1e', 2);
    }
    {
      const [bx, by] = laP(inner, y - LA_HOUSE_D);
      line(baseC, bx, by, bx, by - topZ * s, '#3c1014', 2);
    }

    // 台基和石阶
    laBox(baseC, x0 - 4, x1 + 4, y + LA_PLINTH, LA_PLINTH, 4, { front: '#2c3048', top: '#5a6080', side: '#20243a', rim: '#7c84a6' });
    laBox(latC, x0 - 4, x1 + 4, y + LA_PLINTH, LA_PLINTH, 4, { front: '#3c3448', top: '#8a7480', side: '#2a2438', rim: '#c09c84' });

    // 一层墙面、柱、门窗
    const yG = Yz(4), xa = round(laX(x0, y)), xb = round(laX(x1, y));
    lsScan(baseC, laRectQ(xa, Yz(tower ? 76 : topZ), xb, yG), LA_PLANK);
    const lampX = [], glows = [];
    for (const i of h.lamps) lampX.push([cx(i), i]);
    for (const [gx] of lampX) glows.push([gx, Yz(36), 30 * s]);
    for (let i = 0; i < bays; i++) glows.push([(cx(i) + cx(i + 1)) / 2, Yz(26), 24 * s]);
    laWashWall(litC, laRectQ(xa, Yz(tower ? 76 : topZ), xb, yG), glows, LA_WALL_GLOW);
    for (let i = 0; i < bays; i++) {
      const a = cx(i) + 5, b = cx(i + 1) - 4;
      if (h.door.includes(i)) laPaintDoorBay(baseC, litC, latC, laRectQ(a, Yz(44), b, yG));
      else laPaintWindowBay(baseC, litC, latC, laRectQ(a, Yz(43), b, Yz(18)), b - a > 34 ? 3 : 2, 2, yG);
    }
    for (let i = 0; i <= bays; i++) laDrawColumn(baseC, latC, cx(i), Yz(53), yG, colW);
    const beam = laRectQ(xa, Yz(53), xb, Yz(46));
    lsBeamQuad(baseC, beam, { segs: bays * 3 });
    lsScan(litC, laRectQ(xa, Yz(53), xb, Yz(46)), (xx, yy) => lsBayer(xx, yy) < 0.34 ? '#e89a48' : null);
    for (const i of h.door) {
      const mid = (cx(i) + cx(i + 1)) / 2, half = 15 / s;
      const X = (mid - 480) / s;
      laBox(baseC, X - half, X + half, y + LA_PLINTH + 4, 4, 2, { front: '#262a40', top: '#4c5272', side: '#1c2034', rim: '#6c7496' });
      laBox(latC, X - half, X + half, y + LA_PLINTH + 4, 4, 2, { front: '#3a3244', top: '#7e6a78', side: '#262034', rim: '#b8947c' });
    }

    if (tower) {
      // 二层：白墙、槛窗、栏杆
      lsScan(baseC, laRectQ(xa, Yz(topZ), xb, Yz(76)), (xx, yy) => yy % 7 === 0 ? '#382834' : '#4a3644');
      const up = [];
      for (const i of h.upper) up.push([cx(i), Yz(98), 28 * s]);
      for (let i = 0; i < bays; i++) up.push([(cx(i) + cx(i + 1)) / 2, Yz(94), 24 * s]);
      laWashWall(litC, laRectQ(xa, Yz(topZ), xb, Yz(76)), up, LA_UPPER_GLOW);
      for (let i = 0; i < bays; i++) laPaintWindowBay(baseC, litC, latC, laRectQ(cx(i) + 5, Yz(103), cx(i + 1) - 4, Yz(84)), 3, 1);
      for (let i = 0; i <= bays; i++) laDrawColumn(baseC, latC, cx(i), Yz(110), Yz(76), colW);
      lsBeamQuad(baseC, laRectQ(xa, Yz(110), xb, Yz(104)), { segs: bays * 3 });
      // 腰檐
      const ov = 7, k0 = laP(x0, y, 77), k1 = laP(x1, y, 77), f0 = laP(x0 - ov, y + 8, 65), f1 = laP(x1 + ov, y + 8, 65);
      laPunch([litC, latC], [k0, k1, f1, f0]);
      const fIn = sideIn > 0 ? f1 : f0, kIn = sideIn > 0 ? k1 : k0;
      const kb = laP(inner, y - LA_HOUSE_D, 77), fb = laP(inner + sideIn * ov, y - LA_HOUSE_D - 8, 65);
      poly(baseC, quad(kIn, kb, fb, fIn), '#1d2540');
      line(baseC, fIn[0], fIn[1], fb[0], fb[1], '#50628e', 1);
      lsRoofQuad(baseC, k0, k1, f0, f1, { sag: 1, hornL: 3, hornR: 3, cols: max(12, round((f1[0] - f0[0]) / 6)), uy: 4, ridge: false });
      for (const [a, b] of [[k0, f0], [k1, f1]]) { line(baseC, a[0], a[1], b[0], b[1] - 3, '#131a2e', 3); line(baseC, a[0], a[1] - 1, b[0], b[1] - 4, '#8b9dc6', 1); }
      lsScan(litC, laRectQ(round(f0[0]) + 3, round(f0[1]) + 1, round(f1[0]) - 3, round(f0[1]) + 5), laSoffitGlow);
      // 平座栏杆
      const yT = Yz(86), yB = Yz(76);
      for (const [c, post, rail] of [[baseC, '#6e2c20', '#7c3426'], [latC, '#8c3c28', '#a04a30']]) {
        for (let xx = xa + 2; xx < xb - 1; xx += 4) rect(c, xx, yT, 1, yB - yT, post);
        rect(c, xa - 1, yT - 1, xb - xa + 2, 2, rail);
        rect(c, xa - 1, yB - 2, xb - xa + 2, 2, post);
        for (let i = 0; i <= bays; i++) { rect(c, cx(i) - 1, yT - 3, 3, yB - yT + 3, rail); dot(c, cx(i), yT - 4, '#d8a444'); }
      }
    }
    laPaintRoof(baseC, litC, latC, h, eave, ridge);

    if (h.sign) {
      const i = h.door[0], sx = cx(i + 1), sy = Yz(51);
      for (const c of [baseC, latC]) {
        rect(c, sx - 12, sy, 24, 20, '#2c1612');
        rect(c, sx - 11, sy + 1, 22, 18, '#c89434');
        rect(c, sx - 10, sy + 2, 20, 16, '#5e1412');
        lsPixelGlyph(c, '米', sx - 8, sy + 2, '#f8d878');
      }
    }
    if (h.harvest) {
      // 檐下晒着玉米、辣椒
      for (const c of [baseC, latC]) {
        lsCornBunch(c, cx(0) + 13, Yz(52), 15, 0);
        lsChiliString(c, cx(1) - 13, Yz(51), 17, 0, 5);
      }
    }
    if (h.banner) {
      const b = h.banner, by = Yz(b.Z);
      for (const c of [baseC, latC]) {
        line(c, round(laX(inner, y)), by, round(laX(inner, y)) + sideIn * (b.w + 9), by, '#2c1612', 3);
        line(c, round(laX(inner, y)), by - 1, round(laX(inner, y)) + sideIn * (b.w + 9), by - 1, '#8c5230', 1);
        line(c, round(laX(inner, y)), by - 8, round(laX(inner, y)) + sideIn * 12, by - 1, '#6e3c24', 1);
      }
    }
  });

  const hang = (i, Z, upper, sz) => {
    const eaveY = round(laP(0, y + 9, Z)[1]) + 3, palace = (i + (x0 > 0 ? 1 : 0) + (upper ? 1 : 0)) % 3 === 1;
    lamps.push(laLamp(h.id, cx(i), eaveY, 5, sz * s, palace ? 'palace' : 'round', cx(i), foot + 4, x0 > 0 ? 1 : -1, { upper, pal: (i + (upper ? 1 : 0)) % 4 === 3 ? 1 : 0 }));
  };
  for (const i of h.lamps) hang(i, eave === 70 ? 70 : 65, false, 0.6);
  for (const i of h.upper || []) hang(i, eave, true, 0.54);
  return card;
}

/* ── 灯 ── */
// 点亮先后按灯离火星路线的远近排，右街归第一段，左街归第二段，互不抢跑。
function laLamp(layer, hookX, hookY, cordLen, s, kind, fx, fy, side, more = {}) {
  const m = kind === 'palace' ? lsPalaceMetrics(s) : lsRoundMetrics(s);
  const y = hookY + cordLen - (kind === 'palace' ? m.topOff : m.topYOff);
  const [a, b] = side > 0 || layer === 'gate' ? [0, LANTERN_STAGE_U[0]] : [LANTERN_STAGE_U[0], LANTERN_STAGE_U[1]];
  return {
    x: hookX, y, hookX, hookY, cordLen, s, kind, pal: 0, layer, u: lanternNearestU(hookX, y, a, b),
    lit: 0.08, kick: 0, om: 0, th: 0, phase: hookX * 0.07 + hookY * 0.03, side, fx, fy, ...more
  };
}

/* ── 街灯、两处摊子、街口灯杆 ── */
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
  const s = laS(y), x = round(laX(X, y)), sd = X > 0 ? -1 : 1, top = round(y - 64 * s), arm = round(9 * s), hx = x + sd * arm;
  const card = laCard('post' + i, y, c => {
    laShadow(c, x, y, 6, 2);
    rect(c, x - 4, y - 4, 8, 4, '#2b2e46'); rect(c, x - 4, y - 4, 8, 1, '#7c84a6');
    rect(c, x - 2, top, 4, y - 4 - top, '#22100e');
    rect(c, x - 1, top, 2, y - 4 - top, '#6a3222'); rect(c, x - 1, top, 1, y - 4 - top, '#a85a3c');
    rect(c, x - 2, y - round(24 * s), 4, 2, '#c89434');
    rect(c, min(x, hx) - 1, top + 3, arm + 3, 2, '#2c1612'); rect(c, min(x, hx) - 1, top + 3, arm + 3, 1, '#8c5230');
    line(c, x + sd, top + 9, x + sd * 6, top + 4, '#5e3020', 1);
    poly(c, [x - 6, top + 1, x + 6, top + 1, x + 2, top - 4, x - 2, top - 4], '#26304c');
    line(c, x - 6, top, x + 5, top, '#8b9dc6', 1); dot(c, x - 1, top - 6, '#e6b44a', 2);
  });
  lamps.push(laLamp('post' + i, hx, top + 5, 4, 0.62 * s, 'round', hx, y, X > 0 ? 1 : -1));
  return card;
}

// 粮摊：长桌、麻袋垛、挂谷穗灯的木杆，各有各的落脚点。
function laGrainCards() {
  const y = 408, X0 = -372, X1 = -262, Z = 17, s = laS(y), xa = round(laX(X0, y)), xb = round(laX(X1, y));
  const front = round(y - Z * s);
  const table = laCard('grain', y, c => {
    lsPerson(c, 166, 388, round(LA_PERSON * laS(388)), { robe: 'blue', view: 'front', hair: 'cap', sash: '#c89634', lightDir: 1 });
    laShadow(c, (xa + xb) / 2, y, (xb - xa) / 2 + 3, 3, 0.6);
    laBox(c, X0, X1, y, 18, Z, { front: '#3c1412', top: '#8a4c2c', side: '#2a0f0e', rim: '#c47c46' });
    for (let k = 1; k < 3; k++) {
      const yy = y - 18 * k / 3, p = laP(X0 + 2, yy, Z), q = laP(X1 - 2, yy, Z);
      line(c, p[0], p[1], q[0], q[1], '#6e3a22', 1);
    }
    rect(c, xa + 1, front + 2, xb - xa - 2, y - front - 4, '#6e221a');
    for (let i = 0; i < 3; i++) {
      const w = (xb - xa - 8) / 3, px = round(xa + 4 + i * w), pw = round(w) - 4, py = front + 3, ph = y - front - 6;
      rect(c, px, py, pw, ph, '#8a5a28'); rect(c, px + 1, py + 1, pw - 2, ph - 2, '#5c1814');
      diamond(c, px + (pw >> 1), py + (ph >> 1), 3, '#d8a444'); dot(c, px + (pw >> 1), py + (ph >> 1), '#7c241c');
    }
    const at = yy => round(yy - Z * laS(yy));
    lsBarrel(c, 146, at(396), 16, 10, 11, LP.wheat);
    lsBarrel(c, 190, at(396), 15, 9, 19, LP.rice);
    lsBasket(c, 216, at(397), 7, 7, LP.date, 31);
    lsWinnowTray(c, 168, at(403), 10, 3, LP.rice, 13);
    lsMound(c, 205, at(405), 7, 5, LP.millet || LP.wheat, 35);
    lsMound(c, 137, at(405), 7, 5, LP.wheat, 37);
    for (let i = 0; i < 18; i++) dot(c, 142 + ((i * 23) % 74), at(406) - ((i * 7) % 4), i % 2 ? '#f4cc6c' : '#d8a444');
  });
  const sacks = laCard('sacks', 424, c => {
    lsSack(c, 142, 419, 17, 17, 47);
    lsSack(c, 126, 424, 18, 18, 41);
    lsSack(c, 157, 424, 17, 16, 43);
    lsWinnowTray(c, 196, 421, 13, 4, LP.wheat, 17);
    lsBasket(c, 232, 422, 10, 9, LP.rice, 44);
  });
  const T = LANTERN_TASSEL_LAMP;
  const tassel = laCard('tassel', T.footY, c => {
    laShadow(c, T.poleX, T.footY, 7, 2);
    rect(c, T.poleX - 5, T.footY - 5, 10, 5, '#2b2e46'); rect(c, T.poleX - 5, T.footY - 5, 10, 1, '#7c84a6');
    laBambooPole(c, T.poleX, T.footY - 5, T.poleX, 302, 3);
    line(c, T.poleX - 5, 314, T.hookX + 5, 314, '#22150e', 4);
    line(c, T.poleX - 5, 313, T.hookX + 5, 313, '#8c6a3c', 2);
    line(c, T.poleX + 1, 326, T.hookX - 3, 315, '#5c4426', 2);
    rect(c, T.poleX - 3, 311, 6, 5, '#a82820'); rect(c, T.poleX - 3, 311, 6, 1, '#ee4832');
    rect(c, T.poleX - 1, 298, 3, 4, '#e6b44a');
    lsBasket(c, T.x + 2, 415, 11, 9, LP.wheat, 45);
  });
  return [table, sacks, tassel];
}

// 灯摊：长桌、竹架、桌上走马灯。竹架立在桌后，横杆下再挂几盏小灯。
const LA_RACK = { y: 330, x0: 703, x1: 840, foot: 407 };
function laLampStallCard() {
  const y = 424, X0 = 236, X1 = 372, Z = 18, s = laS(y), xa = round(laX(X0, y)), xb = round(laX(X1, y));
  const front = round(y - Z * s), R = LA_RACK;
  return laCard('stall', y, c => {
    for (const x of [R.x0, R.x1]) { laShadow(c, x, R.foot, 6, 2); laBambooPole(c, x, R.foot, x, R.y - 5, 3); }
    laBambooPole(c, R.x0 - 9, R.y, R.x1 + 9, R.y, 3);
    line(c, R.x0 + 2, R.y + 13, R.x0 + 13, R.y + 1, '#5c6c30', 2);
    line(c, R.x1 - 2, R.y + 13, R.x1 - 13, R.y + 1, '#5c6c30', 2);
    for (const x of [R.x0, R.x1]) { rect(c, x - 3, R.y - 2, 6, 5, '#b82822'); dot(c, x, R.y, '#f05a3c'); }
    for (let xx = R.x0 - 6; xx <= R.x1 + 6; xx += 4) dot(c, xx, R.y + 2 + round(sin(xx * 0.09) * 1.4), (xx >> 2) % 2 ? '#e6b44a' : '#d43828');
    lsPerson(c, 803, 402, round(LA_PERSON * laS(402)), { robe: 'rose', view: 'front', hair: 'bun', sash: '#c89634', lightDir: -1 });
    laShadow(c, (xa + xb) / 2, y, (xb - xa) / 2 + 4, 3, 0.62);
    // 桌面空档能看见后腿，桌子才立得起来。
    for (const X of [X0 + 3, X1 - 3]) { const p = laP(X, y - 16); rect(c, round(p[0]) - 2, p[1] - 15, 3, 15, '#2a120e'); }
    laBox(c, X0, X1, y, 18, Z, { front: '#4c1a14', top: '#8a4a2a', side: '#30100e', rim: '#c4824c' }, Z - 4);
    for (const x of [xa + 1, xb - 5]) { rect(c, x, front + 4, 4, y - front - 4, '#3c1c14'); rect(c, x + 1, front + 4, 2, y - front - 4, '#6e3820'); }
    rect(c, xa + 10, front + 1, xb - xa - 20, 13, '#982420');
    rect(c, xa + 10, front + 1, xb - xa - 20, 1, '#e8b84c'); rect(c, xa + 10, front + 12, xb - xa - 20, 1, '#c89634');
    for (let i = 0; i < 4; i++) { const gx = round(xa + 24 + i * (xb - xa - 48) / 3); diamond(c, gx, front + 7, 3, '#e6b44a'); dot(c, gx, front + 7, '#8c1c18'); }
    for (let xx = xa + 11; xx < xb - 11; xx += 3) dot(c, xx, front + 14, xx % 2 ? '#e6b44a' : '#c83828');
    // 桌上摊开的灯纸和蜡烛
    rect(c, 826, front - 5, 12, 3, '#d8c298'); rect(c, 828, front - 7, 9, 2, '#b82822');
    rect(c, 716, front - 3, 7, 2, '#8c5e24'); rect(c, 718, front - 7, 2, 4, '#f0dcb0'); dot(c, 718, front - 8, '#ffd668', 2);
  });
}

function laHeroPoleCard() {
  const E = LANTERN_ENTRY, x = E.poleX, y = E.footY, top = 254;
  return laCard('hero', y, c => {
    laShadow(c, x, y, 11, 3, 0.6);
    poly(c, [x - 9, y + 1, x + 9, y + 1, x + 7, y - 7, x - 7, y - 7], '#2b2e46');
    rect(c, x - 7, y - 7, 14, 2, '#6c7496'); rect(c, x - 8, y - 2, 16, 1, '#454c6a');
    laBambooPole(c, x, y - 7, x, top, 5);
    rect(c, x - 4, top + 6, 8, 3, '#b82822'); rect(c, x - 2, top - 5, 4, 5, '#e8b84c'); dot(c, x - 2, top - 5, '#ffe89a', 2);
    const ax = E.hookX - 9, ay = E.hookY - 2;
    line(c, x + 7, ay, ax, ay, '#22150e', 5);
    line(c, x + 7, ay - 1, ax, ay - 1, '#6e5230', 3);
    line(c, x + 6, ay - 2, ax, ay - 2, '#a88450', 1);
    line(c, x - 2, ay + 30, x - 28, ay + 2, '#22150e', 4);
    line(c, x - 2, ay + 30, x - 28, ay + 2, '#5e4528', 2);
    for (const [bx, by] of [[x, ay], [E.hookX, ay], [x, ay + 28]]) { rect(c, bx - 3, by - 3, 6, 6, '#8c1e1a'); rect(c, bx - 3, by - 3, 6, 1, '#d83a2c'); }
  });
}

/* ── 行人：身高和脚下位置同一算法，走到哪儿站到哪儿 ── */
const LA_WALKERS = [
  [466, 247, 'front', 'ochre', 'cap', null], [494, 251, 'left', 'plum', 'bun', 'round'],
  [414, 252, 'right', 'green', 'cap', null], [548, 254, 'left', 'rose', 'bun', 'lotus'],
  [406, 268, 'back', 'teal', 'bun', 'round'], [518, 270, 'back', 'indigo', 'scholar', null],
  [558, 276, 'right', 'crimson', 'doubleBun', 'rabbit'], [440, 280, 'back', 'brown', 'elder', 'staff'],
  [492, 288, 'left', 'orange', 'bun', 'round'], [412, 298, 'right', 'plum', 'bun', 'lotus'],
  [538, 306, 'front', 'cream', 'elder', 'round'], [502, 320, 'back', 'red', 'doubleBun', 'round'],
  [361, 311, 'right', 'blue', 'cap', null], [416, 336, 'left', 'rose', 'bun', 'rabbit'],
  [462, 334, 'front', 'indigo', 'topknot', null], [342, 350, 'right', 'crimson', 'scholar', 'round'],
  [488, 364, 'left', 'teal', 'cap', 'round'], [404, 376, 'right', 'ochre', 'bun', null],
  [560, 382, 'left', 'orange', 'bun', 'rabbit'], [330, 390, 'back', 'cream', 'elder', 'staff'],
  [508, 398, 'back', 'purple', 'doubleBun', 'lotus'], [588, 408, 'left', 'green', 'topknot', null],
  [342, 422, 'right', 'blue', 'bun', 'round'], [560, 424, 'left', 'rose', 'scholar', null]
];
function laWalkerCards(carried) {
  return LA_WALKERS.map(([x, y, view, robe, hair, lamp], i) => {
    const s = laS(y), ph = round(LA_PERSON * s);
    if (lamp && lamp !== 'staff') carried.push({ x: x + (view === 'left' || view === 'back' ? -1 : 1) * ph * 0.42, y: y + 1, s });
    return laCard('walker' + i, y, c => lsPerson(c, x, y, ph, {
      view, robe, hair, lamp, lightDir: lamp ? undefined : (x < 480 ? 1 : -1),
      collar: view === 'back' ? '#c8b494' : undefined, breeze: 0.4
    }));
  });
}

/* ── 牌坊前两根灯杆，拉一道横绳 ── */
function laRopeCard() {
  const y = LA_POLE_Y;
  return laCard('rope', y, c => {
    for (const x of [LANTERN_ROPE_X0, LANTERN_ROPE_X1]) {
      const sd = x < 480 ? 1 : -1, top = round(LANTERN_ROPE(x)) - 4;
      laShadow(c, x, y, 8, 2);
      rect(c, x - 6, y - 6, 12, 6, '#2b2e46'); rect(c, x - 6, y - 6, 12, 1, '#7c84a6');
      rect(c, x - 3, top, 6, y - 6 - top, '#22100e');
      rect(c, x - 2, top, 4, y - 6 - top, '#6a3222'); rect(c, x - 2, top, 1, y - 6 - top, '#a85a3c');
      for (const by of [84, 132, 180, 228]) { rect(c, x - 3, by, 6, 2, '#3a2424'); dot(c, x - 2, by, '#d8a444'); dot(c, x + 1, by, '#d8a444'); }
      rect(c, x - 3, top + 4, 6, 5, '#b02420'); dot(c, x - 2, top + 5, '#ee4832', 2);
      rect(c, x - 2, top - 5, 4, 5, '#e6b44a'); dot(c, x - 1, top - 4, '#fff0b0', 2);
      poly(c, [x - sd * 2, top + 5, x - sd * 10, top + 7, x - sd * 18, top + 13, x - sd * 15, top + 15, x - sd * 9, top + 10, x - sd * 2, top + 9], '#d42c24');
    }
    const pts = [];
    for (let x = LANTERN_ROPE_X0; x <= LANTERN_ROPE_X1; x += 4) pts.push(x, round(LANTERN_ROPE(x)));
    pts.push(LANTERN_ROPE_X1, round(LANTERN_ROPE(LANTERN_ROPE_X1)));
    path(c, pts, '#1f1110', 3);
    path(c, pts, '#c49052', 1);
    for (const [, wx] of LANTERN_WORDS) { const wy = round(LANTERN_ROPE(wx)); rect(c, wx - 2, wy - 2, 4, 3, '#b82822'); dot(c, wx - 1, wy - 2, '#f45c3c'); }
    for (const gx of [420, 480, 540]) {
      const gy = round(LANTERN_ROPE(gx));
      dot(c, gx, gy, '#e6b44a'); poly(c, [gx - 2, gy + 1, gx + 2, gy + 1, gx, gy + 4], gx === 480 ? '#d43828' : '#e6b44a');
    }
  });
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
  const lamps = [], carried = [];
  const cards = [
    laCard('gate', LA_GATE_Y, (c, g) => laPaintGate(c, g)),
    ...LA_HOUSES.map(h => laPaintHouse(h, lamps)),
    ...LA_POSTS.map(([X, y], i) => laPostCard(X, y, i, lamps)),
    ...laGrainCards(), laLampStallCard(), laHeroPoleCard(), laRopeCard(), ...laWalkerCards(carried)
  ].sort((a, b) => a.foot - b.foot);
  // 牌楼四盏小红灯挂在平板枋与次间额枋底沿
  for (const [hx, hy] of [[364, 189], [596, 189], [440, 185], [520, 185]]) {
    lamps.push(laLamp('gate', hx, hy, 8, 0.5, 'round', hx, LA_GATE_Y + 2, hx < 480 ? -1 : 1));
  }
  const banners = LA_HOUSES.filter(h => h.banner).map(h => {
    const b = h.banner, sd = h.x0 > 0 ? -1 : 1, x = round(laX(h.x0 > 0 ? h.x0 : h.x1, h.y)), y = round(h.y - b.Z * laS(h.y));
    return { ...b, layer: h.id, x: sd > 0 ? x + 5 : x - 5 - b.w, y: y + 1 };
  });
  return {
    ...laBuildFarArt(laBuildOuterSky()), cards, lamps, banners, ...laBuildGround(lamps, carried),
    fishLamp: { hookX: 772, hookY: LA_RACK.y + 1, x: 772, y: LA_RACK.y + 22, s: 0.86 },
    grainTargetY: 402, grainGroundY: 416
  };
}
