import * as T from 'three'
import type {Game} from '../../engine/Game'
import {profile} from '../../data/profile'
import {PROJECTS} from '../../data/portfolio'
import {getTerrainHeight} from '../terrain/TerrainMath'
import {Structure,solid,iron,lampGlass} from './Structure'
import type {AudioMixer} from '../../engine/audio/AudioMixer'

function startRollers(mixer:AudioMixer){
 const {ctx}=mixer
 const motor=ctx.createBufferSource(),volume=ctx.createGain()
 const loop=ctx.createBuffer(1,12000,24000)
 const samples=loop.getChannelData(0)
 let rustle=0
 for(let i=0;i<samples.length;i++){
  const phase=2*Math.PI*i/samples.length
  rustle+=.48*(Math.random()*2-1-rustle)
  // Gear teeth, a stepper whine and paper friction under the rollers.
  const teeth=Math.exp(-6*(1-Math.cos(18*phase)))
  samples[i]=.25*Math.sin(64*phase)+.15*Math.sin(192*phase+.6*Math.sin(9*phase))
   +(.28+.52*teeth)*rustle+.13*teeth*Math.sin(420*phase)
 }
 motor.buffer=loop
 motor.loop=true
 volume.gain.value=0
 // Printing is the foreground action. Inspection attenuates world foley.
 motor.connect(volume).connect(mixer.buses.get('UiBus')!.input)
 motor.start()
 return {
  feed(speed:number,scan:number){
   const t=ctx.currentTime
   motor.playbackRate.setTargetAtTime(.57+.59*speed+.33*scan,t,.025)
   volume.gain.setTargetAtTime(.16+.18*speed+.24*scan,t,.015)
  },
  stop(){
   volume.gain.setTargetAtTime(0,ctx.currentTime,.006)
   motor.stop(ctx.currentTime+.04)
  }
 }
}

function printTexture(width:number,height:number,draw:(c:CanvasRenderingContext2D)=>void){
 const canvas=Object.assign(document.createElement('canvas'),{width,height})
 draw(canvas.getContext('2d')!)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return new T.MeshBasicMaterial({map,toneMapped:false})
}

// A compact typeset preview of the same profile used by scripts/profile.mjs.
function sheetMaterial(){
 return printTexture(640,904,c=>{
  c.fillStyle='#fff9e8'
  c.fillRect(0,0,640,904)
  c.fillStyle='#125555'
  c.fillRect(0,0,640,142)
  c.fillStyle='#fff9e8'
  c.font='bold 54px Georgia'
  c.fillText(profile.name,42,74,555)
  c.font='24px Arial'
  c.fillText(profile.location,44,112)
  let y=159
  function section(title:string,rows:string[]){
   c.fillStyle='#bc4c2c'
   c.font='bold 25px Arial'
   c.fillText(title,43,y+=46)
   c.fillRect(44,y+10,552,2)
   c.fillStyle='#16484a'
   c.font='26px Arial'
   for(const text of rows)c.fillText(text,44,y+=43,550)
  }
  section('EXPERIENCE',profile.roles.map(r=>r[1]))
  section('EDUCATION',[profile.education,profile.university])
  section('SKILLS',[profile.skills.slice(0,4).join(' / '),profile.skills.slice(4).join(' / ')])
  section('PROJECTS',PROJECTS.map(p=>p.title))
 })
}

