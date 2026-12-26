import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:900,height:540}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,450));errors.push(m.text())}})
 await page.goto('http://localhost:4193/tests/audio-tour.html?environment')
 await page.locator('#start').click({timeout:60000})
 await page.waitForFunction(()=>!!window.islandTest)
 async function scene(label,step,settings={},pos,view,time){
  const result=await page.evaluate(async args=>{
   const {g,spawn}=window.islandTest
   Object.assign(g.settings,args.settings)
   if(args.pos)spawn(...args.pos)
   if(args.view)window.islandTest.view=args.view
   if(args.time!==undefined)g.time.elapsed=args.time
   window.islandTest.step=args.step
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
   const obj=name=>g.scene.getObjectByName(name)
   return {
    leaves:obj('Autumn leaves').count,season:g.scene.children.find(n=>n.visible&&n.name.endsWith(' festival'))?.name,
    drops:!document.querySelector('.rain-lens').hidden,pools:obj('Rain pools').visible,
    bow:obj('After rain').visible,snow:g.uniforms.uSnowAmount.value,flash:obj('Island flash').intensity,
    burst:obj('Festival confetti').visible}
  },{step,settings,pos,view,time})
  console.log(label,result)
  await page.screenshot({path:join(tmpdir(),'env-'+label+'.png')})
  return result
 }
 const autumn=await scene('autumn',4,{season:'Autumn'},[-28,59],[[-32,19,85],[-37,6,66]],1)
 assert.ok(autumn.leaves>0&&autumn.season==='Autumn festival')
 const rain=await scene('rain',12,{weather:'Rain',season:'Summer'},[0,-28],[[6,8,-20],[0,4,-35]])
 assert.ok(rain.drops&&rain.pools&&rain.flash>1)
 await scene('puddle',1)
 const bow=await scene('bow',12,{weather:'Clear',season:'Spring'},[7,19],[[7,8,39],[7,7,3]])
 assert.ok(bow.bow&&!bow.drops)
 const snow=await scene('snow',12,{weather:'Snow',season:'Winter'},[7,19],[[12,7,24],[7,3.5,19]])
 assert.ok(snow.snow>.9&&snow.season==='Winter festival'&&!snow.bow&&!snow.pools)
 const festive=await scene('festival',.6,{},[1,39],[[3,8,51],[1,5,39]],17)
 assert.ok(festive.burst)
 const offshore=[[-99,18,-93],[-110,2,-110]]
 await scene('islet-snow',2,{hour:22},[-110,-107],offshore)
 await scene('islet-day',20,{hour:12,weather:'Clear'},null,offshore)
 await page.keyboard.press('m')
 await page.locator('#atlas').waitFor()
 await page.screenshot({path:join(tmpdir(),'env-map.png')})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
