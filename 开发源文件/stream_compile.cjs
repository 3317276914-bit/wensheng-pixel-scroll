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
  if (kind === 'figure') {
    if (r > 180 && g > 135 && b > 105 && r >= g && g >= b - 10) return 'wood';
    if (r > g * 1.32 && r > b * 1.45 && r > 95) return 'cloth';
    if (r > 175 && g > 140 && b < 130) return 'gold';
    if (g > r + 4 || b > r + 4) return 'jade';
    return 'stone';
  }
  if (kind === 'crane') {
    if (r > g * 1.38 && r > b * 1.42 && r > 95) return 'cloth';
    if (r > 170 && g > 130 && b < 138 && (r - b) > 26) return 'gold';
    if (b >= r + 4 && g >= r - 2) return 'tile';
    if (luma(r, g, b) > 165) return 'stone';
    return 'tile';
  }
  if (kind === 'silk') {
    if (g > r + 2 && b > r - 4) return 'jade';
    if (r > 165 && g > 120 && (g - b) > 18) return 'gold';
    if (r > g * 1.24 && r > 75) return 'cloth';
    return 'wood';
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
      // 保留原画精准色相微差 + 宋画真像素色阶（人物保留更多细腻肤色与轮廓，对齐卷四人物质感！）
      const keepOrig = spec.kind === 'figure' ? .56 : spec.kind === 'sky' ? .38 : spec.kind === 'water' ? .42 : spec.kind === 'border' ? .34 : .26;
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

// 卷面洁净内缘（严格切在左右米金内绫边内侧，绝不把青碧卷杆或米白绫边烤进岸坡精灵！）
// 原画实测内缘：y=420 时左=284、右=1388；y=845 时左=152、右=1518，斜率严格对称 0.3106
const scrollCleanL = y => 286 - (y - 420) * 0.3106;
const scrollCleanR = y => 1386 + (y - 420) * 0.3106;
// 略向外延展 12px（仅用内侧洁净草石像素向外延展，供藏于卷框绫边下防黑缝）
const scrollInnerL = y => scrollCleanL(y) - 12;
const scrollInnerR = y => scrollCleanR(y) + 12;
const inScroll = (x, y) => y >= 408 && y <= 858 && x >= scrollInnerL(y) && x <= scrollInnerR(y);
const inCleanScroll = (x, y) => y >= 416 && y <= 845 && x >= scrollCleanL(y) && x <= scrollCleanR(y);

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
// 暖橙粉朝霞天空（用于从树冠外缘泛洪剔除粘连在左冠的粉橙天空三角，不误伤右冠内部花瓣！）
function isWarmSunriseSky(x, y) {
  if (isSkyPixel(x, y)) return true;
  if (y >= 340) return false;
  const i = (y * W + x) * 4;
  const r = tex[i], g = tex[i + 1], b = tex[i + 2];
  return r > 175 && g > 118 && b > 80 && (g - b) > 15;
}

// 共享前景独立建筑/物件多边形（供后方岸坡补地与后景修竹严裁防重影）
const PAVILION_POLY = [332,374, 412,304, 434,296, 544,284, 578,334, 658,364, 654,405, 640,468, 612,516, 594,560, 576,580, 505,588, 456,574, 344,548, 348,434];
const BRIDGE_POLY = [586,568, 616,560, 706,528, 774,524, 838,536, 945,578, 1068,646, 1072,728, 956,790, 916,766, 868,722, 854,756, 818,756, 814,690, 742,652, 718,708, 688,708, 684,650, 650,672, 608,668, 588,630];
const BASKET_POLY = [1150,554, 1216,506, 1318,506, 1345,545, 1408,576, 1405,638, 1326,658, 1272,658, 1152,622];
const LAMP_L_POLY = [666,494, 702,494, 702,566, 666,566];
const TREE_TRUNK_POLY = [1154,430, 1345,430, 1372,508, 1148,508];

// ==================== 4. 景片精确定义（按由远至近层序，直接对照 stream_grid.png 标定） ====================
const SPECS = [
  // --- A. 卷外远天与祥云 ---
  { id: 'skyBg', title: '春晓 · 远山朝霞', kind: 'sky', special: 'skyBg', foot: [] },
  { id: 'cloudL', title: '卷外 · 左侧金云', kind: 'cloud', softAlpha: true, foot: [],
    poly: [0,392, 174,392, 170,458, 148,605, 0,605],
    keep: (x, y, r, g, b) => r + g > b * 1.48 && (r > 52 || g > 56) && x < scrollCleanL(y) - 102 && !(y < 438 && x > 170) },
  { id: 'cloudR', title: '卷外 · 右侧金云', kind: 'cloud', softAlpha: true, foot: [],
    poly: [1498,392, 1672,392, 1672,625, 1522,625, 1498,458],
    keep: (x, y, r, g, b) => r + g > b * 1.48 && (r > 52 || g > 56) && x > scrollCleanR(y) + 102 && !(y < 438 && x < 1502) },

  // --- B. 中远景竹林与瀑布山崖 ---
  { id: 'farBambooC', title: '远谷 · 晨雾竹影', kind: 'bamboo', softAlpha: true, foot: [908, 404],
    axis: [818, 404, 1004, 404], fold: [0.02, 0.38, -0.04],
    poly: [816,258, 1008,242, 1006,406, 816,406],
    keep: (x, y, r, g, b) => g > r - 4 && g > b - 4 && !isSkyPixel(x, y) && (r + g + b) < 520 },

  // --- C. 连续溪水基底（单独用智能补水生成，无缝穿过桥底/分水石/浣锦台） ---
  { id: 'water', title: '浣花溪 · 翡翠清流', kind: 'water', special: 'water', foot: [836, 660] },

  // --- D. 左岸地形（后草坪与桥头石径：洁净补地去除亭/桥/桥灯/卷杆重影，视差零穿帮！） ---
  { id: 'bankBackL', title: '左岸 · 竹亭苔坪', kind: 'bank', terrain: true, special: 'bankBackL', foot: [460, 560],
    axis: [165, 585, 765, 520], fold: [0.05, 0.34, -0.04],
    poly: [140,408, 650,408, 725,478, 764,538, 738,572, 622,608, 594,642, 464,630, 456,554, 130,540] },

  // --- E. 右上三级青崖瀑布（斜轨无缝贴合树坡，并自然补齐被上沿红花枝遮挡的山崖与水帘！） ---
  { id: 'waterfall', title: '溪源 · 三级飞瀑', kind: 'waterfall', special: 'waterfall', foot: [1045, 500],
    axis: [872, 492, 1218, 506], rail: [872, 492, 1218, 506], fold: [0.08, 0.44, 0.05],
    poly: [856,435, 922,358, 978,288, 1148,282, 1222,292, 1255,342, 1226,482, 1178,546, 1048,554, 920,518, 862,482] },

  // --- F. 左岸后景翠竹（严扣亭檐/悬灯/卷杆，防重影与黑边） ---
  { id: 'bambooBackL', title: '左岸 · 亭畔修竹', kind: 'bamboo', special: 'bambooBackL', foot: [332, 534],
    axis: [228, 534, 430, 534], rail: [228, 534, 430, 534], fold: [0.14, 0.54, -0.08],
    poly: [178,128, 496,136, 486,330, 385,375, 378,552, 232,556, 228,412] },
  { id: 'bambooBackR', title: '亭右 · 晓光嫩竹', kind: 'bamboo', special: 'bambooBackR', foot: [642, 476],
    axis: [565, 476, 728, 476], rail: [565, 476, 728, 476], fold: [0.16, 0.55, 0.07],
    poly: [555,208, 738,225, 734,458, 652,482, 560,468] },

  // --- G. 浣花竹亭（独立主建筑，斜轨紧贴左岸苔坪，剔除右阶外暗绿灌木碎角） ---
  { id: 'pavilion', title: '左岸 · 浣花竹亭', kind: 'pavilion', foot: [498, 556],
    axis: [350, 548, 618, 566], rail: [350, 548, 618, 566], fold: [0.22, 0.62, -0.09],
    poly: PAVILION_POLY,
    keep: (x, y, r, g, b) => !(y < 340 && isSkyPixel(x, y)) && !(x > 618 && y > 475 && g > r + 14 && r < 110) && !(x > 588 && y > 520 && g >= r - 4 && r < 86) },

  // --- H. 溪心分水青石（#foam 锚点，抠净底部绿水裙边，让活水贴石流淌！） ---
  { id: 'stoneDiv', title: '溪心 · 分水青石', kind: 'rock', foot: [834, 506],
    axis: [780, 506, 888, 506], rail: [780, 506, 888, 506], fold: [0.24, 0.56, 0.06],
    poly: [778,498, 788,468, 822,452, 864,462, 884,488, 884,510, 840,514, 786,510],
    keep: (x, y, r, g, b) => {
      if (y < 464 && b > 105 && r > 110 && g > 130) return false;
      // 剔除底部一圈绿水裙边，保留青灰岩石本身
      if (y > 498 && (g - r) > 15 && b > r + 4) return false;
      return true;
    } },

  // --- I. 桥头左岸小木灯（干净剔除右下角草/桥柱杂边） ---
  { id: 'bridgeLampL', title: '桥头 · 临溪木灯', kind: 'pavilion', foot: [684, 562],
    axis: [668, 562, 700, 562], rail: [668, 562, 700, 562], fold: [0.30, 0.62, -0.06],
    poly: [664,494, 704,494, 704,548, 694,568, 672,568, 664,548],
    keep: (x, y, r, g, b) => (r > g + 6) || (r < 92 && g < 85 && b < 78) || (r > 175 && g > 140) },

  // --- J. 左岸前景石岸、竹脚草丛与岸灯（严剔左卷杆与米白绫边，向外柔延草石防缝！） ---
  { id: 'bankMidL', title: '左岸 · 岸灯苔石', kind: 'bank', terrain: true, special: 'cleanTerrainL', foot: [410, 682],
    axis: [155, 686, 616, 670], fold: [0.11, 0.40, -0.05],
    poly: [130,536, 458,546, 472,626, 612,638, 618,686, 480,702, 365,716, 125,720] },

  // --- K. 右岸花树脚石坡（洁净补齐树干后苔坡并去卷杆，留空水面桥台下水区） ---
  { id: 'bankTreeR', title: '右岸 · 树根石坡', kind: 'bank', terrain: true, special: 'bankTreeR', foot: [1265, 535],
    axis: [1085, 545, 1495, 545], fold: [0.13, 0.42, 0.05],
    poly: [1072,530, 1140,468, 1215,436, 1460,410, 1520,540, 1535,648, 1390,655, 1210,595, 1085,555] },

  // --- L. 宋式朱栏曲木拱桥（#bridge 英雄景片，真实斜轨 rail 锁死左右双岸！） ---
  { id: 'bridge', title: '溪上 · 朱栏拱桥', kind: 'bridge', foot: [825, 684],
    axis: [610, 632, 1038, 756], rail: [610, 632, 1038, 756], fold: [0.38, 0.74, 0.08],
    poly: BRIDGE_POLY,
    keep: (x, y, r, g, b) => {
      // 抠净桥洞下方与栏杆最外缘的纯绿水/杂草像素，保住朱栏与木桥墩
      if (y > 636 && x > 642 && x < 688 && (g - r) > 12 && b > r - 2) return false;
      if (y > 652 && x > 716 && x < 816 && (g - r) > 8 && b > r - 4) return false;
      if (y > 698 && x > 852 && x < 926 && (g - r) > 8 && b > r - 4) return false;
      if (y > 756 && x > 955 && (g - r) > 12) return false;
      if (y < 572 && x < 672 && g > r + 16 && b > r + 8) return false;
      return true;
    } },

  // --- M. 右岸青石浣锦台与竹篮（#basket 英雄景片，抠净石柱间翡翠水块，让活水在石柱下流淌！） ---
  { id: 'basket', title: '右岸 · 浣锦石台与竹篮', kind: 'basket', foot: [1268, 632],
    axis: [1152, 622, 1396, 638], rail: [1152, 622, 1396, 638], fold: [0.44, 0.78, 0.09],
    poly: BASKET_POLY,
    keep: (x, y, r, g, b) => {
      if (y < 556 && x < 1215 && (g - r) > 12 && b > r + 2) return false;
      // 石台立柱之间与底部翡翠溪水全部抠透明（石柱中性灰 g-r<=15，溪水 g-r>=20）
      if (y > 594 && x < 1344 && (g - r) > 17 && b > r + 4) return false;
      if (y > 634 && x < 1280 && (g - r) > 14) return false;
      return true;
    } },

  // --- N. 右上苍干盘曲绛花老树（#bough 英雄景片，泛洪抠净左冠粉橙朝霞三角 + 剔除右侧上锦边碎块！） ---
  { id: 'tree', title: '右岸 · 绛花老树', kind: 'tree', special: 'tree', foot: [1265, 502],
    axis: [1156, 498, 1368, 506], rail: [1156, 498, 1368, 506], fold: [0.48, 0.90, 0.14],
    poly: [848,225, 920,145, 1025,65, 1155,14, 1275,18, 1390,95, 1480,192, 1512,265, 1468,325, 1388,332, 1318,358, 1318,430, 1368,494, 1280,506, 1156,494, 1168,448, 1215,382, 1236,304, 1142,298, 1048,298, 965,274, 882,256] },

  // --- O. 右下汀步小径与前缘花草坡（洁净补地去除右上桥栏残影与右卷杆，排在 bridge 之前！） ---
  { id: 'bankFrontR', title: '右前 · 汀步野花坡', kind: 'bank', terrain: true, special: 'bankFrontR', foot: [1220, 795],
    axis: [940, 845, 1580, 845], fold: [0.16, 0.46, 0.05],
    poly: [945,768, 1055,688, 1155,682, 1285,658, 1388,626, 1545,620, 1590,858, 922,858] },

  // --- P. 前景左角苔石芦草、中下桥头花石、右角蕨草（严剔左右卷杆，纯真前景苔石野花！） ---
  { id: 'frontL', title: '前景 · 左岸芦苇苔石', kind: 'rock', terrain: true, special: 'cleanTerrainL', foot: [285, 844],
    axis: [92, 844, 435, 844], fold: [0.44, 0.78, -0.07],
    poly: [88,858, 130,680, 224,686, 286,708, 304,768, 376,742, 424,782, 442,858],
    keep: (x, y, r, g, b) => !(y < 785 && b > 95 && g > 115 && r < 95 && g - r > 18) },
  { id: 'frontC', title: '前景 · 桥畔红花石', kind: 'rock', terrain: true, special: 'cleanTerrainC', foot: [882, 846],
    axis: [758, 846, 1012, 846], fold: [0.48, 0.80, 0.05],
    poly: [748,858, 795,808, 848,768, 928,768, 995,792, 1018,858],
    keep: (x, y, r, g, b) => !(y < 792 && b > 105 && g > 125 && r < 90) },
  { id: 'frontR', title: '前景 · 右岸蕨叶苔石', kind: 'rock', terrain: true, special: 'cleanTerrainR', foot: [1418, 846],
    axis: [1305, 846, 1585, 846], fold: [0.50, 0.82, 0.06],
    poly: [1302,858, 1345,768, 1396,708, 1560,708, 1590,858] },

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
    [822,226, 896,134, 1002,52, 1152,8, 1402,88, 1524,248, 1482,350, 1412,456, 822,456], // 贴合红花树冠及外缘红晕
    [165,342, 294,342, 294,456, 165,456],          // 左后金轴头（彻底清除云上方残影！）
    [1380,342, 1510,342, 1510,456, 1380,456]       // 右后金轴头
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const r = tex[idx], g = tex[idx + 1], b = tex[idx + 2];
      const warmEdge = y > 240 && r > g + 16 && r > b + 20;
      const inFinial = (y >= 342 && ((x >= 165 && x <= 294) || (x >= 1380 && x <= 1510))) || (y >= 390 && x >= 195 && x <= 1480);
      const blocked = inFinial || (occPolys.some(p => inPoly(p, x, y)) && (!isSkyPixel(x, y) || warmEdge));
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

// ==================== 5b. 通用洁净补地与精抠工具（杜绝重影、黑洞、粉天粘连与卷杆烤入！） ====================
function inpaintMasked(rgba, validMask, holeMask, w0, h0, fallbackRGB, grainAmt = 5, smoothPasses = 2) {
  // 对 holeMask 中每一个空洞像素，取水平+垂直最近洁净邻域均值平滑插值并叠加自然苔石微粒
  const horiz = Buffer.from(rgba);
  const hasH = new Uint8Array(w0 * h0);
  const cleanRunAvg = (row, start, dir, maxSpan = 10) => {
    let rr = 0, gg = 0, bb = 0, cnt = 0;
    for (let s = 0; s < maxSpan; s++) {
      const ii = start + dir * s;
      if (ii < 0 || ii >= w0) break;
      const idx = row * w0 + ii;
      if (!validMask[idx] || holeMask[idx]) continue;
      const k = idx * 4;
      rr += rgba[k]; gg += rgba[k + 1]; bb += rgba[k + 2]; cnt++;
    }
    return cnt ? [rr / cnt, gg / cnt, bb / cnt] : null;
  };
  for (let j = 0; j < h0; j++) {
    let i = 0;
    while (i < w0) {
      if (!holeMask[j * w0 + i]) { i++; continue; }
      const i0 = i;
      while (i < w0 && holeMask[j * w0 + i]) i++;
      const i1 = i - 1;
      let li = i0 - 1, ri = i1 + 1;
      while (li >= 0 && (!validMask[j * w0 + li] || holeMask[j * w0 + li])) li--;
      while (ri < w0 && (!validMask[j * w0 + ri] || holeMask[j * w0 + ri])) ri++;
      const colL = li >= 0 ? cleanRunAvg(j, li, -1) : null;
      const colR = ri < w0 ? cleanRunAvg(j, ri, 1) : null;
      const span = max(1, i1 - i0 + 1);
      for (let u = i0; u <= i1; u++) {
        const f = (u - i0 + 1) / (span + 1);
        const dst = (j * w0 + u) * 4;
        if (colL && colR) {
          for (let c = 0; c < 3; c++) horiz[dst + c] = round(colL[c] * (1 - f) + colR[c] * f);
          hasH[j * w0 + u] = 1;
        } else if (colL) {
          for (let c = 0; c < 3; c++) horiz[dst + c] = round(colL[c]);
          hasH[j * w0 + u] = 1;
        } else if (colR) {
          for (let c = 0; c < 3; c++) horiz[dst + c] = round(colR[c]);
          hasH[j * w0 + u] = 1;
        }
      }
    }
  }
  const vert = Buffer.from(rgba);
  const hasV = new Uint8Array(w0 * h0);
  const cleanColAvg = (col, start, dir, maxSpan = 10) => {
    let rr = 0, gg = 0, bb = 0, cnt = 0;
    for (let s = 0; s < maxSpan; s++) {
      const jj = start + dir * s;
      if (jj < 0 || jj >= h0) break;
      const idx = jj * w0 + col;
      if (!validMask[idx] || holeMask[idx]) continue;
      const k = idx * 4;
      rr += rgba[k]; gg += rgba[k + 1]; bb += rgba[k + 2]; cnt++;
    }
    return cnt ? [rr / cnt, gg / cnt, bb / cnt] : null;
  };
  for (let i = 0; i < w0; i++) {
    let j = 0;
    while (j < h0) {
      if (!holeMask[j * w0 + i]) { j++; continue; }
      const j0 = j;
      while (j < h0 && holeMask[j * w0 + i]) j++;
      const j1 = j - 1;
      let tj = j0 - 1, bj = j1 + 1;
      while (tj >= 0 && (!validMask[tj * w0 + i] || holeMask[tj * w0 + i])) tj--;
      while (bj < h0 && (!validMask[bj * w0 + i] || holeMask[bj * w0 + i])) bj++;
      const colT = tj >= 0 ? cleanColAvg(i, tj, -1) : null;
      const colB = bj < h0 ? cleanColAvg(i, bj, 1) : null;
      const span = max(1, j1 - j0 + 1);
      for (let v = j0; v <= j1; v++) {
        const f = (v - j0 + 1) / (span + 1);
        const dst = (v * w0 + i) * 4;
        if (colT && colB) {
          for (let c = 0; c < 3; c++) vert[dst + c] = round(colT[c] * (1 - f) + colB[c] * f);
          hasV[v * w0 + i] = 1;
        } else if (colT) {
          for (let c = 0; c < 3; c++) vert[dst + c] = round(colT[c]);
          hasV[v * w0 + i] = 1;
        } else if (colB) {
          for (let c = 0; c < 3; c++) vert[dst + c] = round(colB[c]);
          hasV[v * w0 + i] = 1;
        }
      }
    }
  }
  for (let j = 0; j < h0; j++) {
    for (let i = 0; i < w0; i++) {
      const idx = j * w0 + i;
      if (!holeMask[idx]) continue;
      const k = idx * 4;
      const texNoise = (sin(i * .27 + j * .19) * .6 + cos(i * .13 - j * .31) * .4) * grainAmt;
      let rr, gg, bb;
      if (hasH[idx] && hasV[idx]) {
        rr = (horiz[k] + vert[k]) * .5;
        gg = (horiz[k + 1] + vert[k + 1]) * .5;
        bb = (horiz[k + 2] + vert[k + 2]) * .5;
      } else if (hasH[idx]) {
        rr = horiz[k]; gg = horiz[k + 1]; bb = horiz[k + 2];
      } else if (hasV[idx]) {
        rr = vert[k]; gg = vert[k + 1]; bb = vert[k + 2];
      } else {
        [rr, gg, bb] = fallbackRGB;
      }
      rgba[k] = clamp(round(rr + texNoise * .8), 10, 245);
      rgba[k + 1] = clamp(round(gg + texNoise), 14, 248);
      rgba[k + 2] = clamp(round(bb + texNoise * .7), 12, 242);
      rgba[k + 3] = 255;
    }
  }
  for (let pass = 0; pass < smoothPasses; pass++) {
    const tmp = Buffer.from(rgba);
    for (let j = 3; j < h0 - 3; j++) {
      for (let i = 3; i < w0 - 3; i++) {
        if (!holeMask[j * w0 + i]) continue;
        let rr = 0, gg = 0, bb = 0, cnt = 0;
        for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) {
          const k = ((j + dy) * w0 + (i + dx)) * 4;
          if (tmp[k + 3]) { rr += tmp[k]; gg += tmp[k + 1]; bb += tmp[k + 2]; cnt++; }
        }
        if (cnt) {
          const d = (j * w0 + i) * 4;
          rgba[d] = round(rr / cnt); rgba[d + 1] = round(gg / cnt); rgba[d + 2] = round(bb / cnt);
        }
      }
    }
  }
}

// 通用洁净岸坡生成器：严剔左右卷杆与米白绫边 + 补齐被遮挡的亭/桥/桥灯/树根地表 + 向外柔延 10px 洁净草石防缝
function buildBackfilledTerrain(spec, isHoleFn, fallbackRGB, padSide = null, skipFn = null) {
  const { x0, y0, w: w0, h: h0, mask } = polyMask(spec.poly);
  const rgba = Buffer.alloc(w0 * h0 * 4);
  const valid = new Uint8Array(w0 * h0);
  const holes = new Uint8Array(w0 * h0);

  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      if (!mask[j * w0 + i]) continue;
      const x = x0 + i;
      if (!inScroll(x, y)) continue;
      if (skipFn && skipFn(x, y)) continue;
      const idx = j * w0 + i;
      // 严剔卷杆与米白内绫边区：只保留真正洁净的画心草石，卷杆内侧 12px 改由洁净草石向外复制延展！
      const outsideClean = !inCleanScroll(x, y);
      const src = (y * W + x) * 4;
      const r = tex[src], g = tex[src + 1], b = tex[src + 2];
      if (!outsideClean && spec.keep && !spec.keep(x, y, r, g, b)) continue;
      valid[idx] = 1;
      if (outsideClean) {
        // 仅在卷框边 12px 处先留待水平延展，绝不烤入米白绫边
        continue;
      }
      if (isHoleFn && isHoleFn(x, y, r, g, b)) {
        holes[idx] = 1;
      } else {
        const dst = idx * 4;
        rgba[dst] = r; rgba[dst + 1] = g; rgba[dst + 2] = b; rgba[dst + 3] = 255;
      }
    }
  }
  // 把空洞向外膨胀（吃掉物体边缘的抗锯齿与光晕残边）
  if (isHoleFn) {
    const rad = spec.id === 'bankBackL' ? 8 : 4;
    const dil = new Uint8Array(holes);
    for (let j = rad; j < h0 - rad; j++) {
      for (let i = rad; i < w0 - rad; i++) {
        if (!holes[j * w0 + i]) continue;
        for (let dy = -rad; dy <= rad; dy += 2) for (let dx = -rad; dx <= rad; dx += 2) {
          const n = (j + dy) * w0 + (i + dx);
          if (valid[n] && inCleanScroll(x0 + i + dx, y0 + j + dy)) dil[n] = 1;
        }
      }
    }
    for (let k = 0; k < holes.length; k++) holes[k] = dil[k];
    inpaintMasked(rgba, valid, holes, w0, h0, fallbackRGB, 6, 2);
  }
  // 底部 y=846..858（藏于底锦边 hemBot 下方）：从 y=844..845 洁净草石向下延展，彻底消除 2px 金边线！
  if (y0 + h0 > 845) {
    const cleanRow = min(h0 - 1, 844 - y0);
    if (cleanRow >= 0) {
      for (let i = 0; i < w0; i++) {
        let srcJ = cleanRow;
        while (srcJ >= 0 && !rgba[(srcJ * w0 + i) * 4 + 3]) srcJ--;
        if (srcJ < 0) continue;
        const sk = (srcJ * w0 + i) * 4;
        for (let j = cleanRow + 1; j < h0; j++) {
          if (!valid[j * w0 + i]) continue;
          const dk = (j * w0 + i) * 4;
          rgba[dk] = rgba[sk]; rgba[dk + 1] = rgba[sk + 1]; rgba[dk + 2] = rgba[sk + 2]; rgba[dk + 3] = 255;
        }
      }
    }
  }
  // 把紧邻米白内绫边 12px 宽的边缘用内侧洁净草石平滑向外延展（既彻底去卷杆又绝不漏黑缝！）
  if (padSide === 'L' || padSide === 'both') {
    for (let j = 0; j < h0; j++) {
      const y = y0 + j;
      const cx = Math.ceil(scrollCleanL(y)) - x0;
      let srcI = max(0, cx);
      while (srcI < w0 && !rgba[(j * w0 + srcI) * 4 + 3]) srcI++;
      if (srcI >= w0) continue;
      for (let i = max(0, cx - 12); i < min(w0, cx + 1); i++) {
        if (!valid[j * w0 + i]) continue;
        const refI = min(w0 - 1, srcI + ((cx - i) % 6));
        const sk = (j * w0 + (rgba[(j * w0 + refI) * 4 + 3] ? refI : srcI)) * 4;
        const dk = (j * w0 + i) * 4;
        rgba[dk] = rgba[sk]; rgba[dk + 1] = rgba[sk + 1]; rgba[dk + 2] = rgba[sk + 2]; rgba[dk + 3] = 255;
      }
    }
  }
  if (padSide === 'R' || padSide === 'both') {
    for (let j = 0; j < h0; j++) {
      const y = y0 + j;
      const cx = floor(scrollCleanR(y)) - x0;
      let srcI = min(w0 - 1, cx);
      while (srcI >= 0 && !rgba[(j * w0 + srcI) * 4 + 3]) srcI--;
      if (srcI < 0) continue;
      for (let i = max(0, cx); i < min(w0, cx + 13); i++) {
        if (!valid[j * w0 + i]) continue;
        const refI = max(0, srcI - ((i - cx) % 6));
        const sk = (j * w0 + (rgba[(j * w0 + refI) * 4 + 3] ? refI : srcI)) * 4;
        const dk = (j * w0 + i) * 4;
        rgba[dk] = rgba[sk]; rgba[dk + 1] = rgba[sk + 1]; rgba[dk + 2] = rgba[sk + 2]; rgba[dk + 3] = 255;
      }
    }
  }
  return { x0, y0, w0, h0, rgba };
}

