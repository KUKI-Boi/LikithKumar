import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import type {Game} from '../../engine/Game'
import {Structure,solid,iron,honey} from '../structures/Structure'
import {batch} from './Batch'
export class BowlingAlley{
 count=0
 private elapsed=0
 private pad=false
 private pins:T.Object3D[]=[]
 private canvas=document.createElement('canvas')
 private texture=new T.CanvasTexture(this.canvas)
 constructor(private game:Game){
  const m=new Structure()
  for(let i=0;i<16;i++)m.box(33.75+i*.3,2.4,-4,.296,.1,16,[0xd28b4a,0xeab168,0xe3a357][i%3])
  solid(game,[36,2.4,-4],[4.8,.1,16])
  for(const s of [-1,1]){
   m.box(36+s*2.53,2.58,-4,.25,.36,16,iron)
   solid(game,[36+s*2.53,2.58,-4],[.25,.36,16])
   m.box(36+s*2.53,4.4,-11.8,.23,4,.23,honey)
   for(let i=-1;i<=1;i++)m.beam([36+i+s*.32,2.46,-2],[36+i,2.46,-2.6],.07,iron)
  }
  m.box(36,6.25,-11.8,6,2,.38,iron)
  m.mesh(game,'Tenpin • maple lanes',false)
  this.canvas.width=768;this.canvas.height=240;this.texture.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(5.85,1.82),new T.MeshBasicMaterial({map:this.texture}))
  board.position.set(36,6.25,-11.59);game.scene.add(board)

  const shape=new T.LatheGeometry([[0,-.68],[.18,-.68],[.31,-.44],[.29,-.18],[.135,.16],[.13,.24],[.13,.29],[.14,.36],[.2,.5],[.16,.62],[0,.68]].map(([r,y])=>new T.Vector2(r,y)),12).toNonIndexed()
  const colors=[]
  for(let i=0;i<shape.attributes.position.count;i+=3){
   const y=(shape.attributes.position.getY(i)+shape.attributes.position.getY(i+1)+shape.attributes.position.getY(i+2))/3
   const color=new T.Color(y>.16&&y<.24||y>.29&&y<.36?0xe52d29:0xfffaf0)
   for(let j=0;j<3;j++)colors.push(...color.toArray())
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  for(let row=0;row<4;row++)for(let i=0;i<=row;i++){
   const pin=new T.Object3D()
   pin.position.set(36+(i-row*.5)*.94,3.132,-7.2-row*.93)
   game.props.register('pin'+this.pins.length,pin,new T.Vector3(),.6,R.ColliderDesc.convexHull(shape.attributes.position.array as Float32Array)!)
   this.pins.push(pin)
  }
  batch(game,new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true})),this.pins)
  const ball=new T.Mesh(new T.SphereGeometry(.95,24,16),new T.MeshStandardMaterial({color:0x40309a,roughness:.24}))
  ball.add(new T.Mesh(new T.SphereGeometry(.96,24,4,0,Math.PI*2,1.39,.36),new T.MeshStandardMaterial({color:0xffb839})))
  ball.position.set(36,3.402,1.95)
  game.props.register('ball',ball,new T.Vector3(),3.5,R.ColliderDesc.ball(.95))
  game.props.props.get('ball')!.body.enableCcd(true)
  this.draw()
  game.bus.on('worldReset',()=>this.clear())
  game.ticker.add(5,dt=>this.update(dt))
 }
 private draw(){
  const c=this.canvas.getContext('2d')!
  c.fillStyle='#14243a';c.fillRect(0,0,768,240);c.textAlign='center'
  c.fillStyle='#5cead7';c.font='bold 38px Arial';c.fillText('T I D E   /   B O W L',384,52)
  c.fillStyle='#fff1be';c.font='900 108px Arial';c.fillText(this.count===10?'STRIKE!':this.count+' / 10',384,164)
  c.font='bold 30px Arial';c.fillText('←   RESET PINS   •   DRIVE ONTO RING',384,218)
  this.texture.needsUpdate=true
 }
 private clear(){this.count=this.elapsed=0;this.draw()}
 reset(){
  this.game.bus.emit('bowlingReset',undefined)
  this.pins.forEach((_,i)=>this.game.props.reset('pin'+i))
  this.game.props.reset('ball');this.clear()
 }
 update(dt:number){
  const p=this.game.car.position,inside=Math.hypot(p.x-31.5,p.z-3)<1.85
  if(inside&&!this.pad)this.reset()
  this.pad=inside
  if(this.elapsed>=2)return
  let fallen=0,moving=false,settled=true
  this.pins.forEach((pin,i)=>{
   const prop=this.game.props.props.get('pin'+i)!
   if(!prop.body.isSleeping())settled=false
   const displacement=pin.position.distanceTo(prop.initial.position)
   if(displacement>1.4||pin.up.clone().applyQuaternion(pin.quaternion).y<.55)fallen++
   if(displacement>.06||pin.quaternion.angleTo(prop.initial.quaternion)>.12)moving=true
  })
  if(moving||this.elapsed)this.elapsed+=dt
  if(this.count!==fallen){this.count=fallen;this.draw()}
  if(settled&&this.elapsed>.2)this.elapsed=2
  if(fallen===10){this.elapsed=2;this.game.bus.emit('bowlingStrike',new T.Vector3(36,4,-9))}
 }
}
