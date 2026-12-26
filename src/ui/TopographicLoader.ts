import * as T from 'three'
import type {Game} from '../engine/Game'

// One clock drives the visible stamps, suspension travel, shoreline and pop sounds.
export class TopographicLoader{
 radius=0
 private stamps=0
 private landed=false
 private waveIndex=0
 private letters:T.Mesh[]=[]
 private props:{object:T.Object3D,distance:number,kind:string}[]=[]
 private wave:{kind:string,distance:number}[]=[]
 private started=Infinity
 private leaving=Infinity
 private reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 constructor(private game:Game){
  for(const [id,p] of game.props.props)if(id.startsWith('hero-')){
   const mesh=p.mesh as T.Mesh
   mesh.visible=false
   const mat=mesh.material as T.Material
   mat.stencilWrite=true;mat.stencilRef=1;mat.stencilZPass=T.ReplaceStencilOp
   this.letters.push(mesh)
  }
  const bridge=game.scene.getObjectByName('Bridge • Alder crossing')
  const kiosk=game.scene.getObjectByName('Landing • island atlas')?.parent
  if(bridge)this.props.push({object:bridge,distance:18.85,kind:'bridge'})
  if(kiosk)this.props.push({object:kiosk,distance:9.13,kind:'kiosk'})
  this.wave=this.props.map(({kind,distance})=>({kind,distance}))
  const trees=game.trees.positions.map(p=>Math.hypot(p.x-7,p.z-17.5))
  for(const target of [31,47,63,79,95,111,127,143]){
   const distance=trees.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a,Infinity)
   if(distance<160&&!this.wave.some(p=>Math.abs(p.distance-distance)<5))this.wave.push({kind:'tree',distance})
  }
  this.wave.sort((a,b)=>a.distance-b.distance)
 }
 open(){this.started=performance.now()}
 enter(){this.leaving=performance.now();this.game.bus.emit('introRevealStarted',undefined)}
 update(){
  const now=performance.now(),age=(now-this.started)/1000
  const bus=this.game.bus
  if(age<0)return
  const t=this.reduced?2:age
  this.letters.forEach((letter,i)=>{
   const k=T.MathUtils.clamp((t-.14*i)/.29,0,1)
   letter.visible=k>0
   if(this.landed)return
   letter.position.y=this.game.props.props.get('hero-'+i)!.initial.position.y+2*(1-k*k)
   letter.scale.y=.72+.28*k
   if(k===1&&this.stamps===i){
    this.stamps++
    bus.emit('introLetterStamped',{index:i,total:this.letters.length})
   }
  })
  const hop=T.MathUtils.clamp((t-.94)/.45,0,1)
  if(hop>0&&hop<1){
   const lift=3.3*hop*(1-hop)
   const visual=this.game.visual
   visual.chassisVisual.position.y+=lift
   for(const wheel of visual.wheelMeshes)wheel.position.y+=lift
  }
  if(hop===1&&!this.landed){this.landed=true;bus.emit('introTrucksLanded',undefined)}
  const progress=T.MathUtils.clamp((now-this.leaving)/1450,0,1)
  this.radius=this.reduced&&progress>0?160:160*progress
  this.game.uniforms.uRevealRadius.value=this.radius
  for(const {object,distance} of this.props){
   object.visible=this.radius>distance-8
   object.scale.y=Math.max(.001,T.MathUtils.smoothstep(this.radius,distance-8,distance+7))
  }
  while(this.waveIndex<this.wave.length&&this.wave[this.waveIndex].distance<=this.radius){
   const prop=this.wave[this.waveIndex++]
   if(!this.reduced)bus.emit('introPropPopped',prop)
  }
  if(this.radius===160){
   for(const letter of this.letters)(letter.material as T.Material).stencilWrite=false
   bus.emit('introCompleted',undefined)
  }
 }
}
