import type {Game} from '../engine/Game'
export class AchievementToast{
 private queue:string[]=[]
 private el=document.createElement('aside')
 private left=0
 constructor(game:Game){
  this.el.id='reward';this.el.setAttribute('role','status');document.body.append(this.el)
  game.bus.on('achievementUnlocked',name=>this.queue.push('🏆   '+name))
  game.bus.on('stuntFlip',flip=>this.queue.unshift(flip.toUpperCase()+' FLIP!'))
  game.bus.on('distanceMilestone',n=>this.queue.push(n/1000+' km driven'))
  game.ticker.add(14,dt=>this.update(dt))
 }
 update(dt:number){
  this.left-=dt
  if(this.left<=0&&this.queue.length){this.el.textContent=this.queue.shift()!;this.left=3.5}
  this.el.classList.toggle('show',this.left>.25)
 }
}
