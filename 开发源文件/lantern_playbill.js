'use strict';
// 画卷、演示页和分角预览共享一套离线图集。只有打开戏单中的对应内容才组装独立文档。
function laPlaybillFiles(){
  const docs=LanternDelivery.documents(),bank=laLoadCompany();
  function source(f){
    const s=Function.prototype.toString.call(f).replace(/\r\n/g,'\n');
    const body=s.slice(s.indexOf('{')+2,-2),pieces=[];
    let start=0;
    for(const end of docs.crlf[f===LanternDelivery.lions?0:1]){
      pieces.push(body.slice(start,end),'\r');
      start=end;
    }
    return pieces.length?pieces.join('')+body.slice(start):body;
  }
  function players(){
    return source(LanternDelivery.people)+docs.boot+JSON.stringify(bank.frames)+docs.tail;
  }
  const gallery=()=>docs.album[0]+players()+docs.album[1];
  const demo=()=>docs.stage[0]+source(LanternDelivery.lions)+'\n'+players()+docs.stage[1];
  const bytes=s=>{
    const a=atob(s),b=new Uint8Array(a.length);
    for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);
    return b;
  };
  function image(id,clip){
    return bytes(bank.frames.find(o=>o.id===id).clips[clip].data.split(',')[1]);
  }
  function pack(){
    const parts=docs.blocks.map((s,i)=>{
      if(!(i%2))return bytes(s);
      if(s==='gallery')return gallery();
      const [id,clip]=s.split('/');
      return image(id,clip.slice(0,-4));
    });
    return new Blob(parts,{type:'application/zip'});
  }
  function film(){
    const data=LanternCloseup.film(),parts=[];
    // 以完整的 Base64 组为边界分块。播放原短片时才为视频分配缓冲。
    for(let i=0;i<data.length;i+=262144)parts.push(bytes(data.slice(i,i+262144)));
    return new Blob(parts,{type:'video/mp4'});
  }
  return {gallery,demo,pack,film,guide:docs.guide};
}

