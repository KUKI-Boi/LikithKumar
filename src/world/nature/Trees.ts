import {receiveClouds} from '../atmosphere/CloudShadows'
import {reserved} from '../../data/portfolio'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type { Game } from '../../engine/Game'
import {
  getIslandSDF, getPathSDF, getRiverSDF, getTerrainHeight, getTerrainNormal,
  isClearing, random, riverCenter,
} from '../terrain/TerrainMath'

export function inHarbor(x: number, z: number) {
  const fields=x>-41&&x<-18&&z>-43.5&&z<-33
  return fields || reserved(x,z) || x >= -10 && x <= 22 && z >= 71 && z <= 99
}

export function inFord(x: number, z: number) {
  return Math.abs(x + 43) < 2.4 && Math.abs(z - riverCenter(x)) < 10
}

type Surface = 'pine' | 'canopy' | 'wood' | 'stone' | 'bush' | 'stem' | 'float'

function natureMaterial(game: Game, kind: Surface) {
  const material = new THREE.MeshLambertMaterial({ flatShading: true })
  material.customProgramCacheKey = () => 'nature-' + kind
  material.onBeforeCompile = shader => {
    receiveClouds(game,shader)
    Object.assign(shader.uniforms, game.uniforms)
    const defines = kind==='pine'?'#define NATURE_CANOPY\n#define EVERGREEN\n':`#define NATURE_${kind.toUpperCase()}\n`
    shader.vertexShader = defines + `
      varying vec3 vIslandPosition;
      uniform float uWindStrength, uTime, uRevealRadius;
      uniform vec2 uWindDirection;
    ` + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 worldPoint = instanceMatrix * vec4(transformed,1.);
      vec3 anchor = instanceMatrix[3].xyz;
      #if defined(NATURE_CANOPY) || defined(NATURE_BUSH) || defined(NATURE_STEM)
        float wave = sin(dot(worldPoint.xz, uWindDirection)*0.71 - uTime*2.7);
        float flutter = sin(worldPoint.x*2.5 + worldPoint.y*3.1 - uTime*5.4);
        float bend = (wave + flutter*0.36) * min(2.0,uWindStrength);
        #ifdef NATURE_CANOPY
          float gust = sin(dot(anchor.xz,uWindDirection)*.22-uTime*1.65);
          worldPoint.xz += uWindDirection * (.04*bend + (.15+.115*gust)*min(2.,uWindStrength));
          worldPoint.y += flutter * 0.026 * min(1.,uWindStrength);
        #elif defined(NATURE_STEM)
          float weight = clamp(position.y + .5,0.,1.);
          worldPoint.xz += bend * uWindDirection * 0.068 * weight;
        #else
          worldPoint.xz += bend * uWindDirection * 0.022;
        #endif
      #elif defined(NATURE_FLOAT)
        worldPoint.y += .009 * sin(anchor.x*1.25 + anchor.z*0.8 + uTime*1.85);
      #endif
      #if defined(NATURE_WOOD) || defined(NATURE_CANOPY)
        if(uRevealRadius<160.){
          float reach=distance(anchor.xz,vec2(7.,17.5));
          worldPoint.y *= smoothstep(reach-7.,reach+7.,uRevealRadius);
        }
      #endif
      vIslandPosition = worldPoint.xyz;
      vec4 mvPosition = modelViewMatrix * worldPoint;
      gl_Position = projectionMatrix * mvPosition;
    `)
    shader.fragmentShader = defines + `
      varying vec3 vIslandPosition;
      uniform vec3 uFocusPosition, uCameraPos;
      uniform float uCutout, uDaylight, uSnowAmount, uAutumn;
      float clearSight(vec3 target, float radius) {
        vec3 ray = target - uCameraPos;
        vec3 delta = vIslandPosition - uCameraPos;
        float t = dot(delta,ray) / max(dot(ray,ray),0.001);
        float radial = length(delta-ray*t);
        float width = mix(.38, radius, clamp(t,0.,1.));
        float inside = 1. - smoothstep(width, width+.95,radial);
        return inside * step(0.,t) * (1.-smoothstep(.95,1.02,t));
      }
    ` + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        #if defined(NATURE_CANOPY) || defined(NATURE_WOOD) || defined(NATURE_BUSH)
          if (uCutout > 0.5) {
            float cut = clearSight(uFocusPosition+vec3(0.,.4,0.),2.55);
            if (length(uFocusPosition.xz) < 24.) {
              cut = max(cut,clearSight(vec3(0.,4.8,0.),4.1));
            }
            // Stable screen-space stippling keeps the opening crisp without transparency sorting.
            float threshold = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
            if (threshold < cut) discard;
          }
        #endif
      `)
      .replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        vec3 upView = vec3(viewMatrix[1]);
        float facing = dot(upView,normal);
        #ifdef NATURE_STONE
          float moss = smoothstep(.55,.88,facing) * (.34+.23*sin(vIslandPosition.z*3.41+vIslandPosition.x));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.32,.09), moss);
        #endif
        #if defined(NATURE_CANOPY) || defined(NATURE_BUSH)
          #if defined(NATURE_CANOPY) && !defined(EVERGREEN)
          float gold = .5+.5*sin(vIslandPosition.x*.63+vIslandPosition.z*.38);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.085+.34*gold,.014),.86*uAutumn);
          #endif
          // Wrap indirect lighting around the shadow side of each faceted crown.
          normal = normalize(normal + .34 * upView);
          totalEmissiveRadiance += diffuseColor.rgb * (.025 + uDaylight*.15);
        #endif
        float frosting = smoothstep(.06,.66,facing + .14*uSnowAmount);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88,.95,1.), uSnowAmount*frosting);
      `)
  }
  return material
}

// Build final instance buffers only after all the procedural placements are known.
export class NatureBatch {
  private readonly transforms: THREE.Matrix4[] = []
  private readonly colors: THREE.Color[] = []
  private readonly source: THREE.BufferGeometry
  private readonly object = new THREE.Object3D()

  constructor(geometry: THREE.BufferGeometry) {
    this.source = geometry
  }

  add(color: THREE.ColorRepresentation, x: number,y: number,z: number,
      sx: number,sy: number,sz: number, yaw = 0, tilt = 0) {
    this.object.position.set(x,y,z)
    this.object.scale.set(sx,sy,sz)
    this.object.rotation.set(0,yaw,tilt,'YXZ')
    this.save(color)
  }

  branch(color: THREE.ColorRepresentation, start: THREE.Vector3, end: THREE.Vector3, radius: number) {
    const axis = end.clone().sub(start)
    this.object.position.copy(start).lerp(end,.5)
    this.object.scale.set(radius,axis.length(),radius)
    this.object.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP,axis.normalize())
    this.save(color)
  }

  private save(color: THREE.ColorRepresentation) {
    this.object.updateMatrix()
    this.transforms.push(this.object.matrix.clone())
    this.colors.push(new THREE.Color(color))
  }

  finish(game: Game, name: string, kind: Surface, shadow = true) {
    if (!this.transforms.length) return
    const material = natureMaterial(game,kind)
    material.vertexColors = this.source.hasAttribute('color')
    const mesh = new THREE.InstancedMesh(this.source,material,this.transforms.length)
    mesh.name = name
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    this.transforms.forEach((matrix,i) => {
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,this.colors[i])
    })
    game.scene.add(mesh)
    this.transforms.length = this.colors.length = 0
  }
}

const crowns = [0xf27c66,0xf4a957,0x4fa84b,0x73c465,0x429f68,0x7db540]
const bark = [0x75452e,0x995e40,0x6d4738]

export class Trees {
  readonly crowns: THREE.Vector3[] = []
  readonly positions: THREE.Vector3[] = []
  private readonly rng = random(77)
  private readonly timber = new NatureBatch(new THREE.CylinderGeometry(.60,1,1,7))
  private readonly pines = new NatureBatch(new THREE.ConeGeometry(1,1,8))
  private readonly leaves = new NatureBatch(new THREE.DodecahedronGeometry(1))

  constructor(game: Game) {
    const rng = this.rng
    // Curated edges near the bridge, with the river vista and camera corridor left open.
    for (const [x,z,accent] of [[-11,-13,0xf27c66],[12,-14,0xf4a957],[-31,17,0x73c465],
                               [17,10],[-20,-21],[21,-27],[-25,25]]) {
      this.plant(game,x,z,accent)
    }
    for (let i=0; i<75; i++) {
      const x = rng()*176-88
      const side = rng() < .5 ? -1 : 1
      this.plant(game,x,riverCenter(x) + side*(8.7+rng()*3.9))
    }
    // Small groves and occasional lone trees on the exposed headlands.
    for (let i=0; i<200; i++) {
      const cx = rng()*212-106, cz = rng()*212-106
      const size = 1 + Math.floor(rng()*5)
      for (let j=0; j<size; j++) this.plant(game,cx+(rng()-.5)*18,cz+(rng()-.5)*18)
    }
    this.timber.finish(game,'Forked trunks','wood')
    this.leaves.finish(game,'Broadleaf crowns and river willows','canopy')
    this.pines.finish(game,'Ridgeline cypresses','pine')
  }

  private plant(game: Game, x: number, z: number, accent?: number) {
    // Leave room for a low view along the arch from the southeastern bank.
    if (x>8 && x<17 && z>8 && z<14) {
      x += 8
      z += 5
    }
    if (inHarbor(x,z) || inFord(x,z) || isClearing(x,z)) return
    if (Math.abs(x)<8 && Math.abs(z)<18) return
    if (z>0 && z<30 && Math.abs(x-z*.54)<5.5) return
    const bank = getRiverSDF(x,z)
    if (bank < .95 || getIslandSDF(x,z)>-5 || getPathSDF(x,z)<2.8) return
    const y = getTerrainHeight(x,z)
    if (y<.85 || getTerrainNormal(x,z).y<.83) return
    const base = new THREE.Vector3(x,y,z)
    if (this.positions.some(other => other.distanceToSquared(base)<19)) return
    this.positions.push(base)
    const rng = this.rng
    const willow = bank < 5 && rng()<.76
    const pine = !willow && (y>5.8 || rng() < .19)
    const scale = .76 + rng()*.58
    const height = (pine ? 6.5 : 4.35)*scale
    const radius = (pine ? .3 : .41)*scale
    game.terrain.shadeGround(x,z,scale*(pine ? 3.6 : 5),.41)
    game.terrain.shadeGround(x,z,1.65*scale,.76)
    const color = bark[Math.floor(rng()*bark.length)]
    this.timber.add(color,x,y+height*.5-.22,z,radius,height+.44,radius,rng()*6.28)
    {const tagged=game.physics.world.createCollider(
      RAPIER.ColliderDesc.cylinder(height*.5,radius*.87).setTranslation(x,y+height*.5,z),
    );game.physics.audioMaterial?.set(tagged.handle,'wood')}
    if (pine) {
      const widths = [2.04,1.76,1.41,1.06]
      const shades = [0x24674b,0x2f7a44,0x3e8e52,0x599e56]
      for(let i=0; i<4; i++) {
        const width = widths[i]*scale
        this.pines.add(shades[i],x,y+scale*(2.66+i*1.35),z,width,scale*3.6,width,rng() * 6.28)
      }
      return
    }
    this.crowns.push(new THREE.Vector3(x,y+height,z))
    const leafColor = willow ? 0x83b54f : crowns[Math.floor(rng()*crowns.length)]
    const tint = new THREE.Color(accent ?? leafColor)
    const yaw = rng()*Math.PI*2
    this.leaves.add(tint,x,y+height+scale*.87,z,scale*2.42,scale*1.88,scale*2.33,yaw)
    const fork = new THREE.Vector3(x,y+height*.39,z)
    for (let i=0; i<5; i++) {
      const angle = yaw+i*Math.PI*.4
      const size = (1.3+rng()*.83)*scale
      const extent = scale*(1.36+rng()*.75)
      const cx = x + Math.cos(angle)*extent, cz = z + Math.sin(angle)*extent
      const cy = y + height - rng()*.96*scale
      const top = new THREE.Vector3(cx,cy,cz)
      this.timber.branch(color,fork,top,radius*.58)
      const shade = tint.clone().offsetHSL(.04*(rng()-.5),.02,.1*(rng()-.62))
      this.leaves.add(shade,cx,cy,cz,size,size*.83,size,angle,.17*rng())
      if (!willow) continue
      for(let j=-1; j<=1; j++) {
        const azimuth = angle + .41*j
        const reach = size*.81, length = scale*(1.43+rng()*.92)
        const drape = shade.clone().multiplyScalar(.75 + .3*rng())
        this.leaves.add(drape,cx + reach*Math.cos(azimuth),cy-length*.54,
          cz + reach*Math.sin(azimuth),scale*.54,length,scale*.57,azimuth,.08)
      }
    }
  }
}
