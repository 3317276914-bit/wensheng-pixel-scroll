'use strict';
// 卷三《浣花春晓》实时像素流溪引擎（对齐卷一 star_water.js 物理波纹算法）。
// 直接在 `pieces.water` 的真实透明水面跨度上逐行驱动多频斜向流水折射、朝霞金辉高光与白色溪沫碎浪，
// 按 30fps 节流更新离屏小画布，既呈现丝滑流动的翡翠真像素波光，又在软渲染 WebGL2 下极速零卡顿。
function createStreamWater(pieces) {
  let surface;

  function makeSurface() {
    const { day, cool, box } = pieces.water;
    const W = day.width, H = day.height;
    const read = m => m.getContext('2d').getImageData(0, 0, W, H).data;
    const warmPx = read(day);
    const coolPx = cool ? read(cool) : warmPx;
    const c = sheet(W, H), image = c.createImageData(W, H);
    const spans = [], sunGold = new Float32Array(W);

    for (let j = 0; j < H; j++) {
      let i = 0;
      const row = [];
      while (i < W) {
        while (i < W && !warmPx[4 * (j * W + i) + 3]) i++;
        const a = i;
        while (i < W && warmPx[4 * (j * W + i) + 3]) i++;
        if (i > a) row.push(a, i);
      }
      spans.push(row);
    }

    // 朝霞在溪面中段（瀑布落潭与拱桥左潭）投下最暖的金辉反射带
    for (let i = 0; i < W; i++) {
      const lx = box[0] + (i / W) * box[2];
      sunGold[i] = Math.exp(-(((lx - 355) / 110) ** 2)) * .85
        + Math.exp(-(((lx - 530) / 88) ** 2)) * .95;
    }

    // 4 组斜向下游（右上瀑布 → 左下清潭）推进的水波分量，查表法避免每像素 trig 运算
    const components = [
      [ .085,  .46,  2.35, 1.12],
      [ .148, -.68,  3.42, 2.74],
      [ .232,  1.28, 4.95, 4.18],
      [ .365, -1.35, 6.40, 0.53]
    ].map(([kx, kz, speed, seed]) => {
      const a = new Float32Array(W), b = new Float32Array(W), z = new Float32Array(H);
      for (let i = 0; i < W; i++) {
        const x = i * STREAM_SX * 2;
        const ph = kx * x + seed + .48 * sin(.042 * x + seed * 3) + .22 * cos(.105 * x + seed);
        a[i] = sin(ph); b[i] = cos(ph);
      }
      for (let j = 0; j < H; j++) {
        const v = 118 * Math.log(1 + j * .0085);
        z[j] = v * kz + .55 * sin(.11 * v + seed * 4) + .28 * sin(.42 * v + seed);
      }
      return { a, b, z, speed };
    });

    const n = new Float32Array(components.length * 2);
    return { W, H, warmPx, coolPx, c, box, image, spans, sunGold, components, n, step: -1, dawn: -1, amp: -1 };
  }

  function shade(f, t, dawn, amp) {
    const { W, H, warmPx, coolPx, image, spans, sunGold, components, n } = f;
    const out = image.data;
    const [c0, c1, c2, c3] = components;
    const wMix = clamp(dawn), cMix = 1 - wMix;

    for (let j = 0; j < H; j++) {
      const span = spans[j];
      if (!span.length) continue;
      const v = j / H;
      const size = (.34 + .72 * v) * amp;
      for (let k = 0; k < components.length; k++) {
        const term = components[k];
        const phi = term.z[j] - t * term.speed;
        n[2 * k] = cos(phi); n[2 * k + 1] = sin(phi);
      }
      const row = j * W;
      for (let k = 0; k < span.length; k += 2) {
        const last = span[k + 1];
        for (let i = span[k]; i < last; i += 2) {
          const w0 = c0.a[i] * n[0] + c0.b[i] * n[1];
          const w1 = c1.a[i] * n[2] + c1.b[i] * n[3];
          const w2 = c2.a[i] * n[4] + c2.b[i] * n[5];
          const w3 = c3.a[i] * n[6] + c3.b[i] * n[7];
          const slope = .54 * w0 + .42 * w1 + .28 * w2 + .18 * w3;
          const height = .46 * w0 - .38 * w1 + .30 * w2 - .18 * w3;
          const u = round(size * (4.6 * slope + 1.2 * w3));
          const dv = round(size * (2.6 * height + .6 * w2));
          const offset = u + dv * W;
          const valid = i + u >= 0 && i + u + 1 < W && j + dv >= 0 && j + dv < H;

          const face = .14 * round(4 * (slope + .22 * w2));
          const crest = max(0, 1.18 * height + .28 * w3 - .84);
          const glint = min(.72, size * (crest * crest * 1.05 + max(0, face - .52) * .18));
          const val = 1 + size * (.11 * face - .05 * height);
          const warm = sunGold[i] * (.35 + .65 * wMix);
          const R = glint * (158 + 94 * warm) + face * 5 * size;
          const G = glint * (222 + 12 * warm) + face * 8 * size;
          const B = glint * (212 - 58 * warm) + face * 7 * size;
          const keep = (1 - glint * .68) * val;
          const wf = wMix * keep, cf = cMix * keep;

          for (let l = i; l < min(i + 2, last); l++) {
            const pos = row + l, jj = pos * 4;
            const src = valid && warmPx[jj + 4 * offset + 3] ? jj + 4 * offset : jj;
            out[jj]     = clamp(round(wf * warmPx[src]     + cf * coolPx[src]     + R), 0, 255);
            out[jj + 1] = clamp(round(wf * warmPx[src + 1] + cf * coolPx[src + 1] + G), 0, 255);
            out[jj + 2] = clamp(round(wf * warmPx[src + 2] + cf * coolPx[src + 2] + B), 0, 255);
            out[jj + 3] = warmPx[jj + 3];
          }
        }
      }
    }
    f.c.putImageData(image, 0, 0);
  }

  // 顺流而下的细腻像素水丝与日光碎金（右上瀑布潭 → 过桥 → 左下青潭）
  const rng = createRng(31415);
  const glints = Array.from({ length: 135 }, () => {
    const v = rng.rand();
    const sz = .55 + .85 * v;
    return {
      u: rng.rand(),
      yNorm: .08 + .88 * v,
      phase: rng.R(0, tau),
      rate: rng.R(1.3, 2.8),
      len: rng.R(4, 14) * sz,
      speed: rng.R(.018, .042) * (.8 + .4 * v),
      sz
    };
  });

  function sparkles(f, t, dawn, amp) {
    if (amp < .05) return;
    const { c, W, H, sunGold } = f;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (const g of glints) {
      const z = g.phase + t * g.rate;
      const a = clamp(.38 + .52 * sin(z) + .18 * cos(z * 2.1 + g.phase));
      const wt = a * amp;
      if (wt < .14) continue;
      const x = round(((1.0 - ((g.u + t * g.speed) % 1)) * (W - 24)) + 12);
      const y = round(g.yNorm * (H - 8) + 4 + sin(z * .7) * 1.2);
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const len = round(g.len * (.7 + .45 * a));
      const warm = sunGold[x] * (.35 + .65 * dawn);
      const col = warm > .55 ? '#ffebb0' : warm > .26 ? '#dcf7dc' : '#b8eee0';
      c.globalAlpha = clamp(wt * .42);
      rect(c, x, y + 1, len, 1, '#0e3c42');
      c.globalAlpha = clamp(wt * .62);
      rect(c, x, y, len, 1, col);
      if (wt > .52) {
        c.globalAlpha = clamp((wt - .44) * .85);
        rect(c, x + 2, y - 1, max(2, round(len * .45)), 1, warm > .35 ? '#fff8d4' : '#e8fff6');
      }
    }
    c.restore();
  }

  function draw(c, t, dawn, opening, quiet) {
    if (!pieces.water) return;
    const f = surface ??= makeSurface();
    const amp = smooth((opening - .22) / .45) * (quiet ? 0 : 1);
    const step = quiet ? 0 : floor(t * 20);
    const dQuant = round(dawn * 40);
    const aQuant = round(amp * 20);
    if (f.step !== step || f.dawn !== dQuant || f.amp !== aQuant) {
      f.step = step; f.dawn = dQuant; f.amp = aQuant;
      shade(f, quiet ? 0 : t, dawn, amp);
      sparkles(f, quiet ? 0 : t, dawn, amp);
    }
    c.drawImage(f.c.canvas, ...f.box);
  }

  return { draw };
}