function buildBankBackL(spec) {
  const res = buildBackfilledTerrain(spec, (x, y, r, g, b) => {
    // 剔除竹亭、桥头木灯、拱桥左端与左竹林重影，全部补成自然青苔草坪与石径！
    if (inPoly(PAVILION_POLY, x, y)) return true;
    if (inPoly(LAMP_L_POLY, x, y)) return true;
    if (inPoly(BRIDGE_POLY, x, y)) return true;
    if (x > 565 && y > 548 && r > g + 14 && r > 86) return true; // 桥头残红栏
    if (x < 370 && y < 540) return true; // 亭左竹干区补成林下幽暗苔地
    if (y < 432 && r > g + 12) return true; // 上沿金红锦边压痕
    return false;
  }, [58, 92, 58], 'L');
  const { x0, y0, w0, h0, rgba } = res;
  // 1) 桥头木灯正后方按行水平插值（上方保青草、下方保暖黄石径，彻底消除绿色竖块！）
  for (let y = 492; y <= 570; y++) {
    const j = y - y0;
    if (j < 0 || j >= h0) continue;
    const lx = max(0, 658 - x0), rx = min(w0 - 1, 710 - x0);
    if (!rgba[(j * w0 + lx) * 4 + 3] || !rgba[(j * w0 + rx) * 4 + 3]) continue;
    const lk = (j * w0 + lx) * 4, rk = (j * w0 + rx) * 4;
    for (let i = lx + 1; i < rx; i++) {
      const f = (i - lx) / (rx - lx);
      const dk = (j * w0 + i) * 4;
      if (!rgba[dk + 3]) continue;
      const n = sin(i * .3 + j * .25) * 4;
      rgba[dk] = clamp(round(rgba[lk] * (1 - f) + rgba[rk] * f + n), 14, 240);
      rgba[dk + 1] = clamp(round(rgba[lk + 1] * (1 - f) + rgba[rk + 1] * f + n), 18, 242);
      rgba[dk + 2] = clamp(round(rgba[lk + 2] * (1 - f) + rgba[rk + 2] * f + n * .7), 16, 236);
    }
  }
  // 2) 柔和压匀竹亭正后方补绘区，避免底部暖黄石径垂直渗入亭后幽绿苔坪
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    if (y > 558) continue;
    for (let i = 0; i < w0; i++) {
      const x = x0 + i;
      if (!inPoly(PAVILION_POLY, x, y) && !(x < 370 && y < 540)) continue;
      const k = (j * w0 + i) * 4;
      if (!rgba[k + 3]) continue;
      const moss = [52 + sin(x * .09 + y * .07) * 7, 88 + cos(x * .06 - y * .08) * 9, 58 + sin(x * .05) * 5];
      rgba[k] = clamp(round(rgba[k] * .32 + moss[0] * .68), 16, 220);
      rgba[k + 1] = clamp(round(rgba[k + 1] * .32 + moss[1] * .68), 24, 230);
      rgba[k + 2] = clamp(round(rgba[k + 2] * .32 + moss[2] * .68), 20, 220);
    }
  }
  return res;
}

