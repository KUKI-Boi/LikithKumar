import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 page.setDefaultTimeout(45000)
 const btn=name=>page.getByRole('button',{name,exact:true})
 const step=async n=>{
  await page.locator('#journey small').filter({hasText:' / '+n+' of '}).waitFor({timeout:18000})
  console.log(n,await page.locator('#journey h2').textContent())
  assert.ok(await page.locator('#journey').evaluate(e=>e.scrollWidth<=e.clientWidth))
 }
 await page.goto('http://localhost:4188/')
 await btn('Guided island tour').tap()
 await step(1)
 await step(2)
 await btn('Pause').tap()
 await btn('Previous').tap()
 await step(1)
 await btn('Resume').tap()
 await btn('Pause').tap()
 for(let n=2;n<=11;n++){await btn('Next').tap();await step(n)}
 await btn('Finish').tap()
 await btn('Menu').tap()
 await btn('Guided tour').tap()
 await step(1)
 await page.keyboard.press('Escape')
 await page.locator('#journey').waitFor({state:'hidden'})
 await page.goto('http://localhost:4188/portfolio.html')
 await page.getByRole('link',{name:/Guided tour/}).click()
 await page.locator('#start').click()
 await step(1)
 await btn('Exit tour').click()
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await browser.close()}
