import {cloudGLSL} from '../atmosphere/CloudShadows'
import {auroraGLSL} from '../atmosphere/NightSky'
import {
  Color, DataTexture, FloatType, Mesh, PlaneGeometry, RGBAFormat, ShaderMaterial,
  UniformsLib, UniformsUtils, Vector4, MeshBasicMaterial, DoubleSide, Matrix4,
} from 'three'
import type { Game } from '../../engine/Game'
import { getTerrainHeight, riverCenter, SEGMENTS, SIZE } from '../terrain/TerrainMath'

function buildDepthMap() {
  const side = SEGMENTS + 1
  const data = new Float32Array(side * side * 4)
  for (let i = 0; i < side; i++) {
    const x = SIZE * (i / SEGMENTS - .5)
    const center = riverCenter(x)
    const slope = (riverCenter(x + .2) - riverCenter(x - .2)) / .4
    for (let j = 0; j < side; j++) {
      const z = SIZE * (j / SEGMENTS - .5)
      const offset = (i + j * side) * 4
      data[offset] = -getTerrainHeight(x, z)
      data[offset + 1] = z - center
      data[offset + 2] = slope
    }
  }
  const texture = new DataTexture(data, side, side, RGBAFormat, FloatType)
  texture.needsUpdate = true
  return texture
}

const vertexShader = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
varying vec3 vWorld;
void main() {
  vec4 worldPosition = modelMatrix * vec4(position,1.);
  vec4 mvPosition = viewMatrix * worldPosition;
  vec3 transformedNormal = normalMatrix * normal;
  vWorld = worldPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  #include <shadowmap_vertex>
}
`

const fragmentShader = /* glsl */ `
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vWorld;
uniform sampler2D uBathymetry, uFoamMap;
uniform vec4 uBoat, uFord;
uniform vec3 uShallow, uMid, uDeep, uWaterTint, uHorizon, uSunColor, uSunDirection;
${auroraGLSL}
${cloudGLSL}
uniform float uTime, uWaveTime, uFoamScale, uDaylight, uCloudCover, uRain, uWindStrength;

// Interpolate within the same triangles as the collider. Hardware bilinear
// sampling would incorrectly round away the foam at sharp riverbank corners.
vec3 sampleBed(vec2 uv) {
  vec2 grid = uv * GRID_CELLS;
  ivec2 origin = ivec2(floor(grid));
  vec2 ab = fract(grid);
  int stride = 1;
  if(ab.x + ab.y > 1.) {
    origin += ivec2(1);
    ab = 1. - ab;
    stride = -1;
  }
  return texelFetch(uBathymetry, origin, 0).rgb * (1. - ab.x - ab.y)
    + texelFetch(uBathymetry, origin + ivec2(stride,0), 0).rgb * ab.x
    + texelFetch(uBathymetry, origin + ivec2(0,stride), 0).rgb * ab.y;
}

float caustic(vec2 p, float time) {
  p += .25*sin(p.yx*2.8 + time*.53);
  p += .16*cos(vec2(p.x-p.y,p.y+p.x)*3.7 - time*.67);
  float field = sin(4.4*p.x+time*.24)+cos(4.6*p.y-time*.33);
  return 1.-smoothstep(.0,.28,abs(field));
}

// Independent expanding rings where drops strike the surface.
float rainRings(vec2 p, float t) {
  vec2 cell = floor(p);
  float randomPhase = fract(sin(dot(cell,vec2(17.33,5.79)))*918.21);
  vec2 center = .5+.21*sin(vec2(42.,67.)*randomPhase);
  float age = fract(t*1.8+randomPhase);
  float ring = abs(distance(fract(p),center)-age*.35);
  return (1.-smoothstep(.01,.044,ring))*(1.-age);
}

float foam(float d, float wave, float time) {
  // The inner line stays attached to shore while a second, broken line travels out.
  float edge = d + wave*.019;
  float inner = 1.-smoothstep(.055,.092,edge);
  float gap = abs(edge-.29-.071*sin(wave+time));
  float outer = 1.-smoothstep(.013,.048,gap);
  return max(inner,outer*smoothstep(-1.7,.32,wave)) * (1.-smoothstep(.46,.55,d));
}

float wash(vec2 p,vec4 source,float width,float t){
  vec2 trail=source.xy-p;
  float speed=length(source.zw);
  if(speed<.035||dot(trail,trail)>324.)return 0.;
  vec2 course=source.zw/speed;
  float along=dot(trail,course);
  float across=abs(dot(trail,vec2(-course.y,course.x)));
  float crest=abs(across-width-along*.32+.13*sin(3.*along-t*5.));
  float fade=smoothstep(.0,width,along)*(1.-smoothstep(2.,5.+10.*speed,along));
  return fade*speed*((1.-smoothstep(.06,.43,crest))*.78+
    (1.-smoothstep(.0,width,across))*(.32+.21*cos(along*6.-t*7.)));
}

