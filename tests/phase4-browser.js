import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/engine/Game'
import {course,road} from '../src/world/minigames/Layout'
import {getTerrainHeight} from '../src/world/terrain/TerrainMath'
import '../src/style.css'
await R.init()
const g=Game.getInstance(),car=g.car,s=g.inputs.state
import {Howler} from 'howler'
const checkAudio=!!document.querySelector('#start')
if(!checkAudio)document.getElementById('loading')?.remove()
const cues=new Set()
let analyzer,level=0,drift=false
if(checkAudio){
 const original=g.audio.play.bind(g.audio)
 g.audio.play=(id,...args)=>{
  original(id,...args)
  if(Howler.ctx?.state==='running'&&!cues.has(id)){cues.add(id);log('Cue '+id)}
 }
}
document.body.dataset.ready='true'
const out=document.createElement('pre')
out.style.cssText='position:fixed;left:0;top:100px;background:#001b;z-index:99;color:white;font-size:12px'
document.body.append(out)
let t=0,stage=0,requested=false,peak=0,max=0,courseIndex=0
const log=text=>out.textContent+=text+'\n'
log('Course '+course.getLength().toFixed(2))
for(const e of ['raceStarted','stuntFlip','raceCheckpoint','raceFinished','bowlingStrike','achievementUnlocked'])g.bus.on(e,v=>log(e+' '+(v?.timeMs||v||'')))
function spawn(x,z,yaw=0){car.teleport(x,getTerrainHeight(x,z)+1.05,z,yaw)}
function next(){stage++;t=0}
g.ticker.add(0,dt=>{
 if(g.inputs.mode==='start')return
 if(checkAudio&&Howler.ctx){
  if(!analyzer){analyzer=Howler.ctx.createAnalyser();Howler.masterGain.connect(analyzer)}
  const buf=new Float32Array(256)
  analyzer.getFloatTimeDomainData(buf)
  level=Math.max(level,...buf)
  if(car.drifting)drift=true
 }
 t+=dt;max=Math.max(max,g.renderer.calls)
 const p=car.position
 if(stage===0){
  if(checkAudio&&t<3){
   s.throttle=1;s.honkPressed=t<.22;s.brake=t>1.45&&t<2;s.steer=s.brake?1:0;s.jumpPressed=t>2&&t<2.1
   return
  }
  spawn(36,7);next()
 }
 else if(stage===1){
  s.throttle=+(t<1.7)
  if(t>4){log('Pins '+g.bowling.count);spawn(31.5,3);next()}
 }else if(stage===2&&t>.4){log('Pad '+g.bowling.count);spawn(64,-3);next()}
 else if(stage===3){
  s.throttle=+(t<1.4)
  if(t>2.4){log('Crates '+g.crates.total);g.props.resetAll();log('Reset '+g.crates.total);spawn(54,-3);next()}
 }else if(stage===4||stage===5){
  s.throttle=1;s.boost=t<2.6
  peak=Math.max(peak,p.y-getTerrainHeight(p.x,p.z))
  if(!car.grounded&&p.y>10&&!requested){s.flip=stage===4?1:-1;requested=true}
  if(t>6.6){requested=false;log('Peak '+peak.toFixed(2));peak=0;spawn(54,-3);next()}
 }else if(stage===6){g.race.start();next()}
 else if(stage===7){
  if(g.race.state==='racing'){
   let min=Infinity
   for(let i=0;i<240;i++){const d=Math.hypot(p.x-road[i].x,p.z-road[i].z);if(d<min){min=d;courseIndex=i}}
   const q=road[(courseIndex+7)%240]
   const diff=Math.atan2(q.x-p.x,p.z-q.z)-Math.atan2(car.forward.x,-car.forward.z)
   s.steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(diff),Math.cos(diff))*2))
   s.throttle=car.speed<8.1?1:0
  }
  if(t>38||g.race.state==='finished'){if(checkAudio)log('Audio '+Howler.ctx?.state+' peak '+level.toFixed(3)+' drift '+drift+' '+[...cues].join(' '));log('End '+g.race.state+' calls '+max);next()}
 }
})
if(checkAudio){
 let hiddenAt=0
 const meter=document.createElement('output')
 meter.style.cssText='position:fixed;bottom:12px;right:16px;background:black;color:white;z-index:99'
 document.body.append(meter)
 const report=()=>{meter.textContent='Gain '+(Howler.masterGain?.gain.value??0).toFixed(3)+' · '+g.settings.quality+' · '+g.renderer.calls+' calls'}
 setInterval(report,300)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)hiddenAt=performance.now()
  else if(hiddenAt)log('Return gain '+Howler.masterGain?.gain.value.toFixed(3))
 })
}
