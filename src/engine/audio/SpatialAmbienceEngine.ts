import {Vector3,MathUtils} from 'three'
import {getIslandSDF,getRiverSDF} from '../../world/terrain/TerrainMath'
import type {Game} from '../Game'
import type {AudioManager} from './AudioManager'
import {smooth} from './AudioMixer'

export class SunriseCue{
 private armed=false
 private previous?:number
 update(hour:number){
  const last=this.previous
  this.previous=hour
  // Rearm overnight, leaving a margin for scrubbing around dawn.
  if(hour>=18||hour<5.5||(hour<6&&(last===undefined||last>=7)))this.armed=true
  if(hour<6||hour>=18)return false
  const crow=this.armed&&hour<7
  this.armed=false
  return crow
 }
}

export class SpatialAmbienceEngine{
 private sunrise=new SunriseCue()
 river=0
 private bird=6
 private forward=new Vector3()
 private up=new Vector3()
 private water=new Vector3()
 private sea=new Vector3()
 private lamp=new Vector3()
 private song=new Vector3()
 private tap=0
 constructor(private game:Game,private a:AudioManager){}
 update(dt:number){
  const {camera,car,uniforms:u,settings,zones}=this.game
  const a=this.a,ctx=a.mixer!.ctx,l=ctx.listener,t=ctx.currentTime
  const cam=camera.instance,{x,z}=car.position
  cam.getWorldDirection(this.forward)
  this.up.set(0,1,0).applyQuaternion(cam.quaternion)
  if(l.positionX){
   const xyz=(p:Vector3,X:AudioParam,Y:AudioParam,Z:AudioParam)=>{
    smooth(X,p.x,t,.03);smooth(Y,p.y,t,.03);smooth(Z,p.z,t,.03)
   }
   xyz(cam.position,l.positionX,l.positionY,l.positionZ)
   xyz(this.forward,l.forwardX,l.forwardY,l.forwardZ)
   xyz(this.up,l.upX,l.upY,l.upZ)
  }
  const shore=(fn:typeof getRiverSDF,pos:Vector3)=>{
   const d=fn(x,z)
   pos.set(fn(x+.5,z)-fn(x-.5,z),0,fn(x,z+.5)-fn(x,z-.5)).normalize().multiplyScalar(-d)
   pos.x+=x;pos.z+=z
   return d
  }
  // Once over the water, follow the current beneath the pickup instead
  // of jumping between opposite banks at the channel centre.
  const bank=shore(getRiverSDF,this.water)
  if(bank<0)this.water.set(x,0,z)
  const distance=Math.hypot(Math.max(0,bank),Math.max(0,car.position.y-5))
  this.river=(1-MathUtils.smoothstep(distance,1,23))**1.75
  const coast=1-MathUtils.smoothstep(Math.abs(shore(getIslandSDF,this.sea)),2,36)
  const day=u.uDaylight.value,rain=u.uRain.value,snow=u.uSnow.value,wind=Math.min(1,u.uWindStrength.value)
  const clear=Math.max(0,1-snow-rain)
  a.loop('river',this.river,1,this.water)
  a.loop('surf',coast,.8+.25*Math.sin(t*.83),this.sea)
  a.loop('aurora',u.uAurora.value,.9+.13*Math.sin(t*.38))
  a.loop('wind',(.44+.52*wind)*clear,.7+wind)
  a.loop('rain',rain);a.loop('snow',snow,.78+wind)
  this.tap-=dt
  if(rain>.02&&this.tap<=0){this.tap=.04+Math.random()*.15;this.roof=Math.random()}
  a.loop('roof',rain*this.roof,1+this.roof)
  a.loop('crickets',(1-day)*clear*(.65+.34*Math.sin(t*5)))
  this.lamp.set(x<0?-3:3,5,z<-20?-33:z<0?-7:7)
  a.loop('lamp',(1-day)*Math.max(0,1-car.position.distanceTo(this.lamp)/9),1,this.lamp)
  a.loop('lab',zones.current?.name==='Lab'?1:0)
  a.loop('flag',a.director.foley.surface==='asphalt'||this.game.race.active?1:0)
  if(this.sunrise.update(settings.hour)){
   a.play('rooster')
   this.bird=4
  }
  this.bird-=dt
  if(this.bird<=0){
   this.bird=5+Math.random()*6
   if(day>.45&&clear>.9&&u.uCloudCover.value<.35&&coast<.7){
    const woods=this.game.trees.positions.filter(p=>p.distanceToSquared(car.position)<625)
    if(!woods.length)return
    this.song.copy(woods[Math.floor(Math.random()*woods.length)])
    this.song.y+=5
    a.play('bird',.85,1,this.song)
   }
  }
 }
 private roof=0
}
