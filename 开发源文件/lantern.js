'use strict';
/* ── 卷四《灯火丰年》交互与场景状态机（纯代码像素重绘版） ───────────────────
   接口严格对齐 world.js：createLantern(audio, onChange, quiet)
   - 街景 100% 由 lantern_art.js / lantern_sprites.js 的像素原语烘焙与运行时整数绘制。
   - 不内嵌任何街景位图/base64，不用 screen 大橙雾，不缩放旋转主画布。
   - 物理相连部件（灯杆+挑臂+挂绳+灯身、摊位+挂灯、牌楼+檐灯、横绳+四字灯）全部在同一个
     d 深度的 onCard 回调内绘制，鼠标视差时绝不脱钩撕裂。
   - 场景总绘制统一包在 clipContours 内，锦面织锦镶边与两侧画轴干净露出。
──────────────────────────────────────────────────────────────────────── */

const LANTERN_ANCHOR_LIST = [
  ['lamp', '点亮街口宫灯，引燃满街灯火', LANTERN_ENTRY.x, LANTERN_ENTRY.y, LANTERN_ENTRY.d, 62],
  ['arch', '街尾牌楼 · 檐灯连到牌坊', 480, 188, -0.07, 56],
  ['tassel', '谷穗宫灯 · 灯旁垂穗', LANTERN_TASSEL_LAMP.x, LANTERN_TASSEL_LAMP.y, LANTERN_TASSEL_LAMP.d, 48],
  ['bees', '五谷丰登字灯 · 绕灯金蜂', 400, 88, LANTERN_ROPE_D, 38],
  ['spin', '灯摊走马灯 · 团窠圆灯', LANTERN_SPIN.x, LANTERN_SPIN.y, LANTERN_SPIN.d, 48]
];

const LANTERN_ANCHOR_META = {
  lamp: { x: LANTERN_ENTRY.x, y: LANTERN_ENTRY.y, d: LANTERN_ENTRY.d, w: 76, h: 104 },
  arch: { x: 480, y: 180, d: -0.07, w: 250, h: 98 },
  tassel: { x: LANTERN_TASSEL_LAMP.x, y: LANTERN_TASSEL_LAMP.y + 4, d: LANTERN_TASSEL_LAMP.d, w: 52, h: 92 },
  bees: { x: 480, y: 92, d: LANTERN_ROPE_D, w: 280, h: 62 },
  spin: { x: LANTERN_SPIN.x, y: LANTERN_SPIN.y, d: LANTERN_SPIN.d, w: 52, h: 80 }
};

