import {blast} from './Blast'
import type {Sound} from '../../data/audioManifest'
import {smooth} from './AudioMixer'

// Each layered one-shot becomes one reusable buffer and consumes one voice.
export class ProceduralAudioSynth{
 private cache=new Map<Sound,AudioBuffer>()
 private noise:AudioBuffer
 constructor(private ctx:AudioContext){
  this.noise=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate)
  for(let i=0;i<2;i++){
   const data=this.noise.getChannelData(i)
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
  }
  this.cache.set('crateExploded',blast(ctx))
 }
 sample(id:Sound){
  const cached=this.cache.get(id)
  if(cached)return cached
  const hz=24000,data=new Float32Array(hz*2)
  let used=0
  function layer(f:number,len:number,gain=.55,delay=0,end=f,noise=false){
   const start=Math.round(delay*hz),n=Math.min(data.length-start,Math.round(len*hz))
   let phase=0,lp=0
   for(let i=0;i<n;i++){
    const k=i/n,pitch=f+(end-f)*(1-(1-k)**3)
    phase+=6.283185*pitch/hz
    if(noise)lp+=(Math.random()*2-1-lp)*Math.min(.98,6.28*pitch/hz)
    data[start+i]+=gain*Math.min(1,i/70)*(1-k)**3*(noise?lp:Math.sin(phase))
   }
   used=Math.max(used,start+n)
  }
  const hiss=(f:number,len:number,g=.5,d=0,end=f)=>layer(f,len,g,d,end,true)
  const chord=(notes:number[],len=.8,step=.085)=>notes.forEach((f,i)=>layer(f,len,.43,step*i))
  switch(id){
   case 'stamp':layer(261.63,.49);layer(1046,.13,.22);hiss(1800,.24,.41);break
   case 'truck':for(const d of [0,.105]){layer(126,.37,.68,d,48);hiss(740,.34,.55,d);layer(520,.11,.18,d+.18,830)}break
   case 'reveal':chord([392,587,784],1.6,.07);break
   case 'pop':layer(380,.14,.62,0,605);hiss(1200,.084);break
   case 'plank':case 'wood':case 'block':{
    const f=id==='plank'?150:id==='wood'?213:126
    layer(f,.23,.7,0,f*.75);layer(f*2.67,.12,.36);hiss(2450,.08,.46);break
   }
   case 'pin':for(let i=0;i<3;i++){layer(824+i*286,.14,.45,i*.044);hiss(3600,.1,.54,i*.044)}break
   case 'cargoClunk':chord([106,218,497,843],.28,.003);hiss(2100,.065);break
   case 'metal':chord([603,1011,1874],.64,.006);hiss(4000,.079);break
   case 'landing':case 'stone':case 'collision':
    layer(112,.42,.68,0,38);hiss(520,.43,.9)
    if(id==='landing')layer(255,.24,.17,.085,102)
    break
   case 'suspension':layer(171,.26,.43,0,307);hiss(450,.22);break
   case 'cluck':for(const d of [0,.14,.42]){layer(670,.104,.68,d,340);hiss(980,.071,.23,d)}break
   case 'quack':for(const d of [0,.34]){
    for(const h of [1,2,3,4,5])layer(365*h,.21,.57/Math.sqrt(h),d,212*h)
    hiss(1290,.19,.45,d,740)
   }break
   case 'bird':for(const d of [0,.124,.29])layer(1900+d*1400,.145,.48,d,3120);break
   case 'honk':chord([349,441],.57,.003);break
   case 'uiClick':layer(645,.095,.58,0,290);break
   case 'inspect':layer(800,.078);hiss(2850,.39,.58,0,430);break
   case 'mapOpen':case 'mapClose':hiss(3700,id==='mapOpen'?.54:.25,.67,0,460);hiss(2100,.23,.39,.082);layer(312,.1,.24);break
   case 'travel':hiss(530,.8,.9,0,5800);layer(276,.61,.21,0,950);break
   case 'jump':case 'hydraulicsUsed':layer(198,.23,.55,0,79);hiss(4100,.27);break
   case 'boostStart':case 'boostEnd':hiss(id==='boostStart'?600:4400,.76,.81,0,id==='boostStart'?4400:500);break
   case 'waterSplash':hiss(3800,1,.88);hiss(800,.65,.76,.12);break
   case 'raceCountdown':layer(440,.35);break
   case 'raceGo':layer(880,.62);break
   case 'raceCheckpoint':layer(523.25,.59);layer(1046.5,.31,.16);break
   case 'wrongWay':layer(220,.42,.55,0,112);break
   case 'pinReset':chord([330,440],.28);break
   case 'bowlingStrike':hiss(2800,.36);chord([392,494,587,784]);break
   case 'raceFinished':chord([523,659,784,1047]);break
   case 'stuntFlip':chord([659,988,1318,1976],.79,.06);break
   case 'achievementUnlocked':chord([440,554,659,880,1318],1.35,.095);break
   case 'skinChanged':hiss(6800,.54,.75);hiss(5100,.32,.5,.18);break
   case 'whisperPosted':layer(310,.21,.66,0,135);hiss(680,.13);break
   default:layer(310,.17)
  }
  const buffer=this.ctx.createBuffer(1,used,hz)
  buffer.getChannelData(0).set(data.subarray(0,used))
  this.cache.set(id,buffer)
  return buffer
 }
 bed(id:Sound,output:AudioNode){
  const ctx=this.ctx,f=ctx.createBiquadFilter(),amp=ctx.createGain()
  const freqs:Partial<Record<Sound,number>>={engine:175,turbo:1350,skid:2300,grass:760,gravel:1680,asphalt:460,ice:3250,spray:4800,river:1650,surf:600,aurora:1150,wind:440,rain:5900,snow:920,air:1060,roof:2750,flag:800,parchment:900}
  const cutoff=freqs[id]??6000
  f.type=['skid','snow','ice','parchment','air'].includes(id)?'bandpass':'lowpass'
  f.Q.value=id==='skid'?5:.68
  f.connect(amp).connect(output)
  const pitches:Partial<Record<Sound,number[]>>={engine:[48,96],turbo:[680],lab:[147,220],lamp:[110,220],crickets:[3810,3850],skid:[1230]}
  const voices=(pitches[id]??[]).map(hz=>{
   const osc=ctx.createOscillator()
   osc.type=hz===96?'sawtooth':hz===48?'triangle':'sine'
   osc.frequency.value=hz
   if(id==='crickets'){
    const pan=ctx.createStereoPanner()
    pan.pan.value=hz===3810?-.74:.74
    osc.connect(pan).connect(f)
   }else osc.connect(f)
   osc.start()
   return {osc,hz}
  })
  if(!voices.length||id==='skid'||id==='turbo'){
   const src=ctx.createBufferSource()
   src.buffer=this.noise;src.loop=true;src.connect(f);src.start(0,Math.random()*3)
  }
  const pulse:Partial<Record<Sound,number>>={aurora:.105,crickets:14,surf:.13,roof:11,lab:.45,flag:6,ice:31,gravel:24}
  if(pulse[id]){
   const lfo=ctx.createOscillator(),depth=ctx.createGain()
   lfo.frequency.value=pulse[id]!
   depth.gain.value=id==='crickets'?.49:.28
   amp.gain.value=.5;lfo.connect(depth).connect(amp.gain);lfo.start()
  }
  return (rate:number,t:number)=>{
   smooth(f.frequency,Math.min(18000,cutoff*rate),t)
   for(const {osc,hz} of voices)smooth(osc.frequency,hz*rate,t,.055)
  }
 }
}
