'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const out = path.resolve(__dirname, '../../纹生·两卷试演.html');

function scenes(inline=true) {
  const art = {};
  for (const title of ['踏雪寻梅', '锦城听雨']) {
    art[title] = ['开卷', '成锦'].map(key => {
      if (!inline) return '雪与雨/画面/' + title + '·' + key + '.png';
      const png = path.join(__dirname, '画面', title + '·' + key + '.png');
      return 'data:image/png;base64,' + fs.readFileSync(png, 'base64');
    });
  }
  return art;
}

function runtime(silk) {
  return ['render', 'mount', 'sky', 'layers', 'sound', 'snow', 'parasol', 'rain', 'play']
    .map(name => read(name + '.js')).join('\n')
    .replace('/*silk*/[]', () => silk);
}

function volume(inline=true) {
  return read('volume.js')
    .replace('/*season-art*/{}', () => JSON.stringify(scenes(inline)))
    .replace('/*season-runtime*/', () => runtime('[SNOW_PHOTO, RAIN_PHOTO]'));
}

function bundle() {
  // 复用六卷原有的两幅图版。保持单文件打开时无需网络或相邻文件。
  const silk = ['snow', 'rain'].map(name => {
    const src = read('../' + name + '_photo.js');
    const match = src.match(/data:image\/(?:jpeg|png);base64,[a-zA-Z0-9+/=]+/);
    if (!match) throw new Error('图版缺失 ' + name);
    return match[0];
  });
  const atlas = new Function(read('../stream_pieces.js') + ';return STREAM_PIECES')();
  const borders = Object.fromEntries(Object.entries(atlas).filter(([,spec]) => spec.kind==='border'));
  const js = 'const host=null;\n' + runtime(JSON.stringify(silk))
    .replace('/*brocade*/STREAM_PIECES',()=>JSON.stringify(borders));
  new Function(js);
  return read('stage.html')
    .replace('/*scene*/', () => js)
    .replace('/*art*/', () => JSON.stringify(scenes()));
}

if (require.main === module) {
  fs.writeFileSync(out, bundle());
  console.log('已构建', path.basename(out));
}
module.exports = { bundle, volume };