function createLantern(audio, onChange = () => {}, quiet = false) {
  const art = createLanternArt();
  const scroll = lanternScroll();

  const cfg = {
    win: LANTERN_WINDOW, backY: LANTERN_BACK, frontY: LANTERN_FRONT, border: LANTERN_BORDER,
    motifs: LANTERN_MOTIFS, verse: LANTERN_VERSE, photo: LANTERN_PHOTO,
    alt: '灯笼锦（仿制），图源经济观察网', bg: LANTERN_BG, num: '卷四', title: '灯火丰年',
    docTitle: '纹生 · 卷四 灯火丰年', caption: '灯笼锦（仿制）　·　图源经济观察网',
    skip: '轻触画卷，入街观灯', hint: '点街口宫灯、牌坊、谷穗灯、字灯或走马灯',
    sound: '长街灯会与五音', soundOn: '已开启长街灯会与五音', place: '长街', lead: 'lamp',
    exportTitle: '卷四  ·  灯火丰年', exportSub: '取意《灯笼锦》（仿制）', file: '纹生·灯火丰年.png'
  };

  /* ── 状态 ── */
  let age = 0;
  const activated = [false, false, false];
  const stageAt = [-99, -99, -99];
  let completed = false, completedAt = -99;
  let mainLit = false, mainAt = -99, heroLit = 0;
  let tasselLit = 0, spinKick = 0, spinAngle = 0, beeBoost = 0;
  let reach = -0.05, finaleLevel = 0, fwAmbientAcc = 0, fwAmbientIdx = 0, laneIdx = 0;
  const wordLit = [false, false, false, false], wordOrder = [];
  const wordLitAt = [-99, -99, -99, -99];
  const wordGlow = [0.14, 0.14, 0.14, 0.14]; // 闭包内平滑亮度（禁止挂在函数静态属性上跨实例残留）
  let focusHue = -1;
  let studyForce = false;

  // 刚体单摆：L 与真实挂绳净长一致
  const entryMetrics = lsPalaceMetrics(LANTERN_ENTRY.s);
  const tasselMetrics = lsPalaceMetrics(LANTERN_TASSEL_LAMP.s);
  const spinMetrics = lsMetricsSpin(LANTERN_SPIN.s);
  const wordMetrics = lsRoundMetrics(LANTERN_WORD_S);

  const heroCord = max(10, round((LANTERN_ENTRY.y + entryMetrics.topOff) - LANTERN_ENTRY.hookY));
  const tasselCord = max(8, round((LANTERN_TASSEL_LAMP.y + tasselMetrics.topOff) - LANTERN_TASSEL_LAMP.hookY));
  const heroPend = { th: 0, om: 0, L: heroCord };
  const tasselPend = { th: 0, om: 0, L: tasselCord };

  for (const l of art.lamps) {
    const m = l.kind === 'palace' ? lsPalaceMetrics(l.s) : lsRoundMetrics(l.s);
    const topOff = l.kind === 'palace' ? m.topOff : m.topYOff;
    l.cordLen = max(5, round(l.y + topOff - l.hookY));
    l.lit = 0.08; l.kick = 0; l.om = 0; l.th = 0;
    l.stage = l.layer === 'paifang' || l.u <= LANTERN_STAGE_U[0] ? 0 : l.u <= LANTERN_STAGE_U[1] ? 1 : 2;
  }
  const lampOn = l => completed || activated[l.stage] || (mainLit && l.u <= reach + 0.012);
  // 减弱动态时，摆动、飞舞和闪烁都停在同一时刻，点灯进度照常推进。
  const phase = () => quiet ? 1.3 : age;
  const heroSpeed = quiet ? 0.46 : 0.155;

  // 动态粒子
  const heros = [];        // 主火星 {u, born}
  const sparks = [];       // 金火星 {x,y,vx,vy,born,life,d,base,col,g}
  const grains = [];       // 谷穗金雨 {x,y,vx,vy,born,seed}
  const fireworks = [];    // 烟花 {x,y,vx,vy,born,life,col,d}
  const bursts = [];       // 烟花计划 {x,y,at,col,seed}
  const skyLanterns = [];  // 孔明灯 {x,y,vy,born,seed}
  const rings = [];        // 交 WebGL 的水波纹
  const stoneSplash = [];  // 石面水花
  const light = { x: LANTERN_ENTRY.x, y: LANTERN_ENTRY.y, d: LANTERN_ENTRY.d, amt: 0.12 };

  // 水洼镜面反射离屏缓冲（全尺寸卡片坐标）
  const wetBuf = sheet(960, 540);

  // 字心禁入保护区：保护「五谷丰登」四字灯全部纸面与字模，任何粒子/星芒/光晕不得进入
  function inWordBox(x, y) {
    if (y < 66 || y > 128) return false;
    for (const [, wx] of LANTERN_WORDS) if (abs(x - wx) < 25) return true;
    return false;
  }

  function heroCenterNow() {
    const ringX = round(LANTERN_ENTRY.hookX + sin(heroPend.th) * heroCord);
    const ringY = round(LANTERN_ENTRY.hookY + cos(heroPend.th) * heroCord);
    return [ringX, ringY - entryMetrics.topOff];
  }
  function tasselCenterNow() {
    const ringX = round(LANTERN_TASSEL_LAMP.hookX + sin(tasselPend.th) * tasselCord);
    const ringY = round(LANTERN_TASSEL_LAMP.hookY + cos(tasselPend.th) * tasselCord);
    return [ringX, ringY - tasselMetrics.topOff];
  }

  function emitBurst(x, y, d, n = 18, palette = ['#fff2b0', '#ffd060', '#ff9c3c', '#ff5c3c']) {
    const r = createRng(round(x * 131 + y * 17 + age * 997) || 7);
    for (let i = 0; i < n; i++) {
      const a = r.R(0, tau), sp = r.R(20, 74);
      sparks.push({
        x, y, vx: cos(a) * sp, vy: sin(a) * sp - r.R(6, 24),
        born: age, life: r.R(0.55, 1.2), d, base: 260,
        col: r.pick(palette), g: r.R(32, 68)
      });
    }
    if (sparks.length > 320) sparks.splice(0, sparks.length - 320);
  }

  function lightWord(idx, delay = 0) {
    if (wordLit[idx]) return;
    wordLit[idx] = true; wordLitAt[idx] = age + delay;
    wordOrder.push(LANTERN_WORDS[idx][0]);
    const [, wx] = LANTERN_WORDS[idx];
    // 星光爆点放在灯身外侧净空（灯顶金口上方/两侧），不落在字面上
    emitBurst(wx, 62, LANTERN_ROPE_D, 10, ['#fff4c0', '#ffd86c', '#ff9c3c']);
  }

  // 街口宫灯定宫，三段依次为商、角、徵。重复点按只再响一声，不重复记进度。
  function playStage(i) {
    if (age - stageAt[i] < 0.22) return;
    stageAt[i] = age;
    if (i === 1) audio?.playInteraction('grain', -0.45);
    if (i === 2) audio?.playInteraction('bees', 0.1);
    audio?.playStar(i + 1, 0.73);
  }

  function completeStage(i) {
    playStage(i);
    if (activated[i]) return;
    activated[i] = true;
    if (i === 0) {
      emitBurst(480, 172, -0.07, 20, ['#ffe89c', '#ffb84c', '#ff6a3c']);
      for (const l of art.lamps) if (l.layer === 'paifang') { l.om += (l.x < 480 ? -1 : 1) * 2.2; l.kick = 1; }
    } else if (i === 1) {
      for (let k = 0; k < 38; k++) {
        const sx = LANTERN_TASSEL_LAMP.x + (k % 2 ? 1 : -1) * (4 + (k * 5) % 10);
        grains.push({
          x: sx, y: LANTERN_TASSEL_LAMP.y + 4 + (k % 8) * 4,
          vx: (sx - LANTERN_TASSEL_LAMP.x) * 0.15 + sin(k * 2.1) * 6,
          vy: 20 + (k % 5) * 6, born: age + k * 0.026, seed: k
        });
      }
      tasselPend.om -= 2.4;
    } else {
      // 直接点字灯时，没亮的字仍按阅读顺序一盏接一盏。
      let k = 0;
      for (let w = 0; w < 4; w++) if (!wordLit[w]) lightWord(w, quiet ? 0 : 0.17 * k++);
      spinKick = 1; beeBoost = 1.2;
    }
    if (activated.every(Boolean) && !completed) {
      completed = true; completedAt = age;
      audio?.playInteraction('festival', 0);
      if (!quiet) {
        const sites = [
          [430, 66, '#ff5c42', '#ffd464'], [838, 96, '#ffd464', '#fff3b0'], [560, 34, '#7cc4ff', '#ffe08a'],
          [124, 128, '#ff7ea8', '#ffe89a'], [660, 48, '#ffb44c', '#fff3b0']
        ];
        sites.forEach(([fx, fy, col, col2], idx) => {
          bursts.push({ x: fx, y: fy, at: age + idx * 0.26, col, col2, seed: 101 + idx * 37 + round(age) });
        });
      }
      onChange(true);
    } else {
      onChange(false);
    }
  }

  function spawnHeroSpark() {
    heros.push({ u: 0, born: age, seed: (heros.length * 29 + round(age * 37)) % 97, emitAcc: 0 });
    if (heros.length > 3) heros.shift();
  }

  function igniteMain() {
    heroPend.om += (heroPend.th > 0 ? -1 : 1) * (1.5 + Math.random() * 0.4);
    if (!mainLit) { mainLit = true; mainAt = age; }
    audio?.playStar(4, 0.62);
    audio?.playInteraction('lantern', 0.62);
    const [hx, hy] = heroCenterNow();
    emitBurst(hx - 40, hy - 10, LANTERN_ENTRY.d, 12, ['#fff4b8', '#ffc95e', '#ff7838']);
    spawnHeroSpark();
    onChange(false);
  }

  function rippleAt(wx, wy) {
    let best = art.puddles[0], bd = 1e18;
    for (const p of art.puddles) {
      const d = hypot((wx - p.cx) * 0.35, wy - p.cy);
      if (d < bd) { bd = d; best = p; }
    }
    const rx = clamp(wx, best.cx - best.rx * 0.7, best.cx + best.rx * 0.7);
    const ry = clamp(wy, best.cy - 1.5, best.cy + 1.5);
    const px = bd < 48 ? wx : rx, py = bd < 48 ? wy : ry;
    // 与 world.js WebGL 波纹同用 d=0.04 坐标系
    rings.push({ x: px, y: py, born: age, scale: 1.95 });
    if (rings.length > 10) rings.shift();
    stoneSplash.push({ x: px, y: py, born: age });
    audio?.playInteraction('lake', clamp((wx - 480) / 320, -1, 1));
  }

  function activate(id, wx, wy) {
    if (id === 'lamp') igniteMain();
    else if (id === 'arch') {
      if (activated[0]) emitBurst(480, 172, -0.07, 16);
      completeStage(0);
    } else if (id === 'tassel') {
      completeStage(1);
      tasselPend.om += 2.6;
      const [tx, ty] = tasselCenterNow();
      emitBurst(tx, ty + 16, LANTERN_TASSEL_LAMP.d, 16, ['#ffe89a', '#f0c050', '#e8a838']);
    } else if (id === 'bees') {
      completeStage(2);
      beeBoost = 1.4;
      for (const [, wxx] of LANTERN_WORDS) emitBurst(wxx, 62, LANTERN_ROPE_D, 8, ['#fff0a8', '#ffd048']);
    } else if (id === 'spin') {
      if (quiet) spinAngle += PI / 3;
      else spinKick = min(2.2, spinKick + 1.25);
      audio?.playInteraction('spin', 0.42);
      emitBurst(LANTERN_SPIN.x, LANTERN_SPIN.y - 24, LANTERN_SPIN.d, 12, ['#9cd4ff', '#ffe08c']);
    } else if (id === 'pond') {
      if (Number.isFinite(wx) && Number.isFinite(wy)) rippleAt(wx, wy);
    }
  }

  function hit(local) {
    const at = d => (typeof local === 'function' ? local(d) : local);
    // 1) 街口主方框宫灯（实时摆动中心）
    {
      const [x, y] = at(LANTERN_ENTRY.d);
      const [cx, cy] = heroCenterNow();
      if (abs(x - cx) < 40 && y > cy - 50 && y < cy + 76) return 'lamp';
    }
    // 2) 谷穗宫灯
    {
      const [x, y] = at(LANTERN_TASSEL_LAMP.d);
      const [cx, cy] = tasselCenterNow();
      if (abs(x - cx) < 28 && y > cy - 32 && y < cy + 42) return 'tassel';
    }
    // 3) 走马灯与灯架鱼灯
    {
      const [x, y] = at(0.05);
      if (abs(x - LANTERN_SPIN.x) < 28 && y > LANTERN_SPIN.y - 46 && y < LANTERN_SPIN.y + 38) return 'spin';
      const f = art.fishLamp;
      if (hypot((x - f.x) / 22, (y - f.y) / 15) < 1) return 'spin';
    }
    // 4) 四盏字灯 → bees
    {
      const [x, y] = at(LANTERN_ROPE_D);
      for (const [, wx] of LANTERN_WORDS) {
        const cy = round(LANTERN_ROPE(wx)) + LANTERN_WORD_CORD + (-wordMetrics.topYOff);
        if (abs(x - wx) < 23 && y > cy - 25 && y < cy + 25) return 'bees';
      }
      // 金蜂巡飞区点一下也触发字灯与金蜂
      if (abs(x - 400) < 16 && abs(y - 88) < 18) return 'bees';
    }
    // 5) 街尾牌楼（柱网 352..608、屋顶 138..224）
    {
      const [x, y] = at(-0.07);
      if (x > 350 && x < 610 && y > 138 && y < 224) return 'arch';
    }
    return '';
  }

  function setColorHighlight(i) {
    focusHue = (i === 0 || i === 1 || i === 2 || i === 3) ? i : -1;
  }

  function reset() {
    activated.fill(false); stageAt.fill(-99);
    completed = false; completedAt = -99;
    mainLit = false; mainAt = -99; heroLit = 0; tasselLit = 0;
    spinKick = 0; spinAngle = 0; beeBoost = 0; reach = -0.05; finaleLevel = 0;
    fwAmbientAcc = 0; fwAmbientIdx = 0; laneIdx = 0;
    wordLit.fill(false); wordLitAt.fill(-99); wordOrder.length = 0;
    for (let i = 0; i < 4; i++) wordGlow[i] = 0.14;
    heros.length = 0; sparks.length = 0; grains.length = 0;
    fireworks.length = 0; bursts.length = 0; skyLanterns.length = 0;
    rings.length = 0; stoneSplash.length = 0;
    heroPend.th = 0; heroPend.om = 0; tasselPend.th = 0; tasselPend.om = 0;
    for (const l of art.lamps) { l.lit = 0.08; l.kick = 0; l.om = 0; l.th = 0; }
    focusHue = -1; studyForce = false;
    light.x = LANTERN_ENTRY.x; light.y = LANTERN_ENTRY.y; light.amt = 0.12;
    onChange(false);
  }

  /* ── 逐帧推进 ── */
  function stepPendulum(p, dt, breezeAmp, breezeFreq, tPhase) {
    const kSpring = 26 / max(12, p.L);
    const wind = quiet ? 0 : breezeAmp * sin(age * breezeFreq + tPhase);
    const acc = -kSpring * sin(p.th) - 0.85 * p.om + wind * 2.2;
    p.om += acc * dt;
    p.th += p.om * dt;
    p.th = clamp(p.th, -0.38, 0.38);
  }

  function tick(dt) {
    dt = clamp(dt || 0.016, 0, 0.06);
    age += dt;
    const mStep = Math.min(dt, 0.04);

    // 火星沿路径推进，跨阈值依次点亮三阶段
    for (const s of heros) {
      const prevU = s.u;
      s.u += heroSpeed * mStep;
      // 沿飞行轨迹沿途洒落细碎金火星（复用 sparks 重力消散系统，字灯自动避让）
      if (s.u > 0.004 && s.u < 1.0) {
        s.emitAcc = (s.emitAcc || 0) + mStep;
        while (s.emitAcc >= 0.034) {
          s.emitAcc -= 0.034;
          const hp = lanternPathAt(s.u), hd = pathDepthAt(s.u);
          const ph = (age * 31 + s.seed * 7 + s.emitAcc * 100) % 1;
          sparks.push({
            x: hp[0] + (ph - 0.5) * 6, y: hp[1] + (ph - 0.5) * 4,
            vx: (ph - 0.5) * 26 - 8, vy: -8 - ph * 18,
            born: age, life: 0.5 + ph * 0.55, d: hd, base: 260,
            col: ph < 0.35 ? '#fff0a8' : ph < 0.72 ? '#ffb43c' : '#ff6234', g: 44 + ph * 30
          });
        }
        if (sparks.length > 320) sparks.splice(0, sparks.length - 320);
      }
      for (let st = 0; st < 3; st++) {
        if (st === 2) for (let wi = 0; wi < 4; wi++) if (s.u >= LANTERN_WORDS[wi][3]) lightWord(wi);
        if (prevU < LANTERN_STAGE_U[st] && s.u >= LANTERN_STAGE_U[st]) completeStage(st);
      }
    }
    while (heros.length && heros[0].u > 1.12) heros.shift();

    stepPendulum(heroPend, mStep, mainLit ? 0.16 : 0.06, 1.35, 0.2);
    stepPendulum(tasselPend, mStep, 0.12, 1.6, 1.4);

    const activeMaxU = heros.reduce((mx, s) => max(mx, min(1, s.u)), -0.05);
    reach = max(reach, activeMaxU);
    for (const l of art.lamps) {
      const target = studyForce || lampOn(l) ? 1 : (l.layer === 'paifang' ? 0.10 : 0.12);
      l.lit += (target - l.lit) * (1 - Math.exp(-mStep * 5.5));
      const breeze = quiet ? 0 : 0.05 * sin(age * 1.5 + l.phase);
      l.om += (-22 / max(10, l.cordLen) * sin(l.th) - 1.3 * l.om + breeze * 9 + l.kick * 8) * mStep;
      l.th = clamp(l.th + l.om * mStep, -0.26, 0.26);
      l.kick *= Math.exp(-mStep * 2.5);
    }

    heroLit += ((mainLit || completed || studyForce ? 1 : 0.10) - heroLit) * (1 - Math.exp(-mStep * 4.8));
    tasselLit += ((activated[1] || studyForce ? 1 : 0.12) - tasselLit) * (1 - Math.exp(-mStep * 4.5));

    // 字灯平滑亮度推进（绘制时量化到 7 档整数亮度，字字实心 crisp）
    for (let i = 0; i < 4; i++) {
      const target = studyForce || (wordLit[i] && age >= wordLitAt[i]) ? 1 : 0.14;
      wordGlow[i] += (target - wordGlow[i]) * (1 - Math.exp(-mStep * 6.5));
      if (abs(target - wordGlow[i]) < 0.03) wordGlow[i] = target;
    }

    const spinBase = (activated[2] || studyForce) ? 3.2 : 1.35;
    spinKick *= Math.exp(-mStep * 1.25);
    if (!quiet) spinAngle += (spinBase + spinKick * 9) * mStep;
    beeBoost = max(0, beeBoost - mStep * 0.32);

    // 局部火星
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i], dtP = age - p.born;
      if (dtP > p.life) { sparks.splice(i, 1); continue; }
      p.x += p.vx * mStep; p.y += p.vy * mStep; p.vy += p.g * mStep; p.vx *= 0.985;
    }
    // 谷穗金雨（落入箩筐 y=398 粮堆顶或两侧地面 y=411 才消粒，粒粒归仓）
    for (let i = grains.length - 1; i >= 0; i--) {
      const p = grains[i];
      if (age < p.born) continue;
      p.x += p.vx * mStep; p.y += p.vy * mStep; p.vy += 140 * mStep;
      const inBasket = abs(p.x - LANTERN_TASSEL_LAMP.x) < 14;
      const landY = inBasket ? art.grainTargetY : 411;
      if (p.y >= landY) {
        if (inBasket) emitBurst(p.x, landY - 2, LANTERN_TASSEL_LAMP.d, 2, ['#ffe89c', '#f0c858']);
        grains.splice(i, 1);
      }
    }
    // 烟花绽放
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      if (age >= b.at) {
        const rng = createRng(b.seed);
        const spokes = b.spd ? 36 : 32;
        for (let k = 0; k < spokes; k++) {
          const a = k / spokes * tau + rng.R(-0.04, 0.04);
          // b.spd 直接指定目标绽放半径范围（px），初速 = 2 × 半径（阻尼系数 2.0 s^-1）
          const targetR = b.spd ? rng.R(b.spd[0], b.spd[1]) : rng.R(28, 38);
          const sp = targetR * 2.0 * (k % 3 === 0 ? 0.72 : 1); // 每 3 根内缩 28% 形成内外双层牡丹菊
          fireworks.push({
            x: b.x, y: b.y, vx: cos(a) * sp, vy: sin(a) * sp,
            born: age, life: b.spd ? rng.R(1.5, 1.95) : rng.R(1.4, 1.85),
            col: b.col, col2: b.col2 || '#ffe08a', two: (k & 1), d: -0.12
          });
        }
        if (!b.silent) audio?.playInteraction('lantern', clamp((b.x - 480) / 300, -1, 1) * 0.4);
        bursts.splice(i, 1);
      }
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const p = fireworks[i], t = age - p.born;
      if (t > p.life) { fireworks.splice(i, 1); continue; }
      const drag = Math.exp(-2.0 * mStep);
      p.x += p.vx * mStep; p.y += p.vy * mStep;
      p.vx *= drag; p.vy = p.vy * drag + 20 * mStep;
    }

    // 孔明灯画在横绳和字灯后面，航道避开左上导出标题。
    if (completed && !quiet && skyLanterns.length < 9 && age - completedAt > 0.8) {
      const lastBorn = skyLanterns.length ? skyLanterns[skyLanterns.length - 1].born : -99;
      if (age - lastBorn > 1.5) {
        const lanes = [272, 830, 642, 404, 872, 322, 560, 846, 480];
        const lx = lanes[laneIdx % lanes.length] + sin(laneIdx * 7) * 4;
        skyLanterns.push({ x: lx, y: lx > 780 ? 134 : 146, vy: -8.5 - (laneIdx % 3), born: age, seed: laneIdx * 13 + 1 });
        laneIdx++;
      }
    }
    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const p = skyLanterns[i];
      p.y += p.vy * mStep; p.x += sin(age * 0.7 + p.seed) * 1.8 * mStep;
      if (p.y < -30) skyLanterns.splice(i, 1);
    }

    // 全亮完成后成双错落绽放净区大朵像素烟花（全部位于净区：避开弯月、斜锦边、左上标题、字灯与横绳）
    if (completed && !quiet && !studyForce && age - completedAt > 1.2) {
      fwAmbientAcc += mStep;
      if (fwAmbientAcc >= 2.1) {
        fwAmbientAcc = 0;
        const pairs = [
          [[124, 128, [26, 34], '#ff5c42', '#ffd464'], [842, 88, [28, 36], '#ffd464', '#fff3b0']],
          [[440, 58, [26, 34], '#7cc4ff', '#ffe89a'], [884, 122, [20, 27], '#ff7ea8', '#ffd464']],
          [[650, 44, [24, 32], '#ffb44c', '#fff3b0'], [540, 36, [22, 30], '#ff5c42', '#ffd464']]
        ];
        const pair = pairs[fwAmbientIdx % pairs.length];
        fwAmbientIdx++;
        pair.forEach(([fx, fy, spd, col, col2], j) => {
          const k = fwAmbientIdx * 61 + j * 17;
          bursts.push({ x: fx + (k % 5) - 2, y: fy + (k % 3) - 1, at: age + j * 0.24, col, col2, seed: 307 + k + round(age * 7), spd, silent: j === 1 });
        });
      }
    }

    while (rings.length && age - rings[0].born > 1.9) rings.shift();
    for (let i = stoneSplash.length - 1; i >= 0; i--) if (age - stoneSplash[i].born > 0.75) stoneSplash.splice(i, 1);

    finaleLevel = max(finaleLevel * Math.exp(-mStep * 0.6), completed ? 1 : (activated.filter(Boolean).length / 3) * 0.85);
    const [hx, hy] = heroCenterNow();
    const litRatio = clamp(heroLit * 0.3 + finaleLevel * 0.7);
    light.x = hx; light.y = hy; light.d = LANTERN_ENTRY.d;
    light.amt = 0.12 + litRatio * 0.5;
  }

  /* ── 精灵缓存（全部预烘为整数像素小画布，运行时一次 drawImage，零旋转零缩放） ── */

  // 通用圆灯缓存
  const roundSpriteCache = new Map();
  function blitRoundLamp(c, cx, cy, s, lit, palIdx = 0, sway = 0, glowScale = 0.8) {
    const litQ = round(clamp(lit) * 12) / 12;
    const swayQ = clamp(round(sway), -3, 3);
    const gq = glowScale > 0.7 ? 0.8 : 0.5;
    const key = s.toFixed(3) + '|' + palIdx + '|' + litQ + '|' + swayQ + '|' + gq;
    let spr = roundSpriteCache.get(key);
    if (!spr) {
      if (roundSpriteCache.size > 2600) roundSpriteCache.clear();
      const m = lsRoundMetrics(s);
      const halfW = m.rx * 2 + 26, topH = m.ry * 2 + 22, botH = m.ry * 3 + 24;
      const oc = sheet(halfW * 2, topH + botH);
      lsRoundLamp(oc, halfW, topH, s, litQ, palIdx, swayQ, { glowScale: gq });
      spr = { canvas: oc.canvas, ox: halfW, oy: topH };
      roundSpriteCache.set(key, spr);
    }
    c.drawImage(spr.canvas, round(cx - spr.ox), round(cy - spr.oy));
  }

  // 通用方框宫灯缓存
  const palaceSpriteCache = new Map();
  function blitPalaceLamp(c, cx, cy, s, lit, opts = {}) {
    const litQ = round(clamp(lit) * 12) / 12;
    const swayQ = clamp(round(opts.sway || 0), -5, 5);
    const ears = opts.ears ? 1 : 0, earLen = opts.earLen || 0, knot = opts.knot ? 1 : 0;
    const pal = opts.pal === 'amber' ? 'amber' : 'red';
    const key = s.toFixed(3) + '|' + litQ + '|' + swayQ + '|' + ears + '|' + earLen + '|' + knot + '|' + pal;
    let spr = palaceSpriteCache.get(key);
    if (!spr) {
      if (palaceSpriteCache.size > 1800) palaceSpriteCache.clear();
      const pm = lsPalaceMetrics(s);
      const k = n => max(1, round(n * s));
      const halfW = k(32) + abs(swayQ) + 10;
      const topH = k(32) + 10;
      const botH = max(topH, pm.bh + k(34) + (knot ? k(6) : 0) + (ears ? earLen : 0) + 12);
      const oc = sheet(halfW * 2, topH + botH);
      lsPalaceLamp(oc, halfW, topH, s, litQ, {
        ears, earLen: ears ? earLen : undefined, sway: swayQ, knot: !!knot,
        pal: pal === 'amber' ? 'amber' : undefined, time: 0
      });
      spr = { canvas: oc.canvas, ox: halfW, oy: topH };
      palaceSpriteCache.set(key, spr);
    }
    c.drawImage(spr.canvas, round(cx - spr.ox), round(cy - spr.oy));
  }

  // 走马灯转动精灵缓存（角度离散 28 档 → 剪纸马骑流畅转动且每帧一次 drawImage）
  const spinSpriteCache = new Map();
  function blitSpinLamp(c, x, y, s, lit, angle, kick) {
    const aQ = round((((angle % tau) + tau) % tau) / tau * 28) % 28;
    const litQ = round(clamp(lit) * 8) / 8;
    const kQ = round(clamp(kick, 0, 2) * 2) / 2;
    const key = aQ + '|' + litQ + '|' + kQ;
    let spr = spinSpriteCache.get(key);
    if (!spr) {
      if (spinSpriteCache.size > 640) spinSpriteCache.clear();
      const m = lsMetricsSpin(s), k = n => max(1, round(n * s));
      const halfW = m.bw + k(34) + 8, topH = k(36) + 8, botH = max(k(32), m.footYOff) + 10;
      const oc = sheet(halfW * 2, topH + botH);
      lsSpinLamp(oc, halfW, topH, s, litQ, (aQ / 28) * tau, kQ);
      spr = { canvas: oc.canvas, ox: halfW, oy: topH };
      spinSpriteCache.set(key, spr);
    }
    c.drawImage(spr.canvas, round(x - spr.ox), round(y - spr.oy));
  }

  // 幌子缓存
  const bannerSpriteCache = new Map();
  function blitBanner(c, x, y, w, h, kind, variant, sway) {
    const sw = round(sway);
    const key = kind + '|' + variant + '|' + w + '|' + h + '|' + sw;
    let spr = bannerSpriteCache.get(key);
    if (!spr) {
      const oc = sheet(w + 24, h + 24);
      lsBanner(oc, 12, 10, w, h, kind, variant, sw);
      spr = { canvas: oc.canvas, ox: 12, oy: 10 };
      bannerSpriteCache.set(key, spr);
    }
    c.drawImage(spr.canvas, round(x - spr.ox), round(y - spr.oy));
  }

  /* ── 「五谷丰登」字灯精灵：7 档离散亮度 × 4 字，预烘灯体与实心字模 ── */
  // 未亮：暖宣纸金纸色阶 + 深漆朱字；点亮：暖金蜜糖纸色阶（中心 #ffe698 不发白）+ 朱红实心字
  const WORD_UNLIT_PAPER = ['#6e2618', '#94361e', '#b84c28', '#d46432', '#e47c40', '#ee9250'];
  const WORD_LIT_PAPER = ['#b44418', '#e07428', '#f49e38', '#ffc85a', '#ffd878', '#ffe698'];
  const WORD_GLYPH_RAMP = ['#5e1210', '#7e1612', '#9a1c14', '#b42016', '#c42416', '#cc2618', '#d42a1a'];
  const wordSpriteBank = {};
  const WORD_SPR_HALF = 40, WORD_SPR_H = 100, WORD_SPR_OY = 38;

  function buildWordSprite(ch, b) {
    const lit = b / 6;
    const rx = wordMetrics.rx, ry = wordMetrics.ry;
    const oc = sheet(WORD_SPR_HALF * 2, WORD_SPR_H);
    const c = oc, x = WORD_SPR_HALF, y = WORD_SPR_OY;
    // 外墨圈
    for (let dy = -ry - 1; dy <= ry + 1; dy++) {
      const sp = rx * sqrt(max(0, 1 - (dy / (ry + 0.6)) ** 2));
      if (sp > 0.5) rect(c, x - round(sp) - 1, y + dy, round(sp) * 2 + 3, 1, '#2e0e12');
    }
    // 平整暖纸球体（无竖肋切割字面，Bayer 选色阶）
    for (let dy = -ry; dy <= ry; dy++) {
      const ny = dy / ry, span = rx * sqrt(max(0, 1 - ny * ny));
      for (let xx = round(x - span); xx <= round(x + span); xx++) {
        const u = (xx - x) / max(1, span), d = hypot(u * 0.9, ny * 0.95);
        const sL = clamp(1.22 - d * 0.92), sU = clamp(0.46 + (1 - abs(u)) * 0.28 - abs(ny) * 0.12);
        dot(c, xx, y + dy, lsPickLit(WORD_UNLIT_PAPER, WORD_LIT_PAPER, sU, sL, lit, xx, y + dy));
      }
    }
    // 金口顶盖与顶环（顶环在 y - ry - capH - 1 = y - 22 = y + topYOff，挂绳连到这里）
    const cw = max(3, round(rx * 0.58)), chH = wordMetrics.capH;
    rect(c, x - cw - 1, y - ry - chH, cw * 2 + 2, chH + 1, '#2a1210');
    rect(c, x - cw, y - ry - chH, cw * 2, chH, b >= 3 ? '#d89c38' : '#9a6826');
    rect(c, x - cw + 1, y - ry - chH, cw * 2 - 2, 1, b >= 3 ? '#ffe08a' : '#d8a852');
    // 挂环（铜环小圈，正中 x）
    const ringY = y + wordMetrics.topYOff;
    rect(c, x - 1, ringY, 3, 3, '#b8822c');
    dot(c, x, ringY + 1, '#2a1210');
    // 下金口箍与两侧红穗 + 中央金坠（收在 cy + 30 内，远离牌楼正脊）
    rect(c, x - cw - 1, y + ry, cw * 2 + 2, chH, '#3a1412');
    rect(c, x - cw, y + ry, cw * 2, chH - 1, b >= 3 ? '#c88c30' : '#8a5a22');
    const ty0 = y + ry + chH;
    for (const sd of [-1, 1]) {
      const tx = x + sd * round(cw * 0.85);
      line(c, tx, ty0, tx + sd, ty0 + 7, '#d83224', 2);
      dot(c, tx, ty0 + 1, '#ff6a3c', 2);
    }
    line(c, x, ty0, x, ty0 + 8, '#e6b44a', 1);
    dot(c, x - 1, ty0 + 7, '#ffe08a', 3);

    // 字模：自动按非空行重心垂直居中，100% 实心字色（绝不交叉淡化、绝不叠光晕）
    const rows = LANTERN_GLYPHS[ch];
    let rMin = 99, rMax = -1;
    for (let r = 0; r < rows.length; r++) {
      if (rows[r].indexOf('#') >= 0) { rMin = min(rMin, r); rMax = r; }
    }
    const gw = max(...rows.map(r => r.length));
    const gy = round(y - (rMin + rMax) / 2), gx = round(x - gw / 2);
    const gCol = WORD_GLYPH_RAMP[b];
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let k = 0; k < row.length; k++) {
        if (row[k] === '#') dot(c, gx + k, gy + r, gCol);
      }
    }
    return oc.canvas;
  }

  function getWordSprite(ch, b) {
    b = clamp(round(b), 0, 6);
    if (!wordSpriteBank[ch]) wordSpriteBank[ch] = new Array(7).fill(null);
    if (!wordSpriteBank[ch][b]) wordSpriteBank[ch][b] = buildWordSprite(ch, b);
    return wordSpriteBank[ch][b];
  }

  // 字灯横绳层（与横绳、左立杆同一 onCard d=LANTERN_ROPE_D）
  function drawWordRopeLayer(c, study) {
    c.imageSmoothingEnabled = false;
    c.drawImage(art.ropeCard.canvas, 0, 0);
    // 右侧横绳端头与竹灯杆顶 (764,40) 的红布扎结（8×8 红结跨层容差，视差最大时也紧密绑在杆顶）
    poly(c, [760, 39, 768, 39, 769, 45, 765, 49, 760, 46], '#b82822');
    dot(c, 762, 41, '#f45c3c'); dot(c, 766, 41, '#f45c3c');
    line(c, 761, 45, 759, 52, '#d83224', 1); line(c, 767, 45, 769, 51, '#d83224', 1);

    LANTERN_WORDS.forEach(([ch, wx], i) => {
      const b = study ? 6 : round(clamp(wordGlow[i]) * 6);
      const hookY = round(LANTERN_ROPE(wx));
      // 微幅单摆：绕 (wx, hookY) 摆动，挂绳连顶环 (ringX, ringY)
      const kick = wordLit[i] ? sin(max(0, age - wordLitAt[i]) * 5) * 0.045 * Math.exp(-max(0, age - wordLitAt[i]) * 2) : 0;
      const sway = sin(phase() * 1.35 + i * 1.3) * 0.028 + kick;
      const ringX = round(wx + sin(sway) * LANTERN_WORD_CORD);
      const ringY = round(hookY + cos(sway) * LANTERN_WORD_CORD);
      const cy = ringY - wordMetrics.topYOff;
      // 挂绳
      line(c, wx, hookY, ringX, ringY, '#2a1612', 2);
      line(c, wx, hookY, ringX, ringY, '#a87844', 1);
      dot(c, wx - 1, hookY - 1, '#e6b44a', 2);

      // 灯外柔光只画在灯身精灵【之前】：被灯身完全盖住中心，灯面与字模绝不被光斑污染
      const halo = b >= 2 ? (b - 1) / 6 : 0;
      if (halo > 0) pixelGlow(c, ringX, cy, 28, 26, '#ffb84c4a', 4, 1.7, halo);
      c.drawImage(getWordSprite(ch, b), ringX - WORD_SPR_HALF, cy - WORD_SPR_OY);
      // 点亮后外侧两点星芒（画在 rx+6 灯身之外，绝不在字面上）
      if (b >= 5) {
        const tw = floor(phase() * 4 + i) % 2 === 0;
        dot(c, ringX - rxOuter() - 5, cy - 6, tw ? '#ffe8a8' : '#d89c38');
        dot(c, ringX + rxOuter() + 5, cy - 2, tw ? '#d89c38' : '#ffe8a8');
      }
    });
    drawBees(c, study);
  }
  function rxOuter() { return wordMetrics.rx; }

  // 金蜂：轨道严格限定在四字灯之间净缝（中心 x=400/480/560，半幅 ≤8px，蜂宽 ±7px，距灯面 ≥6px）
  // 以及横绳上方净空空域（y≈22，高于横绳 y≈42..54），永不穿灯穿字。
  function beePositionsNow(allOut) {
    const out = [];
    const gaps = [[400, 88], [480, 90], [560, 88]];
    for (let i = 0; i < 2; i++) {
      const [cx, cy] = gaps[i];
      const ph = phase() * 2.1 + i * 2.7;
      out.push([cx + cos(ph) * 7, cy + sin(ph * 1.4) * 8, i]);
    }
    for (let i = 2; i < 6; i++) {
      const [cx, cy] = gaps[(i - 2) % 3];
      const ph = phase() * (2.4 + i * 0.11) * (i % 2 ? 1 : -1) + i * 1.9;
      out.push([cx + cos(ph) * 7, cy + sin(ph) * 9 + (i > 4 ? -3 : 3), i]);
    }
    if (allOut) {
      for (let i = 0; i < 6; i++) {
        const cx = 326 + i * 54, ph = phase() * 1.9 + i * 1.7;
        out.push([cx + cos(ph) * 11, 22 + sin(ph * 1.6) * 5, 10 + i]);
      }
    }
    return out;
  }
  function drawBees(c, study) {
    const allOut = study || activated[2] || beeBoost > 0.05 || focusHue === 1;
    const midOut = mainLit || activated[0] || activated[1];
    const litB = (study || allOut) ? 1 : 0.65;
    for (const [bx, by, i] of beePositionsNow(allOut)) {
      if (i >= 2 && i < 10 && !(midOut || allOut)) continue;
      const flap = sin(phase() * 38 + i * 2.3) > 0 ? 1 : 0;
      lanternBee(c, round(bx), round(by), flap, sin(phase() * 3 + i) >= 0 ? 1 : -1, litB);
    }
  }

  /* ── 檐灯与牌楼灯（在所属 layer 的 onCard 回调里画，挂钩点画金钩压实在望板/梁上） ── */
  function drawLayerLamps(c, layerKey, study) {
    for (const l of art.lamps) {
      if (l.layer !== layerKey) continue;
      const ringX = round(l.hookX + sin(l.th) * l.cordLen);
      const ringY = round(l.hookY + cos(l.th) * l.cordLen);
      line(c, l.hookX, l.hookY, ringX, ringY, '#2c1416', 1);
      const lit = study ? 1 : l.lit;
      if (l.kind === 'palace') {
        const m = lsPalaceMetrics(l.s);
        const cy = ringY - m.topOff;
        blitPalaceLamp(c, ringX, cy, l.s, lit, { ears: 0, sway: round(sin(l.th) * 5), pal: l.pal === 1 ? 'amber' : undefined });
      } else {
        const m = lsRoundMetrics(l.s);
        const cy = ringY - m.topYOff;
        blitRoundLamp(c, ringX, cy, l.s, lit, l.pal || 0, round(sin(l.th) * 6), 0.65);
      }
      // 金钩固定点（在绳顶上方盖在望板/梁面上）
      dot(c, l.hookX - 1, l.hookY - 1, '#e6b44a', 2);
    }
  }

  /* ── 前景动态（front 层 d=0.05，静态 art.front 之后绘制） ── */
  function drawFrontDynamic(c, study, hoverKey) {
    const fr = 0.14 + 0.86 * heroLit;
    // 1) 灯架左挂小圆灯与右侧小方框宫灯（位置已避开走马灯与主宫灯净空）
    drawHangingSimpleRound(c, 664, 240, 7, sin(phase() * 1.7) * 0.05, 0.44, study ? 1 : clamp(0.4 + fr * 0.6), 0);
    drawHangingSimpleRound(c, 694, 240, 7, sin(phase() * 1.5) * 0.05, 0.50, study ? 1 : clamp(0.4 + fr * 0.6), 0);
    // 右侧小方框宫灯挂在灯架横杆 (828,240)
    {
      const hookX = 828, hookY = 240, cordLen = 8, s = 0.50;
      const m = lsPalaceMetrics(s);
      const th = sin(phase() * 1.6 + 2) * 0.05;
      const ringX = round(hookX + sin(th) * cordLen), ringY = round(hookY + cos(th) * cordLen);
      line(c, hookX, hookY, ringX, ringY, '#2a1612', 1);
      blitPalaceLamp(c, ringX, ringY - m.topOff, s, study ? 1 : clamp(0.45 + fr * 0.55), { ears: 0, sway: 0, pal: 'amber' });
      dot(c, hookX - 1, hookY - 1, '#e6b44a', 2);
    }

    // 2) 灯架鱼灯（红绳从横杆连到鱼背挂环 y-k(11)）
    {
      const f = art.fishLamp, s = f.s, k11 = max(1, round(11 * s));
      const sw = sin(phase() * 1.8) * 0.055 + (activated[2] ? sin(phase() * 4.5) * 0.04 : 0);
      const targetCenterY = f.y;
      const cordLen = max(8, targetCenterY - k11 - f.hookY);
      const ringX = round(f.hookX + sin(sw) * cordLen), ringY = round(f.hookY + cos(sw) * cordLen);
      line(c, f.hookX, f.hookY, ringX, ringY, '#2a1610', 2);
      line(c, f.hookX, f.hookY, ringX, ringY, '#c89848', 1);
      dot(c, f.hookX - 1, f.hookY - 1, '#e6b44a', 2);
      lsFishLamp(c, ringX, ringY + k11, s, study ? 1 : clamp(0.45 + heroLit * 0.5 + spinKick * 0.25), -1, round(sin(phase() * 3) * 2));
      f.curX = ringX; f.curY = ringY + k11;
    }

    // 3) 走马灯：脚底严丝合缝落在台面 footY=382
    {
      const litSpin = study ? 1 : clamp(0.52 + 0.34 * heroLit + spinKick * 0.2);
      if (litSpin > 0.2) {
        c.save(); c.globalAlpha = litSpin * 0.8;
        pixelGlow(c, LANTERN_SPIN.x, LANTERN_SPIN.y + 2, 46, 38, '#ffbe4e34', 5, 1.7, 1);
        c.restore();
      }
      blitSpinLamp(c, LANTERN_SPIN.x, LANTERN_SPIN.y, LANTERN_SPIN.s, litSpin, spinAngle, spinKick);
      // 与走马灯蓝绢呼应的研习高亮 / hover 冷青细点框（四角点，不糊灯罩）
      if (focusHue === 3 || hoverKey === 'spin') {
        drawBracket(c, LANTERN_SPIN.x, LANTERN_SPIN.y, 50, 80, '#7ce0ff', 2);
      }
    }

    // 4) 桌面兔灯拉车（木托底座 y=383，兔轮底 y+10=383 贴合台面）与荷灯（叶盘底贴 y=385）
    {
      const litToy = study ? 1 : clamp(0.45 + heroLit * 0.45 + spinKick * 0.2);
      lsLotusLamp(c, 740, 379, 0.72, litToy);
      lsRabbitLamp(c, 770, 373, 0.85, litToy, -1, true);
      lsLotusLamp(c, 812, 378, 0.95, litToy);
    }

    // 5) 谷穗宫灯（在 front 层、挑臂竹竿 art.front 上挂绳摆动）
    {
      const [ringX0, ringY0] = [
        round(LANTERN_TASSEL_LAMP.hookX + sin(tasselPend.th) * tasselCord),
        round(LANTERN_TASSEL_LAMP.hookY + cos(tasselPend.th) * tasselCord)
      ];
      const cy = ringY0 - tasselMetrics.topOff;
      const litVal = study ? 1 : clamp(0.16 + tasselLit * 0.84);
      if (litVal > 0.2) {
        c.save(); c.globalAlpha = litVal * 0.85;
        pixelGlow(c, ringX0, cy, 52, 46, '#ffa43c38', 5, 1.7, 1);
        c.restore();
      }
      blitPalaceLamp(c, ringX0, cy, LANTERN_TASSEL_LAMP.s, litVal, {
        ears: 1, earLen: 22, sway: round(sin(tasselPend.th) * 8 + tasselPend.om * 2.5)
      });
      // 挂绳在灯之后补一段顶端到顶环连线（顶环之上），并压金钩
      line(c, LANTERN_TASSEL_LAMP.hookX, LANTERN_TASSEL_LAMP.hookY, ringX0, ringY0 - 1, '#c8923c', 1);
      dot(c, LANTERN_TASSEL_LAMP.hookX - 1, LANTERN_TASSEL_LAMP.hookY - 1, '#ffe08a', 2);
    }
  }

  function drawHangingSimpleRound(c, hookX, hookY, cordLen, th, s, lit, palIdx) {
    const m = lsRoundMetrics(s);
    const ringX = round(hookX + sin(th) * cordLen), ringY = round(hookY + cos(th) * cordLen);
    line(c, hookX, hookY, ringX, ringY, '#2a1414', 1);
    blitRoundLamp(c, ringX, ringY - m.topYOff, s, lit, palIdx, round(sin(th) * 6), 0.65);
    dot(c, hookX - 1, hookY - 1, '#e6b44a', 2);
  }

  /* ── 街口竹灯杆与主方框宫灯（hero 层 d=0.08 单独一个 onCard：杆、挑臂、斜撑、绳、灯全部同层锁定） ── */
  function drawHeroLayer(c, study) {
    // 竹竿：(780,424) 地面微斜挑向街心至杆顶 (764,40)，五阶竹绿 + 竹节（立杆挺拔并与右斜锦边拉开夹角）
    laBambooPole(c, 780, 424, 764, 40, 5);
    // 杆顶红穗金箍
    rect(c, 761, 47, 7, 3, '#b82822');
    dot(c, 764, 39, '#e8b84c', 4);
    dot(c, 763, 38, '#ffe89a', 2);
    // 顶部挑灯横臂（暖褐竹杆+红绳扎结，与竹竿同材质）
    line(c, 767, 67, 700, 65, '#22150e', 5);
    line(c, 767, 65, 700, 63, '#6e5230', 3);
    line(c, 766, 64, 700, 62, '#a88450', 1);
    line(c, 768, 108, 722, 64, '#22150e', 4);
    line(c, 768, 108, 722, 64, '#5e4528', 2);
    // 挑臂端头红穗飘带（随微风轻摆）
    {
      const fw1 = round(sin(phase() * 3.1) * 3), fw2 = round(cos(phase() * 2.6) * 3);
      poly(c, [700, 64, 692, 66 + fw1, 684, 72 + fw2, 686, 75 + fw2, 694, 70, 700, 68], '#c82822');
      poly(c, [702, 65, 696, 70 - fw1, 692, 80 - fw2, 695, 80 - fw2, 699, 72, 704, 68], '#9c1e1c');
    }
    // 绑绳圈结（红绳扎三道）
    for (const [bx, by] of [[766, 65], [722, 64], [767, 106]]) {
      rect(c, bx - 3, by - 2, 6, 5, '#8c1e1a');
      rect(c, bx - 3, by - 2, 6, 1, '#d83a2c');
    }

    // 主方框宫灯单摆：绕挂钩 (714,65) 摆，绳连顶环 (ringX, ringY)
    const hookX = LANTERN_ENTRY.hookX, hookY = LANTERN_ENTRY.hookY;
    const ringX = round(hookX + sin(heroPend.th) * heroCord);
    const ringY = round(hookY + cos(heroPend.th) * heroCord);
    const cy = ringY - entryMetrics.topOff;
    line(c, hookX, hookY, ringX, ringY, '#2a0e12', 3);
    line(c, hookX, hookY, ringX, ringY, '#d89c38', 1);
    const litVal = study ? 1 : clamp(0.10 + heroLit * 0.90);
    const swayPx = clamp(round(sin(heroPend.th) * 5 + heroPend.om * 2.5), -4, 4);
    const heroAura = study ? 0.85 : clamp(heroLit);
    if (heroAura > 0.14) {
      c.save(); c.globalAlpha = heroAura;
      pixelGlow(c, ringX, cy - 2, 92, 78, '#ff9c3c38', 5, 1.7, 1);
      pixelGlow(c, ringX, cy - 2, 46, 40, '#ffc45a40', 4, 1.6, 1);
      c.restore();
    }
    blitPalaceLamp(c, ringX, cy, LANTERN_ENTRY.s, litVal, {
      ears: 0, sway: swayPx, knot: false
    });
    if (mainLit || study) {
      // 华盖外金辉小星芒（远离灯面中心）
      const tw = floor(phase() * 5) % 2 === 0;
      dot(c, ringX - 44, cy - 30, tw ? '#ffe89a' : '#d89c38', 2);
      dot(c, ringX + 44, cy - 26, tw ? '#d89c38' : '#ffe89a', 2);
    }
  }

  /* ── 粒子绘制（全部带 inWordBox 字心禁入保护，并统一在 clipContours 内绘制） ── */
  function drawHeros(ctx, onCard) {
    if (!heros.length) return;
    // 连续彗星火带：弧长均匀参数 u 下 34 段 × 0.0034 ≈ 115px 长拖尾，按深度分组分层绘制
    const groups = new Map();
    const pushSeg = (dObj, seg) => {
      const dQ = round(dObj * 20) / 20;
      if (!groups.has(dQ)) groups.set(dQ, { segs: [], heads: [] });
      groups.get(dQ).segs.push(seg);
    };
    for (const s of heros) {
      const N = 34, DU = 0.0034;
      const pts = [];
      for (let k = 0; k <= N; k++) {
        const u = s.u - k * DU;
        pts.push(u >= 0 && u <= 1.05 ? { u: min(1, u), xy: lanternPathAt(min(1, u)), k } : null);
      }
      if (s.u >= 0 && s.u <= 1.05) {
        const [hx, hy] = lanternPathAt(min(1, max(0, s.u)));
        const dQ = round(pathDepthAt(min(1, max(0, s.u))) * 20) / 20;
        if (!groups.has(dQ)) groups.set(dQ, { segs: [], heads: [] });
        groups.get(dQ).heads.push({ x: hx, y: hy, seed: s.seed || 0 });
      }
      for (let k = 0; k < N; k++) {
        const a = pts[k], b = pts[k + 1];
        if (!a || !b) continue;
        const mx = (a.xy[0] + b.xy[0]) / 2, my = (a.xy[1] + b.xy[1]) / 2;
        if (inWordBox(round(mx), round(my))) continue;
        pushSeg(pathDepthAt(b.u), { x0: a.xy[0], y0: a.xy[1], x1: b.xy[0], y1: b.xy[1], k });
      }
    }
    for (const [dQ, grp] of groups) {
      onCard(dQ, 260, c => {
        c.lineCap = 'butt';
        // 0) 深绛红外托边（宽 5px 渐收）：在金黄斗拱/灯面上勾出暗底轮廓，火带绝不融色
        for (const sg of grp.segs) {
          if (sg.k > 29) continue;
          const w = sg.k < 12 ? 5 : sg.k < 22 ? 4 : 2;
          line(c, sg.x0, sg.y0, sg.x1, sg.y1, sg.k < 18 ? '#4e1624' : '#3a1220', w);
        }
        // 1) 朱红/绯红外焰（在暗蓝瓦与金斗拱上都鲜明）
        for (const sg of grp.segs) {
          const col = sg.k < 11 ? '#ff4a26' : sg.k < 22 ? '#d92c1e' : '#9c1c1c';
          const w = sg.k < 16 ? 3 : 2;
          line(c, sg.x0, sg.y0, sg.x1, sg.y1, col, w);
        }
        // 2) 金橙中层火芯
        for (const sg of grp.segs) {
          if (sg.k > 20) continue;
          line(c, sg.x0, sg.y0, sg.x1, sg.y1, sg.k < 12 ? '#ffc43e' : '#ff8a26', 2);
        }
        // 3) 白炽内芯
        for (const sg of grp.segs) {
          if (sg.k > 11) continue;
          line(c, sg.x0, sg.y0, sg.x1, sg.y1, sg.k < 7 ? '#fffbe0' : '#ffe680', 1);
        }
        for (const hd of grp.heads) {
          pixelGlow(c, hd.x, hd.y, 16, 13, '#ffb84466', 4, 1.4, 1);
          // 环绕飞散的 4 粒小火星
          for (let e = 0; e < 4; e++) {
            const ph = phase() * (7 + e * 1.7) + e * 1.9 + hd.seed;
            const ex = round(hd.x + cos(ph) * (8 + (e % 2) * 4)), ey = round(hd.y + sin(ph * 1.3) * 6 - 2);
            if (!inWordBox(ex, ey)) dot(c, ex, ey, e % 2 ? '#ffd86c' : '#fff4c0', 2);
          }
          // 白金星芒彗核（居中严谨）
          diamond(c, hd.x, hd.y, 5, '#ffbe3c');
          rect(c, hd.x - 2, hd.y - 2, 5, 5, '#fff2b8');
          dot(c, hd.x - 1, hd.y - 1, '#ffffff', 3);
          dot(c, hd.x - 6, hd.y, '#ffe89a'); dot(c, hd.x + 5, hd.y, '#ffe89a');
          dot(c, hd.x, hd.y - 6, '#ffe89a'); dot(c, hd.x, hd.y + 5, '#ffe89a');
        }
      });
    }
  }

  function drawScreenParticles(ctx, onCard, study) {
    // 局部火星
    const spGroups = new Map();
    for (const p of sparks) {
      const px = round(p.x), py = round(p.y);
      if (inWordBox(px, py)) continue;
      const t = (age - p.born) / p.life;
      const col = t > 0.86 ? '#7c3228' : t > 0.7 ? '#d86a2c' : p.col;
      const dQ = round(p.d * 20) / 20;
      if (!spGroups.has(dQ)) spGroups.set(dQ, []);
      spGroups.get(dQ).push({ x: px, y: py, col, sz: t < 0.3 ? 2 : 1 });
    }
    for (const [dQ, list] of spGroups) {
      onCard(dQ, 260, c => {
        for (const p of list) if (!inWordBox(p.x, p.y)) dot(c, p.x, p.y, p.col, p.sz);
      });
    }
    // 谷穗金雨（front 层 d=0.05）
    onCard(LANTERN_TASSEL_LAMP.d, 398, c => {
      for (const p of grains) {
        if (age < p.born) continue;
        const px = round(p.x), py = round(p.y);
        dot(c, px, py, p.seed % 3 === 0 ? '#fff0b0' : '#f4c44e', 2);
        dot(c, px, py - 1, '#ffe89a');
      }
    });
  }

  // 烟花和孔明灯属于远天，画在屋顶、牌坊、横绳之前，由近景自然遮挡。
  function drawSkyShow(onCard) {
    onCard(-0.12, 100, c => {
      const BACK = [0, 0.0225, 0.046, 0.0706, 0.0959, 0.123, 0.152, 0.183, 0.217];
      for (const p of fireworks) {
        const t = (age - p.born) / p.life;
        if (t > 1) continue;
        const mainCol = p.two ? (p.col2 || '#ffe08a') : p.col;
        for (let k = 0; k < BACK.length; k++) {
          const qx = round(p.x - p.vx * BACK[k]), qy = round(p.y - p.vy * BACK[k]);
          let col;
          if (t < 0.16) col = k < 2 ? '#fffbe6' : mainCol;
          else if (t < 0.68) col = k === 0 ? '#fff0b8' : k < 3 ? mainCol : p.col;
          else if (t < 0.86) col = k < 2 ? mainCol : '#d88a40';
          else {
            if (lsBayer(qx, qy) > (1 - t) / 0.14) continue;
            col = '#b86434';
          }
          dot(c, qx, qy, col, k === 0 && t < 0.35 ? 2 : 1);
        }
      }
    });
    onCard(-0.10, 180, c => {
      for (const p of skyLanterns) {
        const px = round(p.x), py = round(p.y);
        poly(c, [px - 3, py - 5, px + 3, py - 5, px + 5, py - 2, px + 4, py + 4, px - 4, py + 4, px - 5, py - 2], '#d85420');
        poly(c, [px - 3, py - 4, px + 2, py - 4, px + 4, py - 1, px + 3, py + 3, px - 3, py + 3, px - 4, py - 1], '#ff9e3c');
        rect(c, px - 2, py - 1, 4, 4, '#ffe88a');
        dot(c, px - 1, py, '#fffbe0', 2);
        rect(c, px - 2, py + 4, 4, 1, '#6e2c14');
      }
    });
  }

  // 倒影逐行左右错动，水面有波纹而灯影不散。边沿留在地面上，不跟着动。
  function drawPuddles(c, warmAmt) {
    const cyan = focusHue === 3;
    wetBuf.clearRect(0, 0, 960, 540);
    art.puddles.forEach((p, i) => {
      const x0 = p.cx - p.rx - 10, w = p.rx * 2 + 20;
      for (let yy = p.cy - p.ry - 3; yy <= p.cy + p.ry + 3; yy++) {
        const dx = round(sin(yy * 0.95 + phase() * 1.5 + i * 2) * 1.5);
        wetBuf.drawImage(art.puddleCool.canvas, x0, yy, w, 1, x0 + dx, yy, w, 1);
        if (warmAmt > 0.02) {
          wetBuf.globalAlpha = warmAmt;
          wetBuf.drawImage(art.puddleWarm.canvas, x0, yy, w, 1, x0 + dx, yy, w, 1);
          wetBuf.globalAlpha = 1;
        }
      }
      if (cyan) rect(wetBuf, x0, p.cy - p.ry - 3, w, p.ry * 2 + 7, 'rgba(64,164,232,0.5)');
      const glint = cyan ? '#b8ecff' : warmAmt > 0.5 ? '#ffe8ac' : '#eaa8a8';
      for (let k = 0; k < 6; k++) {
        const wave = sin(phase() * 0.8 + k * 1.9 + i * 1.3);
        if (wave < -0.35) continue;
        const gx = p.cx + p.rx * 0.74 * sin(k * 2.4 + i + phase() * 0.05), gy = p.cy + p.ry * (-0.62 + k * 0.25);
        rect(wetBuf, round(gx), round(gy), round(3 + 4 * (wave + 0.35)), 1, glint);
      }
    });
    wetBuf.globalCompositeOperation = 'destination-in';
    wetBuf.drawImage(art.puddleInner.canvas, 0, 0);
    wetBuf.globalCompositeOperation = 'source-over';
    c.drawImage(wetBuf.canvas, 0, 0);
  }

  // 点击涟漪与水花：画在 d=0.04 层（与 world.js WebGL point(r.x,r.y,0.04) 和 screenToCard(...,0.04) 完全同坐标系）
  const rippleBuf = sheet(960, 540);
  function drawWaterFeedback(c) {
    let anyAlive = false;
    for (const r of rings) {
      const dt = age - r.born;
      if (dt >= 0 && dt <= 1.9) { anyAlive = true; break; }
    }
    if (anyAlive) {
      const rc = rippleBuf;
      rc.clearRect(0, 0, 960, 540);
      rc.globalCompositeOperation = 'source-over';
      const cool = focusHue === 3;
      const cols = cool ? ['#8cd8ff', '#5cb4f0', '#b8ecff'] : ['#ffe09a', '#eab0be', '#ffd27a'];
      for (const r of rings) {
        const dt = age - r.born;
        if (dt < 0 || dt > 1.9) continue;
        const lifeP = clamp(dt / 1.9);
        const masterFade = pow(1 - lifeP, 1.55) * smooth(clamp(dt / 0.08));
        // 三圈错峰扩散的细微波光弧：外圈领波最亮，后圈依次柔和递减
        for (let ring = 0; ring < 3; ring++) {
          const rdt = dt - ring * 0.13;
          if (rdt <= 0) continue;
          const radX = 3 + rdt * 44;
          const radY = max(1.3, radX * 0.225);
          const ringFade = masterFade * (ring === 0 ? 0.92 : ring === 1 ? 0.68 : 0.46);
          if (ringFade < 0.05) continue;
          rc.globalAlpha = ringFade;
          const col = cols[ring];
          const steps = max(40, round(radX * 3.4));
          for (let s = 0; s < steps; s++) {
            // 连续椭圆弧段 + 自然断续水面碎光缝
            const a0 = s / steps * tau, a1 = (s + 0.78) / steps * tau;
            if (sin(a0 * 5 + rdt * 7 + ring * 2.1) < -0.42) continue;
            const x0 = round(r.x + cos(a0) * radX), y0 = round(r.y + sin(a0) * radY);
            const x1 = round(r.x + cos(a1) * radX), y1 = round(r.y + sin(a1) * radY);
            line(rc, x0, y0, x1, y1, col, 1);
          }
        }
      }
      // 严格裁切在水洼轮廓内，绝不把光环画到干石板路上
      rc.globalAlpha = 1;
      rc.globalCompositeOperation = 'destination-in';
      rc.drawImage(art.puddleMask.canvas, 0, 0);
      rc.globalCompositeOperation = 'source-over';
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(rc.canvas, 0, 0);
      c.restore();
    }

    for (const s of stoneSplash) {
      const dt = age - s.born;
      if (dt < 0 || dt > 0.7) continue;
      c.save();
      c.globalAlpha = clamp(1 - dt / 0.7);
      const liftH = sin(clamp(dt / 0.7) * PI) * 7;
      for (const sd of [-1, 1]) dot(c, round(s.x + sd * (2 + dt * 12)), round(s.y - liftH), dt < 0.3 ? '#f4dcc4' : '#b8a4cc', 1);
      c.restore();
    }
  }

  function drawBracket(c, x, y, w, h, col, thick = 2) {
    const L = max(4, round(min(w, h) * 0.24));
    const x0 = round(x - w / 2), y0 = round(y - h / 2), x1 = x0 + round(w), y1 = y0 + round(h);
    for (const [ax, ay, bx, by, cx2, cy2] of [
      [x0, y0 + L, x0, y0, x0 + L, y0], [x1 - L, y0, x1, y0, x1, y0 + L],
      [x0, y1 - L, x0, y1, x0 + L, y1], [x1 - L, y1, x1, y1, x1, y1 - L]
    ]) { line(c, ax, ay, bx, by, col, thick); line(c, bx, by, cx2, cy2, col, thick); }
  }

  // 研习色卡高亮（LANTERN_HUES 0灯红 1穗黄 2连格紫 3灯青）
  function drawColorHighlights(onCard, study) {
    if (focusHue < 0) return;
    if (focusHue === 0) {
      // 灯红：宫灯朱红灯面与檐下红灯笼提亮发光
      onCard(LANTERN_ENTRY.d, 120, c => {
        const [cx, cy] = heroCenterNow();
        pixelGlow(c, cx, cy - 2, 30, 30, '#ff7a3c48', 4, 1.4, 1);
        drawBracket(c, cx, cy - 4, 68, 84, '#ffb454', 2);
      });
      onCard(art.layerInfo.houses2.d, art.layerInfo.houses2.base, c => {
        for (const side of [-1, 1]) {
          const p = laPt(side * 392, 2.1, 0.48);
          drawBracket(c, p[0], p[1] - 10, 34, 44, '#ff9860', 2);
        }
      });
    } else if (focusHue === 1) {
      // 穗黄：谷穗宫灯金黄谷穗流苏、丰收粮堆与绕灯金蜂
      onCard(LANTERN_TASSEL_LAMP.d, art.layerInfo.front.base, c => {
        const [cx, cy] = tasselCenterNow();
        for (const sx of [-1, 1]) {
          pixelGlow(c, cx + sx * 20, cy + 12, 14, 22, '#ffd85a40', 4, 1.5, 1);
        }
        drawBracket(c, cx, cy + 8, 58, 76, '#ffe074', 2);
      });
      onCard(LANTERN_ROPE_D, art.layerInfo.rope.base, c => {
        // 实时框住正在字灯缝隙间盘绕的前 2 只金蜂（括号随蜂而动，绝不框空气）
        const bpts = beePositionsNow(true).filter(p => p[2] < 2);
        for (const [bx, by] of bpts) {
          pixelGlow(c, round(bx), round(by), 14, 12, '#ffd85a36', 3, 1.5, 1);
          drawBracket(c, round(bx), round(by), 22, 20, '#ffe074', 1);
        }
      });
    } else if (focusHue === 2) {
      // 连格紫：蓝紫屋瓦、远城双塔与长街夜色压暗处（无贯穿连线，精准定位对应景物）
      onCard(-0.14, 190, c => {
        for (const tx of [236, 648]) {
          pixelGlow(c, tx, 166, 24, 26, '#5c44a048', 4, 1.3, 1);
          drawBracket(c, tx, 166, 38, 48, '#c8b0ff', 2);
        }
      }, false);
      onCard(art.layerInfo.houses3.d, art.layerInfo.houses3.base, c => {
        for (const rp of [[228, 200], [760, 252]]) {
          pixelGlow(c, rp[0], rp[1], 30, 13, '#48367840', 3, 1.3, 1);
          drawBracket(c, rp[0], rp[1], 62, 26, '#c8b0ff', 2);
        }
      });
    } else if (focusHue === 3) {
      // 灯青：走马灯团窠蓝绢灯身与水洼冷光
      onCard(LANTERN_SPIN.d, art.layerInfo.front.base, c => {
        const sx = LANTERN_SPIN.x, sy = LANTERN_SPIN.y;
        pixelGlow(c, sx, sy + 4, 30, 22, '#58c8ff50', 4, 1.4, 1);
        drawBracket(c, sx, sy + 4, 46, 36, '#7ce0ff', 2);
      });
      onCard(-0.10, 310, c => {
        for (const p of art.puddles) {
          pixelGlow(c, p.cx, p.cy, p.rx * 1.1, p.ry * 1.5, '#4c98d85a', 3, 1.4, 1);
          drawBracket(c, p.cx, p.cy, p.rx * 1.7, p.ry * 2.3, '#7ce0ff', 2);
        }
      }, false);
    }
  }

  function drawHoverAndGuides(onCard, hoverKey, guides, study) {
    const drawRingOn = key => {
      if (key === 'bees') {
        onCard(LANTERN_ROPE_D, art.layerInfo.rope.base, c => {
          LANTERN_WORDS.forEach(([ch, wx], i) => {
            const cy = round(LANTERN_ROPE(wx)) + LANTERN_WORD_CORD - wordMetrics.topYOff;
            drawBracket(c, wx, cy, 40, 48, '#ffe08a', 2);
          });
        });
        return;
      }
      const m = LANTERN_ANCHOR_META[key];
      if (!m) return;
      onCard(m.d, 260, c => {
        if (key === 'lamp') {
          const [cx, cy] = heroCenterNow();
          drawBracket(c, cx, cy - 4, m.w + 6, m.h + 8, '#ffe08a');
        } else if (key === 'tassel') {
          const [cx, cy] = tasselCenterNow();
          drawBracket(c, cx, cy + 8, m.w + 8, m.h + 8, '#ffe08a');
        } else {
          drawBracket(c, m.x, m.y, m.w, m.h, '#ffe08a');
        }
      });
    };
    if (hoverKey && LANTERN_ANCHOR_META[hoverKey]) drawRingOn(hoverKey);
    // 初次进入未互动时，主宫灯华盖右上角一枚柔和明灭像素金星轻引导
    if (guides && !mainLit && !activated.some(Boolean) && !study) {
      const gl = (sin(phase() * 3.4) + 1) * 0.5;
      onCard(LANTERN_ENTRY.d, 120, c => {
        const gx = LANTERN_ENTRY.hookX - 52, gy = LANTERN_ENTRY.hookY + 20;
        diamond(c, gx, gy, gl > 0.5 ? 4 : 3, gl > 0.7 ? '#fff4c0' : '#e6b44a');
        dot(c, gx, gy, '#ffffff');
      });
    }
  }

  /* ── 场景渲染主入口：所有图层统一包在 clipContours 内，锦边与画轴绝不污染 ── */
  function render({ ctx, onCard, clipContours, hover = '', study = false, guides = true, audioEnergy = 0 }) {
    studyForce = study;
    const wgAvg = clamp(((wordGlow[0] + wordGlow[1] + wordGlow[2] + wordGlow[3]) * 0.25 - 0.14) / 0.86);
    const warmAll = study ? 1 : clamp(heroLit * 0.36 + wgAvg * 0.26 + finaleLevel * 0.55);
    const winWarm = study ? 1 : clamp(0.04 + heroLit * 0.36 + finaleLevel * 0.68);

    ctx.save();
    if (typeof clipContours === 'function') clipContours(ctx);

    // 1) 晚霞远天、弯月、双塔与远城剪影（d=-0.14 覆盖画幅天空，与外圈 sky 顶色无缝一致）
    onCard(-0.14, 190, c => {
      c.imageSmoothingEnabled = false;
      c.drawImage(art.far.canvas, art.farOx, art.farOy);
      const farW = study ? 1 : clamp(heroLit * 0.35 + finaleLevel * 0.65);
      if (farW > 0.02) {
        c.save(); c.globalAlpha = farW;
        for (const t of art.tiles.farLit) c.drawImage(t.c, t.x + art.farOx, t.y + art.farOy);
        c.restore();
      }
    }, false);
    ctx.restore();

    drawSkyShow(onCard);

    ctx.save();
    if (typeof clipContours === 'function') clipContours(ctx);

    // 2) 湿青石板透视路与暖光水池 + 水洼镜面（完整 960×540 画布画在卡片原点，d=-0.10 固定不展开）
    onCard(-0.10, 310, c => {
      c.imageSmoothingEnabled = false;
      c.drawImage(art.ground.canvas, 0, 0);
      if (warmAll > 0.02) {
        c.save(); c.globalAlpha = warmAll; c.drawImage(art.groundWarm.canvas, 0, 0); c.restore();
      }
      drawPuddles(c, study ? 1 : clamp(heroLit * 0.5 + finaleLevel * 0.6 + wgAvg * 0.25));
    }, false);
    onCard(0.04, 310, c => drawWaterFeedback(c), false);

    // 3) 街尾牌楼与牌楼挂灯（同层 d=-0.07）
    {
      const P = art.layerInfo.paifang;
      onCard(P.d, P.base, c => {
        c.imageSmoothingEnabled = false;
        c.drawImage(art.paifang.canvas, 0, 0);
        if (activated[0] || study || finaleLevel > 0.2) {
          c.save(); c.globalAlpha = study ? 1 : clamp(0.9 + finaleLevel * 0.1);
          for (const t of art.tiles.paifangLit) c.drawImage(t.c, t.x, t.y);
          c.restore();
        }
        drawLayerLamps(c, 'paifang', study);
      });
    }

    // 4) 四进两侧木楼（k=0→3 远到近，d 递增；人群插在两进之间对应深度层）
    const litAlphaK = study ? 1 : winWarm;
    for (const key of ['houses0', 'houses1', 'houses2', 'houses3']) {
      const L = art.layerInfo[key];
      onCard(L.d, L.base, c => {
        c.imageSmoothingEnabled = false;
        c.drawImage(art[key].canvas, 0, 0);
        if (litAlphaK > 0.02) {
          c.save(); c.globalAlpha = litAlphaK;
          for (const t of art.tiles[key + 'Lit']) c.drawImage(t.c, t.x, t.y);
          c.restore();
        }
        for (const t of art.tiles[key + 'Lat']) c.drawImage(t.c, t.x, t.y);
        // 檐灯先画；挑出街面的幌子（酒旗/茶旗）后画，使幌子完整清晰不被檐下灯球糊住字
        drawLayerLamps(c, key, study);
        for (const b of art.banners) {
          if (b.layer === key) blitBanner(c, b.x, b.y, b.w, b.h, b.kind, b.variant, sin(phase() * 2 + b.x) * 1.6);
        }
      });
      if (key === 'houses0') {
        const PL = art.layerInfo.peopleFar;
        onCard(PL.d, PL.base, c => { c.imageSmoothingEnabled = false; c.drawImage(art.peopleFar.canvas, 0, 0); });
      } else if (key === 'houses1') {
        const PL = art.layerInfo.peopleMid;
        onCard(PL.d, PL.base, c => { c.imageSmoothingEnabled = false; c.drawImage(art.peopleMid.canvas, 0, 0); });
      } else if (key === 'houses2') {
        const PL = art.layerInfo.peopleNear;
        onCard(PL.d, PL.base, c => { c.imageSmoothingEnabled = false; c.drawImage(art.peopleNear.canvas, 0, 0); });
      }
    }

    ctx.restore();
  }

  // 近景立在卷面上，画在画轴之后，摊棚探出卷边时压住画轴。
  function renderFront({ ctx, onCard, hover = '', study = false, guides = true }) {
    ctx.save();

    // 5) 头顶横绳、「五谷丰登」四字字灯与金蜂（同层 d=LANTERN_ROPE_D）
    onCard(art.layerInfo.rope.d, art.layerInfo.rope.base, c => drawWordRopeLayer(c, study));

    // 6) 前景粮摊、灯摊、谷穗宫灯与走马灯（front 层 d=0.05）
    {
      const F = art.layerInfo.front;
      onCard(F.d, F.base, c => {
        c.imageSmoothingEnabled = false;
        c.drawImage(art.front.canvas, 0, 0);
        drawFrontDynamic(c, study, hover);
      });
    }

    // 7) 街口竹灯杆与主方框宫灯（hero 层 d=0.08，杆绳灯一体同层）
    onCard(LANTERN_ENTRY.d, 120, c => {
      c.imageSmoothingEnabled = false;
      drawHeroLayer(c, study);
    });

    // 8) 火星与粒子、研习高亮与悬停引导（同上，不被 BORDER 凹口半途截断）
    drawHeros(ctx, onCard);
    drawScreenParticles(ctx, onCard, study);
    drawColorHighlights(onCard, study);
    drawHoverAndGuides(onCard, hover, guides, study);

    ctx.restore();
  }

  function mask(target, onCardCtx) {
    // 与 render 的 ground 层参数严格一致：d=-0.10, base=310, animated=false
    target.globalCompositeOperation = 'source-over';
    onCardCtx(target, -0.10, 310, c => c.drawImage(art.puddleMask.canvas, 0, 0), false);
    // 站在水边的人和近景要扣掉，否则会跟着水面折射晃动。
    target.globalCompositeOperation = 'destination-out';
    for (const key of ['peopleMid', 'peopleNear', 'front']) {
      const L = art.layerInfo[key];
      onCardCtx(target, L.d, L.base, c => c.drawImage(art[key].canvas, 0, 0));
    }
    target.globalCompositeOperation = 'source-over';
  }

  function reveal(c, point, opening) {
    const edge = 1080 - 1300 * smooth(clamp((opening - 0.03) / 0.90));
    c.beginPath();
    for (let y = -12; y <= 552; y += 4) {
      const x = edge + (y - 270) * 0.48 + sin(y * 0.052 + opening * 8) * 14 + sin(y * 0.19) * 4;
      const [sx, sy] = point(x, y, 0.04);
      if (y === -12) c.moveTo(sx, sy); else c.lineTo(sx, sy);
    }
    c.lineTo(...point(1030, 552, 0.04));
    c.lineTo(...point(1030, -12, 0.04));
    c.closePath();
    c.clip();
  }

  // 开卷飞升：锦面图样飞向新街景对应实物（目标 d 严格等于实物绘制层 d）
  function lift(c, point, project, opening) {
    const { x, y, w, h } = LANTERN_WINDOW;
    const wc = wx => round(LANTERN_ROPE(wx)) + LANTERN_WORD_CORD - wordMetrics.topYOff;
    const flights = [
      [0, LANTERN_ENTRY.x, LANTERN_ENTRY.y, LANTERN_ENTRY.d, 0.14, 0.56, 95, 'palace'],
      [0, 360, wc(360), LANTERN_ROPE_D, 0.22, 0.56, 80, 'word'],
      [2, LANTERN_TASSEL_LAMP.x, LANTERN_TASSEL_LAMP.y, LANTERN_TASSEL_LAMP.d, 0.26, 0.56, 88, 'tassel'],
      [1, LANTERN_SPIN.x, LANTERN_SPIN.y, LANTERN_SPIN.d, 0.30, 0.52, 60, 'spin'],
      [3, 400, 86, LANTERN_ROPE_D, 0.36, 0.50, 76, 'bee'],
      [1, 520, wc(520), LANTERN_ROPE_D, 0.40, 0.48, 72, 'word']
    ];
    for (const [mi, tx, ty, td, delay, dur, height, kind] of flights) {
      const t = clamp((opening - delay) / dur);
      if (t <= 0 || t >= 1) continue;
      const m = LANTERN_MOTIFS[mi];
      const [ax, ay] = project((x + m.u * w) / 600, (y + m.v * h) / 408);
      const [bx, by] = point(tx, ty, td);
      const pos = f => [ax + (bx - ax) * smooth(f) + sin(f * PI * 2) * 6, ay + (by - ay) * smooth(f) - sin(f * PI) * height];
      const [px, py] = pos(t);
      const flash = smooth(t * 8) * smooth((1 - t) * 5);
      c.save();
      c.globalAlpha = flash;
      for (let k = 1; k <= 14; k++) {
        const f = t - k * 0.012;
        if (f < 0) break;
        dot(c, pos(f)[0], pos(f)[1], k < 4 ? '#fff2b0' : '#ffbe54', k < 5 ? 3 : 2);
      }
      const ix = round(px), iy = round(py);
      if (kind === 'palace') lsPalaceLamp(c, ix, iy, 0.82, 1, { ears: 0, sway: 0 });
      else if (kind === 'tassel') lsPalaceLamp(c, ix, iy, 0.72, 1, { ears: 1, earLen: 18, sway: 0 });
      else if (kind === 'spin') lsSpinLamp(c, ix, iy, 0.82, 1, t * 12, 0);
      else if (kind === 'word') lsRoundLamp(c, ix, iy, 0.9, 1, 1, 0);
      else lanternBee(c, ix, iy, t * 20 % 1 > 0.5 ? 1 : 0, 1, 1);
      c.restore();
    }
  }

  function unfold(d, o) {
    const delay = 0.06 + (d + 0.2) * 0.24;
    return smooth(clamp((o - delay) / 0.68));
  }

  function pathDepthAt(u) {
    const uA = LANTERN_STAGE_U[0], uB = LANTERN_STAGE_U[1];
    if (u < uA) return lsLerp(LANTERN_ENTRY.d, -0.07, u / max(0.01, uA));
    if (u < uB) return lsLerp(-0.07, LANTERN_TASSEL_LAMP.d, (u - uA) / max(0.01, uB - uA));
    return lsLerp(LANTERN_TASSEL_LAMP.d, LANTERN_ROPE_D, (u - uB) / max(0.01, 1 - uB));
  }

  return {
    cfg, anchors: LANTERN_ANCHOR_LIST, scroll, art, sky: art.sky, skyDepth: -0.14, rings, light,
    activated, get completed() { return completed; }, get progress() { return finaleLevel; },
    get age() { return age; },
    get state() {
      return {
        heroCount: heros.filter(h => h.u <= 1.02).length,
        rippleCount: rings.length,
        focus: focusHue,
        mainLit, completed,
        activated: activated.slice(),
        litLamps: art.lamps.filter(lampOn).length,
        lampCount: art.lamps.length,
        litWords: LANTERN_WORDS.filter((_, i) => wordLit[i]).map(w => w[0]).join(''),
        wordOrder: wordOrder.join(''),
        age
      };
    },
    unfold, render, renderFront, mask, reveal, lift, tick, hit, activate, setColorHighlight, reset
  };
}
