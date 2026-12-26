import {MathUtils} from 'three'
import {getBridgeMask,getSurfaceWeights,getTerrainHeight,getDriveableHeight} from '../../world/terrain/TerrainMath'
import {road} from '../../world/minigames/Layout'
import type {Game} from '../Game'
import type {AudioManager} from './AudioManager'
export class SurfaceFoleyEngine{
 surface='grass'
 bridge=false
 private distance=0
 private revision=-1
 private lastX=0
 private lastZ=0
 private airborne=0
 private fall=0
 private boost=false
 private gear=0
 private dip=0
 constructor(private g:Game,private a:AudioManager){}
 update(dt:number){
  const {car:c,bus,settings,inputs}=this.g,a=this.a,{x,y,z}=c.position
  const speed=c.speed,v=Math.min(1,speed/22),touch=c.grounded>0
  const moved=Math.hypot(x-this.lastX,z-this.lastZ)
  this.lastX=x;this.lastZ=z
  if(this.revision!==c.revision){
   this.revision=c.revision;this.fall=this.airborne=this.distance=0
   this.bridge=false
  }
  const bridge=getBridgeMask(x,z).onBridge
  const weights=getSurfaceWeights(x,z),snow=settings.snowAmount
  const asphalt=road.some(p=>(p.x-x)**2+(p.z-z)**2<23.04)
  const water=!bridge&&getDriveableHeight(x,z)<.22&&getTerrainHeight(x,z)<.22
  const dirt=Math.min(1,weights.sand+weights.path+weights.mud+weights.rock)
  this.surface=bridge?'wood':water?'water':snow>.35?'snow':asphalt?'asphalt':dirt>.48?'dirt':'grass'
  if(bridge&&this.bridge&&touch&&speed>1.2&&moved<3){
   this.distance+=moved
   while(this.distance>=.85){this.distance-=.85;a.play('plank',.28+.72*v)}
  }else this.distance=0
  this.bridge=bridge
  const roll=touch?Math.sqrt(v):0
  const frost=Math.min(1,snow/.55)
  const dry=bridge||water?0:roll*(1-frost)
  a.loop('grass',asphalt?0:dry*(1-dirt),.7+v)
  a.loop('gravel',asphalt?0:dry*dirt,.8+v)
  a.loop('asphalt',asphalt?dry:0,.72+v)
  a.loop('ice',water||bridge?0:roll*frost,.8+v)
  a.loop('spray',water?roll:0,.8+v)
  const slip=Math.abs(c.velocity.x*c.forward.z-c.velocity.z*c.forward.x)
  a.loop('skid',roll*Math.min(1,slip*.15+(c.drifting?.65:0))*(asphalt?1:.3),.88+.42*v)
  const gear=speed>17?2:speed>9?1:0
  if(gear>this.gear)this.dip=.28
  this.gear=gear;this.dip=Math.max(0,this.dip-dt)
  // Ignore suspension jitter at rest. Keep the engine audible when coasting.
  const motion=MathUtils.smoothstep(speed,.12,1.1)
  const load=Math.max(inputs.state.throttle,inputs.state.reverse??0)
  a.loop('engine',motion*(.44+.56*v),.78+speed*.084+load*.14-gear*.17-this.dip)
  if(this.boost!==c.boosting){
   this.boost=c.boosting
   if(this.boost)bus.emit('boostStart',undefined)
   bus.emit(this.boost?'vehicleBoostStart':'vehicleBoostEnd',undefined)
  }
  a.loop('turbo',this.boost?.68*motion:0,.65+v)
  const height=Math.max(0,y-getDriveableHeight(x,z))
  a.loop('air',touch?0:Math.min(1,height/9),.8+v)
  if(!touch){
   if(!this.airborne)bus.emit('vehicleAirborne',{height})
   this.airborne+=dt;this.fall=Math.max(this.fall,-c.velocity.y)
  }else{
   if(inputs.mode!=='start'&&this.airborne>.1&&this.fall>.45)bus.emit('vehicleLanded',{verticalSpeed:this.fall,surface:this.surface})
   this.airborne=this.fall=0
   const compression=Math.max(...c.wheels.map(w=>w.contact?(w.previous-w.length)*60:0))
   if(compression>1.2&&speed>1)a.play('suspension',Math.min(1,compression*.18))
  }
 }
}
