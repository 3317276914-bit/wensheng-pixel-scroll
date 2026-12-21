'use strict';
// Art is drawn in local pixel coordinates. All movable parts share anchor points with the still poses.
function brush(c){return {
 p:(col,...a)=>poly(c,a,col),l:(col,w,...a)=>path(c,a,col,w),
 o:(col,x,y,w,h)=>oval(c,x,y,w,h,col),r:(col,x,y,w,h)=>rect(c,x,y,w,h,col)
}}
function euphrates(seed,flip=false){
 key=seed;
 const c=sheet(284,256),{p,l,o,r}=brush(c);
 if(flip){c.translate(284,0);c.scale(-1,1)}
 const bark=['#62415b','#814858','#a85848','#c67444','#eea052','#ffd47d'];
 function limb(pts,w,tip=1){
 for(let j=2;j<pts.length;j+=2){
 let a=pts[j-2],b=pts[j-1],x=pts[j],y=pts[j+1],dx=x-a,dy=y-b,len=Math.hypot(dx,dy);
 let start=w+(tip-w)*(j-2)/(pts.length-2),end=w+(tip-w)*j/(pts.length-2);
 for(let s=0;s<=len+.1;s+=.68){
 let f=s/len,rad=start*(1-f)+end*f,px=a+dx*f,py=b+dy*f;
 for(let u=-rad;u<rad;u+=.68){
 const k=(u/rad)*(-dy/len>.25?1:dx/len>0?-1:1);
 let light=k*1.56+.38*sin(u*1.9+s*.07)+.24*sin(u*.84+s*.12)+R(-.23,.23);
 dot(c,px-dy/len*u,py+dx/len*u,bark[clamp(floor(2.27+light+(k>.78?.96:0)),0,5)])}}
 if(j+2<pts.length) o(bark[1],x,y,max(.5,end*.72),max(.5,end*.65))
 }}
 const foliage=[
 ['#a24c36','#b85a2e','#d47123','#ec9221','#ffb825','#ffd547','#fff699'],
 ['#bc5724','#de7023','#ee9418','#ffb315','#ffce20','#ffe04b','#fff5a0'],
 ['#925044','#a44f34','#c05e2f','#d97a22','#f59815','#ffc535','#ffde6a']];
 function leaves(x,y,sz,set){
 const colors=foliage[set];
 for(let i=0;i<19;i++){
 let dx=gaussian()*.79,dy=gaussian()*.5,xx=x+dx*sz,yy=y+dy*sz,rad=sz*R(.16,.45);
 let shade=clamp(round(1.2-dy*2+dx*.78+R(-1,1)),0,4);
 for(let h=0;h<rad*2;h++)r(colors[shade],xx+gaussian()*rad*.63,yy+gaussian()*rad*.55,I(2,5),I(1,4));
 for(let q=0;q<rad*2.7;q++){
 let fx=xx+gaussian()*rad,fy=yy+gaussian()*rad*.72,turn=rand()<.5?1:-1;
 let k=clamp(round(shade+1.6+(yy-fy)*.32+R(-1.6,1.6)),0,6);
 r(colors[k],fx,fy,I(1,3),2);if(rand()<.7)r(colors[min(6,k+1)],fx+turn,fy-1,2,1);
 if(k<4&&rand()<.32)r(colors[k],fx,fy+2,1,I(2,5))
 }
 }
 }
 const clusters=[[42,111,17],[57,83,20],[91,80,18],[116,60,15],[142,37,22],[175,35,20],[201,49,15],[144,87,13],[174,80,13],[207,89,20],[235,83,17],[247,107,12],[197,127,16],[225,135,15],[74,140,13],[36,149,10],[120,107,11],[83,47,11]];
 const drift=seed%2;
 for(let j=0;j<clusters.length;j++){
 let a=clusters[j];a[0]+=I(-9,7);a[1]+=I(-8,8)+(drift?5:0);a[2]*=R(.8,1.1);
 leaves(a[0]-4,a[1]+10,a[2],2)}
 for(let [arr,w,e] of [
 [[112,245,123,220,113,197,119,183,137,165,142,148,133,123,142,88,137,68,154,43],16,3],
 [[121,221,105,192,97,161,75,130,75,111,56,89],9,2],
 [[118,202,141,189,148,165,178,144,203,145,222,132],7,1.7],
 [[138,162,155,131,183,117,192,103,221,96,232,78],8,2],
 [[135,126,113,102,111,76,96,62,84,44],6,1],
 [[96,164,71,154,50,160,31,148],4,1],
 [[152,141,147,106,165,91,184,86],4,1],
 [[73,128,43,122,31,102],3,1],
 [[133,121,148,97,160,73,153,58,178,37],4,2],
 [[177,145,201,127,209,104],3,1],
 [[142,157,165,167,187,158,194,161],3,.6],
 [[111,179,104,137,91,119,91,99],4,.8],
 [[117,214,144,202,155,205],4,1],
 [[117,236,137,244,171,249],8,1],
 [[113,237,101,249,71,251],9,1],
 [[121,240,111,250,99,253],6,1]])limb(arr,w,e);
 for(let i=0;i<9;i++){
 let x=I(-12,11);l(pick(bark.slice(1,5)),1,112+x,245,123+x*.89,222,114+x*.8,199,120+x*.78,184,137+x*.57,165)}
 l('#f5b158',2,122,246,135,221,124,198,137,180,149,169);
 o('#773f52',115,210,4,9);o('#c37c48',116,210,2,6);o('#844751',115,210,1,4);
 const starts=[[59,122],[76,112],[111,99],[116,93],[138,76],[151,63],[157,70],[136,108],[146,110],[179,122],[214,99],[213,99],[177,146],[198,144],[71,154],[52,160],[130,127],[110,92]];
 for(let i=0;i<clusters.length;i++){
 let [x,y,s]=clusters[i],[ax,ay]=starts[i];
 limb([ax,ay,x+I(-12,11),y+16,x,y],2.5,.7);
 for(let j=0;j<9;j++){
 let end=x+gaussian()*s*1.2,f=y+I(-15,6);
 l(pick(bark.slice(0,3)),1,x,y+12,end,y+3,end+I(-9,9),f);
 if(rand()<.27)l(bark[1],1,end,y+3,end+I(-9,9),y-6,end+I(-9,9),f-5)}
 leaves(x+3,y-3,s*.88,i%3===1?1:0);
 for(let j=0;j<4;j++)leaves(x+I(-s,s),y+I(-s*.65,5),I(4,8),pick([0,1,1]));
 for(let j=0;j<60;j++)r(pick(foliage[1]),x+gaussian()*s*1.45,y+gaussian()*s,2,1)
 }
 return c
}
function bluff(w,h,seed){
 key=seed;const c=sheet(w,h),{p,l,r}=brush(c);
 for(let i=0;i<w/9;i++){
 const x=I(4,w-6),y=h-I(0,3),s=R(2,h*.76),a=x-s,b=x+s,y0=y-s*.83;
 p('#53314c',a,y,a+2,y0,x+1,y-s,b-1,y0,b,y-1,x,y);
 p('#72374b',a,y,a+2,y0,x,y-s,x+1,y-2);
 p('#b35a41',a+1,y0+1,x,y-s,b,y0,x+2,y0+3);
 l('#e58846',1,a+2,y0,x,y-s,b,y0)}
 return c
}
function tussock(seed,w,h,cool=false){
 key=seed;let c=sheet(w,h);
 let colors=cool?['#463655','#55415a','#735262','#ad6945','#e89249']:['#512d4c','#70344a','#96493f','#cd6738','#ffb449'];
 for(let j=0;j<5;j++){
 let x=I(3,w-4),y=h-1,s=R(3,h*.86);
 for(let i=0;i<s;i++){
 let dx=I(-s,s),v=I(1,s),a=I(0,2);
 path(c,[x+dx*.25,y,x+dx*.5,y-v*.6,x+dx,y-v],colors[a]);
 rect(c,x+dx,y-v,1,I(1,3),colors[a+2])}}
 return c
}
function brazier(){
 let c=sheet(32,27),{p,r,l}=brush(c);
 r('#856176',8,23,17,3);
 for(let x of [9,20])l('#79465a',3,x,23,29-x,8);
 p('#784953',2,5,30,5,23,14,9,14);r('#e49b4c',1,5,30,2);r('#b66c4c',6,8,20,2);
 for(let x of [8,14,21])r('#ffb958',x,7,2,5);
 return c
}
function pennant(j){
 let c=sheet(47,47),{p,l,r}=brush(c);
 r('#82505c',39,3,2,44);r('#f1af61',40,3,1,44);diamond(c,40,3,3,'#ffce77');
 p('#b13745',39,6,25,8,10,5+j,1,6+j,12,12+j,7,18+j,27,20,39,17);
 p('#e75536',39,6,25,8,12,5+j,22,13,32,12,39,10);
 l('#ffb54b',1,39,17,26,19,10,16+j);
 diamond(c,28,13,3,'#ffd26a');return c
}

