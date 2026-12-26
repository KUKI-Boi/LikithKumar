import * as T from 'three'
import {harborCrew} from './HarborCrew'
import type {Game} from '../../engine/Game'
import {Structure,solid,lampGlass,windowGlass,type Point} from './Structure'

const steel=0x203841, cream=0xffedc7, gold=0xffac35, wood=0xb56b37
const berth=10.75, dock=92.4, mast=12.41, baseZ=81.93
const {lerp,smoothstep}=T.MathUtils
const sides=[-1,1]

function vessel(game:Game,small:boolean){
 const hull=new Structure()
 const paint=small?0x13958c:0x294f83
 const width=small?1.35:1.87,length=small?4:5.25
 const deck=small?1.04:1.48
 const cabin=small?1.8:2.85
 const outline:Point[]=[]
 for(const side of sides){
  const edge:Point[]=[[width*side,deck,-length],[width*side,deck,length*.55],[width*.68*side,deck,length*.82],[0,deck,length]]
  outline.push(...(side>0?edge:edge.reverse()))
 }
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length]
  if(a[0]===0&&b[0]===0)continue
  const at=(p:Point,y:number,s:number):Point=>[p[0]*s,y,p[2]*s]
  hull.triangle(0x657677,[0,deck,0],a,b)
  hull.quad(paint,a,b,at(b,.28,.94),at(a,.28,.94))
  hull.quad(0xb73f29,at(a,.28,.94),at(b,.28,.94),at(b,-.58,.79),at(a,-.58,.79))
  hull.beam(a,b,.12,cream)
  hull.beam(at(a,deck-.25,.99),at(b,deck-.25,.99),.085,gold)
 }
 hull.stone(0,deck+.54,cabin,width*1.48,1.08,1.74,cream)
 hull.stone(0,deck+1.25,cabin,width*1.62,.48,1.78,windowGlass)
 hull.stone(0,deck+1.56,cabin,width*1.83,.16,2.06,small?gold:cream)
 for(const s of sides){
  for(const z of [-.89,.89])for(const x of [-.73,0,.73])hull.box(x*width,deck+1.25,cabin+z,.08,.53,.08,cream)
  for(let i=0;i<4;i++){
   const z=length*(-.8+i*.39)
   hull.beam([s*width,deck+.2,z],[s*width,deck-.4,z],.18,steel)
  }
  hull.drum(s*width*.8,deck+1.71,cabin,.1,.13,.16,s===1?0xe34936:0x21cc91)
  hull.drum(s*width*.75,deck+.14,-length+.28,.15,.13,.28,steel)
 }
 hull.drum(0,deck+2.28,cabin,.04,.065,1.3,steel)
 hull.box(0,deck+2.65,cabin,1.03,.08,.08,steel)
 hull.drum(0,deck+3,cabin,.11,.12,.17,lampGlass)
 hull.drum(-.58,deck+1.91,cabin-.42,.24,.24,.64,0xd65334)
 hull.drum(-.58,deck+2.27,cabin-.42,.26,.26,.19,steel)
 hull.triangle(gold,[0,deck+2.88,cabin],[0,deck+2.48,cabin],[.07,deck+2.6,cabin-.96])
 const mesh=hull.mesh(game,small?'Harbor coaster':'Container feeder')
 const lights=new T.Group()
 lights.name='Navigation lights'
 const bulb=new T.SphereGeometry(.145,8,5)
 for(const s of [-1,0,1]){
  const lamp=new T.Mesh(bulb,new T.MeshBasicMaterial({color:s===1?0xff251a:s===-1?0x26ff86:0xfff9c4,toneMapped:false}))
  lamp.position.set(s*width*.8,deck+(s?1.81:3.08),cabin)
  lights.add(lamp)
 }
 mesh.add(lights)
 // Two trailing ribbons, reversed when backing into the slip.
 const foam=new Structure()
 for(const s of sides)for(let i=0;i<13;i++){
  const x=s*(width*.78+i*.18),z=-length*.58-i*.54
  foam.beam([x,0,z],[x+s*.17,0,z-.44],.1+i*.009,0xb4efe4)
  if(i%2)foam.box(x*.65,0,z,.32,.045,.15,cream)
 }
 const wake=foam.mesh(game,'Propeller wash',false)
 mesh.add(wake)
 const loads=Array.from({length:small?2:3},(_,i)=>{
  const box=new Structure()
  const color=[0xe15b32,0xf3b737,0x249b9f][i]
  const w=small?1.7:2.56
  box.stone(0,.58,0,w,1.16,1.54,small?wood:color)
  for(const s of sides){
   if(small){
    for(const d of sides)box.beam([-.78,.58+d*.49,s*.78],[.78,.58-d*.49,s*.78],.088,cream)
   }else{
    for(let j=-5;j<=5;j++)box.box(j*.21,.58,s*.78,.066,1.07,.05,color)
   }
   for(const d of sides){
    box.box(s*w/2,.58,d*.74,.076,1.18,.08,steel)
    box.box(s*w/2,.58,d*.34,.047,1.09,.047,cream)
    box.box(0,.58+d*.54,s*.77,w,.074,.06,small?cream:steel)
   }
  }
  return box.mesh(game,small?'Freight crate':'Shipping container')
 })
 return {mesh,deck,loads,wake,lights}
}

