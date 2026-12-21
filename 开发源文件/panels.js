'use strict';
// Flat cut-paper scenery. All painted heights below are image rows, never surface coordinates.
const smooth=u=>clamp(u)**2*(3-2*clamp(u));
const card=()=>sheet(960,540);
function paste(c,src,x,y,w,h){c.drawImage(src.canvas,round(x-w/2),round(y-h),round(w),round(h))}
function palette(c,colors,opacity){
 c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=opacity;rect(c,0,0,c.canvas.width,c.canvas.height,ramp(c,0,c.canvas.height,colors));c.restore();return c
}
function autumn(seed,flip){
 let a=euphrates(seed,flip);
 let im=a.getImageData(0,0,284,256),p=im.data;
 for(let j=0;j<p.length;j+=4){
 let u=(j/4)%284, y=floor(j/1136),x=flip?284-u:u;
 let k=clamp((p[j+1]-53)/220+.14*sin(y*.128+x*.05)+.74*(x/284-.62));
 p[j]=min(255,p[j]*(.78+.32*k));p[j+1]=p[j+1]*(.59+.37*k);p[j+2]=p[j+2]*.72+19;
 }
 a.putImageData(im,0,0);return a
}
const oldTree=autumn(164,false),sister=autumn(249,true),grove=palette(autumn(704,true),['#a56874','#4f395d'],.38);
function range(n){
 const lines=[
 [152,267,202,221,238,193,268,177,295,194,342,155,354,141,371,158,381,153,408,179,426,171,453,195,470,184,496,195,521,172,537,178,563,150,585,136,599,117,619,140,628,135,654,169,667,176,691,156,722,194,739,191,761,222,809,267],
 [150,268,201,219,247,212,283,178,317,200,338,186,374,206,390,192,411,202,446,219,464,224,491,213,507,190,526,196,551,172,579,194,591,178,620,185,646,166,674,185,705,204,734,202,773,231,813,269],
 [140,274,225,229,262,220,298,198,312,206,338,202,365,220,399,216,426,232,459,249,492,235,534,219,556,224,573,210,601,217,626,209,665,219,700,200,756,233,827,275],
 [129,278,207,240,250,243,271,238,318,226,338,231,370,231,405,241,431,255,491,265,520,256,554,247,589,234,609,236,628,229,690,239,729,229,810,263,838,280]];
 const cols=[
 ['#696084','#84708b','#a67183','#d78377','#ffb783','#ffdb9e'],
 ['#514d77','#665579','#87617d','#aa6674','#e3826b','#ffae7e'],
 ['#47416b','#50456e','#664867','#85526f','#af6267','#e59171'],
 ['#342f55','#403659','#504061','#61405c','#8e4f63','#bd7360']
 ][n];
 let cc=card(),a=lines[n];key=90+n;
 for(let x=a[0];x<a.at(-2);x++){
 let wiggle=3.1*sin(x*.132+n)+1.4*sin(x*.38)+.7*sin(x*.56)+R(-1.55,1.55);
 let y=round(curve(a,x)+wiggle*(1-.15*n));
 if(n>1)y-=I(0,3);
 const side=x<475?-1:1;
 for(let j=0;j<282-y;j++){
 let u=x+side*(j*.52+1.25*sin(j*.18)+sin(j*.46)+.4*sin(x*.7));
 const slope=side*(curve(a,u-7)-curve(a,u+7))/14;
 const groove=sin(u*.15+n)*.34+sin(u*.52)*.2+sin(u*1.1)*.16+R(-.12,.12);
 let light=slope+groove+.13*sin(x*.22);
 let v=light<-.58?0:light<.14?1:light<.77?2:3;
 if(n<2){
 let ice=(174-curve(a,x)+n*14)*.66+sin(u*.3)*3+groove*10+light*9;
 if(j<ice)v=light>.88?5:light>.12?4:light>-.33?2:1;
 if(j===0&&light>-.24)v=5;
 if(n===1&&j>9&&v>2)v--
 }else if(j>6)v=clamp(v-1,0,3);
 dot(cc,x,y+j,cols[v])
 }
 }
 cc.globalCompositeOperation='source-atop';
 const tint=['#ffa677','#e98b75','#d37574','#a66370'][n];
 rect(cc,0,0,960,290,ramp(cc,165+25*n,95-14*n,[tint+'00',tint+'3e',tint+'b0',tint+'da']));
 for(let j=0;j<85;j++)rect(cc,R(188,753),R(214+n*11,271),I(9,93),I(1,2),'#ffc38a12');
 cc.globalCompositeOperation='source-over';return cc
}
function farBank(){
 key=317;let c=card();
 for(let x=156;x<803;x++){
 let u=abs(x-487)/360,y=round(274-25*u**1.08-5*sin(.041*x)-sin(x*.1)*1.6+R(-1,1));
 rect(c,x,y,1,292-y,ramp(c,248,41,['#4c3c62','#6e465b','#ac6060']));
 if(rand()<.74)rect(c,x,y-I(1,4),1,5,'#4e405e');
 if(rand()<.45)rect(c,x,y+I(4,18),I(3,11),1,'#ce775450')
 }
 for(let j=0;j<96;j++){
 let x=R(160,789),y=276+sin(x*.05)*3-abs(466-x)*.025;
 rect(c,x,y,I(2,13),1,pick(['#81536b','#ef9265','#ffc06d','#4c4467']))}
 for(let i=0;i<46;i++){
 let x=I(207,750),y=280-abs(x-480)*.067+I(-3,3),h=R(5,16);if(abs(x-480)>51)paste(c,grove,x,y,h,h)
 }
 paste(c,watch(),398,275,15,18);
 glow(c,480,274,128,24,'#ffb46855');
 rect(c,122,286,724,4,'#654768');rect(c,122,289,724,1,'#e59373');
 for(let i=0;i<180;i++)rect(c,R(167,771),I(279,289),I(2,12),1,pick(['#95535d','#efa167','#694260','#ffcd76']));
 return c
}
// Long lake with stepped bands of reflected ridges, broken into short horizontal strokes.
function lakeArt(ridges){
 let c=card();key=437;
 rect(c,0,286,960,135,ramp(c,285,114,['#ee9971','#cc7767','#865b78','#43517a','#244669','#263959']));
 for(let j=0;j<103;j++){
 let a=round(sin(j*.87)*4+R(-5,6));c.globalAlpha=.34*(1-j/105);
 for(let m of ridges)c.drawImage(m.canvas,0,round(279-j*1.4),960,1,a,287+j,960,1)}
 c.globalAlpha=1;
 glow(c,474,302,99,70,'#ffab5388');
 for(let j=0;j<2050;j++){
 const x=I(125,834),y=I(287,411);rect(c,x,y,I(1,14),1,pick(['#ffc9983c','#45658f4f','#492d5c52','#7297bc32','#ec95852c']))}
 for(let i=0;i<195;i++){let y=R(289,363);rect(c,470+gaussian()*(12+(y-289)*.65),y,I(1,11),1,pick(['#ffec9761','#ffad7579','#ffe38b8e']))}
 return c
}
function slope(c,outline,bottom,sun,earth,shade,seed){
 key=seed;const x0=outline[0],x1=outline.at(-2);
 const top=x=>curve(outline,x)+1.7*sin(x*.094+seed)+.81*sin(x*.27);
 for(let x=x1-1;x>=x0;x--){
 let a=round(top(x)+R(-1,1)),b=round(curve(bottom,x));
 if(a>=b)continue;
 let y=round(a+(b-a)*(.19+.08*sin(x*.05))+.8*sin(.32*x));
 rect(c,x,a,1,b-a,shade);
 rect(c,x,a,1,min(y,b)-a,earth);rect(c,x,a,1,1,sun);
 for(let j=a;j<b;j++){
 const q=(j-a)/(b-a),u=x+j*.55;
 const m=sin(u*.091)*.16+sin(u*.23)*.12+sin(u*.048)*.21+sin(j*.45+u*.08)*.13+R(-.115,.115);
 if(q<.35+m) dot(c,x,j,earth);else if(m>.04)dot(c,x,j,earth+'66');
 const grains=sin(x*.054+j*.29)+.58*sin(.63*j-x*.074)+.4*sin(.35*x+j*.39)+R(-.47,.47);
 if(grains>.8)dot(c,x,j,sun+'55');
 if(grains<-.51)dot(c,x,j,shade+'77');
 if(q<.11&&m>.02)dot(c,x,j,sun+'8c');
 if(rand()<.038)rect(c,x,j,I(2,6),1,pick([shade+'70',sun+'68']));
 if(rand()<.035)dot(c,x,j,sun+'58')
 }
 if(b<405){rect(c,x,b-2,1,3,'#473654');if(rand()<.72)rect(c,x,b,1,1,sun)}
 if(x%3===0)rect(c,x,a+I(0,4),I(2,6),1,pick([earth,sun+'90',shade+'65']))
 }
}
function bankPlate(){
 const c=card();
 slope(c,[90,287,194,258,236,249,273,244,311,261,348,270,379,286,400,297],[90,329,275,311,334,301,400,296],'#d18259','#814451','#4e354f',721);
 slope(c,[544,297,586,281,616,271,654,252,680,249,715,242,755,245,833,286],[544,298,600,300,678,316,834,348],'#efa457','#935047','#56334d',437);
 for(let [x,y,h] of [[233,272,34],[288,268,43],[312,280,29],[361,287,17],[332,277,22],[642,274,19],[612,282,19],[739,262,37],[754,268,51],[780,259,24]])paste(c,grove,x,y,h,h);
 for(let i=0;i<190;i++){
 let x=pick([R(203,357),R(635,776)]),y=R(281,304);
 rect(c,x,y,I(2,10),1,pick(['#d47747','#5b3447','#e19551','#824044']))}
 poly(c,[625,270,633,259,643,257,664,256,687,250,714,251,718,262,660,263,655,270],'#66394c');
 path(c,[627,266,635,260,656,258,659,259,668,252,700,252],'#e99657');
 for(let i=0;i<40;i++)rect(c,R(637,706),I(259,264),I(1,5),1,pick(['#c96344','#814554','#c1754d']));
 oval(c,694,252,29,3,'#65354a');oval(c,648,260,12,2,'#533247');
 paste(c,watch(),698,253,53,62);paste(c,brazier(),646,260,19,16);
 for(let j=0;j<3;j++){rect(c,686-j,251+j*2,10+j*2,2,'#69384e');rect(c,686-j,251+j*2,10+j*2,1,'#b67351')}
 return c
}
function shorePlate(){
 let c=card();
 slope(c,[75,278,184,259,237,266,271,279,295,287,321,295,382,306,417,312],[75,392,282,349,348,328,390,319,417,312],'#d58254','#8f4d4a','#533655',62);
 slope(c,[608,324,645,303,701,278,755,272,831,297],[608,324,664,337,728,358,831,369],'#dd8857','#824550','#493354',134);
 for(let [x,y,h] of [[788,323,66],[731,305,45],[699,307,33],[675,308,25],[636,321,13],[380,312,12],[348,309,24],[259,298,48]])paste(c,grove,x,y,h,h);

 
 for(let i=0;i<155;i++){let x=R(321,415),y=330-(x-320)*.17;rect(c,x,y+R(0,5),I(2,9),1,pick(['#f5a76755','#5e3e6266']))}
 for(let [x,y,w] of [[550,305,58],[418,335,24],[606,340,29],[541,357,37]]){oval(c,x,y,w/2,2,'#68465e');rect(c,x-w*.34,y-2,w*.58,1,'#e48e51');rect(c,x-w*.38,y+3,w*.76,1,'#f9a45699')}
 return c
}
// A single, continuous meandering trail under the feet of both silhouettes.
function trail(){
 const c=card();key=781;
 const pts=[282,297,287,328,290,338,293,338,296,331,300,299,303,293,306,296,310,315,314,317,317,309,321,283,326,258,330,251,334,253,339,271,345,308,350,330,354,335,359,331,368,317,379,282,385,276,389,277,394,285,401,319,410,365,424,403];
 for(let y=282;y<=424;y++){
 const q=(y-282)/142, x=curve(pts,y),w=1.2+37*q**2.06+abs(curve(pts,y+1)-x)*.59;
 c.globalAlpha=.82*smooth(.1+q*4.4);
 let u=x-w+R(-2,2),v=x+w+R(-2,2);
 rect(c,u-2,y,v-u+5,1,'#af5e447e');rect(c,u,y,v-u,1,'#bb6847');
 rect(c,u+w*.23,y,w*1.48,1,'#df8d50');
 for(let j=0;j<2+w/3;j++)rect(c,x+R(-w,w),y,R(1,w*.4+1),1,pick(['#ffca6cc2','#e6894b','#a2554ba5','#efa35f','#ffd484a3']));
 if(rand()<.66)rect(c,R(u-6,u+1),y,I(1,5),1,'#ffad61b4');
 if(rand()<.6)rect(c,R(v-3,v+5),y,I(1,7),1,'#e38e54b4')
 }
 c.globalAlpha=1;return c
}
function closeBank(){
 let c=card();
 slope(c,[45,333,125,302,178,308,224,315,277,329,308,332,353,349,386,356,428,372,456,383],[45,426,292,424,335,400,389,390,456,384],'#e4924e','#914849','#513652',812);
 slope(c,[560,389,615,366,674,344,688,331,749,323,794,301,899,324],[560,389,637,391,709,412,897,420],'#e7924d','#84464c','#503554',290);

 for(let [x,y,w,h] of [[718,354,92,91],[758,365,82,75],[683,359,46,52]])paste(c,sister,x,y,w,h);
 for(let [x,y,w] of [[181,362,55],[241,363,52],[376,371,34],[392,381,48],[634,378,63],[723,381,73],[758,362,55]]){
 paste(c,bluff(w,16,x),x,y,w,16);paste(c,tussock(x,w,15),x+4,y,w,15)}
 return c
}
function frontBank(){
 let c=card();
 slope(c,[36,343,127,357,158,366,206,373,257,384,323,390,378,399,450,403,508,400,558,395,612,380,665,373,721,368,790,359,859,361,931,350],[36,426,931,426],'#c06c47','#743d48','#393053',819);
 
 for(let [x,y,w,h] of [[127,397,90,26],[190,396,53,19],[236,403,52,19],[395,413,57,14],[555,411,55,16],[602,403,67,25],[692,399,89,23],[766,395,89,33],[808,398,61,28]]){
 paste(c,bluff(w,h,x),x,y,w,h);
 for(let a=0;a<3;a++)paste(c,tussock(x+a,w/2,h*.83,a===0),x+w*(a-1)*.26,y+2,w/2,h*.83)
 }
 return c
}
