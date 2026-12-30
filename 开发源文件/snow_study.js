'use strict';
// 卷五《踏雪寻梅》四栏研习案。轻观与深读共用 SNOW_MOTIFS，取色只读原图 5×5 均值。
function createSnowStudy(drawer, overlay, image, onColorChange) {
  const motifs = SNOW_MOTIFS, hues = SNOW_HUES;
  const find = selector => drawer.querySelector(selector);
  const markup = `
    <div class="v-head">
      <div><div class="v-kicker">纹生 · 卷五研习案</div><h2>明·太子绵羊锦（复制）</h2></div>
      <button type="button" class="v-close" id="vis-close" aria-label="收起研习案，重回雪坡">✕</button>
    </div>
    <div class="v-modebar">
      <div class="v-tabs" role="tablist" aria-label="研习四栏">
        ${['观锦', '析纹', '识色', '寻意'].map((title, i) =>
          '<button type="button" class="v-tab' + (i ? '' : ' on') + '" role="tab" aria-selected="' + (!i) + '" data-tab="' + ['guan', 'xi', 'se', 'yi'][i] + '">' + title + '</button>').join('')}
      </div>
      <button type="button" class="v-stage-toggle" id="vis-mode-btn">留景对照</button>
    </div>
    <section class="v-panel on" data-panel="guan">
      <div class="v-meta"><span>双经四重纬锦 · 复制品</span><span>成都蜀锦织绣博物馆藏</span></div>
      <p class="v-inscription">${SNOW_VERSE}</p>
      <p class="g-copy">从锦面中央一排的骑羊太子看起：他头戴鞑帽、肩挑梅枝，枝尾垂着一只鸟笼，骑白羊踏花而行；上下两排则转向右侧，形成折返往复的冬游节律。</p>
      <div class="g-compare">
        <div><em>雪上</em>拂雪落梅，骑羊缓步</div><span>↔</span><div><em>锦上</em>三排折返，梅枝悬笼</div>
      </div>
      <button class="v-return" id="g-look" type="button">细看肩挑鸟笼与白羊　→</button>
      <div class="g-credits">
        <p>图版据经济观察网 <a target="_blank" rel="noopener noreferrer" href="http://www.eeo.com.cn/2025/0819/745617.shtml">《发现纹样之美：丝路南行中的蜀锦浮光》</a>（2025 年 8 月 19 日），原图注为「明·太子绵羊锦（复制）」。原件由伦敦私人收藏，复制品现藏成都蜀锦织绣博物馆。</p>
        <p>图版展示现代复原复制品。雪坡、苍梅、柴篱、石灯与卷边均为本作绘制。</p>
      </div>
    </section>
    <section class="v-panel" data-panel="xi">
      <div class="v-motifs" role="group" aria-label="纹样局部">${motifs.map((m, i) =>
        '<button type="button" class="v-motif' + (i ? '' : ' on') + '" data-motif="' + m.id + '" aria-pressed="' + (!i) + '" aria-label="' + m.name + '" aria-controls="g-detail">' + m.tag + '</button>').join('')}</div>
      <div id="g-detail">
        <div class="g-lens">
          <canvas width="620" height="330" aria-label="复制图版局部放大" role="img"></canvas>
          <div><span id="g-caption"></span><button id="g-bright" type="button" aria-pressed="false">辅助提亮</button></div>
        </div>
        <p id="g-reading" class="g-copy" aria-live="polite"></p>
      </div>
    </section>
    <section class="v-panel" data-panel="se">
      <h3 class="g-title">从墨地彩纬到宋画雪坡</h3>
      <div id="g-swatch">
        <canvas width="620" height="288" role="img" aria-label="左为图版局部和取色点，右为选中的画卷用色"></canvas>
        <div class="s-dye-row">${hues.map((h, i) => '<button type="button" data-dye="' + i + '" aria-pressed="' + (!i) + '"><i style="background:' + h.hex + '"></i>' + h.name + '</button>').join('')}</div>
        <p id="g-dye-note" class="g-copy" aria-live="polite"></p>
      </div>
      <p class="g-copy">切换四枚色签，对照锦上彩纬与寒林雪坡的转译关系。点「留景对照」可看对应景物高亮。</p>
      <p class="v-note">左侧读数取自原图圆心周围 5 × 5 像素的 RGB 均值，右侧为画卷配色。图版受拍摄与显示影响，不能据此确定织物的实际染色。</p>
    </section>
    <section class="v-panel" data-panel="yi">
      <div class="v-quiz">
        <div class="v-quiz-q">锦面中排与上下两排的骑羊太子，行进朝向有什么规律？</div>
        <div class="v-quiz-actions">
          <button type="button" class="v-quiz-btn" data-ans="same">全部朝向同一侧</button>
          <button type="button" class="v-quiz-btn" data-ans="flip">逐排左右折返错列</button>
        </div>
        <div class="v-quiz-ans" hidden id="vis-quiz-ans" aria-live="polite"></div>
      </div>
      <div class="v-split">
        <div class="v-card fact"><h3>锦上所见</h3><p>双经四重纬织出头戴鞑帽、穿冬装骑白羊的太子，肩挑梅枝悬鸟笼。因「羊」谐音「阳 / 祥」，冬至一阳复生，属冬至「阳生」吉纹，兼寓「喜上眉梢」与多子多福。</p></div>
        <div class="v-card art"><h3>画中想象</h3><p>我们借宋画雪景小品的一角留白，把墨地小梅放大成右侧斜探的老梅。横拂梅枝，童子骑羊出篱，喜鹊飞上枝头。后蹄踏起冰蓝雪尘，金光裹着梅瓣随行，停步即散。喜鹊落枝，梅灯亮起，群鹊掠过初升的朝阳，日晕开成一朵五瓣梅。</p></div>
      </div>
      <p class="g-collected">卷五《踏雪寻梅》已入锦谱</p>
    </section>
    <div class="v-foot v-foot-split">
      <button class="v-return v-return-sub" id="vis-light" type="button">回到锦面</button>
      <button class="v-return" id="vis-return" type="button">重回雪坡</button>
    </div>`;

  let current = motifs[0], mode = 'artifact', tab = 'guan', showRepeat = false, dye = 0;
  let lastLayout = '', rings = [];

  function lens() {
    const el = find('.g-lens canvas');
    if (!el || !image?.naturalWidth) return;
    const c = el.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(image, ...current.crop, 0, 0, el.width, el.height);
    el.setAttribute('aria-label', '复制图版局部，' + current.name);
    find('#g-caption').textContent = current.name + ' · 图版局部';
    find('#g-reading').textContent = current.desc;
  }

  // Exact verified 5x5 RGB sample centers on SNOW_PHOTO (991x791)
  const picks = [[540, 396], [466, 464], [516, 434], [762, 294]];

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
    rect(c, 0, 0, 310, 144, '#111a28');
    c.drawImage(image, clamp(x - 110, 0, 991 - 220), clamp(y - 77, 0, 791 - 154), 220, 154, 0, 0, 156, 109.2);
    const sx = (x - clamp(x - 110, 0, 991 - 220)) / 220 * 156;
    const sy = (y - clamp(y - 77, 0, 791 - 154)) / 154 * 109.2;
    for (const [r, col] of [[8, '#10151c'], [7, '#fff7ce']]) {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.arc(sx, sy, r, 0, tau); c.stroke();
    }
    c.save(); c.beginPath(); c.rect(159, 0, 151, 109); c.clip();
    rect(c, 159, 0, 151, 109, h.hex);
    if (index === 0) {
      snowPlumFlower(c, 214, 48, 18, 0.35, 0.3);
      snowPlumFlower(c, 256, 66, 14, 0.25, 1.1);
    } else if (index === 1) {
      oval(c, 232, 62, 28, 15, '#ffffff');
      oval(c, 256, 48, 10, 8, '#f4f8fd');
      path(c, [252, 42, 246, 38, 244, 43], '#b89458', 2);
      for (const lx of [214, 224, 242, 250]) rect(c, lx, 74, 3, 14, '#c2d3e6');
    } else if (index === 2) {
      snowBirdcage(c, 235, 28, 2.3, 0, true);
    } else {
      for (let i = 0; i < 6; i++) {
        oval(c, 184 + i * 24, 72 + sin(i * 1.1) * 10, 32, 14, i % 2 ? '#c8daf0' : '#eef5fc');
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
      find('[data-motif="cage"]').click();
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
      const ok = b.dataset.ans === 'flip', ans = find('#vis-quiz-ans');
      ans.hidden = false;
      ans.textContent = ok
        ? '答对了。上排与下排向右，中排折返向左，三排互相错开，织出往复闲游的动势。'
        : '看看锦面上三个圆圈：上、下两排骑羊向右，中间一排则折返向左。';
      showRepeat = true;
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
    rings = tab === 'xi' ? current.rings : tab === 'yi' && showRepeat ? motifs[4].rings : [];
    const nodes = mode === 'scene'
      ? SNOW_LABELS.map(a =>
          '<g class="g-call"><path stroke="#ffdda0" fill="none"/><rect fill="#132136ef" stroke="#c9a868" rx="4" height="24"/><text fill="#f7eed8" font-size="12" text-anchor="middle">' + a.title + ' · ' + a.sub + '</text></g>'
        ).join('')
      : rings.map(() => '<ellipse fill="#f0f7d416" stroke="#fff0a2" stroke-width="2" class="g-ring"/>').join('');
    overlay.innerHTML = '<svg id="vis-svg" width="100%" height="100%">' + nodes + '</svg>';
  }

  function update(point, kx, ky, w, h, box, fold) {
    const svg = overlay.firstElementChild;
    if (!svg) return;
    if (mode === 'scene') {
      svg.style.opacity = smooth(1 - fold * 5);
      SNOW_LABELS.forEach((label, i) => {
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
      const sx = box.width / SNOW_WINDOW.sourceW, sy = box.height / SNOW_WINDOW.sourceH;
      rings.forEach(([x, y, rx, ry], i) => {
        const e = svg.children[i];
        e.setAttribute('cx', box.left + sx * x); e.setAttribute('cy', box.top + sy * y);
        e.setAttribute('rx', max(6, rx * sx)); e.setAttribute('ry', max(5, ry * sy));
      });
    }
  }
  return { markup, bind, render, update };
}
