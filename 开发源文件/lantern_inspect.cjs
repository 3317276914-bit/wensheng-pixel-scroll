'use strict';
// node lantern_inspect.cjs 生成可离线逐物查看的卷四预览，使用正片的渲染器和贴图。
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const dir=path.resolve(__dirname,'../验证记录/卷四桥下戏台');
fs.mkdirSync(dir,{recursive:true});
const modules=['landscape.js','panels.js','lantern_palette.js','lantern_sprites.js','lantern_photo.js',
  'lantern_market.js','lantern_pixel.js','lantern_night.js','lantern_stage.js','lantern_silk.js','lantern_fireworks.js','lantern_art.js','lantern_fold.js','lantern_delivery.js','lantern_company.js','lantern.js'];
const scripts=modules.map(file=>file==='panels.js'?read(file).match(/^const smooth = .*$/m)[0]:read(file))
  .join('\n;\n').replace(/<\/script/gi,'<\\/script');
const src=read('lantern_inspect.html').replace('/* LANTERN_MODULES */',()=>scripts);
fs.writeFileSync(path.join(dir,'卷四·分层预览.html'),src);
fs.writeFileSync(path.join(dir,'直达卷四.html'),'<!doctype html><meta charset="utf-8"><title>纹生 · 灯火丰年</title><meta http-equiv="refresh" content="0; url=../../纹生·星汉长明.html#v4"><a href="../../纹生·星汉长明.html#v4">展开卷四</a>');
fs.writeFileSync(path.join(dir,'卷四·飞锦动态.html'),'<!doctype html><meta charset="utf-8"><title>灯火丰年 · 飞锦</title><meta http-equiv="refresh" content="0; url=卷四·分层预览.html#silk"><a href="卷四·分层预览.html#silk">查看飞锦</a>');
fs.writeFileSync(path.join(dir,'卷四·双狮动态.html'),'<!doctype html><meta charset="utf-8"><title>灯火丰年 · 双狮登桩</title><meta http-equiv="refresh" content="0; url=卷四·分层预览.html#show"><a href="卷四·分层预览.html#show">查看双狮登桩</a>');
console.log('卷四分层预览已生成',dir);
