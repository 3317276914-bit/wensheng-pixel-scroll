// 每片共用原画坐标；foot 是落地横线，未指定时为随深度变化的平面。
const parasolLayer=layer(),umbrella=parasolLayer.getContext('2d');
let cards=[],fields=[],depthGrid=null;
const depthStep=16, depthCols=Math.ceil(W/depthStep)+1, depthRows=Math.ceil(714/depthStep)+1;
// 亭柱、台基、阶顶共用落脚线。下方雪阶沿山坡向冰湖连续展开。
const terraceFoot=420, terraceTop=366;
function terraceDepth(y){
 // 台面水平，随后沿二次曲线下坡，在坡脚与地面相切。
 const span=2*(terraceFoot-terraceTop);
 const along=Math.max(0,y-terraceTop);
 return along>=span?y:terraceFoot+along*along/(2*span)
}
function cutList(){
 const [left,actor,right]=rain?rainDetails:snowDetails;
 const parts=[];
 function piece(id,foot,outline,extra={}){
  parts.push({id,foot,outline,...extra})
 }
 if(rain){
  piece('楼塔',336,'M716 279L720 223L714 214L731 211L729 196L719 189L732 185L728 170L722 156L740 151L750 116L759 150L780 156L769 170L769 184L780 190L769 199L772 211L787 216L775 271L754 284Z');
  piece('街巷',394,'M324 380L430 272L480 222L566 237L580 232L605 270L611 249L674 234L700 280L746 289L776 302L767 246L821 224L906 201L983 291L985 439L986 485L321 475Z');
  piece('门内灯市',421,'M548 368L604 349L637 366L666 352L679 398L681 473L544 482Z');
  piece('水巷',null,'M211 467L542 463L580 449L663 451L697 473L1016 479L1498 542L1540 710H132Z');
  piece('月洞门',476,'M224 365L461 289L479 322Q510 326 568 300Q618 279 676 305L724 316L726 334L777 341L781 351L838 366L848 467L802 477L737 473L667 481L663 390Q644 326 596 354Q565 366 565 407L564 466L526 479L412 464L217 431Z');
  piece('檐后楼阁',528,'M949 115L967 114Q1004 202 1173 58L1181 156L955 246L986 206L975 197Z');
  piece('织坊',535,'M889 260L954 226Q1124 157 1165 77L1162 39L1186 18L1198 28L1183 37L1195 51L1371 0H1459L1547 63L1542 88L1529 92L1529 210L1534 239L1517 263L1506 347L1450 350L1445 369L1490 542L1016 539L1002 515L996 305L979 295L966 269L893 276Z');
  piece('石阶',null,'M971 535L1033 534L1039 507L1105 506L1126 490L1460 501L1517 629L1215 595L1052 571L973 556Z');
  piece('花盆',545,'M966 464L1001 438L1025 436L1056 466L1073 451L1088 432L1113 433L1143 449L1125 506L1071 504L1067 544L1000 541L995 508Z');
  piece('苔岸',null,'M218 397L301 377L352 404L419 401L447 449L525 466L563 487L495 504L451 543L503 579L545 631L452 668L393 682L303 693L277 710L133 710Z');
  piece('柳梢',537,'M100 270L209 111L373 105L577 229L580 420L414 446L286 379L227 361L183 346L154 402L105 405Z',{key:'willow'});
  piece('柳干',537,'M191 480L235 443L256 418L249 377L226 355L228 331L254 289L278 263L258 316L248 345L269 373L325 324L358 317L331 351L288 392L295 413L259 461L267 492L339 543L312 576L194 519Z');
  piece('石灯',right.foot,right.outline);
  piece('灯前荷叶',681,'M183 524L239 530L282 556L354 607L443 630L410 680L281 710H133Z');
  piece('持伞人',actor.foot,actor.outline,{pad:3});
  piece('菊花',left.foot,left.outline);
  piece('青石',699,'M1239 641L1283 610L1338 596L1369 619L1392 654L1477 620L1522 627L1540 710H1362L1330 682L1259 663Z');
 }else{
  piece('松涛',390,'M512 459L540 427L580 435L681 422L771 458L812 465L848 453L915 463L997 438L1054 427L1076 484L526 481Z');
  piece('冰湖',null,'M213 461L624 475L1071 475L1467 445L1567 713H105Z');
  piece('远汀',474,'M391 467L507 447L560 460L598 485L637 505L576 513L418 496Z');
  piece('亭后松',terraceFoot,'M1135 274L1201 214L1223 161L1306 138L1358 164L1388 106L1469 92L1607 146L1643 319L1560 342L1516 378L1223 331L1185 294L1135 295Z',{key:'pine'});
  piece('栈道',null,'M944 504L1043 467L1095 430L1156 366L1169 357L1183 352L1194 353L1203 357L1215 355L1236 348L1248 351L1264 347L1280 346L1315 351L1378 339L1449 350L1492 354L1524 389L1465 404L1457 415L1498 526L1295 526L1188 505Z',{terrace:true});
  piece('小松',444,'M1037 414L1071 387L1118 372L1152 409L1119 447L1084 431L1043 429Z');
  piece('暖亭',terraceFoot,'M1230 219L1253 214L1303 193L1351 167L1351 150L1369 148L1376 177L1421 195L1481 223L1499 213L1478 252L1462 259L1462 363L1270 363L1273 259L1246 248Z',{terrace:true});
  piece('雪阶',null,'M1351 357L1425 357L1431 382L1456 401L1435 428L1392 464L1318 492L1245 498L1292 458L1331 447L1369 405Z',{terrace:true});
  piece('梅岸',null,'M199 467L259 466L369 466L441 490L481 519L510 558L471 574L385 586L148 621Z');
  piece('梅干',534,'M227 424L254 389L313 363L336 311L388 286L424 296L430 336L409 356L404 388L351 445L387 489L449 506L389 551L251 533Z');
  piece('梅枝',534,'M98 240L235 189L300 96L475 68L579 12L882 46L1115 178L1107 322L920 351L718 305L587 317L449 358L380 371L302 370L206 386L114 367Z',{key:'plum'});
  piece('低枝',535,'M330 457L428 392L510 382L539 462L377 490Z',{key:'twig'});
  piece('梅根积雪',563,'M218 452L264 481L348 503L402 486L457 505L496 534L513 570L423 566L384 583L271 565L225 542Z');
  piece('雪坡',null,'M756 713L839 680L914 676L973 648L1081 650L1224 639L1295 614L1373 643L1430 713Z');
  piece('左竹',613,'M184 514L191 488L208 473L232 467L248 483L233 480L221 475L241 491L248 512L262 535L288 546L304 584L322 616L300 645L131 646Z');
  piece('右竹',606,'M1324 553L1360 506L1411 498L1451 457L1492 483L1551 649L1384 639Z');
  piece('骑羊太子',actor.foot,actor.outline,{pad:3});
  piece('雪石',697,'M115 669L267 631L374 672L480 628L529 653L566 691L622 713H105Z');
  piece('南天竹',left.foot,left.outline);
  piece('红果',right.foot,right.outline);
 }
 return parts;
}

