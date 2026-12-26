import {
  InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2,
} from 'three'
import type { Game } from '../../engine/Game'
import { getTerrainHeight, random, riverCenter } from '../terrain/TerrainMath'

const vertexShader = /* glsl */ `
attribute vec4 spawn;
attribute float kind;
uniform float uTime, uDaylight, uRain, uSnow, uWindStrength;
uniform vec2 uWindDirection, uDrift;
uniform vec3 uFocusPosition;
varying vec2 vPoint;
varying vec4 vTint;
varying float vKind;

void main() {
  float seed = spawn.w;
  float phase = seed * 62.83 + uTime * (.51 + seed);
  vec2 flutter = vec2(sin(phase),cos(phase*.81));
  float weather = clamp(uRain+uSnow,0.,1.);
  vec3 center = spawn.xyz;
  vKind = kind;
  vPoint = position.xy * 2.;
  vec2 size;
  if (kind < .5) {
    // Per-fly world anchors keep the night lights over the water and woodland clearings.
    center.xz += flutter*1.22;
    center.y += .24*sin(phase*2.);
    float pulse = .61+.39*sin(phase*2.65);
    size = vec2(.29+.12*pulse);
    vTint = vec4(1.,.82,.21,(1.-smoothstep(.12,.8,uDaylight))*pulse*(1.-.85*weather));
  } else {
    bool precipitation = kind > 2.5;
    float falling;
    if (precipitation) {
      bool rain = kind > 3.5;
      falling = rain ? 15. : 1.67;
      if (!rain) center.xz += flutter*.89;
      center.xz += uDrift*(rain ? 1.8 : 1.);
      size = (rain ? vec2(.021,.75) : vec2(.084)) * (.71+.65*seed);
      vTint = rain ? vec4(.69,.88,1.,.58*uRain) : vec4(.98,.99,1.,.93*uSnow);
      vTint.rgb *= .46 + .54*uDaylight;
    } else {
      bool petal = kind > 1.5;
      falling = petal ? .62 : .14;
      center.xz += uDrift*(.62+seed*.26)+flutter*.63;
      center.y += flutter.x*.4;
      size = petal ? vec2(.12,.067*abs(sin(phase*2.))) : vec2(.055);
      vTint = petal ? vec4(1.,.64,.54,.88) : vec4(1.,.81,.34,.78);
      vTint.a *= (1.-weather)*uDaylight;
    }
    // Wrap the volume in world space so following the proxy creates parallax.
    vec3 span = vec3(44.,precipitation ? 25. : 14.,44.);
    vec3 corner = uFocusPosition - vec3(22.,6.,22.);
    center.y -= uTime * falling * (.76+.42*seed);
    center = mod(center-corner,span)+corner;
    vTint.a *= 1.-smoothstep(16.,22.,distance(center.xz,uFocusPosition.xz));
  }
  float dist = distance(center,cameraPosition);
  vTint.a *= smoothstep(1.5,4.,dist) * (1.-smoothstep(42.,84.,dist));
  vec4 mv = viewMatrix*vec4(center,1.);
  vec2 offset = position.xy*size;
  if (kind > 3.5) {
    vec3 streak = vec3(-uWindDirection.x,0.,-uWindDirection.y)*(.16*uWindStrength);
    streak.y = 1.;
    vec2 slope = (mat3(viewMatrix)*streak).xy;
    offset = vec2(offset.x,0.)+offset.y*slope;
  } else if (kind > 1.5 && kind < 2.5) {
    float a = 2.*phase;
    offset = mat2(cos(a),sin(a),-sin(a),cos(a))*offset;
  }
  mv.xy += offset;
  gl_Position = projectionMatrix*mv;
}
`

const fragmentShader = /* glsl */ `
varying vec2 vPoint;
varying vec4 vTint;
varying float vKind;
void main() {
  float r = length(vPoint);
  float alpha = 1. - smoothstep(.56,1.,r);
  vec3 color = vTint.rgb;
  if (vKind < .5) {
    float core = 1.-smoothstep(.1,.27,r);
    alpha = core + .43*exp(-4.2*r);
    color += vec3(.0,.17,.59)*core;
  } else if (vKind > 1.5 && vKind < 2.5) {
    alpha *= smoothstep(-1.,-.85+abs(vPoint.y)*.35,vPoint.x);
  }
  gl_FragColor = vec4(color,clamp(vTint.a*alpha,0.,1.));
  #include <colorspace_fragment>
}
`

export class AmbientParticles {
  constructor(game: Game) {
    const rng = random(2497)
    const seeds: number[] = []
    const kinds: number[] = []
    const drift = new Vector2()
    for (let i=0; i<205; i++) {
      const x = (rng()-.5)*(i<40 ? 28 : 197)
      const z = riverCenter(x)+(rng()-.5)*14
      seeds.push(x,Math.max(0,getTerrainHeight(x,z))+.62+1.7*rng(),z,rng())
      kinds.push(0)
    }
    const grove=random(135)
    for(const tree of game.trees.positions.slice(0,80)){
      for(let j=0;j<4;j++){
        const x=tree.x+grove()*6-3,z=tree.z+grove()*6-3
        seeds.push(x,getTerrainHeight(x,z)+.7+grove()*1.5,z,grove())
        kinds.push(0)
      }
    }
    for (let i=0; i<310; i++) {
      seeds.push(rng()*44,rng()*14,rng()*44,rng())
      kinds.push(i%5 ? 1 : 2)
    }
    const ambientCount = kinds.length
    for (let i=0; i<5200; i++) {
      seeds.push(rng()*44,rng()*25,rng()*44,rng())
      kinds.push(3 + i%2)
    }
    const geometry = new InstancedBufferGeometry()
    const quad = new PlaneGeometry(1,1)
    geometry.index = quad.index
    geometry.setAttribute('position',quad.attributes.position)
    geometry.setAttribute('spawn',new InstancedBufferAttribute(new Float32Array(seeds),4))
    geometry.setAttribute('kind',new InstancedBufferAttribute(new Float32Array(kinds),1))
    const material = new ShaderMaterial({
      uniforms: { ...game.uniforms, uDrift: { value: drift } },
      vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false,
    })
    const particles = new Mesh(geometry, material)
    particles.name = 'Blossoms, fireflies and precipitation'
    particles.frustumCulled = false
    particles.renderOrder = 3
    game.scene.add(particles)
    game.ticker.add(10, dt => {
      particles.visible=!game.points?.active?.room
      const u = game.uniforms
      drift.addScaledVector(u.uWindDirection.value, dt*u.uWindStrength.value)
      const weatherCount = game.settings.quality === 'High' ? 5200 : 2600
      geometry.instanceCount = ambientCount + (u.uRain.value+u.uSnow.value > .001 ? weatherCount : 0)
    })
  }
}
