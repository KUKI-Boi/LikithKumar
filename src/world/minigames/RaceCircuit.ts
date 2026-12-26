import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,solid,iron,honey,type Point} from '../structures/Structure'
import {getTerrainHeight as height} from '../terrain/TerrainMath'
import {course,road} from './Layout'
const key='tide_circuit_v1'
const gold=0xffcf44,cream=0xf5f2eb,red=0xd94338
function frame(t:number){
 const p=course.getPointAt(t),f=course.getTangentAt(t)
 p.y=height(p.x,p.z)
 return {p,f,yaw:Math.atan2(-f.x,-f.z)}
}
export class RaceCircuit{
 state:'idle'|'countdown'|'racing'|'finished'='idle'
 gates=Array.from({length:8},(_,i)=>frame(i/8))
 index=0
 ms=0
 bests:number[]=[]
 record=false
 near=false
 private wrong=false
 private countdown=0
 private startTime=0
 private previous=new T.Vector3()
 private revision=0
 private lights=new T.InstancedMesh(new T.SphereGeometry(.45,12,8),new T.MeshBasicMaterial({toneMapped:false}),3)
 private target=new T.Group()
 private arrow=new T.Mesh(new T.ConeGeometry(.42,1.25,4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:gold,toneMapped:false}))
 private veil=new T.Mesh(new T.PlaneGeometry(9.5,3.4),new T.MeshBasicMaterial({color:0x39ffed,opacity:.22,transparent:true,depthWrite:false,side:T.DoubleSide}))
 constructor(private game:Game){
  try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(data))this.bests=data.filter(Number.isFinite).slice(0,5)}catch{}
  const m=new Structure()
  function edge(i:number,w:number,h:number):Point{
   const p=road[i],v=course.getTangentAt(i/240),x=p.x-v.z*w,z=p.z+v.x*w
   return [x,height(x,z)+h,z]
  }
  for(let i=0;i<240;i++){
   function band(a:number,b:number,h:number,color:number){
    m.quad(color,edge(i,a,h),edge(i,b,h),edge(i+1,b,h),edge(i+1,a,h))
   }
   for(const s of [-1,1]){
    band(0,s*4.8,.05,0x2d313a)
    band(s*4.28,s*4.39,.074,cream)
    band(s*4.43,s*4.86,.09,i%4<2?red:cream)
   }
   if(i%6<3)band(-.075,.075,.08,cream)
   if(i<2)for(let j=-9;j<9;j++)band(j*.5,j*.5+.5,.1,(i+j)%2?cream:iron)
   if([44,48,77,81,102,106,185,189].includes(i)){
    const [x,y,z]=edge(i,-6.2,0),v=course.getTangentAt(i/240)
    m.box(x,y+1,z,.14,2,.14,iron)
    m.box(x,y+1.64,z,1.8,1,.14,cream,Math.atan2(-v.z,v.x))
    for(const s of [-1,1])m.beam([x-.42*v.x-.1*v.z,y+1.64+s*.4,z-.42*v.z+.1*v.x],[x+.4*v.x-.1*v.z,y+1.64,z+.4*v.z+.1*v.x],.21,red)
   }
  }
  this.gates.forEach(({p,f,yaw},i)=>{
   for(const s of [-1,1]){
    const x=p.x-s*f.z*4.94,z=p.z+s*f.x*4.94
    solid(game,[x,p.y+2,z],[.48,4.3,.54],undefined,'metal')
    m.box(x,p.y+2,z,.48,4.3,.54,i?iron:honey,yaw)
    for(let j=0;j<4;j++)m.box(x,p.y+1+j*.77,z,.53,.24,.59,j%2?cream:red,yaw)
   }
   if(!i){
    m.box(p.x,p.y+4.55,p.z,10.8,1.35,.74,iron,yaw)
    for(const s of [-1,1])for(let j=0;j<6;j++)
     m.box(p.x-s*f.z*(2+j*.5),p.y+4.55,p.z+s*f.x*(2+j*.5),.49,.66,.78,j%2?cream:red,yaw)
    for(let j=-1;j<=1;j++)this.lights.setMatrixAt(j+1,new T.Matrix4().makeTranslation(p.x-f.z*j*1.17-f.x*.4,p.y+4.55,p.z+f.x*j*1.17-f.z*.4))
   }
  })
  m.mesh(game,'East Basin • circuit',false)
  this.veil.position.y=1.85
  this.target.add(this.veil)
  for(const side of [-1,1]){
   const strip=new T.Mesh(new T.BoxGeometry(.58,4.2,.64),new T.MeshBasicMaterial({color:0x47ffec,toneMapped:false}))
   strip.position.set(side*4.94,2.1,0)
   this.target.add(strip)
  }
  game.scene.add(this.lights,this.target,this.arrow)
  game.ticker.add(0,()=>this.inputs())
  game.ticker.add(5,()=>this.update())
  game.ticker.add(8,()=>this.updateVisuals())
 }
 get active(){return this.state==='countdown'||this.state==='racing'}
 start(){
  const {p,yaw}=this.gates[0]
  const grid=this.game.car.recovery.safe?.(p)??p
  this.game.car.teleport(grid.x,height(grid.x,grid.z)+1.05,grid.z,yaw)
  this.revision=this.game.car.revision
  this.previous.copy(p)
  this.index=0;this.ms=0;this.state='countdown';this.countdown=0;this.startTime=this.game.time.now
 }
 exit(){this.state='idle';this.index=0}
 private inputs(){
  const s=this.game.inputs.state
  if(this.game.inputs.mode!=='drive')return
  if(this.active&&s.cancelPressed){this.exit();return}
  if(this.active&&s.respawnPressed){s.respawnPressed=false;this.start()}
  if(this.near&&!this.active&&s.interactPressed)this.start()
  if(this.state==='countdown'){
   s.throttle=s.reverse=s.steer=0;s.brake=true;s.boost=s.jumpPressed=false;s.hydraulics.fill(false)
  }
 }
 update(){
  const {car,time}=this.game,p=car.position
  this.near=p.distanceTo(this.gates[0].p)<5
  if(this.active&&car.revision!==this.revision)this.exit()
  if(this.state==='finished'&&time.now-this.startTime>5600)this.exit()
  if(!this.active)return
  this.ms=Math.max(0,Math.round(time.now-this.startTime))
  if(this.state==='countdown'){
   const n=3-Math.floor(this.ms/800)
   if(n>0&&n!==this.countdown){this.countdown=n;this.game.bus.emit('raceCountdown',n);this.game.bus.emit('raceCountdownTick',{step:n})}
   if(this.ms<2400)return
   this.state='racing';this.ms=0;this.startTime=time.now
   this.game.bus.emit('raceCountdownTick',{step:0})
   this.game.bus.emit('raceStarted',undefined)
  }
  const gate=this.gates[(this.index+1)%8]
  const wrong=car.speed>3&&car.velocity.dot(gate.f)<-car.speed*.65
  if(wrong&&!this.wrong)this.game.bus.emit('raceWrongWay',undefined)
  this.wrong=wrong
  const delta=p.clone().sub(gate.p)
  if(delta.length()<5.55&&delta.dot(gate.f)>=0&&this.previous.sub(gate.p).dot(gate.f)<0){
   if(this.index<7)this.game.bus.emit('raceCheckpoint',++this.index)
   else{
    this.state='finished';this.startTime=time.now
    this.record=!this.bests.length||this.ms<this.bests[0]
    this.bests=[...this.bests,this.ms].sort((a,b)=>a-b).slice(0,5)
    try{localStorage.setItem(key,JSON.stringify(this.bests))}catch{}
    void this.game.social.submitRaceTime(this.ms)
    this.game.bus.emit('raceFinished',{timeMs:this.ms})
   }
  }
  this.previous.copy(p)
 }
 updateVisuals(){
  const racing=this.state==='racing',gate=this.gates[racing?(this.index+1)%8:0]
  this.target.position.copy(gate.p);this.target.rotation.y=gate.yaw
  this.veil.visible=this.arrow.visible=racing
  this.target.children[1].visible=this.target.children[2].visible=racing
  const pulse=Math.sin(this.game.time.elapsed*5)
  this.veil.material.opacity=.22+.08*pulse

  this.arrow.position.copy(this.game.car.position);this.arrow.position.y+=2.6
  this.arrow.rotation.y=Math.atan2(this.arrow.position.x-gate.p.x,this.arrow.position.z-gate.p.z)
  for(let i=0;i<3;i++)this.lights.setColorAt(i,new T.Color(racing?0x36ffa3:this.state==='countdown'&&this.ms>=i*800?0xff3223:0x58292a))
  this.lights.instanceColor!.needsUpdate=true
 }
}
