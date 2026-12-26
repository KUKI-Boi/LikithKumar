import {fireballs} from '../minigames/Fireballs'
import {exhaust} from './VehicleConfig'
import * as T from 'three'
import {getTerrainHeight} from '../terrain/TerrainMath'
import type {Game} from '../../engine/Game'

export class VehicleParticles {
  constructor(game:Game){
    const pool=Array.from({length:320},()=>({p:new T.Vector3(),velocity:new T.Vector3(),color:new T.Color(),life:0,size:0,fire:false,gravity:0}))
    const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,opacity:.73,depthWrite:false}),pool.length)
    mesh.frustumCulled=false
    mesh.name='Spray, smoke and dust'
    game.scene.add(mesh)
    const obj=new T.Object3D(),v=game.car,origin=new T.Vector3(),flame=new T.Color(0x3eeaff)
    let cursor=0,timer=0
    function emit(p:T.Vector3,color:number,size:number,kind='dust'){
      const item=pool[cursor++%(game.settings.quality==='High'?pool.length:120)],water=kind==='water'
      item.p.copy(p)
      item.fire=kind==='fire'
      item.color.setHex(color)
      item.size=size
      item.life=1
      item.gravity=water?-16:item.fire?0:1
      item.velocity.set(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(water?8:1.7)
      if(item.fire)item.velocity.addScaledVector(v.forward,-6)
      if(kind==='steam')item.velocity.multiplyScalar(.36).addScaledVector(v.forward,-1.65)
    }
    fireballs(game)
    game.bus.on('crateExploded',({position:p})=>{
      for(let i=0;i<20;i++){
        emit(p,i%3?0xff9614:0x311d22,.055+Math.random()*.12,'water')
        const index=(cursor-1)%(game.settings.quality==='High'?pool.length:120)
        pool[index].velocity.multiplyScalar(1.7)
      }
    })
    game.bus.on('bowlingStrike',p=>{
      for(let i=0;i<115;i++)emit(p,[0xfe542b,0x49efdb,0xffea77][i%3],.14,'water')
    })
    game.bus.on('raceCheckpoint',()=>{for(let i=0;i<32;i++)emit(v.position,0x4cfcea,.18,'water')})
    v.recovery.splash=p=>{
      game.bus.emit('waterSplash',undefined)
      origin.set(p.x,.12,p.z)
      for(let i=0;i<95;i++)emit(origin,i%3?0x5ce1d6:0xffffff,.09+Math.random()*.23,'water')
    }
    game.ticker.add(10,dt=>{
      timer+=dt
      if(timer>(game.settings.quality==='High'?.032:.075)){
        timer=0
        const cold=Math.max(game.uniforms.uSnow?.value??0,game.settings.snowAmount??0,(1-game.uniforms.uDaylight.value)*.48)
        if(cold>.12&&v.speed>.4&&!v.boosting&&Math.random()<cold*.65){
          origin.set(...exhaust).applyQuaternion(v.rotation).add(v.position)
          emit(origin,0xdce8ee,.08+.1*cold,'steam')
        }
        for(let i=2;i<4;i++){
          const w=v.wheels[i]
          if(v.boosting&&i===3){
            origin.set(...exhaust).applyQuaternion(v.rotation).add(v.position)
            emit(origin,0xff8028,.21,'fire')
          }
          if(!w.contact||v.speed<2)continue
          if(w.point.y<.35&&w.point.y>-.85)emit(w.point,0xbdfcff,.14,'water')
          else if(v.drifting||Math.abs(v.speed-Math.abs(v.signedSpeed))>1.8)emit(w.point,0xeeeae5,.38)
          else if(v.speed>6&&w.surface.path+w.surface.sand>.35&&Math.abs(w.point.y-getTerrainHeight(w.point.x,w.point.z))<.08)emit(w.point,0xe7c18a,.22)
        }
      }
      let count=0
      for(const item of pool){
        if(item.life<=0)continue
        item.life=Math.max(0,item.life-dt*(item.fire?5:1.1))
        item.velocity.y+=dt*item.gravity
        item.p.addScaledVector(item.velocity,dt)
        obj.position.copy(item.p)
        obj.scale.setScalar(item.size*item.life)
        obj.updateMatrix()
        if(item.fire)item.color.lerp(flame,dt*14)
        mesh.setMatrixAt(count,obj.matrix)
        mesh.setColorAt(count++,item.color)
      }
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    })
  }
}

