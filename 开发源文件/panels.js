'use strict';
// Layered cut-paper scenery crafted for clear focal hierarchy:
// Asymmetric Kunlun hero peak -> glowing eastern pass -> sapphire-framed starry lake -> shadowed foreground banks.
const smooth = u => clamp(u) ** 2 * (3 - 2 * clamp(u));
const card = () => sheet(960, 540);
function paste(c, src, x, y, w, h) {
  c.drawImage(src.canvas, round(x - w / 2), round(y - h), round(w), round(h));
}

function palette(c, colors, opacity) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = opacity;
  rect(c, 0, 0, c.canvas.width, c.canvas.height, ramp(c, 0, c.canvas.height, colors));
  c.restore();
  return c;
}

// Left-to-right directional shading so the left grand poplar frames the edge gently while glowing along its right/lake-facing boughs.
function autumn(seed, flip, variant = 0, shadeBias = 0) {
  const a = euphrates(seed, flip, variant);
  const im = a.getImageData(0, 0, 284, 256), p = im.data;
  for (let j = 0; j < p.length; j += 4) {
    if (p[j + 3] === 0) continue;
    const u = (j / 4) % 284, y = floor(j / 1136), x = flip ? 284 - u : u;
    const k = clamp((p[j + 1] - 58) / 225 + 0.13 * sin(y * 0.128 + x * 0.05) + 0.72 * (x / 284 - 0.62) + shadeBias);
    p[j] = min(255, p[j] * (0.68 + 0.36 * k));
    p[j + 1] = p[j + 1] * (0.52 + 0.40 * k);
    p[j + 2] = min(255, p[j + 2] * 0.74 + 22);
  }
  a.putImageData(im, 0, 0);
  return a;
}

const oldTree = autumn(164, false, 0, -0.08);
const sister = palette(autumn(249, true, 1, -0.14), ['#84526d', '#3e2d52'], 0.24);
const grove = palette(autumn(704, true, 1, -0.16), ['#8e5a70', '#402f54'], 0.45);

// Soft rays radiate upward from just beyond the saddle. Compositing this
// plate first gives both renderers the exact same mountain silhouette.
function dawnArt() {
  const sky = sheet(279, 118);
  const im = sky.createImageData(279, 118);
  for (let y = 0; y < 118; y++) for (let x = 0; x < 279; x++) {
    const dx = x - 139, dy = 116 - y;
    const d = Math.hypot(dx / 139, dy / 114);
    if (d >= 1) continue;
    const angle = Math.atan2(dx, dy);
    const rays = .78 + .067 * cos(angle * 12 + .9) + .044 * sin(angle * 19);
    const haze = (1 - d) ** 2 * rays;
    const warm = clamp(1 - Math.hypot(dx / 57, dy / 36));
    const threshold = BAYER4[(y & 3) * 4 + (x & 3)] / 16;
    const a = clamp(.85 * haze + .49 * warm);
    const i = 4 * (y * 279 + x);
    im.data[i] = 255;
    im.data[i + 1] = 167 + 66 * warm;
    im.data[i + 2] = 102 + 68 * warm;
    im.data[i + 3] = round(255 * floor(22 * a + threshold) / 22);
  }
  sky.putImageData(im, 0, 0);
  return sky;
}

