import * as T from 'three'
import { ColliderDesc } from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'
import { getTerrainHeight } from '../terrain/TerrainMath'
import { Structure, solid, grain, honey, iron, bark, rope, windowGlass, type Point, sides } from './Structure'

const disc = new T.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2)
function axle(m: Structure, z: number, radius: number, length: number, color: number) {
  m.place(disc,color,new T.Vector3(0,0,z),new T.Vector3(radius,radius,length))
}

export const windmillSite = { x: -37, z: -45 }
export const waterwheelSite = { x: -9.5, z: 3.75 }

function windmill(game: Game) {
  const tower = new Structure()
  const { x, z } = windmillSite
  const y = getTerrainHeight(x,z)
  tower.drum(0,0,0,2.44,2.65,2,0x867360,12)
  tower.drum(0,4.6,0,1.62,2.44,7.4,0xffe4b7,12)
  for (const [h,r] of [[1,2.49],[3.3,2.24],[8.15,1.79]]) {
    tower.drum(0,h,0,r,r,.22,bark,12)
  }
  tower.drum(0,8.45,0,2.1,2.18,.42,grain,12)
  for (let i=0;i<4;i++) {
    const r = 2.25-i*.51
    tower.drum(0,8.9+i*.44,0,r-.59,r,.52,i%2 ? 0xc53e29 : 0xa83020,12)
  }
  tower.drum(0,10.54,0,.03,.22,.7,rope)
  tower.box(0,1.27,2.35,1.68,2.64,.39,bark)
  for (let i=-2;i<=2;i++) tower.box(i*.26,1.16,2.56,.244,2.29,.09,honey)
  for (const h of [.4,1.98]) tower.box(0,h,2.64,1.34,.14,.1,grain)
  tower.box(.44,1.15,2.68,.14,.14,.11,rope)
  tower.stone(0,.05,2.72,1.94,.28,.88,0xbda487)
  for (let i=0;i<6;i++) {
    const a = i*Math.PI/3
    function trim(u:number,h:number,r:number,w:number,height:number,d:number,color:number) {
      tower.box(Math.cos(a)*u+Math.sin(a)*r,h,Math.cos(a)*r-Math.sin(a)*u,w,height,d,color,a)
    }
    trim(0,5,1.95,1,1.54,.41,bark)
    trim(0,5,2.16,.72,1.2,.06,windowGlass)
    trim(0,5,2.21,.08,1.25,.06,grain)
    trim(0,5,2.21,.8,.08,.06,grain)
    trim(0,4.23,2.12,1.25,.14,.42,honey)
    for (const s of sides) trim(.68*s,5,2,.35,1.4,.16,0x277975)
  }
  const base = tower.mesh(game,'Northwest windmill')
  base.position.set(x,y,z)
  base.rotation.y = .12
  const wall = game.physics.world.createCollider(ColliderDesc.cylinder(4.5,2.42).setTranslation(x,y+3.8,z))
  game.physics.audioMaterial?.set(wall.handle,'stone')
  game.terrain.shadeGround(x,z,4,.48)

  const frame = new Structure()
  axle(frame,-.55,.26,1.7,iron)
  axle(frame,0,.5,.5,grain)
  axle(frame,.29,.36,.14,iron)
  axle(frame,.41,.19,.15,rope)
  for (let i=0;i<4;i++) {
    const a = i*Math.PI/2
    const p = (r:number,w:number,d=0):Point => [r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a),d]
    frame.beam(p(0,0),p(5.95,0),.2,bark)
    frame.beam(p(1.52,1.16),p(5.95,1.16),.1,grain)
    frame.beam(p(1.52,.58),p(5.95,.58),.06,honey)
    frame.beam(p(1.55,.58,-.07),p(4.84,.58,-.07),1.14,0xffefc8,.035)
    for (let j=0;j<=8;j++) {
      const r = 1.54+j*.55
      frame.beam(p(r,0,.04),p(r,1.2,.04),.077,j%8 ? honey : bark)
    }
  }
  const rotor = frame.mesh(game,'Linen sails')
  base.add(rotor)
  rotor.position.set(0,7.96,2.61)
  rotor.rotation.z = .65
  return rotor
}

function waterwheel(game: Game) {
  const stand = new Structure(), wheel = new Structure()
  const count = 24, step = 2*Math.PI/count
  for (const side of sides) {
    const depth = side*1.24
    for (const s of sides) {
      stand.beam([s*1.9,-4.6,depth],[s*.22,.06,depth],.29,grain)
      stand.box(s*1.64,-3.4,depth,.39,2.64,.39,bark)
      stand.box(s*1.64,-2.25,depth,.44,.16,.44,iron)
    }
    stand.box(0,-2.41,depth,3.82,.24,.3,honey)
    stand.box(0,-.32,depth,1.6,.32,.44,bark)
    stand.box(0,0,depth,.77,.58,.42,iron)
    axle(wheel,side*.72,.5,.34,grain)
    axle(wheel,side*.94,.34,.14,iron)
    axle(wheel,side*1.55,.18,.18,rope)
    for (let i=0;i<count;i++) {
      const p = (j:number,r:number):Point => [r*Math.cos(j*step),r*Math.sin(j*step),side*.73]
      if (i%2===0) wheel.beam(p(i,.22),p(i,2.94),.155,honey)
      for (const r of [2.43,2.94]) wheel.beam(p(i,r),p(i+1,r),.155,grain)
      if (side===1) {
        const [x,y] = p(i,2.76)
        wheel.place(plank,i%2 ? honey : rope,new T.Vector3(x,y,0),new T.Vector3(.56,.11,1.49),
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),i*step))
      }
    }
  }
  axle(wheel,0,.22,3.1,bark)
  const base = stand.mesh(game,'River trestles')
  base.position.set(waterwheelSite.x,2.6,waterwheelSite.z)
  base.rotation.y = -.16
  const rotor = wheel.mesh(game,'Oak paddle wheel')
  base.add(rotor)
  solid(game,base.position.toArray(),[5.8,5.6,1.9],base.quaternion)
  return rotor
}

const plank = new T.BoxGeometry()

export class Mills {
  constructor(game:Game) {
    const sails = windmill(game), paddles = waterwheel(game)
    let speed = 0
    game.ticker.add(8,dt=>{
      speed = T.MathUtils.damp(speed,.42*game.uniforms.uWindStrength.value,1.1,dt)
      sails.rotation.z -= dt*speed
      paddles.rotation.z += dt*.32
    })
  }
}
