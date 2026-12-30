'use strict';
// 卷五《踏雪寻梅》· 拂落右侧红梅积雪，唤出骑羊太子踏雪穿行三段（雪篱 → 雪坡 → 苍梅）。
function createSnow(audio, onChange, quiet = false) {
  const scroll = snowScroll(), art = createSnowArt(), rng = createRng(55821);
  const season=snowSolstice(art), festival=snowFestival(quiet);
  let encore=-90;
  season.illuminate(0);
  let brush=0;
  const daylight=()=>activated[1] ? smooth((age-times[1]-.18)/2.1) : 0;
  const anchors = [
    ['plum',    '横拂梅枝，唤白羊踏雪',     564, 158,  0.22, 86],
    ['fence',   '轻点雪篱竹影，看骑羊童子出林',   254, 256, -0.14, 58],
    ['slope',   '轻点雪坡松径，听喜鹊报春',   424, 330,  0.06, 68],
    ['tree',    '轻点苍梅树下，迎冬至阳生暖光',   584, 316,  0.14, 68],
    ['lantern', '轻点石灯雪帽，抖落积雪点暖灯',   282, 376,  0.34, 52]
  ];
  const stages = [
    { u: 0.24, x: 266, y: 328, note: 3 },
    { u: 0.56, x: 428, y: 335, note: 2 },
    { u: 0.88, x: 582, y: 316, note: 0 }
  ];

  let age = 0, completed = false, plumAt = -30, fenceAt = -30, lanternAt = -30, lastAt = -30;
  let focus = -1, lampOn = false, snowCap = 1;
  const activated = [false, false, false], times = [-90, -90, -90];
  // Prince on white ram traversal state (active=false before first wake)
  const rider = { active: false, u: 0, walking: false, chirpUntil: -10, stopU: 0.90 };
  const gait = snowFootwork(rider.stopU);
  const prints = []; // 记住落蹄时刻，供短促的雪尘喷溅取样。
  function trailPower() {
    if(quiet || !rider.walking)return 0;
    return smooth(rider.u/.045)*smooth((rider.stopU-rider.u)/.058);
  }
  const burst = [];     // Shaken branch snow clouds & crimson petals
  const flakes = Array.from({ length: 84 }, () => [
    rng.R(90, 880), rng.R(50, 445), rng.R(12, 26), rng.R(-14, -4), rng.R(0, tau), rng.rand() > 0.82 ? 2 : 1
  ]);
  const rings = [];

  function addSnowBurst(cx, cy, count, includePetals = true) {
    for (let i = 0; i < count; i++) {
      const petal = includePetals && i % 4 === 0;
      burst.push({
        x: cx + rng.R(-58, 58), y: cy + rng.R(-24, 24),
        vx: rng.R(-26, 12), vy: rng.R(16, 42),
        born: age + rng.R(0, 0.22), life: rng.R(1.4, 2.7),
        phase: rng.R(0, tau), petal, size: petal ? 3 : rng.I(2, 4)
      });
    }
    if (burst.length > 140) burst.splice(0, burst.length - 140);
  }

  function playStep(i) {
    const s = stages[i];
    if (age - times[i] > 0.22) audio?.playStar(s.note, 0.73);
    if (i === 0) {
      fenceAt = age;
      addSnowBurst(256, 250, 16, false);
      audio?.playInteraction('snowBell', -0.45);
    } else if (i === 1) {
      rider.chirpUntil = age + 2.2;
      addSnowBurst(430, 260, 18, true);
      audio?.playInteraction('magpie', 0.05);
    } else if (i === 2) {
      rider.chirpUntil = age + 2.8;
      addSnowBurst(570, 180, 26, true);
      audio?.playInteraction('snowBell', 0.36);
    }
    if (activated[i]) return;
    activated[i] = true;
    times[i] = age;
    if (activated.every(Boolean)) {
      completed = true;
      lastAt = age;
      audio?.playInteraction('plumChime',.18);
    }
    onChange?.(completed);
  }

  function startWalk(fromU = 0) {
    rider.active = true;
    if (!rider.walking || rider.u >= rider.stopU - 0.02) {
      rider.u = fromU;
      if (fromU === 0) prints.length = 0;
    }
    rider.walking = true;
  }

  function activate(id) {
    if (id === 'plum') {
      brush=0;
      plumAt = age;
      if(completed && age-lastAt>.5 && age-encore>1.8){encore=age;audio?.playInteraction('plumChime',.18)}
      snowCap = max(0.12, snowCap - 0.78);
      audio?.playStar(4, 0.59);
      audio?.playInteraction('snowShake', 0.38);
      addSnowBurst(545, 162, 34, true);
      addSnowBurst(636, 190, 22, true);
      if(!completed&&!rider.active)startWalk(0);
    } else if(id==='magpie'){
      rider.chirpUntil=age+1.2;
      audio?.playInteraction('magpie',-.17);
    } else if (id === 'lantern') {
      lampOn = !lampOn;
      lanternAt = age;
      addSnowBurst(282, 360, 14, false);
      audio?.playInteraction(lampOn ? 'lamp' : 'snowShake', -0.45);
    } else {
      const i = ['fence', 'slope', 'tree'].indexOf(id);
      if (i < 0) return;
      // 先点中后段景物也从篱边出发，避免跳过前段，导致无法入谱。
      if(!rider.active)activate('plum');
      if(i>0&&!activated[i-1]){
        addSnowBurst(stages[i].x,stages[i].y-12,12);
        return;
      }
      playStep(i);
    }
  }

  function tick(dt) {
    age += dt;
    season.illuminate(daylight());
    if (rider.active && rider.walking) {
      const prev = rider.u;
      const speed = quiet ? 0.52 : 0.145;
      rider.u = min(rider.stopU, rider.u + dt * speed);
      const x = snowAt(rider.u).x;
      while (prints.length < gait.contacts.length && gait.contacts[prints.length].land <= x) {
        prints.push({...gait.contacts[prints.length],born:age});
      }
      for (let k = 0; k < 3; k++) {
        if (prev < stages[k].u && rider.u >= stages[k].u) playStep(k);
      }
      if (rider.u >= rider.stopU) {
        rider.walking = false;
      }
    }
    for (let i = burst.length - 1; i >= 0; i--) {
      if (age - burst[i].born > burst[i].life) burst.splice(i, 1);
    }
  }

  function render({ ctx, onCard, point, opening, clipContours, hover, guides, study = false }) {
    const time = quiet ? 0 : age;
    const doneGlow = completed ? smooth((age - lastAt) / 1.1) : 0;
    const sun=daylight(), ride=rider.active?rider.u:0;
    const first=activated[0]?age-times[0]:-1;
    const second=activated[1]?age-times[1]:-1;
    const finish=completed?age-max(lastAt,encore):-1;
    const spread=second<0?-1:quiet?4:second-1.22;
    const shake=age-plumAt;
    onCard(-.64,235,c=>{
      festival.heaven(c,time,sun);
      festival.dawn.rise(c,time,sun);
      festival.fireworks(c,finish);
      festival.dawn.flock(c,second-1.12);
    });
    if(opening>.97)onCard(.94,440,c=>festival.edging(c,time,doneGlow));

    ctx.save();
    clipContours(ctx);

    // Warm winter-solstice radiance ("冬至阳生 / 九阳启泰") breaking gently behind the snowy mountain pass upon completion
    if (doneGlow > 0.01 || focus === 2) {
      onCard(-0.34, 240, c => {
        const amt = max(doneGlow, focus === 2 ? 0.65 : 0);
        pixelGlow(c, 488, 212, 230, 108, '#ffcf8268', 6, 1.9, amt);
        pixelGlow(c, 580, 184, 150, 82, '#ffe8b052', 5, 1.7, amt);
      });
    }

    onCard(-0.34,250,c=>{
      season.draw(c,'farRidge',sun);
      if(sun)pixelGlow(c,362,153,171,118,'#ffaf47ad',10,1.55,sun);
      for(let i=0;i<18;i++){
        const f=(time*0.13+i/18)%1;
        c.globalAlpha=0.23*(1-f);
        oval(c,374+f*28+sin(f*10-time)*5,216-f*49,1+f*8,2+f*2,'#fff1de');
      }
      c.globalAlpha=1;
    });

    // Snow fence with subtle recoil when stage 1 triggers
    onCard(-0.14, 266, c => {
      const ft = age - fenceAt;
      const dx = !quiet && ft < 0.9 ? round(sin(ft * 20) * 2 * Math.exp(-ft * 3.5)) : 0;
      season.draw(c,'fence',sun,dx);
      if (focus === 3) pixelGlow(c, 260, 262, 92, 34, '#79a8d866', 4, 1.7);
    });

    // Minimalist Song-painting snow slope + hoofprints + prince on white ram!
    onCard(0.06, 336, c => {
      season.draw(c,'slope',sun);
      oval(c,197,302,42,5,'#29365366');
      if (focus === 1) pixelGlow(c, 456, 336, 195, 58, '#eef6ff72', 4, 1.6);
      if (focus === 3) pixelGlow(c, 490, 355, 220, 62, '#6992bf58', 4, 1.7);
      pixelGlow(c,364,278,118,48,'#ffba7775',8,1.45,0.86+0.08*sin(time*2));
      if(doneGlow) pixelGlow(c,486,318,221,88,'#ffd59a87',10,1.45,doneGlow);
      festival.track(c,prints,ride,time,trailPower());

    });
    ctx.restore();
    onCard(-.05,296,c=>{
      festival.lamps(c,true,time,first,point,true);
      season.draw(c,'westPine',sun);
      festival.lamps(c,true,time,first,point,false);
    });
    ctx.save();
    clipContours(ctx);
    onCard(.06,336,c=>{
      // 开卷即见骑羊童子，尚未出发时停在竹篱前。
      {
        const u = study && !rider.active ? .9 : ride;
        const pt = snowAt(u);
        const chirping = age < rider.chirpUntil;
        const sway = quiet ? 0 : sin(time * (rider.walking ? 5.2 : 2.1)) * (rider.walking ? 1.15 : 0.45);
        const glow = max(doneGlow * 0.85, focus === 0 || focus === 2 ? 0.85 : 0);
        snowPrinceRam(c,gait.pose(u),glow*.45,sway,chirping,activated[1]);
        // Musical shimmer notes floating from the birdcage when the magpie chirps
        if (chirping && !quiet && !activated[1]) {
          const p = (age * 1.4) % 1;
          c.globalAlpha = sin(p * PI) * 0.9;
          gleam(c, pt.x - 24 - p * 12, pt.y - 36 - p * 18, 2, '#fff0b2');
          dot(c, pt.x - 18 - p * 9, pt.y - 42 - p * 14, '#ffd98a', 2);
          c.globalAlpha = 1;
        }
      }

    });

    // Sculpted granite Song-garden stone lantern with toggleable warm candle glow & snow cap
    onCard(0.34, 384, c => {
      c.drawImage(art.lanternBase.canvas, 0, 0);
      if (lampOn) {
        const fl = 0.88 + 0.12 * sin(time * 7.2);
        pixelGlow(c, 282, 386, 56, 22, '#ff9c3c52', 5, 1.9, fl);
        pixelGlow(c, 282, 367, 48, 36, '#ffb24f8c', 6, 1.75, fl);
        rect(c, 277, 362, 10, 9, '#ffcf6e');
        rect(c, 278, 363, 8, 7, '#ffe89c');
        rect(c, 281, 362, 2, 9, '#6a4638');
        rect(c, 277, 366, 10, 1, '#6a4638');
        dot(c, 282, 366, '#fffce0', 2);
      } else {
        c.drawImage(art.lanternSnow.canvas, 0, 0);
      }
    });

    onCard(.44,434,c=>season.draw(c,'front',sun));
    ctx.restore();

    // Right-side ancient gnarled red plum tree + shaking snow caps (unclipped above top edge!)
    onCard(0.22, 290, c => {
      const pt = age - plumAt;
      c.save();
      if (!quiet && pt < 1.55) {
        c.translate(744, 326);
        c.rotate(-0.026 * sin(pt * 15) * Math.exp(-pt * 2.5));
        c.translate(-744, -326);
      }
      if(brush&&!quiet)c.translate(-3*brush,4*brush);
      const sway=!quiet&&shake<2?sin(shake*10)*Math.exp(-shake*1.7):0;
      festival.lamps(c,false,time,spread,point,true,sway);
      season.draw(c,'plumTrunk',sun);
      if(sun)season.bloom(c,sun);
      if (snowCap > 0.05) {
        c.globalAlpha = snowCap*(1-brush*.76);
        c.drawImage(art.plumSnow.canvas, 0, 0);
        c.globalAlpha = 1;
      }
      festival.blossom(c,time,spread);
      festival.lamps(c,false,time,spread,point,false,sway);
      c.restore();

      festival.feather(c,season.flight,second/1.53);
      if(activated[1])season.bird(c,quiet?1:clamp((age-times[1])/1.53),time,age<rider.chirpUntil);
      if (focus === 0) pixelGlow(c, 558, 162, 118, 52, '#ff686862', 5, 1.6);

      // Gentle inviting golden winter-glint on the lead red plum bough before first click
      if ((guides && !completed && !rider.active) || hover === 'plum') {
        const f = 0.58 + 0.28 * sin(time * 2.8);
        pixelGlow(c, 564, 158, 28, 22, '#ffd48096', 4, 1.5, f);
        if(!quiet){
          const v=(time*.54)%1;
          for(let i=0;i<16;i++){
            const q=v-i*.013;
            c.globalAlpha=clamp(sin(q*PI)*(1-i/16));
            dot(c,613-q*100,164-sin(q*PI)*14,'#fff3bd',i?2:4);
          }
          c.globalAlpha=1;
        }
        gleam(c, 564, 158, hover === 'plum' ? 5 : 3, '#fff6c6');
      }

      // Shaken branch snow clouds & crimson plum petals drifting across the winter slope
      if (!quiet) {
        for (const b of burst) {
          const dt = age - b.born;
          if (dt < 0 || dt > b.life) continue;
          const p = dt / b.life;
          const bx = b.x + b.vx * dt + sin(b.phase + dt * 4.5) * 9;
          const by = b.y + b.vy * dt + dt * dt * 11;
          c.globalAlpha = clamp((1 - p) * 1.4);
          if (b.petal) {
            rect(c, bx, by, 3, 2, '#e2464c');
            dot(c, bx, by, '#ffa8a2', 1);
          } else {
            oval(c, bx, by, b.size * 0.7, b.size * 0.55, '#f2f7fd');
          }
        }
        c.globalAlpha = 1;
      }
    });

    // Ambient slow drifting winter snowflakes across the entire scene
    onCard(0.30, 270, c => {
      festival.petals(c,time,sun);
      // 落梅随风打旋，枝头拂雪后花瓣渐多。
      for(let i=0;i<22;i++){
        const t=(time*(0.054+(i%5)*0.009)+i*0.618)%1;
        const x=410+(i*73)%382-133*t+sin(time*1.4+i)*17;
        const y=147+(i%4)*19+t*218;
        c.globalAlpha=sin(t*PI)*(0.5+0.47*(1-snowCap));
        rect(c,x,y,2+2*abs(cos(time*3+i)),2,'#c01d48');
        dot(c,x+1,y-1,'#ffb6a2',2);
      }
      for (const [fx, fy, vy, vx, ph, sz] of flakes) {
        const y = 44 + ((fy + time * vy) % 412);
        const x = 70 + (((fx + time * vx + sin(time * 1.1 + ph) * 14) % 820) + 820) % 820;
        c.globalAlpha = (sz > 1 ? 0.76 : 0.55)*(1-.87*sun);
        rect(c, x, y, sz, sz, sz > 1 ? '#f4f9ff' : '#d2e4f6');
      }
      c.globalAlpha = 1;
    });
  }

  // Vol 5 intentionally has NO water/pond ("无水无亭，宋画雪景小品"), so water mask remains clean & empty.
  function mask() {}

  function hit(local) {
    const [x, y] = local(0.22);
    if (art.crowns.some(([a, b, w, h]) => ((x - a) / (w + 6)) ** 2 + ((y - b) / (h + 6)) ** 2 <= 1)) return 'plum';
    if(activated[1]&&hypot(x-395,y-80)<25)return 'magpie';
    const [px,py]=local(.06),p=snowAt(rider.active?rider.u:0);
    if(hypot(px-p.x+38,py-p.y+54)<19)return 'magpie';
    const [lx, ly] = local(0.34);
    if (hypot(lx - 282, ly - 376) < 30) return 'lantern';
    return '';
  }

  // Diagonal snow-wind reveal sweeping from the right crimson plum canopy across the snow slope to the left.
  function reveal(c, point, opening) {
    const edge = 1040 - 1220 * smooth(clamp((opening - 0.03) / 0.90));
    c.beginPath();
    for (let y = 0; y <= 540; y += 4) {
      const x = edge + (y - 270) * 0.36 + sin(y * 0.048 + opening * 7) * 13;
      const [sx, sy] = point(x, y, 0.06);
      if (!y) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    }
    c.lineTo(...point(1040, 540, 0.06));
    c.lineTo(...point(1040, 0, 0.06));
    c.closePath();
    c.clip();
  }

  // Motifs physically lift off their exact brocade coordinates and fly onto the winter scroll!
  function lift(c, point, project, opening) {
    const { x, y, w, h } = SNOW_WINDOW;
    const flights = [
      [3, 564, 158, 0.22, 0.02, 0.68, 86], // plum blossom -> right red plum canopy
      [2, 404, 286, 0.08, 0.14, 0.66, 70], // domed birdcage -> center snow path
      [1, 560, 316, 0.06, 0.26, 0.64, 58]  // white ram -> under the plum tree
    ];
    for (const [i, tx, ty, d, delay, duration, height] of flights) {
      const t = clamp((opening - delay) / duration);
      if (t <= 0 || t >= 1) continue;
      const m = SNOW_MOTIFS[i];
      const [ax, ay] = project((x + m.u * w) / 600, (y + m.v * h) / 408);
      const [bx, by] = point(tx, ty, d);
      const pos = f => [ax + (bx - ax) * smooth(f) + sin(f * PI * 2) * 6, ay + (by - ay) * smooth(f) - sin(f * PI) * height];
      const [px, py] = pos(t);
      c.save();
      const flash = smooth(t * 8) * smooth((1 - t) * 5);
      for (let k = 1; k <= 15; k++) {
        const f = t - k * 0.013;
        if (f < 0) break;
        c.globalAlpha = flash * (1 - k / 16) * 0.85;
        dot(c, ...pos(f), '#eef5ff', k < 5 ? 2 : 1);
      }
      c.globalAlpha = flash;
      if (i === 3) snowPlumFlower(c, px, py, 8, 1, t * PI);
      else if (i === 2) snowBirdcage(c, px, py - 8, 1.0, sin(t * 8) * 0.5, true);
      else {
        oval(c, px, py, 9, 5, '#eef5fc');
        oval(c, px + 7, py - 4, 4, 3, '#f8fbff');
        dot(c, px + 9, py - 5, '#c8a258', 2);
      }
      c.restore();
    }
  }

  function reset() {
    completed = false; focus = -1; age = 0; lampOn = false; snowCap = 1;
    plumAt = fenceAt = lanternAt = lastAt = -30;
    activated.fill(false); times.fill(-90);
    rider.active = false; rider.u = 0; rider.walking = false; rider.chirpUntil = -10;
    prints.length = burst.length = 0;
    brush=0;encore=-90;season.illuminate(0);
  }

  function unfold(d, o) {
    if(d===-.05)return smooth((o-.1)/.57);
    return d === 0.22 ? smooth((o - 0.16) / 0.56) : d === -0.34 ? smooth((o - 0.10) / 0.52) : 1;
  }

  const cfg = {
    win: SNOW_WINDOW, backY: SNOW_BACK, frontY: SNOW_FRONT, border: SNOW_BORDER, motifs: SNOW_MOTIFS,
    verse: SNOW_VERSE, photo: SNOW_PHOTO, alt: '明·太子绵羊锦（复制），成都蜀锦织绣博物馆藏', bg: '#0b1424',
    num: '卷五', title: '踏雪寻梅', docTitle: '纹生 · 卷五 踏雪寻梅', caption: '明·太子绵羊锦（复制）　·　成都蜀锦织绣博物馆藏',
    skip: '轻触画卷，踏雪寻梅', hint: '横拂红梅，骑羊出林。停步后再拂梅枝，重放梅花焰火。',
    sound: '寒林雪声与五音', soundOn: '已开启寒林雪声与五音', place: '雪坡', lead: 'plum',
    exportTitle: '卷五  ·  踏雪寻梅', exportSub: '取意《明·太子绵羊锦（复制）》', file: '纹生·踏雪寻梅.png'
  };

  return {
    setBrush(v){brush=v},
    scroll, sky: season.sky, anchors, rings, cfg, render, mask, tick, activate, reset, hit, reveal, lift, unfold,
    get light() {
      return lampOn
        ? { x: 282, y: 371, d: 0.34, amt: 0.62 }
        : { x: 564, y: 158, d: 0.22, amt: completed ? 0.44 : 0.20 };
    },
    setColorHighlight(i) { focus = i; },
    get age() { return age; },
    get activated() { return activated; },
    get completed() { return completed; },
    get progress() { return activated.filter(Boolean).length / 3; },
    get state() {
      return {
        activated: [...activated], completed,
        riderActive: rider.active, riderU: rider.u, walking: rider.walking,
        printCount: prints.length, trailPower:trailPower(), lampOn, snowCap, focus, age,
        fireworkAge:completed?age-max(lastAt,encore):null
      };
    }
  };
}