// Asymmetric Kunlun mountain ranges: commanding eastern hero peak (x≈585), lower western ridge, luminous central pass (x≈466).
// Outer ends tuck cleanly inside the scroll brocade (x ∈ [166..776]) so silhouettes never slice abruptly off the right rod.
function range(n) {
  const { R, I } = createRng(90 + n);
  const lines = [
    [168, 267, 212, 232, 256, 206, 294, 186, 326, 166, 352, 154, 376, 174, 398, 169, 422, 192, 446, 206, 466, 212, 488, 201, 514, 176, 540, 146, 566, 122, 586, 104, 608, 126, 624, 134, 650, 166, 676, 174, 706, 194, 738, 224, 774, 266],
    [164, 268, 214, 229, 260, 216, 298, 192, 336, 205, 366, 194, 396, 208, 434, 224, 464, 232, 494, 220, 524, 195, 558, 174, 588, 184, 616, 166, 648, 182, 682, 202, 720, 214, 756, 240, 778, 268],
    [156, 274, 224, 236, 268, 224, 310, 206, 344, 212, 376, 224, 414, 232, 456, 250, 488, 242, 528, 224, 564, 216, 604, 208, 646, 214, 686, 206, 734, 234, 784, 274],
    [146, 278, 212, 244, 262, 242, 314, 230, 358, 236, 404, 246, 456, 264, 492, 262, 542, 248, 590, 234, 636, 232, 686, 240, 736, 238, 792, 276]
  ];
  const cols = [
    ['#4f4972', '#6a5a7f', '#92627b', '#cb7872', '#f7aa79', '#ffe1a6'],
    ['#3f3c66', '#54466d', '#745373', '#9a5b6e', '#d67867', '#f7a577'],
    ['#36325c', '#423962', '#573e61', '#754867', '#9e5964', '#d4836b'],
    ['#29254a', '#342c50', '#443558', '#563856', '#7e465d', '#aa655b']
  ][n];

  const cc = card(), a = lines[n];
  for (let x = a[0]; x < a.at(-2); x++) {
    const wiggle = 2.9 * sin(x * 0.132 + n) + 1.3 * sin(x * 0.38) + 0.65 * sin(x * 0.56) + R(-1.4, 1.4);
    let y = round(curve(a, x) + wiggle * (1 - 0.15 * n));
    if (n > 1) y -= I(0, 3);
    // The saddle is backlit. Avoid a bright vertical seam where the slope
    // changes sign, especially when two layers overlap in the valley.
    const saddle = clamp(1 - abs(x - 466) / 67);
    const side = x < 466 ? -1 : 1;
    const flankDim = clamp((abs(x - 495) - 180) / 170, 0, 1);
    for (let j = 0; j < 306 - y; j++) {
      const u = x + side * (j * 0.52 + 1.2 * sin(j * 0.18) + sin(j * 0.46) + 0.38 * sin(x * 0.7));
      const slopeVal = side * (curve(a, u - 7) - curve(a, u + 7)) / 14;
      const groove = sin(u * 0.15 + n) * 0.34 + sin(u * 0.52) * 0.2 + sin(u * 1.1) * 0.16 + R(-0.12, 0.12);
      const light = slopeVal * (1 - saddle) + groove + 0.12 * sin(x * 0.22) - flankDim * 0.48 - saddle * .44;
      let v = light < -0.52 ? 0 : light < 0.16 ? 1 : light < 0.78 ? 2 : 3;
      if (n < 2) {
        const ice = (176 - curve(a, x) + n * 14) * 0.66 + sin(u * 0.3) * 3 + groove * 9 + light * 9;
        if (j < ice) v = light > 0.84 ? 5 : light > 0.14 ? 4 : light > -0.3 ? 2 : 1;
        if (j === 0 && (light > -0.18 || (!n && saddle > .55)) && flankDim < 0.75) v = 5;
        if (n === 1 && j > 9 && v > 2) v--;
      } else if (j > 6) {
        v = clamp(v - 1, 0, 3);
      }
      dot(cc, x, y + j, cols[v]);
    }
  }
  cc.globalCompositeOperation = 'source-atop';
  const tint = ['#f59e72', '#dc8372', '#c36d70', '#965a6b'][n];
  rect(cc, 0, 0, 960, 308, ramp(cc, 168 + 24 * n, 114 - 14 * n, [tint + '00', tint + '34', tint + '96', tint + 'd0']));
  // Soft dusk shadow vignette on outer mountain bases to channel focus into the pass
  for (const ex of [165, 780]) pixelGlow(cc, ex, 240, 120, 75, '#1b193888', 4, 1.5);
  for (let j = 0; j < 72; j++) rect(cc, R(220, 720), R(218 + n * 10, 271), I(9, 86), I(1, 2), '#ffc38a10');
  cc.globalCompositeOperation = 'source-over';
  return cc;
}

