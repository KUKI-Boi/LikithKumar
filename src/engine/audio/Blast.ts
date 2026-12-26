// Bake once at audio unlock so chained detonations only need buffer sources.
export function blast(ctx:AudioContext){
 const hz=ctx.sampleRate
 const buffer=ctx.createBuffer(2,Math.ceil(hz*2.8),hz)
 for(let c=0;c<2;c++){
  const samples=buffer.getChannelData(c)
  let bass=0,mid=0
  for(let i=0;i<samples.length;i++){
   const t=i/hz,n=Math.random()*2-1
   bass+=(n-bass)*(1-Math.exp(-950/hz))
   mid+=(n-mid)*(1-Math.exp(-6700/hz))
   const thump=Math.sin(6.283*(39*t+3.4*(1-Math.exp(-36*t))))
   const boom=.68*thump*Math.exp(-7*t)+4.6*bass*Math.exp(-2.55*t)
   const crack=n*.85*Math.exp(-48*t)+mid*1.45*Math.exp(-5*t)
   samples[i]=(boom+crack)*Math.min(1,t*1400)
  }
  for(let j=0;j<44;j++){
   const start=Math.floor((.23+Math.random()**2*2.18)*hz)
   const f=300+Math.random()**2*3600
   const level=(.035+Math.random()*.15)*(1-start/samples.length)
   for(let k=0;k<.21*hz;k++){
    const t=k/hz
    samples[start+k]+=level*Math.exp(-36*t)*(Math.sin(t*f*6.283)+Math.random()-.5)
   }
  }
  for(let i=0;i<samples.length;i++)samples[i]=Math.tanh(samples[i]*1.38)
 }
 return buffer
}
