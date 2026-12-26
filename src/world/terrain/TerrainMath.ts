import { Color, Vector3, MathUtils } from 'three'
import { getPathSDF as path } from './Paths'
import {clearance} from '../minigames/Layout'
import {lookout,along,across,span,spanHeight} from '../structures/LookoutSite'
export function getPathSDF(x:number,z:number){return Math.min(path(x,z),clearance(x,z))}

export const SIZE = 260
export const SEGMENTS = 220
const STRIDE = SEGMENTS + 1
const STEP = SIZE / SEGMENTS
const {lerp, smoothstep, clamp} = MathUtils

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function hash(x:number,z:number) {
  let n = Math.imul(x,374761393) + Math.imul(z,668265263) + 12971
  n = Math.imul(n ^ (n >>> 13),1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}

function noise(x:number,z:number): number {
  const i = Math.floor(x), j = Math.floor(z)
  const u = smoothstep(x-i,0,1), v = smoothstep(z-j,0,1)
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)
}

export const plateaus = [
  {x:0, z:32, radius:22, height:2.6},
  {x:0, z:-34, radius:24, height:3},
  {x:-48, z:12, radius:18, height:3.4},
  {x:52, z:-10, radius:22, height:2.4}
]

export function isClearing(x:number,z:number): boolean {
  return clearance(x,z)<1||plateaus.some(p => Math.hypot(x-p.x,z-p.z) < p.radius*.72)
}

export function getIslandSDF(x:number,z:number): number {
  const theta = Math.atan2(z,x)
  const radius = 110 + 7*Math.cos(5*theta-.55) + 5*Math.sin(8*theta+.5) +
    4*noise(x/17,z/17) + 1.85*noise(x/6,z/6)
  // Tide-cut coves break up the perimeter without cutting across the island.
  const coast=Math.max(Math.hypot(x,z)-radius,
    24-Math.hypot(x+108,z-26),21-Math.hypot(x-101,z+43),
    22-Math.hypot(x+26,z+114),18-Math.hypot(x-65,z-90),
    16-Math.hypot(x+57,z-88))
  const bay = smoothstep(z,45,76) * (1-smoothstep(Math.abs(x-6),16,42))
  return lerp(coast,z-86,bay)
}

export function riverCenter(x:number): number {
  const t = clamp(x/95,-1,1)
  const distance = Math.abs(x)
  return (.342*x+2.5*t*t)*smoothstep(distance,7,54) +
    9.5*Math.sin(t*Math.PI)*smoothstep(distance,10,44)
}

export function getRiverSDF(x:number,z:number): number {
  const bend = smoothstep(Math.abs(x),6,30)
  const halfWidth = 6.5 + bend*(.55+.86*Math.sin(x*.12))
  const slope = (riverCenter(x+.2)-riverCenter(x-.2))/.4
  const channel=Math.max(Math.abs(x)-61,Math.abs(z-riverCenter(x))/Math.sqrt(1+slope*slope) - halfWidth)
  // Two inland basins connected under the bridge, with a wooded rim on both ends.
  const west=Math.hypot((x+63)*.93,(z+28)*.78)-13.8
  const east=Math.min(Math.hypot(x-61,(z-32)*.83)-13,Math.hypot(x-53,z-44)-9)
  const shore=Math.min(channel,west,east)+noise(x/6,z/7)*1.55*smoothstep(Math.abs(x),48,62)
  return Math.max(shore,5.1-Math.hypot(x-62,z-32))
}

export function deckHeight(z:number) {
  return 2.6 + 2.2*Math.max(0,1-z*z/81)
}

export function getBridgeMask(x:number,z:number) {
  if(x<-75&&z<-75){
    const d=along(x,z)
    return {onBridge:d>=0&&d<=span&&Math.abs(across(x,z))<=3.2,deckHeight:spanHeight(d)}
  }
  return {onBridge: Math.abs(x)<=3.2 && Math.abs(z)<=9, deckHeight:deckHeight(z)}
}

