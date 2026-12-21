'use strict';
// Foreground and midground sprites authored in local pixel coordinates with isolated PRNGs.
function brush(c) {
  return {
    p: (col, ...a) => poly(c, a, col),
    l: (col, w, ...a) => path(c, a, col, w),
    o: (col, x, y, w, h) => oval(c, x, y, w, h, col),
    r: (col, x, y, w, h) => rect(c, x, y, w, h, col)
  };
}

// Variant 0 = gnarled lone hero poplar; variant 1 = leaner asymmetric companion poplar (prevents mirrored clone look).
function euphrates(seed, flip = false, variant = 0) {
  const { rand, R, I, pick, gaussian } = createRng(seed);
  const c = sheet(284, 256);
  const { l, o, r } = brush(c);
  if (flip) {
    c.translate(284, 0);
    c.scale(-1, 1);
  }
  const bark = ['#54364f', '#723e50', '#964e44', '#b86842', '#df904b', '#f5c470'];
  function limb(pts, w, tip = 1) {
    for (let j = 2; j < pts.length; j += 2) {
      const a = pts[j - 2], b = pts[j - 1], x = pts[j], y = pts[j + 1];
      const dx = x - a, dy = y - b, len = max(0.01, hypot(dx, dy));
      const start = w + ((tip - w) * (j - 2)) / (pts.length - 2);
      const end = w + ((tip - w) * j) / (pts.length - 2);
      for (let s = 0; s <= len + 0.1; s += 0.68) {
        const f = s / len, rad = start * (1 - f) + end * f, px = a + dx * f, py = b + dy * f;
        for (let u = -rad; u < rad; u += 0.68) {
          const k = (u / max(0.2, rad)) * (-dy / len > 0.25 ? 1 : dx / len > 0 ? -1 : 1);
          const light = k * 1.56 + 0.38 * sin(u * 1.9 + s * 0.07) + 0.24 * sin(u * 0.84 + s * 0.12) + R(-0.23, 0.23);
          dot(c, px - (dy / len) * u, py + (dx / len) * u, bark[clamp(floor(2.2 + light + (k > 0.78 ? 0.9 : 0)), 0, 5)]);
        }
      }
      if (j + 2 < pts.length) o(bark[1], x, y, max(0.5, end * 0.72), max(0.5, end * 0.65));
    }
  }

  // Slightly richer autumn amber palette with less blinding neon white-yellow so stars & lantern command the eye.
  const foliage = [
    ['#8d3f32', '#a64d2b', '#c46423', '#df8321', '#f3a627', '#f9c748', '#ffe98a'],
    ['#a34a24', '#c96223', '#de841a', '#f2a21b', '#f8be29', '#fbd550', '#ffeb94'],
    ['#7f433d', '#934430', '#ad522c', '#c96c23', '#e2891b', '#f0b338', '#f5ce66']
  ];

  function leaves(x, y, sz, set) {
    const colors = foliage[set];
    for (let i = 0; i < 18; i++) {
      const dx = gaussian() * 0.78, dy = gaussian() * 0.49;
      const xx = x + dx * sz, yy = y + dy * sz, rad = sz * R(0.16, 0.44);
      const shade = clamp(round(1.1 - dy * 1.9 + dx * 0.78 + R(-1, 1)), 0, 4);
      for (let h = 0; h < rad * 2; h++) {
        r(colors[shade], xx + gaussian() * rad * 0.63, yy + gaussian() * rad * 0.55, I(2, 5), I(1, 4));
      }
      for (let q = 0; q < rad * 2.6; q++) {
        const fx = xx + gaussian() * rad, fy = yy + gaussian() * rad * 0.72, turn = rand() < 0.5 ? 1 : -1;
        const k = clamp(round(shade + 1.5 + (yy - fy) * 0.3 + R(-1.6, 1.6)), 0, 6);
        r(colors[k], fx, fy, I(1, 3), 2);
        if (rand() < 0.68) r(colors[min(6, k + 1)], fx + turn, fy - 1, 2, 1);
        if (k < 4 && rand() < 0.3) r(colors[k], fx, fy + 2, 1, I(2, 5));
      }
    }
  }

  const baseClusters = variant === 1
    ? [[52, 128, 15], [76, 98, 18], [108, 72, 19], [146, 54, 21], [184, 62, 19], [218, 86, 17], [238, 114, 14], [154, 102, 15], [192, 116, 15], [106, 122, 14], [62, 152, 12], [174, 38, 15], [124, 42, 14], [212, 138, 13]]
    : [[42, 111, 17], [57, 83, 20], [91, 80, 18], [116, 60, 15], [142, 37, 22], [175, 35, 20], [201, 49, 15], [144, 87, 13], [174, 80, 13], [207, 89, 20], [235, 83, 17], [247, 107, 12], [197, 127, 16], [225, 135, 15], [74, 140, 13], [36, 149, 10], [120, 107, 11], [83, 47, 11]];
  const clusters = baseClusters.map(a => [...a]);
  const drift = seed % 2;
  for (let j = 0; j < clusters.length; j++) {
    const a = clusters[j];
    a[0] += I(-8, 7);
    a[1] += I(-7, 7) + (drift ? 5 : 0);
    a[2] *= R(0.82, 1.08);
    leaves(a[0] - 4, a[1] + 10, a[2], 2);
  }

  const limbs = variant === 1
    ? [
        [[148, 246, 140, 218, 148, 186, 134, 152, 142, 118, 156, 84, 172, 48], 13, 2.5],
        [[144, 212, 122, 186, 102, 162, 82, 136, 64, 112], 8, 1.8],
        [[139, 166, 164, 144, 188, 130, 218, 114, 236, 98], 7, 1.6],
        [[140, 132, 116, 104, 106, 74, 120, 48], 5.5, 1.2],
        [[150, 112, 178, 92, 202, 74], 4.5, 1],
        [[104, 162, 76, 156, 54, 146], 3.8, 1],
        [[184, 132, 206, 140, 222, 134], 3.4, 0.9],
        [[144, 236, 168, 246, 192, 250], 7, 1],
        [[146, 238, 124, 248, 98, 252], 8, 1]
      ]
    : [
        [[112, 245, 123, 220, 113, 197, 119, 183, 137, 165, 142, 148, 133, 123, 142, 88, 137, 68, 154, 43], 16, 3],
        [[121, 221, 105, 192, 97, 161, 75, 130, 75, 111, 56, 89], 9, 2],
        [[118, 202, 141, 189, 148, 165, 178, 144, 203, 145, 222, 132], 7, 1.7],
        [[138, 162, 155, 131, 183, 117, 192, 103, 221, 96, 232, 78], 8, 2],
        [[135, 126, 113, 102, 111, 76, 96, 62, 84, 44], 6, 1],
        [[96, 164, 71, 154, 50, 160, 31, 148], 4, 1],
        [[152, 141, 147, 106, 165, 91, 184, 86], 4, 1],
        [[73, 128, 43, 122, 31, 102], 3, 1],
        [[133, 121, 148, 97, 160, 73, 153, 58, 178, 37], 4, 2],
        [[177, 145, 201, 127, 209, 104], 3, 1],
        [[142, 157, 165, 167, 187, 158, 194, 161], 3, 0.6],
        [[111, 179, 104, 137, 91, 119, 91, 99], 4, 0.8],
        [[117, 214, 144, 202, 155, 205], 4, 1],
        [[117, 236, 137, 244, 171, 249], 8, 1],
        [[113, 237, 101, 249, 71, 251], 9, 1],
        [[121, 240, 111, 250, 99, 253], 6, 1]
      ];
  for (const [arr, w, e] of limbs) limb(arr, w, e);

  if (variant === 0) {
    for (let i = 0; i < 9; i++) {
      const x = I(-12, 11);
      l(pick(bark.slice(1, 5)), 1, 112 + x, 245, 123 + x * 0.89, 222, 114 + x * 0.8, 199, 120 + x * 0.78, 184, 137 + x * 0.57, 165);
    }
    l('#e7a04f', 2, 122, 246, 135, 221, 124, 198, 137, 180, 149, 169);
    o('#6a3648', 115, 210, 4, 9);
    o('#b36f42', 116, 210, 2, 6);
    o('#7a3f4a', 115, 210, 1, 4);
  }

  const starts = variant === 1
    ? [[82, 136], [96, 124], [114, 94], [142, 86], [166, 86], [198, 106], [218, 114], [144, 118], [180, 128], [112, 142], [78, 154], [162, 64], [128, 70], [196, 138]]
    : [[59, 122], [76, 112], [111, 99], [116, 93], [138, 76], [151, 63], [157, 70], [136, 108], [146, 110], [179, 122], [214, 99], [213, 99], [177, 146], [198, 144], [71, 154], [52, 160], [130, 127], [110, 92]];

  for (let i = 0; i < clusters.length; i++) {
    const [x, y, s] = clusters[i], [ax, ay] = starts[i];
    limb([ax, ay, x + I(-10, 10), y + 15, x, y], 2.4, 0.7);
    for (let j = 0; j < 8; j++) {
      const end = x + gaussian() * s * 1.15, f = y + I(-14, 6);
      l(pick(bark.slice(0, 3)), 1, x, y + 12, end, y + 3, end + I(-9, 9), f);
      if (rand() < 0.26) l(bark[1], 1, end, y + 3, end + I(-9, 9), y - 6, end + I(-9, 9), f - 5);
    }
    leaves(x + 3, y - 3, s * 0.88, i % 3 === 1 ? 1 : 0);
    for (let j = 0; j < 4; j++) leaves(x + I(-s, s), y + I(-s * 0.65, 5), I(4, 8), pick([0, 1, 1]));
    for (let j = 0; j < 52; j++) r(pick(foliage[1]), x + gaussian() * s * 1.4, y + gaussian() * s, 2, 1);
  }
  return c;
}

