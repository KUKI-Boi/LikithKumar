import R from '@dimforge/rapier3d-compat'
import {Howler} from 'howler'
import {Game} from '../src/engine/Game'
import {getTerrainHeight} from '../src/world/terrain/TerrainMath'
import '../src/style.css'
await R.init()
const g=Game.getInstance()
const btn=document.createElement('button')
btn.style.cssText='position:fixed;bottom:15px;left:10px;background:#123;padding:12px;z-index:100'
btn.textContent='Drive into crates'
document.body.append(btn)
let moved=false
g.ticker.add(10,()=>{
 if(!moved&&g.inputs.mode==='drive'){
  moved=true
  const angle=Number(new URLSearchParams(location.search).get('angle')||0)
  const x=64+Math.sin(angle)*9
  g.car.teleport(x,getTerrainHeight(x,-3)+1.05,-3,angle)
 }
})
btn.onclick=()=>{
 const a=Howler.ctx.createAnalyser()
 Howler.masterGain.connect(a)
 const values=new Float32Array(a.fftSize)
 let peak=0
 const start=performance.now()
 function sample(){
  a.getFloatTimeDomainData(values)
  peak=Math.max(peak,...values)
  btn.textContent=g.crates.total+' crates, peak '+peak.toFixed(3)
  if(performance.now()-start<3500)requestAnimationFrame(sample)
  else Howler.masterGain.disconnect(a)
 }
 driving=true
 sample()
}

let spin=''
let driving=false,height=0,inverted=false,flip='',time=0
g.bus.on('stuntFlip',d=>flip=d)
g.ticker.add(2,()=>{
 if(driving)g.inputs.state.throttle=g.crates.total?0:1
})
g.ticker.add(10,dt=>{
 if(!driving||!g.crates.total)return
 const c=g.car,p=c.position
 height=Math.max(height,p.y-getTerrainHeight(p.x,p.z))
 inverted ||= c.up.y<-.9
 time+=dt
 if(!spin){const w=c.body.angvel();spin=[w.x,w.y,w.z].map(n=>n.toFixed(2)).join(',')}
 if(time<3.5)btn.title='Spin '+spin+' Height '+height.toFixed(2)+' inverted '+inverted+' flip '+flip+' wheels '+c.grounded+' up '+c.up.y.toFixed(2)
})
