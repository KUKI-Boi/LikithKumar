import * as T from 'three'
import type {Game} from '../../engine/Game'
import {getBridgeMask} from '../terrain/TerrainMath'

export class TireTracks {
  constructor(game:Game){
    const geometry=new T.PlaneGeometry(.32,.59).rotateX(-Math.PI/2)
    const opacity=new T.InstancedBufferAttribute(new Float32Array(600),1)
    geometry.setAttribute('fade',opacity)
    const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
    material.onBeforeCompile=s=>{
      s.vertexShader='attribute float fade; varying vec2 tread; varying float strength;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstrength=fade; tread=uv;')
      s.fragmentShader='varying vec2 tread; varying float strength;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat groove=fract(tread.y*3.+abs(tread.x-.5)*.78); diffuseColor.a *= strength*(.38+.62*smoothstep(.12,.31,groove))*(1.-smoothstep(.44,.5,abs(tread.x-.5)));')
    }
    const tracks=new T.InstancedMesh(geometry,material,600)
    tracks.frustumCulled=false
    tracks.name='Tire tracks'
    game.scene.add(tracks)
    const last=game.car.wheels.map(()=>new T.Vector3())
    const stamp=new T.Object3D(),basis=new T.Matrix4(),right=new T.Vector3(),forward=new T.Vector3(),color=new T.Color()
    let cursor=0
    game.ticker.add(10,dt=>{
      const v=game.car
      tracks.count=game.settings.quality==='High'?600:220
      for(let i=0;i<600;i++)opacity.setX(i,Math.max(0,opacity.getX(i)-dt*.075))
      opacity.needsUpdate=true
      v.wheels.forEach((w,i)=>{
        const skid=v.drifting||v.braking&&v.speed>3
        if(!w.contact||v.speed<.4||i<2&&!skid||w.point.distanceTo(last[i])<.35)return
        const spacing=w.point.distanceTo(last[i])
        last[i].copy(w.point)
        if(w.point.y<0)return
        const id=cursor++%tracks.count
        const bridge=getBridgeMask(w.point.x,w.point.z)
        stamp.position.copy(w.point)
        if(bridge.onBridge)stamp.position.y=bridge.deckHeight+.014
        stamp.position.addScaledVector(w.normal,.03)
        right.crossVectors(v.forward,w.normal).normalize()
        forward.crossVectors(right,w.normal)
        stamp.quaternion.setFromRotationMatrix(basis.makeBasis(right,w.normal,forward))
        stamp.scale.z=spacing<1.7?Math.max(1,spacing/.55):1
        stamp.updateMatrix()
        tracks.setMatrixAt(id,stamp.matrix)
        const snow=game.settings.snowAmount>.2
        const mud=w.surface.mud>.24||(!bridge.onBridge&&w.surface.path>.28&&game.uniforms.uWetness?.value>.35)
        const sand=w.surface.sand>.25
        color.setHex(snow?0x6086a4:mud?0x321c10:sand?0x986036:skid?0x211f22:w.surface.grass>.55?0x496021:0x613519)
        tracks.setColorAt(id,color)
        opacity.setX(id,snow||mud||sand?.68:skid?.66:.29)
        tracks.instanceMatrix.needsUpdate=true
        tracks.instanceColor!.needsUpdate=true
      })
    })
  }
}
