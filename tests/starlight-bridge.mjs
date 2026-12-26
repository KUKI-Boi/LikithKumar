import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:920,height:540},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const shot=name=>page.screenshot({path:join(tmpdir(),'span-'+name+'.png')})
 await page.goto('http://localhost:4193/tests/audio-tour.html?environment')
 await page.locator('#start').click({timeout:60000})
 await page.waitForFunction(()=>!!window.islandTest)
 await page.evaluate(()=>{
  const test=window.islandTest,{g}=test
  test.view=[[-69,15,-117],[-93,4,-93]]
  g.ticker.add(2,()=>{
   if(!test.drive)return
   const {sign,rev}=test.drive
   const p=g.car.position
   const arrived=sign===1?p.x<=-107:p.x>=-77
   const failed=rev!==g.car.revision||p.y<2||g.car.up.y<.5
   const s=g.inputs.state
   s.throttle=arrived||failed?0:.58
   s.brake=!s.throttle
   if(!s.throttle){test.result={arrived,failed,x:p.x,z:p.z};test.drive=null}
  })
 })
 for(const sign of [1,-1]){
  await page.evaluate(sign=>{
   const test=window.islandTest
   const start=sign===1?-69:-108
   test.spawn(start,start,sign===1?Math.PI/4:-3*Math.PI/4)
   test.result=null
   test.drive={sign,rev:test.g.car.revision}
  },sign)
  await page.waitForFunction(()=>window.islandTest.result||Math.abs(window.islandTest.g.car.position.x+93)<3,null,{timeout:90000})
  await shot(sign===1?'crossing':'return')
  await page.waitForFunction(()=>!!window.islandTest.result,null,{timeout:90000})
  const result=await page.evaluate(()=>window.islandTest.result)
  console.log(result)
  assert.ok(result.arrived&&!result.failed)
  if(sign===1)await page.locator('#use-scope').waitFor({timeout:5000})
 }
 await page.keyboard.press('m')
 await page.locator('#atlas').waitFor()
 await shot('chart')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