const rainDetails=[
  {foot:672,box:[1170,435,1550,710],outline:'M1188 634L1203 611L1206 594L1227 577L1249 573L1266 535L1284 523L1306 514L1314 488L1338 471L1365 474L1375 451L1399 450L1411 470L1428 479L1449 469L1464 477L1465 501L1491 520L1550 710H1374L1334 689L1267 671L1274 644L1232 643Z'},
  {foot:616,box:[848,335,1010,626],outline:'M879 361L879 410L886 425L894 409L908 392L907 388L900 385L895 368L901 355L922 347L935 348L950 358L942 366L936 369L938 378L960 411L962 421L949 408L932 385L925 390L934 405L963 530L985 576L1000 596L989 612L965 620L931 620L890 618L861 611L880 523L867 523Q854 515 858 470Q860 439 870 428L869 415L874 412L874 361Z'},
  {foot:593,box:[300,427,432,605],outline:'M308 473L341 462L356 453L354 444L365 434L377 443L376 451L398 463L425 474L420 489L398 492L399 525L408 528L406 541L391 544L403 587L348 600L345 580L352 544L330 541L330 526L337 524L337 490L313 490Z'}
 ];
const snowDetails=[
  {foot:705,box:[99,555,412,714],outline:'M98 714L141 595L188 607L210 578L241 567L270 575L310 582L354 612L365 661L402 713Z'},
  {foot:671,box:[1002,420,1278,686],outline:'M1011 545L1023 533Q1031 502 1074 509L1087 503L1101 498L1124 493L1131 478L1123 470L1122 449L1132 441L1138 430L1156 433L1168 444L1162 468L1180 461L1187 449L1200 455L1218 446L1238 443L1249 452L1268 446L1266 457L1248 463L1230 463L1215 470L1217 477L1230 485L1230 527L1189 527L1190 484L1202 476L1204 470L1164 485L1178 535L1198 545L1209 557L1208 566Q1238 586 1210 633L1210 678L1190 678L1194 647L1184 638L1166 671L1152 669L1167 637L1110 632L1102 648L1099 678L1082 678L1086 641L1080 669L1062 669L1070 634Q1030 607 1032 564L1014 561Z M1083 517L1096 511L1108 531L1098 539Z'},
  {foot:707,box:[1240,573,1572,714],outline:'M1250 712L1270 660L1292 632L1334 614L1372 617L1408 587L1464 583L1523 597L1570 712Z'}
 ];