// Enter from the east, turn in open water, reverse into the slip and leave bow first.
export function shippingLane(t:number){
 const turn=7.65,channel=berth+2*turn
 if(t<14)return {x:channel,z:118+turn*Math.PI/8*(14-t)+.52*(14-t)**2,yaw:Math.PI,speed:-1}
 if(t<22){
  const a=(t-14)*Math.PI/8
  return {x:berth+turn*(1+Math.cos(a)),z:118-turn*Math.sin(a),yaw:Math.PI+a,speed:-1}
 }
 if(t<34){
  const u=(34-t)/12
  return {x:berth,z:dock+(118-dock)*u*u,yaw:0,speed:0.72*u}
 }
 const s=Math.max(0,t-59)
 return {x:berth,z:dock+.43*s*s,yaw:0,speed:-Math.min(1,s*.16)}
}

export function shipping(game:Game,quay:Structure){
 const voyage={phase:0,x:berth,z:dock}
 const crew=harborCrew(game,mast,baseZ,quay)
 const ships=[vessel(game,false),vessel(game,true)]
 const updateBoard=typeof document==='undefined'?undefined:departureBoard(game,quay)
 // Dockside lift and crane. The luffing cables and truss rotate together.
 const pickup=2.58
 quay.drum(mast,1.94,baseZ,.76,.85,.58,steel)
 for(const side of sides){
  quay.beam([mast+side*.48,2,baseZ],[mast+side*.25,8.1,baseZ],.21,gold)
  for(let i=0;i<6;i++)quay.beam([mast+side*.38,2.1+i,baseZ],[mast-side*.38,3.1+i,baseZ],.077,gold)
 }
 quay.drum(mast,7.8,baseZ,.66,.66,.4,steel)
 quay.box(mast,1.64,baseZ+pickup,2.92,.3,1.94,steel)
 for(const s of sides)quay.box(mast,1.81,baseZ+pickup+s*.91,2.92,.07,.09,gold)
 solid(game,[mast,4.82,baseZ],[1.16,6.45,1.16])
 solid(game,[mast,2.22,baseZ+pickup],[2.92,1.22,1.94])
 const truss=new Structure()
 truss.box(0,0,5.45,.56,.22,15.2,gold)
 truss.box(0,.56,5.45,.18,.13,15.2,gold)
 for(let i=-2;i<13;i++)for(const s of sides)truss.beam([s*.22,.07,i],[0,.56,i+.5],.075,gold)
 truss.box(0,-.35,-1.55,1.4,1.02,1.32,steel)
 truss.box(0,-.63,.83,1.29,1.15,1.24,gold)
 truss.box(0,-.52,.83,1.32,.54,1.28,windowGlass)
 truss.beam([0,0,0],[0,2.4,0],.17,gold)
 for(const z of [-2,7,12.83])truss.beam([0,2.35,0],[0,.55,z],.055,steel)
 truss.drum(0,2.52,0,.116,.14,.2,lampGlass)
 const arm=truss.mesh(game,'Quay crane')
 arm.position.set(mast,8.1,baseZ)
 const cart=new Structure()
 cart.box(0,0,0,.79,.36,.77,steel)
 const trolley=cart.mesh(game,'Crane trolley')
 const wire=new Structure()
 for(const s of sides)wire.box(s*.32,-.5,0,.038,1,.038,steel)
 const cable=wire.mesh(game,'Hoist lines')
 const grip=new Structure()
 grip.box(0,.09,0,1.48,.18,1.28,gold)
 for(let i=-2;i<=2;i++)grip.box(i*.26,.1,0,.1,.19,1.3,steel)
 const hook=grip.mesh(game,'Cargo spreader')
 const deckPoint=new T.Vector3()
 let previous=-Infinity
 game.ticker.add(10,()=>{
  const time=game.uniforms.uTime.value+23
  const visit=Math.floor(time/78),t=time%78
  const ship=ships[visit%2]
  for(const other of ships){
   other.mesh.visible=other===ship
   if(other!==ship)for(const load of other.loads)load.visible=false
  }
  const {mesh,loads,wake,deck}=ship
  const lane=shippingLane(t)
  updateBoard?.(t,visit)
  ship.lights.visible=game.uniforms.uDaylight.value<.7||(game.uniforms.uRain?.value??0)>.36
  game.uniforms.uBoat?.value.set(lane.x,lane.z,-Math.sin(lane.yaw)*lane.speed,-Math.cos(lane.yaw)*lane.speed)
  voyage.phase=t
  voyage.x=lane.x
  voyage.z=lane.z
  mesh.position.set(lane.x,.065+.046*Math.sin(time*1.7),lane.z)
  mesh.rotation.set(.008*Math.sin(time*1.27),lane.yaw,.016*Math.sin(time*1.42),'YXZ')
  mesh.updateMatrixWorld()
  wake.visible=Math.abs(lane.speed)>.07
  wake.scale.z=Math.sign(lane.speed)*-1*(.85+.5*Math.abs(lane.speed))
  wake.position.y=.045
  let x=mast,z=baseZ+pickup,y=5.4
  loads.forEach((load,i)=>{
   // The lift feeds one consignment at a time. The empty hook returns high.
   const age=t-34-i*8
   load.visible=age>=-1.25
   if(!load.visible)return
   deckPoint.set(0,deck+.025,(loads.length===3?.92:-.08)-1.94*i).applyMatrix4(mesh.matrixWorld)
   if(age>=5.6){
    load.position.copy(deckPoint)
    load.quaternion.copy(mesh.quaternion)
    return
   }
   const cross=smoothstep(age,2.1,4.1)
   const lift=smoothstep(age,1,2.1),lower=smoothstep(age,4.1,5.6)
   load.position.set(lerp(mast,deckPoint.x,cross),
    lerp(lerp(.24,1.8,smoothstep(age,-1.25,0)),4.24,lift),lerp(baseZ+pickup,deckPoint.z,cross))
   load.position.y=lerp(load.position.y,deckPoint.y,lower)
   load.quaternion.identity().slerp(mesh.quaternion,lower)
  })
  const i=Math.floor((t-34)/8)
  if(i>=0&&i<loads.length){
   const age=t-34-i*8,load=loads[i]
   const back=smoothstep(age,6.6,8)
   x=lerp(load.position.x,mast,back)
   z=lerp(load.position.z,baseZ+pickup,back)
   y=lerp(5.4,load.position.y+1.16,smoothstep(age,0,1)*(1-smoothstep(age,5.6,6.6)))
  }
  arm.rotation.y=Math.atan2(x-mast,z-baseZ)
  trolley.position.set(x,7.88,z)
  cable.position.copy(trolley.position)
  cable.scale.y=7.88-y
  hook.position.set(x,y,z)
  crew(time,i>=0&&i<loads.length,y)

  // Gate the entire mix so even a sustained horn cuts out on fast travel.
  const audio=game.audio
  if(!audio?.mixer)return
  const car=game.car.position
  const near=game.inputs.mode==='start'?0:1-smoothstep(Math.hypot(car.x-8,car.z-86),14,36)
  audio.mixer.harbor.gain.value=near
  const elapsed=time-previous
  previous=near?time:-Infinity
  if(!near)return
  const pitch=loads.length===3?1:1.18
  const distance=Math.hypot(car.x-lane.x,car.z-lane.z)
  const strength=1-smoothstep(distance,12,54)
  const speed=Math.abs(lane.speed)
  audio.loop('shipMotor',strength*(.32+.68*speed),pitch*(.78+.36*speed),mesh.position)
  const loading=i>=0&&i<loads.length
  const age=t-34-i*8
  const lifting=age>=1&&age<2.1||age>=5.6&&age<6.6
  audio.loop('winch',loading?lifting?1:.68:0,lifting?1.1:.88,hook.position)
  // Fire once per crossing, without replaying missed cues after a pause.
  const crossed=(at:number)=>elapsed<1&&t>=at&&t-elapsed<at
  if(crossed(27)||crossed(58.6))audio.play('shipHorn',strength,pitch,mesh.position)
  if(loading){
   const start=34+i*8
   if(crossed(start+1))audio.play('cargoClunk',.55,1.22,hook.position)
   if(crossed(start+5.6))audio.play('cargoClunk',1,.86,hook.position)
  }
 })
 return voyage
}

