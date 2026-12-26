import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
const port=44191
const base='http://127.0.0.1:'+port
const server=spawn(process.execPath,['server.cjs'],{windowsHide:true,env:{...process.env,PORT:String(port)}})
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:760}})
 for(let i=0;i<40;i++){
  if(await fetch(base).catch(()=>false))break
  await wait(100)
 }
 const sitemap=await (await fetch(base+'/sitemap.xml')).text()
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
 assert.equal(urls.length,8)
 const origin=new URL(process.env.SITE_URL || 'https://likith-kumar-b-m.vercel.app/').origin
 assert.equal(new Set(urls).size,8)
 assert.ok(urls.every(url=>new URL(url).origin===origin))
 assert.ok((await (await fetch(base+'/robots.txt')).text()).includes(urls[0]+'sitemap.xml'))
 const images=new Set()
 for(const [i,url] of urls.entries()){
  const res=await page.goto(base+new URL(url).pathname)
  assert.equal(res.status(),200)
  const attr=selector=>page.locator(selector).getAttribute('content')
  assert.equal(await attr('[property="og:url"]'),url)
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),url)
  assert.equal(await attr('[property="og:title"]'),await page.title())
  assert.ok(await attr('[name=description]'))
  const graph=JSON.parse(await page.locator('[type="application/ld+json"]').textContent())
  assert.equal(graph['@graph'][1].url,url)
  const image=await attr('[property="og:image"]')
  assert.equal(new URL(image).origin,origin)
  assert.equal(await attr('[name="twitter:card"]'),'summary_large_image')
  assert.equal(await attr('[name="twitter:title"]'),await page.title())
  assert.equal(await attr('[property="og:description"]'),await attr('[name=description]'))
  assert.equal(await attr('[name="twitter:description"]'),await attr('[name=description]'))
  assert.ok(await attr('[property="og:image:alt"]'))
  assert.equal(image,await attr('[name="twitter:image"]'))
  images.add(image)
  const jpg=await fetch(base+new URL(image).pathname)
  assert.equal(jpg.headers.get('content-type'),'image/jpeg')
  const dimensions=await page.evaluate(async data=>{
   const img=new Image()
   img.src='data:image/jpeg;base64,'+data
   await img.decode()
   return [img.width,img.height]
  },Buffer.from(await jpg.arrayBuffer()).toString('base64'))
  assert.deepEqual(dimensions,[1200,630])
  if(i>1){
   assert.equal(await page.locator('h1').count(),1)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   const demo=await (await fetch(base+'/?project='+(i-1))).text()
   assert.ok(demo.includes(image)&&demo.includes('id="island"'))
  }
  console.log('PASS',new URL(url).pathname)
 }
 assert.equal(images.size,8)
}finally{server.kill();await browser?.close()}
