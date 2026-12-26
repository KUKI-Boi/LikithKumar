import {receiveClouds} from '../atmosphere/CloudShadows'
import * as THREE from 'three'
import type { Game } from '../../engine/Game'
import {
  getBridgeMask, getPathSDF, getSurfaceWeights, getTerrainColor,
  getTerrainHeight, getTerrainNormal, random, SIZE,
} from '../terrain/TerrainMath'
import { inHarbor, inFord } from './Trees'

const HIGH = 50_000
const LOW = 16_000

function bladeMaterial(game: Game) {
  const heading=new THREE.Vector2(0,-1)
  game.ticker.add(8,()=>{
    const f=game.car?.forward
    if(f)heading.set(f.x,f.z).normalize()
  })
  // Keep the terrain's directional, ambient, shadow, fog and color-space pipeline.
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
  material.onBeforeCompile = shader => {
    receiveClouds(game,shader)
    Object.assign(shader.uniforms, game.uniforms)
    shader.uniforms.uHeading={value:heading}
    shader.uniforms.uTip = { value: new THREE.Color(0xa8db55) }
    shader.uniforms.uContact = {value:game.terrain.contact}
    shader.vertexShader = `
      attribute vec3 aBlade;
      attribute vec3 aGroundNormal;
      uniform vec3 uFocusPosition;
      uniform vec2 uHeading;
      uniform vec2 uWindDirection;
      uniform float uWindStrength, uGrassAmplitude, uTime;
      uniform sampler2D uContact;
      varying float vShade;
      varying float vBladeHeight;
    ` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = aGroundNormal;')
      .replace('#include <begin_vertex>', `
        vec2 root = instanceMatrix[3].xz;
        vShade = texture2D(uContact,root/${SIZE.toFixed(1)}+.5).r;
        vec2 side = aBlade.xy;
        float h = position.y;
        vBladeHeight = h;
        vec2 away = root - uFocusPosition.xz;
        vec2 flank=vec2(-uHeading.y,uHeading.x);
        float along=dot(away,uHeading);
        float across=dot(away,flank);
        float gap=length(max(abs(vec2(across,along))-vec2(.86,1.78),vec2(0.)));
        float contact=(1.-smoothstep(.0,.72,gap))*(1.-smoothstep(.92,1.72,abs(uFocusPosition.y-instanceMatrix[3].y)));
        float front = dot(root, uWindDirection);
        float wave = sin(front * 0.67 - uTime * 2.6 + sin(root.y * 0.38));
        float flutter = sin(dot(root, vec2(1.17, -1.24)) - uTime * 4.1);
        float sway = (0.28 + wave * 0.38 + flutter * 0.14) * uWindStrength * uGrassAmplitude;
        vec2 bend = uWindDirection * clamp(sway, -0.7, 0.9) * (1.0 - contact);
        bend += (flank*sign(across)*.72-uHeading*.5)*contact;
        vec2 horizontal = side * position.x + vec2(-side.y,side.x) * (h*h*0.6);
        horizontal += bend * h*h * aBlade.z;
        float height = h * aBlade.z * (1.0 - 0.91 * contact);
        vec3 transformed = vec3(horizontal.x, height - 0.018, horizontal.y);
      `)
    shader.fragmentShader = `
      uniform vec3 uTip;
      uniform float uSnowAmount;
      varying float vShade;
      varying float vBladeHeight;
    ` + shader.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float tip = smoothstep(0.12,1.0,vBladeHeight);
        diffuseColor.rgb = mix(diffuseColor.rgb,uTip,0.88*tip);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85,0.92,1.0), uSnowAmount*(0.66 + 0.34*tip));
        diffuseColor.rgb *= 1.-vShade*(1.-tip*.4)*vec3(1.,.92,.8);
      `)
  }
  return material
}

export class Grass {
  readonly mesh: THREE.InstancedMesh

  constructor(game: Game) {
    const rng = random(8951)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.5, 0, 0, 0.5, 0, 0, -0.32, 0.54, 0, 0.32, 0.54, 0, 0, 1, 0,
    ], 3))
    geo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
    const sizes = new THREE.InstancedBufferAttribute(new Float32Array(HIGH * 3), 3)
    const normals = new THREE.InstancedBufferAttribute(new Float32Array(HIGH * 3), 3)
    geo.setAttribute('aBlade', sizes)
    geo.setAttribute('aGroundNormal', normals)

    const blades = this.mesh = new THREE.InstancedMesh(geo, bladeMaterial(game), HIGH)
    blades.name = 'Meadow grass'
    blades.receiveShadow = true
    const transform = new THREE.Matrix4()
    let count = 0
    // Scatter small tufts, keeping the first 16k evenly distributed for low quality.
    while (count < HIGH) {
      const spread = rng() < 0.39 ? 44 : 112
      const cx = (rng() * 2 - 1) * spread
      const cz = (rng() * 2 - 1) * spread
      const cluster = 2 + Math.floor(6 * rng())
      const height = 0.23 + 0.29 * rng()
      for (let j = 0; j < cluster && count < HIGH; j++) {
        const x = cx + (rng() - 0.5) * 0.94
        const z = cz + (rng() - 0.5) * 0.94
        const y = getTerrainHeight(x, z)
        if (y <= 1.1 || getBridgeMask(x,z).onBridge || inHarbor(x,z) || inFord(x,z)) continue
        const normal = getTerrainNormal(x, z)
        if (normal.y < 0.88 || getSurfaceWeights(x,z).grass <= 0.55 || getPathSDF(x,z) <= 0.18) continue
        const angle = rng() * 2 * Math.PI
        const width = 0.065 + rng() * 0.095
        sizes.setXYZ(count, Math.cos(angle) * width, Math.sin(angle) * width, height * (0.65 + 0.65*rng()))
        normals.setXYZ(count, normal.x, normal.y, normal.z)
        blades.setMatrixAt(count, transform.makeTranslation(x, y, z))
        blades.setColorAt(count, getTerrainColor(x, z))
        count++
      }
    }
    blades.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 165)
    const update = () => { blades.count = game.settings.quality === 'High' ? HIGH : LOW }
    update()
    game.ticker.add(10, update)
    game.scene.add(blades)
  }
}
