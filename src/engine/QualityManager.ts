import type {Game} from './Game'
export type Mode='Auto'|'High'|'Low'
export class QualityManager{
 mode:Mode='Auto'
 fps=60
 private casters=new Set<import('three').Object3D>()
 private slow=0
 private last=0
 constructor(private game:Game){
  try{
   const saved=localStorage.getItem('tide_quality')
   if(saved==='High'||saved==='Low')this.mode=saved
  }catch{}
  this.apply(this.mode)
  game.ticker.add(8,()=>{
   if(game.settings.quality==='High'){
    for(const mesh of this.casters)mesh.castShadow=true
    this.casters.clear()
   }else if(!this.casters.size){
    game.scene.traverse(obj=>{
     if(obj.castShadow&&('isInstancedMesh' in obj||obj.name.includes('Island galleries')||obj.name.includes('kickers'))){
      obj.castShadow=false;this.casters.add(obj)
     }
    })
   }
  })
  game.ticker.add(0,()=>this.sampleFrame())
 }
 apply(mode:Mode){
  this.mode=mode;this.slow=0
  this.game.settings.quality=mode==='Auto'?(matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4?'Low':'High'):mode
  try{localStorage.setItem('tide_quality',mode)}catch{}
 }

 sampleFrame(){
  const now=this.game.time.now,dt=(now-this.last)/1000
  this.last=now
  if(document.hidden||dt<=0||dt>1){this.slow=0;return}
  this.fps+=(1/dt-this.fps)*(1-Math.exp(-dt*2))
  this.slow=this.fps<28?this.slow+dt:0
  if(this.slow>=4&&this.mode==='Auto'&&this.game.settings.quality==='High'){
   this.game.settings.quality='Low'
   if(!document.body.classList.contains('quiet'))this.game.bus.emit('notice','Reduced detail for smoother driving')
  }
 }
}
