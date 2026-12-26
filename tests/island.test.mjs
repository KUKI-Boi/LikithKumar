import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Scene } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

// Run the actual procedural constructors in memory without creating a canvas.
await RAPIER.init()
const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }
})
const load = path => vite.ssrLoadModule('/src/world/' + path + '.ts')
const math = await load('terrain/TerrainMath')
const { Terrain } = await load('terrain/Terrain')
const { WaterFoam } = await load('water/WaterFoam')
const { Bridge } = await load('structures/Bridge')
const { Harbor } = await load('structures/Harbor')
const { CoastalPier } = await load('structures/CoastalPier')
const { PathProps } = await load('structures/PathProps')
const { Grass } = await load('nature/Grass')
const { Trees } = await load('nature/Trees')
const { Ticker } = await vite.ssrLoadModule('/src/engine/Ticker.ts')

const world = new RAPIER.World({x:0, y:-9.81, z:0})
after(async () => {
  world.free()
  await vite.close()
})
const {EventBus}=await vite.ssrLoadModule('/src/engine/EventBus.ts')
const game = {
  bus:new EventBus(),
  physics:{world}, ticker:new Ticker({dt:1/60}), scene:new Scene(),
  settings:{quality:'High'}, uniforms:{uDaylight:{value:1},uTime:{value:0}}
}
game.terrain = new Terrain(game)
game.foam = new WaterFoam(game)
new Bridge(game)
const {starlightBridge}=await load('structures/StarlightBridge')
starlightBridge(game)
new Harbor(game)
new CoastalPier(game)
new PathProps(game)
const trees = new Trees(game)
const grass = new Grass(game).mesh
world.step()

function checkHeight(x,z) {
  const ray = new RAPIER.Ray({x,y:20,z},{x:0,y:-1,z:0})
  const hit = world.castRay(ray,30,true)
  assert.ok(hit, 'Missing collider at ' + [x,z])
  const error = Math.abs(20-hit.toi-math.getDriveableHeight(x,z))
  assert.ok(error < .001, 'Height mismatch of ' + error + ' at ' + [x,z])
}

test('plateau centers, bridge banks and arch align with the physics surface', () => {
  for (const p of math.plateaus) {
    assert.ok(Math.abs(math.getTerrainHeight(p.x,p.z)-p.height)<.001)
    checkHeight(p.x,p.z)
  }
  for (const z of [-9,9]) {
    for (let i=-32;i<=32;i++) assert.ok(Math.abs(math.getTerrainHeight(i/10,z)-2.6)<.001)
  }
  assert.equal(math.getRiverSDF(0,0),-6.5)
  assert.ok(Math.abs(math.getDriveableHeight(0,0)-4.8)<.001)
  for (const x of [-2.5,0,2.5]) for (let i=-400;i<=400;i++) checkHeight(x,i/40)
})

test('telescope landing is solid and separated from the mainland by open water',async()=>{
 const {lookout:{x,z}}=await load('structures/LookoutSite')
 for(const dx of [-2,0,2])for(const dz of [-2,0,2]){
  assert.ok(math.getTerrainHeight(x+dx,z+dz)>2)
  checkHeight(x+dx,z+dz)
 }
 for(let i=0;i<32;i++){
  const angle=i*Math.PI/16
  assert.ok(math.getTerrainHeight(x+16*Math.cos(angle),z-2+16*Math.sin(angle))<0)
 }
})

test('Starlight crossing follows the wheel surface between both banks',()=>{
 for(let i=-107;i<=-79;i+=.25){
  for(const side of [-1.2,0,1.2])checkHeight(i+side,i-side)
 }
})

test('pier, jetties and all stepping stones support the marker', () => {
  for (const {x,z} of math.steppingStones) checkHeight(x,z)
  for (const x of [-5,6,14.5]) {
    for (let i=830;i<=(x===6 ? 970 : 914);i++) checkHeight(x,i/10)
  }
})

test('every grass root is on dry gentle ground, away from paths and decking', () => {
  assert.equal(grass.count,50000)
  const matrix = grass.instanceMatrix.array
  for (let i=0; i<grass.count; i++) {
    const k=i*16+12
    const x=matrix[k],y=matrix[k+1],z=matrix[k+2]
    assert.ok(y>1.1 && Math.abs(y-math.getTerrainHeight(x,z))<.001)
    assert.ok(!math.getBridgeMask(x,z).onBridge && math.getPathSDF(x,z)>0)
    assert.ok(math.getSurfaceWeights(x,z).grass>.55 && math.getTerrainNormal(x,z).y>.87)
  }
  game.settings.quality = 'Low'
  game.ticker.tick(0)
  assert.equal(grass.count,16000)
})

