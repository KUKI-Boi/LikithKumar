import * as T from 'three'
import {farm,feedingSpot,feedPhase} from './Farm'
import type {Game} from '../../engine/Game'
import {Structure,grain,bark,honey,rope,solid,sides,windowGlass} from '../structures/Structure'
import {getTerrainHeight as height,getPathSDF,getRiverSDF,riverCenter} from '../terrain/TerrainMath'

const cream=0xfff0cb, ink=0x30252a, gold=0xffa428, red=0xd63726
const {sin,cos,hypot}=Math

const oval=new T.DodecahedronGeometry(1)
function shape(m:Structure,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 m.place(oval,c,new T.Vector3(x,y,z),new T.Vector3(w,h,d))
}

function farmhouse(game:Game){
 const m=new Structure(),x=-28,z=-50,y=height(x,z)
 m.box(0,0,0,5.9,1.1,4.5,0x827060)
 m.box(0,1.74,0,5.7,2.65,4.3,0xffdfa7)
 m.box(0,.25,2.52,2.5,.45,1.06,grain)
 m.box(0,1.54,2.18,1.4,2.24,.2,bark)
 for(let i=-2;i<=2;i++)m.box(.235*i,1.52,2.31,.22,2.01,.09,0x277e75)
 m.box(.38,1.52,2.4,.17,.17,.12,gold)
 for(const s of sides){
  m.triangle(cream,[2.85*s,3,-2.15],[2.85*s,3,2.15],[2.85*s,4.56,0])
  for(let i=0;i<6;i++){
   const j=i/6
   m.beam([0,4.68-1.85*j,s*2.67*j],[0,4.68-1.85*(j+.19),s*2.67*(j+.19)],6.6,i%2?0xb63728:0xce4929,.18)
  }
  for(const k of sides){
   m.box(s*2.8,1.78,k*2.13,.19,2.81,.2,grain)
   m.box(s*1.75,1.83,k*2.17,1.25,1.32,.17,grain)
   m.box(s*1.75,1.83,k*2.27,1.02,1.08,.08,windowGlass)
   m.box(s*1.75,1.83,k*2.33,.08,1.14,.09,cream)
   m.box(s*1.75,1.83,k*2.33,1.09,.08,.09,cream)
   m.box(s*1.75,1.17,k*2.32,1.45,.15,.36,honey)
  }
 }
 m.box(0,4.68,0,6.74,.24,.31,0x932824)
 m.box(1.91,4.34,-.85,.77,2,.8,0x98513a)
 m.box(1.91,5.37,-.85,.95,.24,.99,grain)
 for(const s of sides){
  for(let i=0;i<3;i++){
   const u=s*3.54,v=2+i*2.45,b=height(x+u,z+v)-y
   m.box(u,b+.49,v,.21,1.32,.22,grain)
   if(i)for(const h of [.33,.83])m.beam([u,b+h,v],[u,height(x+u,z+v-2.45)-y+h,v-2.45],.14,rope)
  }
  solid(game,[x+s*3.54,y+.55,z+4.45],[.21,1.3,5.1])
 }
 m.mesh(game,'Mill farm').position.set(x,y,z)
 solid(game,[x,y+1.65,z],[5.8,3.7,4.47])
 game.terrain.shadeGround(x,z,5,.5)
}

