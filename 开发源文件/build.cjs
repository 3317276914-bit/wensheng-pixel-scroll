const fs = require('node:fs');
const path = require('node:path');

const srcDir = __dirname;
const outFile = path.resolve(srcDir, '..', '纹生·星汉长明.html');
const read = f => fs.readFileSync(path.join(srcDir, f), 'utf8').trim();

const seasons = require('./雪与雨/build.cjs');
const volume = seasons.volume();
new Function(volume);
// 分文件预览与离线合订页共用同一套场景，开发页用相对路径读取原画。
fs.writeFileSync(path.join(srcDir,'雪与雨/player.js'),
  '// 由 开发源文件/build.cjs 生成，请在原始分层与手势脚本中修改。\n'+seasons.volume(false));
const html = read('index.html').replace(
  /<script src="(.*?)"><\/script>/g,
  (_, src) => '<script>\n' + (src === '雪与雨/player.js' ? volume : read(src)).replace(/<\/script/gi, '<\\/script') + '\n</script>'
);

fs.writeFileSync(outFile, html, 'utf8');
console.log(`Built ${path.relative(process.cwd(), outFile)} (${Buffer.byteLength(html, "utf8")} bytes)`);
