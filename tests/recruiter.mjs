import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
for(const [width,height] of [[1440,900],[390,844],[320,568],[768,1024],[844,390],[1024,768]]){
 const touch=width<1024
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
 page.setDefaultTimeout(4000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const hit=locator=>touch?locator.tap():locator.click()
 await page.goto('http://localhost:4188/portfolio.html')
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.locator('canvas').count(),0)
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
 await fit()
 if([1440,390,768].includes(width))await page.screenshot({path:join(tmpdir(),'station-'+width+'.png')})
 for(const id of ['experience','education','skills','honors','contact','projects']){
  if(touch)await hit(page.locator('nav button'))
  await hit(page.locator('nav a[href="#'+id+'"]'))
  assert.equal(new URL(page.url()).hash,'#'+id)
  assert.ok(await page.locator('#'+id+' h2').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('nav').offsetHeight))
 }
 for(const item of await page.locator('summary').all()){
  await hit(item)
  await fit()
  assert.ok(await item.evaluate(el=>el.parentElement.open))
  await hit(item)
 }
 assert.equal(await page.locator('a[href^="/?project="]').count()>=6,true)
 assert.equal(await page.locator('a[href^="/?skill="]').count(),6)
 assert.equal(await page.locator('a[href^="/?honor="]').count(),2)
 assert.equal(await page.locator('a[href^="mailto:"]').count(),2)
 const [download]=await Promise.all([page.waitForEvent('download'),hit(page.locator('[download]'))])
 assert.equal(await download.failure(),null)
 assert.deepEqual(errors,[])
 console.log('PASS',width,height)
 await page.close()
}
}finally{await browser.close()}
