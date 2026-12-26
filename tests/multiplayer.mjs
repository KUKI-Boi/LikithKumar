import {createServer} from 'vite'
import {Scene} from 'three'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {spawn} from 'node:child_process'
const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:44189},windowsHide:true})
const vite=await createServer({configFile:false,server:{middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
 const {Multiplayer}=await vite.ssrLoadModule('/src/engine/Multiplayer.ts')
 const {makeTruck}=await vite.ssrLoadModule('/pickup.js')
 globalThis.location=new URL('http://127.0.0.1:44189')
 const colors=[]
 globalThis.document={querySelector:()=>({style:{setProperty:(_,v)=>colors.push(v)}})}
 const sockets=[]
 globalThis.WebSocket=class extends WebSocket{constructor(url){super(url);sockets.push(this)}}
 const first=new WebSocket('ws://127.0.0.1:44189/harbor?island=1')
 await new Promise((resolve,reject)=>{first.onmessage=resolve;first.onerror=reject})
 first.send(JSON.stringify([30,3,20,0,0,0,1]))
 const scene=new Scene(),truck=makeTruck(true)
 truck.name='Original orange pickup'
 scene.add(truck)
 const game={scene,physics:{},events:new EventTarget(),inputs:{mode:'start'},car:{recovery:{},speed:1},ticker:{add(){}}}
 const multi=new Multiplayer(game)
 assert.equal(await multi.ready,true)
 await wait(300)
 assert.deepEqual(colors,['#248bff'])
 assert.equal(scene.children.length,1)
 game.inputs.mode='drive'
 await wait(300)
 assert.equal(multi.peers.size,1)
 first.close()
 await wait(300)
 assert.equal(multi.peers.size,0)
 game.inputs.mode='start'
 await wait(200)
 assert.equal(scene.children.length,1)
 sockets[1].close()
 await wait(3000)
 assert.equal(sockets[2].readyState,1)
 assert.match(sockets[2].url,/paint=1/)
 assert.deepEqual(colors,['#248bff'])
 console.log('PASS: one blue pickup through loading, peer departure, replay and reconnection')
} catch(e){console.error(e);process.exitCode=1}
finally{server.kill();await vite.close();process.exit(process.exitCode||0)}
