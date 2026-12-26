import type {Game} from '../engine/Game'
import type {Mode} from '../engine/QualityManager'
const guides={
 Keyboard:[['W A S D / ↑ ← ↓ →','Drive'],['Shift','Boost'],['Space','Jump'],['B / Ctrl','Drift'],['Q / E','Flip in air'],['1 – 4','Hydraulics'],['H','Horn'],['L','Mute'],['M','Island map'],['T','Whisper'],['O / Esc','Options'],['R','Respawn or restart race'],['Enter','Interact'],['Esc','Exit race or room'],['C','Camera'],['Shift + ⌫','Reset world']],
 Mobile:[['Drag','Drive'],['Two fingers','Orbit and zoom'],['Tap pickup','Jump'],['Hold Boost','Accelerate'],['Tap prompt','Interact']],
 Gamepad:[['Left stick','Steer or walk'],['RT / LT','Drive or reverse'],['Right stick','Orbit'],['A','Interact'],['B','Boost'],['X','Drift'],['Y','Jump'],['LB / RB','Hydraulics'],['L3','Horn'],['View','Respawn'],['Menu','Camera']]
}
export class OptionsModal{
 readonly showControls:()=>void
 constructor(game:Game){
  const el=document.createElement('dialog'),audio=game.audio
  el.className='sheet options';el.setAttribute('aria-label','Options and controls')
  el.innerHTML=`<header>Options & controls<button aria-label="Close options">×</button></header>
   <div class="badges"><span>WebGL2</span><span></span></div>
   <h3>Audio</h3><label>Mute (L)<input type="checkbox"></label><section></section>
   <h3>Graphics</h3><label>Quality<select><option>Auto</option><option>High</option><option>Low</option></select></label>
   <h3>World</h3>
   <label>Pickup paint<input type="color" id="pickup-paint" value="#f98b3e" style="width:64px;height:36px;cursor:pointer"></label>
   <label>Season<select id="season"><option>Auto</option><option>Spring</option><option>Summer</option><option>Autumn</option><option>Winter</option></select></label>
   <label>Weather<select id="forecast"><option value="Random">Random</option><option>Clear</option><option>Breezy</option><option>Rain</option><option>Snow</option></select></label><div class="pair"><button>I'm stuck! (Respawn)</button><button>Reset World</button></div>
   <button class="replay action">Replay Intro</button>
   <h3>Controls</h3><div class="tabs"></div><div class="guide"></div>`
  document.body.append(el)
  const mute=el.querySelector('input')!,quality=el.querySelector('select')!
  const sliders=(['masterVolume','sfxVolume','musicVolume'] as const).map((key,i)=>{
   const row=document.createElement('label')
   row.innerHTML=['Master','SFX','Music'][i]+'<input type="range" min="0" max="100"><output></output>'
   const slider=row.querySelector('input')!,value=row.querySelector('output')!
   slider.oninput=()=>{audio.settings[key]=+slider.value/100;value.textContent=slider.value+'%';audio.save()}
   el.querySelector('section')!.append(row)
   return ()=>{slider.value=String(Math.round(audio.settings[key]*100));value.textContent=slider.value+'%'}
  })
  const season=el.querySelector<HTMLSelectElement>('#season')!, forecast=el.querySelector<HTMLSelectElement>('#forecast')!
  season.onchange=()=>game.settings.season=season.value as typeof game.settings.season
  forecast.onchange=()=>{
   game.settings.autoWeather=forecast.value==='Random'
   if(!game.settings.autoWeather)game.settings.weather=forecast.value as typeof game.settings.weather
  }
  mute.onchange=()=>{audio.settings.muted=mute.checked;audio.save()}
  quality.onchange=()=>game.quality.apply(quality.value as Mode)
  for(const [name,rows] of Object.entries(guides)){
   const btn=document.createElement('button')
   btn.textContent=name
   btn.onclick=()=>{
    el.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
    el.querySelector('.guide')!.innerHTML=rows.map(([key,action])=>'<div><kbd>'+key+'</kbd>'+action+'</div>').join('')
   }
   el.querySelector('.tabs')!.append(btn)
   if(name==='Keyboard')btn.click()
  }
  function toggle(guideOnly=false){
   if(el.open){el.close();return}
   if(game.inputs.mode!=='drive'||game.race.active)return
   game.inputs.mode='options';sliders.forEach(sync=>sync())
   season.value=game.settings.season
   forecast.disabled=!!game.climate
   forecast.options[0].text=game.climate?'Shared island weather':'Random'
   forecast.value=game.climate||game.settings.autoWeather?'Random':game.settings.weather
   quality.value=game.quality.mode;mute.checked=audio.settings.muted
   el.classList.toggle('guide-only',guideOnly)
   const title=guideOnly?'Controls':'Options & controls'
   el.setAttribute('aria-label',title)
   el.querySelector('header')!.firstChild!.textContent=title
   if(guideOnly){
    const pad=Array.from(navigator.getGamepads?.()??[]).some(p=>p?.connected)
    const index=pad?2:matchMedia('(pointer: coarse)').matches?1:0
    el.querySelectorAll<HTMLButtonElement>('.tabs button')[index].click()
   }
   el.showModal()
   el.scrollTop=0
  }
  this.showControls=()=>{if(!el.open)toggle(true)}
  const actions=el.querySelectorAll<HTMLButtonElement>('.pair button')
  actions[0].onclick=()=>{game.car.recovery.reset();el.close()}
  actions[1].onclick=()=>{game.props.resetAll();el.close()}
  document.querySelector<HTMLButtonElement>('#options')!.onclick=()=>toggle()
  el.querySelector('button')!.onclick=()=>toggle()
  let replay=false
  el.querySelector<HTMLButtonElement>('.replay')!.onclick=()=>{replay=true;el.close()}
  el.onclose=()=>{game.inputs.mode='drive';if(replay){replay=false;game.gate?.replay()}}
  game.ticker.add(0,()=>{
   if(game.inputs.state.optionsTogglePressed)toggle()
   if(!el.open)return
   if(game.inputs.state.cancelPressed){el.close();return}
   mute.checked=audio.settings.muted
   const status=game.social.status==='online'?'Online':'Offline (Local Mode)'
   const badge=el.querySelector('.badges span:last-child')!
   if(badge.textContent!==status)badge.textContent=status
  })
 }
}