function woodland(game:Game,deer:boolean,buck:boolean){
 let m=new Structure()
 const fur=deer?0xc37a41:0xbf9980
 shape(m,fur,0,.99,0,.41,.47,.85)
 shape(m,cream,0,.78,.05,.34,.29,.66)
 shape(m,cream,0,1.09,-.78,.18,.2,.23)
 if(deer)for(const s of sides)for(let i=0;i<4;i++)shape(m,cream,s*.35,1.11+i%2*.09,-.38+i*.2,.052,.053,.053)
 const body=m.mesh(game,deer?'Deer':'Rabbit')
 m=new Structure()
 if(deer)m.beam([0,1,.44],[0,1.82,.9],.38,fur)
 const neck=deer?1.84:1.35
 shape(m,fur,0,neck,.88,.33,.34,.42)
 shape(m,cream,0,neck-.09,1.17,.23,.2,.23)
 shape(m,ink,0,neck-.05,1.37,.11,.09,.09)
 for(const s of sides){
  shape(m,ink,s*.24,neck+.06,1.09,.071,.079,.071)
  m.beam([s*.15,neck+.14,.79],[s*(deer?.53:.31),neck+(deer?.41:1.04),.62],.18,fur,.13)
  if(!deer)m.beam([s*.18,neck+.31,.87],[s*.3,neck+.95,.71],.1,0xedaa94,.05)
  if(buck){
   m.beam([s*.12,2,.82],[s*.47,2.68,.69],.085,bark)
   m.beam([s*.32,2.38,.76],[s*.23,2.62,.97],.072,bark)
  }
 }
 const head=m.mesh(game,'Grazing head')
 head.geometry.translate(0,-1,-.44)
 head.position.set(0,1,.44)
 for(const s of sides){
  const legs=new Structure()
  for(const k of sides){
   legs.beam([k*s*.23,0,k*.47],[k*s*.24,-.76,k*.47],deer?.125:.22,fur)
   legs.box(k*s*.24,-.79,k*.47+.05,.16,.17,.25,deer?ink:cream)
  }
  // Pair diagonally opposite feet for the trot.
  const leg=legs.mesh(game,'Stride')
  leg.position.y=.88
  body.add(leg)
 }
 body.add(head)
 return body
}

function fowl(game:Game,duck:boolean,male:boolean){
 const m=new Structure(),feather=male?(duck?0x8e9d99:0xad4125):duck?0xb9834c:cream
 shape(m,feather,0,0,0,.35,.33,.61)
 shape(m,male?(duck?0x65371f:0x176366):honey,0,.14,-.46,.22,duck?.14:.36,.26)
 for(const s of sides)shape(m,male?0x255a64:rope,s*.26,.03,-.09,.13,.21,.39)
 const bird=m.mesh(game,duck?'Mallard':male?'Rooster':'Hen')
 const head=new Structure()
 head.drum(0,.05,0,.16,.2,.24,cream)
 shape(head,duck&&male?0x10654f:feather,0,.25,.04,.23,.24,.24)
 head.box(0,.2,.3,.22,duck?.081:.13,duck?.32:.2,gold)
 for(const s of sides)shape(head,ink,s*.174,.3,.166,.042,.043,.045)
 if(!duck){
  for(let i=-1;i<2;i++)shape(head,red,0,.47,.1*i,.08,male?.17:.09,.09)
  shape(head,red,0,.09,.23,.086,.12,.09)
 }
 const face=head.mesh(game,'Head')
 face.position.set(0,.13,.36)
 bird.add(face)
 if(!duck)for(const s of sides){
  const leg=new Structure()
  leg.box(0,-.14,0,.06,.28,.06,gold)
  leg.box(0,-.28,.06,.098,.05,.21,gold)
  const foot=leg.mesh(game,'Feet')
  foot.position.set(s*.13,-.15,0)
  bird.add(foot)
 }
 return bird
}

