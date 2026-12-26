import type {Game} from '../engine/Game'
import {profile} from '../data/profile'
import {CONTACT_LINKS} from '../data/portfolio'

const full=[
 ['Contact-3',profile.name,'I study electrical and electronics engineering at CHRIST in Bengaluru. I build simulations that make invisible processes visible.'],
 ['Contact-4','Hackathon winner · 2025','A hackathon taught me to choose a small problem, build a working solution and explain it under time pressure.'],
 ['Contact-5','Power & Energy Society · 2025','I took part in technical and community initiatives focused on energy technology.'],
 ['Lab-4','IEEE PELS · Webmaster',profile.roles[0][2]],
 ['Lab-1','Renewable energy · MGIRED',profile.roles[1][2]],
 ['Lab-5','From sensor to screen','This simulated ESP32 bench shows a sensor reading traveling to a receiver. That same idea drives my work with motor telemetry.'],
 ['Projects-4','MotorIQ','The spinning rotor slides out of the stator. In MotorIQ, a digital twin helps connect motor readings to physical components.'],
 ['Projects-0','Hybrid energy storage','Watch the capacitor bank help the battery meet a sudden increase in demand. The moving pulse marks the extra contribution.'],
 ['Projects-1','Regenerative suspension','What if a road bump could charge a battery? This model shows how wheel movement drives a generator through the suspension.'],
 ['Projects-2','Altitude hold','Here I applied feedback control to flight. One loop chooses a pitch target and another adjusts the elevator to reach it.'],
 ['Contact-2','Get in touch','I’m open to internships and engineering collaborations. Send me an email or take a copy of my résumé.']
]

const [intro,,,,internship,sensor,motor,storage,suspension,flight,contact]=full
const routes:Record<string,string[][]>={
 full,
 electrical:[[intro[0],profile.name,'My electrical engineering work explores where energy comes from, how it is stored and how to recover energy that would otherwise be lost.'],internship,storage,suspension,motor,contact],
 software:[[intro[0],profile.name,'I build web experiences and visual tools for exploring data. This route moves from website work to computer vision and multiplayer software.'],full[3],
 ['Projects-3','Crop health surveillance','Look at the highlighted patches on the leaf. Image segmentation separates damaged tissue so the app can estimate disease severity.'],
 ['Projects-5','Psyqra · TypeBattle','Follow the keys as they light up. The typing game turns keystrokes into a race against a bot or a live opponent.'],motor,contact],
 embedded:[[intro[0],profile.name,'Follow a signal from a simulated sensor to a digital twin, then see how a controller uses feedback to adjust a flight path.'],sensor,motor,flight,contact]
}

