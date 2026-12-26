import type {AudioMaterial} from './EventBus'
import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type {Game} from './Game'

export class Physics {
  readonly world = new RAPIER.World({x:0,y:-9.81,z:0})
  readonly audioMaterial=new Map<number,AudioMaterial>()
  readonly pitch=new Map<number,number>()
  alpha=0
  beforeStep?: (dt:number)=>void
  afterStep?: (dt:number)=>void
  private impacts = new RAPIER.EventQueue(true)
  private accumulator = 0
  private lines?: T.LineSegments

  constructor(private game:Game) {
    this.world.timestep = 1/60
    game.ticker.add(3,dt => {
      this.accumulator += Math.min(.05,dt)
      let steps=0
      while (this.accumulator >= this.world.timestep && steps++<4) {
        this.beforeStep?.(this.world.timestep)
        this.world.step(this.impacts)
        const hull=game.car.body.collider(0).handle
        let impulse=0
        this.impacts.drainContactForceEvents(event=>{
          const a=event.collider1(),b=event.collider2()
          const strength=event.totalForceMagnitude()*this.world.timestep
          const vehicle=a===hull||b===hull
          if(vehicle)impulse=Math.max(impulse,strength)
          const handle=vehicle?(a===hull?b:a):this.audioMaterial.get(a)==='pin'?a:b
          const material=this.audioMaterial.get(handle)??'stone'
          if(!vehicle&&material!=='pin')return
          if(strength<(material==='pin'?.28:material==='block'?.85:1.4))return
          const position=new T.Vector3().copy(this.world.getCollider(vehicle?hull:handle).translation())
          if(!vehicle&&game.car.position.distanceToSquared(position)>625)return
          game.bus.emit('physicsCollision',{material,position,impulse:strength,pitch:this.pitch.get(handle)})
          if(material==='pin')game.bus.emit('bowlingPinHit',{impulse:strength})
        })
        if(impulse>.75)game.bus.emit('collision',impulse)
        this.afterStep?.(this.world.timestep)
        this.accumulator -= this.world.timestep
      }
      this.alpha=Math.min(1,this.accumulator/this.world.timestep)
      if (game.settings.wireframe && this.lines) {
        const frame=this.world.debugRender()
        const geometry=this.lines.geometry
        const position=geometry.getAttribute('position')
        const color=geometry.getAttribute('color')
        if(position.array.length===frame.vertices.length){
          position.array.set(frame.vertices)
          color.array.set(frame.colors)
          position.needsUpdate=color.needsUpdate=true
        }else{
          geometry.dispose()
          geometry.setAttribute('position',new T.BufferAttribute(frame.vertices,3))
          geometry.setAttribute('color',new T.BufferAttribute(frame.colors,4))
        }
      } else if(game.settings.wireframe) this.buildWireframe()
      if (this.lines) this.lines.visible = game.settings.wireframe
    })
  }

  private buildWireframe() {
    
    const {vertices, colors} = this.world.debugRender()
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(vertices,3))
    geometry.setAttribute('color',new T.BufferAttribute(colors,4))
    const material = new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.72,depthTest:false})
    this.lines = new T.LineSegments(geometry,material)
    this.lines.renderOrder = 100
    this.game.scene.add(this.lines)
  }
}
