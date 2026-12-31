// 原画以 1672 × 941 为坐标。装裱、地表、近岸、角色、伞各自投影。
// 与前四卷一致，卷杆在地表以下。装裱只在换卷时取样一次，不会跟着花木摇动。
const stageScale=.953,stageDrop=22;
const stageX=x=>836+(x-836)*stageScale, stageY=y=>y+stageDrop;
const mount=layer(), parasolLayer=layer(), umbrella=parasolLayer.getContext('2d');
let terrainPath, cards;
function makeMount(){
 const g=mount.getContext('2d'),src=pics[0],inner=rain?710:713,front=rain?730:737;
 g.clearRect(0,0,W,H);
 // 锦面延伸到景物下方，转到侧面也不能露出深色裂缝。
 g.fillStyle=rain?'#0f2b30':'#241d36';
 g.fill(new Path2D('M242 408H1430L1572 731H100Z'));
 for(const flip of [false,true]){
  g.save();
  if(flip)g.setTransform(-1,0,0,1,W,0);
  const rear=rain?362:408,top=rain?200:198,end=rain?97:73;
  // 从原图取出锦杆，后端向卷心收进，前端仍和轴头相接。
  const skew=(rain?46:30)/(front-rear);
  g.transform(1,0,-skew,1,front*skew,0);
  const path=new Path2D();
  const half=rain?21:11;
  path.moveTo(top-half,rear+8);path.bezierCurveTo(top-half+2,rear-12,top+half,rear-12,top+half,rear+8);
  path.lineTo(end+(rain?24:16),front);path.lineTo(end-(rain?24:16),front);path.closePath();
  g.clip(path);
  if(flip)g.transform(-1,0,0,1,W,0);
  g.drawImage(src,0,0);g.restore();
 }
 const bottom=rain?749:765;
 g.save();g.beginPath();g.rect(rain?98:73,inner,W-2*(rain?98:73),bottom-inner);
 for(const x of [rain?98:74,rain?1573:1597]){
  g.moveTo(x+26,front);g.ellipse(x,front-2,26,30,0,0,PI*2);
  g.rect(x-21,front-24,42,21)
 }
 g.clip();g.drawImage(src,0,0);
 // 最里面的金边藏在前岸下，与水面相接。
 g.restore();
 g.drawImage(src,130,inner,W-260,2,130,inner-5,W-260,7);
}
function prepareLayers(){
 makeMount();
 // 原画中靠前的两杆不再随景物取样。岸、树根与屋角可盖过后方的轴头。
 terrainPath=new Path2D(rain?
 'M0 0H1672V351L1526 351L1511 342L1506 347L1471 349L1452 354L1446 370L1539 710H133L226 370L220 350L204 349L170 352L162 380L140 402H0Z':
 'M0 0H1672V397L1551 398L1536 391L1511 387L1481 397L1467 397L1458 413L1567 713H105L214 413L201 395L167 394L136 410H0Z');
 // 角色的落脚线取羊蹄和裙摆。近岸单独沿岸沿翻起。
 cards=rain?[
  {foot:672,box:[1170,435,1550,710],outline:'M1188 634L1203 611L1206 594L1227 577L1249 573L1266 535L1284 523L1306 514L1314 488L1338 471L1365 474L1375 451L1399 450L1411 470L1428 479L1449 469L1464 477L1465 501L1491 520L1550 710H1374L1334 689L1267 671L1274 644L1232 643Z'},
  {foot:616,box:[848,335,1010,626],outline:'M879 361L879 410L886 425L894 409L908 392L907 388L900 385L895 368L901 355L922 347L935 348L950 358L942 366L936 369L938 378L960 411L962 421L949 408L932 385L925 390L934 405L963 530L985 576L1000 596L989 612L965 620L931 620L890 618L861 611L880 523L867 523Q854 515 858 470Q860 439 870 428L869 415L874 412L874 361Z'},
  {foot:593,box:[300,427,432,605],outline:'M308 473L341 462L356 453L354 444L365 434L377 443L376 451L398 463L425 474L420 489L398 492L399 525L408 528L406 541L391 544L403 587L348 600L345 580L352 544L330 541L330 526L337 524L337 490L313 490Z'}
 ]:[
  {foot:705,box:[99,555,412,714],outline:'M98 714L141 595L188 607L210 578L241 567L270 575L310 582L354 612L365 661L402 713Z'},
  {foot:671,box:[1002,420,1278,686],outline:'M1011 545L1023 533Q1031 502 1074 509L1087 503L1101 498L1124 493L1131 478L1123 470L1122 449L1132 441L1138 430L1156 433L1168 444L1162 468L1180 461L1187 449L1200 455L1218 446L1238 443L1249 452L1268 446L1266 457L1248 463L1230 463L1215 470L1217 477L1230 485L1230 527L1189 527L1190 484L1202 476L1204 470L1164 485L1178 535L1198 545L1209 557L1208 566Q1238 586 1210 633L1210 678L1190 678L1194 647L1184 638L1166 671L1152 669L1167 637L1110 632L1102 648L1099 678L1082 678L1086 641L1080 669L1062 669L1070 634Q1030 607 1032 564L1014 561Z M1083 517L1096 511L1108 531L1098 539Z'},
  {foot:707,box:[1240,573,1572,714],outline:'M1250 712L1270 660L1292 632L1334 614L1372 617L1408 587L1464 583L1523 597L1570 712Z'}
 ];
 if(!gl)return;
 const g=layer().getContext('2d',{willReadFrequently:true});
 g.clearRect(0,0,W,H);g.fillStyle='#fff';g.fill(terrainPath);
 const cut=g.getImageData(0,0,W,H).data;
 g.clearRect(0,0,W,H);
 g.lineWidth=5;g.strokeStyle='#fff';g.lineJoin='round';
 for(const obj of cards){
  const path=new Path2D(obj.outline);
  g.fill(path,'evenodd');g.stroke(path)
 }
 const silhouettes=g.getImageData(0,0,W,H).data;
 // R 记录立片轮廓，G 记录卷面内缘。BA 存放被遮挡处的补景偏移，
 // 从相邻的非角色像素反取，不会留下双影。两端图共用一份偏移。
 const map=new Uint8Array(W*H*4);
 for(let j=0;j<map.length;j+=4){map[j]=silhouettes[j+3];map[j+1]=cut[j+3];map[j+2]=map[j+3]=128}
 for(const {box:[l,t,r,b]} of cards){
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const i=(y*W+x)*4;
   if(!map[i])continue;
   for(let d=1;d<60;d++){
    let dir=0;
    if(!map[i-d*4]&&map[i-d*4+1])dir=-1;
    else if(!map[i+d*4]&&map[i+d*4+1])dir=1;
    if(dir){map[i+2]=128+dir*(d+Math.min(5,d));break}
    if(!map[i-d*W*4]){map[i+3]=128-d-3;break}
    if(!map[i+d*W*4]&&map[i+d*W*4+1]){map[i+3]=128+d+3;break}
   }
  }
 }
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex[3]);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,map);
 upload(4,mount);
}
