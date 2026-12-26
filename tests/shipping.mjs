import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:760,height:520},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://localhost:4193/tests/audio-tour.html?shipping')
 await page.locator('#start').click({timeout:60000})
 await page.locator('pre').waitFor({state:'hidden'})
 const seek=async time=>{
  await page.evaluate(t=>new Promise(resolve=>{
   window.harborTime=t
   requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))
  }),time)
 }
 const sample=async()=>{
  await page.waitForTimeout(300)
  const sound=await page.evaluate(()=>window.harborSound())
  console.log({...sound,birds:sound.birds.length})
  return sound
 }
 await seek(3.9)
 const approach=await sample()
 assert.deepEqual(approach.loaded,['loaded','loaded','loaded'])
 assert.ok(approach.peak>0)
 await seek(4.05)
 assert.equal((await sample()).horns,1)
 await seek(11.95)
 await seek(12.05)
 assert.equal((await sample()).clunks,1)
 await seek(16.55)
 await seek(16.65)
 assert.equal((await sample()).clunks,2)
 await seek(35.5)
 await seek(35.65)
 assert.equal((await sample()).horns,2)
 await page.evaluate(()=>window.harborSpawn(7,19))
 await seek(36)
 assert.equal((await sample()).peak,0)
 await seek(81.95)
 await seek(82.05)
 assert.equal((await sample()).horns,2)
 await page.evaluate(()=>window.harborSpawn(6,87))
 for(const time of [6,14,35,41,101,118,128]){
  await seek(time)
  await page.screenshot({path:join(tmpdir(),'shipping-'+time+'.png')})
 }
 assert.deepEqual(errors,[])
 console.log('Both vessel cycles rendered',tmpdir())
 // The ship is offshore at 51s, leaving only gulls on the harbor bus.
 await page.goto('http://localhost:4193/tests/audio-tour.html?gulls')
 await page.locator('#start').click({timeout:60000})
 await page.locator('pre').waitFor({state:'hidden'})
 await page.evaluate(()=>window.harborSpawn(7,19))
 await seek(51)
 await page.evaluate(()=>window.harborSpawn(6,87))
 await seek(51.1)
 const before=await sample()
 assert.equal(before.gull,'loaded')
 assert.equal(before.birds.length,5)
 await page.waitForTimeout(4100)
 await seek(52)
 const near=await sample()
 assert.ok(near.calls>0&&near.peak>.001)
 assert.ok(near.birds.every(([x],i)=>x!==before.birds[i][0]))
 assert.ok(near.birds.some((bird,i)=>bird[3]!==before.birds[i][3]))
 await page.screenshot({path:join(tmpdir(),'harbor-gulls.png')})
 await page.evaluate(()=>window.harborSpawn(7,19))
 await seek(53)
 assert.equal((await sample()).peak,0)
 await seek(75)
 const far=await sample()
 assert.equal(far.calls,near.calls)
 assert.equal(far.peak,0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
