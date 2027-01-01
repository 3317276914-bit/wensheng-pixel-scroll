'use strict';
// 卷三《浣花春晓》定向热更新合订页脚本（对齐 雪与雨/build.cjs --book 协作安全规范）。
// 仅精准替换 `纹生·星汉长明.html` 中位于 `LUOHUA_PHOTO` 与 `createStreamStudy` 之间的卷三脚本块，
// 逐字节保留卷一、卷二、卷四（含 f9ba9de 更新）、卷五、卷六（含 958a3ae 更新）与全部公共控制代码！
const fs = require('node:fs');
const path = require('node:path');

const srcDir = __dirname;
const bookFile = path.resolve(srcDir, '..', '纹生·星汉长明.html');
const FILES = [
  'stream_pieces.js',
  'stream_art.js',
  'stream_scroll.js',
  'stream_fold.js',
  'stream_water.js',
  'stream_life.js',
  'stream_dawn.js',
  'stream_weave.js',
  'stream_finale.js',
  'stream.js'
];

const read = f => fs.readFileSync(path.join(srcDir, f), 'utf8').trim();

// 1. 语法自检全部卷三脚本
const blocks = FILES.map(f => {
  const code = read(f);
  new Function(code);
  return '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script>';
});

// 2. 在合订页中精准定位卷三脚本区间（STREAM_PIECES 的 <script> 起点 → createStreamStudy 的 <script> 起点）
const oldHtml = fs.readFileSync(bookFile, 'utf8');
const piecesMarker = 'const STREAM_PIECES = ';
const studyMarker = 'function createStreamStudy(';
const pIdx = oldHtml.indexOf(piecesMarker);
const sIdx = oldHtml.indexOf(studyMarker);
if (pIdx < 0 || oldHtml.lastIndexOf(piecesMarker) !== pIdx) {
  throw new Error('无法唯一确定 STREAM_PIECES 位置，中止写入合订页');
}
if (sIdx < 0 || oldHtml.lastIndexOf(studyMarker) !== sIdx || sIdx <= pIdx) {
  throw new Error('无法唯一确定 createStreamStudy 位置，中止写入合订页');
}
const startTag = oldHtml.lastIndexOf('<script>', pIdx);
const endTag = oldHtml.lastIndexOf('<script>', sIdx);
if (startTag < 0 || endTag <= startTag) {
  throw new Error('卷三脚本边界标签异常，中止写入合订页');
}

const nextHtml = oldHtml.slice(0, startTag) + blocks.join('\n') + '\n' + oldHtml.slice(endTag);
const oldBytes = Buffer.byteLength(oldHtml, 'utf8');
const nextBytes = Buffer.byteLength(nextHtml, 'utf8');
if (nextBytes >= 100 * 1024 * 1024) {
  throw new Error(`合订页体积 ${nextBytes} 字节超过 100 MiB 上限，中止写入`);
}

fs.writeFileSync(bookFile, nextHtml, 'utf8');
const delta = nextBytes - oldBytes;
console.log(`Patched Volume 3 in 纹生·星汉长明.html (${FILES.length} modules): ${oldBytes} -> ${nextBytes} bytes (${delta >= 0 ? '+' : ''}${delta} bytes)`);
