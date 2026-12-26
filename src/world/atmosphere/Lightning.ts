import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Game} from '../../engine/Game'
import {getTerrainHeight} from '../terrain/TerrainMath'

const paleBlue = new T.Color(0xc3d9ff)
const up = new T.Vector3(0,1,0)
const between = (min:number,max:number) => T.MathUtils.randFloat(min,max)

// A tapered polyline with independently branching paths, generated per strike.
function branch(start:T.Vector3,end:T.Vector3,steps:number,jitter:number){
  const points=[start.clone()]
  for(let i=1;i<steps;i++){
    const p=start.clone().lerp(end,i/steps)
    p.x+=between(-jitter,jitter)
    p.z+=between(-jitter,jitter)
    points.push(p)
  }
  points.push(end.clone())
  return points
}
function boltGeometry(paths:T.Vector3[][],scale=1){
  const pieces:T.BufferGeometry[]=[]
  for(const [index,path] of paths.entries()){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const direction=b.clone().sub(a)
      const width=(index===0?.14:.065)*(1-.56*i/path.length)*scale
      const segment=new T.CylinderGeometry(width*.8,width,direction.length()+width,6,1)
      segment.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,direction.normalize()))
      const center=a.clone().lerp(b,.5)
      segment.translate(center.x,center.y,center.z)
      pieces.push(segment)
    }
  }
  const geometry=mergeGeometries(pieces)!
  pieces.forEach(piece=>piece.dispose())
  return geometry
}

export class Lightning{
  constructor(game:Game){
    const {uniforms:u}=game
    const core=new T.MeshBasicMaterial({color:0xf5f8ff,transparent:true,depthWrite:false,toneMapped:false})
    const glow=new T.MeshBasicMaterial({color:0x80aaff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
    const halo=new T.MeshBasicMaterial({color:0x9cb8ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
    const bolt=new T.Group()
    bolt.name='Storm lightning'
    bolt.visible=false
    const ambient=new T.HemisphereLight(0xc0d6ff,0x7791bd,0)
    ambient.name='Island flash'
    const flash=new T.PointLight(0xb9d1ff,0,90,1.25)
    flash.castShadow=false
    game.scene.add(bolt,ambient,flash)
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const strike=new T.Vector3()
    const forward=new T.Vector3()
    const right=new T.Vector3()
    let until=between(4,8),age=Infinity,thunderAt=Infinity,distance=0

    function strikeOnce(){
      const camera=game.camera.instance
      camera.getWorldDirection(forward)
      forward.y=0
      if(forward.lengthSq()<.001)forward.set(0,0,-1)
      forward.normalize()
      right.crossVectors(forward,up).normalize()
      strike.copy(game.car.position).addScaledVector(forward,between(12,26))
        .addScaledVector(right,between(-14,14))
      strike.y=Math.max(.2,getTerrainHeight(strike.x,strike.z))+.08
      distance=strike.distanceTo(game.car.position)
      const top=strike.clone().add(new T.Vector3(between(-6,6),between(32,47),between(-6,6)))
      const trunk=branch(top,strike,19,1.45)
      const paths=[trunk]
      for(let i=0;i<6;i++){
        const origin=trunk[2+i*2]
        const side=i%2===0?-1:1
        const end=origin.clone().addScaledVector(right,side*between(3,9))
        end.addScaledVector(forward,between(-3,3))
        end.y=Math.max(strike.y+1,origin.y-between(4,10))
        const fork=branch(origin,end,5,.8)
        paths.push(fork)
        if(i%2===0){
          const twigEnd=fork[2].clone().addScaledVector(right,side*between(2,4))
          twigEnd.y-=between(2,4)
          paths.push(branch(fork[2],twigEnd,3,.5))
        }
      }
      for(const child of [...bolt.children]){
        (child as T.Mesh).geometry.dispose()
        bolt.remove(child)
      }
      bolt.add(new T.Mesh(boltGeometry(paths),core))
      // Wider, translucent shells supply a soft blue fringe around the white core.
      for(const [factor,material] of [[2.6,glow],[5,halo]] as const){
        const mesh=new T.Mesh(boltGeometry(paths,factor),material)
        bolt.add(mesh)
      }
      flash.position.copy(strike).add(new T.Vector3(0,9,0))
      age=0
      thunderAt=T.MathUtils.clamp(.6+distance*.035,.8,2.2)
      until=between(8,19)
    }

    game.ticker.add(8,dt=>{
      age+=dt
      const raining=u.uRain.value>.42&&game.settings.weather==='Rain'
      if(raining&&!game.camera.welcoming&&game.inputs.mode==='drive'){
        until-=dt
        if(until<=0)strikeOnce()
      }else if(!raining){
        until=Math.max(until,3)
      }
      if(age>=thunderAt&&Number.isFinite(thunderAt)){
        thunderAt=Infinity
        game.audio.play('thunder',T.MathUtils.clamp(1.15-distance*.012,.56,1),1,strike)
      }
      const pulse=age<.11?1-age*.8:Math.max(0,1-(age-.11)/.35)*.62
      const afterglow=Math.max(0,1-age/.65)
      bolt.visible=age<.46
      core.opacity=pulse
      glow.opacity=.24*pulse
      halo.opacity=.08*pulse
      const strength=reduced?.18:1.65
      ambient.intensity=(reduced?afterglow:pulse*.65+afterglow*.35)*strength
      flash.intensity=afterglow*(reduced?30:95)
      u.uHorizon.value.lerp(paleBlue,afterglow*strength*.36)
      u.uZenith.value.lerp(paleBlue,afterglow*strength*.42)
      u.uWaterTint.value.lerp(paleBlue,afterglow*strength*.25)
      if(game.scene.fog instanceof T.Fog)game.scene.fog.color.copy(u.uHorizon.value)
    })
  }
}
