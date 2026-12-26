import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Game } from '../../engine/Game'
import { getPathSDF, getSurfaceWeights, getTerrainHeight, random } from '../terrain/TerrainMath'
import { inFord, inHarbor, NatureBatch } from './Trees'

// Bake painted botanical parts into one reusable geometry for all instances.
export function painted(parts: [THREE.BufferGeometry, number][]) {
  return mergeGeometries(parts.map(([source,hex]) => {
    const geometry = source.index ? source.toNonIndexed() : source
    const color = new THREE.Color(hex)
    const count = geometry.getAttribute('position').count
    const colors = new THREE.Float32BufferAttribute(new Float32Array(count*3),3)
    for (let i=0; i<count; i++) colors.setXYZ(i,color.r,color.g,color.b)
    geometry.setAttribute('color',colors)
    return geometry
  }))
}

// A pair of triangles forms a shallow crease along the leaf's midrib.
function petal() {
  const geometry = new THREE.PlaneGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
    -.5,0,0,  .04,-.12,-.5,  .04,-.12,.5,  .5,0,0,
  ],3))
  geometry.setIndex([0,2,3, 0,3,1])
  geometry.computeVertexNormals()
  return geometry
}

export function rosette(petals: number, tilt: number, height: number) {
  return mergeGeometries(Array.from({length: petals}, (_,i) =>
    petal().scale(.182,.092,.124).rotateZ(tilt)
      .translate(.071,height,0).rotateY(i*Math.PI*2/petals)
  ))
}

const leafColors = [0x459b47,0x6eaf40,0x337d47,0x7fbe50,0x449b63]
const blossoms = [0xfffae8,0xffd22e,0xc093ff,0xff675f]

export class BushesAndFlowers {
  private readonly rng = random(687)
  private readonly shrubs = new NatureBatch(new THREE.DodecahedronGeometry(1))
  private readonly petals = new NatureBatch(rosette(5,.18,.49))
  private readonly stalk = new NatureBatch(painted([
    [new THREE.CylinderGeometry(.009,.015,1,3,1,true),0x528330],
    [petal().scale(.16,.078,.071).rotateZ(.65).translate(.05,-.03,0),0x6ea937],
    [petal().scale(.16,.078,.074).rotateZ(-.59).translate(-.05,-.16,0),0x79ac35],
    [new THREE.OctahedronGeometry(.061).translate(0,.52,0),0xffb325],
  ]))

  constructor(game: Game) {
    const rng = this.rng
    for (const base of [...game.trees.positions, ...game.rocks.positions]) {
      if (rng() < .23) continue
      const angle = rng()*Math.PI*2
      const distance = 1.6 + 1.2*rng()
      this.bush(base.x + distance*Math.cos(angle),base.z + distance*Math.sin(angle))
    }
    for (const side of [-1,1]) {
      for (const z of [-20,-16,-12,11,14,17,21,27,35]) {
        this.flowers(side*(3.88+rng()*1.2),z)
      }
      this.bush(side*8.7,12)
      this.bush(side*9.4,-13)
    }
    // Sparse in open fields, with a ribbon of color tracing the trails.
    for (let i=0; i<525; i++) this.flowers(rng()*174-87,rng()*174-87)
    for (let i=0; i<1650; i++) {
      const x = rng()*118-59, z = rng()*127-43
      const edge = getPathSDF(x,z)
      if (edge > .48 && edge < 3.3) this.flowers(x,z)
    }
    for (const [x,z,r] of this.bases) game.terrain.shadeGround(x,z,r*2.4,.55)
    this.shrubs.finish(game,'Low shrubs','bush')
    this.stalk.finish(game,'Wildflower stems and pollen','stem',false)
    this.petals.finish(game,'Wildflower petals','stem',false)
  }

  readonly bases: [number,number,number][] = []
  private bush(x: number,z: number) {
    if (inHarbor(x,z) || inFord(x,z) || (Math.abs(x)<7 && Math.abs(z)<18)) return
    if (getPathSDF(x,z)<2.3 || getTerrainHeight(x,z)<1.1) return
    const rng = this.rng
    const scale = .66 + .74*rng()
    this.bases.push([x,z,scale])
    const tint = new THREE.Color(leafColors[Math.floor(rng()*leafColors.length)])
    for (let i=0; i<5; i++) {
      const angle = i*Math.PI*.5 + .42*rng()
      const width = scale*(i===0 ? 1 : .46 + rng()*.39)
      const reach = scale*(i===0 ? 0 : .8)
      const px = x + reach*Math.cos(angle), pz = z + reach*Math.sin(angle)
      if (inHarbor(px,pz) || inFord(px,pz)) continue
      const y = getTerrainHeight(px,pz)
      this.shrubs.add(tint.clone().multiplyScalar(.75+.44*rng()),px,y+width*.34,pz,width,width*.83,width,angle)
    }
  }

  private flowers(cx: number,cz: number) {
    const rng = this.rng
    const shade = blossoms[Math.floor(rng()*blossoms.length)]
    const count = 4 + Math.floor(6*rng())
    for(let i=0; i<count; i++) {
      const x = cx + (rng()-.5)*2.9, z = cz + (rng()-.5)*2.9
      if (inHarbor(x,z) || inFord(x,z) || getSurfaceWeights(x,z).grass<.7) continue
      const height = .34 + rng()*.34, scale = .67+rng()*.61
      const y = getTerrainHeight(x,z) + height*.5 - .025
      const angle = rng()*Math.PI*2
      const tilt = (rng()-.5)*.54
      this.stalk.add(0xffffff,x,y,z,scale,height,scale,angle,tilt)
      this.petals.add(rng() < .12 ? 0xfff6e0 : shade,x,y,z,scale,height,scale,angle,tilt)
    }
  }
}
