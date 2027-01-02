// 用《踏雪寻梅》原版画台生成独立试演和本地六卷预览，正式合订页只读。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'开发源文件/雪与雨');
const base=require(path.join(src,'build.cjs'));
const files=['pixel.js','water.js','perch.js','winter.js','squirrel.js'].map(n=>read(path.join(__dirname,n))).join('\n');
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
 // 图像经水平镜像展示。按整丛重切，叶片、果实和顶雪使用同一张连续网格。
 change(/  piece\('左竹'.*\n  piece\('右竹'.*\n/,'');
 change(/  piece\('南天竹'.*\n  piece\('红果'.*/,[
  "  piece('南天竹',left.foot,'M98 714L177 489L187 477L195 476L202 480L209 472L220 467L230 467L235 472L220 474L210 482L211 488L223 487L234 490L230 494L217 495L204 504L198 522L211 524L220 522L230 518L244 517L255 521L260 527L242 524L236 526L251 532L263 544L270 557L267 561L254 546L237 538L242 547L245 562L241 560L222 537L228 555L228 571L221 575L230 574L252 574L281 567L315 582L368 616L402 714Z');",
  "  piece('红果',right.foot,'M1250 714L1307 671L1351 643L1373 633L1373 612L1379 606L1396 610L1413 596L1427 577L1391 594L1397 580L1414 559L1405 540L1401 569L1399 582L1394 577L1396 549L1387 547L1376 558L1373 588L1370 585L1371 551L1352 568L1341 586L1340 578L1346 565L1363 543L1343 547L1326 558L1328 551L1354 533L1368 530L1380 526L1359 525L1361 517L1390 506L1418 510L1436 456L1493 460L1570 714Z');",
  "  piece('细苇',658,'M1232 664L1234 622L1254 603L1278 590L1293 594L1296 615L1289 634L1279 664Z');",
  "  piece('芦叶',667,'M361 667L365 620L402 599L459 601L463 647L413 674Z');"
 ].join('\n'));
 // 镜像后的右岸。叶片以外的树皮和雪石留在原景深，背后只补被竹叶遮住的窄缝。
 change("M199 467L259 466","M171 456L259 466");
 change("   if(bed){",`   if(part.id==='梅岸'&&cards[ids[k]-1].id==='南天竹'&&t+y<581){
    const u=l+x,v=t+y;
    const top=v<516;
    m[p+2]=128+Math.max(0,(top?224:272)-u);
    m[p+3]=128+(top?451-v:0);
    continue
   }
   if(bed){`);
 change(/   if\(part.id==='左竹'[\s\S]*?\n   }\n/,'');
 change(/  case '左竹':[\s\S]*?  case '红果':.*\n/,"  case '南天竹':case '红果':case '细苇':case '芦叶':return snowPlant(id,x,y);\n");
 change("return id==='骑羊太子'?4:", "return id==='骑羊太子'?4:isSnowPlant(id)?6:");
 change("'小松','左竹','右竹','南天竹','红果','雪坡'","'小松','雪坡'");
 change("['骑羊太子','南天竹','红果'].includes(part.id)","part.id==='骑羊太子'||isSnowPlant(part.id)");
 change('if(plane===1&&foot>=590){','if(plane===1&&isSnowPlant(id))row=surfaceFoot(x,y);else if(plane===1&&foot>=590){');
 change("fruit:18,reed:19","fruit:18,reed:19,rush:20,sedge:21");
 change(/ joint\(J.lBamboo,[\s\S]*? joint\(J.fruit,.*\n/,' swayBanks(T);\n');
 change("time=last=0;ramTap=", "resetWinter();time=last=0;ramTap=");
 change(" ['house','暖亭'", " ['pinecone','松鼠',1321,599,50,45,'轻点松鼠，看它穿过雪竹爬上梅树'],\n ['snowleaf','雪竹',224,563,75,98,'轻拂竹叶，听风穿过雪岸'],\n ['house','暖亭'");
 change("  if(s[0]==='bell')return", "  if(s[0]==='pinecone')return squirrelSite(s);\n  if(s[0]==='bell')return");
 change(" if(k==='watch')return", " if(k==='pinecone'&&onPlum)return '再点松鼠，唤它回到左岸';\n if(k==='watch')return");
 change("  if(craneDistance(x,y)<49)", "  if(atSquirrel(x,y))return 'pinecone';\n  if(craneDistance(x,y)<49)");
 if(code.includes("id==='season-birds'"))change("id==='season-birds'", "id==='season-pinecone'||id==='season-birds'");
 change("  case 'house':", "  case 'pinecone':case 'snowleaf':shakeSnow(k);break;\n  case 'house':");
 change(" if(k==='ram')dy=-42;", " if(k==='ram')dy=-42;if(k==='pinecone')dy=57;");
 change("k==='wind'||k==='branch'", "k==='wind'||k==='branch'||k==='snowleaf'");
 change(" snowScape(T,t);"," snowScape(T,t);winterLife(t,T);");
 // 独立小景片插在梅树、石头之后与两岸草丛之前。脚下深度随路径变化。
 change('uniform float angle,elevation,rise,approach;',`uniform float angle,elevation,rise,approach;
 uniform highp int plane;
 uniform vec3 nutPin;`);
 change(' float depth=floorY/sa;',` float pinY=point.y;
 if(plane==6){
   side=nutPin.x-836.+(p.x-72.)*.89;
   floorY=nutPin.z-617.;
   pinY=nutPin.y+(p.y-72.)*.94;
 }
 float depth=floorY/sa;`);
 change('float height=(point.z-point.y-motion.y)/ca;', 'float height=(floorY+617.-pinY-motion.y)/ca;');
 change('clamp((point.z-441.)/259.', 'clamp((floorY+176.)/259.');
 change("uniform int plane;", "uniform highp int plane;");
 change("frameTex,propTex;", "frameTex,propTex,nutTex;");
 change("'frameTex','propTex']", "'frameTex','propTex','nutTex']");
 change(" if(plane==3){outColor=",` if(plane==6){outColor=texture(nutTex,uv*vec2(1672.,941.)/144.);outColor.a*=reveal;return;}
 if(plane==3){outColor=`);
 change("  upload(5,craneLayer);",`  upload(5,craneLayer);
  if(nutPose){
   upload(6,nutTile);
   const {x,y,foot}=nutPose;
   gl.uniform3f(loc.nutPin??=gl.getUniformLocation(program,'nutPin'),uprightX(x,y),stageY(y),stageY(foot))
  }`);
 change("   if(index>=0){", "   if(plane===6&&!nutPose)continue;\n   if(index>=0){");
 change(" bird(cranePath(1,T))"," farBank(g,T,sceneTime());\n bird(cranePath(1,T))");
 // 远山单独挂在天幕后，只有岸线、房舍和水面使用卷面投影。
 change(/ else if\(plane==4\)\{[\s\S]*?\}else if\(plane==5\)/,' else if(plane==5)');
 change(/ add\(4,.*\n add\(3,.*\n/,'');
 change('cards.forEach(({box,foot},i)=>add(1,box,foot,i));',`cards.forEach(({box,foot,id},i)=>{
  add(1,box,foot,i);
  if(id==='雪石')add(6,[0,0,144,144],null);
  if(id==='松涛')add(3,[293,128,1230,512],474)
 });`);
 change(/ const art=pics\[t>\.67[\s\S]*?\n for\(const \{box:/,' for(const {box:');
 change('  if(!terrace)flat.restore()',`  if(!terrace)flat.restore()
  if(id==='雪石'&&nutPose){
   const {x,y,foot}=nutPose;
   place(foot);flat.imageSmoothingEnabled=false;
   flat.drawImage(nutTile,uprightX(x,y)-72*.89,stageY(y)-72*.94,144*.89,144*.94);flat.restore()
  }
  if(id==='松涛'){
   place(474);flat.drawImage(craneLayer,uprightX(0,392),stageY(0),W-2*uprightX(0,392),H*heightScale());flat.restore()
  }`);
 change(/  piece\('松涛'.*/, "  piece('松涛',474,'M492 477L556 458L639 453L735 457L809 467L915 453L994 451L1093 461L1117 478Z');");
 change("smooth((y-420)/39)*smooth((x-532)/60)", "smooth((y-454)/16)*smooth((x-510)/68)");
 // 后沿只在岸线下承托湖面。给独立山景留出透明的山口，侧转时不露矩形衬底。
 change(" frameOnSilk(g,836,far,front"," snowShelf(g,far,a,z);\n frameOnSilk(g,836,far,front");
 change("  if(!terrace)place(foot);","  if(!terrace)place(isSnowPlant(id)?null:foot);");
 change(" lining.addColorStop(0,rain?'#1e3c4b':'#424d75');",` lining.addColorStop(0,'#424d7500');
 lining.addColorStop(.19,'#424d7500');lining.addColorStop(.31,'#424d75');`);
 change('return depth+(y-depth)*anchor;',`const corner=smooth((y-405)/57)*(1-smooth((edge-192)/166));
 return depth+(y-depth)*Math.max(anchor,corner);`);
 change(" makeIceMirror();"," makeIceMirror();makeSnowRidges();");
 change("const key=[w,h,Math.round(mix*72)", "const key=[w,h,Math.round(theta*190),Math.round(pitchView*100),Math.round(mix*72)");
 change(" dawnSky(g,idleTime(),t);", " dawnSky(g,idleTime(),t);\n paintSnowRidges(g,mix);");
 change('   float cold=(1.-k)',`   // 晨曦只掠过有雪的像素，高光与枝叶共用物体坐标。
   float snow=smoothstep(.52,.9,first.g)*smoothstep(.01,.12,first.b-first.r);
   float wave=abs(x-836.)*.00042+max(0.,y-347.)*.00032;
   float light=1.-smoothstep(0.,.16,abs(t-.53-wave));
   col+=vec3(.25,.12,.025)*snow*(light+.28*k);
   col.b-=.089*snow*light;
   float cold=(1.-k)`);
 // 只保留一条完整山脊，活动中景从树线下方起，防止侧转时出现两重雪峰。
 change(/  inset\(508,326.*\n  inset\(563,324.*\n/,'  inset(507,324,630,98,397,stageY(324),860,stageY(422)-stageY(324),.14,.12);\n');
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
