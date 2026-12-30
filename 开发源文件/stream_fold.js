'use strict';
// 卷三《浣花春晓》真折页立体书引擎（对齐卷一 star_fold.js 与卷四 lantern_fold.js）。
// 每片景物围绕自身原画地脚折线旋转竖起，完全由开卷进度 opening (0..1) 决定；
// 展开、收卷研习与跳过片头均可逐帧可逆回折，且折起途中向卷面投下纸景微影。
function createStreamFolds(specs, X, Y, depth) {
  const byName = new Map(), hinges = [], identity = [1, 0, 0, 1, 0, 0];

  function join(id, spec) {
    const [u0, v0, u1, v1] = spec.axis;
    const x0 = X(u0), y0 = Y(v0), x1 = X(u1), y1 = Y(v1);
    const m = abs(x1 - x0) < 1e-4 ? 0 : (y1 - y0) / (x1 - x0);
    const q = y0 - m * x0;
    const [start, end, lean] = spec.fold;
    const terrain = !!spec.terrain;
    const d = spec.id === 'farBambooC' ? -1.16 : undefined;
    const h = { id, m, q, axis: spec.axis, start, end, lean, terrain, d, local: identity, s: 0, cos: 1 };
    hinges.push(h);
    byName.set(id, h);
    return h;
  }

  for (const [id, spec] of Object.entries(specs)) {
    if (spec.axis && spec.fold) join(id, spec);
  }

  function update(opening) {
    for (const h of hinges) {
      const t = clamp((opening - h.start) / (h.end - h.start));
      if (t >= 1) {
        h.local = identity; h.s = 1; h.cos = 0;
        continue;
      }
      if (t <= 0) {
        h.local = identity; h.s = 0; h.cos = 1;
        continue;
      }
      const angle = PI * .5 * (t * .58 + smooth(t) * .42);
      h.s = sin(angle);
      h.cos = cos(angle);
      // 沿斜折线切向与法向分解正交投影：折线上所有脚点全程固定不动！
      const { m, q } = h;
      const u = (m * (1 - h.s) + h.lean * h.cos) / (1 + m * m);
      const v = h.s - 1 + m * u;
      h.local = [1 - m * u, -m * v, u, 1 + v, -q * u, -q * v];
    }
  }

  function axisDepth(h, x, y = h.m * x + h.q) {
    if (h.terrain) return depth(y);
    if (h.d !== undefined) return h.d;
    return depth(h.m * x + h.q);
  }

  function project(c, key, point, paint) {
    const h = byName.get(key);
    if (!h || h.s < .002) return;
    c.save();
    if (h.terrain) {
      // 贴卷地形严格采用与溪水完全一致的无截断卷面基底矩阵，±15° 极速拖动时与左右卷杆严丝合缝！
      const [a, b] = point(480, STREAM_BACK, -1);
      const [r, g] = point(580, STREAM_BACK, -1);
      const [j, k] = point(480, STREAM_FRONT, 1);
      const span = STREAM_FRONT - STREAM_BACK;
      c.transform((r - a) / 100, (g - b) / 100, (j - a) / span, (k - b) / span, a, b);
      c.translate(-480, -STREAM_BACK);
    } else {
      const d = axisDepth(h, 480, 0);
      const [x, y] = point(480, 0, d);
      const [r, b] = point(580, 0, d);
      c.transform((r - x) / 100, (b - y) / 100, 0, 1, x, y);
      c.translate(-480, 0);
    }
    if (h.local !== identity) c.transform(...h.local);
    c.globalAlpha *= min(1, h.s * 4.8);
    paint(c, h);
    c.restore();
  }

  // 返回绑定在某件景片上的发光点/花枝点在折起过程中的实时坐标，避免光晕比灯笼早升起。
  function pin(id, x, y, point) {
    const h = byName.get(id);
    if (!h) return [...point(x, y, depth(y)), 1];
    const [a, b, c, d, e, f] = h.local;
    const u = a * x + c * y + e, v = b * x + d * y + f;
    return [...point(u, v, axisDepth(h, u, v)), h.s];
  }

  function snapshot() {
    return hinges.map(h => ({ id: h.id, start: h.start, end: h.end, s: h.s }));
  }

  return { update, project, pin, axisDepth, byName, hinges, snapshot };
}
