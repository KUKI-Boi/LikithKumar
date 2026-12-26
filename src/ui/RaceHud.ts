import type {Game} from '../engine/Game'
export function clock(ms:number){
 return [Math.floor(ms/60000),Math.floor(ms/1000)%60,ms%1000].map((v,i)=>String(v).padStart(i===2?3:2,'0')).join(':')
}
export class RaceHud{
 private el=document.createElement('div')
 constructor(private game:Game){
  this.el.id='lap'
  document.body.append(this.el)
  game.ticker.add(14,()=>this.update())
 }
 update(){
  const {race:r,inputs,car}=this.game
  let text=''
  if(r.state==='countdown')text='GRID  /  '+(3-Math.floor(r.ms/800))
  else if(r.state==='racing')text=(r.ms<850?'GO!  ':'')+clock(r.ms)+'  •  '+r.index+' / 7'+(r.index===7?'  FINISH →':'')
  else if(r.state==='finished')text=(r.record?'NEW BEST!  ':'FINISH  ')+clock(r.ms)+'   PB '+clock(r.bests[0])
  else if(r.near)text='Start race  [Enter]'
  else if(Math.hypot(car.position.x-54,car.position.z+10)<10)text='Mega Air  •  Shift + W   ·   Flip Q / E'
  this.el.hidden=!text||inputs.mode!=='drive'
  if(this.el.hidden)return
  const content='<strong>'+text+'</strong>'+(r.active?'<small>Restart [R]　 Exit [Esc]</small>':'')
  const social=this.game.social
  const daily=r.state==='finished'?('<small>'+(social.status==='online'?'Daily Top 10':'Offline — saved locally')+'</small><div class="times">'+social.daily.map((lap,i)=>'<span>#'+(i+1)+' '+clock(lap.timeMs)+'</span>').join('')+'</div>'):''
  if(this.el.innerHTML!==content+daily)this.el.innerHTML=content+daily
  this.el.onclick=()=>{if(r.near&&!r.active)r.start()}
 }
}
