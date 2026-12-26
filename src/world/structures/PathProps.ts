import {reserved} from '../../data/portfolio'
import { Quaternion, Vector3 } from 'three'
import { ColliderDesc } from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'
import { getPathSDF, getTerrainHeight, random, steppingStones } from '../terrain/TerrainMath'
import { Structure, sides, grain, honey, iron, rope, solid, type Point } from './Structure'

type Location = [number,number]

function ford(game: Game, model: Structure) {
  const slate = [0x777d78,0x8b897d,0x808978,0x848373]
  const moss = [0x8a9a52,0x92a565,0x96ac69,0x7d9458]
  for (const {x,z,base:y,cap,radius:r,sides:n,tint:k} of steppingStones) {
    model.drum(x,(cap+y-.08)/2,z,r,r+.09,cap-y-.08,slate[k],n)
    model.drum(x,cap-.04,z,r-.084,r,.08,moss[k],n)
    model.drum(x+.064,cap+.008,z,r*.67,r*.77,.021,0xadae90,n)
    {const tagged=game.physics.world.createCollider(
      ColliderDesc.cylinder((cap-y)/2,r).setTranslation(x,(cap+y)/2,z)
    );game.physics.audioMaterial?.set(tagged.handle,'wood')}
    game.foam.add(x,z,r)
  }
}

function fence(game: Game, model: Structure, points: Location[]) {
  const zAxis = new Vector3(0,0,1)
  points.forEach(([x,z],i) => {
    const y = getTerrainHeight(x,z)
    game.terrain.shadeGround(x,z,.72,.62)
    model.box(x,y+.45,z,.21,1.42,.2,grain)
    model.box(x,y+1.09,z,.23,.085,.22,iron)
    model.box(x,y+1.17,z,.23,.078,.22,honey)
    for (const dy of [.6,.662]) model.box(x,y+dy,z,.236,.045,.22,rope)
    if (!i) return
    const [px,pz] = points[i-1]
    const py = getTerrainHeight(px,pz)
    for (const dy of [.39,.87]) model.beam([px,py+dy,pz],[x,y+dy,z],.12,honey,.154)
    const span = new Vector3(x-px,y-py,z-pz)
    const length = span.length()
    const q = new Quaternion().setFromUnitVectors(zAxis,span.normalize())
    solid(game,[(x+px)/2,(y+py)/2+.54,(z+pz)/2],[.21,1.15,length+.17],q)
  })
}

function sign(game: Game, model: Structure, x: number, z: number, yaw: number) {
  const base = getTerrainHeight(x,z)
  game.terrain.shadeGround(x,z,.94,.67)
  model.box(x,base+1.09,z,.21,2.68,.22,grain)
  model.stone(x,base+.12,z,.43,.4,.43,0x93927b)
  model.box(x,base+2.29,z,.243,.1,.245,iron)
  model.drum(x,base+2.46,z,.034,.176,.16,0xb57636,4)
  solid(game,[x,base+1.15,z],[.32,2.4,.32])
  // Extrude each blank arrow in its own horizontal direction.
  for (const dir of sides) {
    const y = base + 1.68 + .26*dir
    const angle = yaw+.28*dir
    const c = Math.cos(angle), s = Math.sin(angle)
    const p = (u: number, v: number, w: number): Point =>
      [x+dir*u*c+w*s,y+v,z-dir*u*s+w*c]
    const wood = dir===1 ? 0xc98b4d : 0xa96d3e
    model.box(...p(.14,0,.155),1.56,.374,.14,wood,angle)
    for (const face of [.085,.225]) model.triangle(wood,p(.92,-.187,face),p(.92,.187,face),p(1.25,0,face))
    for (const h of [-.187,.187]) {
      model.quad(wood,p(.92,h,.085),p(.92,h,.225),p(1.25,0,.225),p(1.25,0,.085))
    }
    model.box(...p(-.49,0,.155),.092,.386,.157,dir===1 ? 0xf0dc9f : 0x389087,angle)
    for (const v of [-.086,.086]) model.box(...p(0,v,.226),.052,.052,.032,iron,angle)
  }
}

function milestones(model: Structure) {
  const rng = random(4212)
  const used: Location[] = []
  for (let i=0;i<1800 && used.length<34;i++) {
    const x = rng()*108-52
    const z = rng()*107-37
    const shoulder = getPathSDF(x,z)
    if (shoulder<.21 || shoulder>.94 || Math.abs(z)<11) continue
    if (Math.abs(x)<5 && Math.abs(z)<25) continue
    if (reserved(x,z))continue
    if (used.some(([px,pz]) => Math.hypot(x-px,z-pz)<5.5)) continue
    used.push([x,z])
    const y = getTerrainHeight(x,z)
    const h = .45+rng()*.46
    const color = rng()<.55 ? 0xb6aa90 : 0x9f9d86
    model.stone(x,y+h/2-.12,z,.38,h+.24,.34,color)
    model.stone(x,y+h+.01,z,.414,.12,.36,0xd5cdb6)
    model.box(x,y+h-.129,z,.387,.069,.346,0xd06a43)
  }
}

export class PathProps {
  constructor(game: Game) {
    const props = new Structure()
    ford(game,props)
    for (const side of sides) {
      for (const end of sides) fence(game,props,[
        [side*3.32,end*11.61],[side*3.48,end*14.12],
        [side*3.71,end*16.54],[side*3.62,end*19.03],
      ])
    }
    fence(game,props,[[-78,-62],[-76,-64],[-74,-66],[-73,-67]])
    fence(game,props,[[-67,-73],[-65,-75],[-63,-77]])
    fence(game,props,[[47,92],[49.5,90.5],[52,89],[54.5,87.5],[57,86]])

    sign(game,props,4,-23,-.24)
    sign(game,props,-6,36,.42)
    sign(game,props,9.29,77.71,.15)
    milestones(props)
    props.mesh(game,'Signposts, fencing and stepping stones')
  }
}
