'use strict';
// 卷三《浣花春晓》终章大演出引擎 · 「濯锦成霞 · 锦江春晓」（对齐卷一 createStarFinale 五幕电影级演出标准）。
// 三段落花织锦大成后，自动开启 16 秒多幕电影运镜奇观并优雅收束为永久活态春晓盛景（减弱动态与导出直达巅峰静帧）：
//   第一幕 (0.0s–3.4s)「推镜醒溪 · 晓日出岫」：镜头轻推入谷并右摇聚焦浣锦石台与三级飞瀑，1.6px 像素朝阳携流云自山口缓升；
//   第二幕 (1.8s–7.4s)「仰镜拉远 · 浮锦出云」：镜头舒展拉远并仰镜托升天幕（对齐卷一 framing 运镜），轻透三维《落花流水锦》在晓雾中逐列舒展；
//   第三幕 (5.2s–12.4s)「横摇凌霄 · 瑞鹤振翼」：双瑞鹤四帧真振翼+滑翔交替破云入画（左鹤衔活态布浪红锦、右鹤异相舒翼），融于半透山岚薄云；
//   第四幕 (7.4s–16.0s+)「归幅长明 · 锦鲤虹瀑」：清潭双鲤跃水溅珠、飞瀑朝霞虹拱、实时天水倒影与五音余韵长明，镜头缓落全景交还零偏差交互。
function createStreamFinale(pieces) {
  const S = (a, b, t) => smooth((t - a) / (b - a));
  const mix = (a, b, u) => a + (b - a) * u;
  const pulse = (t, u, w) => Math.exp(-(((t - u) / w) ** 2));

  // 不等距三次 Hermite 曲线（对齐卷一 travel()：起落平稳、转折自然、无机械匀速感）
  function travel(t, A) {
    if (t <= A[0]) return A[1];
    function m(i) {
      if (i === 0 || i >= A.length - 2) return 0;
      const u = (A[i + 1] - A[i - 1]) / (A[i] - A[i - 2]);
      const v = (A[i + 3] - A[i + 1]) / (A[i + 2] - A[i]);
      return u * v <= 0 ? 0 : 2 * u * v / (u + v);
    }
    for (let i = 0; i < A.length - 2; i += 2) {
      if (t <= A[i + 2]) {
        const d = A[i + 2] - A[i], u = (t - A[i]) / d;
        return mix(A[i + 1], A[i + 3], smooth(u)) + u * (1 - u) * d * ((1 - u) * m(i) - u * m(i + 2));
      }
    }
    return A[A.length - 1];
  }

  // ==================== 0. 终章电影级四段运镜（推镜 → 仰镜拉远 → 广角横移 → 缓落归位） ====================
  const NEUTRAL_CAM = { active: false, zoom: 1, panX: 0, panY: 0, yawPan: 0, pitchPan: 0 };

  function cameraTransform(opening, study, quiet) {
    if (state.t < 0 || state.quiet || quiet || study || opening < .88) return NEUTRAL_CAM;
    const t = state.t;
    if (t >= 16.05) return NEUTRAL_CAM;
    // 在首尾 0.45s 内自然包络，避免切镜突兀，同时在 16.0s 严格归零以保证 5 枚交互锚点 0px 偏差！
    const env = S(0, .55, t) * (1 - S(15.2, 16.05, t));
    if (env <= .001) return NEUTRAL_CAM;

    // 1) 推拉变焦：0→3.2s 缓推至 1.10× 聚焦溪谷浣锦；3.2→7.4s 舒展拉远至 0.87× 开阔天穹；12.2→16.0s 归位 1.00×
    const zoom = 1 + (travel(t, [0, 1.00, 3.2, 1.10, 7.2, 0.87, 11.8, 0.90, 15.8, 1.00]) - 1) * env;
    // 2) 横向移镜：先右倾贴近飞瀑与浣锦台，再随天际浮锦自右向左舒展而横移，复而右移凝望双鹤振翼
    const panX = travel(t, [0, 0, 3.2, -34, 7.4, 16, 11.8, -10, 15.8, 0]) * env;
    // 3) 仰俯摇镜：3.2→12.2s 将画卷优雅下沉 ~54px，在竹亭与红花树冠之上敞开宽阔春晓天穹！
    const panY = travel(t, [0, 0, 3.0, -14, 7.2, 54, 11.8, 44, 15.8, 0]) * env;
    // 4) 真实 3D 视差摆镜：前中后景按真实景深 d 错位滑移，立体纵深一览无余
    const yawPan = travel(t, [0, 0, 3.2, .56, 7.4, -.56, 11.8, .34, 15.8, 0]) * env;
    const pitchPan = travel(t, [0, 0, 3.0, -.30, 7.2, .74, 11.8, .44, 15.8, 0]) * env;

    const active = abs(zoom - 1) > 1e-4 || abs(panX) > .05 || abs(panY) > .05 || abs(yawPan) > 1e-4 || abs(pitchPan) > 1e-4;
    return active ? { active: true, zoom, panX, panY, yawPan, pitchPan } : NEUTRAL_CAM;
  }

  // ==================== 1. 山口真像素初升朝阳（对齐卷一 makePassMoon 的 1.6px 像素格与有序抖动！） ====================
  function makePassSun() {
    const cell = 1.6, r = 21;
    const disc = sheet(2 * r + 1, 2 * r + 1);
    const corona = sheet(181, 141);
    const tones = ['#f2824c', '#ff9e58', '#ffba68', '#ffd27e', '#ffe498', '#fff1b8', '#fff9d8'];
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = hypot(x, y);
        if (d > r + .35) continue;
        const rim = clamp(1 - d / r);
        const raw = 2.2 + 4.4 * (rim ** .55) + (BAYER[(x & 3) + 4 * (y & 3)] - 7.5) / 28;
        disc.fillStyle = tones[clamp(round(raw), 0, tones.length - 1)];
        disc.fillRect(x + r, y + r, 1, 1);
      }
    }
    for (let y = -70; y <= 70; y++) {
      for (let x = -90; x <= 90; x++) {
        const d = hypot(x, y), ell = hypot(x * .72, y * 1.05);
        const ray = max(0, d - r);
        const a = .28 * (S(76, 18, ell) ** 2) + .36 * Math.exp(-.14 * ray);
        const step = floor(18 * a + (BAYER[(x & 3) + 4 * (y & 3)] + .5) / 16);
        if (!step) continue;
        corona.fillStyle = ray < 4 ? '#ffe49e' : ray < 18 ? '#ffbe6e' : '#f28b5e';
        corona.globalAlpha = step / 18;
        corona.fillRect(x + 90, y + 70, 1, 1);
      }
    }

    const w = 240, h = 68;
    const rng = createRng(3091);
    function makeWisp(pattern, warm) {
      const c = sheet(w, h);
      for (const [u, v, len, dep] of pattern) {
        for (let x = -len; x <= len; x++) {
          const env = 1 - (x / len) ** 2;
          const ht = round(dep * env * (.45 + .55 * sin(x * .16 + u) ** 2));
          if (!ht) continue;
          const ix = (u + x + w) % w;
          const iy = round(v + sin(x * .07 + v) * 1.1);
          c.globalAlpha = warm ? .54 : .46;
          c.fillStyle = warm ? '#b86464' : '#6e7b88';
          c.fillRect(ix, iy - ht + 1, 1, ht);
          c.globalAlpha = .42 + .42 * env;
          c.fillStyle = warm ? '#ffda92' : '#f5c288';
          c.fillRect(ix, iy - ht, 1, 1);
          if (rng.rand() < .35) {
            c.globalAlpha = .32;
            c.fillStyle = '#fff0be';
            c.fillRect(ix, iy - ht - 1, 1, 1);
          }
        }
      }
      return c.canvas;
    }
    const farWisp = makeWisp([[30, 18, 44, 3], [116, 26, 52, 4], [198, 22, 38, 3]], false);
    const nearWisp = makeWisp([[54, 42, 58, 4], [150, 48, 62, 5], [220, 38, 36, 3]], true);
    const veil = sheet(w, h);
    const mask = veil.createLinearGradient(0, 0, w, 0);
    for (const [p, a] of [[0, 0], [.14, 0], [.35, .75], [.5, 1], [.65, .75], [.86, 0], [1, 0]]) {
      mask.addColorStop(p, `rgba(255,255,255,${a})`);
    }
    function drawWispLayer(ctx, img, drift, alpha) {
      const x = round(drift) % w;
      veil.clearRect(0, 0, w, h);
      veil.drawImage(img, -x, 0);
      veil.drawImage(img, w - x, 0);
      veil.save();
      veil.globalCompositeOperation = 'destination-in';
      veil.fillStyle = mask;
      veil.fillRect(0, 0, w, h);
      veil.restore();
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.drawImage(veil.canvas, -w / 2, -26, w, h);
      ctx.restore();
    }

    return (ctx, t, sunY, vis, quiet) => {
      if (vis <= .005) return;
      const sx = 456, sy = sunY;
      ctx.save();
      ctx.globalAlpha *= vis;
      ctx.imageSmoothingEnabled = false;
      ctx.translate(sx, sy);
      ctx.scale(cell, cell);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(corona.canvas, -90.5, -70.5);
      ctx.restore();
      drawWispLayer(ctx, farWisp, quiet ? 14 : t * 2.1, .62);
      ctx.drawImage(disc.canvas, -r - .5, -r - .5);
      drawWispLayer(ctx, nearWisp, quiet ? 42 : t * 3.8, .54);
      ctx.restore();

      const ringA = vis * S(3.2, 6.8, t);
      if (ringA > .01) {
        const rot = quiet ? .18 : t * .055;
        ctx.save();
        ctx.globalAlpha *= ringA * .26;
        ctx.strokeStyle = '#ffebb0';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy, 46, 0, tau);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const a = rot - PI / 2 + i * tau / 5;
          line(ctx, round(sx + cos(a) * 38), round(sy + sin(a) * 38),
            round(sx + cos(a) * 62), round(sy + sin(a) * 48), '#fff2bf', 1);
        }
        ctx.restore();
      }
    };
  }

  // ==================== 2. 远山流霞云海（后层主云海 + 前层轻纱雾霭，令浮锦与瑞鹤真正融于云气之中！） ====================
  function makeCloudSea() {
    const w = 1040, h = 84;
    const rng = createRng(5203);
    function buildBand(seed, warmTint, airy = false) {
      const c = sheet(w, h);
      const blobs = Array.from({ length: airy ? 18 : 24 }, (_, i) => [
        (i * (airy ? 58 : 44) + rng.R(-16, 16) + w) % w,
        rng.R(22, 56),
        rng.R(airy ? 46 : 36, airy ? 92 : 78),
        rng.R(airy ? 7 : 8, airy ? 15 : 20)
      ]);
      for (const [cx, cy, rx, ry] of blobs) {
        for (let dx = -round(rx); dx <= round(rx); dx += 2) {
          const u = dx / rx;
          const env = sqrt(max(0, 1 - u * u));
          const ht = round(ry * env * (.65 + .35 * sin(dx * .12 + seed)));
          if (ht < 2) continue;
          const x = (round(cx + dx) + w) % w;
          const top = round(cy - ht * .6);
          c.globalAlpha = (airy ? .24 : .34) * env;
          c.fillStyle = warmTint ? '#6c5a6c' : '#2f505c';
          c.fillRect(x, top + 2, 2, ht);
          c.globalAlpha = (airy ? .34 : .46) * env;
          c.fillStyle = warmTint ? '#efb086' : '#96c2b6';
          c.fillRect(x, top, 2, max(1, round(ht * .42)));
          c.globalAlpha = (airy ? .48 : .62) * env;
          c.fillStyle = warmTint ? '#ffe6ac' : '#e8f0d0';
          c.fillRect(x, top, 2, 1);
        }
      }
      return c.canvas;
    }
    const upper = buildBand(1.3, true, false);
    const lower = buildBand(4.7, false, false);
    const frontVeil = buildBand(8.9, true, true);

    return {
      back(ctx, t, vis, quiet) {
        if (vis <= .01) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const d1 = quiet ? 0 : (t * 8.5) % w;
        const d2 = quiet ? 180 : (t * 14.0) % w;
        // 三联无缝横铺 (-w, 0, +w)，确保仰镜拉远 0.87× 时云海直抵屏幕最边缘零断层！
        ctx.globalAlpha = vis * .42;
        for (const ox of [-w, 0, w]) ctx.drawImage(upper, ox - d1, 108);
        ctx.globalAlpha = vis * .36;
        for (const ox of [-w, 0, w]) ctx.drawImage(lower, ox - d2, 146);
        ctx.restore();
      },
      // 前层半透流霞薄纱：轻掠浮锦下缘与瑞鹤下翼，彻底消除“贴纸漂浮感”（对齐卷一 mist.veil！）
      front(ctx, t, vis, quiet) {
        if (vis <= .01) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const d3 = quiet ? 90 : (t * 17.5) % w;
        const d4 = (d3 + 420) % w;
        ctx.globalAlpha = vis * .36;
        for (const ox of [-w, 0, w]) ctx.drawImage(frontVeil, ox - d3, 104);
        ctx.globalAlpha = vis * .22;
        for (const ox of [-w, 0, w]) ctx.drawImage(frontVeil, ox - d4, 72);
        ctx.restore();
      }
    };
  }

  // ==================== 3. 轻透如雾的实绘真像素三维《落花流水锦》天际浮锦（降透明度 + 雾化边缘融入晓霞！） ====================
  let silkBuf = null, silkKey = '', silkFeather = null;
  function drawSkySilk(ctx, t, reveal, vis, quiet) {
    const sp = pieces?.skySilk;
    if (!sp?.day || vis <= .005 || reveal <= .005) return;
    const sw = sp.day.width, sh = sp.day.height; // 420x114
    const padY = 14, bw = sw, bh = sh + padY * 2;
    if (!silkBuf) {
      silkBuf = sheet(bw, bh);
      silkBuf.imageSmoothingEnabled = false;
      // 柔和两端与下沿雾气遮罩：令浮锦两端羽化没入晓云、下沿轻融山岚
      silkFeather = sheet(bw, bh);
      const hg = silkFeather.createLinearGradient(0, 0, bw, 0);
      hg.addColorStop(0, 'rgba(255,255,255,0.10)');
      hg.addColorStop(.12, 'rgba(255,255,255,0.92)');
      hg.addColorStop(.86, 'rgba(255,255,255,0.96)');
      hg.addColorStop(1, 'rgba(255,255,255,0.14)');
      silkFeather.fillStyle = hg;
      silkFeather.fillRect(0, 0, bw, bh);
      silkFeather.globalCompositeOperation = 'destination-in';
      const vg = silkFeather.createLinearGradient(0, 0, 0, bh);
      vg.addColorStop(0, 'rgba(255,255,255,0.88)');
      vg.addColorStop(.68, 'rgba(255,255,255,1)');
      vg.addColorStop(.92, 'rgba(255,255,255,0.58)');
      vg.addColorStop(1, 'rgba(255,255,255,0.15)');
      silkFeather.fillStyle = vg;
      silkFeather.fillRect(0, 0, bw, bh);
    }
    const step = quiet ? 0 : floor(t * 12);
    const key = `${step}|${round(reveal * 36)}`;
    if (key !== silkKey) {
      silkKey = key;
      const b = silkBuf;
      b.clearRect(0, 0, bw, bh);
      const flow = quiet ? 0 : t * 2.15;
      const visCols = round(sw * reveal);
      const startCol = sw - visCols;
      for (let x = startCol; x < sw; x += 4) {
        const u = x / sw;
        const wStrip = min(4, sw - x);
        const edgeFade = reveal < .99 ? clamp((x - startCol) / 42) : 1;
        const waveY = sin(u * 7.2 - flow) * (5.4 * sin(u * PI)) + cos(u * 3.8 + flow * .6) * 2.3;
        b.globalAlpha = edgeFade;
        b.drawImage(sp.day, x, 0, wStrip, sh, x, round(padY + waveY), wStrip, sh);
        const sheen = pulse((u - ((quiet ? .42 : (t * .16) % 1.4) - .2)), 0, .065);
        if (sheen > .12 && edgeFade > .2) {
          b.save();
          b.globalCompositeOperation = 'source-atop';
          b.globalAlpha = sheen * .34 * edgeFade;
          b.fillStyle = '#fff2ba';
          b.fillRect(x, 0, wStrip, bh);
          b.restore();
        }
      }
      // 柔和两端与下缘雾隐，消除硬贴感
      b.save();
      b.globalCompositeOperation = 'destination-in';
      b.drawImage(silkFeather.canvas, 0, 0);
      b.restore();
      b.globalAlpha = 1;
    }

    const drawW = 446, drawH = round(drawW * bh / bw);
    const dx = 216, dy = 24;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // 克制的暖金晓霞背光
    pixelGlow(ctx, 444, 86, 205, 44, '#ffcf761c', 5, 1.5, vis * reveal);
    // 进一步降低透明度至 ~0.48（轻纱云锦隐现晓岚，柔和通透不抢前景溪谷与红花！）
    const breath = quiet ? 1 : .95 + .05 * sin(t * 1.15);
    ctx.globalAlpha *= vis * .48 * breath;
    ctx.drawImage(silkBuf.canvas, dx, dy, drawW, drawH);

    // 舒展前沿的金粉织丝微芒
    if (!quiet && reveal > .04 && reveal < .98) {
      const frontX = dx + drawW * (1 - reveal);
      for (let i = 0; i < 12; i++) {
        const ang = i * 1.9 + t * 5.2;
        const px = round(frontX + sin(ang) * 14);
        const py = round(dy + drawH * .48 + cos(ang * 1.3) * 26);
        ctx.globalAlpha = vis * (.42 + .42 * sin(ang * 2));
        dot(ctx, px, py, i % 3 === 0 ? '#fffce0' : i % 2 ? '#ffd97e' : '#ff8c7a', i % 3 === 0 ? 2 : 1);
      }
    }
    ctx.restore();
  }

  // ==================== 4. 真振翼·滑翔双瑞鹤（4 帧骨架配准振翼周期 + 气动升沉 + 活态布浪衔锦 + 半透薄雾质感！） ====================
  // 真实丹顶鹤挥翼 6 步循环：高举(0) → 中翼下扑(1) → 水平发力(3) → 深扑低谷(2) → 水平回收(3) → 中翼抬升(1)
  const FLAP_SEQ = [0, 1, 3, 2, 3, 1];
  const lastCraneInfo = { frameL: 3, frameR: 3, modeL: 'idle', modeR: 'idle' };

  const cranePetals = Array.from({ length: 16 }, (_, i) => ({
    side: i < 8 ? 0 : 1,
    u: (i % 8) / 8,
    ox: (i % 3 - 1) * 16,
    oy: ((i * 7) % 22) - 10,
    ph: i * 1.37,
    col: i % 3 === 0 ? '#ffe59c' : i % 2 ? '#ef5452' : '#fff6d0'
  }));

  // 计算每只仙鹤此刻的真实拍翼帧、跨帧柔化权重、气动升沉位移与滑翔态
  function wingCycle(t, enterAt, phaseOffset, quiet) {
    if (quiet) {
      // 静态/导出帧展现一鹤高举振翼、一鹤展翼滑翔的错落动势！
      const f = phaseOffset < 1 ? 0 : 3;
      return { fA: f, fB: f, blend: 0, liftY: 0, mode: f === 0 ? 'flap' : 'glide' };
    }
    const elapsed = max(0, t - enterAt);
    // 入画爬升阶段（前 4.6 秒）：连续稳健振翼爬升（约 0.96 拍/秒，浑厚从容的仙鹤节律！）
    // 升空巡游阶段（4.6 秒之后）：每 4.6 秒循环 = 2.9 秒三次深沉振翼 + 1.7 秒优雅水平滑翔（双鹤错相交替，时刻灵动！）
    const cruising = elapsed > 4.6;
    const localT = (elapsed + phaseOffset) % 4.6;
    const gliding = cruising && localT >= 2.9;
    if (gliding) {
      // 从最后一拍柔和过渡到水平滑翔帧 (crane3)
      const gIn = clamp((localT - 2.9) / .24);
      const gOut = clamp((4.6 - localT) / .24);
      const hold = min(gIn, gOut);
      const gentleThermal = sin((localT - 2.9) * 1.7 + phaseOffset) * 2.2;
      return {
        fA: 3,
        fB: gIn < 1 ? 1 : 0,
        blend: (1 - hold) * .45,
        liftY: gentleThermal,
        mode: 'glide'
      };
    }
    // 真实振翼：6 步全弧挥翼（高举→中扑→平推→深扑→平抬→中抬）
    const beatSpeed = cruising ? (3 / 2.9) : .96;
    const cyclePos = (cruising ? localT : elapsed + phaseOffset * .42) * beatSpeed;
    const stepF = (cyclePos % 1) * FLAP_SEQ.length;
    const idxA = floor(stepF) % FLAP_SEQ.length;
    const idxB = (idxA + 1) % FLAP_SEQ.length;
    const frac = stepF - floor(stepF);
    // 仅在帧末 26% 轻柔跨帧过渡，既保像素清晰利落又杜绝生硬卡顿！
    const blend = frac > .74 ? (frac - .74) / .26 : 0;
    // 真实气动反作用力：下扑 (step 1..3) 时身体轻盈托升，上抬蓄力 (step 4..0) 时略微沉身蓄势！
    const liftY = -sin((cyclePos % 1) * tau - .65) * 4.2;
    return { fA: FLAP_SEQ[idxA], fB: FLAP_SEQ[idxB], blend, liftY, mode: 'flap' };
  }

  // 左鹤喙尖实时布浪红锦飘带（严格锁死于 crane.spec.beak 坐标，零脱节！）
  function drawBeakRibbon(ctx, bx, by, t, alpha, quiet) {
    if (alpha <= .01) return;
    const segs = 22;
    const topPts = [], botPts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const len = u * 54;
      const wave = quiet
        ? sin(u * 6.4) * (2.6 * u)
        : sin(u * 7.8 - t * 6.2) * (1.4 + 4.8 * u) + cos(u * 4.1 - t * 3.5) * (1.6 * u);
      const droop = u * u * 11.5;
      const x = bx - len;
      const y = by + 1.2 + droop + wave;
      const halfW = mix(1.4, 3.2, sin(min(1, u * 1.15) * PI * .72)) * (u > .86 ? (1 - (u - .86) / .14 * .6) : 1);
      topPts.push([x, y - halfW]);
      botPts.push([x, y + halfW]);
    }
    ctx.save();
    ctx.globalAlpha = alpha * .86;
    ctx.fillStyle = '#c83440';
    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i <= segs; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
    for (let i = segs; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
    ctx.closePath();
    ctx.fill();

    // 锦带上下金线滚边与细碎晓金点纹
    ctx.strokeStyle = '#ffdf8c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    topPts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.globalAlpha = alpha * .62;
    ctx.beginPath();
    botPts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.restore();
  }

  function drawOneCrane(ctx, frames, cfg, t, vis, quiet) {
    const lit = S(cfg.enterAt, cfg.enterAt + 2.6, t);
    if (lit <= .005) return 0;

    // 1) 三次 Hermite 飞行轨迹 + 盘旋滑翔微弧 + 速度切向俯仰角
    const posAt = tt => {
      const px = travel(tt, cfg.pathX) + (quiet ? 0 : sin(tt * cfg.orbitFreq + cfg.orbitPh) * 14);
      const py = travel(tt, cfg.pathY) + (quiet ? 0 : cos(tt * cfg.orbitFreq * 1.45 + cfg.orbitPh) * 6.5);
      return [px, py];
    };
    const [cx, cyBase] = posAt(t);
    const [nx, ny] = posAt(t + .12);
    const vx = (nx - cx) / .12, vy = (ny - cyBase) / .12;

    const wing = wingCycle(t, cfg.enterAt, cfg.phaseOffset, quiet);
    if (cfg.dir > 0) {
      lastCraneInfo.frameL = wing.fA;
      lastCraneInfo.modeL = wing.mode;
    } else {
      lastCraneInfo.frameR = wing.fA;
      lastCraneInfo.modeR = wing.mode;
    }

    const cy = cyBase + wing.liftY;
    const scale = mix(cfg.scaleStart, cfg.scaleEnd, S(cfg.enterAt, cfg.enterAt + 4.8, t));
    // 爬升抬头、平飞舒展的真实俯仰角（限制在自然优雅的 ±0.24 rad）
    const speed = hypot(vx, vy);
    const targetPitch = quiet ? cfg.quietPitch : (speed > 2 ? clamp(atan2(vy, max(16, abs(vx))) * .68, -.24, .18) : 0);
    const flapPitch = quiet ? 0 : (wing.mode === 'flap' ? (wing.liftY * -.009) : sin(t * 1.3 + cfg.phaseOffset) * .022);
    const pitch = targetPitch + flapPitch;

    const spA = frames[wing.fA], spB = frames[wing.fB];
    const piv = spA.spec.pivot || [84, 78];
    const beak = spA.spec.beak || [143, 77];
    // 仙鹤半透薄雾透明度（~0.66，清雅灵动融于晓雾，绝非实心生硬贴图！）
    const alpha = vis * lit * cfg.opacity;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // 极克制的晨雾柔晕衬托轮廓
    pixelGlow(ctx, cx, cy + 2, 54 * scale, 34 * scale, '#ffe4a220', 4, 1.5, alpha);

    ctx.translate(round(cx), round(cy));
    if (cfg.dir < 0) ctx.scale(-1, 1);
    ctx.rotate(pitch);
    ctx.scale(scale, scale);

    // 若携带衔锦（左鹤），先于喙尖锚点绘制活态随风飘曳的红金蜀锦带！
    if (cfg.hasRibbon) {
      drawBeakRibbon(ctx, beak[0] - piv[0], beak[1] - piv[1], t, alpha, quiet);
    }

    // 绘制当前振翼帧（并按需轻度跨帧融合）
    if (wing.blend > .02 && spB !== spA) {
      ctx.globalAlpha = alpha * (1 - wing.blend * .72);
      ctx.drawImage(spA.day, -piv[0], -piv[1]);
      ctx.globalAlpha = alpha * wing.blend * .82;
      ctx.drawImage(spB.day, -piv[0], -piv[1]);
    } else {
      ctx.globalAlpha = alpha;
      ctx.drawImage(spA.day, -piv[0], -piv[1]);
    }
    ctx.restore();
    return lit;
  }

  function drawCranes(ctx, t, vis, quiet) {
    const frames = [pieces?.crane0, pieces?.crane1, pieces?.crane2, pieces?.crane3];
    if (frames.some(f => !f?.day) || vis <= .005) return;

    // 左鹤：5.0s 自西山云气中振翼爬升，口衔活态流金红锦，悬翔于竹冠右上方与朝阳之间（完整无遮挡、轻透融雾！）
    const litL = drawOneCrane(ctx, frames, {
      enterAt: 5.0,
      dir: 1,
      hasRibbon: true,
      phaseOffset: 0,
      scaleStart: .54,
      scaleEnd: .72,
      opacity: .60,
      quietPitch: -.06,
      orbitFreq: .42,
      orbitPh: .2,
      pathX: [5.0, 112, 7.2, 236, 10.0, 326, 13.0, 342],
      pathY: [5.0, 158, 7.2, 112, 10.0, 92, 13.0, 90]
    }, t, vis, quiet);

    // 右鹤：6.6s 自高空东云破晓滑入开阔金谷上空，稳居红花树冠左上方晴空，全身舒翼零遮挡！
    const litR = drawOneCrane(ctx, frames, {
      enterAt: 6.6,
      dir: -1,
      hasRibbon: false,
      phaseOffset: 2.30,
      scaleStart: .50,
      scaleEnd: .68,
      opacity: .56,
      quietPitch: -.03,
      orbitFreq: .38,
      orbitPh: 2.1,
      pathX: [6.6, 616, 9.0, 542, 11.6, 498, 14.5, 490],
      pathY: [6.6, 38, 9.0, 54, 11.6, 68, 14.5, 70]
    }, t, vis, quiet);

    // 双鹤振翼时翼下轻撒的金粉与绛红落瓣微迹
    if (!quiet && litL > .25) {
      ctx.save();
      for (const p of cranePetals) {
        const aBase = p.side === 0 ? litL : litR;
        if (aBase < .25) continue;
        const life = (p.u + t * .26) % 1;
        const bx = p.side === 0 ? 324 - life * 68 : 522 + life * 62;
        const by = 98 + life * 58 + sin(life * 9 + p.ph) * 5;
        ctx.globalAlpha = vis * aBase * sin(life * PI) * .62;
        rect(ctx, round(bx + p.ox), round(by + p.oy), p.col === '#ef5452' ? 3 : 2, 2, p.col);
      }
      ctx.restore();
    }
  }

  // ==================== 5. 实时天水动态倒影（对齐卷一 makeReflection，兼容运镜缩放安全裁取！） ====================
  const sample = sheet(384, 120);
  sample.imageSmoothingEnabled = false;
  const refBoard = sheet(742, 225);
  refBoard.imageSmoothingEnabled = false;
  let refStep = -1, capStep = -1, capturedOnce = false;

  const glints = Array.from({ length: 130 }, (_, i) => {
    const r = createRng(9100 + i * 31);
    return {
      across: r.R(-1, 1) * r.R(.35, 1),
      v: r.rand(),
      ph: r.R(0, tau),
      sp: r.R(2.2, 5.4),
      len: r.I(2, 6),
      warm: r.rand()
    };
  });

  function captureSky(c, X, Y) {
    if (state.t < 1.1) return;
    const step = state.quiet ? 0 : floor(state.t * 8);
    if (capturedOnce && step === capStep) return;
    capStep = step;
    const m = c.getTransform();
    const cw = c.canvas.width, ch = c.canvas.height;
    let sx = m.a * (X - 400) + m.e;
    let sy = m.d * (Y + 12) + m.f;
    let sw = m.a * 800;
    let sh = m.d * 200;
    // 安全钳制在真实画布范围内，确保推镜 1.10× 与仰镜拉远 0.87× 时倒影绝不越界报错或拉边！
    const x0 = clamp(sx, 0, max(0, cw - 4));
    const y0 = clamp(sy, 0, max(0, ch - 4));
    const x1 = clamp(sx + sw, x0 + 2, cw);
    const y1 = clamp(sy + sh, y0 + 2, ch);
    sample.clearRect(0, 0, 384, 120);
    sample.drawImage(c.canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, 384, 120);
    capturedOnce = true;
  }

  function reflectWater(q, t, vis, quiet) {
    if (!capturedOnce || !pieces?.water?.day || vis <= .01) return;
    const box = pieces.water.box;
    const step = quiet ? 0 : floor(t * 10);
    if (step !== refStep) {
      refStep = step;
      const bw = refBoard.canvas.width, bh = refBoard.canvas.height;
      refBoard.clearRect(0, 0, bw, bh);

      refBoard.save();
      for (let j = 0; j < bh; j += 4) {
        const v = j / bh;
        const srcRow = clamp(round((1 - v * .92) * 116), 0, 116);
        const shear = quiet ? 0 : (sin(j * .28 - t * 3.4) * (2.6 + 4.8 * v) + cos(j * .13 + t * 2.1) * 2.2);
        const a = (.22 + .24 * sin(v * PI)) * (.68 + .32 * (1 - v));
        refBoard.globalAlpha = a;
        refBoard.drawImage(sample.canvas, 0, srcRow, 384, 4, round(shear), j, bw, 4);
      }
      refBoard.restore();

      const sunCenterPx = round((456 - box[0]) / box[2] * bw);
      refBoard.save();
      for (const g of glints) {
        const py = round(10 + g.v * (bh - 20));
        const spread = 32 + g.v * 118;
        const drift = quiet ? 0 : sin(g.ph + t * g.sp) * (4 + 5 * g.v);
        const px = round(sunCenterPx - g.v * 95 + g.across * spread + drift);
        const flick = quiet ? .75 : max(0, sin(g.ph + t * g.sp)) ** 2;
        const a = (.16 + .66 * flick) * (1 - abs(g.across) * .65);
        if (a < .12) continue;
        refBoard.globalAlpha = clamp(a);
        refBoard.fillStyle = g.warm > .72 ? '#fff8d4' : g.warm > .28 ? '#ffd67c' : '#ff9c78';
        refBoard.fillRect(px, py, round(g.len * (1 + .6 * g.v)), 1);
      }
      refBoard.restore();

      refBoard.save();
      refBoard.globalCompositeOperation = 'destination-in';
      refBoard.drawImage(pieces.water.day, 0, 0);
      refBoard.restore();
    }

    q.save();
    q.imageSmoothingEnabled = false;
    q.globalCompositeOperation = 'screen';
    q.globalAlpha *= vis * .68;
    q.drawImage(refBoard.canvas, ...box);
    q.restore();
  }

  // ==================== 6. 三级飞瀑像素朝霞虹拱 ====================
  function drawWaterfallRainbow(c, t, vis, quiet) {
    const a = vis * S(5.5, 9.2, t);
    if (a <= .01) return;
    const pulseA = quiet ? 1 : .86 + .14 * sin(t * 1.9);
    const bands = [
      { r: 30, col: '#ff8a78', alpha: .34 },
      { r: 28, col: '#ffd97e', alpha: .42 },
      { r: 26, col: '#9af2d6', alpha: .36 },
      { r: 24, col: '#84c6f2', alpha: .28 }
    ];
    const cx = 562, cy = 250;
    c.save();
    for (const bd of bands) {
      c.globalAlpha = a * bd.alpha * pulseA;
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const ang = PI + .22 + u * (PI - .44);
        const px = round(cx + cos(ang) * bd.r * 1.25);
        const py = round(cy + sin(ang) * bd.r * .78);
        rect(c, px, py, 2, 2, bd.col);
      }
    }
    c.restore();
  }

  // ==================== 7. 清潭锦鲤跃波戏花 ====================
  function drawLeapingKoi(c, point, t, vis, quiet, onSplash) {
    if (quiet || vis <= .05 || t < 7.2) return;
    const cycles = [
      { start: 7.4,  dur: 1.55, x0: 274, y0: 388, x1: 342, y1: 374, h: 32, col: '#ea463b', fin: '#fff5d8' },
      { start: 10.2, dur: 1.55, x0: 368, y0: 372, x1: 300, y1: 394, h: 34, col: '#f5b84b', fin: '#fffbe0' }
    ];
    const loopT = t > 14 ? ((t - 14) % 9.5) : -1;
    if (loopT >= 0 && loopT < 1.6) {
      const alt = floor((t - 14) / 9.5) % 2;
      cycles.push(alt === 0
        ? { start: t - loopT, dur: 1.55, x0: 266, y0: 390, x1: 338, y1: 376, h: 32, col: '#ea463b', fin: '#fff5d8' }
        : { start: t - loopT, dur: 1.55, x0: 366, y0: 374, x1: 298, y1: 392, h: 34, col: '#f5b84b', fin: '#fffbe0' }
      );
    }

    for (const k of cycles) {
      const u = (t - k.start) / k.dur;
      if (u < 0 || u > 1) continue;
      if (u > .02 && u < .08 && onSplash) onSplash(k.x0, k.y0, k.start);
      if (u > .92 && u < .98 && onSplash) onSplash(k.x1, k.y1, k.start + 1);

      const lx = mix(k.x0, k.x1, u);
      const lyBase = mix(k.y0, k.y1, u);
      const jumpH = sin(u * PI) * k.h;
      const [px, py] = point(lx, lyBase - jumpH, streamD(lyBase));
      const [sx, sy] = point(lx, lyBase, streamD(lyBase));
      const dx = k.x1 - k.x0;
      const dy = (k.y1 - k.y0) - cos(u * PI) * k.h * PI;
      const ang = atan2(dy, dx);
      const flick = sin(u * PI * 6) * .25;

      c.save();
      c.globalAlpha = vis * .28 * (1 - sin(u * PI) * .45);
      oval(c, round(sx), round(sy), 7, 2.5, '#09242c');
      c.globalAlpha = vis * sin(u * PI) ** .25;
      c.translate(round(px), round(py));
      c.rotate(ang);
      c.save();
      c.translate(-6, 0);
      c.rotate(flick);
      poly(c, [0, 0, -6, -3.5, -4, 0, -6, 3.5], k.fin);
      c.restore();
      oval(c, 0, 0, 7, 2.8, k.fin);
      oval(c, 1.8, -.4, 4.2, 2.0, k.col);
      dot(c, -2.5, -.5, k.col, 2);
      dot(c, 4.5, -.8, '#171c26', 1);
      dot(c, 2, -2.5, '#fffbe0', 1);
      c.restore();

      for (const [edgeU, ex, ey] of [[u, k.x0, k.y0], [u - .84, k.x1, k.y1]]) {
        if (edgeU < 0 || edgeU > .24) continue;
        const sp = edgeU / .24;
        const [bx, by] = point(ex, ey, streamD(ey));
        c.save();
        for (let i = 0; i < 8; i++) {
          const a = -PI * .15 - (i / 7) * PI * .7;
          const dist = sp * (10 + (i % 3) * 5);
          c.globalAlpha = vis * (1 - sp) * .9;
          dot(c, round(bx + cos(a) * dist), round(by + sin(a) * dist + sp * sp * 7), i % 2 ? '#fff6c6' : '#d2fff4', i % 3 ? 1 : 2);
        }
        c.restore();
      }
    }
  }

  // ==================== 8. 终章状态机与多幕音乐/人物演出联动 ====================
  const state = { t: -1, quiet: false, cues: new Set(), splashes: new Set() };

  function start(isQuiet) {
    state.quiet = !!isQuiet;
    state.t = isQuiet ? 16.2 : 0;
    state.cues.clear();
    state.splashes.clear();
    silkKey = '';
    refStep = -1;
    capStep = -1;
  }

  function reset() {
    state.t = -1;
    state.cues.clear();
    state.splashes.clear();
    silkKey = '';
    refStep = -1;
    capStep = -1;
    capturedOnce = false;
  }

  function tick(dt, callbacks) {
    if (state.t < 0 || state.quiet) return;
    state.t += dt;
    const t = state.t;
    const fireOnce = (key, at, fn) => {
      if (t >= at && !state.cues.has(key)) {
        state.cues.add(key);
        fn();
      }
    };
    fireOnce('act1_rinse', 1.25, () => {
      callbacks?.rinse?.();
      callbacks?.note?.(587.33, -.18, 'guqin', .042);
    });
    fireOnce('act1_note2', 1.95, () => callbacks?.note?.(659.25, -.04, 'guqin', .040));
    fireOnce('act1_note3', 2.65, () => callbacks?.note?.(739.99, .10, 'flute', .044));

    fireOnce('act3_silk', 3.55, () => {
      callbacks?.rinse?.();
      callbacks?.cheer?.();
      callbacks?.gust?.(1.1);
      callbacks?.note?.(880.00, .18, 'flute', .046);
    });

    fireOnce('act4_craneL', 5.35, () => {
      callbacks?.rinse?.();
      callbacks?.egret?.(-.22);
      callbacks?.note?.(739.99, -.24, 'chime', .042);
    });
    fireOnce('act4_craneR', 7.25, () => {
      callbacks?.cheer?.();
      callbacks?.swoop?.();
      callbacks?.egret?.(.26);
      callbacks?.note?.(880.00, .22, 'chime', .044);
    });
    fireOnce('act5_gust', 9.35, () => {
      callbacks?.gust?.(1.45);
      callbacks?.petalBurst?.();
      callbacks?.note?.(1174.66, .0, 'flute', .040);
    });
  }

  const passSun = makePassSun();
  const cloudSea = makeCloudSea();

  function drawSky(ctx, X, Y, point, opening, study) {
    if (state.t < 0 || study) return;
    const t = state.t;
    const vis = smooth((opening - .35) / .55) * S(0, 1.4, t);
    if (vis <= .005) return;

    const sunY = travel(t, [0.1, 206, 2.4, 174, 5.2, 146, 8.2, 138]);
    const sunVis = vis * S(.1, 2.2, t);
    const cloudVis = vis * S(.4, 3.2, t);
    const silkReveal = S(3.1, 8.4, t);
    const silkVis = vis * S(2.9, 4.3, t);

    const [u, v] = point(480, 110, -1.35);
    const dx = u - X, dy = v - (Y + 110);

    ctx.save();
    ctx.translate(X - 480, Y);

    // 1) 山口初升真像素朝阳
    ctx.save();
    ctx.translate(dx * .62, dy * .55);
    passSun(ctx, t, sunY, sunVis, state.quiet);
    ctx.restore();

    // 2) 后层山岚流霞云海
    ctx.save();
    ctx.translate(dx * .45, dy * .40);
    cloudSea.back(ctx, t, cloudVis, state.quiet);
    ctx.restore();

    // 3) 轻透如雾的三维《落花流水锦》天际浮锦（~0.58 柔和半透）
    ctx.save();
    ctx.translate(dx * .26, dy * .24);
    drawSkySilk(ctx, t, silkReveal, silkVis, state.quiet);
    ctx.restore();

    // 4) 四帧真振翼+滑翔「瑞鹤双翔」（~0.64–0.68 柔雾半透，左鹤衔活态红锦！）
    ctx.save();
    ctx.translate(dx * .30, dy * .26);
    drawCranes(ctx, t, vis, state.quiet);
    ctx.restore();

    // 5) 前层薄纱流霞轻掠浮锦下缘与瑞鹤翼底，令天象真正融于晨雾氛围之中！
    ctx.save();
    ctx.translate(dx * .38, dy * .34);
    cloudSea.front(ctx, t, cloudVis, state.quiet);
    ctx.restore();

    ctx.restore();
  }

  return {
    start,
    reset,
    tick,
    cameraTransform,
    drawSky,
    captureSky(c, X, Y) {
      if (state.t >= 0) captureSky(c, X, Y);
    },
    reflectWater(q, opening) {
      if (state.t < 0) return;
      const vis = smooth((opening - .35) / .55) * S(1.4, 5.2, state.t);
      reflectWater(q, state.t, vis, state.quiet);
    },
    drawWaterfallRainbow(c) {
      if (state.t < 0) return;
      drawWaterfallRainbow(c, state.t, S(0, 1.5, state.t), state.quiet);
    },
    drawLeapingKoi(c, point, opening, onRipple) {
      if (state.t < 0) return;
      const vis = smooth((opening - .55) / .35);
      drawLeapingKoi(c, point, state.t, vis, state.quiet, (x, y, tag) => {
        const k = round(tag * 10);
        if (!state.splashes.has(k)) {
          state.splashes.add(k);
          onRipple?.(x, y);
        }
      });
    },
    craneTelemetry() {
      return { ...lastCraneInfo };
    },
    get active() { return state.t >= 0; },
    get age() { return state.t; },
    get progress() { return state.t < 0 ? 0 : S(0, 12.5, state.t); }
  };
}
