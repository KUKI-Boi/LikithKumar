import type {Game} from '../engine/Game'
import {random} from '../world/terrain/TerrainMath'
import './star-atlas.css'

// Schematic finder charts, in eyepiece coordinates.
const charts:{
 name:string;hint:string;stars:[number,number,string][];paths:number[][]
}[]=[
 {name:'Orion',hint:'Follow the three stars of the belt between the shoulders and feet.',
  stars:[[184,131,'Betelgeuse'],[303,150,'Bellatrix'],[227,90,'Meissa'],[215,261,'Alnitak'],[248,248,'Alnilam'],[282,236,'Mintaka'],[200,386,'Saiph'],[322,367,'Rigel']],
  paths:[[0,2,1,5,4,3,0],[3,6,7,5]]},
 {name:'Cassiopeia',hint:'Find the five bright points of the tilted W.',
  stars:[[82,175,'Caph'],[144,284,'Schedar'],[238,208,'Gamma Cas'],[295,329,'Ruchbah'],[412,213,'Segin']],paths:[[0,1,2,3,4]]},
 {name:'Cygnus',hint:'Trace the Northern Cross from Deneb to Albireo.',
  stars:[[310,97,'Deneb'],[260,214,'Sadr'],[197,325,'Eta Cyg'],[146,405,'Albireo'],[132,158,'Delta Cyg'],[385,289,'Gienah']],
  paths:[[0,1,2,3],[4,1,5]]},
 {name:'Lyra',hint:'Start at Vega and look for a small parallelogram beneath it.',
  stars:[[161,115,'Vega'],[249,139,'Epsilon Lyr'],[195,205,'Zeta Lyr'],[304,223,'Delta Lyr'],[341,360,'Sulafat'],[233,340,'Sheliak']],
  paths:[[0,1,2,0],[2,3,4,5,2]]}
]
export function starAtlas(game:Game,restore:()=>void){
 const dialog=document.createElement('dialog')
 dialog.id='star-atlas'
 dialog.setAttribute('aria-label','Telescope · constellation guide')
 dialog.innerHTML=`<button class="exit" aria-label="Close telescope">×</button>
  <div class="scope-copy"><small>STARLIGHT ISLET</small>
  <h2 aria-live="polite"></h2><p></p></div>
  <div class="lens"><svg viewBox="0 0 500 500" role="img"></svg></div>
  <div class="scope-actions"><button aria-label="Previous constellation">←</button>
  <button aria-pressed="true">Hide lines</button><button aria-label="Next constellation">→</button></div>`
 document.body.append(dialog)
 const svg=dialog.querySelector('svg')!
 const [exit,prev,lines,next]=dialog.querySelectorAll('button')
 let index=0,show=true
 function display(offset:number){
  index=(index+offset+charts.length)%charts.length
  const chart=charts[index]
  dialog.querySelector('small')!.textContent='STARLIGHT ISLET   /   0'+(index+1)+' — 0'+charts.length
  dialog.querySelector('h2')!.textContent=chart.name
  dialog.querySelector('p')!.textContent=chart.hint
  svg.setAttribute('aria-label',chart.name+' · '+chart.stars.map(s=>s[2]).join(', '))
  const rng=random(43+index)
  let field=''
  for(let i=0;i<410;i++)field+='<circle cx="'+Math.floor(rng()*500)+'" cy="'+Math.floor(rng()*500)+'" r="'+(.32+rng()**3*1.2)+'" opacity="'+(.18+rng()*.69)+'"/>'
  svg.innerHTML=`<g fill="#c5eaff">${field}</g>
   <g class="traces">${chart.paths.map(path=>'<polyline pathLength="1" points="'+path.map(i=>chart.stars[i].slice(0,2).join(',')).join(' ')+'"/>').join('')}</g>
   ${chart.stars.map(([x,y,name],i)=>`<g transform="translate(${x} ${y})">
    <circle r="12" fill="#81dcff" opacity=".17"/><circle r="${i?4:6}" fill="${i?'#fff':'#ffce84'}"/>
    <text x="0" y="${y>290||i%2?28:-18}" text-anchor="middle">${name}</text></g>`).join('')}`
 }
 prev.onclick=()=>display(-1)
 next.onclick=()=>display(1)
 lines.onclick=()=>{
  show=!show
  dialog.classList.toggle('bare',!show)
  lines.setAttribute('aria-pressed',String(show))
  lines.textContent=show?'Hide lines':'Reveal lines'
 }
 function close(){
  dialog.close()
  game.inputs.mode='drive'
  restore()
 }
 exit.onclick=close
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   display(e.key==='ArrowRight'?1:-1)
  }
 }
 let start=0
 svg.onpointerdown=e=>{start=e.clientX;svg.setPointerCapture(e.pointerId)}
 svg.onpointerup=e=>{if(Math.abs(e.clientX-start)>42)display(e.clientX<start?1:-1)}
 return ()=>{
  if(dialog.open)return
  game.inputs.mode='scope'
  if(!show)lines.click()
  display(0)
  dialog.showModal()
  next.focus()
 }
}
