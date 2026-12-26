import {Vector3} from 'three'
import type {Game} from '../../engine/Game'
import {getDriveableHeight} from '../terrain/TerrainMath'
export class StuntTracker{
 private last=new Vector3()
 private revision=-1
 private pitch=0
 private airborne=false
 private inverted=false
 private peak=0
 private rescued=false
 constructor(private game:Game){
  game.bus.on('waterSplash',()=>{this.rescued=true;this.airborne=false;this.pitch=0})
  game.ticker.add(5,dt=>this.update(dt))
 }
 update(dt:number){
  const {car,bus,achievements:a}=this.game,{x,y,z}=car.position
  if(car.revision!==this.revision){
   this.rescued=false;this.last.copy(car.position);this.revision=car.revision;this.airborne=false;this.pitch=this.peak=0
  }
  if(this.rescued)return
  if(car.grounded){
   const old=a.value('road'),n=old+Math.hypot(x-this.last.x,z-this.last.z)
   if(car.speed>.15){
    a.set('road',n)
    for(const m of [1000,5000,10000])if(old<m&&n>=m)bus.emit('distanceMilestone',m)
   }
   if(this.airborne&&car.grounded>=3){
    if(car.up.y>.75&&Math.abs(this.pitch)>280*Math.PI/180)bus.emit('stuntFlip',this.pitch>0?'front':'back')
    this.airborne=false;this.pitch=this.peak=0
   }
  }else{
   this.airborne=true
   this.pitch+=new Vector3(1,0,0).applyQuaternion(car.rotation).dot(car.body.angvel())*dt
   const h=y-getDriveableHeight(x,z)
   if(h>this.peak){
    this.peak=h
    if(h>=12&&h>a.value('height'))bus.emit('airHeightRecord',h)
    else if(h<12&&h>1.6)a.set('height',Math.floor(h))
   }
  }
  if(car.up.y<-.85&&!this.inverted)bus.emit('upsideDown',undefined)
  this.inverted=car.up.y<-.85
  this.last.copy(car.position)
  if(!a.value('letters')){
   let down=0
   for(const [id,p] of this.game.props.props)if(id.startsWith('hero-')&&p.mesh.up.clone().applyQuaternion(p.mesh.quaternion).y<.55)down++
   if(down>=4)bus.emit('lettersDown',undefined)
  }
 }
}
