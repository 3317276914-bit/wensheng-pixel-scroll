'use strict';
/* ============================================================================
 * 卷四《灯火丰年》· 纯代码像素造型与建筑零件库（重构版）
 * 全部使用 1px 点、整数多边形扫描、椭圆与折线绘制；不嵌入位图、不使用平滑模糊渐变。
 * 点亮过渡一律用 4×4 Bayer 阈值在两组离散色阶之间做像素替换，光晕统一用 pixelGlow。
 * ==========================================================================*/

function lsLerp(a, b, t) { return a + (b - a) * t; }

function lsBayer(x, y) {
  return (BAYER4[((y & 3) << 2) + (x & 3)] + 0.5) / 16;
}

function lsRamp(pal, t) {
  const n = pal.length;
  return pal[max(0, min(n - 1, floor(clamp(t) * n)))];
}

const _lsLerpCache = new Map();
function lsPickLit(unlitPal, litPal, sU, sL, lit, x, y) {
  const t = clamp(lit);
  const uc = parseColor(lsRamp(unlitPal, sU)), lc = parseColor(lsRamp(litPal, sL));
  const skey = uc[0] + ',' + uc[1] + ',' + uc[2] + '|' + lc[0] + ',' + lc[1] + ',' + lc[2] + '|' + round(t * 32);
  let arr = _lsLerpCache.get(skey);
  if (!arr) {
    const r0 = uc[0] + (lc[0] - uc[0]) * t, g0 = uc[1] + (lc[1] - uc[1]) * t, b0 = uc[2] + (lc[2] - uc[2]) * t;
    arr = new Array(16);
    for (let bi = 0; bi < 16; bi++) {
      const thr = (bi + 0.5) / 16, st = 10;
      const q = v => { const base = floor(v / st) * st; return min(255, base + (v - base >= thr * st ? st : 0)); };
      arr[bi] = 'rgb(' + q(r0) + ',' + q(g0) + ',' + q(b0) + ')';
    }
    if (_lsLerpCache.size > 2048) _lsLerpCache.clear();
    _lsLerpCache.set(skey, arr);
  }
  return arr[((y & 3) << 2) + (x & 3)];
}

/* 整数扫描线多边形填充：pts 为 [x0,y0,x1,y1,...]，fill 为颜色字符串或 colorFn(x,y)->颜色|null */
function lsScan(c, pts, fill) {
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 1; i < pts.length; i += 2) {
    if (pts[i] < y0) y0 = pts[i];
    if (pts[i] > y1) y1 = pts[i];
  }
  const H = c.canvas.height, W = c.canvas.width;
  y0 = max(0, Math.ceil(y0));
  y1 = min(H, Math.ceil(y1));
  const n = pts.length / 2;
  const isFn = typeof fill === 'function';
  if (isFn) {
    for (let y = y0; y < y1; y++) {
      const xs = [];
      for (let i = 0, j = n - 1; i < n; j = i, i++) {
        const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
        if ((yi > y) !== (yj > y)) xs.push(round(xi + ((y - yi) * (xj - xi)) / (yj - yi)));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const xa = max(0, xs[i]), xb = min(W, xs[i + 1]);
        for (let x = xa; x < xb; x++) {
          const col = fill(x, y);
          if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
        }
      }
    }
  } else {
    c.fillStyle = fill;
    for (let y = y0; y < y1; y++) {
      const xs = [];
      for (let i = 0, j = n - 1; i < n; j = i, i++) {
        const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
        if ((yi > y) !== (yj > y)) xs.push(round(xi + ((y - yi) * (xj - xi)) / (yj - yi)));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const xa = max(0, xs[i]), xb = min(W, xs[i + 1]);
        if (xb > xa) c.fillRect(xa, y, xb - xa, 1);
      }
    }
  }
}

function lsQuadPt(q, u, v) {
  const iu = 1 - u, iv = 1 - v;
  return [
    iu * iv * q[0] + u * iv * q[2] + u * v * q[4] + iu * v * q[6],
    iu * iv * q[1] + u * iv * q[3] + u * v * q[5] + iu * v * q[7]
  ];
}
function lsSubQuad(q, u0, v0, u1, v1) {
  return [...lsQuadPt(q, u0, v0), ...lsQuadPt(q, u1, v0), ...lsQuadPt(q, u1, v1), ...lsQuadPt(q, u0, v1)];
}

/* ── 圆灯几何 ───────────────────────────────────────────── */
function lsRoundMetrics(s) {
  const rx = max(3, round(10 * s)), ry = max(4, round(11 * s)), capH = max(2, round(2.4 * s));
  return { rx, ry, capH, topYOff: -ry - capH - 1, botOff: ry + capH };
}

function lsSilkBall(c, x, y, rx, ry, lit, litPal, unlitPal, sway = 0, opts = {}) {
  x = round(x); y = round(y); rx = max(3, round(rx)); ry = max(4, round(ry));
  const rimCol = lit > 0.5 ? '#3a0e10' : '#210a12';
  // 灯身底影轮廓（1px 深边）
  for (let dy = -ry - 1; dy <= ry + 1; dy++) {
    const sp = rx * Math.sqrt(max(0, 1 - (dy / (ry + 0.6)) * (dy / (ry + 0.6))));
    if (sp > 0.5) rect(c, x - round(sp) - 1, y + dy, round(sp) * 2 + 3, 1, rimCol);
  }
  // 灯身丝绸分色：纵向灯骨 + 灯芯暖核
  for (let dy = -ry; dy <= ry; dy++) {
    const ny = dy / ry;
    const span = rx * Math.sqrt(max(0, 1 - ny * ny));
    const xa = round(x - span), xb = round(x + span);
    for (let xx = xa; xx <= xb; xx++) {
      const u = (xx - x) / max(1, span);
      const d = hypot(u * 1.05, (ny - 0.06) * 1.1);
      const sL = clamp(1.18 - d * 0.95);
      const sU = clamp(0.34 + (1 - abs(u)) * 0.28 - abs(ny) * 0.16);
      let col = lsPickLit(unlitPal, litPal, sU, sL, lit, xx, y + dy);
      // 竹篾灯骨弧线：贴近外缘的 4 条弧肋
      if (rx >= 5) {
        for (const rb of [-0.64, -0.3, 0.3, 0.64]) {
          if (abs(u - rb) * span < 0.55) {
            const ribDark = lsPickLit(['#2a0b12', '#5e161c'], ['#8c2216', '#d64822'], 0.6, 0.6, lit, xx, y + dy);
            col = ribDark;
            break;
          }
        }
      } else if (abs(u) < 0.16) {
        col = lsPickLit(['#3a0d16'], ['#b8321c'], 0.5, 0.5, lit, xx, y + dy);
      }
      dot(c, xx, y + dy, col);
    }
  }
  if (lit > 0.05) pixelGlow(c, x, y, rx + max(5, round(rx * 1.15)), ry + max(5, round(ry * 1.05)), litPal === LP.litJade || litPal === LP.litBlue ? '#7ab8ff62' : litPal === LP.litViolet ? '#b48aff5c' : '#ff9a3c66', 4, 1.55, lit * (opts.glowScale !== undefined ? opts.glowScale : 1));
  // 泥金上下灯口与挂环
  const cw = max(2, round(rx * 0.56)), ch = max(2, round(ry * 0.2));
  rect(c, x - cw - 1, y - ry - ch, cw * 2 + 2, ch + 1, '#2a1210');
  rect(c, x - cw, y - ry - ch, cw * 2, ch, lit > 0.4 ? '#d89c38' : '#9a6826');
  rect(c, x - cw + 1, y - ry - ch, cw * 2 - 2, 1, lit > 0.4 ? '#ffe08a' : '#d8a852');
  dot(c, x, y - ry - ch - 1, lit > 0.4 ? '#ffe8a0' : '#b88436');
  rect(c, x - cw - 1, y + ry, cw * 2 + 2, ch, '#3a1412');
  rect(c, x - cw, y + ry, cw * 2, ch - 1, lit > 0.4 ? '#c88c30' : '#8a5a22');
  rect(c, x - cw + 1, y + ry, cw * 2 - 2, 1, lit > 0.4 ? '#ffd870' : '#b8843c');
  // 红金流苏（三缕）
  const tasselLen = max(4, round(ry * 0.85));
  const ty0 = y + ry + ch - 1;
  const sw = round(sway);
  dot(c, x, ty0, '#f0b43c', max(2, round(rx * 0.25)));
  const beads = max(2, round(rx * 0.28));
  line(c, x - beads, ty0 + 1, x - beads * 2 + sw, ty0 + tasselLen, lit > 0.4 ? '#d83824' : '#8c1c1c', 1);
  line(c, x, ty0 + 1, x + sw, ty0 + tasselLen + 1, lit > 0.4 ? '#ff6a3a' : '#a82824', 1);
  line(c, x + beads, ty0 + 1, x + beads * 2 + sw, ty0 + tasselLen, lit > 0.4 ? '#d83824' : '#8c1c1c', 1);
}

function lsRoundLamp(c, x, y, s = 1, lit = 1, palKind = 0, sway = 0, opts = {}) {
  const m = lsRoundMetrics(s);
  const pals = [
    [LP.litRed, LP.unlitRed],
    [LP.litAmber, LP.unlitAmber],
    [LP.litJade, LP.unlitJade],
    [LP.litRose, LP.unlitRose],
    [LP.litViolet, LP.unlitViolet],
    [LP.litCream, LP.unlitCream]
  ][((palKind % 6) + 6) % 6];
  lsSilkBall(c, x, y, m.rx, m.ry, lit, pals[0], pals[1], sway, opts);
  return m;
}

/* ── 宫灯：锦上「方框宫灯」华盖八角身 + 「灯旁垂饰」白花/黄结/白铃 ── */
function lsPalaceMetrics(s) {
  const k = n => max(1, round(n * s));
  const bw = k(11), bh = k(12), cut = k(4);
  const eaveOff = -(bh + k(3)), roofH = k(8), finH = k(5);
  return {
    bw, bh, cut, eaveYOff: eaveOff, roofH, finH,
    topOff: eaveOff - roofH - finH,
    botCollarOff: bh + k(3),
    sideXOff: bw + k(4)
  };
}

function lsRedKnot(c, x, y, r, lit = 1, sway = 0) {
  x = round(x); y = round(y); r = max(3, round(r));
  const main = lit > 0.4 ? '#d83224' : '#8c1c1e', hi = lit > 0.4 ? '#ff6a44' : '#b43428';
  // 盘长结：菱形外框与回纹内格
  diamond(c, x, y, r + 1, '#3a0c12');
  diamond(c, x, y, r, main);
  diamond(c, x, y, max(1, r - 2), '#5e1216');
  diamond(c, x, y, max(1, r - 3), hi);
  rect(c, x - 1, y - 1, 3, 3, '#f0b43c');
  dot(c, x, y - 1, '#ffe89a');
  // 结下流苏
  const ty = y + r + 2;
  rect(c, x - 2, ty, 5, 2, '#e6b44a');
  for (const dx of [-2, -1, 0, 1, 2]) line(c, x + dx, ty + 2, x + dx + round(sway * (1 + abs(dx) * 0.2)), ty + 8 + (dx === 0 ? 2 : 0), dx === 0 ? hi : main, 1);
}

/* 锦上侧垂饰：五花瓣白绒花簇（上为白色花头） */
function lsFlowerCluster(c, x, y, r, lit = 1) {
  x = round(x); y = round(y); r = max(2, round(r));
  const pr = max(1, round(r * 0.55));
  const colOut = '#3a2024';
  const colShade = lit > 0.4 ? '#e8cba8' : '#cbb69e';
  const colMain = lit > 0.4 ? '#fff2d8' : '#eee2cc';
  const colHi = '#fffbee';
  for (let i = 0; i < 5; i++) {
    const a = -PI * 0.5 + i * (tau / 5);
    const px = round(x + cos(a) * r * 0.62), py = round(y + sin(a) * r * 0.62);
    oval(c, px, py, pr + 1, pr + 1, colOut);
  }
  for (let i = 0; i < 5; i++) {
    const a = -PI * 0.5 + i * (tau / 5);
    const px = round(x + cos(a) * r * 0.62), py = round(y + sin(a) * r * 0.62);
    oval(c, px, py, pr, pr, i >= 2 ? colShade : colMain);
    dot(c, px - 1, py - 1, colHi);
  }
  oval(c, x, y, max(1, round(r * 0.42)), max(1, round(r * 0.42)), '#d8982c');
  dot(c, x, y, '#ffe47c');
}

/* 锦上侧垂饰：白铃形垂穗（末端收成白色铃形，带金口与三尖铃摆） */
function lsBellTassel(c, x, y, s = 1, lit = 1) {
  x = round(x); y = round(y);
  const k = n => max(1, round(n * s));
  const h = max(5, k(7));
  const rw0 = max(1, k(2)), rw1 = max(2, k(4));
  // 金线束环
  rect(c, x - rw0 - 1, y - 1, rw0 * 2 + 3, 2, '#4a2c10');
  rect(c, x - rw0, y - 1, rw0 * 2 + 1, 1, '#e6b44a');
  // 铃身外墨与梯形白绸铃身（上窄下宽）
  poly(c, [x - rw0 - 1, y + 1, x + rw0 + 1, y + 1, x + rw1 + 1, y + h, x - rw1 - 1, y + h], '#3c2420');
  poly(c, [x - rw0, y + 1, x + rw0, y + 1, x + rw1, y + h - 1, x - rw1, y + h - 1], lit > 0.4 ? '#f6e8ce' : '#e8d8bc');
  // 右半侧阴影阶与左棱高光
  for (let yy = 0; yy < h - 1; yy++) {
    const f = (yy + 1) / h, hw = round(lsLerp(rw0, rw1, f));
    rect(c, x + 1, y + 1 + yy, max(0, hw - 1), 1, lit > 0.4 ? '#dcc2a0' : '#ccb498');
    dot(c, x - hw + 1, y + 1 + yy, '#fff8e8');
  }
  // 铃口三尖摆尾
  line(c, x - rw1, y + h - 1, x + rw1, y + h - 1, '#f8eed6', 1);
  for (const dx of [-rw1 + 1, 0, rw1 - 1]) {
    line(c, x + dx, y + h, x + dx, y + h + 2, '#e8d4b4', 1);
    dot(c, x + dx, y + h + 2, '#f4c44e');
  }
}

