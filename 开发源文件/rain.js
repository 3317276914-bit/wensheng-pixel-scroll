'use strict';
// 卷六《锦城听雨》· 按住荷缸接雨，令白经与红翠绛彩经雨丝由疏至密织成雨帘，落入天井水洼。
function createRain(audio, onChange, quiet = false) {
  const scroll = rainScroll(), art = createRainArt(), rng = createRng(66821);
  const night=createRainNight(art,quiet);
  const loom=createRainLoom(art,night);
  const music=createRainMusic(audio,quiet,(x,y,col)=>{
    ring(x,y,1.12,true);
    addSplash(x,y,col);
  });
  let press=0,boatAt=-99;
  function listen(u){
    for(let i=floor(press*3);i<floor(u*3);i++){
      audio?.playInteraction('catchDrop',0);
      ring(468,322,.76+i*.17);
      addSplash(468,306,'#fff3b1');
    }
    press=u;
  }
  const anchors = [
    ['eaves',   '轻点青瓦飞檐，引雨丝由疏至密',     480, 99,   0.34, 64],
    ['bamboo',  '轻点雨竹翠影，看墨翠经线入雨',     274, 244, -0.10, 64],
    ['chrys',   '轻点雨中白菊，看缎地纬花浮现',     660, 282,  0.12, 68],
    ['basin',   '按住荷缸接三滴雨，推窗见锦江',   468, 324,  0.04, 78],
    ['lantern', '轻点廊下纱灯，暖照漫天雨丝',       248, 174,  0.34, 52],
    ...music.anchors
  ];
  const stages = [
    { u: 0.28, x: 278, y: 332, note: 3 },
    { u: 0.60, x: 642, y: 342, note: 2 },
    { u: 0.92, x: 468, y: 324, note: 0 }
  ];

  // Vertical rain-thread stripe layout echoing the authentic 《雨丝锦》 specimen:
  // Carmine-rose | white rain-fade | Emerald-pine | white rain-fade | Garnet-red
  const STRIPES = [
    { x0: 206, x1: 322, col: '#e24468', soft: '#f4869c', idx: 0 }, // 玫红彩条
    { x0: 380, x1: 546, col: '#26a080', soft: '#6ed4b2', idx: 1 }, // 墨翠彩条
    { x0: 604, x1: 744, col: '#b63c42', soft: '#df726c', idx: 3 }  // 绛红彩条
  ];

  // 280 fine vertical silk rain threads (白经雨丝 + 彩经雨丝) with exact proportional 晕裥 edge interleaving & organic 3D landing depth!
  const threads = Array.from({ length: 280 }, (_, i) => {
    const x = 200 + (i / 279) * 560 + rng.R(-1.1, 1.1);
    let stripeCol = null, stripeIdx = 2, distToBand = 999;
    for (const s of STRIPES) {
      if (x >= s.x0 && x <= s.x1) {
        stripeCol = s.col; stripeIdx = s.idx; distToBand = 0; break;
      }
      const d = x < s.x0 ? s.x0 - x : x - s.x1;
      if (d < distToBand) { distToBand = d; stripeCol = s.soft; stripeIdx = s.idx; }
    }
    const inColored = distToBand === 0
      ? rng.rand() < 0.76
      : distToBand < 28 && rng.rand() < (1 - distToBand / 28) * 0.65;
    const fine = rng.rand() < 0.52;
    // Varied courtyard landing depths so the rain curtain feels truly 3D and avoids excessive water-mask warping!
    const landY = rng.R(284, 344);
    return {
      x: round(x),
      speed: rng.R(180, 295),
      len: fine ? rng.R(24, 52) : rng.R(14, 30),
      offset: rng.R(0, 260),
      landY: round(landY),
      col: inColored ? stripeCol : (rng.rand() > 0.35 ? '#ddf0f4' : '#f4fcfd'),
      colored: inColored,
      hueIdx: inColored ? stripeIdx : 2,
      tier: i % 3,
      fine
    };
  });

  // Rhythmic silver water droplets swelling & falling from each roof drip-tile (瓦当滴水)
  const drips = Array.from({ length: 15 }, (_, i) => ({
    x: 210 + i * 38,
    phase: rng.R(0, 3.2),
    period: rng.R(1.6, 2.9)
  }));

  let age = 0, completed = false, eavesAt = -30, bambooAt = -30, chrysAt = -30, lastAt = -30;
  let focus = -1, lampOn = true;
  const activated = [false, false, false], times = [-90, -90, -90];
  const weaveState = { running: false, u: 0 };
  const rings = [];
  const ambientRings = [];
  const splashes = [];

  function ring(x, y, scale = 0.8, flower=false) {
    rings.push({ x, y, scale, flower, born: age });
    if (rings.length > 10) rings.shift();
  }

  function addSplash(x, y, col = '#dceff4') {
    splashes.push({ x, y, born: age, col });
    if (splashes.length > 48) splashes.shift();
  }

  function playStep(i) {
    const s = stages[i];
    ring(s.x, s.y, 0.9);
    if (age - times[i] > 0.22) audio?.playStar(s.note, 0.73);
    if (i === 0) {
      bambooAt = age;
      audio?.playInteraction('eavesDrip', -0.42);
    } else if (i === 1) {
      chrysAt = age;
      audio?.playInteraction('rainShower', 0.36);
    } else if (i === 2) {
      audio?.playInteraction('rainLoom', 0);
    }
    if (activated[i]) return;
    activated[i] = true;
    times[i] = age;
    if (activated.every(Boolean)) {
      completed = true;
      lastAt = age;
    }
    onChange?.(completed);
  }

  function activate(id, wx, wy) {
    if(id.startsWith('pearl')){music.pluck(Number(id.slice(5)));return}
    if(completed&&id==='basin'){music.replay();ring(468,320,1.6);return}
    if(id==='boat'){
      if(age-boatAt>4.5){boatAt=age;audio?.playInteraction('rainLoom',.24)}
      return;
    }
    if(id==='listen'||id==='eaves'){
      if(completed&&id==='listen'){
        ring(468,324,1.3);audio?.playInteraction('rainLoom',0);return;
      }
      eavesAt = age;
      audio?.playStar(4, 0.59);
      if(!press)audio?.playInteraction('eavesDrip',0);
      ring(468, 336, 0.82);
      if (!weaveState.running || weaveState.u >= 0.98) {
        weaveState.running = true;
        if(!completed)weaveState.u=0;
      }
    } else if (id === 'lantern') {
      lampOn = !lampOn;
      audio?.playInteraction('lamp', -0.52);
    } else if (id === 'pond' && Number.isFinite(wx) && Number.isFinite(wy)) {
      ring(wx, wy, 0.72, completed && !quiet);
      if(hypot(wx-468,wy-324)>36)music.attract(wx,wy);
      addSplash(wx, wy, '#eef8fa');
      audio?.playInteraction('lake', clamp((wx - 480) / 340, -1, 1));
    } else {
      const i = ['bamboo', 'chrys', 'basin'].indexOf(id);
      if(i<0)return;
      if(!completed && i>0 && !activated[i-1]){
        if(!weaveState.running)activate('listen');
        else ring(stages[i].x,stages[i].y);
        return;
      }
      playStep(i);
      if (weaveState.u < stages[i].u) weaveState.u = stages[i].u;
      if(i<2&&!completed)weaveState.running=true;
    }
  }

  function tick(dt) {
    age += dt;
    music.tick(dt);
    if(!quiet)night.swim(age,dt,music.lure);
    if (weaveState.running) {
      const prev = weaveState.u;
      const speed = quiet ? 0.55 : 0.155;
      weaveState.u = min(1, weaveState.u + dt * speed);
      for (let k = 0; k < 3; k++) {
        if (prev < stages[k].u && weaveState.u >= stages[k].u) playStep(k);
      }
      if (weaveState.u >= 1) weaveState.running = false;
    }
    if (!quiet && rng.rand() < dt * (2.6 + activated.filter(Boolean).length * 2.8)) {
      const rx = rng.R(276, 676), ry = rng.R(304, 396);
      addSplash(rx, ry, '#d4edf4');
      if (ambientRings.length < 5 && rng.rand() < 0.28) ambientRings.push({ x: rx, y: ry, scale: 0.45, born: age });
    }
    while (rings.length && age - rings[0].born > 1.85) rings.shift();
    while (ambientRings.length && age - ambientRings[0].born > 1.85) ambientRings.shift();
    while (splashes.length && age - splashes[0].born > 0.55) splashes.shift();
  }

  // Luminous vertical "雨丝锦" rain-silk curtain (silky translucent 晕裥 warp veil + crisp individual silk rain threads!)
  function drawRainCurtain(c, time, energy, study) {
    const s0 = study ? 1 : activated[0] ? 0.72 + 0.28 * smooth((age - times[0]) / 0.65) : max(0, smooth(weaveState.u / 0.28) * 0.72);
    const s1 = study ? 1 : activated[1] ? 0.68 + 0.32 * smooth((age - times[1]) / 0.75) : max(0, smooth((weaveState.u - 0.28) / 0.32) * 0.68);
    const s2 = study ? 1 : activated[2] ? 0.68 + 0.32 * smooth((age - times[2]) / 0.75) : max(0, smooth((weaveState.u - 0.60) / 0.32) * 0.68);
    const colorAmt = clamp(s1 * 0.80 + s2 * 0.38 + (focus === 0 || focus === 1 || focus === 3 ? 0.65 : 0));

    // Delicate vertical proportional-fade warp mist veil (晕裥彩经光幕) tapering softly from eaves down to courtyard wall base!
    if (colorAmt > 0.02) {
      for (const st of STRIPES) {
        const boost = focus === st.idx ? 1.55 : 1;
        const baseAlpha = clamp(0.073 * colorAmt * boost);
        for (let dx = -24; dx <= (st.x1 - st.x0) + 24; dx += 4) {
          const x = st.x0 + dx;
          const fade = dx < 0 ? clamp(1 + dx / 24) : dx > st.x1 - st.x0 ? clamp(1 - (dx - (st.x1 - st.x0)) / 24) : 1;
          const col = fade < 0.7 ? st.soft : st.col;
          const gr = c.createLinearGradient(0, 134, 0, 326);
          gr.addColorStop(0, col); gr.addColorStop(0.65, col); gr.addColorStop(1, '#00000000');
          c.globalAlpha = baseAlpha * fade * fade;
          rect(c, x, 134, 4, 192, gr);
        }
      }
      c.globalAlpha = 1;
    }

    // 280 crisp individual falling silk rain threads (白经雨丝 + 彩经雨丝) landing organically across courtyard depth!
    for (const th of threads) {
      const visible = th.tier === 0 ? 1 : th.tier === 1 ? s0 : s1;
      if (visible < 0.05) continue;
      const white=th.colored && colorAmt<.06;
      const isFocused = focus >= 0 && focus === th.hueIdx;
      const yTop = 145, span = th.landY - yTop;
      const y = yTop + ((th.offset + time * th.speed) % span);
      const len = th.len * (0.70 + 0.42 * s2);
      const yEnd = min(th.landY, y + len);
      const baseA = th.colored ? (0.34 + 0.46 * colorAmt) : (0.20 + 0.38 * s0 + 0.20 * s2);
      const alpha = (.88-.65*s1+(.12+.65*s1)*smooth((abs(th.x-480)-82)/110))*baseA * (th.fine ? 0.65 : 1.0) * visible * (isFocused ? 1.38 : 1) + energy * 0.07;
      c.globalAlpha = clamp(alpha, 0, 0.90);
      rect(c, th.x, y, isFocused ? 2 : 1, max(2, yEnd - y), white?'#d0edff':th.col);
      if (!th.colored || isFocused) dot(c, th.x, yEnd - 1, '#f4fcfd', 1);
    }

    // Subtle dithered rain-mist gleam near the distant wall base (NO flat oval pancakes!)
    if (s0 > 0.18) {
      pixelGlow(c, 480, 294, 210, 18, '#a4d6de22', 6, 1.8, clamp(s0 * 0.7 + s2 * 0.3));
    }

    // Completion luminous warp shimmer ("彩经如细雨，夜落锦官城")
    if (completed && age - lastAt < 3.2) {
      const p = clamp((age - lastAt) / 3.2);
      for (let i = 0; i < 34; i++) {
        const rx = 208 + i * 16;
        c.globalAlpha = sin(p * PI) * 0.60;
        rect(c, rx, 134, 1, round(210 * p), i % 3 === 0 ? '#f6c8d2' : i % 3 === 1 ? '#9ef0d6' : '#ffffff');
      }
    }
    c.globalAlpha = 1;
  }

  function render({ ctx, onCard, clipContours, hover, guides, study = false, audioEnergy = 0 }) {
    const time = quiet ? 0 : age;


    ctx.save();
    clipContours(ctx);
    const slide=smooth((weaveState.u-.09)/.58);
    const travel=quiet?slide:smooth((weaveState.u-.25)/.72)-sin(PI*clamp((age-boatAt)/4.5))**2;
    onCard(-.32,278,c=>loom.open(c,slide,time,travel));

    // Rain-heavy swaying Sichuan bamboo grove (d = -0.10)
    onCard(-0.10, 258, c => {
      const bt = age - bambooAt;
      const sway = !quiet && bt < 1.35 ? sin(bt * 16) * 2.5 * Math.exp(-bt * 2.8) : sin(time * 1.3) * 0.6;
      c.drawImage(art.bamboo.canvas, sway, 0);
      if (lampOn) pixelGlow(c, 256, 206, 62, 48, '#f0786426', 5, 1.6);
      if (focus === 1) pixelGlow(c, 272, 230, 88, 68, '#28a88255', 5, 1.7);
    });

    // Wet blue-flagstone courtyard, mirror rainwater puddle, silk stripe reflection & ripples (d = 0.04)
    onCard(0.04, 344, c => {
      c.drawImage(art.courtyard.canvas, 0, 0);
      const s0 = study ? 1 : activated[0] ? smooth((age - times[0]) / 0.7) : 0;

      loom.pool(c,max(study ? .76 : 0,smooth((weaveState.u-.49)/.46)),time);
      if(lampOn){
        pixelGlow(c,281,324,62,34,'#ff562937',6,1.52);
        pixelGlow(c,674,323,65,39,'#ff703335',6,1.62);
      }
      night.pond(c,time,weaveState.u,rings,age,music);
      night.lotus(c,time,weaveState.u,press,lampOn,(guides&&!completed&&!weaveState.running)||hover==='basin');

      // Concentric water-puddle ripples (ambient raindrop rings + interactive pond tap rings)
      for (const rp of [...ambientRings, ...rings]) {
        const dt = age - rp.born;
        if (dt < 0 || dt > 1.85) continue;
        const p = dt / 1.85;
        const rx = (5 + p * 30) * rp.scale, ry = (2 + p * 10) * rp.scale;
        c.strokeStyle = '#d4f0f4';
        c.globalAlpha = clamp((1 - p) * 0.72);
        c.lineWidth = 1;
        c.beginPath(); c.ellipse(rp.x, rp.y, rx, ry, 0, 0, tau); c.stroke();
        if (p > 0.16) {
          c.globalAlpha = clamp((1 - p) * 0.36);
          c.beginPath(); c.ellipse(rp.x, rp.y, rx * 0.6, ry * 0.6, 0, 0, tau); c.stroke();
        }
      }
      // Crisp raindrop splash crowns dancing across the puddle surface
      for (const sp of splashes) {
        const dt = age - sp.born;
        if (dt < 0 || dt > 0.55) continue;
        const p = dt / 0.55;
        c.globalAlpha = clamp((1 - p) * 0.85);
        dot(c, sp.x - round(p * 4), sp.y - round(sin(p * PI) * 4), sp.col, 1);
        dot(c, sp.x + round(p * 4), sp.y - round(sin(p * PI) * 4), sp.col, 1);
        rect(c, sp.x - round(1 + p * 3), sp.y, round(2 + p * 6), 1, sp.col);
      }
      c.globalAlpha = 1;
      if (s0 > 0.2 && !quiet) {
        const bp = (time * 1.4) % 1;
        c.strokeStyle = '#cfeef2'; c.globalAlpha = (1 - bp) * 0.55; c.lineWidth = 1;
        c.beginPath(); c.ellipse(468, 322, 4 + bp * 15, 1.5 + bp * 4.5, 0, 0, tau); c.stroke();
        c.globalAlpha = 1;
      }
    });

    // Sculpted white weft-float chrysanthemums brightening gently as stage 2 illuminates!
    onCard(0.12, 294, c => {
      c.drawImage(art.chrysLayer.canvas, 0, 0);
      const ct = age - chrysAt;
      const lit = study ? 0.65 : activated[1] ? smooth((age - times[1]) / 0.8) : 0;
      if (lit > 0.05 || focus === 2 || ct < 1.2) {
        const amt = max(lit * 0.65, focus === 2 ? 0.85 : 0, ct < 1.2 ? sin(clamp(ct / 1.2) * PI) * 0.8 : 0);
        pixelGlow(c, 668, 280, 68, 44, '#c8eef244', 4, 1.6, amt);
        rainChrysanthemum(c, 656, 272, 14.2, amt, false, 0.80, 0.3);
        rainChrysanthemum(c, 702, 286, 12.2, amt, false, 0.72, 1.2);
      }
    });

    // The hero vertical "雨丝锦" rain-silk curtain descending through the courtyard!
    onCard(.18,270,c=>{
      c.save();c.globalAlpha*=smooth((weaveState.u-.19)/.74);
      if(c.globalAlpha>.01)c.drawImage(loom.curtain.canvas,0,0);
      c.restore();drawRainCurtain(c,time,audioEnergy,study);
      night.floss(c,time,weaveState.u,completed?age-lastAt:0);
    });

    // Foreground veranda stone threshold & carved corner railings (strictly inside scroll borders!)
    onCard(.44,438,c=>{c.drawImage(art.frontRail.canvas,0,0);night.beds(c,time,weaveState.u)});
    ctx.restore();

    // Foreground sweeping upturned Sichuan blue-tile eaves, inset lacquered columns, water beads & glowing palace lanterns!
    onCard(0.34, 148, c => {
      const et = age - eavesAt;
      const dy = !quiet && et < 0.75 ? round(sin(et * 22) * 1.5 * Math.exp(-et * 4)) : 0;
      c.drawImage(art.eaves.canvas, 0, dy);
      if(slide>0){
        c.save();c.globalCompositeOperation='screen';
        c.globalAlpha=.31*slide;
        c.drawImage(loom.glaze.canvas,0,dy);
        c.restore();
      }
      night.roof(c,time,weaveState.u);
      if (focus === 3) pixelGlow(c, 194, 260, 42, 130, '#a8424648', 4, 1.7);

      // Rhythmic silver water droplets swelling & falling from each roof drip-tile (瓦当滴水)
      for (const dr of drips) {
        const cyc = ((time + dr.phase) % dr.period) / dr.period;
        if (cyc < 0.66) {
          const r = 1 + (cyc / 0.66) * 1.35;
          oval(c, dr.x, 146 + dy, r * 0.75, r, '#c8e6ee');
          dot(c, dr.x, 145 + dy, '#ffffff', 1);
        } else {
          const f = (cyc - 0.66) / 0.34;
          const dropY = 145 + f * f * 175;
          c.globalAlpha = clamp(1 - f * 0.45);
          rect(c, dr.x, dropY, 1, 7, '#e2f4f8');
          c.globalAlpha = 1;
        }
      }

      // Warm hanging Sichuan rose-crimson palace lanterns (rich glowing halo warming eaves & bamboo!)
      c.drawImage(art.lantern.canvas, 0, 0);
      if (lampOn) {
        const fl = 0.88 + 0.12 * sin(time * 6.4);
        for(const x of RAIN_LAMPS.xs){
          pixelGlow(c,x,RAIN_LAMPS.y,72,54,'#ec5a6a72',5,1.75,fl);
          pixelGlow(c,x,RAIN_LAMPS.y,28,22,'#ffd89896',4,1.6,fl);
        }
      }else{
        for(const x of RAIN_LAMPS.xs)oval(c,x,RAIN_LAMPS.y,15,19,'#380b28bc');
      }
      music.draw(c,time,hover);
      if (focus === 0) pixelGlow(c, 258, 210, 68, 72, '#e8486c58', 4, 1.6);

      if(hover==='eaves'){
        const f = 0.58 + 0.28 * sin(time * 2.8);
        pixelGlow(c, 478, 126, 34, 18, '#ffdf92a8', 4, 1.5, f);
        gleam(c, 478, 126, hover === 'eaves' ? 5 : 3, '#fff9ce');
      }
    });
  }

  // Exact WebGL2 HD-2D water mask covering ONLY the open courtyard rainwater pool & lotus vat water!
  function mask(target, onCardCtx) {
    onCardCtx(target, 0.04, 344, c => c.drawImage(art.puddleMask.canvas, 0, 0));
    target.globalCompositeOperation = 'destination-out';
    for (const [d, y, layer] of [[0.12, 294, art.chrysLayer], [0.34, 148, art.eaves], [0.44, 438, art.frontRail]]) {
      onCardCtx(target, d, y, c => c.drawImage(layer.canvas, 0, 0));
    }
    target.globalCompositeOperation = 'source-over';
  }

  function hit(local) {
    const [dx,dy]=local(-.32);
    if(completed&&abs(dx-547)<48&&abs(dy-251)<22)return 'boat';
    const [px,py]=local(.04);
    if(hypot(px-468,(py-324)*1.35)<41)return 'basin';
    const [ex, ey] = local(0.34);
    if (RAIN_LAMPS.xs.some(x=>hypot(ex-x,ey-RAIN_LAMPS.y)<28)) return 'lantern';
    if (ex >= 120 && ex <= 840 && ey >= 58 && ey <= 138) return 'eaves';
    const [cx, cy] = local(0.12);
    if (cx >= 596 && cx <= 748 && cy >= 242 && cy <= 324) return 'chrys';
    const [bx, by] = local(-0.10);
    if (bx >= 192 && bx <= 346 && by >= 156 && by <= 306) return 'bamboo';
    return '';
  }

  function reveal(c, point, opening) {
    const edgeY = 48 + 520 * smooth(clamp((opening - 0.03) / 0.90));
    c.beginPath();
    c.moveTo(...point(-30, -60, 0.04));
    c.lineTo(...point(990, -60, 0.04));
    for (let x = 990; x >= -30; x -= 8) {
      const y = edgeY + sin(x * 0.06 + opening * 9) * 14 + cos(x * 0.14) * 6;
      c.lineTo(...point(x, y, 0.04));
    }
    c.closePath();
    c.clip();
  }

  function lift(c, point, project, opening) {
    const { x, y, w, h } = RAIN_WINDOW;
    const flights = [
      [0, 478, 126,  0.34, 0.02, 0.66, 62],
      [1, 656, 272,  0.12, 0.14, 0.66, 74],
      [2, 258, 266, -0.10, 0.26, 0.64, 68]
    ];
    for (const [i, tx, ty, d, delay, duration, height] of flights) {
      const t = clamp((opening - delay) / duration);
      if (t <= 0 || t >= 1) continue;
      const m = RAIN_MOTIFS[i];
      const [ax, ay] = project((x + m.u * w) / 600, (y + m.v * h) / 408);
      const [bx, by] = point(tx, ty, d);
      const pos = f => [ax + (bx - ax) * smooth(f), ay + (by - ay) * smooth(f) - sin(f * PI) * height];
      const [px, py] = pos(t);
      c.save();
      const flash = smooth(t * 8) * smooth((1 - t) * 5);
      for (let k = 1; k <= 14; k++) {
        const f = t - k * 0.014;
        if (f < 0) break;
        c.globalAlpha = flash * (1 - k / 15) * 0.85;
        dot(c, ...pos(f), '#e4f6fa', k < 5 ? 2 : 1);
      }
      c.globalAlpha = flash;
      if (i === 0) {
        for (const [dx, col] of [[-4, '#e05874'], [-2, '#ffffff'], [0, '#50bfa0'], [2, '#ffffff'], [4, '#d06868']]) {
          rect(c, px + dx, py - 12, 1, 24, col);
        }
      } else {
        rainChrysanthemum(c, px, py, 9.5, 1, i === 2);
      }
      c.restore();
    }
  }

  function reset() {
    music.reset();night.resetFish();
    press=0;boatAt=-99;completed = false; focus = -1; age = 0; lampOn = true;
    eavesAt = bambooAt = chrysAt = lastAt = -30;
    activated.fill(false); times.fill(-90);
    weaveState.running = false; weaveState.u = 0;
    rings.length = ambientRings.length = splashes.length = 0;
  }

  function unfold(d, o) {
    return d === 0.34 ? smooth((o - 0.14) / 0.56) : d === -0.32 ? smooth((o - 0.10) / 0.52) : 1;
  }

  const cfg = {
    win: RAIN_WINDOW, backY: RAIN_BACK, frontY: RAIN_FRONT, border: RAIN_BORDER, motifs: RAIN_MOTIFS,
    verse: RAIN_VERSE, photo: RAIN_PHOTO, alt: '晚清三绝之雨丝锦，成都博物馆刊载', bg: '#06121b',
    num: '卷六', title: '锦城听雨', docTitle: '纹生 · 卷六 锦城听雨', caption: '晚清三绝之雨丝锦　·　成都博物馆刊载',
    skip: '轻触画卷，入檐听雨', hint: '按住荷缸接雨，划过檐下雨珠弹奏，推窗后点莲花重听',
    sound: '锦城雨声与五音', soundOn: '已开启锦城雨声与五音', place: '雨院', lead: 'basin',
    exportTitle: '卷六  ·  锦城听雨', exportSub: '取意《晚清三绝之雨丝锦》', file: '纹生·锦城听雨.png'
  };

  return {
    skyline(c){night.skyline(c,quiet?0:age,weaveState.u)},
    music,listen,scroll, sky: art.sky, anchors, rings, cfg, render, mask, tick, activate, reset, hit, reveal, lift, unfold,
    get light() {
      return lampOn
        ? { x: 480, y: 174, d: 0.34, amt: 0.38 }
        : { x: 480, y: 218, d: -0.32, amt: 0.36 };
    },
    setColorHighlight(i) { focus = i; },
    get age() { return age; },
    get activated() { return activated; },
    get completed() { return completed; },
    get progress() { return activated.filter(Boolean).length / 3; },
    get state() {
      return {
        ...music.state, activated: [...activated], completed,
        weaving: weaveState.running, rainU: weaveState.u,
        rippleCount: rings.length, flowerCount:rings.filter(r=>r.flower).length, drops:floor(press*3), lampOn, focus, age
      };
    }
  };
}
