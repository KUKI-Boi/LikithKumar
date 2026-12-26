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
 await page.goto('http://localhost:4188/portfolio.html')
 await page.getByText('Choose a recruiter tour').tap()
 for(const key of ['electrical','software','embedded'])assert.equal(await page.locator('details a[href="/?tour='+key+'"]').count(),1)
 await page.locator('details a[href="/?tour=software"]').tap()
 await page.locator('#start').tap()
 await step(1)
 const focus=page.locator('#journey select')
 assert.equal(await focus.inputValue(),'software')
 await btn('Pause').tap()
 for(const [key,count] of [['software',6],['embedded',5],['electrical',6]]){
  await focus.selectOption(key)
  await step(1)
  await btn('View certificates').tap()
  const vault=page.frameLocator('#tourVault iframe')
  const ids={software:['03','04','09','10','15'],embedded:['06','02','05'],electrical:['13','02','08','07']}[key]
  await vault.locator('.card').first().waitFor()
  assert.equal(await vault.locator('.card').count(),ids.length)
  for(const [i,id] of ids.entries()){
   await vault.locator('.card').nth(i).tap()
   assert.equal(await vault.locator('#source').getAttribute('href'),'/credentials/'+id+'.pdf')
   await vault.locator('#close').tap()
  }
  await btn('Back to tour').tap()
  await step(1)
  assert.ok(await btn('Resume').isVisible())
  for(let n=2;n<=count;n++){await btn('Next').tap();await step(n)}
  assert.ok(await btn('Finish').isVisible())
 }
 await btn('Finish').tap()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
