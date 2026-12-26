import type {Game} from '../engine/Game'
export class MinimalHud{
  constructor(game:Game){
    const dock=document.createElement('div')
    dock.id='quick'
    dock.innerHTML='<button id="menuButton" aria-label="Menu" aria-expanded="false" title="Menu"><svg viewBox="0 0 24 24"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button><button id="chartButton" title="Island map (M)" aria-label="Map (M)"><svg viewBox="0 0 24 24"><path d="M9 12 4 13 1 21h22l-3-8-5-1M12 17S6 10 6 7a6 6 0 1 1 12 0c0 3-6 10-6 10Z"/><circle cx="12" cy="7" r="2"/></svg></button>'
    dock.insertAdjacentHTML('beforeend','<a class="profile-link" href="/portfolio.html">Recruiter mode ↗</a>')
    dock.insertAdjacentHTML('beforeend','<a class="profile-link" id="vaultLink" href="/vault.html" target="_blank" rel="noopener">Certificate vault ↗</a>')
    document.body.append(dock)
    const menu=dock.querySelector('button')!
    const reveal=(show:boolean)=>{
      document.body.classList.toggle('quiet',!show)
      menu.setAttribute('aria-expanded',String(show))
    }
    reveal(false)
    menu.onclick=()=>{game.camera.welcoming=false;reveal(document.body.classList.contains('quiet'))}
    const panel=document.createElement('section')
    panel.id='drive'
    panel.innerHTML=`<details><summary>Controls</summary>
      <p>W / S · Accelerate / reverse<br>A / D · Steer<br>Shift · Boost<br>Space · Jump<br>Q / E · Front / back flip in air<br>B / Ctrl · Drift<br>1 – 4 · Lift corners<br>H · Horn<br>O · Options<br>T · Whisper<br>L · Sound<br>M · Map<br>Enter · Visit building<br>WASD · Walk inside<br>Q / E · Look around<br>← / → · Browse exhibits<br>Esc · Exit building<br>Shift + Backspace · Reset world<br>C · Camera<br>Shift + R · Landing Meadow</p>
      <p>Touch · Drag to drive, tap the car to jump. Use two fingers to orbit and zoom.</p></details>
      <button id="recover">Respawn (R)</button><button id="boost">Boost</button>
      <div><strong></strong> km/h<meter min="0" max="1" aria-label="Boost"></meter></div>`
    document.body.appendChild(panel)
    const tools=document.createElement('div')
    tools.id='tools'
    tools.innerHTML='<span id="online">Connecting…</span><button aria-label="Achievements and Garage" id="progress"></button><button id="sound" title="Audio (L)"><svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z M17 8q4 4 0 8 M20 5q7 7 0 14"/></svg></button><button id="whisper" aria-label="Whisper (T)" title="Whisper (T)"><svg viewBox="0 0 24 24"><path d="M3 4h18v13H10l-6 4v-4H3Z M7 9h10M7 12h6"/></svg></button><button id="map" aria-label="Map (M)" title="Map (M)"><svg viewBox="0 0 24 24"><path d="M12 21S5 13 5 9a7 7 0 1 1 14 0c0 4-7 12-7 12Z"/><circle cx="12" cy="9" r="2"/></svg></button><button id="options" title="Options (O)" aria-label="Options (O)">⚙</button>'
    document.body.append(tools)
    game.ticker.add(14,()=>{for(const id of ['whisper','options'])tools.querySelector<HTMLButtonElement>('#'+id)!.disabled=game.race.active})
    const boost=panel.querySelector<HTMLButtonElement>('#boost')!
    boost.onpointerdown=e=>{boost.setPointerCapture(e.pointerId);game.inputs.boost(true)}
    boost.onlostpointercapture=()=>game.inputs.boost(false)
    const recover=panel.querySelector<HTMLButtonElement>('#recover')!
    recover.onclick=()=>game.inputs.reset()
    const speed=panel.querySelector('strong')!,meter=panel.querySelector('meter')!
    game.ticker.add(14,()=>{
      const trophy=tools.querySelector<HTMLButtonElement>('#progress')!
      const label='🏆 '+game.achievements.count+' / 23'
      if(trophy.textContent!==label)trophy.textContent=label
      trophy.disabled=game.race.active
      if(game.inputs.state.resetWorldPressed)game.props.resetAll()
      speed.textContent=String(Math.round(game.car.speed*3.6))
      recover.classList.toggle('stuck',game.car.stuck)
      meter.value=game.car.boost
    })
  }
}
