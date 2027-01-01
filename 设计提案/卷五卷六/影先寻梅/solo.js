const $=s=>document.getElementById(s),main=document.querySelector('main'),dialog=document.querySelector('dialog');
let music=true;
const player=createMirror({
 canvas:$('view'),turned:()=>main.classList.contains('turn'),
 hideHints(){$('hint').setAttribute('aria-pressed','false');$('hint').querySelector('span').textContent='探景'},
 pins(){
 const box=$('targets');box.replaceChildren();
 for(const [id,title] of player.pins()){
  const el=document.createElement('button');el.textContent=title;el.onclick=()=>player.activate(id);box.append(el)
 }
 },collect(){},
 status(s,n){
  $('go').textContent=s;document.querySelectorAll('.progress i').forEach((e,i)=>e.classList.toggle('on',n>i));
  $('view').setAttribute('aria-label',s);
 }
},art);
$('move').querySelector('span').textContent='拖动空处，换个角度';
$('origin').onclick=()=>{
 player.pause();dialog.querySelector('h2').textContent='明 · 太子绵羊锦（复制）';
 dialog.querySelector('img').src='/*photo*/';
 dialog.querySelector('p').textContent='梅枝悬鸟笼，太子骑羊踏花。画卷取意冬至阳生，镜中先春是本次试演的想象。';dialog.showModal()
};
$('again').onclick=()=>{player.reset();$('hint').setAttribute('aria-pressed','false');$('hint').querySelector('span').textContent='探景'};
$('full').onclick=()=>{if(innerWidth<innerHeight)main.classList.toggle('turn');else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()};
window.addEventListener('resize',()=>{if(innerWidth>innerHeight)main.classList.remove('turn')});
$('hint').onclick=()=>{const on=player.hint();$('hint').setAttribute('aria-pressed',on);$('hint').querySelector('span').textContent=on?'收起':'探景'};
$('sound').onclick=()=>{music=!music;player.setSound(music);$('sound').setAttribute('aria-pressed',music)};
$('go').onclick=()=>player.activate(player.state.completed?'frost':'ice');
$('view').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('go').click()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)player.pause()});
player.load(5,true).then(()=>{
 player.present(1,true);requestAnimationFrame(function animate(ts){if(!dialog.open)player.tick(ts);requestAnimationFrame(animate)})
});