// Seamless far shoreline with soft organic water-edge feathering & generous overlap skirt (zero parallax gap!)
function farBank() {
  const { rand, R, I, pick } = createRng(317);
  const c = card();
  for (let x = 148; x < 812; x++) {
    const u = abs(x - 468) / 360;
    const y = round(274 - 24 * u ** 1.08 - 4.5 * sin(0.041 * x) - sin(x * 0.1) * 1.5 + R(-1, 1));
    const shoreBot = round(289 + sin(x * 0.032) * 2.2 + sin(x * 0.11) * 0.9);
    rect(c, x, y, 1, shoreBot - y, ramp(c, 248, 44, ['#3c3054', '#5c3c55', '#965459']));
    if (rand() < 0.72) rect(c, x, y - I(1, 4), 1, 5, '#3e3352');
    if (rand() < 0.36 && abs(x - 468) < 220) rect(c, x, y + I(4, 17), I(3, 10), 1, '#c46f5048');
    // Soft feathered waterline reflection skirt (prevents hard horizontal seam at extreme tilt)
    for (let dy = 0; dy < 7; dy++) {
      c.globalAlpha = (1 - dy / 7) * 0.55;
      dot(c, x, shoreBot + dy, dy < 2 ? '#8f5963' : '#b87664');
    }
    c.globalAlpha = 1;
  }
  for (let j = 0; j < 86; j++) {
    const x = R(172, 778), y = 276 + sin(x * 0.05) * 3 - abs(466 - x) * 0.025;
    rect(c, x, y, I(2, 12), 1, pick(['#6f4863', '#dc875e', '#f0b266', '#3d375b']));
  }
  for (let i = 0; i < 42; i++) {
    const x = I(200, 745), y = 280 - abs(x - 468) * 0.064 + I(-3, 3), h = R(5, 15);
    if (abs(x - 468) > 58) paste(c, grove, x, y, h, h);
  }
  pixelGlow(c, 466, 283, 128, 17, '#ffae632e', 4, 1.8);
  for (let i = 0; i < 150; i++) {
    const x = R(172, 770);
    const sy = 286 + sin(x * 0.032) * 2 + R(-5, 3);
    rect(c, x, sy, I(2, 11), 1, pick(['#7d4655', '#d98e5c', '#583856', '#ebb96b']));
  }
  return c;
}

// Deep sapphire-indigo lake with 11px upward horizon bleed (y=278..421): mathematically sealed behind farBank at all tilt angles!
function lakeArt(ridges) {
  const { R, I, pick, gaussian } = createRng(437);
  const c = card();
  rect(c, 0, 278, 960, 143, ramp(c, 278, 132, [
    '#d6886b', '#cc8066', '#9b5f69', '#5a4970', '#2a3d66', '#183258', '#142544'
  ]));
  // Reflected mountain silhouettes
  for (let j = 0; j < 103; j++) {
    const a = round(sin(j * 0.87) * 3.5 + R(-4, 5));
    c.globalAlpha = 0.28 * (1 - j / 106);
    for (const m of ridges) c.drawImage(m.canvas, 0, round(279 - j * 1.4), 960, 1, a, 287 + j, 960, 1);
  }
  c.globalAlpha = 1;

  // Deepen lake margins so the central golden corridor glows with dramatic contrast
  for (const sx of [210, 745]) pixelGlow(c, sx, 360, 220, 86, '#0d1b38b8', 5, 1.4);

  // Focused central golden pass & star-axis light corridor on the water
  pixelGlow(c, 468, 304, 96, 62, '#ffa45088', 5, 1.9);
  pixelGlow(c, 470, 326, 64, 54, '#ffca7558', 5, 2.0);

  for (let j = 0; j < 1950; j++) {
    const x = I(128, 832), y = I(287, 411);
    const inAxis = abs(x - 470) < 95;
    rect(
      c, x, y, I(1, 13), 1,
      inAxis
        ? pick(['#ffc58f38', '#466a9644', '#3928524a', '#7aa2c930', '#ea927d28'])
        : pick(['#27426e52', '#1728485c', '#3b295248', '#5c7ea624'])
    );
  }
  // Crisp pixel sun/dawn shimmer down the central water axis
  for (let i = 0; i < 210; i++) {
    const y = R(289, 376);
    const spread = 11 + (y - 289) * 0.48;
    rect(c, 468 + gaussian() * spread, y, I(2, 12), 1, pick(['#ffec9a6b', '#ffae7078', '#ffe18894']));
  }
  return c;
}