test('tree bases clear the river, paths, bridge approaches and reserved zones', () => {
  assert.ok(trees.positions.length>0)
  for (const {x,z} of trees.positions) {
    assert.ok(!math.isClearing(x,z) && math.getPathSDF(x,z)>=2.8)
    assert.ok(math.getRiverSDF(x,z)>=.95 && (Math.abs(x)>=8 || Math.abs(z)>=18))
  }
})

test('4×4 drives both directions over the bridge, jumps, rights itself and recovers off the pier', async () => {
  const { PhysicalVehicle }=await load('vehicle/PhysicalVehicle')
  const { TireTracks }=await load('vehicle/TireTracks')
  const { VehicleParticles }=await load('vehicle/VehicleParticles')
  const { VisualVehicle }=await load('vehicle/VisualVehicle')
  const {Vector3}=await import('three')
  const state={throttle:0,reverse:0,steer:0,hydraulics:[]}
  game.inputs={state}
  game.physics.alpha=1
  game.uniforms.uFocusPosition={value:new Vector3()}
  const v=game.car=new PhysicalVehicle(game)
  const visual=new VisualVehicle(game)
  new TireTracks(game)
  new VehicleParticles(game)
  let frame=0
  game.ticker.add(3,()=>{
    game.physics.beforeStep(1/60)
    world.step()
    game.physics.afterStep()
  })
  const tick=(steps=1)=>{for(let n=0;n<steps;n++)game.ticker.tick(++frame*1000/60)}
  assert.equal(v.position.z,32)
  tick(60)
  const {makeTruck,makeWheel}=await vite.ssrLoadModule('/pickup.js')
  const pickup=visual.chassisVisual.getObjectByName('Original orange pickup')
  assert.ok(pickup)
  const original=makeTruck()
  const body=pickup.children[0].children
  assert.deepEqual(body.map(m=>m.geometry.uuid),original.children[0].children.map(m=>m.geometry.uuid))
  const {Color}=await import('three')
  const paint=new Color(0xf98b3e)
  const colors=body[0].geometry.attributes.color
  assert.ok(Array.from({length:colors.count},(_,i)=>i).some(i=>
    Math.abs(colors.getX(i)-paint.r)+Math.abs(colors.getY(i)-paint.g)+Math.abs(colors.getZ(i)-paint.b)<.001))
  assert.equal(visual.wheelMeshes.length,4)
  visual.wheelMeshes.forEach((mesh,i)=>{
    assert.equal(mesh.geometry,makeWheel().geometry)
    assert.ok(Math.abs(mesh.scale.x*48-v.controller.wheelRadius(i))<.0001)
    assert.ok(Math.abs(mesh.position.y-v.controller.wheelRadius(i)-v.wheels[i].point.y)<.01)
  })
  const lamps=body.find(m=>m.material.name==='Pickup lamps')
  game.uniforms.uDaylight.value=0
  game.settings.quality='High'
  tick()
  assert.ok(lamps.material.emissiveIntensity>2)
  assert.ok(visual.lightsGroup.children.some(l=>l.isSpotLight&&l.intensity>0))
  game.uniforms.uDaylight.value=1
  state.honkPressed=true
  tick()
  state.honkPressed=false
  assert.ok(game.scene.getObjectByName('Horn wave').visible)
  for(let i=0;i<4;i++){
    state.hydraulics[i]=true
    tick(18)
    assert.ok(v.wheels[i].length>.55)
    state.hydraulics[i]=false
    tick(60)
  }
  assert.ok(!game.scene.getObjectByName('Horn wave').visible)
  state.throttle=1
  state.steer=1
  tick(49)
  assert.ok(v.position.x>.4&&v.signedSpeed>4)
  state.brake=true
  tick(2)
  assert.ok(v.drifting)
  assert.ok(v.controller.wheelFrictionSlip(2)<v.controller.wheelFrictionSlip(0))
  state.steer=0
  state.throttle=0
  state.brake=false
  state.reverse=1
  tick(90)
  assert.ok(v.signedSpeed<0)
  state.reverse=0
  v.teleport(0,math.deckHeight(6)+1.1,6,0)
  state.brake=true
  tick(50)
  state.brake=false
  state.throttle=1
  tick(115)
  assert.ok(v.position.z<0)
  const tracks=game.scene.getObjectByName('Tire tracks')
  for(const index of [0,1,2,3]){
    v.recovery.reset(index)
    state.throttle=0
    state.boost=false
    tick(55)
    assert.equal(v.grounded,4)
    state.throttle=1
    state.boost=index===2
    let crest=false
    const sign=Math.sign(v.position.z),revision=v.revision
    for(let j=0;j<300&&v.position.z*sign>-12;j++){
      tick()
      if(Math.abs(v.position.z)<1&&v.position.y>5.2)crest=true
      assert.equal(v.revision,revision)
      assert.ok(v.up.y>.55)
      assert.ok(v.position.equals(game.uniforms.uFocusPosition.value))
    }
    assert.ok(crest&&v.position.z*sign<=-12)
  }
  const fade=tracks.geometry.attributes.fade.array
  assert.ok(fade.some(a=>a>0))
  state.throttle=0
  v.recovery.reset(0)
  tick(60)
  state.jumpPressed=true
  tick()
  state.jumpPressed=false
  tick(20)
  assert.ok(v.position.y>4.35)
  tick(105)
  v.body.setRotation({x:0,y:0,z:1,w:0},true)
  const flipped=v.revision
  tick(165)
  assert.ok(v.revision>flipped&&v.up.y>.98)
  v.recovery.reset(6)
  tick(60)
  const coast=v.revision
  state.throttle=1
  let splash=false
  for(let j=0;j<270&&v.revision===coast;j++){
    tick()
    if(v.position.y<-.55&&game.scene.getObjectByName('Spray, smoke and dust').count>=90)splash=true
  }
  assert.ok(splash)
  assert.equal(v.position.z,82)
  assert.equal(v.body.linvel().y,0)
  state.throttle=0
  tick(600)
  assert.ok(fade.every(a=>a===0))
 for(const sign of [1,-1]){
  const start=sign===1?-69:-108
  v.teleport(start,math.getDriveableHeight(start,start)+1.05,start,sign===1?Math.PI/4:-3*Math.PI/4)
  state.brake=true
  tick(40)
  const rev=v.revision
  state.brake=false
  state.throttle=.58
  const end=sign===1?-107:-77
  for(let i=0;i<600&&(v.position.x-end)*sign>0;i++){
   tick()
   assert.equal(v.revision,rev)
   assert.ok(v.up.y>.6&&v.position.y>2)
  }
  assert.ok((v.position.x-end)*sign<=0,JSON.stringify(v.position))
  state.throttle=0
 }
})



