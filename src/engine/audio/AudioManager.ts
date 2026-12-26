import {observeAudioFocus} from './AudioFocus'
import {Howl,Howler} from 'howler'
import {audioManifest as cues,type Sound} from '../../data/audioManifest'
import {ProceduralAudioSynth} from './ProceduralAudioSynth'
import {AudioMixer,smooth} from './AudioMixer'
import {AudioChoreographer} from './AudioChoreographer'
import type {Game} from '../Game'
import type {Vector3} from 'three'
const key='tide_audio_v1'
export class AudioManager{
 settings={muted:false,masterVolume:.72,sfxVolume:.85,musicVolume:.25}
 private synth?:ProceduralAudioSynth
 private clips=new Map<Sound,Howl>()
 private last=new Map<Sound,number>()
 private beds=new Map<Sound,ReturnType<AudioManager['makeBed']>>()
 private away=document.hidden
 mixer?:AudioMixer
 readonly director:AudioChoreographer
 voices=0
 constructor(private game:Game){
  try{
   const s=JSON.parse(localStorage.getItem(key)||'{}')
   this.settings.muted=s.muted===true
   for(const k of ['masterVolume','sfxVolume','musicVolume'] as const)if(s[k]>=0&&s[k]<=1&&typeof s[k]==='number')this.settings[k]=s[k]
  }catch{}
  this.director=new AudioChoreographer(game,this)
  const early=(e:Event)=>{
   if(!e.isTrusted)return
   this.unlock()
   if(this.mixer){
    window.removeEventListener('pointerdown',early,true)
    window.removeEventListener('keydown',early,true)
   }
  }
  window.addEventListener('pointerdown',early,true)
  window.addEventListener('keydown',early,true)
  document.addEventListener('click',e=>{
   const button=(e.target as Element).closest('button')
   if(button&&button.id!=='start')game.bus.emit('uiClick',!/close|exit|×/i.test(button.textContent||''))
  },true)
  observeAudioFocus(window,document,away=>{
   this.away=away
   if(away){this.last.clear();this.director.cancel();if(this.mixer)this.mixer.duckUntil=0}
   if(this.mixer){this.mixer.away=away;this.mixer.volume()}
  })
  game.ticker.add(14,dt=>{
   if(game.inputs.state.muteTogglePressed)this.toggle()
   this.director.update(dt)
  })
 }
 unlock(){
  if(this.mixer){
   if(this.mixer.ctx.state==='suspended')void this.mixer.ctx.resume().catch(()=>{})
   return
  }
  Howler.autoUnlock=false;Howler.autoSuspend=false
  Howler.volume(1)
  const ctx=Howler.ctx
  if(!ctx)return
  void ctx.resume().catch(()=>{})
  this.away=document.hidden
  this.mixer=new AudioMixer(ctx,this.settings,Howler.masterGain)
  this.synth=new ProceduralAudioSynth(ctx)
  for(const id of Object.keys(cues) as Sound[]){
   const {src,loop}=cues[id]
   if(!src.length)continue
   const clip=new Howl({src,loop,volume:0,preload:false,onload:()=>this.clips.set(id,clip),
    onloaderror:()=>this.clips.delete(id),onplayerror:()=>this.clips.delete(id)})
   clip.load()
  }
 }
 save(){
  try{localStorage.setItem(key,JSON.stringify(this.settings))}catch{}
  this.mixer?.volume()
  const button=document.querySelector<HTMLButtonElement>('#sound')
  button?.setAttribute('aria-pressed',String(!this.settings.muted))
  button?.setAttribute('aria-label',this.settings.muted?'Unmute (L)':'Mute (L)')
  document.body.classList.toggle('muted',this.settings.muted)
 }
 toggle(){this.settings.muted=!this.settings.muted;this.save()}
 // Howler exposes no public per-sound output. Isolate its WebAudio adapter here.
 private route(clip:Howl,dest:AudioNode,rate:number){
  const voice=clip.play()
  const node=(clip as unknown as {_sounds:{_id:number,_node:GainNode}[]})._sounds.find(s=>s._id===voice)?._node
  if(!node?.connect){clip.stop(voice);return}
  node.disconnect();node.connect(dest)
  clip.rate(rate,voice);clip.volume(1,voice)
  return voice
 }
 private spatial(id:Sound,point?:Vector3){
  const m=this.mixer!,ctx=m.ctx,input=m.input(id)
  if(!point)return {dest:input,move:(_p:Vector3)=>{}}
  const modern=!!ctx.listener.positionX
  const node=modern?ctx.createPanner():ctx.createStereoPanner()
  node.connect(input)
  const move=(p:Vector3)=>{
   if('pan' in node){
    const local=p.clone().applyMatrix4(this.game.camera.instance.matrixWorldInverse)
    smooth(node.pan,local.x/Math.max(1,local.length()),ctx.currentTime)
   }else{
    node.rolloffFactor=0
    smooth(node.positionX,p.x,ctx.currentTime);smooth(node.positionY,p.y,ctx.currentTime);smooth(node.positionZ,p.z,ctx.currentTime)
   }
  }
  move(point)
  return {dest:node,move}
 }
 play(id:Sound,scale=1,pitch=1,point?:Vector3){
  const m=this.mixer
  if(!m||!this.synth||this.away||this.settings.muted||this.voices>=24)return
  const cue=cues[id],now=performance.now()
  if(now-(this.last.get(id)??-Infinity)<cue.cooldown)return
  this.last.set(id,now)
  if(id==='crateExploded')m.duck()
  const rate=pitch*(1+(Math.random()*2-1)*cue.variance)
  const gain=m.ctx.createGain()
  gain.gain.value=cue.gain*scale
  gain.connect(this.spatial(id,point).dest)
  this.voices++
  const finish=()=>{this.voices--;gain.disconnect()}
  const clip=this.clips.get(id)
  if(clip){
   const voice=this.route(clip,gain,rate)
   if(voice!==undefined){
    const release=()=>{
     clip.off('end',release,voice);clip.off('playerror',release,voice)
     finish()
    }
    clip.once('end',release,voice);clip.once('playerror',release,voice)
    return
   }
  }
  // A missing recording should never turn into a synthetic notification.
  if(id==='rooster'||id==='thunder'||id==='shipHorn'||id==='gull'){finish();return}
  const source=m.ctx.createBufferSource()
  source.buffer=this.synth.sample(id);source.playbackRate.value=rate
  source.connect(gain);source.onended=finish;source.start()
 }
 private makeBed(id:Sound,point?:Vector3){
  const m=this.mixer!,ctx=m.ctx,route=this.spatial(id,point)
  const gain=ctx.createGain(),fallback=ctx.createGain(),recorded=ctx.createGain()
  gain.gain.value=recorded.gain.value=0
  gain.connect(route.dest);fallback.connect(gain);recorded.connect(gain)
  const musical=id.startsWith('music')
  const mod=musical||id==='shipMotor'||id==='winch'?undefined:this.synth!.bed(id,fallback)
  let voice:number|undefined,speed=1
  return (level:number,rate:number,position?:Vector3)=>{
   const t=ctx.currentTime
   if(position)route.move(position)
   const clip=this.clips.get(id)??(id==='music-explore'?this.clips.get('music'):undefined)
   if(clip&&voice===undefined)voice=this.route(clip,recorded,rate)
   if(clip&&voice!==undefined&&Math.abs(speed-rate)>.015){
    speed+=(rate-speed)*.15;clip.rate(speed,voice)
   }
   const real=!!clip&&voice!==undefined
   smooth(fallback.gain,real?0:id==='river'?.25:1,t);smooth(recorded.gain,real?1:0,t)
   const stopping=level===0&&(id==='engine'||id==='turbo')
   smooth(gain.gain,cues[id].gain*level,t,stopping?.012:musical?.4:id==='river'?.23:.08)
   mod?.(rate,t)
   return real?undefined:fallback
  }
 }
 loop(id:Sound,level:number,rate=1,point?:Vector3){
  if(!this.mixer||this.away)return
  let bed=this.beds.get(id)
  if(!bed){bed=this.makeBed(id,point);this.beds.set(id,bed)}
  return bed(Math.max(0,level),rate,point)
 }
}
