import * as T from 'three'
import type {Game} from './Game'
import type {Point} from '../world/interactive/InteractivePoints'

const ease=(t:number)=>T.MathUtils.smoothstep(t,0,1)
const clamp=T.MathUtils.clamp

// Walk in world space so the same doorway, exhibits and vehicle stay visible.
export class Walkthrough{
 private point?:Point
 private phase:'enter'|'tour'|'walk'|'exit'='enter'
 private clock=0
 private yaw=0
 private pitch=0
 private step=0
 private aim=new T.Vector3()
 private home=new T.Vector3()
 private start=new T.Vector3()
 private startQ=new T.Quaternion()
 private goal=new T.Vector3()
 private threshold=new T.Vector3()
 private dir=new T.Vector3()
 private view=new T.Vector3()
 private startFov=47
 private revision=0
 private drag?:{x:number;y:number;distance:number;model?:Point}
 private focused?:Point
 constructor(private game:Game){
  const canvas=game.renderer.instance.domElement
  canvas.addEventListener('pointerdown',e=>{
   if(game.points.guided||!game.points.active?.room)return
   const ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),game.camera.instance)
   let model:Point|undefined,nearest=Infinity
   for(const point of game.points.list){
    if(!point.demo||point.room!==game.points.active.room)continue
    const hit=ray.intersectObject(point.demo.model,true).find(h=>h.object.visible)
    if(hit&&hit.distance<nearest){model=point;nearest=hit.distance}
   }
   this.drag={x:e.clientX,y:e.clientY,distance:0,model}
   canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
   const d=this.drag
   if(!d||!game.points.active?.room||this.phase==='enter')return
   const dx=e.clientX-d.x,dy=e.clientY-d.y
   d.distance+=Math.abs(dx)+Math.abs(dy)
   d.x=e.clientX;d.y=e.clientY
   if(d.distance<3)return
   if(d.model?.demo){
    d.model.demo.model.rotation.y+=dx*.012
    return
   }
   this.manual()
   this.yaw+=dx*.005
   this.pitch=clamp(this.pitch-dy*.004,-1.1,1.1)
  })
  canvas.addEventListener('pointercancel',()=>this.drag=undefined)
  canvas.addEventListener('pointerup',e=>{
   const d=this.drag
   this.drag=undefined
   if(!d||d.distance>5||!game.points.active?.room||this.phase==='enter')return
   const ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),game.camera.instance)
   const hit=d.model??this.facing(ray.ray.direction)
   if(hit?.demo&&hit===game.points.active){hit.demo.toggle();return}
   if(hit){this.focused=undefined;game.points.inspect(hit)}
  })
 }
 private manual(){
  if(this.phase==='walk')return
  this.game.camera.instance.getWorldDirection(this.dir)
  this.yaw=Math.atan2(this.dir.x,-this.dir.z)
  this.pitch=Math.asin(this.dir.y)
  this.phase='walk'
 }
 private facing(dir:T.Vector3){
  const camera=this.game.camera.instance
  for(const p of this.game.points.list){
   if(p.room!==this.point?.room)continue
   const dot=dir.dot(p.normal)
   if(dot>-.1)continue
   const rel=this.view.subVectors(p.focusLookAt,camera.position)
   const t=rel.dot(p.normal)/dot
   if(t<=0)continue
   rel.addScaledVector(dir,-t)
   if(Math.abs(rel.y)<1.4&&Math.hypot(rel.x,rel.z)<2.06)return p
  }
 }
 private begin(){
  const camera=this.game.camera.instance
  this.start.copy(camera.position)
  this.startQ.copy(camera.quaternion)
  this.startFov=camera.fov
  this.clock=0
 }
 update(dt:number){
  const {points,inputs,car,viewport,camera:{instance:cam,controls}}=this.game
  const p=points.active
  if(p?.room)this.revision=car.revision
  if(!p?.room&&!this.point)return false
  if(p?.room&&(p!==this.point||this.focused!==p)){
   const newRoom=this.point?.room!==p.room
   const entering=!this.point||this.phase==='exit'||(this.phase==='enter'&&this.clock<.76)
   if(!this.point){
    this.aim.subVectors(controls.target,car.position)
    if(this.aim.length()>8)this.aim.set(0,0,0)
    this.home.subVectors(cam.position,controls.target)
    if(this.home.length()>43||this.home.z<5)this.home.set(10,14,20)
   }
   this.begin()
   this.phase=entering?'enter':'tour'
   this.point=this.focused=p
   this.threshold.copy(p.room.origin).add(new T.Vector3(0,1.69,2.1))
   if(points.guided){
    this.phase='tour'
    if(newRoom){
     this.start.copy(p.room.origin).add(new T.Vector3(0,1.85,-.6))
     this.startQ.identity()
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)this.clock=1
   }
  }else if(!p?.room&&this.phase!=='exit'){
   this.begin()
   this.phase='exit'
   this.drag=undefined
   inputs.touchWalk.set(0,0)
  }
  const point=this.point!,room=point.room!
  controls.enabled=false
  inputs.walking=!!p
  this.clock+=dt
  cam.aspect=viewport.ratio
  const fov=clamp(65+20*(1-cam.aspect),59,76)
  const range=clamp(3.6/cam.aspect,3.48,5.9)
  const goal=this.goal.copy(point.focusLookAt).addScaledVector(point.normal,range)
  goal.y=room.origin.y+2.08
  const t=this.clock
  if(this.phase==='exit'){
   const a=ease(t/.85),b=this.revision!==car.revision?1:ease((t-.85)/.63)
   // Straighten in the aisle before backing through the narrow doorway.
   cam.position.lerpVectors(this.start,this.threshold,a)
   cam.position.x=T.MathUtils.lerp(this.start.x,room.origin.x,ease(a*1.86))
   cam.position.z=T.MathUtils.lerp(this.start.z,room.origin.z-1.8,Math.min(1,a*2))
   if(a>.5)cam.position.z=T.MathUtils.lerp(room.origin.z-1.8,this.threshold.z,(a-.5)*2)
   cam.position.lerp(goal.copy(car.position).add(this.aim).add(this.home),b)
   cam.lookAt(this.view.copy(room.origin).add(new T.Vector3(0,1.6,-4)).lerp(goal.sub(this.home),b))
   cam.quaternion.slerp(this.startQ,1-a)
   cam.fov=T.MathUtils.lerp(this.startFov,60,b)
   if(b===1){
    this.point=this.focused=undefined
    controls.target.copy(car.position).add(this.aim)
   }
  }else if(this.phase==='enter'){
   const a=ease(t/.76),b=ease((t-.76)/1.5)
   cam.position.lerpVectors(this.start,this.threshold,a).lerp(goal,b)
   if(a===1)cam.position.x=T.MathUtils.lerp(room.origin.x,goal.x,ease((b-.46)/.54))
   cam.position.y+=Math.sin(b*Math.PI*9)*.035*Math.sin(Math.PI*b)
   cam.fov=T.MathUtils.lerp(this.startFov,fov,a)
   cam.lookAt(this.view.copy(room.origin).add(new T.Vector3(0,1.7,-6)).lerp(point.focusLookAt,b))
   cam.quaternion.slerp(this.startQ,1-a)
   if(b===1)this.phase='tour'
  }else{
   if(!points.guided&&(inputs.walk.lengthSq()||inputs.turn))this.manual()
   cam.fov=fov
   if(this.phase==='tour'){
    const a=ease(t/.92)
    cam.position.lerpVectors(this.start,goal,a)
    cam.position.y+=.025*Math.sin(5*Math.PI*a)
    cam.lookAt(point.focusLookAt)
    cam.quaternion.slerp(this.startQ,1-a)
   }else{
    this.yaw+=inputs.turn*dt*1.85
    const {x,z,y}=room.origin,move=inputs.walk
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    this.step+=move.length()*dt*10
    cam.position.x=clamp(cam.position.x+dt*3.65*(s*move.y+c*move.x),x-3.82,x+3.82)
    cam.position.z=clamp(cam.position.z+dt*3.65*(-c*move.y+s*move.x),z-6.66,z-.95)
    cam.position.y=T.MathUtils.damp(cam.position.y,y+1.76+.034*Math.sin(this.step)*move.length(),9,dt)
    cam.rotation.set(this.pitch,-this.yaw,0,'YXZ')
    const hit=this.facing(cam.getWorldDirection(this.dir))
    if(hit&&hit!==this.point){
     this.point=this.focused=hit
     points.inspect(hit)
    }
   }
  }
  cam.updateProjectionMatrix()
  this.game.uniforms.uCameraPos.value.copy(cam.position)
  return true
 }
}