function lsPalaceLamp(c, x, y, s = 1, lit = 1, opt = {}) {
  x = round(x); y = round(y);
  const k = n => max(1, round(n * s));
  const pm = lsPalaceMetrics(s);
  const { bw, bh, cut } = pm;
  const eaveY = y + pm.eaveYOff;
  const ears = opt.ears !== undefined ? opt.ears : 0;
  const earLen = opt.earLen !== undefined ? opt.earLen : k(24);
  const sway = opt.sway || 0;
  const time = opt.time || 0;
  const sqFrame = opt.sqFrame !== false; // 默认带方框（呼应文物方框宫灯），round-only 可显式关掉
  const redPal = opt.pal !== 'amber';
  if (lit > 0.04) pixelGlow(c, x, y, k(28), k(26), lit > 0.5 ? '#ff9a4060' : '#ff8a3438', 5, 1.5, lit);

  const oct = (cx, cy, rw, rh, c1) => [
    cx - rw + c1, cy - rh, cx + rw - c1, cy - rh, cx + rw, cy - rh + c1,
    cx + rw, cy + rh - c1, cx + rw - c1, cy + rh, cx - rw + c1, cy + rh,
    cx - rw, cy + rh - c1, cx - rw, cy - rh + c1
  ];

  const fw = sqFrame ? bw + k(4) : bw;
  const fy0 = y - bh + k(1), fy1 = sqFrame ? y + bh + k(2) : y + bh + k(1), ft = max(2, k(2));
  // 朱红方框外框（在八角灯身之下绘制，四角露出朱框与铜鎏金包角）
  if (sqFrame) {
    rect(c, x - fw - 1, fy0 - 1, fw * 2 + 2, fy1 - fy0 + 2, '#24080c');
    const fTop = lsPickLit(['#c42c24'], ['#f0482e'], 0.6, 0.6, lit, x, fy0);
    const fLeft = lsPickLit(['#a6221e'], ['#d83a28'], 0.6, 0.6, lit, x, fy0);
    const fRight = lsPickLit(['#7e1618'], ['#b42620'], 0.6, 0.6, lit, x, fy0);
    const fBot = lsPickLit(['#6c1216'], ['#9e1e1c'], 0.6, 0.6, lit, x, fy1);
    rect(c, x - fw, fy0, fw * 2, ft, fTop);
    rect(c, x - fw, fy1 - ft + 1, fw * 2, ft, fBot);
    rect(c, x - fw, fy0, ft, fy1 - fy0, fLeft);
    rect(c, x + fw - ft, fy0, ft, fy1 - fy0, fRight);
    // 内沿描金细线
    const gLine = lsPickLit(['#c89434'], ['#ffd870'], 0.5, 0.5, lit, x, fy0);
    rect(c, x - fw + ft, fy0 + ft, fw * 2 - ft * 2, 1, gLine);
    rect(c, x - fw + ft, fy1 - ft, fw * 2 - ft * 2, 1, gLine);
    // 四角鎏金包角与泡钉
    for (const [cx0, cy0, sx, sy] of [[x - fw, fy0, 1, 1], [x + fw - 1, fy0, -1, 1], [x - fw, fy1, 1, -1], [x + fw - 1, fy1, -1, -1]]) {
      rect(c, cx0, cy0, sx * (ft + 1), 1, '#e8b84c');
      rect(c, cx0, cy0, 1, sy * (ft + 1), '#e8b84c');
      dot(c, cx0 + (sx < 0 ? -1 : 0), cy0 + (sy < 0 ? -1 : 0), '#ffe89a', 2);
    }
  }

  // 八角灯身外墨圈与灯身
  poly(c, oct(x, y, bw + 1, bh + 1, cut), '#2a0a10');
  const redU = redPal ? ['#681218', '#921a1e', '#b42222', '#cc3028', '#e24232', '#f25c44'] : LP.unlitAmber;
  const redL = redPal ? LP.litRed : LP.litAmber;
  lsScan(c, oct(x, y, bw, bh, cut), (xx, yy) => {
    const u = (xx - x) / max(1, bw);
    const ny = (yy - y) / max(1, bh);
    // 灯笼横向球面受光：中线最饱满，两侧压深显圆润
    const d = hypot(u * 0.95, ny * 0.8);
    const sL = clamp(1.18 - d * 0.78);
    const sU = clamp(0.72 - abs(u) * 0.42 - abs(ny) * 0.12);
    return lsPickLit(redU, redL, sU, sL, lit, xx, yy);
  });

  // 细竹篾竖肋（1px 暗红细线，间距放宽不切花字）
  for (let dx = -bw + k(5); dx <= bw - k(4); dx += k(5)) {
    const halfH = bh - (abs(dx) > bw - cut ? abs(dx) - (bw - cut) : 0);
    line(c, x + dx, y - halfH, x + dx, y + halfH, lsPickLit(['#6e1418'], ['#c83c22'], 0.5, 0.5, lit, x + dx, y), 1);
  }

  // 华盖与方框之间的窄木颈（深漆木色，不用亮金方块）
  const fwTopY = fy0;
  const neckTop = eaveY + k(2), neckBot = max(neckTop, fwTopY);
  if (neckBot >= neckTop) {
    rect(c, x - k(5), neckTop, k(10), neckBot - neckTop + 1, '#7a181a');
    rect(c, x - k(5), neckTop, k(2), neckBot - neckTop + 1, '#a82822');
    if (neckBot - neckTop >= 2) rect(c, x - k(5), neckBot - 1, k(10), 1, '#d8a444');
  }

  // 灯身金口上下箍
  rect(c, x - bw + cut - 1, y - bh - 1, (bw - cut) * 2 + 3, 2, '#3a1812');
  rect(c, x - bw + cut, y - bh - 1, (bw - cut) * 2 + 1, 1, lit > 0.4 ? '#ffe08a' : '#d8a448');
  rect(c, x - bw + cut - 1, y + bh - 1, (bw - cut) * 2 + 3, 2, '#3a1812');
  rect(c, x - bw + cut, y + bh - 1, (bw - cut) * 2 + 1, 1, lit > 0.4 ? '#e8b84c' : '#b88430');

  // 斗拱华盖顶（八角攒尖）
  const roofH = pm.roofH, finH = pm.finH;
  const roofPts = [x - bw - k(6), eaveY + k(1), x - bw - k(4), eaveY - k(2), x - k(9), eaveY - roofH + k(1), x + k(9), eaveY - roofH + k(1), x + bw + k(4), eaveY - k(2), x + bw + k(6), eaveY + k(1), x + bw + k(4), eaveY + k(3), x - bw - k(4), eaveY + k(3)];
  poly(c, roofPts, '#1e1018');
  poly(c, [x - bw - k(5), eaveY, x - k(8), eaveY - roofH + k(2), x + k(8), eaveY - roofH + k(2), x + bw + k(5), eaveY, x + bw + k(3), eaveY + k(2), x - bw - k(3), eaveY + k(2)], '#3b1e24');
  poly(c, [x - k(8), eaveY - roofH + k(2), x - k(2), eaveY - roofH + k(1), x - k(2), eaveY, x - bw + k(1), eaveY], '#6e3a2e');
  // 攒尖华盖放射瓦棱（四条垂脊从宝顶座向檐角放射）与筒瓦当滴
  for (const sx of [-1, -0.36, 0.36, 1]) {
    const tx = x + sx * k(8), ty = eaveY - roofH + k(2);
    const bx = round(x + sx * (bw + k(5))), by = eaveY;
    line(c, tx, ty, bx, by, '#24121a', 2);
    line(c, tx + (sx < 0 ? 0 : 1), ty, bx + (sx < 0 ? 0 : 1), by - 1, sx === -1 ? '#7e4434' : '#5e2c28', 1);
  }
  path(c, [x - bw - k(5), eaveY, x - bw - k(2), eaveY + k(2), x + bw + k(2), eaveY + k(2), x + bw + k(5), eaveY], '#e6b44c', 1);
  for (let wx = x - bw; wx <= x + bw; wx += max(3, k(3))) {
    dot(c, wx, eaveY + k(1), '#8c5c2c');
  }
  // 檐角小金铃
  for (const sd of [-1, 1]) {
    dot(c, x + sd * (bw + k(5)), eaveY + k(3), '#d8a444');
    dot(c, x + sd * (bw + k(5)), eaveY + k(5), '#9c6c24');
  }
  // 宝顶（金葫芦顶 + 红珠）
  rect(c, x - k(2), eaveY - roofH - k(3), k(4), k(4), '#b8842e');
  dot(c, x, eaveY - roofH - k(5), '#e8bc54', k(3));
  dot(c, x - 1, eaveY - roofH - k(6), '#ffe89a', 2);
  rect(c, x - k(1), y + pm.topOff - 1, 2, 3, '#d83224');
  dot(c, x, y + pm.topOff, '#ffe08a');

  // 灯底座（短座收底，落在方框底梁之下）
  const botY = fy1 + 1;
  poly(c, [x - k(6), botY, x + k(6), botY, x + k(4), botY + k(3), x - k(4), botY + k(3)], '#4a1c16');
  rect(c, x - k(4), botY, k(8), 1, '#d8a444');

  // 两侧锦上垂饰：白花 + 黄结 + 白铃（挂在方框外侧，底端收在底梁之上）
  if (!ears) {
    for (const sd of [-1, 1]) {
      const ex = x + sd * ((sqFrame ? fw : bw) + k(4));
      const py0 = eaveY + k(2), ey = y - k(3);
      line(c, ex, py0, ex, ey, '#8c1e1c', 1);
      dot(c, ex, py0, '#e6b44a', 2);
      lsFlowerCluster(c, ex, ey + k(1), k(2.4), lit);
      dot(c, ex, ey + k(5), lit > 0.4 ? '#ffe08a' : '#e6b43c', max(2, k(1.6)));
      lsBellTassel(c, ex, ey + k(6), s * 0.76, lit);
    }
  }

  // 锦上垂饰 · 谷穗：每侧两支分离错生的谷穗，穗根束金绳
  if (ears) {
    for (const sd of [-1, 1]) {
      const bx0 = x + sd * ((sqFrame ? fw : bw) - k(1));
      const by0 = y + bh - k(1);
      rect(c, bx0 - 2, by0 - 2, 5, 2, '#d8a444');
      dot(c, bx0, by0 - 1, '#ffe89a');
      lsGrainEar(c, bx0 - sd * 2, by0, earLen, -sd * 2 + round(sway), lit, time, sd * 1.3);
      lsGrainEar(c, bx0 + sd * 2, by0 + 1, round(earLen * 0.84), sd * 3 + round(sway), lit, time, sd * 2.7 + 1);
    }
  }

  // 灯下长流苏（红丝主穗 + 金丝束腰 + 中国结）
  const ty = botY + k(3);
  if (opt.knot) lsRedKnot(c, x, ty + k(2), k(2.4), lit, sway);
  const tyStart = ty + (opt.knot ? k(6) : 0);
  const tLen = k(13);
  const sw = round(sway * 1.5);
  line(c, x, tyStart - 1, x + sw, tyStart + tLen, '#4c0e12', 3);
  line(c, x, tyStart, x + sw, tyStart + tLen - 1, lit > 0.4 ? '#d83224' : '#a8201c', 2);
  line(c, x, tyStart, x + sw - 1, tyStart + tLen - 3, lit > 0.4 ? '#f45a34' : '#cc3426', 1);
  dot(c, x, tyStart + 1, '#e6b44a', 2);
  dot(c, x + sw, tyStart + tLen, '#f48a3c');
}


function lsGrainEar(c, x, y, len, curve = 0, lit = 0, time = 0, phase = 0) {
  x = round(x); y = round(y); len = max(6, round(len));
  const N = max(5, round(len / 2.4));
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const sw = sin(time * 1.7 + phase + f * 1.5) * (0.6 + f * 0.6);
    pts.push([round(x + curve * f * f + sw * f), round(y + len * f)]);
  }
  // 外包叶鞘与小秆
  rect(c, x - 1, y - 1, 3, 2, lsPickLit([LP.wheat[1]], [LP.wheat[3]], 0.5, 0.5, lit, x, y));
  for (let i = 1; i < N; i++) {
    const a = pts[i], b = pts[i + 1];
    line(c, a[0], a[1], b[0], b[1], lsPickLit(['#6e4618'], ['#dca53c'], 0.5, 0.5, lit, a[0], a[1]), 1);
  }
  // 两侧交互错生的小穗粒（每粒 2×2，暗底 + 左上亮面，粒间留深色缝）
  for (let i = 1; i <= N; i++) {
    const p = pts[i], side = i % 2 ? 1 : -1;
    const kx = p[0] + side * 2, ky = p[1] - (i < N * 0.5 ? 1 : 0);
    const baseC = lsPickLit(['#6e4214', '#8c581e'], ['#c48428', '#d89a34'], 0.4, 0.6, lit, kx, ky);
    const midC  = lsPickLit(['#b8842c', '#c89638'], ['#f0bc48', '#ffd066'], 0.45, 0.55, lit, kx, ky);
    const hiC   = lsPickLit(['#e2b854'], ['#ffe68c'], 0.5, 0.5, lit, kx, ky);
    const rx0 = side < 0 ? kx - 1 : kx;
    rect(c, rx0, ky, 2, 2, baseC);
    rect(c, rx0, ky, 2, 1, midC);
    dot(c, side < 0 ? kx : kx + 1, ky, hiC);
    // 细芒（上半段穗粒挑出细尖）
    if (i >= 2 && i <= N - 1 && i % 2 === 1) {
      line(c, kx, ky - 1, kx + side * 2, ky - 4, lsPickLit(['#b89038'], ['#ffe08a'], 0.5, 0.5, lit, kx, ky), 1);
    }
  }
  // 穗尖一粒微芒
  const tip = pts[N];
  dot(c, tip[0], tip[1] + 1, lsPickLit(['#d8aa48'], ['#ffe89c'], 0.5, 0.5, lit, tip[0], tip[1]));
}