test('Blender tags preserve nested transforms, register waypoints and restore sleeping props',async()=>{
  const {Group,Mesh,BoxGeometry,Vector3}=await import('three')
  const {GlbSceneParser}=await load('props/GlbSceneParser')
  const {DynamicPropsManager}=await load('props/DynamicPropsManager')
  const sim=new RAPIER.World({x:0,y:-9.81,z:0})
  try{
    const points=[],named=new Map()
    const app={scene:new Scene(),physics:{world:sim,alpha:1},ticker:new Ticker({dt:1/60}),
      events:new EventTarget(),points:{register:p=>points.push(p)},car:{recovery:{named}}}
    app.props=new DynamicPropsManager(app)
    const root=new Group()
    root.position.set(10,0,4)
    for(const [i,name] of ['DockPhysicalFixedBox','FloorPhysicalFixed','PhysicalDynamic_Crate','BeaconInteractivePoint','RespawnHome'].entries()){
      const mesh=new Mesh(new BoxGeometry())
      mesh.name=name
      mesh.position.set(i*3,2,0)
      root.add(mesh)
    }
    new GlbSceneParser(app).parse(root)
    assert.equal(sim.colliders.len(),3)
    assert.deepEqual(named.get('Home').toArray(),[22,2,4])
    assert.equal(points[0].id,'Beacon')
    assert.deepEqual(points[0].pad.toArray(),[19,2,4])
    const prop=app.props.props.get('Crate')
    assert.ok(prop.body.isSleeping())
    prop.body.applyImpulse({x:10,y:0,z:0},true)
    sim.step()
    app.physics.afterStep(1/60)
    app.props.syncVisuals(.1)
    assert.ok(prop.mesh.position.x>16)
    let resets=0
    app.events.addEventListener('worldReset',()=>resets++)
    app.props.resetAll()
    app.props.syncVisuals(.25)
    assert.equal(resets,1)
    assert.ok(prop.body.isSleeping())
    assert.deepEqual(prop.mesh.position.toArray(),[16,2,4])
    assert.deepEqual(prop.mesh.children[0].getWorldPosition(new Vector3()).toArray(),[16,2,4])
    assert.equal(prop.mesh.scale.x,1)
  }finally{sim.free()}
})

