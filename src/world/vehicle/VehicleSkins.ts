import * as T from 'three'
import type {Game} from '../../engine/Game'
import type {VisualVehicle} from './VisualVehicle'
import {skins} from '../../data/achievements'
import {Structure,iron,honey} from '../structures/Structure'
// Keep multiplayer paint, orange wheels and original tubular guards untouched.
export class VehicleSkins{
 constructor(game:Game,v:VisualVehicle){
  const trims=skins.map(([, ,tint],i)=>{
   if(!i)return null
   const m=new Structure()
   for(const s of [-1,1]){
    m.box(.905*s,.06,0,.052,.095,1.58,tint)
    m.box(.91*s,.17,0,.054,.055,1.58,[0,0x4b3a70,iron,0xffedc8,0x17191f,0xffffff][i])
    if(i===2)m.box(.22*s,.545,-1.38,.19,.05,.9,iron)
    if(i===3)m.box(s*.55,1.18,0,.08,.12,1.22,iron)
    if(i===1||i===4)m.box(0,1.19,s*.43,1.2,.08,.09,tint)
   }
   if(i===3)for(let j=-2;j<=2;j++)m.box(0,1.26,j*.25,1.39,.07,.18,honey)
   if(i===5){
    m.drum(0,1.64,0,.43,.36,.22,tint)
    for(let j=0;j<7;j++)m.drum(.36*Math.cos(j*.898),1.84,.36*Math.sin(j*.898),.015,.16,.31,tint)
   }
   const mesh=m.mesh(game,skins[i][0],false)
   mesh.material.metalness=i===5?.65:.16
   if(i===1||i===4)mesh.material.emissive.setHex(tint).multiplyScalar(.45)
   v.roofAccessoryRoot.add(mesh)
   return mesh
  })
  function switchTo(index:number){
   trims.forEach((m,i)=>{if(m)m.visible=i===index})
   v.accentMat.color.setHex(index?skins[index][2]:0xffba39)
  }
  switchTo(game.achievements.state.skin)
  game.bus.on('skinChanged',switchTo)
  game.ticker.add(8,()=>{if(trims[5]?.visible)trims[5].position.y=.08*Math.sin(game.time.elapsed*3)})
 }
}
