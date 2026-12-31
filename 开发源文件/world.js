'use strict';
(() => {
  const $ = s => document.getElementById(s);
  const view = $('scene');
  const plateView = $('stream-plate');
  // 卷六开合期间只在此画原锦与卷边，透明处始终透出同一幅雨城天幕。
  const ctx = view.getContext('2d');
  const glCanvas = $('glscene');
  const main = document.querySelector('main');
  const targets = $('targets');
  const sceneFooter = main.querySelector('footer');
  const sceneHeader = main.querySelector('header');

  // Initialize WebGL2 HD-2D compositor (transparently falls back to Canvas 2D if unavailable/disabled)
  const hd2d = typeof createHD2DRenderer === 'function' ? createHD2DRenderer(glCanvas) : null;
  if (hd2d) glCanvas.classList.add('active');

  // Offscreen exact open-water mask for full-lake hit testing AND WebGL2 real-time lake refraction
  const waterMask = sheet(960, 540);
  const lakeSolid = (() => {
    const c = card();
    rect(c, 0, 278, 960, 143, '#ffffff');
    return c;
  })();

  // Cinematic 3-act intro timeline (seconds):
  // 0.00 -> 0.65: 2D faithful "五星出东方利中国" Han brocade unrolls horizontally
  // 0.65 -> 2.40: Unobstructed 1:1 2D artifact showcase (600x408 museum proportions + silk normal sheen)
  // 2.40 -> 3.60: Perspective tilt from flat 2D into 2.5D scroll + 5 stars ignite & lift off into sky
  // 新卷一等锦面放平后再由远至近翻起，收景时使用同一套折线逆行。
  const UNROLL_END = 0.65;
  const HOLD_END = 2.40;
  const LAY_END = 3.60;
  const SPROUT_START = 3.30;
  const INTRO_END = 4.95;

  const easeOutCubic = u => 1 - (1 - clamp(u)) ** 3;
  const easeInOutCubic = u => {
    const x = clamp(u);
    return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
  };
  const lerp = (a, b, u) => a + (b - a) * u;

  let W = 960, H = 540, X = 480, Y = 0, kx = 1, ky = 1;
  // 卷四的画景用 704 × 396 像素。视差、折线和点击仍然使用 960 × 540 的逻辑坐标。
  let backing = 1;
  let then = performance.now(), t = 0;
  let yaw = 0, tilt = 0, aimX = 0, aimY = 0, hold = null;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Always play the signature 2D brocade -> 3D scroll opening transition (never silently erased by OS reduce-motion!)
  let introTime = 0;
  let opening = 0;
  let studyFold = 0;      // 0 = 3D scroll world, 1 = folded back into 1:1 2D artifact study mode!
  let stageShiftX = 0;    // Smooth horizontal stage offset so the 2D artifact centers cleanly left of the study drawer
  let artZoom = 1, artZoomTarget = 1, artPanX = 0, artPanTargetX = 0, artPanY = 0, artPanTargetY = 0;
  let inWorkshop = !['#v1', '#v2', '#v3', '#v4', '#v5', '#v6'].includes(location.hash);
  let volume = 1, garden = null, stream = null, lantern = null, snow = null, rain = null, exporting = false;

  const isSpring = () => volume === 2;
  const isStream = () => volume === 3;
  const isLantern = () => volume === 4;
  const isSnow = () => volume === 5;
  const isRain = () => volume === 6;
  // Only the scene layer changes in volumes five and six. The museum owns
  // the scroll, controls, study overlays and collection for all six volumes.
  let seasons;
  const seasonActive = () => !inWorkshop && (isSnow() || isRain()) && !!seasons;
  function loadSeason(id) {
    if (typeof createSeasonPlayer !== 'function') return;
    seasons ??= createSeasonPlayer({
      canvas: $('season-view'),
      pins: installPins,
      collect: () => workshop?.markCollected(volume),
      hideHints() {
        targets.classList.remove('show');
        label('hint','显示互动提示',false);
        untip();
      },
      status(message,phase,explored) {
        $('status').textContent=message;
        view.setAttribute('aria-label',plate().cfg.title+'，'+message);
        $('again').hidden=phase===0 && !explored;
        document.querySelectorAll('#beads i').forEach((el,i)=>{
          el.hidden=i>=3; el.classList.toggle('lit',i<phase);
        });
      },
      error(err) {
        console.error(err);
        seasons.stop(); seasons=null; glCanvas.hidden=false;
        installPins(); progress(); toast('画面加载失败，已切回原版画卷');
      }
    });
    plate().cfg.place = id===5 ? '雪岭' : '雨巷';
    seasons.load(id,audio.enabled);
  }
  // 卷三至卷六以图版照片开卷，画景、研习与导出共用一套流程，差异放在各卷的 cfg 里。
  const isPlate = () => volume >= 3 && volume <= 6;
  const plate = () => volume === 6 ? rain : volume === 5 ? snow : volume === 4 ? lantern : stream;
  const isLightVol = () => volume >= 2 && volume <= 6;
  // 对照稿用 ?classic=1#v1。新装裱解码期间不闪出上一版红边。
  const kunlun = new URLSearchParams(location.search).get('classic') === '1'
      || typeof createStarArt !== 'function' ? null : createStarArt();
  const isKunlun = () => volume === 1 && kunlun?.ready;
  const rainBackdrop = () => isRain() && seasonActive();
  const waitingForScroll = () => (rainBackdrop() && !seasons.ready)
    || (volume === 1 && kunlun && !kunlun.ready && !kunlun.failed)
    || (volume === 3 && stream && !stream.ready && !stream.failed);
  const firstDescription = view.getAttribute('aria-label');
  let portrait = null, portraitKey = '', resizeTimer = null;

  // Pre-baked pixel scenery cards & 2D 1:1 Han brocade
  const sky = skyArt();
  const dawn = dawnArt();
  const hanScroll = { silk: cloth(), brocade2D: brocadeArt() };
  const rod = rollArt();
  const ridges = [0, 1, 2, 3].map(range);
  const far = farBank();
  const lake = lakeArt(ridges);
  const watchBank = bankPlate();
  const mid = shorePlate();
  const near = closeBank();
  const front = frontBank();
  const pathArt = trail();
  const walkers = [0, 1, 2].map(pilgrim);
  const horses = Array.from({ length: 6 }, (_, k) => [-1, 0, 1].map(j => packHorse(k, j)));
  const flags = [0, 1, 2, 3].map(pennant);
  const hearthCold = beaconHearth(false);
  const hearthHot = beaconHearth(true);
  const parapetCold = watchParapet(false);
  const parapetHot = watchParapet(true);

  // Unified scene anchors ("五星出东方" celestial conjunction arc + rooftop bonfire + lantern traveler)
  const STARS = [
    { x: 322, y: 122, d: -0.58, scale: 0.85, rx: 422, ry: 317, wU: 0.16, wV: 0.20, halo: '#a8dcff52', litHalo: '#ffd8899c', ray: '#e8f4ff', litRay: '#ffecba', label: '点亮第一颗星 · 辰星（羽音）' },
    { x: 396, y: 90,  d: -0.58, scale: 0.98, rx: 448, ry: 334, wU: 0.34, wV: 0.22, halo: '#ffe19b5c', litHalo: '#ffc96cb4', ray: '#fff2c8', litRay: '#fff4ce', label: '点亮第二颗星 · 太白（商音）' },
    { x: 470, y: 72,  d: -0.58, scale: 1.34, rx: 476, ry: 350, wU: 0.51, wV: 0.19, halo: '#ffce7578', litHalo: '#ffb445d4', ray: '#fff9de', litRay: '#fffde8', label: '点亮第三颗星 · 岁星（角音）' },
    { x: 546, y: 86,  d: -0.58, scale: 0.98, rx: 514, ry: 334, wU: 0.69, wV: 0.21, halo: '#ffb4785c', litHalo: '#ff9c54b4', ray: '#ffdca8', litRay: '#ffe5b0', label: '点亮第四颗星 · 荧惑（徵音）' },
    { x: 636, y: 102, d: -0.58, scale: 0.88, rx: 548, ry: 318, wU: 0.85, wV: 0.21, halo: '#ffd37d52', litHalo: '#f5b04ea0', ray: '#ffe7ad', litRay: '#ffeba6', label: '点亮第五颗星 · 镇星（宫音）' }
  ];

  const ANCHORS = {
    tree:   { x: 188, y: 260, baseX: 188, baseY: 368, d: 0.46, size: 102, title: '轻摇胡杨' },
    walker: { x: 314, y: 374, w: 48, h: 56, lanternX: 325, lanternY: 356 },
    horse:  { x: 356, y: 344, baseX: 356, baseY: 375, w: 57, h: 62, d: 0.46, size: 54, title: '轻抚马儿' },
    fire:   { x: 696, y: 191, d: -0.21, size: 54, title: '点燃或熄灭城头烽火' },
    lake:   { x: 476, y: 356, d: 0.04, size: 74, title: '轻触湖面' }
  };

  const lit = STARS.map(() => false);
  const when = STARS.map(() => -100);
  const effects = { tree: -99, horse: -99, lake: -99, fire: -99 };
  let fire = false, finished = -99, hover = '', pins = [], leafFall = [];
  let lakeRipples = [], lastFishTime = -10, waterMaskDirty = true;

  // Initialize Generative Spatial Audio Engine ("五星×五音") — ON by default (not muted!)
  const audio = createAudioEngine();
  audio.setEnabled(true);
  let lastTelemetry = audio.getTelemetry(0);

  // Isolated seeded animation tables
  const fxRng = createRng(481);
  const ripples = Array.from({ length: 210 }, () => [fxRng.I(308, 710), fxRng.I(291, 408), fxRng.R(0.6, 2), fxRng.R(0, tau), fxRng.I(2, 13)]);
  const dust = Array.from({ length: 132 }, () => [fxRng.I(-220, 1180), fxRng.I(-20, 218), fxRng.R(0, tau)]);
  const sproutSparks = Array.from({ length: 48 }, () => ({
    x: fxRng.R(155, 805),
    y: fxRng.R(266, 404),
    delay: fxRng.R(0, 0.55),
    rise: fxRng.R(22, 66),
    drift: fxRng.R(-10, 10),
    col: fxRng.pick(['#ffe79c', '#ffcb6b', '#b8e2ff', '#ffad64'])
  }));
  const starWaterRows = STARS.map((star, idx) => {
    const r = createRng(912 + idx * 73);
    const count = idx === 2 ? 22 : 16;
    return Array.from({ length: count }, (_, j) => ({
      tNorm: j / (count - 1),
      phase: r.R(0, tau),
      speed: r.R(1.4, 2.7),
      jitter: r.R(-1, 1),
      widthFactor: r.R(0.65, 1.25),
      bright: r.rand() < 0.36
    }));
  });

  // Scroll geometry & resting trapezoid cache
  const backY = 257, frontY = 429;
  function bakeFrame(silk, backY=257, frontY=429) {
    const c = sheet(960, 540);
    for (let y = backY; y <= frontY; y++) {
      const v = (y - backY) / (frontY - backY), w = round(306 + 108 * v);
      c.drawImage(silk.canvas, 0, min(459, floor(v * 460)), 800, 1, 480 - w, y, 2 * w, 2);
    }
    return c;
  }
  hanScroll.flatFrame = bakeFrame(hanScroll.silk);

  let pan = 0, pitch = 0, slant = 0, stretch = 1;
  function shift(d) {
    // Slightly gentler vertical parallax (6.5) preserves depth without pulling mountain/lake horizons apart
    if (isLantern()) return [-16 * d * pan, 3.8 * d * pitch];
    if (isKunlun()) return [-23 * d * pan, 5.8 * d * pitch];
    if (isStream()) return [-20 * d * pan, 5.2 * d * pitch];
    return [-round(28 * d * pan), round(6.5 * d * pitch)];
  }
  function point(x, y, d) {
    if (seasonActive() && opening >= .9999) return [X+x-480, Y+y];
    const [dx, dy] = shift(d);
    if (isLantern() || isKunlun() || isStream()) return [X + stageShiftX + (x - 480) * stretch + dx, Y + y + dy + slant * (x - 480)];
    return [X + stageShiftX + round((x - 480) * stretch) + dx, Y + round(y + dy + slant * (x - 480))];
  }
  function screenToCard(cx, cy, d) {
    const [dx, dy] = shift(d);
    const wx = 480 + (cx - X - stageShiftX - dx) / stretch;
    const wy = cy - Y - dy - slant * (wx - 480);
    return [wx, wy];
  }
  const waterDepth = y => isPlate() && plate().groundDepth ? plate().groundDepth(y)
    : isSpring() && garden?.groundDepth ? garden.groundDepth(y) : isKunlun() ? kunlun.depth(y) : 0.04;
  // 水面深度随纵向位置变化，先按默认深度取点，再用取到的 y 校正。
  function screenToWater(cx, cy) {
    let p = screenToCard(cx, cy, 0.04);
    for (let i = 0; i < 3; i++) p = screenToCard(cx, cy, waterDepth(p[1]));
    return p;
  }
  function onCardCtx(target, d, baseline, drawFn, animated = true) {
    const [dx, dy] = shift(d);
    let u = animated ? smooth((opening - 0.145 * (d + 1)) / 0.71) : 1;
    if (animated && isPlate()) u = plate().unfold(d, opening);
    if (u < 0.002) return 0;
    target.save();
    target.translate(X + stageShiftX + dx, Y + dy + baseline);
    target.transform(stretch, slant, 0, u, 0, 0);
    target.translate(-480, -baseline);
    target.globalAlpha = clamp(u * 2.8);
    drawFn(target);
    target.restore();
    return u;
  }
  function onCard(d, baseline, drawFn, animated = true) {
    const u = onCardCtx(ctx, d, baseline, drawFn, animated);
    if (animated && !isPlate() && !isKunlun() && u > 0.04 && u < 0.94) {
      const [dx, dy] = shift(d);
      const glowAlpha = sin(u * PI) * 0.45;
      pixelGlow(ctx, X + stageShiftX + dx, Y + dy + baseline - 2, 180, 7, '#ffcf7655', 3, 1.7, glowAlpha);
    }
  }
  function hinge(c, d, foot, paint) {
    onCard(d, foot, g => {
      g.drawImage(c.canvas, 0, 0);
      if (paint) paint(g);
    });
  }
  function atEdge(y, s) {
    const v = (y - backY) / (frontY - backY), x = 480 + s * (isKunlun() ? lerp(kunlun.scroll.rearHalf,kunlun.scroll.frontHalf,v) : (306 + v * 108));
    return point(x, y, v * 2 - 1);
  }

  function introGeom() {
    const unroll = easeOutCubic(introTime / UNROLL_END);
    const introLay = easeInOutCubic((introTime - HOLD_END) / (LAY_END - HOLD_END));
    // Symmetric study fold: once landscape folds down (studyFold 0..0.38), brocade stands cleanly back up into 2D!
    const folded = isKunlun() ? .44 : isStream() ? .42 : .34;
    const studyStand = easeInOutCubic((studyFold - folded) / (1-folded));
    const lay = introLay * (1 - studyStand);
    const scenePlane = seasonActive() ? seasons.geometry() : null;
    const curBackY = lerp(66, scenePlane ? scenePlane.rear : isPlate()?plate().cfg.backY:backY, lay);
    const curFrontY = lerp(474, scenePlane ? scenePlane.front : isPlate()?plate().cfg.frontY:frontY, lay);
    const fullTopW = lerp(300, scenePlane ? scenePlane.a : isLantern() ? LA_BACK_HALF : isKunlun() ? kunlun.scroll.rearHalf : isStream() ? STREAM_REAR_HALF : 306, lay);
    const fullBotW = lerp(300, scenePlane ? scenePlane.z : isLantern() ? LA_HALF : isKunlun() ? kunlun.scroll.frontHalf : isStream() ? STREAM_FRONT_HALF : 414, lay);
    const curTopW = lerp(28, fullTopW, unroll);
    const curBotW = lerp(28, fullBotW, unroll);
    return { unroll, lay, studyStand, curBackY, curFrontY, fullTopW, fullBotW, curTopW, curBotW };
  }

  function onBrocadeScreen(u, v, g) {
    const y = lerp(g.curBackY, g.curFrontY, v);
    const fullW = lerp(g.fullTopW, g.fullBotW, v);
    const x = 480 + (u - 0.5) * 2 * fullW;
    return point(x, y, (v * 2 - 1) * g.lay);
  }

  function frame(finale, g) {
    if (isLantern()) return lantern.drawScroll(ctx, point, g, opening, rod.canvas);
    if (isStream()) return stream.drawScroll(ctx, point, g, opening, introTime, studyFold);
    if (isKunlun()) return kunlun.draw({ctx,point,g,print:hanScroll.brocade2D.canvas,
      introTime,studyFold,onCard,waterLight,flame,fire,leaves:leafFall,effects,t});
    const {flatFrame, silk, brocade2D} = isPlate() ? plate().scroll : isSpring() ? garden.scroll : hanScroll;
    const cx = X + stageShiftX;
    // 溪景铺开前保留投影在卷面的织锦，避免图版和画景之间出现空白底绢。
    const creekPrint = isPlate() ? 1 - smooth((opening - .38) / .55) : 0;
    const inMorph = g.lay < 0.999 || g.unroll < 0.999 || creekPrint > .001;
    if (!inMorph && abs(pan) < 0.001 && abs(pitch) < 0.001) {
      ctx.drawImage(flatFrame.canvas, round(cx - 480), Y);
    } else if (g.lay < 0.001) {
      // Exact 1:1 pixel-locked draw for the flat 2D brocade showcase & Study Desk!
      const bw = brocade2D.canvas.width, bh = brocade2D.canvas.height;
      const drawW = max(2, round(g.curTopW * 2));
      const srcX = round((bw - drawW) * 0.5);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(brocade2D.canvas, srcX, 0, drawW, bh, round(cx - drawW * 0.5), round(Y + g.curBackY), drawW, bh);
    } else {
      const yStart = round(g.curBackY), yEnd = round(g.curFrontY);
      const span = max(1, g.curFrontY - g.curBackY);
      const brocadeMix = isPlate() ? creekPrint : 1 - smooth((g.lay - 0.12) / 0.78);
      const bw = brocade2D.canvas.width, bh = brocade2D.canvas.height;
      for (let y = yStart; y <= yEnd; y++) {
        const v = clamp((y - g.curBackY) / span);
        const fullW = lerp(g.fullTopW, g.fullBotW, v);
        const w = round(lerp(g.curTopW, g.curBotW, v));
        const srcRatio = clamp(w / max(1, fullW), 0.04, 1);
        const [dx, dy] = shift((v * 2 - 1) * g.lay);
        const sy = round(y + dy);
        ctx.setTransform(backing * stretch, backing * slant * g.lay, 0, backing, backing * (cx + dx), backing * (Y + sy));
        if (brocadeMix < 0.999) {
          const srcW = max(2, round(800 * srcRatio));
          const srcX = round((800 - srcW) * 0.5);
          ctx.globalAlpha = 1;
          ctx.drawImage(silk.canvas, srcX, min(459, floor(v * 460)), srcW, 1, -w, 0, 2 * w, 2);
        }
        if (brocadeMix > 0.002) {
          const srcWB = max(2, round(bw * srcRatio));
          const srcXB = round((bw - srcWB) * 0.5);
          ctx.globalAlpha = brocadeMix;
          ctx.drawImage(brocade2D.canvas, srcXB, min(bh - 1, floor(v * bh)), srcWB, 1, -w, 0, 2 * w, 2);
        }
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(backing, 0, 0, backing, 0, 0);
    }

    if (!isPlate() && introTime > 0.60 && introTime < 2.45 && g.lay < 0.35 && studyFold < 0.05) {
      const sheenU = (introTime - 0.60) / 1.55;
      if (sheenU >= 0 && sheenU <= 1.15) {
        const sx = cx - g.curTopW + sheenU * (g.curTopW * 2 + 120) - 60;
        const sheenAlpha = sin(clamp(sheenU) * PI) * (1 - g.lay / 0.35) * 0.16;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - g.curTopW + 24, Y + g.curBackY + 36, max(0, (g.curTopW - 24) * 2), max(0, g.curFrontY - g.curBackY - 72));
        ctx.clip();
        const grad = ctx.createLinearGradient(sx - 56, Y + g.curBackY, sx + 56, Y + g.curFrontY);
        grad.addColorStop(0, 'rgba(255,232,168,0)');
        grad.addColorStop(0.5, `rgba(255,236,176,${sheenAlpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255,232,168,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - g.curTopW, Y + g.curBackY, g.curTopW * 2, g.curFrontY - g.curBackY);
        ctx.restore();
      }
    }

    if (g.lay > 0.15) {
      const edgeAlpha = smooth((g.lay - 0.15) / 0.65);
      ctx.save();
      ctx.globalAlpha = edgeAlpha;
      const bw = round(g.curBotW);
      onCard(1, round(g.curFrontY), c => {
        rect(c, 480 - bw, round(g.curFrontY) + 1, bw * 2, 4, '#4e2436');
        rect(c, 480 - bw, round(g.curFrontY) + 1, bw * 2, 1, finale > 0.05 ? '#e4b263' : '#b87d48');
        rect(c, 480 - bw, round(g.curFrontY) + 5, bw * 2, 1, '#7a3840');
        if (finale > 0.02) {
          c.globalAlpha = finale * (0.55 + lastTelemetry.energy * 0.35);
          for (let i = 0; i < 24; i++) {
            const sx = 96 + ((i * 33 + floor(t * 9)) % 768);
            const twinkle = 0.5 + 0.5 * sin(t * 2.6 + i * 1.9);
            if (twinkle > 0.45) dot(c, sx, 421 + (i % 3) * 3, '#ffe399', twinkle > 0.85 ? 2 : 1);
          }
          c.globalAlpha = 1;
        }
      }, false);
      ctx.restore();
    }
  }

  function edges(g, sides = [-1, 1]) {
    for (const side of sides) {
      const [ax, ay] = point(480 + side * g.curTopW, g.curBackY, -g.lay);
      const [bx, by] = point(480 + side * g.curBotW, g.curFrontY, g.lay);
      const topR = lerp(7.2, 5.5, g.lay);
      oval(ctx, ax, ay - 3, topR, topR, '#9d5938');
      oval(ctx, ax, ay - 3, topR * 0.65, topR * 0.65, '#cf9652');
      ctx.save();
      const angle = atan2(by - ay, bx - ax), len = max(1, hypot(by - ay, bx - ax));
      ctx.translate(ax, ay - 3);
      ctx.rotate(angle);
      const segs = 10;
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs, f1 = (i + 1) / segs;
        const midF = (f0 + f1) * 0.5;
        const h = lerp(14.5, 10.5 + 4.8 * midF, g.lay);
        const sx = round(f0 * 460), sw = max(1, round((f1 - f0) * 460));
        const dx = f0 * len, dw = (f1 - f0) * len + 0.8;
        ctx.drawImage(rod.canvas, sx, 0, sw, 64, dx, -h / 2, dw, h);
        rect(ctx, dx, -h / 2 + 1, dw, 1, '#d89f5499');
        rect(ctx, dx, h / 2 - 1.5, dw, 1, '#5a2430');
        rect(ctx, dx, -0.5, dw, 1, '#f0c47238');
      }
      ctx.restore();
      const capScale = lerp(0.92, 1.0, g.lay);
      [8.5, 7.5, 5.8, 4.6, 3.4, 1.8].forEach((r, i) =>
        oval(ctx, bx, by - 3, r * capScale, r * capScale, ['#6b2938', '#cf8c4a', '#7c3430', '#e5b868', '#8d4031', '#efc36d'][i])
      );
    }
  }

  const border = [[-30, 0], [990, 0], [990, 199], [825, 199], [781, 262], [874, 408], [86, 408], [179, 262], [135, 199], [-30, 199]];
  function clipContours(target) {
    target.beginPath();
    const cfg = isPlate() ? plate().cfg : null;
    (cfg ? cfg.border : border).forEach(([x, y], i) => {
      const d = (cfg ? clamp((y - cfg.backY) / (cfg.frontY - cfg.backY)) : clamp((y - backY) / 172)) * 2 - 1;
      const [u, v] = point(x, y, d);
      target[i ? 'lineTo' : 'moveTo'](u, v);
    });
    target.closePath();
    target.clip();
  }

  function night(c, finale) {
    c.drawImage(sky.canvas, X - 720, Y - 160);
    if (portrait) c.drawImage(portrait.canvas, 0, 0);
    if (finale > 0.01) {
      const pulse = 1 + lastTelemetry.energy * 0.45;
      pixelGlow(c, X - 10, Y + 146, 175, 88, '#ffd48530', 5, 1.8, clamp(finale * pulse));
      pixelGlow(c, X + 52, Y + 58, 165, 72, '#8cb8ff26', 4, 1.7, clamp(finale * pulse));
    }
    for (const [x, y, p] of dust) {
      if (sin(t * 1.6 + p) > 0.42 - lastTelemetry.treble * 0.16) dot(c, X - 480 + x, Y + y, '#ffe2af');
    }
  }

  function sproutDust() {
    if (opening <= 0.01 || opening >= 0.99) return;
    for (const sp of sproutSparks) {
      const p = (opening - sp.delay) / 0.55;
      if (p <= 0 || p >= 1) continue;
      const [bx, by] = point(sp.x, sp.y, clamp((sp.y - backY) / 172) * 2 - 1);
      const px = bx + sp.drift * p;
      const py = by - sp.rise * easeOutCubic(p);
      ctx.globalAlpha = sin(p * PI) * 0.78;
      dot(ctx, px, py, sp.col, p < 0.45 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  }

  function stars(finale, g) {
    const starLift = easeInOutCubic((introTime - (HOLD_END - 0.08)) / 1.22) * (1 - g.studyStand);
    if (starLift <= 0.004) return;
    const audioBoost = lastTelemetry.energy;

    if (starLift >= 0.99) {
      for (let i = 0; i < STARS.length - 1; i++) {
        if (!lit[i] || !lit[i + 1]) continue;
        const [x0, y0] = point(STARS[i].x, STARS[i].y, STARS[i].d);
        const [x1, y1] = point(STARS[i + 1].x, STARS[i + 1].y, STARS[i + 1].d);
        const fade = clamp(min(t - when[i], t - when[i + 1]) / 0.7);
        const steps = 16;
        for (let s = 2; s < steps - 1; s++) {
          if (s % 2 !== 0) continue;
          const u = s / steps;
          const mx = x0 + (x1 - x0) * u;
          const my = y0 + (y1 - y0) * u - sin(u * PI) * 5;
          const pulse = 0.45 + 0.35 * sin(t * 2.1 - u * 4 + i) + audioBoost * 0.25;
          ctx.globalAlpha = clamp(fade * pulse * (0.72 + 0.28 * finale));
          dot(ctx, mx, my, '#ffedb8', s === 8 ? 2 : 1);
        }
        ctx.globalAlpha = 1;
      }
    }

    const introAppear = smooth(starLift / 0.22);
    for (let i = 0; i < STARS.length; i++) {
      const st = STARS[i];
      const [tx, ty] = point(st.x, st.y, st.d);
      let x = tx, y = ty;
      if (starLift < 0.999) {
        const [wx, wy] = onBrocadeScreen(st.wU, st.wV, g);
        x = lerp(wx, tx, starLift);
        y = lerp(wy, ty, starLift) - sin(starLift * PI) * 28;
        if (starLift > 0.04 && starLift < 0.95) {
          for (let k = 1; k <= 4; k++) {
            const trailU = clamp(starLift - k * 0.045);
            const trX = lerp(wx, tx, trailU);
            const trY = lerp(wy, ty, trailU) - sin(trailU * PI) * 28;
            ctx.globalAlpha = (1 - k * 0.22) * sin(starLift * PI) * 0.75;
            dot(ctx, trX, trY, '#ffe29c', k === 1 ? 2 : 1);
          }
          ctx.globalAlpha = 1;
        }
      }

      const s = lit[i], a = t - when[i], u = hover === 'star' + i;
      const voicePulse = lastTelemetry.starEnergies[i] * 2.4 + (s ? audioBoost * 1.8 : 0);
      const b = 0.5 + 0.5 * sin(t * 1.9 + i * 2.3);
      const sc = st.scale * lerp(0.76, 1, starLift);
      ctx.globalAlpha = introAppear;

      pixelGlow(ctx, x, y, round(18 * sc), round(18 * sc), s ? st.litHalo : st.halo, 4, 1.9);
      if (s || u || voicePulse > 0.25 || (starLift > 0.05 && starLift < 0.95)) {
        pixelGlow(ctx, x, y, round((s ? 31 : 25) * sc), round((s ? 31 : 25) * sc), s ? '#ffab4458' : '#ffd88a48', 5, 2.0);
      }

      const r = round(((s ? 9.5 : 5.5) * sc) + (u ? 2.5 : 0) + b * (i === 2 ? 2.2 : 1.5) + voicePulse);
      if (a >= 0 && a < 1.15) {
        for (let j = 0; j < 18; j++) {
          const ang = j * (tau / 18) + i * 0.4;
          const dist = a * (24 * sc);
          dot(ctx, x + cos(ang) * dist, y + sin(ang) * dist, '#ffec9e', a < 0.55 ? 2 : 1);
        }
      }

      diamond(ctx, x, y, round((s ? 4.2 : 2.6) * sc), s ? '#ffbd60' : isKunlun() ? '#b3ddff' : '#f0b868');
      gleam(ctx, x, y, r, s ? st.litRay : isKunlun() ? '#f0f9ff' : st.ray);
      diamond(ctx, x, y, round((s ? 2.4 : 1.6) * sc), '#fffde6');

      if (s) {
        const diag = round(4 * sc);
        line(ctx, x - diag, y - diag, x + diag, y + diag, '#ffe599');
        line(ctx, x + diag, y - diag, x - diag, y + diag, '#ffe599');
        dot(ctx, x, y, '#ffffff', i === 2 ? 2 : 1);
      } else {
        dot(ctx, x, y, '#fff8db', 1);
      }
      ctx.globalAlpha = 1;
    }

    if (finished > 0) {
      const since = t - finished;
      const cycle = since < 4.5 ? since : ((since - 4.5) % 11);
      const isInitial = since < 4.5;
      if (cycle < 2.2) {
        const len = isInitial ? 36 : 22;
        const startX = isInitial ? X + 250 : X + 185;
        const startY = isInitial ? Y + 18 : Y + 32;
        for (let i = 0; i < len; i++) {
          const j = cycle * 1.35 - i * 0.032;
          if (j > 0 && j < 1.7) {
            rect(ctx, startX - j * 270, startY + j * 82, i < 5 ? 3 : 2, 1, i < 6 ? '#fffce0' : '#ffd88a88');
          }
        }
      }
    }
  }

  function waterLight(c, finale, reflection) {
    const valley=isKunlun();
    if(!reflection)for (const [x, y, r, p, w] of ripples) {
      const q = sin(t * r + p);
      c.globalAlpha = 0.11 + 0.10 * q;
      rect(c, x + q * 5, y, w, 1, '#ffecbd');
    }
    c.globalAlpha = 1;

    for (let i = 0; i < STARS.length; i++) {
      if (!lit[i]) continue;
      const st = STARS[i];
      const f = clamp(0.25 + (t - when[i]) / 0.8);
      const sc = st.scale * (1 + lastTelemetry.starEnergies[i] * 0.18);
      c.globalAlpha = f;
      pixelGlow(c, st.rx, st.ry, round((valley?17:24) * sc), round((valley?24:18) * sc), st.litHalo, valley ? 5 : 4, 2.0, valley ? .55 : .72);
      const rows = starWaterRows[i];
      if(valley) {
        // 远处反光向谷口收拢，前方的星影在碎波里断开。每颗星有各自的相位。
        for(let j=0;j<22;j++){
          const row=rows[j%rows.length];
          const u=(j+.5)/22;
          const px=lerp(474,st.rx,.73+.27*u)+row.jitter*6+sin(t*row.speed+row.phase)*2;
          const py=lerp(282,st.ry-6,u);
          const k=sin(t*1.7+row.phase+u*5);
          c.globalAlpha=f*(.04+.21*u)*(.73+.27*k);
          const [du,dv]=reflection(px,py);
          rect(c,px-2+du,py+dv,2+6*row.widthFactor,1,j%3?'#ffcf87':'#eff7ff');
        }
      }
      const halfSpan = round((valley?17:14) * sc);
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        const env = sin(row.tNorm * PI);
        const wave = sin(t * row.speed + row.phase);
        const w = max(1, round((2 + (valley?7:9.5) * env * sc) * row.widthFactor + wave * 1.4));
        let ox = round(row.jitter * (2.5 + (valley?6.5:3.5) * (1 - env)) + wave * 2.4);
        let ry = round(st.ry - halfSpan + row.tNorm * (halfSpan * 2));
        if(reflection){
          const [du,dv]=reflection(st.rx+ox,ry);
          ox+=du;ry+=dv;
        }
        c.globalAlpha = f * (valley ? (.10+.90*env*env)*(.89+.11*wave) : .35 + .65 * env);
        rect(c, st.rx + ox - w / 2, ry, w, 1, row.bright && env > 0.45 ? '#fff8cc' : '#ffd988d8');
        if(valley && j%3===1){
          c.globalAlpha*=.62;
          rect(c,st.rx+ox-w/2+(j%2?1:-1)*(w+4),ry,round(w*.55),1,'#fff1b5');
        }
      }
      if(valley) {
        const [u,v]=reflection(st.rx,st.ry);
        c.globalAlpha=f;
        rect(c,st.rx-3+u*.35,st.ry+v*.45,7,1,'#fffce0');
        dot(c,st.rx+u*.35,st.ry-1+v*.45,'#fff8b7',2);
      }
      c.globalAlpha = 1;
    }

    if (finale > 0.02 && !isKunlun()) {
      pixelGlow(c, 476, 344, 58, 36, '#ffc86e44', 5, 1.9, finale);
      c.globalAlpha = finale * (0.6 + lastTelemetry.energy * 0.25);
      for (let j = 0; j < 14; j++) {
        const y = 304 + j * 4.5;
        const drift = sin(t * 1.7 + j * 1.37) * 6;
        const w = 4 + round(6 * sin((j / 14) * PI));
        rect(c, 476 + drift - w / 2, y, w, 1, j % 2 ? '#ffe9a8' : '#ffd07d99');
      }
      c.globalAlpha = 1;
    }

    // Delicate overlapping multi-ripples anywhere the user touched the lake (never overwrites previous ripples!)
    lakeRipples = lakeRipples.filter(rp => t - rp.born < 2.45);
    for (const rp of lakeRipples) {
      const age = t - rp.born;
      if (age < 0) continue;
      const sc = rp.scale;
      // 3 fine, perspective-foreshortened elliptical rings (moonlit ivory-aqua, never giant neon target circles)
      for (let j = 0; j < 3; j++) {
        const a = age - j * 0.24;
        if (a <= 0 || a > 1.85) continue;
        const p = a / 1.85;
        const alpha = pow(1 - p, 1.55) * (j === 0 ? 0.68 : 0.44) * (hd2d ? 0.72 : 1);
        const rx = (2.5 + 19.5 * pow(p, 0.78)) * sc;
        const ry = rx * 0.29;
        const steps = max(24, round(rx * 2.8));
        c.globalAlpha = alpha;
        for (let i = 0; i < steps; i++) {
          // Slightly broken organic pixel shimmer along the ellipse
          if ((i + j) % 5 === 0) continue;
          const ang = (i * tau) / steps;
          const col = sin(ang) > 0.2 ? '#ffe9b8' : '#cfeaf7';
          dot(c, rp.x + cos(ang) * rx, rp.y + sin(ang) * ry, col, 1);
        }
      }
      // Subtle occasional golden koi arc right at the touch point
      if (rp.hasFish && age < 0.75) {
        const u = age / 0.75;
        const fx = rp.x - 8 * sc + u * 16 * sc;
        const fy = rp.y - sin(u * PI) * 10 * sc;
        c.globalAlpha = sin(u * PI) * 0.92;
        oval(c, fx, fy, max(1.5, 2.5 * sc), max(1, 1.3 * sc), '#ffd87e');
        dot(c, fx - 2.5 * sc, fy, '#e96e30', 1);
      }
    }
    c.globalAlpha = 1;
  }

  // Architecturally grounded watchtower rooftop bonfire:
  // Back: pennant at far-left parapet corner -> Mid: stacked firewood & roaring fire seated INSIDE the roof deck (x=696)
  // -> Front: solid stone battlements occluding the lower fire base so flames blaze cleanly through & above the merlons!
  function signal(c) {
    // 1) Pennant pole planted solidly behind the far-left parapet corner (x≈681, occluded at base by watchParapet!)
    paste(c, flags[round(1.5 + sin(t * 2) * 1.48)], 673, 199, 23, 24);

    // 2) Firewood hearth seated squarely INSIDE the watchtower roof deck (center x=696, floor y=200)
    const hx = 696, hy = 200;
    paste(c, fire ? hearthHot : hearthCold, hx, hy, 18, 12);
    if (fire) flame(c,hx,hy-5);
    paste(c, fire ? parapetHot : parapetCold, 698, 253, 53, 62);
    if (fire) {
      const ignite = smooth((t - effects.fire) / 0.45);
      const flicker = 0.88 + 0.12 * sin(t * 8.5 + sin(t * 3.1));
      pixelGlow(c, hx, 203, 25, 11, '#ff923c54', 4, 1.8, flicker * ignite);
      pixelGlow(c, hx, 217, 18, 15, '#eb762c28', 3, 1.7, flicker * ignite);
    }
  }

  function flame(c,fx,fy,openDeck=false,breeze=null) {
    c.save();
    try {
      const sinceLit = max(0, t - effects.fire);
      const ignite = smooth(sinceLit / 0.45);
      const draft=breeze?.drag(fx)??0;
      const sway1 = sin(t * 7.4) * 1.6 + sin(t * 13.1) * 0.7 - draft*5.6;
      const sway2 = sin(t * 5.8 + 1.7) * 1.7 - draft*7;
      const flicker = 0.88 + 0.12 * sin(t * 8.5 + sin(t * 3.1));

      // 热烟出垛口后向左偏，烟柱上段保留片刻前的风势。旗面压在远烟前。
      const puffCount = 24;
      for (let i = 0; i < puffCount; i++) {
        const a = (i / puffCount + t * 0.145) % 1;
        if (a > sinceLit * 0.28) continue;
        const rise = 82 * a;
        const windBend = openDeck ? pow(max(0,a-.07),1.48)*(24+49*breeze.drag(fx,a*1.7)) : pow(max(0, a - 0.18), 1.85) * 42;
        const wobble = sin(a * 9.5 - t * 1.6 + i * 0.7) * (1.2 + a * 3.0);
        const sx = openDeck ? fx-windBend+.57*wobble+1.32*sin(a*15-t*1.8) : fx-1-windBend+wobble;
        const sy = fy - 12 - rise;
        const rx = (openDeck?2.2:2.6) + a * 7.4 + sin(i * 2.1 + t * 2) * 0.8;
        const ry = 2.0 + a * 3.7;
        const fade = smooth(a / 0.08) * (1 - smooth((a - 0.62) / 0.38)) *
          (openDeck ? (.82-.25*a)*(1-smooth((a-sinceLit*.28+.13)/.13)) : 1);
        const warmMix = clamp(1 - a / 0.38);

        c.globalAlpha = fade * 0.56;
        oval(c, sx - rx * 0.25, sy - ry * 0.35, rx * 0.88, ry * 0.9, a < 0.35 ? '#5c3f5d' : '#403961');
        c.globalAlpha = fade * 0.64;
        oval(c, sx, sy, rx, ry * 0.82, a < 0.3 ? '#8c5d6b' : '#73688c');
        c.globalAlpha = fade * (0.48 + 0.32 * warmMix);
        oval(c, sx + rx * 0.22, sy + ry * 0.26, rx * 0.68, ry * 0.58, warmMix > 0.35 ? '#f5a566' : '#c6bed6');
        if (a > 0.66 && i % 2 === 0) {
          c.globalAlpha = fade * 0.5;
          dot(c, sx - rx * 0.8, sy - 2, '#a7a0c2', 1);
          dot(c, sx + rx * 0.5, sy - 3, '#c8c2dc', 1);
        }
      }
      c.globalAlpha = 1;

      // Ambient fire halo behind the battlements
      pixelGlow(c, fx, fy - 6, 24, 17, '#ff7d26a8', 5, 1.8, flicker * ignite);
      pixelGlow(c, fx, fy - 4, 11, 11, '#ffd452d6', 4, 1.6, flicker * ignite);

      // Multi-layered roaring bonfire leaping up from behind the stone merlons
      const hMain = round((15.5 + sin(t * 9.2) * 2.2 + cos(t * 15.3) * 1.1) * ignite);
      const hLeft = round((11.0 + sin(t * 10.6 + 2.1) * 1.8) * ignite);
      const hRight = round((10.0 + sin(t * 8.4 + 4.0) * 1.6) * ignite);

      poly(c, [
        fx - 7, fy + 2, fx - 8, fy - 3, fx - 5 + sway2 * 0.5, fy - hLeft,
        fx - 2, fy - 7, fx - 1 + sway1, fy - hMain,
        fx + 2, fy - 7, fx + 5 + sway2 * 0.4, fy - hRight,
        fx + 7, fy - 2, fx + 6, fy + 2
      ], '#c93322');
      poly(c, [
        fx - 5, fy + 2, fx - 6, fy - 2, fx - 4 + sway2 * 0.4, fy - max(3, hLeft - 2),
        fx - 1, fy - 6, fx - 1 + sway1 * 0.85, fy - max(4, hMain - 2),
        fx + 2, fy - 5, fx + 4 + sway2 * 0.3, fy - max(3, hRight - 2),
        fx + 5, fy + 2
      ], '#ff771c');
      poly(c, [
        fx - 4, fy + 2, fx - 3 + sway2 * 0.25, fy - max(2, hLeft - 5),
        fx - 1 + sway1 * 0.55, fy - max(3, hMain - 6),
        fx + 3 + sway2 * 0.2, fy - max(2, hRight - 5),
        fx + 4, fy + 2
      ], '#ffc942');
      oval(c, fx, fy - 2, 3.5, 2.4, '#fff7bd');
      dot(c, fx + round(sway1 * 0.3), fy - 6, '#fffbe0', 1);

      const tipPhase = (t * 2.4) % 1;
      if (tipPhase < 0.72) {
        const tx = fx - 2 + sway1 + tipPhase * (openDeck ? -3.5-3*draft : -4.5);
        const ty = fy - hMain - tipPhase * 6.5;
        dot(c, tx, ty, tipPhase < 0.35 ? '#ffbe3d' : '#ff681f', tipPhase < 0.3 ? 2 : 1);
      }

      // Spiraling embers rising into the desert wind
      for (let i = 0; i < 12; i++) {
        const a = (i / 12 + t * 0.34) % 1;
        if (a > sinceLit * 0.7) continue;
        const ex = fx + sin(a * 12 + i * 2.3) * (2.5 + a * 4) + a * a * (openDeck ? -14-21*breeze.drag(fx,a*.76) : -22);
        const ey = fy - 5 - a * 48;
        c.globalAlpha = (1 - a) * 0.95;
        dot(c, ex, ey, a < 0.35 ? '#fff3a8' : a < 0.7 ? '#ff9836' : '#d64628', 1);
      }
      c.globalAlpha = 1;
    } finally {
      c.restore();
    }
  }

  function company(c) {
    const age = t - effects.horse;
    const nod = age >= 0 ? round(5 * clamp(sin(clamp(age / 2.4) * PI) * 1.45)) : 0;
    const rest = round(1 + sin(t * 1.7));
    const wind = round(1 + sin(t * 1.22));
    const wk = ANCHORS.walker, hs = ANCHORS.horse;

    const flicker = 0.92 + 0.08 * sin(t * 6.5);
    pixelGlow(c, wk.lanternX + 4, wk.y - 1, 32, 8, '#ffae4d70', 4, 1.8, flicker);
    path(c, [wk.lanternX - 1, wk.lanternY - 4, wk.lanternX + 6, wk.lanternY - 9, hs.baseX - 22 - round(nod * 0.45), hs.baseY - 44 + nod], '#6c3c4c');

    for (const [sx, sw] of [[wk.x, 9], [hs.baseX, 12]]) {
      for (let j = 0; j < 18; j++) {
        rect(c, sx - sw - j * 0.85, wk.y + j, 2 * sw - j * 0.4, 1, `rgba(48,26,56,${(0.64 - j * 0.033).toFixed(3)})`);
      }
      oval(c, sx, wk.y, sw + 1, 2, '#4a2944c4');
    }

    paste(c, horses[nod][wind], hs.baseX, hs.baseY, hs.w, hs.h);
    paste(c, walkers[rest], wk.x, wk.y, wk.w, wk.h);

    pixelGlow(c, wk.lanternX, wk.lanternY, 21, 19, '#ff9d3572', 5, 1.9, flicker);
    pixelGlow(c, wk.lanternX, wk.lanternY, 9, 9, '#ffe27ca8', 4, 1.7, flicker);
    dot(c, wk.lanternX, wk.lanternY, '#fffce8', 1);
  }

  function boughs(c) {
    const u = t - effects.tree;
    const dx = u >= 0 && u < 2 ? round(3 * sin(u * 12) * Math.exp(-u * 1.8)) : 0;
    oval(c, ANCHORS.tree.baseX - 12, ANCHORS.tree.baseY - 2, 42, 5, '#422541a0');
    paste(c, oldTree, ANCHORS.tree.baseX + dx, ANCHORS.tree.baseY, 196, 176);
    for (const f of leafFall) {
      const a = (t - f.start) / f.d;
      if (a < 0 || a > 1) continue;
      const x = f.x + 36 * a + sin(a * 11 + f.p) * 13;
      const y = f.y * (1 - a) + 366 * a;
      rect(c, x, y, 3, 2, f.col);
      dot(c, x + 2, y - 1, '#ffdc56');
    }
  }

  // Pixel-exact open water silhouette mask used by BOTH full-lake click hit testing and WebGL2 water refraction
  function renderWaterMask() {
    if (waterMask.canvas.width !== W || waterMask.canvas.height !== H) {
      waterMask.canvas.width = W;
      waterMask.canvas.height = H;
      waterMask.imageSmoothingEnabled = false;
    }
    waterMask.resetTransform();
    waterMask.clearRect(0, 0, W, H);
    if (opening <= 0.05) return;
    waterMask.save();
    if (isKunlun()) {
      kunlun.waterMask(waterMask,point,onCardCtx);
      waterMask.restore();
      waterMaskDirty = false;
      return;
    }
    clipContours(waterMask);
    waterMask.globalCompositeOperation = 'source-over';
    if (isPlate()) {
      waterMask.save();
      if (opening < 1) plate().reveal(waterMask, point, opening);
      plate().mask(waterMask, onCardCtx, point);
      waterMask.restore();
      waterMask.restore();
      waterMaskDirty = false;
      return;
    }
    if (isSpring()) {
      garden.mask(waterMask, onCardCtx);
      waterMask.restore();
      waterMaskDirty = false;
      return;
    }
    onCardCtx(waterMask, 0.04, 408, g => g.drawImage(lakeSolid.canvas, 0, 0));
    waterMask.globalCompositeOperation = 'destination-out';
    // Punch out far shore, watchtower headland, mid/near/front banks & trail so ONLY open water remains!
    onCardCtx(waterMask, -0.36, 289, g => g.drawImage(far.canvas, 0, 0));
    onCardCtx(waterMask, -0.21, 312, g => g.drawImage(watchBank.canvas, 0, 0));
    onCardCtx(waterMask, 0.10, 341, g => g.drawImage(mid.canvas, 0, 0));
    onCardCtx(waterMask, 0.46, 399, g => g.drawImage(near.canvas, 0, 0));
    onCardCtx(waterMask, 0.83, 408, g => g.drawImage(front.canvas, 0, 0));
    onCardCtx(waterMask, 0.46, 408, g => g.drawImage(pathArt.canvas, 0, 0));
    waterMask.restore();
    waterMask.globalCompositeOperation = 'source-over';
    waterMaskDirty = false;
  }

  function isOnLakeScreen(cx, cy) {
    if (opening < 0.85) return false;
    if (waterMaskDirty) renderWaterMask();
    const px = clamp(round(cx), 0, W - 1), py = clamp(round(cy), 0, H - 1);
    return waterMask.getImageData(px, py, 1, 1).data[3] > 35;
  }

  function spawnLakeRipple(wx, wy) {
    if (isPlate()) {
      plate().activate('pond', wx, wy);
      progress();
      return;
    }
    if (isSpring()) {
      garden.activate('pond',wx,wy);
      return;
    }
    const rx = isKunlun() ? wx : clamp(wx, 280, 690);
    const ry = isKunlun() ? wy : clamp(wy, 290, 405);
    const scale = lerp(0.46, 1.0, clamp((ry - 290) / 110));
    const hasFish = (t - lastFishTime) > 3.2 && Math.random() < 0.42;
    if (hasFish) lastFishTime = t;
    lakeRipples.push({ x: rx, y: ry, born: t, scale, hasFish });
    if (lakeRipples.length > 8) lakeRipples.shift();
    effects.lake = t;
    audio.playInteraction('lake', (rx - 476) / 145);
  }

  function draw() {
    if (waitingForScroll()) {
      if (rainBackdrop()) syncSceneControls();
      return;
    }
    const g = introGeom();
    const riseAt = (isKunlun() || isStream() || seasonActive()) ? LAY_END : SPROUT_START;
    const introOpen = clamp((introTime - riseAt) / (INTRO_END - riseAt));
    // 卷四与卷三按同一组折角回折。最远的纸片收平以后才立起原锦面。
    const studyHide = isLantern() ? 1 - clamp(studyFold / .416)
      : isStream() ? 1 - clamp(studyFold / .42)
      : isKunlun() ? 1 - clamp(studyFold/.44) : 1 - smooth(studyFold / 0.46);
    opening = introOpen * studyHide;
    // 较高的横屏给下方云纹与操作提示多留一点距离，收卷时仍按图版中心定位。
    const marketLift = isLantern() ? min(24,max(0,H-540)*.39) : 0;
    if (isLantern()) Y = H/2 - 270 - marketLift * g.lay;
    syncSceneControls();
    if (seasonActive()) {
      const fullyOpen = seasons.ready && opening >= .9999;
      main.classList.toggle('season-active',fullyOpen);
      seasons.present(opening,sceneEnabled(),isStudyActive());
      if (fullyOpen) {
        plateView.hidden = true;
        updateOverlays(g, (x,y)=>[x,y]);
        return;
      }
    }

    const activeParallax = smooth((g.lay - 0.65) / 0.35) * (1 - smooth(studyFold / 0.35));
    pan = (yaw / 15) * activeParallax;
    pitch = (tilt / 5) * activeParallax;
    stretch = 1 - 0.015 * pan * pan;
    slant = pan * 0.024;
    const spring = isSpring();
    const creek = isPlate();
    const P = creek ? plate() : null;
    const finale = creek ? P.progress * studyHide : spring ? garden.progress * studyHide : finished > 0 ? smooth((t - finished) / 1.5) * studyHide : 0;
    const litRatio = lit.filter(Boolean).length / STARS.length;

    if(isKunlun())kunlun.begin({opening,quiet,t,lit,when});
    audio.setParallax(pan, spring || creek, isKunlun()&&!quiet?kunlun.wind.sound():null);

    // 两边余量取整，卷四的正面景片落在整格上，横竖屏切换不改变中心构图。
    const dx=(view.width-W*backing)/2, dy=(view.height-H*backing)/2;
    ctx.setTransform(backing, 0, 0, backing, dx, dy);
    const keepRainSky = rainBackdrop();
    if (!keepRainSky) rect(ctx, 0, 0, W, H, creek ? P.cfg.bg : spring ? '#0e192f' : '#0b1126');
    if (isLantern()) {
      // 画外天幕用屏幕坐标，独立于视差、开合、收卷和研习缩放。
      P.drawSky(ctx,X-480,H/2-270-marketLift,undefined,quiet?0:P.age+(introTime-INTRO_END));
    } else if (isStream()) {
      P.drawSky(ctx, X, Y, point, opening, isStudyActive());
    } else if (keepRainSky) {
      // 天幕独立置底。立景已经盖住平卷时，不再重绘下方的原锦和远端锦边。
      ctx.clearRect(0, 0, W, H);
      if (seasons.coversPrint) {
        plateView.hidden = true;
        updateOverlays(g, (x,y)=>[x,y]);
        return;
      }
    } else if (creek) {
      // 远天跟随最远一层，画外留足拖动余量。
      const [sdx, sdy] = P.skyDepth === undefined ? [0, 0] : shift(P.skyDepth);
      if (P.skyDepth !== undefined) ctx.transform(stretch, slant, 0, 1, X + sdx, Y + sdy);
      else ctx.translate(X, Y);
      ctx.drawImage(P.sky.canvas, -720, -160);
      if(P.skyline) P.skyline(ctx, isStudyActive());
      ctx.setTransform(backing, 0, 0, backing, 0, 0);
    } else if (spring) {
      ctx.drawImage(garden.sky.canvas, X - 720, Y - 160);
      if (portrait) ctx.drawImage(portrait.canvas, 0, 0);
    } else if (isKunlun()) {
      rect(ctx,0,0,W,H,'#060d23');
      kunlun.sky(ctx,X,Y,point);
    } else night(ctx, finale);

    // 竖屏收卷使图版占满可用宽度。倾斜前退回原倍率，场景拖动与导出的坐标不变。
    const plateFit=creek ? 1+.42*clamp((H-725)/300)*max(1-smooth((introTime-1.90)/.50),smooth((studyFold-.89)/.11)) : 1;
    const displayZoom=plateFit*artZoom;
    const zActive = displayZoom > 1.001 && g.lay < 0.001;
    if (zActive) {
      ctx.save();
      ctx.translate(X, Y + 270);
      ctx.scale(displayZoom, displayZoom);
      ctx.translate(-X + artPanX, -(Y + 270) + artPanY);
    }
    // 先画完整装裱，开合全程保留。卷四的各组景片随后从各自折线翻起。
    frame(finale, g);
    if (zActive) ctx.restore();

    // 卷二右侧卷杆的上端靠近后景，展卷时应在近岸垂柳后面。
    const behindWillow = spring && opening > .002 && !zActive;
    if (creek && opening > 0.002 && !seasonActive()) {
      ctx.save();
      if (opening < 1) P.reveal(ctx, point, opening);
      P.render({
        ctx, onCard, onCardCtx, point, opening, clipContours, hover, study: isStudyActive(),
        airTime: isLantern() && !quiet ? P.age + (introTime - INTRO_END) : undefined,
        guides: !exporting && sceneEnabled(),
        audioEnergy: lastTelemetry.energy,
        opening
      });
      ctx.restore();
      if (!quiet && opening < 1) P.lift(ctx, point, (u,v)=>onBrocadeScreen(u,v,g), opening);
    } else if (spring && opening > .002) {
      garden.render({ctx,onCard,onCardCtx,clipContours,hover,guides:!exporting && sceneEnabled(),
        beforeWillow:behindWillow ? ()=>edges(g, [1]) : null,
        study:lightStudy.active,arrival:clamp(1+(introTime-INTRO_END)/.62)});
    } else if (!creek && !isKunlun() && opening > 0.002) {
      ctx.save();
      clipContours(ctx);
      // Draw the sky and the far ridge in one transform, including during
      // unfolding. No post-process may paint this light over the mountains.
      onCard(-0.97, 277, c => {
        c.save();
        c.globalAlpha *= clamp(.84 + .07 * litRatio + .07 * finale + .1 * lastTelemetry.energy);
        c.drawImage(dawn.canvas, 466 - 139, 215 - 116);
        c.restore();
        c.drawImage(ridges[0].canvas, 0, 0);
      });
      for (let i = 1; i < 4; i++) hinge(ridges[i], -0.97 + i * 0.145, 277);
      onCard(-0.6, 260, c => {
        for (let i = 0; i < 4; i++) {
          const u = 478 + 70 * sin(t * 0.042) - i * 10;
          const b = 180 + abs(i - 1) * 4 + 3 * sin(t * 0.6 + i * 0.4);
          const dy = round(2 * cos(t * 3.2 + i * 0.8));
          path(c, [u - 3, b - dy, u, b, u + 3, b - dy], '#5a3d5a');
        }
      });
      hinge(lake, 0.04, 408, c => waterLight(c, finale));
      // Paint farBank AFTER lake so its organic feathered shoreline sits seamlessly OVER lake's 18px upward horizon bleed!
      hinge(far, -0.36, 289);
      // Soft atmospheric Kunlun horizon mist band bridging mountains, far shore & upper lake at every tilt angle
      onCard(-0.18, 286, c => {
        pixelGlow(c, 470, 287, 250, 14, '#e59a722e', 4, 1.7);
      });
      hinge(watchBank, -0.21, 312, signal);
      hinge(mid, 0.10, 341);
      hinge(near, 0.46, 399);
      hinge(front, 0.83, 408);
      hinge(pathArt, 0.46, 408);

      onCard(0.72, 400, c => {
        for (const [fx, fy] of [[282, 388], [386, 392], [588, 386]]) {
          for (let j = 0; j < 4; j++) {
            const b = cos(t * 1.25 + j * 4.7 + fx);
            if (b > -0.15) {
              const px = fx + 19 * sin(fx + j * 73 + t * 0.41);
              const py = fy - 10 - 9 * sin(j * 50 + t * 0.78 + fy);
              pixelGlow(c, px, py, 4, 4, '#ffbe5966', 3, 1.8);
              dot(c, px, py, '#ffe17a', b > 0.85 ? 2 : 1);
            }
          }
        }
      });
      ctx.restore();
    }

    if (zActive) {
      ctx.save();
      ctx.translate(X, Y + 270);
      ctx.scale(displayZoom, displayZoom);
      ctx.translate(-X + artPanX, -(Y + 270) + artPanY);
    }
    if (!isLantern() && !isKunlun() && !isStream() && !(seasonActive() && seasons.trim(ctx,X+stageShiftX,Y,g))) edges(g, behindWillow ? [-1] : undefined);
    if (zActive) ctx.restore();

    if (!seasonActive() && creek && P.renderFront && opening > 0.002) {
      ctx.save();
      if (opening < 1) P.reveal(ctx, point, opening);
      P.renderFront({ ctx, onCard, point, opening, hover, study: isStudyActive(), guides: !exporting && sceneEnabled() });
      ctx.restore();
    }

    if (opening > 0.002) {
      if (!spring && !creek && !isKunlun()) onCard(0.46, 374, c => {
        boughs(c);
        company(c);
      });
      if (!isLantern()) sproutDust();
    }

    if (!spring && !creek) stars(finale, g);

    const zoomPt = (lx, ly) => !zActive ? [lx, ly] : [
      X + (lx - X + artPanX) * displayZoom,
      (Y + 270) + (ly - (Y + 270) + artPanY) * displayZoom
    ];
    const [zL, zT] = zoomPt(X + stageShiftX - g.curTopW, Y + g.curBackY);
    const [zR, zB] = zoomPt(X + stageShiftX + g.curTopW, Y + g.curFrontY);

    waterMaskDirty = true;
    // WebGL2 surface lights, multi-ripple lake refraction and pixel bloom.
    if (hd2d && !keepRainSky) {
      renderWaterMask();
      const [pxLan, pyLan, lampLift=1] = creek ? point(P.light.x, P.light.y, P.light.d) : spring ? point(687, 264, gardenD(298)) : isKunlun() ? kunlun.lightPoint('lamp',point) : point(ANCHORS.walker.lanternX, ANCHORS.walker.lanternY, 0.46);
      const [pxFire, pyFire, fireLift=1] = isKunlun() ? kunlun.lightPoint('fire',point) : point(ANCHORS.fire.x, ANCHORS.fire.y, ANCHORS.fire.d);
      const fireAmt = !spring && !creek && fire ? smooth((t - effects.fire) / 0.45) * smooth((opening - 0.3) / 0.5) : 0;
      const brocadeMix = 1 - smooth((g.lay - 0.12) / 0.78);
      const gpuRipples = (creek ? P.rings : spring ? garden.rings : lakeRipples).slice(-6).map(rp => {
        const [rx, ry] = point(rp.x, rp.y, waterDepth(rp.y));
        return [rx / W, ry / H, (creek ? P.age : spring ? garden.age : t) - rp.born, rp.scale];
      });
      hd2d.render(view, waterMask.canvas, {
        time: t,
        pixelPlate: isLantern(),
        audioEnergy: lastTelemetry.energy,
        finale,
        brocadeMix,
        brocadeRect: [zL / W, zT / H, zR / W, zB / H],
        unroll: g.unroll,
        lanternPos: [pxLan / W, pyLan / H],
        lanternAmt: smooth((opening - 0.55) / 0.45) * (creek ? P.light.amt : spring ? (garden.light ? 0.6 : 0.035) : isKunlun() ? .47 * lampLift : 1),
        firePos: [pxFire / W, pyFire / H],
        fireAmt:fireAmt * fireLift,
        ripples: gpuRipples,
        panTilt: [pan, pitch]
      });
    }

    updateOverlays(g, zoomPt);
  }

  function updateOverlays(g,zoomPt) {
    const creek=isPlate(),spring=isSpring(),P=creek?plate():null;
    updatePins();
    // Coordinates refer to the photo/woven field inside the mat, excluding its ornamental trim.
    const insetX = creek ? P.cfg.win.x : spring ? TANG_WINDOW.x : 24;
    const insetY = creek ? P.cfg.win.y : 36;
    const [bx0, by0] = zoomPt(X + stageShiftX - g.curTopW + insetX, Y + g.curBackY + insetY);
    const [bx1, by1] = zoomPt(X + stageShiftX + g.curTopW - insetX, Y + g.curFrontY - insetY);
    const brocadeBox = {
      left: bx0 * kx,
      top: by0 * ky,
      width: max(1, (bx1 - bx0) * kx),
      height: max(1, (by1 - by0) * ky)
    };
    // 观锦时直接使用原始 PNG，避免把已经缩过的卷面再次放大或套入光效。
    const showPlate=creek && !exporting && g.unroll>.999 && g.lay<.001 && plateView.naturalWidth>0;
    plateView.hidden=!showPlate;
    if(showPlate) {
      Object.assign(plateView.style,{left:brocadeBox.left+'px',top:brocadeBox.top+'px',width:brocadeBox.width+'px',height:brocadeBox.height+'px'});
    }
    main.classList.toggle('art-zoomed', lightStudy.active && (artZoom > 1.05 || lightStudy.mode === 'artifact'));
    if (lightStudy.active) {
      lightStudy.update(point, kx, ky, view.clientWidth, view.clientHeight, brocadeBox, studyFold);
    } else {
      infoVis.update(point, kx, ky, view.clientWidth, view.clientHeight, lit, lastTelemetry, brocadeBox, studyFold);
    }
  }

  let toastTimer = null;
  function toast(s) {
    $('toast').textContent = s;
    $('toast').classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('on'), 2300);
  }

  function label(id, s, active) {
    const el = $(id);
    el.title = s;
    el.setAttribute('aria-label', s);
    if (active !== undefined) el.setAttribute('aria-pressed', String(active));
  }

  function syncSoundLabel() {
    $('mute').style.display = audio.enabled ? 'none' : '';
    label('sound', (audio.enabled ? '关闭' : '开启') + (isPlate() ? plate().cfg.sound : isSpring() ? '庭院声景与鸟鸣' : '声景与五音'), audio.enabled);
  }

  function toggleSound() {
    const next = !audio.enabled;
    const ok = audio.setEnabled(next);
    if(seasonActive())seasons.setSound(audio.enabled);
    $('sound').classList.remove('cta');
    if (next && !ok) {
      toast('当前浏览器暂不支持声音');
      return;
    }
    syncSoundLabel();
    if (audio.enabled && inWorkshop) {
      audio.tryUnlock();
      audio.playInteraction('lamp');
    } else if (audio.enabled && isPlate()) {
      audio.playStar(2, 0.75);
      toast(plate().cfg.soundOn);
    } else if (audio.enabled && isSpring()) {
      audio.playBirds(garden.paired ? 'pair' : 'call');
      toast('已开启庭院声景与鸟鸣');
    } else if (audio.enabled) {
      audio.syncStarPads(lit);
      audio.setFire(fire);
      audio.playStar(2, 0.8);
      toast('已开启西域夜风与五音声景');
    }
  }
  $('sound').onclick = toggleSound;

  $('hint').onclick = () => {
    if (!sceneEnabled()) return;
    const active = $('targets').classList.toggle('show');
    label('hint', active ? '收起互动提示' : '显示互动提示', active);
    if (active && seasonActive()) {
      toast(isRain()?'拨动朱伞，沿檐奏曲，轻点彩锦换色':'轻点红梅归枝，轻点金笼放鸟');
    } else if (active) toast(isPlate() ? plate().cfg.hint : isSpring() ? '轻触枝头、花丛、团扇、池水或水榭' : '轻触星辰，也可探访四处微光');
  };

  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('当前浏览器暂不支持全屏');
    }
  };
  document.onfullscreenchange = () => label('full', document.fullscreenElement ? '退出全屏' : '全屏');

  function center() {
    if(seasonActive())seasons.center();
    if (hold && hold.owner.hasPointerCapture(hold.id)) hold.owner.releasePointerCapture(hold.id);
    if(hold?.brush)snow.setBrush(0);
    if(hold?.streamBrush)stream.setBrush(0);
    if(hold?.streamWater)stream.releaseWater();
    if(hold?.listen)rain.listen(0);
    if(hold?.instrument||hold?.pool)rain.music.release();
    hold = null;
    aimX = aimY = 0;
  }
  $('reset').onclick = center;

  function progress() {
    if(seasonActive())return seasons.label();
    if (isRain()) {
      const on = rain.activated, done = on.filter(Boolean).length, st = rain.state;
      document.querySelectorAll('#beads i').forEach((e, i) => {
        e.hidden = i > 2;
        e.classList.toggle('lit', !!on[i]);
      });
      view.setAttribute('aria-label', '锦城听雨，青瓦挑檐下，月窗、翠竹、白菊与天井积水相映。' +
        (rain.completed ? '彩经如细雨，夜落锦官城。' : '按住荷缸接雨，推窗看锦江。'));
      const basin=$('basin');
      if(basin)basin.setAttribute('aria-label',rain.completed?'点莲花重听雨曲':'按住荷缸接三滴雨，推窗见锦江');
      $('status').textContent = rain.completed ? (st.phrase.length?'点莲花重听 · 划水引鱼':'拨檐下雨珠 · 划水引鱼')
        : done ? (on[0] && done === 1 ? '白经初滴，雨打翠竹  ·  1 / 3'
          : on[0] && on[1] && done === 2 ? '彩帘分带，白菊浮光  ·  2 / 3' : `已织就 ${done} / 3 层雨丝`)
        : st.weaving ? '推窗听雨 · 轻拨雨珠' : '按住荷缸接雨 · 拨雨珠';
      $('again').hidden = done === 0 && !st.weaving;
      return;
    }
    if (isSnow()) {
      const on = snow.activated, done = on.filter(Boolean).length, st = snow.state;
      document.querySelectorAll('#beads i').forEach((e, i) => {
        e.hidden = i > 2;
        e.classList.toggle('lit', !!on[i]);
      });
      view.setAttribute('aria-label', '踏雪寻梅，右侧苍梅斜探过留白雪坡，左侧雪篱旁骑羊童子提笼踏雪而来。' +
        (snow.completed ? '雪轻梅影动，骑羊过寒林。' : '横拂梅枝，唤白羊踏雪。'));
      $('status').textContent = snow.completed ? '雪轻梅影动，骑羊过寒林'
        : done ? (on[0] && done === 1 ? '雪篱拂霜，白羊出林  ·  1 / 3'
          : on[0] && on[1] && done === 2 ? '喜鹊上梅梢，晨光入雪林  ·  2 / 3' : `已踏过 ${done} / 3 处雪径`)
        : st.riderActive ? '骑羊童子踏雪缓行，枝头落梅相随' : '横拂梅枝，唤白羊踏雪';
      $('again').hidden = done === 0 && !st.riderActive && !st.lampOn;
      return;
    }
    if (isLantern()) {
      const on = lantern.activated, done = on.filter(Boolean).length, st = lantern.state;
      document.querySelectorAll('#beads i').forEach((e, i) => {
        e.hidden = i > 2;
        e.classList.toggle('lit', !!on[i]);
      });
      const curtain=st.performanceDone?'红青双狮在高桩上衔联，远山上空烟花绽放。':st.stageReady?'红青双狮在戏台前登桩。':st.curtainProgress>0?'红幕正向两侧拉开。':'戏台红幕合拢。';
      view.setAttribute('aria-label', '灯火丰年，银杏下是果铺，对面是绸庄。两座高楼夹着廊桥，桥下挂着“五谷丰登”四盏字灯。'+curtain+
        (lantern.completed ? '五谷丰登，千灯满城。' : '轻点左前方树下的宫灯，点亮长街。'));
      $('status').textContent = lantern.completed ? (st.performanceDone?'五谷丰登，千灯满城':st.stageReady?'双狮登桩，满堂喝彩':'灯火齐明，红幕徐开')
        : done ? (on[0] && done === 1 ? '灯火沿街，照亮桥楼  ·  1 / 3'
          : on[0] && on[1] && done === 2 ? '银杏垂金，两侧檐灯相接  ·  2 / 3' : `已点亮 ${done} / 3 段灯火`)
        : st.heroCount ? '灯火沿街而行，宫灯一盏盏亮起' : '轻点左前方树下的宫灯，点亮长街';
      $('again').hidden = done === 0 && !st.heroCount && !st.mainLit;
      return;
    }
    if (isStream()) {
      syncPinVisibility();
      const done = stream.activated.filter(Boolean).length;
      document.querySelectorAll('#beads i').forEach((e, i) => {
        e.hidden = i > 2;
        e.classList.toggle('lit', !!stream.activated[i]);
      });
      view.setAttribute('aria-label', '浣花春晓，红花从右上枝头落下，沿溪过石、穿过木桥，漂向左下回水湾。' +
        (stream.completed ? '一瓣牵水线，满溪落花锦。' : '轻点右上花枝，跟着落花看水纹。'));
      $('status').textContent = stream.completed ? '一瓣牵水线，满溪落花锦 · 划水引鱼' : done ? (stream.activated[0]&&done===1?'花过青石，浪花初卷  ·  1 / 3':stream.activated[0]&&stream.activated[1]?'水线穿桥，春晓破云  ·  2 / 3':`已点亮 ${done} / 3 段水纹`) : stream.state.heroCount ? '花落溪中，随水穿桥' : '轻拂或点右上花枝，看落花顺溪织锦';
      $('again').hidden = done === 0 && !stream.state.heroCount;
      return;
    }
    if (isSpring()) {
      document.querySelectorAll('#beads i').forEach((e,i) => {
        e.hidden = i > 1;
        e.classList.toggle('lit', i===0 || (i===1 && garden.paired));
      });
      view.setAttribute('aria-label', '花树双禽，春庭池上有拱桥、水榭和一只鹿。' +
        (garden.paired ? '双鸟隔枝相望，轻触枝头可再听和鸣。' : garden.flying ? '第二只鸟正从柳树后飞来。' : '花枝上停着一只鸟，轻触右侧空枝引来另一只鸟。'));
      const title = garden.paired ? '再听双鸟和鸣' : garden.flying ? '飞鸟正在归枝' : '轻点空枝，引来另一只鸟';
      const pin = pins.find(p => p.id === 'branch');
      if (pin) {
        pin.title = title;
        pin.b.setAttribute('aria-label',title);
        pin.b.setAttribute('aria-pressed',String(garden.paired));
      }
      $('hallLamp').setAttribute('aria-pressed',String(garden.light));
      $('status').textContent = garden.paired ? '双鸟相望，花树入锦' : garden.flying ? '循声而来，花枝轻颤' : '轻点右侧空枝，引鸟归来';
      $('again').hidden = !garden.paired && !garden.flying;
      return;
    }
    const count = lit.filter(Boolean).length;
    document.querySelectorAll('#beads i').forEach((e, i) => {
      e.hidden=false;
      e.classList.toggle('lit',lit[i]);
    });
    $('status').textContent = count === 5 ? '五星齐明，星河入锦' : count ? `已点亮 ${count} / 5 颗星` : '轻触星辰，点亮五星';
    $('again').hidden = !count;
  }

  function skipIntro() {
    introTime = INTRO_END;
    opening = 1;
    syncSceneControls();
    syncPinVisibility();
  }

  const isStudyActive = () => lightStudy.active || infoVis.active;

  // Study owns input even in 留景对照, where studyFold is zero. Keep it until
  // the last frame of the return animation, and never leave invisible buttons tabbable.
  function sceneEnabled() {
    return !inWorkshop && !isStudyActive() && studyFold === 0 && introTime >= INTRO_END;
  }

  function syncSceneControls() {
    const enabled = sceneEnabled();

    const studying = isStudyActive() || studyFold > 0;
    const intro = introTime < SPROUT_START + 0.25;
    if(isPlate()) $('skip-hint').classList.toggle('plate-caption',introTime>=.48 && introTime<2.64);
    if (main.inert !== inWorkshop) main.inert = inWorkshop;
    main.classList.toggle('intro-mode', intro);
    main.classList.toggle('studying', studying);
    if (sceneHeader.inert !== intro) sceneHeader.inert = intro;
    if (targets.hidden === enabled) {
      targets.hidden = !enabled;
      targets.inert = !enabled;
      sceneFooter.inert = !enabled;
      $('hint').disabled = !enabled;
      if (!enabled) {
        center();
        untip();
      }
    }
  }

  function activate(id) {
    if (!sceneEnabled()) return;
    if (seasonActive()) return seasons.activate(id.replace(/^season-/,''));
    if (isPlate()) {
      if (id===plate().cfg.lead||id==='listen') { targets.classList.remove('show');label('hint','显示互动提示',false); }
      untip();
      plate().activate(id);
      progress();
      return;
    }
    if (isSpring()) {
      untip();
      garden.activate(id);
      if (id==='branch' && garden.flying) {
        targets.classList.remove('show');
        label('hint','显示互动提示',false);
        $('toast').classList.remove('on');
      }
      progress();
      return;
    }
    if (id.startsWith('star')) {
      playStar(+id.slice(-1));
    } else {
      effects[id] = t;
      if (id === 'tree') {
        const lr = createRng(round(t * 1000) + 17);
        leafFall = Array.from({ length: 34 }, () => ({
          start: t + lr.rand() * 0.9,
          d: lr.R(2, 3.8),
          x: isKunlun()?lr.R(100,262):lr.R(128, 244),
          y: isKunlun()?lr.R(180,272):lr.R(218, 280),
          p: lr.R(0, 7),
          col: lr.pick(['#ffc854', '#f58021', '#c9511e'])
        }));
        audio.playInteraction('tree');
      }
      if (id === 'fire') {
        fire = !fire;
        $('fire').setAttribute('aria-pressed', String(fire));
        audio.setFire(fire);
        audio.playInteraction(fire ? 'fireOn' : 'fireOff');
      }
      if (id === 'horse') audio.playInteraction('horse');
      if (id === 'lake') {
        const jx = (Math.random() - 0.5) * 34;
        const jy = (Math.random() - 0.5) * 20;
        spawnLakeRipple(ANCHORS.lake.x + jx, ANCHORS.lake.y + jy);
      }
    }
  }

  // The study desk's own sound rows may play a note without re-opening the scene.
  function playStar(i) {
    audio.playStar(i);
    if (lit[i]) return;
    lit[i] = true;
    when[i] = t;
    pins[i].b.setAttribute('aria-pressed', 'true');
    audio.syncStarPads(lit);
    progress();
    if (lit.every(Boolean)) {
      finished = t;
      audio.playFinale(() => lit.every(Boolean));
      if (workshop) workshop.markCollected(1);
    }
  }

  // Initialize "收景读纹 · 研习案" Study Desk (观锦 / 析纹 / 识色 / 寻意)
  const infoVis = createInfoVis({
    starScene: () => isKunlun() ? kunlun : null,
    overlayEl: $('vis-overlay'),
    drawerEl: $('vis-drawer'),
    waveLeft: $('wave-l'),
    waveRight: $('wave-r'),
    getRenderMode: () => (hd2d ? hd2d.backend : 'Canvas 2D'),
    onReturnScene: () => {
      if (isPlate()) plate().setColorHighlight(-1);
      toast(isPlate() ? '重回' + plate().cfg.place : isSpring() ? '重回春庭' : '复展山河');
    },
    onSwitchLight: motifId => {
      if (isLightVol()) {
        toggleLightStudy(true);
        lightStudy.setMode('artifact');
        if (isPlate() && motifId) lightStudy.focusMotif(plate().cfg.motifs.findIndex(m=>m.id===motifId));
      }
    },
    onStreamColor: idx => {
      if (seasonActive()) seasons.highlight(idx);
      if (isPlate()) plate().setColorHighlight(idx);
    },
    onTabChange: tabId => {
      if (tabId === 'yi' && !inWorkshop && infoVis.active) workshop?.markCollected(volume);
    },
    onSelectStar: idx => {
      if (!infoVis.active || inWorkshop || isSpring() || isPlate()) return;
      if (!audio.enabled) {
        audio.setEnabled(true);
        $('mute').style.display = 'none';
        label('sound', '关闭声景与五音', true);
      }
      playStar(idx);
    }
  });

  // Light-UI single-canvas 3-state visualization for Vol 2 & Vol 3 (default lightweight mode + one-click 深读纹谱!)
  const lightStudy = createLightStudy($('vis-overlay'), $('light-hud'), {
    onClose: () => toggleLightStudy(false),
    onOpenDeep: motif => {
      toggleLightStudy(false);
      infoVis.setActive(true);
      if (isPlate() && motif) infoVis.focusStreamMotif(motif.id);
    },
    onModeChange: m => {
      if (m === 'artifact' && !inWorkshop && !isPlate()) workshop?.markCollected(volume);
    },
    onSwatch: (vol, idx) => {
      if (seasonActive()) seasons.highlight(idx);
      if (vol >= 3 && vol <= 6 && isPlate()) plate().setColorHighlight(idx);
    },
    onFocusMotif: m => {
      if (!m) {
        artZoomTarget = 1;
        artPanTargetX = 0;
        artPanTargetY = 0;
        return;
      }
      const insetX = isPlate() ? plate().cfg.win.x : isSpring() ? TANG_WINDOW.x : 24;
      const insetY = isPlate() ? plate().cfg.win.y : 36;
      const innerW = 600 - 2 * insetX;
      const innerH = 408 - 2 * insetY;
      const mx = X + (m.u - 0.5) * innerW;
      const my = (Y + 66 + insetY) + m.v * innerH;
      artZoomTarget = m.zoom || 2.35;
      artPanTargetX = clamp(X - mx, -210, 210);
      artPanTargetY = clamp((Y + 270) - my, -150, 150);
    }
  });
  function toggleLightStudy(next) {
    if (seasonActive() && next) seasons.pause();
    lightStudy.setActive(next);
    label('decode', next ? '复展画卷' : '透纹对照 · 收卷观锦', next);
    main.classList.toggle('light-studying', next);
    if (next) {
      clearTimeout(toastTimer);
      $('toast').classList.remove('on');
      center();
      untip();
    } else if (!inWorkshop) {
      $('decode').focus({ preventScroll: true });
    }
    syncSceneControls();
  }

  // Initialize Pre-Scroll Red-Thread Prologue & Shu Brocade Workshop Hub
  let workshop = null;
  function prepareGarden() {
    if (garden) return;
    garden = createGarden(audio, () => {
      workshop?.markCollected(2);
      progress();
    },quiet);
    garden.scroll.flatFrame = bakeFrame(garden.scroll.silk);
  }
  function prepareStream() {
    if (stream) return;
    stream = createStream(audio, done => {
      if (done) workshop?.markCollected(3);
      progress();
    }, quiet);
    stream.onReady = () => {
      if (isStream() && !inWorkshop) draw();
    };
    stream.scroll.onImageReady = () => {
      if (isStream() && !inWorkshop) draw();
    };
  }
  function prepareLantern() {
    if (lantern) return;

    lantern = createLantern(audio, done => {
      if (done) workshop?.markCollected(4);
      progress();
    }, quiet);
    lantern.scroll.onImageReady = () => {
      if (isLantern() && !inWorkshop) draw();
    };
  }
  function prepareSnow() {
    if (snow) return;
    snow = createSnow(audio, done => {
      if (done) workshop?.markCollected(5);
      progress();
    }, quiet);
    snow.scroll.flatFrame = bakeFrame(snow.scroll.silk, SNOW_BACK, SNOW_FRONT);
    snow.scroll.onImageReady = () => {
      snow.scroll.flatFrame = bakeFrame(snow.scroll.silk, SNOW_BACK, SNOW_FRONT);
      if (isSnow() && !inWorkshop) draw();
    };
  }
  function prepareRain() {
    if (rain) return;
    rain = createRain(audio, done => {
      if (done) workshop?.markCollected(6);
      progress();
    }, quiet);
    rain.scroll.flatFrame = bakeFrame(rain.scroll.silk, RAIN_BACK, RAIN_FRONT);
    rain.scroll.onImageReady = () => {
      rain.scroll.flatFrame = bakeFrame(rain.scroll.silk, RAIN_BACK, RAIN_FRONT);
      if (isRain() && !inWorkshop) draw();
    };
  }

  function openVolume(id = 1) {
    if (![1, 2, 3, 4, 5, 6].includes(id)) return;
    if (infoVis.active) infoVis.setActive(false);
    if (lightStudy.active) toggleLightStudy(false);
    if (id === 2) prepareGarden();
    if (id === 3) prepareStream();
    if (id === 4) prepareLantern();
    if (id === 5) prepareSnow();
    if (id === 6) prepareRain();
    seasons?.stop();
    main.classList.remove('season-active');
    volume = id;
    inWorkshop = false;
    if(id===5 || id===6)loadSeason(id);
    glCanvas.hidden=rainBackdrop();
    workshop?.hide();
    main.dataset.volume = String(volume);
    main.classList.toggle('plate-vol', isPlate());
    if (isPlate()) {
      const cfg = plate().cfg;
      if (plateView.getAttribute('src') !== cfg.photo) plateView.src = cfg.photo;
      plateView.alt = cfg.alt;
      $('skip-hint').dataset.caption = cfg.caption;
    }
    $('skip-hint').classList.remove('plate-caption');
    main.classList.remove('light-studying', 'garden-desk');
    document.title = isPlate() ? plate().cfg.docTitle : isSpring() ? '纹生 · 卷二 花树双禽' : '纹生 · 卷一 星汉长明';
    main.querySelector('.volume').innerHTML = isPlate()
      ? '<span class="num">' + plate().cfg.num + '</span>' + plate().cfg.title
      : isSpring()
        ? '<span class="num">卷二</span>花树双禽'
        : '<span class="num">卷一</span>星汉长明';
    if (!isSpring() && !isPlate()) view.setAttribute('aria-label',firstDescription);
    $('skip-hint').textContent = isPlate() ? plate().cfg.skip : isSpring() ? '轻触画卷，入园听春' : '轻触画卷，入卷生山河';
    label('decode', isLightVol() ? '透纹对照 · 收卷观锦' : '收景研习（观锦·析纹·识色·寻意）', false);
    targets.classList.remove('show');
    label('hint','显示互动提示',false);
    $('toast').classList.remove('on');
    clearTimeout(toastTimer);
    installPins();
    if (isLightVol()) {
      const asset = id === 2 ? garden.scroll.image : plate().scroll.image;
      lightStudy.setVolume(id, asset);
      infoVis.setVolume(id, asset);
    } else {
      infoVis.setVolume(1);
    }
    progress();
    studyFold = 0;
    stageShiftX = 0;
    artZoom = artZoomTarget = 1;
    artPanX = artPanTargetX = artPanY = artPanTargetY = 0;
    introTime = 0;
    opening = 0;
    center();
    untip();
    yaw = tilt = 0;
    audio.reset();
    audio.tryUnlock();
    syncSoundLabel();
    if (!isSpring() && !isPlate()) {
      audio.syncStarPads(lit);
      audio.setFire(fire);
    }
    then = performance.now();
    resize(true);
  }

  function openWorkshop(withPrologue = false) {
    seasons?.stop();
    main.classList.remove('season-active');
    inWorkshop = true;
    glCanvas.hidden=false;
    document.title = '纹生 · 蜀锦馆';
    // Leaving the valley silences its fire and chords. The collected stars
    // and the actual bonfire state are restored on the next entry.
    audio.reset();
    if (infoVis.active) infoVis.setActive(false);
    if (lightStudy.active) toggleLightStudy(false);
    syncSceneControls();
    untip();
    center();
    if (workshop) workshop.show(withPrologue);
  }

  if (typeof createWorkshop === 'function' && $('workshop')) {
    workshop = createWorkshop({
      rootEl: $('workshop'),
      canvasEl: $('ws-canvas'),
      audio,
      toggleSound,
      onEnterVolume: openVolume
    });
    if (inWorkshop) workshop.show(true);
    else workshop.hide();
  } else {
    inWorkshop = false;
  }

  if ($('back-ws')) {
    $('back-ws').onclick = () => {
      audio.playInteraction('shuttle');
      openWorkshop(false);
    };
  }

  infoVis.onToggle(active => {
    const deskVol = isSpring() || isPlate();
    label('decode', active ? (isPlate() ? '收起研习案，重回' + plate().cfg.place : isSpring() ? '收起研习案，重回春庭' : '收起研习案，复展山河') : (deskVol ? '透纹对照 · 收卷观锦' : '收景研习（观锦·析纹·识色·寻意）'), active);
    main.classList.toggle('garden-desk', active && deskVol);
    if (!active && isPlate()) plate().setColorHighlight(-1);
    if (!active && seasonActive()) seasons.highlight(-1);
    if (active && deskVol) {
      clearTimeout(toastTimer);
      $('toast').classList.remove('on');
    }
    if (deskVol) resize(true);
    syncSceneControls();
    if (active) {
      center();
      untip();
      $('vis-close').focus({ preventScroll: true });
    } else if (!inWorkshop && !lightStudy.active) {
      $('decode').focus({ preventScroll: true });
    }
  });

  $('decode').onclick = () => {
    skipIntro();
    if (infoVis.active) {
      infoVis.setActive(false);
      return;
    }
    if (isLightVol()) {
      toggleLightStudy(!lightStudy.active);
      return;
    }
    infoVis.setActive(true);
    toast('收景读纹，可切换观锦、析纹、识色、寻意');
  };

  $('again').onclick = () => {
    audio.reset();
    clearTimeout(toastTimer);
    $('toast').classList.remove('on');
    center();
    untip();
    if (infoVis.active) infoVis.setActive(false);
    if (lightStudy.active) toggleLightStudy(false);
    if (isPlate()) {
      targets.classList.remove('show');
      label('hint','显示互动提示',false);
      if(seasonActive())seasons.reset();
      else plate().reset();
      introTime = opening = 0;
      syncSceneControls();
      progress();
      return;
    }
    if (isSpring()) {
      garden.reset();
      introTime = opening = 0;
      syncSceneControls();
      progress();
      return;
    }
    leafFall = [];
    lakeRipples = [];
    fire = false;
    $('fire').setAttribute('aria-pressed', 'false');
    for (const k in effects) effects[k] = -99;
    // Always replay the full 2D brocade -> 3D tilt -> sprout opening sequence!
    introTime = 0;
    opening = 0;
    syncSceneControls();
    lit.fill(false);
    when.fill(-100);
    finished = -99;
    pins.slice(0, 5).forEach(p => p.b.setAttribute('aria-pressed', 'false'));
    progress();
  };

  function tip(p) {
    if (!sceneEnabled()) return;
    if (isSpring() && garden.flying && p.id==='branch') return;
    hover = p.id;
    const b = $('bubble');
    b.textContent = isRain()&&p.id==='basin'&&rain.completed?'点莲花重听雨曲':p.title;
    b.style.left = p.b.style.left;
    b.style.top = (parseFloat(p.b.style.top) - p.b.offsetHeight / 2 - 4) + 'px';
    b.hidden = false;
  }
  function untip() {
    hover = '';
    $('bubble').hidden = true;
    $('bubble').textContent = '';
  }

  function pin(id, title, loc, size, toggleable = false) {
    const b = document.createElement('button');
    const p = { id, title, loc, b, size };
    b.className = 'target ' + (id.startsWith('star') ? 'star' : 'secret');
    b.id = id;
    b.setAttribute('aria-label', title);
    if (toggleable) b.setAttribute('aria-pressed', 'false');
    $('targets').append(b);
    b.onpointerenter = e => { if (e.pointerType === 'mouse' && !hold) tip(p); };
    b.onpointerleave = untip;
    b.onfocus = () => { if (b.matches(':focus-visible')) tip(p); };
    b.onblur = untip;
    b.onclick = e => { if (!e.detail) activate(id); };
    pins.push(p);
  }

  function syncPinVisibility() {
    const visCheck = isPlate() && plate().isAnchorVisible;
    if (!visCheck || seasonActive()) return;
    for (const p of pins) {
      const shown = !!visCheck(p.id);
      if (p.b.hidden === shown) {
        p.b.hidden = !shown;
        p.b.disabled = !shown;
      }
    }
  }

  function installPins() {
    targets.replaceChildren();
    pins = [];
    if (seasonActive()) {
      for (const [key,title,x,y,d,size] of seasons.pins()) pin('season-'+key,title,[x,y,d],size);
      return;
    }
    if (isPlate()) {
      for (const [key, title, x, y, d, size] of plate().anchors)
        pin(key, title, [x, y, d], size, false);
      syncPinVisibility();
      return;
    }
    if (isSpring()) {
      for (const [key,title,x,y,d,size] of garden.anchors)
        pin(key,title,[x,y,d],size,key==='branch'||key==='hallLamp');
      return;
    }
    STARS.forEach((st,i)=>{
      pin('star'+i,st.label,[st.x,st.y,st.d],round(38*max(1,st.scale*.92)),true);
      pins[i].b.setAttribute('aria-pressed',String(lit[i]));
    });
    for (const key of ['tree','horse','fire','lake']) {
      const a=ANCHORS[key];
      pin(key,a.title,[a.x,a.y,a.d],a.size,key==='fire');
    }
    $('fire').setAttribute('aria-pressed',String(fire));
  }

  function updatePins() {
    if (!sceneEnabled()) return;
    syncPinVisibility();
    // 标记固定在正面位置，侧转期间暂隐，松手回正后恢复。
    targets.classList.toggle('turning',seasonActive() && seasons.moving);
    for (const p of pins) {
      if (p.b.hidden) continue;
      if (seasonActive()) p.loc = seasons.tracking(p.id) || p.loc;
      const [x, y] = point(...p.loc), s = p.b.style;
      s.left = round(x * kx) + 'px';
      s.top = round(y * ky) + 'px';
      const size = max(p.id.startsWith('star') ? 34 : 36, round(p.size * kx));
      s.width = s.height = size + 'px';
      if (hover === p.id) tip(p);
    }
  }

  // Transparently unlock Web Audio on the very first user gesture if Chrome paused autoplay on cold load
  function unlockAudioOnGesture() {
    if (!audio.enabled) return;
    const wasRunning = audio.running;
    audio.tryUnlock();
    if (!wasRunning && !isLightVol() && !inWorkshop) {
      audio.syncStarPads(lit);
      audio.setFire(fire);
    }
  }
  window.addEventListener('pointerdown', unlockAudioOnGesture, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudioOnGesture, { capture: true, passive: true });

  function rainPointer(e,depth){
    const b=main.getBoundingClientRect();
    return screenToCard((e.clientX-b.left)/kx,(e.clientY-b.top)/ky,depth);
  }
  function start(e) {
    if (e.button !== 0 || !e.isPrimary || hold) return;
    if (inWorkshop || isStudyActive() || studyFold > 0) return;
    // Clicking during the 2D brocade showcase smoothly triggers the 2D -> 3D fold & sprout transition (never teleports past it!)
    if (introTime < HOLD_END) {
      introTime = HOLD_END;
      return;
    }
    if (introTime < INTRO_END) {
      skipIntro();
      return;
    }
    if (seasonActive())return;
    hold = { x: e.clientX, y: e.clientY, a: yaw, b: tilt, button: e.target.closest('.target'), moved: false, id: e.pointerId, owner: e.currentTarget };
    if(isSnow()){
      const b=main.getBoundingClientRect();
      hold.brush=hold.button?.id==='plum'||snow.hit(d=>screenToCard((e.clientX-b.left)/kx,(e.clientY-b.top)/ky,d))==='plum';
    }
    if(isStream()){
      const b=main.getBoundingClientRect();
      const cx=(e.clientX-b.left)/kx, cy=(e.clientY-b.top)/ky;
      const hitItem=stream.hit(d=>screenToCard(cx,cy,d));
      if(hold.button?.id==='bough'||hitItem==='bough'){
        hold.streamBrush=true;
      }else if(stream.completed&&(!hold.button||hold.button.id==='pool')&&!hitItem&&isOnLakeScreen(cx,cy)){
        hold.streamWater=true;
      }
    }
    if(isRain()){
      const key=hold.button?.id;
      if(key?.startsWith('pearl')){
        hold.instrument=true;
        rain.music.sweep(312+84*Number(key.slice(5)),166);
        untip();progress();
      }else if(!key){
        const [wx,wy]=rainPointer(e,.04);
        const b=main.getBoundingClientRect();
        if(isOnLakeScreen((e.clientX-b.left)/kx,(e.clientY-b.top)/ky)&&hypot(wx-468,(wy-324)*1.35)>41){
          hold.pool=true;
          rain.music.attract(wx,wy);
        }
      }
    }
    if(isRain()&&!hold.instrument&&!hold.pool&&!rain.completed&&!rain.state.weaving){
      const b=main.getBoundingClientRect();
      if(hold.button?.id==='basin'||rain.hit(d=>screenToCard((e.clientX-b.left)/kx,(e.clientY-b.top)/ky,d))==='basin'){
        hold.listen=true;hold.pressedAt=performance.now();
        rain.listen(.001);untip();
      }
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e) {
    if (!sceneEnabled() || seasonActive()) return;
    if (hold && e.pointerId === hold.id) {
      const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
      if (hypot(dx, dy) > 5) hold.moved = true;
      if(hold.instrument){
        rain.music.sweep(...rainPointer(e,.34));
        return;
      }
      if(hold.pool){
        const [x,y]=rainPointer(e,.04);
        if(y>=279&&y<=416&&x>=245&&x<=694)rain.music.attract(x,y);
        return;
      }
      if(hold.listen){
        if(hold.triggered||hypot(dx,dy)<max(18,30*kx))return;
        hold.listen=false;
        rain.listen(0);
      }
      if(hold.brush&&hold.moved){
        untip();
        const f=clamp(abs(dx)/clamp(75*kx,25,94));
        if(!hold.triggered){
          snow.setBrush(f);
          if(f>=1){hold.triggered=true;activate('plum')}
        }
        return;
      }
      if(hold.streamBrush&&hold.moved){
        untip();
        const f=clamp(hypot(dx,dy)/clamp(70*kx,24,88));
        if(!hold.triggered){
          stream.setBrush(f);
          if(f>=1){hold.triggered=true;activate('bough')}
        }
        return;
      }
      if(hold.streamWater&&hold.moved){
        untip();
        const b=main.getBoundingClientRect();
        const cx=(e.clientX-b.left)/kx, cy=(e.clientY-b.top)/ky;
        if(isOnLakeScreen(cx,cy))stream.traceWater(...screenToWater(cx,cy));
        return;
      }
      if (hold.moved) {
        untip();
        aimX = clamp(hold.a - dx / (kx * 13), -15, 15);
        aimY = clamp(hold.b + dy / (ky * 17), -5, 5);
      }
    } else if (!quiet && !hold && introTime >= INTRO_END && e.pointerType === 'mouse' && !e.target.closest('button,#vis-drawer')) {
      aimX = 4 * (e.clientX / innerWidth - 0.5);
      aimY = 2 * (e.clientY / innerHeight - 0.5);
    }
  }
  function end(e) {
    if (!sceneEnabled() || !hold || e.pointerId !== hold.id) return;
    if(hold.instrument){center();return}
    if(hold.streamBrush&&hold.triggered){center();return}
    if(hold.streamWater&&hold.moved){center();return}
    if(hold.listen){
      if(!hold.triggered&&performance.now()-hold.pressedAt>=1280){rain.listen(1);hold.triggered=true;activate('listen')}
      if(!hold.triggered)spawnLakeRipple(468,322);
      center();
      return;
    }
    if (!hold.moved) {
      const rectBox = main.getBoundingClientRect();
      const cx = (e.clientX - rectBox.left) / kx;
      const cy = (e.clientY - rectBox.top) / ky;
      if (hold.button) {
        if (hold.button.id === 'lake' || hold.button.id === 'pond') {
          // The smallest touch target can extend beyond the water on narrow phones.
          const [wx, wy] = isSpring() && !isOnLakeScreen(cx,cy)
            ? hold.button.id === 'pond' && pins.find(p=>p.id==='pond').loc
            : screenToWater(cx, cy);
          spawnLakeRipple(wx, wy);
        } else {
          activate(hold.button.id);
        }
      } else {
        // 小屏上花冠、桥头的可见像素同样可点，键盘仍使用固定热点。
        const item = isKunlun() ? kunlun.hit(d=>screenToCard(cx,cy,d)) : isPlate() && plate().hit(d=>screenToCard(cx, cy, d));
        if (item) activate(item);
        else if (isOnLakeScreen(cx, cy)) spawnLakeRipple(...screenToWater(cx, cy));
      }
    }
    center();
  }

  for (const node of [view, $('targets')]) {
    node.addEventListener('pointerdown', start);
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', center);
  }
  main.addEventListener('pointermove', drag);
  main.onpointerleave = () => { if (!hold) center(); };
  window.onblur = center;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (lightStudy.active && lightStudy.focusedMotif >= 0) {
        lightStudy.focusMotif(-1);
        return;
      }
      if (lightStudy.active) toggleLightStudy(false);
      if (infoVis.active) infoVis.setActive(false);
      center();
      untip();
    }
  });

  function buildPortraitSky() {
    if (H <= 860) {
      portrait = null;
      portraitKey = '';
      return;
    }
    const nextKey = `${W}x${H}`;
    if (portraitKey === nextKey && portrait) return;
    portraitKey = nextKey;
    const pr = createRng(805);
    portrait = sheet(W, H);
    const skyTop = Y - 145, skyBottom = Y + 450;
    for (let i = 0; i < 1200; i++) {
      const x = pr.I(0, W), y = pr.I(0, H);
      if (y > skyTop && y < skyBottom) continue;
      if (y < H * 0.08 && (x < 260 || x > W - 210)) continue;
      if (y > H * 0.84) continue;
      const col = pr.pick(['#b6b8f548', '#b8deff72', '#a3b2f034', '#f2c47c3e']);
      if (i % 75 === 0) gleam(portrait, x, y, 1, '#ffe6a878');
      else dot(portrait, x, y, col, 1);
    }
  }

  function resize(immediate = false) {
    // 保存卷三/卷四时采用完整的正面构图，屏幕上多出的留白不进入成图。
    const captureMarket = exporting && (isLantern() || isStream());
    const vw = captureMarket ? 960 : max(1, view.clientWidth);
    const vh = captureMarket ? 540 : max(1, view.clientHeight);
    const scale = min(vw / 960, vh / 540);
    W = max(960, round(vw / scale / 2) * 2);
    H = round(vh / scale / 2) * 2;
    X = W / 2;
    Y = H / 2 - 270;
    kx = vw / W;
    ky = vh / H;
    // 卷一原稿为 1672 细格，桌面采用 1.5 倍细分；卷三为 836 真像素格，960×540 恰好 1:1 且导出 1920×1080 整倍锐利！
    backing = isLantern() ? LA_GRID * (W*H <= 1250000 ? 2 : 1) : isKunlun() && W*H < 1100000 ? 1.5 : 1;
    view.width = 2*round(W*backing/2);
    view.height = 2*round(H*backing/2);
    ctx.imageSmoothingEnabled = false;
    if (immediate) {
      buildPortraitSky();
    } else {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { buildPortraitSky(); draw(); }, 120);
    }
    draw();
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden || inWorkshop || waitingForScroll()) {
      then = now;
      return;
    }
    const elapsed = now - then;
    if (elapsed < 12) return;
    const dt = min(0.05, elapsed * 0.001);
    then = now;
    t += dt;
    if (introTime < INTRO_END) {
      introTime = min(INTRO_END, introTime + dt);
      if (quiet && isPlate()) introTime = introTime < UNROLL_END ? UNROLL_END : introTime>HOLD_END ? INTRO_END : introTime;
    }
    // Symmetric study-fold animation (3D landscape folds flat -> 2D artifact stands upright!)
    const studyTarget = (lightStudy.active && lightStudy.mode === 'artifact')
      || (infoVis.active && infoVis.studyMode === 'artifact') ? 1 : 0;
    const foldStep = (quiet && isPlate()) ? 1 : dt / (isLantern() && studyFold < .35 ? 1.85
      : (isKunlun() || isStream()) && studyFold < .44 ? 2.15 : 1.1);
    if (studyFold < studyTarget) studyFold = min(studyTarget, studyFold + foldStep);
    else if (studyFold > studyTarget) studyFold = max(studyTarget, studyFold - foldStep);

    // Smooth real-canvas zoom & pan when inspecting 2D brocade motifs via breathing dots
    if (!lightStudy.active || lightStudy.mode !== 'artifact') {
      artZoomTarget = 1;
      artPanTargetX = 0;
      artPanTargetY = 0;
    }
    const zf = quiet && isPlate() ? 1 : 1 - Math.exp(-dt * 8.5);
    artZoom += (artZoomTarget - artZoom) * zf;
    artPanX += (artPanTargetX - artPanX) * zf;
    artPanY += (artPanTargetY - artPanY) * zf;
    if (abs(artZoom - artZoomTarget) < 0.002) artZoom = artZoomTarget;
    if (abs(artPanX - artPanTargetX) < 0.2) artPanX = artPanTargetX;
    if (abs(artPanY - artPanTargetY) < 0.2) artPanY = artPanTargetY;

    // Smooth horizontal framing shift when Study Desk drawer is open on desktop (Vol 1 only; Vol 2/3 use .garden-desk split)
    const drawerOpen = !isLightVol() && infoVis.active && main.clientWidth >= 820 && infoVis.studyMode === 'artifact';
    const targetShiftX = drawerOpen ? -(362 * 0.5 / kx) : 0;
    stageShiftX += (targetShiftX - stageShiftX) * (1 - Math.exp(-dt * 7.5));
    if (abs(stageShiftX - targetShiftX) < 0.25) stageShiftX = targetShiftX;

    const f = 1 - Math.exp(-dt * (hold ? 15 : 6));
    yaw += (aimX - yaw) * f;
    tilt += (aimY - tilt) * f;
    if (abs(yaw - aimX) < 0.015) yaw = aimX;
    if (abs(tilt - aimY) < 0.015) tilt = aimY;
    const sceneLive = sceneEnabled()
      || (lightStudy.active && lightStudy.mode === 'scene')
      || (infoVis.active && infoVis.studyMode === 'scene');
    if (isSpring() && sceneLive) garden.tick(dt);
    if(hold?.listen&&!hold.triggered&&isRain()&&sceneEnabled()){
      const f=clamp((now-hold.pressedAt)/1280);
      rain.listen(f);
      if(f>=1){
        hold.triggered=true;
        activate('listen');rain.listen(0);
      }
    }
    if (seasonActive()) {
      if (sceneEnabled()) seasons.tick(now);
    } else if (isPlate() && sceneEnabled()) plate().tick(dt);
    lastTelemetry = audio.getTelemetry(dt);
    draw();
  }

  $('save').onclick = () => {
    if (!sceneEnabled()) return;
    const spring = isSpring();
    const creek = isPlate();
    const cfg = creek ? plate().cfg : null;
    exporting = true;
    const prevIntro = introTime, prevFold = studyFold, prevShift = stageShiftX, a = yaw, b = tilt, prevHover = hover;
    introTime = INTRO_END;
    studyFold = 0;
    stageShiftX = 0;
    hover = '';
    yaw = tilt = 0;
    const reframe = (isLantern() || isStream()) && (W!==960 || H!==540);
    if (reframe) resize(true); else draw();
    const captureSrc = seasonActive() ? seasons.capture() : hd2d ? glCanvas : view;
    const c = sheet(1920, 1080);
    if (seasonActive()) c.drawImage(captureSrc,0,0,1920,1080);
    else c.drawImage(captureSrc, (X - 480) * backing, Y * backing, 960 * backing, 540 * backing, 0, 0, 1920, 1080);
    c.shadowColor = '#070b1c';
    c.shadowBlur = 10;
    c.fillStyle = '#ffdfad';
    c.font = '46px "STKaiti","KaiTi","Songti SC","SimSun",serif';
    c.fillText(creek ? cfg.exportTitle : spring ? '卷二  ·  花树双禽' : '卷一  ·  星汉长明', 115, isLantern() ? 64 : isStream() ? 78 : 118);
    c.font = '26px "Songti SC","SimSun","STKaiti",serif';
    c.fillText(creek ? cfg.exportSub : spring ? '唐黄地花树对鸟纹锦' : '“五星出东方利中国”锦', 108, isLantern() ? 104 : isStream() ? 118 : 169);
    c.textAlign = 'center';
    c.font = '28px "STKaiti","KaiTi","Songti SC","SimSun",serif';
    c.fillText(creek ? cfg.verse : spring ? GARDEN_VERSE : '湖心收星火，万里照归途。', 960, 1013);
    c.textAlign = 'right';
    c.font = '32px "STKaiti","KaiTi","Songti SC","SimSun",serif';
    c.fillText('纹 生', 1802, 1013);

    introTime = prevIntro;
    studyFold = prevFold;
    stageShiftX = prevShift;
    hover = prevHover;
    exporting = false;
    yaw = a;
    tilt = b;
    if (reframe) resize(true); else draw();

    const triggerDownload = (href, revoke) => {
      const link = document.createElement('a');
      link.download = creek ? cfg.file : spring ? '纹生·花树双禽.png' : '纹生·星汉长明.png';
      link.href = href;
      link.click();
      if (revoke) setTimeout(() => URL.revokeObjectURL(href), 1500);
      toast('已生成画卷');
    };
    if (c.canvas.toBlob) {
      c.canvas.toBlob(blob => {
        if (blob) triggerDownload(URL.createObjectURL(blob), true);
        else triggerDownload(c.canvas.toDataURL('image/png'), false);
      }, 'image/png');
    } else {
      triggerDownload(c.canvas.toDataURL('image/png'), false);
    }
  };

  window.__WENSHENG__ = {
    skipIntro,
    openVolume,
    openWorkshop,
    seekIntro(sec) {
      inWorkshop = false;
      if (workshop) workshop.hide();
      introTime = clamp(sec, 0, INTRO_END);
      draw();
    },
    get state() {
      return {
        ctx, view, glCanvas, main, X, Y, W, H, inWorkshop, volume,
        starArt: isKunlun() ? {blue:kunlun.blue,layers:Object.keys(kunlun.pieces).length,folds:kunlun.folds?.snapshot(),stage:kunlun.scroll.rest,
          wind:kunlun.wind.state(),artwork:kunlun.proof.length} : null,
        garden: isSpring() ? garden.state : null,
        stream: isStream() ? stream.state : null,
        lantern: isLantern() ? lantern.state : null,
        snow: isSnow() ? (seasonActive()?seasons.state:snow.state) : null,
        rain: isRain() ? (seasonActive()?seasons.state:rain.state) : null,
        workshopMode: workshop ? workshop.mode : 'hidden',
        workshopRenderer: workshop?.renderer, mood: workshop?.moodName,
        collectedCount: workshop ? workshop.collectedCount : 0,
        introTime, INTRO_END, opening, studyFold,
        enabled: audio.enabled, renderMode: hd2d ? hd2d.backend : 'Canvas 2D',
        yaw, tilt, lit: [...lit], fire, effects: { ...effects }, pins,
        infoVisActive: infoVis.active,
        studyTab: infoVis.currentTab, audioRunning:audio.running,
        lightStudyActive: lightStudy.active,
        lightStudyMode: lightStudy.mode,
        artZoom,
        atEdge, border, ridges, far, lake, watchBank, mid, near, front, pathArt,
        boughs, company, signal
      };
    }
  };

  kunlun?.loaded.then(()=>{
    kunlun.positions.stars.forEach(([x,y,rx,ry],i)=>{
      Object.assign(STARS[i],{x,y,rx,ry,halo:'#b6dfff55'});
    });
    for(const key of ['tree','fire','horse','lake']){
      const [x,y,d,size]=kunlun.positions[key];
      Object.assign(ANCHORS[key],{x,y,d,size});
    }
    if(volume===1) {
      installPins();
      resize(true);
    }
  },()=>{ if(volume===1)resize(true); /* 解码失败时保留程序绘制的旧景。 */ });
  window.addEventListener('resize', () => resize(false));
  const volumeHash = () => ['#v1', '#v2', '#v3', '#v4', '#v5', '#v6'].indexOf(location.hash) + 1;
  window.addEventListener('hashchange', () => {
    if (volumeHash()) openVolume(volumeHash());
  });
  if (inWorkshop) {
    installPins();
    resize(true);
  } else openVolume(volumeHash() || 1);
  requestAnimationFrame(loop);
})();
