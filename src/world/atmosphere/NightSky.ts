import {MathUtils,Vector3,Vector4} from 'three'
import type {Game} from '../../engine/Game'

// Sample the same curtains on the dome and along reflected water rays.
export const auroraGLSL = /* glsl */ `
uniform float uAurora;
vec3 aurora(vec3 ray,float time){
 float t=time*.16;
 vec2 q=ray.xz;
 float x=dot(q,vec2(2.7,3.2));
 float fold=sin(x+t)+.42*sin(x*2.5-t)+.16*sin(5.*x+t);
 float edge=.19+.092*fold+.095*q.x;
 float h=ray.y-edge;
 float veil=smoothstep(-.045,.012,h)*exp(-6.*max(h,0.));
 float high=h-.19-.064*sin(3.*x+t);
 float ribbon=smoothstep(-.06,.02,high)*exp(-7.*max(high,0.));
 float strand=.79+.13*sin(47.*x+fold*8.-t)+.08*sin(78.*x+t*3.);
 vec3 hue=mix(vec3(.035,.89,.38),vec3(.055,.58,.95),.5+.5*sin(x*1.4+t));
 vec3 glow=mix(hue,vec3(.46,.13,.93),smoothstep(.025,.29,h))*veil;
 glow+=mix(vec3(.1,.72,.81),vec3(.47,.13,.8),smoothstep(.0,.19,high))*ribbon*.55;
 return glow*strand*smoothstep(.015,.16,ray.y)*uAurora*(.56+.19*sin(x*.9-t));
}
`
export const meteorGLSL = /* glsl */ `
uniform vec4 uStreaks[4];
uniform float uStarlight;
vec3 shootingStars(vec3 dir){
 vec3 light=vec3(0.);
 for(int i=0;i<4;i++){
  vec4 m=uStreaks[i];
  if(m.w<=0.)continue;
  vec2 axis=vec2(sin(m.x),cos(m.x));
  if(dot(axis,dir.xz)<.35)continue;
  vec2 delta=vec2(dot(dir.xz,vec2(-axis.y,axis.x)),dir.y-m.y);
  vec2 path=vec2(.8,-.6);
  float behind=(m.z-.5)*.65-dot(delta,path);
  float width=abs(dot(delta,vec2(.6,.8)));
  float tail=smoothstep(-.006,.002,behind)*(1.-smoothstep(.0,.24,behind));
  float core=1.-smoothstep(.0004,.0038,width);
  float head=length(vec2(behind,width));
  light+=m.w*(vec3(.47,.78,1.)*tail*(core+.17*exp(-width*100.))+vec3(1.,.96,.82)*exp(-head*155.)*2.);
 }
 return light*uStarlight;
}
`

// Draw once per night, independently of weather changes.
export class NightEvents{
 private night=false
 private time=0
 private start=-1
 private shower=-1
 private next=0
 strength=0
 showering=false
 constructor(private random=Math.random){}
 update(dt:number,hour:number,cover:number){
  const dark=hour>=18||hour<6
  if(dark&&!this.night){
   this.time=0
   this.start=this.random()<.28?12+this.random()*125:-1
   this.shower=this.random()<.18?14+this.random()*160:-1
   this.next=5+this.random()*10
  }
  this.night=dark
  if(!dark){this.strength=0;this.showering=false;return 0}
  this.time+=dt
  const age=this.time-this.start
  const clear=1-MathUtils.smoothstep(cover,.15,.55)
  this.strength=this.start<0?0:clear*MathUtils.smoothstep(age,0,9)*(1-MathUtils.smoothstep(age,55,69))
  this.showering=this.shower>=0&&this.time>=this.shower&&this.time<this.shower+18
  if(this.showering)this.next=Math.min(this.next,.55)
  this.next-=dt
  if(this.next>0)return 0
  this.next=this.showering?.29+this.random()*.38:10+this.random()*21
  return clear
 }
}

export function nightSky(game:Game){
 const u=game.uniforms
 const events=new NightEvents()
 const streaks=Array.from({length:4},()=>new Vector4(0,0,2,0))
 const ray=new Vector3()
 const watch=document.createElement('button')
 watch.id='watchSky'
 watch.hidden=true
 document.body.append(watch)
 watch.onclick=()=>{game.camera.lookingUp=!game.camera.lookingUp}
 let viewed=0
 game.ticker.add(8,dt=>{
  const dark=1-MathUtils.smoothstep(u.uDaylight.value,.01,.23)
  const visibility=dark*(1-MathUtils.smoothstep(u.uCloudCover.value,.15,.55))
  const spawn=events.update(dt,game.settings.hour,u.uCloudCover.value)
  u.uAurora.value=events.strength*dark
  const outside=game.inputs.mode==='drive'&&!game.race.active&&!game.camera.welcoming
  const camera=game.camera
  camera.instance.getWorldDirection(ray)
  if(!outside||visibility<.1||game.car.speed>1)camera.lookingUp=false
  watch.hidden=!outside||visibility<.1||game.car.speed>1
  const title=camera.lookingUp?'Back to road':u.uAurora.value>.1?'Northern lights · Look up':events.showering?'Meteor shower · Look up':'Look up ✦'
  if(watch.textContent!==title)watch.textContent=title
  viewed=outside&&!document.hidden&&ray.y>-.08&&u.uAurora.value>.28?viewed+dt:0
  if(viewed>=1&&!game.achievements.value('skywatcher'))game.achievements.set('skywatcher')
  let active=false
  for(const s of streaks){
   s.z+=dt/.98
   s.w=MathUtils.smoothstep(s.z,0,.12)*(1-MathUtils.smoothstep(s.z,.65,1))
   if(s.w>0)active=true
  }
  if(spawn&&outside&&visibility>.2){
   const s=streaks.find(v=>v.z>=1)
   if(s)s.set(Math.atan2(ray.x,ray.z)+(Math.random()-.5)*Math.min(.74,game.viewport.ratio*.5),.25+Math.random()*.31,0,0)
  }
  starLight.value=active?visibility:0
 })
 const starLight={value:0}
 return {uStreaks:{value:streaks},uStarlight:starLight}
}
