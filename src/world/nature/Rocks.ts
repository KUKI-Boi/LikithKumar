import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'
import { getTerrainHeight, getIslandSDF, getPathSDF, isClearing, random, riverCenter } from '../terrain/TerrainMath'
import { inFord, inHarbor, NatureBatch } from './Trees'

const stonePalette = [0x9c98a0, 0xb3a295, 0x777f89, 0x8d8b87, 0xb7afa1]

function sculpt(variant: number) {
  const geometry = variant === 1 ? new THREE.IcosahedronGeometry(1) : new THREE.DodecahedronGeometry(1)
  const vertices = geometry.getAttribute('position')
  // Offset by coordinates so the copies of each corner move together.
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
    const grain = Math.sin(4.3*x + 2.9*y + 6.1*z + variant)
    const width = 1 + grain*.1 - y*.13
    const top = variant === 0 ? Math.min(y, .62 + .18*x) : y
    const tilt = variant === 2 ? -.32 : .1
    vertices.setXYZ(i, x*width + y*tilt, top + .07*grain, z*width)
  }
  geometry.computeVertexNormals()
  return geometry
}

export class Rocks {
  readonly positions: THREE.Vector3[] = []
  private readonly rng = random(511)
  private readonly shapes = [0,1,2].map(sculpt)
  private readonly stones = this.shapes.map(shape => new NatureBatch(shape))

  constructor(game: Game) {
    const rng = this.rng
    // Eroded outcrops taper down to loose pebbles on both sides of the river.
    for (const [x,z] of [[-11,6],[9,-6],[-16,-9],[16,9],[-26,1],[22,-2]]) {
      this.cluster(game,x,z,1.37)
    }
    for (let i = 0; i < 76; i++) {
      const x = rng()*206-103
      const z = riverCenter(x) + (rng() < .5 ? -1 : 1)*(6.1+rng()*4.6)
      this.cluster(game,x,z,.52+rng()*1.14)
    }
    for (let i = 0; i < 96; i++) {
      const angle = (i+rng())*Math.PI/48
      const x = Math.cos(angle), z = Math.sin(angle)
      const coast = 113-getIslandSDF(113*x,113*z) + rng()*7-4
      this.cluster(game, x*coast, z*coast, .64+rng()*1.67)
    }
    for (let i = 0; i < 116; i++) {
      const x = rng()*200-100, z = rng()*200-100
      if (getIslandSDF(x,z) > -12) continue
      const large = getTerrainHeight(x,z)>5
      this.cluster(game,x,z,large ? 1.3+rng()*1.65 : .53+rng()*.95)
    }
    this.stones.forEach((batch,i) => batch.finish(game,['Slate slabs','Granite stones','Limestone outcrops'][i],'stone'))
  }

  private cluster(game: Game, cx: number, cz: number, size: number) {
    const rng = this.rng
    const count = 3 + Math.floor(rng()*5)
    const yaw = rng()*Math.PI*2
    for (let i=0; i<count; i++) {
      const angle = yaw + i*2.4
      const distance = i === 0 ? 0 : size*(.9 + rng()*.9)
      const x = cx + distance*Math.cos(angle), z = cz + distance*Math.sin(angle)
      if (inHarbor(x,z) || inFord(x,z) || isClearing(x,z)) continue
      if (Math.abs(x) < 7 && Math.abs(z) < 18) continue
      const radius = i === 0 ? size : size*(.15+rng()*.43)
      if (getPathSDF(x,z) < radius+.6) continue
      const height = getTerrainHeight(x,z)
      const variant = Math.floor(rng()*3)
      const ry = radius*(.50 + rng()*.40 + (variant===2 ? .36 : 0))
      const rz = radius*(.71+rng()*.29)
      const y = height + ry*.12
      if (y < -.6*ry) continue
      const tint = new THREE.Color(stonePalette[Math.floor(rng()*stonePalette.length)])
      if (height < .3) tint.multiplyScalar(.74)
      this.stones[variant].add(tint,x,y,z,radius,ry,rz,angle)
      game.terrain.shadeGround(x,z,radius*1.65,.76)
      if (Math.abs(y) < ry*.88) {
        game.foam.add(x,z,.89*Math.sqrt(radius*rz*(1-(y/ry)**2)))
      }
      if (radius < .86) continue
      this.positions.push(new THREE.Vector3(x,height,z))
      // Use the same vertex cloud and transform for the hull and the instance.
      const geometry = this.shapes[variant].clone().scale(radius,ry,rz).rotateY(angle)
      const points = geometry.getAttribute('position').array as Float32Array
      const collider = RAPIER.ColliderDesc.convexHull(points)
      if (collider) {const tagged=game.physics.world.createCollider(collider.setTranslation(x,y,z));game.physics.audioMaterial?.set(tagged.handle,'stone')}
      geometry.dispose()
    }
  }
}
