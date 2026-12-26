import {CanvasTexture,LinearFilter,MathUtils,Vector3,type InstancedMesh,type WebGLProgramParametersWithUniforms} from 'three'
import type {Game} from '../../engine/Game'

// A soft opacity field in sun space. Every receiver samples the same sun ray,
// including elevated tree crowns and the water on either side of the shore.
export const cloudGLSL=`
uniform sampler2D uCloudShadow;
uniform vec3 uCloudLight;
float cloudLight(vec3 p){
 vec2 uv=.5+(p.xz-p.y*uCloudLight.xy)/640.;
 float border=max(abs(uv.x-.5),abs(uv.y-.5));
 return 1.-uCloudLight.z*texture2D(uCloudShadow,uv).r*(1.-smoothstep(.43,.5,border));
}
`
export function receiveClouds(game:Game,shader:WebGLProgramParametersWithUniforms){
 const shadows=game.cloudShadows
 if(!shadows)return
 Object.assign(shader.uniforms,shadows.uniforms)
 shader.vertexShader='varying vec3 vCloudPoint;\n'+shader.vertexShader.replace('#include <fog_vertex>',`
   #include <fog_vertex>
   vCloudPoint=cameraPosition+mvPosition.xyz*mat3(viewMatrix);
 `)
 shader.fragmentShader=cloudGLSL+'varying vec3 vCloudPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=mix(totalEmissiveRadiance,outgoingLight,cloudLight(vCloudPoint));
   #include <opaque_fragment>
 `)
}

export class CloudShadows{
 private readonly canvas=Object.assign(document.createElement('canvas'),{width:512,height:512})
 private readonly ctx=this.canvas.getContext('2d',{alpha:false})!
 private readonly puff=Object.assign(document.createElement('canvas'),{width:64,height:64})
 readonly uniforms={
  uCloudShadow:{value:new CanvasTexture(this.canvas)},
  uCloudLight:{value:new Vector3()}
 }
 constructor(){
  const tex=this.uniforms.uCloudShadow.value
  tex.flipY=false
  tex.generateMipmaps=false
  tex.minFilter=LinearFilter
  const brush=this.puff.getContext('2d')!
  const gradient=brush.createRadialGradient(32,32,0,32,32,32)
  gradient.addColorStop(0,'rgba(255,255,255,.81)')
  gradient.addColorStop(.48,'rgba(255,255,255,.57)')
  gradient.addColorStop(1,'rgba(255,255,255,0)')
  brush.fillStyle=gradient
  brush.fillRect(0,0,64,64)
 }
 update(game:Game,cloud:InstancedMesh){
  const {uSunDirection,uCloudCover,uTime}=game.uniforms
  const sun=uSunDirection.value,light=this.uniforms.uCloudLight.value
  const elevation=Math.max(.16,sun.y)
  light.set(sun.x/elevation,sun.z/elevation,
   .42*MathUtils.smoothstep(sun.y,.04,.33)*(1-.85*uCloudCover.value))
  if(light.z===0)return
  const c=this.ctx,m=cloud.instanceMatrix.array
  c.fillStyle='#000'
  c.fillRect(0,0,512,512)
  const time=uTime.value,cover=1+uCloudCover.value*.26
  for(let i=0;i<cloud.count;i++){
   const k=i*16,x=m[k+12],z=m[k+14]
   const fade=1-MathUtils.smoothstep(Math.max(Math.abs(x),Math.abs(z)),248,295)
   if(!fade)continue
   const growth=Math.sin(time*.18+i*1.73)+.5*Math.sin(time*.31+i*.53)
   const sy=(1+.13*growth)*cover
   const h=m[k+13]+(sy-1)*m[k+5]*.68
   const px=256+.8*(x-h*light.x),pz=256+.8*(z-h*light.y)
   // Extend the projected ellipse along the sun direction at low angles.
   const r=.8*(Math.hypot(m[k],m[k+2])*(1+.064*growth)*cover+2.5)
   const a=Math.hypot(r,.8*m[k+5]*sy*Math.hypot(light.x,light.y))
   if(px < -a||px>512+a||pz < -a||pz>512+a)continue
   c.globalAlpha=fade
   c.setTransform(sun.x, sun.z,-sun.z,sun.x,px,pz)
   const norm=Math.max(.0001,Math.hypot(sun.x,sun.z))
   c.drawImage(this.puff,-a/norm,-r/norm,2*a/norm,2*r/norm)
  }
  c.resetTransform()
  c.globalAlpha=1
  this.uniforms.uCloudShadow.value.needsUpdate=true
 }
}