function slope(c, outline, bottom, sun, earth, shade, seed, rimAlpha = 0.72) {
  const { rand, R, I, pick } = createRng(seed);
  const x0 = outline[0], x1 = outline.at(-2);
  const top = x => curve(outline, x) + 1.7 * sin(x * 0.094 + seed) + 0.81 * sin(x * 0.27);
  for (let x = x1 - 1; x >= x0; x--) {
    const a = round(top(x) + R(-1, 1)), b = round(curve(bottom, x));
    if (a >= b) continue;
    const y = round(a + (b - a) * (0.19 + 0.08 * sin(x * 0.05)) + 0.8 * sin(0.32 * x));
    rect(c, x, a, 1, b - a, shade);
    rect(c, x, a, 1, min(y, b) - a, earth);
    rect(c, x, a, 1, 1, sun);
    for (let j = a; j < b; j++) {
      const q = (j - a) / (b - a), u = x + j * 0.55;
      const m = sin(u * 0.091) * 0.16 + sin(u * 0.23) * 0.12 + sin(u * 0.048) * 0.21 + sin(j * 0.45 + u * 0.08) * 0.13 + R(-0.115, 0.115);
      if (q < 0.35 + m) dot(c, x, j, earth);
      else if (m > 0.04) dot(c, x, j, earth + '66');
      const grains = sin(x * 0.054 + j * 0.29) + 0.58 * sin(0.63 * j - x * 0.074) + 0.4 * sin(0.35 * x + j * 0.39) + R(-0.47, 0.47);
      if (grains > 0.84) dot(c, x, j, sun + '44');
      if (grains < -0.5) dot(c, x, j, shade + '7a');
      if (q < 0.1 && m > 0.03) dot(c, x, j, sun + '76');
      if (rand() < 0.032) rect(c, x, j, I(2, 6), 1, pick([shade + '70', sun + '58']));
      if (rand() < 0.025) dot(c, x, j, sun + '48');
    }
    if (b < 405) {
      rect(c, x, b - 2, 1, 3, '#3c2d4a');
      if (rand() < rimAlpha) rect(c, x, b, 1, 1, sun);
    }
    if (x % 3 === 0) rect(c, x, a + I(0, 4), I(2, 6), 1, pick([earth, sun + '78', shade + '65']));
  }
}

