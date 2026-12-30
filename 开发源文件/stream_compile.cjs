'use strict';
// 卷三《浣花春晓》景片编译器（零第三方依赖，纯 Node.js zlib PNG 编解码）。
// 从 1672×941 原画 `浣花春晓·溪谷原画.png` 拆出全部独立透明景片，对遮挡后方的天幕、溪水与山崖进行自然补绘，
// 再按 836×470 原生像素网格与宋画青绿/蜀锦分材质色阶 + Bayer 4×4 有序抖动量化为统一真像素精灵，
// 输出 `开发源文件/stream_pieces.js`。
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const { min, max, round, floor, abs, hypot, sin, cos } = Math;
const clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v));

// ==================== 1. 零依赖 PNG 编解码 ====================
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function readPNG(buf) {
  let pos = 8, w = 0, h = 0, colorType = 6;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); colorType = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const stride = w * bpp;
  const out = Buffer.alloc(w * h * 4);
  const prev = Buffer.alloc(stride);
  const cur = Buffer.alloc(stride);
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = abs(p - a), pb = abs(p - b), pc = abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i];
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      cur[i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? ((a + b) >> 1) : paeth(a, b, c))) & 255;
    }
    cur.copy(prev);
    for (let x = 0; x < w; x++) {
      const dst = (y * w + x) * 4;
      if (bpp === 4) { out[dst] = cur[x*4]; out[dst+1] = cur[x*4+1]; out[dst+2] = cur[x*4+2]; out[dst+3] = cur[x*4+3]; }
      else if (bpp === 3) { out[dst] = cur[x*3]; out[dst+1] = cur[x*3+1]; out[dst+2] = cur[x*3+2]; out[dst+3] = 255; }
    }
  }
  return { width: w, height: h, data: out };
}
function writePNG(w, h, rgba) {
  const chunk = (type, data) => {
    const t = Buffer.from(type, 'ascii'), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  // Sub filter (type 1) significantly improves compression on quantized pixel art!
  const rowLen = w * 4 + 1;
  const raw = Buffer.alloc(rowLen * h);
  for (let y = 0; y < h; y++) {
    const ro = y * rowLen, so = y * w * 4;
    raw[ro] = 1;
    for (let i = 0; i < w * 4; i++) {
      raw[ro + 1 + i] = (rgba[so + i] - (i >= 4 ? rgba[so + i - 4] : 0)) & 255;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// ==================== 2. 宋画青绿与蜀锦材质色板（对齐卷四 lantern_pixel.js 量化工艺） ====================
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const luma = (r, g, b) => r * .275 + g * .57 + b * .155;
const INK_COLORS = {
  sky:     '07161e 112635 1d394b 335061 526a75 7b8482 a89580 d4a87e f2be84 ffda99 ffefc2',
  ridge:   '0c222d 15323d 1f444c 2c595c 3f706c 5a8979 7da387 a5ba91 ced09d efe2b2',
  jade:    '0b262f 123a42 195054 226966 2f837a 439e8c 63b99c 8cd1ab bae5bc e2f4cc f8fae0',
  bamboo:  '0a2124 123431 1b4b3d 276548 3b814d 589e52 7db85a a8cf69 d6e485 f6f3b0',
  moss:    '0d2428 163834 225040 346a49 4e854e 6fa054 98b95f c4ce72 ebe090',
  stone:   '11212a 1d323a 2c464d 405d60 597674 78928a 9bafa2 bfcab9 dfe2cc f5f1dc',
  tile:    '0e1d29 182e3d 244353 335b6b 487584 65929c 8bb1b4 b7cfca dfebd8',
  wood:    '1c141d 2e1d24 462a2a 633b30 855138 a86b42 ca894f e6aa63 f7cb7e ffe7a8',
  bark:    '16121c 281b23 3e2729 583931 774f3b 996947 bc8655 dda569 f3c785',
  lacquer: '24101c 3e1523 5d1b29 7f222d a42b32 c73837 e34f3d f4744e ffa266 ffcf87 ffecb0',
  blossom: '2b0f1f 4a152a 701b32 982339 bf2f40 df4249 f36056 ff886e ffb68d ffe0b2',
  gold:    '301d1d 523022 7a4929 a46731 cd8b3e ecb052 ffcf6e ffe796 fff6c4',
  cloth:   '220e1b 421426 681a2f 8f2237 b62d3d d94146 f06454 ff916e ffc48e ffebb5'
};
const INKS = {};
for (const [key, str] of Object.entries(INK_COLORS)) {
  const ramp = str.split(' ').map(h => {
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return [r, g, b, luma(r, g, b)];
  });
  INKS[key] = Array.from({ length: 768 }, (_, i) => {
    const y = i / 3;
    let n = 1;
    while (n < ramp.length - 1 && ramp[n][3] < y) n++;
    const a = ramp[n - 1], b = ramp[n];
    return [a, b, clamp((y - a[3]) / max(1e-4, b[3] - a[3]))];
  });
}

function classifyMaterial(kind, r, g, b) {
  if (kind === 'sky') return (r > b + 28 && g > b + 12 && luma(r, g, b) > 120) ? 'sky' : (g >= r && b >= r - 8) ? 'ridge' : 'sky';
  if (kind === 'water') return (r > g + 16 && r > b + 22) ? 'wood' : 'jade';
  if (kind === 'cloud') return 'gold';
  if (kind === 'border') {
    if (r > g + 26 && r > b + 24) return r > 180 && g > 130 ? 'gold' : 'cloth';
    if (r > b + 36 && g > b + 20) return 'gold';
    return g > r + 4 ? 'jade' : 'wood';
  }
  if (kind === 'tree') {
    if (r > g + 22 && r > b + 18) return 'blossom';
    if (g > r + 8 && g > b + 6) return 'bamboo';
    return 'bark';
  }
  if (kind === 'bamboo') return (r > g + 12 && g > b + 14) ? 'moss' : 'bamboo';
  if (kind === 'pavilion') {
    if (r > 185 && g > 135 && b < 130) return 'gold';
    if (b >= r + 6 || (g > r + 4 && b >= r - 4)) return 'tile';
    if (r > g + 24 && r > b + 22) return 'lacquer';
    if (r > b + 18 && g > b + 8) return 'wood';
    return 'stone';
  }
  if (kind === 'bridge') {
    if (r > 180 && g > 135 && b < 130) return 'gold';
    if (r > g + 28 && r > b + 26) return 'lacquer';
    if (r > b + 18 && g > b + 6) return 'wood';
    return 'stone';
  }
  if (kind === 'basket') {
    if (r > g * 1.42 && r > b * 1.65 && r > 110) return 'cloth';
    if (r > b + 24 && g > b + 12) return 'wood';
    if (g > r + 8 && g > b + 4) return 'moss';
    return 'stone';
  }
  if (kind === 'waterfall') {
    if (b > r + 8 || g > r + 10) return 'jade';
    if (g > b + 10 && r > b + 4) return 'moss';
    return 'stone';
  }
  // bank / rock / grass（严格区分纯红野花与暖赭土路/灯火）
  if (r > g * 1.48 && r > b * 1.65 && r > 115) return 'blossom';
  if (r > 185 && g > 140 && b < 130) return 'gold';
  if (r > b + 26 && g > b + 12 && r > g + 6) return 'wood';
  if (g > r + 8 && g > b + 6) return 'moss';
  if (b > r + 10 && g > r + 8) return 'jade';
  return 'stone';
}

// 将裁剪+补绘后的高分辨率景片量化重绘为 836×470 原生整数网格的真像素精灵
function pixelizeSprite(spec, rgba1672, x0, y0, w0, h0) {
  const px0 = floor(x0 / 2), py0 = floor(y0 / 2);
  const px1 = Math.ceil((x0 + w0) / 2), py1 = Math.ceil((y0 + h0) / 2);
  const pw = max(1, px1 - px0), ph = max(1, py1 - py0);
  const surf = new Float32Array(pw * ph * 4);
  const isFoliage = spec.kind === 'tree' || spec.kind === 'bamboo';
  const isCloud = spec.kind === 'cloud';
  const isSky = spec.kind === 'sky';
  const covThresh = isCloud ? 0.14 : isFoliage ? 0.34 : isSky ? 0.01 : 0.42;

  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      let rr = 0, gg = 0, bb = 0, aa = 0, cnt = 0, peakG = -1, peakR = 0, peakB = 0;
      for (let dy = 0; dy < 2; dy++) {
        const sy = (py0 + j) * 2 + dy - y0;
        if (sy < 0 || sy >= h0) continue;
        for (let dx = 0; dx < 2; dx++) {
          const sx = (px0 + i) * 2 + dx - x0;
          if (sx < 0 || sx >= w0) continue;
          const q = (sy * w0 + sx) * 4;
          const a = rgba1672[q + 3] / 255;
          if (a <= 0.02) continue;
          rr += rgba1672[q] * a;
          gg += rgba1672[q + 1] * a;
          bb += rgba1672[q + 2] * a;
          aa += a;
          cnt++;
          if (rgba1672[q + 1] + rgba1672[q] * .5 > peakG) {
            peakG = rgba1672[q + 1] + rgba1672[q] * .5;
            peakR = rgba1672[q]; peakB = rgba1672[q + 2];
          }
        }
      }
      const cov = aa / 4;
      if (cov < covThresh || aa <= 0.01) continue;
      const idx = (j * pw + i) * 4;
      const boost = isFoliage ? 0.12 : isCloud ? 0.18 : 0.04;
      surf[idx] = (rr / aa) * (1 - boost) + peakR * boost;
      surf[idx + 1] = (gg / aa) * (1 - boost) + (peakG - peakR * .5) * boost;
      surf[idx + 2] = (bb / aa) * (1 - boost) + peakB * boost;
      surf[idx + 3] = (isSky || isCloud || spec.softAlpha) ? clamp(cov * (isCloud ? 1.5 : 1.15)) : 1;
    }
  }

  const out = Buffer.alloc(pw * ph * 4);
  const sLuma = idx => luma(surf[idx], surf[idx + 1], surf[idx + 2]);
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      const m = (j * pw + i) * 4;
      const a = surf[m + 3];
      if (a <= 0) continue;
      const r = surf[m], g = surf[m + 1], b = surf[m + 2];
      const lum = luma(r, g, b);
      // 邻域局部锐化（增强真像素轮廓明暗块面，消除 AI 柔边感）
      let av = 0, n = 0;
      if (i > 0 && surf[m - 1] > 0) { av += sLuma(m - 4); n++; }
      if (i + 1 < pw && surf[m + 7] > 0) { av += sLuma(m + 4); n++; }
      if (j > 0 && surf[m - pw * 4 + 3] > 0) { av += sLuma(m - pw * 4); n++; }
      if (j + 1 < ph && surf[m + pw * 4 + 3] > 0) { av += sLuma(m + pw * 4); n++; }
      const edge = clamp(lum - (n ? av / n : lum), -42, 42);
      const sharp = spec.kind === 'sky' ? .22 : spec.kind === 'water' ? .28 : .48;
      const targetLum = clamp(lum + edge * sharp, 0, 255);
      const mat = classifyMaterial(spec.kind, r, g, b);
      const [lo, hi, frac] = INKS[mat][clamp(round(targetLum * 3), 0, 767)];
      const gx = px0 + i, gy = py0 + j;
      const bayer = (BAYER4[(gy & 3) * 4 + (gx & 3)] + .5) / 16;
      const ditherAmt = spec.kind === 'sky' ? .55 : spec.kind === 'water' ? .48 : isFoliage ? .46 : .34;
      const col = frac > (.5 + (bayer - .5) * ditherAmt) ? hi : lo;
      // 保留 28% 原画精准色相微差 + 72% 统一宋画真像素色阶（对齐卷四质感同时保住原画丰富色彩！）
      const keepOrig = spec.kind === 'sky' ? .38 : spec.kind === 'water' ? .42 : spec.kind === 'border' ? .34 : .26;
      out[m] = clamp(round(col[0] * (1 - keepOrig) + r * keepOrig), 0, 255);
      out[m + 1] = clamp(round(col[1] * (1 - keepOrig) + g * keepOrig), 0, 255);
      out[m + 2] = clamp(round(col[2] * (1 - keepOrig) + b * keepOrig), 0, 255);
      out[m + 3] = round(clamp(a) * 255);
    }
  }
  return { x: px0 * 2, y: py0 * 2, w: pw, h: ph, rgba: out };
}