function buildBankTreeR(spec) {
  // 留空竹篮前侧入水立柱区，只补齐树干后苔坡、石台右后方草花与右侧洁净卷缘！
  const basketWaterFront = [1148,556, 1218,522, 1326,548, 1344,648, 1148,632];
  return buildBackfilledTerrain(spec, (x, y, r, g, b) => {
    if (inPoly(TREE_TRUNK_POLY, x, y) && (r > g + 6 || (r > 72 && g < 78))) return true;
    if (inPoly(BASKET_POLY, x, y)) return true;
    if (y < 428 && r > g + 12) return true;
    return false;
  }, [58, 92, 60], 'R', (x, y) => inPoly(basketWaterFront, x, y));
}

function buildBankFrontR(spec) {
  return buildBackfilledTerrain(spec, (x, y, r, g, b) => {
    if (inPoly(BRIDGE_POLY, x, y)) return true;
    if (x < 1095 && y < 795 && r > g + 22 && r > 96) return true; // 剔除拱桥右落脚朱栏残影！
    return false;
  }, [88, 108, 68], 'R');
}

function buildWaterfallLayer(spec) {
  const { x0, y0, w: w0, h: h0, mask } = polyMask(spec.poly);
  const rgba = Buffer.alloc(w0 * h0 * 4);
  const valid = new Uint8Array(w0 * h0);
  const holes = new Uint8Array(w0 * h0);
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      if (!mask[j * w0 + i]) continue;
      const x = x0 + i;
      const src = (y * W + x) * 4;
      const r = tex[src], g = tex[src + 1], b = tex[src + 2];
      if (isSkyPixel(x, y)) continue;
      const idx = j * w0 + i;
      valid[idx] = 1;
      // 瀑布上沿 (y<352) 被老树垂枝压住的红花/暗红枝条不抠成缺口，而是自然补回青崖与水帘！
      if (y < 352 && r > g + 18 && r > 86) {
        holes[idx] = 1;
      } else {
        const dst = idx * 4;
        rgba[dst] = r; rgba[dst + 1] = g; rgba[dst + 2] = b; rgba[dst + 3] = 255;
      }
    }
  }
  inpaintMasked(rgba, valid, holes, w0, h0, [92, 128, 120], 4, 2);
  return { x0, y0, w0, h0, rgba };
}