function bankPlate() {
  const { R, I, pick } = createRng(439);
  const c = card();
  slope(c, [96, 287, 194, 258, 236, 249, 273, 244, 311, 261, 348, 270, 379, 286, 400, 297], [96, 329, 275, 311, 334, 301, 400, 296], '#b86f50', '#6d3b4b', '#412c49', 721, 0.62);
  slope(c, [544, 297, 586, 281, 616, 271, 654, 252, 680, 249, 715, 242, 755, 248, 822, 286], [544, 298, 600, 300, 678, 316, 822, 348], '#d48d52', '#7e4444', '#462b46', 437, 0.64);
  for (const [x, y, h] of [[233, 272, 32], [288, 268, 41], [312, 280, 27], [361, 287, 16], [332, 277, 21], [642, 274, 18], [612, 282, 18], [739, 264, 35], [758, 270, 46]]) {
    paste(c, grove, x, y, h, h);
  }
  for (let i = 0; i < 160; i++) {
    const x = pick([R(203, 357), R(635, 768)]), y = R(281, 304);
    rect(c, x, y, I(2, 9), 1, pick(['#b96743', '#4b2c42', '#cc844b', '#6d3741']));
  }
  // Beacon terrace & watchtower with iron beacon brazier mounted atop the battlements
  poly(c, [625, 270, 633, 259, 643, 257, 664, 256, 687, 250, 714, 251, 718, 262, 660, 263, 655, 270], '#583146');
  path(c, [627, 266, 635, 260, 656, 258, 659, 259, 668, 252, 700, 252], '#d48550');
  for (let i = 0; i < 36; i++) rect(c, R(637, 706), I(259, 264), I(1, 5), 1, pick(['#b35840', '#703d4d', '#ad6948']));
  oval(c, 694, 252, 29, 3, '#542c42');
  paste(c, watch(), 698, 253, 53, 62);
  // Dedicated rooftop hearth is painted dynamically (unlit/lit ember states) in signal() atop the left-center parapet
  for (let j = 0; j < 3; j++) {
    rect(c, 686 - j, 251 + j * 2, 10 + j * 2, 2, '#5a3046');
    rect(c, 686 - j, 251 + j * 2, 10 + j * 2, 1, '#a4684b');
  }
  return c;
}

// Midground shore plate: clean lake horizon (no floating dark sandbars), plus the upper distant section of the trail anchored to d=0.10.
function shorePlate() {
  const { R, I, pick, rand } = createRng(621);
  const c = card();
  slope(c, [78, 278, 184, 259, 237, 266, 271, 279, 295, 287, 321, 295, 382, 306, 417, 312], [78, 392, 282, 349, 348, 328, 390, 319, 417, 312], '#ba704c', '#774046', '#422c4a', 62, 0.56);
  slope(c, [608, 324, 645, 303, 701, 278, 755, 274, 825, 297], [608, 324, 664, 337, 728, 358, 825, 369], '#be744e', '#6f3b49', '#3b2949', 134, 0.56);
  for (const [x, y, h] of [[776, 323, 58], [730, 306, 42], [699, 308, 31], [675, 309, 23], [636, 321, 13], [380, 312, 12], [348, 309, 23], [259, 298, 45]]) {
    paste(c, grove, x, y, h, h);
  }
  // Soft water-edge glints along the left cove
  for (let i = 0; i < 120; i++) {
    const x = R(324, 414), y = 330 - (x - 320) * 0.17;
    rect(c, x, y + R(0, 4), I(2, 8), 1, pick(['#df945d44', '#4a325458']));
  }
  // Distant trail segment anchored cleanly to midground slope (no parallax detachment!)
  const farPts = [292, 330, 298, 316, 304, 304, 312, 314, 320, 304, 328, 282, 338, 294, 345, 322];
  for (let y = 292; y <= 344; y++) {
    const q = (y - 292) / 52, x = curve(farPts, y), w = 1.1 + 4.4 * q ** 1.5;
    c.globalAlpha = 0.62 * smooth(q * 2.8) * (1 - smooth((q - 0.72) / 0.28));
    rect(c, x - w, y, w * 2, 1, '#9d5945');
    rect(c, x - w * 0.55, y, w * 1.1, 1, '#c87e4c');
    if (rand() < 0.45) rect(c, x + R(-w, w), y, I(1, 3), 1, '#e8a86399');
  }
  c.globalAlpha = 1;
  return c;
}

