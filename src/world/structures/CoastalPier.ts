import type { Game } from '../../engine/Game'
import { getTerrainHeight, random } from '../terrain/TerrainMath'
import { Structure, sides, bark, honey, grain, iron, rope, solid, lantern } from './Structure'

const weathered = [0xb08058,0xb88d67,0xb7855c,0x986b49,0xa77c5b]

export function jetty(game: Game, model: Structure, x: number, width: number, length: number, main = false) {
  const rng = random(345+x)
  const far = 83 + length
  const mid = 83 + length/2
  const boards = Math.round(length/.35)
  const pairs = main ? 5 : 3
  model.box(x,1.48,mid,width-.15,.15,length,bark)
  for (let i=0;i<boards;i++) {
    const z = 83+(i+.5)*length/boards
    model.box(x,1.59,z,width+rng()*.025,.12,length/boards-.012,weathered[Math.floor(rng()*weathered.length)])
    if (main) {
      for (const side of sides) model.box(x+side*1.47,1.652,z,.04,.008,.045,iron)
    }
  }
  // Rapier stores center and half-extents separately in float32. Pad by a
  // tenth of a millimeter so a ray exactly at the far lip still hits the dock.
  solid(game,[x,1.52,mid],[width+.0002,.26,length+.0002])
  for (const side of sides) {
    const edge = x+side*(width/2-.1)
    model.box(edge-side*.15,1.24,mid,.25,.4,length,grain)
    for (let i=0;i<=pairs;i++) {
      const z = 83+.22+i*(length-.48)/pairs
      const bed = getTerrainHeight(edge,z)-.42
      const beacon = main && i===pairs && side===1
      const top = beacon ? 4.8 : 2.19
      model.drum(edge,(top+bed)/2,z,.16,.19,top-bed,bark,8)
      model.drum(edge,top,z,.18,.18,.072,honey,8)
      model.drum(edge,top-.13,z,.171,.171,.1,iron,8)
      for (const y of [1.8,1.865,1.93]) model.drum(edge,y,z,.184,.184,.064,rope,8)
      if (bed<-.42) game.foam.add(edge,z,.155)
      solid(game,[edge,(top+bed)/2,z],[.32,top-bed,.32])
      if (beacon) lantern(game,model,edge,top-.28,z,-side)
      if (main && i>1) model.beam([edge,.14,z],[edge,1.36,z-(length-.48)/pairs],.16,grain)
    }
    const bollard = edge - side*.31
    for (const z of [mid-.77,far-.39]) {
      model.box(bollard,1.68,z,.28,.06,.38,iron)
      model.drum(bollard,1.8,z,.09,.11,.26,iron,8)
      model.drum(bollard,1.95,z,.16,.16,.071,0xc7893b,8)
    }
  }
}

export class CoastalPier {
  constructor(game: Game) {
    const model = new Structure()
    jetty(game,model,6,3.8,14,true)
    // Boarding ladder at the seaward edge.
    for (const x of [5.58,6.42]) {
      model.box(x,.91,97.08,.08,2.71,.08,iron)
      model.beam([x,2.26,97.08],[x,1.66,96.7],.08,iron)
    }
    for (let i=0;i<7;i++) model.box(6,-.22+i*.3,97.08,.89,.08,.12,grain)
    model.mesh(game,'Coastal pier')
  }
}
