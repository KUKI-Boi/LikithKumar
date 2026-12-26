import * as T from 'three'
import type {Game} from '../../engine/Game'
import type {Whisper} from '../../network/SocialClient'
import {getDriveableHeight} from '../terrain/TerrainMath'
export class WhispersManager{
 private entries=new Map<string,{post:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>,bubble:T.Sprite,w:Whisper}>()
 private box=new T.BoxGeometry(.105,1.55,.105)
 private previous?:Whisper[]
 constructor(private game:Game){
  game.ticker.add(8,()=>this.update())
 }
 private add(w:Whisper){
  const c=document.createElement('canvas')
  c.width=640;c.height=108
  const g=c.getContext('2d')!
  g.fillStyle='#122b37';g.beginPath();g.roundRect(3,3,634,88,30);g.fill()
  g.moveTo(304,90);g.lineTo(320,106);g.lineTo(336,90);g.fill()
  g.font='bold 34px system-ui';g.textAlign='center';g.fillStyle='#fff3d6'
  g.fillText(w.flag+'  '+w.text,320,58,590)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const bubble=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  bubble.scale.set(5.4,.92,1)
  const post=new T.Mesh(this.box,new T.MeshBasicMaterial({color:0x945126,transparent:true}))
  post.position.set(w.x,getDriveableHeight(w.x,w.z)+.75,w.z)
  this.game.scene.add(post,bubble)
  this.entries.set(w.id,{post,bubble,w})
 }
 update(){
  const {social,scene,car,camera,points,time}=this.game
  if(this.previous!==social.whispers){
   this.previous=social.whispers
   for(const [id,{post,bubble,w}] of this.entries)if(!social.whispers.includes(w)){
    scene.remove(post,bubble);post.material.dispose();bubble.material.map?.dispose();bubble.material.dispose();this.entries.delete(id)
   }
   for(const w of social.whispers)if(!this.entries.has(w.id))this.add(w)
  }
  for(const {post,bubble} of this.entries.values()){
   const distance=car.position.distanceTo(post.position)
   const fade=(1-T.MathUtils.smoothstep(distance,22,42))*(1-T.MathUtils.smoothstep(camera.instance.position.distanceTo(post.position),48,74))
   post.visible=bubble.visible=fade>0&&!points.active&&!camera.welcoming
   if(!post.visible)continue
   post.material.opacity=bubble.material.opacity=fade
   bubble.position.copy(post.position);bubble.position.y+=1.19+.08*Math.sin(time.elapsed*2+post.position.x)
  }
 }
}