function bluff(w, h, seed, dark = false) {
  const { R, I } = createRng(seed);
  const c = sheet(w, h);
  const { p, l } = brush(c);
  const c0 = dark ? '#37233f' : '#4a2b46';
  const c1 = dark ? '#4d2a42' : '#653247';
  const c2 = dark ? '#793e3a' : '#9b4f3d';
  const rim = dark ? '#ab603d' : '#cf7942';
  for (let i = 0; i < w / 9; i++) {
    const x = I(4, max(5, w - 6)), y = h - I(0, 3), s = R(2, h * 0.76);
    const a = x - s, b = x + s, y0 = y - s * 0.83;
    p(c0, a, y, a + 2, y0, x + 1, y - s, b - 1, y0, b, y - 1, x, y);
    p(c1, a, y, a + 2, y0, x, y - s, x + 1, y - 2);
    p(c2, a + 1, y0 + 1, x, y - s, b, y0, x + 2, y0 + 3);
    l(rim, 1, a + 2, y0, x, y - s, b, y0);
  }
  return c;
}

function tussock(seed, w, h, cool = false) {
  const { R, I } = createRng(seed);
  const c = sheet(w, h);
  // Restrained dusk foreground foliage so foreground acts as a dark frame instead of glittering noise.
  const colors = cool
    ? ['#312543', '#3f304d', '#583f55', '#824d3f', '#b46b42']
    : ['#3c2341', '#562b43', '#753b3c', '#9e5338', '#cf8243'];
  for (let j = 0; j < 5; j++) {
    const x = I(3, max(4, w - 4)), y = h - 1, s = R(3, h * 0.84);
    for (let i = 0; i < s; i++) {
      const dx = I(-s, s), v = I(1, s), a = I(0, 2);
      path(c, [x + dx * 0.25, y, x + dx * 0.5, y - v * 0.6, x + dx, y - v], colors[a]);
      rect(c, x + dx, y - v, 1, I(1, 3), colors[a + 2]);
    }
  }
  return c;
}

