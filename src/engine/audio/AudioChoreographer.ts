import type {Game} from '../Game'
import type {AudioManager} from './AudioManager'
import type {AudioMaterial,Events} from '../EventBus'
import type {Sound} from '../../data/audioManifest'
import {SurfaceFoleyEngine} from './SurfaceFoleyEngine'
import {SpatialAmbienceEngine} from './SpatialAmbienceEngine'
import {AdaptiveMusicEngine} from './AdaptiveMusicEngine'
const stamps=[0,2,4,7,9,12],scale=[0,2,4,5,7,9,12]
const pitch=(semitones:number)=>2**(semitones/12)
export class AudioChoreographer{
 readonly foley:SurfaceFoleyEngine
 readonly space:SpatialAmbienceEngine
 readonly music:AdaptiveMusicEngine
 readonly stats={mix:'intro',surface:'grass',bridge:false,river:0,voices:0,music:'explore-day'}
 private modal=false
 private auditStart=-Infinity
 private timers:number[]=[]
 constructor(private g:Game,private a:AudioManager){
  this.foley=new SurfaceFoleyEngine(g,a)
  this.space=new SpatialAmbienceEngine(g,a)
  this.music=new AdaptiveMusicEngine(a)
  const b=g.bus
  for(const id of ['honk','waterSplash','bowlingStrike','raceFinished','stuntFlip','achievementUnlocked','skinChanged','whisperPosted'] as const)b.on(id,()=>a.play(id))
  b.on('uiClick',open=>a.play('uiClick',1,open?1.08:.92))
  b.on('introLetterStamped',e=>a.play('stamp',1,pitch(stamps[e.index])))
  b.on('introTrucksLanded',()=>a.play('truck'))
  b.on('introRevealStarted',()=>a.play('reveal'))
  b.on('introPropPopped',e=>a.play('pop',.75,.75+e.distance/150))
  b.on('introCompleted',()=>a.loop('parchment',0))
  b.on('jump',()=>b.emit('vehicleJump',undefined))
  b.on('hydraulicsUsed',corner=>b.emit('vehicleHydraulics',{corner}))
  b.on('vehicleJump',()=>a.play('jump'))
  b.on('vehicleHydraulics',e=>a.play('hydraulicsUsed',1,.91+.06*e.corner))
  b.on('vehicleLanded',e=>a.play('landing',Math.min(1,.12+e.verticalSpeed/15)))
  b.on('vehicleBoostStart',()=>a.play('boostStart'))
  b.on('vehicleBoostEnd',()=>a.play('boostEnd'))
  b.on('physicsCollision',e=>this.impact(e))
  b.on('bowlingPinHit',e=>a.play('pin',Math.min(1,.25+e.impulse/7)))
  b.on('bowlingReset',()=>a.play('pinReset'))
  b.on('crateExploded',e=>a.play('crateExploded',1,1,e.position))
  b.on('raceCountdownTick',e=>a.play(e.step?'raceCountdown':'raceGo'))
  b.on('raceCheckpoint',n=>a.play('raceCheckpoint',1,pitch(scale[n-1]??0)))
  b.on('raceWrongWay',()=>a.play('wrongWay'))
  b.on('inspectOpened',()=>a.play('inspect'))
  b.on('inspectCycled',e=>a.play('inspect',.8,1+.1*e.direction))
  b.on('inspectClosed',()=>a.play('inspect',.82,.82))
  b.on('mapOpened',()=>a.play('mapOpen'))
  b.on('mapClosed',()=>a.play('mapClose'))
  b.on('fastTravel',()=>a.play('travel'))
  b.on('modalOpened',()=>a.play('uiClick'))
  b.on('modalClosed',()=>a.play('uiClick',1,.82))
 }
 private impact(e:Events['physicsCollision']){
  if(e.material==='pin'||this.g.inputs.mode==='start')return
  if(e.material==='crate'){this.a.play('collision',.55,.72,e.position);return}
  this.a.play(e.material,Math.min(1,.18+e.impulse/38),e.pitch??1,e.position)
 }
 cancel(){this.auditStart=-Infinity;this.timers.forEach(clearTimeout);this.timers=[]}
 audit(which:number){
  this.cancel()
  const cue=(ms:number,id:Sound,rate=1)=>this.timers.push(window.setTimeout(()=>this.a.play(id,1,rate),ms))
  if(which===0){
   this.auditStart=performance.now()+1450
   stamps.forEach((n,i)=>cue(140*i,'stamp',pitch(n)))
   cue(990,'truck');cue(1450,'reveal')
   for(let i=0;i<10;i++)cue(1520+i*140,'pop',.8+i*.09)
  }else if(which===1)for(let i=0;i<12;i++)cue(135*i,'plank')
  else if(which===2)(['wood','stone','block','pin','metal','crate'] as AudioMaterial[]).forEach((id,i)=>cue(510*i,id==='crate'?'crateExploded':id))
  else if(which===3)scale.forEach((n,i)=>cue(220*i,'raceCheckpoint',pitch(n)))
  else for(let i=0;i<4;i++)cue(i*115,'crateExploded')
 }
 update(dt:number){
  const {inputs,race,renderer,uniforms:u,bus}=this.g
  const mode=inputs.mode,a=this.a,m=a.mixer
  const modal=mode==='options'||mode==='whisper'||!!document.querySelector('dialog[open]:not(#atlas)')
  if(this.modal!==modal){this.modal=modal;bus.emit(modal?'modalOpened':'modalClosed',undefined)}
  const intro=!!renderer.arrival
  const state=intro?'intro':mode==='map'?'map':mode==='inspect'?'inspect':modal?'paused':race.state==='racing'?'race':'explore'
  this.foley.update(dt)
  if(!m||m.away)return
  const sample=(performance.now()-this.auditStart)/1450
  const testing=sample>=0&&sample<1
  const wave=testing?sample:(renderer.arrival?.uRevealRadius??160)/160
  m.update(state,Math.max(u.uSnow.value,.55*u.uRain.value),wave)
  a.loop('parchment',(intro||testing)&&wave>0?Math.sin(wave*Math.PI):0,.48+wave*4.8)
  this.space.update(dt)
  this.music.update(u.uDaylight.value,race.state==='racing')
  Object.assign(this.stats,{mix:state,surface:this.foley.surface,bridge:this.foley.bridge,river:this.space.river,voices:a.voices,music:this.music.state})
 }
}