function createLanternPlaybill({room,ignite,progress,draw}){
  const get=id=>document.getElementById('lp-'+id);
  const panel=get('panel'),entry=get('entry'),dialog=get('dialog'),frame=get('frame');
  const clip=get('clip'),film=get('film');
  const play=get('play'),slider=get('time'),read=get('read');
  let files,url='',dragging=false,wasPlaying=false;
  const company=()=>room().company;
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function update(){
    if(panel.hidden)return;
    const c=company(),s=c.show;
    const waiting=!s.started&&(room().state.mainLit||room().completed);
    play.disabled=waiting;
    text(play,!s.started?(waiting?'点灯中…':'点灯开演'):s.done?'重演双狮':s.paused?'继续观演':'暂停演出');
    text(get('people'),c.people?'隐藏看客':'显示看客');
    get('people').setAttribute('aria-pressed',String(c.people));
    text(get('rate'),c.speed+'×');
    get('transport').hidden=!s.started;
    get('restart').hidden=!s.started||s.done;
    if(s.started){
      if(!dragging)slider.value=s.time;
      text(read,s.time.toFixed(2)+' / '+s.duration.toFixed(2));
    }
  }
  function open(v,focus=false){
    panel.hidden=!v;entry.setAttribute('aria-expanded',String(v));
    if(v){update();if(focus)(play.disabled?get('rate'):play).focus({preventScroll:true});}
    else if(focus)entry.focus({preventScroll:true});
  }
  function sync(visible){
    if(entry.hidden===visible)entry.hidden=!visible;
    if(!visible){
      if(!panel.hidden)open(false);
      if(dialog.open)dialog.close();
    }else update();
  }
  function seek(t,paused){
    room().seekPerformance(t,paused);update();draw();
  }
  function toggle(){
    const s=company().show;
    if(!s.started){ignite();open(false,true);return;}
    if(s.done){seek(0,false);open(false,true);return;}
    s.paused=!s.paused;
    progress();update();
  }
  entry.onclick=()=>open(panel.hidden,true);
  get('close').onclick=()=>open(false,true);
  play.onclick=toggle;
  get('restart').onclick=()=>{seek(0,false);open(false,true);};
  get('rate').onclick=()=>{
    const c=company();
    c.speed=c.speed===1?.5:c.speed===.5?.25:1;update();
  };
  get('people').onclick=()=>{
    const c=company();c.people=!c.people;update();draw();
  };
  slider.onpointerdown=e=>{
    const s=company().show;
    dragging=true;wasPlaying=!s.paused&&!s.done;s.paused=true;
    slider.setPointerCapture(e.pointerId);
  };
  slider.oninput=()=>seek(Number(slider.value),true);
  slider.onlostpointercapture=()=>{
    if(!dragging)return;
    dragging=false;
    if(wasPlaying)company().show.paused=false;
    update();progress();
  };
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden&&!dialog.open&&!panel.contains(e.target)&&!entry.contains(e.target))open(false);
  },true);
  window.addEventListener('keydown',e=>{
    if(entry.hidden||dialog.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Escape'&&!panel.hidden){open(false,true);return;}
    if(e.target.closest?.('button,input,a'))return;
    const s=company().show;
    if(s.started&&e.code==='Space'){e.preventDefault();if(!e.repeat)toggle();}
  });
  function download(data,name){
    const link=document.createElement('a'),u=URL.createObjectURL(data);
    link.href=u;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(u),60000);
  }
  const delivery=()=>files??=laPlaybillFiles();
  function visit(actors){
    const f=delivery();
    const title=actors?'灯市看客 · 分角预览':'双狮登桩 · 独立演示';
    text(get('title'),title);
    frame.title=title;
    // file:// 下预览页有独立来源。让它自行保存内嵌的图集，素材包仍使用原版预览页。
    const page=actors?f.gallery()
      .replace('o=>WenshengCrowd.loadSheet(o)',()=> 'o=>{(window.localImages??={})[o.id]=o.clips;return WenshengCrowd.loadSheet(o)}')
      .replace("$('atlas').href='./单人图集/'+o.id+'/'+(show?'show':'idle')+'.png';",()=> "const key=show?'show':'idle';$('atlas').href=window.localImages[o.id][key].data;$('atlas').download=o.id+'-'+key+'.png';$('atlas').textContent='存此图集';$('atlas').removeAttribute('target');")
      :f.demo();
    url=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}));
    dialog.showModal();frame.src=url;
    get('back').focus({preventScroll:true});
  }
  get('back').onclick=()=>dialog.close();
  get('closeup').onclick=()=>{
    text(get('title'),'灯市看客 · 人群近景');
    url=URL.createObjectURL(delivery().film());
    clip.poster=get('poster').href='data:image/png;base64,'+LanternCloseup.poster();
    clip.src=get('movie').href=url;
    frame.hidden=true;film.hidden=false;dialog.classList.add('lp-short');
    dialog.showModal();get('back').focus({preventScroll:true});
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)clip.play().catch(()=>{});
  };
  dialog.onclose=()=>{
    frame.removeAttribute('src');
    if(!film.hidden){
      clip.pause();clip.removeAttribute('src');clip.removeAttribute('poster');clip.load();
      get('poster').removeAttribute('href');get('movie').removeAttribute('href');
      film.hidden=true;frame.hidden=false;dialog.classList.remove('lp-short');
    }
    if(url)URL.revokeObjectURL(url);url='';
    if(!entry.hidden)entry.focus({preventScroll:true});
  };
  get('demo').onclick=()=>visit(false);
  get('cast').onclick=()=>visit(true);
  get('zip').onclick=()=>download(delivery().pack(),'灯市看客·分角素材包.zip');
  get('guide').onclick=()=>download(new Blob([delivery().guide],{type:'text/markdown;charset=utf-8'}),'灯市看客·接入说明.md');
  return {sync,get reviewing(){return dialog.open;}};
}
