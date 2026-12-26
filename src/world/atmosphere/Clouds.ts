import { DodecahedronGeometry, DynamicDrawUsage, InstancedMesh, MathUtils, Object3D, ShaderMaterial, Vector2 } from 'three'
import type { Game } from '../../engine/Game'
import { random } from '../terrain/TerrainMath'

const vertexShader = /* glsl */ `
uniform float uTime, uCloudCover;
varying float vFade;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal, vRay;
void main() {
  // Slowly build and dissipate individual lobes while keeping their bases level.
  float seed=float(gl_InstanceID);
  float growth=sin(uTime*.18+seed*1.73)+.5*sin(uTime*.31+seed*.53);
  vec3 shape=vec3(1.+.064*growth,1.+.13*growth,1.+.05*growth);
  shape*=1.+uCloudCover*.26;
  vec4 world = instanceMatrix * vec4(position*shape,1.);
  world.y+=(shape.y-1.)*length(instanceMatrix[1].xyz)*.68;
  vFade=1.-smoothstep(248.,295.,max(abs(instanceMatrix[3].x),abs(instanceMatrix[3].z)));
  mat3 basis = mat3(instanceMatrix);
  basis[0]*=shape.x;
  basis[1]*=shape.y;
  basis[2]*=shape.z;
  vLocal=position;
  vRay=inverse(basis)*(world.xyz-cameraPosition);
  vNormal = normalize(basis*(normal/vec3(dot(basis[0],basis[0]),
     dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const fragmentShader = /* glsl */ `
uniform vec3 uSunDirection, uHorizon, uSunColor;
uniform float uDaylight, uCloudCover;
uniform float uTime;
uniform bool uCompact;
varying float vFade;
varying vec3 vLocal, vRay;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec3 n = normalize(vNormal);
  float brightness = clamp(.6*n.y+.42+.26*dot(n,uSunDirection),0.,1.);
  vec3 shade = mix(vec3(.048,.06,.13),vec3(.60,.77,.90),uDaylight);
  vec3 color = mix(shade, uSunColor * 1.06, brightness * (.26+.74*uDaylight));
  float rim = 1. - abs(dot(n,normalize(vWorld-cameraPosition)));
  float dusk = 1.-smoothstep(.0,.5,abs(uSunDirection.y));
  color += dusk * vec3(.92,.32,.07) * pow(rim,2.);
  color *= 1. - .62*uCloudCover;
  float distanceFog = smoothstep(140.,375.,distance(vWorld,cameraPosition))*.75;
  float fade = smoothstep(12.,32.,distance(vWorld,cameraPosition))
    * (1.-smoothstep(26.,45.,cameraPosition.y));
  // Integrate the cloud lobe along the camera ray, using fewer samples on phones.
  vec3 ray=normalize(vRay);
  float lengthInCloud=max(0.,-2.*dot(ray,vLocal));
  float density=0.;
  float steps=uCompact?3.:7.;
  for(int i=0;i<7;i++){
    if(float(i)>=steps)break;
    vec3 p=vLocal+ray*(float(i)+.5)*lengthInCloud/steps;
    float billow=dot(sin(p*5.+uTime*.12),cos(p.yzx*4.))*.055;
    density+=smoothstep(.0,.6,1.-dot(p,p)+billow);
  }
  float opacity=1.-exp(-density*lengthInCloud*2.9/steps);
  color+=uSunColor*pow(max(0.,dot(normalize(vWorld-cameraPosition),uSunDirection)),8.)*(1.-opacity)*.32;
  gl_FragColor = vec4(mix(color,uHorizon,distanceFog),fade*opacity*vFade);
  #include <colorspace_fragment>
}
`

export class Clouds {
  constructor(game: Game) {
    const velocity = new Vector2()
    const material = new ShaderMaterial({
      vertexShader, fragmentShader, toneMapped: false,
      uniforms: { ...game.uniforms, uCompact:{value:false} },
      transparent: true,depthWrite:false,
    })
    const count = 38
    const cloud = new InstancedMesh(new DodecahedronGeometry(1,0),material,count*7)
    cloud.instanceMatrix.setUsage(DynamicDrawUsage)
    cloud.name = 'Cumulus bank'
    cloud.renderOrder=-2
    const rng = random(1584)
    const temp = new Object3D()
    const banks: {center:Vector2, speed:number, offsets:Vector2[]}[] = []
    // Rings keep a clearing in the first view, and the tall center lobes
    // let each bank read as a single silhouette from the ground.
    for (let i=0; i<count; i++) {
      const theta = i*2.39996 + rng()*.25
      const distance = 70+rng()*182
      const x = Math.sin(theta)*distance, z = Math.cos(theta)*distance
      const altitude=rng()
      const y = 39+altitude*30, size = 5+rng()*6
      const offsets:Vector2[]=[]
      banks.push({center:new Vector2(x,z),speed:.76+.53*altitude,offsets})
      for (let j=0; j<7; j++) {
        const t = j / 3 - 1
        const h = 1.2 - Math.abs(t)*.6
        temp.position.set(x + t*size*2.1, y + h*size*.35,z + (rng()-.5)*size*.7)
        offsets.push(new Vector2(temp.position.x-x,temp.position.z-z))
        temp.scale.set(size*(.72+rng()*.48), size*h*(.45+rng()*.35), size*.95)
        temp.rotation.y = rng()*Math.PI
        temp.updateMatrix()
        cloud.setMatrixAt(i*7+j,temp.matrix)
      }
    }
    cloud.frustumCulled = false
    game.scene.add(cloud)
    game.ticker.add(10, dt => {
      const {uWindStrength, uWindDirection, uCameraPos,uTime} = game.uniforms
      cloud.count=(game.settings.quality==='High'?count:20)*7
      material.uniforms.uCompact.value=game.settings.quality==='Low'
      cloud.visible = uCameraPos.value.y < 45
      // Smooth changes of wind heading, with faster flow at higher altitudes.
      const speed=3.6*Math.sqrt(uWindStrength.value)
      velocity.x=MathUtils.damp(velocity.x,uWindDirection.value.x*speed,.8,dt)
      velocity.y=MathUtils.damp(velocity.y,uWindDirection.value.y*speed,.8,dt)
      const matrices=cloud.instanceMatrix.array
      for(let i=0;i<count;i++){
        const bank=banks[i],center=bank.center
        const gust=1+.09*Math.sin(uTime.value*.27+i*.71)
        center.addScaledVector(velocity,dt*bank.speed*gust)
        // Wrap the whole bank only after its outermost lobes have faded out.
        if(Math.abs(center.x)>326)center.x-=Math.sign(center.x)*652
        if(Math.abs(center.y)>326)center.y-=Math.sign(center.y)*652
        if(i*7>=cloud.count)continue
        for(let j=0;j<7;j++){
          const index=(i*7+j)*16
          matrices[index+12]=center.x+bank.offsets[j].x
          matrices[index+14]=center.y+bank.offsets[j].y
        }
      }
      if(cloud.visible)cloud.instanceMatrix.needsUpdate=true
      game.cloudShadows?.update(game,cloud)
    })
  }
}
