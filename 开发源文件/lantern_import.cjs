'use strict';
// 同步《双狮登桩》交付件。只在收到新版本时执行，普通离线打包不依赖交付目录。
// node lantern_import.cjs [包含双狮登桩.html 的目录]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),JSZip=require('jszip');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../卷四·舞狮动画'));
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const under=name=>read('灯市看客/'+name);
function cut(text,token){
  const i=text.indexOf(token);
  assert(i>=0,'交付内容与模板不对应，请核对舞狮和看客是否为同一版');
  return [text.slice(0,i),text.slice(i+token.length)];
}
async function sync(){
  const lion=read('lion-poles.js'),people=under('lantern-crowd.js'),hook=under('卷四接入.js');
  const gallery=under('分角预览.html'),demo=read('双狮登桩.html');
  const manifest=JSON.parse(under('cast.json'));
  const entries=manifest.actors.map(({file})=>{
    const o=JSON.parse(under(file));
    for(const v of Object.values(o.clips)){
      const f=path.join(root,'灯市看客',path.dirname(file),v.file);
      v.data='data:image/png;base64,'+fs.readFileSync(f).toString('base64');
    }
    return o;
  });
  assert.equal(new Set(entries.map(o=>o.id)).size,19);
  const boot='\nwindow.lanternSheetsReady=Promise.allSettled(';
  const tail='.map(o=>WenshengCrowd.loadSheet(o)));\n';
  const book=JSON.stringify(entries),packed=people+boot+book+tail;
  cut(demo,lion+'\n'+packed);cut(gallery,packed);
  // 核验独立交付后只带入演出数据，网页不再内嵌戏单、素材包、近景视频或独立演示。
  const original=await JSZip.loadAsync(fs.readFileSync(path.join(root,'灯市看客·分角素材包.zip')),{checkCRC32:true});
  const resources=new Set();
  for(const [name,obj] of Object.entries(original.files)){
    if(obj.dir)continue;
    assert(name.startsWith('灯市看客/')&&!name.includes('..'),'人物素材包目录不符');
    const buf=await obj.async('nodebuffer');
    assert(buf.equals(fs.readFileSync(path.join(root,name))),name+'与交付目录不一致');
    if(name.endsWith('分角预览.html'))resources.add('gallery');
    if(name.endsWith('.png'))resources.add(name);
  }
  assert.equal(resources.size,39,'需提供 38 张图集和分角预览');
  const content=[
    '// 来自《双狮登桩》及《灯市看客》交付件。使用 lantern_import.cjs 同步，勿手改大图集。',
    'const LanternDelivery=(()=>{',
    'function lions(){\n'+lion+'\n}',
    'function people(){\n'+people+'\n}',
    'function attach(){\n'+hook+'\n}',
    'function frames(){return '+book+'}',
    'return {lions,people,attach,frames};',
    '})();'
  ].join('\n').replace(/\r\n/g,'\n');
  assert(!content.match(/<\/script/i),'内嵌网页须转义脚本闭合标签');
  fs.writeFileSync(path.join(__dirname,'lantern_delivery.js'),content);
  console.log('已同步双狮登桩、'+entries.length+' 位看客及 '+Object.keys(original.files).length+' 份分角文件，共 '+Buffer.byteLength(content)+' 字节');
}
sync().catch(e=>{console.error(e.message);process.exitCode=1});
