import {studies} from '../../data/studies'
import * as T from 'three'
import {Structure,lampGlass} from '../structures/Structure'
import type {Game} from '../../engine/Game'

const dark=0x142536,steel=0x667987,white=0xecf1db,gold=0xffb638,red=0xf45236,
 teal=0x12baac,ice=0x7dfcff,blue=0x356ade,copper=0xda622c,purple=0x8c6cee
const ball=new T.IcosahedronGeometry(1,1)
const ring=new T.TorusGeometry(1,.115,8,36)
const axle=new T.CylinderGeometry(1,1,1,24).rotateX(Math.PI/2)
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const sides=[-1,1]
const polar=(i:number,n:number)=>2*Math.PI*i/n

// Each independently moving assembly is baked into one vertex-colored mesh.
class Parts extends Structure{
 shape(geo:T.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  this.place(geo,color,v(x,y,z),v(w,h,d),new T.Quaternion().setFromAxisAngle(v(0,0,1),angle))
 }
 disc(x:number,y:number,z:number,r:number,d:number,color:number){
  this.shape(axle,color,x,y,z,r,r,d)
 }
 orb(x:number,y:number,z:number,r:number,color:number){
  this.shape(ball,color,x,y,z,r,r,r)
 }
 hoop(x:number,y:number,z:number,r:number,color:number){
  this.shape(ring,color,x,y,z,r,r,r)
 }
}
export interface Exhibit{
 model:T.Group
 action:string
 stop:string
 level:number
 reading:string
 typeKey?:(letter:string)=>void
 running:boolean
 toggle:()=>void
}
export function exhibit(game:Game,zone:string,index:number,origin:T.Vector3,yaw:number):Exhibit{
 const group=new T.Group(),model=new T.Group()
 group.position.copy(origin);group.rotation.y=yaw
 group.add(model)
 game.scene.add(group)
 const base=new Parts()
 const part=(draw:(p:Parts)=>void,x=0,y=0,z=0)=>{
  const p=new Parts()
  draw(p)
  const mesh=p.mesh(game,zone+' assembly',false)
  model.add(mesh);mesh.position.set(x,y,z)
  mesh.material.emissive.setHex(0x101219)
  return mesh
 }
 const kind=zone==='Projects'?index:zone==='Lab'?(index===5?15:index+6):index<4?index+11:index+12
 const [action,stop]=[
  ['Boost load','Steady load'],['Add bumps','Smooth road'],['Raise altitude','Lower altitude'],
  ['Scan leaves','Clear scan'],['Explode motor','Reassemble'],['Play keys','Stop keys'],
  ['Start motor','Stop motor'],['Charge bank','Discharge'],['Run scene','Pause scene'],
  ['Ignite core','Power down'],['Broadcast','Standby'],['Run build','Reset build'],
  ['Connect','Disconnect'],['Send sample','Reset mail'],['Light beacon','Lights off'],
  ['Send reading','Disconnect'],['Lift trophy','Lower trophy'],['Spin medal','Stop medal']
 ][kind]
 const demo:Exhibit={model,action,stop,level:(studies[kind]?.initial??100)/100,reading:"",running:false,toggle:()=>{demo.running=!demo.running}}
 let animate:(t:number,k:number,dt:number)=>void
 if(kind===0||kind===7){
  // Parallel cell banks and bus bars.
  base.stone(0,.1,0,2.48,.2,1.26,dark)
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
   const x=(i-2)*.441,z=(j-1)*.38
   const battery=kind===0&&i<3
   const h=battery?1.12:.83
   if(battery)base.stone(x,.2+h/2,z,.409,h,.345,teal)
   else base.drum(x,.2+h/2,z,.18,.18,h,blue,24)
   base.drum(x,h+.22,z,.155,.155,.066,dark,20)
   base.drum(x,h+.284,z,.07,.07,.075,gold)
   if(!j)base.box(x,.48,z-.184,.2,.045,.02,white)
   if(j===0)base.box(x,h+.32,0,.072,.044,.84,copper)
  }
  for(const side of sides)base.beam([side*1.14,.2,-.54],[side*1.14,1.53,-.54],.064,steel)
  base.box(0,1.54,-.54,2.34,.064,.064,copper)
  for(let j=0;j<5;j++){
   const x=(j-2)*.441
   base.beam([x,1.54,-.54],[x,kind===0&&j<3?1.44:1.15,-.4],.061,copper)
  }
  base.stone(0,.41,.63,1.97,.44,.16,dark)
  for(let j=0;j<12;j++)base.box(-.825+j*.15,.41,.72,.11,.24,.018,steel)
  const bar=part(p=>p.box(.89,0,0,1.78,.23,.04,ice),-.89,.41,.744)
  const flow=part(p=>p.orb(0,0,0,.085,lampGlass),0,1.54,-.54)
  animate=(t,k)=>{bar.scale.x=.09+.86*k;flow.position.x=2.2*((t*.55)%1)-1.1;flow.visible=k>(kind===0?.5:.08);demo.reading=kind===7?"Bank level "+Math.round(k*100)+"%":"Battery "+Math.round(100*Math.min(.5,k))+"% · Buffer "+Math.round(100*Math.max(0,k-.5))+"% of full load"}
 }else if(kind===1){
  base.stone(0,.1,0,2.2,.2,1,dark)
  for(const s of sides)base.drum(s*.88,1,0,.065,.065,1.8,steel)
  base.stone(0,1.93,0,2.1,.17,.55,blue)
  base.drum(0,1.61,0,.16,.16,.64,gold)
  const wheel=part(p=>{
   p.disc(0,0,0,.46,.49,dark)
   p.disc(0,0,.248,.31,.06,steel)
   p.disc(0,0,.29,.23,.07,white)
   p.disc(0,0,.35,.092,.09,blue)
   for(let j=0;j<8;j++)p.disc(.165*Math.cos(polar(j,8)),.165*Math.sin(polar(j,8)),.34,.05,.04,dark)
   p.box(0,0,-.19,1.88,.12,.12,steel)
   p.drum(0,.68,0,.082,.082,.86,white)
  })
  const spring=part(p=>{
   const pts=Array.from({length:116},(_,i)=>v(.275*Math.cos(i*.39),-i/115,.275*Math.sin(i*.39)))
   p.place(new T.TubeGeometry(new T.CatmullRomCurve3(pts),146,.044,8,false),red,v(0,0,0),v(1,1,1))
  },0,1.85,0)
  animate=(t,k)=>{wheel.position.y=.69+k*.51*(.5+.5*Math.sin(t*7));spring.scale.y=1.54-wheel.position.y;demo.reading="Relative recovery "+Math.round(100*(k*Math.cos(t*7))**2)+"%"}
 }else if(kind===2){
  base.stone(0,.1,0,2.62,.2,1.28,blue)
  for(let j=0;j<5;j++){
   base.orb(.48*j-.95,.22,-.31,.23,white)
   base.orb(.48*j-.9,.21,.33,.165,white)
   base.box(-1.18,.49+j*.32,-.51,.21,.043,.063,gold)
  }
  base.box(-1.27,1.08,-.51,.04,1.76,.06,dark)
  const plane=part(p=>{
   p.shape(ball,white,0,0,0,1.15,.18,.18)
   for(let j=0;j<6;j++)p.disc(-.55+j*.15,.057,.16,.032,.017,dark)
   p.shape(ball,blue,.58,.095,0,.31,.12,.145)
   for(const s of sides){
    p.box(-.12,0,s*.45,.38,.06,1,white,s*.42)
    p.box(-.92,.025,s*.23,.25,.048,.51,red,s*.4)
    p.box(-.33,.026,s*.9,.36,.07,.12,red,s*.42)
    p.box(.02,-.095,s*.45,.41,.165,.155,dark)
   }
   p.triangle(red,[-1,0,0],[-1.13,.41,0],[-.57,0,0])
  })
  let height=0,pitch=0
  animate=(_,k,dt)=>{
   pitch=T.MathUtils.damp(pitch,(k-height)*2,5,dt)
   height=T.MathUtils.clamp(height+pitch*dt,0,1)
   plane.position.y=.84+.79*height
   plane.rotation.z=pitch*.42
   plane.rotation.y=.22
   demo.reading='Altitude '+Math.round(height*100)+'% · '+(Math.abs(pitch)<.015?'Level':pitch>0?'Climbing':'Descending')
  }
 }else if(kind===3){
  base.stone(0,.13,0,2.42,.26,1.46,0x77442b)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const x=.74*(i-1),z=.65*(j-.5)
   base.drum(x,.56,z,.026,.038,.84,0x41773c)
   for(let n=0;n<5;n++){
    const s=n%2?1:-1
    base.shape(ball,n%2?0x58b345:0x89d43b,x+s*.16,.46+n*.125,z,.24,.07,.135,s*.56)
   }
  }
  const spots=[-.74,.74].map(x=>part(p=>{
   for(let j=0;j<3;j++)p.orb(x-.14,.98-j*.24,.425,.065,red)
  }))
  const drone=part(p=>{
   p.stone(0,0,0,.56,.18,.42,white)
   p.orb(0,-.14,.1,.11,dark);p.disc(0,-.14,.2,.058,.04,ice)
   for(const s of sides)for(const a of sides){
    p.beam([0,0,0],[s*.52,.05,a*.37],.078,dark)
    p.drum(s*.52,.13,a*.37,.21,.21,.028,steel,20)
    p.drum(s*.52,.17,a*.37,.047,.047,.07,red)
   }
  })
  const scan=part(p=>p.box(0,0,0,.04,.025,1.4,ice),0,1.12,0)
  animate=(t,k)=>{
   scan.visible=demo.running
   scan.position.x=2.26*k-1.13
   drone.position.set(.83*scan.position.x,1.57+.051*Math.sin(t*4),0)
   spots[0].visible=demo.running&&scan.position.x>=-.88
   spots[1].visible=demo.running&&scan.position.x>=.60
   demo.reading=spots.filter(m=>m.visible).length*3+' spots revealed · 6 plants'
  }
 }else if(kind===4||kind===6){
  base.stone(0,.12,0,2.04,.24,1.22,dark)
  base.disc(0,1,-.29,.87,.62,blue)
  base.disc(0,1,.035,.8,.068,steel)
  base.disc(0,1,.08,.68,.06,dark)
  for(let i=0;i<14;i++){
   const a=polar(i,14)
   base.disc(.64*Math.cos(a),1+.64*Math.sin(a),.135,.114,.25,copper)
   base.disc(.786*Math.cos(a),1+.786*Math.sin(a),.1,.031,.045,white)
   base.box(0,1.83-i*.117,-.61,1.03,.048,.12,steel)
  }
  const rotor=part(p=>{
   p.disc(0,0,0,.427,.5,white)
   for(let i=0;i<8;i++)p.disc(.307*Math.sin(i*.785),.307*Math.cos(i*.785),.252,.083,.04,i%2?blue:red)
   p.disc(0,0,.31,.174,.17,steel)
   p.disc(0,0,.49,.095,.36,dark)
   p.box(0,.088,.54,.046,.049,.24,gold)
  },0,1,.13)
  animate=(_,k,dt)=>{rotor.position.z=.13+(kind===4?.76*k:0);rotor.rotation.z+=dt*k*demo.level*8;demo.reading="Rotor "+(8*k*demo.level).toFixed(1)+" rad/s · Stator fixed"}
 }else if(kind===5){
  base.stone(0,.106,0,2.06,.212,.78,dark)
  base.stone(0,.34,0,2.73,.27,1.01,purple)
  base.stone(0,.47,0,2.65,.12,.96,dark)
  base.stone(0,1.14,-.47,2.19,1.19,.13,dark)
  base.box(0,1.14,-.39,2,.96,.05,0x263459)
  const keys:T.Mesh[]=[]
  const rows=['1234567890-','qwertyuiop[','asdfghjkl;@','zxcvbnm,./?']
  let pressed=-1,pressedAt=-1
  let count=0,attempts=0
  demo.toggle=()=>{demo.running=!demo.running;count=attempts=0;pressed=-1}
  demo.typeKey=letter=>{
   if(!demo.running||count===4)return
   const row=rows.findIndex(line=>line.includes(letter))
   if(row>=0){pressed=row*11+rows[row].indexOf(letter);pressedAt=t}
   attempts++
   if(letter==='tide'[count])count++
  }
  for(let row=0;row<4;row++)for(let col=0;col<11;col++){
   const x=(col-5)*.231,z=(row-1.5)*.222
   if(row===3&&col>2&&col<8){if(col===5)base.stone(0,.608,z,1.12,.164,.196,gold);continue}
   base.stone(x,.601,z,.204,.153,.196,col===0||col===10?teal:white)
   base.box(x,.684,z,.063,.009,.036,steel)
  }
  for(let row=0;row<4;row++)keys.push(part(p=>p.stone(0,0,0,.207,.09,.198,gold),0,.682,(row-1.5)*.222))
  const progress=part(p=>{for(let j=0;j<4;j++)p.box(.82-j*.1,.29-j*.18,0,1.64-j*.2,.075,.022,j%2?purple:ice)},-.84,1.14,-.35)
  animate=(t,k)=>{
   progress.scale.x=.01+.99*count/4
   demo.reading=(count===4?"Complete":"TIDE · "+count+"/4")+" · "+(attempts?Math.round(100*count/attempts)+"% accuracy":"Start typing")
   const current=t-pressedAt<.27?pressed:-1
   keys.forEach((key,i)=>{
    key.visible=k>.1&&Math.floor(current/11)===i
    key.position.x=(current%11-5)*.231
   })
  }
 }else if(kind===15){
  base.stone(0,.1,0,2.6,.2,1.35,dark)
  base.stone(-.56,.83,0,1.25,1.3,.13,teal)
  base.stone(-.56,.92,.1,.65,.62,.12,steel)
  base.box(-.56,.47,.11,.4,.18,.12,dark)
  for(const side of sides)for(let j=0;j<10;j++)base.box(-.56+side*.51,.34+j*.11,.11,.11,.055,.16,gold)
  for(let j=0;j<5;j++)base.box(-.82+j*.13,1.33,.1,.06,.19,.04,copper)
  base.stone(.82,.91,0,.69,1.45,.35,blue)
  base.box(.82,.94,.18,.5,1.18,.06,dark)
  const bars=Array.from({length:10},(_,i)=>part(p=>p.box(0,0,0,.4,.074,.06,i>7?gold:ice),.82,.45+i*.11,.23))
  const packet=part(p=>p.orb(0,0,0,.09,lampGlass),0,1,.24)
  animate=(t,k)=>{
   bars.forEach((bar,i)=>bar.visible=i<Math.round(10*k))
   packet.visible=demo.running
   packet.position.x=-.5+(t%1)*1.3
   demo.reading=demo.running?'ADC '+Math.round(k*4095)+' / 4095 · Simulated':'Receiver idle'
  }
 }else if(kind===16||kind===17){
  base.stone(0,.13,0,1.65,.26,1,dark)
  base.stone(0,.29,0,1.35,.09,.85,copper)
  base.stone(0,.16,.51,.92,.14,.04,gold)
  if(kind===16){
   const cup=part(p=>{
    p.drum(0,.08,0,.23,.47,.16,gold)
    p.drum(0,.37,0,.105,.14,.51,copper)
    p.drum(0,.87,0,.58,.18,.62,gold,20)
    p.drum(0,1.19,0,.62,.62,.08,lampGlass,20)
    p.drum(0,1.24,0,.54,.54,.02,copper,20)
    for(const side of sides)p.hoop(side*.55,.95,0,.29,gold)
    p.disc(0,.99,.49,.13,.08,teal)
   })
   animate=(t,k)=>{cup.position.y=.34+k*(.43+.05*Math.sin(3*t));cup.rotation.y=k*.42*Math.sin(t*2)}
  }else{
   for(const side of sides)base.beam([side*.79,.3,0],[side*.79,1.91,0],.07,copper)
   base.box(0,1.91,0,1.75,.11,.12,gold)
   const medal=part(p=>{
    for(const side of sides)p.beam([side*.38,.89,0],[0,.46,0],.19,blue,.06)
    p.disc(0,0,0,.55,.12,gold)
    p.disc(0,0,.07,.45,.04,teal)
    p.hoop(0,0,.1,.37,lampGlass)
    p.triangle(gold,[.18,.28,.14],[-.2,0,.14],[.05,-.04,.14])
    p.triangle(gold,[-.18,-.29,.14],[.2,0,.14],[-.05,.04,.14])
   },0,1,0)
   animate=(_,k,dt)=>{medal.rotation.y+=dt*k*2}
  }
 }else{
  animate=accessory(kind,base,part)
 }
 const fixed=base.mesh(game,zone+' diorama',false)
 fixed.material.emissive.setHex(0x0b0e10)
 model.add(fixed)
 model.rotation.y=kind===4||kind===6?-.46:-.18
 let k=0,t=0
 game.ticker.add(8,dt=>{
  group.visible=game.points.active?.zone===zone||game.camera.instance.position.distanceToSquared(origin)<14*14
  if(!group.visible)return
  k=T.MathUtils.damp(k,demo.running?(kind<4||kind===7||kind===15?demo.level:1):0,5,dt)
  t+=dt
  animate(t,k,dt)
 })
 return demo
}

