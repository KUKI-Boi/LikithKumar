import {Walkthrough} from './Walkthrough'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import type {Game} from './Game'
import {getDriveableHeight} from '../world/terrain/TerrainMath'
import {cameraConfig as cfg} from '../world/vehicle/VehicleConfig'

export class Camera{
  startTime=Infinity
  lookingUp=false
  welcoming=true
  readonly instance=new T.PerspectiveCamera(47,1,.15,1000)
  readonly controls:OrbitControls
  constructor(game:Game){
    const camera=this.instance,car=game.car
    const orbit=this.controls=new OrbitControls(camera,game.renderer.instance.domElement)
    orbit.enableDamping=true
    orbit.screenSpacePanning=false
    orbit.maxPolarAngle=Math.PI*.48
    orbit.touches.ONE=null
    orbit.touches.TWO=T.TOUCH.DOLLY_ROTATE
    orbit.target.copy(car.position)
    camera.position.copy(car.position).add(new T.Vector3(-5,15,18))
    const change=new T.Vector3(),offset=new T.Vector3(),polar=new T.Spherical()
    const button=document.querySelector<HTMLButtonElement>('#camera')!
    const toggle=()=>{cfg.mode=cfg.mode==='Follow'?'Free':'Follow'}
    button.onclick=toggle
    let distance=0,elevation=0,revision=car.revision,overview=false
    const views=document.querySelectorAll<HTMLButtonElement>('[data-view]')
    const flightStart=new T.Vector3(),flightAim=new T.Vector3(),destination=new T.Vector3()
    let flight=1
    for(const b of views){
      b.onclick=()=>{
        for(const other of views)other.setAttribute('aria-pressed',String(b===other))
        const name=b.dataset.view
        flightStart.copy(camera.position)
        flightAim.copy(orbit.target)
        flight=reduced?1:0
        overview=name==='island'
        if(overview){
          this.startTime=game.time.elapsed-1.1
          cfg.mode='Free'
          orbit.target.set(0,0,12)
          destination.set(30,296,165).sub(orbit.target).multiplyScalar(Math.max(1,.95/game.viewport.ratio)).add(orbit.target)
          camera.position.copy(destination)
        }else{
          car.recovery.reset(name==='bridge'?1:6)
          cfg.mode='Follow'
        }
      }
    }
    const walk=new Walkthrough(game)
    const framing=new T.Vector3()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    let pier=0,pace=0,meadow=0
    let tilt=0
    let approach=0
    let opening=1
    const startDrive=()=>{if(game.inputs.mode!=='start')this.welcoming=false}
    game.renderer.instance.domElement.addEventListener('pointerdown',startDrive)
    game.renderer.instance.domElement.addEventListener('wheel',startDrive)
    const from=new T.Vector3(),look=new T.Vector3(),home=new T.Vector3()
    const focusPosition=new T.Vector3(),focusTarget=new T.Vector3()
    let last=undefined as typeof game.points.active,progress=1
    game.ticker.add(6,dt=>{
      if(walk.update(dt)){
        flight=1
        tilt=0
        if(overview){overview=false;distance=elevation=0}
        cfg.mode='Follow'
        return
      }
      const point=game.points.active
      if(point||game.inputs.state.cameraTogglePressed||game.inputs.state.throttle||game.inputs.state.reverse)flight=1
      if(flight<1){
        orbit.enabled=false
        flight=Math.min(1,flight+dt/1.14)
        const s=flight*flight*(3-2*flight)
        if(overview){
          orbit.target.set(0,0,12)
        }else{
          orbit.target.copy(car.position)
          destination.set(-5,15,20).add(car.position)
        }
        orbit.target.lerp(flightAim,1-s)
        camera.position.lerpVectors(flightStart,destination,s)
        camera.position.y+=12*Math.sin(Math.PI*s)
        camera.lookAt(orbit.target)
        camera.aspect=game.viewport.ratio
        camera.updateProjectionMatrix()
        game.uniforms.uCameraPos.value.copy(camera.position)
        return
      }
      orbit.enabled=game.inputs.mode==='drive'
      if(last!==point){
        if(!last)home.subVectors(camera.position,orbit.target)
        if(overview)home.set(16,15,18)
        overview=false
        last=point;progress=0
        from.copy(camera.position);look.copy(orbit.target)
        cfg.mode='Follow'
      }
      if(point||progress<1){
        progress=Math.min(1,progress+dt/.68)
        const ease=progress*progress*(3-2*progress)
        focusTarget.copy(point?.focusLookAt??car.position)
        focusPosition.copy(focusTarget)
        camera.aspect=game.viewport.ratio
        if(point){
          const range=point.width*Math.max(1.26,1.55/camera.aspect)
          focusPosition.addScaledVector(point.normal,range)
          focusPosition.y+=range*.19
        }else focusPosition.add(home)
        camera.position.lerpVectors(from,focusPosition,ease)
        orbit.target.lerpVectors(look,focusTarget,ease)
        camera.lookAt(orbit.target)
        camera.fov=47
        camera.updateProjectionMatrix()
        game.uniforms.uCameraPos.value.copy(camera.position)
        return
      }
      if(game.inputs.state.cameraTogglePressed)toggle()
      const jumped=revision!==car.revision
      if(jumped){revision=car.revision;cfg.mode='Follow'}
      const follow=cfg.mode==='Follow'
      if(follow&&overview){overview=false;distance=elevation=0}
      if(follow&&car.speed>1)for(const view of views)if(view.getAttribute('aria-pressed')==='true')view.setAttribute('aria-pressed','false')
      orbit.enablePan=!follow
      orbit.minDistance=follow?12:3
      orbit.maxDistance=follow?(this.welcoming?58:42):680
      const label=follow?'Following':'Free orbit'
      if(button.textContent!==label){
        button.textContent=label
        button.setAttribute('aria-pressed',String(follow))
      }
      const entry=game.points.entrances.find(p=>p.room&&Math.abs(p.pad.x-car.position.x)<10&&Math.abs(p.pad.z-car.position.z)<11)
      const proximity=entry?1-T.MathUtils.smoothstep(entry.pad.distanceTo(car.position),3,10):0
      approach=jumped?proximity:T.MathUtils.damp(approach,follow?proximity:0,4,dt)
      if(jumped||!follow||car.speed>.55||game.inputs.state.jumpPressed)startDrive()
      if(!this.welcoming&&!Number.isFinite(this.startTime))this.startTime=game.time.elapsed
      const progressIntro=Math.min(1,(game.time.elapsed-this.startTime)/1.1)
      opening=this.welcoming?1:1-progressIntro*progressIntro*(3-2*progressIntro)
      if(follow){
        const narrow=T.MathUtils.clamp((.9-game.viewport.ratio)/.48,0,1)
        const atStart=1-T.MathUtils.smoothstep(Math.hypot(car.position.x-7,car.position.z-17.5),1.2,8)
        meadow=T.MathUtils.damp(meadow,narrow*atStart,4,dt)
        const port=1-T.MathUtils.smoothstep(Math.hypot(car.position.x-7,car.position.z-84),6,21)
        pier=T.MathUtils.damp(pier,port,2.6,dt)
        pace=T.MathUtils.damp(pace,reduced?0:T.MathUtils.smoothstep(car.speed,5,23),3.1,dt)
        framing.set(0,entry?.zone==='Contact'?4:2.2,-3.8).multiplyScalar(approach)
        framing.z+=pier*2.3
        framing.x+=pier*1.35
        framing.y+=pier*1.25
        framing.y-=opening*.25
        framing.x+=meadow*2.15
        framing.z+=meadow*1.65
        change.copy(car.position).add(framing).addScaledVector(car.velocity,cfg.lookAhead).sub(orbit.target)
        if(!jumped&&opening!==1)change.multiplyScalar(1-Math.exp(-cfg.followSmoothing*dt))
        orbit.target.add(change)
        camera.position.add(change)
      }
      polar.setFromVector3(offset.subVectors(camera.position,orbit.target))
      if(cfg.distance!==distance)polar.radius=cfg.distance
      if(cfg.elevation!==elevation)polar.phi=T.MathUtils.degToRad(90-cfg.elevation)
      if(opening>.002&&follow&&!entry){
        polar.theta=-.27+opening*(.08*Math.sin(game.time.elapsed*.22)-.12)
        polar.radius=T.MathUtils.lerp(26,26*Math.max(1,1.02/game.viewport.ratio),opening)
        polar.phi=T.MathUtils.degToRad(57-opening*1)
      }
      if(jumped&&entry){polar.theta=.24;polar.radius=26;polar.phi=T.MathUtils.degToRad(57)}
      if(jumped&&car.position.x>30)polar.theta=.12
      if(game.race?.active&&follow){
        const heading=Math.atan2(-car.forward.x,-car.forward.z)
        polar.theta+=Math.atan2(Math.sin(heading-polar.theta),Math.cos(heading-polar.theta))*(1-Math.exp(-dt*4))
      }
      polar.theta-=game.inputs.orbit.x*dt*2
      polar.phi=T.MathUtils.clamp(polar.phi-game.inputs.orbit.y*dt,.1,1.5)
      camera.position.copy(orbit.target).add(offset.setFromSpherical(polar))
      orbit.update(dt)
      const input=game.inputs.state
      if(input.throttle||input.reverse||input.jumpPressed||game.inputs.mode!=='drive')this.lookingUp=false
      tilt=T.MathUtils.damp(tilt,this.lookingUp?1:0,this.lookingUp?4:8,dt)
      if(tilt>.001)camera.rotateX((Math.PI/2-orbit.getPolarAngle()+.37)*tilt)
      camera.position.y=Math.max(camera.position.y,1,getDriveableHeight(camera.position.x,camera.position.z)+1)
      if(!overview){
        cfg.distance=distance=orbit.getDistance()
        cfg.elevation=elevation=90-T.MathUtils.radToDeg(orbit.getPolarAngle())
      }
      camera.aspect=game.viewport.ratio
      const portrait=follow&&!this.welcoming?T.MathUtils.clamp(1-camera.aspect,0,.6)*12:0
      camera.fov=T.MathUtils.damp(camera.fov,47+portrait+approach*13+(follow?pace*4+pier*3+meadow*12*(1-opening):0)+(car.boosting&&follow?cfg.boostFovKick:0),6,dt)
      camera.updateProjectionMatrix()
      game.uniforms.uCameraPos.value.copy(camera.position)
    })
  }
}
