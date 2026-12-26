// Optional asset refresh. Run with a built island served locally and Chrome installed.
import { chromium } from 'playwright-core'
import { build } from 'vite'
import { readFileSync, mkdirSync } from 'node:fs'
import { PROJECTS } from '../src/data/portfolio.ts'
import { profile } from '../src/data/profile.ts'
import { resolve } from 'node:path'

const [{output}]=await build({configFile:false,logLevel:'error',build:{
 write:false,lib:{entry:resolve('src/world/interactive/Exhibits.ts'),name:'Models',formats:['iife']},
 rollupOptions:{external:['three','@dimforge/rapier3d-compat'],output:{globals:{three:'THREE','@dimforge/rapier3d-compat':'Rapier'}}}
}})
const [three]=await build({configFile:false,logLevel:'error',build:{write:false,lib:{entry:resolve('node_modules/three/build/three.module.js'),name:'THREE',formats:['iife']}}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const dir='public/social'
mkdirSync(dir,{recursive:true})
const font=readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64')
const css=`@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font})}
body{margin:0;font:700 24px Manrope;color:#fff8e9;background:radial-gradient(circle at 78% 44%,#41958a,#12454a 48%,#082a32)}
aside{position:fixed;inset:0;z-index:100;display:flex;align-items:flex-start;justify-content:center;flex-direction:column;padding:64px;gap:30px;pointer-events:none}
small{font:800 22px Manrope;letter-spacing:4px;text-transform:uppercase;color:#ffd19d}
strong{max-width:555px;font:800 72px/1.08 Manrope;letter-spacing:-3px}
footer{font:650 25px Manrope;color:#bcf1e9}
canvas,svg{position:absolute;right:0;bottom:0}
svg{width:620px}`
try{
 const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
 async function capture(name){
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:91})
 }
 const label=(top,title,detail)=>`<aside><small>${top}</small><strong>${title}</strong><footer>${detail}</footer></aside>`
 await page.setContent(`<style>${css}</style><canvas></canvas>`)
 await page.addScriptTag({content:three.output[0].code})
 await page.addScriptTag({content:'var Rapier={};'+output[0].code})
 for(const [i,item] of PROJECTS.entries()){
  await page.evaluate(({i,label})=>{
   document.querySelector('aside')?.remove()
   document.body.insertAdjacentHTML('beforeend',label)
   const renderer=window.gl??=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),alpha:true,antialias:true,preserveDrawingBuffer:true})
   renderer.setSize(600,630)
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,600/630,.01,40)
   let frame
   const demo=Models.exhibit({scene,camera:{instance:camera},points:{},uniforms:{uSnowAmount:{value:0},uDaylight:{value:1}},ticker:{add:(_,f)=>frame=f}},'Projects',i,new THREE.Vector3(),0)
   demo.toggle()
   if(i===5)for(const k of 'tide')demo.typeKey(k)
   for(let j=0;j<42;j++)frame(.035)
   const bounds=new THREE.Box3().setFromObject(demo.model),center=bounds.getCenter(new THREE.Vector3())
   camera.position.copy(center).add(new THREE.Vector3(1.05,1.62,5.5))
   camera.lookAt(center)
   const light=new THREE.DirectionalLight(0xffe2bd,3)
   light.position.set(-3,5,4)
   scene.add(light,new THREE.HemisphereLight(0xe6ffff,0xbbceff,1.7))
   renderer.render(scene,camera)
  },{i,label:label('Tide Station  /  0'+(i+1),item.title,profile.name+' · '+item.tags[0])})
  await capture(item.url.split('/').pop().toLowerCase())
 }
 await page.setContent(`<style>${css}body{background:linear-gradient(125deg,#c1ede2,#ffedc7)}strong,footer,small{color:#103e43}</style>${readFileSync('scripts/coast.svg','utf8')}${label('Tide Station',profile.name,'Electrical engineering · Bengaluru')}</body>`)
 await capture('profile')
 const island=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
 await island.routeWebSocket('**/*',ws=>ws.close())
 await island.goto(process.env.PREVIEW_ORIGIN||'http://localhost:4188/')
 await island.locator('#start').click({timeout:60000})
 await island.waitForSelector('body:not(.arriving):not(.gated)',{timeout:60000})
 await island.addStyleTag({content:`body>:not(#island){display:none!important}#island:after{content:'Tide Station   /   Likith Kumar B M';position:fixed;inset:0;display:flex;align-items:flex-end;padding:38px 56px;background:linear-gradient(transparent 67%,#062831db);color:white;font:800 38px system-ui;letter-spacing:-1px}`})
 await island.screenshot({path:dir+'/island.jpg',type:'jpeg',quality:91})
}finally{await browser.close()}

