// 用《踏雪寻梅》原版画台生成独立试演和本地六卷预览，正式合订页只读。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'开发源文件/雪与雨');
const base=require(path.join(src,'build.cjs'));
const files=['pixel.js','water.js','perch.js'].map(n=>read(path.join(__dirname,n))).join('\n');
function fuse(code){
 function change(from,to){
  if(typeof from==='string'?!code.includes(from):!from.test(code))throw Error('原画台已更新，请核对 '+from);
  code=code.replace(from,()=>to)
 }
 change(/\/\/ 冬至阳生。枝上红梅[\s\S]*?const sunriseLength=/,files+'\nconst sunriseLength=');
 change(/let runAt=-40,returnWeave.*\nconst hoofBeat=.*\n/,'let runAt=-40,score5=0,solarPattern;\n');
 change(/returnWeave=false;score5=0;hoofBeat.fill\(-1\);/g,'score5=waterBeat=0;clearRoute();');
 change('const u=story5(),run=time-runAt;','const u=story5();');
 change(/ if\(run<0\|\|run>4.55\)[\s\S]*?function braid\(/,' waterNotes()\n}\nfunction braid(');
 change(/function ramSurface\([\s\S]*?function burnish\(/,'function burnish(');
 change(/function hoofIce\([\s\S]*?function makeSolarPattern\(/,'function makeSolarPattern(');
 change(' goldenRams();','');
 change('function solsticeFX(t,T){','function solsticeFX(t,T){\n lakeBloom(t,T);');
 change(/function flyingBird\(\)[\s\S]*?function snowFX\(/,'function snowFX(');
 change(' flyingBird();drawPlumFlight()',' drawWinterBird();drawPlumFlight()');
 change(' if(time-birdAt<2.55)break;', ' if(time-birdAt<2.55)break;\n   if(!birdOut)clearRoute();else birdPath.point=perchedPosition();');
 change("announce(birdOut?'小鸟归枝，轻触它可唤回'", "announce(birdOut?(done?'点三处发光的梅花，引鹊落枝':'小鸟归枝，轻触它可唤回')");
 change("case 'branch':\n   shakeAt=time;", "case 'branch':\n   if(tapBough(x,y))break;\n   shakeAt=time;");
 change("if(birdOut&&hypot(x-762,y-192)<45)return 'cage';","if(birdOut&&time-birdAt>=2.55){const [u,v]=perchedPosition();if(hypot(x-u,y-v)<34)return 'cage'}");
 change("if(k==='branch'&&done)return", "if(k==='branch'&&done&&birdOut&&birdPath.final===null)return '轻点三处梅花，引鹊落枝';\n if(k==='branch'&&done)return");
 change("if(k==='ram'&&done&&!quiet)return '再抚白羊，看三排羊纹折返';","if(k==='ram'&&done&&!quiet)return '再抚白羊，唤醒一湖梅影';");
 change(/if\(done&&!quiet\)\{runAt=time.*?else announce\('白羊轻嗅，呵气成霜'\);/,"if(done&&!quiet){runAt=time+.37;announce('风过雪岸，梅影满湖',3)}else announce('白羊轻嗅，呵气成霜');");
 change('金羊踏冰，步步生梅','枝上梅开，冰下成锦');
 change("quiet?'在冰上画梅，或轻点金笼放鸟':'轻抚白羊看折返，或在冰上画梅'","birdPath.home&&birdOut?'轻点金笼唤回喜鹊，或在冰上画梅':birdOut?'轻点三处梅花，或在冰上画梅':'在冰上画梅，或轻点金笼放鸟'");
 change(' pics=rain?pair:pair.map(openMountainPass);',' pixelStage();pics=rain?pair:pair.map(openMountainPass);');
 change(' const grid=new Float32Array(depthCols*depthRows);',[
  ' pics=pics.map(pic=>pixelPaint(pic));',
  " pics.forEach((image,i)=>{g.drawImage(image,0,0);images[i]=g.getImageData(0,0,W,H).data});",
  ' makeIceMirror();',
  ' const grid=new Float32Array(depthCols*depthRows);'
 ].join('\n'));
 change(' return sky;',' return pixelPaint(sky,true);');
 change('g.drawImage(cv,0,0);g.drawImage(veil,0,0);','g.imageSmoothingEnabled=rain;g.drawImage(cv,0,0,W,H);g.drawImage(veil,0,0,W,H);');
 // 只保留一条完整山脊，活动中景从树线下方起，防止侧转时出现两重雪峰。
 change(/  inset\(508,326.*\n  inset\(563,324.*\n/,'  inset(507,324,630,84,397,stageY(324),860,stageY(408)-stageY(324),.14,.12);\n');
 change('smoothstep(389.,406.,y)','smoothstep(397.,413.,y)');
 change('haze(530,391,493,90,313,1046);','haze(530,397,493,84,313,1046);');
 if(code.includes('returning:!rain&&returnWeave')){
  change(/run:!rain&&!quiet&&time-runAt.*\n        returning:!rain&&returnWeave,/,'run:false,returning:false,perches:birdPath.visited.size,perched:birdPath.home,');
 }
 assert(!/goldenRams|ramTracks|returnWeave|金羊踏冰|三排羊纹/.test(code));
 return code
}
const page=fuse(base.bundle()).replace("location.hash!=='#v5'","location.hash==='#v6'");
const player=fuse(base.volume());
new Function(player);
const dir=path.resolve(process.argv[2]||path.join(__dirname,'预览'));
fs.mkdirSync(path.join(dir,'js'),{recursive:true});
fs.writeFileSync(path.join(dir,'play.html'),page);
fs.writeFileSync(path.join(__dirname,'试玩.html'),page);
const stamp=Date.now(),book=read(path.join(root,'纹生·星汉长明.html'));
let id=0,count=0;
const index=book.replace(/<script>([\s\S]*?)<\/script>/g,(m,s)=>{
 if(s.includes('function createSeasonPlayer(host)')){s=player;count++}
 const name='js/book-'+(id++)+'.js',dest=path.join(dir,name);
 if(!fs.existsSync(dest)||read(dest)!==s)fs.writeFileSync(dest,s);
 return '<script defer src="'+name+'?v='+stamp+'"></script>'
});
assert.equal(count,1);
fs.writeFileSync(path.join(dir,'index.html'),index);
if(process.argv[3]){
 const dest=path.resolve(process.argv[3]);
 assert(!dest.startsWith(root+path.sep));
 const full=book.replace(/<script>([\s\S]*?)<\/script>/g,(m,s)=>s.includes('function createSeasonPlayer(host)')?'<script>'+player.replace(/<\/script/gi,'<\\/script')+'</script>':m);
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,full);
}
console.log('已生成独立及六卷预览',id,'段脚本，仅替换',count,'段');
