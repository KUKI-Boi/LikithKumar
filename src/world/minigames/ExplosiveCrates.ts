import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,iron} from '../structures/Structure'
import {getTerrainHeight} from '../terrain/TerrainMath'
import {batch} from './Batch'
export class ExplosiveCrates{
 total=0
 private pending=new Map<string,number>()
 private ids:string[]=[]
 private speed=0
 constructor(private game:Game){
  const model=new Structure(),core=new Structure(),poses:T.Object3D[]=[]
  model.box(0,0,0,1.15,1.15,1.15,0xd6382b)
  for(const s of [-1,1]){
   model.box(0,s*.51,0,1.2,.16,1.2,iron)
   for(const n of [-1,1]){
    model.beam([-.48,n*.38,s*.58],[.48,-n*.38,s*.58],.076,0xffcb30)
    model.beam([s*.58,n*.38,-.48],[s*.58,-n*.38,.48],.076,0xffcb30)
   }
  }
  core.box(0,0,0,.25,.25,1.23,0xff9310);core.box(0,0,0,1.23,.25,.25,0xff9310)
  for(const [x,z,n] of [[64,-12,4],[59,-28,3],[7,-15,2],[-34,18,3],[-12,-32,2],[-62,37,2],[26,57,2]]){
   for(let j=0;j<n;j++){
    const p=new T.Object3D(),id='hazard'+this.ids.length
    const a=x+(j%2)*1.24
    p.position.set(a,getTerrainHeight(a,z)+.605+Math.floor(j/2)*1.205,z)
    game.props.register(id,p,new T.Vector3(1.2,1.2,1.2),2)
    this.ids.push(id);poses.push(p)
   }
  }
  batch(game,model.mesh(game,'Hazards'),poses)
  const light=core.mesh(game,'Charge')
  light.material.emissive.setHex(0xff8500)
  batch(game,light,poses)
  game.ticker.add(8,()=>light.material.emissiveIntensity=1+.8*Math.sin(game.time.elapsed*6))
  game.bus.on('worldReset',()=>{this.total=0;this.pending.clear()})
  game.ticker.add(5,dt=>this.checkImpacts(dt))
 }
 private prop(id:string){return this.game.props.props.get(id)!}
 nearest(){
  const p=this.game.car.position
  const id=this.ids.filter(i=>this.prop(i).mesh.visible).sort((a,b)=>this.prop(a).mesh.position.distanceTo(p)-this.prop(b).mesh.position.distanceTo(p))[0]
  if(id)this.explode(id)
 }
 private explode(id:string,contact?:T.Vector3){
  const {game}=this,{body,mesh}=this.prop(id),position=mesh.position.clone()
  mesh.visible=false;body.setEnabled(false);this.pending.delete(id)
  for(const other of this.ids){
   const q=this.prop(other).mesh,d=q.position.distanceTo(position)
   if(q.visible&&d<7.5&&!this.pending.has(other))this.pending.set(other,.055+d*.015)
  }
  game.physics.world.forEachRigidBody(b=>{
   if(!b.isDynamic()||!b.isEnabled())return
   const dir=new T.Vector3().copy(b.translation()).sub(position),d=dir.length()
   if(d>=7.5)return
   if(b.handle===game.car.body.handle){
    game.car.blast(dir,d,contact)
    return
   }
   dir.y=Math.max(.7,dir.y+1.6)
   b.applyImpulse(dir.normalize().multiplyScalar(b.mass()*(1-d/7.5)*10),true)
  })
  game.bus.emit('crateExploded',{id,totalExploded:++this.total,position})
 }
 checkImpacts(dt:number){
  const {car,physics}=this.game
  for(const [id,t] of [...this.pending])if(t<=dt)this.explode(id);else this.pending.set(id,t-dt)
  if(Math.max(this.speed,car.speed)>5.5)for(const id of this.ids){
   const {mesh,body}=this.prop(id)
   if(!mesh.visible||this.pending.has(id)||mesh.position.distanceTo(car.position)>4)continue
   let hit=false,count=0
   const point=new T.Vector3()
   physics.world.contactPair(car.body.collider(0),body.collider(0),m=>{
    if(m.numContacts())hit=true
    for(let i=0;i<m.numSolverContacts();i++){
     point.add(m.solverContactPoint(i))
     count++
    }
   })
   if(hit)this.explode(id,count?point.divideScalar(count):undefined)
  }
  this.speed=car.speed
 }
}
