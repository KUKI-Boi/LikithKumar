import {auroraGLSL,meteorGLSL,nightSky} from './NightSky'
import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three'
import type { Game } from '../../engine/Game'

const vertexShader = /* glsl */ `
varying vec3 vRay;
void main() {
  vRay = position;
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = clip.xyww;
}
`

const fragmentShader = /* glsl */ `
varying vec3 vRay;
uniform vec3 uHorizon, uZenith, uSunDirection, uSunColor;
uniform float uTime, uDaylight, uCloudCover;

${auroraGLSL}
${meteorGLSL}
float hash(vec2 p) {
  vec3 p3 = fract(p.xyx * vec3(.1031,.1030,.0973));
  p3 += dot(p3,p3.yzx + 33.33);
  return fract((p3.x+p3.y)*p3.z);
}

float starPair(vec2 p,vec2 a,vec2 b){
  vec2 line=b-a;
  float along=clamp(dot(p-a,line)/dot(line,line),0.,1.);
  float d=length(p-a-along*line);
  float glow=1.-smoothstep(.0,.44,min(length(p-a),length(p-b)));
  return glow+.075*(1.-smoothstep(.0,.21,d));
}
float constellations(vec3 dir) {
  float spin=uTime*.01309;
  dir.xz=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*dir.xz;
  vec2 p = dir.xz / (1.0 + max(dir.y, 0.)) * 205.;
  vec2 q=p-vec2(0.,-140.);
  float pattern=0.;
  if(abs(q.x)<28.&&abs(q.y)<12.){
    pattern=max(starPair(q,vec2(-25.,-4.),vec2(-12.,6.)),starPair(q,vec2(-12.,6.),vec2(0.,-3.)));
    pattern=max(pattern,starPair(q,vec2(0.,-3.),vec2(11.,8.)));
    pattern=max(pattern,starPair(q,vec2(11.,8.),vec2(21.,-7.)));
  }
  vec2 tile = floor(p);
  float r = hash(tile);
  vec2 offset = vec2(hash(tile + 5.),hash(tile + 8.)) * .66 + .17;
  float size = .025 + .038 * hash(tile + 3.);
  float coverage = 1. - smoothstep(size, size + .085, length(fract(p) - offset));
  return pattern+step(.952,r) * coverage * (.76+.24*sin(uTime*2.2+r*1600.));
}

void main() {
  vec3 dir = normalize(vRay);
  float y = max(dir.y,0.);
  float t = 1. - pow(1.-y, 4.2);
  vec3 color = mix(uHorizon,uZenith,t);
  float sun = distance(dir,uSunDirection);
  float moon = distance(dir,-uSunDirection);
  float clear = 1. - uCloudCover;
  float daylight = smoothstep(-.06,.05,uSunDirection.y);
  float dusk = 1.-smoothstep(.03,.38,abs(uSunDirection.y));
  float mu=dot(dir,uSunDirection);
  float haze=1.-exp(-.21/max(.13,y+.09));
  float mie=.36/pow(max(.04,1.64-1.6*mu),1.5);
  vec3 rayleigh=vec3(.17,.37,.78)*(.75+.75*mu*mu);
  color+=clear*daylight*haze*(rayleigh*.14+uSunColor*min(1.2,mie*.078));
  float horizon = smoothstep(.0,.045,y) * (1.-smoothstep(.045,.32,y));
  color += vec3(1.,.24,.06) * horizon * (.055+.22*dusk) * clear;
  color += clear * daylight * uSunColor * (.42*exp(-6.*sun) + .42*exp(-22.*sun));
  color += clear * (1. - smoothstep(.043,.046,sun)) * vec3(1.6,1.16,.82);
  color += clear * (1.-daylight) * vec3(.55,.76,1.)
    * (.21*exp(-12.*moon) + 1.22*(1.-smoothstep(.037,.039,moon)));
  color += vec3(.83,.9,1.) * constellations(dir) * smoothstep(.05,.3,y)
    * (1.-uDaylight) * clear;
  if(uAurora>.001)color+=aurora(dir,uTime);
  if(uStarlight>.001)color+=shootingStars(dir);
  gl_FragColor = vec4(mix(uHorizon,color,smoothstep(.0,.016,y)), 1.);
  #include <colorspace_fragment>
}
`

export class Sky {
  constructor(game: Game) {
    const material = new ShaderMaterial({
      uniforms: { ...game.uniforms, ...nightSky(game) },
      vertexShader, fragmentShader,
      side: BackSide, depthWrite: false, toneMapped: false,
    })
    const sky = new Mesh(new SphereGeometry(1, 48, 24),material)
    sky.name = 'Atmospheric dome'
    sky.frustumCulled = false
    sky.renderOrder = 100
    game.scene.add(sky)
  }
}
