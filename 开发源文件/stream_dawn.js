'use strict';
// 卷三《浣花春晓》天幕朝霞、晓霞流锦、五瓣晓日瑞轮、晨曦斜光、白鹭飞渡、春晓花雨、飞瀑虹雾与灯笼暖晕层。
// 开篇即呈宋画天青微熹清润意境；三段织锦大成后，天际绽放「晓霞流锦」绯金流纱、五瓣瑞轮与六道晨曦金柱！
function createStreamDawn(pieces) {
  const rng = createRng(7031);
  // 谷口朝霞中飘游的 5 只像素白鹭（三段完成后掠过远山金岚）
  const egrets = Array.from({ length: 5 }, (_, i) => ({
    ox: -i * 22 - (i % 2) * 7,
    oy: i * 5 - 8 + (i === 2 ? -5 : 0),
    phase: i * 1.15,
    span: i === 0 ? 5.4 : 4.3 + (i % 2) * .7
  }));

  // 绛花树冠金粉流光
  const sparks = Array.from({ length: 42 }, () => ({
    x: rng.R(502, 822),
    y: rng.R(26, 172),
    ph: rng.R(0, tau),
    sp: rng.R(1.2, 3.0),
    col: rng.pick(['#ffe9a6', '#ffd27a', '#ff9f86', '#fff6cf'])
  }));

  // 晓日初成后自右上绛花冠斜飘而下的春晓花雨（32 枚轻盈像素花瓣）
  const petalRain = Array.from({ length: 32 }, () => ({
    u: rng.rand(),
    sx: rng.R(532, 830),
    sy: rng.R(24, 158),
    dx: rng.R(-260, -110),
    dy: rng.R(170, 285),
    sp: rng.R(.10, .18),
    ph: rng.R(0, tau),
    col: rng.pick(['#e6484b', '#f56e5c', '#ff9b82', '#d23442', '#ffc296'])
  }));

  // 溪谷暖风微尘
  const motes = Array.from({ length: 34 }, () => ({
    x: rng.R(135, 835),
    y: rng.R(115, 415),
    ph: rng.R(0, tau),
    vx: rng.R(-5.8, -2.0),
    vy: rng.R(-1.8, 1.4),
    r: rng.rand() < .38 ? 2 : 1,
    col: rng.pick(['#ffebb8', '#ffe099', '#d2f4e2', '#ffb89e'])
  }));

  // 三级飞瀑动态水丝粒子
  const falls = Array.from({ length: 32 }, () => {
    const tier = rng.rand() < .42 ? 0 : 1;
    return {
      tier,
      x: tier === 0 ? rng.R(554, 594) : rng.R(520, 588),
      y0: tier === 0 ? 156 : 206,
      h: tier === 0 ? 44 : 48,
      u: rng.rand(),
      sp: rng.R(.65, 1.20),
      len: rng.R(5, 13)
    };
  });

  // 0) 全屏深青晓空底层渐变（在终章运镜矩阵之前绘制，保证任意推拉倍率与竖屏/超宽屏零矩形硬边！）
  function drawBackdrop(c, X, Y, dawn, climax = 0) {
    const g = c.createLinearGradient(0, Y - 240, 0, Y + 580);
    g.addColorStop(0, '#081a22');
    g.addColorStop(.28, climax > .3 ? '#102832' : dawn > .5 ? '#0e2630' : '#0a1e28');
    g.addColorStop(.52, climax > .3 ? '#18363f' : dawn > .5 ? '#16343d' : '#102833');
    g.addColorStop(.70, '#091b24');
    g.addColorStop(1, '#081a22');
    c.fillStyle = g;
    c.fillRect(X - 1800, Y - 1600, 3600, 3600);
  }

  // 为 skyBg 预烘焙四边柔雾羽化版（顶部 22%、左右 9% 透明淡出，彻底消除任何拉远运镜或竖屏顶缘黑带！）
  let softSkyDay = null, softSkyCool = null;
  function featherSky(img) {
    if (!img) return null;
    const w = img.width, h = img.height;
    const out = sheet(w, h);
    out.drawImage(img, 0, 0);
    out.save();
    out.globalCompositeOperation = 'destination-in';
    const vg = out.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(255,255,255,0)');
    vg.addColorStop(.22, 'rgba(255,255,255,0.96)');
    vg.addColorStop(.86, 'rgba(255,255,255,1)');
    vg.addColorStop(1, 'rgba(255,255,255,0)');
    out.fillStyle = vg;
    out.fillRect(0, 0, w, h);
    const hg = out.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(.09, 'rgba(255,255,255,1)');
    hg.addColorStop(.91, 'rgba(255,255,255,1)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    out.fillStyle = hg;
    out.fillRect(0, 0, w, h);
    out.restore();
    return out.canvas;
  }

  // 1) 实绘远山朝霞 skyBg + 柔和晓岚与晨曦斜光 + 金边祥云 + 远谷白鹭
  // （终章高潮的初升像素朝阳、流霞云海、实绘三维天际浮锦与瑞鹤双翔由 stream_finale.js 叠加渲染，零重影零过曝！）
  function drawSky(c, X, Y, point, dawn, t, opening, quiet, study, climax = 0) {
    const [sx, sy] = point(480, 110, -1.25);
    const dx = sx - X, dy = sy - (Y + 110);

    c.save();
    c.translate(X - 480 + dx, Y + dy);
    const sky = pieces.skyBg;
    if (sky) {
      if (!softSkyDay && sky.day) softSkyDay = featherSky(sky.day);
      if (!softSkyCool && sky.cool) softSkyCool = featherSky(sky.cool);
      const dayImg = softSkyDay || sky.day;
      const coolImg = softSkyCool || sky.cool;
      c.imageSmoothingEnabled = true;
      // 适当向左右微延展，配合四边柔雾羽化，运镜拉远至 0.87× 与竖屏全无方框接缝！
      const drawBox = [-72, -16, 1104, sky.box[3] + 24];
      if (coolImg && dawn < .999) {
        c.drawImage(coolImg, ...drawBox);
        if (dawn > .002) {
          c.save();
          c.globalAlpha = dawn;
          c.drawImage(dayImg, ...drawBox);
          c.restore();
        }
      } else {
        c.drawImage(dayImg, ...drawBox);
      }
    }

    // 谷口基础朝霞微光与清雅斜射晨曦柱（克制通透，给终章像素朝阳、天际浮锦与瑞鹤双翔留出清晰深青与暖金层次！）
    const breath = quiet ? 1 : .94 + .06 * sin(t * .9);
    const sunVis = smooth(opening / .65);
    if (sunVis > .01) {
      const sunAmt = (.18 + .42 * dawn) * breath * sunVis;
      pixelGlow(c, 456, 124, 175, 68, '#ffbf6436', 6, 1.55, clamp(sunAmt));
      pixelGlow(c, 456, 128, 76, 34, '#ffe69e42', 5, 1.45, clamp(sunAmt * .82));

      if (dawn > .08) {
        c.save();
        c.globalCompositeOperation = 'screen';
        const rays = [
          [368, 22, .042], [418, 30, .062], [462, 38, .076],
          [512, 28, .062], [568, 24, .048]
        ];
        const boost = 1 + .35 * climax;
        for (const [bx, w, a] of rays) {
          const sway = quiet ? 0 : sin(t * .55 + bx * .02) * 5;
          const beam = c.createLinearGradient(bx, 64, bx - 98, 234);
          beam.addColorStop(0, `rgba(255,228,156,${clamp(a * dawn * boost * breath * sunVis).toFixed(4)})`);
          beam.addColorStop(.62, `rgba(255,204,122,${clamp(a * .45 * dawn * boost * breath * sunVis).toFixed(4)})`);
          beam.addColorStop(1, 'rgba(255,204,122,0)');
          c.fillStyle = beam;
          c.beginPath();
          c.moveTo(bx - w * .38 + sway, 64);
          c.lineTo(bx + w * .38 + sway, 64);
          c.lineTo(bx - 64 + w * .88 + sway * .5, 234);
          c.lineTo(bx - 126 - w * .35 + sway * .5, 234);
          c.closePath();
          c.fill();
        }
        c.restore();
      }
    }

    // 远山飞渡五白鹭（织锦初成后自右向左悠然掠过晨雾山口，终章翼尖微泛晓金！）
    if (opening > .55 && dawn > .25 && !study) {
      const eVis = smooth((dawn - .25) / .55) * smooth((opening - .55) / .45);
      const u = quiet ? .46 : ((t * .028) % 1.38) - .18;
      if (u > -.1 && u < 1.12) {
        const bx = 675 - u * 440;
        const by = 112 - sin(clamp(u) * PI) * 26;
        c.save();
        c.globalAlpha = eVis * smooth(clamp((u + .08) / .16)) * smooth(clamp((1.10 - u) / .18));
        for (const eg of egrets) {
          const ex = round(bx + eg.ox), ey = round(by + eg.oy + (quiet ? 0 : sin(t * 2.2 + eg.phase) * 1.8));
          const flap = quiet ? 1 : round(sin(t * 5.8 + eg.phase) * 2.2);
          const sp = round(eg.span);
          path(c, [ex - sp, ey - flap, ex - 1, ey, ex + sp, ey - flap], '#fffbe8', 1.5);
          dot(c, ex, ey, climax > .3 ? '#ffdf88' : '#ffe5a0', 1);
          dot(c, ex - 1, ey + 1, '#58787c', 1);
        }
        c.restore();
      }
    }
    c.restore();

    // 卷外左右描金祥云（轻缓呼吸悬浮，终章泛起晓日金晕）
    const cloudVis = smooth((opening - .12) / .45) * (study ? .32 : 1);
    if (cloudVis > .01) {
      for (const [id, ph, side] of [['cloudL', 0, -1], ['cloudR', 2.1, 1]]) {
        const cl = pieces[id];
        if (!cl) continue;
        const [cx, cy] = point(480 + side * 420, 240, -.35);
        const bob = quiet ? 0 : sin(t * .75 + ph) * 2.6;
        const drift = quiet ? 0 : cos(t * .48 + ph) * 2.2;
        c.save();
        c.translate(X - 480 + (cx - (X + side * 420)) * .6 + drift, Y + (cy - (Y + 240)) * .6 + bob);
        c.globalAlpha = cloudVis * (.86 + .14 * dawn);
        c.imageSmoothingEnabled = false;
        c.drawImage(cl.day, ...cl.box);
        c.restore();
      }
    }
  }

  // 2) 三级飞瀑动态像素流丝、潭口白沫与终章「飞瀑虹光雾」
  function drawWaterfallLive(c, t, dawn, surgeAt, climax, quiet) {
    const dtSurge = t - surgeAt;
    const surge = (!quiet && dtSurge >= 0 && dtSurge < 2.4) ? sin(clamp(dtSurge / 2.4) * PI) : 0;
    c.save();
    for (const f of falls) {
      const p = quiet ? f.u : (f.u + t * f.sp * (1 + surge * .95 + climax * .22)) % 1;
      const y = round(f.y0 + p * f.h);
      const a = sin(p * PI) * (.44 + .22 * dawn + .32 * surge + .16 * climax);
      if (a < .06) continue;
      c.globalAlpha = clamp(a);
      const col = climax > .4 && p > .52 ? '#fff8da' : p > .68 ? '#ffffff' : '#dffbf4';
      rect(c, round(f.x), y, (surge > .2 || climax > .6) ? 2 : 1.5, round(f.len * (1 + surge * .45)), col);
    }
    const mistN = surge > .1 ? 22 : climax > .3 ? 18 : 12;
    for (let i = 0; i < mistN; i++) {
      const ph = quiet ? (i % 10) * .1 : (t * (1.65 + surge * .9 + climax * .25) + i * .37) % 1;
      const mx = round(520 + ((i * 23) % 76) + (quiet ? 0 : sin(t * 2 + i) * 2.8));
      const my = round(255 - ph * (8 + surge * 10 + climax * 4));
      c.globalAlpha = sin(ph * PI) * (.68 + .25 * surge + .14 * climax);
      rect(c, mx, my, ph < .45 ? 2 : 1, 1, climax > .4 && i % 3 === 0 ? '#fff6d0' : '#f4fff8');
    }
    // 终章朝霞射瀑：潭口轻浮一弯柔润金霞彩虹雾气！
    if (climax > .08) {
      const pulse = quiet ? 1 : .88 + .12 * sin(t * 1.8);
      pixelGlow(c, 558, 250, 34, 14, '#ffe59450', 4, 1.5, climax * pulse);
      pixelGlow(c, 548, 246, 22, 10, '#ff9f8e34', 3, 1.5, climax * pulse);
      pixelGlow(c, 568, 248, 22, 10, '#92f0dc34', 3, 1.5, climax * pulse);
    }
    c.restore();
  }

  // 3) 竹亭暖窗、檐下悬灯、桥头木灯、左岸小灯与拱桥晓金波光
  function drawLanternGlows(c, folds, point, t, dawn, pavilionLit, bridgeGlowAt, climax, quiet) {
    const flick = quiet ? 1 : .91 + .07 * sin(t * 5.8) + .03 * cos(t * 9.3);
    const baseAmt = (pavilionLit ? 1.0 : .32) * (1.0 - .22 * dawn) * flick;

    // 亭内纸窗与檐下悬灯（随微风极轻微轻摆）
    const swing = quiet ? 0 : sin(t * 2.2) * 1.1;
    const [hx, hy, hs] = folds.pin('pavilion', streamX(620) + swing, streamY(422), point);
    const [wx, wy] = folds.pin('pavilion', streamX(456), streamY(466), point);
    if (hs > .18) {
      const a = smooth((hs - .18) / .5) * baseAmt;
      if (a > .02) {
        pixelGlow(c, hx, hy, 22, 22, '#ffae42b8', 5, 1.65, a);
        pixelGlow(c, hx, hy, 9, 9, '#fff2b0e0', 4, 1.4, a);
        pixelGlow(c, wx, wy, 44, 24, '#ffa43c78', 5, 1.6, a * .85);
      }
    }

    const [blx, bly, bls] = folds.pin('bridgeLampL', streamX(684), streamY(522), point);
    if (bls > .18) {
      const a = smooth((bls - .18) / .5) * (.68 + .32 * (pavilionLit ? 1 : .4)) * (1 - .20 * dawn) * flick;
      pixelGlow(c, blx, bly, 18, 18, '#ffab44ad', 5, 1.6, a);
      pixelGlow(c, blx, bly, 7, 7, '#fff2b2d8', 4, 1.35, a);
    }

    const [slx, sly, sls] = folds.pin('bankMidL', streamX(434), streamY(584), point);
    if (sls > .18) {
      const a = smooth((sls - .18) / .5) * (.64 + .36 * (pavilionLit ? 1 : .4)) * (1 - .20 * dawn) * flick;
      pixelGlow(c, slx, sly, 16, 16, '#ffa83ea8', 5, 1.6, a);
      pixelGlow(c, slx, sly, 6, 6, '#fff0a8d8', 4, 1.35, a);
    }

    // 轻触拱桥时沿朱栏掠过的暖金波光
    const dtBr = t - bridgeGlowAt;
    if (!quiet && dtBr >= 0 && dtBr < 1.8) {
      const p = dtBr / 1.8;
      const lx = 396 + p * 145;
      const ly = 304 + p * 44 - sin(p * PI) * 14;
      const [bx, by] = folds.pin('bridge', lx, ly, point);
      pixelGlow(c, bx, by, 28, 16, '#ffe088aa', 5, 1.5, sin(p * PI) * .9);
    }

    // 终章晓日照朱桥：沿拱桥脊线流淌柔和的金芒微光
    if (climax > .1) {
      const p = quiet ? .46 : (t * .22) % 1;
      const lx = 382 + p * 172;
      const ly = 294 + p * 56 - sin(p * PI) * 16;
      const [bx, by] = folds.pin('bridge', lx, ly, point);
      pixelGlow(c, bx, by, 26, 14, '#ffe59472', 4, 1.5, climax * sin(p * PI) * .78);
    }
  }

  // 4) 绛花树冠流光、春晓飘瓣花雨（落水点激起微澜闪点！）与谷间暖尘
  function drawCanopyAtmosphere(c, folds, point, t, dawn, focusHue, climax, quiet) {
    const [, , ts] = folds.pin('tree', streamX(1180), streamY(175), point);
    if (ts < .35) return;
    const vis = smooth((ts - .35) / .55);
    const boost = focusHue === 0 ? 1.45 : 1;
    c.save();

    // 树冠金粉微光（终章如金露满枝）
    const spVis = vis * (.26 + .64 * dawn + .32 * climax) * boost;
    for (const s of sparks) {
      const b = quiet ? .68 : .5 + .5 * sin(t * s.sp + s.ph);
      if (b < .44) continue;
      const [px, py] = folds.pin('tree', s.x, s.y, point);
      c.globalAlpha = clamp((b - .44) * 1.85 * spVis);
      dot(c, round(px), round(py), s.col, b > .80 ? 2 : 1);
    }

    // 春晓花雨（织锦点亮后，清晰轻盈的绛红落瓣随春风斜穿金光飘落溪谷，落水处泛起一圈纤细金涟！）
    const rainVis = max(smooth((dawn - .45) / .55) * .65, smooth(climax)) * vis;
    if (rainVis > .02) {
      const count = climax > .2 ? petalRain.length : 18;
      for (let i = 0; i < count; i++) {
        const p = petalRain[i];
        const u = quiet ? ((p.u + .25) % 1) : ((p.u + t * p.sp * (1 + .25 * climax)) % 1);
        const lx = p.sx + p.dx * u + sin(u * 9 + p.ph) * 13;
        const ly = p.sy + p.dy * u + cos(u * 6 + p.ph) * 6;
        const [px, py] = point(lx, ly, streamD(clamp(ly + 65, STREAM_BACK, STREAM_FRONT)));
        c.globalAlpha = sin(u * PI) * rainVis * (.86 + .14 * climax);
        const flip = quiet ? (i % 2 === 0) : sin(t * 5.8 + p.ph) > 0;
        rect(c, round(px), round(py), flip ? 3 : 2, flip ? 2 : 3, p.col);
        dot(c, round(px) + 1, round(py), '#ffe4ae', 1);
        // 落瓣触水刹那激起一缕微型银金水圈
        if (!quiet && climax > .2 && u > .88 && ly > 260 && ly < 410 && lx > 180 && lx < 620) {
          const rP = (u - .88) / .12;
          c.globalAlpha = (1 - rP) * climax * .55;
          c.strokeStyle = '#fff0ba';
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(round(px), round(py), round(2 + rP * 7), round(1 + rP * 3), 0, 0, tau);
          c.stroke();
        }
      }
    }

    // 谷间春风金尘
    if (!quiet) {
      for (const m of motes) {
        const b = .5 + .5 * sin(t * 1.4 + m.ph);
        if (b < .30) continue;
        const lx = 135 + ((m.x - 135 + t * m.vx) % 700 + 700) % 700;
        const ly = m.y + sin(t * .9 + m.ph) * 6;
        const [px, py] = point(lx, ly, streamD(ly));
        c.globalAlpha = clamp((b - .30) * (.30 + .38 * dawn + .30 * climax) * vis);
        dot(c, round(px), round(py), m.col, m.r);
      }
    }
    c.restore();
  }

  return { drawBackdrop, drawSky, drawWaterfallLive, drawLanternGlows, drawCanopyAtmosphere };
}