// Two small back-facing silhouettes, authored at their exact display size.
function pilgrim(k){
 const c=sheet(43,50),{p,l,o,r}=brush(c);
 const hair='#393052',edge='#553654',gold='#ffbd62',red='#c54a33',indigo='#34446a',blue='#52617a',teal='#49828d';
 // boots, robe, broad sleeves and trailing hem
 r(edge,17,41,4,7);r('#8e5d5d',18,45,3,2);r(edge,24,42,3,7);
 p(indigo,16,12,22,10,27,12,30,16,33,29,29,32,28,28,29,37,31,43,21,46,10,43,14,36,15,30,10,31,12,20);
 p(blue,18,14,25,14,26,26,25,35,28,42,22,44,20,29);
 p('#4d7686',27,13,30,18,32,28,29,30,26,22);
 p('#2e395d',17,24,20,29,18,43,10,43,3+k,39,11,36);
 p(teal,16,27,13,38,6+k,41,12,41);
 l('#987071',1,13,42,21,44,29,42);l('#e39151',1,26,13,30,17,32,27);l('#e29055',1,27,32,30,42);
 // topknot and collar, single small warm cheek
 o(hair,22,7,4,5);o(hair,22,2,2,2);r(red,20,3,5,1);r(gold,23,3,2,1);r('#e69561',26,7,1,3);r('#875465',19,8,1,2);l('#efa767',1,22,1,24,2,24,4,26,6);
 l('#b39176',1,18,11,22,13,26,11);l('#d76236',2,17,12,22,14,27,12);
 p('#a63640',19,13,13,17+k,6,16+k,2,19+k,7,18+k,14,19+k,20,15);
 l('#f1783c',1,7,16+k,13,17+k,18,14);
 r('#813850',15,25,13,2);r('#d48342',23,25,4,1);
 // cloth pack and leather strap
 l('#d59156',1,26,14,16,24);
 p('#693e4a',12,23,18,21,21,24,20,30,13,31,10,29);
 p('#b66e3d',13,23,17,22,19,24,18,29,12,29);
 l('#f4a551',1,13,24,16,25,19,24);
 // small traveling lantern
 r('#df8b55',30,29,2,2);l(edge,1,29,34,31,30,33,34);
 r('#853c39',28,33,7,7);r('#ff9630',29,34,5,5);r('#ffdf72',30,34,3,5);r('#fff2a8',31,35,1,3);
 r('#a55838',30,40,3,1);return c
}
function packHorse(frame,sway){
 const c=sheet(51,56),{p,l,o,r}=brush(c);
 const d='#432f4c',s='#60384c',m='#874a43',warm='#bf7046',rim='#ffbe67',mane='#382d48',copper='#de8753';
 // Lower legs seen in the gap between the hocks. One forefoot is lifted.
 c.save();c.translate(0,4);
 l('#733d48',3,22,27,22,35,21,38,22,42);
 r('#cc8064',21,40,2,3);r(d,20,43,4,2);
 l('#5d384b',2,28,28,25,37,25,41,26,44);r('#ad6660',25,41,2,3);r(d,24,44,4,2);
 c.restore();
 // Neck turning towards the traveler, ears and muzzle
 const n=frame;
 c.save();c.translate(-1-round(n*.4),n);
 p(s,10,25,12,15,7,18,3,15,7,8,7,2,11,6,15,5,18,0,18,7,21,9,25,17,28,26);
 p(m,4,15,9,7,10,6,15,6,15,10,10,13,9,17,7,18);
 p(warm,11,10,14,6,18,9,20,16,16,22,12,18,13,13);
 l(rim,1,7,2,10,6,15,5,18,1);l('#ffab59',1,18,1,18,7,22,9);l('#ffcd78',1,9,6,4,14);
 r(d,4,14,5,4);r('#ef995f',5,15,1,1);r(mane,9,9,2,2);r('#ffcc88',9,9,1,1);
 p(mane,15,5,21,7,19,8,25,10,22,11,27,15,23,14,26,19,20,18,17,12,14,9);
 l('#ed9959',1,16,5,20,7,20,8,24,10);l('#ac6149',1,17,7,20,12,22,16);
 l('#a54439',1,5,12,10,14,15,7);r('#ffbe56',10,12,1,1);
 c.restore();c.translate(0,4);
 // hind legs and rounded croup
 p(d,14,25,21,27,19,34,16,40,15,46,17,49,11,49,13,39,13,36,12,32);
 p(m,14,27,19,30,14,41,13,37);
 l('#d39a76',1,14,41,13,46);
 p(d,25,28,35,24,36,33,33,40,34,48,31,50,29,48,30,38,26,34);
 p(m,30,31,35,29,32,41,31,47,30,46,30,38);
 r('#bb8a7c',31,43,2,4);r(mane,29,48,5,2);
 o(s,24,25,12,11);o(m,24,23,11,8);o(s,23,26,10,6);
 p('#884649',15,23,25,19,30,21,24,29,21,33,17,30);
 l(copper,1,14,25,18,21,25,20,32,22,35,25);l('#ffbf69',1,32,21,35,23,36,28);
 // crossing straps, rolled bedding and panniers
 p('#763c49',9,14,20,13,34,15,39,25,32,28,28,21,14,22,10,26);
 r('#943f40',10,15,24,6);r('#eea54c',11,19,22,1);
 r('#955a3d',12,12,20,6);r('#d08646',12,12,20,3);r('#fac575',13,12,18,1);
 o('#95513f',32,15,3,3);o('#e7a04d',32,15,2,2);r('#914935',31,14,2,2);
 for(let x of [16,27]){r('#633247',x,12,2,7);r('#d79553',x,16,2,1)}
 l('#6a3f47',1,10,21,15,23,23,22,30,23,32,22);
 for(let x of [14,21,28])diamond(c,x,20,1,'#ffd375');
 p('#794348',33,16,38,18,41,25,39,28,34,28,31,20);
 l(copper,1,33,16,38,18,40,23);l('#eca35c',1,36,17,39,20,41,24);r('#b77849',34,19,4,5);r('#f1aa50',34,20,4,1);
 // tail curves out from the rump
 p(mane,24,23,28,24,30,29,32,35,39+sway,40,45+sway,40,40+sway,43,33,41,36,44,29,40,26,33);
 l('#7f4852',1,26,26,30,37,36+sway,41,42+sway,42);l('#d57549',1,28,25,32,34,37+sway,38,43+sway,39);
 return c
}
function watch(){
 let c=sheet(71,80),{p,l,r}=brush(c);key=583;
 // Carefully drawn front and sun-facing side of the earthen tower.
 p('#68415b',4,76,12,12,46,7,59,12,68,76);
 p('#ad5a46',5,75,13,14,46,9,50,74);
 for(let y=17;y<75;y+=3){
 let a=round(13-(y-14)*.13),b=46+round(y*.06);
 r('#824355',a,y,b-a,1);
 for(let j=0;j<7;j++)r(pick(['#9e5047','#c56a43','#ca7648','#d18a52']),I(a,b-5),y+1,I(2,5),1);
 r('#85506a',b+1,y,I(7,12),1)}
 p('#7f4650',3,77,4,69,26,67,41,64,48,58,51,76);l('#f68e4d',2,4,74,12,13,45,9);
 for(let x of [19,36,52]){r('#4a3953',x,26,4,9);r('#ef9952',x-1,35,6,1)}
 r('#57364c',22,57,11,19);r('#e78b48',26,63,2,12);r('#7f4048',20,55,15,3);
 p('#754055',8,10,45,6,62,10,62,15,46,13,9,18);
 for(let x of [9,19,29,39,51]){let y=round(5-x*.09);r('#a75341',x,y,7,10);r('#ffaf54',x,y,7,2)}
 l('#ffaf56',2,7,11,45,7,62,10);l('#d58354',1,9,16,45,12,62,15);
 return c
}
