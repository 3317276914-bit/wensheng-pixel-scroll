'use strict';
// 卷三《浣花春晓》· 实绘真像素立体书画卷核心引擎（对齐卷一 star.js 与卷四 lantern.js 水准）。
// 融合 29 层 Bayer 量化真像素景片、折线立体书开合、实时物理流溪、双时辰微明→春晓光影与活水《落花流水锦》织纹。
function createStream(audio, onChange = () => {}, quiet = false) {
  const photoScroll = streamScroll();
  let readyCallback = null;
  const sprites = createStreamSprites(() => readyCallback?.());
  const pieces = sprites.pieces;
  const scrollRig = createStreamScroll(pieces, photoScroll);
  const folds = createStreamFolds(STREAM_PIECES, streamX, streamY, streamD);
  const waterRig = createStreamWater(pieces);
  const dawnFx = createStreamDawn(pieces);
  const weave = createStreamWeave();

  // 兼容旧版 world.js 对 P.sky 的占位读取（实际天幕由 drawSky 直接绘制）
  const skyPlaceholder = sheet(1, 1);

  const cfg = {
    win: LUOHUA_WINDOW,
    backY: STREAM_BACK,
    frontY: STREAM_FRONT,
    border: STREAM_BORDER,
    motifs: STREAM_MOTIFS,
    verse: STREAM_VERSE,
    photo: LUOHUA_PHOTO,
    alt: '落花流水锦，蜀锦织绣博物馆复原织造，图源成都博物馆',
    bg: '#081a22',
    num: '卷三',
    title: '浣花春晓',
    docTitle: '纹生 · 卷三 浣花春晓',
    caption: '落花流水锦　·　蜀锦织绣博物馆复原织造（图源成都博物馆）',
    skip: '轻触画卷，入溪寻锦',
    hint: '轻点或轻拂花枝，落花入溪织就锦纹；也可点按竹亭、石桥与浣锦竹篮',
    sound: '溪水、浣丝与五音',
    soundOn: '已开启溪水、浣丝与五音',
    place: '溪畔',
    lead: 'bough',
    exportTitle: '卷三  ·  浣花春晓',
    exportSub: '取意《落花流水锦》（蜀锦织绣博物馆复原织造）',
    file: '纹生·浣花春晓.png'
  };

  // 严格保持 5 个主/副交互锚点（匹配 stream.cjs 契约：完成前仅显 1 个花枝主点，完成后全显 5 个）
  const anchors = [
    ['bough',  '轻触红花老树，抖落落花随春溪织锦', 660, 102, streamD(250), 116],
    ['foam',   '溪心分水青石 · 落花过石生卷浪',     479, 250, streamD(263), 50],
    ['bridge', '宋式朱栏拱桥 · 落花穿桥汇春溪',     469, 320, streamD(346), 88],
    ['pool',   '浣花清潭 · 曲水连纹织就成锦',       325, 380, streamD(380), 82],
    ['basket', '浣锦石台与竹篮 · 轻触溪中浣丝',     709, 285, streamD(322), 54]
  ];

  const activated = [false, false, false];
  const stageAt = [-100, -100, -100];
  const heroes = [], gusts = [], rings = [], tracePts = [];
  const tracksUsed = new Set();
  const light = { x: 401, y: 269, d: streamD(276), amt: .08 };

  let age = 0, started = false, completed = false, completedAt = -100;
  let focusHue = -1, pavilionLit = true;
  let boughShake = 0, brushAmt = 0, rinseAt = -100, nextTrack = 0, lastTraceAt = -100;
  let koiLure = null;

  // 景片绘制分层顺序（区分贴卷地形 TERRAIN 与直立纸景 STANDING，所有贴卷地形统一裁入内卷边界，±15° 拖动零脱边！）
  const TERRAIN_BACK = ['bankBackL', 'bankTreeR'];
  const STANDING_BACK = ['farBambooC', 'waterfall', 'bambooBackL', 'bambooBackR', 'pavilion'];
  const STANDING_MID = ['stoneDiv', 'bridgeLampL'];
  const STANDING_HERO = ['bridge', 'basket', 'tree'];
  const TERRAIN_FRONT = ['bankFrontR', 'frontL', 'frontC', 'frontR'];
  const ALL_CASTERS = [...STANDING_BACK, ...STANDING_MID, ...STANDING_HERO];
  const WATER_PUNCH_LAYERS = ['bankBackL', 'stoneDiv', 'bankMidL', 'bankTreeR', 'bridge', 'basket', 'bankFrontR', 'frontL', 'frontC', 'frontR'];

  function addRipple(x, y, scale = 1) {
    rings.push({ x, y, born: age, scale });
    if (rings.length > 10) rings.shift();
  }

  function spawnGust(sx, sy, count = 7) {
    if (quiet) return;
    const cols = ['#df4249', '#f36056', '#ff886e', '#c73837', '#ffb68d'];
    for (let i = 0; i < count; i++) {
      gusts.push({
        x: sx + (Math.random() - .5) * 90,
        y: sy + (Math.random() - .5) * 42,
        vx: -26 - Math.random() * 44,
        vy: 30 + Math.random() * 32,
        born: age,
        dur: 1.15 + Math.random() * .75,
        seed: Math.random() * tau,
        col: cols[i % cols.length]
      });
    }
    if (gusts.length > 36) gusts.splice(0, gusts.length - 36);
  }

  function spawnPetal(track, hero = false, sx = 656, sy = 114, startU = -1) {
    const tr = ((track % STREAM_TRACKS.length) + STREAM_TRACKS.length) % STREAM_TRACKS.length;
    tracksUsed.add(tr);
    const onWater = quiet || startU >= 0;
    heroes.push({
      track: tr,
      hero,
      phase: onWater ? 'water' : 'fall',
      fallU: 0,
      u: startU >= 0 ? startU : (quiet ? .04 : 0),
      sx,
      sy,
      seed: Math.random() * tau,
      speed: hero ? .275 : (.29 + Math.random() * .055),
      hit0: false, hit1: false, hit2: false
    });
    if (heroes.length > 18) heroes.shift();
  }

  function unlockStage(i) {
    if (activated[i]) return;
    activated[i] = true;
    stageAt[i] = age;
    if (i === 0) {
      addRipple(479, 256, 1.1);
      audio?.playStar(3, .73); // 493.88 Hz（徵 · 契约第 2 音）
    } else if (i === 1) {
      addRipple(450, 326, 1.15);
      audio?.playStar(2, .73); // 369.99 Hz（角 · 契约第 3 音）
    } else if (i === 2) {
      addRipple(325, 380, 1.35);
      audio?.playStar(0, .73); // 440×0.975=429 Hz（羽古琴滑音起音 · 契约第 4 音）
      audio?.playInteraction('lake', -.64);
      completed = true;
      completedAt = age;
      if (!quiet) {
        audio?.playStreamNote(587.33, -.15, 'flute', .045);
        setTimeout(() => { if (completed) audio?.playStreamNote(739.99, .10, 'flute', .042); }, 360);
        setTimeout(() => { if (completed) audio?.playStreamNote(880.00, .24, 'flute', .048); }, 720);
        setTimeout(() => { if (completed) audio?.playInteraction('egret', .14); }, 980);
      }
      onChange(true);
      return;
    }
    onChange(false);
  }

  function triggerBough(sx = 656, sy = 114) {
    boughShake = 1;
    spawnGust(sx, sy, completed ? 8 : 11);
    if (!started) {
      started = true;
      if (quiet) {
        // 减少动态模式下立即按精确音序 [293.66, 493.88, 369.99, 429] 完成三段
        audio?.playStar(4, .59);
        unlockStage(0);
        unlockStage(1);
        unlockStage(2);
        return;
      }
      audio?.playStar(4, .59); // 293.66 Hz（宫 · 契约第 1 音）
      spawnPetal(0, true, sx, sy);
      onChange(false);
      return;
    }
    if (!completed) {
      spawnPetal(1 + (nextTrack++ % 3), false, sx, sy);
      audio?.playInteraction('lake', .22);
      return;
    }
    spawnPetal(nextTrack++, false, sx, sy);
    audio?.playStreamNote([587.33, 659.25, 739.99, 880.00][nextTrack % 4], .32, 'guqin', .044);
  }

  function activate(id, x, y) {
    if (id === 'bough') {
      triggerBough(Number.isFinite(x) ? x : 656, Number.isFinite(y) ? y : 114);
      return;
    }
    if (id === 'pavilion') {
      pavilionLit = !pavilionLit;
      audio?.playStreamNote(pavilionLit ? 659.25 : 587.33, -.38, 'chime', .04);
      return;
    }
    // 主交互完成前，除花枝与竹亭外不提前触发落花或解锁进度（严守 stream.cjs 契约！）
    if (!completed) return;

    if (id === 'foam') {
      addRipple(479, 256, 1.15);
      spawnPetal(1, false, 479, 256, .24);
      audio?.playStreamNote(739.99, .02, 'chime', .046);
    } else if (id === 'bridge') {
      addRipple(450, 326, 1.2);
      spawnPetal(2, false, 450, 326, .42);
      audio?.playStreamNote(880.00, -.06, 'chime', .046);
    } else if (id === 'pool') {
      addRipple(325, 380, 1.25);
      koiLure = { x: 325, y: 380, t: age };
      spawnPetal(3, false, 325, 380, .66);
      audio?.playStreamNote(587.33, -.34, 'chime', .046);
    } else if (id === 'basket') {
      rinseAt = age;
      addRipple(640, 314, 1.05);
      spawnPetal(2, false, 640, 314, .18);
      audio?.playInteraction('silkRinse', .36);
    } else if (id === 'pond' && Number.isFinite(x) && Number.isFinite(y)) {
      addRipple(x, y, .95);
      koiLure = { x, y, t: age };
      audio?.playInteraction('lake', clamp((x - 480) / 360, -.7, .7));
    }
  }

  // 轻拂花枝手势进度（0..1，指针拖动树冠时树枝微倾，拖满即振落落花）
  function setBrush(f) {
    brushAmt = clamp(f);
    if (brushAmt > .02) boughShake = max(boughShake, brushAmt * .55);
  }
  function releaseWater() {
    // 抬手后保留 2.2 秒余韵，让双锦鲤游至指尖划过的水丝处再自然散开
    if (koiLure) koiLure.t = min(koiLure.t, age - .35);
  }

  // 完成后指尖在翡翠溪面划水引丝、引逗锦鲤
  function traceWater(x, y) {
    if (!completed) return;
    if (age - lastTraceAt < .055) return;
    lastTraceAt = age;
    tracePts.push({ x, y, t: age });
    if (tracePts.length > 36) tracePts.shift();
    koiLure = { x, y, t: age };
    if (tracePts.length % 5 === 1) {
      addRipple(x, y, .62);
      audio?.playInteraction('lake', clamp((x - 480) / 360, -.7, .7));
    }
  }

  function hit(local) {
    const at = d => typeof local === 'function' ? local(d) : local;
    // 1) 右上绛花老树冠（完整覆盖 (718,76) 等任意树冠点）
    const [tx, ty] = at(streamD(250));
    if (tx >= 488 && tx <= 838 && ty >= 16 && ty <= 178 && hypot((tx - 664) / 172, (ty - 98) / 84) <= 1.05) return 'bough';
    // 2) 竹亭（点击切换灯笼暖亮，非第 6 锚点）
    const [px, py] = at(streamD(276));
    if (px >= 232 && px <= 376 && py >= 154 && py <= 292) return 'pavilion';
    // 3) 浣锦石台与竹篮
    const [kx, ky] = at(streamD(322));
    if (abs(kx - 709) <= 58 && abs(ky - 285) <= 44) return 'basket';
    // 4) 宋式朱栏拱桥
    const [bx, by] = at(streamD(346));
    if (bx >= 360 && bx <= 592 && by >= 266 && by <= 394 && abs((by - 326) - (bx - 468) * .26) <= 42) return 'bridge';
    // 5) 溪心分水青石（其余开阔水面交由 waterMask 与水丝划水手势响应）
    const [fx, fy] = at(streamD(263));
    if (hypot((fx - 479) / 34, (fy - 250) / 22) <= 1) return 'foam';
    return '';
  }

  function tick(dt) {
    age += dt;
    if (boughShake > 0) boughShake = max(0, boughShake - dt * 1.45);
    weave.updateKoi(dt, age, koiLure, quiet);

    for (let i = heroes.length - 1; i >= 0; i--) {
      const h = heroes[i];
      if (h.phase === 'fall') {
        h.fallU += dt * (h.hero ? 1.45 : 1.55);
        if (h.fallU >= 1) {
          h.phase = 'water';
          const s = streamTrackAt(h.track, 0);
          addRipple(s.x, s.y, .85);
        }
      } else {
        h.u += dt * h.speed;
        if (h.hero) {
          if (!h.hit0 && h.u >= .25) { h.hit0 = true; unlockStage(0); }
          if (!h.hit1 && h.u >= .55) { h.hit1 = true; unlockStage(1); }
          if (!h.hit2 && h.u >= .86) { h.hit2 = true; unlockStage(2); }
        }
        if (h.u >= 1.02) heroes.splice(i, 1);
      }
    }
    while (gusts.length && age - gusts[0].born > gusts[0].dur) gusts.shift();
    while (rings.length && age - rings[0].born > 1.85) rings.shift();
    while (tracePts.length && age - tracePts[0].t > 1.65) tracePts.shift();

    const dawn = getDawnLevel();
    light.amt = (.055 + .075 * dawn) * (pavilionLit ? 1 : .45);
  }

  function getStageAmounts() {
    return [0, 1, 2].map(i => activated[i] ? (quiet ? 1 : smooth((age - stageAt[i]) / .85)) : 0);
  }
  function getDawnLevel() {
    const a = getStageAmounts();
    return clamp((a[0] + a[1] + a[2]) / 3);
  }

  function reset() {
    activated.fill(false);
    stageAt.fill(-100);
    heroes.length = gusts.length = rings.length = tracePts.length = 0;
    tracksUsed.clear();
    age = 0; started = completed = false; completedAt = -100;
    focusHue = -1; pavilionLit = true;
    boughShake = 0; brushAmt = 0; rinseAt = -100; nextTrack = 0; lastTraceAt = -100;
    koiLure = null;
    weave.resetKoi();
  }

  // ==================== 卷面地面投影与单层真像素双时辰绘制 ====================
  function ground(c, point, fn) {
    const [a, b] = point(480, STREAM_BACK, -1);
    const [u, v] = point(580, STREAM_BACK, -1);
    const [j, k] = point(480, STREAM_FRONT, 1);
    c.save();
    c.transform((u - a) / 100, (v - b) / 100, (j - a) / (STREAM_FRONT - STREAM_BACK), (k - b) / (STREAM_FRONT - STREAM_BACK), a, b);
    c.translate(-480, -STREAM_BACK);
    fn(c);
    c.restore();
  }

  function clipScrollInterior(c, point) {
    const pts = [
      point(480 - STREAM_REAR_HALF + 3, STREAM_BACK + 1, -1),
      point(480 + STREAM_REAR_HALF - 3, STREAM_BACK + 1, -1),
      point(480 + STREAM_FRONT_HALF - 5, STREAM_FRONT - 3, 1),
      point(480 - STREAM_FRONT_HALF + 5, STREAM_FRONT - 3, 1)
    ];
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.clip();
  }

  function putPiece(c, id, dawn, matte = false) {
    const p = pieces[id];
    if (!p) return;
    c.imageSmoothingEnabled = false;
    if (!matte && p.cool && dawn < .999) {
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

  function drawFoldedPiece(c, point, id, dawn, matte = false, extra = null) {
    const p = pieces[id];
    if (!p) return;
    folds.project(c, id, point, (q, h) => {
      // 树冠被点触/轻拂时围绕树脚轻盈摇曳
      const isTree = id === 'tree' && !matte && !quiet && (boughShake > .005 || brushAmt > .005);
      if (isTree) {
        const fx = streamX(p.spec.foot[0]), fy = streamY(p.spec.foot[1]);
        q.translate(fx, fy);
        q.rotate(sin(boughShake * PI * 4.5) * .026 * boughShake - brushAmt * .022);
        q.translate(-fx, -fy);
      }
      // 折起过程中的立体纸页高光沿（对齐卷一 star.js！）
      if (!matte && h.cos > .03 && p.edge) {
        q.save();
        q.globalAlpha *= .58 * h.cos;
        q.drawImage(p.edge, p.box[0], p.box[1] - .8 / max(h.s, .2), p.box[2], p.box[3]);
        q.restore();
      }
      putPiece(q, id, dawn, matte);
      if (extra && !matte) extra(q, h);
      if (!matte && h.cos > .02 && p.shade) {
        q.save();
        q.globalAlpha *= .24 * h.cos * h.cos;
        q.drawImage(p.shade, ...p.box);
        q.restore();
      }
    });
  }

  // 折起途中所有立景在卷面投下柔和的纸景折影（随 opening=1 自然收敛）
  function paperShadows(c) {
    for (const id of ALL_CASTERS) {
      const p = pieces[id], h = folds.byName.get(id);
      if (!p?.shade || !h || h.s <= .02 || h.cos <= .01) continue;
      const { m, q } = h, k = -h.lean * .68 * h.cos, v = .13 * h.s + .042 * h.cos + k * m;
      c.save();
      c.transform(1 + k * m, (1 + v) * m, -k, -v, k * q, (1 + v) * q);
      c.globalAlpha *= .44 * h.s * h.cos;
      c.drawImage(p.shade, ...p.box);
      c.restore();
    }
  }

  // ==================== 对接 world.js 的完整绘制接口 ====================
  let lastG = null;

  function drawSky(ctx, X, Y, point, opening, study) {
    if (!sprites.ready) return;
    dawnFx.drawSky(ctx, X, Y, point, getDawnLevel(), quiet ? 0 : age, opening, quiet, study);
  }

  function drawScroll(ctx, point, g, opening, introTime, studyFold) {
    lastG = g;
    if (!sprites.ready) return;
    scrollRig.backCloth(ctx, point, g, opening, introTime, studyFold);
    // 平展 2D 阶段（开卷 / 研习观锦）直接在 frame() 内绘出前层实绘卷杆与红锦底边，支持 artZoom 同步缩放！
    if (opening <= .002) {
      scrollRig.over(ctx, point, g);
    }
  }

  function render({ ctx, point, opening, hover, study, guides }) {
    if (!sprites.ready) return;
    folds.update(opening);
    const dawn = getDawnLevel();
    const stageAmt = getStageAmounts();

    // 1) 翡翠溪水层 + 后中景贴卷地形（统一裁入内卷梯形，±15° 极速拖动时绝无任何岸边滑出卷杆！）
    const waterVis = smooth((opening - .14) / .34);
    if (waterVis > .005) {
      ctx.save();
      clipScrollInterior(ctx, point);
      ground(ctx, point, q => {
        q.save();
        q.globalAlpha *= waterVis;
        waterRig.draw(q, quiet ? 0 : age, dawn, opening, quiet);
        if (opening > .35) {
          const wAlpha = smooth((opening - .35) / .45);
          q.save();
          q.globalAlpha *= wAlpha;
          weave.drawKoi(q, age, quiet);
          weave.drawBrocadeWater(q, stageAmt, age, focusHue, quiet);
          weave.drawRipplesAndTrace(q, rings, tracePts, age, quiet);
          weave.drawWaterPetals(q, heroes, age, quiet);
          q.restore();
        }
        paperShadows(q);
        q.restore();
      });
      // 后中景贴卷岸坡严格随卷面深度贴合且裁入内卷
      for (const id of TERRAIN_BACK) drawFoldedPiece(ctx, point, id, dawn);
      ctx.restore();
    }

    // 2) 远中景直立纸景（远竹、飞瀑、修竹、浣花竹亭）
    for (const id of STANDING_BACK) {
      if (id === 'waterfall') {
        drawFoldedPiece(ctx, point, id, dawn, false, q => dawnFx.drawWaterfallLive(q, age, dawn, quiet));
      } else {
        drawFoldedPiece(ctx, point, id, dawn);
      }
    }

    // 2b) 左岸中景苔石岸灯坡（严裁入内卷，自然压住竹脚）+ 分水青石与桥头木灯
    ctx.save();
    clipScrollInterior(ctx, point);
    drawFoldedPiece(ctx, point, 'bankMidL', dawn);
    ctx.restore();
    for (const id of STANDING_MID) drawFoldedPiece(ctx, point, id, dawn);

    // 3) 英雄前景直立纸景（宋式朱栏拱桥、浣锦石台竹篮 + 活水浣丝红缎、苍干绛花老树）
    drawFoldedPiece(ctx, point, 'bridge', dawn);
    drawFoldedPiece(ctx, point, 'basket', dawn);
    if (opening > .55) {
      ctx.save();
      clipScrollInterior(ctx, point);
      ground(ctx, point, q => {
        q.save();
        q.globalAlpha *= smooth((opening - .55) / .35);
        weave.drawWashingSilk(q, age, rinseAt, focusHue, quiet);
        q.restore();
      });
      ctx.restore();
    }
    drawFoldedPiece(ctx, point, 'tree', dawn);

    // 4) 前景贴卷花坡与四角苔石（严格裁入内卷，紧贴卷杆与底锦边，零飘出！）
    ctx.save();
    clipScrollInterior(ctx, point);
    for (const id of TERRAIN_FRONT) drawFoldedPiece(ctx, point, id, dawn);
    ctx.restore();

    // 5) 悬停微光反馈（克制雅致，不抢像素质感）
    if (guides && hover && opening > .92) {
      const target = anchors.find(a => a[0] === hover);
      if (target) {
        const [hx, hy] = point(target[2], target[3], target[4]);
        pixelGlow(ctx, hx, hy, target[5] * .45, target[5] * .3, '#ffe79c52', 5, 1.5, .72);
      }
    }
  }

  function renderFront({ ctx, point, opening, guides }) {
    if (!sprites.ready) return;
    const dawn = getDawnLevel();
    // 1) 前景实绘豪华卷框（绛红绣花边 + 左右青碧花锦卷杆 + 雕刻金木轴头）自然包住溪谷边缘
    if (lastG && opening > .002) {
      scrollRig.over(ctx, point, lastG);
    }
    // 2) 亭窗与桥头暖灯呼吸晕、绛花树冠金粉流光、空中飘落花瓣与首次轻拂引导弧
    if (opening > .22) {
      dawnFx.drawLanternGlows(ctx, folds, point, age, dawn, pavilionLit, quiet);
      dawnFx.drawCanopyAtmosphere(ctx, folds, point, age, dawn, focusHue, quiet);
      weave.drawAirPetalsAndGuide(ctx, heroes, gusts, folds, point, age, started, opening, guides, quiet);
    }
  }

  // 精确可点与 WebGL2 折射水面蒙版：铺设实绘 water 轮廓并用岸坡/桥/石/篮台镂空；静止姿态缓存结果大幅提速！
  let maskCache = null, maskKey = '';
  function mask(c, onCardCtx, point) {
    if (!sprites.ready || !point) return;
    const cw = c.canvas.width, ch = c.canvas.height;
    const [ax, ay] = point(480, STREAM_BACK, -1);
    const [bx, by] = point(480, STREAM_FRONT, 1);
    const key = `${cw}x${ch}|${round(ax * 2)},${round(ay * 2)}|${round(bx * 2)},${round(by * 2)}|${folds.byName.get('frontR')?.s.toFixed(3)}`;
    if (!maskCache || maskCache.canvas.width !== cw || maskCache.canvas.height !== ch) {
      maskCache = sheet(cw, ch);
      maskKey = '';
    }
    if (key !== maskKey) {
      maskKey = key;
      maskCache.clearRect(0, 0, cw, ch);
      maskCache.save();
      clipScrollInterior(maskCache, point);
      ground(maskCache, point, q => putPiece(q, 'water', 1, true));
      maskCache.globalCompositeOperation = 'destination-out';
      for (const id of WATER_PUNCH_LAYERS) {
        drawFoldedPiece(maskCache, point, id, 1, true);
      }
      maskCache.restore();
    }
    c.drawImage(maskCache.canvas, 0, 0);
  }

  function setColorHighlight(idx) { focusHue = idx; }
  const isAnchorVisible = id => completed || id === 'bough';
  const reveal = () => {};
  const lift = () => {};
  const unfold = (d, open) => smooth((open - .14 * (d + 1)) / .68);

  return {
    cfg,
    scroll: photoScroll,
    sky: skyPlaceholder,
    anchors,
    activated,
    light,
    rings,
    isAnchorVisible,
    set onReady(fn) { readyCallback = fn; if (sprites.ready) fn?.(); },
    get ready() { return sprites.ready; },
    get failed() { return sprites.failed; },
    get completed() { return completed; },
    get age() { return age; },
    get progress() { return getDawnLevel(); },
    get groundDepth() { return streamD; },
    get state() {
      return {
        age,
        started,
        completed,
        activated: [...activated],
        heroCount: heroes.length,
        rippleCount: rings.length,
        tracksUsed: [...tracksUsed],
        focus: focusHue,
        pavilionLit,
        luring: !!(koiLure && age - koiLure.t < 2.2),
        ready: sprites.ready,
        folds: folds.snapshot()
      };
    },
    tick,
    reset,
    activate,
    setBrush,
    releaseWater,
    traceWater,
    hit,
    mask,
    drawSky,
    drawScroll,
    render,
    renderFront,
    reveal,
    lift,
    unfold,
    setColorHighlight
  };
}