function buildBambooLayer(spec, side) {
  const { x0, y0, w: w0, h: h0, mask } = polyMask(spec.poly);
  const rgba = Buffer.alloc(w0 * h0 * 4);
  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      if (!mask[j * w0 + i]) continue;
      const x = x0 + i;
      // 严格排除竹亭多边形（彻底消除竹林景片上粘连的屋檐青瓦与暖红悬灯！）
      if (inPoly(PAVILION_POLY, x, y)) continue;
      // 亭左修竹严格排除左卷杆、金轴头、米白绫边区与左外暗青远山块
      if (side === 'L' && y > 358 && x < scrollCleanL(max(420, y)) + 2) continue;
      const src = (y * W + x) * 4;
      const r = tex[src], g = tex[src + 1], b = tex[src + 2];
      if (isSkyPixel(x, y)) continue;
      if (side === 'L' && x < 268 && y > 255 && y < 385 && (g - r) < 10 && r < 74) continue;
      // 亭右嫩竹剔除底部平铺浅绿草坪块与右侧 3px 草边条
      if (side === 'R' && ((y > 438 && g > 105 && r > 72 && (g - b) > 12) || (y > 426 && x > 646 && g > 96 && r > 66 && (g - b) > 10))) continue;
      // 剔除竹亭屋檐阴影外溢的暗蓝瓦色、红木与灯晕暖色
      if (side === 'R' && x < 642 && y > 335 && y < 485) {
        if (r > g + 8) continue;
        if (b >= g - 2 && g < 115) continue;
        if (r > 185 && g > 145 && b < 140) continue;
      }
      if (side === 'L' && x > 330 && y > 345 && (r > g + 10 || (b > g + 2 && r < 95))) continue;
      if (!(g >= r - 14 || (r < 54 && g < 66 && b < 58))) continue;
      const dst = (j * w0 + i) * 4;
      rgba[dst] = r; rgba[dst + 1] = g; rgba[dst + 2] = b; rgba[dst + 3] = 255;
    }
  }
  return { x0, y0, w0, h0, rgba };
}