// ==================== 3. 多边形光栅化与智能抠图工具 ====================
const srcPng = readPNG(fs.readFileSync(path.join(__dirname, '浣花春晓·溪谷原画.png')));
const { width: W, height: H, data: tex } = srcPng;
if (W !== 1672 || H !== 941) throw new Error(`原画尺寸应为 1672×941，实际 ${W}×${H}`);

function polyMask(poly) {
  const xs = [], ys = [];
  for (let i = 0; i < poly.length; i += 2) { xs.push(poly[i]); ys.push(poly[i + 1]); }
  const x0 = max(0, floor(min(...xs))), y0 = max(0, floor(min(...ys)));
  const x1 = min(W, Math.ceil(max(...xs))), y1 = min(H, Math.ceil(max(...ys)));
  const w = max(1, x1 - x0), h = max(1, y1 - y0);
  const mask = new Uint8Array(w * h);
  for (let y = y0; y < y1; y++) {
    const v = y + .5, cuts = [];
    for (let k = 0, j = xs.length - 1; k < xs.length; j = k++) {
      if ((ys[k] > v) !== (ys[j] > v)) cuts.push(round(xs[j] + (v - ys[j]) * (xs[k] - xs[j]) / (ys[k] - ys[j])));
    }
    cuts.sort((a, b) => a - b);
    for (let k = 0; k < cuts.length; k += 2) {
      const a = max(x0, cuts[k]), b = min(x1, cuts[k + 1] ?? x1);
      for (let x = a; x < b; x++) mask[(y - y0) * w + (x - x0)] = 1;
    }
  }
  return { x0, y0, w, h, mask };
}

function inPoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

// 卷面内梯形边界（略伸入左右卷杆内缘 18px，杜绝任何黑缝与视差漏边）
const scrollInnerL = y => 236 - (y - 404) * (162 / 452);
const scrollInnerR = y => 1436 + (y - 404) * (162 / 452);
const inScroll = (x, y) => y >= 408 && y <= 858 && x >= scrollInnerL(y) && x <= scrollInnerR(y);

// 判定像素是否为冷/暖天空或远山雾气（用于把竹叶、红花树冠透空处的天空干净抠透明）
function isSkyPixel(x, y) {
  const i = (y * W + x) * 4;
  const r = tex[i], g = tex[i + 1], b = tex[i + 2];
  // 深暗夜空 (角落/外缘)
  if (r < 42 && g < 55 && b < 72 && b >= g - 4) return true;
  // 暖金/粉橙朝霞天空（高亮度、暖色偏红黄且蓝不极低，区别于高饱和红花！）
  const sat = max(r, g, b) - min(r, g, b);
  if (y < 395 && r > 130 && g > 105 && b > 82 && (r - b) < 95 && g > r * .68) return true;
  // 淡青远雾与远山浅影（低饱和灰青）
  if (y < 405 && b > 75 && g > 85 && r > 65 && sat < 48 && g < r + 26) return true;
  // 顶部青灰天空渐变
  if (y < 185 && b >= r - 8 && b >= g - 8 && r < 115 && g < 115 && b < 135) return true;
  return false;
}

