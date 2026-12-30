'use strict';
// 卷三《浣花春晓》活水蜀锦织纹、浣丝碧波、双锦鲤与落花行水动效引擎。
// 全套纹样紧贴新原画《浣花春晓》溪谷水轨绘制，兼顾极高渲染效率（软渲染 WebGL2 零卡顿）与《落花流水锦》纹样忠实度。
function createStreamWeave() {
  // 11 朵隔行错列的水面织锦红花（精准分布于瀑布下潭、分水石侧、桥畔前湾与左下翡翠清潭）
  const WEAVE_BLOOMS = [
    // 1 段（近分水石）
    { tr: 0, u: .12, r: 4.5, stage: 0, ph: .2 },
    { tr: 1, u: .24, r: 4.6, stage: 0, ph: 1.4 },
    { tr: 2, u: .26, r: 4.7, stage: 0, ph: 2.6 },
    // 2 段（过桥并行曲水）
    { tr: 2, u: .42, r: 5.0, stage: 1, ph: .9 },
    { tr: 0, u: .62, r: 5.3, stage: 1, ph: 2.1 },
    { tr: 1, u: .64, r: 5.1, stage: 1, ph: 3.4 },
    // 3 段（左下回湾隔行错列织成满溪落花锦）
    { tr: 2, u: .68, r: 5.5, stage: 2, ph: .5 },
    { tr: 0, u: .76, r: 5.8, stage: 2, ph: 1.8 },
    { tr: 1, u: .82, r: 5.4, stage: 2, ph: 2.9 },
    { tr: 2, u: .86, r: 5.7, stage: 2, ph: 4.1 },
    { tr: 3, u: .91, r: 5.4, stage: 2, ph: 5.2 }
  ];

  // 4 簇花间卷浪（除主分水青石外，穿插于中下游花朵之间）
  const WEAVE_FOAMS = [
    { x: 479, y: 256, s: 1.08, stage: 0, ph: .0 },
    { x: 540, y: 288, s: .78,  stage: 0, ph: 1.7 },
    { x: 400, y: 364, s: .88,  stage: 1, ph: 3.1 },
    { x: 292, y: 386, s: .96,  stage: 2, ph: 4.5 }
  ];

  // 左下清潭双锦鲤（红白丹顶 + 青玉金尾）
  const koi = [
    { x: 308, y: 374, vx: -12, vy: 2, ang: PI, ph: 0, col: '#e8473c', fin: '#fff2d8', sp: 24, homeX: 296, homeY: 376, rx: 72, ry: 18 },
    { x: 356, y: 394, vx: 11, vy: -2, ang: 0, ph: 2.7, col: '#f2b852', fin: '#fff6d8', sp: 21, homeX: 348, homeY: 392, rx: 64, ry: 15 }
  ];

  function updateKoi(dt, age, lure, quiet) {
    if (quiet) return;
    for (let i = 0; i < koi.length; i++) {
      const k = koi[i];
      let tx, ty;
      if (lure && age - lure.t < 2.2) {
        tx = clamp(lure.x + (i ? 18 : -16), 192, 424);
        ty = clamp(lure.y + (i ? 10 : -8), 350, 412);
      } else {
        const w = age * (.36 + i * .07) + k.ph;
        tx = k.homeX + cos(w) * k.rx;
        ty = k.homeY + sin(w * 2) * k.ry;
      }
      const dx = tx - k.x, dy = ty - k.y, dist = hypot(dx, dy) || 1;
      const spd = lure && age - lure.t < 2.2 ? k.sp * 1.85 : k.sp;
      k.vx += ((dx / dist) * spd - k.vx) * min(1, dt * 3.4);
      k.vy += ((dy / dist) * spd - k.vy) * min(1, dt * 3.4);
      k.x = clamp(k.x + k.vx * dt, 184, 434);
      k.y = clamp(k.y + k.vy * dt, 346, 415);
      k.ang = atan2(k.vy, k.vx);
    }
  }

  function resetKoi() {
    koi[0].x = 308; koi[0].y = 374; koi[0].ang = PI;
    koi[1].x = 356; koi[1].y = 394; koi[1].ang = 0;
  }

  // 在溪水层上绘出活水双锦鲤（清潭潜游，不抢花锦主色，靠近水面时露微红与细波）
  function drawKoi(c, age, quiet) {
    c.save();
    for (let i = 0; i < koi.length; i++) {
      const k = koi[i];
      const wag = quiet ? 0 : sin(age * 7.8 + k.ph) * .26;
      c.save();
      c.translate(round(k.x), round(k.y));
      c.rotate(k.ang);
      c.globalAlpha = .72;
      // 水下柔影
      oval(c, 0, 2.5, 6.5, 2.2, '#0a293099');
      // 摆尾
      c.save();
      c.translate(-5.5, 0);
      c.rotate(wag);
      poly(c, [0, 0, -4.5, -2.5, -3.2, 0, -4.5, 2.5], k.fin);
      c.restore();
      // 胸鳍
      dot(c, 1, -3, k.fin, 1);
      dot(c, 1, 3, k.fin, 1);
      // 鱼身与红白/金玉斑
      oval(c, 0, 0, 5.2, 2.1, k.fin);
      oval(c, 1.5, 0, 2.8, 1.7, k.col);
      dot(c, -2.5, 0, k.col, 1);
      dot(c, 3.8, -.7, '#1b1d24', 1);
      dot(c, 3.8, .7, '#1b1d24', 1);
      c.restore();
    }
    c.restore();
  }

  // 在溪水层上绘出《落花流水锦》三段活水织纹（并行曲水金线 + 花间卷浪 + 错列五瓣红花）
  function drawBrocadeWater(c, stageAmt, age, focusHue, quiet) {
    const s0 = stageAmt[0], s1 = stageAmt[1], s2 = stageAmt[2];
    const total = max(s0, s1, s2);
    if (total <= .005) return;

    c.save();
    // 1) 并行曲水纹（三束随水流律动的浅赭金丝与浅青丝带，清晰呼应《落花流水锦》“并行曲水绕花行”的织造语言）
    const reach = clamp(s0 * .34 + s1 * .34 + s2 * .32);
    const waveBoost = focusHue === 1 ? 1.55 : focusHue === 2 ? 1.25 : 1;
    const strokeTrack = (samples, uMax, dyOff, col, width, alpha, dashPhase) => {
      const endIdx = max(2, floor(uMax * (samples.length - 1)));
      c.save();
      c.globalAlpha = clamp(alpha * waveBoost);
      c.strokeStyle = col;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      if (dashPhase !== null) {
        c.setLineDash([28, 9, 14, 9]);
        c.lineDashOffset = quiet ? 0 : -age * dashPhase;
      }
      c.beginPath();
      for (let i = 0; i <= endIdx; i += 2) {
        const pt = samples[i];
        const sway = quiet ? 0 : sin(pt.u * 14 - age * 2.1 + dyOff) * 1.4;
        const x = pt.x, y = pt.y + dyOff + sway;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();
    };

    strokeTrack(STREAM_SAMPLES, reach, 0, '#a6eed8', 1.6, .42 * total, 16);
    strokeTrack(STREAM_NORTH_SAMPLES, reach * .96, -2, '#f4d996', 1.35, .54 * total, 20);
    strokeTrack(STREAM_SAMPLES, reach, 3, '#ffebb2', 1.5, .62 * total, 23);
    strokeTrack(STREAM_SOUTH_SAMPLES, clamp((reach - .12) / .88), 2, '#ecc87e', 1.3, .52 * max(s1, s2), 18);
    if (s1 > .05) {
      strokeTrack(STREAM_SAMPLES, reach, -6, '#fae09e', 1.1, .46 * s1, 15);
      strokeTrack(STREAM_SAMPLES, reach, 9, '#fae09e', 1.1, .44 * s1, 17);
    }

    // 2) 花间卷浪（Stage 1 优先在分水石旁翻卷，随后在中下游花间依次绽出）
    const foamBoost = focusHue === 1 ? 1.45 : 1;
    for (const fm of WEAVE_FOAMS) {
      const a = stageAmt[fm.stage];
      if (a <= .02) continue;
      const pulse = quiet ? 1 : .92 + .08 * sin(age * 2.8 + fm.ph);
      c.save();
      c.globalAlpha = clamp(a * .82 * foamBoost);
      streamFoam(c, fm.x + (quiet ? 0 : sin(age * 1.9 + fm.ph) * 1.4), fm.y, fm.s * (.78 + .22 * a) * pulse, focusHue === 1 ? '#fff8cc' : '#f4eed0');
      c.restore();
    }

    // 3) 隔行错列五瓣绛花（随三段织锦依次浮现水面并轻缓旋转摇曳）
    const bloomBoost = focusHue === 0 ? 1.45 : 1;
    for (const bl of WEAVE_BLOOMS) {
      const a = stageAmt[bl.stage];
      if (a <= .02) continue;
      const pt = streamTrackAt(bl.tr, bl.u);
      const bobX = quiet ? 0 : sin(age * 1.5 + bl.ph) * 1.6;
      const bobY = quiet ? 0 : cos(age * 1.8 + bl.ph) * 1.1;
      const ang = quiet ? bl.ph : bl.ph + sin(age * 1.1 + bl.ph) * .28;
      const lit = clamp((focusHue === 0 ? .88 : .34) * a);
      c.save();
      c.globalAlpha = clamp(a * .90 * bloomBoost);
      streamFlower(c, pt.x + bobX, pt.y + bobY, bl.r * (.7 + .3 * a), lit, ang, .82);
      c.restore();
    }
    c.restore();
  }

  // 4) 浣锦石台竹篮拖入清溪的像素蜀锦红丝（严接竹篮红布垂边，经石阶滑入翡翠溪面，与全卷像素画风浑然一体！）
  function drawWashingSilk(c, age, rinseAt, focusHue, quiet) {
    const dt = age - rinseAt;
    const excite = (!quiet && dt >= 0 && dt < 2.2) ? sin(clamp(dt / 2.2) * PI) : 0;
    const x0 = 678, y0 = 286;
    c.save();
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const inWater = smooth((f - .28) / .24);
      const amp = inWater * (1.4 + 3.2 * f + excite * 5.6 * f);
      const wave = quiet ? inWater * sin(f * 4.5) * 1.2 : sin(f * 5.6 - age * (3.2 + excite * 5.5)) * amp;
      const px = round(x0 - f * 62);
      const py = round(y0 + f * 26 + sin(min(1, f * 2.1) * PI * .5) * 5 + wave);
      const hw = max(1, round(1.4 + 2.0 * sin(f * PI * .86)));
      // 像素水中暗影
      if (inWater > .15) {
        c.globalAlpha = .28 * inWater;
        rect(c, px, py + hw + 1, 3, 2, '#0c2930');
      }
      // 绛红蜀锦像素织身 + 金丝织缘（随流水若隐若现半浸碧波）
      c.globalAlpha = (focusHue === 0 ? .95 : .84) * (1 - inWater * .14);
      rect(c, px, py - hw, 3, hw * 2 + 1, '#9e2334');
      rect(c, px, py - hw + 1, 3, max(1, hw), i % 3 === 0 ? '#df4b4a' : '#c4323f');
      // 织锦浅金细边与菱花点
      rect(c, px, py - hw, 3, 1, '#f2c672');
      if (i % 5 === 2 && hw >= 2) dot(c, px + 1, py, '#ffe49e', 1);
    }

    // 轻触竹篮浣丝时溅起晶莹碧水珠
    if (excite > .05) {
      for (let i = 0; i < 12; i++) {
        const u = (dt * 1.4 + i * .17) % 1;
        const sx = round(x0 - 22 - i * 5.6 + sin(i * 2.1 + dt * 5) * 4);
        const sy = round(y0 + 14 + i * 1.5 - sin(u * PI) * (7 + (i % 3) * 3));
        c.globalAlpha = sin(u * PI) * excite * .88;
        dot(c, sx, sy, i % 2 ? '#ffffff' : '#c6f6ea', i % 3 ? 1 : 2);
      }
    }
    c.restore();
  }

  // 5) 水面点击涟漪与指尖划水引丝金痕
  function drawRipplesAndTrace(c, rings, tracePts, age, quiet) {
    c.save();
    for (const rp of rings) {
      const dt = age - rp.born;
      if (dt < 0 || dt > 1.85) continue;
      const p = dt / 1.85;
      const r = (4 + 28 * easeOut(p)) * rp.scale;
      c.globalAlpha = (1 - p) * .68;
      c.strokeStyle = '#e8fff5';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(rp.x, rp.y, r, r * .44, 0, 0, tau);
      c.stroke();
      if (p > .18) {
        const r2 = r * .62;
        c.globalAlpha = (1 - p) * .42;
        c.strokeStyle = '#ffe5a0';
        c.beginPath();
        c.ellipse(rp.x, rp.y, r2, r2 * .44, 0, 0, tau);
        c.stroke();
      }
    }

    // 完成后划水织丝流光迹
    if (tracePts.length >= 2) {
      for (let i = 1; i < tracePts.length; i++) {
        const a = tracePts[i - 1], b = tracePts[i];
        const life = clamp(1 - (age - b.t) / 1.65);
        if (life <= .02) continue;
        c.globalAlpha = life * .72;
        c.strokeStyle = '#ffdf92';
        c.lineWidth = 1.6 * life + .5;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
        if (i % 3 === 0) {
          dot(c, round(b.x), round(b.y), '#fff7d4', life > .5 ? 2 : 1);
        }
      }
    }
    c.restore();
  }

  function easeOut(u) { return 1 - (1 - clamp(u)) ** 3; }

  // 6) 漂流落花（水面态：穿桥时自动隐于桥底，穿出后绽光前行）
  function drawWaterPetals(c, heroes, age, quiet) {
    for (const h of heroes) {
      if (h.phase !== 'water') continue;
      // 穿行拱桥拱洞下方（u ∈ [0.435, 0.545]）由真实桥体遮挡，只留水下微光隐约透出！
      if (h.u > .44 && h.u < .54) continue;
      const pt = streamTrackAt(h.track, h.u);
      const sway = quiet ? 0 : sin(age * 4.2 + h.seed) * 2.2;
      const ang = quiet ? h.seed : h.seed + h.u * 7.5;
      // 尾随细金水线
      if (!quiet) {
        c.save();
        c.strokeStyle = '#ffe59c';
        c.lineWidth = 1.25;
        c.globalAlpha = .58;
        c.beginPath();
        for (let k = 0; k <= 6; k++) {
          const tp = streamTrackAt(h.track, max(0, h.u - k * .014));
          if (k === 0) c.moveTo(tp.x, tp.y); else c.lineTo(tp.x, tp.y);
        }
        c.stroke();
        c.restore();
      }
      streamFlower(c, pt.x + sway, pt.y, h.hero ? 6.4 : 5.2, h.hero ? .72 : .42, ang, .84);
    }
  }

  // 7) 空中飘落阶段落花（自绛花枝头振落飞入瀑布清潭）与首次交互轻拂花枝引导弧
  function drawAirPetalsAndGuide(c, heroes, gusts, folds, point, age, started, opening, guides, quiet) {
    // 树冠拂落碎瓣
    for (const g of gusts) {
      const p = clamp((age - g.born) / g.dur);
      if (p >= 1) continue;
      const lx = g.x + g.vx * p + sin(p * 7 + g.seed) * 9;
      const ly = g.y + g.vy * p + 22 * p * p;
      const [px, py] = point(lx, ly, streamD(min(400, ly + 80)));
      c.save();
      c.globalAlpha = sin(p * PI) * .92;
      oval(c, round(px), round(py), 2.6, 1.7, g.col);
      dot(c, round(px), round(py), '#ffd69a', 1);
      c.restore();
    }

    // 主落花从枝头飘落至溪面
    for (const h of heroes) {
      if (h.phase !== 'fall') continue;
      const p = clamp(h.fallU);
      const start = streamTrackAt(h.track, 0);
      const lx = h.sx + (start.x - h.sx) * easeOut(p) + sin(p * PI * 2.2 + h.seed) * 18 * (1 - p);
      const ly = h.sy + (start.y - h.sy) * (p * p * .65 + p * .35);
      const [px, py] = point(lx, ly, streamD(lerp(245, start.y, p)));
      streamFlower(c, px, py, h.hero ? 6.8 : 5.4, .75, h.seed + p * 5.2, .92);
    }

    // 首次点击前在绛花树冠上绘出轻柔像素光点引导弧（安静且一眼明确可拂/可点）
    if (!started && guides && opening > .86) {
      const vis = smooth((opening - .86) / .14);
      const ph = quiet ? .5 : (age * .52) % 1;
      c.save();
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const gx = 742 - u * 145;
        const gy = 76 + sin(u * PI) * 26 + u * 22;
        const [px, py] = folds.pin('tree', gx, gy, point);
        const dist = abs(u - ph);
        const bright = clamp(1 - dist * 4.2);
        c.globalAlpha = vis * (.16 + .62 * bright);
        dot(c, round(px), round(py), bright > .45 ? '#fff3c4' : '#ffad8c', bright > .65 ? 2 : 1);
      }
      c.restore();
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  return {
    updateKoi, resetKoi, drawKoi, drawBrocadeWater, drawWashingSilk,
    drawRipplesAndTrace, drawWaterPetals, drawAirPetalsAndGuide
  };
}