test('All indoor demos toggle, animate and retain their repository destinations',async()=>{
  const {exhibit}=await load('interactive/Exhibits')
  const {PROJECTS,CONTACT_LINKS,LAB_EXPERIMENTS}=await vite.ssrLoadModule('/src/data/portfolio.ts')
  const {Vector3}=await import('three')
  assert.deepEqual(PROJECTS.map(p=>p.url),[
    'hybrid-energy-storage-system','Regenerative-Suspension','altitude-hold-controller',
    'Crop-Health-and-Disease-Surveillance','MotorIQ','Psyqra'
  ].map(name=>'https://github.com/KUKI-Boi/'+name))
  for(const [zone,items] of Object.entries({Projects:PROJECTS,Lab:LAB_EXPERIMENTS,Contact:CONTACT_LINKS})){
    const app={scene:new Scene(),ticker:new Ticker({dt:1/60}),points:{active:{zone}}}
    for(const [i,item] of items.entries()){
      const demo=exhibit(app,zone,i,new Vector3(),0)
      const state=()=>demo.model.children.map(p=>[...p.position,...p.scale,...p.quaternion,p.visible])
      app.ticker.tick(0)
      const initial=state()
      demo.toggle()
      demo.typeKey?.("t")
      for(let j=1;j<50;j++)app.ticker.tick(j*1000/60)
      assert.equal(demo.running,true)
      assert.notDeepEqual(state(),initial,item.title)
      if(zone==='Projects'){
        assert.ok(demo.reading,item.title)
        if(i===5){
          for(const key of 'xide')demo.typeKey(key)
          app.ticker.tick(850)
          assert.equal(demo.reading,'Complete · 80% accuracy')
        }else{
          const before=demo.reading
          demo.level=0
          for(let j=50;j<230;j++)app.ticker.tick(j*1000/60)
          assert.notEqual(demo.reading,before,item.title)
        }
      }
      demo.toggle()
      assert.equal(demo.running,false)
      for(const mesh of demo.model.children){
        mesh.geometry.computeBoundingSphere()
        assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius),item.title)
      }
    }
  }
})

test('coastal roads wrap around both ends of the waterway on dry land', async () => {
  const {trails} = await load('terrain/Paths')
  for (const {x,z,dx,dz} of trails) {
    for (const t of [0,.5,1]) {
      const a=x+t*dx,b=z+t*dz
      assert.ok(math.getDriveableHeight(a,b)>.75, 'submerged road at '+[a,b])
      if (Math.abs(a)>70) assert.ok(math.getTerrainHeight(a,b)>.75)
    }
  }
})

test('boosted kicker launches and both airborne controls land cleanly', async()=>{
 const {StuntRamps}=await load('minigames/StuntRamps')
 const {StuntTracker}=await load('vehicle/StuntTracker')
 const {course}=await load('minigames/Layout')
 assert.ok(course.getLength()>190&&course.getLength()<230)
 const {car,inputs:{state:s}}=game
 game.achievements={value:()=>0,set(){}}
 game.props={props:new Map()}
 const landed=[]
 game.bus.on('stuntFlip',dir=>landed.push(dir))
 new StuntTracker(game)
 new StuntRamps(game)
 for(const direction of [1,-1]){
  car.recovery.reset(5)
  car.boost=1
  Object.assign(s,{steer:0,reverse:0,boost:true,throttle:1,brake:false})
  let peak=0,requested=false
  for(let i=0;i<360;i++){
   s.flip=!requested&&!car.grounded&&car.position.y>10?direction:0
   if(s.flip)requested=true
   game.ticker.tick(i*1000/60)
   peak=Math.max(peak,car.position.y-math.getDriveableHeight(car.position.x,car.position.z))
  }
  assert.ok(peak>15)
 }
 assert.deepEqual(landed,['front','back'])
})

