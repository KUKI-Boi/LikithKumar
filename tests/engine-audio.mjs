import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:640,height:480},reducedMotion:'reduce'})
await p.goto('http://localhost:4193/tests/audio-tour.html?engine')
await p.locator('#start').click({timeout:60000})
await p.waitForFunction(()=>!!window.measure)
const sample=async()=>{await p.waitForTimeout(450);const result=await p.evaluate(()=>window.measure());console.log(result);return result}
assert.ok((await sample()).peak<.0001)
await p.keyboard.down('w')
await p.waitForFunction(()=>window.measure().speed>2)
await p.keyboard.up('w')
assert.ok((await sample()).peak>.0001)
await p.keyboard.down('b')
await p.waitForFunction(()=>window.measure().speed<.12)
await p.keyboard.up('b')
assert.ok((await sample()).peak<.0001)
}finally{await browser.close()}
