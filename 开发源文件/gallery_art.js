'use strict';

// Original miniature woven panels. These are chapter illustrations, not
// reproductions of the remaining museum objects. Shared by the cases & index.
function weavePanels() {
  const panels = new Map();
  // Read the supplied brocades at the exhibit's scale once, after decoding.
  const photo=new Image();
  photo.src='data:image/png;base64,'+BROCADE_PNG_B64;
  photo.onload=()=>{panels.delete(1);silk.ready?.()};
  const luohuaPhoto=new Image();
  if(typeof LUOHUA_PHOTO==='string'){
    luohuaPhoto.src=LUOHUA_PHOTO;
    luohuaPhoto.onload=()=>{panels.delete(3);silk.ready?.()};
  }
  const lanternPhoto=new Image();
  if(typeof LANTERN_PHOTO==='string'){
    lanternPhoto.src=LANTERN_PHOTO;
    lanternPhoto.onload=()=>{panels.delete(4);silk.ready?.()};
  }
  const snowPhoto=new Image();
  if(typeof SNOW_PHOTO==='string'){
    snowPhoto.src=SNOW_PHOTO;
    snowPhoto.onload=()=>{panels.delete(5);silk.ready?.()};
  }
  const rainPhoto=new Image();
  if(typeof RAIN_PHOTO==='string'){
    rainPhoto.src=RAIN_PHOTO;
    rainPhoto.onload=()=>{panels.delete(6);silk.ready?.()};
  }
  const cream='#fff0bd', gold='#efb958', red='#c4422f', ink='#273045', jade='#24746d';
  const sides=[-1,1];
  function flower(g,x,y,c,r=2) {
    for(let i=0;i<5;i++) oval(g,x+sin(i*tau/5)*r,y+cos(i*tau/5)*r,r*.73,r*.72,c);
    dot(g,x,y,cream);
  }
  function silk(id) {
    if(panels.has(id)) return panels.get(id);
    const w=id===1?86:53,h=id===1?56:35;
    const g=sheet(w,h), rng=createRng(779+id);
    const grounds=[null,null,'#c07932','#23747a','#90242d','#294678','#275274'];
    if(id!==1)rect(g,0,0,53,35,grounds[id]);
    if(id===1){
      rect(g,0,0,w,h,'#1e3471');
      if(photo.naturalWidth){
        g.imageSmoothingEnabled=true;
        g.imageSmoothingQuality='high';
        g.drawImage(photo,0,0,w,h);
        const im=g.getImageData(0,0,w,h),d=im.data;
        for(let i=0;i<d.length;i+=4){
          if(d[i+2]>d[i]*.95){
            d[i]=.55*d[i];d[i+1]=d[i+1]*.83+8;d[i+2]=d[i+2]*1.12+16;
          }else{
            d[i]=1.41*d[i]-5;d[i+1]=1.46*d[i+1]-8;d[i+2]=1.12*d[i+2]+2;
          }
        }
        g.putImageData(im,0,0);
      }
    } else if(id===2) {
      // Two inward-facing birds and a flowering tree in a pearl roundel.
      oval(g,26,17,22,16,'#882932');
      oval(g,26,17,19,14,'#efa744');
      for(let i=0;i<32;i++) dot(g,26+cos(i*tau/32)*21,17+sin(i*tau/32)*15,cream);
      rect(g,25,9,3,18,'#7a3623');
      for(const s of sides) {
        const x=26+s*10;
        path(g,[26,16,26+s*4,12,26+s*4,10],jade,1);
        oval(g,26+s*5,10,2,1,jade);
        flower(g,26+s*5,8,red,1);
        path(g,[x+3*s,19,x+6*s,23,x+6*s,24,x-1*s,22],ink,1);
        path(g,[x,20,x,24,x-3*s,24],red);
        oval(g,x,19,5,3,cream);
        oval(g,x+2*s,18,3,2,jade);
        oval(g,x-3*s,15,2,3,cream);
        dot(g,x-3*s,14,ink);dot(g,x-5*s,15,red);
        path(g,[26,28,26+s*8,26,26+s*12,27],jade);
      }
      flower(g,26,8,red,2);
    } else if(id>=3&&id<=6&&({3:luohuaPhoto,4:lanternPhoto,5:snowPhoto,6:rainPhoto})[id].naturalWidth) {
      const img=({3:luohuaPhoto,4:lanternPhoto,5:snowPhoto,6:rainPhoto})[id];
      rect(g,0,0,w,h,({3:'#582129',4:'#3a2346',5:'#1c1512',6:'#10202b'})[id]);
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      const ww=h*img.naturalWidth/img.naturalHeight;
      g.drawImage(img,(w-ww)/2,0,ww,h);
    } else if(id===3) {
      rect(g,0,0,w,h,'#582129');
    } else if(id===4) {
      for(let x=0;x<53;x+=6) for(let y=0;y<35;y+=6) diamond(g,x,y,2,'#aa352b');
      for(const [x,y,r] of [[9,12,5],[44,12,5],[26,17,9]]) {
        rect(g,x,0,1,35,gold);
        oval(g,x,y,r,r,'#6c1920');
        oval(g,x,y,r-1,r-1,gold);
        oval(g,x,y,r*.52,r-1,red);
        diamond(g,x,y,r*.4,cream);
        for(const s of sides) rect(g,x-r*.52,y+s*r,r+1,2,gold);
        diamond(g,x,y+r+4,2,gold);
      }
    } else if(id===5) {
      for(let i=0;i<50;i++) dot(g,rng.I(0,52),rng.I(1,34),'#bad3e3');
      path(g,[0,21,13,14,17,8,29,9,36,4,43,4],gold,2);
      path(g,[8,16,8,10,3,6],cream);
      path(g,[50,10,42,13,37,18,29,16],cream);
      for(const [x,y] of [[5,7],[11,14],[18,8],[26,9],[37,5],[43,13],[32,17]]) flower(g,x,y,'#f34d51',2);
      for(let x=0;x<53;x++) rect(g,x,round(29+sin(x*.17)*2),1,7,'#88a6c6');
      oval(g,25,24,7,4,cream);oval(g,32,21,3,3,cream);
      oval(g,30,20,2,2,'#cb924a');dot(g,33,21,ink);
      for(const x of [20,24,27,30]) rect(g,x,26,1,4,cream);
    } else {
      rect(g,0,0,53,35,ramp(g,0,35,['#183655','#59829a','#28364d']));
      for(let x=1;x<53;x+=3) {
        const y=rng.I(0,15);
        rect(g,x,y,1,rng.I(7,25),'#aee0d4');dot(g,x,y+4,cream);
      }
      path(g,[0,17,10,19,20,17,26,11,32,17,42,19,52,17],ink,3);
      path(g,[0,15,10,17,20,15,26,10,32,15,42,17,52,15],'#80c9c1');
      rect(g,11,20,31,2,ink);
      for(const x of [13,39]) rect(g,x,22,2,13,red);
      for(const x of [18,34]) {rect(g,x,22,1,10,gold);oval(g,x,26,2,3,gold);dot(g,x,25,cream);}
      for(let i=0;i<7;i++) rect(g,rng.I(0,43),rng.I(31,34),rng.I(5,11),1,'#b1ced2');
    }
    for(let x=0;x<w;x+=2) rect(g,x,0,1,h,'#230f2a20');
    for(let y=1;y<h;y+=2) rect(g,0,y,w,1,'#571f1612');
    panels.set(id,{w,h,url:g.canvas.toDataURL(),data:g.getImageData(0,0,w,h).data});
    return panels.get(id);
  }
  return silk;
}

