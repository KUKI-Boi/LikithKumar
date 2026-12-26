import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,grain,honey,iron,rope,sides,solid,type Point} from '../structures/Structure'
import {getTerrainHeight as height,random} from '../terrain/TerrainMath'

const straw=0xebad40,cream=0xffedbb,navy=0x26425b,leaf=0x499044
const round=new T.DodecahedronGeometry(1),tip=new T.OctahedronGeometry(1)
const scale=new T.Vector3(),center=new T.Vector3()
const keeperX=-30.64,keeperZ=-43.61,keeperYaw=2.05
const feedPeriod=7
export const feedingSpot=new T.Vector3(.22,0,2.12)
 .applyAxisAngle(new T.Vector3(0,1,0),keeperYaw)
 .add(new T.Vector3(keeperX,0,keeperZ))
export const feedPhase=(time:number)=>(time%feedPeriod)/feedPeriod

function fields(game:Game){
 const m=new Structure(),rng=random(125)
 const bulb=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,pointed=false)=>
  m.place(pointed?tip:round,color,center.set(x,y,z),scale.set(w,h,d))
 function rail(x:number,z:number,dx:number,dz:number,n:number){
  const at=(i:number,h:number):Point=>[x+i*dx,height(x+i*dx,z+i*dz)+h,z+i*dz]
  for(let i=0;i<=n;i++){
   m.box(...at(i,.48),.16,1.18,.16,grain)
   m.box(...at(i,1.07),.2,.07,.2,cream)
   if(i)for(const h of [.38,.83])m.beam(at(i-1,h),at(i,h),.105,rope)
  }
  const mid=at(n/2,.5)
  solid(game,mid,[Math.abs(dx*n)+.16,1.08,Math.abs(dz*n)+.16])
 }
 // Keep the lane between the two plots open all the way to the chicken yard.
 rail(-31.54,-42.86,2.36,0,3)
 // A covered nesting box with straw and eggs against the east fence.
 const nestX=-25.03,nestZ=-46.12,nestY=height(nestX,nestZ)
 m.box(nestX,nestY+.44,nestZ,.84,.16,1.65,grain)
 m.box(nestX+.39,nestY+.93,nestZ,.11,.92,1.64,honey)
 for(const i of [-1,0,1])m.box(nestX,nestY+.9,nestZ+i*.78,.84,.89,.09,grain)
 m.box(nestX,nestY+1.38,nestZ,1.08,.13,1.94,0xc14428)
 for(const s of sides){
  m.box(nestX+s*.31,nestY+.2,nestZ,.12,.44,1.46,grain)
  bulb(nestX,nestY+.55,nestZ+s*.39,.41,.12,.37,straw)
  for(const i of [-1,1])bulb(nestX-.16,nestY+.68,nestZ+s*.39+i*.12,.095,.136,.096,cream)
 }
 for(const s of sides){
  const x=-28+s*3.54
  for(const h of [.38,.83])m.beam([x,height(x,-43.1)+h,-43.1],[x,height(x,-42.86)+h,-42.86],.11,rope)
  const y=height(-28,-42.86)
  m.beam([-28+s*1.09,y+.36,-42.77],[-28-s*1.09,y+.86,-42.77],.091,honey)
 }
 for(const [x,w] of [[-40,8],[-24,5.6]]){
  for(const z of [-41.5,-34])rail(x,z,w/4,0,4)
  for(const a of [x,x+w])rail(a,-41.5,0,1.875,4)
  game.terrain.shadeGround(x+w/2,-37.75,w*.75,.42,5.6)
 }
 for(let i=0;i<9;i++){
  const x=-39.38+i*.76
  for(let j=0;j<16;j++){
   const z=-40.69+j*.405,y=height(x,z)
   m.box(x,y,z,.69,.23,.43,j%3?0x95572e:0x80462c)
   if(x> -34.6&&z< -38.7)continue
   for(const side of sides){
    const a=x+side*(.11+rng()*.14),b=z+rng()*.17,h=.59+rng()*.39
    const color=rng()>.4?straw:0xffce59
    m.beam([a,y,b],[a+.09,y+h,b],.047,0xc48729)
    bulb(a+.1,y+h,b,.103,.25,.11,color,true)
    m.triangle(color,[a,y+.17,b],[a+.29*side,y+.59,b+.07],[a+.06,y+.43,b])
   }
  }
 }
 // Terraced kitchen garden with cabbages, carrots, pumpkins and staked tomatoes.
 for(let i=0;i<4;i++){
  const x=-22.32+i*1.07
  for(let j=0;j<8;j++){
   const z=-40.46+j*.78,y=height(x,z)
   m.box(x,y+.04,z,.95,.28,.8,0x75432c)
   for(const s of sides)m.box(x+s*.48,y+.15,z,.055,.22,.81,honey)
   if(i===0){
    bulb(x,y+.38,z,.29,.24,.28,0xb0ce56)
    for(let k=0;k<5;k++)bulb(x+.21*Math.cos(k*1.26),y+.31,z+.21*Math.sin(k*1.26),.19,.17,.18,k%2?leaf:0x70ac40,true)
   }else if(i===1){
    for(const s of sides){
     bulb(x+s*.2,y+.19,z,.14,.22,.14,0xfa741d)
     for(let k=-1;k<=1;k++)bulb(x+s*.2+k*.07,y+.46,z+k*.08,.073,.21,.08,k?leaf:0x91be37,true)
    }
   }else if(i===2){
    for(let k=0;k<6;k++)bulb(x+.14*Math.cos(k*1.047),y+.4,z+.14*Math.sin(k*1.047),.21,.26,.2,k%2?0xeb641a:0xf78916)
    m.box(x,y+.68,z,.085,.16,.085,leaf)
   }else{
    m.box(x,y+.85,z,.063,1.54,.063,grain)
    for(let k=0;k<4;k++){
     const side=k%2?1:-1
     bulb(x+side*.17,y+.52+k*.23,z,.29,.14,.22,leaf,true)
     bulb(x+side*.19,y+.46+k*.23,z+.18,.13,.13,.13,k%3?0xe43819:0xff9221)
    }
   }
  }
 }
 // The stacked bales are on the mill side of the fence.
 for(const [x,z,h] of [[-33.5,-40.5,0],[-33.5,-39.45,0],[-33.5,-40,.83]]){
  const y=height(x,z)+h+.46
  m.stone(x,y,z,1.86,.83,1,straw)
  for(const s of sides)m.box(x+s*.49,y,z,.066,.86,1.03,grain)
 }
 const mesh=m.mesh(game,'Mill fields',false)
 mesh.receiveShadow=true
 return mesh
}

