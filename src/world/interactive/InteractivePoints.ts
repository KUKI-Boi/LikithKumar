import type {Exhibit} from './Exhibits'
import * as T from 'three'
import type {Game} from '../../engine/Game'
import type {Item} from '../../data/portfolio'
import {Markers} from './Markers'
export interface Point{
 print?:{ready:boolean}
 demo?:Exhibit
 room?:{name:string;origin:T.Vector3}
 id:string;zone:string;item:Item;pad:T.Vector3;focusLookAt:T.Vector3;normal:T.Vector3;width:number
}
export class InteractivePoints{
 readonly list:Point[]=[]
 readonly entrances:Point[]=[]
 readonly visitedItems=new Set<string>()
 guided=false
 active?:Point
 nearest?:Point
 private markers:Markers
 constructor(private game:Game){
  this.markers=new Markers(game)
  game.ticker.add(8,()=>this.update(game.car.position))
 }
 register(p:Point){
  this.list.push(p)
  if(p.room&&this.entrances.some(entry=>entry.room===p.room))return
  this.entrances.push(p)
  this.markers.add(p.pad)
 }
 inspect(p:Point){
  if((p.room||p.print)&&!this.active){
   this.game.car.body.setLinvel({x:0,y:0,z:0},true)
   this.game.car.body.setAngvel({x:0,y:0,z:0},true)
  }
  if(!this.active)this.game.bus?.emit('inspectOpened',{zone:p.zone,index:this.list.indexOf(p)})
  this.active=p;this.game.inputs.mode='inspect'
  this.visitedItems.add(p.id)
  this.game.bus?.emit("itemInspected",p)
  this.game.events.dispatchEvent(new CustomEvent('inspect',{detail:p}))
 }
 step(n:number){
  this.game.bus?.emit('inspectCycled',{direction:n})
  const items=this.list.filter(p=>p.zone===this.active?.zone)
  if(items.length)this.inspect(items[(items.indexOf(this.active!)+n+items.length)%items.length])
 }
 close(){if(this.active)this.game.bus?.emit('inspectClosed',undefined);this.active=undefined;this.game.inputs.mode='drive'}
 travel(zone:string,index:number){
  this.game.bus?.emit('fastTravel',{targetZone:zone})
  this.game.race?.exit()
  this.close()
  for(const view of document.querySelectorAll('[data-view]'))view.setAttribute('aria-pressed','false')
  const items=this.list.filter(p=>p.zone===zone)
  const p=items[0]
  if(p){
   this.game.car.recovery.named.set(zone,p.pad)
   this.game.car.recovery.travel(zone,p.room?0:Math.atan2(p.normal.x,p.normal.z))
  }else this.game.car.recovery.reset(index)
 }
 update(pos:T.Vector3){
  let best=3.8
  this.nearest=undefined
  for(const p of this.entrances){
   const dist=Math.hypot(pos.x-p.pad.x,pos.z-p.pad.z)
   if(dist<best){best=dist;this.nearest=p}
  }
 }
}