function buildTreeLayer(spec) {
  const { x0, y0, w: w0, h: h0, mask } = polyMask(spec.poly);
  const rgba = Buffer.alloc(w0 * h0 * 4);
  // 1) 从树冠外框四边向外连接域泛洪：同时剔除冷灰蓝天与左冠粘连的粉橙朝霞三角，绝不误伤右冠内部高亮花瓣！
  const skyFlood = new Uint8Array(w0 * h0);
  const qx = new Int32Array(w0 * h0), qy = new Int32Array(w0 * h0);
  let head = 0, tail = 0;
  const push = (i, j) => {
    const idx = j * w0 + i;
    if (skyFlood[idx]) return;
    const x = x0 + i, y = y0 + j;
    if (!mask[idx] || isWarmSunriseSky(x, y)) {
      skyFlood[idx] = 1;
      qx[tail] = i; qy[tail] = j; tail++;
    }
  };
  for (let i = 0; i < w0; i++) { push(i, 0); push(i, h0 - 1); }
  for (let j = 0; j < h0; j++) { push(0, j); push(w0 - 1, j); }
  while (head < tail) {
    const ci = qx[head], cj = qy[head]; head++;
    if (ci > 0) push(ci - 1, cj);
    if (ci + 1 < w0) push(ci + 1, cj);
    if (cj > 0) push(ci, cj - 1);
    if (cj + 1 < h0) push(ci, cj + 1);
  }

  for (let j = 0; j < h0; j++) {
    const y = y0 + j;
    for (let i = 0; i < w0; i++) {
      const idx = j * w0 + i;
      if (!mask[idx] || skyFlood[idx]) continue;
      const x = x0 + i;
      const src = (y * W + x) * 4;
      const r = tex[src], g = tex[src + 1], b = tex[src + 2];
      if (isSkyPixel(x, y)) continue;
      // 剔除左冠与中左枝杈内部被细枝完全包围的亮粉橙/米黄朝霞空隙
      if (x < 1180 && y > 130 && y < 275 && r > 192 && g > 132 && b > 86 && (g - b) > 12) continue;
      // 剔除右树干旁粘连的上沿金红锦边碎块 (y=394..430, x>1288)
      if (x > 1288 && y >= 392 && y <= 432) continue;
      // 剔除树枝镂空处露出的远山青影、瀑布白水与树干右侧暗绿灌木块
      if (y < 330 && b > r + 6 && g > r + 4 && r < 115) continue;
      if (x < 1228 && y > 282 && b > r + 12 && g > r + 14) continue;
      if (x > 1296 && y > 325 && y < 445 && g >= r - 6 && r < 105) continue;
      const dst = idx * 4;
      rgba[dst] = r; rgba[dst + 1] = g; rgba[dst + 2] = b; rgba[dst + 3] = 255;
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
    : spec.special === 'bankBackL' ? buildBankBackL(spec)
    : spec.special === 'bankTreeR' ? buildBankTreeR(spec)
    : spec.special === 'bankFrontR' ? buildBankFrontR(spec)
    : spec.special === 'cleanTerrainL' ? buildBackfilledTerrain(spec, null, [58, 92, 60], 'L')
    : spec.special === 'cleanTerrainC' ? buildBackfilledTerrain(spec, null, [58, 92, 60], null)
    : spec.special === 'cleanTerrainR' ? buildBackfilledTerrain(spec, null, [58, 92, 60], 'R')
    : spec.special === 'waterfall' ? buildWaterfallLayer(spec)
    : spec.special === 'bambooBackL' ? buildBambooLayer(spec, 'L')
    : spec.special === 'bambooBackR' ? buildBambooLayer(spec, 'R')
    : spec.special === 'tree' ? buildTreeLayer(spec)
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
    ...(spec.rail ? { rail: spec.rail } : {}),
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

// 通用纯品红去背 + 去紫边 + 宋画真像素量化精灵编译器（支持固定画布配准，用于人物、四帧振翼瑞鹤与天际浮锦）
function compileChromaSprite(srcPngObj, opts) {
  const {
    xStart = 0, xEnd = srcPngObj.width, yStart = 0, yEnd = srcPngObj.height,
    targetW, targetH, kind, title, footMasterX = 836, footMasterY = 200, keepOrig = .54,
    // 固定骨架配准模式：把同一角色的多帧精灵按喙尖 (beakX, beakY) 锁死在同一输出画布像素上，确保振翼绝不跳动！
    register = null
  } = opts;
  const { width: fw, height: fh, data: fd } = srcPngObj;
  // 精准判定纯品红及 JPEG 边缘品红溢色
  const isMagenta = (r, g, b) => r > 122 && b > 112 && g < min(r, b) * .82 && (r + b - 2 * g) > 95;

  let minX = xEnd, maxX = xStart, minY = yEnd, maxY = yStart;
  const alphaMask = new Uint8Array(fw * fh);
  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      const k = (y * fw + x) * 4;
      if (!isMagenta(fd[k], fd[k + 1], fd[k + 2])) {
        alphaMask[y * fw + x] = 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  // 2 轮边缘品红抗锯齿修边，彻底消灭紫边晕！
  let curMask = alphaMask;
  for (let pass = 0; pass < 2; pass++) {
    const nextMask = new Uint8Array(curMask);
    for (let y = max(yStart + 1, minY); y < min(yEnd - 1, maxY + 1); y++) {
      for (let x = max(xStart + 1, minX); x < min(xEnd - 1, maxX + 1); x++) {
        if (!curMask[y * fw + x]) continue;
        if (!curMask[y * fw + x - 1] || !curMask[y * fw + x + 1] ||
            !curMask[(y - 1) * fw + x] || !curMask[(y + 1) * fw + x]) {
          const k = (y * fw + x) * 4;
          const r = fd[k], g = fd[k + 1], b = fd[k + 2];
          if ((r + b - 2 * g) > (pass === 0 ? 36 : 56) && b > g + 16) nextMask[y * fw + x] = 0;
        }
      }
    }
    curMask = nextMask;
  }

  let pw, ph, srcOx, srcOy, scaleX, scaleY, beakMeta = null, pivotMeta = null;
  if (register) {
    // 用丹顶鹤头顶朱红顶冠 (r>155 && r-g>65 && r-b>65) 质心配准四帧骨架，并精确测出修边后的真实喙尖位置！
    let crX = 0, crY = 0, crN = 0, postMaxX = xStart, beakY = 0, beakN = 0;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (!curMask[y * fw + x]) continue;
        if (x > postMaxX) postMaxX = x;
        const k = (y * fw + x) * 4;
        if (fd[k] > 150 && (fd[k] - fd[k + 1]) > 65 && (fd[k] - fd[k + 2]) > 65) {
          crX += x; crY += y; crN++;
        }
      }
    }
    for (let y = minY; y <= maxY; y++) {
      for (let x = max(minX, postMaxX - 10); x <= postMaxX; x++) {
        if (curMask[y * fw + x]) { beakY += y; beakN++; }
      }
    }
    const anchorX = crN ? crX / crN : postMaxX - 36;
    const anchorY = crN ? crY / crN : (beakN ? beakY / beakN - 6 : (minY + maxY) * .5);
    pw = register.outW;
    ph = register.outH;
    scaleX = register.scale;
    scaleY = register.scale;
    srcOx = anchorX - register.crownOut[0] / scaleX;
    srcOy = anchorY - register.crownOut[1] / scaleY;
    const outBeakX = round((postMaxX - srcOx) * scaleX);
    const outBeakY = round(((beakN ? beakY / beakN : anchorY + 6) - srcOy) * scaleY);
    beakMeta = [outBeakX, outBeakY];
    pivotMeta = register.pivotOut;
  } else {
    const bw = max(1, maxX - minX + 1), bh = max(1, maxY - minY + 1);
    pw = targetW ? targetW : max(8, round(targetH * bw / bh));
    ph = targetH ? targetH : max(8, round(targetW * bh / bw));
    srcOx = minX;
    srcOy = minY;
    scaleX = pw / bw;
    scaleY = ph / bh;
  }

  const surf = new Float32Array(pw * ph * 4);
  for (let j = 0; j < ph; j++) {
    const sy0 = srcOy + j / scaleY, sy1 = srcOy + (j + 1) / scaleY;
    for (let i = 0; i < pw; i++) {
      const sx0 = srcOx + i / scaleX, sx1 = srcOx + (i + 1) / scaleX;
      let rr = 0, gg = 0, bb = 0, hit = 0, tot = 0, darkCnt = 0;
      for (let sy = floor(sy0); sy < Math.ceil(sy1); sy++) {
        if (sy < yStart || sy >= yEnd) continue;
        for (let sx = floor(sx0); sx < Math.ceil(sx1); sx++) {
          if (sx < xStart || sx >= xEnd) continue;
          tot++;
          if (!curMask[sy * fw + sx]) continue;
          const k = (sy * fw + sx) * 4;
          let r = fd[k], g = fd[k + 1], b = fd[k + 2];
          // 压净残留品红杂色（保留正常红锦与鹤顶朱红！）
          if (r > g + 22 && b > g + 22 && b > 88) { b = min(b, round((r + g) * .42)); }
          rr += r; gg += g; bb += b; hit++;
          if (luma(r, g, b) < 58) darkCnt++;
        }
      }
      if (!tot || hit / tot < .36) continue;
      const idx = (j * pw + i) * 4;
      const inkPull = darkCnt / hit > .34 ? .78 : 1;
      surf[idx] = (rr / hit) * inkPull;
      surf[idx + 1] = (gg / hit) * inkPull;
      surf[idx + 2] = (bb / hit) * inkPull;
      surf[idx + 3] = 1;
    }
  }

  const out = Buffer.alloc(pw * ph * 4);
  const sLuma = idx => luma(surf[idx], surf[idx + 1], surf[idx + 2]);
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      const m = (j * pw + i) * 4;
      if (!surf[m + 3]) continue;
      const r = surf[m], g = surf[m + 1], b = surf[m + 2];
      const lum = luma(r, g, b);
      let av = 0, n = 0;
      if (i > 0 && surf[m - 1] > 0) { av += sLuma(m - 4); n++; }
      if (i + 1 < pw && surf[m + 7] > 0) { av += sLuma(m + 4); n++; }
      if (j > 0 && surf[m - pw * 4 + 3] > 0) { av += sLuma(m - pw * 4); n++; }
      if (j + 1 < ph && surf[m + pw * 4 + 3] > 0) { av += sLuma(m + pw * 4); n++; }
      const edge = clamp(lum - (n ? av / n : lum), -36, 36);
      const targetLum = clamp(lum + edge * .34, 0, 255);
      const mat = classifyMaterial(kind, r, g, b);
      const [lo, hi, frac] = INKS[mat][clamp(round(targetLum * 3), 0, 767)];
      const bayer = (BAYER4[(j & 3) * 4 + (i & 3)] + .5) / 16;
      const col = frac > (.5 + (bayer - .5) * .32) ? hi : lo;
      const isSkin = kind === 'figure' && r > 180 && g > 135 && b > 105 && r >= g && g >= b - 10;
      const keep = isSkin ? .76 : keepOrig;
      out[m] = clamp(round(col[0] * (1 - keep) + r * keep), 0, 255);
      out[m + 1] = clamp(round(col[1] * (1 - keep) + g * keep), 0, 255);
      out[m + 2] = clamp(round(col[2] * (1 - keep) + b * keep), 0, 255);
      out[m + 3] = 255;
    }
  }

  const xMaster = round(footMasterX - pw);
  const yMaster = round(footMasterY - ph * 2);
  return {
    title,
    kind,
    x: xMaster,
    y: yMaster,
    w: pw,
    h: ph,
    foot: [footMasterX, footMasterY],
    ...(beakMeta ? { beak: beakMeta } : {}),
    ...(pivotMeta ? { pivot: pivotMeta } : {}),
    png: writePNG(pw, ph, out).toString('base64')
  };
}

