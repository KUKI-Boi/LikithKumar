export interface Whisper{id:string;flag:string;text:string;x:number;z:number}
export interface Lap{id:string;timeMs:number}
const seed:Whisper[]=[
 {id:'a',flag:'🇮🇳',text:'Welcome to Tide Station!',x:-6,z:33},
 {id:'b',flag:'🇯🇵',text:'Catch the sunset here',x:-6,z:-15},
 {id:'c',flag:'🇬🇧',text:'Try the flight controller',x:9,z:-32},
 {id:'d',flag:'🇧🇷',text:'Spin the motor!',x:-58,z:15},
 {id:'e',flag:'🇦🇺',text:'A little sea air',x:9,z:80}
]
export function allowed(text:string){
 return !!text.trim()&&Array.from(text).length<=30&&!/\b(fuck\w*|shit\w*|bitch|cunt|asshole|nigg[ae]r?|faggot)\b/i.test(text.normalize('NFKC'))
}
function read<T>(key:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
function save(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function clean(rows:unknown){
 const unique=new Map<string,Whisper>()
 if(Array.isArray(rows))for(const p of rows){
  if(!p||typeof p.id!=='string'||typeof p.text!=='string'||!allowed(p.text)||typeof p.flag!=='string'||p.flag.length>8||
   !Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.max(Math.abs(p.x),Math.abs(p.z))>120)continue
  unique.delete(p.id);unique.set(p.id,p)
 }
 return [...unique.values()].slice(-30)
}
function top(rows:unknown):Lap[]{
 return Array.isArray(rows)?rows.filter(p=>typeof p?.id==='string'&&Number.isSafeInteger(p.timeMs)&&p.timeMs>0).sort((a,b)=>a.timeMs-b.timeMs).slice(0,10):[]
}
export class SocialClient{
 private url=import.meta.env.VITE_API_URL?.replace(/\/+$/,'')
 private id=read('tide_visitor',crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'))
 status:'offline'|'online'='offline'
 whispers=clean(read('tide_whispers',seed))
 private day(){return new Date().toISOString().slice(0,10)}
 daily=top(read('tide_daily_'+this.day(),[]))
 readonly ready:Promise<void>
 constructor(){
  save('tide_visitor',this.id)
  this.ready=this.refresh()
 }
 private async request(path:string,body?:unknown){
  if(!this.url||!navigator.onLine){this.status='offline';return}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500)
  try{
   const response=await fetch(this.url+path,{signal:controller.signal,...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
   if(!response.ok)throw Error()
   const result=response.status===204?null:await response.json()
   if(!body&&!Array.isArray(result))throw Error()
   this.status='online'
   return result
  }catch{this.status='offline'}finally{clearTimeout(timer)}
 }
 async refresh(){
  const result=await this.request('/whispers')
  if(Array.isArray(result)){
   this.whispers=clean([...result,...this.whispers.filter(w=>w.id===this.id)])
   save('tide_whispers',this.whispers)
  }
 }
 post(text:string,flag:string,x:number,z:number){
  if(!allowed(text))return
  const w={id:this.id,text:text.trim(),flag,x,z}
  this.whispers=clean([...this.whispers,w]);save('tide_whispers',this.whispers)
  void this.request('/whispers',w)
 }
 async submitRaceTime(timeMs:number){
  const day=this.day(),key='tide_daily_'+day,lap={id:this.id,timeMs}
  this.daily=top([...top(read(key,[])),lap]);save(key,this.daily)
  const result=await this.request('/leaderboard',{...lap,day})
  if(result===undefined)return
  const rows=Array.isArray(result)?result:await this.request('/leaderboard?day='+day)
  if(Array.isArray(rows))this.daily=top(rows)
 }
}
