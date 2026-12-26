import {pickupCutout} from './PickupCutout'
import {mapKiosk} from '../world/zones/MapKiosk'
import type {Game} from '../engine/Game'
import {WORLD_ZONES} from '../data/portfolio'
import {islandChart} from './IslandChart'
export class WorldMapModal{
 constructor(game:Game){
  const modal=document.createElement('dialog')
  modal.id='atlas'
  modal.setAttribute('aria-label','Tide Station island map')
  modal.innerHTML='<header>Island map <button>Close ×</button></header><div><span aria-label="Your pickup"></span></div>'
  document.body.append(modal)
  const view=modal.querySelector('div')!,marker=modal.querySelector('span')!
  game.events.addEventListener('paint',()=>marker.replaceChildren())
  const chart=islandChart(game)
  view.prepend(chart)
  mapKiosk(game,chart,toggle)
  function close(){game.bus.emit('mapClosed',undefined);modal.close();game.inputs.mode='drive'}
  function toggle(){
   if(modal.open)return close()
   if(game.points.active||game.inputs.mode!=="drive")return
   if(!marker.firstChild)marker.append(pickupCutout(game))
   game.inputs.mode='map';game.bus.emit('mapOpened',undefined);modal.showModal()
  }
  document.querySelectorAll<HTMLButtonElement>('#map,#chartButton').forEach(b=>b.onclick=toggle)
  modal.querySelector('button')!.onclick=close
  modal.oncancel=close
  modal.onclick=e=>{if(e.target===modal)close()}
  const place=(el:HTMLElement,x:number,z:number)=>{
   el.style.left=50+x/2.56+'%';el.style.top=50+z/2.56+'%'
  }
  const pins=WORLD_ZONES.map(zone=>{
   const pin=document.createElement('button')
   pin.setAttribute('aria-label',zone.name)
   pin.setAttribute('aria-description','Travel to '+zone.title)
   pin.innerHTML='<i></i><b>'+zone.name+'</b>'
   pin.onclick=()=>{close();game.points.travel(zone.name,zone.index)}
   place(pin,zone.x,zone.z)
   pin.className=zone.name==='Landing'||zone.name==='Lab'||zone.name==='Hero Bridge'||zone.name==='Race Circuit'?'west':'east'
   view.append(pin)
   return pin
  })
  game.ticker.add(14,()=>{
   if(game.inputs.state.mapTogglePressed)toggle()
   else if(modal.open&&game.inputs.state.cancelPressed)close()
   if(!modal.open)return
   const {position,forward}=game.car
   place(marker,position.x,position.z)
   // Keep the pickup exactly on its coordinates. Move a coincident pin sideways.
   const scale=view.clientWidth/256
   const clearance=marker.offsetWidth+12
   pins.forEach((pin,i)=>{
    const zone=WORLD_ZONES[i]
    const dx=(zone.x-position.x)*scale,dz=(zone.z-position.z)*scale
    const overlap=Math.hypot(dx,dz)<clearance
    pin.style.translate=overlap?((zone.x>35?-clearance:clearance)-dx)+'px':''
   })
   marker.style.transform='translate(-50%,-50%) rotate('+Math.atan2(forward.x,-forward.z)+'rad)'
  })
 }
}
