import {achievements,skins} from '../data/achievements'
import type {Game} from '../engine/Game'
const key='portfolio_achievements_v1'
const blank=()=>({values:{} as Record<string,number>,seen:{} as Record<string,string[]>,skin:0})
export class AchievementsManager{
 state=blank()
 get count(){return achievements.filter(a=>this.value(a.id)>=a.target).length}
 value(id:string){return this.state.values[id]||0}
 constructor(private game:Game){
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'null')
   if(saved?.values&&saved.seen&&skins[saved.skin])this.state=saved
  }catch{}
  const b=game.bus
  b.on('whisperPosted',()=>this.set('message'))
  b.on('zoneEntered',zone=>this.unique('zones',['Race Circuit','Bowling Alley'].includes(zone)?'East Basin':zone))
  b.on('itemInspected',p=>this.unique(p.zone.toLowerCase(),p.id))
  b.on('worldReset',dirty=>{if(dirty)this.set('reset')})
  b.on('crateExploded',e=>{this.set('boom');this.unique('chain',e.id)})
  b.on('raceFinished',e=>{this.set('lap');if(e.timeMs<30000)this.set('fast')})
  b.on('stuntFlip',d=>this.set(d))
  b.on('hydraulicsUsed',i=>this.unique('low',String(i)))
  b.on('honk',()=>this.set('horn',this.value('horn')+1))
  b.on('weatherWitnessed',w=>{if(w==='Rain'||w==='Snow')this.unique('weather',w)})
  b.on('airHeightRecord',h=>this.set('height',h))
  for(const [event,id] of [['landingLeft','leave'],['lettersDown','letters'],['bowlingStrike','strike'],['upsideDown','turtle'],['waterSplash','swim'],['debugOpened','secret'],['konamiEntered','secret']] as const)b.on(event,()=>this.set(id))
  addEventListener('pagehide',()=>this.save())
 }
 private unique(id:string,v:string){
  const list=this.state.seen[id]??=[]
  if(!list.includes(v)){list.push(v);this.set(id,list.length)}
 }
 set(id:string,n=1){
  const old=this.value(id),a=achievements.find(a=>a.id===id)
  if(!a||n<=old||old>=a.target&&!['road','height'].includes(id))return
  this.state.values[id]=n
  if(old<a.target&&n>=a.target){
   this.game.bus.emit('achievementUnlocked',a.title)
   this.game.events.dispatchEvent(new Event('achievement'))
  }
  if(id!=='road'||Math.floor(old/10)!==Math.floor(n/10))this.save()
 }
 private save(){try{localStorage.setItem(key,JSON.stringify(this.state))}catch{}}
 equip(i:number){
  if(!skins[i]||skins[i][1]>this.count)return
  this.state.skin=i;this.save();this.game.bus.emit('skinChanged',i)
 }
 unlockNext(){
  const a=achievements.find(a=>this.value(a.id)<a.target)
  if(a)this.set(a.id,a.target)
 }
 reset(){
  this.state=blank()
  if(this.game.zones.current)this.game.bus.emit('zoneEntered',this.game.zones.current.name)
  this.equip(0)
 }
}