// 叶隙、细枝和松针保留透明度，两个时辰各取自己的轮廓。
function foliage(key,x,y,data,p,day){
 const r=data[p],g=data[p+1],b=data[p+2];
 if(key==='willow'){
  if(y>342&&x<224)return 0;
  const leaf=Math.min(g-b*.88,r-b*.76);
  return Math.max(smooth((leaf+9)/18),smooth((r-b+9)/26)*smooth((70-g)/30));
 }
 const warm=smooth((r-g+2)/25)*smooth((r-b+8)/31);
 if(key==='twig')return Math.max(warm,1-smooth((g-50)/42),smooth((g-179)/42));
 const snow=smooth((g-(y<160?99:151))/43)*smooth((b-153)/50)*smooth((r-g+43)/33);
 const bark=(1-smooth((b-r-8)/40))*(1-smooth((g-52)/51));
 if(key==='pine'){
  const need=smooth((y-102)/54);
  return Math.max(snow,smooth((g-67)/44)*smooth((b-113)/27)*smooth((r-g+35)/23),Math.min(1,smooth((55-(b-r))/16)*(1-smooth((g-71)/47))*need),
    smooth((g-61)/41)*(1-smooth((b-r-22)/48))*(1-smooth((r-g-7)/26)));
 }
 if(x>1008&&y>303)return 0;
 if(y>295&&x>482&&x<745&&r>70&&b>g&&r<g+40)return 0;
 const bloom=day?Math.max(smooth((r-g-42)/24),smooth((r-b-41)/52)*smooth((r-g-14)/38)):warm;
 // 破晓时暖云与花瓣同为红色。排除枝条下的淡紫云气，保留雪、金纹和花心。
 if(day&&x>427&&y>175&&r>120&&g>69&&b>83&&r-g<107&&g-b<41&&r-b<130&&b<207){
  return smooth((r-g-73)/34)
 }
 const dark=smooth((r-b+21)/24)*(1-smooth((g-83)/63));
 const bright=(day?smooth((g-155)/58)*smooth((b-174)/55):snow);
 const gold=day?smooth((r-137)/64)*smooth((g-b-41)/39):0;
 return Math.max(bloom,dark,bark,bright,gold);
}
function inside(x,y){
 const edge=Math.min(x,W-x);
 if(rain)return y<348||y<404&&x<166||edge>Math.max(132,229-(y-358)*.272);
 return y<397||edge>Math.max(105,218-(y-400)*.358);
}
function prepareLayers(){
 makeMount();skyKey='';skies=pics.map((image,i)=>makeSky(image,i===1));
 skyScreen.hidden=!!host;
 cards=cutList();
 for(const f of fields)if(gl)gl.deleteTexture(f.tex);
 fields=[];
 const g=layer().getContext('2d',{willReadFrequently:true});
 const images=pics.map(im=>{g.drawImage(im,0,0);return g.getImageData(0,0,W,H).data});
 const ids=new Uint8Array(W*H);
 for(const [n,part] of cards.entries()){
  const coords=part.outline.match(/-?\d+/g).map(Number),xs=coords.filter((_,i)=>!(i%2)),ys=coords.filter((_,i)=>i%2);
  const l=Math.max(0,Math.min(...xs)-45),r=Math.min(W,Math.max(...xs)+45),t=Math.max(0,Math.min(...ys)-22),b=Math.min(rain?710:713,Math.max(...ys)+23);
  const w=r-l,h=b-t;
  part.box=[l,t,r,b];const path=new Path2D(part.outline);
  g.clearRect(0,0,W,H);g.lineJoin='round';g.lineWidth=part.pad||2;
  g.fill(path,'evenodd');g.stroke(path);
  const m=g.getImageData(l,t,w,h).data;
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const k=y*W+x,p=4*((y-t)*w+x-l);
   let a=m[p+3];
   m[p+2]=m[p+3]=128;
   if(!a||!inside(x,y))continue;
   if(part.id==='楼塔')a*=1-smooth((y-229)/50);
   if(part.id==='街巷')a*=smooth((y-218)/60)*smooth((x-333)/45);
   if(part.id==='左竹'||part.id==='右竹'){
    const shade=images[0][4*k+2]-images[0][4*k];
    if(y<537)a*=1-smooth((shade-67)/19)*smooth((540-y)/45)
   }
   if(part.id==='栈道')a*=smooth((x-955)/96);
   if(part.id==='松涛')a*=smooth((y-420)/39)*smooth((x-532)/60);
   if(part.id==='梅枝'&&x>1008&&y<220)a*=smooth((y-207)/13);
   if(part.id==='小松'&&y<401)a*=smooth((y-379)/22);
   if(part.key==='pine'){
    const j=k*4,r0=images[0][j],g0=images[0][j+1],b0=images[0][j+2],r1=images[1][j];
    // 松针两幕不移，天光却会变暖。用两帧共同判断松针之间的透空。
    if(r0>53&&g0<170&&b0>r0+25&&r1>r0+16)a*=smooth((73-r0)/20);
    if(x<1262&&y>287)a*=1-smooth((y-285)/36);
   }
   if(part.key==='plum'&&x>479&&y>244){
    const p0=k*4;
    let lo=255,hi=0;
    for(let v=-4;v<=4;v+=2)for(let u=-4;u<=4;u+=2){
     const val=images[0][p0+4*(u+W*v)+1];lo=Math.min(lo,val);hi=Math.max(hi,val)
    }
    if(y>278&&x>500)a*=smooth((hi-lo-8)/46);
    if(images[0][p0+1]>107&&images[0][p0+2]<232&&images[0][p0+1]<202)a*=smooth((hi-lo-20)/72);
   }
   m[p]=part.key?a*foliage(part.key,x,y,images[0],4*k,false):a;
   m[p+1]=part.key?a*foliage(part.key,x,y,images[1],4*k,true):a;

  }
  if(!rain&&part.key){
   // 日出时天空也变成金色，不能被识别成梅花/金纹。以夜景树冠轮廓的
   // 小范围膨胀限制白天蒙版，只给实际绽开的花瓣预留空间。
   const neigh=new Uint8Array(w*h);
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
    let maxA=0;
    for(let dx=-12;dx<=12;dx+=3){const nx=xx+dx;if(nx>=0&&nx<w)maxA=Math.max(maxA,m[(yy*w+nx)*4]);}
    neigh[yy*w+xx]=maxA;
   }
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
    let maxA=0;
    for(let dy=-12;dy<=12;dy+=3){const ny=yy+dy;if(ny>=0&&ny<h)maxA=Math.max(maxA,neigh[ny*w+xx]);}
    const i=4*(yy*w+xx);
    m[i+1]=Math.min(m[i+1],maxA);
   }
  }
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
   const i=4*(yy*w+xx);
   if(Math.max(m[i],m[i+1])>101)ids[(yy+t)*W+l+xx]=n+1
  }
  part.pixels=m;
 }

 // 雨丝、雪花与落梅在各自的景深之间平滑过渡，贴近屋面、花枝时与它们同步。
 const grid=new Float32Array(depthCols*depthRows);
 const supports=rain?[
   [300,265,260,240,537],[748,210,96,125,336],[574,344,285,145,476],
   [1290,240,390,310,535],[922,477,94,154,616],[365,520,77,93,593]
 ]:[
   [450,233,485,280,534],[1400,235,265,210,terraceFoot],[1140,560,160,128,671],
   [240,625,154,100,705],[1430,634,155,99,707]
 ];
 for(let gy=0;gy<depthRows;gy++)for(let gx=0;gx<depthCols;gx++){
  const x=Math.min(W-1,gx*depthStep),y=Math.min(713,gy*depthStep);
  let value=Math.max(y,rain?350:374);
  for(const [cx,cy,rx,ry,foot] of supports){
   const d=Math.hypot((x-cx)/rx,(y-cy)/ry);
   const weight=1-smooth((d-.62)/.83);
   value+=(foot-value)*weight;
  }
  grid[gy*depthCols+gx]=value;
 }
 depthGrid=grid;
 for(const [n,part] of cards.entries()){
  const [l,t,r,b]=part.box,w=r-l,h=b-t,m=part.pixels;
  // RG 存日夜轮廓，BA 记录被近景遮挡时向周围借景的横纵距离。
  // 冰面、石路等在人物身后应当连续，近物移开时补出同一行的水色和纹理。
  const bed=['冰湖','水巷','雪坡','栈道','街巷','石阶','织坊'].includes(part.id);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(t+y)*W+l+x,p=4*(y*w+x);
   if(ids[k]<=n+1||!(m[p]||m[p+1]))continue;
   // 同一片台基上的接缝保留原画重叠区，避免插值透出后面的天空。
   if(part.terrace&&cards[ids[k]-1].terrace)continue;
   if(bed){
    // 菊枝后方垂下的织锦沿经向延续，花丛前移时露出下摆及台阶。
    if(part.id==='织坊'&&cards[ids[k]-1].id==='菊花'){
     let dy=1;
     while(dy<=85&&dy<y&&ids[k-W*dy]!==n+1)dy++;
     if(dy<=85&&dy<y){
      const end=dy+Math.min(24,dy);
      while(dy<end&&ids[k-W*(dy+1)]===n+1)dy++;
      m[p+3]=128-dy;continue
     }
    }
    let dx=0;
    for(let d=1;d<=64;d++){
     if(x-d>=0&&ids[k-d]===n+1){dx=-d;break}
     if(x+d<w&&ids[k+d]===n+1){dx=d;break}
    }
    if(dx){
     const step=Math.sign(dx),pad=4+Math.min(31,Math.abs(dx));
     for(let j=0;j<pad&&ids[k+dx+step]===n+1;j++)dx+=step;
     m[p+2]=128+dx;
     continue
    }
   }
   m[p]=m[p+1]=0
  }
  if(!gl){
   part.sprites=images.map((data,frame)=>{
    const tile=document.createElement('canvas');tile.width=w;tile.height=h;
    const q=tile.getContext('2d'),out=q.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(x+w*y)*4,p=((t+y+m[i+3]-128)*W+l+x+m[i+2]-128)*4;
     out.data[i]=data[p];out.data[i+1]=data[p+1];out.data[i+2]=data[p+2];out.data[i+3]=m[i+frame]
    }
    q.putImageData(out,0,0);return tile
   });
   delete part.pixels;continue
  }
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(m.buffer));
  fields.push({tex,box:part.box});delete part.pixels
 }
}

function surfaceFoot(x,y){
 const gx=clamp(x/depthStep,0,depthCols-1.001),gy=clamp(y/depthStep,0,depthRows-1.001);
 const ix=Math.floor(gx),iy=Math.floor(gy),u=gx-ix,v=gy-iy,k=ix+iy*depthCols;
 const a=depthGrid[k]*(1-u)+depthGrid[k+1]*u,b=depthGrid[k+depthCols]*(1-u)+depthGrid[k+depthCols+1]*u;
 const depth=a*(1-v)+b*v;
 // 贴着绢面和卷杆的水花、雪点沿画卷的平面转动。
 const edge=Math.min(x,W-x),anchor=smooth((y-651)/63)*smooth((edge-100)/70);
 return depth+(y-depth)*anchor;
}