// Foreground meandering trail anchored at d=0.46 right beneath the traveler & pack-horse, warmly catching lantern light.
function trail() {
  const { rand, R, I, pick } = createRng(781);
  const c = card();
  const pts = [334, 294, 341, 314, 348, 330, 354, 335, 360, 331, 368, 319, 379, 292, 386, 286, 392, 289, 399, 306, 408, 346, 424, 390];
  for (let y = 334; y <= 424; y++) {
    const q = (y - 334) / 90;
    const x = curve(pts, y);
    const w = 5.2 + 31 * q ** 1.75 + abs(curve(pts, y + 1) - x) * 0.45;
    // Highlight the stretch beneath the traveler's lantern (y ≈ 352..386) and soften the bottom scroll entry
    const lanternBoost = clamp(1 - abs(y - 370) / 34, 0, 1);
    const fadeIn = smooth(q * 4.5);
    c.globalAlpha = (0.72 + 0.18 * lanternBoost) * fadeIn;
    const u = x - w + R(-2, 2), v = x + w + R(-2, 2);
    rect(c, u - 2, y, v - u + 5, 1, '#85463e75');
    rect(c, u, y, v - u, 1, '#995442');
    rect(c, u + w * 0.22, y, w * 1.44, 1, lanternBoost > 0.35 ? '#d4874d' : '#b76d47');
    for (let j = 0; j < 2 + w / 3.4; j++) {
      rect(
        c,
        x + R(-w, w),
        y,
        R(1, w * 0.36 + 1),
        1,
        lanternBoost > 0.35
          ? pick(['#ffd379cc', '#e59050', '#964e48a0', '#f0aa60', '#ffe092b0'])
          : pick(['#c97b4c99', '#a65c47', '#7b3e46a0', '#d8905690'])
      );
    }
    if (rand() < 0.52) rect(c, R(u - 5, u + 1), y, I(1, 4), 1, '#d6895290');
    if (rand() < 0.48) rect(c, R(v - 3, v + 4), y, I(1, 5), 1, '#c4794a88');
  }
  c.globalAlpha = 1;
  return c;
}

// Near banks: cooler dusk plum-earth so the lantern-lit traveler and central lake pop forward.
function closeBank() {
  const c = card();
  slope(c, [48, 333, 125, 302, 178, 308, 224, 315, 277, 329, 308, 332, 353, 349, 386, 356, 428, 372, 456, 383], [48, 426, 292, 424, 335, 400, 389, 390, 456, 384], '#bc7346', '#743b44', '#402a46', 812, 0.5);
  slope(c, [560, 389, 615, 366, 674, 344, 688, 331, 749, 323, 794, 304, 892, 326], [560, 389, 637, 391, 709, 412, 892, 420], '#bc7247', '#6a3845', '#3e2948', 290, 0.5);

  // Distinct companion poplars on right bank (toned down so they support rather than rival the left poplar & focal axis)
  for (const [x, y, w, h] of [[722, 356, 86, 84], [766, 366, 70, 66], [686, 361, 42, 48]]) {
    paste(c, sister, x, y, w, h);
  }
  for (const [x, y, w] of [[178, 364, 52], [238, 364, 48], [382, 374, 32], [634, 378, 58], [724, 382, 66], [760, 364, 50]]) {
    paste(c, bluff(w, 15, x, true), x, y, w, 15);
    paste(c, tussock(x, w, 14, true), x + 4, y, w, 14);
  }
  return c;
}

// Foreground bank acts as a quiet, dark twilight framing vignette along the scroll edge.
function frontBank() {
  const c = card();
  slope(c, [40, 345, 127, 359, 158, 368, 206, 375, 257, 386, 323, 392, 378, 400, 450, 404, 508, 401, 558, 396, 612, 382, 665, 375, 721, 370, 790, 361, 859, 363, 926, 352], [40, 426, 926, 426], '#8f4f3e', '#562d3f', '#2a2240', 819, 0.35);

  for (const [x, y, w, h] of [[127, 398, 86, 25], [190, 397, 50, 18], [236, 404, 50, 18], [398, 413, 52, 13], [556, 411, 52, 15], [604, 404, 64, 24], [694, 400, 86, 22], [766, 396, 86, 31], [808, 399, 58, 26]]) {
    paste(c, bluff(w, h, x, true), x, y, w, h);
    for (let a = 0; a < 3; a++) {
      paste(c, tussock(x + a, w / 2, h * 0.8, a !== 1), x + w * (a - 1) * 0.26, y + 2, w / 2, h * 0.8);
    }
  }
  return c;
}