void main() {
  vec2 p = vWorld.xz;
  vec2 uv = p / MAP_SIZE + .5;
  float radius = length(p);
  float dist = distance(cameraPosition,vWorld);
  vec3 bed = vec3(6.,0.,0.);
  float post = 1.;
  if(max(abs(uv.x-.5),abs(uv.y-.5)) < .499999) {
    bed = sampleBed(uv);
    post = texture2D(uFoamMap,uv).r;
  }
  float depth = max(.0,bed.x);
  vec3 color = mix(uShallow,uMid,smoothstep(.06,3.3,depth));
  color = mix(color,uDeep,smoothstep(3.,6.,depth));

  float t = uWaveTime;
  float crossStream = bed.y * inversesqrt(1.+bed.z*bed.z);
  float river = (1.-smoothstep(10.,19.,abs(crossStream))) * (1.-smoothstep(88.,116.,radius));
  float current = p.x * 2.4 + 1.1*sin(bed.y*2.9+.4*t) - 1.38*t;
  float ocean = radius * 1.74 + .66*sin(p.x*.88+p.y*.67+t*.65) - 1.2*t;
  float swell = mix(sin(ocean),sin(current),river);
  vec2 waterUV = vec2(p.x,mix(p.y,crossStream,river));
  vec2 drift = mix(p/max(1.,radius),normalize(vec2(1.,bed.z)),river);
  vec2 c = waterUV + .27*sin(p.yx*2.+.7*t);
  float a = sin(dot(c,vec2(2.6,5.4)) - t*1.6);
  float b = cos(dot(c,vec2(1.7,-5.3)) + t*1.3);
  float wave = swell + a*.76 + b*.57;
  float detail = 1. - smoothstep(35.,100.,dist);
  float agitation = min(.65+.35*uWindStrength,1.6);
  color *= 1. + agitation*((.012+.035*detail)*swell + .036*(a+b)*detail);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float fresnel = pow(1.-max(.0,viewDir.y),4.);
  vec3 normalW = normalize(vec3(.1*(a+swell)*agitation,1.,.13*(b-a)*agitation));
  if(uAurora>.001){
    vec3 reflected=reflect(-viewDir,normalize(mix(vec3(0.,1.,0.),normalW,.33)));
    color+=aurora(reflected,uTime)*(.24+.48*fresnel);
  }
  float spec = max(0.,dot(reflect(-viewDir,normalW),uSunDirection));
  float sparkle = smoothstep(1.85,2.,a+b) * smoothstep(.05,.65,swell);
  float skyLight = (1.-uCloudCover)*uDaylight;
  // School silhouettes in river coordinates, below the glints and foam.
  if(dist<48. && depth>.42 && abs(bed.y)<5. && abs(p.x)<61.){
    float reach=floor(p.x/18.);
    vec2 local=vec2(p.x-18.*reach-9.,bed.y)+.044*vec2(a,b);
    float phase=uTime*.38+reach*4.;
    for(int j=0;j<5;j++){
      float f=float(j), angle=phase-.32*f;
      vec2 q=local-vec2(4.8*sin(angle),2.*cos(angle)+.66*sin(4.*f));
      if(dot(q,q)>1.)continue;
      vec2 heading=normalize(vec2(4.8*cos(angle),-2.*sin(angle)));
      float along=dot(q,heading);
      float across=dot(q,vec2(-heading.y,heading.x))+.12*min(0.,along)*sin(uTime*9.+f);
      float body=length(vec2(along*1.95,across*5.6));
      float tail=max(abs(along+.53)*5.,abs(across)*6.+(along+.69)*2.);
      float mask=1.-smoothstep(.75,1.1,min(body,tail));
      float rise=pow(max(0.,cos(angle*1.7+f)),10.);
      vec3 scales=mix(vec3(.008,.062,.085),vec3(.98,.54,.13),rise);
      color=mix(color,scales,mask*(.57+.21*rise)*(1.-smoothstep(32.,48.,dist))*smoothstep(.42,.9,depth));
    }
  }
  float shade = 1. - (1.-getShadowMask()) * (.17+.27*skyLight);
  vec3 glitter = uSunColor*(smoothstep(.97,.997,spec)*.53 + .67*sparkle);
  color += skyLight*detail*glitter;
  // Large swells stay readable from the overview, where the close-up
  // caustics would be smaller than a pixel.
  if (depth>3. && dist>35.) {
    float offshore = (1.-detail)*smoothstep(3.,6.,depth);
    vec2 q = p*.2 + .4*sin(p.yx*.063+t*.12);
    float crest = sin(q.y*2.4+.8*sin(q.x)-t*.62)+cos(q.x*.72-q.y*1.6+t*.34);
    float gust = sin(q.x*.38+q.y*.13)+sin(q.y*.27-t*.12);
    color *= 1.+offshore*(.042*gust+.018*crest);
    color += offshore*skyLight*vec3(.12,.25,.31)
      * smoothstep(1.89,2.,crest)*smoothstep(.46,1.45,gust);
  }
  if(depth < 3.8 && detail > 0.) {
    float shimmer = caustic(p - drift*t*.088,t) * (1.-smoothstep(.6,3.8,depth));
    color += vec3(.24,.54,.44) * shimmer * (.21+.095*swell) * skyLight * detail;
  }
  if(uRain>.001 && detail>0.) color += vec3(.31,.36,.44)*rainRings(p*1.6,uTime)*uRain*detail;
  color = mix(color*uWaterTint,uHorizon,.58*fresnel);
  float scale = max(.001,uFoamScale);
  float froth = foam(min(depth,post*.67)/scale,wave,t*1.82);
  froth *= (1.-smoothstep(.46,.55,min(depth,post*.57))) * smoothstep(.0,.12,uFoamScale);
  color = mix(color,vec3(.91,1.,.98)*uWaterTint,froth*.94);
  float wake=wash(p,uBoat,1.37,t)+wash(p,uFord,.85,t);
  color=mix(color,vec3(.83,.98,1.)*uWaterTint,clamp(wake*(.71+.18*wave),0.,1.));
  // Even in aerial mode, fully blend to the dome before reaching any edge.
  float rim = smoothstep(295.,425.,radius);
  // Hide the finite seabed before it ends under the open ocean.
  float clarity=(1.-smoothstep(.15,3.8,depth))*.39
    + .15*(1.-smoothstep(3.8,6.,depth));
  // At a grazing angle the ray can leave the terrain beneath shallow water.
  vec2 floorPoint=p-viewDir.xz*(6./max(.001,viewDir.y));
  float margin=MAP_SIZE*.5-max(abs(floorPoint.x),abs(floorPoint.y));
  clarity*=smoothstep(0.,6.,margin);
  gl_FragColor = vec4(mix(color*shade*cloudLight(vWorld),uHorizon,rim),1.-clarity*(1.-fresnel)*(1.-froth)*detail);
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`

export class Water {
  constructor(game: Game) {
    const waveTime = { value: 0 }
    const ford=new Vector4(0,0,0,0)
    // Integrate wind changes without making the phase jump mid-wave.
    game.ticker.add(10, dt => {
      waveTime.value += dt * (.83 + .32 * game.uniforms.uWindStrength.value)
      const car=game.car
      if(car&&car.position.y<.84&&car.position.y>-.6){
        ford.set(car.position.x,car.position.z,car.velocity.x/24,car.velocity.z/24)
      }else{
        ford.z*=Math.exp(-dt*2)
        ford.w*=Math.exp(-dt*2)
      }
    })
    const material = new ShaderMaterial({
      vertexShader, fragmentShader,
      defines: { GRID_CELLS: SEGMENTS.toFixed(1), MAP_SIZE: SIZE.toFixed(1) },
      uniforms: {
        ...UniformsUtils.merge([UniformsLib.lights, UniformsLib.fog]),
        ...game.uniforms,
        ...game.cloudShadows.uniforms,
        uWaveTime: waveTime,
        uFord:{value:ford},
        uBathymetry: { value: buildDepthMap() },
        uFoamMap: { value: game.foam.texture },
        uShallow: { value: new Color(0x5ce1d6) },
        uMid: { value: new Color(0x249ec2) },
        uDeep: { value: new Color(0x155b94) },
      },
      fog: true, lights: true, toneMapped: false, transparent:true,
    })
    const water = new Mesh(new PlaneGeometry(900,900).rotateX(-Math.PI/2),material)
    water.name = 'Ocean and river'
    water.renderOrder=-1
    water.receiveShadow = true
    game.scene.add(water)
  }
}

// Mirror only the waterfront geometry. The seabed occludes deep reflections naturally.
export function shorelineReflections(game:Game){
  const mirror=new Matrix4().makeScale(1,-.68,1)
  const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,color:0xa2c6ce})
  material.onBeforeCompile=shader=>{
    shader.uniforms.wave=game.uniforms.uTime
    shader.vertexShader='uniform float wave; varying float below;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float h=(modelMatrix*vec4(position,1.)).y;
      below=h;
      transformed.x+=sin(h*9.+wave*3.)*.09;
    `)
    shader.fragmentShader='varying float below;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(below>-.015)discard;')
  }
  const sources=game.scene.children.filter((o):o is Mesh=>o instanceof Mesh&&
    /^(Bridge •|Container feeder|Harbor coaster|Moored sailboat|Coastal pier|Working waterfront|Tide Station •)/.test(o.name))
  const reflections=sources.map(source=>{
    const copy=new Mesh(source.geometry,material)
    copy.name='Reflection of '+source.name
    copy.matrixAutoUpdate=false
    game.scene.add(copy)
    return {source,copy}
  })
  game.ticker.add(10,()=>{
    for(const {source,copy} of reflections){
      const z=source.name.startsWith('Bridge')?0:88
      copy.visible=source.visible&&Math.abs(game.car.position.z-z)<42
      if(!copy.visible)continue
      source.updateMatrix()
      copy.matrix.multiplyMatrices(mirror,source.matrix)
      copy.matrixWorldNeedsUpdate=true
    }
  })
}

