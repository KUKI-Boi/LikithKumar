import {receiveClouds} from '../atmosphere/CloudShadows'
import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type {Game} from '../../engine/Game'
import {getPathSDF, getTerrainColor, getTerrainHeight, SEGMENTS, SIZE} from './TerrainMath'

const resolution = 1024
const pixels = resolution/SIZE

export class Terrain {
  readonly geometry = new T.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2)
  private readonly shade = new Uint8Array(resolution*resolution)
  readonly contact = new T.DataTexture(this.shade,resolution,resolution,T.RedFormat)

  // Accumulate static contact shading as props are placed. The entire island
  // shares one texture, including objects beyond the tracking shadow camera.
  shadeGround(x:number,z:number,radius:number,strength=.52,depth=radius) {
    const cx = (x+SIZE/2)*pixels-.5, cz = (z+SIZE/2)*pixels-.5
    const rx = radius*pixels, rz = depth*pixels
    for (let j=Math.max(0,Math.ceil(cz-rz));j<=Math.min(resolution-1,cz+rz);j++) {
      for (let i=Math.max(0,Math.ceil(cx-rx));i<=Math.min(resolution-1,cx+rx);i++) {
        const d = Math.max(0,1-((i-cx)/rx)**2-((j-cz)/rz)**2)
        const index = j*resolution+i
        this.shade[index] = Math.max(this.shade[index],Math.round(255*strength*d*d))
      }
    }
  }

  constructor(game:Game) {
    this.contact.magFilter = T.LinearFilter
    this.contact.minFilter = T.LinearMipmapLinearFilter
    this.contact.generateMipmaps = true
    this.contact.needsUpdate = true
    const geometry = this.geometry
    const position = geometry.getAttribute('position')
    const colors = new Float32Array(position.count*3)
    const path = new Float32Array(position.count)
    for (let i=0; i<position.count; i++) {
      const x = position.getX(i), z = position.getZ(i)
      position.setY(i,getTerrainHeight(x,z))
      getTerrainColor(x,z).toArray(colors,i*3)
      path[i] = getPathSDF(x,z)
    }
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    geometry.setAttribute('pathDistance',new T.BufferAttribute(path,1))
    geometry.computeVertexNormals()
    const material = new T.MeshStandardMaterial({vertexColors:true,roughness:1})
    material.onBeforeCompile = shader => {
      receiveClouds(game,shader)
      shader.uniforms.uWetness = game.uniforms.uWetness
      shader.uniforms.uTime = game.uniforms.uTime
      shader.uniforms.uSnowAmount = game.uniforms.uSnowAmount
      shader.uniforms.uContact = {value:this.contact}
      shader.vertexShader = `
        attribute float pathDistance;
        varying vec3 vGround;
        varying vec2 vMask;
      ` + shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vGround = position;
        vMask = vec2(pathDistance, normal.y);
      `)
      shader.fragmentShader = `
        uniform float uSnowAmount,uWetness,uTime;
        uniform sampler2D uContact;
        varying vec3 vGround;
        varying vec2 vMask;
      ` + shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float dust = fract(sin(dot(floor(vGround.xz * 7.),vec2(17.15,91.73)))*12345.);
        float track = 1.-smoothstep(.09,.28,abs(vMask.x+1.29+.044*sin(vGround.z*1.7+vGround.x)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.539,.319,.138),
          .68*track*smoothstep(1.0,1.8,vGround.y));
        diffuseColor.rgb *= 1.+.035*(dust-.5);
        vec2 rut=vGround.xz+vec2(.17,.09)*sin(vGround.zx*5.);
        float grooves=abs(sin(rut.x*4.2+rut.y*1.6)+.57*cos(rut.y*6.3));
        float wear=(1.-smoothstep(.035,.145,grooves))*smoothstep(.35,.89,sin(rut.x*1.2)*cos(rut.y*2.3));
        diffuseColor.rgb*=1.-wear*.22*(1.-smoothstep(-.32,.06,vMask.x));
        float grain = step(.975, dust) * (1.-smoothstep(.16,.4,length(fract(vGround.xz*7.)-.5)));
        diffuseColor.rgb *= 1.-.16*grain*(1.-smoothstep(-.2,.5,vMask.x));
        float court=1.-smoothstep(5.4,6.5,length((vGround.xz-vec2(7.8,21.4))*vec2(.73,1.14)));
        vec2 brick=vGround.xz*vec2(.86,1.52);
        brick.x+=mod(floor(brick.y),2.)*.5;
        vec2 seam=abs(fract(brick)-.5);
        float joints=smoothstep(.444,.49,max(seam.x,seam.y));
        float tile=fract(sin(dot(floor(brick),vec2(23.1,7.4)))*4853.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.51,.242)*(.95+.085*tile-.085*joints),court);
        diffuseColor.rgb*=1.-uWetness*(.14+.19*(1.-smoothstep(-.3,.35,vMask.x)));
        float frost = smoothstep(.54,.95,vMask.y)*smoothstep(.04,.78,vGround.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84,.9,1.), uSnowAmount*frost);
        diffuseColor.rgb *= 1.-texture2D(uContact,vGround.xz/${SIZE.toFixed(1)}+.5).r * vec3(1.,.92,.8);
        if(vGround.y<0.){
          vec2 bed=vGround.xz*3.2;
          bed+=.64*sin(bed.yx*.84+uTime*.73);
          float glint=1.-smoothstep(.0,.24,abs(sin(bed.x+uTime*.56)+cos(bed.y-uTime*.48)));
          diffuseColor.rgb=mix(vec3(.32,.45,.32),vec3(.018,.135,.165),smoothstep(.0,3.8,-vGround.y));
          diffuseColor.rgb+=vec3(.18,.26,.19)*glint*(1.-smoothstep(.4,3.6,-vGround.y));
        }
      `)
    }
    const ground = new T.Mesh(geometry,material)
    ground.name = 'Island terrain'
    ground.receiveShadow = true
    game.scene.add(ground)
    const collider = RAPIER.ColliderDesc.trimesh(
      new Float32Array(position.array),new Uint32Array(geometry.getIndex()!.array)
    )
    {const tagged=game.physics.world.createCollider(collider);game.physics.audioMaterial?.set(tagged.handle,'stone')}
  }
}
