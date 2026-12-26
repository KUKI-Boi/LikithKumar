import {TopographicLoader} from '../ui/TopographicLoader'
import * as T from 'three'
import type {Game} from './Game'

// Cut a window into the live frame. The welcome court writes stencil bit 0
// so its branches, lamp and bench can project above the rim.
export class Arrival {
  private uniforms={
    time:{value:0}, aspect:{value:1}, radius:{value:0}
  }
  private mask=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:this.uniforms, depthTest:false,depthWrite:false,
    stencilWrite:true,stencilWriteMask:0,stencilFunc:T.NotEqualStencilFunc,stencilRef:1,
    vertexShader:`varying vec2 p;
      void main(){ p=position.xy; gl_Position=vec4(p,0.,1.); }`,
    fragmentShader:`varying vec2 p;
      uniform float aspect,radius,time;
      void main(){
        float opening=1.-smoothstep(.9,1.55,radius);
        vec2 q=vec2(p.x*aspect,p.y*1.65+.22*opening*min(aspect,1.));
        q.x*=1.-.29*opening*smoothstep(.0,.6,-p.y);
        float theta=atan(q.y,q.x);
        float d=length(q)-radius+.032*sin(5.*theta+time)+.017*sin(9.*theta-time)+.011*cos(14.*theta);
        float px=max(fwidth(d),.0001);
        if(d < -px) discard;
        float coast=1.-smoothstep(0.,.048,d);
        float foam=1.-smoothstep(0.,2.*px,abs(d));
        float ripple=1.-smoothstep(0.,1.3*px,abs(d-.065-.009*sin(time*2.)));
        float alpha=max(max(foam,.88*coast),.68*ripple);
        gl_FragColor=vec4(mix(vec3(.08,.64,.66),vec3(1.,1.,.92),max(foam,ripple))*alpha,alpha);
      }`
  }))
  private camera=new T.Camera()
  private started=Infinity
  readonly loader:TopographicLoader
  get uRevealRadius(){return this.loader.radius}
  constructor(private game:Game){
    this.loader=new TopographicLoader(game)
    this.mask.frustumCulled=false
  }
  open(){this.started=performance.now();this.loader.open()}
  enter(){this.loader.enter()}
  render(gl:T.WebGLRenderer){
    const now=performance.now()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const t=Math.min(1,Math.max(0,(now-this.started)/550))
    const out=this.uRevealRadius/160
    if(out>=1){
      this.mask.material.dispose()
      this.mask.geometry.dispose()
      this.game.renderer.arrival=undefined
      return
    }
    const a=this.game.viewport.ratio
    const r=Math.min(.88,.91*a)
    this.uniforms.aspect.value=a
    this.uniforms.time.value=reduced?0:now*.00065
    this.uniforms.radius.value=r*(reduced?1:1-.8*(1-t)**3)
      + (Math.hypot(a,1.65)+.15-r)*out*out*(3-2*out)
    gl.autoClear=false
    gl.render(this.mask,this.camera)
    gl.autoClear=true
  }
}