/* 兼容锦面镶边与旧命名的小工具（全部为纯像素画法） */
function lanternLamp(c, x, y, s = 1, lit = 0, kind = 0, ears = 0, sway = 0, earLen = 16) {
  if (kind === 1) lsRoundLamp(c, x, y, s, lit, 0, sway);
  else lsPalaceLamp(c, x, y, s, lit, { ears, sway, earLen });
}
function lanternEar(c, x, y, len, sway = 0, glint = 0, s = 1) {
  lsGrainEar(c, x, y, len, sway, glint, glint * 3, 0);
}
function lanternBee(c, x, y, flap = 0, dir = 1, lit = 1) {
  x = round(x); y = round(y); dir = dir >= 0 ? 1 : -1;
  // 翅膀：一开一合两组像素，硬边不糊
  const wy = flap > 0.5 ? y - 4 : y - 2;
  rect(c, x - 2, wy, 3, 2, '#f4f0ff'); rect(c, x + 1, wy - (flap > 0.5 ? 1 : 0), 3, 2, '#d8d4f4');
  dot(c, x - 1, wy - 1, '#ffffff');
  // 蜂身：金黄带黑环，头与触角、尾刺
  rect(c, x - 3, y - 1, 7, 3, '#f4b42e');
  rect(c, x - 1, y - 1, 1, 3, '#2c1a12'); rect(c, x + 2, y - 1, 1, 3, '#2c1a12');
  dot(c, x - 2, y - 1, '#ffe08a');
  rect(c, x + (dir > 0 ? 4 : -5), y - 1, 2, 3, '#2a1812');
  dot(c, x + (dir > 0 ? 5 : -6), y - 2, '#2a1812'); dot(c, x + (dir > 0 ? 6 : -7), y - 3, '#2a1812');
  dot(c, x + (dir > 0 ? -4 : 4), y, '#2a1812');
  if (lit > 0.5) pixelGlow(c, x, y, 6, 5, '#ffc44c55', 3, 1.5, 0.8);
}

/* ── 走马灯（取锦上团窠圆灯：蓝灯身 + 红白竖流苏）──────────────── */
// 紧凑剪纸马骑剪影（高约 20px 含幞头与扬蹄，宽约 16px，专配走马灯窗格）
function lsMiniRider(c, cx, cy, col, dir = 1) {
  cx = round(cx); cy = round(cy);
  const X = dx => cx + dir * dx, Y = dy => cy + dy;
  // 马身（胸圆臀方）
  poly(c, [X(-5), Y(-4), X(4), Y(-4), X(6), Y(-2), X(5), Y(2), X(-5), Y(2), X(-6), Y(0)], col);
  // 昂首马颈与头耳
  poly(c, [X(3), Y(-2), X(6), Y(-8), X(8), Y(-9), X(11), Y(-5), X(10), Y(-3), X(7), Y(-3), X(5), Y(2)], col);
  dot(c, X(6), Y(-10), col);
  // 四蹄腾跃
  poly(c, [X(3), Y(1), X(8), Y(6), X(9), Y(7), X(7), Y(7), X(2), Y(2)], col);
  poly(c, [X(1), Y(2), X(0), Y(7), X(-2), Y(7), X(-1), Y(1)], col);
  poly(c, [X(-5), Y(1), X(-8), Y(6), X(-6), Y(6), X(-3), Y(2)], col);
  poly(c, [X(-3), Y(2), X(-3), Y(7), X(-5), Y(7), X(-5), Y(2)], col);
  // 扬尾
  poly(c, [X(-6), Y(-3), X(-9), Y(-4), X(-11), Y(1), X(-9), Y(0)], col);
  // 骑手（袍身、骑腿、圆首、展脚幞头）
  rect(c, X(-2) - (dir < 0 ? 3 : 0), Y(-8), 4, 5, col);
  poly(c, [X(-2), Y(-3), X(2), Y(-3), X(3), Y(2), X(1), Y(2)], col);
  oval(c, X(-0.5), Y(-10), 2, 2, col);
  rect(c, X(-3), Y(-12), 6, 1, col);
  dot(c, X(0), Y(-13), col);
}

function lsMetricsSpin(s) {
  const k = n => max(1, round(n * s));
  const bw = k(15), bh = k(15);
  return {
    bw, bh, cut: k(4),
    roofTopYOff: -k(30),
    footYOff: k(26)
  };
}


function lsHorseRider(c, cx, cy, col, dir = 1) {
  cx = round(cx); cy = round(cy);
  const X = dx => round(cx + dir * dx), Y = dy => round(cy + dy);
  // 马躯干（饱满圆胸方臀）
  poly(c, [X(-6), Y(-4), X(4), Y(-4), X(6), Y(-2), X(5), Y(3), X(-5), Y(3), X(-7), Y(0)], col);
  // 马颈斜昂 + 马头长吻 + 双耳
  poly(c, [X(2), Y(-1), X(6), Y(-9), X(9), Y(-10), X(12), Y(-5), X(11), Y(-3), X(8), Y(-4), X(5), Y(2)], col);
  dot(c, X(6), Y(-11), col); dot(c, X(7), Y(-12), col);
  // 马鬃一撮
  dot(c, X(4), Y(-6), col); dot(c, X(3), Y(-4), col);
  // 四蹄（奔跑姿态前后跨开）
  poly(c, [X(4), Y(2), X(5), Y(2), X(8), Y(7), X(9), Y(9), X(7), Y(9), X(6), Y(6)], col);
  poly(c, [X(2), Y(2), X(3), Y(2), X(1), Y(7), X(0), Y(9), X(-2), Y(9), X(0), Y(6)], col);
  poly(c, [X(-5), Y(2), X(-4), Y(2), X(-7), Y(7), X(-9), Y(8), X(-8), Y(6)], col);
  poly(c, [X(-2), Y(2), X(-1), Y(2), X(-1), Y(8), X(1), Y(9), X(-3), Y(9), X(-3), Y(7)], col);
  // 飘尾
  poly(c, [X(-6), Y(-3), X(-10), Y(-4), X(-13), Y(1), X(-12), Y(4), X(-10), Y(2), X(-8), Y(1)], col);
  // 鞍与骑手（宽袍身、圆首、双翅乌纱帽、屈腿）
  rect(c, X(-2) - (dir < 0 ? 4 : 0), Y(-5), 5, 3, col);
  poly(c, [X(-2), Y(-10), X(2), Y(-10), X(4), Y(-5), X(-2), Y(-4)], col);
  poly(c, [X(1), Y(-6), X(4), Y(-4), X(4), Y(1), X(2), Y(1)], col); // 骑腿
  oval(c, X(0), Y(-12), 2, 2, col);
  rect(c, X(-3), Y(-14), 7, 1, col); // 展脚幞头
  // 斜举长矛
  line(c, X(3), Y(-8), X(12), Y(-19), col, 1);
  line(c, X(11), Y(-18), X(13), Y(-20), col, 1);
}

function lsSpinLamp(c, x, y, s = 1, lit = 1, spinAngle = 0, kick = 0) {
  x = round(x); y = round(y);
  const m = lsMetricsSpin(s), k = n => max(1, round(n * s)), { bw } = m;
  // 暖烛光晕（暖琥珀色，绝不打冷蓝光）
  if (lit > 0.03) pixelGlow(c, x, y - k(2), k(30), k(28), '#ffb84c66', 5, 1.5, lit * 0.9);

  // 1) 红木灯座足与底盘（底沿严格落在 footY = y + footYOff，与台面无缝贴合）
  const footY = y + m.footYOff;
  for (const sd of [-1, 1]) {
    rect(c, x + sd * k(10) - 2, footY - k(4), 4, k(4), '#2c120e');
    dot(c, x + sd * k(10) + (sd > 0 ? 1 : -2), footY - k(4), '#7c3a20');
  }
  poly(c, [x - k(13), footY - k(6), x + k(13), footY - k(6), x + k(14), footY - k(4), x - k(14), footY - k(4)], '#2a110e');
  rect(c, x - k(12), footY - k(6), k(24), k(2), '#6e2c1c');
  rect(c, x - k(11), footY - k(6), k(22), 1, '#b86234');
  rect(c, x - k(5), y + k(19), k(10), k(2), '#4a1c14');

  // 2) 蓝绢上下灯腰（取自文物「蓝色灯身」：浓郁靛蓝丝缎 + 金色团窠小纹）
  const blueBand = (yA, yB, rwA, rwB) => {
    const polyB = [x - rwA, yA, x + rwA, yA, x + rwB, yB, x - rwB, yB];
    lsScan(c, polyB, (xx, yy) => {
      const u = abs(xx - x) / max(1, rwA);
      return lsPickLit(LP.unlitBlue, LP.litBlue, 0.82 - u * 0.45, 0.78 - u * 0.42, max(0.22, lit * 0.85), xx, yy);
    });
  };
  blueBand(y - k(18), y - k(10), k(12), bw - 1);
  blueBand(y + k(9), y + k(15), bw - 1, k(13));
  // 金线箍与团窠金花点
  for (const [yy, rw] of [[y - k(18), k(12)], [y - k(10), bw - 1], [y + k(9), bw - 1], [y + k(15), k(13)]]) {
    rect(c, x - rw, yy, rw * 2, 1, lit > 0.35 ? '#f0c45c' : '#c89638');
  }
  for (const dx of [-8, 0, 8]) {
    const mx = x + round(dx * s * 0.75);
    dot(c, mx, y - k(14), '#e8bc54', 2);
    dot(c, mx, y + k(12), '#e8bc54', 2);
  }

  // 3) 中央暖烛剪纸灯窗（上蓝腰下沿 y-k(10) 至 y+k(9)）
  const wTop = y - k(10), wBot = y + k(9), wHalf = bw - 1;
  const winPoly = [x - wHalf, wTop, x + wHalf, wTop, x + wHalf, wBot, x - wHalf, wBot];
  // 暖金烛纸：中心烛核最亮，两侧暖橘
  lsScan(c, winPoly, (xx, yy) => {
    const nx = abs(xx - x) / max(1, wHalf), ny = abs(yy - (wTop + wBot) * 0.5) / max(1, (wBot - wTop) * 0.5);
    const t = clamp(1 - nx * 0.55 - ny * 0.25);
    return lsRamp(['#9c5c24', '#cc862e', '#eea83e', '#ffca5c', '#ffe494', '#fff2bc'], 0.25 + t * 0.65 * max(0.4, lit));
  });
  // 剪纸马骑：后景淡墨一匹（缩略较小），前景浓墨一匹绕圈转动；用整数像素比例直接绘制，不缩放抗锯齿
  c.save();
  c.beginPath();
  c.rect(x - wHalf + 1, wTop, wHalf * 2 - 2, wBot - wTop);
  c.clip();
  const riders = [];
  for (let i = 0; i < 3; i++) {
    const a = spinAngle + i * (tau / 3);
    const sn = sin(a), cs = cos(a);
    riders.push({ z: cs, px: x + sn * (wHalf - 6), front: cs > -0.15 });
  }
  riders.sort((a, b) => a.z - b.z);
  for (const r of riders) {
    // 后半圈淡墨、后半小一点，前半圈浓墨；纵向位置随远近微移强化回转纵深
    const cyR = y - (r.z > 0 ? 0 : 2);
    if (!r.front) lsMiniRider(c, round(r.px), cyR, '#b06e2c', 1);
  }
  for (const r of riders) {
    if (r.front) lsMiniRider(c, round(r.px), y + 1, '#3a180c', 1);
  }
  c.restore();

  // 窗格立柱（三根竖木框把灯窗分成三面，剪纸从柱后转过 → 立体回转！）
  for (const dx of [-wHalf, -round(wHalf * 0.34), round(wHalf * 0.34), wHalf]) {
    rect(c, x + dx - (dx === -wHalf || dx === wHalf ? 0 : 0), wTop, dx === -wHalf || dx === wHalf ? 2 : 1, wBot - wTop, '#4a1c12');
  }
  rect(c, x - wHalf - 1, wTop - 1, wHalf * 2 + 2, 2, '#5e2818');
  rect(c, x - wHalf - 1, wBot, wHalf * 2 + 2, 1, '#d89c38');

  // 4) 红白相间竖流苏（取自文物蓝灯下垂流苏：红白相间一圈，垂在蓝腰下沿）
  const ty0 = y + k(15) + 1, ty1 = y + k(23);
  for (let i = 0; i < 13; i++) {
    const tx = x - k(12) + round(i * (k(24) - 1) / 12);
    const sx = round(sin(spinAngle * 1.6 + i * 0.7) * (0.6 + kick * 2));
    line(c, tx, ty0, tx + sx, ty1, i % 2 ? '#f2e4cc' : '#c82820', 1);
    dot(c, tx, ty0, '#f4cc64');
  }

  // 5) 六角描金华盖（金色攒尖顶 + 青金团花檐板 + 朱红宝顶珠）
  const eaveY = y - k(19), peakY = y + m.roofTopYOff;
  poly(c, [x - bw - k(4), eaveY - k(1), x - k(8), peakY + k(3), x + k(8), peakY + k(3), x + bw + k(4), eaveY - k(1), x + bw, eaveY + k(2), x - bw, eaveY + k(2)], '#24120e');
  poly(c, [x - bw - k(3), eaveY - k(1), x - k(7), peakY + k(4), x + k(7), peakY + k(4), x + bw + k(3), eaveY - k(1), x + bw - 1, eaveY + k(1), x - bw + 1, eaveY + k(1)], lit > 0.4 ? '#dca43c' : '#b88430');
  poly(c, [x - k(7), peakY + k(4), x - k(2), peakY + k(4), x - k(4), eaveY, x - bw + k(1), eaveY], '#f2ca60');
  // 华盖正面蓝地描金小团花（呼应蓝绢主题）
  rect(c, x - k(6), eaveY - k(3), k(12), k(3), '#2c5c8c');
  dot(c, x, eaveY - k(2), '#ffe08a', 2);
  path(c, [x - bw - k(3), eaveY, x - bw + 1, eaveY + k(1), x + bw - 1, eaveY + k(1), x + bw + k(3), eaveY], '#ffe48c', 1);
  // 宝顶珠
  rect(c, x - k(2), peakY - k(1), k(4), k(3), '#d8a43a');
  dot(c, x, peakY - k(2), '#d83224', k(3));
  dot(c, x - 1, peakY - k(3), '#ff8a5c');
  return m;
}


