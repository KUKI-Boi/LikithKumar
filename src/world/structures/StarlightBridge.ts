import * as T from 'three'
import {ColliderDesc} from '@dimforge/rapier3d-compat'
import type {Game} from '../../engine/Game'
import {outerBank,span,spanHeight} from './LookoutSite'
import {Structure,iron,grain,bark,lampGlass,sides,solid,type Point} from './Structure'

const stone=0xc38957, cap=0xffd69a, bronze=0x814828
const axis=new T.Vector3(1,0,0)
const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/4)
function world(x:number,y:number,z:number):Point{
 return [outerBank+(z+x)*Math.SQRT1_2,y,outerBank+(z-x)*Math.SQRT1_2]
}

// A masonry approach at each end carries the anchors and suspension towers.
function approach(game:Game,m:Structure,end:number,sign:number){
 const tower=end+sign*6, h=spanHeight(tower)
 const spring=spanHeight(end)-2.65
 for(const side of sides){
  const x=3.03*side
  for(let i=0;i<12;i++){
   const corner=(n:number,out:boolean,face:number):Point=>{
    const angle=n*Math.PI/12
    const z=end+sign*(3+2.75*Math.cos(angle))
    return [x+face*.45,out?spanHeight(z)-.23:spring+1.72*Math.sin(angle),z]
   }
   for(const face of sides){
    m.quad(i%2?stone:0xd59a63,corner(i,false,face),corner(i,true,face),
      corner(i+1,true,face),corner(i+1,false,face))
   }
   m.quad(cap,corner(i,false,-1),corner(i,false,1),corner(i+1,false,1),corner(i+1,false,-1))
  }
  for(const z of [end,tower]){
   const height=spanHeight(z)
   m.box(x,height/2-1,z,1.18,height+2,1.32,stone)
   m.box(x,.18,z,1.56,.65,1.65,bronze)
   m.box(x,height-.36,z,1.52,.34,1.55,cap)
   const [px,,pz]=world(x,0,z)
   game.foam.add(px,pz,.83)
  }
  for(let j=0;j<9;j++){
   const width=1.15-.029*j
   m.stone(x,h+.34+j*.72,tower,width,.72,1.25,j%3===1?0xe2aa75:stone)
  }
  for(const dy of [1.1,5.75,6.54])m.box(x,h+dy,tower,1.39,.26,1.53,cap)
  m.drum(x,h+7.06,tower,.32,.32,.82,lampGlass,8)
  m.drum(x,h+7.64,tower,.05,.56,.42,bronze,8)
  solid(game,world(x,h+2.95,tower),[1.07,7,1.25],yaw,'stone')
 }
}

export function starlightBridge(game:Game){
 const m=new Structure(),cube=new T.BoxGeometry()
 const vertices:number[]=[],indices:number[]=[]
 const count=96,step=span/count
 const woods=[0xb57442,0x925133,0xa76036,0xc1834a,0x975332]
 for(let i=0;i<=count;i++){
  const d=i*step,h=spanHeight(d)
  for(const side of sides)vertices.push(...world(3.2*side,h,d))
  if(i===count)break
  const n=i*2
  indices.push(n,n+2,n+1,n+1,n+2,n+3)
  const rise=spanHeight(d+step)-h,length=Math.hypot(step,rise)
  const angle=new T.Quaternion().setFromAxisAngle(axis,-Math.atan2(rise,step))
  const center=new T.Vector3(0,h+rise/2,d+step/2)
  m.place(cube,bark,center.clone().add(new T.Vector3(0,-.24,0)),new T.Vector3(6.12,.19,length+.02),angle)
  m.place(cube,woods[i%woods.length],center.clone().add(new T.Vector3(0,-.08,0)),new T.Vector3(6.4,.16,length-.013),angle)
  for(const side of sides)m.box(side*2.35,center.y+.008,center.z,.075,.018,.075,iron)
 }
 cube.dispose()
 const deck=game.physics.world.createCollider(ColliderDesc.trimesh(
  new Float32Array(vertices),new Uint32Array(indices)).setFriction(.91))
 game.physics.audioMaterial?.set(deck.handle,'wood')
 approach(game,m,0,1)
 approach(game,m,span,-1)
 function cable(d:number){
  const t=T.MathUtils.clamp((d-6)/(span-12),0,1)
  const height=T.MathUtils.lerp(spanHeight(6),spanHeight(span-6),t)+6.35-5.55*4*t*(1-t)
  return height-.84*Math.max(0,6-d,d-span+6)
 }
 const joints=[0,2,4,...Array.from({length:17},(_,i)=>6+(span-12)*i/16),span-4,span-2,span]
 for(const side of sides){
  const x=side*3.02
  joints.forEach((d,i)=>{
   const h=spanHeight(d)
   m.box(x,h+.48,d,.18,1.53,.2,grain)
   m.box(x,h+1.23,d,.25,.12,.27,bronze)
   if(d>6.1&&d<span-6.1){
    m.beam([x,h-.31,d],[x,cable(d),d],.067,iron)
    m.box(x,cable(d),d,.21,.19,.24,bronze)
    if(i%4===1)m.drum(x,h+1.42,d,.125,.16,.31,lampGlass,8)
   }
   if(!i)return
   const last=joints[i-1],before=spanHeight(last)
   m.beam([x,cable(last),last],[x,cable(d),d],.16,iron)
   for(const dy of [-.23,.29,.76,1.17]){
    m.beam([x,before+dy,last],[x,h+dy,d],dy<0?.36:dy===.76?.066:.14,dy===.76?bronze:grain)
   }
   const tilt=new T.Quaternion().setFromAxisAngle(axis,-Math.atan2(h-before,d-last))
   solid(game,world(x,(h+before)/2+.56,(d+last)/2),[.22,1.26,Math.hypot(d-last,h-before)+.015],yaw.clone().multiply(tilt))
  })
 }
 const mesh=m.mesh(game,'Starlight suspension bridge')
 mesh.position.set(outerBank,0,outerBank)
 mesh.quaternion.copy(yaw)
}
