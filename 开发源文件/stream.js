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
  const life = createStreamLife(pieces);
  const dawnFx = createStreamDawn(pieces);
  const weave = createStreamWeave(pieces);
  const finale = createStreamFinale(pieces);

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
  let pavilionCheerAt = -100, swallowSwoopAt = -100, waterfallSurgeAt = -100, bridgeGlowAt = -100;
  let koiLure = null;

  // 严格按物理真实前后深度分层排序（杜绝树遮竹篮、右前坡切桥头等遮挡错乱！）：
  // 远竹(d=-1.04) → 水面与后岸 → 飞瀑/修竹/老树(d≈-0.62) → 分水石/竹亭/桥灯 → 中前左岸与右前汀步坡 → 浣锦台+锁点红丝 → 斜轨拱桥 → 前景三石
  const TERRAIN_BACK = ['bankBackL', 'bankTreeR'];
  const TERRAIN_MID = ['bankMidL', 'bankFrontR'];
  const TERRAIN_FRONT = ['frontL', 'frontC', 'frontR'];
  const ALL_CASTERS = ['farBambooC', 'waterfall', 'bambooBackR', 'bambooBackL', 'tree', 'stoneDiv', 'pavilion', 'bridgeLampL', 'basket', 'bridge'];
  const WATER_PUNCH_LAYERS = ['bankBackL', 'stoneDiv', 'bankMidL', 'bankTreeR', 'bankFrontR', 'basket', 'bridge', 'frontL', 'frontC', 'frontR'];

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
      bridgeGlowAt = age;
      pavilionCheerAt = age;
      swallowSwoopAt = age;
      audio?.playStar(2, .73); // 369.99 Hz（角 · 契约第 3 音）
    } else if (i === 2) {
      addRipple(325, 380, 1.35);
      pavilionCheerAt = age;
      swallowSwoopAt = age;
      bridgeGlowAt = age;
      life.triggerGust(1.35);
      spawnGust(656, 114, 14);
      audio?.playStar(0, .73); // 440×0.975=429 Hz（羽古琴滑音起音 · 契约第 4 音）
      audio?.playInteraction('lake', -.64);
      completed = true;
      completedAt = age;
      finale.start(quiet);
      onChange(true);
      return;
    }
    onChange(false);
  }

  function triggerBough(sx = 656, sy = 114) {
    boughShake = 1;
    life.triggerGust(1.25);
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
      pavilionCheerAt = age;
      audio?.playStreamNote(pavilionLit ? 659.25 : 587.33, -.38, 'chime', .04);
      return;
    }
    if (id === 'waterfall') {
      waterfallSurgeAt = age;
      addRipple(586, 260, 1.2);
      audio?.playInteraction('silkRinse', .18);
      return;
    }
    // 主交互完成前，除花枝、竹亭与飞瀑彩蛋外不提前触发落花或解锁进度（严守 stream.cjs 契约！）
    if (!completed) return;

    if (id === 'foam') {
      addRipple(479, 256, 1.15);
      spawnPetal(1, false, 479, 256, .24);
      audio?.playStreamNote(739.99, .02, 'chime', .046);
    } else if (id === 'bridge') {
      bridgeGlowAt = age;
      swallowSwoopAt = age;
      pavilionCheerAt = age;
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
      life.triggerGust(.7);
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
    // 3) 浣锦石台、竹篮与石台浣锦女（点击浣锦女同样触发扬锦浣丝！）
    const [kx, ky] = at(streamD(322));
    if (kx >= 650 && kx <= 762 && ky >= 242 && ky <= 326) return 'basket';
    // 4) 宋式朱栏拱桥
    const [bx, by] = at(streamD(346));
    if (bx >= 360 && bx <= 592 && by >= 266 && by <= 394 && abs((by - 326) - (bx - 468) * .26) <= 42) return 'bridge';
    // 5) 溪心分水青石
    const [fx, fy] = at(streamD(263));
    if (hypot((fx - 479) / 34, (fy - 250) / 22) <= 1) return 'foam';
    // 6) 三级飞瀑彩蛋（严避开花枝与空水面测试点）
    const [wx, wy] = at(streamD(258));
    if (wx >= 518 && wx <= 608 && wy >= 180 && wy <= 254) return 'waterfall';
    return '';
  }

  function tick(dt) {
    age += dt;
    life.tickWind(dt);
    if (boughShake > 0) boughShake = max(0, boughShake - dt * 1.45);
    weave.updateKoi(dt, age, koiLure, getClimax(), quiet);
    finale.tick(dt, {
      rinse: () => {
        rinseAt = age;
        addRipple(638, 314, 1.05);
        audio?.playInteraction('silkRinse', .34);
      },
      cheer: () => { pavilionCheerAt = age; },
      swoop: () => { swallowSwoopAt = age; bridgeGlowAt = age; },
      gust: s => { life.triggerGust(s); boughShake = max(boughShake, .55); },
      petalBurst: () => { spawnGust(656, 114, 16); },
      note: (f, p, k, v) => audio?.playStreamNote(f, p, k, v),
      egret: p => audio?.playInteraction('egret', p)
    });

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
  function getClimax() {
    if (!completed) return 0;
    return quiet ? 1 : smooth((age - completedAt) / 1.8);
  }

  function reset() {
    activated.fill(false);
    stageAt.fill(-100);
    heroes.length = gusts.length = rings.length = tracePts.length = 0;
    tracksUsed.clear();
    age = 0; started = completed = false; completedAt = -100;
    focusHue = -1; pavilionLit = true;
    boughShake = 0; brushAmt = 0; rinseAt = -100; nextTrack = 0; lastTraceAt = -100;
    pavilionCheerAt = swallowSwoopAt = waterfallSurgeAt = bridgeGlowAt = -100;
    koiLure = null;
    weave.resetKoi();
    finale.reset();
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
    // 严格裁在左右米金内绫边下方，岸坡与溪水藏入绫边 9px 零缝隙、零溢出卷杆！
    const pts = [
      point(480 - STREAM_REAR_HALF + 22, STREAM_BACK + 1, -1),
      point(480 + STREAM_REAR_HALF - 22, STREAM_BACK + 1, -1),
      point(480 + STREAM_FRONT_HALF - 30, STREAM_FRONT - 3, 1),
      point(480 - STREAM_FRONT_HALF + 30, STREAM_FRONT - 3, 1)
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
      // 修竹、远竹与绛花老树绕各自真实地脚同步随春风微摆（点触/轻拂花树叠加弹性摇曳）
      if (!matte && !quiet && p.spec.foot?.length) {
        const fx = streamX(p.spec.foot[0]), fy = streamY(p.spec.foot[1]);
        let ang = life.swayAngle(id, fx, age, quiet);
        if (id === 'tree' && (boughShake > .005 || brushAmt > .005)) {
          ang += sin(boughShake * PI * 4.5) * .026 * boughShake - brushAmt * .022;
        }
        if (abs(ang) > .0004) {
          q.translate(fx, fy);
          q.rotate(ang);
          q.translate(-fx, -fy);
        }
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

  // ==================== 对接 world.js 的完整绘制接口（内置终章多幕电影运镜） ====================
  let lastG = null, lastX = 480, lastY = 0, lastOpening = 0, lastStudy = false;

  function getCamera(opening = lastOpening, study = lastStudy) {
    return finale.cameraTransform(opening, study, quiet);
  }

  function applyCameraCtx(c, cam) {
    if (!cam.active) return;
    c.translate(lastX, lastY + 270);
    c.scale(cam.zoom, cam.zoom);
    c.translate(-lastX + cam.panX, -(lastY + 270) + cam.panY);
  }

  function makeParallaxPoint(point, cam) {
    if (!cam.active || (abs(cam.yawPan) < 1e-4 && abs(cam.pitchPan) < 1e-4)) return point;
    const slantAdd = cam.yawPan * .024;
    const stretchAdd = 1 - .015 * cam.yawPan * cam.yawPan;
    return (x, y, d) => {
      const [px, py] = point(x, y, d);
      return [
        px - 20 * d * cam.yawPan + (x - 480) * (stretchAdd - 1),
        py + 5.2 * d * cam.pitchPan + slantAdd * (x - 480)
      ];
    };
  }

  function drawSky(ctx, X, Y, point, opening, study) {
    lastX = X; lastY = Y; lastOpening = opening; lastStudy = !!study;
    if (!sprites.ready) return;
    const dawn = getDawnLevel(), climax = getClimax();
    const cam = getCamera(opening, study);
    const pt = makeParallaxPoint(point, cam);
    // 先铺满全屏深青晓空底层（不受运镜缩限），彻底避免拉远运镜时画面四周出现任何接缝！
    dawnFx.drawBackdrop(ctx, X, Y, dawn, climax);
    ctx.save();
    applyCameraCtx(ctx, cam);
    dawnFx.drawSky(ctx, X, Y, pt, dawn, quiet ? 0 : age, opening, quiet, study, climax);
    finale.drawSky(ctx, X, Y, pt, opening, study);
    if (!study && opening > .45) finale.captureSky(ctx, X, Y);
    ctx.restore();
  }

  function drawScroll(ctx, point, g, opening, introTime, studyFold) {
    lastG = g;
    if (!sprites.ready) return;
    const cam = getCamera(opening, studyFold > .001 || lastStudy);
    const pt = makeParallaxPoint(point, cam);
    ctx.save();
    applyCameraCtx(ctx, cam);
    scrollRig.backCloth(ctx, pt, g, opening, introTime, studyFold);
    // 平展 2D 阶段（开卷 / 研习观锦）直接在 frame() 内绘出前层实绘卷杆与红锦底边，支持 artZoom 同步缩放！
    if (opening <= .002) {
      scrollRig.over(ctx, pt, g);
    }
    ctx.restore();
  }

  function render({ ctx, point, opening, hover, study, guides }) {
    if (!sprites.ready) return;
    folds.update(opening);
    const dawn = getDawnLevel();
    const climax = getClimax();
    const stageAmt = getStageAmounts();
    const cam = getCamera(opening, study);
    const pt = makeParallaxPoint(point, cam);

    ctx.save();
    applyCameraCtx(ctx, cam);

    // 1) 远谷晨雾竹影（立于卷背上沿之外，最远景深 d=-1.04）
    drawFoldedPiece(ctx, pt, 'farBambooC', dawn);

    // 2) 翡翠溪水层 + 后景贴卷地形（统一裁入内卷米金绫边下方，±15° 拖动零脱边、零重影！）
    const waterVis = smooth((opening - .14) / .34);
    if (waterVis > .005) {
      ctx.save();
      clipScrollInterior(ctx, pt);
      ground(ctx, pt, q => {
        q.save();
        q.globalAlpha *= waterVis;
        waterRig.draw(q, quiet ? 0 : age, dawn, opening, quiet);
        finale.reflectWater(q, opening);
        if (opening > .35) {
          const wAlpha = smooth((opening - .35) / .45);
          q.save();
          q.globalAlpha *= wAlpha;
          weave.renderWaterOverlay(q, stageAmt, stageAt, age, focusHue, rings, tracePts, heroes, climax, quiet);
          q.restore();
        }
        paperShadows(q);
        q.restore();
      });
      for (const id of TERRAIN_BACK) drawFoldedPiece(ctx, pt, id, dawn);
      ctx.restore();
    }

    // 3) 远中景直立纸景（严格按由远及近景深排序：飞瀑 d=-0.65 → 亭右竹/亭左竹 → 绛花老树 d=-0.61，老树枝冠自然探出飞瀑上方且位于竹篮后方！）
    drawFoldedPiece(ctx, pt, 'waterfall', dawn, false, q => {
      dawnFx.drawWaterfallLive(q, age, dawn, waterfallSurgeAt, climax, quiet);
      finale.drawWaterfallRainbow(q);
    });
    drawFoldedPiece(ctx, pt, 'bambooBackR', dawn);
    drawFoldedPiece(ctx, pt, 'bambooBackL', dawn);
    drawFoldedPiece(ctx, pt, 'tree', dawn);

    // 4) 溪心分水石 (d=-0.56) → 浣花竹亭+赏春仕女 (斜轨 d=-0.41..-0.33) → 桥头木灯 (d=-0.35)
    drawFoldedPiece(ctx, pt, 'stoneDiv', dawn);
    drawFoldedPiece(ctx, pt, 'pavilion', dawn, false, q => life.drawPavilionFigure(q, age, dawn, pavilionLit, pavilionCheerAt, climax, quiet));
    drawFoldedPiece(ctx, pt, 'bridgeLampL', dawn);

    // 5) 左右中前景贴卷岸坡（bankMidL 与 bankFrontR 必须在 bridge 与 basket 之前绘制，确保桥台与石阶稳落汀步土路之上！）
    ctx.save();
    clipScrollInterior(ctx, pt);
    for (const id of TERRAIN_MID) drawFoldedPiece(ctx, pt, id, dawn);
    ctx.restore();

    // 6) 浣锦石台竹篮 + 浣锦女 (斜轨 d=-0.08..-0.01) + 严格锁点于竹篮口的活水浣丝红缎（零脱离！）
    drawFoldedPiece(ctx, pt, 'basket', dawn, false, q => life.drawWashingMaiden(q, age, dawn, rinseAt, focusHue, climax, quiet));
    if (opening > .55) {
      ctx.save();
      clipScrollInterior(ctx, pt);
      ctx.globalAlpha *= smooth((opening - .55) / .35);
      weave.drawWashingSilk(ctx, folds, pt, age, rinseAt, focusHue, climax, quiet);
      ctx.restore();
    }

    // 7) 宋式朱栏曲木拱桥（斜轨 rail 锁死左岸 bankMidL d=-0.04 与右岸 bankFrontR d=+0.50，落脚严丝合缝！）
    drawFoldedPiece(ctx, pt, 'bridge', dawn);

    // 8) 最前景贴卷花石（frontL、frontC、frontR 压住画卷前缘与拱桥右下角微沿，形成地道立体纵深！）
    ctx.save();
    clipScrollInterior(ctx, pt);
    for (const id of TERRAIN_FRONT) drawFoldedPiece(ctx, pt, id, dawn);
    ctx.restore();

    // 9) 悬停微光反馈（克制雅致，不抢像素质感）
    if (guides && hover && opening > .92) {
      const target = anchors.find(a => a[0] === hover);
      if (target) {
        const [hx, hy] = pt(target[2], target[3], target[4]);
        pixelGlow(ctx, hx, hy, target[5] * .45, target[5] * .3, '#ffe79c52', 5, 1.5, .72);
      }
    }

    ctx.restore();
  }

  function renderFront({ ctx, point, opening, guides }) {
    if (!sprites.ready) return;
    const dawn = getDawnLevel();
    const climax = getClimax();
    const cam = getCamera(opening, lastStudy);
    const pt = makeParallaxPoint(point, cam);
    ctx.save();
    applyCameraCtx(ctx, cam);
    // 1) 前景实绘豪华卷框（米金内绫边 + 绛红绣花边 + 左右青碧花锦卷杆 + 雕刻金木轴头）自然包住溪谷边缘
    if (lastG && opening > .002) {
      scrollRig.over(ctx, pt, lastG);
    }
    // 2) 亭窗与桥头暖灯呼吸晕、清潭锦鲤跃波戏花、剪水三紫燕、绛花树冠花雨流光、空中飘落花瓣与首次轻拂引导弧
    if (opening > .22) {
      dawnFx.drawLanternGlows(ctx, folds, pt, age, dawn, pavilionLit, bridgeGlowAt, climax, quiet);
      finale.drawLeapingKoi(ctx, pt, opening, (rx, ry) => addRipple(rx, ry, 1.15));
      life.drawSwallows(ctx, pt, age, dawn, swallowSwoopAt, opening, climax, quiet);
      dawnFx.drawCanopyAtmosphere(ctx, folds, pt, age, dawn, focusHue, climax, quiet);
      weave.drawAirPetalsAndGuide(ctx, heroes, gusts, folds, pt, age, started, opening, guides, quiet);
    }
    ctx.restore();
  }

  // 精确可点与 WebGL2 折射水面蒙版：铺设实绘 water 轮廓并用岸坡/桥/石/篮台镂空；
  // 运镜期间直接对缓存蒙版做矩阵推拉，零重复光栅化，全端保持高帧率！
  let maskCache = null, maskKey = '';
  function mask(c, onCardCtx, point) {
    if (!sprites.ready || !point) return;
    const cam = getCamera(lastOpening, lastStudy);
    const cw = c.canvas.width, ch = c.canvas.height;
    const [ax, ay] = point(480, STREAM_BACK, -1);
    const [bx, by] = point(480, STREAM_FRONT, 1);
    const foldStep = round((folds.byName.get('frontR')?.s || 0) * 10);
    const key = `${cw}x${ch}|${round(ax)},${round(ay)}|${round(bx)},${round(by)}|${foldStep}`;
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
    if (cam.active) {
      c.save();
      applyCameraCtx(c, cam);
      c.drawImage(maskCache.canvas, 0, 0);
      c.restore();
    } else {
      c.drawImage(maskCache.canvas, 0, 0);
    }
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
        finale: {
          active: finale.active,
          age: finale.age,
          progress: finale.progress,
          camera: finale.cameraTransform(lastOpening, lastStudy, quiet),
          cranes: finale.craneTelemetry()
        },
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
