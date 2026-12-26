import {wheelLocations} from '../../../pickup.js'
import {pickupScale,mountHeight} from './VehicleConfig'
import R from '@dimforge/rapier3d-compat'
import {Vector3,Quaternion,MathUtils} from 'three'
import type {Game} from '../../engine/Game'
import {getSurfaceWeights} from '../terrain/TerrainMath'
import {config as c} from './VehicleConfig'
import {RespawnManager} from './RespawnManager'

const normalDamping=1.8
const zero=new Vector3()
export class PhysicalVehicle {
  readonly body:R.RigidBody
  readonly controller:R.DynamicRayCastVehicleController
  readonly position=new Vector3()
  readonly rotation=new Quaternion()
  readonly velocity=new Vector3()
  readonly up=new Vector3(0,1,0)
  readonly forward=new Vector3(0,0,-1)
  readonly recovery=new RespawnManager(this)
  readonly wheels=wheelLocations.map(([x,z])=>({
    mount:new Vector3(x*pickupScale,mountHeight,z*pickupScale),
    point:new Vector3(),normal:new Vector3(0,1,0),contact:false,
    surface:getSurfaceWeights(0,32),length:c.suspensionRestLength,previous:c.suspensionRestLength,
    roll:0,lastRoll:0,steer:0,raised:false
  }))
  private previous=new Vector3()
  private oldRotation=new Quaternion()
  private current=new Vector3()
  private orientation=new Quaternion()
  stuck=false
  private blockedTime=0
  private blastTime=0
  private jump=false
  private cooldown=0
  private steering=0
  speed=0
  signedSpeed=0
  grounded=0
  boost=1
  boosting=false
  braking=false
  drifting=false
  revision=0
  constructor(private game:Game){
    const physics=game.physics,world=physics.world
    this.body=world.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(.14).setAngularDamping(normalDamping).setCcdEnabled(true).setCanSleep(false))
    world.createCollider(R.ColliderDesc.cuboid(.93,.375,1.83).setTranslation(0,-.08,0).setMass(18).setFriction(.32)
      .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(45),this.body)
    const vehicle=this.controller=world.createVehicleController(this.body)
    vehicle.indexUpAxis=1
    vehicle.setIndexForwardAxis=2
    this.wheels.forEach(({mount},i)=>{
      vehicle.addWheel(mount,{x:0,y:-1,z:0},{x:1,y:0,z:0},c.suspensionRestLength,c.radius)
      vehicle.setWheelMaxSuspensionTravel(i,c.travel)
      vehicle.setWheelMaxSuspensionForce(i,420)
    })
    this.recovery.reset(0)
    game.ticker.add(2,()=>{
      const input=game.inputs.state
      if(input.honkPressed)game.bus?.emit("honk",undefined)
      if(input.respawnPressed)this.recovery.reset(input.boost?0:undefined)
      this.jump ||= input.jumpPressed
    })
    physics.beforeStep=dt=>this.prePhysicsUpdate(dt)
    physics.afterStep=()=>this.capture()
    game.ticker.add(5,dt=>this.postPhysicsUpdate(dt))
  }
  teleport(x:number,y:number,z:number,yaw:number){
    this.blastTime=0
    this.body.setAngularDamping(normalDamping)
    this.position.set(x,y,z)
    this.rotation.setFromAxisAngle(new Vector3(0,1,0),yaw)
    this.body.setTranslation(this.position,true)
    this.body.setRotation(this.rotation,true)
    this.body.setLinvel(zero,true)
    this.body.setAngvel(zero,true)
    this.previous.copy(this.current.copy(this.position))
    this.oldRotation.copy(this.orientation.copy(this.rotation))
    this.velocity.setScalar(0)
    this.speed=this.signedSpeed=this.grounded=this.steering=0
    this.jump=false
    for(const w of this.wheels) w.contact=false
    this.blockedTime=0
    this.stuck=false
    this.revision++
  }
  blast(offset:Vector3,distance:number,contact?:Vector3){
    // A stack detonates across several steps. Launch once for the whole stack.
    if(this.blastTime>0)return
    const body=this.body
    if(distance>4.5){
      offset.y=Math.max(.7,offset.y+1.6)
      body.applyImpulse(offset.normalize().multiplyScalar(body.mass()*(1-distance/7.5)*6),true)
      return
    }
    const center=new Vector3().copy(body.translation())
    const lever=contact?contact.clone().sub(center):offset.clone().negate()
    const away=offset.clone().setY(0).normalize()
    if(contact)away.lerp(lever.clone().setY(0).normalize().negate(),.38).normalize()
    const velocity=new Vector3().copy(body.linvel())
    const closing=MathUtils.clamp(-velocity.dot(away),0,24)
    const scatter=()=>Math.random()*2-1
    const lift=10.9-.41*distance+.17*closing+scatter()*1.3
    // Preserve tangential motion on a glancing hit and rebound along the blast.
    const impulse=away.clone().multiplyScalar(5.2+.89*closing+scatter())
    impulse.addScaledVector(new Vector3(away.z,0,-away.x),scatter()*1.45)
    impulse.y=Math.max(0,lift-velocity.y)

    // Spread the load over the chassis. A corner hit twists both axes, while
    // a broadside hit mainly rolls the truck around its long axis.
    lever.applyQuaternion(this.orientation.clone().invert())
    lever.set(
      MathUtils.clamp(lever.x,-.93,.93)*.21+scatter()*.077,
      -.08+MathUtils.clamp(lever.y,-.45,.45)*.18,
      MathUtils.clamp(lever.z,-1.83,1.83)*.29+scatter()*.16
    )
    const point=lever.applyQuaternion(this.orientation).add(center)
    body.setAngularDamping(.7)
    body.applyImpulseAtPoint(impulse.multiplyScalar(body.mass()),point,true)
    this.blastTime=3
    this.cooldown=.45
  }
  prePhysicsUpdate(dt:number){
    if(this.blastTime>0){
      this.blastTime=Math.max(0,this.blastTime-dt)
      if(this.blastTime<2.7&&this.grounded>=2)this.blastTime=0
      if(!this.blastTime)this.body.setAngularDamping(normalDamping)
    }
    const {body,controller:v}=this,input=this.game.inputs.state
    this.forward.set(0,0,-1).applyQuaternion(this.orientation)
    this.up.set(0,1,0).applyQuaternion(this.orientation)
    this.velocity.copy(body.linvel())
    this.signedSpeed=this.forward.dot(this.velocity)
    this.speed=Math.hypot(this.velocity.x,this.velocity.z)
    const demand=input.throttle-input.reverse
    const stopping=demand*this.signedSpeed<-.65
    this.braking=stopping||input.brake
    this.drifting=input.brake&&this.speed>2
    this.boosting=input.boost&&!this.braking&&demand>=0&&this.boost>0
    this.boost=MathUtils.clamp(this.boost+dt*(this.boosting?-c.boostDrain:input.boost?0:c.boostRecharge),0,1)
    const cap=this.boosting?c.boostSpeed:demand<0?11:c.maxSpeed
    const angle=MathUtils.lerp(c.steerMaxAngle,c.steerMinAngle,Math.min(1,this.speed/c.maxSpeed))
    this.steering=MathUtils.damp(this.steering,-input.steer*angle,10,dt)
    const power=(this.boosting?c.maxEngineForce+c.boostForce:demand*c.maxEngineForce)*MathUtils.clamp(cap-this.speed,0,1)
    this.wheels.forEach((w,i)=>{
      const raised=input.hydraulics[i]
      v.setWheelSuspensionRestLength(i,c.suspensionRestLength+(raised?c.hydraulicLift:0))
      v.setWheelSuspensionStiffness(i,c.suspensionStiffness)
      v.setWheelSuspensionCompression(i,c.suspensionDamping)
      v.setWheelSuspensionRelaxation(i,c.suspensionDamping*.88)
      if(raised&&!w.raised&&w.contact)this.game.bus?.emit("hydraulicsUsed",i)
      if(raised&&!w.raised&&w.contact)body.applyImpulseAtPoint({x:0,y:c.hydraulicImpulse,z:0},w.point,true)
      w.raised=raised
      v.setWheelSteering(i,i<2?this.steering:0)
      v.setWheelFrictionSlip(i,input.brake&&i>=2?c.driftRearGrip:c.grip)
      v.setWheelSideFrictionStiffness(i,input.brake&&i>=2?.22:1)
      v.setWheelEngineForce(i,stopping||input.brake?0:power/4)
      v.setWheelBrake(i,stopping?1.5:input.brake?(i>=2?3:.38):power?0:.09)
    })
    this.cooldown-=dt
    if(this.grounded>=2){
      if(this.jump&&this.cooldown<=0){
        body.applyImpulse({x:0,y:c.jumpImpulse,z:0},true)
        this.game.bus?.emit('jump',undefined)
        this.cooldown=c.jumpCooldown
      }
      const torque=this.up.clone().cross(new Vector3(0,1,0)).multiplyScalar(c.antiRollStrength*dt)
      torque.y=this.drifting?(this.steering*32-body.angvel().y*6)*dt:0
      body.applyTorqueImpulse(torque,true)
    }
    this.jump=false
    // Keep tires loaded over the convex arch without restricting deliberate jumps.
    const {x,z}=this.current
    if(Math.abs(x)<3.3&&Math.abs(z)<10&&this.cooldown<=0&&this.up.y>.7){
      const load=Math.min(45,this.velocity.z**2*.081)
      body.applyImpulse({x:0,y:-18*dt*load,z:0},true)
    }
    v.updateVehicle(dt)
  }
  private capture(){
    this.previous.copy(this.current)
    this.current.copy(this.body.translation())
    this.oldRotation.copy(this.orientation)
    this.orientation.copy(this.body.rotation())
    this.grounded=0
    const v=this.controller
    this.wheels.forEach((w,i)=>{
      w.previous=w.length
      w.length=v.wheelSuspensionLength(i)??c.suspensionRestLength
      w.lastRoll=w.roll
      w.roll=v.wheelRotation(i)??0
      w.steer=v.wheelSteering(i)??0
      if(w.contact=v.wheelIsInContact(i)){
        this.grounded++
        w.point.copy(v.wheelContactPoint(i)!)
        w.normal.copy(v.wheelContactNormal(i)!)
        w.surface=getSurfaceWeights(w.point.x,w.point.z)
      }
    })
  }
  postPhysicsUpdate(dt:number){
    const a=this.game.physics.alpha
    this.position.lerpVectors(this.previous,this.current,a)
    this.rotation.slerpQuaternions(this.oldRotation,this.orientation,a)
    const input=this.game.inputs.state
    const pushing=Math.abs(input.throttle-input.reverse)>.6&&!input.brake
    this.blockedTime=pushing&&this.speed<.65?this.blockedTime+dt:0
    this.stuck=this.blockedTime>2
    this.recovery.update(dt)
    this.game.uniforms.uFocusPosition.value.copy(this.position)
  }
}