/* ── 兔灯、鱼灯、荷灯 ───────────────────────────────────── */
function lsRabbitLamp(c, x, y, s = 1, lit = 1, dir = -1, cart = true) {
  x = round(x); y = round(y); dir = dir >= 0 ? 1 : -1;
  const k = n => max(1, round(n * s));
  const baseY = y + k(6);
  if (cart) {
    // 小木车底板与四个小轮
    rect(c, x - k(9), baseY - 2, k(19), 3, '#6e3420');
    rect(c, x - k(9), baseY - 2, k(19), 1, '#c88a44');
    for (const wx of [x - k(6), x + k(6)]) {
      oval(c, wx, baseY + 2, k(3), k(3), '#3a1c12');
      oval(c, wx, baseY + 2, max(1, k(2)), max(1, k(2)), '#c89238');
      dot(c, wx, baseY + 2, '#ffe08a');
    }
    // 牵引杆从车前伸出
    line(c, x - dir * k(8), baseY - 1, x - dir * k(15), baseY - k(6), '#9c6a34', 1);
  }
  const cy = y - k(1);
  const bodyLit = lit > 0.4;
  // 兔身轮廓（耳、臀、头连成圆润体块）
  oval(c, x, cy, k(8), k(6), '#4a2430');
  // 两只长耳朵（向后上方微倾）
  const ex0 = x - dir * k(2), ey0 = cy - k(6);
  for (const off of [-k(2), k(1)]) {
    const tx = ex0 + off - dir * k(3), ty = ey0 - k(7) + (off > 0 ? k(1) : 0);
    line(c, ex0 + off, ey0 + 1, tx, ty, '#4a2430', k(2) + 1);
    line(c, ex0 + off, ey0 + 1, tx, ty, bodyLit ? '#fff6e6' : '#eadcc8', k(2));
    line(c, ex0 + off, ey0, tx, ty + 1, bodyLit ? '#f29c9e' : '#d88c8c', 1);
  }
  // 身体主色（点亮时暖光透纸）
  const fur = bodyLit ? '#fff4dc' : '#e6d6c2', furShade = bodyLit ? '#e8b48c' : '#b8a48e', furHot = bodyLit ? '#fffdf4' : '#f4ead8';
  oval(c, x - dir * k(1), cy, k(7), k(5), fur);
  oval(c, x - dir * k(3), cy + 1, k(4), k(4), furShade); // 后臀阴影侧
  oval(c, x + dir * k(4), cy - k(2), k(5), k(4), fur);   // 兔头
  oval(c, x + dir * k(4), cy - k(3), k(3), k(3), furHot);
  dot(c, x - dir * k(8), cy - k(1), furHot, k(2)); // 圆绒尾
  // 眼与鼻
  dot(c, x + dir * k(5), cy - k(3), '#b82028');
  dot(c, x + dir * k(8), cy - k(1), '#e87c8a');
  // 红项圈与小铃
  line(c, x + dir * k(1), cy - k(4), x + dir * k(2), cy + k(2), '#d83228', 1);
  dot(c, x + dir * k(2), cy + k(3), '#f4c44e', 2);
  // 小短腿
  rect(c, x - k(3), cy + k(4), k(2), 2, furShade); rect(c, x + k(2), cy + k(4), k(2), 2, fur);
  if (lit > 0.2) pixelGlow(c, x, cy, k(15), k(13), '#ffbe7a5e', 4, 1.5, lit);
}

function lsFishLamp(c, x, y, s = 1, lit = 1, dir = 1, sway = 0) {
  x = round(x); y = round(y); dir = dir >= 0 ? 1 : -1;
  const k = n => max(1, round(n * s)), sw = round(sway);
  const X = dx => round(x + dir * dx * s);
  if (lit > 0.05) pixelGlow(c, x, y, k(24), k(18), '#ff8c3c66', 4, 1.5, lit);
  // 背鳍（金红相间鳍刺）
  poly(c, [X(-7), y - k(4), X(-4), y - k(11), X(-1), y - k(9), X(2), y - k(10), X(5), y - k(4)], '#a8241e');
  for (let i = 0; i < 3; i++) line(c, X(-4 + i * 3), y - k(4), X(-3 + i * 3), y - k(9), '#ffbe4e', 1);
  // 大尾鳍三瓣展开（燕尾剪红绸感）
  poly(c, [X(-8), y, X(-17) + sw, y - k(9), X(-14) + sw, y - 1, X(-18) + sw, y + 1, X(-14) + sw, y + 2, X(-17) + sw, y + k(9), X(-8), y + 2], '#8c1a18');
  poly(c, [X(-8), y, X(-15) + sw, y - k(7), X(-13) + sw, y, X(-15) + sw, y + k(7), X(-8), y + 1], '#e64026');
  line(c, X(-8), y, X(-15) + sw, y - k(7), '#ffcc58', 1);
  line(c, X(-8), y, X(-14) + sw, y, '#ffcc58', 1);
  line(c, X(-8), y + 1, X(-15) + sw, y + k(7), '#ffcc58', 1);
  // 鱼身外墨线 + 主色（上红下金）分层椭圆
  oval(c, x, y, k(10), k(6), '#3e0c10');
  const palB = lsPickLit(['#7a181c', '#a82624', '#cc382a'], ['#ee4c22', '#ff7c2e', '#ffae44'], 0.5, 0.6, lit, x, y);
  oval(c, x, y, k(9), k(5), palB);
  oval(c, x + dir * k(1), y + k(1), k(7), k(3), lsPickLit(['#a43026', '#cc4630'], ['#ff9a3a', '#ffd05e'], 0.5, 0.75, lit, x, y));
  // 鱼腹白亮肚线与高光脊线
  path(c, [X(-6), y + k(3), X(0), y + k(4), X(6), y + k(2)], lsPickLit(['#d86440'], ['#ffe898'], 0.5, 0.8, lit, x, y), 1);
  // 扇形金鳞弧（半月叠压）
  for (let r = -1; r <= 1; r++) {
    for (let i = -2; i <= 1; i++) {
      const sx = X(i * 3 + (r & 1 ? 1.5 : 0)), sy = y + k(r * 2);
      dot(c, sx - 1, sy, lsPickLit(['#c84830'], ['#ffe070'], 0.5, 0.8, lit, sx, sy));
      dot(c, sx, sy + 1, lsPickLit(['#c84830'], ['#ffd058'], 0.5, 0.75, lit, sx, sy));
      dot(c, sx + 1, sy, lsPickLit(['#c84830'], ['#ffe070'], 0.5, 0.8, lit, sx, sy));
    }
  }
  // 胸鳍扇形
  poly(c, [X(2), y + 1, X(-2), y + k(8), X(1), y + k(8), X(5), y + k(4)], lsPickLit(['#c83c28'], ['#ffc44e'], 0.5, 0.7, lit, x, y));
  dot(c, X(0), y + k(5), '#ffe89a');
  // 鱼鳃弧
  path(c, [X(4), y - k(3), X(5), y, X(4), y + k(3)], lsPickLit(['#6e1418'], ['#d8421e'], 0.5, 0.5, lit, x, y), 1);
  // 鱼眼金圈墨瞳高光 + 长须两条
  const eyeX = X(7), eyeY = y - k(1);
  dot(c, eyeX, eyeY, '#ffd658', max(2, k(3)));
  dot(c, eyeX, eyeY, '#1a0c12', max(1, k(2)));
  dot(c, eyeX, eyeY - 1, '#fffbe4');
  path(c, [X(9), y + k(2), X(13), y + k(5), X(16), y + k(4)], '#ffd668', 1);
  path(c, [X(9), y + k(1), X(12), y + k(2), X(15), y], '#f4b43c', 1);
  // 鱼嘴红点与腹下流苏
  dot(c, X(10), y, '#ff8860');
  const by = y + k(5);
  line(c, x + sw, by, x + sw, by + k(7), '#e6b44a', 1);
  rect(c, x + sw - 1, by + k(7), 3, k(6), '#d83224');
  dot(c, x + sw, by + k(7), '#ffd668');
  // 鱼背挂环绳（供挂杆穿绳）
  line(c, X(-2), y - k(5), x, y - k(11), '#d8b068', 1);
  dot(c, x, y - k(11), '#f4d27c');
}

function lsLotusLamp(c, x, y, s = 1, lit = 1) {
  x = round(x); y = round(y);
  const k = n => max(1, round(n * s));
  if (lit > 0.05) pixelGlow(c, x, y - k(2), k(18), k(14), '#ff9ab460', 4, 1.5, lit);
  // 荷叶底盘
  oval(c, x, y + k(4), k(12), k(3), '#17382c');
  oval(c, x, y + k(3), k(11), k(2), lit > 0.3 ? '#3c8862' : '#275844');
  // 后排花瓣（高尖）
  const backCols = lit > 0.4 ? ['#c8405e', '#e8627c'] : ['#6e2038', '#94304c'];
  for (let i = -3; i <= 3; i++) {
    const bx = x + i * k(3), tipY = y - k(i % 2 === 0 ? 9 : 7);
    poly(c, [bx - k(3), y + k(2), bx + k(3), y + k(2), bx, tipY], backCols[abs(i) % 2]);
    line(c, bx, tipY + 1, bx, y, '#f8a8b8', 1);
  }
  // 莲蓬暖芯
  oval(c, x, y - k(2), k(4), k(3), lit > 0.4 ? '#ffd668' : '#c89238');
  for (const dx of [-2, 0, 2]) dot(c, x + dx, y - k(2), '#9c641c');
  // 前排花瓣（外翻托住莲蓬）
  for (let i = -2; i <= 2; i++) {
    const bx = x + i * k(4);
    poly(c, [bx - k(4), y + k(3), bx + k(4), y + k(3), bx + (i > 0 ? 2 : i < 0 ? -2 : 0), y - k(5)], i % 2 ? '#e86680' : '#f48ca2');
    poly(c, [bx - k(2), y + k(2), bx + k(2), y + k(2), bx, y - k(4)], '#ffc4ce');
  }
  rect(c, x - k(10), y + k(4), k(20), 1, '#f08ca0');
}