function sculpt(x:number,z:number) {
  // Build the offshore shelf into the heightfield shared by physics, water and the chart.
  const dx=x-lookout.x,dz=z-lookout.z+2
  if(Math.abs(dx)<19&&Math.abs(dz)<19){
    const radius=Math.hypot(dx,dz)+.65*Math.sin(dx*.7)+.56*Math.sin(dz)
    const shelf=3.15-1.65*smoothstep(radius,6,9)-7.5*smoothstep(radius,9,15)
    const apron=(1-smoothstep(Math.abs(across(x,z)),3.5,5.5))*(1-smoothstep(along(x,z),1,4))
    return lerp(shelf,3.15,apron*smoothstep(along(x,z),-8,-4))
  }
  const coast = getIslandSDF(x,z)
  if (coast >= 19) return -6
  const macro = noise(x/28,z/28)
  const ridge = smoothstep(Math.hypot(x,z),58,98) * smoothstep(Math.max(-x,-z),20,73)
  let land = lerp(3.8 + 1.25*macro + .7*noise(x/12,z/12),
    clamp(10+3.5*macro+2.3*noise(x/12,z/12),6,13.5),ridge)
  for (const p of plateaus) {
    const r = Math.hypot(x-p.x,z-p.z)
    land = lerp(p.height,land,smoothstep(r,p.radius,p.radius+12))
  }
  land=lerp(2.6,land,smoothstep(Math.hypot(x+29,z-45),12,20))
  land=lerp(2.6,land,smoothstep(Math.hypot(x-8,z-20),10,14))
  const river = getRiverSDF(x,z)
  const bridge = 1 - smoothstep(Math.abs(x),4.6,10)
  land = lerp(land,2.6,bridge*(1-smoothstep(Math.abs(z),11.5,19)))
  const depth = lerp(2.6,.65,1-smoothstep(Math.abs(x+43),2,7))
  const bankWidth = lerp(5.4,1.7,bridge)
  const bank = river < 0
    ? -depth * smoothstep(-river,0,lerp(4,1.7,bridge))
    : land * smoothstep(river,0,bankWidth)
  const beach = lerp(1.8,bank,smoothstep(-coast,5,15))
  const beachHeight = coast > 0 ? -6*smoothstep(coast,0,19) : beach*smoothstep(-coast,0,5)
  // Keep coves at sea level.
  let y = Math.min(bank,beachHeight)
  const port = (1-smoothstep(Math.abs(x-6),16,23))*smoothstep(z,65,72)
  const quay = z<=86 ? 1.65*(1-smoothstep(z,84,86)) : -6*smoothstep(z,86,105)
  y = lerp(y,quay,port)
  const margin=clearance(x,z)
  if(margin<6){
    const flat=Math.max(Math.abs(x-36)-5,Math.abs(z+4)-12)
    const base=2.4+.24*smoothstep(Math.hypot(x-52,z+10),3,8)*Math.sin(x*.13)*Math.sin(z*.14)*smoothstep(flat,0,6)
    y=lerp(base,y,smoothstep(margin,1,6))
  }
  // Ease the hillside into a level bridge threshold across the full lane.
  if(x<-54&&z<-54){
    const d=along(x,z)-span
    const road=smoothstep(d,-5,-1)*(1-smoothstep(d,20,28))*(1-smoothstep(Math.abs(across(x,z)),3.6,8))
    y=lerp(y,4.75+5.45*smoothstep(d,1,23),road)
  }
  // Reach the open-ocean depth before the last row of the depth texture.
  return lerp(y,-6,smoothstep(Math.max(Math.abs(x),Math.abs(z)),122,130))
}

// Use the exact same triangles as the rendered terrain and Rapier trimesh.
// Arbitrary points on a bank interpolate the three vertices of their own face.
const heights = new Float32Array(STRIDE*STRIDE)
for (let j=0;j<STRIDE;j++) {
  for (let i=0;i<STRIDE;i++) heights[j*STRIDE+i] = sculpt((i-SEGMENTS/2)*STEP,(j-SEGMENTS/2)*STEP)
}

