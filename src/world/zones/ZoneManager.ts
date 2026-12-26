import {WORLD_ZONES} from '../../data/portfolio'
import type {Game} from '../../engine/Game'
import {PointLight,MathUtils,type Vector3} from 'three'
import {Structure} from '../structures/Structure'
import {landing} from './LandingZone'
import {projects} from './ProjectsZone'
import {lab} from './LabZone'
import {contact} from './ContactZone'
export class ZoneManager{
 current?:typeof WORLD_ZONES[number]
 constructor(private game:Game){
  const frame=new Structure()
  for(const build of [landing,projects,lab,contact])build(game,frame)
  frame.mesh(game,'Island galleries')
  const light=new PointLight(0xffe0b2,0,14,1.5)
  game.scene.add(light)
  game.ticker.add(8,dt=>{
   const p=game.points.active
   if(p?.room){
    light.position.copy(p.room.origin)
    light.position.y+=4
    light.position.z-=5
    light.color.setHex(p.zone==='Lab'?0xbceaff:0xffe0b2)
   }
   light.intensity=MathUtils.damp(light.intensity,p?.room?38:0,5,dt)
  })
  game.ticker.add(8,()=>this.update(game.car.position))
 }
 update({x,z}:Vector3){
  const next=WORLD_ZONES.find(p=>Math.hypot(x-p.x,z-p.z)<p.r&&(p.name!=='Landing'||z>14.5))
  if(next===this.current)return
  if(this.current)this.game.events.dispatchEvent(new CustomEvent('zoneExited',{detail:this.current}))
  if(this.current?.name==='Landing')this.game.bus.emit('landingLeft',undefined)
  this.current=next
  if(next)this.game.bus.emit('zoneEntered',next.name)
  if(next)this.game.events.dispatchEvent(new CustomEvent('zoneEntered',{detail:next}))
 }
}