export function wildlife(game:Game,shrubs:readonly [number,number,number][]){
 farmhouse(game)
 farm(game)
 const models=new Map<string,T.Mesh>()
 function copy(name:string,make:()=>T.Mesh){
  const model=models.get(name)
  if(model){
   const clone=model.clone()
   game.scene.add(clone)
   return clone
  }
  const first=make()
  models.set(name,first)
  return first
 }
 const herd:T.Mesh[]=[]
 const homes:T.Vector3[]=[]
 const crates=[...game.props.props.values()].filter(p=>p.id.startsWith('hazard'))
 const safe=(x:number,z:number,r:number)=>hypot(x+32,z+46)>9 &&
  !(x>-41-r&&x<-18+r&&z>-44-r&&z<-33+r)&&
  !crates.some(({mesh})=>mesh.visible&&hypot(x-mesh.position.x,z-mesh.position.z)<r)
 // Place animals only in grassy clearings within reach of a tree.
 for(const tree of game.trees.positions){
  if(herd.length>=24)break
  for(const s of sides){
   const x=tree.x+4.2*s,z=tree.z,y=height(x,z)
   if(y<1.5||getRiverSDF(x,z)<3||getPathSDF(x,z)<2.4||Math.abs(x)<20&&z>65||
     !safe(x,z,7)||homes.some(p=>hypot(x-p.x,z-p.z)<19)||
     game.trees.positions.some(p=>hypot(x-p.x,z-p.z)<3))continue
   const deer=herd.length%2===0
   const buck=herd.length%4===0
   const animal=copy(buck?'buck':deer?'doe':'rabbit',()=>woodland(game,deer,buck))
   animal.scale.setScalar(deer?.96:.45)
   animal.position.set(x,y,z)
   herd.push(animal)
   homes.push(animal.position.clone())
   break
  }
 }
 const hens=Array.from({length:5},(_,i)=>copy(i?'hen':'rooster',()=>fowl(game,false,i===0)))
 const ducks=Array.from({length:12},(_,i)=>copy(i%4?'duck':'drake',()=>fowl(game,true,i%4===0)))
 const ripple=new T.RingGeometry(.88,1,32).rotateX(-Math.PI/2)
 const wakes=ducks.map(()=>{
  const ring=new T.Mesh(ripple,new T.MeshBasicMaterial({color:0xc1ffff,transparent:true,opacity:.38,depthWrite:false}))
  game.scene.add(ring)
  return ring
 })

 const goals=homes.map(v=>v.clone()),next=homes.map(()=>0)
 const shelter=homes.map(home=>shrubs.filter(([x,z])=>hypot(x-home.x,z-home.z)<10&&safe(x,z,3)))
 const startled=homes.map(()=>false)
 let cluck=0,quack=0,farmTime=0,gather=0
 game.ticker.add(10,dt=>{
  const u=game.uniforms,t=u.uTime.value,car=game.car.position
  const clear=1-Math.min(1,u.uRain.value+u.uSnow.value),active=u.uDaylight.value*(.35+.65*clear)
  const camera=game.camera.instance.position
  herd.forEach((a,i)=>{
   const home=homes[i],p=a.position,deer=i%2===0,goal=goals[i]
   a.visible=home.distanceToSquared(camera)<(game.settings.quality==='High'?59:42)**2
   if(!a.visible)return
   const d=p.distanceTo(car),flee=d<(deer?8:5)
   if(t>next[i]||flee!==startled[i]){
    startled[i]=flee
    next[i]=t+(flee?.42:3+2*sin(i+t))
    const angle=flee?Math.atan2(p.x-car.x,p.z-car.z):i*3+t*.81
    for(const turn of [0,1,-1,2,-2]){
     const r=flee?3:1+active*3
     const x=(flee?p:home).x+r*sin(angle+turn),z=(flee?p:home).z+r*cos(angle+turn)
     if(hypot(x-home.x,z-home.z)>11||getPathSDF(x,z)<.55||height(x,z)<1||!safe(x,z,3)||
        game.trees.positions.some(v=>hypot(x-v.x,z-v.z)<1))continue
     goal.set(x,0,z)
     break
    }
    if(!deer&&flee){
     const cover=shelter[i].find(([x,z])=>hypot(x-car.x,z-car.z)>4&&hypot(x-p.x,z-p.z)<8)
     if(cover)goal.set(cover[0],0,cover[1])
    }
   }
   const dx=goal.x-p.x,dz=goal.z-p.z,dist=hypot(dx,dz)
   const step=Math.min(dist,dt*(flee?5:.26+active*.99))
   const stride=t*(flee?15:7)+i
   if(dist>.05){
    a.rotation.y+=Math.atan2(sin(Math.atan2(dx,dz)-a.rotation.y),cos(Math.atan2(dx,dz)-a.rotation.y))*Math.min(1,dt*9)
    p.x+=dx*step/dist;p.z+=dz*step/dist
   }
   const gait=dist>.05?sin(stride):0
   p.y=height(p.x,p.z)+(deer?.054:.29)*Math.abs(gait)
   a.children[0].rotation.x=gait*.44
   a.children[1].rotation.x=-gait*.44
   const head=a.children[2]
   head.rotation.x=T.MathUtils.damp(head.rotation.x,dist>.05||flee?0:deer?1.82+.1*sin(t*4):.86,5,dt)
  })
  const phase=feedPhase(t)
  const meal=T.MathUtils.smoothstep(phase,.23,.5)*(1-T.MathUtils.smoothstep(phase,.72,.99))
  gather=T.MathUtils.damp(gather,meal*u.uDaylight.value,6,dt)
  farmTime+=dt*(.08+.92*active)*(1-gather)
  hens.forEach((a,i)=>{
   a.visible=hypot(camera.x+28,camera.z+45)<48
   if(!a.visible)return
   const angle=farmTime*.43+i*1.257
   const x=T.MathUtils.lerp(-28+2.18*sin(angle),feedingSpot.x+1.22*sin(angle),gather)
   const z=T.MathUtils.lerp(-44.92+(1+.41*active)*cos(angle)-(1-active)*.68,feedingSpot.z+1.22*cos(angle),gather)
   a.position.set(x,height(x,z)+.44+.032*Math.abs(sin(t*10+i)),z)
   const heading=Math.atan2(2.18*cos(angle),-(1+.41*active)*sin(angle))
   const inward=angle+Math.PI-heading
   a.rotation.y=heading+gather*Math.atan2(sin(inward),cos(inward))
   a.children[0].rotation.x=T.MathUtils.lerp(1.75*Math.max(0,sin(t*3+i))**4,1.52+.6*sin(t*9+i),gather)
   a.children[1].rotation.x=.52*sin(t*10+i)*(1-gather)
   a.children[2].rotation.x=-a.children[1].rotation.x
   if(!i&&active>.55&&t>cluck&&a.position.distanceTo(car)<13){
    game.audio.play('cluck',.7,1,a.position);cluck=t+6
   }
  })
  ducks.forEach((a,i)=>{
   const j=i%4,center=[-24,13,37][Math.floor(i/4)],ring=wakes[i]
   ring.visible=a.visible=hypot(camera.x-center,camera.z-riverCenter(center))<55
   if(!a.visible)return
   const angle=t*.23-j*.29+i
   const x=center+5.1*sin(angle),z=riverCenter(x)+(2.1+.36*j)*cos(angle)
   const slope=riverCenter(x+.5)-riverCenter(x-.5)
   a.position.set(x,.12+.03*sin(t*3+i),z)
   a.rotation.y=Math.atan2(5.1*cos(angle),5.1*cos(angle)*slope-(2.1+.36*j)*sin(angle))
   a.scale.setScalar(j<2?1:.72)
   a.children[0].rotation.x=.25+.23*sin(i+t*2)
   const phase=(t*.9+i*.34)%1
   ring.position.copy(a.position);ring.position.y=.025
   ring.rotation.y=a.rotation.y
   ring.translateZ(-.28-phase*.61)
   ring.scale.set(.36+phase*.62,1,.46+phase*.78)
   ring.material.opacity=(1-phase)*.56
   if(t>quack&&a.position.distanceTo(car)<15&&active>.38){
    game.audio.play('quack',.8,1,a.position);quack=t+8
   }
  })
 })
}
