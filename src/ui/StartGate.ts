import type {Game} from '../engine/Game'
import {Arrival} from '../engine/Arrival'
export class StartGate{
 private template=document.querySelector<HTMLElement>('#loading')!.cloneNode(true) as HTMLElement
 constructor(private game:Game,private connection:Promise<boolean>){this.begin()}
 replay(){
  const g=this.game
  if(g.inputs.mode!=='drive'||g.renderer.arrival||g.race.active)return
  g.car.recovery.reset(8)
  for(const id of g.props.props.keys())if(id.startsWith('hero-'))g.props.reset(id)
  g.camera.welcoming=true;g.camera.startTime=Infinity
  g.inputs.mode='start'
  document.body.classList.add('gated','quiet')
  document.querySelector('#menuButton')!.setAttribute('aria-expanded','false')
  document.body.append(this.template.cloneNode(true))
  this.begin()
 }
 private begin(){
  const {game,connection}=this
  const params=new URLSearchParams(location.search)
  const [zone,key,offset,spawn]=params.has('skill')?['Lab','skill',-1,4] as const:
   params.has('honor')?['Contact','honor',3,7] as const:['Projects','project',-1,3] as const
  let touring=params.has('tour')
  const number=Number(params.get(key))
  const arrival=game.renderer.arrival=new Arrival(game)
  const gate=document.querySelector<HTMLElement>('#loading')!
  const start=gate.querySelector<HTMLButtonElement>('#start')!,sound=gate.querySelector<HTMLButtonElement>('#startAudio')!
  const tour=document.createElement('button')
  tour.className='start-tour'
  tour.textContent='Guided island tour'
  tour.onclick=()=>{touring=true;enter()}
  if(!touring)start.after(tour)
  if(touring)start.querySelector('span')!.textContent='Start guided tour'
  const refresh=()=>{sound.setAttribute('aria-pressed',String(!game.audio.settings.muted))
   sound.title=game.audio.settings.muted?'Sound: OFF':'Sound: ON'
   sound.setAttribute('aria-label',sound.title)}
  refresh()
  sound.onclick=()=>{game.audio.toggle();refresh();start.focus()}
  function enter(){
   if(start.disabled||game.inputs.mode!=='start')return
   game.audio.unlock()
   start.disabled=true
   delete document.body.dataset.ready
   game.camera.welcoming=false
   arrival.enter()
   document.body.classList.add('arriving')
   document.body.classList.remove('gated')
   const done=game.bus.on('introCompleted',()=>{
    done()
    game.inputs.mode='drive'
    const exhibit=number>0&&game.points.list.find(p=>p.id===zone+'-'+(number+offset))
    if(touring){
     history.replaceState(null,'',location.pathname)
     game.events.dispatchEvent(new Event('guidedTour'))
    }else if(exhibit){
     history.replaceState(null,'',location.pathname)
     game.points.travel(zone,spawn)
     game.points.inspect(exhibit)
    }
    document.body.classList.remove('arriving')
   })
   gate.inert=true;gate.classList.add('leaving')
   setTimeout(()=>gate.remove(),550)
   removeEventListener('keydown',shortcut,true)
  }
  function shortcut(e:KeyboardEvent){
   if(e.repeat||e.target===tour||e.target===sound||e.target instanceof HTMLAnchorElement||!['Enter','Space'].includes(e.code))return
   e.preventDefault();e.stopImmediatePropagation();enter()
  }
  addEventListener('keydown',shortcut,true)
  start.onclick=enter
  const boot=gate.querySelector<HTMLElement>('.boot')!
  const warm=new Promise<void>(resolve=>{
   const check=()=>{
    if(game.renderer.frames>=5&&game.car.grounded>=2&&!game.renderer.instance.getContext().isContextLost())resolve()
    else requestAnimationFrame(check)
   }
   check()
  })
  Promise.all([connection,game.social.ready,warm]).then(([online])=>{
   boot.textContent=online?'':'Offline · Solo drive'
   arrival.open()
   const landed=game.bus.on('introTrucksLanded',()=>{landed();start.disabled=false})
   gate.classList.add('ready')
   document.body.dataset.ready='true'
  })
 }
}
