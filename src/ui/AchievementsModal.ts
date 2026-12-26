import type {Game} from '../engine/Game'
import {achievements,skins} from '../data/achievements'
import {clock} from './RaceHud'
export class AchievementsModal{
 constructor(game:Game){
  const drawer=document.createElement('dialog'),a=game.achievements
  drawer.id='garage';drawer.setAttribute('aria-label','Achievements and Garage')
  document.body.append(drawer)
  drawer.innerHTML='<header><b>Achievements</b><button aria-label="Close garage">×</button></header><h3>Pickup garage</h3><div class="finishes"></div><output id="telemetry"></output><h3>East Basin · Personal bests</h3><output></output><h3>Island challenges</h3><section></section><button class="wipe">Reset achievements</button>'
  const list=drawer.querySelector('section')!,rack=drawer.querySelector('.finishes')!
  function refresh(){
   drawer.querySelector('b')!.textContent='Achievements   '+a.count+' / 23'
   drawer.querySelector('#telemetry')!.textContent='Driven '+(a.value('road')/1000).toFixed(2)+' km  ·  Peak air '+a.value('height').toFixed(1)+' m'
   drawer.querySelector('output:last-of-type')!.textContent=game.race.bests.map(clock).join('   ·   ')||'Complete a lap to set your first time.'
   list.innerHTML=achievements.map(g=>{
    const value=Math.min(g.target,Math.floor(a.value(g.id))),done=value>=g.target
    return '<article><small>'+g.category+'　'+value+' / '+g.target+'</small><b>'+(done?'✓ ':'')+(g.secret&&!done?'???':g.title)+'</b><span>'+(g.secret&&!done?'Find the hidden sequence.':g.description)+'</span><progress value="'+value+'" max="'+g.target+'"></progress></article>'
   }).join('')
   rack.replaceChildren()
   skins.forEach(([title,n,color],i)=>{
    const b=document.createElement('button')
    b.disabled=n>a.count;b.style.setProperty('--swatch','#'+color.toString(16).padStart(6,'0'))
    b.textContent=title+' · '+(b.disabled?'🔒 '+n:a.state.skin===i?'✓':'Equip')
    b.onclick=()=>{a.equip(i);refresh()}
    rack.append(b)
   })
  }
  document.querySelector<HTMLButtonElement>('#progress')!.onclick=()=>{
   if(game.inputs.mode!=='drive'||game.race.active)return
   refresh();document.body.classList.add('previewing');game.inputs.mode='map';drawer.showModal()
  }
  drawer.querySelector('button')!.onclick=()=>drawer.close()
  drawer.onclose=()=>{document.body.classList.remove('previewing');game.inputs.mode='drive'}
  drawer.querySelector<HTMLButtonElement>('.wipe')!.onclick=()=>{if(confirm('Clear all challenge progress and garage unlocks?')){a.reset();refresh()}}
 }
}