// ==================== 4. 景片精确定义（按由远至近层序，直接对照 stream_grid.png 标定） ====================
const SPECS = [
  // --- A. 卷外远天与祥云 ---
  { id: 'skyBg', title: '春晓 · 远山朝霞', kind: 'sky', special: 'skyBg', foot: [] },
  { id: 'cloudL', title: '卷外 · 左侧金云', kind: 'cloud', softAlpha: true, foot: [],
    poly: [0,355, 222,355, 198,465, 148,605, 0,605],
    keep: (x, y, r, g, b) => r + g > b * 1.48 && (r > 52 || g > 56) && x < scrollInnerL(y) - 62 },
  { id: 'cloudR', title: '卷外 · 右侧金云', kind: 'cloud', softAlpha: true, foot: [],
    poly: [1450,355, 1672,355, 1672,625, 1522,625, 1474,475],
    keep: (x, y, r, g, b) => r + g > b * 1.48 && (r > 52 || g > 56) && x > scrollInnerR(y) + 62 },

  // --- B. 中远景竹林与瀑布山崖 ---
  { id: 'farBambooC', title: '远谷 · 晨雾竹影', kind: 'bamboo', softAlpha: true, foot: [908, 404],
    axis: [818, 404, 1004, 404], fold: [0.02, 0.38, -0.04],
    poly: [816,258, 1008,242, 1006,406, 816,406],
    keep: (x, y, r, g, b) => g > r - 4 && g > b - 4 && !isSkyPixel(x, y) && (r + g + b) < 520 },

  // --- C. 连续溪水基底（单独用智能补水生成，无缝穿过桥底/分水石/浣锦台） ---
  { id: 'water', title: '浣花溪 · 翡翠清流', kind: 'water', special: 'water', foot: [836, 660] },

  // --- D. 左岸地形（后草坪与桥头石径，严抠桥头灯与前景岸区防重影，terrain 贴卷面零漏边） ---
  { id: 'bankBackL', title: '左岸 · 竹亭苔坪', kind: 'bank', terrain: true, foot: [460, 560],
    axis: [165, 585, 765, 520], fold: [0.05, 0.34, -0.04],
    poly: [140,408, 650,408, 725,478, 764,538, 738,572, 622,608, 594,642, 464,630, 456,554, 130,540],
    keep: (x, y) => {
      if (!inScroll(x, y)) return false;
      // 剔除独立景片 bridgeLampL 所在框，避免 ±15° 视差时出现重影桥灯！
      if (x >= 660 && x <= 708 && y >= 490 && y <= 570) return false;
      return true;
    } },

  // --- E. 右上三级青崖瀑布 ---
  { id: 'waterfall', title: '溪源 · 三级飞瀑', kind: 'waterfall', foot: [1045, 528],
    axis: [872, 515, 1218, 540], fold: [0.08, 0.44, 0.05],
    poly: [856,435, 922,358, 978,288, 1148,282, 1222,292, 1255,342, 1226,482, 1178,546, 1048,554, 920,518, 862,482],
    keep: (x, y, r, g, b) => !isSkyPixel(x, y) && !(r > g + 34 && r > 125 && y < 325) },

  // --- F. 左岸后景翠竹（亭左与亭右） ---
  { id: 'bambooBackL', title: '左岸 · 亭畔修竹', kind: 'bamboo', foot: [340, 540],
    axis: [195, 540, 480, 540], fold: [0.14, 0.54, -0.08],
    poly: [178,128, 496,136, 486,330, 385,375, 378,552, 232,556, 228,412],
    keep: (x, y, r, g, b) => !isSkyPixel(x, y) && (g >= r - 18 || (r < 55 && g < 65 && b < 60)) },
  { id: 'bambooBackR', title: '亭右 · 晓光嫩竹', kind: 'bamboo', foot: [642, 496],
    axis: [565, 496, 728, 496], fold: [0.16, 0.55, 0.07],
    poly: [555,208, 738,225, 734,475, 650,515, 558,495],
    keep: (x, y, r, g, b) => !isSkyPixel(x, y) && (g >= r - 14 || (r < 58 && g < 68)) },

  // --- G. 浣花竹亭（独立主建筑） ---
  { id: 'pavilion', title: '左岸 · 浣花竹亭', kind: 'pavilion', foot: [498, 556],
    axis: [350, 545, 622, 560], fold: [0.22, 0.62, -0.09],
    poly: [332,374, 412,304, 434,296, 544,284, 578,334, 658,364, 654,405, 640,468, 616,522, 594,578, 505,588, 456,574, 344,548, 348,434],
    keep: (x, y, r, g, b) => !(y < 340 && isSkyPixel(x, y)) && !(x > 618 && y > 475 && g > r + 14 && r < 110) },

  // --- H. 溪心分水青石（#foam 锚点） ---
  { id: 'stoneDiv', title: '溪心 · 分水青石', kind: 'rock', foot: [834, 514],
    axis: [780, 514, 888, 514], fold: [0.24, 0.56, 0.06],
    poly: [778,498, 788,468, 822,452, 864,462, 884,488, 884,518, 840,524, 786,518],
    keep: (x, y, r, g, b) => !(y < 464 && b > 105 && r > 110 && g > 130) },

  // --- I. 桥头左岸小木灯 ---
  { id: 'bridgeLampL', title: '桥头 · 临溪木灯', kind: 'pavilion', foot: [684, 562],
    axis: [668, 562, 702, 562], fold: [0.30, 0.62, -0.06],
    poly: [662,492, 706,492, 706,568, 662,568],
    keep: (x, y, r, g, b) => (r > g + 6) || (r < 92 && g < 85 && b < 78) || (r > 175 && g > 140) },

  // --- J. 左岸前景石岸、竹脚草丛与岸灯（terrain 贴卷面防视差脱离左卷杆） ---
  { id: 'bankMidL', title: '左岸 · 岸灯苔石', kind: 'bank', terrain: true, foot: [410, 682],
    axis: [155, 686, 616, 670], fold: [0.11, 0.40, -0.05],
    poly: [130,536, 458,546, 472,626, 612,638, 618,686, 480,702, 365,716, 125,720],
    keep: (x, y) => inScroll(x, y) },

  // --- K. 右岸花树脚石坡（terrain 贴卷面，精准按竹篮多边形镂空，保住石台后侧苔花且防双篮重影！） ---
  { id: 'bankTreeR', title: '右岸 · 树根石坡', kind: 'bank', terrain: true, foot: [1265, 535],
    axis: [1085, 545, 1495, 545], fold: [0.13, 0.42, 0.05],
    poly: [1072,530, 1140,468, 1215,436, 1460,410, 1520,540, 1535,648, 1390,655, 1210,595, 1085,555],
    keep: (x, y) => {
      if (!inScroll(x, y)) return false;
      // 仅剔除竹篮与石台本体多边形，完好保留右上方红花与青苔草坡！
      const basketPoly = [1150,554, 1216,506, 1318,506, 1345,545, 1408,576, 1405,638, 1326,658, 1272,658, 1152,622];
      if (inPoly(basketPoly, x, y)) return false;
      return true;
    } },

  // --- L. 宋式朱栏曲木拱桥（#bridge 英雄景片） ---
  { id: 'bridge', title: '溪上 · 朱栏拱桥', kind: 'bridge', foot: [825, 684],
    axis: [610, 632, 1038, 756], fold: [0.38, 0.74, 0.08],
    poly: [586,568, 616,560, 706,528, 774,524, 838,536, 945,578, 1068,646, 1072,728, 956,790, 916,766, 868,722, 854,756, 818,756, 814,690, 742,652, 718,708, 688,708, 684,650, 650,672, 608,668, 588,630],
    keep: (x, y, r, g, b) => {
      // 保留桥体、红栏、木柱与桥墩，把桥洞下方与栏杆上沿外侧的纯水/岸草透空
      if (y > 652 && x > 652 && x < 686 && g > r + 10) return false;
      if (y > 662 && x > 720 && x < 814 && g > r + 6 && b > r - 4) return false;
      if (y > 708 && x > 856 && x < 918 && g > r + 6) return false;
      // 栏杆镂空透水区略微保结构，只清上方极外侧的纯水像素
      if (y < 572 && x < 672 && g > r + 18 && b > r + 10) return false;
      return true;
    } },

  // --- M. 右岸青石浣锦台与竹篮（#basket 英雄景片） ---
  { id: 'basket', title: '右岸 · 浣锦石台与竹篮', kind: 'basket', foot: [1268, 634],
    axis: [1152, 634, 1396, 634], fold: [0.44, 0.78, 0.09],
    poly: [1150,554, 1216,506, 1318,506, 1345,545, 1408,576, 1405,638, 1326,658, 1272,658, 1152,622],
    keep: (x, y, r, g, b) => {
      // 抠净平台左上方露出的一角绿水
      if (y < 556 && x < 1215 && g > r + 12 && b > r + 4) return false;
      if (y > 624 && x < 1192 && g > r + 10 && b > r + 6) return false;
      return true;
    } },

  // --- N. 右上苍干盘曲绛花老树（#bough 英雄景片，冠探画幅外缘） ---
  { id: 'tree', title: '右岸 · 绛花老树', kind: 'tree', foot: [1265, 488],
    axis: [1185, 488, 1342, 488], fold: [0.48, 0.90, 0.14],
    poly: [848,225, 920,145, 1025,65, 1155,14, 1275,18, 1390,95, 1480,192, 1512,265, 1468,325, 1388,332, 1318,358, 1318,430, 1368,494, 1280,506, 1156,494, 1168,448, 1215,382, 1236,304, 1142,298, 1048,298, 965,274, 882,256],
    keep: (x, y, r, g, b) => {
      if (isSkyPixel(x, y)) return false;
      // 剔除树枝镂空处露出的远山青影、瀑布白水与树干右侧暗绿灌木块
      if (y < 330 && b > r + 6 && g > r + 4 && r < 115) return false;
      if (x < 1228 && y > 282 && b > r + 12 && g > r + 14) return false;
      if (x > 1300 && y > 325 && y < 440 && g >= r - 6 && r < 95) return false;
      return true;
    } },

  // --- O. 右下汀步小径与前缘花草坡（与其余地形同步先展平，杜绝开卷中段露空！） ---
  { id: 'bankFrontR', title: '右前 · 汀步野花坡', kind: 'bank', terrain: true, foot: [1220, 795],
    axis: [940, 845, 1580, 845], fold: [0.16, 0.46, 0.05],
    poly: [945,768, 1055,688, 1155,682, 1285,658, 1388,626, 1545,620, 1590,858, 922,858],
    keep: (x, y) => inScroll(x, y) },

  // --- P. 前景左角苔石芦草、中下桥头花石、右角蕨草（terrain 贴卷缘防视差脱边） ---
  { id: 'frontL', title: '前景 · 左岸芦苇苔石', kind: 'rock', terrain: true, foot: [285, 844],
    axis: [92, 844, 435, 844], fold: [0.44, 0.78, -0.07],
    poly: [88,858, 130,680, 224,686, 286,708, 304,768, 376,742, 424,782, 442,858],
    keep: (x, y, r, g, b) => {
      if (!inScroll(x, y)) return false;
      // 剔除芦苇缝隙间的平净绿水
      if (y < 785 && b > 95 && g > 115 && r < 95 && g - r > 18) return false;
      return true;
    } },
  { id: 'frontC', title: '前景 · 桥畔红花石', kind: 'rock', terrain: true, foot: [882, 846],
    axis: [758, 846, 1012, 846], fold: [0.48, 0.80, 0.05],
    poly: [748,858, 795,808, 848,768, 928,768, 995,792, 1018,858],
    keep: (x, y, r, g, b) => inScroll(x, y) && !(y < 792 && b > 105 && g > 125 && r < 90) },
  { id: 'frontR', title: '前景 · 右岸蕨叶苔石', kind: 'rock', terrain: true, foot: [1418, 846],
    axis: [1305, 846, 1585, 846], fold: [0.50, 0.82, 0.06],
    poly: [1302,858, 1345,768, 1396,708, 1560,708, 1590,858],
    keep: (x, y) => inScroll(x, y) },

  // --- Q. 实绘豪华锦面装裱（上下锦边 + 左右卷杆、顶轴头、底轴头，严格剔除深蓝外影四角！） ---
  { id: 'hemTop', title: '装裱 · 上沿金锦', kind: 'border', special: 'hemTop', foot: [836, 412] },
  { id: 'hemBot', title: '装裱 · 绛红花锦边', kind: 'border', foot: [836, 870],
    poly: [96,846, 1576,846, 1576,902, 96,902],
    keep: (x, y, r, g, b) => !(y > 888 && b >= r && r < 48 && g < 64) },
  { id: 'rodL', title: '装裱 · 左青碧锦边杆', kind: 'border', foot: [152, 636],
    poly: [58,856, 200,404, 272,404, 266,442, 128,856],
    keep: (x, y, r, g, b) => !(r < 34 && g < 52 && b < 72 && b >= r + 4) },
  { id: 'finialL', title: '装裱 · 左后金轴头', kind: 'border', foot: [228, 404],
    poly: [192,356, 276,356, 272,438, 184,438],
    keep: (x, y, r, g, b) => !(r < 34 && g < 52 && b < 72) && !(y < 412 && b >= r + 4 && r < 82 && g < 98) },
  { id: 'capL', title: '装裱 · 左前卷轴木头', kind: 'border', foot: [74, 872],
    poly: [14,824, 134,824, 118,928, 14,928],
    keep: (x, y, r, g, b) => !(b >= r + 5 && r < 54 && g < 76) },
  { id: 'rodR', title: '装裱 · 右青碧锦边杆', kind: 'border', foot: [1520, 636],
    poly: [1400,404, 1472,404, 1614,856, 1544,856, 1406,442],
    keep: (x, y, r, g, b) => !(r < 34 && g < 52 && b < 72 && b >= r + 4) },
  { id: 'finialR', title: '装裱 · 右后金轴头', kind: 'border', foot: [1444, 404],
    poly: [1396,356, 1480,356, 1488,438, 1400,438],
    keep: (x, y, r, g, b) => !(r < 34 && g < 52 && b < 72) && !(y < 412 && b >= r + 4 && r < 82 && g < 98) },
  { id: 'capR', title: '装裱 · 右前卷轴木头', kind: 'border', foot: [1598, 872],
    poly: [1538,824, 1658,824, 1658,928, 1554,928],
    keep: (x, y, r, g, b) => !(b >= r + 5 && r < 54 && g < 76) }
];

