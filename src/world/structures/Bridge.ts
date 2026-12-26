import { BoxGeometry, Quaternion, Vector3 } from 'three'
import { ColliderDesc } from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'
import { deckHeight, random } from '../terrain/TerrainMath'
import { Structure, sides, bark, honey, grain, iron, rope, solid, lantern } from './Structure'

const across = new Vector3(1,0,0)
const along = new Vector3(0,0,1)
const cube = new BoxGeometry()
const plankColors = [0x8b5a3c,0x9e6b47,0x73472d,0xae774e]
const stones = [0x9c9b89,0x868978,0xafad97,0x889374,0x9da588]

function foundations(game: Game, frame: Structure) {
  const rng = random(1875)
  const granite = () => stones[Math.floor(rng()*stones.length)]
  for (const end of sides) {
    // End courses sink through the sculpted bank. The outer blocks return up the slope.
    for (let row=0;row<4;row++) {
      for (let col=-2;col<=2;col++) {
        frame.stone(col*1.47,.11+row*.65,7.93*end,1.47,.66,1.82,granite())
      }
    }
    solid(game,[0,.9,end*7.93],[7.35,2.94,1.82],undefined,'stone')
    for (const flank of sides) {
      const x = flank*3.31
      game.terrain.shadeGround(x,9.2*end,1.48,.78,3.34)
      for (let i=0;i<3;i++) {
        const z = (8.18+i*1.23)*end
        const cap = 3.3-i*.21
        frame.stone(x,cap-.59,z,1.03,.96,1.26,granite())
        frame.stone(x,cap,z,1.15,.26,1.29,0xb9b59c)
        solid(game,[x,cap-.53,z],[1.03,1.32,1.23],undefined,'stone')
      }
    }
  }

  for (const end of sides) {
    const z = end*4.5
    const head = deckHeight(z)-.86
    frame.box(0,head,z,6.38,.36,.58,grain)
    for (const flank of sides) {
      const x = flank*2.54
      frame.box(x,(head-3.2)/2,z,.47,head+3.2,.52,bark)
      solid(game,[x,(head-3.2)/2,z],[.47,head+3.2,.52])
      frame.stone(x,-.1,z,.95,.73,1,0x758471)
      frame.stone(x,.34,z,.76,.22,.81,0x969d83)
      for (const band of [.67,head-.31]) frame.box(x,band,z,.52,.14,.57,iron)
      for (const dir of sides) {
        frame.beam([x,head-1.74,z],[x,deckHeight(z+dir*1.9)-.6,z+dir*1.9],.27,grain)
      }
      frame.beam([x,.65,z+flank*.13],[-x,head,z+flank*.13],.22,grain)
      game.foam.add(x,z,.83)
    }
  }
}

function roadway(game: Game, frame: Structure) {
  const rng = random(20064)
  // Fit each board's slope to both arch samples. All joints share an opaque subfloor.
  for (let i=0;i<48;i++) {
    const z = -9 + i*.375
    const y = deckHeight(z)
    const rise = deckHeight(z+.375)-y
    const length = Math.hypot(.375,rise)
    const angle = new Quaternion().setFromAxisAngle(across,-Math.atan2(rise,.375))
    const center = new Vector3(0,y+rise*.5,z+.1875)
    frame.place(cube,bark,center.clone().add(new Vector3(0,-.192,0)),new Vector3(6.18,.16,length+.02),angle)
    const transition = i===0 || i===47
    // The two threshold planks run a few centimetres into the banks.
    const plankLength = length + (transition ? .043 : -.016+.011*(rng()-.5))
    if (!transition) angle.multiply(new Quaternion().setFromAxisAngle(along,.0046*(rng()-.5)))
    const offset = new Vector3(0,-.072+(transition ? 0 : .014*(rng()-.5)),0).applyQuaternion(angle)
    const color = plankColors[Math.floor(rng()*plankColors.length)]
    frame.place(cube,color,center.add(offset),new Vector3(6.4+.028*(rng()-.5),.144,plankLength),angle)
    for (const side of sides) {
      const head = new Vector3(2.56*side,.076,.045*(rng()-.5)).applyQuaternion(angle).add(center)
      frame.place(cube,iron,head,new Vector3(.057,.011,.057),angle)
    }
  }

  // A single welded ramp for the wheels, independent of the visible board seams.
  const points: number[] = []
  const indices: number[] = []
  for (let i=0;i<=72;i++) {
    const z = -9+i*.25
    const y = deckHeight(z)
    points.push(-3.2,y,z,3.2,y,z)
    const n = i*2
    if (i<72) indices.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  {const tagged=game.physics.world.createCollider(
    ColliderDesc.trimesh(new Float32Array(points),new Uint32Array(indices)).setFriction(.91)
  );game.physics.audioMaterial?.set(tagged.handle,'wood')}
}

function railings(game: Game, frame: Structure) {
  for (const flank of sides) {
    const x = flank*3.01
    for (let i=0;i<=8;i++) {
      const z = -9+i*2.25
      const y = deckHeight(z)
      const tall = i===1 || i===7
      const h = tall ? 3.44 : 1.32
      frame.box(x,y+h/2-.31,z,.29,h+.62,.3,grain)
      frame.box(x,y+h,z,.37,.106,.38,iron)
      frame.drum(x,y+h+.092,z,.06,.21,.12,0xb57338,4)
      for (const dy of [-.26,.24,h-.16]) frame.box(x,y+dy,z,.32,.104,.33,iron)
      for (const dy of [.43,.52,.61]) frame.box(x,y+dy,z,.31,.064,.32,rope)
      if (tall) lantern(game,frame,x,y+3.11,z,-flank)
      if (i===8) continue
      const rise = deckHeight(z+2.25)-y
      const angle = new Quaternion().setFromAxisAngle(across,-Math.atan2(rise,2.25))
      solid(game,[x,y+rise*.5+.54,z+1.125],[.32,1.3,Math.hypot(2.25,rise)+.03],angle)
      frame.beam([x,y+.53,z],[x,y+rise+.53,z+2.25],.105,grain,.14)
      frame.beam([x,y+1.06,z],[x,y+rise+1.06,z+2.25],.21,honey,.16)
      for (let k=0;k<3;k++) {
        const a = z+k*.75
        const b = a+.75
        frame.beam([x,deckHeight(a)+.085,a],[x,deckHeight(b)+.085,b],.29,honey,.21)
        for (const offset of [0,1.89]) {
          const sx = x-flank*(.42+offset)
          frame.beam([sx,deckHeight(a)-.44,a],[sx,deckHeight(b)-.44,b],.39,grain,.49)
        }
      }
    }
  }
}

export class Bridge {
  constructor(game: Game) {
    const frame = new Structure()
    foundations(game,frame)
    roadway(game,frame)
    railings(game,frame)
    frame.mesh(game,'Bridge • Alder crossing')
  }
}
