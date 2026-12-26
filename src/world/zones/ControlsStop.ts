import * as T from 'three'
import type {Game} from '../../engine/Game'
import {Structure,solid,lampGlass as gold,type Point} from '../structures/Structure'
import {getTerrainHeight} from '../terrain/TerrainMath'

const cream=0xffe5b2, shell=0xd5b396, ink=0x393040, coral=0xff5637

// Bake the keys, buttons and shells into one mesh, leaving the driving lane clear.
export function controlsStop(game:Game,open:()=>void){
 const m=new Structure()
 const ground=getTerrainHeight(21,35)
 const root=new T.Group()
 root.position.set(21,ground,35)
 root.rotation.y=-.25
 game.scene.add(root)
 function collider(x:number,z:number,w:number,h:number,d:number){
  const p=root.localToWorld(new T.Vector3(x,h/2,z))
  solid(game,[p.x,p.y,p.z],[w,h,d],root.quaternion)
 }

 // Five rows, amber WASD, space bar, shift and cursor keys.
 const kx=-1.12,kz=-1.38
 m.stone(kx,.07,kz,5.25,.32,2.16,ink)
 m.stone(kx,.235,kz,5.3,.23,2.2,shell)
 m.box(kx,.35,kz,5.07,.03,1.98,ink)
 for(let row=0;row<5;row++){
  const keys=row===4?[1,1,1,5,1,1,1,1,1]:[...Array(13).fill(1)]
  let col=0
  for(const width of keys){
   const lit=(row===1&&col===2)||(row===2&&col>=1&&col<=3)||
    (row===3&&(col===0||col===11))||(row===4&&(width===5||col>=10))
   m.stone(kx+(col+width/2-6.5)*.385,.445,kz+(row-2)*.388,width*.385-.06,.2,.32,lit?gold:0xb39a87)
   col+=width
  }
 }
 collider(kx,kz,5.24,.5,2.14)

 // Ball-top arcade stick with stepped rubber boot.
 const jx=2.41,jz=-.86
 m.stone(jx,.12,jz,2.26,.48,2.28,ink)
 m.stone(jx,.39,jz,2.34,.24,2.34,cream)
 for(let i=0;i<3;i++)m.drum(jx,.59+i*.13,jz,.56-i*.105,.67-i*.105,.16,ink,16)
 m.drum(jx,1.17,jz,.099,.12,.9,shell)
 m.place(new T.IcosahedronGeometry(1,1),gold,new T.Vector3(jx,1.85,jz),new T.Vector3(.54,.54,.54))
 m.drum(jx+.79,.56,jz+.72,.19,.2,.16,coral)
 collider(jx,jz,2.29,.52,2.29)
 collider(jx,jz,.68,2,.68)

 // A continuous curved silhouette with two sculpted grips.
 const pad=new T.Shape()
 pad.moveTo(-1.4,-.86)
 pad.bezierCurveTo(-.8,-.98,.8,-.98,1.4,-.86)
 pad.bezierCurveTo(2.04,-.8,2.41,1.49,1.89,1.68)
 pad.bezierCurveTo(1.38,1.96,.91,.65,.52,.64)
 pad.lineTo(-.52,.64)
 pad.bezierCurveTo(-.91,.65,-1.38,1.96,-1.89,1.68)
 pad.bezierCurveTo(-2.41,1.49,-2.04,-.8,-1.4,-.86)
 const shape=new T.ExtrudeGeometry(pad,{depth:.21,bevelThickness:.12,bevelSize:.12,bevelSegments:3,curveSegments:10})
 shape.rotateX(Math.PI/2)
 const px=.68,pz=1.57
 for(const [height,color] of [[.26,ink],[.53,shell]]){
  m.place(shape,color,new T.Vector3(px,height,pz),new T.Vector3(1,1,1))
 }
 for(const sign of [-1,1]){
  const x=px+sign*.64
  m.drum(x,.69,pz+.17,.35,.38,.12,ink,16)
  m.drum(x,.81,pz+.17,.27,.23,.21,gold,16)
  m.drum(x,.935,pz+.17,.21,.23,.05,coral,16)
  m.stone(px+sign*.22,.69,pz-.48,.28,.1,.13,gold)
 }
 for(let i=0;i<4;i++)m.drum(px+1.35+.29*Math.cos(i*Math.PI/2),.72,pz-.26+.29*Math.sin(i*Math.PI/2),.132,.15,.16,gold)
 for(const horizontal of [true,false])m.stone(px-1.35,.735,pz-.26,horizontal?.77:.24,.17,horizontal?.24:.77,gold)
 collider(px,pz,4.25,.7,1.72)
 for(const s of [-1,1])collider(px+s*1.68,pz+1.15,.88,.6,1.13)

 // Three directional arrows suspended above the devices.
 const origin:Point=[-.58,1.36,.16]
 for(const [x,y,z,color] of [[1.6,0,0,coral],[0,1.65,0,0xffba24],[0,0,1.56,0x42c8ee]]){
  const axis=new T.Vector3(x,y,z),dir=axis.clone().normalize()
  const tip=axis.add(new T.Vector3(...origin))
  const end=tip.clone().addScaledVector(dir,-.54)
  m.beam(origin,[end.x,end.y,end.z],.155,color)
  m.place(new T.ConeGeometry(.32,.64,8),color,tip.addScaledVector(dir,-.32),new T.Vector3(1,1,1),
   new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir))
 }
 const devices=m.mesh(game,'Controls • keyboard, joystick and gamepad')
 root.add(devices)
 // Keep the lit keys legible in full sunlight.
 const lamps=devices.geometry.getAttribute('lamp')
 for(let i=0;i<lamps.count;i++)if(lamps.getX(i)===1)lamps.setX(i,2.2)
 const glow=document.createElement('canvas')
 glow.width=glow.height=64
 const ctx=glow.getContext('2d')!
 const halo=ctx.createRadialGradient(32,32,0,32,32,32)
 halo.addColorStop(0,'#ffad36b0')
 halo.addColorStop(.52,'#ff803940')
 halo.addColorStop(1,'#ff773300')
 ctx.fillStyle=halo
 ctx.fillRect(0,0,64,64)
 const material=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false})
 for(const [x,y,z,size] of [[jx,2.1,jz,2.45],[kx-1.54,.68,kz,1.75],[kx,.68,kz+.78,1.6],
  [px-.64,1,pz+.17,1.22],[px+.64,1,pz+.17,1.22],[px+1.35,.91,pz-.26,1.36]]){
  const light=new T.Sprite(material)
  light.position.set(x,y,z)
  light.scale.setScalar(size)
  root.add(light)
 }
 const label=document.createElement('button')
 label.id='controls-stop'
 label.innerHTML='Controls <span><b>↵</b></span>'
 label.setAttribute('aria-label','Open controls')
 label.hidden=true
 document.body.append(label)
 label.onclick=()=>{if(!label.hidden)open()}
 const anchor=root.localToWorld(new T.Vector3(-3.72,1.32,-1.22))
 const screen=new T.Vector3()
 game.ticker.add(14,()=>{
  const {car,inputs,camera,race}=game
  const near=Math.hypot(car.position.x-19.6,car.position.z-35)<6.3
  const active=near&&inputs.mode==='drive'&&!race.active&&!camera.welcoming
  label.hidden=!active
  if(!active)return
  screen.copy(anchor).project(camera.instance)
  label.hidden=Math.abs(screen.z)>1
  const left=(screen.x+1)*innerWidth/2
  label.style.left=T.MathUtils.clamp(left-82,85,innerWidth-85)+'px'
  label.style.top=T.MathUtils.clamp((1-screen.y)*innerHeight/2-(left<160?46:0),40,innerHeight-50)+'px'
  if(inputs.state.interactPressed)open()
 })
}