// ==================== 5. 特殊景片生成器（无缝天幕补山 + 无缝溪水补底） ====================
function buildSkyBg() {
  // 截取 0..1672, 0..456，把被左竹/竹亭/瀑布/红花树遮挡的天空与山体从洁净邻域平滑补齐！
  const h = 456;
  const rgba = Buffer.alloc(W * h * 4);
  const occ = new Uint8Array(W * h);
  const occPolys = [
    [168,124, 510,132, 742,214, 746,456, 168,456], // 左竹与竹亭
    [822,226, 896,134, 1002,52, 1152,8, 1402,88, 1524,248, 1482,350, 1412,456, 822,456] // 贴合红花树冠及外缘红晕
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const r = tex[idx], g = tex[idx + 1], b = tex[idx + 2];
      const warmEdge = y > 240 && r > g + 16 && r > b + 20;
      const blocked = (occPolys.some(p => inPoly(p, x, y)) && (!isSkyPixel(x, y) || warmEdge)) || (y > 320 && x > 136 && x < 248 && r > g + 12);
      if (blocked) {
        occ[y * W + x] = 1;
      } else {
        rgba[idx] = r; rgba[idx + 1] = g; rgba[idx + 2] = b; rgba[idx + 3] = 255;
      }
    }
  }
  const occDil = new Uint8Array(occ);
  for (let y = 3; y < h - 3; y++) {
    for (let x = 7; x < W - 7; x++) {
      if (occ[y * W + x]) {
        for (let dy = -3; dy <= 3; dy++) for (let dx = -7; dx <= 7; dx++) occDil[(y + dy) * W + (x + dx)] = 1;
      }
    }
  }
  // 水平 + 垂直双向插值，避免纯水平填充在山坡处产生横条纹
  const horiz = Buffer.from(rgba);
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < W) {
      if (!occDil[y * W + x]) { x++; continue; }
      const xStart = x;
      while (x < W && occDil[y * W + x]) x++;
      const xEnd = x - 1;
      const lX = max(0, xStart - 1), rX = min(W - 1, xEnd + 1);
      const hasL = xStart > 0 && !occDil[y * W + lX];
      const hasR = xEnd < W - 1 && !occDil[y * W + rX];
      const lIdx = (y * W + lX) * 4, rIdx = (y * W + rX) * 4;
      const span = max(1, xEnd - xStart + 1);
      for (let u = xStart; u <= xEnd; u++) {
        const f = (u - xStart + 1) / (span + 1);
        const dst = (y * W + u) * 4;
        if (hasL && hasR) {
          for (let c = 0; c < 3; c++) horiz[dst + c] = round(rgba[lIdx + c] * (1 - f) + rgba[rIdx + c] * f);
        } else if (hasL) {
          for (let c = 0; c < 3; c++) horiz[dst + c] = rgba[lIdx + c];
        } else if (hasR) {
          for (let c = 0; c < 3; c++) horiz[dst + c] = rgba[rIdx + c];
        } else {
          horiz[dst] = 24; horiz[dst + 1] = 56; horiz[dst + 2] = 64;
        }
        horiz[dst + 3] = 255;
      }
    }
  }
  const vert = Buffer.from(horiz);
  for (let x = 0; x < W; x++) {
    let y = 0;
    while (y < h) {
      if (!occDil[y * W + x]) { y++; continue; }
      const yStart = y;
      while (y < h && occDil[y * W + x]) y++;
      const yEnd = y - 1;
      const tY = max(0, yStart - 1), bY = min(h - 1, yEnd + 1);
      const hasT = yStart > 0 && !occDil[tY * W + x];
      const hasB = yEnd < h - 1 && !occDil[bY * W + x];
      const tIdx = (tY * W + x) * 4, bIdx = (bY * W + x) * 4;
      const span = max(1, yEnd - yStart + 1);
      for (let v = yStart; v <= yEnd; v++) {
        const f = (v - yStart + 1) / (span + 1);
        const dst = (v * W + x) * 4;
        if (hasT && hasB) {
          for (let c = 0; c < 3; c++) vert[dst + c] = round(rgba[tIdx + c] * (1 - f) + rgba[bIdx + c] * f);
        } else if (hasT) {
          // 向下顺势融入薄雾青绿
          const mist = clamp((v - yStart) / 140);
          vert[dst] = round(rgba[tIdx] * (1 - mist * .35) + 86 * mist * .35);
          vert[dst + 1] = round(rgba[tIdx + 1] * (1 - mist * .35) + 114 * mist * .35);
          vert[dst + 2] = round(rgba[tIdx + 2] * (1 - mist * .35) + 102 * mist * .35);
        }
      }
    }
  }
  for (let y = 0; y < h; y++) {
    // 上方朝霞云层以水平平滑渐变为主，下方雾山才混入垂直过渡，消除竖向拉丝
    const vw = clamp((y - 220) / 140) * .36;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!occDil[i]) continue;
      const k = i * 4;
      for (let c = 0; c < 3; c++) rgba[k + c] = round(horiz[k + c] * (1 - vw) + vert[k + c] * vw);
      rgba[k + 3] = 255;
    }
  }
  // 3 轮柔和均值平滑（仅作用于补绘区，原画洁净山峦保持锐利）
  for (let pass = 0; pass < 3; pass++) {
    const tmp = Buffer.from(rgba);
    for (let y = 6; y < h - 6; y++) {
      for (let x = 6; x < W - 6; x++) {
        if (!occDil[y * W + x]) continue;
        let rr = 0, gg = 0, bb = 0, cnt = 0;
        for (let dy = -6; dy <= 6; dy += 3) for (let dx = -6; dx <= 6; dx += 3) {
          const k = ((y + dy) * W + (x + dx)) * 4;
          rr += tmp[k]; gg += tmp[k + 1]; bb += tmp[k + 2]; cnt++;
        }
        const d = (y * W + x) * 4;
        rgba[d] = round(rr / cnt); rgba[d + 1] = round(gg / cnt); rgba[d + 2] = round(bb / cnt);
      }
    }
  }
  // 下缘 415..455 与左右最外 32px 柔和羽化融入卷外青暮，超宽屏与 ±15° 视差拖动零硬边！
  for (let y = 0; y < h; y++) {
    const aBot = y >= 415 ? clamp(1 - (y - 415) / 40) : 1;
    for (let x = 0; x < W; x++) {
      const aSide = min(clamp(x / 32), clamp((W - 1 - x) / 32));
      rgba[(y * W + x) * 4 + 3] = round(255 * aBot * aSide);
    }
  }
  return { x0: 0, y0: 0, w0: W, h0: h, rgba };
}