export function resumePrinter(game:Game){
 const x=-24.55,z=48.56,y=getTerrainHeight(x,z)
 const m=new Structure(),teal=0x14545a,cream=0xffe9c0,orange=0xf56a39,ink=0x132d34
 const root=new T.Group()
 root.name='Signal House résumé printer'
 root.position.set(x,y,z)
 game.scene.add(root)
 // Painted cabinet, brass trim, recessed controls and a paper tray.
 m.box(0,.12,0,1.95,.24,1.28,iron)
 m.box(0,.61,0,1.78,.94,1.14,teal)
 m.box(0,.92,0,1.86,.055,1.21,orange)
 m.box(0,1.12,0,2.19,.22,1.54,ink)
 m.stone(0,1.51,0,2.14,.69,1.44,cream)
 m.box(0,1.86,0,2.02,.12,1.34,teal)
 m.box(0,1.93,0,1.78,.04,1.17,ink)
 m.box(0,1.64,.718,1.76,.32,.05,teal)
 m.box(0,1.64,.75,1.61,.19,.04,ink)
 for(const s of [-1,1]){
  m.box(s*.81,1.97,0,.055,.08,1.13,orange)
  for(let i=0;i<6;i++)m.box(s*1.075,1.48,-.43+i*.13,.025,.21,.053,iron)
  m.box(s*.93,1.55,.72,.059,.19,.04,lampGlass)
 }
 m.box(0,1.42,.94,1.66,.07,.6,ink)
 solid(game,[x,y+.98,z],[2.14,1.96,1.49],undefined,'metal')
 game.terrain.shadeGround(x,z,1.85,.65,1.38)
 root.add(m.mesh(game,'Printer cabinet'))
 const sign=printTexture(960,160,c=>{
  c.fillStyle='#12464a';c.fillRect(0,0,960,160)
  c.fillStyle='#ffdc95';c.font='bold 94px Arial';c.textAlign='center'
  c.fillText('RÉSUMÉ  ↓',480,116)
 })
 const label=new T.Mesh(new T.PlaneGeometry(1.68,.28),sign)
 label.position.set(0,.58,.579)
 root.add(label)
 const page=new T.Mesh(new T.PlaneGeometry(1.3,1.84),sheetMaterial())
 page.name='Printed résumé'
 // Crop the page at the rollers while advancing the leading edge.
 const map=page.material.map!
 const light=new T.Mesh(new T.BoxGeometry(.32,.046,.034),new T.MeshBasicMaterial({color:0x70ffb7}))
 light.position.set(0,1.64,.79)
 root.add(page,light)
 const job={ready:false}
 const point={
  id:'resume-printer',zone:'Printer',print:job,width:3.65,
  item:{title:'Résumé printer',summary:'Take a copy of '+profile.name+'’s résumé.',tags:['PDF'],url:'/Likith-Kumar-B-M.pdf'},
  pad:new T.Vector3(x,getTerrainHeight(x,z+5)+.09,z+5),
  focusLookAt:new T.Vector3(x,y+2.05,z+.43),
  normal:new T.Vector3(0,.21,1).normalize()
 }
 game.points.register(point)
 let elapsed=0
 let rollers:ReturnType<typeof startRollers>|undefined
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 page.visible=false
 game.ticker.add(10,dt=>{
  const active=game.points.active===point
  if(!active&&elapsed===0)return
  elapsed=active?elapsed+dt:0
  const progress=T.MathUtils.clamp((elapsed-.62)/(2.75-.62),0,1)
  const amount=reduced?Number(active):T.MathUtils.smoothstep(progress,0,1)
  job.ready=amount===1
  if(active&&!job.ready&&game.audio.mixer&&dt>0){
   rollers??=startRollers(game.audio.mixer)
   // Follow the smoothstep velocity and the scanning light's reversals.
   rollers.feed(4*progress*(1-progress),Math.abs(Math.cos(elapsed*9)))
  }else if(rollers){
   rollers.stop()
   rollers=undefined
  }
  light.material.color.setHex(active&&!job.ready?0xff9a40:0x70ffb7)
  light.position.x=active&&!job.ready?.58*Math.sin(elapsed*9):0
  page.visible=amount>0
  if(!page.visible)return
  // The output rises from the top slot and leans back against the guide.
  page.rotation.x=-.23
  page.scale.y=amount
  page.position.set(0,1.95+.92*amount*Math.cos(.23),.31-.92*amount*Math.sin(.23))
  map.repeat.y=amount
  map.offset.y=1-amount
 })
}
