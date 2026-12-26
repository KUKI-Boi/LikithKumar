import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:820,height:480},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 await page.goto('http://localhost:4193/tests/audio-tour.html?environment')
 await page.locator('#start').click({timeout:60000})
 await page.waitForFunction(()=>!!window.islandTest,null,{timeout:60000})
 await page.evaluate(()=>{
  const test=window.islandTest
  test.view=[[6,9,83],[6,33,182]]
  test.step=null
  test.g.settings.windDirection=0
 })
 const read=()=>page.evaluate(()=>{
  const g=window.islandTest.g,mesh=g.scene.getObjectByName('Cumulus bank')
  return {time:g.time.elapsed,x:mesh.instanceMatrix.array[12],z:mesh.instanceMatrix.array[14]}
 })
 const shot=name=>page.screenshot({path:join(tmpdir(),'cloud-'+name+'.png')})
 const advance=async seconds=>{
  const start=await read()
  await page.waitForFunction(t=>window.islandTest.g.time.elapsed>=t,start.time+seconds,{timeout:90000})
  return read()
 }
 const a=await advance(1)
 await shot('before')
 const b=await advance(4)
 await shot('after')
 console.log(a,b,errors)
 assert.ok(b.x-a.x>4&&Math.abs(b.z-a.z)<2)
 await page.evaluate(()=>window.islandTest.g.settings.windDirection=90)
 const c=await advance(4)
 assert.ok(c.z-b.z>4&&c.x-b.x<b.x-a.x)
 // Isolate one moving bank over the shore with the normal wind and sun projection.
 await page.evaluate(()=>{
  const t=window.islandTest,g=t.g
  t.view=[[5,36,102],[5,0,85]]
  const mesh=g.scene.getObjectByName('Cumulus bank')
  const m=mesh.instanceMatrix.array
  const dx=5-m[12],dz=80-m[14]+m[13]*.456/.89
  g.ticker.add(10,()=>{
   mesh.count=7
   for(let i=0;i<7;i++){
    m[i*16+12]+=dx
    m[i*16+14]+=dz
   }
   g.cloudShadows.update(g,mesh)
  })
 })
 for(const name of ['land','water']){
  await advance(name==='land'?.5:5)
  const check=await page.evaluate(()=>{
   const g=window.islandTest.g,sh=g.cloudShadows.uniforms
   const tex=sh.uCloudShadow.value.image,light=sh.uCloudLight.value
   const m=g.scene.getObjectByName('Cumulus bank').instanceMatrix.array
   const x=m[12]-light.x*m[13],z=m[14]-light.y*m[13]
   const value=tex.getContext('2d').getImageData(256+x*.8,256+z*.8,1,1).data[0]
   return {x,z,value,strength:light.z}
  })
  console.log(name,check)
  assert.ok(check.strength>.3&&check.value>120)
  assert.ok(name==='land'?check.z<86:check.z>86)
  await shot(name)
 }
 await page.evaluate(()=>window.islandTest.g.settings.hour=23)
 await advance(.1)
 assert.equal(await page.evaluate(()=>window.islandTest.g.cloudShadows.uniforms.uCloudLight.value.z),0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
