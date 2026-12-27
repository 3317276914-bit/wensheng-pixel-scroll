'use strict';
// 「重画面 · 轻界面」单画布三态同屏可视化控制器（适用于卷二《花树双禽》、卷三《浣花春晓》与卷四《灯火丰年》）。
// 零右侧抽屉、零遮挡小窗：
// - 透纹对照：直接在 3D 实景上叠加金丝视差引线与母本几何虚线；
// - 收卷观锦：在 2D 织锦上浮现半透明呼吸光点，点击后真实缩放主画布（Canvas 镜头推近至织纹细节）。
function createLightStudy(overlayEl, hudEl, opts = {}) {
  const VOL_DATA = {
    2: {
      title: '唐黄地花树对鸟纹锦 · 成都博物馆',
      caption: '景中双鸟栖枝 ↔ 锦面双鸟立于十瓣棕榈座',
      artCaption: '轻触锦面呼吸光点，推近细观唐锦织纹；再点或点空白处退回全景',
      swatches: [
        { name: '黄地', pct: 52, hex: '#d8a155', note: '暖黄纬锦铺底，衬出两侧高饱和蓝翼与联珠团窠。' },
        { name: '绿纹', pct: 28, hex: '#507a59', note: '青绿丝线勾勒花叶、尾羽与十瓣棕榈座，对应画中春庭绿荫。' },
        { name: '蓝翅', pct: 20, hex: '#245b87', note: '双鸟展翼处织以宝蓝与十字宾花，在画卷中化作青碧羽衣。' }
      ],
      sceneCallouts: [
        { x: 374, y: 198, d: gardenD(360), dx: -116, dy: -56, title: '枝头含绶鸟', sub: '↔ 锦面十瓣棕榈座双鸟' },
        { x: 460, y: 204, d: gardenD(360), dx: 76,   dy: -58, title: '口衔红绶带', sub: '↔ 联珠纹绶带与颈珠' },
        { x: 492, y: 198, d: gardenD(360), dx: 92,   dy: 32,  title: '双翼十字花', sub: '↔ 蓝翅织锦几何宾花' },
        { x: 256, y: 236, d: gardenD(360), dx: -102, dy: 44,  title: '海棠老干花枝', sub: '↔ 团窠卷草花叶骨架' }
      ],
      roundel: { x: 425, y: 202, d: gardenD(360), rx: 78, ry: 42 },
      motifs: [
        { id: 'pair',    name: '相向含绶鸟', desc: '两翼各织十字花，弯颈相对，正是画卷双鸟隔枝相望的母本。', u: 0.33, v: 0.56, zoom: 2.45 },
        { id: 'ribbon',  name: '联珠纹绶带', desc: '双喙之间垂落连珠绶带，寓意吉祥绵长与丝路交融。',       u: 0.33, v: 0.47, zoom: 2.65 },
        { id: 'seat',    name: '十瓣棕榈座', desc: '锦面双鸟共立于花瓣台座，画卷中将其转译为双枝海棠。',     u: 0.33, v: 0.67, zoom: 2.35 },
        { id: 'roundel', name: '蝴蝶团窠环', desc: '蝴蝶与卷草围合出唐锦经典的团窠循环单元。',               u: 0.53, v: 0.54, zoom: 1.95 },
        { id: 'cross',   name: '十字宾花',   desc: '四个团窠交错的空隙中嵌有十字宾花，与蓝翅小花遥相呼应。', u: 0.46, v: 0.36, zoom: 2.55 }
      ]
    },
    3: {
      title:'落花流水锦 · 蜀锦织绣博物馆复原织造',
      caption:'点一处景物，回到锦上看它的纹样',
      artCaption:'落花流水锦　·　蜀锦织绣博物馆复原织造',
      swatches:STREAM_HUES, sceneCallouts:STREAM_LABELS, motifs:STREAM_MOTIFS
    },
    4: {
      title:'灯笼锦（仿制） · 图源经济观察网',
      caption:'点一处景物，回到锦上看它的纹样',
      artCaption:'宋·灯笼锦（仿制）　·　图源经济观察网',
      swatches:LANTERN_HUES, sceneCallouts:LANTERN_LABELS, motifs:LANTERN_MOTIFS
    },
    5: {
      title:'明·太子绵羊锦（复制） · 成都蜀锦织绣博物馆藏',
      caption:'点一处景物，回到锦上看它的纹样',
      artCaption:'明·太子绵羊锦（复制）　·　成都蜀锦织绣博物馆藏',
      swatches:SNOW_HUES, sceneCallouts:SNOW_LABELS, motifs:SNOW_MOTIFS
    },
    6: {
      title:'晚清三绝之雨丝锦 · 成都博物馆刊载',
      caption:'点一处景物，回到锦上看它的纹样',
      artCaption:'晚清三绝之雨丝锦　·　成都博物馆刊载',
      swatches:RAIN_HUES, sceneCallouts:RAIN_LABELS, motifs:RAIN_MOTIFS
    }
  };

  let volId = 2, plateImage = null, lastStreamLayout = "";
  let active = false;
  let mode = 'scene'; // 'scene' (透纹态) | 'artifact' (观锦态)
  let selectedSwatch = -1;
  let focusedMotif = -1; // -1 = full 2D brocade (zoom 1x), >=0 = zoomed into motif!

  function data() { return VOL_DATA[volId] || VOL_DATA[2]; }
  // 卷三至卷六都以图版照片为锦面，共用标签、取色与逐一缩放的交互。
  const plateVol = () => volId >= 3 && volId <= 6;

  function focusMotif(idx) {
    const d = data();
    if(plateVol()){selectedSwatch=-1;opts.onSwatch?.(volId,-1);}
    if (idx === focusedMotif || idx < 0 || idx >= d.motifs.length) {
      focusedMotif = -1;
      if (opts.onFocusMotif) opts.onFocusMotif(null);
    } else {
      focusedMotif = idx;
      if (opts.onFocusMotif) opts.onFocusMotif(d.motifs[idx]);
    }
    renderHud();
    syncDotClasses();
  }

  function syncDotClasses() {
    const bd = overlayEl.querySelector('.la-backdrop');
    if (bd) bd.classList.toggle('zoomed', focusedMotif >= 0);
    overlayEl.querySelectorAll('.la-dot-btn').forEach(btn => {
      const i = +btn.dataset.mi;
      const isOn = i === focusedMotif;
      btn.classList.toggle('on', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
    });
  }

  function renderHud() {
    const d = data();
    const swatchHtml = d.swatches.map((s, i) => `
      <button type="button" class="lh-sw${selectedSwatch === i ? ' on' : ''}" data-sw="${i}" style="--sw:${s.hex}" aria-pressed="${selectedSwatch === i}" title="${s.name}${s.pct ? " "+s.pct+"%" : ""}">
        <i></i><span>${s.name}</span>${s.pct ? '<em>'+s.pct+'%</em>' : ''}
      </button>
    `).join('');
    let noteHtml = d.caption;
    if (mode === 'artifact') {
      if (focusedMotif >= 0 && d.motifs[focusedMotif]) {
        const m = d.motifs[focusedMotif];
        noteHtml = `<strong>${m.name}</strong>${m.desc}`;
      } else if (selectedSwatch >= 0) {
        noteHtml = d.swatches[selectedSwatch].note;
      } else {
        noteHtml = d.artCaption;
      }
    } else if (selectedSwatch >= 0) {
      noteHtml = d.swatches[selectedSwatch].note;
    }

    const zoomBackBtn = (mode === 'artifact' && focusedMotif >= 0)
      ? `<button type="button" class="lh-zoom-back" id="lh-zoom-back">退回全景</button>`
      : '';

    const deepBtn = opts.onOpenDeep
      ? `<button type="button" class="lh-deep" id="lh-deep" title="展开四栏深度研习案（观锦·析纹·识色·寻意）">深读纹谱</button>`
      : '';

    hudEl.innerHTML = `
      <div class="lh-note" aria-live="polite">${noteHtml}</div>
      <div class="lh-bar">
        <div class="lh-seg" role="tablist" aria-label="视图切换">
          <button type="button" class="lh-tab${mode === 'scene' ? ' on' : ''}" data-m="scene">透纹对照</button>
          <button type="button" class="lh-tab${mode === 'artifact' ? ' on' : ''}" data-m="artifact">收卷观锦</button>
        </div>
        <div class="lh-swatches" role="group" aria-label="画卷配色">${swatchHtml}</div>
        ${zoomBackBtn}
        ${deepBtn}
        <button type="button" class="lh-close" id="lh-close">复展画卷</button>
      </div>
    `;
    hudEl.querySelectorAll('.lh-tab').forEach(b => {
      b.setAttribute('role','tab');
      b.setAttribute('aria-selected',String(b.dataset.m===mode));
      b.onclick = () => setMode(b.dataset.m);
    });
    hudEl.querySelectorAll('.lh-sw').forEach(b => {
      b.onclick = () => {
        const idx = +b.dataset.sw;
        if (plateVol() && mode==='artifact') {
          setMode('scene');
        }
        selectedSwatch = selectedSwatch === idx ? -1 : idx;
        if (opts.onSwatch) opts.onSwatch(volId, selectedSwatch);
        renderHud();
      };
    });
    const zb = hudEl.querySelector('#lh-zoom-back');
    if (zb) zb.onclick = () => focusMotif(-1);
    const db = hudEl.querySelector('#lh-deep');
    if (db) db.onclick = () => { if (opts.onOpenDeep) opts.onOpenDeep(plateVol() ? data().motifs[focusedMotif] : null); };
    const closeBtn = hudEl.querySelector('#lh-close');
    if (closeBtn) closeBtn.onclick = () => { if (opts.onClose) opts.onClose(); };
  }

  function renderOverlayMarkup() {
    const d = data();
    if (mode === 'scene' && plateVol()) {
      lastStreamLayout='';
      overlayEl.innerHTML='<svg id="vis-svg" width="100%" height="100%" aria-hidden="true">'+
        d.sceneCallouts.map(()=>'<g class="lo-item"><path fill="none" stroke="#f4d08e" stroke-width="1.2"/><circle r="4" fill="#ffeabe" stroke="#4d2c25"/></g>').join('')+'</svg>'+
        d.sceneCallouts.map(c=>'<button type="button" class="stream-call" data-index="'+c.m+'" aria-label="'+c.title+'，查看锦上'+c.sub+'"><canvas width="72" height="72" aria-hidden="true"></canvas><span>'+c.title+'<small>'+c.sub+'　›</small></span></button>').join('');
      overlayEl.querySelectorAll('.stream-call').forEach(btn=>{
        const i=Number(btn.dataset.index), m=d.motifs[i], c=btn.querySelector('canvas').getContext('2d');
        const size=m.thumb||[145,76,132,133,272][i];
        if(plateImage?.naturalWidth){
          const {naturalWidth:pw,naturalHeight:ph}=plateImage;
          c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
          c.drawImage(plateImage,clamp(m.x-size/2,0,pw-size),clamp(m.y-size/2,0,ph-size),size,size,0,0,72,72);
        }
        btn.onclick=()=>{
          setMode('artifact');
          focusMotif(i);
          overlayEl.querySelector('.la-dot-btn.on')?.focus({preventScroll:true});
        };
      });
      return;
    }
    if (mode === 'scene') {
      const roundelSvg = d.roundel
        ? `<ellipse class="lo-roundel" fill="none" stroke="#ffe49e" stroke-width="1.35" stroke-dasharray="4 4" stroke-opacity="0.62"/>`
        : '';
      const streamSvg = d.streamGuide
        ? `<polyline class="lo-stream" fill="none" stroke="#ffe5a6" stroke-width="1.4" stroke-dasharray="5 4" stroke-opacity="0.68"/>`
        : '';
      const callouts = d.sceneCallouts.map((c, i) => `
        <g class="lo-item" data-i="${i}">
          <polyline class="lo-line" fill="none" stroke="#ffe29c" stroke-width="1.15" stroke-opacity="0.78"/>
          <rect class="lo-node" width="6" height="6" fill="#fff0be" stroke="#24192e" stroke-width="1"/>
          <g class="lo-box">
            <rect class="lo-bg" rx="4" ry="4" fill="#171628e6" stroke="#e4ba7282" stroke-width="1"/>
            <text class="lo-t" fill="#ffefc6" font-size="12" letter-spacing="0.06em">${c.title}</text>
            <text class="lo-s" fill="#cbbda6" font-size="10.5">${c.sub}</text>
          </g>
        </g>
      `).join('');
      overlayEl.innerHTML = `<svg id="vis-svg" width="100%" height="100%">${roundelSvg}${streamSvg}${callouts}</svg>`;
    } else {
      const dots = d.motifs.map((m, i) => `
        <button type="button" class="la-dot-btn${i === focusedMotif ? ' on' : ''}" data-mi="${i}" aria-label="缩放查看：${m.name}" aria-pressed="${i === focusedMotif}">
          <span class="la-halo"></span>
          <span class="la-core"></span>
          <span class="la-tip">${m.name}</span>
        </button>
      `).join('');
      overlayEl.innerHTML = `<div class="la-backdrop${focusedMotif >= 0 ? ' zoomed' : ''}" aria-hidden="true"></div>${dots}`;
      const bd = overlayEl.querySelector('.la-backdrop');
      if (bd) bd.onclick = () => { if (focusedMotif >= 0) focusMotif(-1); };
      overlayEl.querySelectorAll('.la-dot-btn').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          focusMotif(+btn.dataset.mi);
        };
      });
    }
  }

  function setMode(next) {
    mode = next === 'artifact' ? 'artifact' : 'scene';
    focusedMotif = -1;
    if(plateVol()){selectedSwatch=-1;opts.onSwatch?.(volId,-1);}
    if (opts.onFocusMotif) opts.onFocusMotif(null);
    renderHud();
    renderOverlayMarkup();
    if (opts.onModeChange) opts.onModeChange(mode);
  }

  function setVolume(id,image) {
    plateImage = image;
    volId = id;
    mode = 'scene';
    selectedSwatch = -1;
    focusedMotif = -1;
    if (opts.onFocusMotif) opts.onFocusMotif(null);
    if (active) {
      renderHud();
      renderOverlayMarkup();
    }
  }

  function setActive(next) {
    active = !!next;
    hudEl.classList.toggle('open', active);
    hudEl.inert = !active;
    hudEl.setAttribute('aria-hidden', String(!active));
    overlayEl.classList.toggle('on', active);
    overlayEl.setAttribute('aria-hidden', String(!active));
    focusedMotif = -1;
    if (opts.onFocusMotif) opts.onFocusMotif(null);
    if (active) {
      mode = 'scene';
      selectedSwatch = -1;
      renderHud();
      renderOverlayMarkup();
    } else {
      if (opts.onSwatch) opts.onSwatch(volId, -1);
      overlayEl.innerHTML = '';
    }
  }

  function update(pointFn, kx, ky, vw, vh, brocadeBox, studyFold) {
    if (!active) return;
    const d = data();
    if(plateVol() && mode==='scene'){
      const first=d.sceneCallouts[0],last=d.sceneCallouts.at(-1);
      const key=[vw,vh,pointFn(first.x,first.y,first.d),pointFn(last.x,last.y,last.d),studyFold].join('|');
      if(key===lastStreamLayout)return;
      lastStreamLayout=key;
      const opacity=smooth(1-studyFold*4);
      const paths=overlayEl.querySelectorAll('.lo-item');
      overlayEl.querySelector('#vis-svg').style.opacity=opacity;
      const compact=vw<600, low=vh<530;
      const top=vh-hudEl.offsetHeight-12;
      overlayEl.querySelectorAll('.stream-call').forEach((b,i)=>{
        const a=d.sceneCallouts[i];
        const [px,py]=pointFn(a.x,a.y,a.d);
        const x=round(px*kx),y=round(py*ky), bw=b.offsetWidth,bh=b.offsetHeight;
        let bx=x+(a.dx<0?-bw:0)+a.dx*kx, by=y+a.dy*ky-bh*.5;
        if(compact){
          bx=(i===0||i===1)?vw-bw-14:14;
          by=i===0||i===2?(vh-364*ky)*.5-bh-14:(vh+364*ky)*.5+12;
          if(low) by=i===0||i===2?57:vh-bh-84;
        }
        bx=round(clamp(bx,8,vw-bw-8));by=round(clamp(by,low?56:78,min(vh-100,top-6)-bh));
        Object.assign(b.style,{left:bx+'px',top:by+'px',opacity,pointerEvents:opacity>.96?'auto':'none'});
        const ex=bx+bw/2, ey=by+bh/2;
        const [line,dot]=paths[i].children;
        line.setAttribute('d','M'+x+' '+y+' L'+round(.45*x+.55*ex)+' '+ey+' H'+ex);
        dot.setAttribute('cx',x);dot.setAttribute('cy',y);
      });
      return;
    }
    if (mode === 'artifact') {
      const visAlpha = smooth((studyFold - 0.72) / 0.28);
      const btns = overlayEl.querySelectorAll('.la-dot-btn');
      btns.forEach((btn, idx) => {
        const m = d.motifs[idx];
        if (!m || !brocadeBox) return;
        const sx = brocadeBox.left + m.u * brocadeBox.width;
        const sy = brocadeBox.top + m.v * brocadeBox.height;
        btn.style.left = round(sx) + 'px';
        btn.style.top = round(sy) + 'px';
        const inView = sx > -20 && sx < vw + 20 && sy > -20 && sy < vh + 20;
        const shown = inView && (!plateVol() || focusedMotif<0 || focusedMotif===idx);
        btn.style.opacity = (shown ? visAlpha : 0).toFixed(3);
        btn.tabIndex = shown ? 0 : -1;
        btn.style.pointerEvents = (visAlpha > 0.4 && shown) ? 'auto' : 'none';
      });
      return;
    }

    // Scene X-Ray Mode ('scene')
    const svg = overlayEl.querySelector('#vis-svg');
    if (!svg) return;
    const sceneAlpha = smooth(1 - studyFold * 4);
    svg.style.opacity = sceneAlpha.toFixed(3);
    if (sceneAlpha <= 0.01) return;

    if (d.roundel) {
      const el = svg.querySelector('.lo-roundel');
      if (el) {
        const [cx, cy] = pointFn(d.roundel.x, d.roundel.y, d.roundel.d);
        el.setAttribute('cx', round(cx * kx));
        el.setAttribute('cy', round(cy * ky));
        el.setAttribute('rx', round(d.roundel.rx * kx));
        el.setAttribute('ry', round(d.roundel.ry * ky));
      }
    }
    const items = svg.querySelectorAll('.lo-item');
    d.sceneCallouts.forEach((c, idx) => {
      const g = items[idx];
      if (!g) return;
      const [px, py] = pointFn(c.x, c.y, c.d);
      const sx = round(px * kx), sy = round(py * ky);
      const lx = clamp(sx + c.dx * kx, 110, vw - 110);
      const ly = clamp(sy + c.dy * ky, 76, vh - 128);
      const alignEnd = c.dx < 0;
      const elbowX = alignEnd ? lx + 12 : lx - 12;
      g.querySelector('.lo-line').setAttribute('points', `${sx},${sy} ${elbowX},${ly} ${lx},${ly}`);
      g.querySelector('.lo-node').setAttribute('transform', `translate(${sx},${sy}) rotate(45) translate(-3,-3)`);
      const tEl = g.querySelector('.lo-t');
      const sEl = g.querySelector('.lo-s');
      const bg = g.querySelector('.lo-bg');
      const tw = max(
        tEl.getComputedTextLength ? tEl.getComputedTextLength() : c.title.length * 12.5,
        sEl.getComputedTextLength ? sEl.getComputedTextLength() : c.sub.length * 10.8
      );
      const bw = round(tw) + 20, bh = 38;
      const bx = clamp(alignEnd ? lx - bw - 4 : lx + 4, 14, vw - bw - 14);
      const by = ly - bh * 0.5;
      bg.setAttribute('x', bx);
      bg.setAttribute('y', by);
      bg.setAttribute('width', bw);
      bg.setAttribute('height', bh);
      tEl.setAttribute('x', bx + 10);
      tEl.setAttribute('y', by + 16);
      sEl.setAttribute('x', bx + 10);
      sEl.setAttribute('y', by + 31);
    });
  }

  return {
    setVolume,
    setActive,
    setMode,
    focusMotif,
    update,
    get active() { return active; },
    get mode() { return mode; },
    get focusedMotif() { return focusedMotif; }
  };
}
