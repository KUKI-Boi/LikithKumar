import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(const mobile of [true,false]){
  const view=mobile?'phone':'desktop'
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:960,height:540},
   isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text().slice(0,550))})
  page.on('response',r=>{if(r.status()>=400)console.log(r.url(),r.status())})
  await page.goto('http://localhost:4193/tests/audio-tour.html?environment')
  const activate=async selector=>mobile?page.locator(selector).tap({timeout:60000}):page.locator(selector).click({timeout:60000})
  await activate('#start')
  console.log(view,'entered',await page.locator('body').getAttribute('class'),errors)
  await page.waitForFunction(()=>!!window.islandTest,null,{timeout:60000})
  const step=async (name,place,eye,target,clock,hour,weather='Clear')=>{
   const result=await page.evaluate(async ([place,eye,target,clock,hour,weather])=>{
    const test=window.islandTest,{g,spawn}=test
    if(place)spawn(...place)
    g.time.elapsed=clock
    Object.assign(g.settings,{hour,weather})
    test.step=12
    test.view=[eye,target]
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const obj=name=>g.scene.getObjectByName(name)
    const ship=obj('Container feeder')
    return {q:g.settings.quality,frames:g.renderer.frames,
     gl:g.renderer.instance.getContext().getError(),coils:obj('Suspension coils').count,
     nav:ship.getObjectByName('Navigation lights').visible,
     workers:g.scene.children.filter(o=>o.name==='Dock worker'&&o.visible).length,
     phase:obj('Projects vent').rotation.z,door:obj('Projects door').position.x,
     wake:g.uniforms.uBoat.value.lengthSq(),speed:g.uniforms.uBoat.value.w,
     reflection:obj('Reflection of Container feeder').visible,
     clouds:obj('Cumulus bank').count,wet:obj('Rain pools').visible,
     calls:g.renderer.calls,ratio:g.renderer.instance.getPixelRatio()}
   },[place,eye,target,clock,hour,weather])
   console.log(view,name,result)
   assert.equal(result.gl,0)
   await page.screenshot({path:join(tmpdir(),view+'-'+name+'.png')})
   return result
  }
  if(mobile){
   const input=await page.context().newCDPSession(page)
   const drag=(type,y)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:80,y}]:[]})
   await drag('touchStart',620)
   await drag('touchMove',530)
   await page.waitForFunction(()=>window.islandTest.g.inputs.state.throttle>.85&&window.islandTest.g.car.speed>.5)
   await drag('touchEnd')
   await page.waitForFunction(()=>window.islandTest.g.inputs.state.throttle===0)
  }
  if(!await page.locator('#options').isVisible())await activate('#menuButton')
  await activate('#options')
  await page.locator('#pickup-paint').fill('#16a5ce')
  await page.locator('#pickup-paint').dispatchEvent('change')
  assert.equal(await page.evaluate(()=>localStorage.getItem('tide-paint')),'#16a5ce')
  assert.equal(await page.locator('.options').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
  await activate('[aria-label="Close options"]')
  if(await page.locator('#menuButton').getAttribute('aria-expanded')==='true')await activate('#menuButton')
  const port=await step('port',[6,83],[20,13,112],[9,3,87],5,22)
  assert.ok(port.nav&&port.workers===2&&port.reflection&&port.speed!==0)
  if(mobile)assert.ok(port.q==='Low'&&port.ratio<=1.25)
  const dock=await step('cargo',null,[2,8,94],[11,4,86],15,15)
  assert.ok(!dock.nav&&dock.speed===0&&dock.coils===4)
  const closed=await step('gallery',[0,-22],[4,8,-18],[0,5,-36],21,14)
  const open=await step('rain',[0,-30],[3,7,-19],[0,4,-36],23,14,'Rain')
  assert.ok(open.door<closed.door-1&&open.phase!==closed.phase&&open.wet)
  const sky=await step('sky',[6,20],[0,5,18],[0,18,-30],45,17)
  assert.ok(sky.clouds>0&&sky.frames>port.frames)
  await step('stars',null,[0,5,18],[0,23,-30],59,23)
  await step('bridge',[0,4],[15,9,11],[0,1,0],68,13)
  for(const [zone,x,z] of [['Projects',0,-36],['Contact',-29,47],['Lab',-48,10]]){
   const info=await page.evaluate(async ({zone,x,z})=>{
    const {g,spawn}=window.islandTest
    spawn(x,z+5)
    window.islandTest.step=1
    const entry=g.points.entrances.find(e=>e.zone===zone)
    g.points.inspect(entry)
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const scene=g.scene
    const light=scene.getObjectByName('Gallery fill')
    return [light.position.x,light.intensity,scene.getObjectByName(zone+' door').position.x]
   },{zone,x,z})
   assert.ok(info[0]===x&&info[1]>0&&info[2]<x-2)
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