function grower(game:Game,watering:boolean){
 const m=new Structure(),shirt=watering?0x178880:0xc64a32,skin=watering?0x9c5336:0xd8844d
 m.stone(0,1.01,0,.65,.7,.44,shirt)
 m.box(0,.86,.015,.61,.32,.46,navy)
 m.box(0,1.06,.22,.42,.23,.05,navy)
 m.stone(0,1.62,.02,.5,.54,.47,skin)
 m.stone(0,1.65,-.13,.54,.47,.25,0x442921)
 for(const s of sides){
  m.box(s*.173,1.2,.21,.079,.37,.07,navy)
  m.box(s*.173,1.13,.254,.054,.06,.016,straw)
  m.box(s*.111,1.65,.266,.05,.07,.035,0x282126)
 }
 m.box(0,1.52,.265,.113,.028,.028,0x613326)
 m.drum(0,1.85,0,.54,.57,.074,straw,14)
 m.drum(0,1.99,0,.23,.346,.26,0xffd578,14)
 m.drum(0,1.93,0,.33,.35,.08,shirt,14)
 const body=m.mesh(game,watering?'Market gardener':'Chicken keeper')
 const leg=new Structure()
 leg.box(0,-.32,0,.24,.67,.28,navy)
 leg.stone(0,-.63,.06,.285,.24,.41,iron)
 const boot=leg.mesh(game,'Work boot'),pair=boot.clone()
 boot.position.set(.158,.75,0)
 pair.position.set(-.158,.75,0)
 body.add(boot,pair)
 const x=watering?-23.46:keeperX,z=watering?-37.9:keeperZ
 body.position.set(x,height(x,z),z)
 body.rotation.y=watering?Math.PI/2:keeperYaw
 if(!watering)game.terrain.shadeGround(x,z,.82,.78)
 const arm=new Structure()
 arm.beam([0,0,0],[0,-.39,.14],.21,shirt)
 arm.beam([0,-.39,.14],[-.13,-.42,.45],.158,skin)
 const hand=arm.mesh(game,'Working arm')
 hand.position.set(.35,1.24,0)
 const other=hand.clone()
 other.scale.x=-1
 other.position.x=-.35
 body.add(hand,other)
 const tool=new Structure()
 if(watering){
  tool.drum(0,0,0,.205,.22,.34,0x437594)
  tool.drum(0,.175,0,.215,.215,.042,iron)
  tool.beam([0,-.09,.1],[0,.16,.56],.078,0x6d9bab)
  tool.drum(0,.16,.56,.098,.098,.09,iron)
  for(const s of sides)tool.beam([s*.18,.15,0],[0,.35,0],.047,iron)
 }else{
  tool.drum(0,0,0,.26,.175,.32,0xa96837)
  tool.drum(0,.17,0,.26,.26,.046,cream)
 }
 const vessel=tool.mesh(game,watering?'Watering can':'Feed basket',false)
 body.add(vessel)
 const drops=new T.InstancedMesh(tip,new T.MeshBasicMaterial({color:watering?0x9ee9ff:0xffcf60}),16)
 drops.name=watering?'Watering stream':'Scattered grain'
 drops.frustumCulled=false
 const mark=new T.Object3D()
 body.add(drops)
 const spout=new T.Vector3(),flow=new T.Vector3()
 return (t:number,near:boolean)=>{
  body.visible=near
  if(!near)return
  const phase=watering?(t/4.8)%1:feedPhase(t)
  const motion=Math.sin(Math.PI*Math.min(1,phase/(watering?.63:.46)))**2
  if(watering){
   // Stop at each bed, tip the can, then walk to the next plants.
   const stop=Math.floor(t/4.8)%6
   const row=(i:number)=>-40.25+1.73*(3-Math.abs(3-i))
   const from=row(stop),to=row((stop+1)%6)
   const walk=T.MathUtils.smoothstep(phase,.63,1)
   const pz=T.MathUtils.lerp(from,to,walk)
   const gait=Math.sin(walk*Math.PI)
   const bob=gait*.045*Math.abs(Math.sin(walk*4*Math.PI))
   body.position.set(x,height(x,pz)+bob,pz)
   body.rotation.y=Math.PI/2-Math.sign(to-from)*gait*1.38
   boot.rotation.x=.49*Math.sin(walk*4*Math.PI)
   pair.rotation.x=-boot.rotation.x
  }
  const wave=game.car.position.distanceToSquared(body.position)<6**2
  other.rotation.x=wave&&watering?-2.24+.21*Math.sin(t*6):-.21
  hand.rotation.x=watering?-.24-.31*motion:-.08-1.24*motion
  if(!watering&&wave){
   const greeting=T.MathUtils.smoothstep(phase,.48,.56)*(1-T.MathUtils.smoothstep(phase,.81,.92))
   hand.rotation.x-=greeting*(2.08+.24*Math.sin(t*6))
  }
  if(watering){
   vessel.rotation.x=.12+motion*.54
   vessel.position.set(.18,.71+.23*motion,.55)
   spout.set(0,.16,.56).applyQuaternion(vessel.quaternion).add(vessel.position)
  }else vessel.position.set(-.21,.79,.49)
  drops.visible=watering?motion>.45:phase>.21&&phase<.85
  if(!drops.visible)return
  for(let j=0;j<drops.count;j++){
   const f=watering?(t*2.6+j/16)%1:T.MathUtils.clamp((phase-.21-j*.003)/.15,0,1)
   if(watering)mark.position.copy(spout).addScaledVector(flow.set(.07*Math.sin(j),-spout.y*f,.19+.1*Math.cos(j)),f)
   else{
    const dx=.22+f*Math.sin(j*2.4)*.59,dz=.48+f*(1.64+.4*Math.cos(j))
    const ground=height(x+dx*Math.cos(keeperYaw)+dz*Math.sin(keeperYaw),z-dx*Math.sin(keeperYaw)+dz*Math.cos(keeperYaw))-body.position.y
    mark.position.set(dx,T.MathUtils.lerp(1.58,ground+.035,f)+f*(1-f)*2.9,dz)
   }
   mark.scale.setScalar(watering?.039*Math.sin(Math.PI*f)**.32:.055*T.MathUtils.smoothstep(f,0,.09)*(1-T.MathUtils.smoothstep(phase,.59+j*.01,.85)))
   mark.updateMatrix()
   drops.setMatrixAt(j,mark.matrix)
  }
  drops.instanceMatrix.needsUpdate=true
 }
}

export function farm(game:Game){
 const plot=fields(game),feed=grower(game,false),water=grower(game,true)
 game.ticker.add(10,()=>{
  const p=game.camera.instance.position,t=game.uniforms.uTime.value
  const distance=Math.hypot(p.x+29,p.z+40)
  plot.visible=distance<86||p.y>45
  const near=distance<(game.settings.quality==='High'?55:42)&&p.y<48
  feed(t,near)
  water(t,near)
 })
}
