import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Game} from '../../engine/Game'
import {getTerrainHeight} from '../terrain/TerrainMath'
import {Structure, lampGlass} from '../structures/Structure'

const {smoothstep,damp}=T.MathUtils
const seasons=['Spring','Summer','Autumn','Winter'] as const

const festivalSites=[[1,39],[6,75]]

function festival(game:Game, season:typeof seasons[number]){
 const model=new Structure()
 const colors={Spring:[0xff799b,0xffdfad],Summer:[0x17afa9,0xff5444],Autumn:[0xe96819,0xffb931],Winter:[0xc12d35,0x398363]}[season]
 // Southern crossroads and waterfront share the same festival.
 for(const [x,z] of festivalSites){
  const y=getTerrainHeight(x,z)
  for(const s of [-1,1]){
   const a=x+s*5
   model.box(a,y+2,z,.14,5,.14,0x72402c)
   model.drum(a,y+4.5,z,.1,.32,.43,colors[0],8)
   if(season==='Autumn'){
    for(let i=0;i<3;i++){
     model.stone(a+.48*i,y+.27,z+.36*i,.35,.31,.36,colors[i%2])
     model.box(a+.48*i,y+.58,z+.36*i,.07,.22,.07,0x6c5916)
    }
   }else if(season==='Winter'){
    for(let i=0;i<3;i++)model.stone(a+s*.75,y+.4+i*.58,z,.5-i*.09,.46-i*.085,.5-i*.09,0xfffaff)
    model.box(a+s*.75,y+1.88,z,.46,.32,.45,0x233346)
    model.box(a+s*.75,y+1.55,z+.34,.08,.08,.28,0xff7824)
   }else if(season==='Spring'){
    for(let i=0;i<7;i++)model.stone(a+.39*Math.cos(i*.898),y+3+.39*Math.sin(i*.898),z,.22,.22,.15,colors[0])
    model.stone(a,y+3,z,.29,.29,.21,lampGlass)
   }
  }
  const cord=(i:number):[number,number,number]=>[x+i*.5,y+3.69+i*i*.006,z]
  for(let i=-10;i<10;i++){
   model.beam(cord(i),cord(i+1),.028,0x4c3532)
   const [a,b]=cord(i),c=colors[Math.abs(i)%2]
   if(season==='Summer'||season==='Spring')model.triangle(c,cord(i),cord(i+1),[a+.25,b-.57,z])
   if(i%2===0){
    model.drum(a,b-.14,z,.12,.12,.24,lampGlass,8)
    if(season==='Autumn'||season==='Winter')model.drum(a,b-.33,z,.2,.14,.2,c,8)
   }
  }
 }
 return model.mesh(game,season+' festival',false)
}

// Passing beneath the bunting sends a burst of petals, streamers, leaves or snow.
function festivalParade(game:Game){
 const bursts=new T.InstancedMesh(new T.OctahedronGeometry(.1).scale(.7,.18,1.4),
  new T.MeshLambertMaterial({side:T.DoubleSide}),128)
 bursts.name='Festival confetti'
 bursts.frustumCulled=false
 game.scene.add(bursts)
 const stamp=new T.Object3D()
 let age=10,inside=false
 return (dt:number,season:typeof seasons[number])=>{
  const p=game.car.position
  const gate=festivalSites.find(([x,z])=>Math.abs(p.x-x)<4.8&&Math.abs(p.z-z)<1.6)
  if(gate&&!inside&&age>4){
   age=0
   bursts.position.set(gate[0],getTerrainHeight(gate[0],gate[1])+3.7,gate[1])
   const colors={Spring:[0xff82aa,0xffe1cc],Summer:[0x17d6c3,0xff6944],Autumn:[0xe56311,0xffb931],Winter:[0xf9ffff,0x92defd]}[season]
   for(let i=0;i<bursts.count;i++)bursts.setColorAt(i,new T.Color(colors[i%2]))
   bursts.instanceColor!.needsUpdate=true
  }
  inside=!!gate
  age+=dt
  bursts.visible=age<3.6
  if(!bursts.visible)return
  for(let i=0;i<bursts.count;i++){
   const f=i*2.4
   stamp.position.set(4*Math.cos(f)+.42*Math.sin(age*5+f),age*(1+Math.sin(f)*.85)-age*age,
    Math.sin(f)*age*1.4)
   stamp.rotation.set(age*5+f,f,age*3)
   stamp.scale.setScalar(1-smoothstep(age,2,3.6))
   stamp.updateMatrix()
   bursts.setMatrixAt(i,stamp.matrix)
  }
  bursts.instanceMatrix.needsUpdate=true
 }
}

