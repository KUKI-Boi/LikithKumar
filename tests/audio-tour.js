import {audioManifest} from '../src/data/audioManifest'
import {road} from '../src/world/minigames/Layout'
import R from '@dimforge/rapier3d-compat'
import {Game} from '../src/engine/Game'
import {getTerrainHeight,getDriveableHeight} from '../src/world/terrain/TerrainMath'
import '../src/style.css'
// Supply a WAV to Howler without installing test recordings in public/audio.
const wav=new ArrayBuffer(4844),view=new DataView(wav)
for(const [off,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let i=0;i<str.length;i++)view.setUint8(off+i,str.charCodeAt(i))
for(const [off,val] of [[4,4836],[16,16],[24,24000],[28,48000],[40,4800]])view.setUint32(off,val,true)
for(const [off,val] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(off,val,true)
for(let i=0;i<2400;i++)view.setInt16(44+2*i,Math.sin(i*.15)*7000*Math.sin(i*Math.PI/2400),true)
audioManifest.honk.src=['data:audio/wav;base64,'+btoa(String.fromCharCode(...new Uint8Array(wav)))]
await R.init()
const g=Game.getInstance(),a=g.audio,b=g.bus,s=g.inputs.state,c=g.car
if(location.search==='?engine'){
 b.on('introCompleted',()=>{
  const m=a.mixer,meter=m.ctx.createAnalyser()
  m.input('engine').connect(meter)
  const data=new Float32Array(meter.fftSize)
  window.measure=()=>{
   meter.getFloatTimeDomainData(data)
   return {speed:c.speed,peak:Math.max(...data.map(Math.abs))}
  }
 })
}
const out=document.createElement('pre')
out.style.cssText='position:fixed;top:60px;left:4px;background:#012e;z-index:100;font:12px monospace;pointer-events:none'
document.body.append(out)
const events={},surfaces=new Set(),mix=new Set(),music=new Set(),hits=new Set()
let peak=0,max=0,river=0,duck=false,analyzer,phase=0,t=0
const play=a.play.bind(a)
a.play=(id,...args)=>{
 const n=a.voices
 play(id,...args)
 if(a.voices>n)events[id]=(events[id]||0)+1
}
b.on('physicsCollision',e=>hits.add(e.material))
let courseIndex=0,ran=false,waterMeter,riverPeak=0,approach=0,crossing=0,departure=1
b.on('introCompleted',()=>{if(!ran)ran=true})
const spawn=(x,z,yaw=0)=>c.teleport(x,getDriveableHeight(x,z)+1.05,z,yaw)
function next(){phase++;t=0}
const data=new Float32Array(2048)
g.ticker.add(14,dt=>{
 const m=a.mixer,stats=a.director.stats
 if(!m)return
 if(!analyzer){
  const split=m.ctx.createChannelSplitter(2)
  m.output.connect(split)
  analyzer=[0,1].map(i=>{
   const meter=m.ctx.createAnalyser()
   split.connect(meter,i)
   return meter
  })
 }
 for(const meter of analyzer){
  meter.getFloatTimeDomainData(data)
  for(const sample of data)peak=Math.max(peak,Math.abs(sample))
 }
 const clip=a.clips.get('river')
 if(clip?.playing()&&!waterMeter){
  waterMeter=m.ctx.createAnalyser()
  clip._sounds[0]._node.connect(waterMeter)
 }
 if(waterMeter){
  waterMeter.getFloatTimeDomainData(data)
  for(const sample of data)riverPeak=Math.max(Math.abs(sample),riverPeak)
 }
 if(phase===1){
  if(c.position.z>12)approach=stats.river
  if(stats.bridge)crossing=Math.max(crossing,stats.river)
  if(c.position.z< -10)departure=Math.min(departure,stats.river)
 }
 river=Math.max(river,stats.river)
 max=Math.max(max,a.voices)
 duck ||= m.duckUntil>m.ctx.currentTime
 surfaces.add(stats.surface);mix.add(stats.mix);music.add(stats.music)
 out.textContent=['rooster clip '+a.clips.get('rooster')?.state()+' hour '+g.settings.hour.toFixed(3),'river file '+riverPeak.toFixed(3)+' approach '+approach.toFixed(2)+' crossing '+crossing.toFixed(2)+' departure '+departure.toFixed(2),phase+' '+m.ctx.state+' peak '+peak.toFixed(3)+' voices '+max+' river '+river.toFixed(2)+' duck '+duck,[...surfaces].join(' '),[...mix].join(' '),[...music].join(' '),[...hits].join(' '),Object.entries(events).map(([k,v])=>k+' '+v).join(' | ').replace(/(.{36,50}) \| /g,'$1\n'),'wav '+(a.clips.get('honk')?.state()??'pending')+' pins '+g.bowling.count+' crates '+g.crates.total].join('\n')
})
g.ticker.add(2,dt=>{
 if(!ran||location.search==='?engine')return
 if(location.search==='?environment'){
  if(!phase){
   out.hidden=true
   g.camera.welcoming=false
   Object.assign(g.settings,{autoWeather:false,autoCycle:false,hour:12})
   window.islandTest={g,spawn,step:0,view:null}
   g.ticker.add(6,()=>{
    const test=window.islandTest
    if(test.step!==null){
     g.time.dt=test.step
     test.step=0
    }
    if(test.view){
     g.camera.instance.position.set(...test.view[0])
     g.camera.instance.lookAt(...test.view[1])
    }
   })
   next()
  }
  return
 }
 t+=dt
 if(location.search==='?shipping'||location.search==='?gulls'){
  if(!phase){
   spawn(6,87)
   const m=a.mixer,meter=m.ctx.createAnalyser()
   m.harbor.connect(meter)
   window.harborSpawn=spawn
   window.harborSound=()=>{
    meter.getFloatTimeDomainData(data)
    const birds=g.scene.children.filter(node=>node.name==='Harbor gull')
    return {peak:Math.max(...data.map(Math.abs)),gain:m.harbor.gain.value,
     calls:events.gull??0,gull:a.clips.get('gull')?.state(),
     birds:birds.map(node=>[node.position.x,node.position.y,node.position.z,node.children[0].rotation.z]),
     horns:events.shipHorn??0,clunks:events.cargoClunk??0,
     loaded:['shipHorn','shipMotor','winch'].map(id=>a.clips.get(id)?.state())}
   }
   out.hidden=true
   g.settings.autoWeather=false
   g.ticker.add(8,()=>{
    g.uniforms.uTime.value=window.harborTime??(location.search==='?gulls'?51:0)
    const cam=g.camera.instance
    cam.position.set(23,13,103)
    cam.lookAt(11,3,88)
    if(location.search==='?gulls'){
     cam.position.set(18,16,117)
     cam.lookAt(6,7,94)
    }
   })
   next()
  }
  return
 }
 if(location.search==='?controls'){
  if(!phase){spawn(17,35);next()}
  out.hidden=true
  return
 }
 if(location.search==='?dawn'){
  if(phase===0){g.settings.hour=5.96;g.settings.autoCycle=true;next()}
  return
 }
 if(phase===0){if(t<.5){spawn(8,29);return}if(t<.7){a.play('honk');return}if(t<2.15){s.throttle=1;return}spawn(0,14);next()}
 else if(phase===1){s.throttle=1;if(t>2.6){spawn(36,7);next()}}
 else if(phase===2){s.throttle=+(t<1.7);if(t>4){spawn(64,-3);next()}}
 else if(phase===3){s.throttle=+(t<1.4);if(t>3.4){spawn(6,85);next()}}
 else if(phase===4){s.throttle=1;if(t>.7){spawn(10,86);next()}}
 else if(phase===5){s.throttle=1;if(t>.75){g.points.travel('Projects',3);next()}}
 else if(phase===6&&t>.5){s.interactPressed=true;next()}
 else if(phase===7&&t>1.65){g.points.step(1);next()}
 else if(phase===8&&t>.6){g.points.close();next()}
 else if(phase===9&&t>1){s.mapTogglePressed=true;next()}
 else if(phase===10&&t>.65){s.mapTogglePressed=true;next()}
 else if(phase===11&&t>.6){g.settings.autoCycle=false;g.settings.hour=1;g.settings.weather='Rain';next()}
 else if(phase===12&&t>2){g.settings.weather='Snow';g.settings.snowAmount=.8;s.throttle=1;next()}
 else if(phase===13&&t>1.6){g.settings.weather='Clear';g.settings.hour=12;g.settings.snowAmount=0;g.race.start();next()}
 else if(phase===14&&g.race.state==='racing'){next()}
 else if(phase===15){
  const p=c.position
  let min=Infinity
  for(let i=0;i<240;i++){const d=Math.hypot(p.x-road[i].x,p.z-road[i].z);if(d<min){min=d;courseIndex=i}}
  const q=road[(courseIndex+7)%240]
  const diff=Math.atan2(q.x-p.x,p.z-q.z)-Math.atan2(c.forward.x,-c.forward.z)
  s.steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(diff),Math.cos(diff))*2))
  s.throttle=+(c.speed<8.1)
  if(t>46||g.race.state==='finished'){g.race.exit();next()}
 }
})

const stress=document.createElement('button')
stress.textContent='Stress mix'
stress.style.cssText='position:fixed;bottom:8px;left:8px;background:#123;z-index:100;padding:10px'
document.body.append(stress)
stress.onclick=()=>{
 ran=false
 for(let i=0;i<48;i++)a.play('stamp',1,1+i*.012)
 max=Math.max(max,a.voices)
}
