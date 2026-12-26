import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import type {Game} from '../../engine/Game'
const zero=new T.Vector3()
function snapshot(body:R.RigidBody){
 return {position:new T.Vector3().copy(body.translation()),quaternion:new T.Quaternion().copy(body.rotation())}
}
type Pose=ReturnType<typeof snapshot>
export class DynamicPropsManager{
 readonly props=new Map<string,{id:string,mesh:T.Object3D,body:R.RigidBody,initial:Pose,prev:Pose,next:Pose,scale:T.Vector3,pop:number,still:boolean,lastVelocity:T.Vector3}>()
 constructor(private game:Game){
  const physics=game.physics,after=physics.afterStep
  physics.afterStep=dt=>{
   after?.(dt)
   for(const p of this.props.values()){
    if(p.body.isSleeping())continue
    // Light props may move without exceeding Rapier's contact force threshold.
    if(p.id.startsWith('hero-')){
     const velocity=p.body.linvel()
     const impulse=p.lastVelocity.distanceTo(velocity)*p.body.mass()
     if(impulse>2.4&&game.car.position.distanceToSquared(p.next.position)<400){
      game.bus.emit('physicsCollision',{material:'block',impulse,position:p.next.position.clone(),pitch:physics.pitch?.get(p.body.collider(0).handle)})
     }
     p.lastVelocity.copy(velocity)
    }
    p.still=false
    p.prev.position.copy(p.next.position)
    p.prev.quaternion.copy(p.next.quaternion)
    p.next.position.copy(p.body.translation())
    p.next.quaternion.copy(p.body.rotation())
   }
  }
  game.ticker.add(4,dt=>this.syncVisuals(dt))
 }
 register(id:string,mesh:T.Object3D,size:T.Vector3,mass=2.2,shape?:R.ColliderDesc){
  if(this.props.has(id))throw Error('Duplicate prop '+id)
  const world=this.game.physics.world,{x,y,z}=mesh.position
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(mesh.quaternion))
  const collider=world.createCollider((shape??R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2)).setMass(mass).setFriction(.65).setRestitution(.15),body)
  const material=id.startsWith('hero-')?'block':id.startsWith('hazard')?'crate':id.startsWith('pin')||id==='ball'?'pin':'wood'
  this.game.physics.audioMaterial?.set(collider.handle,material)
  if(material==='block')this.game.physics.pitch?.set(collider.handle,1.28-Math.min(.48,size.x*.29))
  if(material==='pin'||material==='block'||material==='crate'){
   collider.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
   collider.setContactForceEventThreshold(material==='pin'?16:45)
  }
  body.sleep()
  this.props.set(id,{id,mesh,body,initial:snapshot(body),prev:snapshot(body),next:snapshot(body),scale:mesh.scale.clone(),pop:0,still:true,lastVelocity:new T.Vector3()})
  this.game.scene.add(mesh)
 }
 syncVisuals(dt:number){
  const a=this.game.physics.alpha
  for(const p of this.props.values()){
   if(p.pop>0){
    p.pop=Math.max(0,p.pop-dt)
    p.mesh.scale.copy(p.scale).multiplyScalar(1-.15*(p.pop*4)**3)
   }
   if(p.still)continue
   p.still=p.body.isSleeping()
   p.mesh.position.lerpVectors(p.prev.position,p.next.position,p.still?1:a)
   p.mesh.quaternion.slerpQuaternions(p.prev.quaternion,p.next.quaternion,p.still?1:a)
  }
 }
 reset(id:string){
  const p=this.props.get(id)
  if(!p)return
  const {body,initial,mesh}=p
  body.setEnabled(true);mesh.visible=true
  body.setTranslation(initial.position,true)
  body.setRotation(initial.quaternion,true)
  body.setLinvel(zero,true)
  body.setAngvel(zero,true)
  body.sleep()
  for(const pose of [p.prev,p.next,mesh]){
   pose.position.copy(initial.position)
   pose.quaternion.copy(initial.quaternion)
  }
  p.lastVelocity.setScalar(0)
  p.pop=.25;p.still=true
 }
 resetAll(){
  const dirty=[...this.props.values()].some(p=>!p.body.isEnabled()||p.mesh.position.distanceTo(p.initial.position)>.25||p.mesh.quaternion.angleTo(p.initial.quaternion)>.3)
  this.game.bus?.emit("worldReset",dirty)
  for(const id of this.props.keys())this.reset(id)
  this.game.events.dispatchEvent(new Event('worldReset'))
 }
}
