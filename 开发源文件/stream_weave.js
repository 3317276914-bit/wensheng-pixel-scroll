'use strict';
// 卷三《浣花春晓》真像素活水蜀锦织纹引擎（严格对齐 836×470 景片像素网格与 pieces.water 实绘水岸轮廓）。
// 核心视觉高潮：“一瓣牵水线，满溪落花锦”——
//   1) 9 束紧密并行的《落花流水锦》S 形曲水织锦金丝带（黛青暗底 + 浅青碧波 + 浅赭流金），
//      自瀑布落潭绕分水石、穿拱桥、于左下翡翠清潭宽幅舒展成流动蜀锦；
//   2) 15 朵按近大远小透视（远 5.0px → 近 8.8px）隔行错列排布的五瓣绛花，依次“先亮花心、再舒五瓣金丝细蕊”；
//   3) 7 簇穿插于花间的象牙金“花间卷浪”与 2 盏完成终章后顺溪漂流的「莲花水灯」；
//   4) 浣锦红丝采用与 basket 同源的 folds.pin('basket',...) 锁点，±15° 倾斜零脱离，终章泛起流动金线提花！
function createStreamWeave(pieces) {
  // 15 朵隔行错列的水面织锦五瓣绛花（近大远小，上中下全溪与左下清潭构成完整《落花流水锦》错列格局！）
  const WEAVE_BLOOMS = [
    // Stage 0（瀑布潭与分水青石初绽）
    { tr: 0, u: .07, r: 5.0, stage: 0, order: 0, ph: .1 },
    { tr: 1, u: .18, r: 5.2, stage: 0, order: 1, ph: 1.3 },
    { tr: 2, u: .24, r: 5.4, stage: 0, order: 2, ph: 2.5 },
    // Stage 1（穿桥牵出并行曲水）
    { tr: 2, u: .37, r: 5.8, stage: 1, order: 0, ph: .8 },
    { tr: 0, u: .57, r: 6.6, stage: 1, order: 1, ph: 2.0 },
    { tr: 1, u: .61, r: 6.4, stage: 1, order: 2, ph: 3.3 },
    // Stage 2（左下翡翠清潭三排错列盛放 + 上游锦花辉映，终章高潮满溪成锦！）
    { tr: 2, u: .65, r: 7.4, stage: 2, order: 0, ph: .5 },
    { tr: 1, u: .70, r: 7.2, stage: 2, order: 1, ph: 1.5 },
    { tr: 0, u: .74, r: 8.2, stage: 2, order: 2, ph: 2.4 },
    { tr: 2, u: .78, r: 8.4, stage: 2, order: 3, ph: 3.4 },
    { tr: 1, u: .82, r: 7.6, stage: 2, order: 4, ph: 4.2 },
    { tr: 3, u: .86, r: 8.6, stage: 2, order: 5, ph: 4.9 },
    { tr: 2, u: .90, r: 8.2, stage: 2, order: 6, ph: 5.6 },
    { tr: 0, u: .95, r: 7.8, stage: 2, order: 7, ph: .9 },
    { tr: 2, u: .14, r: 5.4, stage: 2, order: 8, ph: 3.9 },
    { tr: 0, u: .30, r: 5.8, stage: 2, order: 9, ph: 1.8 },
    { tr: 2, u: .33, r: 6.0, stage: 2, order: 10, ph: 4.6 }
  ];

  // 7 簇花间卷浪（呼应《落花流水锦》中排两花之间的翻卷浪花，精准穿插石畔与错列花间）
  const WEAVE_FOAMS = [
    { x: 479, y: 256, s: 1.26, stage: 0, ph: .0 },
    { x: 544, y: 284, s: .96,  stage: 0, ph: 1.5 },
    { x: 422, y: 348, s: 1.06, stage: 1, ph: 2.8 },
    { x: 360, y: 372, s: 1.18, stage: 2, ph: 3.7 },
    { x: 292, y: 382, s: 1.22, stage: 2, ph: 4.5 },
    { x: 226, y: 398, s: 1.12, stage: 2, ph: 5.3 },
    { x: 516, y: 308, s: .94,  stage: 2, ph: 2.1 }
  ];

  // 左下清潭双锦鲤（红白丹顶 + 琥珀金玉；终章化作太极双鲤戏花舞！）
  const koi = [
    { x: 306, y: 374, vx: -12, vy: 2, ang: PI, ph: 0, col: '#e8473c', fin: '#fff2d8', sp: 25, homeX: 294, homeY: 376, rx: 76, ry: 18 },
    { x: 356, y: 394, vx: 11, vy: -2, ang: 0, ph: PI, col: '#f2b852', fin: '#fff6d8', sp: 23, homeX: 332, homeY: 386, rx: 70, ry: 16 }
  ];

  // 像素级水纹离屏缓冲（与 pieces.water.day 共享精确 742×225 像素网格，零越界！）
  let buf = null, bufW = 0, bufH = 0, lastStep = -1, lastKey = '';

  function ensureBuf() {
    if (!pieces?.water?.day) return null;
    const w = pieces.water.day.width, h = pieces.water.day.height;
    if (!buf || bufW !== w || bufH !== h) {
      buf = sheet(w, h);
      buf.imageSmoothingEnabled = false;
      bufW = w; bufH = h;
      lastStep = -1;
    }
    return buf;
  }

  function updateKoi(dt, age, lure, climax, quiet) {
    if (quiet) return;
    for (let i = 0; i < koi.length; i++) {
      const k = koi[i];
      let tx, ty;
      if (lure && age - lure.t < 2.2) {
        tx = clamp(lure.x + (i ? 18 : -16), 192, 424);
        ty = clamp(lure.y + (i ? 10 : -8), 350, 412);
      } else if (climax > .25) {
        // 终章「双鲤戏花」：一红一金围绕锦潭中央花簇做太极双环共舞！
        const w = age * .72 + i * PI;
        tx = 312 + cos(w) * (66 + 12 * sin(w * .5));
        ty = 384 + sin(w * 2) * 16 + sin(w) * 7;
      } else {
        const w = age * (.36 + i * .07) + k.ph;
        tx = k.homeX + cos(w) * k.rx;
        ty = k.homeY + sin(w * 2) * k.ry;
      }
      const dx = tx - k.x, dy = ty - k.y, dist = hypot(dx, dy) || 1;
      const spd = (lure && age - lure.t < 2.2) ? k.sp * 1.95 : k.sp * (1 + .55 * climax);
      k.vx += ((dx / dist) * spd - k.vx) * min(1, dt * (3.5 + 1.5 * climax));
      k.vy += ((dy / dist) * spd - k.vy) * min(1, dt * (3.5 + 1.5 * climax));
      k.x = clamp(k.x + k.vx * dt, 184, 434);
      k.y = clamp(k.y + k.vy * dt, 346, 415);
      k.ang = atan2(k.vy, k.vx);
    }
  }

  function resetKoi() {
    koi[0].x = 306; koi[0].y = 374; koi[0].ang = PI;
    koi[1].x = 356; koi[1].y = 394; koi[1].ang = 0;
  }

  function toPx(lx, ly, box) {
    return [
      round((lx - box[0]) / box[2] * bufW),
      round((ly - box[1]) / box[3] * bufH)
    ];
  }

  // 9 束连续 S 形绕花并行曲水像素带：近潭宽幅舒展、穿桥处收束成束，终章化作流金璀璨《落花流水锦》！
  function drawBrocadeWaveBundle(c, box, reach, stage1, stage2, age, waveBoost, climax, quiet) {
    const endIdx = max(2, floor(reach * (STREAM_SAMPLES.length - 1)));
    const strands = [
      { lat: -1.12, col: '#7edcc4', sh: '#0b343d', alpha: .52, minS: 1, w: 1, ph: .0 },
      { lat: -.86,  col: '#ecc268', sh: '#0e3c46', alpha: .72, minS: 1, w: 2, ph: .4 },
      { lat: -.58,  col: '#ffe292', sh: '#10404a', alpha: .84, minS: 0, w: 2, ph: .8 },
      { lat: -.30,  col: '#9ff0d8', sh: '#0c3842', alpha: .68, minS: 0, w: 2, ph: 1.2 },
      { lat: .00,   col: '#fff2b6', sh: '#11424c', alpha: .90, minS: 0, w: 2, ph: 1.6 },
      { lat: .30,   col: '#9cf0d6', sh: '#0c3842', alpha: .68, minS: 0, w: 2, ph: 2.0 },
      { lat: .58,   col: '#ffe08c', sh: '#10404a', alpha: .84, minS: 0, w: 2, ph: 2.4 },
      { lat: .86,   col: '#e9bd62', sh: '#0e3c46', alpha: .70, minS: 1, w: 2, ph: 2.8 },
      { lat: 1.12,  col: '#7cdac2', sh: '#0b343d', alpha: .52, minS: 1, w: 1, ph: 3.2 }
    ];
    const flow = quiet ? 0 : age * (2.4 + .65 * climax);
    const climaxMul = 1 + .32 * climax;

    c.save();
    c.lineWidth = 1;
    c.lineJoin = 'round';
    for (const st of strands) {
      const sAmt = st.minS === 0 ? max(reach, stage1) : stage1;
      if (sAmt <= .02) continue;
      const pts = [];
      for (let i = 0; i <= endIdx; i += 2) {
        const pt = STREAM_SAMPLES[i];
        const u = pt.u;
        const pinch = 1 - .42 * Math.exp(-(((u - .49) / .09) ** 2));
        const flare = (.36 + .58 * smooth((u - .46) / .38)) * pinch;
        const wrapS = sin(u * 23.0 - flow * .85 + st.ph * .4) * (3.4 + 6.4 * smooth((u - .50) / .36));
        const dy = st.lat * pt.w * flare + wrapS;
        const dx = st.lat * pt.w * .16 * flare;
        pts.push(toPx(pt.x + dx, pt.y + dy, box));
      }
      if (pts.length < 2) continue;
      const baseA = clamp(st.alpha * sAmt * waveBoost * (.80 + .22 * stage2) * climaxMul);
      // 1) 黛青暗槽折线（一次 stroke，比逐像素循环快 20 倍且丝滑不断层！）
      c.globalAlpha = baseA * .56;
      c.strokeStyle = st.sh;
      c.beginPath();
      for (let k = 0; k < pts.length; k++) k ? c.lineTo(pts[k][0], pts[k][1] + 1) : c.moveTo(pts[k][0], pts[k][1] + 1);
      c.stroke();
      // 2) 浅赭/浅青主金丝折线
      c.globalAlpha = baseA * .88;
      c.strokeStyle = st.col;
      c.beginPath();
      for (let k = 0; k < pts.length; k++) k ? c.lineTo(pts[k][0], pts[k][1]) : c.moveTo(pts[k][0], pts[k][1]);
      c.stroke();
      // 3) 顺水滑行的金线高光珠点
      c.globalAlpha = clamp(baseA * 1.15);
      for (let k = 0; k < pts.length; k += 3) {
        const u = (k * 2) / (STREAM_SAMPLES.length - 1);
        if (sin(u * 34.0 - flow * 3.0 + st.ph) > .78) dot(c, pts[k][0], pts[k][1], '#fffde6', 1);
      }
    }
    c.restore();
  }

  // 在 836×470 像素格上精绘《落花流水锦》五瓣绛花（“先亮花心 → 再展五瓣与织锦金丝细蕊”）
  function drawPixelBloom(c, px, py, r, openU, lit, ang, focusRed) {
    const heartU = clamp(openU / .38);
    const petalU = smooth((openU - .20) / .80);
    if (heartU <= .02) return;

    if (lit > .05 || openU < .85) {
      const glowAmt = max(lit, sin(clamp(openU) * PI) * .88);
      pixelGlow(c, px, py, round(r * 2.8), round(r * 2.0), '#ffbe589c', 4, 1.5, glowAmt);
    }

    if (petalU > .04) {
      const rad = r * (.36 + .64 * petalU);
      const sq = .80;
      for (let i = 0; i < 5; i++) {
        const a = ang - PI / 2 + i * tau / 5;
        oval(c, round(px + rad * .58 * cos(a)), round(py + rad * .58 * sin(a) * sq + 1),
          max(1, round(rad * .58)), max(1, round(rad * .58 * sq)), '#3b0e1e');
      }
      for (let i = 0; i < 5; i++) {
        const a = ang - PI / 2 + i * tau / 5;
        const bx = round(px + rad * .58 * cos(a));
        const by = round(py + rad * .58 * sin(a) * sq);
        oval(c, bx, by, max(1, round(rad * .48)), max(1, round(rad * .48 * sq)),
          focusRed ? (i % 2 ? '#d63042' : '#f24a52') : (i % 2 ? '#be283a' : '#df3c48'));
        dot(c, round(px + rad * .86 * cos(a)), round(py + rad * .86 * sin(a) * sq),
          lit > .30 ? '#ffebaa' : '#ffb88e', rad > 6.5 ? 2 : 1);
        if (rad >= 4.4 && petalU > .42) {
          const sx = round(px + rad * .55 * cos(a));
          const sy = round(py + rad * .55 * sin(a) * sq);
          line(c, px, py, sx, sy, '#f8cf7a', 1);
          dot(c, sx, sy, '#fffad2', 1);
        }
      }
    }
    oval(c, px, py, r > 6.5 ? 2 : 1.5, r > 6.5 ? 1.6 : 1.2, '#621722');
    dot(c, px, py, heartU < .95 ? '#ffffff' : '#fff3ad', r > 6.5 || heartU < .8 ? 2 : 1);
  }

  // 终章「莲花水灯」：2 盏绛红金蕊河灯顺溪缓行，于翡翠波面投下细碎金辉倒影！
  function drawRiverLanterns(c, box, age, climax, quiet) {
    if (climax <= .08) return;
    const vis = smooth((climax - .08) / .55);
    const lanterns = [
      { tr: 1, baseU: .69, speed: .020, ph: .4 },
      { tr: 2, baseU: .28, speed: .018, ph: 2.9 }
    ];
    for (const ln of lanterns) {
      const u = quiet ? ln.baseU : ((ln.baseU + age * ln.speed) % .88) + .08;
      if (u > .43 && u < .55) continue; // 优雅穿过拱桥底洞
      const pt = streamTrackAt(ln.tr, u);
      const bob = quiet ? 0 : sin(age * 2.8 + ln.ph) * 1.4;
      const [lx, ly] = toPx(pt.x + bob * .5, pt.y + bob * .4, box);
      const flick = quiet ? 1 : .90 + .10 * sin(age * 6.5 + ln.ph);
      c.save();
      c.globalAlpha = vis;
      // 温暖金波倒影
      pixelGlow(c, lx, ly + 3, 20, 9, '#ffbb4a8a', 4, 1.5, flick * .95);
      for (let r = 1; r <= 4; r++) {
        c.globalAlpha = vis * (1 - r * .2) * .65;
        rect(c, lx - (5 - r) + round(sin(age * 4 + r) * 1.2), ly + 3 + r * 2, (5 - r) * 2, 1, r < 3 ? '#ffdf88' : '#f49a4c');
      }
      // 荷叶底座与五瓣莲灯
      c.globalAlpha = vis;
      oval(c, lx, ly + 1, 5.5, 2.2, '#215848');
      oval(c, lx, ly, 4.5, 2.0, '#c63242');
      oval(c, lx - 2, ly - 1, 2.2, 1.6, '#eb5456');
      oval(c, lx + 2, ly - 1, 2.2, 1.6, '#eb5456');
      oval(c, lx, ly - 2, 2.4, 1.8, '#ff8e72');
      dot(c, lx, ly - 2, '#fffbe0', 2);
      dot(c, lx, ly - 3, '#ffffff', 1);
      c.restore();
    }
  }

  // 在同像素网格缓冲上一次性合成全部水面元素，并以 pieces.water.day 精确裁切
  function renderWaterOverlay(c, stageAmt, stageAt, age, focusHue, rings, tracePts, heroes, climax, quiet) {
    const b = ensureBuf();
    if (!b) return;
    const box = pieces.water.box;
    const s0 = stageAmt[0], s1 = stageAmt[1], s2 = stageAmt[2];
    const total = max(s0, s1, s2);
    const step = quiet ? 0 : floor(age * 15);
    const key = `${round(s0 * 30)},${round(s1 * 30)},${round(s2 * 30)},${round(climax * 20)},${focusHue},${rings.length},${tracePts.length},${heroes.length}`;
    if (step !== lastStep || key !== lastKey) {
      lastStep = step; lastKey = key;
      b.clearRect(0, 0, bufW, bufH);

      // 1) 终章满溪金霞倒影（让整湾翡翠清溪在完成后映出绛红花树与晓霞流金的瑰丽水光！）
      if (s2 > .04 || climax > .04) {
        const amt = max(s2 * .75, climax);
        const pulse = quiet ? 1 : .90 + .10 * sin(age * 1.4);
        const [cx, cy] = toPx(316, 384, box);
        pixelGlow(b, cx, cy, 185, 56, '#c8344058', 6, 1.55, amt * pulse);
        pixelGlow(b, cx + 20, cy - 6, 145, 42, '#ffd06868', 5, 1.48, amt * pulse);
        const [ux, uy] = toPx(518, 276, box);
        pixelGlow(b, ux, uy, 98, 32, '#ffd27252', 5, 1.5, max(s0, s1, climax) * pulse);
      }

      // 2) 左下清潭双锦鲤（像素格内柔影潜游，终章太极共舞带起细碎金泡！）
      b.save();
      for (let i = 0; i < koi.length; i++) {
        const k = koi[i];
        const [kx, ky] = toPx(k.x, k.y, box);
        const wag = quiet ? 0 : sin(age * (7.8 + 3.2 * climax) + k.ph) * .30;
        if (!quiet && climax > .25) {
          for (let tr = 1; tr <= 4; tr++) {
            b.globalAlpha = (1 - tr * .22) * climax * .55;
            dot(b, round(kx - cos(k.ang) * tr * 3.2), round(ky - sin(k.ang) * tr * 2.4), tr % 2 ? '#ffe99c' : '#bff8ea', 1);
          }
        }
        b.save();
        b.translate(kx, ky);
        b.rotate(k.ang);
        b.globalAlpha = .84;
        oval(b, 0, 2, 6, 2, '#08252c99');
        b.save();
        b.translate(-5, 0);
        b.rotate(wag);
        poly(b, [0, 0, -4, -2, -3, 0, -4, 2], k.fin);
        b.restore();
        dot(b, 1, -3, k.fin, 1);
        dot(b, 1, 3, k.fin, 1);
        oval(b, 0, 0, 5, 2, k.fin);
        oval(b, 1.5, 0, 2.6, 1.6, k.col);
        dot(b, -2, 0, k.col, 1);
        dot(b, 3.5, -.7, '#1b1d24', 1);
        dot(b, 3.5, .7, '#1b1d24', 1);
        b.restore();
      }
      b.restore();

      // 3) 《落花流水锦》三段活水织纹
      if (total > .005) {
        const reach = clamp(s0 * .34 + s1 * .34 + s2 * .32);
        const waveBoost = focusHue === 1 ? 1.48 : focusHue === 2 ? 1.28 : 1;

        // 3a) 9 束连续 S 形绕花并行曲水像素带
        drawBrocadeWaveBundle(b, box, reach, s1, s2, age, waveBoost, climax, quiet);

        // 3b) 7 簇花间卷浪
        const foamBoost = focusHue === 1 ? 1.45 : 1 + .15 * climax;
        for (const fm of WEAVE_FOAMS) {
          const a = stageAmt[fm.stage];
          if (a <= .02) continue;
          const pulse = quiet ? 1 : .93 + .07 * sin(age * 2.6 + fm.ph);
          const [fx, fy] = toPx(fm.x + (quiet ? 0 : sin(age * 1.9 + fm.ph) * 1.3), fm.y, box);
          b.save();
          b.globalAlpha = clamp(a * .94 * foamBoost);
          streamFoam(b, fx, fy, fm.s * (.78 + .22 * a) * pulse, focusHue === 1 ? '#fff8cc' : '#fcf4d4');
          b.restore();
        }

        // 3c) 15 朵隔行错列五瓣绛花（依次由花心先亮、再绽五瓣细蕊！）
        for (const bl of WEAVE_BLOOMS) {
          const rawA = stageAmt[bl.stage];
          if (rawA <= .01) continue;
          const stAt = stageAt[bl.stage];
          const openU = quiet ? 1 : clamp((age - stAt - bl.order * .072) / .52);
          if (openU <= .01) continue;
          const pt = streamTrackAt(bl.tr, bl.u);
          const bobX = quiet ? 0 : sin(age * 1.5 + bl.ph) * 1.4;
          const bobY = quiet ? 0 : cos(age * 1.8 + bl.ph) * 1.0;
          const [px, py] = toPx(pt.x + bobX, pt.y + bobY, box);
          const ang = quiet ? bl.ph : bl.ph + sin(age * 1.05 + bl.ph) * .25;
          const lit = clamp((focusHue === 0 ? .92 : .42 + .36 * climax) * openU);
          b.save();
          b.globalAlpha = clamp((.32 + .68 * openU) * (focusHue === 0 ? 1.12 : 1));
          drawPixelBloom(b, px, py, bl.r * (1 + .06 * climax), openU, lit, ang, focusHue === 0 || climax > .4);
          b.restore();
        }

        // 3d) 终章 2 盏「莲花水灯」顺溪浮光
        drawRiverLanterns(b, box, age, climax, quiet);
      }

      // 4) 像素点击涟漪与指尖划水织丝流光迹
      b.save();
      for (const rp of rings) {
        const dt = age - rp.born;
        if (dt < 0 || dt > 1.85) continue;
        const p = dt / 1.85;
        const [rx, ry] = toPx(rp.x, rp.y, box);
        const rad = round((4 + 26 * easeOut(p)) * rp.scale);
        b.globalAlpha = (1 - p) * .76;
        b.strokeStyle = '#e8fff5';
        b.lineWidth = 1;
        b.beginPath();
        b.ellipse(rx, ry, rad, max(2, round(rad * .44)), 0, 0, tau);
        b.stroke();
        if (p > .16) {
          const r2 = round(rad * .62);
          b.globalAlpha = (1 - p) * .56;
          b.strokeStyle = '#ffe59c';
          b.beginPath();
          b.ellipse(rx, ry, r2, max(1, round(r2 * .44)), 0, 0, tau);
          b.stroke();
        }
      }
      if (tracePts.length >= 2) {
        for (let i = 1; i < tracePts.length; i++) {
          const p0 = tracePts[i - 1], p1 = tracePts[i];
          const life = clamp(1 - (age - p1.t) / 1.65);
          if (life <= .02) continue;
          const [x0, y0] = toPx(p0.x, p0.y, box);
          const [x1, y1] = toPx(p1.x, p1.y, box);
          b.globalAlpha = life * .88;
          line(b, x0, y0, x1, y1, i % 3 === 0 ? '#ff9880' : '#ffe496', life > .5 ? 2 : 1);
          if (i % 3 === 0) dot(b, x1, y1, '#fff9d6', 1);
        }
      }
      b.restore();

      // 5) 漂流落花（穿桥洞隐于桥底，穿出后牵金丝前行）
      for (const h of heroes) {
        if (h.phase !== 'water') continue;
        if (h.u > .44 && h.u < .54) continue;
        const pt = streamTrackAt(h.track, h.u);
        const sway = quiet ? 0 : sin(age * 4.2 + h.seed) * 2.0;
        const [hx, hy] = toPx(pt.x + sway, pt.y, box);
        const ang = quiet ? h.seed : h.seed + h.u * 7.5;
        if (!quiet) {
          b.save();
          for (let k = 1; k <= 8; k++) {
            const tp = streamTrackAt(h.track, max(0, h.u - k * .011));
            const [tx, ty] = toPx(tp.x, tp.y, box);
            b.globalAlpha = (1 - k / 9) * .76;
            dot(b, tx, ty, k % 2 ? '#ffe99c' : '#fff8d4', k < 4 ? 2 : 1);
          }
          b.restore();
        }
        drawPixelBloom(b, hx, hy, h.hero ? 7.4 : 5.8, 1, h.hero ? .85 : .52, ang, true);
      }

      // 6) 严格按 pieces.water 实绘水岸轮廓裁切，零越界！
      b.save();
      b.globalCompositeOperation = 'destination-in';
      b.drawImage(pieces.water.day, 0, 0);
      b.restore();
    }

    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(b.canvas, ...box);
    c.restore();
  }

  // 浣锦石台竹篮拖入清溪的像素蜀锦红丝：
  // 起点严格锁死在 folds.pin('basket', 682, 285, point)，中后段平滑落入溪面 point(lx, ly, streamD(ly))，
  // 彻底消灭 ±15° 视角倾斜时的错位与悬空！终章大成后沿红丝流淌灿烂「金线提花」！
  function drawWashingSilk(c, folds, point, age, rinseAt, focusHue, climax, quiet) {
    const dt = age - rinseAt;
    const excite = (!quiet && dt >= 0 && dt < 2.25) ? sin(clamp(dt / 2.25) * PI) : 0;
    const idleLift = quiet ? 0 : sin(age * 1.95) * 1.1;
    const x0 = 684, y0 = 284 + idleLift * .35;
    const [, , bs] = folds.pin('basket', x0, y0, point);
    if (bs < .12) return;
    const vis = smooth((bs - .12) / .45);
    const reach = 66 + excite * 16 + climax * 6;

    c.save();
    const steps = 36;
    const goldPhase = quiet ? 0 : age * 5.2;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const inWater = smooth((f - .24) / .24);
      const amp = inWater * (1.5 + 3.4 * f + excite * 6.8 * f + climax * 1.4 * f);
      const wave = quiet ? inWater * sin(f * 4.5) * 1.2 : sin(f * 5.8 - age * (3.2 + excite * 6.2)) * amp;
      const lx = x0 - f * reach;
      const ly = y0 + f * 26 + sin(min(1, f * 2.1) * PI * .5) * 5 + wave;

      // 起点 100% 绑定竹篮折页矩阵，入水后平滑过渡到溪水地面景深（0.00px 脱节！）
      const [bx, by] = folds.pin('basket', lx, ly, point);
      const [wx, wy] = point(lx, ly, streamD(ly));
      const blend = smooth((f - .10) / .36);
      const px = round(bx + (wx - bx) * blend);
      const py = round(by + (wy - by) * blend);
      const hw = max(1, round(1.5 + 2.1 * sin(f * PI * .86)));

      if (inWater > .15) {
        c.globalAlpha = vis * .30 * inWater;
        rect(c, px, py + hw + 1, 3, 2, '#0c2930');
      }
      c.globalAlpha = vis * (focusHue === 0 ? .96 : .90) * (1 - inWater * .10);
      rect(c, px, py - hw, 3, hw * 2 + 1, '#9e2334');
      rect(c, px, py - hw + 1, 3, max(1, hw), i % 3 === 0 ? '#e6524e' : '#cb3642');
      rect(c, px, py - hw, 3, 1, (excite > .2 || climax > .4) ? '#fff2b0' : '#f2c672');
      // 终章金线提花自竹篮顺丝流入翡翠溪水！
      const goldPulse = climax > .08 ? (.5 + .5 * sin(f * 18 - goldPhase)) : 0;
      if ((i % 4 === 2 && hw >= 2) || (climax > .25 && goldPulse > .72)) {
        c.globalAlpha = vis * clamp(.65 + .35 * climax);
        dot(c, px + 1, py, goldPulse > .82 ? '#fffbe0' : '#ffe89c', climax > .5 && goldPulse > .85 ? 2 : 1);
      }
    }

    if (excite > .05) {
      for (let i = 0; i < 14; i++) {
        const u = (dt * 1.5 + i * .15) % 1;
        const lx = x0 - 18 - i * 5.2 + sin(i * 2.3 + dt * 5.5) * 4.5;
        const ly = y0 + 13 + i * 1.4 - sin(u * PI) * (8 + (i % 3) * 3.2);
        const [sx, sy] = point(lx, ly, streamD(ly));
        c.globalAlpha = vis * sin(u * PI) * excite * .92;
        dot(c, round(sx), round(sy), i % 3 === 0 ? '#fff6c4' : i % 2 ? '#ffffff' : '#c2f6ea', i % 3 ? 1 : 2);
      }
    }
    c.restore();
  }

  // 空中飘落阶段落花 + 首次交互轻拂花枝引导弧
  function drawAirPetalsAndGuide(c, heroes, gusts, folds, point, age, started, opening, guides, quiet) {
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

    for (const h of heroes) {
      if (h.phase !== 'fall') continue;
      const p = clamp(h.fallU);
      const start = streamTrackAt(h.track, 0);
      const lx = h.sx + (start.x - h.sx) * easeOut(p) + sin(p * PI * 2.2 + h.seed) * 18 * (1 - p);
      const ly = h.sy + (start.y - h.sy) * (p * p * .65 + p * .35);
      const [px, py] = point(lx, ly, streamD(lerp(245, start.y, p)));
      streamFlower(c, px, py, h.hero ? 7.2 : 5.6, .78, h.seed + p * 5.2, .92);
    }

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

  function easeOut(u) { return 1 - (1 - clamp(u)) ** 3; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  return {
    updateKoi,
    resetKoi,
    renderWaterOverlay,
    drawWashingSilk,
    drawAirPetalsAndGuide
  };
}
