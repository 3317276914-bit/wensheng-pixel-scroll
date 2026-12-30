'use strict';
// 《踏雪寻梅》· 从《明·太子绵羊锦（复制）》图版到冬至暮雪红梅宋画立景。
// 图版原尺寸 991×791，放入 600×408 装裱内窗 468×373.55（等比 1.2528），所有纹样与取色坐标使用原图像素。
const SNOW_VERSE = '雪轻梅影动，骑羊过寒林。';
const SNOW_WINDOW = { x: 66, y: 17.225, w: 468, h: 373.55, sourceW: 991, sourceH: 791 };
const SNOW_BACK = 239, SNOW_FRONT = 446;
const SNOW_BORDER = [[-30, -60], [990, -60], [990, 204], [815, 204], [780, 239], [876, 428], [84, 428], [180, 239], [150, 204], [-30, 204]];

const SNOW_MOTIFS = [
  {
    id: 'prince', tag: '太子冬装', name: '明装骑羊太子', x: 518, y: 364, zoom: 2.25, thumb: 196,
    crop: [364, 266, 312, 166], rings: [[518, 364, 58, 84], [166, 364, 58, 84]],
    desc: '头戴鞑帽，身着浅黄毛皮出锋罩甲与朱红通袖冬袍，端坐羊背而手执花枝。画卷里的骑羊童子即由此而来。'
  },
  {
    id: 'ram', tag: '白绵羊', name: '昂首白绵羊', x: 478, y: 468, zoom: 2.30, thumb: 210,
    crop: [338, 366, 300, 160], rings: [[478, 468, 92, 58], [122, 170, 92, 58]],
    desc: '素白纬线织出蜷毛与弯角，四蹄轻抬作前行之态。「羊」谐音「阳」与「祥」，属冬至阳生应景吉纹。'
  },
  {
    id: 'cage', tag: '枝头鸟笼', name: '肩挑花枝与鸟笼', x: 375, y: 112, zoom: 2.75, thumb: 148,
    crop: [265, 36, 224, 120], rings: [[375, 112, 34, 52], [604, 384, 36, 54]],
    desc: '梅枝挑过肩头，末端垂挂攒尖鸟笼与双缕流苏。笼中藏喜鹊、枝上着梅花，合为「喜上眉梢」。'
  },
  {
    id: 'plum', tag: '五瓣梅枝', name: '墨地折枝梅花', x: 706, y: 456, zoom: 2.45, thumb: 168,
    crop: [586, 376, 240, 128], rings: [[706, 456, 56, 48], [336, 448, 56, 46]],
    desc: '深墨褐地上散落五瓣小梅与浅绿枝叶，疏密相间。画卷将其化作右侧斜探过雪坡的一树老梅。'
  },
  {
    id: 'repeat', tag: '折返错列', name: '逐排左右折返', x: 474, y: 662, zoom: 1.55, thumb: 280,
    crop: [204, 336, 534, 284], rings: [[474, 134, 96, 88], [510, 412, 102, 106], [474, 662, 96, 92]],
    desc: '上排与下排向右缓行，中排则折返向左，相邻两排骑羊人互相错开，让整幅冬景织出往复闲游的韵律。'
  }
].map(m => ({ ...m, u: m.x / 991, v: m.y / 791 }));

const SNOW_HUES = [
  { name: '朱红', hex: '#c83b3e', note: '锦上太子冬袍与红花的朱砂纬线，移作雪坡右侧满枝红梅与童子红袖。' },
  { name: '素白', hex: '#e4ecf5', note: '白绵羊的绒毛与素白折枝，在画卷里铺开成大片宋画留白雪坡。' },
  { name: '鹅黄', hex: '#d4b25c', note: '罩甲与织金的浅黄丝线，化为笼丝微光、花蕊与冬至破云的暖阳。' },
  { name: '雪青', hex: '#6c8aa6', note: '锦上青蓝折枝花的冷调，延展成雪坡背光处的青岚与暮雪寒林。' }
];

const SNOW_LABELS = [
  { m: 3, x: 616, y: 154, d: 0.22, dx:  96,  dy: -24, title: '斜探红梅', sub: '墨地折枝梅' },
  { m: 0, x: 588, y: 296, d: 0.08, dx:  96,  dy:  42, title: '骑羊太子', sub: '鞑帽冬袍' },
  { m: 2, x: 544, y: 272, d: 0.08, dx: -120, dy: -56, title: '梅枝悬笼', sub: '喜上眉梢' },
  { m: 1, x: 432, y: 336, d: 0.06, dx: -104, dy:  44, title: '踏雪白羊', sub: '冬至阳生' }
];

// Gentle Song-painting snow path curving from the bamboo gate across the hillside slope beneath the crimson plum canopy.
const SNOW_PATH = [
  [246, 319], [276, 326], [331, 336], [410, 342], [489, 334], [560, 327], [618, 325]
];
function _snowCR(a, b, c, d, u) {
  return b + 0.5 * u * ((c - a) + u * ((2 * a - 5 * b + 4 * c - d) + u * (-a + 3 * b - 3 * c + d)));
}
function snowAt(u) {
  const t = clamp(u) * (SNOW_PATH.length - 1);
  const i = min(SNOW_PATH.length - 2, floor(t));
  const f = t - i;
  const a = SNOW_PATH[max(0, i - 1)], b = SNOW_PATH[i], c = SNOW_PATH[i + 1], d = SNOW_PATH[min(i + 2, SNOW_PATH.length - 1)];
  return { x: _snowCR(a[0], b[0], c[0], d[0], f), y: _snowCR(a[1], b[1], c[1], d[1], f), u };
}

// Reusable 5-petal winter crimson plum blossom (shared by tree canopy, opening flight, snow drifts & study swatches).
function snowPlumFlower(c, x, y, r = 5, lit = 0, angle = 0) {
  x = round(x); y = round(y);
  if (lit > 0.02) pixelGlow(c, x, y, r * 2.8, r * 2.4, '#ff987888', 4, 1.5, lit);
  for (let i = 0; i < 5; i++) {
    const a = angle - PI / 2 + i * tau / 5;
    oval(c, round(x + r * 0.54 * cos(a)), round(y + r * 0.54 * sin(a) + 1), max(1, round(r * 0.45)), max(1, round(r * 0.43)), '#430b1f');
  }
  for (let i = 0; i < 5; i++) {
    const a = angle - PI / 2 + i * tau / 5;
    const px = round(x + r * 0.52 * cos(a)), py = round(y + r * 0.52 * sin(a));
    oval(c, px, py, max(1, round(r * 0.40)), max(1, round(r * 0.38)), i % 2 ? '#c42739' : '#e6474d');
    dot(c, px - (r > 4 ? 1 : 0), py - 1, lit > 0.3 ? '#ffd8bc' : '#fc9a90', r > 6 ? 2 : 1);
  }
  oval(c, x, y, max(1, round(r * 0.24)), max(1, round(r * 0.24)), '#6b1122');
  dot(c, x, y, lit > 0.25 ? '#fff8c8' : '#f7d270', r > 5 ? 2 : 1);
  if (r >= 5.2) {
    dot(c, x + 2, y - 1, '#ffea96', 1);
    dot(c, x - 1, y + 2, '#f2c05a', 1);
  }
}

// Detailed miniature pixel domed birdcage with vertical bamboo bars, crimson-gold dome, hanging silk tassels & magpie inside.
function snowBirdcage(c, x, y, s = 1, sway = 0, chirping = false, empty = false) {
  const cx = round(x + sway * 3 * s), cy = round(y);
  line(c, round(x), round(y - 4 * s), cx, round(cy + 1 * s), '#c89b4e', max(1, round(s)));
  oval(c, cx, cy + 2 * s, 2.2 * s, 1.6 * s, '#f2c868');
  poly(c, [
    cx, cy + 0.8 * s,
    cx + 5.2 * s, cy + 5 * s,
    cx + 6.2 * s, cy + 9 * s,
    cx + 4.4 * s, cy + 13.4 * s,
    cx - 4.4 * s, cy + 13.4 * s,
    cx - 6.2 * s, cy + 9 * s,
    cx - 5.2 * s, cy + 5 * s
  ], '#6e1b26');
  poly(c, [
    cx, cy + 1.4 * s,
    cx + 4.5 * s, cy + 5 * s,
    cx - 4.5 * s, cy + 5 * s
  ], '#b82e35');
  oval(c, cx, cy + 9.2 * s, 4.9 * s, 3.6 * s, '#1f1422');
  if (!empty) {
  oval(c, cx + (chirping ? 0.5 * s : 0), cy + (chirping ? 8.4 * s : 9.3 * s), 2.2 * s, 1.5 * s, '#151926');
  dot(c, cx - 0.5 * s, cy + 9.2 * s, '#f4f7fc', max(1, round(1.6 * s)));
  dot(c, cx + 2.0 * s, cy + 8.0 * s, '#ffd272', max(1, round(s)));
  }
  for (const dx of [-3.6, -1.8, 0, 1.8, 3.6]) {
    line(c, cx + dx * s, cy + 5 * s, cx + dx * s, cy + 12.8 * s, '#edd084', max(1, round(0.8 * s)));
  }
  rect(c, cx - 5.6 * s, cy + 4.9 * s, 11.2 * s, max(1, round(1.3 * s)), '#df4a48');
  rect(c, cx - 5.2 * s, cy + 12.3 * s, 10.4 * s, max(1, round(1.5 * s)), '#e2b35a');
  const td = round(sway * 4 * s);
  line(c, cx - 1.5 * s, cy + 13.6 * s, cx - 2.6 * s + td, cy + 19 * s, '#ea4b49', max(1, round(s)));
  line(c, cx + 1.5 * s, cy + 13.6 * s, cx + 2.6 * s + td, cy + 19 * s, '#f9ecc8', max(1, round(s)));
}