function departureBoard(game:Game,quay:Structure){
 const panel=document.createElement('canvas')
 panel.width=768;panel.height=288
 const ctx=panel.getContext('2d')!
 const texture=new T.CanvasTexture(panel)
 texture.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(4.4,1.65),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
 board.name='Port schedule'
 board.position.set(1.7,3.54,83.45)
 board.rotation.y=.46
 const reverse=board.clone()
 reverse.rotation.y+=Math.PI
 game.scene.add(board,reverse)
 for(const s of [-1,1]){
  const x=board.position.x+s*1.9*Math.cos(board.rotation.y),z=board.position.z-s*1.9*Math.sin(board.rotation.y)
  quay.box(x,2.19,z,.13,1.15,.13,steel)
  solid(game,[x,2.19,z],[.13,1.15,.13])
 }
 solid(game,[board.position.x,board.position.y,board.position.z],[4.4,1.65,.08],board.quaternion)
 let stamp=-1
 return (t:number,visit:number)=>{
  const tick=Math.floor(t)+78*visit
  if(stamp===tick||game.car.position.distanceToSquared(board.position)>40**2)return
  stamp=tick
  const names=['Container feeder','Harbor coaster']
  const state=t<34?'Docks in':t<59?'Departs in':'Next arrival'
  const seconds=Math.ceil((t<34?34:t<59?59:112)-t)
  ctx.fillStyle='#102e39';ctx.fillRect(0,0,768,288)
  ctx.strokeStyle='#f5ba50';ctx.lineWidth=8;ctx.strokeRect(6,6,756,276)
  ctx.fillStyle='#f5ba50';ctx.font='bold 34px monospace'
  ctx.fillText('TIDE STATION   /   BERTH 01',38,64)
  ctx.fillStyle='#fff4d9';ctx.font='bold 68px sans-serif'
  ctx.fillText(names[(visit+Number(t>=59))%2],36,154)
  ctx.fillStyle='#8deed3';ctx.font='bold 46px monospace'
  ctx.fillText(state+'   '+seconds+' s',38,239)
  texture.needsUpdate=true
 }
}