// Compact firewood stack seated INSIDE the watchtower roof deck behind the front battlements (18x12 native pixels).
function beaconHearth(lit = false) {
  const c = sheet(18, 12);
  const { r, l, o } = brush(c);
  // Ash & incandescent ember bed resting directly on the tower's interior roof floor
  o(lit ? '#a82818' : '#3a293e', 9, 10, 7, 2);
  if (lit) {
    o('#ff6c1e', 9, 9.5, 5.5, 1.6);
    o('#ffdf66', 9, 9, 3, 1);
  }
  const dark = lit ? '#4f2028' : '#3d283e';
  const mid = lit ? '#8e3d2b' : '#6b4042';
  const hi = lit ? '#ffa044' : '#9c6348';
  // Stacked dry poplar firewood pyramid (积薪)
  l(dark, 2, 2, 10, 11, 5);
  l(mid, 1, 3, 9, 11, 5);
  l(dark, 2, 15, 10, 6, 5);
  l(hi, 1, 14, 9, 6, 5);
  l(dark, 2, 4, 11, 14, 7);
  l(hi, 1, 5, 10, 13, 7);
  r(dark, 5, 7, 8, 2);
  r(lit ? '#ff7f28' : mid, 6, 7, 6, 1);
  if (lit) {
    dot(c, 8, 7, '#fff29e', 2);
    dot(c, 5, 8, '#ff5e1f', 1);
    dot(c, 12, 8, '#ff8028', 1);
  } else {
    dot(c, 7, 8, '#9e8e96', 1);
    dot(c, 11, 8, '#847482', 1);
  }
  return c;
}