function buildWaterLayer() {
  // 连续翡翠溪面 (x=96..1580, y=408..858)，在桥/分水石/浣锦台及桥下暗影处平滑补水，彻底杜绝条纹！
  const x0 = 96, y0 = 408, w0 = 1484, h0 = 450;
  const rgba = Buffer.alloc(w0 * h0 * 4);
  const clean = new Uint8Array(w0 * h0);

  const basinPoly = [
    632,410, 1090,410, 1195,480, 1315,532, 1415,575, 1405,660, 1265,700,
    1125,728, 1020,768, 920,835, 815,858, 96,858, 120,692, 360,665,
    540,630, 650,582, 728,530, 642,455
  ];
  const occluders = [
    SPECS.find(s => s.id === 'bridge').poly,
    SPECS.find(s => s.id === 'stoneDiv').poly,
    SPECS.find(s => s.id === 'basket').poly
  ];

  // 1) 标记前景遮挡区并向外（尤其向下桥影/台影区）膨胀，彻底避开桥墩与台脚暗影
  const occMask = new Uint8Array(w0 * h0);
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      const x = x0 + i;
      if (occluders.some(p => inPoly(p, x, y))) occMask[j * w0 + i] = 1;
    }
  }
  const occDil = new Uint8Array(occMask);
  for (let j = 8; j < h0 - 22; j++) {
    for (let i = 14; i < w0 - 14; i++) {
      if (occMask[j * w0 + i]) {
        for (let dy = -8; dy <= 22; dy += 2) for (let dx = -14; dx <= 14; dx += 2) occDil[(j + dy) * w0 + (i + dx)] = 1;
      }
    }
  }

  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      const x = x0 + i;
      if (!inScroll(x, y) || !inPoly(basinPoly, x, y)) continue;
      const src = (y * W + x) * 4;
      const r = tex[src], g = tex[src + 1], b = tex[src + 2];
      const isWaterColor = !occDil[j * w0 + i] && g >= r - 6 && b >= r - 28 && g > 68 && b > 64 && !(r > 132 && g < 112);
      if (isWaterColor) {
        const dst = (j * w0 + i) * 4;
        rgba[dst] = r; rgba[dst + 1] = g; rgba[dst + 2] = b; rgba[dst + 3] = 255;
        clean[j * w0 + i] = 1;
      }
    }
  }

  // 辅助：取洁净水边界往里 12px 窗口均值，避免单个暗像素拉出整条黑带
  function cleanAvg(j, iStart, dir) {
    let rr = 0, gg = 0, bb = 0, cnt = 0;
    for (let s = 0; s < 16; s++) {
      const ii = iStart + dir * s;
      if (ii < 0 || ii >= w0) break;
      if (!clean[j * w0 + ii]) continue;
      const k = (j * w0 + ii) * 4;
      rr += rgba[k]; gg += rgba[k + 1]; bb += rgba[k + 2]; cnt++;
    }
    if (!cnt) return [58, 128, 120];
    return [rr / cnt, gg / cnt, bb / cnt];
  }

  // 2) 无周期平铺、平滑均值过渡 + 柔和翡翠水流微纹
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    let i = 0;
    while (i < w0) {
      if (clean[j * w0 + i] || !inScroll(x0 + i, y) || !inPoly(basinPoly, x0 + i, y)) { i++; continue; }
      const iStart = i;
      while (i < w0 && !clean[j * w0 + i] && inScroll(x0 + i, y) && inPoly(basinPoly, x0 + i, y)) i++;
      const iEnd = i - 1;
      let li = iStart - 1, ri = iEnd + 1;
      while (li >= 0 && !clean[j * w0 + li]) li--;
      while (ri < w0 && !clean[j * w0 + ri]) ri++;
      const hasL = li >= 0, hasR = ri < w0;
      const colL = hasL ? cleanAvg(j, li, -1) : null;
      const colR = hasR ? cleanAvg(j, ri, 1) : null;
      const span = max(1, iEnd - iStart + 1);
      for (let u = iStart; u <= iEnd; u++) {
        const f = (u - iStart + 1) / (span + 1);
        const dst = (j * w0 + u) * 4;
        const ripple = sin(u * .038 + j * .14) * 3.5 + cos(u * .017 - j * .09) * 2.5;
        let rr, gg, bb;
        if (colL && colR) {
          rr = colL[0] * (1 - f) + colR[0] * f;
          gg = colL[1] * (1 - f) + colR[1] * f;
          bb = colL[2] * (1 - f) + colR[2] * f;
        } else if (colL) {
          [rr, gg, bb] = colL;
        } else if (colR) {
          [rr, gg, bb] = colR;
        } else {
          rr = 56; gg = 128; bb = 120;
        }
        rgba[dst] = clamp(round(rr + ripple * .7), 16, 235);
        rgba[dst + 1] = clamp(round(gg + ripple), 32, 245);
        rgba[dst + 2] = clamp(round(bb + ripple * .9), 34, 240);
        rgba[dst + 3] = 255;
      }
    }
  }
  // 2 轮柔和水平+垂直平滑（仅作用于补绘区，原画天然清波一像素不动！）
  for (let pass = 0; pass < 2; pass++) {
    const wTmp = Buffer.from(rgba);
    for (let j = 4; j < h0 - 4; j++) {
      for (let i = 6; i < w0 - 6; i++) {
        if (clean[j * w0 + i] || !wTmp[(j * w0 + i) * 4 + 3]) continue;
        let rr = 0, gg = 0, bb = 0, cnt = 0;
        for (let dy = -4; dy <= 4; dy += 2) for (let dx = -6; dx <= 6; dx += 3) {
          const k = ((j + dy) * w0 + (i + dx)) * 4;
          if (wTmp[k + 3]) { rr += wTmp[k]; gg += wTmp[k + 1]; bb += wTmp[k + 2]; cnt++; }
        }
        if (cnt) {
          const d = (j * w0 + i) * 4;
          rgba[d] = round(rr / cnt); rgba[d + 1] = round(gg / cnt); rgba[d + 2] = round(bb / cnt);
        }
      }
    }
  }
  return { x0, y0, w0, h0, rgba };
}