// 用雪径上的实际横向行程排四拍步法。每只蹄都在雪坡坐标里落定，
// 羊身继续前移时只改变关节角度。首尾用短步，站定后仍是同一组落点。
function snowFootwork(stopU) {
  const start = snowAt(0).x, end = snowAt(stopU).x;
  const cycles = 9, swing = .4, ramp = .75;
  const span = cycles - 1 + ramp + swing, stride = (end - start) / (span - ramp);
  function distance(t) {
    if (t < ramp) return start + stride * t * t / (2 * ramp);
    if (t > span - ramp) return end - stride * (span - t) ** 2 / (2 * ramp);
    return start + stride * (t - ramp / 2);
  }
  const size = u => 1.63 + sin(PI*u)*.12;
  // 预先找到支撑期中点在弯曲雪坡上的高度与缩放，播放时不重算落点。
  function anchor(x, base, far, offset = 0) {
    let a = 0, b = stopU;
    for (let k = 0; k < 15; k++) {
      const u = (a+b)/2;
      if (snowAt(u).x < x) a = u;
      else b = u;
    }
    const u = (a+b)/2;
    return {x:round(x + base*size(u) + offset), y:round(snowAt(u).y + (far ? 2 : 4))};
  }
  const contacts = [];
  function leg(base, phase, far) {
    const steps = [];
    let from = anchor(start, base, far, far ? 6 : -6);
    for (let i = 0; i < cycles; i++) {
      const lift = distance(i+phase), land = distance(i+phase+swing);
      const to = i === cycles-1 ? anchor(end, base, far, far ? 6 : -6)
        : anchor((land + distance(i+phase+1))/2, base, far);
      steps.push({lift,land,from,to});
      // 后蹄实际落地时触发雪尘。
      if (base < 0) contacts.push({...to,land,far});
      from = to;
    }
    return {base,steps};
  }
  // 近后、近前、远后、远前依次抬蹄，绘制时远侧两腿在躯干下面。
  const legs = [leg(-9,.50,true), leg(9,.75,true), leg(-11,0,false), leg(11,.25,false)];
  contacts.sort((a,b)=>a.land-b.land);
  function pose(u) {
    const p = snowAt(u), scale = size(u);
    const feet = legs.map(({base,steps})=>{
      const step = steps.find(s=>p.x < s.land) || steps[steps.length-1];
      const t = clamp((p.x-step.lift)/(step.land-step.lift));
      const f = t*t*(3-2*t), bend = t>0 && t<1 ? sin(PI*t) : 0;
      return {base, bend,
        x:step.from.x+(step.to.x-step.from.x)*f,
        y:step.from.y+(step.to.y-step.from.y)*f-scale*bend*(base>0 ? 3.8 : 3.1)};
    });
    const phase = tau*((p.x-start)/stride+ramp/2);
    const weight = clamp(min(p.x-start,end-p.x)/12);
    return {x:round(p.x), y:round(p.y+3), scale, feet, bob:round(-.85*cos(phase*2)*weight)};
  }
  return {pose,contacts};
}

function snowPrinceRam(c, pose, glow, cageSway, chirping, empty) {
  const {x,y,scale,bob,feet} = pose;
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);

  if (glow > 0.02) {
    pixelGlow(c, 0, -22, 34, 24, '#ffd98a58', 4, 1.9, glow);
  }
  oval(c, -1, 1, 22, 4.6, '#2639549c');
  oval(c, -1, 1, 14, 2.8, '#19273db0');

  function drawLeg(foot, far, col) {
    const {base,bend} = foot;
    const fx = (round(foot.x)-x)/scale, fy = (round(foot.y)-y)/scale;
    // 前膝朝前折，后腿飞节朝后收。蹄底在雪坡的像素网格上取整。
    const knee = base + (fx-base)*.5 + Math.sign(base)*(.65+2.5*bend);
    const ky = (-14+bob+fy)*.5-.55*bend;
    const outline = far ? '#2d3f59' : '#31445f';
    for (const [ink,w] of [[outline,3],[col,2]]) {
      line(c,base,-14+bob,knee,ky,ink,w);
      line(c,knee,ky,fx,fy-.8,ink,w);
    }
    c.fillStyle = far ? '#1e2736' : '#18202e';
    c.fillRect(fx-2/scale,fy-2/scale,5/scale,3/scale);
  }
  drawLeg(feet[0],true,'#9ab0ca');
  drawLeg(feet[1],true,'#9ab0ca');

  oval(c, -18, -19 + bob, 4.8, 3.8, '#364a66');
  oval(c, -17.5, -19.5 + bob, 3.8, 2.8, '#cad8e9');
  oval(c, -16.5, -20.5 + bob, 2.8, 2.0, '#f5f9fe');

  oval(c, 0, -16 + bob, 19.2, 9.6, '#273850');
  oval(c, 0, -15 + bob, 17.8, 8.2, '#647e9e');
  oval(c, 0, -17 + bob, 17.0, 8.0, '#bacce2');
  for (const [ox, oy, rx, ry, col] of [
    [-11, -20, 6.2, 5.2, '#dce7f4'], [-3, -21, 7.4, 5.8, '#eef4fb'],
    [5, -20, 7.4, 5.6, '#f6f9fe'], [12, -19, 5.6, 4.8, '#e8f0f9'],
    [-8, -17, 5.4, 4.2, '#cedceb'], [2, -17, 6.2, 4.2, '#e2ecf7'], [10, -16, 5.2, 3.6, '#c5d6ea'],
    [-4, -23, 5.2, 3.2, '#ffffff'], [5, -22, 5.6, 3.2, '#fffdf8']
  ]) {
    oval(c, ox, oy + bob, rx, ry, col);
  }
  for (const [wx, wy] of [[-11, -18], [-5, -19], [4, -18], [11, -18], [-1, -15]]) {
    dot(c, wx, wy + bob, '#9eb6d2', 1);
  }

  drawLeg(feet[2],false,'#dce8f6');
  drawLeg(feet[3],false,'#f2f7fd');

  oval(c, 16, -24 + bob, 6.8, 7.4, '#2a3c55');
  oval(c, 16, -24 + bob, 5.6, 6.4, '#dce8f5');
  oval(c, 17, -25 + bob, 4.4, 5.2, '#f8fbff');
  oval(c, 22, -28 + bob, 7.2, 5.0, '#2a3c55');
  oval(c, 22, -28 + bob, 6.0, 4.0, '#f0f6fc');
  oval(c, 25, -27 + bob, 3.4, 2.5, '#d6e3f0');
  dot(c, 27, -27 + bob, '#d4868c', 1);
  dot(c, 23, -29 + bob, '#151c29', 1);
  dot(c, 24, -30 + bob, '#ffffff', 1);
  path(c, [19, -31 + bob, 16, -35 + bob, 12, -32 + bob, 13, -29 + bob, 16, -29 + bob], '#5c4128', 3);
  path(c, [19, -31 + bob, 16, -35 + bob, 12, -32 + bob, 13, -29 + bob, 16, -29 + bob], '#c89e5c', 2);
  path(c, [19, -31 + bob, 16, -35 + bob, 13, -32 + bob], '#f6df9e', 1);

  // 以局部坐标绘制负 y 的袍服，避免通用 poly 在画布原点截断。
  function robe(ctx,v,col){
    ctx.save();ctx.translate(0,-60);
    poly(ctx,v.map((n,i)=>i%2?n+60:n),col);
    ctx.restore();
  }
  robe(c, [-8, -24 + bob, 8, -24 + bob, 9, -12 + bob, -7, -12 + bob], '#4e1220');
  robe(c, [-7, -23 + bob, 7, -23 + bob, 8, -13 + bob, -6, -13 + bob], '#98212f');
  rect(c, -6, -22 + bob, 13, 2, '#eab95e');
  rect(c, -5, -15 + bob, 11, 2, '#dfa94e');
  diamond(c, 0.5, -18.5 + bob, 2, '#ffe89c');
  dot(c, -5, -12 + bob, '#ffd276', 1);
  dot(c, 6, -12 + bob, '#ffd276', 1);

  robe(c, [-7, -25 + bob, 7, -25 + bob, 8, -14 + bob, -6, -14 + bob], '#463822');
  robe(c, [-6, -24 + bob, 6, -24 + bob, 7, -14 + bob, -5, -14 + bob], '#d8c578');
  for (let py = -22; py <= -16; py += 2) {
    dot(c, -3 + (py & 2), py + bob, '#8f7d3e', 1);
    dot(c, 2 - (py & 2), py + bob, '#faf0bc', 1);
  }
  rect(c, 1, -13 + bob, 4.5, 3.2, '#1f1928');
  dot(c, 2, -13 + bob, '#d4b26a', 1);

  oval(c, 0, -31 + bob, 8.6, 6.8, '#52101d');
  oval(c, 0, -31 + bob, 7.6, 5.8, '#a61f2b');
  oval(c, 1, -32 + bob, 6.8, 5.0, '#d8383c');
  oval(c, 4.5, -31 + bob, 4.2, 3.3, '#ec5850');
  robe(c, [-6, -37 + bob, 6, -37 + bob, 7, -25 + bob, -7, -25 + bob], '#574629');
  robe(c, [-5, -36 + bob, 5, -36 + bob, 6, -25 + bob, -6, -25 + bob], '#dfd082');
  rect(c, -5, -35 + bob, 10, 2, '#f7efc4');
  rect(c, -6, -25.5 + bob, 12, 2.2, '#f6f9fd');
  line(c, -5, -36 + bob, -6, -25 + bob, '#f2f6fc', 1);
  line(c, 5, -36 + bob, 6, -25 + bob, '#f2f6fc', 1);
  rect(c, -5, -29 + bob, 10, 2, '#be2830');
  rect(c, 0, -29.5 + bob, 3, 2.5, '#ffe692');

  robe(c,[-5,-35+bob,-10,-34+bob,-14,-25+bob,-8,-19+bob,3,-22+bob,-3,-26+bob],'#922037');
  path(c,[-8,-31+bob,-11,-25+bob,-8,-22+bob,-1,-23+bob],'#dc4742',2);
  path(c,[-12,-26+bob,-8,-20+bob,1,-22+bob],'#f8c165');
  oval(c, 1, -42 + bob, 5.2, 5.4, '#4d2b2b');
  oval(c, 1, -42 + bob, 4.4, 4.6, '#f8dcc2');
  oval(c, 3, -41 + bob, 1.5, 1.2, '#ec9889');
  dot(c, 3, -42 + bob, '#1c1b26', 1);
  rect(c,-4,-44+bob,3,5,'#422238');
  dot(c,-2,-41+bob,'#d37454',2);
  oval(c, 0, -46 + bob, 6.8, 3.0, '#342034');
  oval(c, 0, -46 + bob, 6.0, 2.4, '#3c3444');
  oval(c, 0, -47 + bob, 5.4, 1.5, '#5c4954');
  oval(c, 0, -49.5 + bob, 4.8, 3.4, '#6b1522');
  oval(c, 0, -49.5 + bob, 4.0, 2.8, '#c62a34');
  oval(c, 1, -50.5 + bob, 2.8, 1.8, '#ea4d4e');
  dot(c, 0, -53.5 + bob, '#ffe184', 2);
  // 金缀帽檐、毛领、袍摆暗褶和靴尖。
  rect(c,-5,-47+bob,11,1,'#ae6836');
  for(let i=-4;i<=4;i+=2)dot(c,i,-47+bob,'#ffdb84');
  path(c,[-6,-38+bob,-3,-36+bob,2,-35+bob,6,-37+bob],'#fff0d6',2);
  path(c,[-6,-33+bob,-5,-28+bob,-7,-23+bob],'#70353a',2);
  path(c,[-6,-24+bob,-2,-19+bob,1,-18+bob,2,-13+bob],'#805234',2);
  path(c,[1,-18+bob,4,-18+bob,5,-14+bob],'#fdde8b',2);
  rect(c,1,-14+bob,4,3,'#482331');
  rect(c,2,-12+bob,5,2,'#231c30');
  path(c,[8,-20+bob,14,-18+bob,18,-21+bob],'#a12232');
  diamond(c,14,-17+bob,2,'#db8b38');dot(c,14,-17+bob,'#ffe597');
  rect(c,23,-29+bob,1,2,'#182739');dot(c,27,-27+bob,'#7c4340');
  path(c,[23,-25+bob,25,-24+bob,27,-25+bob],'#aa7880');
  path(c,[18,-28+bob,20,-26+bob,16,-26+bob],'#cda698');

  path(c,[-5,-47+bob,-7,-43+bob,-10,-42+bob,-11,-39+bob],'#c91f26',2);
  dot(c,-10,-39+bob,'#f9bb48',2);
  path(c,[5,-33+bob,8,-30+bob,11,-32+bob],'#9a1e28',4);
  dot(c,11,-33+bob,'#fdc496',2);
  for(let j=0;j<6;j++){
    const x=-16+j*2,y=-19+sin(j*3)*3+bob;
    oval(c,x,y,1.4,1.6,'#a5b9d2');
    dot(c,x-1,y-1,'#fcf6e2',2);
  }
  path(c, [5, -32 + bob, -3, -39 + bob, -12, -45 + bob, -20, -47 + bob, -25, -45 + bob], '#201319', 3);
  path(c, [5, -32 + bob, -3, -39 + bob, -12, -45 + bob, -20, -47 + bob, -25, -45 + bob], '#573634', 1);
  path(c, [-8, -43 + bob, -14, -50 + bob], '#3a2224', 2);
  snowPlumFlower(c, -13, -50 + bob, 3.4, glow * 0.6, 0.2);
  snowPlumFlower(c, -5, -41 + bob, 2.8, glow * 0.4, 0.8);
  snowPlumFlower(c, -19, -47 + bob, 3.2, glow * 0.6, 1.3);

  pixelGlow(c,-24,-36+bob,18,18,'#ffbd4c66',4,1.45);
  snowBirdcage(c, -24, -44 + bob, 1.05, cageSway, chirping, empty);

  c.restore();
}