function pennant(j) {
  const c = sheet(47, 47);
  const { p, l, r } = brush(c);
  r('#774a57', 39, 3, 2, 44);
  r('#e5a358', 40, 3, 1, 44);
  diamond(c, 40, 3, 3, '#ffc86e');
  p('#a63241', 39, 6, 25, 8, 10, 5 + j, 1, 6 + j, 12, 12 + j, 7, 18 + j, 27, 20, 39, 17);
  p('#dd4d32', 39, 6, 25, 8, 12, 5 + j, 22, 13, 32, 12, 39, 10);
  l('#f5a948', 1, 39, 17, 26, 19, 10, 16 + j);
  diamond(c, 28, 13, 3, '#ffd26a');
  return c;
}

// Secondary focal hero: traveler gazing toward the eastern stars & lake with crisp cool-indigo robe vs warm lantern rim.
function pilgrim(k) {
  const c = sheet(43, 50);
  const { p, l, o, r } = brush(c);
  const hair = '#2e2646', edge = '#482d4a', gold = '#ffd073', red = '#c94c36';
  const indigo = '#2c426b', blue = '#48688a', teal = '#5da0ad', moonRim = '#8bd1dc';
  // Boots, flowing Han-style travel robe, broad sleeves and trailing hem
  r(edge, 17, 41, 4, 7);
  r('#8e5d5d', 18, 45, 3, 2);
  r(edge, 24, 42, 3, 7);
  p(indigo, 16, 12, 22, 10, 27, 12, 30, 16, 33, 29, 29, 32, 28, 28, 29, 37, 31, 43, 21, 46, 10, 43, 14, 36, 15, 30, 10, 31, 12, 20);
  p(blue, 18, 14, 25, 14, 26, 26, 25, 35, 28, 42, 22, 44, 20, 29);
  p('#5a909f', 27, 13, 30, 18, 32, 28, 29, 30, 26, 22);
  p('#263459', 17, 24, 20, 29, 18, 43, 10, 43, 3 + k, 39, 11, 36);
  p(teal, 16, 27, 13, 38, 6 + k, 41, 12, 41);
  // Cool starlit rim on left silhouette + warm golden lantern bounce on right side
  l(moonRim, 1, 15, 13, 12, 21, 11, 30);
  l('#7ec2ce', 1, 11, 36, 5 + k, 39);
  l('#987071', 1, 13, 42, 21, 44, 29, 42);
  l('#ffbe66', 1, 26, 13, 30, 17, 32, 27);
  l('#ffcb75', 1, 27, 32, 30, 42);
  // Topknot, crimson ribbon, collar
  o(hair, 22, 7, 4, 5);
  o(hair, 22, 2, 2, 2);
  r(red, 20, 3, 5, 1);
  r(gold, 23, 3, 2, 1);
  r('#f2a56c', 26, 7, 1, 3);
  r('#875465', 19, 8, 1, 2);
  l('#f7ba72', 1, 22, 1, 24, 2, 24, 4, 26, 6);
  l('#b39176', 1, 18, 11, 22, 13, 26, 11);
  l('#e0693a', 2, 17, 12, 22, 14, 27, 12);
  p('#b53a44', 19, 13, 13, 17 + k, 6, 16 + k, 2, 19 + k, 7, 18 + k, 14, 19 + k, 20, 15);
  l('#ff8c47', 1, 7, 16 + k, 13, 17 + k, 18, 14);
  r('#813850', 15, 25, 13, 2);
  r('#e8994f', 23, 25, 4, 1);
  // Cloth pack & leather strap
  l('#df9b5d', 1, 26, 14, 16, 24);
  p('#623846', 12, 23, 18, 21, 21, 24, 20, 30, 13, 31, 10, 29);
  p('#bc7240', 13, 23, 17, 22, 19, 24, 18, 29, 12, 29);
  l('#ffb259', 1, 13, 24, 16, 25, 19, 24);
  // Luminous traveling lantern (crisp golden-white core)
  r('#eb985c', 30, 29, 2, 2);
  l(edge, 1, 29, 34, 31, 30, 33, 34);
  r('#8d3e38', 28, 33, 7, 7);
  r('#ffa036', 29, 34, 5, 5);
  r('#ffe67e', 30, 34, 3, 5);
  r('#fffbe0', 31, 35, 1, 3);
  r('#b3613c', 30, 40, 3, 1);
  return c;
}