test('all 23 achievements, duplicate filtering, skin thresholds, persistence and reset',async()=>{
 const {AchievementsManager}=await vite.ssrLoadModule('/src/game/AchievementsManager.ts')
 const bus=new EventBus(),events=new EventTarget()
 const save=new Map(),unlocked=[]
 const mock={bus,events,zones:{}}
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v)}})
 globalThis.addEventListener=()=>{}
 try{
  const a=new AchievementsManager(mock)
  bus.on('achievementUnlocked',name=>unlocked.push(name))
  a.equip(5);assert.equal(a.state.skin,0)
  for(const z of ['Landing','Hero Bridge','Projects','Lab','Contact','Pier','Race Circuit','Bowling Alley'])bus.emit('zoneEntered',z)
  assert.equal(a.value('zones'),7)
  for(const [zone,count] of [['Projects',6],['Lab',5],['Contact',1]])for(let i=0;i<count;i++)bus.emit('itemInspected',{zone,id:String(i)})
  for(const name of ['landingLeft','lettersDown','waterSplash','upsideDown','konamiEntered','debugOpened','bowlingStrike'])bus.emit(name)
  bus.emit('worldReset',false);assert.equal(a.value('reset'),0)
  bus.emit('worldReset',true)
  for(let i=0;i<18;i++)bus.emit('crateExploded',{id:String(i)})
  bus.emit('raceFinished',{timeMs:30000});assert.equal(a.value('fast'),0)
  bus.emit('raceFinished',{timeMs:29999})
  for(const dir of ['front','back'])bus.emit('stuntFlip',dir)
  for(const corner of [0,0,1,2,3])bus.emit('hydraulicsUsed',corner)
  for(let i=0;i<12;i++)bus.emit('honk')
  for(const weather of ['Rain','Rain','Clear','Snow'])bus.emit('weatherWitnessed',weather)
  bus.emit('airHeightRecord',16)
  bus.emit('whisperPosted')
  a.set('road',1000)
  assert.equal(a.count,23)
  assert.equal(unlocked.length,23)
  a.equip(5)
  const loaded=new AchievementsManager({...mock,bus:new EventBus()})
  assert.equal(loaded.count,23);assert.equal(loaded.state.skin,5)
  loaded.reset();assert.equal(loaded.count,0);assert.equal(loaded.state.skin,0)
 }finally{
  delete globalThis.addEventListener
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 }
})

test('offline whispers replace on repost, enforce limits and persist daily top ten',async()=>{
 const {SocialClient,allowed}=await vite.ssrLoadModule('/src/network/SocialClient.ts')
 const storage=new Map()
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
 try{
  const client=new SocialClient()
  client.url=''
  assert.equal(client.whispers.length,5)
  assert.equal(allowed(' '.repeat(8)),false)
  assert.equal(allowed('x'.repeat(31)),false)
  client.post('Hello','🇮🇳',7,12)
  client.post('New spot','🇮🇳',10,14)
  assert.equal(client.whispers.length,6)
  for(let i=12;i>0;i--)await client.submitRaceTime(i*1000)
  const restored=new SocialClient()
  assert.equal(restored.whispers.at(-1).text,'New spot')
  assert.equal(restored.daily.length,10)
  assert.equal(restored.daily[0].timeMs,1000)
  assert.equal(restored.daily[9].timeMs,10000)
  assert.equal(restored.status,'offline')
 }finally{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 }
})

test('audio fades on blur and visibility changes, returning only once visible and focused',async()=>{
 const {observeAudioFocus}=await vite.ssrLoadModule('/src/engine/audio/AudioFocus.ts')
 const win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false}),levels=[]
 observeAudioFocus(win,doc,away=>levels.push(away?0:1))
 win.dispatchEvent(new Event('blur'))
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'))
 win.dispatchEvent(new Event('focus'))
 doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'))
 win.dispatchEvent(new Event('pagehide'))
 win.dispatchEvent(new Event('pageshow'))
 assert.deepEqual(levels,[0,0,0,1,0,1])
})