export function guidedTour(game:Game){
 const {points,inputs}=game
 const requested=new URLSearchParams(location.search).get('tour')||'full'
 let stops=full
 const panel=document.createElement('section')
 panel.id='journey'
 panel.hidden=true
 panel.setAttribute('aria-label','Guided island tour')
 panel.innerHTML=`<select aria-label="Tour focus"><option value="full">Full island tour</option><option value="electrical">Electrical engineering</option><option value="software">Software development</option><option value="embedded">Embedded systems</option></select><div aria-live="polite"><small></small><h2></h2><p></p></div>
 <div class="tour-links" hidden><a href="${CONTACT_LINKS[2].url}">Email Likith ↗</a><a href="/Likith-Kumar-B-M.pdf" download>Résumé ↓</a></div>
 <progress max="1" value="0" aria-label="Time at this stop"></progress>
 <div class="journey-buttons"><button>Previous</button><button>Pause</button><button>Next</button><button>Exit tour</button></div>`
 const [prev,pause,next,exit]=panel.querySelectorAll('button')
 const focus=panel.querySelector('select')!
 focus.value=Object.hasOwn(routes,requested)?requested:'full'
 focus.onchange=()=>{
  stops=routes[focus.value]
  visit(0)
 }
 const certificates=document.createElement('button')
 certificates.id='tourCertificates'
 certificates.textContent='View certificates'
 focus.after(certificates)
 const viewer=document.createElement('dialog')
 viewer.id='tourVault'
 viewer.setAttribute('aria-label','Tour certificates')
 viewer.innerHTML='<button>Back to tour</button><iframe title="Certificate vault"></iframe>'
 document.body.append(viewer)
 const frame=viewer.querySelector('iframe')!
 certificates.onclick=()=>{
  if(transition)return
  frame.src='/vault.html?track='+focus.value
  viewer.showModal()
 }
 viewer.querySelector('button')!.onclick=()=>viewer.close()
 viewer.onclose=()=>{
  frame.removeAttribute('src')
  last=performance.now()
 }
 window.addEventListener('message',e=>{
  if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data==='return-to-tour')viewer.close()
 })
 const meter=panel.querySelector('progress')!
 const links=panel.querySelector<HTMLElement>('.tour-links')!
 const shade=document.createElement('div')
 shade.id='crossing'
 document.body.append(shade,panel)
 const launch=document.createElement('button')
 launch.id='guideStart'
 launch.textContent='Guided tour'
 document.querySelector('#quick')!.append(launch)
 let index=0,paused=false,elapsed=0,last=0,transition=false
 let restore=()=>{}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const setPaused=(value:boolean)=>{
  paused=value
  pause.textContent=value?'Resume':'Pause'
 }
 function finish(){
  if(!points.guided)return
  restore()
  points.guided=false
  document.body.classList.remove('guiding')
  panel.hidden=true
  shade.classList.remove('covered')
  focus.disabled=false
  transition=false
  points.close()
 }
 function visit(i:number){
  if(transition||i<0)return
  if(i>=stops.length){finish();return}
  const [id,title,text]=stops[i]
  const point=points.list.find(p=>p.id===id)
  if(!point){finish();return}
  const travel=points.active?.room!==point.room
  const show=()=>{
   restore()
   if(travel)points.travel(point.zone,point.zone==='Contact'?7:point.zone==='Lab'?4:3)
   points.inspect(point)
   const demo=point.demo
   if(demo){
    const {running,level}=demo
    demo.running=true
    demo.level=.84
    restore=()=>{demo.running=running;demo.level=level}
   }
   index=i
   elapsed=0
   last=performance.now()
   meter.value=0
   panel.querySelector('small')!.textContent=point.room!.name+'  /  '+(i+1)+' of '+stops.length
   panel.querySelector('h2')!.textContent=title
   panel.querySelector('p')!.textContent=text
   prev.disabled=!i
   const end=i===stops.length-1
   links.hidden=!end
   next.textContent=end?'Finish':'Next'
   pause.hidden=meter.hidden=end
   panel.hidden=false
   focus.disabled=false
  transition=false
   shade.classList.remove('covered')
  }
  if(!travel||reduce.matches){show();return}
  focus.disabled=true
  transition=true
  shade.classList.add('covered')
  window.setTimeout(()=>{if(points.guided&&transition)show()},330)
 }
 function start(){
  if(inputs.mode!=='drive'||game.race.active||points.guided)return
  game.camera.welcoming=false
  document.body.classList.add('quiet','guiding')
  document.querySelector('#menuButton')?.setAttribute('aria-expanded','false')
  stops=routes[focus.value]
  points.guided=true
  setPaused(false)
  visit(0)
 }
 launch.onclick=start
 game.events.addEventListener('guidedTour',start)
 prev.onclick=()=>visit(index-1)
 next.onclick=()=>visit(index+1)
 pause.onclick=()=>setPaused(!paused)
 exit.onclick=finish
 document.addEventListener('visibilitychange',()=>{last=performance.now()})
 game.ticker.add(2,()=>{
  launch.hidden=game.race.active||inputs.mode!=='drive'
  if(!points.guided||viewer.open)return
  const s=inputs.state
  if(s.cancelPressed){finish();return}
  if(transition)return
  if(s.navStep)visit(index+s.navStep)
  if(s.demoPressed&&!pause.hidden)setPaused(!paused)
  const now=performance.now(),delta=now-last
  last=now
  if(transition||paused||document.hidden||index===stops.length-1)return
  elapsed+=delta
  meter.value=elapsed/10500
  if(elapsed>=10500)visit(index+1)
 })
}
