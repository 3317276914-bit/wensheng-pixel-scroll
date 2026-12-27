'use strict';
// 以正片中逐件绘制的结果生成设计交付。先执行 node lantern_inspect.cjs。
// 图层序号从下往上递增，共用完整画幅。PSD 仅保存各层非空的包围盒及其偏移。
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),JSZip=require('jszip'),{PNG}=require('pngjs');
const dir=path.resolve(__dirname,'../验证记录/卷四桥下戏台');
const dest=file=>path.join(dir,file);
const W=1920,H=1080;
function split(png,full=false){
  const {width,height,data}=PNG.sync.read(png);
  if(width!==W||height!==H)throw Error('画幅尺寸不匹配');
  let left=full?0:W,top=full?0:H,right=full?W:0,bottom=full?H:0;
  if(!full)for(let j=0;j<H;j++){
    let first=W,last=-1;
    for(let i=0,k=4*j*W+3;i<W;i++,k+=4){
      if(data[k]){if(first>i)first=i;last=i;}
    }
    if(last<0)continue;
    left=Math.min(first,left);right=Math.max(last+1,right);top=Math.min(j,top);bottom=j+1;
  }
  if(right<=left||bottom<=top)throw Error('透明空层');
  const bytes=(right-left)*(bottom-top);
  const rgb=Array.from({length:full?3:4},()=>Buffer.alloc(bytes));
  for(let row=top,k=0;row<bottom;row++){
    let src=(row*W+left)*4;
    for(let i=left;i<right;i++,k++,src+=4){
      rgb[0][k]=data[src];rgb[1][k]=data[src+1];rgb[2][k]=data[src+2];
      if(!full)rgb[3][k]=data[src+3];
    }
  }
  return {top,left,bottom,right,bytes,rgb};
}
const tag=t=>Buffer.from(t,'ascii');
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n&65535);return b;};
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
const cat=(...blocks)=>Buffer.concat(blocks);
function align(b,n=4){return cat(b,Buffer.alloc((n-b.length%n)%n));}
const block=b=>cat(u32(b.length),b);
// 标准 RGB / 8 位 PSD，普通混合模式，独立透明通道，中文层名与拉丁字母后备层名。
function psd(records,pixels,flat){
  const info=align(cat(u16(records.length),...records,...pixels),2);
  const header=cat(tag('8BPS'),u16(1),Buffer.alloc(6),u16(3),u32(H),u32(W),u16(8),u16(3));
  return cat(header,u32(0),u32(0),block(cat(block(info),u32(0))),u16(0),...flat.rgb);
}
function layer(o,img){
  const ids=[-1,0,1,2],{top,left,bottom,right,bytes,rgb}=img;
  const title=o.n+' '+o.zone+' · '+o.title, name=tag(o.n+' '+o.name);
  const unicode=align(cat(u32(title.length),Buffer.from(title,'utf16le').swap16()));
  const extra=cat(u32(0),u32(0),align(cat(Buffer.from([name.length]),name)),
    tag('8BIMluni'),block(unicode),tag('8BIMlyid'),u32(4),u32(Number(o.n)));
  const record=cat(u32(top),u32(left),u32(bottom),u32(right),u16(4),
    ...ids.map(id=>cat(u16(id),u32(bytes+2))),tag('8BIMnorm'),Buffer.from([255,0,o.hiddenInStill?10:8,0]),block(extra));
  const channels=cat(...ids.map(id=>cat(u16(0),rgb[id===-1?3:id])));
  return {record,channels};
}
async function save(p){
  const meta=await p.evaluate(()=>window.lanternPreview.items);
  const zip=new JSZip(),records=[],pixels=[],list=[];
  const grab=async name=>Buffer.from(await p.evaluate(n=>window.lanternPreview.exportPng(n,0).split(',')[1],name),'base64');
  const merged=await grab(null),flat=split(merged,true);
  // 落桩的金屑只在腾跃后出现，取双狮同时落在高桩的一帧，收势图中保留但不显示。
  const dust=meta.filter(o=>o.lion?.endsWith('Dust')),bursts=new Map();
  await p.evaluate(()=>window.lanternPreview.seek(9.12));
  for(const o of dust){
    o.hiddenInStill=true;o.sampleTime=9.12;
    bursts.set(o.name,await grab(o.name));
  }
  await p.evaluate(()=>window.lanternPreview.seek(17.05));
  const saveFile=(name,data)=>fs.writeFileSync(dest(name),data);
  for(const o of meta){
    const png=bursts.get(o.name)||await grab(o.name);
    let img;
    try{img=split(png);}catch(e){throw Error(o.n+' '+o.title+' '+e.message);}
    const {record,channels}=layer(o,img);
    records.push(record);pixels.push(channels);
    const filename='图层/'+o.n+'_'+o.zone+'_'+o.title+'.png';
    zip.file(filename,png);
    list.push({...o,file:filename,box:[img.left,img.top,img.right,img.bottom]});
  }
  if(Object.keys(zip.files).filter(s=>s.endsWith('.png')).length!==meta.length)throw Error('图层数量不符');
  const data=psd(records,pixels,flat);
  if(data.readUInt16BE(42)!==meta.length||data.length!==38+data.readUInt32BE(34)+2+3*W*H)throw Error('PSD 索引或合成画面长度异常');
  saveFile('灯火丰年·分层.psd',data);
  saveFile('灯火丰年·正面合成.png',merged);
  zip.file('正面参考.png',merged);
  zip.file('分层坐标.json',JSON.stringify({width:W,height:H,layers:list},null,2));
  // 合幕时隐藏双狮演出和云中流锦。帘幕、幕脚投影、19 位逛灯市人物分别留同编号替换件。
  const misc=await p.evaluate(()=>{
    const slider=document.querySelector('#curtain');
    slider.value=0;slider.dispatchEvent(new Event('input'));
    return {base:[LA_PIXEL_WIDTH,LA_PIXEL_HEIGHT], stage:LA_STAGE,
      floor:[[-1,0],[1,0],[1,1],[-1,1]].map(([u,v])=>{
        const {x,y,d}=laStageFoot(u,v);
        return [Math.round(x*LA_GRID),Math.round(y*LA_GRID),d];
      })};
  });
  const variants=[];
  for(const item of list.filter(o=>o.curtain||o.name==='stageShade'||o.patron)){
    const png=await grab(item.name),img=split(png);
    const file=item.file.replace('图层/','合幕替换件/');
    zip.file(file,png);
    variants.push({name:item.name,n:item.n,file,box:[img.left,img.top,img.right,img.bottom]});
  }
  if(variants.length!==22||dust.length!==2)throw Error('大幕、看客或金屑图层不全');
  const closed=await grab(null);
  saveFile('灯火丰年·合幕.png',closed);
  zip.file('合幕参考.png',closed);
  const hideWhenClosed=list.filter(o=>o.flyingSilk||o.lion||o.firework).map(o=>o.name);
  zip.file('舞台坐标.json',JSON.stringify({...misc,variants,hideWhenClosed},null,2));
  zip.file('使用说明.txt',[
    '卷四 · 灯火丰年','',
    '图层目录中的 PNG 均为 1920 × 1080，按画幅左上角对齐。编号从底层到顶层递增。',
    '默认展示双狮衔联、谢幕后 2.33 秒的远山花火。两张落桩金屑取自第 9.12 秒，PSD 中默认隐藏。叠放 PNG 时请跳过标为 hiddenInStill 的图层。',
    '合幕时隐藏远山花火、云中流锦与双狮登桩的全部图层，按同编号替换两扇锦帘、幕脚投影与 19 位逛灯市人物。',
    '舞台坐标中的 floor 从左后角起，按顺时针列出四个角的原生像素位置和视差深度。原生坐标为 704 × 396，输出文件的坐标按 1920 / 704 换算。',
    '演出含六桩、一鼓、双狮、落影、落桩金屑及春联共 15 层。醒狮时在幕内，离台后在台口和观众之间。两位摊主各在木案后。',
    '灯具采用点亮状态，灯晕跟随各自的灯具。天幕与远山分离，九件装裱均可单独隐藏。',
    '云中流锦共九层，包括两幅织锦、两道轻纱、两层雾光、两组游丝和一层散金。开幕进度控制帘幕与锦缎初次显影。选中流锦图层可独立拖动流锦时间。',
    '遮挡区域按正面及左右 15 度的展示范围补绘。游戏实时叠光，透明 PNG 以普通模式叠放时灯晕会有轻微差别。'
  ].join('\r\n'));
  const bundle=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:4}});
  saveFile('灯火丰年·透明图层.zip',bundle);
  console.log('完成',records.length,'个非空图层',data.length,'字节 PSD，',bundle.length,'字节 ZIP');
}
async function run(){
  const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser=await chromium.launch({headless:true,executablePath:fs.existsSync(chrome)?chrome:undefined});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}});
    page.on('pageerror',err=>console.warn(err.message));
    await page.goto(pathToFileURL(dest('卷四·分层预览.html')).href);
    await page.waitForFunction(()=>window.lanternPreview?.items?.length>0);
    await save(page);
  }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=save;