function packHorse(frame, sway) {
  const c = sheet(51, 56);
  const { p, l, o, r } = brush(c);
  const d = '#3c2946', s = '#5a3448', m = '#854942', warm = '#c9784a', rim = '#ffd27a', mane = '#322642', copper = '#e69159';
  c.save();
  c.translate(0, 4);
  l('#733d48', 3, 22, 27, 22, 35, 21, 38, 22, 42);
  r('#cc8064', 21, 40, 2, 3);
  r(d, 20, 43, 4, 2);
  l('#5d384b', 2, 28, 28, 25, 37, 25, 41, 26, 44);
  r('#ad6660', 25, 41, 2, 3);
  r(d, 24, 44, 4, 2);
  c.restore();

  // Neck turning toward the traveler & catching warm lantern rim light
  const n = frame;
  c.save();
  c.translate(-1 - round(n * 0.4), n);
  p(s, 10, 25, 12, 15, 7, 18, 3, 15, 7, 8, 7, 2, 11, 6, 15, 5, 18, 0, 18, 7, 21, 9, 25, 17, 28, 26);
  p(m, 4, 15, 9, 7, 10, 6, 15, 6, 15, 10, 10, 13, 9, 17, 7, 18);
  p(warm, 11, 10, 14, 6, 18, 9, 20, 16, 16, 22, 12, 18, 13, 13);
  l(rim, 1, 7, 2, 10, 6, 15, 5, 18, 1);
  l('#ffb661', 1, 18, 1, 18, 7, 22, 9);
  l('#ffdd8c', 1, 9, 6, 4, 14);
  r(d, 4, 14, 5, 4);
  r('#f5a668', 5, 15, 1, 1);
  r(mane, 9, 9, 2, 2);
  r('#ffda96', 9, 9, 1, 1);
  p(mane, 15, 5, 21, 7, 19, 8, 25, 10, 22, 11, 27, 15, 23, 14, 26, 19, 20, 18, 17, 12, 14, 9);
  l('#f2a25e', 1, 16, 5, 20, 7, 20, 8, 24, 10);
  l('#ac6149', 1, 17, 7, 20, 12, 22, 16);
  l('#b2493d', 1, 5, 12, 10, 14, 15, 7);
  r('#ffc963', 10, 12, 1, 1);
  c.restore();

  c.translate(0, 4);
  p(d, 14, 25, 21, 27, 19, 34, 16, 40, 15, 46, 17, 49, 11, 49, 13, 39, 13, 36, 12, 32);
  p(m, 14, 27, 19, 30, 14, 41, 13, 37);
  l('#e0a67e', 1, 14, 41, 13, 46);
  p(d, 25, 28, 35, 24, 36, 33, 33, 40, 34, 48, 31, 50, 29, 48, 30, 38, 26, 34);
  p(m, 30, 31, 35, 29, 32, 41, 31, 47, 30, 46, 30, 38);
  r('#bb8a7c', 31, 43, 2, 4);
  r(mane, 29, 48, 5, 2);
  o(s, 24, 25, 12, 11);
  o(m, 24, 23, 11, 8);
  o(s, 23, 26, 10, 6);
  p('#884649', 15, 23, 25, 19, 30, 21, 24, 29, 21, 33, 17, 30);
  l(copper, 1, 14, 25, 18, 21, 25, 20, 32, 22, 35, 25);
  l('#ffc875', 1, 32, 21, 35, 23, 36, 28);
  // Saddle blanket, rolled bedding and panniers
  p('#763c49', 9, 14, 20, 13, 34, 15, 39, 25, 32, 28, 28, 21, 14, 22, 10, 26);
  r('#994142', 10, 15, 24, 6);
  r('#f0ab51', 11, 19, 22, 1);
  r('#955a3d', 12, 12, 20, 6);
  r('#d48a49', 12, 12, 20, 3);
  r('#fdd07e', 13, 12, 18, 1);
  o('#95513f', 32, 15, 3, 3);
  o('#e7a04d', 32, 15, 2, 2);
  r('#914935', 31, 14, 2, 2);
  for (const x of [16, 27]) {
    r('#633247', x, 12, 2, 7);
    r('#d79553', x, 16, 2, 1);
  }
  l('#6a3f47', 1, 10, 21, 15, 23, 23, 22, 30, 23, 32, 22);
  for (const x of [14, 21, 28]) diamond(c, x, 20, 1, '#ffd97d');
  p('#794348', 33, 16, 38, 18, 41, 25, 39, 28, 34, 28, 31, 20);
  l(copper, 1, 33, 16, 38, 18, 40, 23);
  l('#f0a860', 1, 36, 17, 39, 20, 41, 24);
  r('#b77849', 34, 19, 4, 5);
  r('#f1aa50', 34, 20, 4, 1);
  // Tail
  p(mane, 24, 23, 28, 24, 30, 29, 32, 35, 39 + sway, 40, 45 + sway, 40, 40 + sway, 43, 33, 41, 36, 44, 29, 40, 26, 33);
  l('#7f4852', 1, 26, 26, 30, 37, 36 + sway, 41, 42 + sway, 42);
  l('#d57549', 1, 28, 25, 32, 34, 37 + sway, 38, 43 + sway, 39);
  return c;
}