type Builder=(draw:(p:Parts)=>void,x?:number,y?:number,z?:number)=>T.Mesh
function accessory(kind:number,base:Parts,part:Builder):(t:number,k:number,dt:number)=>void{

 if(kind===8){
  base.box(0,.1,0,2.46,.2,1.37,dark)
  for(let j=0;j<8;j++){
   const h=.5+1.27*Math.abs(Math.sin(7*j))
   const x=(j-3.5)*.305
   base.box(x,.2+h/2,-.43,.28,h,.42,j%2?purple:steel)
   for(let i=0;i<h*5-1;i++)base.box(x,.36+i*.19,-.207,.17,.06,.034,j%3?ice:gold)
  }
  const walker=part(p=>{
   p.stone(0,.36,0,.23,.31,.19,red);p.orb(0,.615,0,.134,dark)
   p.box(0,.62,.106,.19,.054,.047,ice)
   for(const s of sides)p.box(s*.078,.133,0,.079,.26,.1,steel)
  },0,.2,.33)
  return(t,k)=>{walker.position.x=k*Math.sin(t*2);walker.position.y=.2+k*.065*Math.abs(Math.sin(9*t))}
 }
 if(kind===9){
  base.box(0,.1,0,1.52,.2,.88,steel)
  base.disc(0,.98,0,.81,.4,dark)
  base.hoop(0,.98,.24,.75,steel)
  for(let j=0;j<12;j++)base.disc(.63*Math.cos(j*.524),.98+.63*Math.sin(j*.524),.23,.115,.22,copper)
  const core=part(p=>{
   p.hoop(0,0,0,.49,ice)
   for(let j=0;j<3;j++)p.beam([.39*Math.cos(j*2.094),.39*Math.sin(j*2.094),0],[.39*Math.cos((j+1)*2.094),.39*Math.sin((j+1)*2.094),0],.06,white)
   p.orb(0,0,0,.163,ice)
  },0,.98,.37)
  return(_,k,dt)=>{core.rotation.z+=dt*2*k;(core.material as T.MeshStandardMaterial).emissive.setRGB(0,k*.9,k*1.6)}
 }
 if(kind===10||kind===14){
  const beacon=kind===14
  base.drum(0,.1,0,.89,1,.2,beacon?teal:dark,20)
  for(let i=0;i<5;i++)base.drum(0,.33+i*.26,0,.43-.047*i,.47-.047*i,.265,beacon?(i%2?red:white):steel)
  base.drum(0,1.48,0,.43,.43,.085,dark)
  base.drum(0,1.68,0,.23,.23,.35,lampGlass)
  if(beacon){
   for(let n=0;n<8;n++){
    const a=polar(n,8)
    base.drum(.255*Math.cos(a),1.68,.255*Math.sin(a),.019,.019,.37,dark)
   }
   base.box(0,.375,.454,.16,.331,.067,dark)
   base.box(0,1.1,.33,.097,.147,.066,blue)
   base.hoop(0,.86,.356,.071,gold)
   for(let i=0;i<9;i++)base.orb(.79*Math.cos(i*2.4),.2,.79*Math.sin(i*2.4),.11,steel)
  }
  base.drum(0,1.98,0,.036,.4,.27,beacon?red:blue)
  const lamp=part(p=>{
   if(beacon)p.box(0,0,.58,.14,.117,.78,gold)
   else for(const s of sides)for(let j=0;j<3;j++)p.hoop(s*(.46+j*.21),0,0,.068+j*.06,ice)
  },0,1.67,0)
  return(t,k)=>{lamp.visible=k>.05;lamp.rotation.y=beacon?t*2:0;lamp.scale.setScalar(k*(beacon?1:.91+.12*Math.sin(6*t)))}
 }
 if(kind===11){
  base.stone(0,.078,0,1.83,.156,.93,dark)
  base.stone(0,.23,0,2.24,.16,1.22,steel)
  base.stone(0,1,-.51,2.26,1.43,.14,dark)
  base.box(0,.99,-.423,2.06,1.22,.039,0x202f43)
  for(let j=0;j<5;j++)for(let i=0;i<12;i++)base.box((i-5.5)*.16,.33,j*.126-.25,.144,.047,.106,dark)
  for(let j=0;j<6;j++)base.box(-.44+.18*Math.sin(j),1.43-.173*j,-.39,.59+.3*Math.cos(j),.058,.02,j%2?ice:purple)
  const check=part(p=>{
   p.disc(0,0,0,.352,.048,teal)
   p.beam([-.21,0,.04],[-.04,-.14,.04],.066,white)
   p.beam([-.04,-.14,.04],[.22,.14,.04],.066,white)
  },.53,1,-.34)
  return(_,k)=>check.scale.setScalar(.001+k)
 }
 if(kind===12){
  base.stone(0,.14,0,2.48,.25,1,blue)
  const network=part(p=>{
   for(const s of sides)for(const b of [.54,1.31]){
    p.beam([0,1,0],[s*.9,b,0],.044,ice)
    p.orb(s*.9,b,0,.19,teal)
   }
  })
  base.box(0,.38,0,.21,.28,.2,steel)
  base.disc(0,1,.1,.58,.19,blue)
  base.orb(-.21,1.27,.21,.073,white)
  base.box(-.21,.93,.22,.126,.38,.06,white)
  base.box(.012,.93,.22,.126,.38,.06,white)
  base.box(.24,.93,.22,.126,.38,.06,white)
  base.box(.126,1.061,.22,.242,.12,.06,white)
  return(_,k)=>network.scale.x=.01+.99*k
 }
 base.drum(0,.09,0,.57,.63,.18,steel)
 base.box(0,.63,0,.22,1.14,.22,grainColor)
 base.stone(0,1.23,0,1.46,.77,.84,red)
 base.box(0,1.27,.429,1.19,.14,.035,dark)
 base.box(.78,1.68,0,.064,.75,.07,dark)
 base.box(.92,1.98,0,.29,.2,.075,gold)
 const envelope=part(p=>{
  p.box(0,0,0,.86,.5,.036,white)
  for(const s of sides)p.beam([s*.4,.226,.022],[0,-.03,.022],.032,teal)
 })
 return(_,k)=>{envelope.position.set(0,.7+.57*k,.84-.94*k);envelope.rotation.x=-1.57*k}
}
const grainColor=0x80492f