const figPath = path.join(__dirname, '浣花春晓·人物原画.png');
if (fs.existsSync(figPath)) {
  const figPng = readPNG(fs.readFileSync(figPath));
  compiled.maiden = compileChromaSprite(figPng, { xStart: 0, xEnd: floor(figPng.width / 2), targetH: 36, kind: 'figure', title: '人物 · 石台浣锦女', footMasterX: 1324, footMasterY: 582, keepOrig: .52 });
  compiled.lady = compileChromaSprite(figPng, { xStart: floor(figPng.width / 2), xEnd: figPng.width, targetH: 40, kind: 'figure', title: '人物 · 亭前赏春仕女', footMasterX: 530, footMasterY: 524, keepOrig: .52 });
  console.log(`  [maiden      ] ${compiled.maiden.w}x${compiled.maiden.h} @(${compiled.maiden.x},${compiled.maiden.y})  PNG=${(Buffer.from(compiled.maiden.png, 'base64').length / 1024).toFixed(1)} KB`);
  console.log(`  [lady        ] ${compiled.lady.w}x${compiled.lady.h} @(${compiled.lady.x},${compiled.lady.y})  PNG=${(Buffer.from(compiled.lady.png, 'base64').length / 1024).toFixed(1)} KB`);
}

// ==================== 6c. 编译终章核心真像素奇观精灵（四帧振翼瑞鹤 crane0..crane3 & 三维天际流锦 skySilk） ====================
const craneSheetPath = path.join(__dirname, '浣花春晓·瑞鹤振翼原画.png');
if (fs.existsSync(craneSheetPath)) {
  const csPng = readPNG(fs.readFileSync(craneSheetPath));
  const hw = floor(csPng.width / 2), hh = floor(csPng.height / 2);
  // 统一骨架配准：148×140 共享画布，按丹顶朱冠锁死 [126, 70]、胸肩枢轴 [84, 78]，四帧振翼绝对零跳动！
  const reg = { outW: 148, outH: 140, scale: 142 / 456, crownOut: [126, 70], pivotOut: [84, 78] };
  const frames = [
    ['crane0', 0,  0,  hw, hh, '终章 · 瑞鹤振翼（高举蓄力）'],
    ['crane1', hw, 0,  csPng.width, hh, '终章 · 瑞鹤振翼（中翼下扑）'],
    ['crane2', 0,  hh, hw, csPng.height, '终章 · 瑞鹤振翼（低翼蓄升）'],
    ['crane3', hw, hh, csPng.width, csPng.height, '终章 · 瑞鹤振翼（展翼滑翔）']
  ];
  for (const [id, xs, ys, xe, ye, title] of frames) {
    compiled[id] = compileChromaSprite(csPng, {
      xStart: xs, yStart: ys, xEnd: xe, yEnd: ye,
      kind: 'crane', title, keepOrig: .50, register: reg
    });
    console.log(`  [${id.padEnd(12)}] ${compiled[id].w}x${compiled[id].h} beak=${JSON.stringify(compiled[id].beak)}  PNG=${(Buffer.from(compiled[id].png, 'base64').length / 1024).toFixed(1)} KB`);
  }
}
const silkPath = path.join(__dirname, '浣花春晓·天锦原画.png');
if (fs.existsSync(silkPath)) {
  const sPng = readPNG(fs.readFileSync(silkPath));
  compiled.skySilk = compileChromaSprite(sPng, { xStart: 0, xEnd: sPng.width, targetW: 420, kind: 'silk', title: '终章 · 落花流水天际浮锦', footMasterX: 836, footMasterY: 210, keepOrig: .46 });
  console.log(`  [skySilk     ] ${compiled.skySilk.w}x${compiled.skySilk.h}  PNG=${(Buffer.from(compiled.skySilk.png, 'base64').length / 1024).toFixed(1)} KB`);
}

const outJs = '// 由 stream_compile.cjs 生成：卷三《浣花春晓》836×470 真像素分层景片与人物精灵。\nconst STREAM_PIECES = ' + JSON.stringify(compiled) + ';\n';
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