// Hand-crafted pixel scroll mount (600×408) framing SNOW_PHOTO + photo-free 3D silk backing (800×460).
function snowScroll() {
  const mount = sheet(600, 408), silk = sheet(800, 460);
  for (const c of [mount, silk]) {
    const w = c.canvas.width, h = c.canvas.height;
    const wm = c === mount ? 66 : 24, hm = c === mount ? 17 : 30;
    const grain = createRng(5192);
    rect(c, 0, 0, w, h, '#131b2c');
    for (let y = 0; y < h; y += 2) rect(c, 0, y, w, 1, '#26365255');
    for (let i = 0; i < 5200; i++) rect(c, grain.I(0, w), grain.I(0, h), 1, grain.I(1, 3), '#e6ecf818');
    for (const y of [1, 3, hm - 2, h - hm + 1, h - 4, h - 2]) rect(c, 0, y, w, 1, '#caa262');
    for (let x = 0; x < w; x += 24) {
      for (const y of [hm / 2, h - hm / 2]) {
        diamond(c, x, y, 3, '#9a7846');
        diamond(c, x, y, 2, '#7a2530');
        dot(c, x, y, '#f6e2ab');
        for (let j = 1; j < 20; j++) {
          const v = sin(j * PI / 10) * 2;
          dot(c, x + 2 + j, y + v, '#d8b46e');
          dot(c, x + 2 + j, y - v, '#6f85a6');
        }
      }
    }
    for (const x of [0, w - wm]) {
      for (const dx of [2, 4, wm - 4, wm - 2]) rect(c, x + dx, 0, 1, h, '#cda868');
      const mid = x + wm / 2;
      for (let y = 26; y < h - 16; y += 40) {
        const a = wm * 0.27;
        path(c, [mid, y - 19, mid + a, y, mid, y + 19, mid - a, y, mid, y - 19], '#7f6948');
        if (c === mount) {
          snowPlumFlower(c, mid, y, 6.2, 0, y * 0.05);
          dot(c, mid - 1, y + 15, '#dce8f6', 2);
        } else {
          diamond(c, mid, y, 4, '#b83c3e');
        }
      }
    }
  }
  rect(silk, 24, 22, 752, 407, '#1b2b44');
  // 前缘沿卷轴的透视纵向压缩，双股金线把锦上的团花串起来。
  rect(silk,10,431,780,27,'#37182c');
  for(const y of [431,434,456,458])rect(silk,10,y,780,1,'#c48445');
  for(let x=16;x<795;x+=48){
    for(let i=0;i<48;i++){
      const dy=sin(i*PI/24)*6;
      for(const sign of [-1,1]){
        rect(silk,x+i,445+dy*sign,1,2,sign<0?'#eab866':'#98604a');
      }
      if(i%6===3)dot(silk,x+i,445,'#edb561');
    }
    diamond(silk,x+24,445,4,'#ffba62');
    diamond(silk,x+24,445,2,'#b34040');
    snowPlumFlower(silk,x,445,7,0,-PI/6);
  }
  const image = new Image();
  const scroll = { silk, brocade2D: mount, image, onImageReady: null };
  image.onload = () => {
    const { x, y, w, h } = SNOW_WINDOW;
    rect(mount, x - 3, y - 3, w + 6, h + 6, '#e2be76');
    rect(mount, x - 1, y - 1, w + 2, h + 2, '#1d1512');
    mount.imageSmoothingEnabled = true;
    mount.imageSmoothingQuality = 'high';
    mount.drawImage(image, x, y, w, h);
    mount.imageSmoothingEnabled = false;
    scroll.onImageReady?.();
  };
  image.src = SNOW_PHOTO;
  return scroll;
}