/* ── 建筑：屋面、斗拱、彩画梁枋、格子窗、幌子 ─────────────────── */
function lsRoofQuad(c, r0, r1, e0, e1, opt = {}) {
  const sag = opt.sag !== undefined ? opt.sag : 8;
  const hornL = opt.hornL !== undefined ? opt.hornL : 7;
  const hornR = opt.hornR !== undefined ? opt.hornR : 7;
  const spanW = max(8, hypot(e1[0] - e0[0], e1[1] - e0[1]));
  const cols = opt.cols || max(8, round(spanW / 5));
  const sagR = opt.sagR !== undefined ? opt.sagR : 1.6;
  const E = u => [
    lsLerp(e0[0], e1[0], u),
    lsLerp(e0[1], e1[1], u) + sag * 4 * u * (1 - u) - hornL * Math.pow(1 - u, 3) - hornR * Math.pow(u, 3)
  ];
  const R = u => [lsLerp(r0[0], r1[0], u), lsLerp(r0[1], r1[1], u) + sagR * 4 * u * (1 - u)];
  const N = 32;
  const surf = [];
  for (let i = 0; i <= N; i++) { const p = R(i / N); surf.push(p[0], p[1]); }
  for (let i = N; i >= 0; i--) { const p = E(i / N); surf.push(p[0], p[1]); }

  // 屋面瓦底色阶：三段离散月光色阶（脊亮檐暗，硬边像素色阶非渐变）
  lsScan(c, surf, '#253254');
  // 用沿屋面法向缩进的四条带子做三级色阶
  for (const [va, vb, col] of [[0, 0.45, '#28365a'], [0.45, 0.8, '#222d4c'], [0.8, 1.01, '#1b233c']]) {
    const band = [];
    for (let i = 0; i <= N; i++) { const u = i / N, r = R(u), e = E(u); band.push(lsLerp(r[0], e[0], va), lsLerp(r[1], e[1], va)); }
    for (let i = N; i >= 0; i--) { const u = i / N, r = R(u), e = E(u); band.push(lsLerp(r[0], e[0], vb), lsLerp(r[1], e[1], vb)); }
    lsScan(c, band, col);
  }

  // 叠瓦横垄：断开的板瓦搭接缝 + 错落瓦唇月光高光（不拉死板直尺横线）
  let rowIdx = 0;
  for (let v = 0.12; v < 0.98; v += 0.075, rowIdx++) {
    for (let uu = 0.01; uu < 0.99; uu += 0.016) {
      const r = R(uu), e = E(uu);
      const xx = round(lsLerp(r[0], e[0], v)), yy = round(lsLerp(r[1], e[1], v));
      if (xx < 0 || xx > 959 || yy < 0 || yy > 539) continue;
      const hsh = ((xx * 73856093) ^ (rowIdx * 19349663) ^ (round(uu * cols * 2) * 83492791)) >>> 0;
      if ((hsh & 7) < 6) dot(c, xx, yy, '#131a2e');
      if ((hsh & 15) < 3) dot(c, xx, yy - 1, rowIdx % 3 === 0 ? '#4c5e8a' : '#3c4c74');
    }
  }

  // 筒瓦垄：右/内侧暗瓦沟 + 迎光侧 1px 瓦棱亮脊（按屋面朝向选受光侧）
  const lightSgn = e1[0] < e0[0] ? 1 : -1; // 左街楼向右迎街，右街楼向左迎街
  for (let i = 1; i < cols; i++) {
    const u = i / cols, r = R(u), e = E(u);
    const x0 = round(r[0]), y0 = round(r[1]) + 2, x1 = round(e[0]), y1 = round(e[1]) - 1;
    line(c, x0, y0, x1, y1, '#151d34', 1);
    line(c, x0 + lightSgn, y0, x1 + lightSgn, y1, i % 2 ? '#3e507c' : '#344468', 1);
  }

  // 檐下暗木檐椽带
  const ux = opt.ux !== undefined ? opt.ux : 0, uy = opt.uy !== undefined ? opt.uy : 7;
  const under = [];
  for (let i = 0; i <= N; i++) { const p = E(i / N); under.push(p[0], p[1]); }
  for (let i = N; i >= 0; i--) { const p = E(i / N); under.push(p[0] + ux, p[1] + uy); }
  lsScan(c, under, '#18111c');
  // 檐椽圆头排点
  for (let i = 0; i <= cols; i += 1) {
    const u = i / cols, e = E(u);
    const rx0 = round(e[0] + ux * 0.4), ry0 = round(e[1] + uy * 0.5);
    if (rx0 > -4 && rx0 < 964 && ry0 < 540) {
      dot(c, rx0, ry0, i % 2 ? '#6e3a28' : '#54281e');
      dot(c, rx0, ry0 + 2, '#3a1e18');
    }
  }
  // 檐口「瓦当 + 滴水」交替齿边（唐宋屋面辨识度关键）
  const rimPts = [];
  for (let i = 0; i <= N * 2; i++) { const p = E(i / (N * 2)); rimPts.push(round(p[0]), round(p[1])); }
  path(c, rimPts, '#4c5b7e', 1);
  for (let i = 0; i <= cols; i++) {
    const u = i / cols, e = E(u);
    const wx = round(e[0]), wy = round(e[1]);
    if (wx > -4 && wx < 964 && wy > -4 && wy < 536) {
      if (i % 2 === 0) {
        // 圆瓦当：浅色圆饼
        rect(c, wx - 1, wy - 1, 3, 2, '#8594b6');
        dot(c, wx - 1, wy - 1, '#b8c6e2');
      } else {
        // 尖滴水：朝下小三角
        poly(c, [wx - 1, wy, wx + 2, wy, wx, wy + 3], '#6c7c9e');
      }
    }
  }
  // 檐底暖色灯照细边（贴近街道一侧微暖）
  const botRim = [];
  for (let i = 0; i <= N * 2; i++) { const p = E(i / (N * 2)); botRim.push(round(p[0] + ux), round(p[1] + uy)); }
  path(c, botRim, '#2a171c', 1);

  // 正脊与鸱吻（两端高起内卷龙尾吻兽）
  if (opt.ridge !== false) {
    const ra = R(0), rb = R(1), rH = opt.ridgeH || 4;
    line(c, round(ra[0]), round(ra[1]) - 1, round(rb[0]), round(rb[1]) - 1, '#1c2338', rH + 2);
    line(c, round(ra[0]), round(ra[1]) - 2, round(rb[0]), round(rb[1]) - 2, '#45557a', rH);
    line(c, round(ra[0]), round(ra[1]) - 2, round(rb[0]), round(rb[1]) - 2, '#798bb2', 1);
    for (const [px, py, sd] of [[ra[0], ra[1], -1], [rb[0], rb[1], 1]]) {
      const ox = round(px), oy = round(py) - 2;
      poly(c, [ox - sd * 1, oy + 2, ox + sd * 4, oy + 2, ox + sd * 5, oy - 6, ox + sd * 3, oy - 10, ox + sd * 1, oy - 8, ox + sd * 2, oy - 5, ox - sd * 1, oy - 4], '#26304c');
      path(c, [ox + sd * 2, oy + 1, ox + sd * 4, oy - 5, ox + sd * 2, oy - 9], '#9cb0d8', 1);
      dot(c, ox + sd * 2, oy - 6, '#d4e0f8');
    }
  }
}

function lsDougongRow(c, x0, x1, yTop, h, opt = {}) {
  yTop = round(yTop); h = max(4, round(h));
  const n = max(2, round((x1 - x0) / (opt.step || 10)));
  // 暗底
  rect(c, x0, yTop, x1 - x0, h, '#1a1018');
  for (let i = 0; i <= n; i++) {
    const cx = round(lsLerp(x0, x1, i / n));
    // 斗拱：坐斗 → 华拱两层出跳 → 令拱横挑
    rect(c, cx - 2, yTop + h - 3, 5, 3, '#7c3424');
    rect(c, cx - 4, yTop + h - 5, 9, 2, '#b8422c');
    rect(c, cx - 5, yTop + 2, 11, 2, '#2e6662');
    rect(c, cx - 2, yTop, 5, 2, '#d8a444');
    dot(c, cx - 4, yTop + h - 5, '#e8bc5c'); dot(c, cx + 4, yTop + h - 5, '#e8bc5c');
    dot(c, cx - 5, yTop + 2, '#d8a444'); dot(c, cx + 5, yTop + 2, '#d8a444');
  }
}

function lsBeamQuad(c, q, opt = {}) {
  // 彩绘梁枋：暗朱地 + 泥金上下棱 + 青绿旋花分段
  lsScan(c, q, LP.redDeep);
  lsScan(c, lsSubQuad(q, 0, 0.08, 1, 0.92), LP.redDark);
  // 上下金线
  line(c, ...lsQuadPt(q, 0, 0.06), ...lsQuadPt(q, 1, 0.06), LP.goldLit, 1);
  line(c, ...lsQuadPt(q, 0, 0.92), ...lsQuadPt(q, 1, 0.92), LP.gold, 1);
  // 藻头青绿金团花
  const segs = opt.segs || max(3, round((abs(q[2] - q[0])) / 22));
  for (let i = 0; i < segs; i++) {
    const u0 = (i + 0.14) / segs, u1 = (i + 0.86) / segs;
    const sub = lsSubQuad(q, u0, 0.2, u1, 0.8);
    lsScan(c, sub, i % 2 ? LP.tealDark : LP.teal);
    const [cx, cy] = lsQuadPt(q, (i + 0.5) / segs, 0.5);
    if (opt.large) { diamond(c, round(cx), round(cy), 2, LP.goldLit); dot(c, round(cx), round(cy), '#fff2b8'); }
    else dot(c, round(cx), round(cy), LP.goldLit);
  }
}

function lsWinQuad(baseC, glowC, latC, q, opt = {}) {
  const xL = (q[0] + q[6]) * 0.5, xR = (q[2] + q[4]) * 0.5;
  const yTL = q[1], yTR = q[3], yBR = q[5], yBL = q[7];
  const widthPx = max(6, hypot(xR - xL, (yTR + yBR - yTL - yBL) * 0.5));
  const heightPx = max(6, ((yBL - yTL) + (yBR - yTR)) * 0.5);
  // 纸面底色（未亮木窗纸暖褐暗阶）
  lsScan(baseC, q, (xx, yy) => {
    const ny = (yy - yTL) / max(1, heightPx);
    return lsRamp(['#2c1a1c', '#382222', '#462a28', '#52322c'], 1 - ny * 0.85);
  });
  // 点亮纸光：暖琥珀→橙金三阶，烛核偏下小面积暖金，绝不铺大面积死白
  lsScan(glowC, q, (xx, yy) => {
    const hx = xL + (xR - xL) * 0.5, hy = yTL + (yBL - yTL) * 0.62;
    const d = hypot((xx - hx) / max(1, widthPx * 0.62), (yy - hy) / max(1, heightPx * 0.72));
    if (d < 0.42) return '#f8be58';
    if (d < 0.78) return '#e09236';
    return '#c2702c';
  });
  // 2px 实木棂条绘制器（同时画进 base 与 lat，保证点亮叠 alpha 后棂条始终 100% 清晰）
  const barRect = (c, x, y0, w, h, col) => rect(c, x, y0, w, h, col);
  const drawBars = (c, frameCol, sillCol) => {
    // 外框（3px 厚重框边）
    line(c, q[0], yTL, q[2], yTR, frameCol, 3);
    line(c, q[2], yTR, q[4], yBR, frameCol, 3);
    line(c, q[4], yBR, q[6], yBL, frameCol, 3);
    line(c, q[6], yBL, q[0], yTL, frameCol, 3);
    // 竖棂（左右边严格竖直，整数 x 列画 2px 实条）
    const nV = opt.barsV !== undefined ? opt.barsV : (widthPx > 26 ? 3 : 2);
    for (let i = 1; i <= nV; i++) {
      const t = i / (nV + 1);
      const x = round(lsLerp(xL + 2, xR - 2, t));
      const y0 = round(lsLerp(yTL, yTR, (x - xL) / max(1, xR - xL))) + 1;
      const y1 = round(lsLerp(yBL, yBR, (x - xL) / max(1, xR - xL))) - 1;
      barRect(c, x, y0, 2, y1 - y0 + 1, frameCol);
    }
    // 横棂（2px 实线沿两端高度连线）
    const nH = opt.barsH !== undefined ? opt.barsH : (heightPx > 22 ? 2 : 1);
    for (let j = 1; j <= nH; j++) {
      const fv = j / (nH + 1);
      const yyL = round(lsLerp(yTL, yBL, fv)), yyR = round(lsLerp(yTR, yBR, fv));
      line(c, round(xL) + 1, yyL, round(xR) - 1, yyR, frameCol, 2);
    }
    // 窗台外挑线脚
    line(c, round(xL) - 3, round(yBL) + 1, round(xR) + 3, round(yBR) + 1, frameCol, 3);
    line(c, round(xL) - 2, round(yBL), round(xR) + 2, round(yBR), sillCol, 1);
  };
  drawBars(baseC, '#221012', '#4c2820');
  drawBars(latC, '#2c1412', '#a85c32');
  return { xL: round(xL), xR: round(xR), yT: round(min(yTL, yTR)), yB: round(max(yBL, yBR)) };
}


/* 16×16 幌子主字（用于酒旗、米旗、茶旗；米袋小印另有 9×9 米字） */
const LS_SMALL_GLYPHS = {
  '酒': [
    '.##.............',
    '..##.##########.',
    '...#.##########.',
    '........#.#.....',
    '##...#########..',
    '.##..#########..',
    '..#..##.#.#.##..',
    '.....####.####..',
    '.....###...###..',
    '..#..##.....##..',
    '..#..#########..',
    '.##..##.....##..',
    '.#...#########..',
    '##...#########..',
    '.#...##.....##..',
    '................'
  ],
  '茶': [
    '....##...##.....',
    '###############.',
    '###############.',
    '....##...##.....',
    '......###.......',
    '.....##.##......',
    '....##...##.....',
    '..###.....###...',
    '.###...##...###.',
    '...#########....',
    '.......##.......',
    '...##..##.##....',
    '..##...##..##...',
    '.##..####...##..',
    '......##........',
    '................'
  ],
  '米': [
    '.......##.......',
    '..#....##...#...',
    '..##...##..##...',
    '...##..##.##....',
    '....##.##.#.....',
    '.......##.......',
    '.#############..',
    '.#############..',
    '.....#####......',
    '....##.####.....',
    '...##..##.##....',
    '..##...##..##...',
    '.##....##...##..',
    '.#.....##....#..',
    '.......##.......',
    '................'
  ],
  '米小': [
    '.#....#.',
    '..#..#..',
    '########',
    '...#....',
    '..#.#...',
    '.#..#.#.',
    '#...#..#'
  ]
};

function lsPixelGlyph(c, ch, x, y, col, scale = 1) {
  const rows = LS_SMALL_GLYPHS[ch];
  if (!rows) return;
  x = round(x); y = round(y);
  for (let r = 0; r < rows.length; r++) {
    const lineStr = rows[r];
    for (let k = 0; k < lineStr.length; k++) if (lineStr[k] === '#') {
      if (scale === 1) dot(c, x + k, y + r, col);
      else rect(c, x + k * scale, y + r * scale, scale, scale, col);
    }
  }
}

