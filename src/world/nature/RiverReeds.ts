import * as THREE from 'three'
import type { Game } from '../../engine/Game'
import { getIslandSDF, getTerrainHeight, random, riverCenter } from '../terrain/TerrainMath'
import { inFord, NatureBatch } from './Trees'
import { painted, rosette } from './BushesAndFlowers'

const reeds = [0x7ab04a,0x91b738,0x9aca53,0x659b41]
const greens = [0x4caa5a,0x479a45,0x75be54,0x58a34c]

function bank(x: number, side: number) {
  const center = riverCenter(x)
  let wet = 0, dry = 15
  for (let i=0; i<11; i++) {
    const middle = (wet+dry)*.5
    if (getTerrainHeight(x,center + middle*side) < 0) wet = middle
    else dry = middle
  }
  return center + dry*side
}

export class RiverReeds {
  private readonly rng = random(1264)
  private readonly grass = new NatureBatch(new THREE.ConeGeometry(1,1,4))
  private readonly rushes = new NatureBatch(painted([
    [new THREE.CylinderGeometry(.014,.022,1,5,1,true),0x8ea037],
    [new THREE.CylinderGeometry(.046,.051,.204,6).translate(0,.35,0),0x9d532c],
    [new THREE.CylinderGeometry(.014,.016,.055,5).translate(0,.478,0),0xe8bb60],
  ]))
  private readonly pads = new NatureBatch(new THREE.CylinderGeometry(1,1,1,11,1,false,.21,Math.PI*1.87))
  private readonly flowers = new NatureBatch(painted([
    [rosette(7,.48,.041),0xff84ad],
    [rosette(6,.94,.082).rotateY(.63).scale(.77,1,.77),0xffcfdb],
    [new THREE.IcosahedronGeometry(.051).translate(0,.11,0),0xffd142],
  ]))
  private readonly centers: THREE.Vector2[] = []

  constructor(game: Game) {
    const rng = this.rng
    for (const side of [-1,1]) {
      for (const x of [-16,-9,8,15]) this.plant(x+side*.6,side,true)
      for (let i=0; i<47; i++) {
        const x = (i+rng())*4-94
        if (Math.abs(x)<16 || Math.abs(x+43)<4.2) continue
        this.plant(x,side,rng()<.49)
      }
    }
    this.grass.finish(game,'Riverbank rushes','stem',false)
    this.rushes.finish(game,'Cattails','stem',false)
    this.pads.finish(game,'Lily pads','float',false)
    this.flowers.finish(game,'Water lilies','float',false)
  }

  private plant(cx: number, side: number, flowering: boolean) {
    const rng = this.rng
    const cz = bank(cx,side)
    if (getIslandSDF(cx,cz)>-7) return
    for(let i=0; i<10; i++) {
      const x = cx + (rng()-.5)*2.7
      const z = cz + (rng()-.46)*1.6
      const y = getTerrainHeight(x,z)
      if (y < -.28 || y > .39 || inFord(x,z) || Math.abs(x) < 7) continue
      const scale = .78 + .46*rng()
      for(let j=0; j<5; j++) {
        const height = scale * (.34 + rng()*.59)
        const yaw = j*1.257 + rng()*.7
        const tilt = .17 + .73*rng()
        const dx = -.47*height*Math.sin(tilt)
        this.grass.add(reeds[Math.floor(rng()*reeds.length)],
          x + Math.cos(yaw)*dx, y + height*.44*Math.cos(tilt), z - Math.sin(yaw)*dx,
          .041,height,.079,yaw,tilt)
      }
      if (rng() < .45) {
        const height = (1.04 + rng()*.39)*scale
        this.rushes.add(0xffffff,x,y+height*.45,z,scale,height,scale,6.28*rng(),.17*rng())
      }
    }
    if (!flowering) return
    for (let i=0; i<9; i++) {
      const x = cx + (rng()-.5)*3.6
      const z = cz - side*(.8 + 2.2*rng())
      const y = getTerrainHeight(x,z)
      if (Math.abs(x)<7 || inFord(x,z) || y>-.23 || y < -2.3) continue
      const center = new THREE.Vector2(x,z)
      if (this.centers.some(other => other.distanceToSquared(center)<.48)) continue
      this.centers.push(center)
      const size = .19 + .22*rng()
      const angle = Math.PI*2*rng()
      this.pads.add(greens[Math.floor(rng()*greens.length)],x,.012,z,size,.028,size*.93,angle)
      if (size > .28 && rng() < .52) {
        const width = 3.8*size
        this.flowers.add(0xffffff,x,.026,z,width,width,width,angle)
      }
    }
  }
}
