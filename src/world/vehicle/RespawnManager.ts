import {Vector3} from 'three'
import {lookout} from '../structures/LookoutSite'
import {getBridgeMask,getDriveableHeight,getTerrainHeight} from '../terrain/TerrainMath'
import type {PhysicalVehicle} from './PhysicalVehicle'

export const waypoints=[
  ['Landing Meadow',0,32,0],['Bridge South',0,14,0],['Bridge North',0,-14,Math.PI],
  ['Projects Plateau',0,-34,Math.PI],['Lab Clearing',-48,12,-2],
  ['East Basin',54,-3,0],['Coastal Pier',6,82,Math.PI],
  ['Contact',-29,52.6,0],['Welcome Court',7,17.5,-2.68],['Race Circuit',52,-45,-1.57],['Bowling Alley',36,7,0],
  [lookout.title,lookout.x,lookout.z,0],['Mill Farm',-28,-36,0]] as const
export class RespawnManager {
  readonly named=new Map<string,Vector3>()
  safe?:(p:Vector3)=>Vector3
  travel(name:string,yaw=0){
    const p=this.named.get(name)
    if(!p)return
    this.delay=this.flipped=0
    const dest=this.safe?.(p)??p
    this.car.teleport(dest.x,dest.x===p.x&&dest.z===p.z?p.y+1.2:getDriveableHeight(dest.x,dest.z)+1.2,dest.z,yaw)
  }
  private flipped=0
  private delay=0
  splash?: (position:Vector3)=>void
  constructor(private car:PhysicalVehicle){}
  reset(index?:number){
    const p=this.car.position
    const distance=([,x,z]:typeof waypoints[number])=>Math.hypot(x-p.x,z-p.z)
    const nearby=Math.hypot(p.x-lookout.x,p.z-lookout.z)<20?waypoints:waypoints.filter((_,i)=>i!==lookout.index)
    const [,x,z,yaw]=index===undefined?nearby.reduce((a,b)=>distance(a)<distance(b)?a:b):waypoints[index]
    this.delay=this.flipped=0
    const point=this.safe?.(new Vector3(x,0,z))??{x,z}
    this.car.teleport(point.x,getDriveableHeight(point.x,point.z)+1.2,point.z,yaw)
  }
  update(dt:number){
    const v=this.car,{x,y,z}=v.position
    if(this.delay>0){
      this.delay-=dt
      if(this.delay<=0)this.reset()
      return
    }
    if(y<-.55&&!getBridgeMask(x,z).onBridge&&getTerrainHeight(x,z)<-.4){
      this.splash?.(v.position)
      this.delay=.45
      return
    }
    if(y< -5||Math.max(Math.abs(x),Math.abs(z))>128){this.reset();return}
    this.flipped=v.up.y<.25&&v.speed<2?this.flipped+dt:0
    if(this.flipped>1.5){
      v.teleport(x,Math.max(y+.55,getDriveableHeight(x,z)+1.1),z,Math.atan2(-v.forward.x,-v.forward.z))
      v.body.applyImpulse({x:0,y:32,z:0},true)
      this.flipped=0
    }
  }
}
