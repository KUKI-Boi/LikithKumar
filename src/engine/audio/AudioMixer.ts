import type {Sound} from '../../data/audioManifest'
export type State='intro'|'explore'|'inspect'|'map'|'race'|'paused'
export type Bus='MusicBus'|'AmbienceBus'|'VehicleBus'|'FoleyBus'|'UiBus'
const targets=new WeakMap<AudioParam,number>()
export function smooth(param:AudioParam,value:number,t:number,tau=.08){
 if(targets.get(param)===value)return
 targets.set(param,value)
 param.setTargetAtTime(value,t,tau)
}
const harborSounds=new Set<Sound>(['shipHorn','shipMotor','winch','cargoClunk','gull'])
export function channel(id:Sound):Bus{
 if(harborSounds.has(id))return 'AmbienceBus'
 if(id.startsWith('music'))return 'MusicBus'
 if(['aurora','river','surf','bird','rooster','quack','cluck','thunder','crickets','lamp','wind','snow','rain','roof','lab','flag'].includes(id))return 'AmbienceBus'
 if(['engine','turbo','boostStart','boostEnd','honk','jump','hydraulicsUsed'].includes(id))return 'VehicleBus'
 if(['wood','block','pin','metal','stone','crateExploded','collision','waterSplash','landing','suspension','skid','air','plank','grass','gravel','asphalt','ice','spray'].includes(id))return 'FoleyBus'
 return 'UiBus'
}
export class AudioMixer{
 readonly output:WaveShaperNode
 readonly MasterBus:GainNode
 readonly harbor:GainNode
 readonly buses=new Map<Bus,{input:BiquadFilterNode,gain:GainNode}>()
 state:State='intro'
 away=false
 duckUntil=0
 constructor(readonly ctx:AudioContext,private settings:{masterVolume:number,musicVolume:number,sfxVolume:number,muted:boolean},master:GainNode){
  this.MasterBus=master
  master.disconnect()
  master.gain.value=settings.muted?0:settings.masterVolume
  const limit=ctx.createDynamicsCompressor()
  limit.threshold.value=-2;limit.knee.value=0;limit.ratio.value=20
  limit.attack.value=.001;limit.release.value=.16
  // Bound even the first transient before the compressor catches it.
  const guard=this.output=ctx.createWaveShaper()
  // Allow peaks above unity to round off continuously inside the shaper.
  const pad=ctx.createGain()
  pad.gain.value=.5
  guard.curve=Float32Array.from({length:4097},(_,i)=>{
   const x=i/1024-2
   return Math.abs(x)<.69?x:Math.sign(x)*(.69+.26*Math.tanh((Math.abs(x)-.69)/.26))
  })
  master.connect(limit).connect(pad).connect(guard).connect(ctx.destination)
  for(const name of ['MusicBus','AmbienceBus','VehicleBus','FoleyBus','UiBus'] as const){
   const input=ctx.createBiquadFilter(),gain=ctx.createGain()
   input.frequency.value=20000;input.Q.value=-5;gain.gain.value=name==='UiBus'?settings.sfxVolume:0
   input.connect(gain).connect(master)
   this.buses.set(name,{input,gain})
  }
  this.harbor=ctx.createGain()
  this.harbor.gain.value=0
  this.harbor.connect(this.buses.get('AmbienceBus')!.input)
  this.volume()
 }
 volume(){
  const s=this.settings
  smooth(this.MasterBus.gain,this.away||s.muted?0:s.masterVolume,this.ctx.currentTime,this.away?.12:.045)
 }
 input(id:Sound){return harborSounds.has(id)?this.harbor:this.buses.get(channel(id))!.input}
 duck(){
  this.duckUntil=this.ctx.currentTime+.22
  const p=this.buses.get('MusicBus')!.gain.gain
  smooth(p,this.settings.musicVolume*.5,this.ctx.currentTime,.012)
 }
 update(state:State,weather:number,reveal:number){
  this.state=state
  const t=this.ctx.currentTime,s=this.settings
  for(const [id,b] of this.buses){
   const music=id==='MusicBus',ambient=id==='AmbienceBus'
   let level=music?s.musicVolume:s.sfxVolume
   if(id!=='UiBus'){
    if(state==='intro')level*=reveal
    if(state==='inspect'&&!music)level*=.398
    if(state==='map')level*=music?.65:.22
    if(state==='paused')level*=.18
    if(state==='race'&&ambient)level*=.65
   }
   const duck=music&&this.duckUntil>t
   smooth(b.gain.gain,level*(duck?.501:1),t,duck?.012:.1)
   const cutoff=music&&state==='inspect'?1800:ambient?19000-15200*weather:state==='paused'||state==='map'?3200:20000
   smooth(b.input.frequency,cutoff,t,.14)
  }
 }
}
