'use strict';
// 卷三《浣花春晓》活态人物、春燕与春风引擎（对齐卷一 star_wind、卷四编译人物看客、卷五卷六生机水准）。
// 人物精灵（maiden 浣锦女、lady 亭前赏春仕女）由高精细原画经 stream_compile.cjs 统一量化为 836×470 真像素精灵，
// 运行时绑定在竹篮石台与竹亭折页坐标上，驱动呼吸、俯身浣丝、扬锦水珠、执扇赏花、发带春风与剪水双燕！
function createStreamLife(pieces) {
  // ==================== 1. 溪谷春风引擎（仿卷一 star_wind 行波结构） ====================
  let gustBoost = 0;

  function triggerGust(strength = 1) {
    gustBoost = max(gustBoost, clamp(strength, 0, 1.6));
  }

  function tickWind(dt) {
    if (gustBoost > 0) gustBoost = max(0, gustBoost - dt * .85);
  }

  function breeze(x, t, quiet) {
    if (quiet) return 0;
    const wave = sin(t * 1.35 + x * .011) * .58
      + sin(t * 2.45 + x * .021 + 1.4) * .28
      + cos(t * .68 - x * .006) * .22;
    const surge = gustBoost * (.65 + .45 * sin(t * 7.5 + x * .018));
    return wave * .65 + surge;
  }

  function swayAngle(id, x, t, quiet) {
    if (quiet) return 0;
    const b = breeze(x, t, false);
    if (id === 'bambooBackL') return b * .014;
    if (id === 'bambooBackR') return b * .016;
    if (id === 'farBambooC')  return b * .010;
    if (id === 'tree')        return b * .009;
    return 0;
  }

  function drawDualSprite(c, p, dawn) {
    c.imageSmoothingEnabled = false;
    if (p.cool && dawn < .999) {
      c.drawImage(p.cool, ...p.box);
      if (dawn > .002) {
        c.save();
        c.globalAlpha *= dawn;
        c.drawImage(p.day, ...p.box);
        c.restore();
      }
      return;
    }
    c.drawImage(p.day, ...p.box);
  }

  // ==================== 2. 石台浣锦女（编译真像素精灵 + 跪膝呼吸摇曳 + 扬锦水珠 + 春风红发带） ====================
  function drawWashingMaiden(c, t, dawn, rinseAt, focusHue, climax, quiet) {
    const p = pieces?.maiden;
    if (!p) return;
    const dt = t - rinseAt;
    const rinsing = !quiet && dt >= 0 && dt < 2.25;
    const rinseP = rinsing ? clamp(dt / 2.25) : 0;
    const rinseEnv = rinsing ? sin(rinseP * PI) : 0;
    const whip = rinsing ? sin(rinseP * PI * 3.5) * rinseEnv : 0;

    const fx = streamX(p.spec.foot[0]), fy = streamY(p.spec.foot[1]);
    const idleCycle = quiet ? 0 : sin(t * (1.95 + .45 * climax));
    const leanRot = quiet ? 0 : (-idleCycle * (.034 + .018 * climax) - whip * .115);
    const breatheY = quiet ? 1 : (1 + sin(t * 1.95 + .8) * .018 + abs(whip) * .035);
    const wind = breeze(fx, t, quiet);

    c.save();
    oval(c, fx + 1, fy - 1, 14, 3.2, '#10232ba8');
    oval(c, fx, fy - 1.5, 10, 2.2, '#0c1c2488');

    c.save();
    c.translate(fx, fy);
    c.rotate(leanRot);
    c.scale(1, breatheY);
    c.translate(-fx, -fy);
    drawDualSprite(c, p, dawn);

    // 晓日/识色/终章高潮时肩袖与竹篮泛出柔润金丝暖辉
    if (dawn > .45 || focusHue === 0 || climax > .1) {
      const glowA = max(smooth((dawn - .45) / .55) * .35, focusHue === 0 ? .55 : 0, climax * .58);
      pixelGlow(c, fx - 6, fy - 18, 18, 15, '#ffe09248', 4, 1.5, glowA);
    }

    const hx = fx + 4, hy = fy - p.box[3] + 9;
    for (let i = 1; i <= 5; i++) {
      const rx = round(hx + i * 1.4);
      const ry = round(hy + i * .7 + (quiet ? 0 : sin(t * 4.5 - i * .85) * (1.0 + abs(wind) * 1.1 + rinseEnv * 2.0 + climax * .6)));
      dot(c, rx, ry, i % 2 ? '#e24648' : '#f4be72', 1);
    }
    c.restore();

    if (rinseEnv > .06 || (!quiet && climax > .35)) {
      const nDrop = rinseEnv > .06 ? 8 : 4;
      const env = rinseEnv > .06 ? rinseEnv : climax * .48;
      for (let i = 0; i < nDrop; i++) {
        const u = ((rinseEnv > .06 ? dt * 1.95 : t * .95) + i * .23) % 1;
        const sx = round(fx - 18 - u * 18 + sin(i * 3.1 + t * 4) * 3.5);
        const sy = round(fy - 14 - sin(u * PI) * (rinseEnv > .06 ? 10 : 6) + i);
        c.globalAlpha = sin(u * PI) * env * .90;
        dot(c, sx, sy, i % 2 ? '#fff8d4' : '#c0f8ea', i % 3 ? 1 : 2);
      }
    }
    c.restore();
  }

  // ==================== 3. 亭前赏春仕女（编译真像素精灵 + 暖灯背光晕 + 团扇轻摇致意） ====================
  function drawPavilionFigure(c, t, dawn, pavilionLit, cheerAt, climax, quiet) {
    const p = pieces?.lady;
    if (!p) return;
    const dt = t - cheerAt;
    const cheering = !quiet && dt >= 0 && dt < 2.4;
    const cheerEnv = cheering ? sin(clamp(dt / 2.4) * PI) : 0;

    const fx = streamX(p.spec.foot[0]), fy = streamY(p.spec.foot[1]);
    const sway = quiet ? 0 : (sin(t * 1.45) * (.014 + .012 * climax) + cheerEnv * .045);
    const breatheY = quiet ? 1 : (1 + sin(t * 1.65) * .012);

    c.save();
    oval(c, fx, fy - 1, 9, 2.5, '#1b141ca8');

    if (pavilionLit) {
      const a = (1 - .22 * dawn) * (.78 + .22 * max(cheerEnv, climax));
      pixelGlow(c, fx - 2, fy - 20, 18, 22, '#ffbc5a56', 4, 1.55, a);
    }

    c.save();
    c.translate(fx, fy);
    c.rotate(sway);
    c.scale(1, breatheY);
    c.translate(-fx, -fy);
    drawDualSprite(c, p, dawn);

    if (cheerEnv > .05 || climax > .25) {
      const a = max(cheerEnv, climax * (.42 + .18 * (quiet ? 1 : sin(t * 2.4))));
      pixelGlow(c, fx + 7, fy - 25, 10, 10, '#fff0b288', 4, 1.4, a);
    }
    c.restore();
    c.restore();
  }

  // ==================== 4. 剪水春燕（终章增至 3 只轻盈紫燕翩飞掠过金谷与朱桥碧波） ====================
  const swallowCfg = [
    { ph: 0,    speed: .38, rx: 148, ry: 44, cx: 472, cy: 218, tilt: -.14, extra: false },
    { ph: .52,  speed: .38, rx: 134, ry: 38, cx: 486, cy: 210, tilt: -.12, extra: false },
    { ph: 2.35, speed: .44, rx: 175, ry: 48, cx: 454, cy: 196, tilt: -.10, extra: true }
  ];

  function drawSwallows(c, point, t, dawn, swoopAt, opening, climax, quiet) {
    const dtSwoop = t - swoopAt;
    const swoopBoost = (!quiet && dtSwoop >= 0 && dtSwoop < 4.5) ? sin(clamp(dtSwoop / 4.5) * PI) : 0;
    const baseVis = max(smooth((dawn - .45) / .45), smooth(climax));
    const vis = max(baseVis, swoopBoost) * smooth((opening - .65) / .35);
    if (vis <= .02) return;

    c.save();
    for (let i = 0; i < swallowCfg.length; i++) {
      const s = swallowCfg[i];
      if (s.extra && climax < .15) continue;
      const sVis = s.extra ? vis * smooth((climax - .15) / .5) : vis;
      const u = quiet ? (.42 + i * .26) : (t * s.speed + s.ph);
      const lx = s.cx + cos(u) * s.rx;
      const ly = s.cy + sin(u * 2) * s.ry + cos(u) * s.rx * s.tilt;
      const vx = -sin(u) * s.rx;
      const dir = vx >= 0 ? 1 : -1;
      const depth = streamD(clamp(ly + 65, STREAM_BACK, STREAM_FRONT));
      const [px, py] = point(lx, ly, depth);
      const x = round(px), y = round(py);

      if (ly > 245 && lx > 300 && lx < 600) {
        const refY = round(y + (320 - ly) * .3 + 16);
        c.globalAlpha = sVis * .24;
        rect(c, x - 4, refY, 8, 1, '#0e3640');
      }

      const flap = quiet ? .85 : sin(t * 14.5 + i * 2.1);
      const wy = round(flap * 4.2);
      c.globalAlpha = sVis * .96;

      line(c, x - dir * 3, y, x - dir * 8, y - 2, '#13243a', 1.4);
      line(c, x - dir * 3, y + 1, x - dir * 8, y + 3, '#13243a', 1.4);
      rect(c, x - 4, y - 1, 7, 2, '#14263c');
      rect(c, x - 2, y, 4, 2, '#fff8e6');
      dot(c, x + dir * 2, y, '#d8463c', 1);
      dot(c, x + dir * 3, y - 1, '#1e344e', 1);
      line(c, x - 1, y - 1, x - dir * 3, y - 2 - wy, '#122238', 1.8);
      line(c, x - dir * 3, y - 2 - wy, x - dir * 7, y - 1 - round(wy * 1.25), '#2e5476', 1.4);
      dot(c, x - dir * 3, y - 2 - wy, '#ffdca0', 1);
      line(c, x + 1, y - 1, x + dir * 3, y - 1 + round(wy * .75), '#1c3652', 1.4);
    }
    c.restore();
  }

  return {
    triggerGust,
    tickWind,
    breeze,
    swayAngle,
    drawWashingMaiden,
    drawPavilionFigure,
    drawSwallows
  };
}