test('crate impulses depend on impact side, vary across hits and launch only once per stack',async()=>{
 const {Vector3}=await import('three')
 const car=game.car
 const damping=car.body.angularDamping()
 const hit=(x,z)=>{
  car.teleport(64,6,-3,0)
  const p=new Vector3(x,0,z)
  car.blast(p.clone().negate(),p.length(),p.add(car.position))
  const v=car.body.linvel(),spin=car.body.angvel()
  assert.ok(v.y>8)
  car.blast(new Vector3(1,0,2),2)
  assert.deepEqual(car.body.linvel(),v)
  return spin
 }
 const front=hit(0,-1.83)
 assert.ok(front.x>0&&hit(0,1.83).x<0)
 assert.ok(hit(.93,0).z>0&&hit(-.93,0).z<0)
 const corner=hit(.93,-1.83)
 assert.ok(corner.x>0&&corner.z>0)
 assert.notDeepEqual(hit(.93,-1.83),corner)
 car.recovery.reset(0)
 assert.equal(car.body.angularDamping(),damping)
})

test('bridge clacks track wheel distance, stop in air, and ignore teleports',async()=>{
 const {SurfaceFoleyEngine}=await vite.ssrLoadModule('/src/engine/audio/SurfaceFoleyEngine.ts')
 const {Vector3}=await import('three')
 const car={speed:6,position:new Vector3(0,4,-8),velocity:new Vector3(0,0,6),forward:new Vector3(0,0,1),grounded:4,wheels:[],boosting:false,revision:0}
 const bus=new EventBus(),clips=[],layers={}
 const f=new SurfaceFoleyEngine({car,bus,settings:{snowAmount:0},inputs:{state:{throttle:0}}},{play:id=>clips.push(id),loop:(id,v)=>layers[id]=v})
 const drive=n=>{for(let i=0;i<n;i++){car.position.z+=.1;f.update(1/60)}}
 drive(87)
 assert.equal(clips.filter(id=>id==='plank').length,10)
 car.grounded=0
 drive(22)
 assert.equal(layers.gravel+layers.grass+layers.asphalt+layers.skid,0)
 car.grounded=4;car.revision++;car.position.z+=1.5
 drive(1)
 assert.equal(clips.filter(id=>id==='plank').length,10)
})

test('intro and checkpoint pitches span an octave and use distinct buses',async()=>{
 const {AudioChoreographer}=await vite.ssrLoadModule('/src/engine/audio/AudioChoreographer.ts')
 const {channel}=await vite.ssrLoadModule('/src/engine/audio/AudioMixer.ts')
 const bus=new EventBus(),notes=[]
 new AudioChoreographer({bus},{play:(id,level,rate)=>notes.push([id,Math.round(12*Math.log2(rate))])})
 for(let index=0;index<6;index++)bus.emit('introLetterStamped',{index,total:6})
 for(let n=1;n<=7;n++)bus.emit('raceCheckpoint',n)
 assert.deepEqual(notes.map(n=>n[1]),[0,2,4,7,9,12,0,2,4,5,7,9,12])
 assert.deepEqual(['stamp','music-night','rain','engine','plank'].map(channel),['UiBus','MusicBus','AmbienceBus','VehicleBus','FoleyBus'])
})

test('rooster calls once at sunrise, never on daytime startup or a jump to noon',async()=>{
 const {SunriseCue}=await vite.ssrLoadModule('/src/engine/audio/SpatialAmbienceEngine.ts')
 const cue=new SunriseCue()
 const hours=[6.1,12,18,23.9,0,5.99,6,6.01,5.99,6.02,17,21,5.9,6.001,23,1,12]
 assert.deepEqual(hours.filter(hour=>cue.update(hour)),[6,6.001])
 assert.deepEqual([16.55,5.96,6.002,6.01].filter(hour=>cue.update(hour)),[6.002])
})

test('clouds drift at different speeds, ease into wind changes and wrap as intact banks',async()=>{
 const {Clouds}=await load('atmosphere/Clouds')
 const {Vector2,Vector3}=await import('three')
 const scene=new Scene(),settings={quality:'High'}
 const uniforms={uWindStrength:{value:.52},uWindDirection:{value:new Vector2(1,0)},uCameraPos:{value:new Vector3()},uTime:{value:0}}
 let step
 new Clouds({scene,settings,uniforms,ticker:{add:(_,fn)=>{step=fn}}})
 const mesh=scene.getObjectByName('Cumulus bank'),matrix=mesh.instanceMatrix.array
 function advance(seconds){
  for(let i=0;i<seconds*30;i++){
   uniforms.uTime.value+=1/30
   step(1/30)
  }
 }
 const start=matrix.slice()
 advance(5)
 const motion=[]
 for(let i=0;i<mesh.count;i+=7)motion.push(matrix[i*16+12]-start[i*16+12])
 assert.ok(Math.min(...motion)>4&&Math.max(...motion)-Math.min(...motion)>1)
 const x=matrix[12]
 uniforms.uWindDirection.value.set(-1,0)
 advance(.3)
 assert.ok(matrix[12]>x)
 uniforms.uWindStrength.value=2
 advance(4)
 assert.ok(matrix[12]<x)
 settings.quality='Low'
 advance(160)
 settings.quality='High'
 advance(1)
 for(let i=0;i<mesh.count;i+=7){
  const base=i*16+12
  assert.ok(Math.abs(matrix[base])<360)
  for(let j=1;j<7;j++){
   const tip=base+j*16
   assert.ok(Math.abs(matrix[tip]-matrix[base]-(start[tip]-start[base]))<.001)
  }
 }
})

