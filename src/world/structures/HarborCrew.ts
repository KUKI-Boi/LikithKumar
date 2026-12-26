import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,grain,iron,rope,sides} from './Structure'

const navy=0x22354b,cream=0xffefd2,gold=0xffb531
function person(game:Game,angler:boolean,skin:number,shirt:number){
 const m=new Structure(),hat=angler?shirt:gold
 for(const s of sides){
  const x=s*.148
  if(angler){
   m.box(x,.125,.22,.25,.25,.58,navy)
   m.box(x,-.095,.44,.22,.52,.22,navy)
   m.box(x,-.39,.5,.24,.18,.35,iron)
  }else{
   m.box(x,-.32,0,.24,.66,.29,navy)
   m.box(x,-.69,.06,.27,.2,.39,iron)
  }
 }
 m.stone(0,.49,0,.68,.73,.44,shirt)
 if(!angler){
  for(const s of sides)m.box(s*.18,.48,.23,.084,.67,.04,cream)
  m.box(0,.31,0,.7,.083,.46,cream)
 }
 m.stone(0,1.11,.02,.49,.53,.48,skin)
 m.stone(0,1.12,-.135,.52,.42,.25,navy)
 for(const s of sides)m.box(s*.112,1.16,.269,.052,.078,.038,navy)
 m.box(0,1.07,.286,.09,.09,.09,skin)
 if(angler)m.stone(0,.924,.158,.49,.19,.28,0x795243)
 m.drum(0,1.41,0,.23,.365,.21,hat)
 m.drum(0,1.33,.04,angler?.44:.38,angler?.44:.38,.068,hat)
 const body=m.mesh(game,angler?'Pier angler':'Dock worker')
 for(const s of sides){
  const arm=new Structure()
  arm.beam([0,0,0],[s*.055,-.36,.14],.205,shirt)
  arm.beam([s*.055,-.36,.14],[-s*.19,-.35,.46],.154,skin)
  const hand=arm.mesh(game,'Sleeve')
  hand.position.set(s*.38,.73,0)
  body.add(hand)
 }
 return body
}

export function harborCrew(game:Game,mast:number,baseZ:number,quay:Structure){
 const anglers=[-5,14.5].map((x,i)=>{
  const body=person(game,true,i?0xbf7243:0xf3af74,i?0xb83926:0x187975)
  body.position.set(x,1.66,91.11)
  body.rotation.y=i?.42:-.43
  const rod=new Structure()
  rod.beam([0,0,-.3],[0,.72,3.3],.05,grain)
  rod.drum(0,0,.26,.116,.116,.18,iron)
  const pole=rod.mesh(game,'Fishing rod')
  pole.position.set(0,.42,.46)
  body.add(pole)
  const line=new Structure()
  line.box(0,-.5,0,.019,1,.019,cream)
  const cord=line.mesh(game,'Fishing line',false)
  body.add(cord)
  const bait=new Structure()
  bait.drum(0,.07,0,.067,.09,.14,0xff5431)
  bait.drum(0,-.045,0,.088,.065,.09,cream)
  const float=bait.mesh(game,'Fishing float')
  body.add(float)
  const fish=new Structure()
  fish.drum(0,-.24,0,.082,.14,.45,0x88d6bf)
  fish.drum(0,-.55,0,.04,.171,.19,0x327e86)
  for(const s of sides)fish.box(s*.09,-.12,0,.054,.055,.056,navy)
  const catchFish=fish.mesh(game,'Fresh catch')
  float.add(catchFish)
  quay.drum(x+(i?-.54:.54),1.86,90.55,.25,.21,.42,iron)
  quay.drum(x+(i?-.54:.54),2.08,90.55,.26,.26,.045,rope)
  return {body,pole,cord,float,catchFish}
 })
 const operator=person(game,false,0xd48c5c,0x177885)
 operator.position.set(mast-1.28,2.44,baseZ-.14)
 operator.rotation.y=.65
 quay.box(mast-1,2.1,baseZ+.28,.66,.93,.43,iron)
 quay.box(mast-1,2.37,baseZ+.28,.7,.08,.49,gold)
 quay.box(mast-1,2.62,baseZ+.28,.82,.16,.53,iron)
 for(const s of sides){
  quay.box(mast-1+s*.19,2.75,baseZ+.28,.05,.27,.05,grain)
  quay.box(mast-1+s*.19,2.88,baseZ+.28,.111,.1,.11,gold)
 }
 const signal=person(game,false,0x995231,0xef671b)
 signal.position.set(mast+1.47,2.44,baseZ+.57)
 signal.rotation.y=-.72
 return (t:number,loading:boolean,hookHeight:number)=>{
  const near=!game.camera||game.camera.instance.position.distanceToSquared(operator.position)<65**2
  operator.visible=signal.visible=near
  for(const a of anglers)a.body.visible=near
  if(!near)return
  const lift=loading?T.MathUtils.smoothstep(hookHeight,2,5):0
  operator.children[0].rotation.x=-.25*lift
  operator.children[1].rotation.x=-.18*(1-lift)
  signal.children[0].rotation.x=loading?-1.42-.57*Math.sin(t*4):.5
  signal.children[1].rotation.x=loading?-.95*lift:.5
  anglers.forEach(({body,pole,cord,float,catchFish},i)=>{
   const phase=(t+i*10)%21
   const reel=T.MathUtils.smoothstep(phase,14,15.7)*(1-T.MathUtils.smoothstep(phase,17,18))
   const cast=T.MathUtils.smoothstep(phase,17.5,18.5)*(1-T.MathUtils.smoothstep(phase,18.5,20))
   pole.rotation.x=-.065*Math.sin(t*2)-.81*reel-1.24*cast
   body.children[0].rotation.x=body.children[1].rotation.x=pole.rotation.x*.52
   const y=.42+.72*Math.cos(pole.rotation.x)-3.3*Math.sin(pole.rotation.x)
   const z=.46+.72*Math.sin(pole.rotation.x)+3.3*Math.cos(pole.rotation.x)
   const bob=-1.62+.055*Math.sin(t*4)+2.73*reel+3.32*cast
   cord.position.set(0,y,z)
   cord.scale.y=y-bob
   float.position.set(0,bob,z)
   catchFish.visible=reel>.12
   catchFish.rotation.z=.38*Math.sin(t*14)
  })
 }
}
