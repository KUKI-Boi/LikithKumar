import * as T from 'three'
import type {Game} from '../../engine/Game'

// Erode a moving 3D noise field through the shell, exposing the far wall.
const noise = `
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float field(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
 return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+y+x),f.x),f.y),
            mix(mix(hash(i+z),hash(i+z+x),f.x),mix(hash(i+z+y),hash(i+z+y+x),f.x),f.y),f.z);
}
`
export function fireballs(game:Game){
 const sphere=new T.IcosahedronGeometry(1,6)
 const pixels=new Uint8Array(128*128*4).fill(255)
 for(let i=0;i<128*128;i++){
  const d=Math.hypot(i%128-63.5,Math.floor(i/128)-63.5)/64
  pixels[4*i+3]=255*(1-T.MathUtils.smoothstep(d,.06,1))
 }
 const halo=new T.DataTexture(pixels,128,128)
 halo.magFilter=halo.minFilter=T.LinearFilter
 halo.needsUpdate=true
 const pool=Array.from({length:8},(_,i)=>{
  const time={value:0}
  const mat=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{time,seed:{value:i*4.72}},
   vertexShader:`
    uniform float time,seed;
    varying vec3 local;
    ${noise}
    void main(){
     local=position;
     float bulge=field(position*2.+seed+vec3(0.,-time*.6,0.));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position*(.91+.18*bulge),1.);
    }`,
   fragmentShader:`
    uniform float time,seed;
    varying vec3 local;
    ${noise}
    void main(){
     vec3 p=local*2.35+seed+vec3(.16,-.61,.08)*time;
     float n=field(p)+.18*field(p*2.75);
     float edge=n+.04-1.27*pow(time/2.8,1.65);
     if(edge<0.)discard;
     float heat=edge-.22*smoothstep(1.25,2.65,time);
     vec3 color=mix(vec3(.105,.036,.024),vec3(.33,.075,.017),smoothstep(-.12,.01,heat));
     color=mix(color,vec3(1.,.28,.005),smoothstep(.012,.055,heat));
     color=mix(color,vec3(1.,.97,.035),smoothstep(.065,.16,heat));
     gl_FragColor=vec4(mix(vec3(1.,1.,.8),color,smoothstep(.0,.17,time)),1.);
    }`
  })
  const ball=new T.Mesh(sphere,mat)
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xff5b0b,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const origin=new T.Vector3()
  game.scene.add(ball,glow)
  ball.visible=glow.visible=false
  return {ball,glow,time,origin}
 })
 let next=0
 game.bus.on('crateExploded',({position})=>{
  const b=pool[next++%pool.length]
  b.origin.copy(position)
  b.time.value=0
  b.ball.visible=b.glow.visible=true
 })
 game.bus.on('worldReset',()=>{for(const b of pool)b.ball.visible=b.glow.visible=false})
 game.ticker.add(10,dt=>{
  for(const {ball,glow,time,origin} of pool){
   if(!ball.visible)continue
   const t=time.value+=dt
   if(t>=2.8){ball.visible=glow.visible=false;continue}
   const radius=.28+2.12*(1-Math.exp(-6*t))+.22*t
   ball.position.copy(origin)
   ball.position.y+=1.2*(1-Math.exp(-3*t))+.75*t
   ball.scale.setScalar(radius)
   glow.position.copy(ball.position)
   glow.scale.setScalar(radius*3.8)
   glow.material.opacity=.57*(1-T.MathUtils.smoothstep(t,.35,2.22))
  }
 })
}