test('weather stays clear during welcome, rotates without repeats and respects manual control',async()=>{
 const {Weather}=await vite.ssrLoadModule('/src/world/atmosphere/Weather.ts')
 const {Color,Vector2}=await import('three')
 const settings={autoWeather:true,weather:'Clear',snowAmount:0,windSpeed:1,windDirection:30}
 const uniforms={uWindDirection:{value:new Vector2()},uDaylight:{value:1}}
 for(const key of ['uWindStrength','uRain','uSnow','uSnowAmount','uCloudCover'])uniforms[key]={value:0}
 for(const key of ['uHorizon','uZenith','uWaterTint'])uniforms[key]={value:new Color()}
 const camera={welcoming:true},events=[]
 let tick,seconds=0
 new Weather({settings,uniforms,camera,scene:new Scene(),ticker:{add:(_,fn)=>tick=fn},
  bus:{emit:(name,mode)=>{assert.equal(name,'weatherWitnessed');events.push({mode,seconds})}}})
 const advance=n=>{for(let i=0;i<n;i++){seconds++;tick(1)}}
 advance(150)
 assert.equal(settings.weather,'Clear')
 assert.equal(events.length,0)
 camera.welcoming=false
 seconds=0
 advance(1200)
 assert.ok(events.length>=12)
 let last={mode:'Clear',seconds:0}
 for(const event of events){
  assert.notEqual(event.mode,last.mode)
  assert.ok(event.seconds-last.seconds>=45&&event.seconds-last.seconds<=100)
  last=event
 }
 settings.autoWeather=false
 settings.weather='Rain'
 advance(180)
 assert.equal(settings.weather,'Rain')
 assert.ok(uniforms.uRain.value>.99)
 settings.weather='Clear'
 advance(3)
 assert.ok(uniforms.uRain.value>.5&&uniforms.uCloudCover.value>.9)
 advance(5)
 assert.equal(uniforms.uRain.value,0)
 assert.ok(uniforms.uCloudCover.value>0)
 advance(4)
 assert.equal(uniforms.uCloudCover.value,0)
 settings.weather='Snow'
 advance(3)
 assert.ok(uniforms.uCloudCover.value>0)
 assert.equal(uniforms.uSnow.value,0)
 advance(5)
 const partial=uniforms.uSnow.value
 assert.ok(partial>0&&partial<1)
 settings.weather='Rain'
 advance(1)
 assert.equal(uniforms.uSnow.value,partial)
 advance(11)
 assert.equal(uniforms.uRain.value,1)
 assert.equal(uniforms.uSnow.value,0)
})

test('pickup is silent at rest, revs in either direction and winds down while coasting',async()=>{
 const {SurfaceFoleyEngine}=await vite.ssrLoadModule('/src/engine/audio/SurfaceFoleyEngine.ts')
 const {Vector3}=await import('three')
 const car={speed:0,position:new Vector3(0,4,-8),velocity:new Vector3(),forward:new Vector3(0,0,1),grounded:4,wheels:[],boosting:false,revision:0}
 const state={throttle:0,reverse:0},layers={}
 const f=new SurfaceFoleyEngine({car,bus:new EventBus(),settings:{snowAmount:0},inputs:{state}},{loop:(id,gain,rate)=>layers[id]={gain,rate}})
 function run(speed,throttle=0,reverse=0){
  car.speed=speed
  Object.assign(state,{throttle,reverse})
  f.update(1/60)
  return layers.engine
 }
 assert.equal(run(0).gain,0)
 car.boosting=true
 assert.equal(run(.06,1).gain,0)
 assert.equal(layers.turbo.gain,0)
 car.boosting=false
 const slow=run(.5,1),fast=run(7,1),coast=run(3)
 assert.ok(fast.rate>slow.rate&&fast.gain>slow.gain&&slow.gain>0)
 assert.ok(coast.rate<fast.rate&&coast.gain>0)
 assert.equal(run(0).gain,0)
 assert.equal(run(7,0,1).rate,fast.rate)
 assert.equal(run(0,0,1).gain,0)
})

