import type {Game} from '../engine/Game'
import {allowed} from '../network/SocialClient'
import {getDriveableHeight} from '../world/terrain/TerrainMath'
export class WhispersModal{
 constructor(game:Game){
  const el=document.createElement('dialog')
  el.className='sheet whisper';el.setAttribute('aria-label','Leave a whisper')
  el.innerHTML=`<header>Leave a whisper<button aria-label="Close whispers">×</button></header>
   <p>Leave a sign by your pickup. A new message replaces your last one.</p>
   <form><label>Flag<select aria-label="Flag"></select></label>
    <label>Message <output>0 / 30</output><input required maxlength="30" placeholder="Hello, island!" autocomplete="off"></label>
    <small role="status"></small><button class="action">Post whisper</button></form>`
  document.body.append(el)
  const input=el.querySelector('input')!,select=el.querySelector('select')!,status=el.querySelector('small')!
  const region=new Intl.DisplayNames(['en'],{type:'region'})
  for(const code of 'IN AU BR CA CN DE ES FR GB ID IT JP KR MX NG NL NZ PH PK SE SG US ZA'.split(' ')){
   const flag=String.fromCodePoint(...[...code].map(x=>127397+x.charCodeAt(0)))
   select.add(new Option(flag+'  '+region.of(code),flag))
  }
  const count=()=>{el.querySelector('output')!.textContent=Array.from(input.value).length+' / 30'}
  input.oninput=count
  function toggle(){
   if(el.open){el.close();return}
   if(game.inputs.mode!=='drive'||game.race.active)return
   game.inputs.mode='whisper'
   status.textContent=game.social.status==='online'?'Public on this island':'Offline · Saved on this device'
   el.showModal();input.focus()
  }
  el.querySelector('button')!.onclick=toggle
  el.onclose=()=>{game.inputs.mode='drive'}
  el.querySelector('form')!.onsubmit=e=>{
   e.preventDefault()
   if(!allowed(input.value)){status.textContent='Please enter a friendly message.';return}
   const {x,z}=game.car.position
   const site=[[2.6,0],[-2.6,0],[0,3],[0,-3]].find(([a,b])=>getDriveableHeight(x+a,z+b)>.3)
   if(!site){status.textContent='Drive onto land to leave a sign.';return}
   game.social.post(input.value,select.value,x+site[0],z+site[1])
   game.bus.emit('whisperPosted',undefined)
   input.value='';count();el.close()
  }
  document.querySelector<HTMLButtonElement>('#whisper')!.onclick=toggle
  game.ticker.add(0,()=>{if(game.inputs.state.whisperTogglePressed)toggle()})
 }
}