function buildHemTop() {
  // 从洁净中段 (x=688..896, y=398..424) 平铺整条上沿金红锦边，彻底去除亭檐与树干压痕！
  const x0 = 248, y0 = 398, w0 = 1176, h0 = 26;
  const rgba = Buffer.alloc(w0 * h0 * 4);
  const srcX0 = 688, tileW = 208;
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      const sx = srcX0 + (i % tileW);
      const src = (y * W + sx) * 4, dst = (j * w0 + i) * 4;
      rgba[dst] = tex[src]; rgba[dst + 1] = tex[src + 1]; rgba[dst + 2] = tex[src + 2]; rgba[dst + 3] = 255;
    }
  }
  return { x0, y0, w0, h0, rgba };
}

function buildPolygonLayer(spec) {
  const { x0, y0, w: w0, h: h0, mask } = polyMask(spec.poly);
  const rgba = Buffer.alloc(w0 * h0 * 4);
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      if (!mask[j * w0 + i]) continue;
      const x = x0 + i;
      const src = (y * W + x) * 4;
      const r = tex[src], g = tex[src + 1], b = tex[src + 2];
      if (spec.keep && !spec.keep(x, y, r, g, b)) continue;
      const dst = (j * w0 + i) * 4;
      rgba[dst] = r; rgba[dst + 1] = g; rgba[dst + 2] = b; rgba[dst + 3] = 255;
    }
  }
  return { x0, y0, w0, h0, rgba };
}

// ==================== 6. 编译全部景片并生成核验预览图 ====================
const compiled = {};
const previewW = 836, previewH = 470;
const previewRGBA = Buffer.alloc(previewW * previewH * 4);
for (let i = 0; i < previewW * previewH; i++) {
  previewRGBA[i * 4] = 7; previewRGBA[i * 4 + 1] = 22; previewRGBA[i * 4 + 2] = 30; previewRGBA[i * 4 + 3] = 255;
}

