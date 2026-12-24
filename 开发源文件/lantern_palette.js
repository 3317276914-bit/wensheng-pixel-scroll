'use strict';
/* ============================================================================
 * 卷四《灯火丰年》· 纯像素色板
 * 色阶取意「宋·灯笼锦（仿制）」的朱砂、藤黄、泥金、靛蓝，并以母版 D 稿的
 * 深靛夜空 + 珊瑚粉霞 + 湿冷青石板 + 碎金灯影做冷暖对比。
 * 每个材质只给有限色阶，画面质感全部由整数像素簇、Bayer 抖动与色阶过渡完成。
 * ==========================================================================*/
const LP = {
  bg: '#0b0e1e',
  ink: '#140a12',
  inkSoft: '#2a141e',

  /* 夜空与霞云（由顶至地平线 20 阶） */
  sky: [
    '#0c142e', '#101a38', '#152144', '#1b2a4f', '#223358', '#2a395e', '#333f64',
    '#424369', '#523f6b', '#654067', '#7b4266', '#924666', '#aa4a61', '#c2525b',
    '#d95f54', '#ec7452', '#f98f57', '#ffb366', '#ffcd7c', '#ffe29a'
  ],
  moon: '#ffe9ac',
  moonHi: '#fff7d8',
  star: '#d4dcff',
  cloudDark: '#252b4d',
  cloudBody: '#3e3662',
  cloudPlum: '#6a3f65',
  cloudRose: '#a5465d',
  cloudCoral: '#dc605a',
  cloudGold: '#ffa468',

  /* 远山远城与屋瓦 */
  farHill: '#1a2240',
  farHillHi: '#273055',
  farCity: '#1d213b',
  farCityHi: '#2d3454',
  farWall: '#1a1728',
  tileDeep: '#101322',
  tileDark: '#1a2034',
  tileMid: '#28324d',
  tileLit: '#3d4d70',
  tileRim: '#607398',
  tileMoon: '#8fa0c4',
  tileWarm: '#573538',
  tileUnder: '#170d14',
  rafter: '#34191a',
  rafterLit: '#84452e',
  wadang: '#707e9e',
  wadangHi: '#bcc8e2',

  /* 木构、墙、朱漆 */
  woodDeep: '#1a0b0e',
  woodDark: '#30140f',
  wood: '#4f2218',
  woodMid: '#733322',
  woodLit: '#9e4c2c',
  woodHi: '#cc753f',
  redDeep: '#460c12',
  redDark: '#741418',
  red: '#a6221e',
  redLit: '#d43a26',
  redHi: '#f4683c',
  wallDark: '#261924',
  wall: '#3f2d36',
  wallLit: '#654744',
  paperDim: '#542c22',
  paperMid: '#9e4e2a',
  paperGlow: '#e48e3c',
  paperHi: '#ffcc72',
  paperHot: '#fff0b8',
  goldDark: '#5e3a14',
  gold: '#b07c2a',
  goldLit: '#e6b44a',
  goldHi: '#ffe48c',
  tealDark: '#142c2e',
  teal: '#234b46',
  tealLit: '#437a66',
  jade: '#8ec898',

  /* 灯彩 */
  silkUnlit: ['#381018', '#5a1820', '#7c2222', '#9e3528'],
  silkLit: ['#6a1412', '#b62a1a', '#ee5a26', '#ff9a3a', '#ffd264', '#fff2b6'],
  amberLit: ['#5a2410', '#a4461a', '#e67e28', '#ffba52', '#ffe89e'],
  jadeLit: ['#1a3a34', '#32705a', '#62b084', '#b0eec0', '#ecffe6'],
  roseLit: ['#48182c', '#842a4c', '#cc5070', '#f892a6', '#ffdee4'],
  violetLit: ['#2a1c40', '#523c80', '#8c68c0', '#c6acf0', '#f0e6ff'],
  creamLit: ['#66321c', '#b45e30', '#eea258', '#ffdc90', '#fff4d2'],
  tasselDark: '#581216',
  tassel: '#b4291f',
  tasselHi: '#f06230',

  /* 湿冷青石板与积水 */
  stone: ['#0e1322', '#151c30', '#1e2940', '#2b3754', '#3b4a6b', '#506186', '#6c7fa6'],
  stoneSeam: '#0b0f1c',
  puddleDark: '#0e162b',
  puddleMid: '#192744',
  puddleSky: '#314a76',
  puddleRose: '#844c72',

  /* 灯火碎金倒影 */
  reflHot: '#fff3b0',
  reflGold: '#ffc95e',
  reflOrange: '#ff8a34',
  reflRed: '#e85224',
  reflDeep: '#8a2a1e',

  /* 粮摊 */
  wheat: ['#5a2f10', '#8c521a', '#c0822c', '#e6b048', '#ffd672'],
  husk: ['#66461c', '#987032', '#c8a04e', '#ecce84'],
  date: ['#380c0e', '#621414', '#9c221c', '#d23e28', '#f47842'],
  rice: ['#62523e', '#988664', '#c4b890', '#e4d8b0', '#fff2d0'],
  bean: ['#221222', '#3e2234', '#62384a', '#8c5660', '#b8807c'],
  basket: ['#462814', '#704822', '#9c6c34', '#c49650', '#e2be76'],

  /* 人物肤色、发与衣色 ramp：[描边/暗, 暗, 中, 亮, 高光] */
  skin: ['#522822', '#9c5e44', '#cf9066', '#ecb482', '#ffd6a6'],
  blush: '#e87c6a',
  hair: '#120b18',
  hairMid: '#231930',
  hairShine: '#443250',
  hairGrey: ['#3e3a48', '#6e687a', '#a4a0b2', '#d8d4e2'],
  shoe: '#14101c',
  shoeSole: '#ddd6ce',
  collars: {
    cream: '#f0e4cc', jade: '#9ed4b8', gold: '#ecc86c', pink: '#f4aab4',
    white: '#f2ece8', crimson: '#dc5040', ink: '#2b2136'
  },
  robes: {
    red:     ['#280a10', '#5a1418', '#982220', '#ce382c', '#f0704c'],
    crimson: ['#240814', '#521026', '#8c1c38', '#c23248', '#ec6a74'],
    green:   ['#10221c', '#1f4234', '#387050', '#5ea078', '#9ad2a2'],
    teal:    ['#0e2026', '#1a4048', '#2e6a74', '#509aa6', '#8acfd2'],
    blue:    ['#0f182c', '#1e3054', '#365284', '#587eb6', '#92bce2'],
    indigo:  ['#101024', '#202244', '#383a6c', '#585c98', '#8a90c4'],
    purple:  ['#180e28', '#341c50', '#5c3282', '#8852aa', '#bd88d8'],
    plum:    ['#1e0c1c', '#421838', '#752a54', '#a64674', '#d47ea2'],
    rose:    ['#280e1a', '#561e30', '#943c50', '#cc6678', '#f09ea8'],
    ochre:   ['#24140a', '#502c12', '#8c521e', '#c28234', '#ecaf5c'],
    orange:  ['#2a100a', '#5e2010', '#a0401c', '#d4682c', '#f4a05a'],
    cream:   ['#2a2024', '#64524e', '#9c8a7c', '#ccc0aa', '#f2ecdc'],
    brown:   ['#180d10', '#361e1a', '#5e382c', '#8a563e', '#b88464'],
    grey:    ['#161620', '#32323e', '#585866', '#848492', '#babac6'],
    black:   ['#0c0a12', '#1a1424', '#2e263a', '#4a3e58', '#706280']
  },

  /* 补充：晚霞云带色阶（兼容旧引用） */
  cloudMid: '#3e3662',
  cloudWarm: '#a5465d',
  cloudLit: '#ffa468',

  /* 圆灯/彩灯点亮色阶（6 阶：外缘暗红 → 灯芯暖白）与未点亮色阶 */
  litRed:    ['#6e1412', '#b82818', '#ee5426', '#ff9c3c', '#ffd868', '#fff4c0'],
  litAmber:  ['#7a3c12', '#c4681c', '#f29c30', '#ffcc5c', '#ffe89a', '#fff8d8'],
  litJade:   ['#1c4c40', '#2e7c62', '#52b488', '#88d8ac', '#c8f4d8', '#f0fff4'],
  litRose:   ['#5e1c34', '#98304c', '#d85270', '#f8869c', '#ffb8c8', '#ffeef0'],
  litViolet: ['#2e2050', '#4e3884', '#7c5cc0', '#a884e8', '#d0bcff', '#f4eeff'],
  litCream:  ['#7a4220', '#bc6e34', '#eea64e', '#ffd478', '#ffecae', '#fffbe4'],
  litBlue:   ['#2c4c7c', '#4678b4', '#72a4dc', '#a4ccf6', '#d2e8ff', '#f4faff'],

  unlitRed:    ['#260810', '#460e18', '#701a22', '#9a2a2a', '#b83c32', '#cc4c3a'],
  unlitAmber:  ['#2c160c', '#502810', '#80441a', '#aa6428', '#c8823c', '#dca052'],
  unlitJade:   ['#0e2422', '#1a423c', '#2c6658', '#42907a', '#62b094', '#7cc8a8'],
  unlitRose:   ['#2a0e1e', '#4e1a30', '#802c46', '#ad4660', '#cc647a', '#e07e90'],
  unlitViolet: ['#1a1230', '#30224c', '#4e3878', '#6e509e', '#9272c2', '#ac8cd8'],
  unlitCream:  ['#302016', '#543a26', '#825e40', '#b08858', '#ccaa78', '#e4c896'],
  unlitBlue:   ['#182438', '#243650', '#344e74', '#486a96', '#6288b2', '#7ea2c8']
};

function lpRgb(h) {
  if (typeof h !== 'string') h = h[0];
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lpCss(r, g, b) { return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
function lpHex(c) { const [r, g, b] = lpRgb(c); return [r, g, b]; }
