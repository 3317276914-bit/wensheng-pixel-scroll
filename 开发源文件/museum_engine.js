'use strict';

// 每个像素同时记录可见物件与雨雪遮挡。整座展馆共用一套等距投影。
function createMuseumEngine(canvas) {
  const W=856,H=548,count=W*H;
  const ground=new Uint32Array(count), weather=new Uint8Array(count);
  const ids=new Uint8Array(count), objId=new Uint8Array(count);
  const raw=new Uint32Array(count), screenBits=new Uint32Array(count);
  const output=createPixelDisplay(canvas,W,H,screenBits);
  const positions={}, edges=new Map();
  let selected=0, location=0;
  function reset(){
    ground.fill(0);weather.fill(0);ids.fill(0);
    edges.clear();selected=location=0;
  }
  function choose(id=0,x,y){
    selected=id;
    if(id && x!==undefined)positions[id]=[x,y];
  }
  // 1 窗外远景，2 水面，3 露台花木或窗沿，0 馆内
  function region(value=0){location=value}
  function mix(a,b,f){
    const t=round(clamp(f)*256),s=256-t;
    return ((((a&0xff00ff)*s+(b&0xff00ff)*t)>>>8)&0xff00ff)|
      ((((a&0x00ff00)*s+(b&0x00ff00)*t)>>>8)&0x00ff00);
  }
  function tone(c,t){return mix(c,t<0?0x2a162d:0xffe8a4,abs(t))}
  function put(x,y,c,alpha=1){
    x=round(x);y=round(y);
    if(x<0||y<0||x>=W||y>=H||c==null)return;
    const i=y*W+x;
    if(alpha<1){
      if(ground[i])ground[i]=mix(ground[i],c,alpha);
    }else{
      ground[i]=c;ids[i]=selected;weather[i]=location;
    }
  }
  function read(x,y){return ground[round(y)*W+round(x)]}
  function row(a,b,y,c,alpha=1){
    a=max(0,round(a));b=min(W-1,round(b));y=round(y);
    if(b<a||y<0||y>=H)return;
    if(typeof c==='function'){
      for(let x=a;x<=b;x++)put(x,y,c(x,y),alpha);
    }else if(alpha<1){
      for(let x=a;x<=b;x++)put(x,y,c,alpha);
    }else{
      const start=y*W+a,after=y*W+b+1;
      ground.fill(c,start,after);ids.fill(selected,start,after);weather.fill(location,start,after);
    }
  }
  function box(x,y,w,h,c,a=1){
    for(let j=0;j<round(h);j++)row(x,x+w-1,y+j,c,a);
  }
  function stroke(x,y,u,v,c,w=1,alpha=1){
    const n=max(1,round(max(abs(x-u),abs(y-v)))),off=floor(w/2);
    for(let k=0;k<=n;k++){
      const fx=x+(u-x)*k/n,fy=y+(v-y)*k/n;
      if(w===1)put(fx,fy,c,alpha);
      else box(fx-off,fy-off,w,w,c,alpha);
    }
  }
  function chain(points,c,w=1,alpha=1){
    for(let k=2;k<points.length;k+=2)stroke(points[k-2],points[k-1],points[k],points[k+1],c,w,alpha);
  }
  // Scanline fill supports bent rooflines, fabric, and inlaid floor boundaries.
  function polygon(points,c,alpha=1){
    let first=H,last=-1;
    for(let i=1;i<points.length;i+=2){first=min(first,points[i]);last=max(last,points[i]);}
    const xs=[];
    for(let y=round(first);y<=last;y++){
      const level=y+.001;
      xs.length=0;
      for(let a=0,b=points.length-2;a<points.length;b=a,a+=2){
        const v=points[a+1],w=points[b+1];
        if((v>level)!==(w>level))xs.push(points[a]+(points[b]-points[a])*(level-v)/(w-v));
      }
      xs.sort((a,b)=>a-b);
      for(let k=1;k<xs.length;k+=2)row(xs[k-1],xs[k],y,c,alpha);
    }
  }
  function disk(x,y,rx,ry,c,a=1){
    if(rx<0||ry<0)return;
    for(let j=-floor(ry);j<=floor(ry);j++){
      const r=rx*sqrt(max(0,1-(j/(ry+.18))**2));
      row(x-r,x+r,y+j,c,a);
    }
  }
  function arc(x,y,rx,ry,start,end,c,w=1,a=1){
    const n=max(1,round(abs(end-start)*max(rx,ry)*1.2));
    for(let i=0;i<=n;i++){
      const angle=start+i/n*(end-start),u=x+rx*cos(angle),v=y+ry*sin(angle);
      if(w===1)put(u,v,c,a);
      else box(u-floor(w*.5),v-floor(w*.5),w,w,c,a);
    }
  }
  function wash(x,y,rx,ry,color,amount=1,filter){
    for(let j=max(0,floor(y-ry));j<=min(H-1,y+ry);j++){
      const s=1-((j-y)/ry)**2;
      for(let i=max(0,floor(x-rx));i<=min(W-1,x+rx);i++){
        const f=s-((i-x)/rx)**2,k=i+j*W;
        if(f>0 && ground[k] && (!filter||filter(ids[k],weather[k]))){
          ground[k]=mix(ground[k],color,amount*f*f);
        }
      }
    }
  }
  // sRGB to little-endian ImageData. A zero is reserved for the cutout.
  function swap(c){return ((c&255)<<16)|(c&65280)|((c>>>16)&255)}
  function seal(foot){
    for(let i=0;i<count;i++){
      const obj=ids[i];
      if(obj && (ids[i+1]!==obj||ids[i-1]!==obj||ids[i+W]!==obj||ids[i-W]!==obj)){
        if(!edges.has(obj))edges.set(obj,[]);
        edges.get(obj).push(i);
      }
    }
    for(let i=0;i<count;i++)raw[i]=ground[i] ? swap(ground[i])|0xff000000 : 0;
    // 底座下缘的软阴影只进显示缓冲，不扩展拾取范围。
    if(foot){
      const [l,c,r]=foot;
      for(let x=round(l[0]);x<=r[0];x++){
        const d=x<c[0]?l:r;
        const y0=round(c[1]+(d[1]-c[1])*(x-c[0])/(d[0]-c[0]));
        const edge=clamp(min(x-l[0],r[0]-x)/12);
        for(let j=0;j<22&&y0+j<H;j++){
          const k=(y0+j)*W+x;
          if(!raw[k])raw[k]=0x140807|round(126*edge*(1-j/22)**2*clamp((H-y0-j)/6))<<24;
        }
      }
    }
  }
  function begin(){screenBits.set(raw);objId.set(ids)}
  function pixel(x,y,c,a=1,id=0){
    x=round(x);y=round(y);
    if(x<0||y<0||x>=W||y>=H)return;
    const i=y*W+x;
    if(a<1 && !screenBits[i])return;
    screenBits[i]=(a>=1?swap(c):mix(screenBits[i],swap(c),a))|0xff000000;
    if(id)objId[i]=id;
  }
  // Rain and snow in the air beyond the silhouette. They never acquire an id.
  function outside(x,y,c,alpha){
    if(x<0||y<0||x>=W||y>=H)return;
    const k=x+y*W;
    if(!raw[k])screenBits[k]=swap(c)|round(255*clamp(alpha))<<24;
  }
  function outline(hover){
    if(hover && edges.has(hover)){
      for(const i of edges.get(hover)){
        const intensity=hover===15?.26:.82;
        screenBits[i]=mix(screenBits[i],0x9ee6ff,intensity)|0xff000000;
      }
    }
  }
  function present(hover){
    outline(hover);
    output.paint();
  }
  return {W,H,choose,region,reset,put,read,row,box,stroke,chain,polygon,disk,arc,wash,ground,
    tone,mix,weather,positions,seal,begin,outline,present,pixel,outside,objId,backend:output.backend};
}