function lsBanner(c, x, y, w, h, kind = 'wine', variant = 0, sway = 0) {
  x = round(x); y = round(y); w = round(w); h = round(h);
  const dx = round(sway);
  // 挑旗横杆与铜环套
  rect(c, x - 4, y, w + 9, 2, '#2e1610');
  rect(c, x - 4, y, w + 9, 1, '#a86c38');
  dot(c, x - 5, y, '#e6b44a'); dot(c, x + w + 5, y, '#e6b44a');
  const bgPal = variant % 3 === 0 ? ['#eadcc0', '#cfb996', '#8c201c']
    : variant % 3 === 1 ? ['#263d64', '#1c2d4c', '#f0dcac'] : ['#9e1e20', '#7e161a', '#f4c45c'];
  const [main, shade, ink] = bgPal;
  // 旗身（下方燕尾开衩）
  const pts = [x, y + 2, x + w, y + 2, x + w + dx, y + h - 5, x + round(w * 0.5) + dx, y + h, x + dx, y + h - 5];
  poly(c, [x - 1, y + 1, x + w + 1, y + 1, x + w + dx + 1, y + h - 5, x + round(w * 0.5) + dx, y + h + 1, x + dx - 1, y + h - 5], '#160c12');
  lsScan(c, pts, main);
  // 左折影与布褶两道竖线
  poly(c, [x, y + 2, x + 4, y + 2, x + 4 + dx, y + h - 5, x + dx, y + h - 5], shade);
  // 外金/墨双线边框与回纹顶栏
  path(c, [x + 2, y + 5, x + w - 2, y + 5], ink, 1);
  path(c, [x + 2, y + 5, x + 2 + round(dx * 0.8), y + h - 7], ink, 1);
  path(c, [x + w - 2, y + 5, x + w - 2 + round(dx * 0.8), y + h - 7], ink, 1);
  path(c, [x + 3 + round(dx * 0.8), y + h - 9, x + w - 3 + round(dx * 0.8), y + h - 9], ink, 1);
  // 旗顶装饰菱形小花一排
  for (let i = 0; i < 3; i++) {
    const bx = x + 5 + i * round((w - 10) / 2);
    dot(c, bx, y + 3, ink);
  }
  const gcx = x + round(w * 0.5) + round(dx * 0.5);
  const glyphY = y + max(10, round((h - 16) * 0.34) - 4);
  if (kind === 'wine' || kind === 'tea' || kind === 'rice') {
    const ch = kind === 'wine' ? '酒' : kind === 'tea' ? '茶' : '米';
    // 若旗够宽，1:1 原大 16×16 主字居中，清晰硬朗
    lsPixelGlyph(c, ch, gcx - 8, glyphY, ink);
    // 主字下一枚小红印章/菱形押记
    diamond(c, gcx + round(dx * 0.2), glyphY + 24, 3, ink);
    dot(c, gcx + round(dx * 0.2), glyphY + 24, main, 1);
  } else {
    const rr = max(4, round(w * 0.26));
    const cy = y + round(h * 0.34);
    diamond(c, gcx, cy, rr, ink);
    diamond(c, gcx, cy, max(1, rr - 2), main);
    diamond(c, gcx, cy, max(1, rr - 4), ink);
    diamond(c, gcx, cy + round(h * 0.24), max(2, rr - 2), ink);
  }
  // 旗脚坠金珠
  dot(c, x + round(dx * 0.9) + 3, y + h - 6, '#e6b44a');
  dot(c, x + round(dx * 0.9) + w - 4, y + h - 6, '#e6b44a');
}

/* ── 粮食物件：粮堆、竹匾、木桶、粮袋、编织筐、辣椒串、玉米辫 ──── */
function lsMound(c, x, y, rx, hh, pal, seed = 1) {
  x = round(x); y = round(y); rx = max(4, round(rx)); hh = max(4, round(hh));
  const rng = createRng(seed);
  // 锥形外轮廓（左坡略陡右坡略缓，顶略圆）
  const pts = [x - rx, y, x - round(rx * 0.72), y - round(hh * 0.46), x - round(rx * 0.36), y - round(hh * 0.84), x, y - hh, x + round(rx * 0.4), y - round(hh * 0.8), x + round(rx * 0.76), y - round(hh * 0.42), x + rx, y];
  // 外深轮廓
  lsScan(c, [pts[0] - 1, pts[1] + 1, x, y - hh - 1, pts[12] + 1, pts[13] + 1, x + rx, y + 2, x - rx, y + 2], pal[0]);
  lsScan(c, pts, (px, py) => {
    const u = (px - x) / rx, v = clamp((py - (y - hh)) / max(1, hh));
    // 左上受光，右下背光；按 2px 颗粒簇做抖动而非单像素噪点
    const bx = Math.floor(px / 2), by = Math.floor(py / 2);
    const n = (((bx * 73856093) ^ (by * 19349663)) >>> 0) % 16 / 16;
    const s = clamp(0.62 - u * 0.55 - v * 0.38 + (n - 0.5) * 0.38);
    return lsRamp(pal, s);
  });
  // 颗粒高光簇（2×1 或 1×1 小米粒/豆粒感）集中在受光面
  const dots = round(rx * hh * 0.45);
  for (let i = 0; i < dots; i++) {
    const f = rng.R(0.08, 0.92), spread = rx * (0.2 + f * 0.78);
    const px = round(x - spread * rng.R(0.1, 1.15)), py = round(y - hh * (1 - f) + rng.R(-1, 2));
    // 只落在坡面内
    const dx = abs(px - x) / rx, dy = (y - py) / hh;
    if (dy >= -0.05 && dy <= 1 - dx * 0.72) {
      dot(c, px, py, rng.rand() < 0.45 ? pal[4] : pal[3], rng.rand() < 0.25 ? 2 : 1);
    }
  }
}

function lsWinnowTray(c, x, y, rx, ry, pal = LP.wheat, seed = 1) {
  x = round(x); y = round(y); rx = round(rx); ry = round(ry);
  // 托盘斜影与圆竹边
  oval(c, x + 1, y + 3, rx + 2, ry + 1, '#1c1014');
  oval(c, x, y, rx + 2, ry + 1, '#3e2212');
  oval(c, x, y - 1, rx + 1, ry, '#b8843c');
  oval(c, x, y - 1, rx, ry - 1, '#e2b864');
  oval(c, x, y, rx - 1, max(2, ry - 2), '#7c4e20');
  // 篾席编织纹
  for (let i = -rx + 3; i <= rx - 3; i += 3) {
    const hSpan = (ry - 2) * Math.sqrt(max(0, 1 - (i / max(1, rx - 1)) ** 2));
    line(c, x + i, y - hSpan, x + i, y + hSpan, '#9c6830', 1);
  }
  // 里面粮堆隆起
  if (pal) lsMound(c, x, y + 1, rx - 4, max(5, round(ry * 1.35)), pal, seed);
  // 沿口高光
  for (let a = PI * 1.05; a < PI * 1.95; a += 0.18) {
    dot(c, round(x + Math.cos(a) * (rx + 1)), round(y - 1 + Math.sin(a) * ry), '#ffe39a');
  }
  // 撒落在台面外的几粒粮
  const r2 = createRng(seed + 91);
  for (let i = 0; i < 14; i++) {
    const sx = round(x + r2.R(-rx - 8, rx + 9)), sy = round(y + ry + r2.R(-1, 5));
    dot(c, sx, sy, r2.pick([pal ? pal[3] : '#e6b048', '#ffd672', '#c0822c']));
  }
}

function lsBarrel(c, x, yBottom, w, h, seed = 1, fillPal = null) {
  x = round(x); yBottom = round(yBottom); w = round(w); h = round(h);
  const topY = yBottom - h, rw = w * 0.5;
  // 地面投影
  oval(c, x, yBottom + 1, round(rw + 2), 3, '#100a14');
  // 桶身桶板（鼓腹梯形）
  poly(c, [x - rw * 0.86, topY, x + rw * 0.86, topY, x + rw, topY + h * 0.38, x + rw * 0.9, yBottom, x - rw * 0.9, yBottom, x - rw, topY + h * 0.38], '#3c2012');
  for (let i = -3; i <= 3; i++) {
    const bx = round(x + i * w * 0.12);
    rect(c, bx, topY + 2, round(w * 0.11) + 1, h - 3, i < -1 ? '#6e4424' : i < 2 ? '#563218' : '#3e2212');
    dot(c, bx, topY + 4, '#8e5e34');
    line(c, bx, topY + 2, round(x + i * w * 0.11), yBottom - 1, '#2a160c', 1);
  }
  // 上下铁箍与竹箍
  for (const fy of [topY + 4, yBottom - 6]) {
    path(c, [x - rw, fy, x + rw, fy], '#1c161e', 3);
    path(c, [x - rw, fy - 1, x + rw, fy - 1], '#5a4a4c', 1);
  }
  // 桶口沿与粮食满堆
  oval(c, x, topY, round(rw), max(2, round(w * 0.17)), '#24140c');
  oval(c, x, topY, round(rw) - 1, max(2, round(w * 0.17) - 1), '#c89248');
  if (fillPal) lsMound(c, x, topY + 1, round(rw) - 1, max(6, round(h * 0.36)), fillPal, seed + 7);
}

function lsSack(c, x, yBottom, w, h, seed = 1) {
  x = round(x); yBottom = round(yBottom); w = round(w); h = round(h);
  oval(c, x, yBottom + 1, round(w * 0.5) + 1, 3, '#120a14');
  // 麻袋：下圆肚、上口扎紧成小颈
  poly(c, [x - w * 0.24, yBottom - h, x + w * 0.24, yBottom - h, x + w * 0.34, yBottom - h + 5, x + w * 0.5, yBottom - 4, x + w * 0.36, yBottom, x - w * 0.36, yBottom, x - w * 0.5, yBottom - 4, x - w * 0.34, yBottom - h + 5], '#5c4630');
  poly(c, [x - w * 0.2, yBottom - h + 2, x + w * 0.16, yBottom - h + 2, x + w * 0.38, yBottom - 5, x - w * 0.36, yBottom - 4], '#a88e64');
  line(c, x - w * 0.14, yBottom - h + 4, x - w * 0.24, yBottom - 4, '#e0cca0', 1);
  // 扎口绳与外翻袋沿
  rect(c, x - round(w * 0.26), yBottom - h, round(w * 0.52), 3, '#d8c298');
  rect(c, x - round(w * 0.28), yBottom - h + 3, round(w * 0.56), 2, '#7c321e');
  // 红纸福字/粮印方贴
  rect(c, x - 4, yBottom - round(h * 0.62), 8, 8, '#b82822');
  rect(c, x - 3, yBottom - round(h * 0.62) + 1, 6, 1, '#e8b84a');
  lsPixelGlyph(c, '米小', x - 4, yBottom - round(h * 0.62), '#ffe08c');
}

function lsBasket(c, x, yBottom, rx, hh, fillPal = LP.date, seed = 1) {
  x = round(x); yBottom = round(yBottom); rx = round(rx); hh = round(hh);
  const rimY = yBottom - hh, ry = max(3, round(rx * 0.3));
  oval(c, x, yBottom + 1, round(rx * 0.8), 3, '#120a14');
  // 筐身（上宽下窄）+ 编织纹
  poly(c, [x - rx, rimY, x + rx, rimY, x + round(rx * 0.72), yBottom, x - round(rx * 0.72), yBottom], '#5e3a1c');
  for (let yy = rimY + 2; yy < yBottom; yy += 2) {
    const f = (yy - rimY) / max(1, hh), hw = rx * (1 - f * 0.28);
    for (let xx = round(x - hw); xx < round(x + hw); xx += 3) {
      rect(c, xx + ((yy >> 1) & 1), yy, 2, 1, xx < x - rx * 0.2 ? '#c89c54' : '#94662e');
    }
  }
  // 筐耳提手
  for (const sd of [-1, 1]) {
    path(c, [x + sd * (rx - 1), rimY + 3, x + sd * (rx + 4), rimY - 3, x + sd * (rx + 2), rimY - 6, x + sd * (rx - 3), rimY - 2], '#b88642', 1);
  }
  // 筐口厚圈与里面冒尖的红枣/豆子/粮食
  oval(c, x, rimY, rx, ry, '#3c2010');
  oval(c, x, rimY, rx - 1, ry - 1, '#d4aa60');
  oval(c, x, rimY + 1, rx - 2, max(2, ry - 2), '#6e4420');
  lsMound(c, x, rimY + 2, rx - 3, max(5, round(hh * 0.65)), fillPal, seed);
}

function lsChiliString(c, x, y, len, sway = 0, seed = 1) {
  x = round(x); y = round(y);
  const n = max(4, round(len / 6));
  line(c, x, y, x + round(sway), y + len, '#d8ac58', 1);
  for (let i = 0; i < n; i++) {
    const f = i / n, cy = y + round(f * len), sd = i % 2 ? 1 : -1;
    const px = x + round(sway * f) + sd * 2;
    poly(c, [px - 2, cy - 1, px + 2, cy - 1, px + sd * 5, cy + 6, px + sd * 3, cy + 7, px - 1, cy + 3], i % 3 === 0 ? '#e83824' : '#b81c18');
    line(c, px, cy, px + sd * 3, cy + 5, i % 3 === 0 ? '#ff8a52' : '#f45a3a', 1);
    dot(c, px - 1, cy - 2, '#5a7e32'); dot(c, px, cy - 2, '#4a6a28');
  }
}

function lsCornBunch(c, x, y, len, sway = 0) {
  x = round(x); y = round(y);
  line(c, x, y, x + round(sway * 0.6), y + 5, '#d8b868', 1);
  // 顶端苞叶蝴蝶结扎把
  for (let k = 0; k < 2; k++) {
    const ox = k === 0 ? -4 : 2, oy = k * 6, sw = round(sway * (0.5 + k * 0.3));
    const cx = x + ox + sw, cy = y + 4 + oy;
    // 金黄玉米粒棒身（成排深浅玉米粒）
    oval(c, cx, cy + round(len * 0.3), 3, round(len * 0.27), '#e0a82e');
    for (let r = 0; r < 7; r++) {
      const yy = cy + 1 + r * 2;
      dot(c, cx - 2, yy, '#ffe068'); dot(c, cx - 1, yy, '#ffd24c');
      dot(c, cx, yy, '#f4be3a'); dot(c, cx + 1, yy, '#ffd252'); dot(c, cx + 2, yy, '#c8881e');
    }
    // 底部剥开外撇的黄绿苞叶
    poly(c, [cx - 3, cy + round(len * 0.36), cx, cy + round(len * 0.55), cx - 5 + sw, cy + len * 0.86, cx - 2, cy + len * 0.52], '#8e9a3e');
    poly(c, [cx + 3, cy + round(len * 0.36), cx, cy + round(len * 0.55), cx + 5 + sw, cy + len * 0.84, cx + 2, cy + len * 0.52], '#b8b854');
    line(c, cx, cy + round(len * 0.45), cx + sw, cy + len * 0.9, '#d8c478', 1);
  }
}

/* ── 人物：对齐卷一 pilgrim / 卷二 gardenLady 的分面像素画法 ────── */
let _lsPersonBuf = null;
function lsPersonBuf() {
  if (!_lsPersonBuf || _lsPersonBuf.canvas.width < 180) _lsPersonBuf = sheet(180, 200);
  return _lsPersonBuf;
}

