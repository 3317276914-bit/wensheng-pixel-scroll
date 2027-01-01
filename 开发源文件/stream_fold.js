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
    const [ru0, rv0, ru1, rv1] = spec.rail || spec.axis;
    const rx0 = X(ru0), ry0 = Y(rv0), rx1 = X(ru1), ry1 = Y(rv1);
    const [start, end, lean] = spec.fold;
    const terrain = !!spec.terrain;
    const dFixed = id === 'farBambooC' ? -1.04 : undefined;
    const d0 = dFixed !== undefined ? dFixed : depth(ry0);
    const d1 = dFixed !== undefined ? dFixed : depth(ry1);
    const oblique = !terrain && abs(rx1 - rx0) > 1e-2 && abs(d1 - d0) > 1e-4;
    const h = {
      id, m, q, rx0, ry0, rx1, ry1, d0, d1, oblique,
      axis: spec.axis, start, end, lean, terrain, d: dFixed,
      local: identity, s: 0, cos: 1
    };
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
    } else if (h.oblique) {
      // 真实斜轨双端景深投影（对齐卷四 lantern_fold.js）：
      // 拱桥、竹亭、飞瀑、浣锦台与老树两端地脚各自按真实深度投影，±15° 倾斜绝不滑脱双岸！
      const [px0, py0] = point(h.rx0, 0, h.d0);
      const [px1, py1] = point(h.rx1, 0, h.d1);
      const u = (px1 - px0) / (h.rx1 - h.rx0);
      const v = (py1 - py0) / (h.rx1 - h.rx0);
      c.transform(u, v, 0, 1, px0 - u * h.rx0, py0 - v * h.rx0);
    } else {
      const d = h.d0;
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

  // 返回绑定在某件景片上的发光点/花枝点/浣锦红丝起点在折起与倾斜过程中的精确屏幕坐标（与 project() 同矩阵，零错位！）
  function pin(id, x, y, point) {
    const h = byName.get(id);
    if (!h) return [...point(x, y, depth(y)), 1];
    const [a, b, c, d, e, f] = h.local;
    const qx = a * x + c * y + e, qy = b * x + d * y + f;
    if (h.terrain) {
      const [ax, ay] = point(480, STREAM_BACK, -1);
      const [rx, ry] = point(580, STREAM_BACK, -1);
      const [jx, jy] = point(480, STREAM_FRONT, 1);
      const span = STREAM_FRONT - STREAM_BACK;
      const dx = qx - 480, dy = qy - STREAM_BACK;
      return [ax + (rx - ax) / 100 * dx + (jx - ax) / span * dy, ay + (ry - ay) / 100 * dx + (jy - ay) / span * dy, h.s];
    }
    if (h.oblique) {
      const [px0, py0] = point(h.rx0, 0, h.d0);
      const [px1, py1] = point(h.rx1, 0, h.d1);
      const u = (px1 - px0) / (h.rx1 - h.rx0);
      const v = (py1 - py0) / (h.rx1 - h.rx0);
      return [px0 + u * (qx - h.rx0), py0 + v * (qx - h.rx0) + qy, h.s];
    }
    return [...point(qx, qy, h.d0), h.s];
  }

  function snapshot() {
    return hinges.map(h => ({ id: h.id, start: h.start, end: h.end, s: h.s }));
  }

  return { update, project, pin, axisDepth, byName, hinges, snapshot };
}