function fallingLeaves(game:Game){
 const geo=new T.OctahedronGeometry(1).scale(.11,.018,.21)
 const leaves=new T.InstancedMesh(geo,new T.MeshLambertMaterial({transparent:true,depthWrite:false}),400)
 leaves.name='Autumn leaves'
 leaves.frustumCulled=false
 const stamp=new T.Object3D(),u=game.uniforms
 for(let i=0;i<400;i++)leaves.setColorAt(i,new T.Color([0xf09727,0xe44916,0xeab249,0xb13e17][i%4]))
 game.scene.add(leaves)
 return (t:number)=>{
  leaves.visible=u.uAutumn.value>.02
  if(!leaves.visible)return
  leaves.material.opacity=u.uAutumn.value
  let n=0
  const wind=u.uWindDirection.value
  for(const [i,p] of game.trees.crowns.entries()){
   if(p.distanceToSquared(game.car.position)>36**2)continue
   for(let j=0;j<8&&n<400;j++){
    const phase=i*17+j*2.4,age=(t*(.16+.015*(j%4))+phase*.23)%1
    const drift=age*u.uWindStrength.value*2.6
    stamp.position.set(p.x+1.4*Math.sin(phase)+.52*Math.sin(t*2+phase)+wind.x*drift,
      p.y+.4-6*age,p.z+1.6*Math.cos(phase)+wind.y*drift)
    stamp.rotation.set(t*3+phase,phase+t,t*2)
    stamp.scale.setScalar(smoothstep(age,0,.1)*(1-smoothstep(age,.78,1)))
    stamp.updateMatrix()
    leaves.setMatrixAt(n++,stamp.matrix)
   }
  }
  leaves.count=n
  leaves.instanceMatrix.needsUpdate=true
 }
}

function puddles(game:Game){
 // A single planar reflection pass for the closest forecourt.
 const pieces=[[0,0,1.9,.74],[1.35,.36,1,.55],[-2.4,.42,.38,.22],[3,-.1,.57,.38]]
 const pools=new Reflector(mergeGeometries(pieces.map(([x,y,w,h])=>
  new T.CircleGeometry(1,22).scale(w,h,1).translate(x,y,0))),{
  textureWidth:384,textureHeight:256,multisample:0,clipBias:.002,color:0x9dafba})
 pools.name='Rain pools'
 const capture=pools.onBeforeRender
 let last=-Infinity,site=Infinity
 pools.onBeforeRender=function(...args){
  const now=game.time.elapsed
  if(site===pools.position.x&&now-last<(game.settings.quality==='High'?1/30:1/10))return
  last=now
  site=pools.position.x
  capture.apply(this,args)
 }
 pools.rotation.x=-Math.PI/2
 const mat=pools.material as T.ShaderMaterial
 mat.transparent=true
 mat.depthWrite=false
 mat.uniforms.wet=game.uniforms.uWetness
 mat.fragmentShader='uniform float wet;\n'+mat.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.a=wet*.72;\n#include <tonemapping_fragment>')
 game.scene.add(pools)
 const sites=[[2,-32],[-46,14],[-27,51],[5,23],[5,80]].map(([x,z])=>new T.Vector3(x,getTerrainHeight(x,z)+.032,z))
 return ()=>{
  const car=game.car.position
  const best=sites.reduce((a,b)=>car.distanceToSquared(a)<car.distanceToSquared(b)?a:b)
  const wet=game.uniforms.uWetness.value
  pools.visible=wet>.04&&car.distanceToSquared(best)<18**2&&!game.points.active?.room
  pools.position.copy(best)
  pools.scale.setScalar(Math.sqrt(wet))
 }
}

