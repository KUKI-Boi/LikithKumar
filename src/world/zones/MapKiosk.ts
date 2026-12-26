import * as T from 'three'
import type {Game} from '../../engine/Game'
import {WORLD_ZONES} from '../../data/portfolio'
import {Structure,solid,grain,honey,iron,lampGlass} from '../structures/Structure'
import {getTerrainHeight} from '../terrain/TerrainMath'

// Share the atlas artwork with the timber trailhead kiosk.
export function mapKiosk(game:Game,chart:HTMLCanvasElement,open:()=>void){
 const site=new T.Vector3(16.1,getTerrainHeight(16.1,16.75),16.75)
 const kiosk=new T.Group()
 kiosk.position.copy(site)
 kiosk.rotation.y=-.65
 game.scene.add(kiosk)
 const x=0,y=0,z=0
 const m=new Structure()
 for(const s of [-1,1]){
  m.box(x+s*1.83,y+1.65,z,.29,3.45,.34,honey)
  m.box(x+s*1.83,y+.28,z,.4,.6,.46,iron)
  m.beam([x+s*1.83,y+2.9,z],[x+s*1.83,y+3.55,z+.85],.14,grain)
  for(let i=0;i<10;i++){
   const a=x-2.07+i*.46
   m.beam([a,y+4.15,z],[a,y+3.49,z+s*1.04],.47,i%3?0xb5262c:0xd63832,.19)
   m.beam([a,y+3.84,z+s*.48],[a,y+3.45,z+s*1.11],.47,i%2?0xe34432:0xc12c27,.23)
  }
 }
 m.box(x,y+4.18,z,4.78,.28,.31,0x92212a)
 m.box(x,y+1.98,z,3.58,2.94,.26,grain)
 m.box(x,y+.58,z+.11,4.04,.21,.55,honey)
 m.box(x,y+3.47,z+.36,3.28,.075,.12,lampGlass)
 kiosk.add(m.mesh(game,'Landing • island atlas'))
 solid(game,[site.x,site.y+1.63,site.z],[3.94,3.28,.5],kiosk.quaternion)
 for(const offset of [-1.45,0,1.45]){
  const foot=kiosk.localToWorld(new T.Vector3(offset,0,.12))
  game.terrain.shadeGround(foot.x,foot.z,1.4,.54,.95)
 }
 const canvas=Object.assign(document.createElement('canvas'),{width:960,height:800})
 const c=canvas.getContext('2d')!
 c.fillStyle='#ffe3aa';c.fillRect(0,0,960,800)
 c.fillStyle='#173040';c.fillRect(12,12,936,776)
 c.textAlign='center';c.font='900 83px Arial';c.fillStyle='#fff1c9';c.fillText('ISLAND MAP',480,101)
 c.drawImage(chart,164,127,632,632)
 for(const p of WORLD_ZONES){
  const a=480+p.x*632/256,b=443+p.z*632/256
  c.save();c.translate(a,b);c.rotate(Math.PI/4)
  c.fillStyle='#122432';c.fillRect(-19,-19,38,38)
  c.fillStyle=p.name==='Landing'?'#fff8db':'#c5a5ff';c.fillRect(-13,-13,26,26);c.restore()
 }
 for(const a of [87,873]){
  c.fillStyle='#ffbf52';c.beginPath();c.arc(a,401,46,0,Math.PI*2);c.fill()
  c.fillStyle='#172937';c.font='bold 60px Arial';c.fillText(a===87?'M':'↵',a,422)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const face=new T.Mesh(new T.PlaneGeometry(3.34,2.78),new T.MeshBasicMaterial({map,toneMapped:false}))
 face.position.set(x,y+2.04,z+.145);kiosk.add(face)
 const marker=new T.Mesh(new T.BoxGeometry(.46,.46,.095),new T.MeshBasicMaterial({color:0x131320}))
 marker.rotation.z=Math.PI/4
 const inset=new T.Mesh(new T.BoxGeometry(.29,.29,.13),new T.MeshBasicMaterial({color:0xfff6de}))
 marker.add(inset);kiosk.add(marker)
 const surface=game.renderer.instance.domElement,ray=new T.Raycaster()
 const bounds=new T.Box3(new T.Vector3(-2,0,-.4),new T.Vector3(2,4.22,.63))
 const inverse=kiosk.matrixWorld.clone().invert()
 function hits(e:PointerEvent){
  if(game.inputs.mode!=='drive'||game.car.position.distanceTo(site)>25)return false
  const b=surface.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),game.camera.instance)
  return ray.ray.applyMatrix4(inverse).intersectsBox(bounds)
 }
 let down:PointerEvent|undefined
 surface.addEventListener('pointerdown',e=>{down=hits(e)?e:undefined})
 surface.addEventListener('pointermove',e=>{surface.style.cursor=hits(e)?'pointer':''})
 surface.addEventListener('pointerup',e=>{
  if(down&&Math.hypot(down.clientX-e.clientX,down.clientY-e.clientY)<8&&hits(e))open()
  down=undefined
 })
 game.ticker.add(8,()=>{
  marker.position.set(x,y+.57+.085*Math.sin(game.time.elapsed*3),z+.56)
  const p=game.car.position
  if(game.inputs.mode==='drive'&&game.inputs.state.interactPressed&&Math.hypot(p.x-site.x,p.z-site.z)<5)open()
 })
}
