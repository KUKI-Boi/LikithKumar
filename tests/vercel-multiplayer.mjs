import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const url = process.argv[2]
assert.ok(url, 'Pass the deployed site URL')
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
try {
  const players = []
  for(let index=0;index<2;index++){
    const context = await browser.newContext({viewport:{width:640,height:400},reducedMotion:'reduce'})
    const page = await context.newPage()
    const state = { climates:[], peers:[], slots:[] }
    players.push(state)
    page.on('websocket', socket=>{
      if(!socket.url().includes('/harbor?'))return
      socket.on('framereceived', ({payload})=>{
        const packet = JSON.parse(payload)
        if(Array.isArray(packet))state.peers=packet
        if(Number.isInteger(packet.slot))state.slots.push(packet.slot)
        if(packet.climate)state.climates.push(packet.climate)
      })
    })
    await page.goto(url)
    await page.locator('#start').click({timeout:60000})
  }
  const deadline=Date.now()+60000
  while(Date.now()<deadline&&!players.every(player=>player.peers.length&&player.climates.some(climate=>climate.echo!==undefined))){
    await new Promise(resolve=>setTimeout(resolve,250))
  }
  assert.ok(players.every(player=>player.peers.length&&player.climates.length),JSON.stringify(players))
  assert.notEqual(players[0].slots.at(-1),players[1].slots.at(-1))
  const [first,second]=players.map(player=>player.climates.at(-1))
  assert.deepEqual([first.mode,first.previous,first.since],[second.mode,second.previous,second.since])
  console.log('Both Chrome sessions received peer positions and the same weather timeline.',first.mode)
} finally {
  await browser.close()
}