let totalPngBytes = 0;
for (const spec of SPECS) {
  const rawLayer = spec.special === 'skyBg' ? buildSkyBg()
    : spec.special === 'water' ? buildWaterLayer()
    : spec.special === 'hemTop' ? buildHemTop()
    : buildPolygonLayer(spec);
  const px = pixelizeSprite(spec, rawLayer.rgba, rawLayer.x0, rawLayer.y0, rawLayer.w0, rawLayer.h0);
  const pngBuf = writePNG(px.w, px.h, px.rgba);
  totalPngBytes += pngBuf.length;
  compiled[spec.id] = {
    title: spec.title,
    kind: spec.kind,
    x: px.x,
    y: px.y,
    w: px.w,
    h: px.h,
    foot: spec.foot || [],
    ...(spec.axis ? { axis: spec.axis } : {}),
    ...(spec.fold ? { fold: spec.fold } : {}),
    ...(spec.terrain ? { terrain: true } : {}),
    png: pngBuf.toString('base64')
  };
  // 合成到 836×470 核验预览图
  const ox = floor(px.x / 2), oy = floor(px.y / 2);
  for (let j = 0; j < px.h; j++) {
    const dy = oy + j;
    if (dy < 0 || dy >= previewH) continue;
    for (let i = 0; i < px.w; i++) {
      const dx = ox + i;
      if (dx < 0 || dx >= previewW) continue;
      const si = (j * px.w + i) * 4;
      const sa = px.rgba[si + 3] / 255;
      if (sa <= 0) continue;
      const di = (dy * previewW + dx) * 4;
      previewRGBA[di] = round(px.rgba[si] * sa + previewRGBA[di] * (1 - sa));
      previewRGBA[di + 1] = round(px.rgba[si + 1] * sa + previewRGBA[di + 1] * (1 - sa));
      previewRGBA[di + 2] = round(px.rgba[si + 2] * sa + previewRGBA[di + 2] * (1 - sa));
      previewRGBA[di + 3] = 255;
    }
  }
  console.log(`  [${spec.id.padEnd(12)}] ${px.w}x${px.h} @(${px.x},${px.y})  PNG=${(pngBuf.length / 1024).toFixed(1)} KB`);
}

const outJs = '// 由 stream_compile.cjs 生成：卷三《浣花春晓》836×470 真像素分层景片。\nconst STREAM_PIECES = ' + JSON.stringify(compiled) + ';\n';
fs.writeFileSync(path.join(__dirname, 'stream_pieces.js'), outJs, 'utf8');
console.log(`Compiled ${SPECS.length} pixel layers -> stream_pieces.js (${(Buffer.byteLength(outJs) / 1024).toFixed(1)} KB, raw PNGs ${(totalPngBytes / 1024).toFixed(1)} KB)`);

if (process.env.STREAM_PREVIEW) {
  // 按真实前后层级合成核验图（hemTop 位于水后/立景后方，hemBot 与卷杆位于前景）
  const order = ['skyBg', 'cloudL', 'cloudR', 'farBambooC', 'hemTop', 'water', 'bankBackL', 'waterfall',
    'bambooBackL', 'bambooBackR', 'pavilion', 'stoneDiv', 'bridgeLampL', 'bankMidL', 'bankTreeR',
    'bridge', 'basket', 'tree', 'bankFrontR', 'frontL', 'frontC', 'frontR',
    'hemBot', 'rodL', 'finialL', 'capL', 'rodR', 'finialR', 'capR'];
  const fullRGBA = Buffer.alloc(previewW * previewH * 4);
  for (let i = 0; i < previewW * previewH; i++) { fullRGBA[i*4]=7; fullRGBA[i*4+1]=22; fullRGBA[i*4+2]=30; fullRGBA[i*4+3]=255; }
  for (const id of order) {
    const p = compiled[id];
    const dec = readPNG(Buffer.from(p.png, 'base64'));
    const ox = floor(p.x / 2), oy = floor(p.y / 2);
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
      const dx = ox + i, dy = oy + j;
      if (dx < 0 || dx >= previewW || dy < 0 || dy >= previewH) continue;
      const si = (j * p.w + i) * 4, sa = dec.data[si + 3] / 255;
      if (sa <= 0) continue;
      const di = (dy * previewW + dx) * 4;
      fullRGBA[di] = round(dec.data[si]*sa + fullRGBA[di]*(1-sa));
      fullRGBA[di+1] = round(dec.data[si+1]*sa + fullRGBA[di+1]*(1-sa));
      fullRGBA[di+2] = round(dec.data[si+2]*sa + fullRGBA[di+2]*(1-sa));
    }
  }
  fs.writeFileSync(process.env.STREAM_PREVIEW, writePNG(previewW, previewH, fullRGBA));
  console.log('Wrote preview:', process.env.STREAM_PREVIEW);
  const bgRGBA = Buffer.alloc(previewW * previewH * 4);
  for (let i = 0; i < previewW * previewH; i++) { bgRGBA[i*4]=7; bgRGBA[i*4+1]=22; bgRGBA[i*4+2]=30; bgRGBA[i*4+3]=255; }
  for (const id of ['skyBg', 'cloudL', 'cloudR', 'hemTop', 'water', 'hemBot', 'rodL', 'finialL', 'capL', 'rodR', 'finialR', 'capR']) {
    const p = compiled[id];
    const dec = readPNG(Buffer.from(p.png, 'base64'));
    const ox = floor(p.x / 2), oy = floor(p.y / 2);
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
      const dx = ox + i, dy = oy + j;
      if (dx < 0 || dx >= previewW || dy < 0 || dy >= previewH) continue;
      const si = (j * p.w + i) * 4, sa = dec.data[si + 3] / 255;
      if (sa <= 0) continue;
      const di = (dy * previewW + dx) * 4;
      bgRGBA[di] = round(dec.data[si]*sa + bgRGBA[di]*(1-sa));
      bgRGBA[di+1] = round(dec.data[si+1]*sa + bgRGBA[di+1]*(1-sa));
      bgRGBA[di+2] = round(dec.data[si+2]*sa + bgRGBA[di+2]*(1-sa));
    }
  }
  fs.writeFileSync(process.env.STREAM_PREVIEW.replace('.png', '_bg.png'), writePNG(previewW, previewH, bgRGBA));
}
