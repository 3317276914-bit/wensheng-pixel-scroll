'use strict';
// 卷三《浣花春晓》天幕朝霞、晨曦斜光、白鹭飞渡、飞瀑活沫与灯笼暖晕层。
// 全部坐标基于 1672×941 原画到 960×540 的唯一映射，严格随开卷折页与视差联动。
function createStreamDawn(pieces) {
  const rng = createRng(7031);
  // 谷口朝霞中飘游的 5 只像素白鹭（三段完成后掠过远山金岚）
  const egrets = Array.from({ length: 5 }, (_, i) => ({
    ox: -i * 22 - (i % 2) * 7,
    oy: i * 5 - 8 + (i === 2 ? -5 : 0),
    phase: i * 1.15,
    span: i === 0 ? 5.2 : 4.2 + (i % 2) * .7
  }));

  // 绛花树冠与溪谷漂浮的春晨光尘与落瓣微粒
  const sparks = Array.from({ length: 34 }, () => ({
    x: rng.R(505, 815),
    y: rng.R(30, 168),
    ph: rng.R(0, tau),
    sp: rng.R(1.2, 2.8),
    col: rng.pick(['#ffe9a6', '#ffd27a', '#ff9f86', '#fff6cf'])
  }));

  const motes = Array.from({ length: 28 }, () => ({
    x: rng.R(135, 835),
    y: rng.R(120, 415),
    ph: rng.R(0, tau),
    vx: rng.R(-5.5, -2.0),
    vy: rng.R(-1.6, 1.4),
    r: rng.rand() < .35 ? 2 : 1,
    col: rng.pick(['#ffebb8', '#ffe099', '#d2f4e2', '#ffb89e'])
  }));

  // 瀑布动态水丝与底部翻涌水雾粒子
  const falls = Array.from({ length: 26 }, () => {
    const tier = rng.rand() < .42 ? 0 : 1;
    return {
      tier,
      x: tier === 0 ? rng.R(554, 594) : rng.R(520, 588),
      y0: tier === 0 ? 156 : 206,
      h: tier === 0 ? 44 : 48,
      u: rng.rand(),
      sp: rng.R(.65, 1.18),
      len: rng.R(5, 13)
    };
  });

  // 1) 卷外无限深青天幕 + 实绘远山朝霞 skyBg（微明 cool → 晓日 day）+ 晨曦斜光 + 金边祥云 + 白鹭
  function drawSky(c, X, Y, point, dawn, t, opening, quiet, study) {
    // 无限宽高深青渐变底，首尾严接 cfg.bg (#081a22)，确保竖屏手机/超宽屏/±15° 视差零断层
    const g = c.createLinearGradient(0, Y - 240, 0, Y + 580);
    g.addColorStop(0, '#081a22');
    g.addColorStop(.28, dawn > .5 ? '#102c36' : '#0b202b');
    g.addColorStop(.52, dawn > .5 ? '#1a3b44' : '#122b36');
    g.addColorStop(.68, '#091b24');
    g.addColorStop(1, '#081a22');
    c.fillStyle = g;
    c.fillRect(X - 1440, Y - 1400, 2880, 3200);

    // 远山朝霞层随最远景深微移，水平满幅铺展（消除左右 35px 与顶部 10px 暗边！）
    const [sx, sy] = point(480, 110, -1.25);
    const dx = sx - X, dy = sy - (Y + 110);

    c.save();
    c.translate(X - 480 + dx, Y + dy);
    const sky = pieces.skyBg;
    if (sky) {
      c.imageSmoothingEnabled = true;
      const drawBox = [-28, -8, 1016, sky.box[3] + 18];
      if (sky.cool && dawn < .999) {
        c.drawImage(sky.cool, ...drawBox);
        if (dawn > .002) {
          c.save();
          c.globalAlpha = dawn;
          c.drawImage(sky.day, ...drawBox);
          c.restore();
        }
      } else {
        c.drawImage(sky.day, ...drawBox);
      }
      // 竖屏顶部柔和过渡罩，使远天上沿自然融入长竖屏夜青底色
      if (Y > 40) {
        const topFade = c.createLinearGradient(0, -12, 0, 44);
        topFade.addColorStop(0, '#081a22');
        topFade.addColorStop(1, 'rgba(8,26,34,0)');
        c.fillStyle = topFade;
        c.fillRect(-32, -14, 1024, 58);
      }
    }

    // 谷口朝霞呼吸光轮与斜射晨曦（三段织锦点亮后金色光束洒落山岚！）
    const breath = quiet ? 1 : .92 + .08 * sin(t * .9);
    const sunVis = smooth(opening / .65);
    if (sunVis > .01) {
      const sunAmt = (.26 + .74 * dawn) * breath * sunVis;
      pixelGlow(c, 456, 116, 195, 76, '#ffcf7d52', 7, 1.55, sunAmt);
      pixelGlow(c, 456, 122, 92, 42, '#fff0ba70', 6, 1.45, sunAmt * .92);

      // 4 道轻盈斜射晨光柱（像素风柔和透明光带，不糊画面）
      if (dawn > .08) {
        c.save();
        c.globalCompositeOperation = 'screen';
        for (const [bx, w, a] of [[422, 34, .095], [462, 44, .115], [508, 28, .08], [380, 24, .065]]) {
          const sway = quiet ? 0 : sin(t * .55 + bx * .02) * 5;
          const beam = c.createLinearGradient(bx, 68, bx - 95, 224);
          beam.addColorStop(0, `rgba(255,232,162,${(a * dawn * breath * sunVis).toFixed(4)})`);
          beam.addColorStop(.65, `rgba(255,212,132,${(a * .45 * dawn * breath * sunVis).toFixed(4)})`);
          beam.addColorStop(1, 'rgba(255,212,132,0)');
          c.fillStyle = beam;
          c.beginPath();
          c.moveTo(bx - w * .38 + sway, 68);
          c.lineTo(bx + w * .38 + sway, 68);
          c.lineTo(bx - 64 + w * .85 + sway * .5, 226);
          c.lineTo(bx - 122 - w * .35 + sway * .5, 226);
          c.closePath();
          c.fill();
        }
        c.restore();
      }
    }

    // 远山飞渡像素白鹭（织锦初成后自右向左悠然掠过晨雾山口）
    if (opening > .55 && dawn > .25 && !study) {
      const eVis = smooth((dawn - .25) / .55) * smooth((opening - .55) / .45);
      const u = quiet ? .46 : ((t * .026) % 1.38) - .18;
      if (u > -.1 && u < 1.12) {
        const bx = 665 - u * 430;
        const by = 114 - sin(clamp(u) * PI) * 24;
        c.save();
        c.globalAlpha = eVis * smooth(clamp((u + .08) / .16)) * smooth(clamp((1.10 - u) / .18));
        for (const eg of egrets) {
          const ex = round(bx + eg.ox), ey = round(by + eg.oy + (quiet ? 0 : sin(t * 2.2 + eg.phase) * 1.8));
          const flap = quiet ? 1 : round(sin(t * 5.6 + eg.phase) * 2.1);
          const sp = round(eg.span);
          path(c, [ex - sp, ey - flap, ex - 1, ey, ex + sp, ey - flap], '#fff8e2', 1.4);
          dot(c, ex, ey, '#ffe5a0', 1);
          dot(c, ex - 1, ey + 1, '#58787c', 1);
        }
        c.restore();
      }
    }
    c.restore();

    // 卷外左右描金祥云（轻缓呼吸悬浮，仅在 3D 展卷后浮现，不干扰 2D 研习观锦）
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

  // 2) 三级飞瀑动态像素流丝与潭口白沫（附着在 waterfall 折页坐标系内）
  function drawWaterfallLive(c, t, dawn, quiet) {
    c.save();
    for (const f of falls) {
      const p = quiet ? f.u : (f.u + t * f.sp) % 1;
      const y = round(f.y0 + p * f.h);
      const a = sin(p * PI) * (.42 + .22 * dawn);
      if (a < .06) continue;
      c.globalAlpha = a;
      rect(c, round(f.x), y, 1.5, round(f.len), p > .72 ? '#ffffff' : '#dffbf4');
    }
    // 落潭水花翻涌微粒
    for (let i = 0; i < 12; i++) {
      const ph = quiet ? i * .5 : (t * 1.65 + i * .43) % 1;
      const mx = round(522 + ((i * 23) % 72) + (quiet ? 0 : sin(t * 2 + i) * 2.5));
      const my = round(254 - ph * 8);
      c.globalAlpha = sin(ph * PI) * .68;
      rect(c, mx, my, ph < .45 ? 2 : 1, 1, '#f4fff8');
    }
    c.restore();
  }

  // 3) 竹亭暖窗、檐下悬灯、桥头木灯与左岸小灯（严格绑定折页，支持点击竹亭切换明暗！）
  function drawLanternGlows(c, folds, point, t, dawn, pavilionLit, quiet) {
    const flick = quiet ? 1 : .91 + .07 * sin(t * 5.8) + .03 * cos(t * 9.3);
    // 微明时灯火最暖最醒目，晓日渐明后仍留温柔暖意；点击竹亭可在柔和↔明亮间切换
    const baseAmt = (pavilionLit ? 1.0 : .32) * (1.0 - .32 * dawn) * flick;

    // 亭内纸窗与檐下悬灯（绑定 pavilion 折页）
    const [hx, hy, hs] = folds.pin('pavilion', streamX(620), streamY(422), point);
    const [wx, wy] = folds.pin('pavilion', streamX(456), streamY(466), point);
    if (hs > .18) {
      const a = smooth((hs - .18) / .5) * baseAmt;
      if (a > .02) {
        pixelGlow(c, hx, hy, 22, 22, '#ffae42b8', 5, 1.65, a);
        pixelGlow(c, hx, hy, 9, 9, '#fff2b0e0', 4, 1.4, a);
        pixelGlow(c, wx, wy, 44, 24, '#ffa43c78', 5, 1.6, a * .85);
      }
    }

    // 桥头临溪木灯（绑定 bridgeLampL 折页）
    const [blx, bly, bls] = folds.pin('bridgeLampL', streamX(684), streamY(522), point);
    if (bls > .18) {
      const a = smooth((bls - .18) / .5) * (.68 + .32 * (pavilionLit ? 1 : .4)) * (1 - .28 * dawn) * flick;
      pixelGlow(c, blx, bly, 18, 18, '#ffab44ad', 5, 1.6, a);
      pixelGlow(c, blx, bly, 7, 7, '#fff2b2d8', 4, 1.35, a);
    }

    // 左岸石畔小灯（绑定 bankMidL 折页）
    const [slx, sly, sls] = folds.pin('bankMidL', streamX(434), streamY(584), point);
    if (sls > .18) {
      const a = smooth((sls - .18) / .5) * (.64 + .36 * (pavilionLit ? 1 : .4)) * (1 - .28 * dawn) * flick;
      pixelGlow(c, slx, sly, 16, 16, '#ffa83ea8', 5, 1.6, a);
      pixelGlow(c, slx, sly, 6, 6, '#fff0a8d8', 4, 1.35, a);
    }
  }

  // 4) 绛花树冠流光点睛与春溪浮尘
  function drawCanopyAtmosphere(c, folds, point, t, dawn, focusHue, quiet) {
    const [, , ts] = folds.pin('tree', streamX(1180), streamY(175), point);
    if (ts < .35) return;
    const vis = smooth((ts - .35) / .55);
    const boost = focusHue === 0 ? 1.45 : 1;
    c.save();
    // 树冠金粉微光（点亮织锦后愈加晶莹）
    const spVis = vis * (.28 + .72 * dawn) * boost;
    for (const s of sparks) {
      const b = quiet ? .65 : .5 + .5 * sin(t * s.sp + s.ph);
      if (b < .48) continue;
      const [px, py] = folds.pin('tree', s.x, s.y, point);
      c.globalAlpha = clamp((b - .48) * 1.85 * spVis);
      dot(c, round(px), round(py), s.col, b > .84 ? 2 : 1);
    }
    // 谷间春风暖尘
    if (!quiet) {
      for (const m of motes) {
        const b = .5 + .5 * sin(t * 1.4 + m.ph);
        if (b < .32) continue;
        const lx = 135 + ((m.x - 135 + t * m.vx) % 700 + 700) % 700;
        const ly = m.y + sin(t * .9 + m.ph) * 6;
        const [px, py] = point(lx, ly, streamD(ly));
        c.globalAlpha = clamp((b - .32) * (.32 + .42 * dawn) * vis);
        dot(c, round(px), round(py), m.col, m.r);
      }
    }
    c.restore();
  }

  return { drawSky, drawWaterfallLive, drawLanternGlows, drawCanopyAtmosphere };
}
