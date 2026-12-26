import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import type {Game} from '../../engine/Game'
import {ramps} from './Layout'
import {Structure,iron,type Point} from '../structures/Structure'
import {getTerrainHeight} from '../terrain/TerrainMath'
export class StuntRamps{
 constructor(game:Game){
  const m=new Structure()
  for(const {x,z,length,rise,dir} of ramps){
   const vertices:number[]=[],indices:number[]=[]
   function point(i:number,s:number):Point{
    const t=i/24,b=z+dir*t*length
    return [x+s,getTerrainHeight(x+s,b)+rise*t*t-.025,b]
   }
   for(let i=0;i<=24;i++){
    vertices.push(...point(i,-3),...point(i,3))
    if(!i)continue
    const j=i*2
    indices.push(j-2,j,j-1,j-1,j,j+1)
    m.quad(i%2?0xb96c34:0xd59250,point(i-1,-3),point(i-1,3),point(i,3),point(i,-3))
    for(const s of [-1,1]){
     const a=point(i,s*3)
     m.beam(point(i-1,s*3),a,.14,iron)
     if(i%4===0)m.beam(a,[a[0],a[1]-rise*(i/24)**2-.1,a[2]],.22,iron)
    }
   }
   for(let j=0;j<12;j++)m.beam(point(22,j*.5-2.8),point(24,j*.5-2.45),.43,j%2?0xffbd22:iron)
   for(let i=9;i<=18;i+=3)for(const s of [-1,1])m.beam(point(i,s*1.33),point(i+2,0),.15,0xffedac)
   {const tagged=game.physics.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(indices)).setFriction(.45));game.physics.audioMaterial?.set(tagged.handle,'wood')}
  }
  m.mesh(game,'Island kickers')
  let queued=0,buffer=0,cooldown=0,rotated=0,flipping=0,revision=0
  const car=game.car
  game.ticker.add(5,dt=>{
   if(revision!==car.revision){revision=car.revision;cooldown=flipping=queued=buffer=0}
   const {x,y,z}=car.position,body=car.body
   cooldown-=dt
   for(const r of ramps){
    const along=(z-r.z)*r.dir
    if(cooldown>0||Math.abs(x-r.x)>3||along<r.length-1.2||along>r.length+.8||car.velocity.z*r.dir<6||Math.abs(y-getTerrainHeight(x,z)-r.rise) > 2)continue
    const v=body.linvel(),mega=r===ramps[0]
    const lift=mega?(game.inputs.state.boost?19:16):r.rise*3.8
    body.setLinvel({x:v.x,y:Math.max(v.y,lift),z:r.dir*Math.min(mega?12:19,Math.abs(v.z))},true)
    cooldown=1
   }
   // Q/E request one pitch revolution. Stop torque at level attitude.
   if(game.inputs.state.flip){queued=game.inputs.state.flip;buffer=.45}
   buffer-=dt
   if(car.grounded){flipping=0;return}
   if(!flipping&&buffer>0&&y-getTerrainHeight(x,z)>2){
    flipping=queued;buffer=0
    rotated=Math.atan2(car.forward.y,car.up.y)*flipping
   }
   if(!flipping)return
   const axis=new T.Vector3(1,0,0).applyQuaternion(car.rotation)
   rotated+=axis.dot(body.angvel())*dt*flipping
   if(rotated>=Math.PI*2-.06)flipping=0
   body.setAngvel(axis.multiplyScalar(4.8*flipping),true)
  })
 }
}