// Orthographic 2:1 drawing in timber coordinates. The rear join of the two walls
// is (0,0,0). +u runs down to the right, +v down to the left. All faces, cut-outs,
// sloping silk, glass and stair treads are rasterized in this same coordinate system.
function createTerrace(paint,state){
  const {W,H,put,mix,tone,region,choose}=paint;
  const origin=[402,139];
  const size=W*H;
  const elevation=new Float32Array(size),side=new Uint8Array(size);
  const shadows=[],lamps=[],sockets=[];
  const lighting=createGalleryLighting(paint,origin,elevation,side);
  let emission=0,exterior=0,finishType=0;
  const view=(u,v,h)=>[origin[0]+u-v,origin[1]+(u+v)*.5-h];
  function begin(){
    lighting.reset(state.mood);
    paint.reset();elevation.fill(-1000);side.fill(0);
    shadows.length=lamps.length=sockets.length=0;
    emission=exterior=finishType=0;
  }
  function expose(k=0){exterior=k;region(k)}
  function emit(value=0){emission=value}
  // 随可见面写入材质，后来挡住它的物体不会继承底下的光泽。
  function material(value=0){finishType=value}
  function pick(id=0,u,v,h){
    if(u===undefined)choose(id);else choose(id,...view(u,v,h).map(round));
  }
  function sample(x,y,h,c,orientation=0){
    x=round(x);y=round(y);
    if(x<0||y<0||x>=W||y>=H||c==null)return;
    const i=y*W+x;
    if(h+.024<elevation[i])return;
    put(x,y,c);elevation[i]=h;side[i]=orientation;
    lighting.emission[i]=emission;
    lighting.material[i]=finishType;
  }
  // Invert a pair of projected direction vectors to find the exact local textile
  // coordinates of every covered pixel. Nothing depends on the order of exhibits.
  function face(o,a,b,c,orientation=0){
    const [x,y]=view(...o);
    const ax=a[0]-a[1],ay=(a[0]+a[1])*.5-a[2];
    const bx=b[0]-b[1],by=(b[0]+b[1])*.5-b[2];
    const det=ax*by-ay*bx;
    if(abs(det)<.001)return;
    if(orientation===1&&(a[2]||b[2]))orientation=lighting.slope(a,b);
    const x0=max(0,floor(x+min(0,ax)+min(0,bx))),x1=min(W-1,Math.ceil(x+max(0,ax)+max(0,bx)));
    const y0=max(0,floor(y+min(0,ay)+min(0,by))),y1=min(H-1,Math.ceil(y+max(0,ay)+max(0,by)));
    const shader=typeof c==='function';
    for(let j=y0;j<=y1;j++){
      const fy=j-y+.22;
      let f=((x0-x+.26)*by-fy*bx)/det,g=(ax*fy-(x0-x+.26)*ay)/det;
      for(let i=x0;i<=x1;i++,f+=by/det,g-=ay/det){
        if(f<-.00001||f>1.00001||g<-.00001||g>1.00001)continue;
        const z=o[2]+a[2]*f+b[2]*g;
        if(z<elevation[j*W+i]-.024)continue;
        sample(i,j,z,shader?c(f,g,i,j):c,orientation);
      }
    }
  }
  const up=(u,v,z,w,d,c)=>face([u,v,z],[w,0,0],[0,d,0],c,1);
  const right=(u,v,z,d,h,c)=>face([u,v,z],[0,d,0],[0,0,h],c,2);
  const left=(u,v,z,w,h,c)=>face([u,v,z],[w,0,0],[0,0,h],c,3);
  const lumber=c=>typeof c==='number'?[tone(c,.26),tone(c,-.21),c]:c;
  function cube(u,v,z,w,d,h,finish){
    if(!exterior)lighting.solid(u,v,z,w,d,h);
    const [cap,east,south]=lumber(finish);
    if(east!=null)right(u+w,v,z,d,h,east);
    if(south!=null)left(u,v+d,z,w,h,south);
    if(cap!=null)up(u,v,z+h,w,d,cap);
  }
  function bar(a,b,c,w=1){
    const [x,y]=view(...a),[x1,y1]=view(...b);
    const n=Math.ceil(max(1,abs(x1-x),abs(y1-y))*1.3);
    for(let i=0;i<=n;i++){
      const f=i/n,z=a[2]+(b[2]-a[2])*f;
      for(let dx=0;dx<w;dx++)for(let dy=0;dy<w;dy++){
        sample(x+(x1-x)*f+dx-floor(w*.5),y+(y1-y)*f+dy-floor(w*.5),z,c,4);
      }
    }
  }
  function spot(u,v,z,c,r=1){
    const [x,y]=view(u,v,z);
    for(let j=0;j<r;j++)for(let i=0;i<r;i++)sample(x+i,y+j,z,c,4);
  }
  function ball(u,v,z,r,h,color){
    const [x,y]=view(u,v,z);
    for(let b=-floor(h);b<=h;b++){
      const half=sqrt(max(0,1-(b/(h+.32))**2))*r;
      for(let a=-round(half);a<=round(half);a++){
        const val=typeof color==='function'?color(a,b):color;
        sample(x+a,y+b,z-b*.71+r*.54,val,4);
      }
    }
  }
  // Turned wood, bronze rims and soft cushions. Diameter follows a profile
  // of (height,radius) pairs, so even a small vase has a foot, bowl and lip.
  function lathe(u,v,z,profile,palette,decoration){
    const [cx,cy]=view(u,v,z);
    if(!exterior && !emission)lighting.turned(u,v,z,profile);
    const last=profile.length-2;
    for(let k=0;k<last;k+=2){
      const [z0,r0,z1,r1]=profile.slice(k,k+4);
      const c=palette[k/2%palette.length];
      const steps=max(1,Math.ceil((abs(r0-r1)+z1-z0)*2));
      for(let i=0;i<=steps;i++){
        const radius=(r0+(r1-r0)*i/steps)*Math.SQRT2,h=z0+(z1-z0)*i/steps;
        for(let a=-round(radius);a<=round(radius);a++){
          const f=clamp(a/max(1,radius),-1,1),q=sqrt(1-f*f);
          const b=q*radius*.5;
          const y=cy-h+b;
          const base=typeof c==='function'?c(f,h):c;
          const col=mix(mix(base,0x30192d,clamp(.5-q*.52+f*.23)),0xffde97,clamp(.43-abs(f+.46)*1.55)*.69);
          sample(cx+a,y,z+h,decoration?decoration(f,h,col):col,4);
          if(abs(r1-r0)>z1-z0)sample(cx+a,cy-h-b,z+h,base,4);
        }
      }
    }
    const rad=profile[last+1]*Math.SQRT2,top=profile[last];
    const cap=palette.at(-1);
    for(let j=-floor(rad*.5);j<=rad*.5;j++){
      const half=round(sqrt(max(0,rad*rad-j*j*4)));
      for(let i=-half;i<=half;i++){
        sample(cx+i,cy-top+j,z+top+.04,typeof cap==='function'?cap(i,j):cap,1);
      }
    }
  }
  function shade(u,v,z,w,d,h=10,a=.48){
    shadows.push({u,v,z,w,d,h,a});
  }
  function shine(u,v,z,r,amount=.6,kind='lantern',radius=2){
    lamps.push({u,v,z,r,amount,kind,radius});
  }
  function marker(kind,u,v,z,size){
    const [x,y]=view(u,v,z).map(round);
    sockets.push({kind,x,y,size});
  }
  function finish(foot){
    lighting.bake(state.mood,lamps,shadows);
    paint.seal(foot);
  }
  return {begin,view,expose,pick,sample,face,up,right,left,cube,bar,spot,ball,lathe,
    shade,shine,emit,material,marker,sockets,finish,elevation,lighting};
}
// Native-size pixels stay intact when the display scale isn't an integer.
// The same lit frame is used by the offline 2D fallback and the GL compositor.
function createPixelDisplay(canvas,w,h,pixels) {
  const bytes=new Uint8ClampedArray(pixels.buffer);
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,
    depth:false,stencil:false,preserveDrawingBuffer:true});
  if(!gl){
    const g=canvas.getContext('2d'),im=new ImageData(bytes,w,h);
    canvas.width=w;canvas.height=h;
    return {backend:'Canvas 2D',paint(){g.putImageData(im,0,0)}};
  }
  function shader(type,src){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  let program,texture;
  function setup(){
    const vs=shader(gl.VERTEX_SHADER,`#version 300 es
      out vec2 uv;
      void main(){
        vec2 pos = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
        uv=vec2(pos.x,1.0-pos.y);
        gl_Position=vec4(pos*2.0-1.0,0.0,1.0);
      }`);
    const fs=shader(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec2 uv;
      uniform sampler2D img;
      uniform vec2 scale;
      out vec4 color;
      void main(){
        vec2 res=vec2(textureSize(img,0));
        vec2 q=uv*res;
        vec2 center=floor(q)+.5;
        // Keep the centre of a texel flat. Only interpolate at a pixel boundary.
        vec2 d=q-center;
        vec2 edge=max(vec2(0.),.5-(.5-abs(d))*scale*1.45);
        vec2 coord=(center+sign(d)*edge)/res;
        vec4 c=texture(img,coord);
        if(c.a<.01){color=vec4(0);return;}
        color=c;
      }`);
    program=gl.createProgram();
    gl.attachShader(program,vs);gl.attachShader(program,fs);
    gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  }
  function paint(){
    if(gl.isContextLost())return;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(gl.getUniformLocation(program,'scale'),Math.max(1,canvas.width/w),Math.max(1,canvas.height/h));
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixels.buffer));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  setup();
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{setup();paint()});
  return {backend:'WebGL2',paint};
}
