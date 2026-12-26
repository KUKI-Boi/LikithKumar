import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:480},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e.message)})
 const origin='http://localhost:4188'
 const button=name=>page.getByRole('button',{name,exact:true})
 async function enter(query,title){
  await page.goto(origin+'/?'+query)
  await page.locator('#start').click({timeout:60000})
  await page.locator('#tour strong').filter({hasText:title}).waitFor()
  console.log(await page.locator('#tour strong').textContent())
 }
 await page.goto(origin+'/portfolio.html')
 assert.equal(await page.locator('#skills article').count(),6)
 assert.equal(await page.locator('#honors article').count(),2)
 await enter('skill=6','Sensor telemetry')
 await page.locator('#bench input').press('Home')
 await page.locator('#bench input').press('End')
 await page.getByText(/ADC 4095/).waitFor()
 await button('Skills').click()
 await page.locator('#bio').filter({hasText:'MQTT'}).waitFor()
 for(let i=0;i<5;i++){
  await button('Next →').click()
  await page.locator('#demoAction').click()
  console.log(await page.locator('#tour strong').textContent())
 }
 await enter('honor=1','Hackathon')
 await page.locator('#demoAction').click()
 await page.getByText('Lower trophy',{exact:true}).waitFor()
 await button('Milestone').click()
 await page.locator('#bio').filter({hasText:'2025'}).waitFor()
 await button('Next →').click()
 await page.locator('#demoAction').click()
 await page.getByText('Stop medal',{exact:true}).waitFor()
 console.log('Medal OK')
 await enter('project=6','TypeBattle')
 await button('Next →').click()
 await page.locator('#bench').filter({hasText:'Battery'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await browser.close()}

