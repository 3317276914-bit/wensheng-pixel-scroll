'use strict';
// 卷三《浣花春晓》实绘装裱引擎（对齐卷一 star_scroll.js 与卷四 lantern.js 工艺）。
// 展开阶段控制两杆间距，放平阶段以同一组端点将 1:1 原锦图版、青碧花锦侧杆、
// 顶底金轴头与绛红锦边连续投影到 3D 梯形卷面；收卷研习时逐帧逆行，与 #stream-plate 严丝合缝。
function createStreamScroll(pieces, photoScroll) {
  const back = STREAM_BACK, front = STREAM_FRONT;
  const rearHalf = STREAM_REAR_HALF, frontHalf = STREAM_FRONT_HALF;
  const mix = (a, b, t) => a + (b - a) * t;
  const ramp = (a, b) => .5 * (1 - Math.cos(Math.PI * clamp(a / b)));

  function onPlane(c, point, g, paint) {
    const { curBackY: t, curFrontY: b, lay } = g;
    const [l, h] = point(480, t, -lay), [r, k] = point(480, b, lay), [v, w] = point(580, b, lay);
    const span = max(1, b - t);
    const basis = [(v - r) / 100, (w - k) / 100, (r - l) / span, (k - h) / span];
    c.save();
    c.transform(...basis, l, h);
    c.translate(-480, -t);
    paint(c, basis);
    c.restore();
  }

  function trapezoid(c, t, b, a, z) {
    c.beginPath();
    c.moveTo(480 - a, t); c.lineTo(480 + a, t);
    c.lineTo(480 + z, b); c.lineTo(480 - z, b);
    c.closePath();
  }

  // 把 600×408 的《落花流水锦》原图版（内框 LUOHUA_WINDOW 位于 x=60, y=16.5）逐行投影到当前卷面。
  // 2D 平展时保持 1:1 像素对齐，使 DOM #stream-plate 与底绢边界误差 < 0.5px。
  let restingPrint = null, restingReady = false;
  function projectBrocade(c, src, g) {
    const { curBackY: t, curFrontY: b, curTopW: a, curBotW: z, fullTopW: fa, fullBotW: fb, lay } = g;
    const bw = src.width, bh = src.height;
    if (lay <= .0005) {
      const drawW = max(2, round(a * 2));
      const sx = round((bw - drawW) * .5);
      c.imageSmoothingEnabled = false;
      c.drawImage(src, sx, 0, drawW, bh, round(480 - drawW * .5), round(t), drawW, round(b - t));
      return;
    }
    const span = max(1, b - t);
    // 放平后缓存整幅梯形锦面，避免开卷折起期间每帧重复数百次逐行采样！
    if (lay >= .999 && abs(a - fa) < .5 && abs(z - fb) < .5 && photoScroll.image.naturalWidth) {
      if (!restingPrint || !restingReady) {
        const tmp = sheet(Math.ceil(fb * 2 + 4), Math.ceil(span + 4));
        const ox = fb + 2;
        tmp.imageSmoothingEnabled = true;
        const rows = max(1, round(span * .75));
        for (let j = 0; j < rows; j++) {
          const v = j / rows, curW = mix(fa, fb, v);
          tmp.drawImage(src, 0, v * bh, bw, bh / rows + .5, ox - curW, v * span, curW * 2, span / rows + 1.1);
        }
        restingPrint = tmp.canvas;
        restingReady = true;
      }
      c.drawImage(restingPrint, 480 - fb - 2, t);
      return;
    }
    const n = max(1, round(span * .48));
    c.save();
    trapezoid(c, t, b, a, z);
    c.clip();
    c.imageSmoothingEnabled = true;
    for (let j = 0; j < n; j++) {
      const v = j / n;
      const y = t + span * v;
      const fullW = mix(fa, fb, v);
      const curW = mix(a, z, v);
      const ratio = clamp(curW / max(1, fullW), .04, 1);
      const sw = max(2, bw * ratio);
      const sx = (bw - sw) * .5;
      c.drawImage(src, sx, v * bh, sw, bh / n + .6, 480 - curW, y, curW * 2, span / n + 1.2);
    }
    c.restore();
  }

  // 1) 后层底布与上沿金锦（在立景与溪水之前绘制，溪景铺开后原锦温和淡出，避免与画景重叠串色）
  function backCloth(c, point, g, opening, seconds, study) {
    onPlane(c, point, g, q => {
      const { curBackY: t, curFrontY: b, curTopW: a, curBotW: z, lay } = g;
      // 卷下微暗柔影，增强立体托浮感
      if (lay > .02) {
        q.save();
        q.globalAlpha *= lay * .58;
        glow(q, 480, b + 8 * lay, z * 1.08, 26, '#030c14e6');
        q.restore();
      }
      // 卷内底衬（深翡翠青色，避免溪水铺开前的半帧透出黑底）
      q.save();
      trapezoid(q, t, b, a, z);
      q.clip();
      q.fillStyle = lay > .5 ? '#12383e' : '#1b1116';
      q.fillRect(480 - max(a, z) - 4, t - 2, max(a, z) * 2 + 8, (b - t) + 6);

      // 织锦图版：2D 展卷与研习期全显；进入 3D 开卷 (opening 0.14 -> 0.42) 平滑隐入翡翠溪谷
      const printAlpha = lay >= .995 ? 1 - ramp(max(0, opening - .12), .26) : 1;
      if (printAlpha > .004) {
        q.save();
        q.globalAlpha *= printAlpha;
        projectBrocade(q, photoScroll.brocade2D.canvas, g);
        q.restore();
      }

      // 2D 展卷金光轻扫（与卷一同步，只在锦面内掠过，不遮卷杆）
      const u = (seconds - .62) / 1.52;
      if (u > 0 && u < 1 && lay < .35 && study < .05) {
        const sx = 480 - a + u * (a * 2 + 120) - 60;
        const grad = q.createLinearGradient(sx - 56, t, sx + 56, b);
        grad.addColorStop(0, 'rgba(255,232,168,0)');
        grad.addColorStop(.5, 'rgba(255,238,184,' + (.15 * sin(u * PI) * (1 - lay / .35)) + ')');
        grad.addColorStop(1, 'rgba(255,232,168,0)');
        q.fillStyle = grad;
        q.fillRect(480 - a + 60, t + 16, max(0, a * 2 - 120), max(0, (b - t) - 32));
      }
      q.restore();

      // 上沿金红锦边（3D 时位于溪水与立景后沿；2D 时严贴顶沿，不侵入 16.5px 内的原图窗）
      const topHem = pieces.hemTop;
      if (topHem) {
        const h = mix(13.5, topHem.box[3], lay);
        const y0 = lay > .5 ? topHem.box[1] : t - 1;
        q.save();
        q.beginPath();
        q.rect(480 - a - 2, y0 - 1, a * 2 + 4, h + 2);
        q.clip();
        q.imageSmoothingEnabled = true;
        q.drawImage(topHem.day, 480 - g.fullTopW, y0, g.fullTopW * 2, h);
        q.restore();
      }
    });
  }

  // 2) 前层实绘装裱：绛红绣花底边 + 左右青碧花锦卷杆 + 顶底雕刻金轴头
  function face(c, g, basis = [1, 0, 0, 1]) {
    const { curBackY: t, curFrontY: b, curTopW: a, curBotW: z, fullBotW: fb, lay } = g;
    const [xx, xy, yx, yy] = basis;
    const det = xx * yy - yx * xy || 1;
    c.imageSmoothingEnabled = true;

    // 3D 卷面两侧米金内绫边（独立于岸坡景片绘制，与左右卷杆严丝合缝，彻底杜绝岸坡精灵烤入卷杆！）
    if (lay > .18) {
      const bevelAlpha = smooth((lay - .18) / .45);
      c.save();
      c.globalAlpha *= bevelAlpha;
      for (const side of [-1, 1]) {
        const outTop = 480 + side * (a - 19 * lay);
        const inTop  = 480 + side * (a - 31.2 * lay);
        const outBot = 480 + side * (z - 27 * lay);
        const inBot  = 480 + side * (z - 40.5 * lay);
        const y0 = t + 3 * lay, y1 = b - 4 * lay;
        // 米金绫面底带（由外卷杆折阴影平滑过渡到内侧暖米绢面）
        const gSilk = c.createLinearGradient(outBot, y1, inBot, y1);
        gSilk.addColorStop(0, '#967b58');
        gSilk.addColorStop(.28, '#cfb58b');
        gSilk.addColorStop(.78, '#e3cea5');
        gSilk.addColorStop(1, '#ba8e54');
        c.fillStyle = gSilk;
        c.beginPath();
        c.moveTo(outTop, y0); c.lineTo(inTop, y0);
        c.lineTo(inBot, y1);  c.lineTo(outBot, y1);
        c.closePath();
        c.fill();
        // 内缘一道精致金赭细滚边与画心微阴影，衔接岸坡苔草利落干脆
        c.strokeStyle = '#6f4b2a';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(inTop, y0); c.lineTo(inBot, y1);
        c.stroke();
        c.strokeStyle = 'rgba(255,240,204,0.52)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(inTop + side * 2.2, y0); c.lineTo(inBot + side * 2.4, y1);
        c.stroke();
      }
      c.restore();
    }

    // 绛红绣花底边：2D 时刚好 16px 贴合下边不遮原图，3D 时完整舒展为原画 27.5px 锦边
    const botHem = pieces.hemBot;
    if (botHem) {
      const h = mix(16.2, botHem.box[3], lay);
      const yTop = mix(b - 15.2, botHem.box[1], lay);
      c.save();
      c.beginPath();
      c.rect(480 - z - 1, yTop - 1, z * 2 + 2, h + 3);
      c.clip();
      c.drawImage(botHem.day, 480 - fb + 5 * lay, yTop, fb * 2 - 10 * lay, h);
      c.restore();
    }

    // 左右青碧锦边卷杆与雕刻金木轴头（在 lay=1 时还原为原画精确恒等像素矩阵！）
    for (const side of [-1, 1]) {
      const suf = side < 0 ? 'L' : 'R';
      const fin = pieces['finial' + suf], rod = pieces['rod' + suf], cap = pieces['cap' + suf];
      if (!fin || !rod || !cap) continue;
      const [hx, hy] = fin.spec.foot;
      const [fx, fy] = cap.spec.foot;
      const sx = 480 + side * a;
      const sy = t + lay * (streamY(hy) - back);
      const ex = 480 + side * z;
      const ey = b + lay * (streamY(fy) - front);

      // 杆身仿射剪切：将原画斜杆精确映射到 (sx,sy) -> (ex,ey)，lay=1 时剪切项严格归零！
      const fRx = fx - hx, fRy = fy - hy;
      const ax = mix(.42, STREAM_SX, lay);
      const dy = (ey - sy) / fRy;
      const shear = (ex - sx - ax * fRx) / fRy;
      const rs = rod.spec;
      c.save();
      c.transform(ax, 0, shear, dy, sx, sy);
      c.drawImage(rod.day, rs.x - hx, rs.y - hy, rs.w * 2, rs.h * 2);
      c.restore();

      // 顶底圆轴头与金箍：保持正圆不随透视压扁，只绕圆心对齐投影后的卷杆方向
      const dx = ex - sx, dyp = ey - sy;
      const shaftAngle = atan2(xx * dx + yx * dyp, xy * dx + yy * dyp);
      const nativeAngle = atan2((fx - hx) * STREAM_SX, (fy - hy) * STREAM_SY);
      for (const [piece, px, py, u, v, sc] of [
        [fin, sx, sy, hx, hy, mix(.78, 1, lay)],
        [cap, ex, ey, fx, fy, mix(.72, 1, lay)]
      ]) {
        const ps = piece.spec;
        c.save();
        c.translate(px, py);
        // 抵消平面透视剪切使木轴头保持端正立体
        c.transform(yy / det, -xy / det, -yx / det, xx / det, 0, 0);
        c.rotate(nativeAngle - shaftAngle);
        c.scale(sc * STREAM_SX, sc * STREAM_SY);
        c.drawImage(piece.day, ps.x - u, ps.y - v, ps.w * 2, ps.h * 2);
        c.restore();
      }
    }
  }

  const over = (c, point, g) => onPlane(c, point, g, (q, basis) => face(q, g, basis));
  return { back, front, rearHalf, frontHalf, backCloth, over };
}
