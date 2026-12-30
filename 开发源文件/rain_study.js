'use strict';
// 卷六《锦城听雨》四栏研习案。轻观与深读共用 RAIN_MOTIFS，取色只读原图 5×5 均值。
function createRainStudy(drawer, overlay, image, onColorChange) {
  const motifs = RAIN_MOTIFS, hues = RAIN_HUES;
  const find = selector => drawer.querySelector(selector);
  const markup = `
    <div class="v-head">
      <div><div class="v-kicker">纹生 · 卷六研习案</div><h2>晚清三绝之雨丝锦</h2></div>
      <button type="button" class="v-close" id="vis-close" aria-label="收起研习案，重回雨院">✕</button>
    </div>
    <div class="v-modebar">
      <div class="v-tabs" role="tablist" aria-label="研习四栏">
        ${['观锦', '析纹', '识色', '寻意'].map((title, i) =>
          '<button type="button" class="v-tab' + (i ? '' : ' on') + '" role="tab" aria-selected="' + (!i) + '" data-tab="' + ['guan', 'xi', 'se', 'yi'][i] + '">' + title + '</button>').join('')}
      </div>
      <button type="button" class="v-stage-toggle" id="vis-mode-btn">留景对照</button>
    </div>
    <section class="v-panel on" data-panel="guan">
      <div class="v-meta"><span>二重纬 · 八枚缎地纬浮花</span><span>晚清蜀锦三绝</span></div>
      <p class="v-inscription">${RAIN_VERSE}</p>
      <p class="g-copy">先看竖向排列的玫红、墨翠与绛红彩条，再把目光移到彩条与素白条的交界处：无数细密白经与彩经逐根交错递减，织出宛如细雨垂丝的柔和晕裥，其上再以素白纬线浮出清雅秋菊。</p>
      <div class="g-compare">
        <div><em>院中</em>挑檐细雨，彩帘映菊</div><span>↔</span><div><em>锦上</em>白经雨丝，缎地浮花</div>
      </div>
      <button class="v-return" id="g-look" type="button">贴近细看白经雨丝过渡　→</button>
      <div class="g-credits">
        <p>图版据成都博物馆 <a target="_blank" rel="noopener noreferrer" href="https://www.cdmuseum.com/xinwen/202011/1995.html">《蜀锦传承2000多年的秘密》</a>（2018 年 3 月 2 日），原图注为「晚清三绝之雨丝锦」。清末「月华、雨丝、方方」并称晚清蜀锦三绝。</p>
        <p>图版展示成都博物馆刊载织物照片。青瓦挑檐、粉墙漏窗、翠竹、石盂水洼与卷边均为本作绘制。</p>
      </div>
    </section>
    <section class="v-panel" data-panel="xi">
      <div class="v-motifs" role="group" aria-label="纹样局部">${motifs.map((m, i) =>
        '<button type="button" class="v-motif' + (i ? '' : ' on') + '" data-motif="' + m.id + '" aria-pressed="' + (!i) + '" aria-label="' + m.name + '" aria-controls="g-detail">' + m.tag + '</button>').join('')}</div>
      <div id="g-detail">
        <div class="g-lens">
          <canvas width="620" height="330" aria-label="雨丝锦图版局部放大" role="img"></canvas>
          <div><span id="g-caption"></span><button id="g-bright" type="button" aria-pressed="false">辅助提亮</button></div>
        </div>
        <p id="g-reading" class="g-copy" aria-live="polite"></p>
      </div>
    </section>
    <section class="v-panel" data-panel="se">
      <h3 class="g-title">从彩条晕裥到雨院夜色</h3>
      <div id="g-swatch">
        <canvas width="620" height="288" role="img" aria-label="左为图版局部和取色点，右为选中的画卷用色"></canvas>
        <div class="s-dye-row">${hues.map((h, i) => '<button type="button" data-dye="' + i + '" aria-pressed="' + (!i) + '"><i style="background:' + h.hex + '"></i>' + h.name + '</button>').join('')}</div>
        <p id="g-dye-note" class="g-copy" aria-live="polite"></p>
      </div>
      <p class="g-copy">切换四枚色签，看看彩条晕裥与素白纬花在川西雨院里的对应。点「留景对照」可看景中呼应部位。</p>
      <p class="v-note">左侧读数取自原图圆心周围 5 × 5 像素的 RGB 均值，右侧为画卷配色。图版受拍摄与显示影响，不能据此确定织物的实际染色。</p>
    </section>
    <section class="v-panel" data-panel="yi">
      <div class="v-quiz">
        <div class="v-quiz-q">雨丝锦彩条交界处的「细雨渐变」是怎么织出来的？</div>
        <div class="v-quiz-actions">
          <button type="button" class="v-quiz-btn" data-ans="dye">织成白布后再手工晕染</button>
          <button type="button" class="v-quiz-btn" data-ans="warp">按比例交错排列白经与彩经</button>
        </div>
        <div class="v-quiz-ans" hidden id="vis-quiz-ans" aria-live="polite"></div>
      </div>
      <div class="v-split">
        <div class="v-card fact"><h3>锦上所见</h3><p>属「彩条晕裥锦」系，采用二重纬、八枚缎地纬浮花结构。装造时严格调控不同颜色经线的根数比例，让彩经与白经在交界处渐次递减，形成纵向「雨丝」过渡。</p></div>
        <div class="v-card art"><h3>画中想象</h3><p>我们取川西青瓦挑檐望雨的视角：荷缸接雨，花窗推开，灯舟如梭。檐外的竖雨是经，舟后的水线是纬，白菊在庭院倒影里跨过几道彩条。拨过檐下的雨珠，宫、商、角、徵、羽五音各自落入水中，点莲花可重听刚才的节奏。</p></div>
      </div>
      <p class="g-collected">卷六《锦城听雨》已入锦谱</p>
    </section>
    <div class="v-foot v-foot-split">
      <button class="v-return v-return-sub" id="vis-light" type="button">回到锦面</button>
      <button class="v-return" id="vis-return" type="button">重回雨院</button>
    </div>`;

  let current = motifs[0], mode = 'artifact', tab = 'guan', showRain = false, dye = 0;
  let lastLayout = '', rings = [];

  function lens() {
    const el = find('.g-lens canvas');
    if (!el || !image?.naturalWidth) return;
    const c = el.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(image, ...current.crop, 0, 0, el.width, el.height);
    el.setAttribute('aria-label', '雨丝锦图版局部，' + current.name);
    find('#g-caption').textContent = current.name + ' · 图版局部';
    find('#g-reading').textContent = current.desc;
  }

  // Exact verified 5x5 RGB sample centers on RAIN_PHOTO (576x385)
  const picks = [[62, 168], [236, 166], [170, 148], [436, 84]];

  function colorKey(index) {
    dye = index;
    const canvas = find('#g-swatch canvas');
    if (!canvas || !image?.naturalWidth) return;
    const c = canvas.getContext('2d'), h = hues[index];
    const [x, y] = picks[index], sample = sheet(5, 5);
    sample.drawImage(image, x - 2, y - 2, 5, 5, 0, 0, 5, 5);
    const pix = sample.getImageData(0, 0, 5, 5).data;
    const hex = '#' + [0, 1, 2].map(ch => {
      let total = 0;
      for (let k = ch; k < pix.length; k += 4) total += pix[k];
      return round(total / 25).toString(16).padStart(2, '0');
    }).join('');
    c.save(); c.scale(2, 2);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    rect(c, 0, 0, 310, 144, '#0f1d28');
    const sx0 = clamp(x - 76, 0, 576 - 152), sy0 = clamp(y - 53, 0, 385 - 106);
    c.drawImage(image, sx0, sy0, 152, 106, 0, 0, 156, 109.2);
    const px = (x - sx0) / 152 * 156, py = (y - sy0) / 106 * 109.2;
    for (const [r, col] of [[8, '#0c141a'], [7, '#fff7ce']]) {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.arc(px, py, r, 0, tau); c.stroke();
    }
    c.save(); c.beginPath(); c.rect(159, 0, 151, 109); c.clip();
    rect(c, 159, 0, 151, 109, h.hex);
    if (index === 0) {
      // Proportional carmine-to-white rain-warp transition diagram!
      for (let i = 0; i < 64; i++) {
        const u = i / 63;
        if (sin(i * 1.9) * 0.5 + 0.5 < u) rect(c, 174 + i * 2, 12, 1, 86, '#f6e8ec');
      }
    } else if (index === 1) {
      // Emerald bamboo + rain streaks
      for (let i = 0; i < 5; i++) rect(c, 186 + i * 22, 12, 3, 86, '#0d362a');
      for (let i = 0; i < 24; i++) rect(c, 170 + i * 6, 10 + (i * 17) % 50, 1, 28, '#bcece088');
    } else if (index === 2) {
      rect(c, 159, 0, 151, 109, '#193545');
      rainChrysanthemum(c, 234, 55, 24, 0.35, false);
    } else {
      for (let i = 0; i < 10; i++) {
        rect(c, 166 + i * 14, 14, 11, 82, i % 2 ? '#4d191d' : '#853336');
        rect(c, 168 + i * 14, 14, 2, 82, '#c8807a44');
      }
    }
    c.restore();
    rect(c, 4, 119, 17, 17, hex); rect(c, 164, 119, 17, 17, h.hex);
    c.fillStyle = '#f2e8d2'; c.font = '12px -apple-system,"PingFang SC",sans-serif';
    c.fillText('图版  ' + hex.toUpperCase(), 28, 132); c.fillText('画卷  ' + h.hex.toUpperCase(), 188, 132);
    c.restore();
    find('#g-dye-note').textContent = h.note;
    for (const b of drawer.querySelectorAll('[data-dye]')) b.setAttribute('aria-pressed', String(+b.dataset.dye === index));
    onColorChange?.(tab === 'se' ? index : -1);
  }

  function bind(selectTab, setMode) {
    find('#g-look').onclick = () => {
      selectTab('xi');
      find('[data-motif="rain"]').click();
      find('.v-motif.on').focus({ preventScroll: true });
    };
    find('#g-bright').onclick = e => {
      const on = find('.g-lens canvas').classList.toggle('brighter');
      e.currentTarget.setAttribute('aria-pressed', String(on));
      e.currentTarget.textContent = on ? '还原亮度' : '辅助提亮';
    };
    drawer.querySelectorAll('[data-dye]').forEach(b => b.onclick = () => colorKey(+b.dataset.dye));
    if (!image.complete) image.addEventListener('load', () => { if (tab === 'xi') lens(); if (tab === 'se') colorKey(dye); }, { once: true });
    drawer.querySelectorAll('.v-quiz-btn').forEach(b => b.onclick = () => {
      const ok = b.dataset.ans === 'warp', ans = find('#vis-quiz-ans');
      ans.hidden = false;
      ans.textContent = ok
        ? '答对了。织造前就按比例排好白经与彩经根数，在交界处渐次过渡成竖向「雨丝」。'
        : '雨丝锦的渐变不是染出来的，而是装造时按比例交错排列白经与彩经织出来的。看图上两个竖圈。';
      showRain = true;
      setMode('artifact');
    });
  }

  function render(nextMode, nextTab, motifId) {
    mode = nextMode; tab = nextTab; lastLayout = '';
    current = motifs.find(m => m.id === motifId) || motifs[0];
    for (const b of drawer.querySelectorAll('[data-motif]')) {
      b.setAttribute('aria-pressed', String(b.dataset.motif === current.id));
      b.classList.toggle('on', b.dataset.motif === current.id);
    }
    if (tab === 'xi') lens();
    if (tab === 'se') colorKey(dye); else onColorChange?.(-1);
    rings = tab === 'xi' ? current.rings : tab === 'yi' && showRain ? motifs[0].rings : [];
    const nodes = mode === 'scene'
      ? RAIN_LABELS.map(a =>
          '<g class="g-call"><path stroke="#ffdda0" fill="none"/><rect fill="#0e222def" stroke="#c9a868" rx="4" height="24"/><text fill="#f7eed8" font-size="12" text-anchor="middle">' + a.title + ' · ' + a.sub + '</text></g>'
        ).join('')
      : rings.map(() => '<ellipse fill="#f0f7e416" stroke="#fff0a2" stroke-width="2" class="g-ring"/>').join('');
    overlay.innerHTML = '<svg id="vis-svg" width="100%" height="100%">' + nodes + '</svg>';
  }

  function update(point, kx, ky, w, h, box, fold) {
    const svg = overlay.firstElementChild;
    if (!svg) return;
    if (mode === 'scene') {
      svg.style.opacity = smooth(1 - fold * 5);
      RAIN_LABELS.forEach((label, i) => {
        const { x, y, d, dx, dy } = label;
        const [ln, bg, txt] = svg.children[i].children;
        const [sx, sy] = point(x, y, d).map((v, j) => v * (j ? ky : kx));
        const width = Math.ceil(txt.getComputedTextLength()) + 16;
        const small = w < 635 || h < 440;
        const cx = small ? (i < 2 ? w - width / 2 - 10 : width / 2 + 10) : clamp(sx + dx * kx, width / 2 + 5, w - width / 2 - 5);
        const cy = small ? (i === 0 || i === 2 ? 27 : h - 27) : clamp(sy + dy * ky, 16, h - 16);
        ln.setAttribute('d', 'M' + sx + ',' + sy + 'L' + cx + ',' + cy);
        bg.setAttribute('x', cx - width / 2); bg.setAttribute('y', cy - 12); bg.setAttribute('width', width);
        txt.setAttribute('x', cx); txt.setAttribute('y', cy + 4);
      });
    } else {
      svg.style.opacity = smooth((fold - 0.8) / 0.2);
      if (fold < 0.8 || !svg.children.length || !box) return;
      const key = [box.left, box.top, box.width, box.height].join();
      if (key === lastLayout) return; lastLayout = key;
      const sx = box.width / RAIN_WINDOW.sourceW, sy = box.height / RAIN_WINDOW.sourceH;
      rings.forEach(([x, y, rx, ry], i) => {
        const e = svg.children[i];
        e.setAttribute('cx', box.left + sx * x); e.setAttribute('cy', box.top + sy * y);
        e.setAttribute('rx', max(6, rx * sx)); e.setAttribute('ry', max(5, ry * sy));
      });
    }
  }
  return { markup, bind, render, update };
}
