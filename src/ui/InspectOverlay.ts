import {workshops} from '../data/workshop'
import {studies,studyBody} from '../data/studies'
import {profile} from '../data/profile'
import type {Game} from '../engine/Game'
export class InspectOverlay{
 constructor(game:Game){
  const points=game.points
  const bar=document.createElement('div'),prompt=document.createElement('button'),card=document.createElement('article')
  bar.id='inspect';prompt.id='prompt';card.id='bio'
  bar.innerHTML='<button>← Prev (A)</button><button></button><button>Next (D) →</button><button>Back (Esc)</button>'
  const [prev,open,next,back]=bar.querySelectorAll('button')
  const action=document.createElement('button'),link=document.createElement('a')
  action.id='demoAction'
  action.title='Click the model or press Space'
  action.onclick=()=>points.active?.demo?.toggle()
  link.target='_blank';link.rel='noopener noreferrer'
  open.before(action)
  open.after(link)
  const printing=document.createElement('output')
  printing.textContent='Printing résumé…'
  printing.hidden=true
  back.before(printing)
  const bench=document.createElement('section')
  bench.id='bench'
  bench.hidden=true
  bench.innerHTML='<label><span></span> <input type="range" min="0" max="100"></label><div></div><output></output>'
  const dial=bench.querySelector('input')!,keys=bench.querySelector('div')!,reading=bench.querySelector('output')!
  const type=(letter:string)=>points.active?.demo?.typeKey?.(letter)
  for(const letter of 'TIDE'){
   const key=document.createElement('button')
   key.textContent=letter
   key.onclick=()=>type(letter.toLowerCase())
   keys.append(key)
  }
  window.addEventListener('keydown',e=>{
   const demo=points.active?.demo
   if(!demo?.running||!demo.typeKey||e.ctrlKey||e.altKey||e.metaKey||!(/^[a-z]$/i.test(e.key)))return
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)type(e.key.toLowerCase())
  },true)
  let control=''
  dial.oninput=()=>{
   const demo=points.active?.demo
   if(!demo)return
   demo.level=+dial.value/100
   demo.running=true
   bench.querySelector('span')!.textContent=control+' '+dial.value+'%'
  }
  dial.onkeydown=e=>{if(e.key==='Escape'){dial.blur();points.close()}}
  document.body.append(bench)
  const guide=document.createElement('div'),stick=document.createElement('div')
  guide.id='tour';stick.id='walkStick'
  guide.innerHTML='<strong></strong><span>WASD to walk · Drag a model to rotate · Space to try it</span>'
  stick.innerHTML='<span></span>'
  const thumb=stick.querySelector('span')!
  const move=(e:PointerEvent)=>{
   const rect=stick.getBoundingClientRect()
   const v=game.inputs.touchWalk.set((e.clientX-rect.left-rect.width/2)/32,(rect.top+rect.height/2-e.clientY)/32).clampLength(0,1)
   thumb.style.transform='translate('+v.x*25+'px,'+-v.y*25+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)}
  stick.onlostpointercapture=()=>{game.inputs.touchWalk.set(0,0);thumb.style.transform=''}
  document.body.append(prompt,card,bar,guide,stick)
  card.hidden=bar.hidden=prompt.hidden=true
  prompt.onclick=()=>{if(points.nearest)points.inspect(points.nearest)}
  prev.onclick=()=>points.step(-1)
  next.onclick=()=>points.step(1)
  back.onclick=()=>points.close()
  game.renderer.instance.domElement.addEventListener('click',()=>{if(points.active&&!points.active.room)points.close()})
  game.events.addEventListener('inspect',()=>{
   const point=points.active!,item=point.item
   const room=point.room
   guide.querySelector('strong')!.textContent=room?room.name+'  /  '+item.title:''
   prev.textContent=room?'← Prev':'← Prev (A)'
   next.textContent=room?'Next →':'Next (D) →'
   back.textContent=room?'Exit (Esc)':'Back (Esc)'
   card.hidden=true
   action.hidden=!point.demo
   prev.hidden=next.hidden=open.hidden=!!point.print
   printing.hidden=!point.print
   link.hidden=!item.url||!!point.print
   link.removeAttribute('download')
   link.target='_blank'
   if(item.url){
    link.href=item.url
    if(point.print){
     link.removeAttribute('target')
     link.download='Likith-Kumar-B-M.pdf'
     link.textContent='Download résumé ↓'
    }else link.textContent=(item.url.startsWith('https://github.com/')?'GitHub':item.title)+' ↗'
   }else link.removeAttribute('href')
   open.textContent=item.title==='About Me'?'About me':'Info'
   card.replaceChildren()
   const heading=document.createElement('h2')
   heading.textContent=item.title==='About Me'?profile.name:item.title
   card.append(heading,item.title==='About Me'?profile.about:item.summary+' · '+item.tags.join(' / '))
   bench.hidden=true
   card.classList.toggle('study',point.zone==='Projects')
   card.scrollTop=0
   if(point.zone==='Projects'&&point.demo){
    const i=Number(point.id.split('-')[1])
    const study=studies[i]
    control=study.control
    open.textContent='Case study'
    card.insertAdjacentHTML('beforeend',studyBody(i)+(profile.demos[i]?'<a target="_blank" rel="noopener" href="'+profile.demos[i]+'">Live demo ↗</a>':''))
    bench.hidden=false
    reading.textContent=point.demo.typeKey&&!point.demo.running?'Play keys to start':point.demo.reading
    dial.value=String(Math.round(point.demo.level*100))
    dial.parentElement!.hidden=!!point.demo.typeKey
    keys.hidden=!point.demo.typeKey
    bench.querySelector('span')!.textContent=study.control+' '+dial.value+'%'
   }
   if(point.zone==='Lab'&&point.demo){
    const w=workshops[Number(point.id.split('-')[1])]
    open.textContent='Skills'
    card.replaceChildren(heading)
    card.insertAdjacentHTML('beforeend','<h3>'+w.tools+'</h3><p>'+w.task+'</p>'+(w.project?'<a href="/?project='+w.project+'">Related project ↗</a>':''))
    if(w.input){
     control=w.input
     bench.hidden=false
     keys.hidden=true
     dial.parentElement!.hidden=false
     dial.value=String(Math.round(point.demo.level*100))
     bench.querySelector('span')!.textContent=control+' '+dial.value+'%'
     reading.textContent=point.demo.reading
    }
   }
   if(point.zone==='Contact'&&Number(point.id.split('-')[1])>=4){
    open.textContent='Milestone'
    link.hidden=false
    link.href='/vault.html'
    link.textContent='Certificate vault ↗'
    card.insertAdjacentHTML('beforeend','<p><a href="/vault.html" target="_blank" rel="noopener">Browse 15 certificates ↗</a></p>')
   }
   if(item.title==='About Me'){
    const details=document.createElement('section')
    details.innerHTML='<h3>Education</h3>'+profile.education+' · '+profile.university+
     '<h3>Experience</h3>'+profile.roles.map(([when,role])=>role+' · '+when).join('<br>')+
     '<p><a href="/portfolio.html">Full profile ↗</a> · <a download href="/Likith-Kumar-B-M.pdf">Download résumé ↓</a></p>'
    card.append(details)
   }
  })
  open.onclick=()=>{
   card.hidden=!card.hidden
   if(!card.hidden)card.scrollTop=0
  }
  game.ticker.add(14,()=>{
   const s=game.inputs.state
   if(points.active&&!points.guided){
    const demo=points.active.demo
    if(s.demoPressed)demo?.toggle()
    if(demo){
     if(!bench.hidden){
      const text=demo.typeKey&&!demo.running?'Play keys to start':demo.reading
      if(reading.textContent!==text)reading.textContent=text
      if(demo.typeKey)for(const button of keys.querySelectorAll('button'))button.disabled=!demo.running
     }
     const label=demo.running?demo.stop:demo.action
     if(action.textContent!==label){
      action.textContent=label
      action.setAttribute('aria-pressed',String(demo.running))
     }
    }
    const print=points.active.print
    if(print){
     printing.hidden=print.ready
     link.hidden=!print.ready
    }
    if(s.cancelPressed)points.close()
    else if(print){if(print.ready&&s.interactPressed)link.click()}
    else if(s.navStep)points.step(s.navStep)
    else if(s.interactPressed){if(points.active.item.url)link.click();else open.click()}
   }else if(game.inputs.mode==='drive'&&s.interactPressed)prompt.click()
   if(!points.active)card.hidden=bench.hidden=true
   bar.hidden=!points.active
   prompt.hidden=game.inputs.mode!=='drive'||!points.nearest
   if(points.nearest){
    const title=points.nearest.print?'[Enter]  Print résumé':points.nearest.room?'[Enter]  Walk into '+points.nearest.room.name:'Press [Enter] to inspect '+points.nearest.item.title
    if(prompt.textContent!==title)prompt.textContent=title
   }
   document.body.classList.toggle('indoors',!!points.active?.room)
   document.body.classList.toggle('focused',!!points.active)
  })
 }
}
