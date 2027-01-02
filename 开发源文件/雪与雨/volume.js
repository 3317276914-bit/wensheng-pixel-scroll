// 合订页只取画卷和手势。标题、展卷、锦谱、存图和研习由 world.js 统一管理。
function createSeasonPlayer(host) {
  'use strict';
  const art = /*season-art*/{};
  /*season-runtime*/

  let selectedHue = -1;
  const revealEnd = .24;
  function center() {
    if (drag) finish({pointerId:drag.id}, true);
    target = theta = pitchGoal = pitchView = 0;
    hover = '';
  }
  function stop() {
    center();
    hush();
    ++loadId;
    ready = false;
    cv.hidden = skyScreen.hidden = veil.hidden = true;
    selectedHue = -1;
  }
  function present(progress, interactive, studying) {
    const visible = ready && progress > .001;
    unfold = progress;
    if(ready&&!interactive&&!studying)advanceSky(performance.now());
    cv.hidden = veil.hidden = !visible;
    // 观锦、放平、立景和收卷共用天幕。只有前面的景物参与淡入。
    skyScreen.hidden = !ready;
    if (ready && !visible) paintSky(sceneTime());
    if (!visible) return;
    const k = smooth(progress/revealEnd);
    cv.style.opacity = k;
    veil.style.opacity = smooth((progress-.12)/.44);
    cv.style.pointerEvents = interactive ? 'auto' : 'none';
    if (!interactive || studying) drawStill(studying);
  }
  function drawStill(studying=false) {
    const t = sceneTime();
    effects(t, false);
    if (studying && selectedHue >= 0) {
      const [x,y] = (rain ? [[485,654],[1280,609],[317,565],[1428,455]]
                             : [[1142,501],[1087,577],[1211,501],[826,414]])[selectedHue];
      c.save();glow(x,y,72,.45);c.strokeStyle='#ffecac';c.lineWidth=2;
      c.beginPath();c.arc(x,y,34,0,2*PI);c.stroke();c.restore();
    }
    render(t);
  }
  function pins() {
    return currentSites().map(([id,,x,y]) => [id,guidance(id),stageX(rain?x:W-x,y)*960/W,stageY(y)*540/H,0,42]);
  }
  return {
    load(id,enabled) {
      stop();
      // 某些浏览器禁止 file: 页面将相邻图片上传为纹理。只有双击分文件入口时，
      // 通过同仓库的离线合订页打开指定卷，开发服务器仍读取独立原画。
      if (location.protocol === 'file:' && art[names[0]][0].startsWith('雪与雨/画面/')) {
        location.replace('../纹生·星汉长明.html' + location.search + '#v' + id);
        return;
      }
      // 画台自成一个层叠上下文。两卷的天幕在原锦和立景的共同下层。
      skyScreen.style.zIndex='-1';
      skyScreen.style.opacity='1';
      music = enabled;
      select(id).catch(e => host.error(e));
    },
    stop, center, reset, present, pins, label,
    tracking(id) {
      if(rain&&id==='season-bell'){const [x,y]=bellPoint();return [x*960/W,y*540/H,0]}
      if(rain||!(id==='season-pinecone'||id==='season-birds'||id==='season-cage'))return;
      const site=currentSites().find(s=>id==='season-'+s[0]);
      if(site)return [stageX(W-site[2],site[3])*960/W,stageY(site[3])*540/H,0]
    },
    get coversPrint(){return ready && unfold>=revealEnd},
    get moving(){return Math.max(Math.abs(theta),Math.abs(pitchView))>.002},
    highlight(i){selectedHue=i},
    setSound(on){music=on;if(!on)hush();else if(rain)awakenStreet()},
    pause(){center();hush()},
    tick(now){tick(now)},
    capture(){center();drawStill();return composite()},
    geometry(){return {rear:back()*540/H,front:front*540/H,a:rearHalf()*960/W,z:frontHalf*960/W}},
    trim(c,x,y,g){
      if(!trim.capR)return false;
      c.save();c.translate(x,y);c.scale(960/W,540/H);
      frameOnSilk(c,0,g.curBackY*H/540,g.curFrontY*H/540,g.curTopW*W/960,g.curBotW*W/960,g.lay,rain?1-smooth(unfold/.14):1);
      c.restore();return true
    },
    activate(id){const s=currentSites().find(s=>s[0]===id);if(s)keyboardAction(s)},
    get ready(){return ready},
    get state(){
      return {ready,phase,completed:done,layerCount:rain?cityLayers.length+paneLayers.length:cards.length,activated:[phase>=1,phase>=2,phase>=3],
        sites:[...seen],dye,lit,birdOut,strokes:traces.length,notes:historyNotes.map(q=>q.i),
        angle:bell.angle,droplets:riverLamps.length,site5,
        run:false,returning:false,perches:birdPath.visited.size,perched:birdPath.home,tilt:theta,pitch:pitchView};
    }
  };
}
