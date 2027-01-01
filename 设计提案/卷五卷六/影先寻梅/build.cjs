// 独立试演及可选的六卷预览。保留正式合订页。
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'开发源文件/雪与雨');
const read=p=>fs.readFileSync(p,'utf8'),js=n=>read(path.join(src,n));
const art=['01-冰下先春','02-喜上眉梢'].map(name=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,name+'.png'),'base64'));
const sound=js('sound.js').split('if(!host)')[0];
const mirror=read(path.join(__dirname,'mirror.js')).replace('/*AUDIO*/',()=>sound);
const page=js('stage.html').replace('纹生 · 锦城听雨','纹生 · 踏雪寻梅 · 影先寻梅').replace('卷六</small>','卷五</small>').replace('id="chapter">锦城听雨','id="chapter">踏雪寻梅').replace(/<button id="v5"[\s\S]*?<\/button><\/div>/,'</div>').replace('/*art*/',()=>JSON.stringify(art)).replace('/*scene*/',()=>mirror+'\n'+read(path.join(__dirname,'solo.js')).replace('/*photo*/',()=>read(path.join(src,'../snow_photo.js')).match(/data:image\/jpeg;base64,[a-zA-Z0-9+/=]+/)[0]));
new Function(mirror);
fs.writeFileSync(path.join(__dirname,'试玩.html'),page);
if(process.argv[2]){
 const dir=path.resolve(process.argv[2]);
 fs.mkdirSync(path.join(dir,'js'),{recursive:true});
 fs.writeFileSync(path.join(dir,'play.html'),page);const stamp=Date.now();let i=0;
 const out=read(path.join(root,'纹生·星汉长明.html')).replace(/<script>([\s\S]*?)<\/script>/g,(m,code)=>{
  const n=i++;
  if(code.includes('function createSeasonPlayer(host)')){
   code=code.replace('function createSeasonPlayer(host)','function originalSeason(host)')+'\n'+mirror+'\n'+read(path.join(__dirname,'join.js')).replace('/*images*/',()=>JSON.stringify(art));new Function(code)
  }
  const file='js/book-'+n+'.js';
  const dest=path.join(dir,file);
  if(!fs.existsSync(dest)||read(dest)!==code)fs.writeFileSync(dest,code);
  return '<script defer src="'+file+('?v='+stamp)+'"></script>'
 });
 fs.writeFileSync(path.join(dir,'index.html'),out.replace('<head>','<head><link rel="icon" href="data:,">'));
 console.log('合订预览',i)
}
