'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const out = path.resolve(__dirname, '../../纹生·两卷试演.html');

function scenes(inline=true) {
  const art = {};
  for (const title of ['踏雪寻梅', '锦城听雨']) {
    art[title] = ['开卷', '成锦'].map(key => {
      const ext=title==='踏雪寻梅'?'webp':'png';
      const file='画面/'+title+'·'+key+'.'+ext;
      if (!inline) return '雪与雨/'+file;
      return 'data:image/'+ext+';base64,' + fs.readFileSync(path.join(__dirname,file),'base64');
    });
  }
  return art;
}

function runtime(silk) {
  return ['motion', 'render', 'mount', 'sky', 'layers', 'sound', 'snow', 'air', 'parasol', 'rain', 'play']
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

// 只替换合订页的两卷播放器。其他卷可能比拆分后的开发版更新。
function updateBook() {
  const file = path.resolve(__dirname, '../../纹生·星汉长明.html');
  const old = fs.readFileSync(file, 'utf8');
  const marker = '<script>\n// 合订页只取画卷和手势。';
  const start = old.indexOf(marker);
  const end = old.indexOf('</script>',start);
  if (start < 0 || old.lastIndexOf(marker) !== start || end < 0) throw Error('无法确定五六卷脚本，未写入合订页');
  const code = volume();
  new Function(code);
  const html = (old.slice(0,start) + '<script>\n' + code.replace(/<\/script/gi,'<\\/script') + '\n' + old.slice(end))
    .replace('拖动冰梅归枝，轻点金笼放鸟','轻点红梅归枝，轻点金笼放鸟')
    .replace(/(if \(p\.b\.hidden\) continue;\s+)(const \[x, y\] = (?:shownPoint|point)\(\.\.\.p\.loc\), s = p\.b\.style;)/,
      '$1if (seasonActive()) p.loc = seasons.tracking(p.id) || p.loc;\n      $2');
  if (Buffer.byteLength(html) >= 100*1024*1024) throw Error('合订页过大，未写入');
  fs.writeFileSync(path.join(__dirname,'player.js'),
    '// 由 开发源文件/build.cjs 生成，请在原始分层与手势脚本中修改。\n'+volume(false));
  fs.writeFileSync(file, html);
  console.log('已更新合订页五六卷',Buffer.byteLength(html),'字节');
}
if (require.main === module) {
  if(process.argv.includes('--book'))updateBook();
  fs.writeFileSync(out, bundle());
  console.log('已构建', path.basename(out));
}
module.exports = { bundle, volume };
