import {receiveClouds} from '../atmosphere/CloudShadows'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ColliderDesc } from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'

export type Point = [number, number, number]
export const sides = [-1, 1]
export const iron = 0x344048
export const rope = 0xcb9c60
export const bark = 0x563928
export const grain = 0x75492e
export const honey = 0xa56b40
export const lampGlass = 0xffcf70
export const windowGlass = 0x366d78

const up = new T.Vector3(0, 1, 0)
const identity = new T.Quaternion()
const cube = new T.BoxGeometry()
const block = new RoundedBoxGeometry(1, 1, 1, 1, .085)

// Bake one static vertex-colored mesh per construction, including all its little fittings.
export class Structure {
  private readonly xyz: number[] = []
  private readonly rgb: number[] = []
  private readonly glow: number[] = []
  private readonly paint = new T.Color()
  private readonly vertex = new T.Vector3()
  private readonly transform = new T.Matrix4()

  private tint(color: number, count: number) {
    const {r, g, b} = this.paint.setHex(color)
    for (let i = 0; i < count; i++) {
      this.rgb.push(r, g, b)
      this.glow.push(color === lampGlass ? 1 : color === windowGlass ? .28 : 0)
    }
  }

  triangle(color: number, a: Point, b: Point, c: Point) {
    this.xyz.push(...a, ...b, ...c)
    this.tint(color, 3)
  }

  quad(color: number, a: Point, b: Point, c: Point, d: Point) {
    this.triangle(color, a, b, c)
    this.triangle(color, a, c, d)
  }

  place(shape: T.BufferGeometry, color: number, center: T.Vector3, size: T.Vector3, rotation = identity) {
    this.transform.compose(center, rotation, size)
    const positions = shape.getAttribute('position')
    const count = shape.index ? shape.index.count : positions.count
    for (let i = 0; i < count; i++) {
      const j = shape.index ? shape.index.getX(i) : i
      const v = this.vertex.fromBufferAttribute(positions, j).applyMatrix4(this.transform)
      this.xyz.push(v.x, v.y, v.z)
    }
    this.tint(color, count)
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0) {
    this.place(cube, color, new T.Vector3(x,y,z), new T.Vector3(w,h,d),
      yaw ? new T.Quaternion().setFromAxisAngle(up,yaw) : identity)
  }

  stone(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0) {
    this.place(block, color, new T.Vector3(x,y,z), new T.Vector3(w,h,d),
      new T.Quaternion().setFromAxisAngle(up,yaw))
  }

  beam(start: Point, end: Point, width: number, color: number, depth = width) {
    const a = new T.Vector3(...start)
    const b = new T.Vector3(...end)
    const axis = b.clone().sub(a)
    const size = new T.Vector3(width, axis.length(), depth)
    const rotation = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
    this.place(cube, color, a.lerp(b, .5), size, rotation)
  }

  drum(x: number, y: number, z: number, top: number, bottom: number, h: number, color: number, n = 10) {
    const base = y - h/2
    const cap = y + h/2
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n
      const b = (i + 1) * Math.PI * 2 / n
      const lowA: Point = [x + bottom*Math.sin(a),base,z + bottom*Math.cos(a)]
      const lowB: Point = [x + bottom*Math.sin(b),base,z + bottom*Math.cos(b)]
      const highA: Point = [x + top*Math.sin(a),cap,z + top*Math.cos(a)]
      const highB: Point = [x + top*Math.sin(b),cap,z + top*Math.cos(b)]
      this.triangle(color,lowA,lowB,highA)
      this.triangle(color,[x,base,z],lowB,lowA)
      if (top > 0) {
        this.triangle(color,highA,lowB,highB)
        this.triangle(color,[x,cap,z],highA,highB)
      }
    }
  }

  mesh(game: Game, name: string, shadows = true) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    geo.setAttribute('lamp', new T.Float32BufferAttribute(this.glow, 1))
    geo.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({vertexColors:true, flatShading:true, side:T.DoubleSide, roughness:.87})
    mat.onBeforeCompile = shader => {
      receiveClouds(game,shader)
      shader.uniforms.uSnowAmount = game.uniforms.uSnowAmount
      shader.uniforms.uDaylight = game.uniforms.uDaylight
      shader.vertexShader = `
        attribute float lamp;
        varying vec2 vWeather;
      ` + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vWeather = vec2(lamp, smoothstep(0.33, 0.95, normalize(mat3(modelMatrix) * normal).y));
      `)
      shader.fragmentShader = `
        uniform float uSnowAmount, uDaylight;
        varying vec2 vWeather;
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92, .965, 1.), uSnowAmount * vWeather.y * .96);
        totalEmissiveRadiance += vec3(1., .54, .15) * vWeather.x * (0.22 * vWeather.x + 3.7 * (1. - uDaylight));
      `)
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = shadows
    game.scene.add(mesh)
    return mesh
  }
}

export function solid(game: Game, center: Point, size: Point, rotation?: T.Quaternion, material:import('../../engine/EventBus').AudioMaterial='wood') {
  const collider = ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2).setTranslation(...center)
  if (rotation) collider.setRotation(rotation)
  const body=game.physics.world.createCollider(collider)
  game.physics.audioMaterial?.set(body.handle,material)
}

// Timber arm, angled knee, suspended brass lamp and a warm local pool of light.
export function lantern(game: Game, model: Structure, x: number, y: number, z: number, direction: number) {
  const center = x + direction*.76
  model.box(center - direction*.32, y, z, 1.21,.15,.17,honey)
  model.beam([x,y-.6,z],[center-direction*.18,y,z],.107,grain)
  model.box(center, y-.18, z,.041,.4,.041,iron)
  model.drum(center,y-.38,z,.075,.34,.24,iron,8)
  model.drum(center,y-.51,z,.35,.35,.05,0xbc8247,8)
  model.drum(center,y-.76,z,.238,.195,.5,lampGlass,8)
  for (const sx of sides) for (const sz of sides) {
    model.beam([center+sx*.165,y-.529,z+sz*.165],[center+sx*.14,y-1,z+sz*.14],.035,iron)
  }
  model.drum(center,y-1.03,z,.25,.19,.106,iron,8)
  model.drum(center,y-1.12,z,.08,.032,.12,0xc38337,6)
  const light = new T.PointLight(lampGlass,0,6.5,1.7)
  light.position.set(center,y-.84,z)
  game.scene.add(light)
  game.ticker.add(10,() => {
    const darkness = 1 - T.MathUtils.smoothstep(game.uniforms.uDaylight.value,.07,.83)
    light.intensity = darkness * (11 + .35*Math.sin(game.uniforms.uTime.value*2.4 + x + z))
  })
}