function lens(game:Game){
 const layer=document.createElement('div')
 layer.setAttribute('aria-hidden','true')
 layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden'
 layer.className='rain-lens'
 document.querySelector('#island')!.append(layer)
 const drops=Array.from({length:44},()=>{
  const el=document.createElement('i'),size=4+Math.random()**2*19
  el.style.cssText='position:absolute;border-radius:58% 47% 55% 45%;background:radial-gradient(ellipse at 30% 22%,#fff9,transparent 23%),linear-gradient(#15395547,transparent 63%,#d2f4ff80);box-shadow:inset 1px 1px 2px #14315266,0 1px 1px #fff6;'
  el.style.width=size+'px'
  el.style.height=size*1.2+'px'
  el.style.left=Math.random()*100+'%'
  el.style.top=Math.random()*91+'%'
  layer.append(el)
  return {el,phase:Math.random(),duration:3+Math.random()*6}
 })
 return (t:number,rain:number)=>{
  layer.hidden=rain<.63||game.inputs.mode!=='drive'||!!game.points.active?.room
  if(layer.hidden)return
  layer.style.opacity=String(smoothstep(rain,.63,1)*.78)
  for(const {el,phase,duration} of drops){
   const age=(phase+t/duration)%1
   el.style.opacity=String(smoothstep(age,0,.12)*(1-smoothstep(age,.72,1)))
   el.style.transform='translateY('+age**4*94+'px) scale('+(age*.45+.65)+')'
  }
 }
}

export function environment(game:Game){
 const u=game.uniforms,drops=lens(game),leaves=fallingLeaves(game),reflect=puddles(game)
 const celebrate=festivalParade(game)
 const decorations=seasons.map(season=>festival(game,season))
 const rainbow=new T.Group()
 rainbow.name='After rain'
 const colors=[0xff4d43,0xff9626,0xffe553,0x64de7d,0x38c3ff,0x636aff,0xc483ff]
 const bands=colors.map((color,i)=>{
  const mat=new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false})
  rainbow.add(new T.Mesh(new T.RingGeometry(17-i*.49,17.5-i*.49,96,1,0,Math.PI),mat))
  return mat
 })
 game.scene.add(rainbow)
 let cycle=0,after=0,shower=false
 game.ticker.add(10,dt=>{
  const t=u.uTime.value,rain=u.uRain.value
  if(game.islandSeconds!==undefined)cycle=game.islandSeconds
  else if(!game.camera.welcoming)cycle+=dt
  const season=game.settings.season==='Auto'?seasons[Math.floor(cycle/120)%4]:game.settings.season
  celebrate(dt,season)
  decorations.forEach((m,i)=>m.visible=season===seasons[i])
  u.uAutumn.value=damp(u.uAutumn.value,Number(season==='Autumn'),.95,dt)
  u.uWetness.value=damp(u.uWetness.value,rain*(1-u.uSnowAmount.value),rain>.1||u.uSnow.value>.1?.47:.095,dt)
  if(rain>.55){shower=true;after=0}
  if(shower&&rain<.08){
   shower=false
   after=42
   const p=game.car.position
   rainbow.position.set(p.x,0,p.z+(p.z>0?-18:18))
  }
  after=Math.max(0,after-dt)
  if(u.uSnow.value>.95)after=0
  const alpha=(1-u.uSnow.value)*smoothstep(after,0,8)*smoothstep(42-after,0,5)*u.uDaylight.value*(1-u.uCloudCover.value)
  rainbow.visible=alpha>.01
  for(const band of bands)band.opacity=alpha*.36
  leaves(t)
  drops(t,rain)
  reflect()
 })
}