function lsPerson(c, x, y, h, opt = {}) {
  x = round(x); y = round(y); h = round(h);
  const g = lsPersonBuf();
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  const robe = Array.isArray(opt.robe) ? opt.robe : (LP.robes[opt.robe] || LP.robes.teal);
  const [r0, r1, r2, r3, r4] = robe;
  const view = opt.view || 'front';
  const side = view === 'left' || view === 'right';
  const back = view === 'back';
  const dir = view === 'left' ? -1 : 1; // 侧行朝向
  const lx = lsLightDirOf(opt, x);        // 光源侧（+1 右 / -1 左）
  const hairType = opt.hair || 'bun';
  const lady = hairType === 'bun' || hairType === 'doubleBun';
  const elder = hairType === 'elder';
  const lamp = opt.lamp || null;
  const collar = opt.collar || (lady ? '#efe2cc' : '#dccab0');
  const sash = opt.sash || (lady ? '#b82c34' : '#3a2220');
  const breeze = opt.breeze !== undefined ? opt.breeze : 0;
  const u = h / 90;
  const k = n => max(1, round(n * u));
  const W = g.canvas.width, cx = W >> 1, base = 170;
  const Y = v => base - round(v * u);
  const X = xv => cx + round(xv * u);
  const P = (col, ...pts) => poly(g, pts, col);
  const L = (col, w, ...pts) => path(g, pts, col, w);
  const seg = (col, x0, v0, x1, v1, w = 1) => line(g, X(x0), Y(v0), X(x1), Y(v1), col, w);

  // 地面接触影（椭圆暗阶）
  oval(g, cx, base + 1, k(15), k(2.4), '#09071288');
  oval(g, cx, base + 1, k(9), k(1.6), '#090712aa');

  // 披帛（仕女飘帛从肩臂后绕过，随风轻摆）
  if (lady && !opt.noStole) {
    const sc = opt.stole || (sash === '#b82c34' ? '#e88c54' : sash);
    const swB = round(breeze * 4);
    path(g, [X(-7), Y(60), X(-13), Y(46), X(-18 - swB), Y(36)], '#24122a', k(3.2));
    path(g, [X(-7), Y(60), X(-13), Y(46), X(-18 - swB), Y(36)], sc, k(2.2));
    path(g, [X(7), Y(60), X(12), Y(48), X(10), Y(38)], sc, k(2));
  }

  const waistV = lady ? 52 : 42;
  const hemV = 3;
  const hemHalf = lady ? 17 : 14.5;
  const waistHalf = 8.5;
  const swH = side ? dir * 2 : round(breeze * 1.5);

  // 裙摆外轮廓暗线
  P(r0, X(-waistHalf - 0.6), Y(waistV + 1), X(waistHalf + 0.6), Y(waistV + 1),
    X(hemHalf * 0.8 + swH + 0.6), Y(hemV + 10), X(hemHalf + swH + 0.8), Y(hemV - 0.4),
    X(-hemHalf - swH - 0.8), Y(hemV - 0.4), X(-hemHalf * 0.8 + swH - 0.6), Y(hemV + 10));
  const skirtInner = [X(-waistHalf + 0.8), Y(waistV), X(waistHalf - 0.8), Y(waistV),
    X(hemHalf - 0.5 + swH), Y(hemV), X(-hemHalf + 0.5 + swH), Y(hemV)];
  P(r2, ...skirtInner);

  // 放射状裙褶：从腰头收束处向裙摆扇形展开（明暗相间楔形）
  const nPleat = 5;
  for (let i = 0; i < nPleat; i++) {
    const t0 = -1 + (i * 2) / nPleat, t1 = -1 + ((i + 1) * 2) / nPleat;
    const wt0 = t0 * waistHalf * 0.92, wt1 = t1 * waistHalf * 0.92;
    const wb0 = t0 * hemHalf + swH, wb1 = t1 * hemHalf + swH;
    if (i % 2 === 1) P(r1, X(wt0), Y(waistV), X(wt1), Y(waistV), X(wb1), Y(hemV), X(wb0), Y(hemV));
    else if ((t0 * lx) > 0.1) P(r3, X(wt0 + 0.4), Y(waistV - 1), X(wt1 - 0.3), Y(waistV - 1), X(lsLerp(wb0, wb1, 0.7)), Y(hemV + 1), X(lsLerp(wb0, wb1, 0.2)), Y(hemV + 1));
  }
  // 背光侧整体压暗一角
  P(r1, X(-lx * (waistHalf - 1)), Y(waistV), X(-lx * 1.5), Y(waistV), X(-lx * hemHalf * 0.35 + swH), Y(hemV), X(-lx * (hemHalf - 0.6) + swH), Y(hemV));
  // 裙脚织金/团花窄边（1px 线 + 错点花纹，不糊成粗带）
  L(opt.hemTrim || LP.goldLit, 1, X(-hemHalf + 1.5 + swH), Y(hemV + 1.5), X(swH), Y(hemV + 1), X(hemHalf - 1.5 + swH), Y(hemV + 1.5));
  for (let i = -3; i <= 3; i++) {
    dot(g, X(i * 4.2 + swH), Y(hemV + 3.2), i % 2 ? sash : LP.goldLit);
  }

  // 鞋（云头履微翘头）
  if (side) {
    poly(g, [X(dir > 0 ? -3 : 3), Y(2.5), X(dir * 7), Y(2), X(dir * 8), Y(0.5), X(dir > 0 ? -4 : 4), Y(0)], '#14101c');
    dot(g, X(dir * 8), Y(1.5), '#5e4c5e');
  } else {
    for (const sd of [-1, 1]) {
      rect(g, X(sd * 4.6) - (sd < 0 ? 4 : 0), Y(2.6), k(4.5), k(2.4), '#15101c');
      dot(g, X(sd * 6.2), Y(3), '#5a4658');
    }
  }

  // 上衣身（肩宽 9u，收腰至 waistHalf）
  const shV = lady ? 62 : 63;
  P(r0, X(-9.6), Y(shV - 0.5), X(-6), Y(shV + 1), X(6), Y(shV + 1), X(9.6), Y(shV - 0.5), X(waistHalf + 0.6), Y(waistV - 1), X(-waistHalf - 0.6), Y(waistV - 1));
  P(r2, X(-8.4), Y(shV - 1), X(8.4), Y(shV - 1), X(waistHalf - 0.8), Y(waistV), X(-waistHalf + 0.8), Y(waistV));
  // 衣身光影面
  P(r3, X(lx * 1), Y(shV), X(lx * 8.4), Y(shV - 0.5), X(lx * (waistHalf - 0.5)), Y(waistV), X(lx * 2), Y(waistV));
  P(r1, X(-lx * 8.4), Y(shV - 1), X(-lx * 2.5), Y(shV - 0.5), X(-lx * 2), Y(waistV), X(-lx * (waistHalf - 0.6)), Y(waistV));

  // 计算手位置（单位坐标）
  let hxU = 5, hvU = 47, holdSide = lx;
  if (lamp === 'round') { holdSide = opt.lampSide !== undefined ? opt.lampSide : lx; hxU = holdSide * 20; hvU = 57; }
  else if (lamp === 'lotus') { holdSide = lx; hxU = lx * 11; hvU = 49; }
  else if (lamp === 'rabbit') { holdSide = lx; hxU = lx * 17; hvU = 54; }
  else if (lamp === 'fan') { hxU = -lx * 12; holdSide = -lx; hvU = 62; }
  else if (lamp === 'staff') { hxU = lx * 15; hvU = 53; }
  else if (lamp === 'basket') { hxU = lx * 17; hvU = 50; }

  // 助手袖（不拿灯的一侧：曲肘拱手于腰腹前，琵琶袖自然下垂成圆弧梯形）
  const fs = holdSide && lamp && lamp !== 'wave' ? -holdSide : (lx > 0 ? -1 : 1);
  const drawFreeSleeve = () => {
    const sSh = fs * 8.5, elX = fs * 14.5, cuX = fs * 10;
    P(r0, X(sSh), Y(shV), X(fs * 15.5), Y(54), X(fs * 16.5), Y(41), X(fs * 13), Y(39), X(fs * 5), Y(42), X(fs * 6.5), Y(48), X(fs * 7.5), Y(58));
    P(r1, X(sSh), Y(shV - 1), X(fs * 14.2), Y(54), X(fs * 15), Y(42), X(fs * 12.5), Y(40.5), X(fs * 6.2), Y(43), X(fs * 7.5), Y(49), X(fs * 7.8), Y(58));
    // 袖口折光与白领内缘
    L(r3, 1, X(sSh + fs * 1.5), Y(shV - 2), X(fs * 12.5), Y(53), X(fs * 13), Y(45));
    seg(collar, fs * 5.8, 44.5, fs * 12.5, 42.2, 1);
    // 露出一截手
    rect(g, X(fs * 6.2), Y(48), k(3.5), k(3.5), LP.skin[2]);
  };

  // 持物侧宽袖（曲肘斜出小臂，袖口大垂于肘下）
  const drawHoldSleeve = (hx, hv) => {
    const sSh = holdSide * 8.5;
    const elX = holdSide * (side ? 12 : 14), elV = hv > 60 ? 58 : 53;
    const cuffTopX = holdSide * (abs(hx) - 2), cuffTopV = hv - 1.5;
    const cuffBotX = holdSide * (abs(hx) - 1), cuffBotV = hv - 14;
    const innerBotX = holdSide * (abs(elX) - 4), innerBotV = hv - 15;
    P(r0, X(sSh), Y(shV), X(elX + holdSide * 2), Y(elV), X(cuffTopX + holdSide * 2), Y(cuffTopV),
      X(cuffBotX), Y(cuffBotV + 1), X(innerBotX), Y(innerBotV), X(sSh - holdSide * 1.5), Y(54));
    P(r1, X(sSh), Y(shV - 1), X(elX + holdSide * 1), Y(elV), X(cuffTopX + holdSide * 1), Y(cuffTopV + 0.5),
      X(cuffBotX - holdSide * 1), Y(cuffBotV + 2), X(innerBotX), Y(innerBotV + 1), X(sSh - holdSide), Y(55));
    // 上臂受光亮面（指向灯笼）
    P(r3, X(sSh + holdSide), Y(shV - 1), X(elX), Y(elV + 1), X(cuffTopX), Y(cuffTopV), X(hx - holdSide * 2), Y(hv - 3));
    L(r4, 1, X(sSh + holdSide * 2), Y(shV), X(elX), Y(elV + 2), X(cuffTopX), Y(cuffTopV));
    // 袖口镶白边与手
    seg(collar, innerBotX + holdSide * 1, innerBotV + 1, cuffBotX - holdSide * 0.5, cuffBotV + 1.5, 1);
    rect(g, X(hx) - k(2), Y(hv) - k(2), k(4), k(4), LP.skin[2]);
    dot(g, X(hx + holdSide * 1.5), Y(hv) - k(1), LP.skin[3]);
  };

  drawFreeSleeve();
  drawHoldSleeve(hxU, hvU);

  // 领部与腰带（后层之上收口）
  if (back) {
    rect(g, X(-6.5), Y(65), k(13), k(3), collar);
    seg(r0, -6.5, 63.8, 6.5, 63.8, 1);
  } else if (lady) {
    // 交领细缘：两条细白领线交于胸前，内填衣色不留大块白三角
    P(r2, X(-5), Y(65), X(5), Y(65), X(0), Y(55));
    L(collar, 1, X(-5), Y(65), X(1), Y(55));
    L(collar, 1, X(5), Y(65), X(-1), Y(56));
    L(sash, 1, X(-5.5), Y(65.5), X(1.5), Y(54.5), X(6), Y(64.5));
    // 护领内小片肤色颈
    P(LP.skin[2], X(-2.5), Y(65), X(2.5), Y(65), X(0), Y(59));
    L(collar, 1, X(-3), Y(65), X(0), Y(59.5), X(3), Y(65));
  } else {
    // 男袍交领/圆领小内衬
    L(collar, 1, X(-4.5), Y(65), X(0), Y(58), X(4.5), Y(65));
    L(r0, 1, X(-2), Y(63), X(2), Y(57)); // 右衽门襟暗线
  }

  if (back) {
    // 背影腰带结与长飘带（一眼看出背影）
    rect(g, X(-waistHalf), Y(waistV + 1), k(waistHalf * 2), k(3.5), sash);
    oval(g, X(-3), Y(waistV - 1), k(2.5), k(2), sash);
    oval(g, X(3), Y(waistV - 1), k(2.5), k(2), sash);
    L(r0, 1, X(-4), Y(waistV - 2), X(-1), Y(waistV - 1)); L(r0, 1, X(4), Y(waistV - 2), X(1), Y(waistV - 1));
    L(sash, k(1.8), X(-2.5), Y(waistV - 2), X(-4.5), Y(waistV - 22));
    L(sash, k(1.8), X(2.5), Y(waistV - 2), X(5), Y(waistV - 19));
    dot(g, X(-4.5), Y(waistV - 22), LP.goldLit); dot(g, X(5), Y(waistV - 19), LP.goldLit);
  } else if (lady) {
    // 齐胸裙头高束 + 金线与胸前蝴蝶结飘带
    const byV = waistV;
    rect(g, X(-waistHalf), Y(byV + 1), k(waistHalf * 2), k(4.2), sash);
    rect(g, X(-waistHalf), Y(byV + 1), k(waistHalf * 2), 1, LP.goldLit);
    rect(g, X(-waistHalf + 1), Y(byV - 3), k(waistHalf * 2 - 2), 1, r0);
    // 腰侧小结（偏右或偏左）+ 一短一长两根飘带
    const knX = back ? 0 : (side ? -holdSide * 4 : lx * 4);
    rect(g, X(knX) - 2, Y(byV - 1), k(4), k(3), sash);
    dot(g, X(knX), Y(byV), LP.goldHi);
    L(sash, 2, X(knX - 1), Y(byV - 1), X(knX - 3), Y(byV - 20));
    L(sash, 1, X(knX + 1), Y(byV - 1), X(knX + 3), Y(byV - 27));
    dot(g, X(knX - 3), Y(byV - 20), LP.goldLit); dot(g, X(knX + 3), Y(byV - 27), LP.goldLit);
  } else {
    // 男革带与金带銙
    rect(g, X(-waistHalf), Y(waistV + 1), k(waistHalf * 2), k(3.2), '#261616');
    for (const bx of [-5, 0, 5]) rect(g, X(bx) - 1, Y(waistV), k(2.4), k(2.2), LP.goldLit);
    // 悬佩荷包
    L('#8c2430', 1, X(6), Y(waistV), X(7), Y(waistV - 6));
    oval(g, X(7), Y(waistV - 8), k(2.4), k(2.8), '#a82630');
    dot(g, X(7), Y(waistV - 11), LP.goldLit);
  }

  // 颈部与脸
  const headCx = side ? cx + dir * k(1) : cx;
  const HX = xv => headCx + round(xv * u);
  rect(g, HX(-2.5), Y(68), k(5), k(5), LP.skin[1]);
  rect(g, HX(-2), Y(68), k(3), k(4), LP.skin[2]);
  const facePts = [
    HX(-5.2), Y(75.5), HX(-3.4), Y(78.5), HX(3.4), Y(78.5), HX(5.2), Y(75.5),
    HX(4.8), Y(72), HX(2.6), Y(69.2), HX(0), Y(68.2), HX(-2.6), Y(69.2), HX(-4.8), Y(72)
  ];
  poly(g, facePts, LP.skin[0]);
  const faceInner = [
    HX(-4.5), Y(75.5), HX(-3), Y(77.8), HX(3), Y(77.8), HX(4.5), Y(75.5),
    HX(4.1), Y(72.2), HX(2.2), Y(70), HX(0), Y(69), HX(-2.2), Y(70), HX(-4.1), Y(72.2)
  ];
  poly(g, faceInner, LP.skin[2]);
  // 受光侧亮肤
  poly(g, [HX(lx * 0.2), Y(77.6), HX(lx * 3.8), Y(77.2), HX(lx * 3.9), Y(72.2), HX(lx * 2), Y(70), HX(lx * 0.2), Y(70.2)], LP.skin[3]);
  // 腮红一点
  if (!back && u > 0.6) { dot(g, HX(lx * 2.6), Y(72.2), LP.blush); }

  // 五官
  const eyeV = 73.2;
  if (!back) {
    if (side) {
      dot(g, HX(dir * 2.2), Y(eyeV), '#241222');
      L('#1a101c', 1, HX(dir * 1.2), Y(74.5), HX(dir * 3), Y(74.5));
      dot(g, HX(dir * 4.4), Y(71.8), LP.skin[3]);
    } else {
      dot(g, HX(-2), Y(eyeV), '#241222');
      dot(g, HX(2), Y(eyeV), '#241222');
      L('#1a101c', 1, HX(-2.8), Y(74.4), HX(-1.2), Y(74.4));
      L('#1a101c', 1, HX(1.2), Y(74.4), HX(2.8), Y(74.4));
      if (u > 0.72) { dot(g, HX(0), Y(71.8), LP.skin[4]); dot(g, HX(0), Y(70.4), '#a84a44'); }
    }
  }

  // 头发主体
  const hairD = elder ? LP.hairGrey[0] : LP.hair;
  const hairM = elder ? LP.hairGrey[2] : LP.hairMid;
  const hairH = elder ? LP.hairGrey[3] : LP.hairShine;
  // 发顶盖（沿额际弯成美人尖/圆额）
  if (back) {
    P(hairD, HX(-5.8), Y(76), HX(-4), Y(79), HX(4), Y(79), HX(5.8), Y(76), HX(5.2), Y(67.5), HX(-5.2), Y(67.5));
    P(hairM, HX(-4.2), Y(77.5), HX(0), Y(78.8), HX(0), Y(69), HX(-3.8), Y(69));
    // 脑后发髻与发绳
    oval(g, HX(0), Y(79), k(4.5), k(3.5), hairD);
    dot(g, HX(-1), Y(80), hairM, 2);
  } else {
    P(hairD, HX(-5.6), Y(75.5), HX(-4.2), Y(78.8), HX(4.2), Y(78.8), HX(5.6), Y(75.5), HX(3.2), Y(77), HX(0), Y(76), HX(-3.2), Y(77));
    // 鬓发细缕（1px 贴颊而下）
    seg(hairD, -4.8, 75.5, -4.3, 70.5, 1);
    seg(hairD, 4.8, 75.5, 4.3, 70.5, 1);
    dot(g, HX(-2.4), Y(78), hairH, k(2));
    dot(g, HX(-1), Y(78.5), hairM);
  }

  // 发饰
  if (lady) {
    // 后颈小挽髻托底
    oval(g, HX(0), Y(78.5), k(4), k(2.4), hairD);
  }
  if (hairType === 'bun') {
    // 高髻：头顶高耸圆润发髻 + 金簪横穿 + 红花发带
    oval(g, HX(0), Y(83), k(4.4), k(5.2), hairD);
    oval(g, HX(-0.8), Y(83.6), k(3), k(3.8), hairM);
    dot(g, HX(-1.5), Y(85.5), hairH, k(2));
    rect(g, HX(-4.2), Y(79.2), k(8.4), k(1.6), '#d83238');
    dot(g, HX(-4), Y(79.5), '#ff7a68'); dot(g, HX(3), Y(79.5), '#ff7a68');
    // 横穿金发簪与珍珠花头
    seg(LP.goldLit, -7.5, 84.2, 7.5, 84.8, 1);
    dot(g, HX(-8), Y(84.2), LP.goldHi, k(2)); dot(g, HX(8), Y(84.8), '#ff6a7a', k(2));
    // 红花与飘带
    diamond(g, HX(3.5), Y(80.2), k(2), '#f0525a');
    dot(g, HX(3.5), Y(80.2), '#ffe08c');
    path(g, [HX(-4.5), Y(78.8), HX(-6.5), Y(73), HX(-7.5 - round(breeze * 2)), Y(67)], '#d83238', 1);
  } else if (hairType === 'doubleBun') {
    // 双环髻：左右两个环圈发髻 + 红绳扎口与垂肩红绫
    for (const sd of [-1, 1]) {
      oval(g, HX(sd * 6), Y(82.2), k(4.2), k(4.6), hairD);
      oval(g, HX(sd * 6), Y(82.6), k(2.2), k(2.5), hairM);
      dot(g, HX(sd * 5 - 1), Y(84), hairH, 1);
      rect(g, HX(sd * 5.4) - 2, Y(78.6), k(4.2), 1, '#e8424a');
      line(g, HX(sd * 5.5), Y(78.5), HX(sd * 7 + (sd > 0 ? 1 : -1)), Y(71), '#e8424a', 1);
      line(g, HX(sd * 5), Y(78.5), HX(sd * 4.5), Y(72.5), '#ff6a6a', 1);
    }
  } else if (hairType === 'elder') {
    oval(g, HX(0), Y(80), k(3), k(2.5), hairM);
    seg('#5e4630', -5, 80, 5, 80.5, 1);
    // 白眉与长髯（三缕白须垂至胸前）
    seg(LP.hairGrey[3], -3.5, 74.6, -1, 74.2, 2); seg(LP.hairGrey[3], 1, 74.2, 3.5, 74.6, 2);
    if (!back) {
      P(LP.hairGrey[1], HX(-3.6), Y(70), HX(3.6), Y(70), HX(2.4), Y(58), HX(1.6), Y(55), HX(0.5), Y(58.5), HX(-0.5), Y(54), HX(-1.8), Y(57), HX(-2.6), Y(59));
      P(LP.hairGrey[2], HX(-2.6), Y(70), HX(1.8), Y(70), HX(0.8), Y(57), HX(-0.4), Y(55.5), HX(-1.5), Y(59));
      L(LP.hairGrey[3], 1, HX(-1.4), Y(69), HX(-1.2), Y(58)); L(LP.hairGrey[3], 1, HX(1.2), Y(69), HX(0.8), Y(58));
    }
  } else if (hairType === 'cap') {
    // 宋式展脚幞头（圆帽 + 左右平展帽翅）
    P(hairD, HX(-5.6), Y(76), HX(-4.5), Y(80.5), HX(0), Y(81.5), HX(4.5), Y(80.5), HX(5.6), Y(76), HX(0), Y(77));
    P('#2c2238', HX(-3.6), Y(79), HX(0), Y(80.5), HX(0), Y(78), HX(-3.8), Y(77.5));
    rect(g, HX(-10.5), Y(76.6), k(21), k(1.8), hairD);
    rect(g, HX(-10.5), Y(76.6), k(21), 1, '#3a2e48');
  } else if (hairType === 'scholar') {
    // 四方儒巾 + 后侧垂带
    P('#151022', HX(-5.8), Y(76.5), HX(-4.2), Y(83), HX(4.2), Y(83), HX(5.8), Y(76.5), HX(0), Y(77.5));
    P('#2e2444', HX(-3.4), Y(81.8), HX(0), Y(82.4), HX(0), Y(78), HX(-3.8), Y(78));
    rect(g, HX(-5.8), Y(77.4), k(11.6), k(1.4), '#453860');
    rect(g, HX(-4.8), Y(76), 2, k(4), '#151022');
    rect(g, HX(4.8) - 2, Y(76), 2, k(4), '#151022');
  }
  // 中年男短山羊胡
  if (!back && (opt.beard || hairType === 'scholar') && !elder) {
    poly(g, [HX(-2.2), Y(69.4), HX(2.2), Y(69.4), HX(1.4), Y(65), HX(0), Y(63.5), HX(-1.4), Y(65)], '#1a1222');
    seg('#2c2038', -0.8, 69, -0.5, 64.5, 1);
  }

  // 冷月光轮廓线与暖灯反弹轮廓线
  L('#7c8cc4', 1, X(-lx * 9.6), Y(shV - 1), X(-lx * 11.5), Y(shV - 6));
  if (opt.litRim !== 0) {
    L('#ffbe66', 1, X(holdSide * 9.4), Y(shV - 1), X(holdSide * 10.2), Y(shV - 8));
    if (opt.litRimFull) {
      L('#ffbe66', 1, X(holdSide * (hemHalf - 0.4) + swH), Y(16), X(holdSide * (hemHalf - 0.4) + swH), Y(5));
      dot(g, HX(holdSide * 4.4), Y(74.5), '#ffdca0');
    }
  }

  // 道具在最上层（不挡脸）
  let heldLanternPos = null;
  if (lamp === 'round') {
    const tipX = X(holdSide * (abs(hxU) + 11)), tipY = Y(hvU + 11);
    line(g, X(hxU - holdSide * 5), Y(hvU - 4), tipX, tipY, '#5e3a1c', 2);
    line(g, X(hxU - holdSide * 5), Y(hvU - 3.4), tipX, tipY - 1, '#c89850', 1);
    const ly = tipY + k(22);
    line(g, tipX, tipY, tipX, ly - k(8), '#c83428', 1);
    dot(g, tipX, tipY, '#f4c44e');
    lsRoundLamp(g, tipX, ly, max(0.46, h / 150), opt.lampLit !== undefined ? opt.lampLit : 0.9, opt.lampPal || 0, breeze);
    heldLanternPos = [tipX, ly];
    // 灯笼暖光映在手前臂与下颌（pilgrim 式反弹光）
    L('#ffc46c', 1, X(hxU - holdSide * 3), Y(hvU - 2), X(holdSide * 14), Y(hvU - 5));
    dot(g, HX(holdSide * 2.8), Y(70.4), '#ffdca0');
  } else if (lamp === 'lotus') {
    lsLotusLamp(g, X(hxU + holdSide * 2), Y(hvU - 2), max(0.5, h / 130), opt.lampLit !== undefined ? opt.lampLit : 0.9);
  } else if (lamp === 'rabbit') {
    const rxP = X(holdSide * 32), ryP = base - k(8);
    line(g, X(hxU), Y(hvU), rxP, ryP - k(8), '#e2d2b0', 1);
    lsRabbitLamp(g, rxP, ryP, max(0.5, h / 110), opt.lampLit !== undefined ? opt.lampLit : 0.85, holdSide > 0 ? -1 : 1, true);
  } else if (lamp === 'fan') {
    const fx = X(hxU + holdSide * 2), fy = Y(hvU + 6);
    line(g, X(hxU), Y(hvU), fx, fy - k(2), '#a8743c', 2);
    oval(g, fx, fy - k(6), k(6), k(6.6), '#a89070');
    oval(g, fx, fy - k(6), k(5.2), k(5.8), '#f8ecd4');
    dot(g, fx - 1, fy - k(7), '#d84a58', k(2)); dot(g, fx + 2, fy - k(5), '#5e9464');
    line(g, fx, fy + k(1), fx, fy + k(6), '#d83838', 1);
  } else if (lamp === 'staff') {
    const sx = X(hxU + holdSide * 1), sy0 = Y(hvU + 12), sy1 = base + 1;
    line(g, sx, sy0, sx - holdSide * k(1.5), sy1, '#2e1810', 3);
    line(g, sx, sy0, sx - holdSide * k(1.5), sy1, '#8e6036', 2);
    dot(g, sx, sy0, '#c49a58', k(2.5));
    rect(g, X(hxU) - 2, Y(hvU + 1), k(4), k(3.5), LP.skin[2]);
  } else if (lamp === 'basket') {
    lsBasket(g, X(hxU + holdSide * 2), Y(hvU - 9), k(8), k(8), LP.wheat, x + y);
  }

  const ox = round(x - cx), oy = round(y - base);
  c.drawImage(g.canvas, ox, oy);
  return heldLanternPos ? [heldLanternPos[0] + ox, heldLanternPos[1] + oy] : null;
}
function lsLightDirOf(opt, x) { return opt.lightDir !== undefined ? opt.lightDir : (x < 480 ? 1 : -1); }
