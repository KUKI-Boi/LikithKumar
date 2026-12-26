import type {Game} from '../engine/Game'
export class ZoneToast{
 constructor(game:Game){
  const el=document.createElement('div')
  el.id='toast';el.setAttribute('role','status');document.body.append(el)
  const queue:string[]=[]
  let until=0
  game.bus.on('notice',message=>{queue.unshift(message);until=0})
  game.events.addEventListener('zoneEntered',e=>{if(game.time.elapsed>.3){queue.unshift((e as CustomEvent).detail.title);until=0}})

  game.events.addEventListener('worldReset',()=>queue.push('World restored'))
  game.ticker.add(14,()=>{
   const now=game.time.now
   if(now>until&&queue.length){
    el.textContent=queue.shift()!
    until=now+1900
   }
   el.classList.toggle('show',now<until)
  })
 }
}
