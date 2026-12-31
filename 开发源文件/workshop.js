'use strict';
// 纹生 · 蜀锦馆。单一展品编号同时用于立体场景拾取、展签与键盘焦点。
function createWorkshop(opts) {
  const { rootEl, onEnterVolume, audio, toggleSound } = opts;
  const canvasEl=opts.canvasEl;
  const fxCanvas = rootEl.querySelector('#ws-fx');
  const fxCtx = fxCanvas.getContext('2d');
  const uiHost = rootEl.querySelector('#ws-ui');
  const tipEl = rootEl.querySelector('#ws-tip');
  const jinpuModal = rootEl.querySelector('#jinpu-modal');
  const previewToast = rootEl.querySelector('#ws-note');

  const gb=createMuseumEngine(canvasEl);
  const {W:CANVAS_W,H:CANVAS_H}=gb;
  const STORAGE_KEY = 'wensheng_jinpu_v1';
  const VOLUMES = [
    {
      num: '卷一', id: 1, title: '星汉长明', artifact: '“五星出东方利中国”锦', era: '汉晋 · 尼雅 M8',
      ready: true, colors: ['#193b8a', '#a82c26', '#557d4a', '#d49a3c', '#efe2c6'],
      action: '点亮五星，映照湖心星火，收景对照实物二枚圆点星纹与八字汉隶。',
      quote: '湖心收星火，万里照归途。'
    },
    {
      num: '卷二', id: 2, title: '花树双禽', artifact: '唐黄地花树对鸟纹锦', era: '唐 · 成都博物馆',
      ready: true, colors: ['#c88e32', '#48795d', '#335d91'],
      action: '轻点空枝，等双鸟相望。收景后找一找鸟喙衔着的绶带。',
      quote: GARDEN_VERSE
    },
    {
      num: '卷三', id: 3, title: '浣花春晓', artifact: '落花流水锦', era: '蜀锦织绣博物馆复原织造',
      ready: true, colors: STREAM_HUES.map(h=>h.hex),
      action: '点落枝头的红花，随它穿桥入湾。收起溪景，在锦上找一找花间的卷浪。',
      quote: STREAM_VERSE
    },
    {
      num: '卷四', id: 4, title: '灯火丰年', artifact: '灯笼锦（仿制）', era: '宋代蜀锦纹样 · 仿制',
      ready: true, colors: LANTERN_HUES.map(h=>h.hex),
      action: '轻点左前方树下的宫灯，看长街与桥下的四盏字灯相继亮起。收起长街，在锦上找一找宫灯两侧的垂穗。',
      quote: LANTERN_VERSE
    },
    {
      num: '卷五', id: 5, title: '踏雪寻梅', artifact: '明·太子绵羊锦（复制）', era: '成都蜀锦织绣博物馆藏',
      ready: true, colors: SNOW_HUES.map(h=>h.hex),
      action: '把冰上的落梅送回枝头。看雪岭破晓，在冰面画梅，轻点金笼放鸟。',
      quote: SNOW_VERSE
    },
    {
      num: '卷六', id: 6, title: '锦城听雨', artifact: '晚清三绝之雨丝锦', era: '成都博物馆刊载 · 晚清三绝',
      ready: true, colors: RAIN_HUES.map(h=>h.hex),
      action: '在楼阁的窗边拨响风铎，看灯火沿桥渡江。划过拱桥奏曲，再拨风铎重听。点线轴换色，点倚窗人送一盏菊灯。',
      quote: RAIN_VERSE
    }
  ];

  const OBJ = {
    VITRINE:1, LOOM:2, DYE_CASE:3, CODEX_CASE:4, INCENSE:5,
    RACK:6, PILLAR_LANTERN:7, PEDESTAL_2:8, PEDESTAL_3:9, PEDESTAL_4:10,
    PEDESTAL_5:11, PEDESTAL_6:12, TRACK_LIGHTS:13, CAT:14, WINDOW:15
  };
  const OBJ_TIPS = {
    [OBJ.VITRINE]: '“五星出东方利中国”锦 · 启卷《星汉长明》',
    [OBJ.LOOM]: '老官山式提花织机 · 随飞梭启卷',
    [OBJ.DYE_CASE]: '经纬五色 · 点亮丝线架',
    [OBJ.CODEX_CASE]: '文献展区 · 翻阅《锦谱》',
    [OBJ.INCENSE]: '博山铜香炉 · 点香或熄香',
    [OBJ.RACK]: '六色垂锦 · 查看各卷配色',
    [OBJ.PILLAR_LANTERN]: '廊下宫灯 · 点亮或熄灭',
    [OBJ.TRACK_LIGHTS]: '照锦灯 · 点亮或熄灭',
    [OBJ.CAT]: '守馆三花猫 · 轻抚听它打呼噜',
    [OBJ.WINDOW]: '临江画窗 · 切换时辰'
  };
  const skyCanvas = rootEl.querySelector('#ws-sky');
  const stage = rootEl.querySelector('#ws-stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const silk = weavePanels();
  const makeSwatchDataUrl = vol => vol.id === 1
    ? 'data:image/png;base64,' + BROCADE_PNG_B64
    : vol.id === 3 && typeof LUOHUA_PHOTO === 'string'
      ? LUOHUA_PHOTO
      : vol.id === 4 && typeof LANTERN_PHOTO === 'string'
        ? LANTERN_PHOTO
        : vol.id === 5 && typeof SNOW_PHOTO === 'string'
          ? SNOW_PHOTO
          : vol.id === 6 && typeof RAIN_PHOTO === 'string'
            ? RAIN_PHOTO
            : silk(vol.id).url;
  const MOODS=[
    {name:'暮色余晖',icon:'sunset'},
    {name:'星夜灯影',icon:'moon'},
    {name:'锦城细雨',icon:'rain'},
    {name:'晨间开馆',icon:'sun'},
    {name:'江楼暮雪',icon:'snow'}
  ];
  // Persistent 《锦谱》 progress in localStorage
  let collected = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) saved.forEach(id => {
      if (VOLUMES.some(v => v.id === id && v.ready)) collected.add(id);
    });
  } catch {}
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...collected])); } catch {}
  }
  function markCollected(volId) {
    if (collected.has(volId) || !VOLUMES.some(v => v.id === volId && v.ready)) return;
    collected.add(volId);
    saveProgress();
    refreshUI();
  }

  // Live Interactive Museum State
  const mState = {
    mood: 0,
    dyeLightOn: true,
    incenseOn: true,
    pillarLanternOn: true,
    ped4LanternOn: true,
    trackLightsOn: true,
    catHappyUntil: 0,
    catAimX: 0,catAimY: 0,
  };

  const pavilion=createPavilion(gb,OBJ,silk,mState);
  const VOL_TO_OBJ=Object.fromEntries(pavilion.stopIds.map((id,i)=>[i+1,id]));
  for(const v of VOLUMES.slice(1)) {
    OBJ_TIPS[VOL_TO_OBJ[v.id]] = v.num+'《'+v.title+'》 · '+(v.ready?'启卷':'织造中');
  }
  let frame = {x:0,y:0,w:CANVAS_W,h:CANVAS_H};
  let previousMood=-1, previousHover=-1, lastDraw=-1;
  const portrait=matchMedia('(max-aspect-ratio: 4/5) and (min-height: 480px)');
  const pointers=new Map();
  let zoom=1,drag=null,pinch=null,ignoreClick=false,offsetX=0,offsetY=0;
  let shelfOpen=portrait.matches, quietView=false, lastBake='';
  let mode='prologue',pt=0,t=0,hoverObjId=0,cardHoverObjId=0;
  let rafId=0,lastNow=performance.now(),lastAnimStamp=-1;
  let jinpuOpen=false,enteringTransition=0,noteTimer=null;
  let enteringVolume = 1;
  const ui=s=>uiHost.querySelector(s);
  function showNote(msg) {
    previewToast.textContent = msg;
    previewToast.classList.add('on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => previewToast.classList.remove('on'), 3200);
  }

  function triggerVolume(vol) {
    if(mode!=='hall' || enteringTransition>0 || jinpuOpen) return;
    if (audio) audio.tryUnlock();
    if (vol.ready) {
      enteringVolume = vol.id;
      clearHover();
      uiHost.inert=true;
      stage.inert=true;
      if (audio) audio.playInteraction('shuttle');
      enteringTransition = 0.001;
      fxCanvas.style.opacity = '1';
    } else {
      audio?.playInteraction('lamp');
      showNote(vol.num+'《'+vol.title+'》 · '+vol.artifact+'　尚在织造中');
    }
  }
  function placeStage(){
    const w=rootEl.clientWidth,h=rootEl.clientHeight;
    const top=portrait.matches?ui('.ws-top').getBoundingClientRect().bottom+12:0;
    const bottom=shelfOpen && !quietView ? ui('.ws-shelf').getBoundingClientRect().top-6
      :portrait.matches?ui('.ws-bottom').getBoundingClientRect().top-8:h;
    const areaH=max(1,bottom-top);
    const base=min(w/CANVAS_W,areaH/CANVAS_H);
    const sw=CANVAS_W*base*zoom,sh=CANVAS_H*base*zoom;
    const cx=w/2;
    const cy=top+areaH*.5;

    const limitX=max(0,(sw-w)*.5+8),limitY=max(0,(sh-areaH)*.5+8);
    offsetX=clamp(offsetX,-limitX,limitX);
    offsetY=clamp(offsetY,-limitY,limitY);
    frame={x:cx-sw/2+offsetX,y:cy-sh/2+offsetY,w:sw,h:sh};
    Object.assign(stage.style,{width:sw+'px',height:sh+'px',left:frame.x+'px',top:frame.y+'px'});
  }
  function resizeMuseumCanvas(){
    if(rootEl.hidden)return;
    placeStage();
    const w=rootEl.clientWidth,h=rootEl.clientHeight,dpr=min(devicePixelRatio||1,2);
    if(gb.backend==='WebGL2'){
      const scale=clamp(frame.w/CANVAS_W*dpr,1,3.5);
      canvasEl.width=round(CANVAS_W*scale);
      canvasEl.height=round(CANVAS_H*scale);
    }
    paintGallerySky(skyCanvas,mState.mood);
    previousMood=mState.mood;
    lastAnimStamp=-1;
  }
  function zoomAt(level,x=rootEl.clientWidth*.5,y=rootEl.clientHeight*.5){
    if(mode!=='hall'||enteringTransition||jinpuOpen)return;
    clearHover();
    if(level>1 && shelfOpen)toggleShelf(false);
    const next=clamp(level,1,portrait.matches?3.6:2.5);
    const ratio=next/zoom;
    offsetX=(x-frame.x-frame.w/2)*(1-ratio)+offsetX;
    offsetY=(y-frame.y-frame.h/2)*(1-ratio)+offsetY;
    zoom=next;
    if(zoom<1.015){zoom=1;offsetX=offsetY=0}
    rootEl.classList.toggle('zoomed',zoom>1);
    ui('#ws-zoom').setAttribute('aria-pressed',String(zoom>1));
    ui('#ws-zoom').setAttribute('aria-label',zoom>1?'恢复全景':'放大细看');
    placeStage();
    lastAnimStamp=-1;
  }
  function toggleShelf(open) {
    shelfOpen=!!open;
    if(shelfOpen && zoom>1) zoomAt(1);
    setQuiet(false);
    rootEl.classList.toggle('shelf-open',shelfOpen);
    ui('#ws-shelf-btn').setAttribute('aria-expanded',String(shelfOpen));
    ui('.ws-shelf').inert=!shelfOpen;
    clearHover();
    placeStage();
  }
  function setQuiet(yes){
    quietView=!!yes;
    rootEl.classList.toggle('quiet-view',quietView);
    placeStage();
    uiHost.inert=quietView||jinpuOpen||mode!=='hall'||enteringTransition>0;
    clearHover();
  }
  function screenToNative(e) {
    const r=canvasEl.getBoundingClientRect();
    return [floor((e.clientX-r.left)*CANVAS_W/r.width),floor((e.clientY-r.top)*CANVAS_H/r.height)];
  }
  function hitAt(e,[x,y]=screenToNative(e)) {
    if (x<0||x>=CANVAS_W||y<0||y>=CANVAS_H) return 0;
    const direct=gb.objId[y*CANVAS_W+x];
    if (direct || e.pointerType==='mouse') return direct;
    // Finger taps near a fine piece of joinery should land on the nearest exhibit.
    const reach=min(19,Math.ceil(9*CANVAS_W/frame.w));
    let nearest=reach*reach, best=0;
    for(let i=-reach;i<=reach;i++) for(let j=-reach;j<=reach;j++) {
      if(x+i<0||x+i>=CANVAS_W||y+j<0||y+j>=CANVAS_H) continue;
      const candidate=gb.objId[(y+j)*CANVAS_W+x+i],dist=i*i+j*j;
      if(candidate && dist<nearest) {nearest=dist;best=candidate;}
    }
    return best;
  }
  function nextMood(){
    audio?.tryUnlock();
    audio?.playInteraction('lamp');
    mState.mood=(mState.mood+1)%MOODS.length;
    refreshUI();
    showNote(MOODS[mState.mood].name);
  }
  function buildUI() {
    const cardsHtml = VOLUMES.map(v => `
      <button class="ws-book ${v.ready ? 'ready' : 'soon'}" data-vol="${v.id}" type="button">
        <div class="ws-swatch"><img src="${makeSwatchDataUrl(v)}" alt="${v.artifact}"></div>
        <div class="ws-bmeta">
          <div class="ws-bhead">
            <span class="ws-bnum">${v.num}</span>
            <span class="ws-badge">${v.ready ? '可启卷' : '织造中'}</span>
          </div>
          <strong>${v.title}</strong>
          <small>${v.artifact}</small>
        </div>
      </button>
    `).join('');

    uiHost.innerHTML = `
      <div class="ws-top">
        <div class="ws-brand">
          <div class="mark"><svg viewBox="0 0 28 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 4h6v5l-6 6 11 11 11-11-6-6V4h6M3 28h6v-5l-6-6L14 6l11 11-6 6v5h6M14 12l4 4-4 4-4-4z"/></svg></div>
          <div>
            <div class="ws-title">纹生 <span>蜀锦馆</span></div>
          </div>
        </div>
        <div class="ws-actions">
          <button type="button" class="ws-tool" id="ws-mood-btn" aria-label="切换时辰"><canvas width="18" height="18"></canvas><span></span></button>
          <button type="button" class="ws-tool" id="ws-sound" aria-label="切换声音"><canvas width="18" height="18"></canvas></button>
          <button type="button" class="ws-tool" id="ws-zoom" aria-pressed="false" aria-label="放大细看"><canvas width="18" height="18"></canvas></button>
          <button type="button" class="ws-tool" id="ws-replay-intro" aria-label="重观片头"><canvas width="18" height="18"></canvas></button>
          <button type="button" class="ws-tool" id="ws-jinpu-btn" aria-label="打开锦谱"><canvas width="18" height="18"></canvas><span>锦谱 <em id="ws-count"></em></span></button>
        </div>
      </div>
      <div class="ws-dock">
        <div id="ws-shelf" class="ws-shelf" role="group" aria-label="六卷蜀锦展签">${cardsHtml}</div>
        <div class="ws-bottom">
          <button class="ws-label" id="ws-shelf-btn" type="button" aria-controls="ws-shelf" aria-expanded="false"><canvas width="18" height="18"></canvas>六卷展签<span aria-hidden="true">⌃</span></button>
          <button class="ws-label" type="button" id="ws-start" data-obj="1">启卷 · 星汉长明<span aria-hidden="true">→</span></button>
        </div>
      </div>
    `;
    const signs=stage.querySelector('#ws-signs');
    const entries=[
      ...VOLUMES.map(v=>[VOL_TO_OBJ[v.id],v.num+' · '+v.title]),
      [OBJ.LOOM,'提花织机'],[OBJ.CAT,'小三花'],[OBJ.CODEX_CASE,'研习案'],
      [OBJ.DYE_CASE,'经纬五色'],[OBJ.WINDOW,'景窗'],[OBJ.PILLAR_LANTERN,'宫灯'],
      [OBJ.TRACK_LIGHTS,'展灯'],[OBJ.INCENSE,'香炉'],[OBJ.RACK,'六色垂锦']
    ];
    for(const [id,title] of entries){
      const [x,y]=pavilion.positions[id];
      const btn=document.createElement('button');
      btn.className='ws-sign'+(pavilion.stopIds.includes(id)?' ws-chapter':'');
      btn.type='button';
      btn.style.left=x*100/CANVAS_W+'%';
      btn.style.top=y*100/CANVAS_H+'%';
      btn.textContent=title;
      btn.setAttribute('aria-label',OBJ_TIPS[id]);
      btn.dataset.obj=id;
      signs.append(btn);
      btn.onclick=()=>handleMuseumClick(id);
    }
    uiHost.querySelectorAll('.ws-book').forEach(btn => {
      const id=+btn.dataset.vol;
      btn.dataset.obj=VOL_TO_OBJ[id];
      btn.onclick = () => handleMuseumClick(VOL_TO_OBJ[id]);
    });
    rootEl.querySelectorAll('[data-obj]').forEach(btn=>{
      const on=()=>{cardHoverObjId=+btn.dataset.obj;highlight(cardHoverObjId);};
      const off=()=>{cardHoverObjId=0;highlight(hoverObjId);};
      btn.onpointerenter=on;
      btn.onpointerleave=off;
      btn.onfocus=on;
      btn.onblur=off;
    });
    ui('#ws-start').onclick=()=>handleMuseumClick(OBJ.VITRINE);
    ui('#ws-mood-btn').onclick=nextMood;
    ui('#ws-sound').onclick=()=>{
      toggleSound();
      refreshUI();
    };
    ui('#ws-zoom').onclick=()=>zoomAt(zoom===1?(portrait.matches?2.25:1.58):1);
    ui('#ws-shelf-btn').onclick=()=>toggleShelf(!shelfOpen);
    for(const button of uiHost.querySelectorAll('.ws-tool')){
      button.onpointerenter=e=>{if(e.pointerType!=='touch')toolTip(button)};
      button.onfocus=()=>{if(button.matches(':focus-visible'))toolTip(button)};
      button.onpointerleave=button.onblur=()=>{tipEl.hidden=true};
    }
    ui('#ws-replay-intro').onclick=()=>{
      audio?.tryUnlock();
      clearHover();
      clearTimeout(noteTimer);
      previewToast.classList.remove('on');
      pt=0;
      mode='prologue';
      uiHost.inert=stage.inert=true;
      fxCanvas.style.opacity='1';
      rootEl.classList.add('in-prologue');
    };
    ui('#ws-jinpu-btn').onclick=()=>openJinpu(true);
    drawMuseumIcon(ui('#ws-zoom canvas'),'zoom');
    drawMuseumIcon(ui('#ws-jinpu-btn canvas'),'book');
    drawMuseumIcon(ui('#ws-replay-intro canvas'),'replay');
    drawMuseumIcon(ui('#ws-shelf-btn canvas'),'scrolls');
    toggleShelf(shelfOpen);
    refreshUI();
  }
  function toolTip(button){
    const box=button.getBoundingClientRect();
    tipEl.textContent=button.getAttribute('aria-label');
    tipEl.hidden=false;
    const gap=tipEl.offsetWidth*.5+8;
    tipEl.style.left=clamp(box.x+box.width*.5,gap,rootEl.clientWidth-gap)+'px';
    tipEl.style.top=(box.bottom+tipEl.offsetHeight+12)+'px';
  }
  function refreshUI() {
    ui('#ws-count').textContent=collected.size+' / 6';
    ui('#ws-jinpu-btn').setAttribute('aria-label','锦谱 · 已收录 '+collected.size+' / 6');
    const mood=MOODS[mState.mood],next=MOODS[(mState.mood+1)%MOODS.length];
    ui('#ws-mood-btn span').textContent=mood.name;
    ui('#ws-mood-btn').setAttribute('aria-label',mood.name+' · 切换时辰至'+next.name);
    if(ui('#ws-mood-btn').matches(':hover,:focus-visible') && !tipEl.hidden)toolTip(ui('#ws-mood-btn'));
    ui('#ws-sound').setAttribute('aria-label',audio?.enabled?'关闭声音':'开启声音');
    ui('#ws-sound').setAttribute('aria-pressed',String(!!audio?.enabled));
    drawMuseumIcon(ui('#ws-mood-btn canvas'),mood.icon);
    drawMuseumIcon(ui('#ws-sound canvas'),audio?.enabled?'sound':'muted');
    if(previousMood!==mState.mood && !rootEl.hidden && frame.w>0) {
      previousMood=mState.mood;
      paintGallerySky(skyCanvas,mState.mood);
      lastAnimStamp=-1;
    }
    uiHost.querySelectorAll('.ws-book.ready').forEach(btn => {
      const done = collected.has(Number(btn.dataset.vol));
      btn.classList.toggle('collected', done);
      btn.querySelector('.ws-badge').textContent = done ? '已入谱' : '可启卷';
    });
  }

  function openJinpu(show) {
    const wasOpen=jinpuOpen;
    jinpuOpen=Boolean(show);
    jinpuModal.classList.toggle('open',jinpuOpen);
    jinpuModal.inert=!jinpuOpen;
    jinpuModal.setAttribute('aria-hidden',String(!jinpuOpen));
    if(jinpuOpen)setQuiet(false);
    uiHost.inert=stage.inert=jinpuOpen || mode!=='hall' || enteringTransition>0;
    clearHover();
    if(!jinpuOpen) {
      if(wasOpen && mode==='hall') uiHost.querySelector('#ws-jinpu-btn').focus({preventScroll:true});
      return;
    }
    const rows = VOLUMES.map(v => {
      const done = collected.has(v.id);
      return `
        <div class="jp-item ${done ? 'done' : ''} ${v.ready ? 'ready' : ''}">
          <img src="${makeSwatchDataUrl(v)}" alt="${v.artifact}">
          <div class="jp-info">
            <div class="jp-h"><strong>${v.num} · ${v.title}</strong><span>${done ? '已收录' : (v.ready ? '待研习收录' : '未织造')}</span></div>
            <div class="jp-art">${v.artifact} · ${v.era}</div>
            <p>${done ? `「${v.quote}」` : v.action}</p>
            ${v.ready ? `<button class="jp-enter" id="jp-enter-v${v.id}" data-enter="${v.id}" type="button">${done ? '重游' : '启卷'}《${v.title}》 →</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
    jinpuModal.innerHTML = `
      <div class="jp-card">
        <div class="jp-top">
          <div>
            <div class="v-kicker">纹生 · 蜀锦图谱录</div>
            <h2>《锦 谱》<span>已收录 ${collected.size} / 6 卷</span></h2>
          </div>
          <button class="v-close" id="jp-close" type="button" aria-label="关闭锦谱">✕</button>
        </div>
        <div class="jp-grid">${rows}</div>
        <div class="jp-foot">
          <span>点亮五星、引来双鸟或读至各卷「寻意」，即可收录该卷。进度保存在当前浏览器。</span>
        </div>
      </div>
    `;
    const close=jinpuModal.querySelector('#jp-close');
    close.onclick=()=>openJinpu(false);
    close.focus({preventScroll:true});
    jinpuModal.querySelectorAll('[data-enter]').forEach(btn => {
      btn.onclick = () => {
        openJinpu(false);
        triggerVolume(VOLUMES[Number(btn.dataset.enter) - 1]);
      };
    });
  }

  const easeOut = u => 1 - (1 - clamp(u)) ** 3;

  function drawPrologueOverlay() {
    fxCtx.clearRect(0, 0, 960, 540);
    const uLine = clamp((pt - 0.45) / 1.15);
    const uWeave = clamp((pt - 1.05) / 1.05);
    const uFade = clamp((pt - 2.05) / 0.85);
    const veil = 1 - uFade;
    if (veil <= 0.01) return;

    fxCtx.fillStyle = `rgba(10,13,28,${veil.toFixed(3)})`;
    fxCtx.fillRect(0, 0, 960, 540);

    const titleIn = clamp(pt / 0.55);
    fxCtx.globalAlpha = veil * titleIn;
    const sy = 212 - uWeave * 20;
    pixelGlow(fxCtx, 480, sy + 16, 120, 48, '#a6383230', 4, 1.8);
    rect(fxCtx, 463, sy - 38, 34, 38, '#8c332c');
    rect(fxCtx, 461, sy - 40, 38, 1, '#c96b4d');
    rect(fxCtx, 461, sy + 2, 38, 1, '#c96b4d');
    rect(fxCtx, 461, sy - 40, 1, 43, '#c96b4d');
    rect(fxCtx, 498, sy - 40, 1, 43, '#c96b4d');
    fxCtx.fillStyle = '#ffe2b0';
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    fxCtx.font = '600 18px "STKaiti","KaiTi","Songti SC",serif';
    fxCtx.fillText('纹', 480, sy - 19);
    fxCtx.font = '500 44px "STKaiti","KaiTi","Songti SC",serif';
    fxCtx.fillStyle = '#ffebb8';
    fxCtx.fillText('纹   生', 480, sy + 30);
    fxCtx.font = '14px "STKaiti","KaiTi","Songti SC",serif';
    fxCtx.fillStyle = '#c8b38f';
    fxCtx.fillText('蜀 锦 陈 设 小 馆 · 互 动 音 画 志', 480, sy + 64);

    if (uLine > 0) {
      const halfSpan = easeOut(uLine) * 430;
      const ty = 312;
      const warps = ['#1e469e', '#b83730', '#588a54', '#dfa342', '#efe1c0'];
      if (uWeave > 0) {
        for (let i = -28; i <= 28; i++) {
          const wx = 480 + i * 14;
          if (abs(wx - 480) > halfSpan) continue;
          const local = clamp((uWeave - abs(i) / 48) * 2.2);
          if (local <= 0) continue;
          const wh = local * 60;
          fxCtx.globalAlpha = veil * local * 0.65;
          rect(fxCtx, wx, ty - wh, 1, wh * 2, warps[abs(i) % 5]);
          if (local > 0.5) dot(fxCtx, wx, ty, '#ffe6a8', 2);
        }
      }
      fxCtx.globalAlpha = veil;
      rect(fxCtx, 480 - halfSpan, ty - 1, halfSpan * 2, 3, '#b8322c');
      rect(fxCtx, 480 - halfSpan, ty, halfSpan * 2, 1, '#ff9d6e');
      if (uLine < 0.98) {
        for (const side of [-1, 1]) {
          const sx = 480 + side * halfSpan;
          pixelGlow(fxCtx, sx, ty, 14, 14, '#ff984890', 4, 1.8);
          dot(fxCtx, sx, ty, '#fff6cc', 2);
        }
      }
    }
    fxCtx.globalAlpha = 1;
  }

  function drawEnterTransition() {
    fxCtx.clearRect(0, 0, 960, 540);
    const p = clamp(enteringTransition);
    const halfW = easeOut(p) * 480;
    fxCtx.globalAlpha = p * 0.94;
    rect(fxCtx, 0, 0, 960, 540, '#0a0e21');
    fxCtx.globalAlpha = sin(p * PI);
    rect(fxCtx, 480 - halfW, 269, halfW * 2, 2, '#d94b3b');
    pixelGlow(fxCtx, 480, 270, 128, 24, '#ffae5478', 4, 1.8);
    fxCtx.globalAlpha = 1;
  }

  function renderMuseumFrame() {
    const hover=cardHoverObjId || hoverObjId;
    const key=[mState.mood,mState.dyeLightOn,mState.ped4LanternOn,mState.pillarLanternOn,
      mState.trackLightsOn,mState.incenseOn].join('/');
    const changed=lastAnimStamp<0 || hover!==previousHover || lastBake!==key;
    if(!changed && (t-lastDraw<(reduced.matches?.18:.042) || jinpuOpen))return;
    lastDraw=lastAnimStamp=t;
    previousHover=hover;
    if(lastBake!==key){pavilion.bake();lastBake=key;}
    pavilion.animate(t,hover,reduced.matches);
  }
  function finishPrologue(){
    mode='hall';
    fxCtx.clearRect(0,0,960,540);
    fxCanvas.style.opacity='0';
    rootEl.classList.remove('in-prologue');
    uiHost.inert=stage.inert=false;
    clearHover();
  }
  function loop(now) {
    if(mode==='hidden') return;
    rafId=requestAnimationFrame(loop);
    if(document.hidden) {lastNow=now;return;}
    const dt=clamp((now-lastNow)*.001,0,.05);
    lastNow=now;
    t+=dt;
    renderMuseumFrame();
    if(mode==='prologue') {
      pt+=dt;
      drawPrologueOverlay();
      if(pt>=2.92) finishPrologue();
    } else if(enteringTransition>0) {
      enteringTransition+=dt/.42;
      drawEnterTransition();
      if(enteringTransition>=1) {
        enteringTransition=0;
        fxCtx.clearRect(0,0,960,540);
        fxCanvas.style.opacity='0';
        onEnterVolume(enteringVolume);
      }
    }
  }

  function show(withPrologue=false) {
    mode=withPrologue?'prologue':'hall';
    pt=0; enteringTransition=0; lastAnimStamp=-1;
    rootEl.hidden=false;
    rootEl.classList.toggle('in-prologue',withPrologue);
    stage.inert=uiHost.inert=withPrologue;
    fxCanvas.style.opacity=withPrologue?'1':'0';
    clearHover();
    zoom=1;offsetX=offsetY=0;
    rootEl.classList.remove('zoomed');
    ui('#ws-zoom').setAttribute('aria-pressed','false');
    ui('#ws-zoom').setAttribute('aria-label','放大细看');
    toggleShelf(portrait.matches);
    resizeMuseumCanvas();
    refreshUI();
    renderMuseumFrame();
    if(!withPrologue) fxCtx.clearRect(0,0,960,540);
    lastNow=performance.now();
    cancelAnimationFrame(rafId);
    rafId=requestAnimationFrame(loop);
  }

  function hide() {
    mode='hidden';
    drag=pinch=null;pointers.clear();
    cancelAnimationFrame(rafId);
    clearTimeout(noteTimer);
    previewToast.classList.remove('on');
    rootEl.hidden=true;
    openJinpu(false);
  }

  function handleMuseumClick(id) {
    if(mode!=='hall'||jinpuOpen||enteringTransition)return;
    audio?.tryUnlock();
    switch(id){
      case OBJ.VITRINE:
      case OBJ.LOOM:
        triggerVolume(VOLUMES[0]);return;
      case OBJ.CODEX_CASE:
        audio?.playInteraction('lamp');openJinpu(true);return;
      case OBJ.CAT:
        mState.catHappyUntil=t+3.6;
        tipEl.hidden=true;
        audio?.playInteraction('purr');
        break;
      case OBJ.WINDOW:
        nextMood();break;
      case OBJ.RACK:
        audio?.playInteraction('lamp');
        showNote('垂锦从左至右，依次是汉青、唐黄、青绿、绛红、藏青和雨丝六卷的主色。');break;
      case OBJ.INCENSE:
        mState.incenseOn=!mState.incenseOn;
        audio?.playInteraction(mState.incenseOn?'fireOn':'fireOff');break;
      case OBJ.PILLAR_LANTERN:
        mState.pillarLanternOn=!mState.pillarLanternOn;
        audio?.playInteraction('lamp');break;
      case OBJ.DYE_CASE:
        mState.dyeLightOn=!mState.dyeLightOn;
        audio?.playInteraction('lamp');break;
      case OBJ.TRACK_LIGHTS:
        mState.trackLightsOn=!mState.trackLightsOn;
        audio?.playInteraction('lamp');break;
      default:{
        const volume=pavilion.stopIds.indexOf(id);
        if(volume<1)return;
        triggerVolume(VOLUMES[volume]);
      }
    }
    lastAnimStamp=-1;
  }

  function highlight(hit) {
    rootEl.querySelectorAll('[data-obj]').forEach(btn=>{
      const id=+btn.dataset.obj;
      btn.classList.toggle('hi',hit===id || (id===OBJ.VITRINE && hit===OBJ.LOOM && btn.classList.contains('ws-book')));
    });
  }
  function clearHover(){
    hoverObjId=cardHoverObjId=0;
    tipEl.hidden=true;
    canvasEl.style.cursor=zoom>1?'grab':'default';
    highlight(0);
  }

  function handlePointer(e){
    if(mode!=='hall'||jinpuOpen||enteringTransition)return;
    if(pointers.has(e.pointerId)){
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if(pinch&&pointers.size===2){
        const [a,b]=[...pointers.values()];
        const scale=hypot(a[0]-b[0],a[1]-b[1])/pinch.distance;
        zoomAt(pinch.level*scale,(a[0]+b[0])/2,(a[1]+b[1])/2);
        return;
      }
      if(drag&&zoom>1){
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(hypot(dx,dy)>4 || ignoreClick){
          ignoreClick=true;clearHover();
          offsetX=drag.ox+dx;offsetY=drag.oy+dy;
          canvasEl.style.cursor='grabbing';placeStage();return;
        }
      }
    }
    if(e.pointerType==='touch')return;
    const pos=screenToNative(e),hit=hitAt(e,pos);
    if(hit===OBJ.CAT){
      const [cx,cy]=pavilion.positions[OBJ.CAT];
      mState.catAimX=clamp((pos[0]-cx+10)/19,-1,1);
      mState.catAimY=clamp((pos[1]-cy+6)/14,-1,1);
    }
    if(hit!==hoverObjId) {
      hoverObjId=hit;
      canvasEl.style.cursor=hit?'pointer':zoom>1?'grab':'default';
      highlight(hit);
    }
    if(quietView || !hit || !OBJ_TIPS[hit] || (hit===OBJ.CAT && t<mState.catHappyUntil)) {tipEl.hidden=true;return;}
    tipEl.textContent=OBJ_TIPS[hit];
    tipEl.hidden=false;
    const gap=tipEl.offsetWidth*.5+8;
    tipEl.style.left=clamp(e.clientX,gap,rootEl.clientWidth-gap)+'px';
    const above=hit===OBJ.CAT ? frame.y+(pavilion.positions[OBJ.CAT][1]-18)*frame.h/CANVAS_H : e.clientY;
    tipEl.style.top=max(tipEl.offsetHeight+24,min(above,e.clientY)-12)+'px';
  }
  canvasEl.addEventListener('pointermove',handlePointer);
  canvasEl.addEventListener('pointerdown',e=>{
    if(mode!=='hall'||jinpuOpen||enteringTransition||e.button!==0)return;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    canvasEl.setPointerCapture(e.pointerId);
    if(pointers.size===1){
      ignoreClick=false;
      drag={x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY};
    }else if(pointers.size===2){
      const [a,b]=[...pointers.values()];
      pinch={distance:max(4,hypot(a[0]-b[0],a[1]-b[1])),level:zoom};
      ignoreClick=true;drag=null;
    }
  });
  function release(e){
    pointers.delete(e.pointerId);
    if(pointers.size<2)pinch=null;
    if(!pointers.size)drag=null;
    if(ignoreClick)clearHover();
  }
  canvasEl.addEventListener('pointerup',release);
  canvasEl.addEventListener('pointercancel',release);
  canvasEl.addEventListener('pointerleave',clearHover);
  canvasEl.addEventListener('wheel',e=>{
    if(e.ctrlKey||jinpuOpen||mode!=='hall'||enteringTransition)return;
    e.preventDefault();
    zoomAt(zoom*Math.exp(-clamp(e.deltaY*.002,-.36,.36)),e.clientX,e.clientY);
  },{passive:false});
  canvasEl.addEventListener('click',e=>{
    if(e.button!==0 || ignoreClick || mode!=='hall'||jinpuOpen||enteringTransition)return;
    const id=hitAt(e);
    if(id)handleMuseumClick(id);
    else if(quietView)setQuiet(false);
    else if(shelfOpen)toggleShelf(false);
    else if(zoom===1)setQuiet(true);
  });
  rootEl.addEventListener('click',e=>{
    if(e.target===rootEl&&mode==='hall'&&!jinpuOpen&&!enteringTransition)setQuiet(!quietView);
  });
  function skipPrologue(){
    if(mode!=='prologue') return;
    if(audio) {audio.tryUnlock();audio.playInteraction('shuttle');}
    finishPrologue();
  }
  fxCanvas.addEventListener('pointerdown',e=>{
    if(mode!=='prologue')return;
    fxCanvas.setPointerCapture(e.pointerId);
    skipPrologue();
  });
  jinpuModal.addEventListener('click',e=>{if(e.target===jinpuModal) openJinpu(false);});
  window.addEventListener('keydown',e=>{
    if(mode==='hidden'||enteringTransition)return;
    if(e.key==='Escape'){
      if(jinpuOpen)openJinpu(false);
      else if(mode==='prologue')skipPrologue();
      else if(quietView)setQuiet(false);
      else if(zoom>1)zoomAt(1);
      else if(shelfOpen)toggleShelf(false);
    }else if(!jinpuOpen&&mode==='hall'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      if(e.code==='KeyH')setQuiet(!quietView);
      if(e.key==='+'||e.key==='=')zoomAt(zoom*1.3);
      if(e.key==='-')zoomAt(zoom/1.3);
    }
  });
  window.addEventListener('resize',()=>{if(mode!=='hidden')resizeMuseumCanvas()});
  portrait.addEventListener('change',()=>{if(mode!=='hidden')toggleShelf(portrait.matches)});
  silk.ready=()=>{lastBake='';lastAnimStamp=-1};
  renderMuseumFrame();
  buildUI();
  return {
    get mode() {return mode;},
    get collectedCount() {return collected.size;},
    get moodName() {return MOODS[mState.mood].name;},
    get renderer() {return gb.backend;},
    show, hide, markCollected, openJinpu
  };
}
