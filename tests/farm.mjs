import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:960,height:560},
   isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await page.goto('http://localhost:4193/tests/audio-tour.html?environment')
  const start=page.locator('#start')
  await start.waitFor({timeout:60000})
  if(mobile)await start.tap({timeout:60000})
  else await start.click({timeout:60000})
  await page.waitForFunction(()=>!!window.islandTest)
  await page.evaluate(()=>{
   const {spawn,g}=window.islandTest
   spawn(-28,-33)
   g.settings.hour=15.6
  })
  const frame=async(t,view)=>{
   return page.evaluate(async ([t,view])=>{
    const test=window.islandTest,{g}=test
    test.view=view
    g.time.elapsed=t
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const get=name=>g.scene.getObjectByName(name)
    const keeper=get('Chicken keeper'),gardener=get('Market gardener')
    return {near:keeper.visible&&gardener.visible&&get('Hen').visible,
     feeding:keeper.children[0].rotation.x,watering:get('Watering can').rotation.x,
     wave:keeper.children[1].rotation.x,quality:g.settings.quality}
   },[t,view])
  }
  const far=await frame(0,null)
  const overview=mobile?[[-26,24,-15],[-29,4,-42]]:[[-23,17,-22],[-29,4,-42]]
  const work=await frame(1.8,overview)
  assert.ok(work.near&&work.feeding<far.feeding-.6&&work.watering>far.watering+.5)
  const shot=name=>page.screenshot({path:join(tmpdir(),'farm-'+(mobile?'phone':'desktop')+'-'+name+'.png')})
  await shot('overview')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.islandTest.g.car.position.z< -39,null,{timeout:30000})
  await page.keyboard.up('w')
  const close=await frame(2,[[-27,7,-36],[-29,4.6,-45]])
  assert.ok(close.wave< -1)
  await shot('keeper')
  await frame(2.4,[[-18,7,-33],[-22,4,-38]])
  await shot('garden')
  await page.evaluate(()=>window.islandTest.spawn(6,82))
  assert.ok(!(await frame(3,[[3,12,98],[6,3,80]])).near)
  assert.deepEqual(errors,[])
  console.log('PASS',work.quality,'farm animations, pickup access and distance culling')
  await page.close()
 }
}finally{await browser.close()}
