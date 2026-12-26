import {Vector2,MathUtils} from 'three'
import type {Game} from './Game'

export class Inputs {
  mode:'drive'|'inspect'|'map'|'start'|'options'|'whisper'|'scope'='start'
  state={muteTogglePressed:false,optionsTogglePressed:false,whisperTogglePressed:false,flip:0,demoPressed:false,interactPressed:false,cancelPressed:false,mapTogglePressed:false,resetWorldPressed:false,navStep:0 as -1|0|1,throttle:0,reverse:0,steer:0,brake:false,boost:false,jumpPressed:false,honkPressed:false,
    respawnPressed:false,cameraTogglePressed:false,hydraulics:[false,false,false,false] as [boolean,boolean,boolean,boolean]}
  orbit=new Vector2()
  walking=false
  walk=new Vector2()
  touchWalk=new Vector2()
  turn=0
  private keys=new Set<string>()
  private pressed=new Set<string>()
  private stick=new Vector2()
  private previous=new Set<number>()
  private sequence=''
  constructor(private game:Game){
    addEventListener('keydown',e=>{
      if(this.mode==='scope')return
      if(this.mode==='start'||this.mode==='whisper'||e.metaKey||e.altKey||((e.target as Element)?.closest?.('input,select,textarea')&&!(this.mode==='options'&&['KeyO','KeyL'].includes(e.code))))return
      if(e.code==='Escape'&&document.querySelector('dialog[open]'))return
      if(this.mode==='options'&&!['KeyO','KeyL'].includes(e.code))return
      if(e.code==='Escape'&&!document.querySelector<HTMLElement>('#debug')!.hidden&&this.mode==='drive'&&!this.game.race?.active){
        document.querySelector<HTMLButtonElement>('#settings')!.click()
        return
      }
      if(e.code==='Enter'||e.code==='Backspace'||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
      if(!e.repeat){
        this.pressed.add(e.code)
        this.sequence=(this.sequence+({ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',KeyB:'B',KeyA:'A'}[e.code]??'-')).slice(-10)
      }
      this.keys.add(e.code)
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('blur',()=>{this.keys.clear();this.pressed.clear();this.stick.setScalar(0)})
    const canvas=game.renderer.instance.domElement
    const base=document.querySelector<HTMLElement>('#stick')!
    const thumb=base.querySelector('span')!
    let start:Vector2|undefined
    const end=()=>{
      this.stick.setScalar(0)
      start=undefined
      base.style.display='none'
    }
    end()
    canvas.addEventListener('touchstart',e=>{
      if(this.mode!=='drive'||e.touches.length!==1)return end()
      const p=e.touches[0]
      start=new Vector2(p.clientX,p.clientY)
      Object.assign(base.style,{display:'grid',left:p.clientX-41+'px',top:p.clientY-41+'px'})
      thumb.style.transform=''
    })
    canvas.addEventListener('touchmove',e=>{
      if(!start||e.touches.length!==1)return
      const p=e.touches[0]
      this.stick.set(p.clientX,p.clientY).sub(start).divideScalar(50).clampLength(0,1)
      thumb.style.transform='translate('+this.stick.x*25+'px,'+this.stick.y*25+'px)'
    })
    canvas.addEventListener('touchend',()=>{
      if(start&&this.stick.length()<.15){
        const p=game.focus.position.clone().project(game.camera.instance)
        if(Math.hypot(start.x-(p.x+1)*innerWidth/2,start.y-(1-p.y)*innerHeight/2)<105)this.pressed.add('Space')
      }
      end()
    })
    canvas.addEventListener('touchcancel',end)
    game.ticker.add(0,()=>this.update())
  }
  reset(){this.pressed.add('KeyR')}
  boost(active:boolean){if(active)this.keys.add('ShiftLeft');else this.keys.delete('ShiftLeft')}
  update(){
    const s=this.state,pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected)
    const axis=(i:number)=>{const x=pad?.axes[i]??0;return Math.sign(x)*Math.max(0,Math.abs(x)-.12)/.88}
    const buttons=new Set<number>()
    pad?.buttons.forEach((b,i)=>{if(b.pressed)buttons.add(i)})
    const down=(...keys:string[])=>keys.some(k=>this.keys.has(k))
    const edge=(key:string,i:number)=>this.pressed.has(key)||(buttons.has(i)&&!this.previous.has(i))
    s.throttle=Math.max(Number(down('KeyW','ArrowUp')),-this.stick.y,pad?.buttons[7]?.value??0)
    s.reverse=Math.max(Number(down('KeyS','ArrowDown')),this.stick.y,pad?.buttons[6]?.value??0)
    s.steer=MathUtils.clamp(Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+axis(0)+this.stick.x,-1,1)
    s.brake=down('ControlLeft','KeyB')||buttons.has(2)
    s.boost=down('ShiftLeft','ShiftRight')||buttons.has(1)
    s.jumpPressed=edge('Space',3)
    s.honkPressed=edge('KeyH',10)
    s.respawnPressed=edge('KeyR',8)
    s.cameraTogglePressed=edge('KeyC',9)
    for(let i=0;i<4;i++)s.hydraulics[i]=down('Digit'+(i+1),'Numpad'+(i+1))||buttons.has(i<2?4:5)
    this.orbit.set(axis(2),axis(3))
    s.demoPressed=this.mode==='inspect'&&edge('Space',3)
    s.interactPressed=edge('Enter',0)
    s.cancelPressed=(this.mode==='drive'?this.pressed.has('Escape'):edge('Escape',1))||this.pressed.has('Backspace')
    s.muteTogglePressed=this.pressed.has('KeyL')
    const free=this.mode==='drive'&&!this.game.race?.active
    s.optionsTogglePressed=(free||this.mode==='options')&&this.pressed.has('KeyO')||free&&this.pressed.has('Escape')
    s.whisperTogglePressed=free&&this.pressed.has('KeyT')
    s.mapTogglePressed=this.pressed.has('KeyM')
    s.resetWorldPressed=this.pressed.has('Backspace')&&down('ShiftLeft','ShiftRight')
    s.navStep=0
    this.walk.set(0,0)
    this.turn=0
    if(this.mode!=='drive'||s.optionsTogglePressed||s.whisperTogglePressed){
      if(this.mode!=='inspect'&&this.mode!=='map')s.interactPressed=s.resetWorldPressed=false
      if(this.mode==='inspect')s.navStep=edge('KeyA',14)||this.pressed.has('ArrowLeft')?-1:edge('KeyD',15)||this.pressed.has('ArrowRight')?1:0
      if(this.walking){
        this.walk.y=s.throttle-s.reverse+this.touchWalk.y
        this.turn=axis(2)+Number(down('KeyE'))-Number(down('KeyQ'))
        s.navStep=edge('ArrowLeft',14)?-1:edge('ArrowRight',15)?1:0
        this.walk.x=MathUtils.clamp(Number(down('KeyD'))-Number(down('KeyA'))+axis(0)+this.touchWalk.x,-1,1)
        this.walk.clampLength(0,1)
      }
      s.throttle=s.reverse=s.steer=0
      s.boost=s.jumpPressed=s.respawnPressed=s.cameraTogglePressed=s.honkPressed=false
      s.hydraulics.fill(false)
      s.brake=true
      this.orbit.setScalar(0)
    }
    if(this.sequence==='UUDDLRLRBA'){this.game.bus.emit('konamiEntered',undefined);this.sequence=''}
    s.flip=this.mode==='drive'?Number(this.pressed.has('KeyQ'))-Number(this.pressed.has('KeyE')):0
    this.previous=buttons
    this.pressed.clear()
  }
}
