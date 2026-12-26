import * as T from 'three'
import type {Game} from './Game'

// One full-screen pass shares the same samples for foreground blur and soft highlights.
export class IslandLens{
 private target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),stencilBuffer:false})
 private screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 private uniforms={
  frame:{value:this.target.texture},depthMap:{value:this.target.depthTexture},
  offset:{value:new T.Vector2()},clip:{value:new T.Vector2()},focus:{value:0},
  grade:{value:0},compact:{value:false}
 }
 private quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:this.uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 p;
   void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 p;
   uniform sampler2D frame,depthMap;
   uniform vec2 offset,clip;
   uniform float focus,grade;
   uniform bool compact;
   void main(){
    float depth=texture2D(depthMap,p).r;
    float range=clip.x*clip.y/(clip.y-depth*(clip.y-clip.x));
    float blur=1.-smoothstep(.38,.71,range/max(.01,focus));
    vec3 center=texture2D(frame,p).rgb;
    vec3 sum=vec3(0.),bloom=vec3(0.);
    float taps=compact?4.:8.;
    for(int i=0;i<8;i++){
      if(float(i)>=taps)break;
      vec2 dir=vec2(i%2==0?-1.:1.,(i/2)%2==0?-1.:1.);
      if(i>=4)dir=vec2(dir.x-dir.y,dir.x+dir.y);
      vec3 s=texture2D(frame,p+dir*offset*(1.45+blur*1.7)).rgb;
      sum+=s;
      bloom+=max(s-vec3(.73),vec3(0.));
    }
    vec3 c=mix(center,sum/taps,.58*blur)+bloom*(.26/taps);
    c*=mix(vec3(.97,1.,1.04),vec3(1.035,1.007,.974),grade);
    c*=1.-.105*dot(p-.5,p-.5);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 constructor(gl:T.WebGLRenderer){
  if(gl.extensions.has('EXT_color_buffer_float')&&!matchMedia('(pointer:coarse)').matches){
   this.target.texture.type=T.HalfFloatType
   this.target.samples=2
  }
  this.quad.frustumCulled=false
 }
 render(game:Game,gl:T.WebGLRenderer){
  const camera=game.camera.instance,u=this.uniforms
  const low=game.settings.quality==='Low'
  const size=gl.getDrawingBufferSize(u.offset.value)
  this.target.setSize(size.x,size.y)
  size.set(1/size.x,1/size.y)
  u.clip.value.set(camera.near,camera.far)
  u.focus.value=game.points.active||game.inputs.mode!=='drive'||game.camera.lookingUp?0:
    Math.min(32,camera.position.distanceTo(game.car.position))
  u.compact.value=low
  u.grade.value=game.uniforms.uDaylight.value
  gl.setRenderTarget(this.target)
  gl.render(game.scene,camera)
  gl.setRenderTarget(null)
  gl.render(this.quad,this.screen)
 }
}
