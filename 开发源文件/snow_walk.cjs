// 无浏览器检查。用与画卷相同的雪径、步态和缩放，核对每次落蹄。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const scripts = ['landscape.js','snow_art.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8'));
const {gait,at} = vm.runInNewContext(scripts.join('\n')+'\n({gait:snowFootwork(.9),at:snowAt})');
const hits = [0,0,0,0], hind = [];
let prior;
for (let i=0;i<=4500;i++) {
  const u=.9*i/4500, pose=gait.pose(u);
  assert(pose.feet.filter(f=>!f.bend).length>=2, '步行时至少两蹄支撑');
  pose.feet.forEach((f,k)=>{
    if (i===0||i===4500) assert.equal(f.bend,0,'首尾站定');
    if (!prior) return;
    const previous=prior.feet[k];
    assert(f.x>=previous.x,'向右走时，抬蹄不能倒退');
    if (!f.bend && !previous.bend) {
      assert.equal(f.x,previous.x,'落地后水平打滑');
      assert.equal(f.y,previous.y,'落地后上下漂移');
    }
    if (previous.bend && !f.bend) {
      hits[k]++;
      if(f.base<0) hind.push({x:f.x,y:f.y,travel:at(u).x});
    }
  });
  prior=pose;
}
assert(hits.every(n=>n>0&&n===hits[0]));
assert.equal(hind.length,gait.contacts.length);
hind.forEach((landing,i)=>{
  const p=gait.contacts[i];
  assert.equal(p.x,landing.x);
  assert.equal(p.y,landing.y);
  assert(Math.abs(landing.travel-p.land)<.15,'溅雪应与实际落蹄同步');
  assert(p.x<p.land,'溅雪应在白羊身后');
  if(i)assert(p.x>gait.contacts[i-1].x,'蹄印依次向前');
});
console.log('PASS 四蹄各落地',hits[0],'次，支撑期无滑动，后蹄与溅雪落点一致');
