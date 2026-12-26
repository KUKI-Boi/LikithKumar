import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
try{
 const pages=[]
 for(let i=0;i<2;i++){
  const p=await b.newPage({viewport:{width:480,height:320},reducedMotion:'reduce'})
  pages.push(p)
  p.on('pageerror',console.error)
  await p.goto('http://localhost:4193/')
  await p.locator('#start').click({timeout:60000})
  await p.evaluate(async()=>{window.g=(await import('/src/engine/Game.ts')).Game.getInstance()})
  await p.waitForFunction(()=>window.g.climate&&window.g.inputs.mode==='drive',null,{timeout:60000})
  console.log('Joined',await p.evaluate(()=>window.g.climate))
 }
 async function compare(){
  const [a,c]=await Promise.all(pages.map(p=>p.evaluate(()=>{
   const g=window.g
   return {time:g.islandSeconds,hour:g.settings.hour,sky:g.settings.weather,cover:g.uniforms.uCloudCover.value,snow:g.settings.snowAmount}
  })))
  console.log(a,c)
  assert.equal(a.sky,c.sky)
  for(const v of [a,c])assert.ok(Math.abs(v.hour-(16.55+v.time/20)%24)<.15)
  assert.ok(Math.abs(a.time-c.time)<3&&Math.abs(a.cover-c.cover)<.25&&Math.abs(a.snow-c.snow)<.25)
 }
 await compare()
 await pages[0].waitForFunction(()=>g.islandSeconds-g.climate.since<6&&g.islandSeconds-g.climate.since>2,null,{timeout:110000})
 await compare()
 await pages[0].waitForTimeout(11500)
 await compare()
}finally{await b.close()}
