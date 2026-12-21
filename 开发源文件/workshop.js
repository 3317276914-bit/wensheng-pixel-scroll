'use strict';
// Pre-Scroll Hub: "纹生 · 蜀锦陈设小馆" (Cozy Miniature Shu Brocade Curio Museum)
// Built on exact 2:1 isometric pixel-locked G-Buffer + WebGL2 3D Voxel Raymarched Lighting/GI
// fused with Kingdom: Two Crowns' classical timber-stone museum gravitas and warm lantern chiaroscuro.
// 100% Authentic Museum Architecture: honed stone flagstones, inlaid brass borders, recessed illuminated wall showcase,
// slanted glass codex vitrine, brass stanchion ropes around the central 《五星出东方利中国》 vitrine,
// elevated Laoguanshan Jacquard Drawloom exhibition platform, 5 stepped exhibit pedestals, and gallery viewing bench.
function createWorkshop(opts) {
  const { rootEl, canvasEl, onEnterVolume1, audio } = opts;
  const fxCanvas = rootEl.querySelector('#ws-fx');
  const fxCtx = fxCanvas.getContext('2d');
  const uiHost = rootEl.querySelector('#ws-ui');
  const tipEl = rootEl.querySelector('#ws-tip');
  const jinpuModal = rootEl.querySelector('#jinpu-modal');
  const previewToast = rootEl.querySelector('#ws-note');

  const ME = window.MuseumEngine;
  const {
    CANVAS_W, CANVAS_H, ROOM_W, ROOM_D, ROOM_H, WINDOW_BOUNDS,
    MAT, NORM, MPAL, mixRgb, hueShift, normalize3,
    MuseumGBuffer, MuseumRenderer,
  } = ME;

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
      ready: false, colors: ['#c88e32', '#9c362e', '#4b7a5a', '#f2dcb0', '#3d2842'],
      action: '触枝引来另一只含绶鸟，对照花树团窠外环与对禽对称骨架。',
      quote: '繁枝衔绶带，双禽入团窠。'
    },
    {
      num: '卷三', id: 3, title: '浣花春晓', artifact: '落花流水锦', era: '传统蜀锦复原',
      ready: false, colors: ['#356e78', '#d97b7a', '#6a9e74', '#f4dec2', '#263f54'],
      action: '点落一朵春花随溪过桥，追看水纹曲线如何串联下一朵落花。',
      quote: '一瓣随流水，锦溪春色长。'
    },
    {
      num: '卷四', id: 4, title: '灯火丰年', artifact: '灯笼锦', era: '传统蜀锦仿制',
      ready: false, colors: ['#a62c2b', '#e6a83c', '#3d634a', '#fff0c4', '#2e1d36'],
      action: '点亮一盏宫灯引燃满街灯火，由谷穗流苏、蜜蜂与灯读“五谷丰登”。',
      quote: '千灯悬穗影，岁稔满锦城。'
    },
    {
      num: '卷五', id: 5, title: '踏雪寻梅', artifact: '太子绵羊锦', era: '传统蜀锦复制',
      ready: false, colors: ['#293f66', '#e8edf5', '#b84245', '#c89b52', '#42526e'],
      action: '拂落梅枝积雪，看骑羊童子缓步经过，找回梅枝、鸟笼与白羊。',
      quote: '雪轻梅影动，骑羊过寒林。'
    },
    {
      num: '卷六', id: 6, title: '锦城听雨', artifact: '雨丝锦', era: '非遗蜀锦代表',
      ready: false, colors: ['#394a6e', '#769cb2', '#b96c5a', '#d8caa8', '#202b47'],
      action: '轻触屋檐令雨线由疏至密，细读彩经与白经交错成雨的经纬秘技。',
      quote: '彩经如细雨，夜落锦官城。'
    }
  ];

  // Interactive Museum Exhibit & Lighting IDs
  const OBJ = {
    NONE:          0,
    VITRINE:       1, // Center Volume 1 "五星出东方利中国"锦 Vitrine (with brass stanchions & velvet ropes) -> Enter Vol 1
    LOOM:          2, // Left Raised Exhibition Platform: Han-Shu Laoguanshan Jacquard Drawloom -> Enter Vol 1
    DYE_CASE:      3, // Back-Left Illuminated Recessed Wall Showcase (Five Traditional Dyes & Han Brocade Specimen)
    CODEX_CASE:    4, // Back-Right Slanted-Glass Museum Codex Vitrine (《锦谱》 & Weaving Tools) -> Open 《锦谱》
    INCENSE:       5, // Antique Bronze Boshan Incense Censer on Corner Pedestal -> Toggle warm incense glow
    RACK:          6, // Six-Bolt Museum Textile Hanging Display Frame -> Preview six-volume color spectrum
    PILLAR_LANTERN:7, // Standing Carved Silk Palace Exhibition Lantern -> Toggle lantern light
    PEDESTAL_2:    8, // Individual Museum Pedestal: Vol 2 唐黄地花树对鸟纹锦
    PEDESTAL_3:    9, // Individual Museum Pedestal: Vol 3 落花流水锦
    PEDESTAL_4:    10,// Individual Museum Pedestal: Vol 4 灯笼锦 (Glowing Clickable Palace Lantern!)
    PEDESTAL_5:    11,// Individual Museum Pedestal: Vol 5 太子绵羊锦
    PEDESTAL_6:    12,// Individual Museum Pedestal: Vol 6 雨丝锦
    TRACK_LIGHTS:  13,// Upper Museum Brass Gallery Track Spotlights -> Toggle gallery ceiling track lighting
    CAT:           14,// Palace-Museum style snoozing guardian cat tucked beside drawloom platform
    WINDOW:        15,// Carved Shu Lattice Viewing Window -> Cycle museum time-of-day mood
  };

  const OBJ_TIPS = {
    [OBJ.VITRINE]:        '镇馆主展 · “五星出东方利中国”锦恒温展柜 · 点击启卷《星汉长明》',
    [OBJ.LOOM]:           '活态技艺展台 · 老官山式提花织机复原 · 点击穿针启卷《星汉长明》',
    [OBJ.DYE_CASE]:       '经纬五色壁龛展柜 · 天然染料标本与汉锦残片 · 点击开关龛内展灯',
    [OBJ.CODEX_CASE]:     '文献坡面展柜 · 蜀锦花本与《锦谱》善本 · 点击翻阅《锦谱》',
    [OBJ.INCENSE]:        '展厅博山铜香炉 · 点击开关香篆暖光',
    [OBJ.RACK]:           '六卷垂锦恒湿展架 · 青/黄/青绿/绛/藏青/雨丝色系陈列',
    [OBJ.PILLAR_LANTERN]: '展厅廊柱丝绢宫灯 · 点击开关宫灯',
    [OBJ.PEDESTAL_2]:     '二号展柱 · 卷二《花树双禽》唐黄地花树对鸟纹锦（织造中）',
    [OBJ.PEDESTAL_3]:     '三号展柱 · 卷三《浣花春晓》落花流水锦（织造中）',
    [OBJ.PEDESTAL_4]:     '四号展柱 · 卷四《灯火丰年》灯笼锦宫灯展品 · 点击开关展灯',
    [OBJ.PEDESTAL_5]:     '五号展柱 · 卷五《踏雪寻梅》太子绵羊锦（织造中）',
    [OBJ.PEDESTAL_6]:     '六号展柱 · 卷六《锦城听雨》雨丝锦（织造中）',
    [OBJ.TRACK_LIGHTS]:   '博物馆顶轨黄铜射灯 · 点击开关展厅顶灯',
    [OBJ.CAT]:            '文博馆守馆三花猫 · 轻抚听它打呼噜',
    [OBJ.WINDOW]:         '昆仑星夜花格景窗 · 点击切换展馆时辰天色',
  };

  // 4 Museum Lighting & Window Moods (Kingdom chiaroscuro + Whisper intimate warmth)
  const MOODS = [
    {
      id: 'night', name: '夜场观展', moodIdx: 0, rain: 0,
      sunDir: normalize3(0.32, -0.82, 0.48),
      sunColor: [0.62, 0.74, 1.0], sunIntensity: 0.58, beamIntensity: 0.56,
      ambientColor: [0.15, 0.14, 0.24], shadowTint: [0.08, 0.08, 0.18],
      bgTop: [0.04, 0.05, 0.11], bgBot: [0.09, 0.08, 0.16], bloomStrength: 0.45,
    },
    {
      id: 'dusk', name: '暮色余晖', moodIdx: 1, rain: 0,
      sunDir: normalize3(0.38, -0.84, 0.39),
      sunColor: [1.0, 0.66, 0.38], sunIntensity: 1.24, beamIntensity: 0.94,
      ambientColor: [0.25, 0.19, 0.25], shadowTint: [0.14, 0.09, 0.18],
      bgTop: [0.07, 0.06, 0.13], bgBot: [0.15, 0.10, 0.15], bloomStrength: 0.42,
    },
    {
      id: 'rain', name: '锦城夜雨', moodIdx: 2, rain: 1,
      sunDir: normalize3(0.28, -0.84, 0.46),
      sunColor: [0.54, 0.66, 0.85], sunIntensity: 0.36, beamIntensity: 0.22,
      ambientColor: [0.13, 0.14, 0.22], shadowTint: [0.08, 0.09, 0.17],
      bgTop: [0.04, 0.05, 0.10], bgBot: [0.08, 0.10, 0.15], bloomStrength: 0.48,
    },
    {
      id: 'morning', name: '晨间开馆', moodIdx: 3, rain: 0,
      sunDir: normalize3(0.42, -0.78, 0.46),
      sunColor: [1.0, 0.92, 0.74], sunIntensity: 1.38, beamIntensity: 0.86,
      ambientColor: [0.35, 0.33, 0.38], shadowTint: [0.17, 0.14, 0.23],
      bgTop: [0.08, 0.10, 0.18], bgBot: [0.15, 0.14, 0.20], bloomStrength: 0.32,
    },
  ];

  // Persistent 《锦谱》 progress in localStorage
  let collected = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) saved.forEach(id => collected.add(id));
  } catch {}
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...collected])); } catch {}
  }
  function markCollected(volId) {
    if (collected.has(volId)) return;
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
  };

  // ==================== Bake Authentic Miniature Shu Brocade Curio Museum ====================
  const gb = new MuseumGBuffer();
  const renderer = new MuseumRenderer(canvasEl);
  let fallback2D = null, fallbackImg = null;
  if (!renderer.ok) {
    fallback2D = canvasEl.getContext('2d');
    fallbackImg = new ImageData(CANVAS_W, CANVAS_H);
  }

  function bakeStaticMuseum() {
    gb.clear();
    drawMuseumArchitecture();
    drawLatticeViewingWindow();
    drawRecessedDyeWallCase();
    drawIncenseStand();
    drawLaoguanshanExhibitPlatform();
    drawCentralHeroVitrineWithStanchions();
    drawSlantedCodexVitrine();
    drawSixBoltTextileFrame();
    drawStandingPalaceLantern();
    drawFiveExhibitPedestals();
    drawMuseumViewingBench();
    drawGalleryWallTapestryAndPlaque();
    drawCatMat();
    gb.applySelectiveOutlines();
    gb.saveBaseSnapshot();
  }

  // 1. Grand Honed Stone Flagstone Gallery Floor (184x160) + Inlaid Brass Promenade + Soaring Timber-Pilastered Walls (H=96)
  function drawMuseumArchitecture() {
    const THICK = 6, SLAB = 7;
    gb.drawLeftFace(-THICK, ROOM_D, -SLAB, ROOM_W, 0, (wx, wy, wz) => {
      if (wz === 0) return MPAL.shellBevel;
      if (wz === -1) return MPAL.shellTop;
      return wz < -SLAB + 2 ? MPAL.shellDark : MPAL.shellMid;
    }, { mat: MAT.SHELL });
    gb.drawRightFace(ROOM_W, -THICK, -SLAB, ROOM_D, 0, (wx, wy, wz) => {
      if (wz === 0) return hueShift(MPAL.shellBevel, -0.14);
      if (wz === -1) return MPAL.shellMid;
      return MPAL.shellDark;
    }, { mat: MAT.SHELL });

    // Large 20x20 honed warm stone gallery flagstones + wide inlaid burnished brass promenade border!
    gb.drawTopFace(0, 0, ROOM_W, ROOM_D, 0, (wx, wy) => {
      const onOuterBrassX = (wx === 62 || wx === 126) && wy >= 44 && wy <= 102;
      const onOuterBrassY = (wy === 44 || wy === 102) && wx >= 62 && wx <= 126;
      if (onOuterBrassX || onOuterBrassY) return MPAL.brassMid;

      const tx = Math.floor(wx / 20), ty = Math.floor(wy / 20);
      const lx = ((wx % 20) + 20) % 20, ly = ((wy % 20) + 20) % 20;
      const tv = (tx * 5 + ty * 3) % 5;
      let col = tv === 0 ? MPAL.floorHi : (tv === 3 ? MPAL.floorLo : MPAL.floorMid);
      if (lx === 0 || ly === 0) col = mixRgb(col, MPAL.floorSeam, 0.56);
      else if (lx === 1 || ly === 1) col = hueShift(col, 0.08);
      if (wx >= ROOM_W - 1 || wy >= ROOM_D - 1) col = hueShift(col, 0.14);
      if (wx <= 1 || wy <= 1) col = hueShift(col, -0.18);
      return col;
    }, { mat: MAT.GLOSSY });
    gb.fillVoxelBox(-THICK, -THICK, -SLAB, ROOM_W, ROOM_D, 0, 255, MPAL.floorMid);

    // Soaring Museum Exhibition Walls (H=96): mahogany dado (0..20), carved full-height architectural timber pilasters,
    // calm linen-stone gallery wall bays, & crown gallery frieze!
    function galleryWall(along, wz, isLeftWall) {
      if (wz >= ROOM_H - 6) {
        if (wz === ROOM_H - 6) return MPAL.brassLo;
        return MPAL.mahogLo;
      }
      if (wz <= 3) return wz === 3 ? MPAL.nanmuLo : MPAL.mahogDark;
      const pilaster = isLeftWall
        ? (along <= 4 || (along >= 60 && along <= 64) || (along >= 154 && along <= 159))
        : (along <= 4 || (along >= 27 && along <= 30) || (along >= 106 && along <= 110) || (along >= 166 && along <= 170));
      if (pilaster && wz < ROOM_H - 6) {
        return (along % 3 === 0) ? MPAL.mahogHi : MPAL.mahogMid;
      }
      if (wz >= 19 && wz <= 21) {
        return wz === 21 ? MPAL.brassMid : (wz === 19 ? MPAL.mahogDark : MPAL.mahogHi);
      }
      if (wz < 19) {
        const pw = 20, lx = along % pw;
        let col = MPAL.mahogLo;
        if (lx === 0 || lx === 1) col = MPAL.mahogDark;
        else if (lx === 2) col = MPAL.mahogHi;
        else if (lx >= 4 && lx <= pw - 4 && wz >= 6 && wz <= 16) {
          if (lx === 4 || wz === 16) col = MPAL.mahogDark;
          else if (lx === pw - 4 || wz === 6) col = MPAL.mahogHi;
          else col = MPAL.mahogMid;
        }
        return col;
      }
      let col = isLeftWall ? MPAL.plasterMid : mixRgb(MPAL.plasterHi, MPAL.plasterMid, 0.35);
      if (wz > 74) col = mixRgb(col, MPAL.plasterLo, 0.24);
      return col;
    }

    gb.drawRightFace(0, 0, 0, ROOM_D, ROOM_H, (wx, wy, wz) => galleryWall(wy, wz, true), { mat: MAT.MATTE });
    gb.drawTopFace(-THICK, -THICK, 0, ROOM_D, ROOM_H, (wx, wy) =>
      (wx === 0 || wy === ROOM_D) ? MPAL.shellBevel : ((wx === -THICK || wy === -THICK) ? MPAL.shellMid : MPAL.shellTop),
      { mat: MAT.SHELL });
    gb.drawLeftFace(-THICK, ROOM_D, 0, 0, ROOM_H, (wx) => wx === 0 ? MPAL.shellBevel : MPAL.shellMid, { mat: MAT.SHELL });
    gb.fillVoxelBox(-THICK, -THICK, 0, 0, ROOM_D, ROOM_H, 255, MPAL.plasterMid);

    const win = WINDOW_BOUNDS;
    gb.drawLeftFace(0, 0, 0, ROOM_W, ROOM_H, (wx, wy, wz) => {
      if (wx >= win.x0 && wx <= win.x1 && wz >= win.z0 && wz <= win.z1) return null;
      return galleryWall(wx, wz, false);
    }, { mat: MAT.MATTE });
    gb.drawTopFace(0, -THICK, ROOM_W, 0, ROOM_H, (wx, wy) =>
      (wy === 0 || wx === ROOM_W) ? MPAL.shellBevel : (wy === -THICK ? MPAL.shellMid : MPAL.shellTop),
      { mat: MAT.SHELL });
    gb.drawRightFace(ROOM_W, -THICK, 0, 0, ROOM_H, (wx, wy) => wy === 0 ? hueShift(MPAL.shellBevel, -0.12) : MPAL.shellDark,
      { mat: MAT.SHELL });
    gb.fillVoxelBox(0, -THICK, 0, ROOM_W, 0, ROOM_H, 255, MPAL.plasterHi);
    gb.fillVoxelBox(win.x0 + 1, -THICK - 2, win.z0 + 1, win.x1 - 1, 1, win.z1 - 1, 0);

    // High Architectural Brass Museum Spotlight Track Rails (wz = 86..87.5)
    gb.drawIsoBox(1, 10, 86, 2.5, 150, 87.5, { topColor: MPAL.mahogDark, leftColor: MPAL.brassLo, mat: MAT.GLOSSY, objId: OBJ.TRACK_LIGHTS, outline: 0.5 });
    gb.drawIsoBox(10, 1, 86, 166, 2.5, 87.5, { topColor: MPAL.mahogDark, leftColor: MPAL.brassLo, mat: MAT.GLOSSY, objId: OBJ.TRACK_LIGHTS, outline: 0.5 });
  }

  // 2. Soaring Twin-Bay Carved Shu Lattice Museum Viewing Window (wx: 34..102, wz: 28..82)
  function drawLatticeViewingWindow() {
    const { x0, x1, z0, z1 } = WINDOW_BOUNDS;
    const recY = -5;
    gb.drawLeftFace(x0 + 1, recY, z0 + 1, x1 - 1, z1 - 1, () => [130, 175, 220], { mat: MAT.GLASS, objId: OBJ.WINDOW });
    gb.drawRightFace(x0, recY, z0, 0, z1, (wx, wy) => wy === 0 ? MPAL.mahogHi : MPAL.stoneMid, { mat: MAT.MATTE, objId: OBJ.WINDOW });
    gb.drawTopFace(x0, recY, x1, 0, z0, (wx, wy) => wy >= -1 ? MPAL.mahogHi : MPAL.stoneHi, { mat: MAT.MATTE, objId: OBJ.WINDOW });

    gb.drawIsoBox(x0 - 2, 0, z1, x1 + 2, 1.5, z1 + 2.5, { topColor: MPAL.mahogHi, leftColor: MPAL.mahogLo, objId: OBJ.WINDOW, outline: 0.65 });
    gb.drawIsoBox(x0 - 2, 0, z0 - 2, x1 + 2, 2, z0, { topColor: MPAL.mahogHi, leftColor: MPAL.brassLo, objId: OBJ.WINDOW, outline: 0.65 });
    gb.drawIsoBox(x0 - 2, 0, z0, x0, 1.5, z1, { topColor: MPAL.mahogHi, objId: OBJ.WINDOW, outline: 0.55 });
    gb.drawIsoBox(x1, 0, z0, x1 + 2, 1.5, z1, { topColor: MPAL.mahogHi, objId: OBJ.WINDOW, outline: 0.55 });

    // Grand twin-bay carved Shu fretwork mullions (stately central post + slim lattice divisions)
    gb.drawIsoBox(x0 + 33, -3, z0 + 1, x0 + 35, 0, z1 - 1, { topColor: MPAL.mahogHi, objId: OBJ.WINDOW, outline: 0.5, voxelOcc: 220 });
    for (const mx of [x0 + 16, x0 + 51]) {
      gb.drawIsoBox(mx, -2, z0 + 1, mx + 1, -1, z1 - 1, { topColor: MPAL.mahogHi, objId: OBJ.WINDOW, outline: 0.4, voxelOcc: 190 });
    }
    for (const mz of [z0 + 16, z0 + 34, z1 - 8]) {
      gb.drawIsoBox(x0 + 1, -2, mz, x1 - 1, -1, mz + 1, { topColor: mz === z1 - 8 ? MPAL.brassLo : MPAL.mahogHi, objId: OBJ.WINDOW, outline: 0.35, voxelOcc: 180 });
    }
  }

  // 3. Back-Left Illuminated Recessed Museum Wall Showcase ("经纬五色" 天然染料与汉锦壁龛展柜, wy: 14..52)
  function drawRecessedDyeWallCase() {
    const obj = OBJ.DYE_CASE;
    const x0 = 1, x1 = 16, y0 = 14, y1 = 52;
    gb.drawIsoBox(x0, y0 + 1, 0, x1 - 1, y1 - 1, 2, { topColor: MPAL.mahogDark, objId: obj, outline: 0.6 });
    gb.drawIsoBox(x0, y0, 2, x1, y1, 19, {
      topColor: MPAL.mahogHi, leftColor: MPAL.mahogMid, rightColor: MPAL.mahogLo,
      texFn: (f, wx, wy, wz, c) => {
        if (wz === 4 || wz === 17) return MPAL.brassMid;
        if (f === 'right' && wy >= 26 && wy <= 40 && wz >= 9 && wz <= 13) return MPAL.brassHi;
        return c;
      },
      mat: MAT.GLOSSY, objId: obj, outline: 0.75,
    });
    gb.drawIsoBox(x0, y0, 19, 4, y1, 64, { topColor: MPAL.indigoLo, rightColor: MPAL.indigoLo, objId: obj, outline: 0.5 });
    gb.drawIsoBox(x0, y0, 19, x1, y0 + 2, 64, { topColor: MPAL.mahogMid, objId: obj, outline: 0.65 });
    gb.drawIsoBox(x0, y1 - 2, 19, x1, y1, 64, { topColor: MPAL.mahogMid, objId: obj, outline: 0.65 });
    gb.drawIsoBox(x0, y0 - 1, 64, x1 + 1, y1 + 1, 68, {
      topColor: MPAL.mahogHi, leftColor: MPAL.brassLo, rightColor: MPAL.mahogMid, mat: MAT.GLOSSY, objId: obj, outline: 0.76,
    });

    // Five Crystal Museum Specimen Bell-Jars of the Five Traditional Shu Brocade Dyes
    const dyes = [
      [20, MPAL.hanBlueHi, MPAL.hanBlueMid],
      [26.5, MPAL.crimsonHi, MPAL.crimsonMid],
      [33, MPAL.jadeHi,    MPAL.jadeMid],
      [39.5, MPAL.ochreHi, MPAL.ochreMid],
      [46, MPAL.ivoryHi,   MPAL.ivoryMid],
    ];
    for (const [dy, hi, mid] of dyes) {
      gb.drawIsoCylinder(10, dy, 19.5, 21, 2.4, 2.4, { topColor: MPAL.brassMid, mat: MAT.GLOSSY, objId: obj, outline: 0.5 });
      gb.drawIsoCylinder(10, dy, 21, 27.5, 2.0, 2.0, {
        topColor: hi, sideColor: mid, taperTop: 0.85, mat: MAT.GLOSSY, objId: obj, outline: 0.6,
      });
    }

    // Conserved Han Brocade Medallion Specimen mounted on archival board inside upper velvet alcove
    gb.drawIsoBox(4, 22, 36, 6, 44, 57, { topColor: MPAL.ivoryMid, rightColor: MPAL.ivoryLo, objId: obj, outline: 0.55 });
    gb.drawRightFace(6.2, 24, 38, 42, 55, (wx, wy, wz) => {
      if (wy === 24 || wy === 42 || wz === 38 || wz === 55) return MPAL.brassMid;
      const d = Math.hypot(wy - 33, wz - 46.5);
      if (d < 4.0) return MPAL.crimsonHi;
      if (d < 6.2) return MPAL.ochreHi;
      if (Math.abs(wy - 33) < 1.3 || Math.abs(wz - 46.5) < 1.3) return MPAL.jadeHi;
      return MPAL.hanBlueMid;
    }, { mat: MAT.MATTE, objId: obj, depthBias: 0.28 });

    gb.drawLine3D(x1, y0 + 1, 19, x1, y0 + 1, 64, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x1, y1 - 1, 19, x1, y1 - 1, 64, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawRightFace(x1, y0 + 2, 20, y1 - 2, 63, (wx, wy, wz) => {
      const diag = Math.abs((wy - y0) * 0.9 + (wz - 20) - 38);
      return diag < 1.5 ? { rgb: MPAL.glassSpec, alpha: 0.28 } : { rgb: MPAL.glassTint, alpha: 0.08 };
    }, { mat: MAT.GLOSSY, objId: obj, writeDepth: false, depthBias: 0.45 });
  }

  // 4. Antique Bronze Boshan Incense Censer Stand in spacious open gallery nook (wy: 62..70)
  function drawIncenseStand() {
    const obj = OBJ.INCENSE;
    gb.drawIsoBox(5, 62, 0, 14, 70, 17, {
      topColor: MPAL.mahogHi, leftColor: MPAL.mahogMid,
      texFn: (f, wx, wy, wz, c) => (wz === 15 ? MPAL.brassMid : c),
      mat: MAT.GLOSSY, objId: obj, outline: 0.7,
    });
    gb.drawIsoCylinder(9.5, 66, 17, 22, 3.3, 3.3, {
      topColor: MPAL.bronzeHi, sideColor: MPAL.bronzeMid, rimColor: MPAL.brassHi,
      taperTop: 1.15, hollowTop: true, hollowColor: MPAL.mahogDark, mat: MAT.GLOSSY, objId: obj, outline: 0.68,
    });
  }

  // 5. Left Exhibition Bay — Retained HERO: Han-Shu Laoguanshan Drawloom on Elevated Museum Dais (wx: 8..47, wy: 80..146)
  // Leaves 20+ voxels of open stone promenade separating it from BOTH the central dais AND back-left alcove!
  function drawLaoguanshanExhibitPlatform() {
    const obj = OBJ.LOOM;
    gb.drawIsoBox(7, 80, 0, 47, 146, 2.5, {
      topColor: MPAL.nanmuLo, leftColor: MPAL.mahogMid, rightColor: MPAL.mahogLo,
      texFn: (f, wx, wy, wz, c) => {
        if (f === 'top' && (wx <= 8 || wx >= 46 || wy <= 81 || wy >= 145)) return MPAL.brassMid;
        if (f === 'top' && (wy % 7 === 0)) return hueShift(c, -0.08);
        return c;
      },
      mat: MAT.GLOSSY, objId: obj, outline: 0.72,
    });

    // Museum interpretive brass placard stand at front-right corner of drawloom dais
    gb.drawLine3D(45, 140, 2.5, 45, 140, 14, MPAL.brassMid, { mat: MAT.GLOSSY, objId: obj });
    gb.drawIsoBox(42, 137, 13.5, 47, 142, 15, {
      topColor: MPAL.ivoryHi, leftColor: MPAL.brassMid,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && (wx === 44 || wx === 45) && wy === 139 ? MPAL.mahogMid : c),
      objId: obj, outline: 0.6,
    });

    const x0 = 12, x1 = 40, yBack = 86, yFront = 128, zB = 2.5;
    for (const [px, py] of [[x0, yBack], [x1 - 2, yBack], [x0, yFront], [x1 - 2, yFront]]) {
      gb.drawIsoBox(px, py, zB, px + 2, py + 2, zB + 23, { topColor: MPAL.nanmuHi, leftColor: MPAL.nanmuMid, objId: obj, outline: 0.72 });
    }
    for (const px of [x0, x1 - 2]) {
      gb.drawIsoBox(px, yBack, zB + 6, px + 2, yFront + 2, zB + 8, { topColor: MPAL.nanmuMid, objId: obj, outline: 0.6 });
      gb.drawIsoBox(px, yBack - 1, zB + 20, px + 2, yFront + 3, zB + 23, { topColor: MPAL.nanmuHi, objId: obj, outline: 0.72 });
    }
    gb.drawIsoBox(x0 - 1, yBack - 1, zB + 21, x1 + 1, yBack + 2, zB + 24, { topColor: MPAL.mahogHi, objId: obj, outline: 0.65 });
    gb.drawIsoBox(x0 - 1, yFront, zB + 18, x1 + 1, yFront + 3, zB + 22, { topColor: MPAL.mahogHi, objId: obj, outline: 0.72 });

    // Tall Flower Tower (花楼) soaring proudly beneath the 96-unit gallery ceiling!
    const ty0 = 99, ty1 = 111;
    for (const [px, py] of [[x0 + 1, ty0], [x1 - 3, ty0], [x0 + 1, ty1], [x1 - 3, ty1]]) {
      gb.drawIsoBox(px, py, zB + 23, px + 2, py + 2, zB + 62, { topColor: MPAL.nanmuHi, leftColor: MPAL.nanmuMid, objId: obj, outline: 0.74 });
    }
    gb.drawIsoBox(x0 - 1, ty0 - 1, zB + 59, x1 + 1, ty1 + 3, zB + 62, { topColor: MPAL.mahogHi, leftColor: MPAL.nanmuMid, objId: obj, outline: 0.76 });
    gb.drawIsoBox(x0, ty0, zB + 48, x1, ty1 + 2, zB + 50, { topColor: MPAL.nanmuHi, objId: obj, outline: 0.65 });
    for (const px of [x0 + 1, x1 - 2]) {
      gb.drawLine3D(px, yBack + 1, zB + 23, px, ty0 + 1, zB + 46, MPAL.nanmuHi, { objId: obj });
      gb.drawLine3D(px, yFront + 1, zB + 23, px, ty1 + 1, zB + 46, MPAL.nanmuHi, { objId: obj });
    }
    gb.drawIsoBox(x0 + 4, ty0 + 3, zB + 51, x1 - 4, ty1 - 1, zB + 57, {
      topColor: MPAL.crimsonMid, leftColor: MPAL.crimsonLo,
      texFn: (f, wx, wy, wz, c) => ((wx + wz) % 3 === 0 ? MPAL.ochreHi : (wx % 4 === 0 ? MPAL.ivoryHi : c)),
      objId: obj, outline: 0.65,
    });
    for (let wx = x0 + 4; wx <= x1 - 4; wx += 3) {
      gb.drawLine3D(wx, 105, zB + 22, wx, 105, zB + 51, (wx % 6 === 0) ? MPAL.crimsonHi : MPAL.ivoryMid, { objId: obj });
    }
    const warpCols = [MPAL.hanBlueHi, MPAL.crimsonHi, MPAL.jadeHi, MPAL.ochreHi, MPAL.ivoryHi];
    for (let i = 0; i < 12; i++) {
      const wx = x0 + 3 + i * 2;
      gb.drawLine3D(wx, yBack + 2, zB + 23, wx, 114, zB + 21.5, warpCols[i % 5], { objId: obj });
    }
    gb.drawIsoBox(x0 + 2, 112, zB + 19, x1 - 2, 114, zB + 27, {
      topColor: MPAL.ochreMid, leftColor: MPAL.ochreLo,
      texFn: (f, wx, wy, wz, c) => (wz > zB + 20 && wz < zB + 26 && wx % 2 === 0 ? MPAL.mahogDark : c),
      objId: obj, outline: 0.65,
    });
    gb.drawTopFace(x0 + 3, 114, x1 - 3, yFront + 1, zB + 21.4, (wx, wy) => {
      if (wx <= x0 + 4 || wx >= x1 - 4) return MPAL.ochreHi;
      const p = (wx * 3 + wy * 2) % 11;
      if (p === 0) return MPAL.crimsonHi;
      if (p === 3) return MPAL.ivoryHi;
      if (p === 6) return MPAL.jadeHi;
      if (p === 9) return MPAL.ochreHi;
      return MPAL.hanBlueMid;
    }, { mat: MAT.MATTE, objId: obj, depthBias: 0.15 });
    gb.drawLeftFace(x0 + 3, yFront + 3.2, zB + 13, x1 - 3, zB + 21, (wx, wy, wz) => {
      if (wx <= x0 + 4 || wx >= x1 - 4) return MPAL.ochreMid;
      return ((wx + wz) % 5 === 0) ? MPAL.ivoryMid : (((wx + wz) % 7 === 0) ? MPAL.crimsonHi : MPAL.hanBlueLo);
    }, { mat: MAT.MATTE, objId: obj, depthBias: 0.2 });
    for (let i = 0; i < 4; i++) {
      gb.drawIsoBox(x0 + 6 + i * 4, 108, zB + 1 + (i % 2), x0 + 8 + i * 4, 122, zB + 3 + (i % 2), { topColor: MPAL.nanmuMid, objId: obj, outline: 0.55 });
    }
    for (const [cx, cy] of [[18, 134], [32, 134], [18, 139], [32, 139]]) {
      gb.drawIsoBox(cx, cy, zB, cx + 2, cy + 2, zB + 10, { topColor: MPAL.nanmuMid, objId: obj, outline: 0.58 });
    }
    gb.drawIsoBox(17, 133, zB + 10, 35, 141, zB + 12, { topColor: MPAL.nanmuHi, objId: obj, outline: 0.68 });
  }

  // 6. CENTER HERO SANCTUARY (wx: 68..120, wy: 50..96) — Surrounded by 20–38 voxels of wide open stone walkway!
  function drawCentralHeroVitrineWithStanchions() {
    const obj = OBJ.VITRINE;
    gb.drawIsoBox(68, 50, 0, 120, 96, 2.5, {
      topColor: MPAL.stoneHi, leftColor: MPAL.stoneMid, rightColor: MPAL.stoneLo,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && (wx <= 69 || wx >= 119 || wy <= 51 || wy >= 95) ? MPAL.brassMid : c),
      mat: MAT.GLOSSY, objId: obj, outline: 0.72,
    });

    const x0 = 76, x1 = 112, y0 = 58, y1 = 86;
    gb.drawIsoBox(x0 + 2, y0 + 2, 2.5, x1 - 2, y1 - 2, 5.5, { topColor: MPAL.mahogDark, objId: obj, outline: 0.65 });
    gb.drawIsoBox(x0, y0, 5.5, x1, y1, 19, {
      topColor: MPAL.mahogHi, leftColor: MPAL.mahogMid, rightColor: MPAL.mahogLo,
      texFn: (f, wx, wy, wz, c) => {
        if (wz === 7 || wz === 17) return MPAL.brassMid;
        if (f === 'left' && wx >= 87 && wx <= 101 && wz >= 10 && wz <= 14) return MPAL.brassHi;
        return c;
      },
      mat: MAT.GLOSSY, objId: obj, outline: 0.78,
    });
    gb.drawIsoBox(x0 - 1, y0 - 1, 19, x1 + 1, y1 + 1, 21, { topColor: MPAL.mahogHi, leftColor: MPAL.brassLo, mat: MAT.GLOSSY, objId: obj, outline: 0.75 });
    gb.drawIsoBox(x0 + 2, y0 + 2, 21, x1 - 2, y1 - 2, 23, { topColor: MPAL.crimsonLo, leftColor: MPAL.mahogDark, objId: obj, outline: 0.5, castShadow: false });

    // Luminous Miniature Pixel "五星出东方利中国"锦护膊 Artifact inside Vitrine
    gb.drawTopFace(x0 + 4, y0 + 4, x1 - 4, y1 - 4, 24.2, (wx, wy) => {
      if (wx <= x0 + 5 || wx >= x1 - 5 || wy <= y0 + 5 || wy >= y1 - 5) return MPAL.ochreHi;
      if (Math.hypot(wx - 88, wy - 66) <= 2.4 || Math.hypot(wx - 101, wy - 66) <= 2.4) {
        return (Math.hypot(wx - 88, wy - 66) <= 1.1 || Math.hypot(wx - 101, wy - 66) <= 1.1) ? MPAL.crimsonHi : MPAL.ivoryHi;
      }
      if ((wy === 65 || wy === 67) && (wx - x0) % 4 === 1) return MPAL.ivoryHi;
      const wave = Math.sin((wx - x0) * 0.44) * 2.8 + 74;
      if (Math.abs(wy - wave) < 1.4) return MPAL.jadeHi;
      if (Math.abs(wy - (wave + 3.2)) < 0.95) return MPAL.ochreHi;
      if ((wx === 86 || wx === 100) && wy >= 72 && wy <= 76) return MPAL.ivoryMid;
      return MPAL.hanBlueMid;
    }, { mat: MAT.MATTE, objId: obj, depthBias: 0.25 });

    for (const [gx, gy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      gb.drawLine3D(gx, gy, 21, gx, gy, 35, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
      gb.drawIsoEllipsoid(gx, gy, 34.5, 1.2, 1.2, 1.2, {
        color: MPAL.brassHi, mat: MAT.EMISSIVE, emissive: [255, 224, 152], emissiveStrength: 0.94,
        objId: obj, outline: 0, castShadow: false, depthBias: 0.5,
      });
    }
    gb.drawLine3D(x0, y0, 35, x1, y0, 35, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x0, y1, 35, x1, y1, 35, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x0, y0, 35, x0, y1, 35, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x1, y0, 35, x1, y1, 35, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLeftFace(x0 + 1, y1, 22, x1 - 1, 34, (wx, wy, wz) => {
      const diag = Math.abs((wx - x0) * 0.78 + (wz - 22) - 20);
      return diag < 1.4 ? { rgb: MPAL.glassSpec, alpha: 0.34 } : { rgb: MPAL.glassTint, alpha: 0.10 };
    }, { mat: MAT.GLOSSY, objId: obj, writeDepth: false, depthBias: 0.45 });
    gb.drawRightFace(x1, y0 + 1, 22, y1 - 1, 34, (wx, wy, wz) => {
      const diag = Math.abs((wy - y0) * 0.78 + (wz - 22) - 17);
      return diag < 1.3 ? { rgb: MPAL.glassSpec, alpha: 0.28 } : { rgb: MPAL.glassTint, alpha: 0.08 };
    }, { mat: MAT.GLOSSY, objId: obj, writeDepth: false, depthBias: 0.45 });

    // Generously Spaced Brass Stanchion Posts & Draped Crimson Velvet Barrier Ropes
    const posts = [[71, 53], [117, 53], [71, 93], [117, 93]];
    for (const [px, py] of posts) {
      gb.drawIsoCylinder(px, py, 2.5, 4, 2.1, 2.1, { topColor: MPAL.brassMid, mat: MAT.GLOSSY, objId: obj, outline: 0.55 });
      gb.drawLine3D(px, py, 4, px, py, 14, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
      gb.drawIsoEllipsoid(px, py, 14.5, 1.3, 1.3, 1.3, { color: MPAL.brassHi, mat: MAT.GLOSSY, objId: obj, outline: 0.45 });
    }
    function drawVelvetRope(xA, yA, xB, yB) {
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs;
        gb.drawLine3D(
          xA + (xB - xA) * u0, yA + (yB - yA) * u0, 13 - Math.sin(u0 * Math.PI) * 4.2,
          xA + (xB - xA) * u1, yA + (yB - yA) * u1, 13 - Math.sin(u1 * Math.PI) * 4.2,
          MPAL.crimsonHi, { objId: obj, depthBias: 0.3 }
        );
      }
    }
    drawVelvetRope(71, 93, 117, 93);
    drawVelvetRope(117, 53, 117, 93);
    drawVelvetRope(71, 53, 71, 93);

    // Freestanding Museum Interpretive Label Lectern at front-left of central dais
    gb.drawIsoCylinder(76, 99, 0, 2, 2.2, 2.2, { topColor: MPAL.mahogHi, objId: obj, outline: 0.55 });
    gb.drawLine3D(76, 99, 2, 76, 99, 13.5, MPAL.brassMid, { mat: MAT.GLOSSY, objId: obj });
    gb.drawIsoBox(73, 97, 13, 81, 101, 14.5, {
      topColor: MPAL.ivoryHi, leftColor: MPAL.brassMid,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && wy === 99 && wx >= 75 && wx <= 79 ? MPAL.mahogMid : c),
      objId: obj, outline: 0.62,
    });
  }

  // 7. Back-Right Under Grand Window: Long Sleek Museum Codex Vitrine (wx: 38..98, wy: 5..19)
  function drawSlantedCodexVitrine() {
    const obj = OBJ.CODEX_CASE;
    const x0 = 38, x1 = 98, y0 = 5, y1 = 19;
    for (const [lx, ly] of [[x0 + 1, y0 + 1], [x1 - 3, y0 + 1], [x0 + 1, y1 - 3], [x1 - 3, y1 - 3]]) {
      gb.drawIsoBox(lx, ly, 0, lx + 2, ly + 2, 13, { topColor: MPAL.mahogHi, leftColor: MPAL.mahogMid, objId: obj, outline: 0.65 });
    }
    gb.drawIsoBox(x0 + 2, y0 + 1, 4, x1 - 2, y0 + 2, 5.5, { topColor: MPAL.brassLo, objId: obj, outline: 0.5 });
    gb.drawIsoBox(x0 + 2, y1 - 2, 4, x1 - 2, y1 - 1, 5.5, { topColor: MPAL.brassLo, objId: obj, outline: 0.5 });

    gb.drawIsoBox(x0, y0, 13, x1, y1, 15.5, {
      topColor: MPAL.indigoLo, leftColor: MPAL.mahogHi, rightColor: MPAL.mahogMid,
      texFn: (f, wx, wy, wz, c) => (f === 'left' && wz === 14 ? MPAL.brassMid : c),
      mat: MAT.GLOSSY, objId: obj, outline: 0.75,
    });

    gb.drawIsoCylinder(47, 11, 15.5, 21, 3.0, 3.0, { topColor: MPAL.ochreHi, sideColor: MPAL.ochreMid, mat: MAT.GLOSSY, objId: obj, outline: 0.55 });
    gb.drawIsoBox(59, 7, 15.5, 77, 16, 17.5, {
      topColor: MPAL.ivoryHi, leftColor: MPAL.crimsonLo,
      texFn: (f, wx, wy, wz, c) => {
        if (f === 'top' && wx === 68) return MPAL.mahogLo;
        if (f === 'top' && wx >= 61 && wx <= 66 && wy >= 9 && wy <= 14) return MPAL.hanBlueMid;
        if (f === 'top' && wx >= 70 && wx <= 75 && wy >= 9 && wy <= 14 && (wy % 2 === 0)) return MPAL.crimsonHi;
        return c;
      },
      objId: obj, outline: 0.65,
    });
    gb.drawIsoBox(83, 8, 15.5, 93, 15, 17, {
      topColor: MPAL.ivoryMid, leftColor: MPAL.brassMid,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && wy >= 10 && wy <= 13 ? [MPAL.hanBlueHi, MPAL.crimsonHi, MPAL.jadeHi, MPAL.ochreHi][(wx) % 4] : c),
      objId: obj, outline: 0.55,
    });

    for (const [gx, gy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      gb.drawLine3D(gx, gy, 15.5, gx, gy, 24, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    }
    gb.drawLine3D(x0, y0, 24, x1, y0, 24, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x0, y1, 24, x1, y1, 24, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x0, y0, 24, x0, y1, 24, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLine3D(x1, y0, 24, x1, y1, 24, MPAL.brassHi, { mat: MAT.GLOSSY, objId: obj });
    gb.drawLeftFace(x0 + 1, y1, 16, x1 - 1, 23, (wx, wy, wz) => {
      const d = Math.abs((wx - x0) * 0.45 + (wz - 16) - 16);
      return d < 1.3 ? { rgb: MPAL.glassSpec, alpha: 0.30 } : { rgb: MPAL.glassTint, alpha: 0.09 };
    }, { mat: MAT.GLOSSY, objId: obj, writeDepth: false, depthBias: 0.45 });
  }

  // 8. Far-Right Back Bay: Grand Six-Bolt Museum Textile Hanging Frame (wx: 116..160, wy: 5..14, wz: 0..64)
  function drawSixBoltTextileFrame() {
    const obj = OBJ.RACK;
    for (const rx of [116, 158]) {
      gb.drawIsoBox(rx, 5, 0, rx + 2, 13, 3, { topColor: MPAL.mahogHi, objId: obj, outline: 0.62 });
      gb.drawIsoBox(rx, 8, 3, rx + 2, 10, 64, { topColor: MPAL.mahogHi, leftColor: MPAL.brassLo, objId: obj, outline: 0.72 });
    }
    gb.drawIsoBox(114, 7, 61, 162, 11, 64, { topColor: MPAL.mahogHi, leftColor: MPAL.brassMid, objId: obj, outline: 0.75 });
    gb.drawIsoBox(116, 8, 12, 160, 10, 14, { topColor: MPAL.mahogMid, objId: obj, outline: 0.55 });

    const boltCols = [
      [MPAL.hanBlueMid, MPAL.ochreHi,   19],
      [MPAL.ochreMid,   MPAL.crimsonHi, 24],
      [MPAL.celadonMid, MPAL.blushHi,   21],
      [MPAL.crimsonMid, MPAL.ochreHi,   26],
      [MPAL.indigoMid,  MPAL.ivoryHi,   22],
      [MPAL.slateRain,  MPAL.ivoryMid,  25],
    ];
    boltCols.forEach(([base, trim, botZ], idx) => {
      const bx0 = 120 + idx * 6.3;
      gb.drawIsoBox(bx0, 8, botZ, bx0 + 4.8, 11, 61, {
        topColor: hueShift(base, 0.14), leftColor: base, rightColor: hueShift(base, -0.22),
        texFn: (f, wx, wy, wz, c) => (wz <= botZ + 1 ? trim : (wz % 8 === 0 && Math.floor(wx) === Math.floor(bx0 + 2) ? trim : c)),
        objId: obj, outline: 0.62,
      });
    });
  }

  // 9. Tall Standing Carved Museum Silk Pillar Lantern in spacious far-right corner (wx: 174, wy: 24)
  function drawStandingPalaceLantern() {
    const obj = OBJ.PILLAR_LANTERN;
    gb.drawIsoCylinder(174, 24, 0, 3, 4.4, 4.4, { topColor: MPAL.mahogHi, mat: MAT.GLOSSY, objId: obj, outline: 0.7 });
    gb.drawIsoBox(173, 23, 3, 175, 25, 50, { topColor: MPAL.mahogHi, leftColor: MPAL.brassLo, objId: obj, outline: 0.65 });
    gb.drawIsoBox(167, 23, 50, 175, 25, 52, { topColor: MPAL.brassMid, mat: MAT.GLOSSY, objId: obj, outline: 0.6 });
  }

  // 10. Right Gallery Colonnade: FIVE Generously Spaced Museum Display Pedestals (10-voxel airy stone gaps between EVERY pedestal!)
  function drawFiveExhibitPedestals() {
    function plinth(y0, y1, topZ, objId) {
      const x0 = 160, x1 = 173;
      gb.drawIsoBox(x0 + 1, y0 + 1, 0, x1 - 1, y1 - 1, 2, { topColor: MPAL.mahogDark, objId, outline: 0.6 });
      gb.drawIsoBox(x0, y0, 2, x1, y1, topZ, {
        topColor: MPAL.mahogHi, leftColor: MPAL.mahogMid, rightColor: MPAL.mahogLo,
        texFn: (f, wx, wy, wz, c) => (wz === topZ - 1 || wz === 3 ? MPAL.brassMid : c),
        mat: MAT.GLOSSY, objId, outline: 0.74,
      });
    }
    function miniGlassHood(y0, y1, z0, z1, objId) {
      const x0 = 160.5, x1 = 172.5;
      for (const [gx, gy] of [[x0, y0 + 0.5], [x1, y0 + 0.5], [x0, y1 - 0.5], [x1, y1 - 0.5]]) {
        gb.drawLine3D(gx, gy, z0, gx, gy, z1, MPAL.brassHi, { mat: MAT.GLOSSY, objId });
      }
      gb.drawLine3D(x0, y0 + 0.5, z1, x1, y0 + 0.5, z1, MPAL.brassHi, { mat: MAT.GLOSSY, objId });
      gb.drawLine3D(x0, y1 - 0.5, z1, x1, y1 - 0.5, z1, MPAL.brassHi, { mat: MAT.GLOSSY, objId });
      gb.drawLine3D(x0, y0 + 0.5, z1, x0, y1 - 0.5, z1, MPAL.brassHi, { mat: MAT.GLOSSY, objId });
      gb.drawLine3D(x1, y0 + 0.5, z1, x1, y1 - 0.5, z1, MPAL.brassHi, { mat: MAT.GLOSSY, objId });
    }

    // Pedestal 1 (Vol 2 花树双禽): wy 44..54
    plinth(44, 54, 18, OBJ.PEDESTAL_2);
    gb.drawIsoBox(163, 46, 18, 170, 52, 27, {
      topColor: MPAL.ochreHi, leftColor: MPAL.ochreMid,
      texFn: (f, wx, wy, wz, c) => (Math.hypot(wx - 166.5, wz - 22.5) < 2.4 ? MPAL.crimsonHi : c),
      objId: OBJ.PEDESTAL_2, outline: 0.62,
    });
    miniGlassHood(44, 54, 18, 29, OBJ.PEDESTAL_2);

    // Pedestal 2 (Vol 3 浣花春晓): wy 64..74 (10-voxel open stone gap!)
    plinth(64, 74, 15, OBJ.PEDESTAL_3);
    gb.drawIsoBox(162, 66, 15, 171, 72, 18.5, {
      topColor: MPAL.celadonHi, leftColor: MPAL.celadonMid,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && (wx + wy) % 4 === 0 ? MPAL.blushHi : c),
      objId: OBJ.PEDESTAL_3, outline: 0.62,
    });
    miniGlassHood(64, 74, 15, 22, OBJ.PEDESTAL_3);

    // Pedestal 3 (Vol 4 灯火丰年): wy 84..94 + clickable glowing palace lantern!
    plinth(84, 94, 17, OBJ.PEDESTAL_4);

    // Pedestal 4 (Vol 5 踏雪寻梅): wy 104..114
    plinth(104, 114, 15, OBJ.PEDESTAL_5);
    gb.drawIsoCylinder(166.5, 109, 15, 24, 2.9, 2.9, {
      topColor: MPAL.ivoryHi, sideColor: MPAL.indigoHi, taperTop: 0.72, mat: MAT.GLOSSY, objId: OBJ.PEDESTAL_5, outline: 0.65,
    });
    gb.drawLine3D(166.5, 109, 23, 164, 106, 32, MPAL.mahogHi, { objId: OBJ.PEDESTAL_5 });
    gb.drawIsoEllipsoid(164, 106, 32, 2.0, 2.0, 1.8, { color: MPAL.crimsonHi, objId: OBJ.PEDESTAL_5, outline: 0.4 });

    // Pedestal 5 (Vol 6 锦城听雨): wy 124..134
    plinth(124, 134, 16, OBJ.PEDESTAL_6);
    gb.drawIsoBox(162, 126, 16, 171, 132, 20, {
      topColor: MPAL.indigoMid, leftColor: MPAL.slateRain,
      texFn: (f, wx, wy, wz, c) => (wx % 2 === 0 ? MPAL.slateRain : c),
      objId: OBJ.PEDESTAL_6, outline: 0.62,
    });
    miniGlassHood(124, 134, 16, 23, OBJ.PEDESTAL_6);
  }

  // 11. Serene Minimalist Museum Viewing Bench floating in wide front stone promenade (wx: 80..124, wy: 126..138)
  function drawMuseumViewingBench() {
    const x0 = 80, x1 = 124, y0 = 126, y1 = 137;
    gb.drawIsoBox(x0 + 4, y0 + 1, 0, x0 + 8, y1 - 1, 8, { topColor: MPAL.mahogMid, leftColor: MPAL.mahogLo, outline: 0.68 });
    gb.drawIsoBox(x1 - 8, y0 + 1, 0, x1 - 4, y1 - 1, 8, { topColor: MPAL.mahogMid, leftColor: MPAL.mahogLo, outline: 0.68 });
    gb.drawIsoBox(x0 + 7, y0 + 4, 3, x1 - 7, y1 - 4, 4.5, { topColor: MPAL.brassLo, outline: 0.5 });
    gb.drawIsoBox(x0, y0, 8, x1, y1, 10, { topColor: MPAL.mahogHi, leftColor: MPAL.mahogMid, outline: 0.72 });
    gb.drawIsoBox(x0 + 1, y0 + 1, 10, x1 - 1, y1 - 1, 12.5, {
      topColor: MPAL.crimsonLo, leftColor: MPAL.mahogDark,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && (wx === 94 || wx === 110) ? hueShift(c, -0.22) : c),
      outline: 0.68,
    });
  }

  // 12. Soaring Left Gallery Wall: Grand Framed Brocade Tapestry Scroll + Lacquer Museum Signboard
  function drawGalleryWallTapestryAndPlaque() {
    // Framed Han-Tang Brocade Hanging Scroll (wy: 118..144, wz: 48..76) with brass picture-light bar above!
    gb.drawIsoBox(0, 118, 48, 1.5, 144, 76, { topColor: MPAL.mahogHi, outline: 0.68 });
    gb.drawRightFace(1.7, 120, 50, 142, 74, (wx, wy, wz) => {
      if (wz === 50 || wz === 74) return MPAL.brassMid;
      const d = Math.hypot(wy - 131, wz - 62);
      if (d < 4.5) return MPAL.ivoryHi;
      if (Math.abs(d - 6.6) < 1.3) return MPAL.ochreHi;
      return MPAL.crimsonLo;
    }, { mat: MAT.MATTE, depthBias: 0.25 });
    gb.drawIsoBox(1.5, 126, 78, 5, 136, 79.5, {
      topColor: MPAL.brassHi, mat: MAT.EMISSIVE, emissive: [255, 220, 145], emissiveStrength: 0.85, outline: 0.5, castShadow: false,
    });

    // Carved Black-Lacquer & Gold Museum Title Plaque ("纹生 · 蜀锦馆") above the bronze censer (wy: 64..84, wz: 58..70)
    gb.drawIsoBox(0, 64, 58, 2, 84, 70, {
      topColor: MPAL.mahogDark, rightColor: MPAL.mahogDark,
      texFn: (f, wx, wy, wz, c) => {
        if (wy === 64 || wy === 84 || wz === 58 || wz === 70) return MPAL.brassMid;
        if (wz === 64 && (wy === 69 || wy === 73 || wy === 77 || wy === 80)) return MPAL.brassHi;
        if (wz === 63 && (wy === 69 || wy === 74 || wy === 78)) return MPAL.brassMid;
        return c;
      },
      mat: MAT.GLOSSY, outline: 0.65,
    });
  }

  function drawCatMat() {
    // Small dark-indigo brocade mat tucked quietly beside the oak drawloom dais (wx: 55, wy: 124)
    gb.drawIsoBox(51, 120, 0, 59, 128, 1.5, {
      topColor: MPAL.hanBlueLo, leftColor: MPAL.indigoLo,
      texFn: (f, wx, wy, wz, c) => (f === 'top' && (wx <= 52 || wx >= 58 || wy <= 121 || wy >= 127) ? MPAL.ochreMid : c),
      objId: OBJ.CAT, outline: 0.55,
    });
  }

  // ==================== Dynamic Animated Museum Details ====================
  const CAT_SPRITE = [
    '....dd....dd....',
    '...dggd..dggd...',
    '..dgccggggccgd..',
    '..dccccccccccd..',
    '.dccc-cc-ccccgd.',
    '.dccccppccccggd.',
    '..dccccccccggd..',
    '...dddddddddd...',
  ];
  const CAT_HAPPY = [
    '....dd....dd....',
    '...dggd..dggd...',
    '..dgccggggccgd..',
    '..dccccccccccd..',
    '.dccc^cc^ccccgd.',
    '.dccccppccccggd.',
    '..dccccccccggd..',
    '...dddddddddd...',
  ];
  const CAT_LEGEND = {
    d: MPAL.catDark, c: MPAL.catCream, g: MPAL.catGinger,
    p: MPAL.catPink, '-': MPAL.catDark, '^': MPAL.catDark,
  };

  function stampDynamicMuseum(tNow) {
    gb.restoreBaseSnapshot();

    // 1) Animated Wooden Shuttle & Luminous Crimson Thread weaving across the Han-Shu Drawloom!
    const shX = 26 + Math.sin(tNow * 1.55) * 9.5;
    gb.drawLine3D(15, 115, 25.0, shX, 115, 25.0, MPAL.crimsonHi, {
      mat: MAT.EMISSIVE, emissive: [255, 110, 74], emissiveStrength: 0.55, objId: OBJ.LOOM, depthBias: 0.3,
    });
    gb.drawIsoBox(shX - 2, 114, 24.5, shX + 2, 116, 26.0, {
      topColor: MPAL.ochreHi, leftColor: MPAL.crimsonHi,
      mat: MAT.EMISSIVE, emissive: [255, 200, 110], emissiveStrength: 0.45,
      objId: OBJ.LOOM, outline: 0.5, castShadow: false, depthBias: 0.35,
    });

    // 2) Illuminated Internal LED Bar inside Back-Left Recessed Dye Showcase!
    gb.drawIsoBox(4, 17, 62.5, 14, 49, 64, {
      topColor: mState.dyeLightOn ? [255, 232, 168] : MPAL.brassLo,
      mat: mState.dyeLightOn ? MAT.EMISSIVE : MAT.MATTE,
      emissive: mState.dyeLightOn ? [255, 214, 134] : null,
      emissiveStrength: mState.dyeLightOn ? 0.96 : 0,
      objId: OBJ.DYE_CASE, outline: 0, castShadow: false,
    });

    // 3) Serene Glowing Ember & Rising Pixel Incense Wisps above the Bronze Boshan Censer!
    if (mState.incenseOn) {
      gb.drawIsoEllipsoid(9.5, 66, 22.0, 1.9, 1.9, 1.2, {
        color: MPAL.fireMid, mat: MAT.EMISSIVE, emissive: [255, 152, 68], emissiveStrength: 0.9,
        objId: OBJ.INCENSE, outline: 0, castShadow: false, depthBias: 0.35,
      });
      const sp = (tNow * 0.9) % 1;
      gb.drawLine3D(9.5, 66, 23 + sp * 4, 9.5 + Math.sin(tNow * 2.1) * 1.4, 66, 27 + sp * 5, MPAL.ivoryHi, {
        alpha: 0.48 * (1 - sp), writeDepth: false, depthBias: 0.5,
      });
    }

    // 4) Standing Carved Museum Silk Pillar Lantern in spacious back-right corner (wx=165..171, wy=21..27)
    gb.drawIsoBox(165, 21, 36, 171, 27, 49, {
      topColor: MPAL.mahogHi,
      leftColor: mState.pillarLanternOn ? [255, 214, 132] : MPAL.ivoryLo,
      rightColor: mState.pillarLanternOn ? [245, 178, 92] : MPAL.trimShadow,
      mat: mState.pillarLanternOn ? MAT.EMISSIVE : MAT.MATTE,
      emissive: mState.pillarLanternOn ? [255, 198, 105] : null,
      emissiveStrength: mState.pillarLanternOn ? 0.95 : 0,
      objId: OBJ.PILLAR_LANTERN, outline: 0.68, castShadow: false,
    });
    gb.drawLine3D(168, 24, 30, 168, 24, 36, MPAL.crimsonHi, { objId: OBJ.PILLAR_LANTERN });

    // 5) Pedestal 3 (Vol 4 灯火丰年): Glowing Clickable Crimson Palace Lantern Exhibit at (wx=166.5, wy=89)!
    gb.drawIsoCylinder(166.5, 89, 17, 19, 2.4, 2.4, { topColor: MPAL.brassMid, mat: MAT.GLOSSY, objId: OBJ.PEDESTAL_4, outline: 0.55 });
    gb.drawIsoEllipsoid(166.5, 89, 23.5, 3.4, 3.4, 4.2, {
      color: mState.ped4LanternOn ? MPAL.crimsonHi : MPAL.crimsonLo,
      mat: mState.ped4LanternOn ? MAT.EMISSIVE : MAT.MATTE,
      emissive: mState.ped4LanternOn ? [255, 136, 72] : null,
      emissiveStrength: mState.ped4LanternOn ? 0.96 : 0,
      objId: OBJ.PEDESTAL_4, outline: 0.6, castShadow: false,
    });
    gb.drawIsoCylinder(166.5, 89, 27, 28.5, 2.1, 2.1, { topColor: MPAL.brassHi, mat: MAT.GLOSSY, objId: OBJ.PEDESTAL_4, outline: 0.5 });

    // 6) High Architectural Brass Museum Track Spotlights mounted on BOTH gallery rails (wz=83.5..86.5)
    const lit = mState.trackLightsOn;
    for (const ty of [32, 82, 130]) {
      gb.drawIsoBox(2, ty - 1.5, 83.5, 4.5, ty + 1.5, 86.5, {
        topColor: MPAL.mahogDark, leftColor: MPAL.brassMid,
        mat: lit ? MAT.EMISSIVE : MAT.GLOSSY,
        emissive: lit ? [255, 226, 158] : null, emissiveStrength: lit ? 0.92 : 0,
        objId: OBJ.TRACK_LIGHTS, outline: 0.5, castShadow: false,
      });
    }
    for (const tx of [48, 86, 136]) {
      gb.drawIsoBox(tx - 1.5, 2, 83.5, tx + 1.5, 4.5, 86.5, {
        topColor: MPAL.mahogDark, leftColor: MPAL.brassMid,
        mat: lit ? MAT.EMISSIVE : MAT.GLOSSY,
        emissive: lit ? [255, 226, 158] : null, emissiveStrength: lit ? 0.92 : 0,
        objId: OBJ.TRACK_LIGHTS, outline: 0.5, castShadow: false,
      });
    }

    // 7) Palace-Museum style snoozing guardian calico cat tucked quietly beside drawloom dais!
    const happy = tNow < mState.catHappyUntil;
    const breathZ = 2.0 + (Math.sin(tNow * 2.0) > 0.45 ? 0.5 : 0);
    gb.drawSprite(55, 124, breathZ, happy ? CAT_HAPPY : CAT_SPRITE, CAT_LEGEND, {
      anchorX: 0.5, anchorY: 0.85, objId: OBJ.CAT, depthBias: 0.5,
    });
  }

  function buildLights(tNow) {
    const lights = [];
    // Dedicated warm museum down-spotlight illuminating the Center 《五星出东方利中国》 Vitrine & wide stone promenade!
    lights.push({
      wx: 94, wy: 72, wz: 56, radius: 98,
      color: [1.0, 0.86, 0.60], intensity: 1.72,
      castShadow: true, spotBias: 0.65, bounce: 1.2,
    });
    // Dedicated warm gallery spotlight over the Laoguanshan Drawloom Exhibition Platform!
    lights.push({
      wx: 28, wy: 112, wz: 62, radius: 88,
      color: [1.0, 0.82, 0.56], intensity: 1.15,
      castShadow: true, spotBias: 0.45, bounce: 1.0,
    });
    // Warm exhibition downlight inside the Slanted Codex Showcase under the tall window
    lights.push({
      wx: 68, wy: 14, wz: 34, radius: 74,
      color: [1.0, 0.85, 0.58], intensity: 1.12,
      castShadow: true, spotBias: 0.58, bounce: 0.9,
    });
    if (mState.dyeLightOn) {
      lights.push({
        wx: 16, wy: 33, wz: 56, radius: 86,
        color: [1.0, 0.82, 0.50], intensity: 1.42,
        castShadow: true, spotBias: 0.45, bounce: 1.15,
      });
    }
    if (mState.incenseOn) {
      const fl = 0.94 + 0.06 * Math.sin(tNow * 6.5);
      lights.push({
        wx: 13, wy: 66, wz: 25, radius: 46,
        color: [1.0, 0.56, 0.24], intensity: 0.72 * fl,
        castShadow: false, spotBias: 0.0, bounce: 0.7,
      });
    }
    if (mState.pillarLanternOn) {
      lights.push({
        wx: 162, wy: 24, wz: 44, radius: 102,
        color: [1.0, 0.77, 0.44], intensity: 1.48,
        castShadow: true, spotBias: 0.2, bounce: 1.2,
      });
    }
    if (mState.ped4LanternOn) {
      lights.push({
        wx: 162, wy: 89, wz: 26, radius: 74,
        color: [1.0, 0.48, 0.26], intensity: 1.08 * (0.95 + 0.05 * Math.sin(tNow * 4.1)),
        castShadow: false, spotBias: 0.0, bounce: 0.9,
      });
    }
    if (mState.trackLightsOn) {
      lights.push({
        wx: 26, wy: 112, wz: 84, radius: 92,
        color: [1.0, 0.84, 0.58], intensity: 0.60,
        castShadow: false, spotBias: 0.35, bounce: 0.65,
      });
      lights.push({
        wx: 122, wy: 18, wz: 84, radius: 92,
        color: [1.0, 0.84, 0.58], intensity: 0.60,
        castShadow: false, spotBias: 0.35, bounce: 0.65,
      });
    }
    return lights;
  }

  // ==================== Swatch Generator (Volume 1 = Real 64-Color Museum Brocade!) ====================
  function makeSwatchDataUrl(vol) {
    if (vol.id === 1 && typeof BROCADE_PNG_B64 === 'string') {
      return 'data:image/png;base64,' + BROCADE_PNG_B64;
    }
    const c = sheet(96, 56);
    const [c0, c1, c2, c3, c4] = vol.colors;
    rect(c, 0, 0, 96, 56, c0);
    if (vol.id === 2) {
      for (let x = 0; x < 96; x += 6) rect(c, x, 0, 1, 56, '#b57b2444');
      oval(c, 48, 28, 23, 23, c1); oval(c, 48, 28, 17, 17, c0);
      rect(c, 47, 15, 2, 26, c2); oval(c, 48, 16, 6, 4, c2); dot(c, 48, 15, c1, 2);
      for (const s of [-1, 1]) { oval(c, 48 + s * 9, 28, 5, 3, c3); rect(c, 48 + s * 6, 25, 3, 2, c1); }
      for (let a = 0; a < 16; a++) { const ang = (a * tau) / 16; dot(c, 48 + cos(ang) * 20, 28 + sin(ang) * 20, c3, 2); }
    } else if (vol.id === 3) {
      for (let x = 0; x < 96; x++) {
        const y = 28 + sin(x * 0.095) * 9;
        rect(c, x, y - 3, 1, 8, c4); rect(c, x, y - 1, 1, 3, '#4c8f99'); rect(c, x, y + 7, 1, 2, c2);
      }
      for (const [fx, fy] of [[18, 22], [48, 36], [76, 19], [30, 41], [66, 38]]) { diamond(c, fx, fy, 4, c1); dot(c, fx, fy, c3, 2); }
    } else if (vol.id === 4) {
      for (let y = 6; y < 52; y += 12) rect(c, 0, y, 96, 1, '#7a1c1d');
      for (const lx of [26, 70]) {
        rect(c, lx - 1, 4, 2, 7, c1); oval(c, lx, 24, 11, 12, c1); oval(c, lx, 24, 6, 7, c3);
        rect(c, lx - 1, 36, 2, 12, c1); diamond(c, lx, 44, 3, c3);
      }
    } else if (vol.id === 5) {
      path(c, [6, 44, 30, 32, 58, 23, 88, 12], c3, 2);
      for (const [px, py] of [[20, 36], [36, 29], [54, 24], [70, 18], [82, 14]]) { diamond(c, px, py, 3, c2); dot(c, px, py, c1, 2); }
      oval(c, 30, 44, 6, 4, c1); oval(c, 36, 41, 3, 2, c1);
      for (let i = 0; i < 20; i++) dot(c, (i * 19 + 5) % 92, (i * 13 + 3) % 50, c1, 1);
    } else {
      for (let x = 0; x < 96; x += 2) rect(c, x, 0, 1, 56, vol.colors[(x / 2) % vol.colors.length]);
      for (let i = 0; i < 26; i++) rect(c, (i * 13 + 3) % 92, (i * 11 + 2) % 44, 1, 9, '#e8eff899');
    }
    for (let y = 0; y < 56; y += 2) rect(c, 0, y, 96, 1, 'rgba(10,12,28,0.16)');
    rect(c, 0, 0, 96, 2, '#d4a158'); rect(c, 0, 54, 96, 2, '#d4a158');
    rect(c, 0, 0, 2, 56, '#d4a158'); rect(c, 94, 0, 2, 56, '#d4a158');
    return c.canvas.toDataURL('image/png');
  }

  // ==================== State Machine, Prologue & Sleek Museum HUD ====================
  let mode = 'prologue';
  let pt = 0, t = 0;
  let hoverObjId = 0, cardHoverObjId = 0;
  let rafId = 0, lastNow = performance.now(), lastAnimStamp = -1;
  let jinpuOpen = false, enteringTransition = 0;
  let displayScale = 3, noteTimer = null;

  function showNote(msg) {
    previewToast.textContent = msg;
    previewToast.classList.add('on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => previewToast.classList.remove('on'), 3200);
  }

  function triggerVolume(vol) {
    if (audio) audio.tryUnlock();
    if (vol.ready) {
      if (audio) audio.playInteraction('shuttle');
      enteringTransition = 0.001;
      fxCanvas.style.opacity = '1';
    } else {
      if (audio) audio.playInteraction('lamp');
      showNote(`${vol.num}《${vol.title}》（${vol.artifact}）尚在织造：${vol.action}`);
    }
  }

  function resizeMuseumCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(1, rootEl.clientWidth || window.innerWidth);
    const cssH = Math.max(1, rootEl.clientHeight || window.innerHeight);
    canvasEl.width = Math.round(cssW * dpr);
    canvasEl.height = Math.round(cssH * dpr);
    const fit = cssH > cssW
      ? Math.min(canvasEl.width / 386, canvasEl.height / 445)
      : Math.min(canvasEl.width / CANVAS_W, canvasEl.height / CANVAS_H);
    displayScale = Math.max(1, fit);
  }

  function screenToNative(e) {
    const r = canvasEl.getBoundingClientRect();
    const dpr = canvasEl.width / Math.max(1, r.width);
    const fx = (e.clientX - r.left) * dpr;
    const fy = (e.clientY - r.top) * dpr;
    const nx = (fx - canvasEl.width * 0.5) / displayScale + CANVAS_W * 0.5;
    const ny = (fy - canvasEl.height * 0.5) / displayScale + CANVAS_H * 0.5;
    return [Math.floor(nx), Math.floor(ny)];
  }

  const VOL_TO_OBJ = { 1: OBJ.VITRINE, 2: OBJ.PEDESTAL_2, 3: OBJ.PEDESTAL_3, 4: OBJ.PEDESTAL_4, 5: OBJ.PEDESTAL_5, 6: OBJ.PEDESTAL_6 };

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
            <div class="ws-title">纹生 <span>· 蜀锦陈设小馆</span></div>
            <div class="ws-sub">轻触主展柜或提花织机启卷 · 点击壁龛、文献柜、射灯与景窗互动观展</div>
          </div>
        </div>
        <div class="ws-actions">
          <button class="ws-pill" id="ws-mood-btn" type="button" title="切换展馆时辰光影">夜场观展</button>
          <button class="ws-pill" id="ws-replay-intro" type="button" title="重看红线入馆片头">重观片头</button>
          <button class="ws-pill gold" id="ws-jinpu-btn" type="button" title="查看已收录的《锦谱》">锦谱 <em id="ws-count">0 / 6</em></button>
        </div>
      </div>

      <div class="ws-dock">
        <div class="ws-floor-cap">
          <span>镇馆恒温展柜</span><span>·</span>
          <span>老官山提花织机展台</span><span>·</span>
          <span>六卷专题展柱</span>
        </div>
        <div class="ws-shelf" role="list" aria-label="六卷蜀锦展签">
          ${cardsHtml}
        </div>
      </div>
    `;

    uiHost.querySelectorAll('.ws-book').forEach(btn => {
      const id = +btn.dataset.vol;
      const vol = VOLUMES.find(v => v.id === id);
      btn.onpointerenter = () => { cardHoverObjId = VOL_TO_OBJ[id] || 0; };
      btn.onpointerleave = () => { cardHoverObjId = 0; };
      btn.onclick = () => triggerVolume(vol);
    });

    uiHost.querySelector('#ws-mood-btn').onclick = () => {
      if (audio) { audio.tryUnlock(); audio.playInteraction('lamp'); }
      mState.mood = (mState.mood + 1) % MOODS.length;
      refreshUI();
      showNote(`已切换展馆时辰：${MOODS[mState.mood].name}`);
    };

    uiHost.querySelector('#ws-replay-intro').onclick = () => {
      if (audio) audio.tryUnlock();
      pt = 0;
      mode = 'prologue';
      fxCanvas.style.opacity = '1';
      rootEl.classList.add('in-prologue');
    };

    uiHost.querySelector('#ws-jinpu-btn').onclick = () => openJinpu(true);
    refreshUI();
  }

  function refreshUI() {
    const cnt = uiHost.querySelector('#ws-count');
    if (cnt) cnt.textContent = `${collected.size} / 6`;
    const moodBtn = uiHost.querySelector('#ws-mood-btn');
    if (moodBtn) moodBtn.textContent = MOODS[mState.mood].name;
    const v1Btn = uiHost.querySelector('.ws-book[data-vol="1"]');
    if (v1Btn) {
      const badge = v1Btn.querySelector('.ws-badge');
      const done = collected.has(1);
      v1Btn.classList.toggle('collected', done);
      if (badge) badge.textContent = done ? '已入谱' : '可启卷';
    }
  }

  function openJinpu(show) {
    jinpuOpen = !!show;
    jinpuModal.classList.toggle('open', jinpuOpen);
    jinpuModal.setAttribute('aria-hidden', String(!jinpuOpen));
    if (!jinpuOpen) return;
    tipEl.hidden = true;
    const rows = VOLUMES.map(v => {
      const done = collected.has(v.id);
      return `
        <div class="jp-item ${done ? 'done' : ''}">
          <img src="${makeSwatchDataUrl(v)}" alt="${v.artifact}">
          <div class="jp-info">
            <div class="jp-h"><strong>${v.num} · ${v.title}</strong><span>${done ? '已收录' : (v.ready ? '待研习收录' : '未织造')}</span></div>
            <div class="jp-art">${v.artifact} · ${v.era}</div>
            <p>${done ? `「${v.quote}」` : v.action}</p>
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
          <span>初次点亮五星或读至「寻意」即自动收录，进度保存于当前浏览器本地。</span>
          <button class="ws-pill gold" id="jp-enter-v1" type="button">启卷《星汉长明》</button>
        </div>
      </div>
    `;
    jinpuModal.querySelector('#jp-close').onclick = () => openJinpu(false);
    jinpuModal.querySelector('#jp-enter-v1').onclick = () => {
      openJinpu(false);
      triggerVolume(VOLUMES[0]);
    };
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
    if (t - lastAnimStamp > 0.066 || lastAnimStamp < 0) {
      lastAnimStamp = t;
      stampDynamicMuseum(t);
      if (renderer.ok) renderer.uploadGBuffer(gb, false);
    }
    const mood = MOODS[mState.mood];
    const activeHover = cardHoverObjId || hoverObjId;
    if (renderer.ok) {
      renderer.render({
        time: t, moodIdx: mood.moodIdx, rain: mood.rain, hoverObjId: activeHover,
        sunDir: mood.sunDir, sunColor: mood.sunColor, sunIntensity: mood.sunIntensity,
        beamIntensity: mood.beamIntensity, ambientColor: mood.ambientColor, shadowTint: mood.shadowTint,
        bgTop: mood.bgTop, bgBot: mood.bgBot, lights: buildLights(t),
        displayScale, bloomStrength: mood.bloomStrength,
      });
    } else if (fallback2D && fallbackImg) {
      fallbackImg.data.set(gb.albedo);
      const off = sheet(CANVAS_W, CANVAS_H);
      off.putImageData(fallbackImg, 0, 0);
      fallback2D.fillStyle = '#0c0f22';
      fallback2D.fillRect(0, 0, canvasEl.width, canvasEl.height);
      fallback2D.imageSmoothingEnabled = false;
      const dw = CANVAS_W * displayScale, dh = CANVAS_H * displayScale;
      fallback2D.drawImage(off.canvas, (canvasEl.width - dw) * 0.5, (canvasEl.height - dh) * 0.5, dw, dh);
    }
  }

  function loop(now) {
    if (mode === 'hidden') return;
    rafId = requestAnimationFrame(loop);
    if (document.hidden) { lastNow = now; return; }
    const dt = min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    t += dt;
    renderMuseumFrame();
    if (mode === 'prologue') {
      pt += dt;
      drawPrologueOverlay();
      if (pt >= 2.92) {
        mode = 'hall';
        fxCtx.clearRect(0, 0, 960, 540);
        fxCanvas.style.opacity = '0';
        rootEl.classList.remove('in-prologue');
      }
    } else if (mode === 'hall' && enteringTransition > 0) {
      enteringTransition += dt / 0.42;
      drawEnterTransition();
      if (enteringTransition >= 1) {
        enteringTransition = 0;
        fxCtx.clearRect(0, 0, 960, 540);
        fxCanvas.style.opacity = '0';
        hide();
        onEnterVolume1();
      }
    }
  }

  function show(withPrologue = false) {
    mode = withPrologue ? 'prologue' : 'hall';
    pt = 0; enteringTransition = 0; lastAnimStamp = -1;
    rootEl.hidden = false;
    rootEl.classList.toggle('in-prologue', withPrologue);
    fxCanvas.style.opacity = withPrologue ? '1' : '0';
    if (!withPrologue) fxCtx.clearRect(0, 0, 960, 540);
    resizeMuseumCanvas();
    refreshUI();
    lastNow = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function hide() {
    mode = 'hidden';
    cancelAnimationFrame(rafId);
    tipEl.hidden = true;
    rootEl.hidden = true;
    openJinpu(false);
  }

  function handleMuseumClick(objId) {
    if (audio) audio.tryUnlock();
    if (objId === OBJ.VITRINE || objId === OBJ.LOOM) {
      triggerVolume(VOLUMES[0]);
    } else if (objId === OBJ.CODEX_CASE) {
      if (audio) audio.playInteraction('lamp');
      openJinpu(true);
    } else if (objId === OBJ.DYE_CASE) {
      mState.dyeLightOn = !mState.dyeLightOn;
      lastAnimStamp = -1;
      if (audio) audio.playInteraction('lamp');
      showNote(mState.dyeLightOn ? '已开启「经纬五色」壁龛展灯，青绛翠黄白五色染料标本流光溢彩。' : '已关闭「经纬五色」壁龛展灯。');
    } else if (objId === OBJ.INCENSE) {
      mState.incenseOn = !mState.incenseOn;
      lastAnimStamp = -1;
      if (audio) audio.playInteraction(mState.incenseOn ? 'fireOn' : 'fireOff');
      showNote(mState.incenseOn ? '博山铜香炉篆烟袅袅，沉静展厅氛围。' : '已暂歇铜香炉香火。');
    } else if (objId === OBJ.PILLAR_LANTERN) {
      mState.pillarLanternOn = !mState.pillarLanternOn;
      lastAnimStamp = -1;
      if (audio) audio.playInteraction('lamp');
      showNote(mState.pillarLanternOn ? '展厅廊柱宫灯已点亮。' : '已关闭廊柱宫灯。');
    } else if (objId === OBJ.PEDESTAL_2) {
      triggerVolume(VOLUMES[1]);
    } else if (objId === OBJ.PEDESTAL_3) {
      triggerVolume(VOLUMES[2]);
    } else if (objId === OBJ.PEDESTAL_4) {
      mState.ped4LanternOn = !mState.ped4LanternOn;
      lastAnimStamp = -1;
      triggerVolume(VOLUMES[3]);
    } else if (objId === OBJ.PEDESTAL_5) {
      triggerVolume(VOLUMES[4]);
    } else if (objId === OBJ.PEDESTAL_6) {
      triggerVolume(VOLUMES[5]);
    } else if (objId === OBJ.TRACK_LIGHTS) {
      mState.trackLightsOn = !mState.trackLightsOn;
      lastAnimStamp = -1;
      if (audio) audio.playInteraction('lamp');
      showNote(mState.trackLightsOn ? '已开启展厅顶轨黄铜射灯。' : '已关闭顶轨射灯，仅留文物展柜与宫灯微光。');
    } else if (objId === OBJ.CAT) {
      mState.catHappyUntil = t + 3.2;
      lastAnimStamp = -1;
      if (audio) audio.playInteraction('purr');
      showNote('文博馆守馆三花猫眯起眼睛呼噜了一声，正安静守着老官山提花机展台。');
    } else if (objId === OBJ.WINDOW) {
      mState.mood = (mState.mood + 1) % MOODS.length;
      if (audio) audio.playInteraction('lamp');
      refreshUI();
      showNote(`景窗天色已切换为「${MOODS[mState.mood].name}」。`);
    } else if (objId === OBJ.RACK) {
      if (audio) audio.playInteraction('lamp');
      showNote('六卷垂锦恒湿展架：自左至右呈现汉青、唐黄、青绿、绛红、藏青与雨丝六卷蜀锦色系。');
    }
  }

  canvasEl.addEventListener('pointermove', e => {
    if (mode !== 'hall' || jinpuOpen) { tipEl.hidden = true; return; }
    const [nx, ny] = screenToNative(e);
    let hit = 0;
    if (nx >= 0 && nx < CANVAS_W && ny >= 0 && ny < CANVAS_H) hit = gb.objId[ny * CANVAS_W + nx] || 0;
    hoverObjId = hit;
    canvasEl.style.cursor = hit > 0 ? 'pointer' : 'default';
    uiHost.querySelectorAll('.ws-book').forEach(btn => {
      const id = +btn.dataset.vol;
      const match = (id === 1 && (hit === OBJ.VITRINE || hit === OBJ.LOOM)) || (VOL_TO_OBJ[id] === hit);
      btn.classList.toggle('hi', match);
    });
    if (hit && OBJ_TIPS[hit]) {
      const r = rootEl.getBoundingClientRect();
      tipEl.textContent = OBJ_TIPS[hit];
      tipEl.style.left = Math.max(120, Math.min(r.width - 120, e.clientX - r.left)) + 'px';
      tipEl.style.top = Math.max(58, e.clientY - r.top) + 'px';
      tipEl.hidden = false;
    } else {
      tipEl.hidden = true;
    }
  });

  canvasEl.addEventListener('pointerleave', () => { hoverObjId = 0; tipEl.hidden = true; });
  canvasEl.addEventListener('pointerdown', e => {
    if (mode !== 'hall' || jinpuOpen) return;
    const [nx, ny] = screenToNative(e);
    if (nx >= 0 && nx < CANVAS_W && ny >= 0 && ny < CANVAS_H) {
      const hit = gb.objId[ny * CANVAS_W + nx] || 0;
      if (hit > 0) handleMuseumClick(hit);
    }
  });

  fxCanvas.addEventListener('pointerdown', () => {
    if (audio) audio.tryUnlock();
    if (mode === 'prologue') {
      mode = 'hall'; pt = 2.95;
      fxCtx.clearRect(0, 0, 960, 540);
      fxCanvas.style.opacity = '0';
      rootEl.classList.remove('in-prologue');
      if (audio) audio.playInteraction('shuttle');
    }
  });

  jinpuModal.addEventListener('click', e => { if (e.target === jinpuModal) openJinpu(false); });
  window.addEventListener('resize', () => { if (mode !== 'hidden') resizeMuseumCanvas(); });

  bakeStaticMuseum();
  stampDynamicMuseum(0);
  if (renderer.ok) renderer.uploadGBuffer(gb, true);
  buildUI();
  resizeMuseumCanvas();

  return {
    get mode() { return mode; },
    get collectedCount() { return collected.size; },
    get moodName() { return MOODS[mState.mood].name; },
    show, hide, markCollected, openJinpu,
  };
}
