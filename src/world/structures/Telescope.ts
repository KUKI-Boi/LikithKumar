import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,grain,iron,lampGlass,solid} from './Structure'
import {lookout,across,along} from './LookoutSite'
import {getTerrainHeight,random} from '../terrain/TerrainMath'
import {starAtlas} from '../../ui/StarAtlas'

export function telescope(game:Game){
 const {x,z}=lookout
 const y=getTerrainHeight(x,z)
 const model=new Structure(),gold=0xe59835,enamel=0xfff0ce,navy=0x163552
 const pivot=new T.Vector3(x+1.65,y+2.24,z-4.2)
 const direction=new T.Vector3(.75,.59,-.31).normalize()
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction)
 const tube=(start:number,end:number,r:number,color:number)=>{
  const center=pivot.clone().addScaledVector(direction,(start+end)/2)
  const shape=new T.CylinderGeometry(r,r,1,16)
  model.place(shape,color,center,new T.Vector3(1,end-start,1),rotation)
  shape.dispose()
 }
 const {x:a,z:b}=pivot
 model.drum(a,y+.06,b,2.05,2.2,.19,grain,16)
 model.drum(a,y+.17,b,1.95,2.04,.05,gold,16)
 model.drum(a,y+.21,b,1.91,1.91,.05,navy,16)
 for(let i=0;i<3;i++){
  const angle=i*Math.PI*2/3
  const dx=Math.cos(angle),dz=Math.sin(angle)
  model.beam([a,y+2,b],[a+dx*1.27,y+.23,b+dz*1.27],.17,grain)
  model.beam([a,y+.9,b],[a+dx*.82,y+.85,b+dz*.82],.08,gold)
  model.drum(a+dx*1.27,y+.32,b+dz*1.27,.15,.18,.22,gold,8)
 }
 model.drum(a,y+2,b,.31,.28,.46,gold)
 tube(-1.65,-1.1,.12,navy)
 tube(-1.72,-1.54,.19,gold)
 tube(-1.18,1.68,.35,enamel)
 tube(-1.22,-.77,.38,navy)
 tube(.05,.31,.39,navy)
 tube(1.25,1.86,.46,navy)
 for(const d of [-1.25,-.79,.04,.3,1.24,1.82])tube(d,d+.08,d>1?.49:.4,gold)
 tube(1.9,1.92,.41,0x48bace)
 solid(game,[a,y+1.1,b],[1.8,2.2,1.8],undefined,'metal')
 const rng=random(894)
 for(let i=0;i<16;i++){
  const angle=i*Math.PI/8
  const px=x+Math.cos(angle)*8.1,pz=z-2+Math.sin(angle)*8.1
  if(along(px,pz)>-2&&Math.abs(across(px,pz))<5)continue
  const h=getTerrainHeight(px,pz)
  if(i%4===0){
   model.drum(px,h+.55,pz,.12,.21,1.2,grain)
   model.drum(px,h+1.35,pz,.23,.18,.44,lampGlass,6)
   model.drum(px,h+1.7,pz,.03,.34,.26,navy,6)
  }else if(i%3!==0){
   for(let j=0;j<4;j++){
    const sx=px+rng()*2-1,sz=pz+rng()*2-1,r=.38+rng()*.96
    model.stone(sx,getTerrainHeight(sx,sz),sz,r,r*1.27,r*.86,j%2?0x717781:0x879295,rng()*3)
   }
  }
  for(let j=0;j<12;j++){
   const theta=angle+rng()*.38,r=5.7+rng()*1.9
   const sx=x+Math.cos(theta)*r,sz=z-2+Math.sin(theta)*r,h=getTerrainHeight(sx,sz)
   for(let k=0;k<4;k++)model.triangle(k%2?0x608734:0x95bc45,[sx-.12,h-.06,sz],[sx+.12,h-.06,sz],[sx+rng()-.5,h+.2+rng()*.55,sz+rng()-.5])
   if(rng()<.23)model.stone(sx,h+.39,sz,.15,.16,.15,j%2?0xffb339:0xfff4db)
  }
 }
 model.mesh(game,'Starlight Islet telescope')
 const prompt=document.createElement('button')
 prompt.id='use-scope'
 prompt.hidden=true
 prompt.textContent='Look through telescope ↵'
 document.body.append(prompt)
 const atlas=starAtlas(game,()=>{prompt.hidden=false;prompt.focus({preventScroll:true})})
 const nearby=()=>game.inputs.mode==='drive'&&!game.race.active&&!game.points.guided&&
   Math.hypot(game.car.position.x-x,game.car.position.z-z+2)<6
 prompt.onclick=()=>{if(nearby())atlas()}
 game.ticker.add(10,()=>{
  prompt.hidden=!nearby()
  if(!prompt.hidden&&game.inputs.state.interactPressed)atlas()
 })
}