// The field around the floodlit pavilion echoes the sky over the river.
function paintGallerySky(canvas,mood) {
  const box=canvas.getBoundingClientRect(), w=canvas.width=660;
  const h=canvas.height=clamp(round(box.height*w/max(1,box.width)),260,1600);
  const c=canvas.getContext('2d'),r=createRng(2294);
  const [top,middle,haze,bottom]=[
    ['#211c33','#423046','#a46053','#211932'],
    ['#0e142a','#192137','#3d546d','#10192c'],
    ['#142535','#313f52','#5a7a7b','#19263b'],
    ['#243949','#496466','#c9996d','#263748'],
    ['#1a263e','#485475','#a297b9','#263451']
  ][mood];
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,top);sky.addColorStop(.67,middle);sky.addColorStop(1,bottom);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.save();c.translate(w*.485,h*.5);c.scale(1,h/w);
  const v=c.createRadialGradient(0,0,0,0,0,w*.68);
  v.addColorStop(0,haze+'8d');v.addColorStop(.63,haze+'37');v.addColorStop(1,top+'00');
  c.fillStyle=v;c.fillRect(-w,-w,w*2,w*2);c.restore();
  for(let i=0;i<w*h/2300;i++){
    const x=r.I(2,w-3),y=r.I(2,h-3);
    dot(c,x,y,mood===4?'#cce4ff56':r.pick(['#c8997857','#fed59875','#f5cc8c43','#d6b0a354']));
    if(i%13===2)gleam(c,x,y,1,mood===4?'#ebfaff92':'#efd19f80');
  }
}

