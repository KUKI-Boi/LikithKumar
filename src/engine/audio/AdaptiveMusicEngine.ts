import type {AudioManager} from './AudioManager'
const stems=['music-explore','music-night','music-race'] as const
const names=['explore-day','explore-night','race']
const chords=[[146.83,220,277.18,329.63],[123.47,185,220,293.66],[98,196,246.94,369.99],[110,164.81,246.94,329.63]]
export class AdaptiveMusicEngine{
 state=names[0]
 private next=0
 private beat=0
 constructor(private audio:AudioManager){}
 update(day:number,race:boolean){
  const ctx=this.audio.mixer!.ctx
  const index=race?2:day<.25?1:0
  this.state=names[index]
  const tracks=stems.map((id,i)=>this.audio.loop(id,Number(i===index)))
  // All three arrangements share the same transport, even during a crossfade.
  const now=ctx.currentTime
  if(this.next<now)this.next=now+.012
  while(this.next<now+.15){
   const t=this.next,k=this.beat%16,chord=chords[Math.floor(this.beat/16)%4]
   const note=(track:number,f:number,v:number,d:number,type:OscillatorType='sine',end=f)=>{
    const dest=tracks[track]
    if(!dest)return
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type=type;osc.frequency.value=f;osc.frequency.exponentialRampToValueAtTime(end,t+d)
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(v,t+.018)
    gain.gain.exponentialRampToValueAtTime(.0001,t+d)
    osc.connect(gain).connect(dest);osc.start(t);osc.stop(t+d+.01)
   }
   if(!k)for(const f of chord){
    note(0,f,.32,5.8,'triangle');note(0,f*2.004,.1,1.3)
    note(1,f*.5,.23,7)
   }
   if(k%4===0){note(0,113,.24,.31,'sine',53);note(2,137,.56,.34,'sine',42)}
   if(k===2||k===11){note(1,chord[k%4]*2,.31,2.8);note(1,chord[k%4]*4,.08,.92)}
   if(k%2===0)note(2,chord[0]/2,.43,.47,'triangle')
   note(2,chord[k%4]*2,.145,.27,'triangle')
   if(k%4===2)note(2,3100,.06,.09,'triangle',940)
   this.beat++;this.next+=.2
  }
 }
}