function watch() {
  const { I, pick } = createRng(583);
  const c = sheet(71, 80);
  const { p, l, r } = brush(c);
  // Main earthen watchtower masonry body & recessed interior roof platform
  p('#5c3852', 4, 76, 12, 12, 46, 7, 59, 12, 68, 76);
  p('#9e5142', 5, 75, 13, 14, 46, 9, 50, 74);
  for (let y = 17; y < 75; y += 3) {
    const a = round(13 - (y - 14) * 0.13), b = 46 + round(y * 0.06);
    r('#763c4f', a, y, b - a, 1);
    for (let j = 0; j < 7; j++) r(pick(['#924943', '#b86140', '#c06d46', '#c8804e']), I(a, b - 5), y + 1, I(2, 5), 1);
    r('#774660', b + 1, y, I(7, 12), 1);
  }
  p('#723e4a', 3, 77, 4, 69, 26, 67, 41, 64, 48, 58, 51, 76);
  l('#ea884c', 2, 4, 74, 12, 13, 45, 9);
  for (const x of [19, 36, 52]) {
    r('#41314b', x, 26, 4, 9);
    r('#e28f4e', x - 1, 35, 6, 1);
  }
  r('#4c2e45', 22, 57, 11, 19);
  r('#dc8245', 26, 63, 2, 12);
  r('#753a43', 20, 55, 15, 3);
  // Dark interior parapet floor & low rear parapet rim behind the bonfire
  p('#3b243d', 9, 11, 45, 7, 61, 11, 61, 16, 46, 13, 9, 17);
  return c;
}

// Foreground watchtower battlements & cornice rendered IN FRONT OF the rooftop bonfire base,
// physically grounding the fire inside the tower crown and letting flames shine through the merlon gaps!
function watchParapet(lit = false) {
  const c = sheet(71, 80);
  const { p, l, r } = brush(c);
  // Lower cornice band directly under the battlements
  p(lit ? '#7d3f4a' : '#69384e', 8, 10, 45, 6, 62, 10, 62, 15, 46, 13, 9, 18);
  // Five solid crenellation merlons occluding the base of the interior bonfire
  const merlons = [9, 19, 29, 39, 51];
  for (let i = 0; i < merlons.length; i++) {
    const x = merlons[i], y = round(5 - x * 0.09);
    // Center merlons catch strong glowing firelight along their top & inner embrasure edges when lit
    const isNearFire = lit && i >= 1 && i <= 4;
    r(isNearFire ? '#a84c36' : '#9b4c3d', x, y, 7, 10);
    // Shaded front face vs warm rim
    r(lit ? '#7d3a42' : '#733b4a', x, y + 3, 7, 7);
    r(isNearFire ? '#ffc466' : '#f2a34e', x, y, 7, 2);
    if (isNearFire) {
      // Glowing firelight spilling along vertical embrasure edges between merlons!
      r('#ff9a3e', x, y + 1, 1, 8);
      r('#ffb854', x + 6, y + 1, 1, 8);
    }
  }
  l(lit ? '#ffbd5e' : '#f4a652', 2, 7, 11, 45, 7, 62, 10);
  l(lit ? '#e0894f' : '#c8794f', 1, 9, 16, 45, 12, 62, 15);
  return c;
}