// Small glyphs share the native pixel grid with the exhibits.
function drawMuseumIcon(canvas,kind){
  const c=canvas.getContext('2d');
  c.clearRect(0,0,18,18);
  const ivory='#ffebbd',gold='#edb868',amber='#de834d',cream='#fff7dc',jade='#86beb0',ink='#442d41';
  const box=(x,y,w,h,col=ivory)=>rect(c,x,y,w,h,col);
  const stroke=(points,col=ivory)=>path(c,points,col);
  if(kind==='sunset'||kind==='sun'){
    const y=kind==='sunset'?10:8;
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      dot(c,8+round(7*cos(a)),y+round(7*sin(a)),gold);
    }
    oval(c,8,y,4,4,amber);oval(c,8,y-1,4,3,gold);oval(c,8,y-1,3,2,cream);
    if(kind==='sunset'){
      c.clearRect(0,11,18,7);box(1,11,15,1,gold);
      box(4,13,9,1,amber);box(6,15,5,1,ivory);
    }
  }else if(kind==='moon'){
    oval(c,8,9,6,6,gold);oval(c,8,8,5,5,ivory);
    c.globalCompositeOperation='destination-out';oval(c,11,6,5,5,ivory);c.globalCompositeOperation='source-over';
    gleam(c,12,5,1,cream);dot(c,15,9,ivory);
  }else if(kind==='rain'){
    oval(c,5,8,4,3,jade);oval(c,9,6,4,4,ivory);oval(c,13,8,3,3,cream);
    box(3,7,11,4,jade);for(let x=4;x<16;x+=4)stroke([x,13,x-1,15],cream);
  }else if(kind==='snow'){
    const snow='#cbecfb';
    stroke([8,1,8,15],snow);stroke([2,5,14,11],snow);stroke([2,11,14,5],snow);
    stroke([6,2,8,4,10,2],snow);stroke([6,14,8,12,10,14],snow);
    for(const s of [-1,1])for(const v of [-1,1]){
      const x=8+4*s,y=8+2*v;
      stroke([x+2*s,y-v,x,y,x,y+2*v],snow);
    }
    diamond(c,8,8,2,cream);dot(c,8,8,gold);
  }else if(kind==='book'){
    for(let j=0;j<2;j++){
      const x=j?9:1;
      box(x,4,8,11,amber);box(x+1,3,6,10,ivory);box(x+1,4,6,2,cream);
      box(x+2,7,4,1,amber);box(x+2,10,3,1,gold);
    }
    box(8,4,1,11,ink);box(10,2,2,5,'#dc664c');
  }else if(kind==='sound'||kind==='muted'){
    box(1,7,4,5,gold);
    for(let i=0;i<5;i++)box(4+i,7-i,1,5+2*i,ivory);
    if(kind==='sound'){
      stroke([10,7,11,8,11,10,10,11],gold);
      stroke([12,4,14,6,14,12,12,14],ivory);
    }else{
      stroke([11,7,15,11],amber);stroke([11,11,15,7],amber);
    }
  }else if(kind==='zoom'){
    oval(c,7,7,6,6,gold);oval(c,7,6,5,5,ivory);oval(c,7,7,4,4,ink);
    box(5,7,5,1);box(7,5,1,5);stroke([11,11,16,16],gold);stroke([12,11,16,15]);
  }else if(kind==='replay'){
    stroke([3,7,3,5,6,2,11,2,15,6,15,11,11,15,6,15,4,13],gold);
    stroke([4,7,4,5,6,3,11,3,14,6,14,11,11,14,7,14],ivory);
    stroke([1,4,1,8,5,8],ivory);
    box(7,6,1,6);box(8,7,2,4);box(10,8,2,2,gold);
  }else if(kind==='scrolls'){
    for(let i=0;i<3;i++){
      const x=2+i*5;
      box(x+1,2,2,14,gold);
      box(x,4,4,10,[jade,amber,ivory][i]);box(x,9,4,1,'#884a38');
    }
  }
}
