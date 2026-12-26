import {skins} from '../data/achievements'
import {GlbSceneParser} from '../world/props/GlbSceneParser'
import {WORLD_ZONES} from '../data/portfolio'
import {config,cameraConfig,exportPreset} from '../world/vehicle/VehicleConfig'
import Stats from 'stats-gl'
import { Pane } from 'tweakpane'
import type { Game } from './Game'

export class Debug {
  constructor(game: Game) {
    const button = document.querySelector<HTMLButtonElement>('#settings')!
    const panel = document.querySelector<HTMLElement>('#debug')!
    const label = panel.querySelector('output')!
    const stats = new Stats({trackGPU: false, minimal: true, horizontal: true})
    panel.querySelector('header')!.prepend(stats.domElement)
    void stats.init(game.renderer.instance.domElement)
    const show = (visible: boolean) => {
      if(visible){game.bus.emit('debugOpened',undefined);document.body.classList.remove('quiet')}
      panel.hidden = !visible
      button.setAttribute('aria-expanded',String(visible))
    }
    addEventListener('hashchange',()=>show(location.hash==='#debug'))
    show(location.hash==='#debug'||new URLSearchParams(location.search).has('debug'))
    button.onclick = () => show(panel.hidden)
    const pane = new Pane({container: panel, title: 'Island settings'})
    const controls = game.settings
    const audio=pane.addFolder({title:'Audio Choreography',expanded:false})
    const director=game.audio.director
    const labels={mix:'Active Mix State',surface:'Detected Surface',bridge:'On Bridge',river:'River Proximity (0..1)',voices:'Active SFX Voices',music:'Music State'}
    for(const key of Object.keys(labels) as (keyof typeof labels)[])audio.addBinding(director.stats,key,{readonly:true,label:labels[key]})
    for(const [i,title] of ['Play Intro Sequence SFX','Test Bridge Planks','Test Material Hits (All 6)','Test Race Scale','Test Chain Explosion Duck'].entries())
      audio.addButton({title}).on('click',()=>director.audit(i))
    audio.addButton({title:'Replay Intro'}).on('click',()=>{show(false);game.gate?.replay()})
    const mix=pane.addFolder({title:'Audio & Quality',expanded:false})
    for(const key of ['masterVolume','sfxVolume','musicVolume'] as const)
      mix.addBinding(game.audio.settings,key,{min:0,max:1,step:.01}).on('change',()=>game.audio.save())
    mix.addButton({title:'Test Explosion SFX'}).on('click',()=>game.audio.play('crateExploded'))
    mix.addButton({title:'Test Achievement Chime'}).on('click',()=>game.audio.play('achievementUnlocked'))
    mix.addButton({title:'Toggle Quality'}).on('click',()=>game.quality.apply(controls.quality==='High'?'Low':'High'))
    const monitor={fps:0,calls:0,status:'',quality:''}
    for(const key of ['fps','calls','status','quality'] as const)mix.addBinding(monitor,key,{readonly:true,label:{fps:'FPS',calls:'Draw Calls',status:'Social Status',quality:'Quality'}[key]})
    const games=pane.addFolder({title:'Minigames / Achievements',expanded:false})
    games.addButton({title:'Start Race'}).on('click',()=>game.race.start())
    games.addButton({title:'Reset Bowling Pins'}).on('click',()=>game.bowling.reset())
    games.addButton({title:'Detonate Nearest Crate'}).on('click',()=>game.crates.nearest())
    games.addButton({title:'Unlock Next Achievement (Test)'}).on('click',()=>game.achievements.unlockNext())
    games.addBinding({skin:game.achievements.state.skin},'skin',{label:'Skin Selector',options:Object.fromEntries(skins.map(([name],i)=>[name,i]))}).on('change',e=>game.achievements.equip(e.value))
    games.addButton({title:'Reset Achievements'}).on('click',()=>game.achievements.reset())
    const folder=pane.addFolder({title:'World / Portfolio',expanded:false})
    folder.addButton({title:'Reset Dynamic Props'}).on('click',()=>game.props.resetAll())
    const info={travel:'',visits:0,props:game.props.props.size}
    folder.addBinding(info,'travel',{label:'Fast Travel',options:{'Choose…':'',...Object.fromEntries(WORLD_ZONES.map(p=>[p.name,p.name]))}}).on('change',e=>{
      const dest=WORLD_ZONES.find(z=>z.name===e.value)
      if(dest)game.points.travel(dest.name,dest.index)
      info.travel=''
    })
    folder.addBinding(info,'visits',{label:'Inspect Count',readonly:true})
    folder.addBinding(info,'props',{label:'Registered Props',readonly:true})
    const parser=new GlbSceneParser(game)
    folder.addButton({title:'Test GLB Parser'}).on('click',()=>parser.test())
    const sky = pane.addFolder({title:'Day cycle'})
    // Tweakpane quantizes slider values on refresh. Keep that rounding out
    // of the simulation and distinguish UI gestures from automatic updates.
    const display = { hour: controls.hour, snowAmount: controls.snowAmount }
    let syncing = false
    const time = sky.addBinding(display,'hour',{label:'Hour',min:0,max:24,step:.01})
    const cycle = sky.addBinding(controls,'autoCycle',{label:'Auto cycle'})
    const freeze = () => {
      controls.autoCycle = false
      cycle.refresh()
    }
    time.on('change',event => {
      if (syncing) return
      freeze()
      controls.hour = event.value
    })
    for (const [title,hour] of Object.entries({Dawn:6.35,Day:12,Sunset:17.7,Night:22})) {
      sky.addButton({title}).on('click',() => {
        freeze()
        controls.hour = display.hour = hour
        time.refresh()
      })
    }
    const weather = pane.addFolder({title:'Weather'})
    weather.addBinding(controls,'autoWeather',{label:'Random weather'})
    const skyMode = weather.addBinding(controls,'weather',{label:'Sky',options:{Clear:'Clear',Windy:'Breezy',Rain:'Rain',Snow:'Snow'}})
    weather.addBinding(controls,'windSpeed',{label:'Wind speed',min:0,max:3,step:.05})
    weather.addBinding(controls,'windDirection',{label:'Direction °',min:0,max:360,step:1})
    const snow = weather.addBinding(display,'snowAmount',{label:'Snow buildup',min:0,max:1,step:.01})
    snow.on('change',event => {
      if (!syncing) controls.snowAmount = event.value
    })
    const nature = pane.addFolder({title:'Nature & water'})
    nature.addBinding(controls,'grassAmplitude',{label:'Grass wind',min:0,max:3,step:.05})
    nature.addBinding(controls,'foamScale',{label:'Foam scale',min:.1,max:3,step:.05})
    nature.addBinding(controls,'cutout',{label:'Tree cutout'})
    nature.addBinding(controls,'wireframe',{label:'Rapier wireframe'})
    const vehicle=pane.addFolder({title:'Vehicle',expanded:false})
    const limits={
      maxEngineForce:[30,600],maxSpeed:[5,45],boostForce:[0,500],steerMaxAngle:[.2,.9],
      suspensionStiffness:[12,100],suspensionDamping:[1,10],suspensionRestLength:[.25,.65],
      driftRearGrip:[.05,3],jumpImpulse:[30,220],antiRollStrength:[0,80]
    }
    for(const key of Object.keys(limits) as (keyof typeof limits)[]){
      const [min,max]=limits[key]
      vehicle.addBinding(config,key,{min,max})
    }
    const copy=vehicle.addButton({title:'Copy Preset JSON'})
    copy.on('click',async()=>{
      try{await navigator.clipboard.writeText(exportPreset());copy.title='Copied'}
      catch{window.prompt('Copy preset',exportPreset())}
      setTimeout(()=>copy.title='Copy Preset JSON',1500)
    })
    vehicle.addButton({title:'Respawn'}).on('click',()=>game.car.recovery.reset())
    const camera=pane.addFolder({title:'Camera',expanded:false})
    camera.addBinding(cameraConfig,'mode',{options:{Follow:'Follow',Free:'Free'}})
    camera.addBinding(cameraConfig,'distance',{min:12,max:42})
    camera.addBinding(cameraConfig,'elevation',{min:5,max:85})
    camera.addBinding(cameraConfig,'followSmoothing',{min:1,max:20})
    camera.addBinding(cameraConfig,'lookAhead',{min:0,max:1})
    camera.addBinding(cameraConfig,'boostFovKick',{min:0,max:18})
    let last = 0
    game.ticker.add(0, () => { if (!panel.hidden) stats.begin() })
    game.ticker.add(14, () => {
      if (panel.hidden) return
      stats.end()
      stats.update()
      if (game.time.now-last > 220) {
        label.textContent = game.renderer.calls + ' draw calls'
        if(mix.expanded){
          Object.assign(monitor,{fps:Math.round(game.quality.fps),calls:game.renderer.calls,status:game.social.status,quality:controls.quality})
          mix.refresh()
        }
        if(folder.expanded){
          info.visits=game.points.visitedItems.size
          info.props=game.props.props.size
          folder.refresh()
        }
        if(camera.expanded)camera.refresh()
        syncing = true
        display.hour = controls.hour
        display.snowAmount = controls.snowAmount
        time.refresh()
        skyMode.refresh()
        snow.refresh()
        syncing = false
        last = game.time.now
      }
    })
  }
}
