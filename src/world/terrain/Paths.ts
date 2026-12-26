import { CatmullRomCurve3, Vector3 } from 'three'
import {innerBank} from '../structures/LookoutSite'

type Point = [number, number]

// Sample the center lines once. The SDF uses projected distances to segments,
// so paths merge without stacked decals, UV seams or extra draw calls.
function trail(width: number, points: Point[]) {
  const curve = new CatmullRomCurve3(points.map(([x,z]) => new Vector3(x,0,z)))
  const samples = curve.getPoints(points.length * 7)
  return samples.slice(1).map((end, i) => {
    const start = samples[i]
    const dx = end.x - start.x
    const dz = end.z - start.z
    return {x:start.x, z:start.z, dx, dz, inv:1/(dx*dx+dz*dz), width}
  })
}

export const trails = [
  ...trail(2.65, [[innerBank,innerBank],[-70,-70],[-60,-60]]),
  ...trail(2.35, [[-48,12],[-64,5],[-78,-5],[-85,-23],[-81,-43],[-66,-57],[-44,-65],[-26,-61],[-16,-46],[-12,-35],[0,-30]]),
  ...trail(2.25, [[-44,-65],[-24,-75],[3,-71],[24,-80],[46,-71],[60,-52],[55,-31],[52,-10]]),
  ...trail(2.25, [[52,-10],[72,-7],[81,8],[85,28],[78,49],[60,61],[39,58],[28,43]]),
  ...trail(2.25, [[-48,12],[-57,29],[-50,47],[-31,59],[-13,58],[0,55]]),
  ...trail(2.1, [[4,70],[16,67],[31,68],[39,58]]),
  ...trail(2.5, [[0,19],[7,18],[13,18],[17,24],[17,34],[20,43]]),
  ...trail(1.95, [[0,39],[10,40],[20,43],[28,43]]),
  ...trail(2.1, [[-31,59],[-29,56],[-29,52],[-29,47]]),
  ...trail(1.86, [[-12,-35],[-17,-32],[-23,-30],[-27,-32],[-28,-36],[-28,-40]]),
  ...trail(2.75, [[0,-34],[0,-9],[0,9],[0,32]]),
  ...trail(2.05, [[0,25],[-10,26],[-22,24],[-37,15],[-48,12]]),
  ...trail(2.1, [[0,-26],[11,-30],[23,-28],[40,-19],[52,-10]]),
  ...trail(2.25, [[0,32],[4,48],[-2,65],[6,78],[6,86]])
]

export function getPathSDF(x:number, z:number): number {
  let best = Math.hypot((x-7.8)*.73,(z-21.4)*1.14)-6.4
  // Widen the shoulder beside the controls stop.
  best = Math.min(best, Math.hypot(x-20.6,(z-35)*.88)-4.25)
  for (const segment of trails) {
    const {dx,dz,inv,width} = segment
    const px = x-segment.x, pz = z-segment.z
    const t = Math.min(1,Math.max(0,(dx*px+dz*pz)*inv))
    const a = px-t*dx, b = pz-t*dz
    const d2 = a*a + b*b
    if (d2 < (best+width)**2) best = Math.sqrt(d2)-width
  }
  return best
}