// Build all HD-2D Song-painting winter pixel-art layers on the 960×540 grid with isolated seeded PRNGs.
function createSnowArt() {
  // Multi-tone pixel-art foliage builder matching Vol 2/3 craft, with optional broken pixel snow-dusting on upper boughs
  // (never hard white oval pancakes!).
  function foliage(g, r, x, y, w, h, pal, light = 0, petals = false, snowDust = 0) {
    const blobs = [];
    for (let i = 0; i < 16; i++) {
      const a = r.R(0, tau), d = sqrt(r.rand()) * 0.82;
      const xx = x + cos(a) * d * w, yy = y + sin(a) * d * h;
      blobs.push([round(xx), round(yy), max(2, round(w * r.R(0.22, 0.46))), max(2, round(h * r.R(0.24, 0.52)))]);
    }
    blobs.sort((a, b) => b[1] - a[1]);
    for (const [a, b, u, v] of blobs) oval(g, a, b, u, v, pal[0]);
    for (const [a, b, u, v] of blobs) {
      const hue = clamp(round(1 + (y - b) / max(1, h) * 1.45 + light + r.R(-0.5, 0.5)), 0, pal.length - 3);
      oval(g, a, b - 1, u, max(1, v - 1), pal[hue]);
      const count = round(u * v * 0.82) + 6;
      for (let i = 0; i < count; i++) {
        const q = r.R(0, tau), t = sqrt(r.rand()) * 1.2;
        const dx = cos(q) * t, dy = sin(q) * t;
        const sx = a + dx * u, sy = b + dy * v;
        const l = clamp(round(hue + 0.35 - dy * 1.42 - dx * 0.52 + r.R(-1.05, 0.88)), 0, pal.length - 1);
        rect(g, sx, sy, r.I(1, 3), r.I(1, 2), pal[l]);
        if (petals && l > 1 && r.rand() < 0.13) {
          const col = pal[min(pal.length - 1, l + 1)];
          rect(g, sx - 1, sy, 3, 1, col);
          rect(g, sx, sy - 1, 1, 3, col);
          dot(g, sx, sy, r.rand() < 0.55 ? '#ffcf76' : '#fff2b8');
        }
        // Broken pixel snow flecks perched organically on the top-facing needle clusters
        if (snowDust > 0 && b < y + h * 0.05 && dy < -0.18 && r.rand() < snowDust) {
          rect(g, sx, sy - 1, r.I(1, 3), 1, dy < -0.52 ? '#e6f0fa' : '#b2cae2');
        }
      }
    }
  }

  // Faceted Song-painting Taihu frost rock with dark ink crevices, slate planes, lichen specks & broken snow ledges.
  function frostRock(c, r, x, y, w, h, snow = true) {
    const a = r.I(-3, 3);
    oval(c, x + w * 0.16, y + 2, w * 1.18, max(2, h * 0.36), '#344c6e80');
    poly(c, [
      x - w, y - 1,
      x - w * 0.72, y - h * 0.76,
      x - w * 0.15 + a, y - h,
      x + w * 0.56, y - h * 0.82,
      x + w, y - h * 0.15,
      x + w * 0.86, y + 3,
      x - w * 0.78, y + 2
    ], '#1a2436');
    poly(c, [
      x - w * 0.86, y - 2,
      x - w * 0.64, y - h * 0.74,
      x - w * 0.12 + a, y - h * 0.96,
      x + w * 0.52, y - h * 0.76,
      x + w * 0.76, y - h * 0.22,
      x + w * 0.22, y - h * 0.10,
      x - w * 0.24, y - 1
    ], '#33455f');
    poly(c, [
      x - w * 0.62, y - h * 0.72,
      x - w * 0.12 + a, y - h * 0.95,
      x + w * 0.48, y - h * 0.74,
      x + w * 0.24, y - h * 0.42,
      x - w * 0.44, y - h * 0.40
    ], '#5a708e');
    line(c, x - w * 0.34, y - h * 0.45, x + w * 0.06, y - 1, '#182132', 1);
    line(c, x + w * 0.18, y - h * 0.56, x + w * 0.54, y - 1, '#1b2638', 1);
    for (let i = 0; i < w * 1.6; i++) {
      dot(c, x + r.I(-w * 0.65, w * 0.65), y + r.I(-h * 0.78, -2), r.pick(['#7c93b2', '#26344a', '#435e5e', '#59766d']));
    }
    if (snow) {
      // Sculpted jagged snow drift perched naturally along the upper stone crest (no pancake ovals!)
      const sx0 = round(x - w * 0.56), sx1 = round(x + w * 0.48);
      for (let sx = sx0; sx <= sx1; sx++) {
        const u = (sx - sx0) / max(1, sx1 - sx0);
        const arch = sin(u * PI);
        const sy = round(y - h * (0.64 + 0.32 * arch) + sin(sx * 0.35) * 1.1);
        const thick = max(1, round(h * 0.26 * arch + r.R(0, 1.4)));
        rect(c, sx, sy, 1, thick, '#c7daee');
        rect(c, sx, sy, 1, max(1, floor(thick * 0.55)), '#ecf4fc');
        dot(c, sx, sy + thick, '#8ba6c6', 1);
      }
      // Subtle drifted snow clinging to lower stone skirt
      for (let i = 0; i < round(w * 0.7); i++) {
        rect(c, x + r.I(-w * 0.75, w * 0.6), y + r.I(-1, 2), r.I(2, 5), 1, '#c3d6ea88');
      }
    }
  }

  // Winter sedge & snow-dusted wild grass tufts with optional Nandina crimson berries
  function winterTuft(c, r, x, y, h, pal, berries = false) {
    for (let i = 0; i < 8; i++) {
      const dx = r.I(-7, 7), dy = r.I(h * 0.4, h);
      const col = pal[r.I(1, pal.length - 2)];
      line(c, x, y, x + dx * 0.52, y - dy * 0.66, col);
      line(c, x + dx * 0.52, y - dy * 0.66, x + dx, y - dy, pal[min(pal.length - 1, r.I(2, pal.length - 1))]);
      if (i % 3 === 0) dot(c, x + dx, y - dy, '#dce8f6', 1);
      if (berries && i % 3 === 1) {
        rect(c, x + dx - 1, y - dy, 2, 2, '#c82638');
        dot(c, x + dx - 1, y - dy - 1, '#ff9a8c', 1);
      }
    }
  }

  const pinePal   = ['#0d1e2c', '#152d3c', '#204252', '#315c69', '#4c7983', '#7ea0ac', '#bfd4e6'];
  const mossPal   = ['#122432', '#1d3945', '#2d5159', '#476d70', '#709290', '#afc7dd'];
  const snowShrub = ['#172c3e', '#234254', '#355c6e', '#557a90', '#8ba8c4', '#bed2e6', '#e4effa'];
  const plumDeep  = ['#30081a', '#571024', '#851a30', '#b5283a', '#dc4149', '#f57670', '#ffbaa6'];
  const plumLit   = ['#4c1025', '#7d1a2e', '#b3273a', '#e0424a', '#f7736e', '#ffaa99', '#ffe8cf'];

  // 1) Winter-solstice twilight sky extending seamlessly beyond the scroll (1440×860)
  const sky = (() => {
    const c = sheet(1440, 860), r = createRng(5501);
    c.translate(240, 160);
    rect(c, -240, -160, 1440, 860, ramp(c, -120, 740, [
      '#060d1c', '#0c1630', '#1a3156', '#385884', '#7389a6', '#c09290',
      '#ad808d', '#dc9e8a', '#8c6a82', '#303758', '#141d34', '#080f1e'
    ]));

    // Warm winter-solstice rose-apricot twilight glow breaking low behind the pass & radiating softly outward
    glow(c, 430, 198, 460, 174, '#f0b49058');
    glow(c, 415, 196, 250, 118, '#ffd6a274');
    glow(c, 420, 196, 136, 76, '#ffebc252');
    // Subtle Vol 1 style crimson-plum dusk streaks sweeping far left & right outside the scroll
    for (let i = 0; i < 42; i++) {
      const y = r.I(118, 256);
      const sx = i % 2 ? r.I(-230, 220) : r.I(730, 1180);
      rect(c, sx, y, r.I(44, 170), r.I(1, 2), i % 3 ? '#cf888026' : '#8a6d8e28');
    }

    // Fine twilight winter stars in upper zenith & deep midnight margins
    for (let i = 0; i < 440; i++) {
      const sx = r.I(-235, 1195), sy = r.I(-150, 620);
      if ((sy > 130 && sy < 405) || hypot(sx - 266, sy - 98) < 48) continue;
      dot(c, sx, sy, r.pick(['#e8f1ff66', '#bed8f850', '#ffe9c648', '#d7e6ff38']), r.rand() > 0.94 ? 2 : 1);
    }

    // Stratified Gaussian winter cloud terraces catching twilight rose-gold & cold silver-blue
    for (const [cx, cy, cw, ch, warm] of [
      [138, 84, 152, 12, false], [452, 70, 168, 13, false], [790, 92, 164, 12, false],
      [252, 130, 184, 13, true], [574, 124, 194, 14, true], [928, 142, 192, 13, false],
      [78, 172, 220, 11, true],  [398, 162, 180, 10, true], [700, 168, 200, 11, true],
      [1028, 182, 180, 10, false], [218, 204, 170, 8, true], [856, 210, 188, 9, false]
    ]) {
      for (let i = 0; i < 52; i++) {
        const dx = r.gaussian() * 0.45;
        const o = r.I(-2, 2) - ch * (1 - dx * dx) * r.rand();
        const m = cw * r.R(0.06, 0.46);
        const col = o < -ch * 0.45
          ? '#1a2b4938'
          : o < -1
            ? (warm ? '#c4969e36' : '#6a82a632')
            : (warm ? '#ffd8ad56' : '#bfd4ec44');
        rect(c, cx + dx * cw - m / 2, cy + o, m, r.I(1, 3), col);
      }
      for (let i = 0; i < 8; i++) {
        rect(c, cx + r.R(-0.8, 0.6) * cw, cy + r.I(-2, 4), r.I(8, 46), 1, warm ? '#ffe5be52' : '#d8e7fa3c');
      }
    }

    // Painterly pearl-ivory winter moon with dreamy lunar halo & translucent drifting twilight clouds (bloom-safe luminance)
    pixelGlow(c, 266, 98, 102, 82, '#aec8e838', 8, 1.85);
    pixelGlow(c, 266, 98, 44, 40, '#d2e4f84c', 6, 1.65);
    oval(c, 266, 98, 16, 16, '#acc4e0');
    oval(c, 265, 97, 14, 14, '#cadcf0');
    oval(c, 263, 95, 10, 10, '#e3ebf5');
    oval(c, 270, 100, 5.2, 4.2, '#9eb7d478');
    oval(c, 260, 103, 3.8, 2.8, '#98b2d066');
    // Layered translucent cloud bands drifting across the moon face
    rect(c, 218, 101, 92, 2, '#344c727a');
    rect(c, 236, 104, 70, 2, '#23385a82');
    rect(c, 244, 107, 48, 1, '#1c2e4d72');
    rect(c, 232, 89, 64, 1, '#f4dfc244');
    rect(c, 248, 99, 50, 1, '#bdd2eb50');

    // Clean Vol 1/2 style atmospheric outer twilight sky: sweeping horizon mist ribbons & deep indigo-plum vignette
    for (let i = 0; i < 36; i++) {
      const y = r.I(228, 360);
      const sx = i % 2 ? r.I(-235, 160) : r.I(785, 1190);
      rect(c, sx, y, r.I(56, 195), r.I(1, 2), i % 3 ? '#2c416638' : '#7b628224');
    }
    for (const side of [-1, 1]) {
      glow(c, 480 + side * 555, 274, 355, 285, '#0b1428c2');
      glow(c, 480 + side * 505, 312, 275, 225, '#0d162ba6');
      glow(c, 480 + side * 470, 288, 240, 165, '#111b328c');
    }
    glow(c, 480, 492, 540, 150, '#070f1ed0');
    c.resetTransform();
    return c;
  })();

  // 2) Faceted Song-painting snow-capped mountain ranges, foothill snow-pine woods & warm-window mountain cottage (d = -0.34)
  const farRidge = (() => {
    const c = card(), r = createRng(5502);

    const drawSnowRange = (pts, cols, n, passX = 430) => {
      const rr = createRng(5510 + n * 19);
      const xStart = pts[0], xEnd = pts.at(-2);
      for (let x = xStart; x < xEnd; x++) {
        const wiggle = 2.6 * sin(x * 0.125 + n) + 1.2 * sin(x * 0.36) + 0.6 * sin(x * 0.58) + rr.R(-1.2, 1.2);
        let y = round(curve(pts, x) + wiggle * (1 - 0.16 * n));
        if (n > 1) y -= rr.I(0, 2);
        const saddle = clamp(1 - abs(x - passX) / 76);
        const side = x < passX ? -1 : 1;
        const flankDim = clamp((abs(x - 480) - 210) / 150, 0, 1);
        for (let j = 0; j < 284 - y; j++) {
          const u = x + side * (j * 0.50 + 3.15 * sin(j * 0.16+x*.047) + 0.9 * sin(j * 0.44) + 0.35 * sin(x * 0.68));
          const slopeVal = side * (curve(pts, u - 7) - curve(pts, u + 7)) / 14;
          const groove = sin(u * 0.16 + n) * 0.33 + sin(u * 0.50) * 0.20 + sin(u * 1.08) * 0.15 + rr.R(-0.11, 0.11);
          const light = slopeVal * (1 - saddle * 0.85) + groove + 0.25 * sin(x * 0.21)+.23*sin(u*.53)+.16*cos(x*.73-j*.12) - flankDim * 0.42 - saddle * 0.30;
          let v = light < -0.50 ? 0 : light < 0.15 ? 1 : light < 0.74 ? 2 : 3;
          if (n < 2) {
            const ice = (196 - curve(pts, x) + n * 16) * 0.72 + sin(u * 0.28) * 3.2 + groove * 8 + light * 8.5;
            if (j < ice) v = light > 0.76 ? 5 : light > 0.10 ? 4 : light > -0.32 ? 3 : 2;
            if (j === 0 && (light > -0.22 || (!n && saddle > 0.45)) && flankDim < 0.82) v = 5;
            if (n === 1 && j > 12 && v > 3) v--;
          } else if (j > 8) {
            v = clamp(v - 1, 0, 3);
          }
          dot(c, x, y + j, cols[v]);
        }
      }
    };

    // Range 0: Tall distant snow peaks catching warm winter-solstice rose-pearl & moonlight
    drawSnowRange(
      [146, 256, 187, 190, 241, 169, 274, 157, 302, 124, 339, 170, 376, 188, 410, 206, 444, 204, 482, 184, 522, 164, 558, 146, 594, 162, 636, 132, 674, 152, 718, 184, 766, 218, 812, 260],
      ['#1e335a', '#314e72', '#496c96', '#6892b5', '#95b6d5', '#bbd7e8'],
      0, 428
    );
    pixelGlow(c, 428, 206, 140, 66, '#ffd6a278', 7, 1.8);

    // Range 1: Mid-distance blue-indigo crags with bright frosted snow ridges
    drawSnowRange(
      [150, 266, 202, 228, 250, 206, 294, 190, 336, 208, 374, 216, 418, 228, 464, 222, 508, 202, 552, 190, 596, 198, 646, 178, 696, 196, 746, 218, 812, 266],
      ['#263858', '#384e70', '#546e91', '#819cb9', '#86a4c8', '#a5bddd'],
      1, 434
    );

    for (let i = 0; i < 68; i++) {
      rect(c, r.I(186, 774), r.I(212, 246), r.I(14, 76), 1, i % 3 ? '#d8e6f628' : '#ffd8b026');
    }
    pixelGlow(c, 436, 232, 168, 44, '#ffe1be52', 5, 1.8);

    // Range 2: Near dark pine-covered foothills
    drawSnowRange(
      [148, 272, 210, 238, 274, 228, 336, 236, 396, 248, 456, 252, 520, 242, 588, 230, 654, 224, 728, 236, 812, 272],
      ['#1a2b44', '#263d59', '#3a5674', '#607f9e', '#9db7d2', '#d2e2f3'],
      2, 444
    );

    // Continuous painterly snow-laden cedar & pine woods along the foothill terrace
    for (let x = 166; x <= 796; x += 10) {
      const dip = 16 * sin(clamp((x - 180) / 600) * PI);
      const by = round(243 + dip + sin(x * 0.04) * 5 + r.I(-3, 3));
      const h = r.I(10, 18);
      foliage(c, r, x, by, r.I(10, 16), h, pinePal, -0.35, false, 0.22);
    }

    // 远林分三层。枝端向上挑，受雪面随枝条逐层下垂。
    const fir = (x, y, height, far) => {
      const ink = far ? '#465575' : '#162842';
      line(c,x,y,x-2,y-height,ink,2);
      for (let k=0;k<11;k++) {
        const w = height*(0.038+k*0.018), v = y-height+height*k*0.078;
        for (const side of [-1,1]) {
          const len = w*r.R(0.66,1.25);
          for(let a=0;a<len;a++) {
            const px=x-2+k*0.16+side*a, py=v+3*a/len+0.22*a+r.I(-1,1);
            rect(c,px,py,2,r.I(3,7),ink);
            rect(c,px,py,2,r.I(1,4),far?'#7688a5':'#396075');
            if(r.rand()<0.8)rect(c,px,py-1,2,r.I(1,3),far?'#a1b3ce':'#cadcf1');
          }
        }
      }
    };
    for(let x=223;x<740;x+=r.I(8,17)) fir(x,252,r.I(20,52),true);
    pixelGlow(c,362,237,155,50,'#ffd6ab73',9,1.4);
    for(const x of [248,271,312,435,473,514,526,680]) fir(x,253,r.I(33,60),false);

    // 山居的两进屋顶、瓦垄积雪、透光木格和檐下灯。
    function cottage(x,y,w) {
      rect(c,x-w,y-17,w*2,20,'#302339');
      for(let u=x-w+4;u<x+w-5;u+=10){
        rect(c,u,y-13,8,10,ramp(c,y-13,10,['#d65d36','#ffbf62','#ffeba8']));
        rect(c,u+3,y-13,1,10,'#763938');
        rect(c,u,y-10,8,1,'#984335');
        rect(c,u-2,y-14,12,3,'#49172398');
        rect(c,u-2,y-2,10,1,'#c96d3d');
        rect(c,u-2,y-16,1,18,'#a65a46');
      }
      rect(c,x-w-4,y+1,w*2+8,4,'#6e819b');
      rect(c,x-w-5,y,w*2+10,2,'#c5d3e5');
      for(let i=-w-9;i<=w+9;i++){
        const u=abs(i)/(w+9), e=y-16-round(6*u**5);
        const top=y-30-round(3*u*u)+round(10*clamp((u-0.68)/0.32));
        rect(c,x+i,top-2,1,e-top+6,'#1d2339');
        rect(c,x+i,top,1,e-top,ramp(c,top,e-top,['#37466b','#9db2cc','#7789a4']));
        rect(c,x+i,top-1,1,2,'#f5f1e9');
        rect(c,x+i,e-2,1,2,'#e7e7ee');
        if(i%5===0){
          line(c,x+i*.88,top+2,x+i,e-3,'#4b5c8390');
          dot(c,x+i,e,'#d7e5f3');
        }
        if(i%4===0) dot(c,x+i,e+1,'#af7160',2);
      }
      for(const d of [-1,1]){
        const lx=x+d*(w+3);
        line(c,lx,y-16,lx,y-3,'#7e3430');
        oval(c,lx,y-10,3,4,'#cf3137');
        oval(c,lx,y-10,1,3,'#ffa444');
        pixelGlow(c,lx,y-10,16,16,'#ff823879');
      }
      pixelGlow(c,x,y-7,w+18,26,'#ffae547c',6,1.7);
    }
    cottage(404,238,18);
    cottage(361,248,30);
    fir(314,259,70,false);
    fir(425,258,49,false);

    for(const [x,h] of [[184,61],[206,71],[221,82],[232,75],[652,87],[695,90],[735,69],[771,95],[794,68]])fir(x,259,h,false);
    // Soft silver-apricot lowland mist separating distant hills from the snow garden terrace
    for (let x = 165; x <= 795; x += 38) {
      pixelGlow(c, x, 255 + sin(x * 0.035) * 4, 48, 12, '#bfd3e846', 3, 1.8);
    }
    return c;
  })();

  const westPine=(()=>{
    // 倚篱雪松。暗针叶、青色侧枝、断续积雪分次落笔。
    const c=card(),r=createRng(18727);
    c.translate(24,12);
    const pine=[[179,283,185,265,172,243,175,221,161,198,169,172,159,149],
      [172,234,192,216,218,212,240,196],[164,198,191,181,218,179],
      [164,189,134,177,123,155],[174,214,138,207,123,193],[167,173,184,144,210,128]];
    for(const [n,v] of pine.entries()){
      path(c,v,'#121629',n?6:15);
      path(c,v,'#473447',n?4:11);
      path(c,v.map((q,i)=>q+(i%2?-1:n?1:4)),'#927069',n?1:3);
    }
    for(let i=0;i<32;i++){
      const y=r.I(243,280),x=178+sin((y-249)*.1)*4+r.I(-5,4);
      line(c,x,y,x+1,y+4,r.pick(['#9a644a','#70453d','#372438','#31213b']));
    }
    for(const x of [160,174,184,190]){
      foliage(c,r,x,283+r.I(-3,4),13,8,pinePal,.46,false,.43);
    }
    for (const [x,y,w] of [[187,133,42],[158,148,44],[132,160,35],[207,156,32],[192,177,44],[132,186,44],[219,201,35],[150,208,31],[183,218,21]]){
      for(let j=0;j<18;j++){
        const a=r.R(-1,1),px=x+a*w,py=y+abs(a)*8+r.R(-6,4);
        line(c,x-9,y+13,px,py,'#192235',2);
        oval(c,px,py,9,4,'#13263e');
        for(let k=0;k<19;k++){
          const b=r.I(-10,9);
          line(c,px,py+3,px+b,py+r.I(-5,4),r.pick(['#2e566a','#152e46','#22445a','#4b6a7d']));
        }
      }
      foliage(c,r,x,y,w*.88,10,pinePal,.1,false,.42);
      for(let j=0;j<28;j++){
        const a=r.R(-1,1),px=x+a*w,py=y+abs(a)*10+r.R(-10,-3);
        rect(c,px,py,r.I(3,11),r.I(1,5),'#6287a6');
        rect(c,px,py-1,r.I(2,9),r.I(1,3),r.pick(['#a3bed8','#d0dfef','#9bb9d5']));
      }
    }
    c.resetTransform();
    return c;
  })();
  // 3) Left snow-capped winter bamboo grove, mossy stone bank, nandina berries & rustic bamboo gate fence (d = -0.14)
  const fence = (() => {
    const c = card(), r = createRng(5503);

    for (let x = 152; x <= 394; x++) {
      const ty = round(246 + (x - 152) * 0.068 - sin((x - 152) * 0.024) * 5 + sin(x * 0.09) * 1.5);
      rect(c, x, ty, 1, 286 - ty, ramp(c, ty, 40, ['#d0e0f2', '#9fb8d6', '#6b87ab', '#476285']));
      rect(c, x, ty, 1, 2, '#e6f0fa');
    }

    // Continuous snow-dusted winter shrubs anchoring the embankment behind the fence
    for (let x = 160; x <= 376; x += 15) {
      const by = round(254 + (x - 160) * 0.065);
      foliage(c, r, x, by, r.I(11, 17), r.I(8, 14), x < 245 ? pinePal : snowShrub, -0.25, false, 0.25);
    }
    frostRock(c, r, 180, 270, 18, 11, true);
    frostRock(c, r, 348, 278, 17, 10, true);

    // Slender Song-painting winter bamboo grove ("岁寒翠竹") tucked cleanly inside the left scroll border
    const culms = [
      [182, 266, 53, -3], [193, 268, 67, 2], [206, 266, 56, -4], [218, 270, 71, 3],
      [230, 270, 82, -2], [282, 274, 70, 4], [302, 276, 62, -2]
    ];
    for (const [bx, by, h, lean] of culms) {
      const topX = bx + lean, topY = by - h;
      line(c, bx, by, topX, topY, '#132a36', 3);
      line(c, bx - 0.5, by, topX - 0.5, topY, '#2b555c', 1);
      for (let k = 1; k <= 6; k++) {
        const t = k / 7;
        const nx = bx + lean * t, ny = by - h * t;
        rect(c, nx - 1.5, ny, 3, 1, '#689396');
        if (k >= 2) {
          for (const dir of [-1, 1]) {
            if (r.rand() < 0.24) continue;
            const lx = nx + dir * r.R(8, 18), ly = ny + r.R(-4, 7);
            line(c, nx, ny, lx, ly, dir < 0 ? '#1b3d47' : '#2e5d64', 1);
            line(c, nx + dir * 2, ny + 1, lx - dir * 2, ly + 4, '#3d7073', 1);
            if (r.rand() < 0.65) line(c, nx + dir * 3, ny - 1, lx - dir * 3, ly - 1, '#dce8f6cc', 1);
          }
        }
      }
    }

    // Hand-crafted rustic snow-capped bamboo wattle fence & open courtyard gateposts (x = 172..354)
    const stakes = [];
    for (let x = 174; x <= 350; x += 15) {
      if (x > 236 && x < 268) continue;
      const by = round(266 + (x - 174) * 0.072);
      const isGate = (x === 234 || x === 279);
      const h = isGate ? 38 : r.I(26, 33);
      stakes.push([x, by, by - h, isGate]);
      line(c, x + 2, by, x + 13, by + 6, '#3e597d8a', 2);
      const sw = isGate ? 5 : 3;
      rect(c, x - floor(sw / 2), by - h, sw, h, '#281e26');
      rect(c, x - floor(sw / 2), by - h, max(1, sw - 2), h, '#5d4748');
      dot(c, x - floor(sw / 2), by - h + 4, '#8d726c', 1);
      oval(c, x, by - h, isGate ? 4.8 : 3.6, isGate ? 2.4 : 2.0, '#e2edf8');
      oval(c, x - 0.5, by - h - 0.8, isGate ? 3.2 : 2.2, 1.2, '#f8fbff');
      oval(c, x, by - h + 1.2, isGate ? 4.0 : 3.0, 1.0, '#96b0ce');
    }

    const sections = [stakes.filter(s => s[0] < 244), stakes.filter(s => s[0] > 264)];
    for (const sec of sections) {
      if (sec.length < 2) continue;
      for (const ryOff of [10, 20]) {
        const pts = [];
        for (const [x, , topY] of sec) pts.push(x, topY + ryOff);
        path(c, pts, '#261b23', 2);
        path(c, pts.map((v, i) => i % 2 ? v - 1 : v), '#7e6660', 1);
      }
      for (let i = 0; i < sec.length - 1; i++) {
        const [x0, by0, y0] = sec[i], [x1, by1, y1] = sec[i + 1];
        line(c, x0 + 2, y0 + 10, x1 - 2, by1 - 2, '#3d2e33', 1);
        line(c, x0 + 2, by0 - 2, x1 - 2, y1 + 10, '#4d3b3f', 1);
        line(c, x0 + 2, y0 + 8, x1 - 2, y1 + 8, '#e8f1fb', 2);
        line(c, x0 + 2, y0 + 10, x1 - 2, y1 + 10, '#96b0ce', 1);
      }
    }

    for (const [nx, ny] of [[220, 272], [290, 278], [330, 282]]) {
      winterTuft(c, r, nx, ny, 14, mossPal, true);
      for (let k = 0; k < 5; k++) {
        const bx = nx + r.I(-5, 5), by = ny - r.I(6, 13);
        rect(c, bx, by, 2, 2, '#c82638');
        dot(c, bx, by, '#ff8e84', 1);
      }
    }
    return c;
  })();

  // 4) Sculpted Song-painting twilight snow hillside, organic snow-swept trail & cohesive winter garden banks (d = 0.06)
  // Soft undulating twilight cerulean-lavender snow values (#486186 -> #dfeaf6) with NO abrupt horizontal white bands!
  const slope = (() => {
    const c = card(), r = createRng(5504);

    for (let x = 72; x <= 888; x++) {
      const u = (x - 72) / 816;
      const crestY = round(252 + sin(u * PI * 1.4 - 0.35) * 10 + cos(u * PI * 2.6) * 3.5 - smooth((u - 0.56) / 0.44) * 12);
      // Soft undulating snow swells (no sharp step discontinuity!)
      const swell1 = 304 + sin(u * PI * 1.85 + 0.45) * 15 + cos(u * PI * 3.1) * 4;
      const swell2 = 374 + sin(u * PI * 1.55 - 0.75) * 14 + cos(u * PI * 2.7) * 3.5;

      for (let y = crestY; y <= 446; y++) {
        const ny = (y - crestY) / max(1, 446 - crestY);
        // Smooth silky twilight snow swells calibrated strictly below WebGL2 bloom blow-out threshold
        const wave1 = Math.exp(-((y - swell1) ** 2) / 620) * 0.08;
        const wave2 = Math.exp(-((y - swell2) ** 2) / 640) * 0.08;
        const dip1  = Math.exp(-((y - (swell1 - 24)) ** 2) / 520) * 0.09;
        const dip2  = Math.exp(-((y - (swell2 - 26)) ** 2) / 540) * 0.09;
        const drift = 0.048 * sin(x * 0.032 + y * 0.11) + 0.028 * cos(x * 0.088 - y * 0.07);
        const warmPool = Math.exp(-((x - 404) ** 2) / 54000 - ((y - 310) ** 2) / 4800) * 0.07;
        const plumShade = Math.exp(-((x - 712) ** 2) / 36000 - ((y - 348) ** 2) / 6200) * 0.24;
        const leftShade = Math.exp(-((x - 148) ** 2) / 14000 - ((y - 356) ** 2) / 6800) * 0.16;
        const edgeVignette = clamp((abs(x - 480) - 295) / 135, 0, 1) * 0.15;

        let lum = 0.56 - ny * 0.26 + wave1 + wave2 - dip1 - dip2 + drift + warmPool - plumShade - leftShade - edgeVignette;
        if (y - crestY <= 2) lum += 0.06;

        const b = BAYER4[((y & 3) << 2) + (x & 3)] / 15;
        const shade = lum + (b - 0.5) * 0.11;

        const col = shade > 0.88 ? '#c4dff4'
          : shade > 0.78 ? '#bfd2e8'
          : shade > 0.68 ? '#aac2dd'
          : shade > 0.57 ? '#739bc1'
          : shade > 0.46 ? '#547dab'
          : shade > 0.35 ? '#42638c'
          : shade > 0.24 ? '#324a75'
          : '#3a5275';
        c.fillStyle = col;
        c.fillRect(x, y, 1, 1);
      }
    }

    for(let i=0;i<740;i++){
      const x=r.I(130,830),y=r.I(266,431);
      rect(c,x,y,r.I(1,11),1,r.pick(['#c6e1ff2c','#11224628','#e2eafa29']));
    }
    // 斜照下的松影与雪脊。逆光带从窗前延伸至小径。
    for (let y=263;y<438;y++) {
      const t=(y-263)/175;
      const x=352+104*t+sin(t*9)*14;
      const w=round((42+115*t)*r.R(0.55,1.1));
      rect(c,x-w,y,w*2,1, '#ffdebf25');
      rect(c,x-w*0.6,y,w,1,'#fff0cf23');
    }
    for(const [x,y,w] of [[200,261,112],[283,263,62],[458,282,185],[555,285,173],[692,369,195],[619,386,155]]){
      for(let i=0;i<w;i++){
        const d=i/w, h=round((1-d)*(14+4*sin(i*0.23))+r.R(0,3));
        rect(c,x+i,y+i*0.24,1,h,'#18295548');
        rect(c,x+i,y+i*0.24-1,1,1,'#d6edff77');
      }
    }
    for(let k=0;k<6;k++){
      const x0=r.I(118,650),base=358+k*13;
      for(let i=0;i<205;i++){
        const y=base+sin(i*0.024+k)*8;
        rect(c,x0+i,y,1,1+r.I(0,2),'#f6f2fa6c');
        rect(c,x0+i,y+2,1,round(9*sin(PI*i/205)),'#31487530');
      }
    }
    // Subtle winter-solstice rose-apricot twilight reflection dusting the open snow swells
    for (let i = 0; i < 460; i++) {
      const px = r.I(220, 620), py = r.I(262, 366);
      rect(c, px, py, r.I(5, 18), 1, i % 3 ? '#ffd8b622' : '#f2c0b21a');
    }

    // Organic snow-swept winding mountain footpath along SNOW_PATH (warm packed winter ochre-slate earth + feathered snow edges!)
    for (let u = 0; u <= 1; u += 0.003) {
      const pt = snowAt(u);
      const halfW = 15 + sin(u * PI) * 6 + sin(u * 17) * 2;
      const y0 = round(pt.y - 5), y1 = round(pt.y + 8);
      for (let yy = y0; yy <= y1; yy++) {
        for (let dx = -round(halfW); dx <= round(halfW); dx++) {
          const xx = round(pt.x + dx);
          const dist = hypot(dx / halfW, (yy - pt.y - 1.5) / 6.8);
          if (dist > 1) continue;
          const b = BAYER4[((yy & 3) << 2) + (xx & 3)] / 15;
          const snowDrift = sin(xx * 0.075 + yy * 0.14) * 0.22;
          if (dist + snowDrift > 0.84 && b > 0.48) continue;
          const grain = sin(xx * 0.18 + yy * 0.28) + 0.5 * cos(xx * 0.34 - yy * 0.21) + r.R(-0.35, 0.35);
          // Warm frozen packed-earth path (echoing Vol 1/2 footpaths!) tucked softly into sunken twilight snowbanks
          const col = yy < pt.y - 1.5
            ? (grain > 0.2 ? '#597296' : '#465e82')
            : dist < 0.68
              ? (grain > 0.55 ? '#b69c92' : grain > 0.05 ? '#8e7c82' : grain > -0.45 ? '#706978' : '#58586c')
              : (yy > pt.y + 3 ? '#d4e2f2' : '#859ebc');
          dot(c, xx, yy, col, 1);
        }
      }
    }
    // 9 naturally spaced, varied flat mossy bluestones embedded at key footpath curves (no mechanical row!)
    for (const [u, offY, rw, rh] of [
      [0.08, 1, 9, 3], [0.19, 2, 11, 3.2], [0.31, 0.5, 8, 2.6],
      [0.44, 2, 12, 3.4], [0.57, 1, 9, 2.8], [0.69, 2, 11, 3.2],
      [0.80, 1, 9, 2.8], [0.89, 2, 10, 3.0], [0.96, 1, 8, 2.6]
    ]) {
      const pt = snowAt(u);
      const sx = round(pt.x), sy = round(pt.y + offY);
      oval(c, sx, sy + 1, rw + 1.2, rh + 0.6, '#2f3f58');
      oval(c, sx, sy, rw, rh, '#536884');
      oval(c, sx - 1, sy - 0.5, max(2, rw - 2.5), max(1, rh - 1), '#8096b2');
      dot(c, sx + rw * 0.35, sy - 1, '#d8e6f6', 1);
    }

    // Cohesive back-terrace wooded shrub bank framing the upper hillside (continuous organic clusters, snow-dusted needles!)
    for (let x = 386; x <= 792; x += 18) {
      const by = round(272 + sin(x * 0.025) * 7 + r.I(-3, 3));
      const bw = r.I(18, 28), bh = r.I(10, 16);
      foliage(c, r, x, by, bw, bh, x % 36 === 0 ? snowShrub : pinePal, -0.25, false, 0.34);
    }
    // Left hillside wooded margin curving organically from bamboo fence down around the stone lantern knoll
    for (const [bx, by, bw, bh, pal] of [
      [126, 284, 26, 15, pinePal], [156, 294, 24, 14, snowShrub], [116, 316, 26, 16, pinePal],
      [112, 348, 28, 16, pinePal], [146, 364, 24, 14, pinePal], [186, 372, 22, 13, snowShrub],
      [230, 386, 18, 11, mossPal]
    ]) {
      foliage(c, r, bx, by, bw, bh, pal, -0.25, false, 0.30);
    }
    // Right hillside wooded rockery bank anchoring the monumental ancient red plum tree roots!
    for (const [bx, by, bw, bh, pal] of [
      [784, 288, 28, 16, pinePal], [824, 304, 28, 16, pinePal], [848, 336, 28, 16, snowShrub],
      [636, 366, 24, 13, pinePal], [682, 374, 26, 14, snowShrub], [738, 378, 30, 16, pinePal],
      [796, 382, 30, 16, pinePal], [844, 372, 26, 15, pinePal]
    ]) {
      foliage(c, r, bx, by, bw, bh, pal, -0.30, false, 0.28);
    }

    // Deep plum-canopy ground shadow pooling softly around the ancient plum roots & eastern snowbank
    glow(c, 724, 356, 138, 38, '#1e2e4988');
    glow(c, 616, 336, 82, 24, '#293d5d52');

    // Dramatic mossy Song-painting Taihu frost rockery cradling the plum roots, left lantern knoll & back terrace
    frostRock(c, r, 746, 356, 52, 26, true);
    frostRock(c, r, 682, 364, 34, 18, true);
    frostRock(c, r, 808, 368, 32, 17, true);
    frostRock(c, r, 628, 346, 20, 11, true);
    frostRock(c, r, 466, 282, 26, 13, true);
    frostRock(c, r, 586, 276, 22, 12, true);
    frostRock(c, r, 214, 356, 30, 16, true);
    frostRock(c, r, 152, 346, 24, 14, true);
    frostRock(c, r, 342, 388, 19, 10, true);

    // Winter evergreen & crimson Nandina tufts tucked right around the Taihu rocks
    for (const [nx, ny, h, ber] of [
      [140, 368, 15, true], [238, 388, 13, true], [648, 370, 16, true],
      [714, 378, 15, false], [774, 384, 18, true], [824, 376, 15, true]
    ]) {
      winterTuft(c, r, nx, ny, h, mossPal, ber);
    }

    for(const [x0,y0,n] of [[146,363,19],[376,285,10],[634,387,14],[791,404,13],[434,431,12]]){
      for(let j=0;j<n;j++){
        const x=x0+r.I(-52,53),y=y0+r.I(-9,9);
        foliage(c,r,x,y,13,8,pinePal,.16,false,.32);
        winterTuft(c,r,x,y,r.I(6,16),mossPal,j%2===0);
      }
    }
    // Scattered wild winter grass tufts along path verges & snowbanks
    for (let i = 0; i < 27; i++) {
      const gx = r.I(116, 846), gy = r.I(274, 424);
      const pathY = snowAt(clamp((gx - 184) / 442)).y;
      if (gx > 170 && gx < 644 && abs(gy - pathY) < 17) continue;
      winterTuft(c, r, gx, gy, r.I(7, 13), mossPal, i % 6 === 0);
    }

    // 枝影从根部落到雪上。
    for(const [x,y,w] of [[728,366,154],[702,359,120],[700,366,140],[670,360,95]]){
      for(let k=0;k<w;k++){
        const u=k/w;
        rect(c,x-k,y+sin(k*.05)*4+u*19,2,r.I(2,7),'#141e442b');
      }
    }
    // Vivid fallen crimson plum petals scattered naturally beneath the overhanging plum boughs
    for (let i = 0; i < 71; i++) {
      const px = r.I(418, 826), py = r.I(292, 424);
      const col = r.pick(['#b52034', '#d93b44', '#f06868', '#ffa296']);
      rect(c, px, py, r.I(2, 3), r.I(1, 2), col);
      if (i % 3 === 0) dot(c, px, py + 2, '#496387', 1);
    }
    // Fine sparkling frost glints catching twilight across the snow slope
    for (let i = 0; i < 130; i++) {
      const sx = r.I(120, 840), sy = r.I(260, 434);
      dot(c, sx, sy, i % 4 ? '#ffffff9c' : '#ffe8c682', 1);
    }
    return c;
  })();

  // 5) Monumental Southern-Song ancient gnarled crimson plum tree (d = 0.22) + delicate shakeable snow pockets
  const plumTrunk = card(), plumSnow = card();
  const plumBlossoms = [];
  (() => {
    const r = createRng(5505);

    function sampleLimb(a) {
      const pts = [];
      for (let i = 0; i < a.length; i += 3) pts.push({ x: a[i], y: a[i + 1], w: a[i + 2] });
      const raw = [];
      const cr = (p0, p1, p2, p3, t) => {
        const t2 = t * t, t3 = t2 * t;
        return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
      };
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)];
        const segLen = max(2, round(hypot(p2.x - p1.x, p2.y - p1.y) * 1.35));
        for (let j = 0; j < (i === pts.length - 2 ? segLen + 1 : segLen); j++) {
          const t = j / segLen;
          raw.push({
            X: cr(p0.x, p1.x, p2.x, p3.x, t),
            Y: cr(p0.y, p1.y, p2.y, p3.y, t),
            d: max(0.8, p1.w + (p2.w - p1.w) * t)
          });
        }
      }
      const steps = [];
      for (let i = 0; i < raw.length; i++) {
        const prev = raw[max(0, i - 1)], next = raw[min(raw.length - 1, i + 1)];
        const tx = next.X - prev.X, ty = next.Y - prev.Y, tl = max(0.001, hypot(tx, ty));
        const nx0 = -ty / tl, ny0 = tx / tl;
        const { X, Y, d } = raw[i];
        const sx = 390 - X, sy = 158 - Y, sl = max(1, hypot(sx, sy));
        const dotN = (nx0 * sx + ny0 * sy) / sl;
        const sign = dotN >= 0 ? 1 : -1;
        const horiz = abs(tx) / tl;
        const upY = ny0 < 0 ? ny0 : -ny0;
        const upX = ny0 < 0 ? nx0 : -nx0;
        steps.push({ X, Y, d, nx: sign * nx0, ny: sign * ny0, litAmt: abs(dotN), horiz, upX, upY });
      }
      return steps;
    }

    function drawPlumWood(c, snowC, limbList) {
      const allSteps = [];
      for (const l of limbList) for (const s of sampleLimb(l)) allSteps.push(s);
      // Pass 1: Deep iron-ink silhouette
      for (const { X, Y, d } of allSteps) {
        oval(c, round(X), round(Y), max(1, round(d)), max(1, round(d)), '#140c16');
      }
      // Pass 2: Dark iron-plum bark body
      for (const { X, Y, d, nx, ny } of allSteps) {
        if (d < 1.25) continue;
        oval(c, round(X + nx * d * 0.16), round(Y + ny * d * 0.16), max(1, round(d * 0.78)), max(1, round(d * 0.78)), '#2b1b28');
      }
      // Pass 3: Warm weathered ironwood umber plane
      for (const { X, Y, d, nx, ny } of allSteps) {
        if (d < 2.1) continue;
        oval(c, round(X + nx * d * 0.34), round(Y + ny * d * 0.34), max(1, round(d * 0.50)), max(1, round(d * 0.50)), '#4c3037');
      }
      // Pass 4: Sunlit umber-ochre bark ridge
      for (const { X, Y, d, nx, ny } of allSteps) {
        if (d < 3.5) continue;
        oval(c, round(X + nx * d * 0.52), round(Y + ny * d * 0.52), max(1, round(d * 0.25)), max(1, round(d * 0.25)), '#785050');
      }
      // Pass 5: Broken warm-twilight rim light, ancient furrowed bark grain & turquoise moss lichen
      allSteps.forEach(({ X, Y, d, nx, ny, litAmt, horiz, upX, upY }, n) => {
        if (d >= 1.2 && litAmt > 0.24 && (n % 2 === 0 || d > 4) && r.rand() < 0.74) {
          dot(c, round(X + nx * (d - 0.5)), round(Y + ny * (d - 0.5)), d > 5 ? '#c69888' : '#a87d76', 1);
          if (d > 6 && n % 5 === 0) dot(c, round(X + nx * (d - 1.3)), round(Y + ny * (d - 1.3)), '#ecc8b0', 1);
        }
        if (d > 4.4 && n % 4 === 0) {
          const bx = round(X - nx * d * 0.24 + r.R(-1, 1)), by = round(Y - ny * d * 0.24);
          rect(c, bx, by, 1, r.I(2, 5), '#100914c4');
          if (r.rand() < 0.34) rect(c, bx + round(nx * 2), by, 2, 2, r.pick(['#466964', '#638878', '#355254']));
        }
        // Delicate, broken snow pockets perched strictly on upper horizontal branch ridges (never a thick white pipe!)
        const pocket = sin(n * 0.21) + cos(n * 0.08);
        if (d >= 1.6 && Y < 285 && horiz > 0.52 && pocket > -0.15 && n % 3 === 0) {
          const sx = round(X + upX * (d * 0.84)), sy = round(Y + upY * (d * 0.84));
          const sw = max(1.4, min(5.5, d * 0.55)), sh = max(1.0, min(2.6, d * 0.26));
          oval(snowC, sx, sy + 0.8, sw, sh, '#8ea7c6');
          oval(snowC, sx, sy, sw * 0.9, sh * 0.82, '#dbe8f6');
          if (d > 3.2) dot(snowC, sx - 0.5, sy - 0.6, '#f8fbff', 1);
        }
      });
    }

    const crowns = [
      [386, 166, 28, 16], [426, 152, 36, 20], [472, 146, 40, 22], [520, 146, 46, 23],
      [568, 158, 46, 24], [622, 174, 44, 23], [676, 188, 40, 22], [730, 184, 36, 20],
      [782, 192, 38, 21], [826, 182, 28, 16], [462, 108, 32, 17], [516, 100, 40, 20],
      [572, 112, 44, 21], [626, 130, 40, 20], [678, 148, 36, 19], [728, 140, 32, 17],
      [482, 210, 30, 16], [534, 218, 36, 18], [588, 212, 32, 17], [650, 228, 28, 15],
      [414, 122, 26, 15], [556, 86, 30, 15],  [798, 234, 26, 15], [752, 160, 28, 16]
    ];

    // Pass A: Deep back-shadow crimson blossom clusters behind the ancient wood
    for (const [x, y, w, h] of crowns) {
      foliage(plumTrunk, r, x + 3, y + 7, w * 0.84, h * 0.72, plumDeep, -0.88, true);
    }

    // Pass B: Calligraphic gnarled iron-bark trunk, sweeping horizontal boughs & upward-shooting plum sprigs
    const limbs = [
      [754, 356, 19.5, 728, 322, 16.2, 728, 289, 13.4, 716, 260, 12.4, 684, 222, 9.8, 628, 184, 7.0, 560, 158, 5.2, 490, 148, 3.6, 426, 154, 2.2, 378, 166, 1.0],
      // Curving gnarled root buttresses hugging the Taihu rock mound naturally
      [752, 346, 11.2, 734, 356, 7.2, 712, 361, 3.8, 694, 366, 1.6],
      [756, 348, 10.4, 774, 357, 6.4, 796, 362, 3.2, 812, 368, 1.4],
      [746, 350, 7.6, 738, 364, 4.4, 724, 372, 1.6],
      // Secondary soaring upper bough
      [682, 222, 7.8, 646, 174, 6.0, 602, 130, 4.4, 548, 104, 3.1, 496, 102, 2.0, 452, 112, 1.0],
      // Right counter-balancing bough
      [720, 264, 7.4, 756, 226, 5.4, 796, 198, 3.6, 832, 182, 2.0, 850, 176, 1.0],
      // Lower graceful weeping bough dipping toward the snow path
      [646, 194, 5.2, 596, 210, 3.8, 542, 220, 2.6, 492, 214, 1.7, 460, 206, 0.9],
      // Calligraphic sharp-angled plum sub-twigs ("铁画银钩")
      [560, 158, 3.4, 530, 130, 2.3, 496, 114, 1.5, 462, 106, 0.9],
      [490, 148, 2.8, 456, 128, 1.9, 422, 122, 1.3, 396, 126, 0.85],
      [444, 152, 2.3, 412, 176, 1.6, 384, 188, 0.9],
      [602, 130, 3.1, 584, 98, 2.1, 560, 84, 1.3, 538, 80, 0.85],
      [646, 174, 3.4, 678, 146, 2.4, 712, 132, 1.6, 742, 128, 0.9],
      [684, 222, 3.6, 720, 190, 2.5, 754, 162, 1.6, 778, 148, 0.9],
      [596, 210, 2.6, 574, 234, 1.8, 544, 244, 0.95],
      [756, 226, 3.0, 784, 240, 2.0, 814, 234, 1.0],
      [656, 204, 2.6, 650, 228, 1.8, 636, 240, 0.9],
      [524, 102, 2.1, 494, 86, 1.4, 464, 86, 0.85]
    ];
    drawPlumWood(plumTrunk, plumSnow, limbs);
    for(let j=0;j<14;j++){
      const a=limbs[0], points=[];
      for (const {X,Y,d,nx,ny} of sampleLimb(a)){
        const k=(j/7-1+.12*sin(Y*.1+j)+.05*sin(X*.4))*d*.84;
        if(Y>196)points.push(X+nx*k,Y+ny*k);
      }
      for(let b=0;b<points.length-4;b+=4)if(r.rand()>.23){
        line(plumTrunk,points[b],points[b+1],points[b+4]+r.I(-1,1),points[b+5],['#150f2166','#b7765330','#e9a4633d','#21132280'][j%4]);
      }
    }

    for(let j=0;j<156;j++){
      const a=r.R(0,1),x=725+26*a*a+r.R(-12,9),y=275+a*75;
      rect(plumTrunk,x,y,j%2+1,r.I(2,7),r.pick(['#866054','#462432','#261e32','#5a3b3c','#412339']));
    }
    // Anchor the tree roots organically into mossy stones, winter sedges & fallen petals so toes never float on snow
    frostRock(plumTrunk, r, 718, 368, 20, 10, true);
    frostRock(plumTrunk, r, 786, 370, 18, 9, true);
    for (let i = 0; i < 16; i++) {
      winterTuft(plumTrunk, r, r.I(692, 812), r.I(362, 374), r.I(8, 15), mossPal, i % 4 === 0);
    }

    // Pass C: Rich multi-tone pixel-art crimson plum clusters with slender interior twigs & twilight translucency
    for (const [x, y, w, h] of crowns) {
      const cnt = round(w * 0.16);
      for (let j = 0; j < cnt; j++) {
        const a = r.R(0, tau), l = sqrt(r.rand());
        const u = x + cos(a) * w * l, v = y + sin(a) * h * l;
        if (j % 3 === 1) path(plumTrunk, [x, y + 4, u - 5, v + 3, u + 4, v - 2], '#291524');
        const useLit = v < y - 3 || x < 565;
        foliage(plumTrunk, r, u, v, r.I(5, 12), r.I(3, 8), useLit ? plumLit : plumDeep, clamp((y - v) / 18, -0.8, 0.95), true);
      }
    }

    // Pass D: Crisp hero 5-petal crimson plum blossoms & delicate snow wisps atop upper blossom crowns
    for (const [cx, cy, spread] of [
      [392, 164, 18], [438, 148, 22], [488, 142, 24], [540, 150, 26], [596, 168, 26],
      [656, 184, 24], [516, 102, 24], [574, 110, 24], [632, 132, 22], [692, 144, 22],
      [748, 178, 22], [802, 188, 20], [492, 212, 20], [548, 220, 22], [418, 124, 16], [558, 86, 16]
    ]) {
      for (let k = 0; k < 3; k++) {
        const bx = cx + r.R(-spread * 0.72, spread * 0.72);
        const by = cy + r.R(-spread * 0.55, spread * 0.55);
        const br = r.R(3.6, 5.8);
        snowPlumFlower(plumTrunk, bx, by, br, bx < 560 ? 0.35 : 0.14, r.R(0, tau));
        plumBlossoms.push([bx, by, br]);
      }
      if (cy < 185) {
        // Broken pixel snow flecks perched lightly atop select upper blossom crowns (no oval blobs!)
        for (let s = 0; s < 14; s++) {
          const sx = cx + r.R(-spread * 0.55, spread * 0.55);
          const sy = cy - spread * 0.36 + r.R(-3, 2);
          rect(plumSnow, sx, sy, r.I(2, 4), r.I(1, 2), s % 3 ? '#e8f1fb' : '#a9c1dc');
        }
      }
    }

    // Airy scattered crimson & warm-peach petal flecks softening outer canopy edges
    for (let i = 0; i < 76; i++) {
      const [x, y, w, h] = r.pick(crowns);
      dot(plumTrunk, x + r.R(-1.25, 1.25) * w, y + r.R(-1.2, 1.35) * h, r.pick(['#e84f56', '#ff9b8e', '#ffd4b8', '#c2293a']), r.I(1, 2));
    }

    // 小枝高低有别，雪铺在花冠的迎风面。
    for(const [x,y,w,h] of crowns){
      for(let j=0;j<3;j++){
        const u=x+r.R(-1,1)*w,v=y-r.R(.65,1.28)*h;
        path(plumTrunk,[x,y,u-6,v+4,u,v,u+6,v-1],'#3c1429');
        snowPlumFlower(plumTrunk,u,v,r.I(2,5),.5,j);
        for(let q=-10;q<10;q++){
          const sy=v+3+q*.14-1.3*cos(q*.42),z=round(4*(1-abs(q)/10))+r.I(0,1);
          rect(plumSnow,u+q,sy,1,z+2,'#789aba');
          rect(plumSnow,u+q,sy,1,z,'#e3f0f8');
        }
      }
    }
    // Subtle warm twilight horizon rim wash clipped strictly to the sunward side of the plum canopy
    plumTrunk.save();
    plumTrunk.globalCompositeOperation = 'source-atop';
    glow(plumTrunk, 466, 148, 132, 78, '#ffb88644');
    glow(plumTrunk, 560, 212, 86, 58, '#ffa2742a');
    plumTrunk.restore();
  })();

  // 6) Sculpted mossy granite Song-garden stone lantern (青石雪见灯笼) on left-foreground knoll (x = 282, y = 376, d = 0.34)
  const lanternBase = card(), lanternSnow = card();
  (() => {
    const r = createRng(5507);
    const lx = 282, ly = 376;
    frostRock(lanternBase, r, lx - 18, ly + 18, 14, 8, true);
    winterTuft(lanternBase, r, lx + 14, ly + 19, 12, mossPal, true);
    oval(lanternBase, lx + 5, ly + 20, 20, 5.5, '#2b3e5a94');
    poly(lanternBase, [lx - 15, ly + 20, lx - 11, ly + 12, lx + 11, ly + 12, lx + 15, ly + 20], '#253144');
    poly(lanternBase, [lx - 13, ly + 19, lx - 9, ly + 13, lx + 5, ly + 13, lx + 7, ly + 19], '#495a73');
    rect(lanternBase, lx - 10, ly + 11, 20, 3, '#6b7f9a');
    rect(lanternBase, lx - 10, ly + 11, 13, 1, '#9fb5cf');
    rect(lanternBase, lx - 5, ly - 1, 10, 12, '#344359');
    rect(lanternBase, lx - 5, ly - 1, 4, 12, '#5c6f89');
    rect(lanternBase, lx - 4, ly - 1, 2, 12, '#8095b0');
    dot(lanternBase, lx + 2, ly + 5, '#4c6d66', 2);
    poly(lanternBase, [lx - 11, ly - 1, lx - 8, ly - 5, lx + 8, ly - 5, lx + 11, ly - 1], '#39485f');
    rect(lanternBase, lx - 10, ly - 3, 14, 2, '#7d92ad');
    rect(lanternBase, lx - 9, ly - 16, 18, 12, '#2a364a');
    rect(lanternBase, lx - 9, ly - 16, 4, 12, '#5c6f89');
    rect(lanternBase, lx - 5, ly - 14, 10, 9, '#1b1d28');
    // Subtle cozy dormant candle ember inside firebox even before the user taps to ignite full glow!
    rect(lanternBase, lx - 4, ly - 12, 8, 6, '#5c3d2d');
    rect(lanternBase, lx - 2, ly - 11, 4, 4, '#c47c3e');
    dot(lanternBase, lx, ly - 10, '#ffd888', 1);
    rect(lanternBase, lx - 1, ly - 14, 2, 9, '#4e6078');
    rect(lanternBase, lx - 5, ly - 10, 10, 1, '#4e6078');
    poly(lanternBase, [lx - 19, ly - 15, lx - 15, ly - 19, lx - 8, ly - 24, lx + 8, ly - 24, lx + 15, ly - 19, lx + 19, ly - 15], '#2a374b');
    poly(lanternBase, [lx - 17, ly - 16, lx - 13, ly - 19, lx - 6, ly - 23, lx + 4, ly - 23, lx + 8, ly - 19, lx + 9, ly - 16], '#586c87');
    line(lanternBase, lx - 19, ly - 15, lx + 19, ly - 15, '#1b2434', 1);
    line(lanternBase, lx - 16, ly - 17, lx - 7, ly - 23, '#97aec9', 1);
    oval(lanternBase, lx, ly - 26, 3.6, 3.0, '#6a7f9b');
    dot(lanternBase, lx - 1, ly - 27, '#b8cde4', 1);

    // Sculpted layered snow hat resting naturally over the wide stone eaves
    for (let sx = lx - 15; sx <= lx + 15; sx++) {
      const u = (sx - (lx - 15)) / 30;
      const arch = sin(u * PI);
      const sy = round(ly - 17.5 - arch * 6.5);
      const h = max(2, round(2 + arch * 3.8));
      rect(lanternSnow, sx, sy, 1, h, '#d6e5f5');
      rect(lanternSnow, sx, sy, 1, max(1, floor(h * 0.5)), '#f5f9fe');
      dot(lanternSnow, sx, sy + h, '#8ea7c6', 1);
    }
  })();

  // 7) Richly framed foreground snow banks, frost-capped Taihu rocks, winter shrubs & fallen crimson petals (d = 0.44)
  const front = (() => {
    const c = card(), r = createRng(5506);
    for (let x = 84; x <= 876; x++) {
      const distCenter = abs(x - 480);
      if (distCenter < 185) continue;
      const f = clamp((distCenter - 185) / 210);
      const topY = round(436 - f * 26 - sin(x * 0.06) * 4);
      for (let y = topY; y <= 446; y++) {
        const g = clamp((y - topY) / max(1, 446 - topY));
        const col = g < 0.22 ? '#d6e4f4' : g < 0.52 ? '#98b2d2' : g < 0.8 ? '#6480a6' : '#3e567a';
        c.fillStyle = col;
        c.fillRect(x, y, 1, 1);
      }
    }

    for (const [fx, fy, fw, fh, pal] of [
      [112, 424, 30, 17, pinePal], [156, 430, 28, 15, snowShrub], [202, 434, 24, 13, pinePal],
      [744, 432, 26, 14, pinePal], [792, 426, 30, 16, snowShrub], [842, 422, 30, 17, pinePal]
    ]) {
      foliage(c, r, fx, fy, fw, fh, pal, -0.45, false, 0.34);
    }

    frostRock(c, r, 138, 432, 26, 13, true);
    frostRock(c, r, 238, 438, 18, 9, true);
    frostRock(c, r, 728, 436, 22, 11, true);
    frostRock(c, r, 822, 430, 28, 14, true);

    for (const [gx, gy, ber] of [
      [104, 428, true], [168, 434, false], [218, 438, true], [268, 440, false],
      [700, 440, false], [758, 436, true], [804, 432, false], [852, 426, true]
    ]) {
      winterTuft(c, r, gx, gy, r.I(14, 24), mossPal, ber);
    }

    for (let i = 0; i < 32; i++) {
      const px = i < 14 ? r.I(106, 286) : r.I(674, 852);
      const py = r.I(416, 440);
      rect(c, px, py, r.I(2, 3), 2, i % 3 ? '#cf3442' : '#f07272');
      if (i % 2 === 0) dot(c, px, py + 2, '#3d5476', 1);
    }
    // 近处探进来的梅枝，与右上方老梅形成对角。
    for(const branch of [
      [84,436,131,402,177,399,214,382,244,377],
      [126,408,141,377,137,358,153,339],
      [144,383,174,360,201,354],
      [171,400,197,411,239,407,263,414],
      [209,385,214,367,224,361]
    ]){
      for(let i=2;i<branch.length;i+=2){
        const [x,y,u,v]=branch.slice(i-2,i+2);
        const w=max(1,(branch.length-i)*(branch[0]===84?1:0.56));
        line(c,x,y,u,v,'#24182e',round(w)+1);
        line(c,x,y-1,u,v-1,'#794053',max(1,round(w/2)));
        for(let j=0;j<30;j++){
          const t=r.rand(),a=x+(u-x)*t,b=y+(v-y)*t-w/2;
          if(j%2)rect(c,a,b,3,2,'#cedff6');
          if(j%7===0)oval(c,a,b-r.I(1,5),2,3,'#a82244');
        }
        snowPlumFlower(c,u,v,r.I(5,10),0.48,r.R(0,tau));
        snowPlumFlower(c,u-9,v+6,5,0.22,r.R(0,tau));
      }
    }
    for(const side of [-1,1])for(let j=0;j<22;j++){
      const x=480+side*r.I(210,380),y=r.I(413,433);
      foliage(c,r,x,y,r.I(8,22),r.I(6,17),pinePal,-.1,false,.33);
      if(j%2)winterTuft(c,r,x,y,r.I(11,28),mossPal,true);
    }
    return c;
  })();

  const crowns = [
    [540, 156, 158, 62],
    [668, 185, 114, 68],
    [568, 114, 122, 44],
    [780, 194, 72, 48]
  ];

  return { sky, westPine, farRidge, fence, slope, plumTrunk, plumSnow, lanternBase, lanternSnow, front, plumBlossoms, crowns };
}
