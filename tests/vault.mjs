import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1100,height:750},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://localhost:4188/portfolio.html#honors')
 await page.locator('#honors a[href="/vault.html"]').click()
 assert.equal(await page.locator('.card').count(),15)
 await page.locator('.card').first().click()
 for(let i=1;i<=15;i++){
  await page.locator('#paper img').evaluate(img=>img.decode())
  const href=await page.locator('#source').getAttribute('href')
  assert.equal(href,'/credentials/'+String(i).padStart(2,'0')+'.pdf')
  const file=await page.request.get(new URL(href,page.url()).href)
  assert.equal((await file.body()).subarray(0,5).toString(),'%PDF-')
  await page.keyboard.press('ArrowRight')
 }
 await page.keyboard.press('Escape')
 await page.screenshot({path:join(tmpdir(),'vault-grid.png')})
 await page.setViewportSize({width:375,height:760})
 await page.getByRole('button',{name:'Awards',exact:true}).tap()
 assert.equal(await page.locator('.card').count(),2)
 await page.locator('.card').first().tap()
 await page.locator('#paper img').evaluate(img=>img.decode())
 await page.screenshot({path:join(tmpdir(),'vault-view.png')})
 await page.locator('#zoom').tap()
 assert.ok(await page.locator('#paper').evaluate(el=>el.scrollWidth>el.clientWidth))
 await page.locator('#close').tap()
 await page.getByRole('button',{name:'All',exact:true}).tap()
 await page.locator('input').fill('NPTEL')
 assert.equal(await page.locator('.card').count(),1)
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('All 15 credentials, search, zoom, filters, keyboard and mobile viewer passed')
}finally{await browser.close()}