function sample(buffer: Float32Array, x:number, z:number): number {
  const u = clamp((x+SIZE/2)/STEP,0,SEGMENTS)
  const v = clamp((z+SIZE/2)/STEP,0,SEGMENTS)
  const i = Math.min(Math.floor(u),SEGMENTS-1)
  const j = Math.min(Math.floor(v),SEGMENTS-1)
  const left = j*STRIDE+i
  const a = u-i, b = v-j
  if (a+b <= 1) return buffer[left]*(1-a-b)+buffer[left+1]*a+buffer[left+STRIDE]*b
  return buffer[left+STRIDE+1]*(a+b-1)+buffer[left+1]*(1-b)+buffer[left+STRIDE]*(1-a)
}

export function getTerrainHeight(x:number,z:number):number {
  return sample(heights,x,z)
}

export function getTerrainNormal(x:number,z:number) {
  const h = STEP*.5
  return new Vector3(getTerrainHeight(x-h,z)-getTerrainHeight(x+h,z),
    2*h,getTerrainHeight(x,z-h)-getTerrainHeight(x,z+h)).normalize()
}

function buildSteppingStones() {
  const rng = random(227)
  const center = riverCenter(-43)
  return Array.from({length:13},(_,index) => {
    const i = index-6
    const x = -43 + .22*Math.sin(i*1.57) + (rng()-.5)*.22
    const z = center + 1.53*i
    return {
      x, z, base:getTerrainHeight(x,z)-.42,
      cap:.146+.12*rng(), radius:.639+.122*rng(),
      sides:6+Math.floor(rng()*4), tint:Math.floor(rng()*4),
    }
  })
}

// One seeded layout for the visible ford, solid cylinders and focus marker.
export const steppingStones = buildSteppingStones()

export function getDriveableHeight(x:number,z:number):number {
  const y = getTerrainHeight(x,z)
  const bridge = getBridgeMask(x,z)
  if (bridge.onBridge) return Math.max(y,bridge.deckHeight)
  const pier = Math.abs(x-6)<=1.9 && z<=97
  const jetty = (Math.abs(x+5)<=.9 || Math.abs(x-14.5)<=.9) && z<=91.4
  if (z>=83 && (pier || jetty)) return Math.max(y,1.65)
  if (Math.abs(x+43)<2) {
    for (const stone of steppingStones) {
      const dx = x-stone.x, dz = z-stone.z
      if (dx*dx+dz*dz<=stone.radius*stone.radius) return Math.max(y,stone.cap)
    }
  }
  return y
}

export function getSurfaceWeights(x:number,z:number) {
  const y = getTerrainHeight(x,z)
  const slope = getTerrainNormal(x,z).y
  const mud = .77*(1-smoothstep(Math.abs(y-.08),.08,.59))
  const rock = (1-mud)*(1-smoothstep(slope,.64,.87))
  const path = (1-mud-rock)*(1-smoothstep(getPathSDF(x,z)+.21*noise(x,z),-.63,.63))*smoothstep(y,.94,1.6)
  const sand = (1-mud-rock-path)*(1-smoothstep(y+noise(x*.35,z*.35)*.16,1.44,2.25))
  return {grass:Math.max(0,1-mud-rock-sand-path),path,sand,rock,mud}
}

const palette = {
  grass: new Color(0x7ec242), meadow:new Color(0x5ea130), path:new Color(0xd8b382),
  sand:new Color(0xebd09e), rock:new Color(0x8d8f94), mud:new Color(0x78634d)
}
const channels = Array.from({length:3}, () => new Float32Array(heights.length))
for (let j=0;j<STRIDE;j++) {
  for (let i=0;i<STRIDE;i++) {
    const x = (i-SEGMENTS/2)*STEP, z = (j-SEGMENTS/2)*STEP
    const weights = getSurfaceWeights(x,z)
    const tint = .48 + .32*noise(x/12,z/12) + .2*noise(x/5,z/5)
    const color = palette.grass.clone().lerp(palette.meadow,tint).multiplyScalar(weights.grass)
    for (const kind of ['path','sand','rock','mud'] as const) {
      color.add(palette[kind].clone().multiplyScalar(weights[kind]))
    }
    color.multiplyScalar(1+.055*noise(x,z))
    const index = j*STRIDE+i
    channels[0][index] = color.r
    channels[1][index] = color.g
    channels[2][index] = color.b
  }
}

export function getTerrainColor(x:number,z:number):Color {
  return new Color(sample(channels[0],x,z),sample(channels[1],x,z),sample(channels[2],x,z))
}