test('treads use separate snow, wet trail, and beach colors',async()=>{
 const {TireTracks}=await load('vehicle/TireTracks')
 const {Vector3,Color}=await import('three')
 const wheel={point:new Vector3(11,2,20),contact:true,normal:new Vector3(0,1,0),surface:{sand:1}}
 const scene=new Scene(),settings={quality:'High',snowAmount:0}
 let update
 new TireTracks({scene,settings,uniforms:{uWetness:{value:1}},ticker:{add:(_,fn)=>{update=fn}},
  car:{wheels:[wheel],drifting:true,speed:3,forward:new Vector3(0,0,1)}})
 const tracks=scene.getObjectByName('Tire tracks'),tint=new Color()
 for(const [index,expected] of [0x986036,0x321c10,0x6086a4].entries()){
  wheel.point.z++
  if(index===1)wheel.surface={path:1}
  if(index===2)settings.snowAmount=.8
  update(.02)
  tracks.getColorAt(index,tint)
  assert.equal(tint.getHex(),expected)
 }
})

test('freight traffic clears the pier, loads each vessel and departs with its cargo',async()=>{
 const {shipping,shippingLane}=await load('structures/Shipping')
 const {Structure}=await load('structures/Structure')
 let update
 const port={...game,scene:new Scene(),uniforms:{...game.uniforms,uTime:{value:0}},
  ticker:{add:(_,fn)=>{update=fn}}}
 shipping(port,new Structure())
 const at=t=>{port.uniforms.uTime.value=t-23;update()}
 const ship=port.scene.getObjectByName('Container feeder')
 const boat=port.scene.getObjectByName('Harbor coaster')
 const hook=port.scene.getObjectByName('Cargo spreader')
 for(let n=0;n<780;n++){
  const t=n/10
  const {x,z}=shippingLane(t)
  assert.ok(math.getTerrainHeight(x,z)<0)
  if(z<103)assert.ok(x-2.1>7.9&&x+2.1<13.6)
  if(t>=34&&t<=59)assert.equal(z,92.4)
 }
 for(const visit of [0,1,2]){
  const vessel=visit%2?boat:ship
  const loads=port.scene.children.filter(m=>m.name===(visit%2?'Freight crate':'Shipping container'))
  assert.equal(loads.length,visit%2?2:3)
  const start=visit*78
  at(start+29)
  assert.ok(vessel.visible&&vessel.position.z>93)
  assert.ok(loads.every(m=>!m.visible))
  for(const [i,box] of loads.entries()){
   at(start+37+i*8)
   assert.ok(box.visible&&box.position.y>4)
   assert.ok(Math.abs(hook.position.y-box.position.y-1.16)<.001)
  }
  at(start+58)
  const local=()=>loads.map(box=>vessel.worldToLocal(box.position.clone()))
  const positions=local()
  at(start+66)
  assert.ok(vessel.position.z>110)
  local().forEach((p,i)=>{
   assert.ok(p.distanceTo(positions[i])<.001)
   assert.ok(Math.abs(p.x)<.01&&p.y>1&&p.y<1.6)
   if(i)assert.ok(p.distanceTo(positions[i-1])>1.6)
  })
 }
})

test('night events stay rare, fade in and out, and disappear in storms and daylight',async()=>{
 const {NightEvents}=await vite.ssrLoadModule('/src/world/atmosphere/NightSky.ts')
 const night=new NightEvents(()=>0)
 night.update(13,20,0)
 assert.ok(night.strength>0&&night.strength<1)
 night.update(10,21,0)
 assert.equal(night.strength,1)
 assert.ok(night.showering)
 night.update(.5,21,.94)
 assert.equal(night.strength,0)
 night.update(50,1,0)
 assert.ok(night.strength>0&&night.strength<1)
 assert.equal(night.showering,false)
 night.update(1,7,0)
 assert.equal(night.strength,0)
 const quiet=new NightEvents(()=>.97)
 for(let i=0;i<240;i++){
  quiet.update(1,23,0)
  assert.equal(quiet.strength,0)
  assert.equal(quiet.showering,false)
 }
})
