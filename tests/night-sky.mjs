import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:process.env.MOBILE?{width:375,height:760}:{width:680,height:420},hasTouch:!!process.env.MOBILE,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,250))}})
 // Modify only the Vite response inside this isolated browser.
 await page.route('**/NightSky.ts*',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('new NightEvents()', 'new NightEvents(()=>0)')
   .replace('return { uStreaks:', 'window.skyTest={game,events,streaks}; return { uStreaks:')
  await route.fulfill({response,body})
 })
 await page.goto(process.env.TEST_ORIGIN||'http://localhost:4193/')
 await page.locator('#start').click({timeout:60000})
 await page.waitForSelector('body:not(.arriving):not(.gated)')
 await page.evaluate(()=>{
  const {game,events}=window.skyTest
  Object.assign(game.settings,{hour:23,autoCycle:false,autoWeather:false,weather:'Clear'})
  events.update(.01,23,0)
  events.time=22
 })
 const watch=page.locator('#watchSky')
 if(process.env.MOBILE)await watch.tap({timeout:10000})
 else await watch.click({timeout:10000})
 await page.waitForFunction(()=>window.skyTest.game.achievements.value('skywatcher')===1)
 await page.waitForFunction(()=>window.skyTest.streaks.some(s=>s.w>.85))
 await page.screenshot({path:join(tmpdir(),'night-check.png')})
 console.log('Skywatcher and meteor',await page.evaluate(()=>window.skyTest.game.uniforms.uAurora.value))
 await page.keyboard.down('w')
 await page.waitForFunction(()=>!window.skyTest.game.camera.lookingUp)
 await page.keyboard.up('w')
 await page.evaluate(()=>window.skyTest.game.settings.hour=12)
 await page.waitForFunction(()=>window.skyTest.game.uniforms.uAurora.value===0)
 assert.equal(await page.locator('#watchSky').isVisible(),false)
 assert.deepEqual(errors.filter(e=>!e.includes('WebSocket')),[])
 console.log('Driving and daylight restored')
}finally{await browser.close()}



