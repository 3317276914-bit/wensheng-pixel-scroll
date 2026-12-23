'use strict';
// 轻观与深读的坐标、放大窗、定位圈共用 STREAM_MOTIFS，取样只读原图。
function createStreamStudy(drawer,overlay,image,onColorChange){
  const motifs=STREAM_MOTIFS, hues=STREAM_HUES;
  const find=selector=>drawer.querySelector(selector);
  const markup=`
    <div class="v-head">
      <div><div class="v-kicker">纹生 · 卷三研习案</div><h2>落花流水锦</h2></div>
      <button type="button" class="v-close" id="vis-close" aria-label="收起研习案，重回溪畔">✕</button>
    </div>
    <div class="v-modebar">
      <div class="v-tabs" role="tablist" aria-label="研习四栏">
        ${['观锦','析纹','识色','寻意'].map((title,i)=>
          '<button type="button" class="v-tab'+(i?'':' on')+'" role="tab" aria-selected="'+(!i)+'" data-tab="'+['guan','xi','se','yi'][i]+'">'+title+'</button>').join('')}
      </div>
      <button type="button" class="v-stage-toggle" id="vis-mode-btn">留景对照</button>
    </div>
    <section class="v-panel on" data-panel="guan">
      <div class="v-meta"><span>蜀锦织绣博物馆复原织造</span><span>成都博物馆刊载</span></div>
      <p class="v-inscription">${STREAM_VERSE}</p>
      <p class="g-copy">从中间一排的红花出发，沿着花瓣边的弧线向右看。水纹渐渐收窄，绕过一簇卷浪，又在下一朵花边舒展开来。</p>
      <div class="g-compare">
        <div><em>溪上</em>花过桥，水分流</div><span>↔</span><div><em>锦上</em>花与浪，隔行错落</div>
      </div>
      <button class="v-return" id="g-look" type="button">沿着花边读水纹　→</button>
      <div class="g-credits">
        <p>图版据成都博物馆 <a target="_blank" rel="noopener noreferrer" href="https://www.cdmuseum.com/xinwen/202011/1995.html">《蜀锦传承2000多年的秘密》</a>（2018 年 3 月 2 日），原图注为“落花流水锦（蜀锦织绣博物馆复原织造）”。</p>
        <p>图版展示复原织物。溪谷、木桥、竹篮与卷边均为本作绘制。</p>
      </div>
    </section>
    <section class="v-panel" data-panel="xi">
      <div class="v-motifs" role="group" aria-label="纹样局部">${motifs.map((m,i)=>
        '<button type="button" class="v-motif'+(i?'':' on')+'" data-motif="'+m.id+'" aria-pressed="'+(!i)+'" aria-label="'+m.name+'" aria-controls="g-detail">'+m.tag+'</button>').join('')}</div>
      <div id="g-detail">
        <div class="g-lens">
          <canvas width="620" height="330" aria-label="复原织造图局部放大" role="img"></canvas>
          <div><span id="g-caption"></span><button id="g-bright" type="button" aria-pressed="false">辅助提亮</button></div>
        </div>
        <p id="g-reading" class="g-copy" aria-live="polite"></p>
      </div>
    </section>
    <section class="v-panel" data-panel="se">
      <h3 class="g-title">从绛红锦面到青绿溪水</h3>
      <div id="g-swatch">
        <canvas width="620" height="288" role="img" aria-label="左为图版局部和取色点，右为选中的画卷用色"></canvas>
        <div class="s-dye-row">${hues.map((h,i)=>'<button type="button" data-dye="'+i+'" aria-pressed="'+(!i)+'"><i style="background:'+h.hex+'"></i>'+h.name+'</button>').join('')}</div>
        <p id="g-dye-note" class="g-copy" aria-live="polite"></p>
      </div>
      <p class="g-copy">换一枚色签，看看图版里的线索在溪上变成了什么。点「留景对照」可查看对应的景物。</p>
      <p class="v-note">左侧读数取自原图圆心周围 5 × 5 像素的 RGB 均值，右侧为画卷配色。图版受拍摄与显示影响，不能据此确定织物的实际染色。</p>
    </section>
    <section class="v-panel" data-panel="yi">
      <div class="v-quiz">
        <div class="v-quiz-q">锦面中间一排，两朵绛红花之间藏着什么？</div>
        <div class="v-quiz-actions">
          <button type="button" class="v-quiz-btn" data-ans="bridge">木桥</button>
          <button type="button" class="v-quiz-btn" data-ans="foam">翻卷的浪花</button>
        </div>
        <div class="v-quiz-ans" hidden id="vis-quiz-ans" aria-live="polite"></div>
      </div>
      <div class="v-split">
        <div class="v-card fact"><h3>锦上所见</h3><p>中排的花与卷浪交替，下一排的花恰好落在上排两花之间。顺着一束弧线，目光就能从这朵花游到下一朵。</p></div>
        <div class="v-card art"><h3>画中想象</h3><p>我们把横向的水纹斜放进溪谷。红花碰到石头，绕出一个小浪。它在桥下消失片刻，穿桥后，水面便多出一朵花。</p></div>
      </div>
      <p class="g-collected">卷三《浣花春晓》已入锦谱</p>
    </section>
    <div class="v-foot v-foot-split">
      <button class="v-return v-return-sub" id="vis-light" type="button">回到锦面</button>
      <button class="v-return" id="vis-return" type="button">重回溪畔</button>
    </div>`;
  let current=motifs[0],mode='artifact',tab='guan',showFoam=false,dye=0;
  let lastLayout='',rings=[];
  function lens(){
    const el=find('.g-lens canvas');
    if(!el||!image?.naturalWidth)return;
    const c=el.getContext('2d');
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(image,...current.crop,0,0,el.width,el.height);
    el.setAttribute('aria-label','复原织造图局部，'+current.name);
    find('#g-caption').textContent=current.name+' · 图版局部';
    find('#g-reading').textContent=current.desc;
  }
  const picks=[[367,182],[148,170],[232,141],[294,193]];
  function colorKey(index){
    dye=index;
    const canvas=find('#g-swatch canvas');
    if(!canvas||!image?.naturalWidth)return;
    const c=canvas.getContext('2d'), h=hues[index];
    const [x,y]=picks[index],sample=sheet(5,5);
    sample.drawImage(image,x-2,y-2,5,5,0,0,5,5);
    const pix=sample.getImageData(0,0,5,5).data;
    const hex='#'+[0,1,2].map(ch=>{
      let total=0;
      for(let k=ch;k<pix.length;k+=4)total+=pix[k];
      return round(total/25).toString(16).padStart(2,'0');
    }).join('');
    c.save();c.scale(2,2);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    rect(c,0,0,310,144,'#111e22');
    c.drawImage(image,x-80,y-56,160,112,0,0,156,109.2);
    for(const [r,col] of [[8,'#101516'],[7,'#fff7ce']]){
      c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.arc(78,54.6,r,0,tau);c.stroke();
    }
    rect(c,159,0,151,109,h.hex);
    if(index===0)streamFlower(c,234,56,27,.4,.64,1);
    if(index===1)streamFoam(c,234,56,3.8,'#fff3c2');
    if(index===2)for(let n=0;n<6;n++)for(let i=0;i<124;i++)dot(c,172+i,39+n*6+sin(i*.06)*12,n===0?'#f1db99':'#a0d2b7');
    if(index===3)for(let i=0;i<17;i++)line(c,230+i*.6,81,200+4*i,35+cos(i*3.2)*14,i%2?'#cbdc6d':'#204b3d',2);
    rect(c,4,119,17,17,hex);rect(c,164,119,17,17,h.hex);
    c.fillStyle='#f2e5c9';c.font='12px -apple-system,"PingFang SC",sans-serif';
    c.fillText('图版  '+hex.toUpperCase(),28,132);c.fillText('画卷  '+h.hex.toUpperCase(),188,132);
    c.restore();
    find('#g-dye-note').textContent=h.note;
    for(const b of drawer.querySelectorAll('[data-dye]'))b.setAttribute('aria-pressed',String(+b.dataset.dye===index));
    onColorChange?.(tab==='se'?index:-1);
  }
  function bind(selectTab,setMode){
    find('#g-look').onclick=()=>{selectTab('xi');find('[data-motif="wave"]').click();find('.v-motif.on').focus({preventScroll:true})};
    find('#g-bright').onclick=e=>{
      const on=find('.g-lens canvas').classList.toggle('brighter');
      e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'还原亮度':'辅助提亮';
    };
    drawer.querySelectorAll('[data-dye]').forEach(b=>b.onclick=()=>colorKey(+b.dataset.dye));
    if(!image.complete)image.addEventListener('load',()=>{if(tab==='xi')lens();if(tab==='se')colorKey(dye)},{once:true});
    drawer.querySelectorAll('.v-quiz-btn').forEach(b=>b.onclick=()=>{
      const ok=b.dataset.ans==='foam',ans=find('#vis-quiz-ans');
      ans.hidden=false;
      ans.textContent=ok?'答对了。圈里的细线向内回旋，像石边的小浪。':'木桥画在溪上。看看锦上的圈，浅色细线卷成了一簇浪花。';
      showFoam=true;setMode('artifact');
    });
  }
  function render(nextMode,nextTab,motifId){
    mode=nextMode;tab=nextTab;lastLayout='';
    current=motifs.find(m=>m.id===motifId)||motifs[0];
    for(const b of drawer.querySelectorAll('[data-motif]')){
      b.setAttribute('aria-pressed',String(b.dataset.motif===current.id));
      b.classList.toggle('on',b.dataset.motif===current.id);
    }
    if(tab==='xi')lens();
    if(tab==='se')colorKey(dye);else onColorChange?.(-1);
    rings=tab==='xi'?current.rings:tab==='yi'&&showFoam?motifs[2].rings:[];
    const nodes=mode==='scene'?STREAM_LABELS.map(a=>
      '<g class="g-call"><path stroke="#ffdda0" fill="none"/><rect fill="#0b2325ef" stroke="#c9a45e" rx="4" height="24"/><text fill="#fff3d5" font-size="12" text-anchor="middle">'+a.title+' · '+a.sub+'</text></g>'
    ).join(''):rings.map(()=>'<ellipse fill="#f0f7c414" stroke="#fff0a2" stroke-width="2" class="g-ring"/>').join('');
    overlay.innerHTML='<svg id="vis-svg" width="100%" height="100%">'+nodes+'</svg>';
  }
  function update(point,kx,ky,w,h,box,fold){
    const svg=overlay.firstElementChild;
    if(!svg)return;
    if(mode==='scene'){
      svg.style.opacity=smooth(1-fold*5);
      STREAM_LABELS.forEach((label,i)=>{
        const {x,y,d,dx,dy}=label;
        const [ln,bg,txt]=svg.children[i].children;
        const [sx,sy]=point(x,y,d).map((v,j)=>v*(j?ky:kx));
        const width=Math.ceil(txt.getComputedTextLength())+16;
        // 对照抽屉打开后，可用画幅会大幅缩小。沿画幅四角排布，保留溪涧中央的视线。
        const small=w<635||h<440;
        const cx=small ? (i<2?w-width/2-10:width/2+10) : clamp(sx+dx*kx,width/2+5,w-width/2-5);
        const cy=small ? (i===0||i===2?27:h-27) : clamp(sy+dy*ky,16,h-16);
        ln.setAttribute('d','M'+sx+','+sy+'L'+cx+','+cy);
        bg.setAttribute('x',cx-width/2);bg.setAttribute('y',cy-12);bg.setAttribute('width',width);
        txt.setAttribute('x',cx);txt.setAttribute('y',cy+4);
      });
    }else{
      svg.style.opacity=smooth((fold-.8)/.2);
      if(fold<.8||!svg.children.length||!box)return;
      const key=[box.left,box.top,box.width,box.height].join();
      if(key===lastLayout)return;lastLayout=key;
      const sx=box.width/LUOHUA_WINDOW.sourceW,sy=box.height/LUOHUA_WINDOW.sourceH;
      rings.forEach(([x,y,rx,ry],i)=>{
        const e=svg.children[i];
        e.setAttribute('cx',box.left+sx*x);e.setAttribute('cy',box.top+sy*y);
        e.setAttribute('rx',max(6,rx*sx));e.setAttribute('ry',max(5,ry*sy));
      });
    }
  }
  return {markup,bind,render,update};
}
