'use strict';
// Museum Study Desk ("收景读纹 · 研习案": 观锦 / 析纹 / 识色 / 寻意)
// Supports two seamless visual modes:
//   - 'artifact' (default on open): 3D world folds flat back into 1:1 2D 《五星出东方利中国》 brocade on the left,
//     paired with interactive on-artifact motif spotlights (2 star discs, 8-char inscription, 4 mythical beasts, cloud vines);
//   - 'scene': keeps the 3D HD-2D scroll open with parallax-tracked spatial translation SVG callouts.
function createInfoVis(opts) {
  const { overlayEl, drawerEl, waveLeft, waveRight, onSelectStar, getRenderMode, onReturnScene, onTabChange, onSwitchLight, onStreamColor } = opts;

  const PLANET_META = [
    { idx: 0, name: '辰星', modern: '水星', element: '水', colorName: '玄蓝', hex: '#2858b8', tone: '羽', note: 'A4', dir: '北 · 冬' },
    { idx: 1, name: '太白', modern: '金星', element: '金', colorName: '素白', hex: '#efe2c6', tone: '商', note: 'E4', dir: '西 · 秋' },
    { idx: 2, name: '岁星', modern: '木星', element: '木', colorName: '青绿', hex: '#639962', tone: '角', note: 'F#4', dir: '东 · 春（主星）' },
    { idx: 3, name: '荧惑', modern: '火星', element: '火', colorName: '绛赤', hex: '#c84236', tone: '徵', note: 'B4', dir: '南 · 夏' },
    { idx: 4, name: '镇星', modern: '土星', element: '土', colorName: '明黄', hex: '#dfa542', tone: '宫', note: 'D4', dir: '中 · 季夏' }
  ];

  const WARP_COLORS = [
    { name: '宝蓝（水）', pct: 34, hex: '#193b8a' },
    { name: '绛红（火）', pct: 21, hex: '#a82c26' },
    { name: '青绿（木）', pct: 18, hex: '#557d4a' },
    { name: '象牙白（金）', pct: 15, hex: '#e6d8b9' },
    { name: '明黄（土）', pct: 12, hex: '#d49a3c' }
  ];

  // Exact normalized (u, v) coordinates calibrated on the 552x336 inner Niya Han brocade
  const ARTIFACT_MOTIFS = [
    {
      id: 'stars',
      title: '两枚红白圆点星纹',
      badge: '实物 2 枚',
      desc: '馆方记述：铭文旁织有两枚红白同心圆点星纹，象征五星中的两星（画卷中五颗亮星为艺术延展）。',
      spots: [
        { u: 0.505, v: 0.142, r: 18, label: '星纹 · 其一' },
        { u: 0.868, v: 0.146, r: 18, label: '星纹 · 其二' }
      ]
    },
    {
      id: 'text',
      title: '八字白丝汉隶铭文',
      badge: '自右向左',
      desc: '白丝经线织出「五、星、出、東、方、利、中、國」八字缪篆汉隶，顺云气穿插于上下两排。',
      spots: [
        { u: 0.952, v: 0.140, r: 15, label: '五' },
        { u: 0.802, v: 0.142, r: 15, label: '星' },
        { u: 0.714, v: 0.135, r: 14, label: '出' },
        { u: 0.576, v: 0.082, r: 15, label: '東' },
        { u: 0.350, v: 0.192, r: 14, label: '方' },
        { u: 0.234, v: 0.110, r: 15, label: '利' },
        { u: 0.136, v: 0.114, r: 15, label: '中' },
        { u: 0.044, v: 0.110, r: 16, label: '國' }
      ]
    },
    {
      id: 'beasts',
      title: '四灵瑞兽 · 虎 / 辟邪 / 鹤 / 凤',
      badge: '祥禽瑞兽',
      desc: '自左向右依次排布白虎、双翼独角辟邪、姜黄仙鹤与立姿凤凰，穿梭于云山之间。',
      spots: [
        { u: 0.147, v: 0.458, r: 34, label: '白虎' },
        { u: 0.423, v: 0.608, r: 36, label: '辟邪' },
        { u: 0.801, v: 0.296, r: 26, label: '仙鹤' },
        { u: 0.942, v: 0.460, r: 32, label: '凤凰' }
      ]
    },
    {
      id: 'clouds',
      title: '山状云气纹骨架',
      badge: '构图母题',
      desc: '青绿、绛红、象牙白连绵起伏的山状云气纹贯穿全幅，正是本卷昆仑雪峰的空间转译来源。',
      spots: [
        { u: 0.298, v: 0.500, r: 30, label: '西云峰' },
        { u: 0.616, v: 0.525, r: 34, label: '中云谷' },
        { u: 0.742, v: 0.550, r: 28, label: '东云脉' }
      ]
    }
  ];

  // 3D Scene spatial callouts (used when viewing in 'scene' side-by-side mode)
  const SCENE_CALLOUTS = [
    { id: 'c-stars',  x: 470, y: 72,  d: -0.58, dx: -148, dy: -22, align: 'end',   title: '五星连珠（艺术延展）', sub: '对应实物两枚圆点星纹与五音合成' },
    { id: 'c-peak',   x: 586, y: 112, d: -0.97, dx:  102, dy: -28, align: 'start', title: '山状云气纹 → 昆仑雪峰', sub: '汉锦横向连续骨架的空间立体转译' },
    { id: 'c-tower',  x: 696, y: 194, d: -0.21, dx:  78,  dy: -16, align: 'start', title: '城头烽燧 · 积薪狼烟', sub: '丝路戍边意象与右声道空间火声' },
    { id: 'c-lake',   x: 476, y: 348, d:  0.04, dx:  116, dy:  44, align: 'start', title: '湖心收星火 · 天人感应', sub: '全湖多波折射与五星光学倒影轴' },
    { id: 'c-walker', x: 320, y: 356, d:  0.46, dx: -142, dy:  46, align: 'end',   title: '孤灯旅人与驮马（艺术点景）', sub: '冷月青袍 × 暖金提灯法线照明画眼' }
  ];

  let active = false;
  let studyMode = 'artifact'; // 'artifact' (folds 3D -> 2D brocade) | 'scene' (keeps 3D scroll open)
  let currentTab = 'guan';    // 'guan' | 'xi' | 'se' | 'yi'
  let activeMotif = 'stars';
  let quizRevealed = false;
  let rowEls = [], meterEls = [];
  let gardenDesk = null;

  function setVolume(id, asset) {
    gardenDesk = id === 2
      ? createGardenStudy(drawerEl, overlayEl, asset)
      : id === 3 && typeof createStreamStudy === 'function'
        ? createStreamStudy(drawerEl, overlayEl, asset, onStreamColor)
        : id === 4 && typeof createLanternStudy === 'function'
          ? createLanternStudy(drawerEl, overlayEl, asset, onStreamColor)
          : id === 5 && typeof createSnowStudy === 'function'
            ? createSnowStudy(drawerEl, overlayEl, asset, onStreamColor)
            : id === 6 && typeof createRainStudy === 'function'
              ? createRainStudy(drawerEl, overlayEl, asset, onStreamColor)
              : null;
    currentTab = 'guan';
    studyMode = 'artifact';
    activeMotif = id === 2 ? 'pair' : id === 3 ? 'bloom' : id === 4 ? 'frame' : id === 5 ? 'prince' : id === 6 ? 'rain' : 'stars';
    quizRevealed = false;
    drawerEl.scrollTop = 0;
    if (gardenDesk) {
      drawerEl.innerHTML = gardenDesk.markup;
      wireDrawer();
    } else buildDrawer();
    renderOverlaySvg();
  }

  function buildDrawer() {
    const warpSegs = WARP_COLORS.map(w =>
      `<span class="v-seg" style="width:${w.pct}%;background:${w.hex}" title="${w.name} ${w.pct}%"></span>`
    ).join('');
    const warpLegend = WARP_COLORS.map(w =>
      `<div class="v-chip"><i style="background:${w.hex}"></i><span>${w.name}</span><b>${w.pct}%</b></div>`
    ).join('');

    let loomLines = '';
    for (let x = 8; x <= 292; x += 6) {
      const col = WARP_COLORS[(x / 6 | 0) % WARP_COLORS.length].hex;
      loomLines += `<line x1="${x}" y1="6" x2="${x}" y2="42" stroke="${col}" stroke-width="2.2" stroke-opacity="0.88"/>`;
    }
    for (let y = 12; y <= 36; y += 12) {
      loomLines += `<line x1="4" y1="${y}" x2="296" y2="${y}" stroke="#f3dfb6" stroke-width="1.2" stroke-dasharray="4 3" stroke-opacity="0.72"/>`;
    }

    const planetRows = PLANET_META.map(p => `
      <button class="v-planet" data-idx="${p.idx}" type="button" title="点击联动画布点亮并聆听${p.name}（${p.tone}音）">
        <span class="v-dot" style="background:${p.hex}"></span>
        <span class="v-pname"><strong>${p.name}</strong><small>${p.modern} · ${p.dir}</small></span>
        <span class="v-tag">${p.element} · ${p.colorName}</span>
        <span class="v-tone"><b>${p.tone}</b><small>${p.note}</small></span>
        <span class="v-meter"><i></i></span>
      </button>
    `).join('');

    const motifBtns = ARTIFACT_MOTIFS.map(m => `
      <button class="v-motif${m.id === activeMotif ? ' on' : ''}" data-motif="${m.id}" type="button">
        <div class="v-motif-h"><strong>${m.title}</strong><span>${m.badge}</span></div>
        <p>${m.desc}</p>
      </button>
    `).join('');

    drawerEl.innerHTML = `
      <div class="v-head">
        <div>
          <div class="v-kicker">纹生 · 卷一研习案</div>
          <h2>《五星出东方利中国》锦护膊</h2>
        </div>
        <button class="v-close" id="vis-close" aria-label="复展山河" title="收起研习案，复展山河">✕</button>
      </div>

      <div class="v-modebar">
        <div class="v-tabs" role="tablist" aria-label="研习四栏">
          <button class="v-tab on" data-tab="guan" role="tab" aria-selected="true">观锦</button>
          <button class="v-tab" data-tab="xi" role="tab" aria-selected="false">析纹</button>
          <button class="v-tab" data-tab="se" role="tab" aria-selected="false">识色</button>
          <button class="v-tab" data-tab="yi" role="tab" aria-selected="false">寻意</button>
        </div>
        <button class="v-stage-toggle" id="vis-mode-btn" type="button" title="在收景看2D原件与留景看3D画卷之间切换">留景对照</button>
      </div>

      <div class="v-panel on" data-panel="guan">
        <div class="v-meta">
          <span>1995 新疆民丰尼雅 M8</span>
          <span>汉晋 · 五重平纹经锦</span>
          <span>18.5 × 12.5 cm</span>
          <span id="vis-engine-badge">${getRenderMode()}</span>
        </div>
        <section class="v-sec">
          <div class="v-sec-t"><span>文物出处与技艺关联</span><small>37°58′N · 82°43′E</small></div>
          <p class="v-note">原件出土于新疆民丰县尼雅遗址 8 号墓，现藏新疆维吾尔自治区博物馆，为国家一级文物。左侧 2D 织锦按原件纹样比例呈现。</p>
          <p class="v-note" style="margin-top:7px">中国丝绸博物馆的复原复制研究借助了<strong>成都老官山汉墓提花织机</strong>复原成果，呈现汉代蜀锦提花技艺的脉络关联（原件产地不在此直接下定论）。</p>
        </section>
        <section class="v-sec">
          <div class="v-sec-t"><span>完整复原 21 字铭文</span><small>结合同墓「讨南羌」残片</small></div>
          <p class="v-inscription">「五星出东方利中国，讨南羌，四夷服，单于降，与天无极」</p>
          <p class="v-note">护膊原件可见「五星出东方利中国」八字，自右向左织于上下两排云气纹间。</p>
        </section>
      </div>

      <div class="v-panel" data-panel="xi">
        <div class="v-quiz">
          <div class="v-quiz-q">微考题：画卷里点亮了五颗星，这块汉锦原件上能找到几枚星纹？</div>
          <div class="v-quiz-actions">
            <button class="v-quiz-btn" data-ans="2" type="button">2 枚圆点星纹</button>
            <button class="v-quiz-btn" data-ans="5" type="button">5 枚完整星纹</button>
          </div>
          <div class="v-quiz-ans" id="vis-quiz-ans" hidden></div>
        </div>
        <section class="v-sec">
          <div class="v-sec-t"><span>点击纹样在左侧 2D 原件高亮定位</span><small>预制纹样标注</small></div>
          <div class="v-motifs">${motifBtns}</div>
        </section>
      </div>

      <div class="v-panel" data-panel="se">
        <section class="v-sec" style="border-top:0;padding-top:4px">
          <div class="v-sec-t"><span>五色经锦色谱与织造密度</span><small>220经 × 48纬 / cm</small></div>
          <div class="v-bar">${warpSegs}</div>
          <div class="v-legend">${warpLegend}</div>
          <div class="v-loom">
            <svg viewBox="0 0 300 48" aria-label="五重平纹经锦经纬密度剖面图">${loomLines}</svg>
            <div class="v-loom-cap"><span>五组经线显花 · 220根/cm</span><span>经纬比 4.6 : 1</span></div>
          </div>
        </section>
        <section class="v-sec">
          <div class="v-sec-t"><span>五星 · 五行 · 五音星谱</span><small>点击联动奏响五音</small></div>
          <div class="v-planets">${planetRows}</div>
        </section>
      </div>

      <div class="v-panel" data-panel="yi">
        <section class="v-sec" style="border-top:0;padding-top:4px">
          <div class="v-sec-t"><span>事实边界：文献实证 vs 场景艺术延展</span><small>严谨区分</small></div>
          <div class="v-split">
            <div class="v-card fact">
              <h3>文物与文献所载</h3>
              <ul>
                <li>铭文旁可见<strong>两枚红白圆点</strong>，馆方记述代表五星中的两星。</li>
                <li>纹样包含白虎、辟邪、仙鹤、凤凰与山状云气纹，对应汉代占星吉语。</li>
                <li>与老官山汉墓提花机的关联来自现代织造复制研究。</li>
              </ul>
            </div>
            <div class="v-card art">
              <h3>本卷场景艺术想象</h3>
              <ul>
                <li>将二星意象延展为天穹<strong>五颗连珠亮星</strong>并映射中国五音。</li>
                <li>由山状云气与丝路语境生发出昆仑雪峰、星湖、胡杨、孤灯旅人与城头烽燧。</li>
                <li>卷轴边饰为画面收束设计，不作为护膊原件实物送入研习。</li>
              </ul>
            </div>
          </div>
        </section>
        <section class="v-sec">
          <div class="v-sec-t"><span>纹样 → 数字音画转译路径</span><small>2D 原件 → HD-2D</small></div>
          <svg class="v-sankey" viewBox="0 0 316 122" aria-label="纹样到音画元素转译关系图">
            <defs>
              <linearGradient id="sg0" gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="206" y2="0"><stop offset="0%" stop-color="#efe2c6" stop-opacity=".85"/><stop offset="100%" stop-color="#ffd97a" stop-opacity=".95"/></linearGradient>
              <linearGradient id="sg1" gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="206" y2="0"><stop offset="0%" stop-color="#639962" stop-opacity=".85"/><stop offset="100%" stop-color="#ffaa6e" stop-opacity=".95"/></linearGradient>
              <linearGradient id="sg2" gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="206" y2="0"><stop offset="0%" stop-color="#dfa542" stop-opacity=".85"/><stop offset="100%" stop-color="#7ec7d4" stop-opacity=".95"/></linearGradient>
              <linearGradient id="sg3" gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="206" y2="0"><stop offset="0%" stop-color="#c84236" stop-opacity=".88"/><stop offset="100%" stop-color="#ff7d30" stop-opacity=".95"/></linearGradient>
            </defs>
            <path d="M110 18 C158 18, 158 18, 206 18" fill="none" stroke="url(#sg0)" stroke-width="5" stroke-opacity=".6"/>
            <path d="M110 47 C158 47, 158 47, 206 47" fill="none" stroke="url(#sg1)" stroke-width="5" stroke-opacity=".6"/>
            <path d="M110 76 C158 76, 158 76, 206 76" fill="none" stroke="url(#sg2)" stroke-width="5" stroke-opacity=".6"/>
            <path d="M110 105 C158 105, 158 105, 206 105" fill="none" stroke="url(#sg3)" stroke-width="5" stroke-opacity=".6"/>
            <path d="M110 18 C162 18, 154 76, 206 76" fill="none" stroke="#ffd880" stroke-width="1.4" stroke-dasharray="3 3" stroke-opacity=".48"/>
            <g font-size="11" fill="#f3dfb6">
              <rect x="2" y="7" width="108" height="22" rx="3" fill="#1d274c" stroke="#c8924d66"/><text x="56" y="22" text-anchor="middle">白丝汉隶 · 二星纹</text>
              <rect x="2" y="36" width="108" height="22" rx="3" fill="#1d274c" stroke="#63996266"/><text x="56" y="51" text-anchor="middle">山状云气 · 茱萸纹</text>
              <rect x="2" y="65" width="108" height="22" rx="3" fill="#1d274c" stroke="#dfa54266"/><text x="56" y="80" text-anchor="middle">白虎 · 辟邪 · 凤鹤</text>
              <rect x="2" y="94" width="108" height="22" rx="3" fill="#1d274c" stroke="#c8423666"/><text x="56" y="109" text-anchor="middle">丝路戍边吉语</text>
              <rect x="206" y="7" width="108" height="22" rx="3" fill="#2a2444" stroke="#ffd97a77"/><text x="260" y="22" text-anchor="middle">五星连珠 · 五音</text>
              <rect x="206" y="36" width="108" height="22" rx="3" fill="#2a2444" stroke="#ffaa6e77"/><text x="260" y="51" text-anchor="middle">昆仑雪峰 · 体积光</text>
              <rect x="206" y="65" width="108" height="22" rx="3" fill="#2a2444" stroke="#7ec7d477"/><text x="260" y="80" text-anchor="middle">孤灯旅马 · 星湖</text>
              <rect x="206" y="94" width="108" height="22" rx="3" fill="#2a2444" stroke="#ff7d3077"/><text x="260" y="109" text-anchor="middle">城头烽燧 · 狼烟</text>
            </g>
          </svg>
        </section>
      </div>

      <div class="v-foot">
        <button class="v-return" id="vis-return" type="button">复展山河 · 返回画卷</button>
      </div>
    `;

    wireDrawer();
  }

  function wireDrawer() {
    // The two volumes share the navigation and folding state, not the exhibits.
    const tabs = Array.from(drawerEl.querySelectorAll('.v-tab'));
    const panels = Array.from(drawerEl.querySelectorAll('.v-panel'));
    function selectTab(tabId) {
      currentTab = tabId;
      if (gardenDesk) drawerEl.scrollTop = 0;
      tabs.forEach(tb => {
        const on = tb.dataset.tab === tabId;
        tb.classList.toggle('on', on);
        tb.setAttribute('aria-selected', String(on));
      });
      panels.forEach(pn => pn.classList.toggle('on', pn.dataset.panel === tabId));
      // When entering "析纹", ensure we are in 2D artifact study mode so the motif highlights shine directly on the brocade!
      if (tabId === 'xi' && studyMode !== 'artifact') setStudyMode('artifact');
      if (onTabChange) onTabChange(tabId);
      renderOverlaySvg();
    }
    tabs.forEach((tb,i) => {
      tb.onclick = () => selectTab(tb.dataset.tab);
      tb.onkeydown = e => {
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();
        const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
        tabs[next].focus();
        selectTab(tabs[next].dataset.tab);
      };
    });

    // Wire motif selection inside "析纹"
    const mBtns = Array.from(drawerEl.querySelectorAll('.v-motif'));
    mBtns.forEach(btn => {
      btn.onclick = () => {
        activeMotif = btn.dataset.motif;
        mBtns.forEach(b => b.classList.toggle('on', b === btn));
        if (studyMode !== 'artifact') setStudyMode('artifact');
        renderOverlaySvg();
      };
    });

    // Wire micro-quiz ("画卷五星 vs 实物二星")
    const quizAns = drawerEl.querySelector('#vis-quiz-ans');
    if (gardenDesk) gardenDesk.bind(selectTab, setStudyMode);
    else drawerEl.querySelectorAll('.v-quiz-btn').forEach(btn => {
      btn.onclick = () => {
        quizRevealed = true;
        const ok = btn.dataset.ans === '2';
        activeMotif = 'stars';
        mBtns.forEach(b => b.classList.toggle('on', b.dataset.motif === 'stars'));
        if (studyMode !== 'artifact') setStudyMode('artifact');
        quizAns.hidden = false;
        quizAns.innerHTML = ok
          ? '<strong>答对了！</strong>左侧原件已高亮标出铭文旁的 <b>2 枚红白圆点星纹</b>（代表五星中的两星），画卷中的五颗亮星是艺术延展。'
          : '再细看左侧原件高亮处：护臂铭文旁其实只织出 <b>2 枚红白圆点星纹</b>（象征五星中的两星），其余三星与雪山旅人皆为本卷艺术延展。';
        renderOverlaySvg();
      };
    });

    // Wire 2D artifact <-> 3D scene side-by-side mode switch
    const modeBtn = drawerEl.querySelector('#vis-mode-btn');
    function setStudyMode(nextMode) {
      studyMode = nextMode;
      modeBtn.textContent = studyMode === 'artifact' ? '留景对照' : '收景观锦';
      renderOverlaySvg();
    }
    modeBtn.onclick = () => setStudyMode(studyMode === 'artifact' ? 'scene' : 'artifact');

    // Wire bi-directional Five-Planet rows
    rowEls = Array.from(drawerEl.querySelectorAll('.v-planet'));
    meterEls = rowEls.map(el => el.querySelector('.v-meter i'));
    rowEls.forEach(el => {
      el.onclick = () => onSelectStar(+el.dataset.idx);
    });

    const closeAction = () => {
      setActive(false);
      if (onReturnScene) onReturnScene();
    };
    drawerEl.querySelector('#vis-close').onclick = closeAction;
    drawerEl.querySelector('#vis-return').onclick = closeAction;
    const lightBtn = drawerEl.querySelector('#vis-light');
    if (lightBtn) {
      lightBtn.onclick = () => {
        setActive(false);
        if (onSwitchLight) onSwitchLight(currentTab==='xi'?activeMotif:null);
      };
    }
  }

  function renderOverlaySvg() {
    if (gardenDesk) {
      gardenDesk.render(studyMode,currentTab,activeMotif);
      return;
    }
    if (studyMode === 'scene') {
      const items = SCENE_CALLOUTS.map(c => `
        <g class="vo-item" data-id="${c.id}">
          <polyline class="vo-line" fill="none" stroke="#ffd885" stroke-width="1" stroke-opacity="0.72"/>
          <rect class="vo-node" width="6" height="6" fill="#ffeaad" stroke="#221933" stroke-width="1" transform="rotate(45)"/>
          <g class="vo-label">
            <rect class="vo-bg" rx="3" ry="3" fill="#131934de" stroke="#d8ae6c66" stroke-width="1"/>
            <text class="vo-t" fill="#ffe7b5" font-size="12" letter-spacing="0.06em">${c.title}</text>
            <text class="vo-s" fill="#b7bdd9" font-size="10.5">${c.sub}</text>
          </g>
        </g>
      `).join('');
      overlayEl.innerHTML = `<svg id="vis-svg" width="100%" height="100%">${items}</svg>`;
    } else {
      // Artifact mode: show crisp pulsing spotlight markers directly over the 1:1 2D Niya brocade when on "析纹" (or faint museum caption on "观锦")
      const motif = ARTIFACT_MOTIFS.find(m => m.id === activeMotif) || ARTIFACT_MOTIFS[0];
      const showSpots = currentTab === 'xi' || quizRevealed;
      const circles = showSpots ? motif.spots.map((sp, i) => `
        <g class="va-spot" data-idx="${i}">
          <circle class="va-ring" r="${sp.r}" fill="rgba(255,220,120,0.10)" stroke="#ffe28c" stroke-width="1.6" stroke-dasharray="4 3"/>
          <circle class="va-core" r="3" fill="#fff6cc" stroke="#2a1626" stroke-width="1"/>
          <rect class="va-tagbg" rx="2.5" ry="2.5" fill="#121731e8" stroke="#e2b86d88" stroke-width="1"/>
          <text class="va-tag" fill="#ffebb8" font-size="11.5" letter-spacing="0.06em">${sp.label}</text>
        </g>
      `).join('') : '';
      overlayEl.innerHTML = `
        <svg id="vis-svg" width="100%" height="100%">
          ${circles}
          <g class="va-cap">
            <rect class="va-capbg" rx="3" ry="3" fill="#111730d8" stroke="#c89f6455" stroke-width="1"/>
            <text class="va-capt" fill="#f3dcab" font-size="12" letter-spacing="0.1em">新疆尼雅遗址出土 · 汉晋《五星出东方利中国》锦护膊（原件纹样比例）</text>
          </g>
        </svg>`;
    }
  }

  let onToggleCallback = null;
  function setActive(next, notify = true) {
    active = !!next;
    if (active) {
      // Default to authentic symmetric "收景观锦" mode upon entering Study Desk
      studyMode = 'artifact';
      drawerEl.scrollTop = 0;
      const mb = drawerEl.querySelector('#vis-mode-btn');
      if (mb) mb.textContent = '留景对照';
      renderOverlaySvg();
    }
    drawerEl.classList.toggle('open', active);
    drawerEl.inert = !active;
    drawerEl.setAttribute('aria-hidden', String(!active));
    overlayEl.classList.toggle('on', active);
    if (notify && onToggleCallback) onToggleCallback(active);
  }

  function update(pointFn, kx, ky, vw, vh, litArray, telemetry, brocadeBox, studyFold) {
    // 1) Footer live golden silk audio waveforms
    drawSilkWave(waveLeft, telemetry, -1);
    drawSilkWave(waveRight, telemetry, 1);

    if (!active) return;
    if (gardenDesk) {
      gardenDesk.update(pointFn,kx,ky,vw,vh,brocadeBox,studyFold);
      return;
    }

    // 2) Live Five-Planet matrix status & meters
    for (let i = 0; i < rowEls.length; i++) {
      const isLit = !!litArray[i];
      rowEls[i].classList.toggle('lit', isLit);
      const level = clamp((isLit ? 0.28 : 0.04) + telemetry.starEnergies[i] * 0.72 + (isLit ? telemetry.energy * 0.45 : 0));
      meterEls[i].style.transform = `scaleX(${level.toFixed(3)})`;
    }

    const svg = overlayEl.querySelector('#vis-svg');
    if (!svg || vw < 760) return;

    // 3A) 2D Artifact Spotlight Positioning (smoothly fades in once brocade stands upright in 2D!)
    if (studyMode === 'artifact') {
      const visAlpha = smooth((studyFold - 0.72) / 0.28);
      svg.style.opacity = visAlpha.toFixed(3);
      if (visAlpha <= 0.01 || !brocadeBox) return;
      const motif = ARTIFACT_MOTIFS.find(m => m.id === activeMotif) || ARTIFACT_MOTIFS[0];
      const spots = svg.querySelectorAll('.va-spot');
      spots.forEach((g, idx) => {
        const sp = motif.spots[idx];
        if (!sp) return;
        const sx = brocadeBox.left + sp.u * brocadeBox.width;
        const sy = brocadeBox.top + sp.v * brocadeBox.height;
        const rPx = sp.r * (brocadeBox.width / 552);
        const ring = g.querySelector('.va-ring');
        ring.setAttribute('cx', sx);
        ring.setAttribute('cy', sy);
        ring.setAttribute('r', rPx.toFixed(1));
        const core = g.querySelector('.va-core');
        core.setAttribute('cx', sx);
        core.setAttribute('cy', sy);
        const tag = g.querySelector('.va-tag');
        const tw = (tag.getComputedTextLength ? tag.getComputedTextLength() : sp.label.length * 12) + 12;
        const tx = sx - tw / 2;
        const ty = sy - rPx - 24;
        const bg = g.querySelector('.va-tagbg');
        bg.setAttribute('x', tx);
        bg.setAttribute('y', ty);
        bg.setAttribute('width', tw);
        bg.setAttribute('height', 20);
        tag.setAttribute('x', sx);
        tag.setAttribute('y', ty + 14);
        tag.setAttribute('text-anchor', 'middle');
      });
      // Bottom museum caption centered cleanly under the 2D scroll
      const cap = svg.querySelector('.va-cap');
      if (cap) {
        const ct = cap.querySelector('.va-capt');
        const cw = (ct.getComputedTextLength ? ct.getComputedTextLength() : 320) + 22;
        const cx = brocadeBox.left + brocadeBox.width / 2;
        const cy = brocadeBox.top + brocadeBox.height + 56;
        const bg = cap.querySelector('.va-capbg');
        bg.setAttribute('x', cx - cw / 2);
        bg.setAttribute('y', cy);
        bg.setAttribute('width', cw);
        bg.setAttribute('height', 26);
        ct.setAttribute('x', cx);
        ct.setAttribute('y', cy + 17);
        ct.setAttribute('text-anchor', 'middle');
      }
      return;
    }

    // 3B) 3D Scene Spatial Callouts ('scene' side-by-side mode)
    svg.style.opacity = '1';
    const safeRight = vw - 376;
    const k = opts.starScene?.();
    const aim = k && {
      'c-stars':[480,67,-.58],
      'c-peak':[593,113,-1.97],
      'c-tower':k.positions.fire,
      'c-lake':[479,355,k.depth(355)],
      'c-walker':[323,356,k.positions.lamp[2]]
    };
    SCENE_CALLOUTS.forEach((c, idx) => {
      const g = svg.children[idx];
      if (!g) return;
      const spot = aim?.[c.id];
      const [px, py] = spot ? pointFn(...spot) : pointFn(c.x, c.y, c.d);
      const sx = round(px * kx), sy = round(py * ky);
      let lx = sx + c.dx, ly = sy + c.dy;
      let align = c.align;
      if (lx > safeRight - 185) {
        lx = min(safeRight - 14, sx - 24);
        align = 'end';
      }
      if (lx < 190 && align === 'end') lx = max(190, sx - 16);
      ly = clamp(ly, 82, vh - 104);

      const elbowX = align === 'end' ? lx + 12 : lx - 12;
      g.querySelector('.vo-line').setAttribute('points', `${sx},${sy} ${elbowX},${ly} ${lx},${ly}`);
      g.querySelector('.vo-node').setAttribute('transform', `translate(${sx},${sy}) rotate(45) translate(-3,-3)`);

      const tEl = g.querySelector('.vo-t');
      const sEl = g.querySelector('.vo-s');
      const bg = g.querySelector('.vo-bg');
      const measured = max(
        tEl.getComputedTextLength ? tEl.getComputedTextLength() : c.title.length * 12.5,
        sEl.getComputedTextLength ? sEl.getComputedTextLength() : c.sub.length * 11.2
      );
      const boxW = round(measured) + 20;
      const boxH = 38;
      const bx = align === 'end' ? lx - boxW - 4 : lx + 4;
      const by = ly - boxH * 0.5;
      bg.setAttribute('x', bx);
      bg.setAttribute('y', by);
      bg.setAttribute('width', boxW);
      bg.setAttribute('height', boxH);
      tEl.setAttribute('x', bx + 10);
      tEl.setAttribute('y', by + 16);
      sEl.setAttribute('x', bx + 10);
      sEl.setAttribute('y', by + 31);
    });
  }

  function drawSilkWave(canvas, telemetry, dir) {
    if (!canvas) return;
    const g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height, mid = h / 2;
    g.clearRect(0, 0, w, h);
    const grad = g.createLinearGradient(dir < 0 ? 0 : w, 0, dir < 0 ? w : 0, 0);
    grad.addColorStop(0, 'rgba(205,164,116,0)');
    grad.addColorStop(0.65, telemetry.enabled ? 'rgba(242,202,126,0.88)' : 'rgba(205,164,116,0.78)');
    grad.addColorStop(1, telemetry.enabled ? 'rgba(255,235,176,1)' : 'rgba(220,182,128,0.95)');
    g.strokeStyle = grad;
    g.lineWidth = 1.25;
    g.beginPath();
    const n = telemetry.wave.length;
    const nowSec = performance.now() * 0.004;
    for (let i = 0; i < w; i += 2) {
      const u = i / (w - 1);
      const env = dir < 0 ? smooth(u / 0.7) : smooth((1 - u) / 0.7);
      const sample = telemetry.enabled
        ? telemetry.wave[min(n - 1, floor(u * n))] + sin(u * 9 + nowSec * dir) * 0.14
        : 0;
      const amp = telemetry.enabled ? (2.2 + telemetry.energy * 14.0) : 0;
      const y = mid + sample * amp * env;
      if (i === 0) g.moveTo(i, y);
      else g.lineTo(i, y);
    }
    g.stroke();
  }

  buildDrawer();
  renderOverlaySvg();

  return {
    get active() { return active; },
    get studyMode() { return studyMode; },
    get currentTab() { return currentTab; },
    setVolume,
    focusStreamMotif(id) {
      if(!active||!gardenDesk||!drawerEl.querySelector('.v-motif[data-motif="'+id+'"]'))return;
      drawerEl.querySelector('.v-tab[data-tab="xi"]').click();
      drawerEl.querySelector('.v-motif[data-motif="'+id+'"]')?.click();
    },
    setActive,
    onToggle(fn) { onToggleCallback = fn; },
    update
  };
}
