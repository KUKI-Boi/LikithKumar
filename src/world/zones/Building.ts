import * as T from 'three'
import {WORLD_ZONES,type Item} from '../../data/portfolio'
import {Structure,solid,honey,grain,iron,lampGlass,windowGlass,type Point} from '../structures/Structure'
import {exhibit} from '../interactive/Exhibits'
import {getTerrainHeight} from '../terrain/TerrainMath'
import type {Game} from '../../engine/Game'

const themes={
 Projects:{name:'Project Gallery',wall:0xe9c594,trim:0x603a29,accent:0xcd5432,roof:0xb44727,floor:0xbd8251},
 Lab:{name:'Research Lab',wall:0xb4c6ce,trim:0x273753,accent:0x48dce2,roof:0x354366,floor:0x64758e},
 Contact:{name:'Signal House',wall:0xf7e4ba,trim:0x185356,accent:0xef623d,roof:0x247b78,floor:0xd7aa77}
}
export function gallery(game:Game,m:Structure,zone:keyof typeof themes,items:Item[]){
 const center=WORLD_ZONES.find(p=>p.name===zone)!
 const {name,wall,trim,accent,roof,floor}=themes[zone]
 const lab=zone==='Lab',coast=zone==='Contact'
 const x=center.x,z=center.z+(coast?2:-2),y=getTerrainHeight(x,z)+.29
 const origin=new T.Vector3(x,y,z)
 const at=(a:number,b:number,c:number):Point=>[x+a,y+b,z+c]
 const box=(a:number,b:number,c:number,w:number,h:number,d:number,col:number,angle=0)=>m.box(...at(a,b,c),w,h,d,col,angle)
 const post=(a:number,b:number,c:number,r:number,h:number,col:number)=>m.drum(...at(a,b,c),r,r,h,col,12)
 const beam=(a:Point,b:Point,w:number,col:number)=>m.beam(at(...a),at(...b),w,col)
 const half=7.2
 // Only the walking camera crosses the threshold. Cars collide with the foundation.
 solid(game,at(0,2,-5),[14.6,5.4,10.4],undefined,lab?'metal':'wood')
 box(0,-.7,-5,14.9,1.32,10.65,iron)
 box(0,2.45,-10,14.6,5,.28,wall)
 box(0,4.92,-5,14.65,.22,10.4,trim)
 for(let i=0;i<24;i++)box((i-11.5)*.6,-.045,-5,.593,.09,10.2,i%3===0?floor:new T.Color(floor).multiplyScalar(.87).getHex())
 for(let i=0;i<6;i++){
  box(0,4.68,-i*1.94,14.45,.28,.19,trim)
  for(const side of [-1,1])box(side*3.9,4.51,-i*1.94,2.5,.06,.15,lampGlass)
 }
 // A painted runner guides visitors from the open portal into the gallery.
 box(0,.012,-3,3.15,.024,6.1,lab?trim:coast?roof:accent)
 for(const side of [-1,1]){
  box(1.45*side,.03,-3,.055,.015,6,lab?accent:0xf6d69f)
  box(half*side,2.4,-5,.26,4.95,10,wall)
  box(half*side,.32,-5,.39,.64,10,trim)
  box(half*side,2.25,-5,.43,4.5,.29,trim)
  // Recessed shopfront windows with projecting sills and deep corner piers.
  box(4.4*side,.48,0,5.7,.96,.3,wall)
  box(4.4*side,3.97,0,5.7,1.86,.3,wall)
  box(4.4*side,2,0,5.45,2.1,.08,windowGlass)
  for(let i=0;i<=6;i++)box(side*(1.65+i*.92),2,0,.085,2.25,.24,trim)
  for(const b of [1,2.38,3.04])box(4.4*side,b,0,5.65,.11,.32,trim)
  box(side*4.45,.92,.19,5.52,.16,.52,trim)
  for(const a of [1.57,7.1]){
   box(side*a,2.46,0,.36,4.98,.54,trim)
   box(side*a,.45,0,.52,.97,.66,iron)
   box(side*a,3.18,.32,.32,.54,.22,lampGlass)
   box(side*a,3.48,.32,.46,.1,.32,trim)
  }
  for(let i=0;i<8;i++)box(7.37*side,2.4,-.5-i*1.28,.14,4.85,.16,trim)
  box(side*7.37,1,-5,.14,.22,10,accent)
  box(side*7.37,4.32,-5,.14,.16,10,trim)
  // Wood planters, leaves and flowers or laboratory charging cabinets.
  for(const a of [2.4,6.25]){
   const u=a*side
   box(u,.26,.67,.81,.97,.8,lab?trim:grain)
   box(u,.71,.67,.89,.14,.86,lab?accent:honey)
   if(lab){
    box(u,1.13,.67,.66,.77,.68,iron)
    for(let j=0;j<4;j++)box(u,.93+j*.13,1.02,.44,.044,.03,j===3?accent:0x111f30)
   }else{
    for(let j=0;j<6;j++){
     const dx=.35*Math.sin(j*2.4),dz=.32*Math.cos(j*2.4)
     beam([u,.76,.67],[u+dx,1.3+.23*Math.sin(j*4),.67+dz],.19,j%2?0x45844d:0x83bb4d)
    }
   }
  }
 }
 box(0,4.03,0,3.3,1.85,.38,trim)
 box(0,3.97,.28,8.6,1.32,.26,trim)
 box(0,3.29,.28,8.8,.09,.36,accent)
 for(let j=0;j<3;j++)box(0,-.07-j*.077,.44+j*.36,3.65,.14,.48,lab?iron:honey)
 const canvas=Object.assign(document.createElement('canvas'),{width:1536,height:216})
 const ctx=canvas.getContext('2d')!
 ctx.font='900 147px Arial';ctx.textAlign='center';ctx.fillStyle='#fff4d7'
 ctx.fillText(name.toUpperCase(),768,162,1460)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=game.renderer.instance.capabilities.getMaxAnisotropy()
 const sign=new T.Mesh(new T.PlaneGeometry(8.35,1.18),new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}))
 sign.position.set(...at(0,3.97,.423));game.scene.add(sign)

 if(lab){
  // Insulated flat roof, photovoltaic array, vents and radio mast.
  box(0,5,-5,15.6,.45,11.3,roof)
  box(0,4.91,.69,15.65,.115,.12,accent)
  for(const a of [-5,-2,1]){
   box(a,5.41,-5.2,2.85,.29,7.5,0x183568)
   for(let i=0;i<8;i++)box(a,5.57,-8.8+i,2.86,.028,.038,0x88b2d8)
   box(a,5.57,-5.2,.04,.03,7.48,0x88b2d8)
  }
  for(const b of [-7,-4]){
   box(4.95,5.6,b,2.4,.87,2.36,wall)
   post(4.95,6.05,b,.88,.14,iron)
   for(let k=0;k<4;k++)box(4.95,6.15,b,1.6,.06,.1,trim,k*.785)
  }
  post(-6,6.94,-8.7,.095,3.6,iron)
  for(let i=0;i<4;i++)box(-6,7+i*.45,-8.7,2-i*.32,.09,.1,wall)
  post(-6,8.8,-8.7,.15,.23,lampGlass)
  for(let i=0;i<3;i++)box(-5.3+i*.45,3.95,.18,.26,1,.17,accent)
 }else{
  for(const depth of [.04,-10.03]){
   m.triangle(wall,at(-7.35,4.84,depth),at(7.35,4.84,depth),at(0,7.81,depth))
   for(const side of [-1,1])beam([0,7.76,depth+.12],[side*7.32,4.85,depth+.12],.21,trim)
  }
  const tile=new T.BoxGeometry()
  for(const side of [-1,1]){
   const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-side*.383)
   m.place(tile,roof,new T.Vector3(...at(side*3.92,6.35,-5)),new T.Vector3(8.55,.28,11.63),q)
   for(let i=0;i<=14;i++)beam([0,8.1,.74-i*.82],[side*7.91,4.92,.74-i*.82],.095,coast?trim:0x923b25)
  }
  tile.dispose()
  box(0,7.99,-5,.36,.33,11.8,trim)
  box(0,4.84,.29,15.7,.24,1.04,trim)
  for(let i=-2;i<=2;i++)box(i*.54,5.91,.12,.44,1.27-Math.abs(i)*.18,.18,windowGlass)
  box(0,5.22,.17,3.1,.15,.26,trim)
  if(coast){
   // Beacon tower rising out of the east wing.
   for(let j=0;j<4;j++)post(5.23,6.2+j*1.28,-6.8,1.62-j*.13,1.31,j%2?accent:0xffedcd)
   post(5.23,10.77,-6.8,1.64,.29,trim)
   post(5.23,11.58,-6.8,1,1.41,lampGlass)
   for(let i=0;i<8;i++)post(5.23+Math.cos(i*.785),11.58,-6.8+Math.sin(i*.785),.074,1.48,trim)
   m.drum(...at(5.23,12.74,-6.8),.14,1.55,1.04,accent)
   post(5.23,13.46,-6.8,.09,.72,trim)
   for(let i=0;i<18;i++)box(-6.8+i*.8,3.04,.71,.798,.2,1.25,i%2?accent:0xffe1af)
  }else{
   box(-5,6.84,-7,1.35,3.6,1.35,0x9e4938)
   box(-5,8.65,-7,1.62,.29,1.62,trim)
   for(let i=0;i<4;i++)box(-5,7+i*.38,-7,1.39,.049,1.39,0xd28b60)
  }
 }
 // Interior furniture stays outside the clear walking rectangle.
 for(const side of [-1,1]){
  const a=side*5.55
  box(a,.54,-9.16,1.82,1.08,1.16,trim)
  box(a,1.13,-9.16,1.94,.13,1.22,lab?accent:honey)
  if(lab){
   for(let j=0;j<3;j++){
    post(a-.5+j*.5,1.62,-9.16,.2,.84,iron)
    post(a-.5+j*.5,1.86,-9.16,.215,.12,accent)
   }
  }else{
   for(let j=0;j<8;j++)box(a-.7+j*.195,1.48,-9.19,.17,.54+.24*Math.sin(j*5),.51,[accent,0xe4bb65,0x336e71][j%3])
  }
  box(a,3.15,-9.7,2,.13,.45,trim)
  for(let j=0;j<5;j++)box(a-.73+j*.36,3.52,-9.68,.3,.55,.32,j%2?accent:trim)
 }
 if(coast){
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
   box(-5.87+i*.5,.62+j*.48,-.24,.465,.445,.29,i%3?trim:accent)
   box(-5.87+i*.5,.69+j*.48,-.395,.24,.06,.02,0xffebca)
  }
 }
 // Scale motor cutaway and a pair of illuminated equipment racks.
 if(lab){
  for(const s of [-1,1]){
   const a=s*3.65
   box(a,.5,-9.42,2.15,1,.8,trim)
   box(a,1.02,-9.42,2.32,.12,.97,wall)
   if(s===1){
    for(let k=0;k<5;k++){
     box(a,1.34+k*.47,-9.45,1.6,.41,.65,iron)
     for(let j=0;j<6;j++)box(a-.52+j*.21,1.34+k*.47,-9.11,.1,.12,.04,(j+k)%3?accent:lampGlass)
    }
   }else{
    for(let j=0;j<12;j++){
     const r=j*Math.PI/6
     const coil=at(a+.73*Math.cos(r),2.08+.73*Math.sin(r),-9.4)
     m.beam(coil,[coil[0],coil[1],coil[2]+.39],.29,j%2?0xd66c38:0xe89140)
    }
    beam([a,2.08,-9.65],[a,2.08,-9.03],.68,trim)
    beam([a,2.08,-9.03],[a,2.08,-8.78],.32,accent)
    box(a,1.21,-9.45,.35,.36,.31,iron)
   }
  }
 }
 if(coast){
  const ring=new T.TorusGeometry(.57,.138,7,24)
  for(const side of [-1,1]){
   m.place(ring,accent,new T.Vector3(...at(side*5.59,2.32,-9.51)),new T.Vector3(1,1,1))
   for(let k=0;k<4;k++)box(side*5.59+.57*Math.cos(k*Math.PI/2),2.32+.57*Math.sin(k*Math.PI/2),-9.51,.295,.295,.29,0xffefcc)
  }
  ring.dispose()
 }
 const room={name,origin}
 // Recessed sliding leaves remain clear of the walking camera on exit.
 const panels=new Structure(),fabric=new Structure(),fan=new Structure()
 panels.box(0,1.52,0,1.51,3.03,.11,trim)
 panels.box(0,1.86,0,1.28,1.98,.14,windowGlass)
 panels.box(0,.48,0,1.26,.61,.14,wall)
 for(const h of [.9,2.8])panels.box(0,h,0,1.36,.065,.17,accent)
 panels.box(-.56,1.44,.1,.055,.53,.08,lampGlass)
 for(let i=0;i<8;i++){
  fabric.box(i*.12,0,0,.148,1.29,.043,i%2?accent:wall,i%2?.46:-.46)
 }
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4
  fan.beam([0,0,0],[.42*Math.cos(a),.42*Math.sin(a),0],.145,0xffeac6,.038)
 }
 const rotor=fan.mesh(game,zone+' vent',false)
 rotor.position.set(...at(6.32,4.04,.247))
 box(6.32,4.04,.169,1.08,1.08,.09,iron)
 const leaves=panels.mesh(game,zone+' door',false)
 const curtain=fabric.mesh(game,zone+' curtain',false)
 const pairs=[-1,1].map(s=>{
  const door=s<0?leaves:leaves.clone(),cloth=s<0?curtain:curtain.clone()
  if(s>0)game.scene.add(door,cloth)
  door.scale.x=s
  cloth.position.set(...at(s*6.93,1.69,.071))
  return {s,door,cloth}
 })
 const lamp=game.scene.getObjectByName('Gallery fill') as T.PointLight||new T.PointLight(0xffcd91,0,11,1.6)
 if(!lamp.parent){lamp.name='Gallery fill';game.scene.add(lamp)}
 let open=0
 game.ticker.add(10,dt=>{
  const active=game.points.active?.room===room
  const distance=game.car.position.distanceTo(origin)
  const inside=active||game.camera.instance.position.distanceTo(origin)<4
  const near=inside||distance<32
  const goal=inside?1:1-T.MathUtils.smoothstep(distance,6,9)
  open=T.MathUtils.damp(open,goal,7,dt)
  for(const {s,door,cloth} of pairs){
   door.position.set(...at(s*(.76+1.56*open),0,-.18))
   cloth.scale.x=-s*(.88+.13*Math.sin(game.time.elapsed*1.9+s)*game.uniforms.uWindStrength.value)
   cloth.rotation.z=.03*Math.sin(game.time.elapsed*2+s)
  }
  if(near)rotor.rotation.z-=dt*(lab?6:3)
  if(active||distance<12){
   lamp.position.set(...at(0,3.79,-4.6))
   lamp.color.setHex(lab?0x9cecff:0xffcd91)
   lamp.intensity=(active?13:6)*(1.25-.48*game.uniforms.uDaylight.value)
  }else if(lamp.position.x===x)lamp.intensity=0
 })
 const pad=new T.Vector3(x,getTerrainHeight(x,z+5.6)+.04,z+5.6)
 // Sequence runs clockwise from the far wall around the clear central aisle.
 const layout=items.length===5?[[0,-9.57,0]]:[[-2.35,-9.57,0],[2.35,-9.57,0]]
 const sideZ=[-6.89,-2.48]
 for(const s of [1,-1])for(const depth of s===1?sideZ:[...sideZ].reverse())layout.push([6.74*s,depth,-s*Math.PI/2])
 items.forEach((item,i)=>{
  const [a,b,yaw]=layout[i],normal=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw))
  const station=new T.Vector3(...at(a,.79,b)).addScaledVector(normal,1.17)
  const focusLookAt=station.clone().add(new T.Vector3(0,.91,0))
  const demo=exhibit(game,zone,i,station,yaw)
  // Fluted wall niches, illuminated cornices and inset rotating plinths.
  const local=(u:number,h:number,f:number,w:number,height:number,d:number,color:number)=>
   box(a+Math.cos(yaw)*u+normal.x*f,h,b-Math.sin(yaw)*u+normal.z*f,w,height,d,color,yaw)
  local(0,2,-.16,4.06,3.93,.19,trim)
  for(let j=-11;j<=11;j++)local(j*.17,1.8,-.046,.094,3.38,.075,lab?iron:coast?roof:grain)
  for(const side of [-1,1]){
   local(side*1.97,1.92,.01,.085,3.78,.12,lab?accent:honey)
   local(side*1.84,1.88,.02,.032,2.65,.06,lab?accent:lampGlass)
  }
  local(0,3.35,.064,3.69,.65,.16,trim)
  local(0,3.83,.28,4.1,.18,.97,trim)
  local(0,3.72,.54,2.68,.05,.18,lampGlass)
  const label=Object.assign(document.createElement('canvas'),{width:1536,height:256})
  const pen=label.getContext('2d')!
  pen.fillStyle=lab?'#77ffee':'#ffd289'
  pen.textAlign='center';pen.font='bold 48px Arial'
  pen.fillText(zone.toUpperCase()+'    /    0'+(i+1),768,70)
  pen.fillStyle='#fff6df';pen.font='bold 108px Arial'
  pen.fillText(item.title,768,198,1450)
  const title=new T.CanvasTexture(label)
  title.colorSpace=T.SRGBColorSpace
  title.anisotropy=game.renderer.instance.capabilities.getMaxAnisotropy()
  const plaque=new T.Mesh(new T.PlaneGeometry(3.55,.595),new T.MeshBasicMaterial({map:title,transparent:true,toneMapped:false}))
  plaque.position.set(...at(a,3.35,b)).addScaledVector(normal,.15)
  plaque.rotation.y=yaw;game.scene.add(plaque)
  for(const [level,radius,height,color] of [[.1,1.07,.2,trim],[.38,.88,.49,lab?iron:honey],[.59,.91,.052,accent],[.69,1.24,.15,trim],[.77,1.21,.04,lab?accent:0xefd198]]){
   m.drum(station.x,y+level,station.z,radius,radius,height,color,36)
  }
  game.points.register({zone,item,id:zone+'-'+i,pad,normal,focusLookAt,width:3.84,room,demo})
 })
}
