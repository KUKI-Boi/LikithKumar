import {CloudShadows} from '../world/atmosphere/CloudShadows'
import {environment} from '../world/atmosphere/Environment'
import {telescope} from '../world/structures/Telescope'
import {starlightBridge} from '../world/structures/StarlightBridge'
import {guidedTour} from '../ui/GuidedTour'
import {EventBus} from './EventBus'
import {AchievementsManager} from '../game/AchievementsManager'
import {StuntTracker} from '../world/vehicle/StuntTracker'
import {VehicleSkins} from '../world/vehicle/VehicleSkins'
import {RaceCircuit} from '../world/minigames/RaceCircuit'
import {StuntRamps} from '../world/minigames/StuntRamps'
import {ExplosiveCrates} from '../world/minigames/ExplosiveCrates'
import {BowlingAlley} from '../world/minigames/BowlingAlley'
import {RaceHud} from '../ui/RaceHud'
import {AchievementToast} from '../ui/AchievementToast'
import {AchievementsModal} from '../ui/AchievementsModal'
import {DynamicPropsManager} from '../world/props/DynamicPropsManager'
import {InteractivePoints} from '../world/interactive/InteractivePoints'
import {ZoneManager} from '../world/zones/ZoneManager'
import {InspectOverlay} from '../ui/InspectOverlay'
import {WorldMapModal} from '../ui/WorldMapModal'
import {ZoneToast} from '../ui/ZoneToast'
import {Multiplayer} from './Multiplayer'
import {AudioManager} from './audio/AudioManager'
import {QualityManager} from './QualityManager'
import {SocialClient} from '../network/SocialClient'
import {WhispersManager} from '../world/social/WhispersManager'
import {StartGate} from '../ui/StartGate'
import {OptionsModal} from '../ui/OptionsModal'
import {controlsStop} from '../world/zones/ControlsStop'
import {WhispersModal} from '../ui/WhispersModal'
import { Color, Fog, Scene, Vector2, Vector3, Vector4 } from 'three'
import {shorelineReflections} from '../world/water/Water'
import {Inputs} from './Inputs'
import {PhysicalVehicle} from '../world/vehicle/PhysicalVehicle'
import {VisualVehicle} from '../world/vehicle/VisualVehicle'
import {VehicleParticles} from '../world/vehicle/VehicleParticles'
import {TireTracks} from '../world/vehicle/TireTracks'
import {MinimalHud} from '../ui/MinimalHud'
import { Time } from './Time'
import { Ticker } from './Ticker'
import { Viewport } from './Viewport'
import { Renderer } from './Renderer'
import { Physics } from './Physics'
import { Camera } from './Camera'
import { Debug } from './Debug'

import { Terrain } from '../world/terrain/Terrain'
import { DayCycle } from '../world/atmosphere/DayCycle'
import { Lighting } from '../world/atmosphere/Lighting'
import { Weather } from '../world/atmosphere/Weather'
import { Lightning } from '../world/atmosphere/Lightning'
import { Sky } from '../world/atmosphere/Sky'
import { Clouds } from '../world/atmosphere/Clouds'
import { AmbientParticles } from '../world/atmosphere/AmbientParticles'
import { WaterFoam } from '../world/water/WaterFoam'
import { Water } from '../world/water/Water'
import { Bridge } from '../world/structures/Bridge'
import { CoastalPier } from '../world/structures/CoastalPier'
import { Harbor } from '../world/structures/Harbor'
import { PathProps } from '../world/structures/PathProps'
import { wildlife } from '../world/nature/Wildlife'
import { Mills } from '../world/structures/Mills'
import { Grass } from '../world/nature/Grass'
import { Trees } from '../world/nature/Trees'
import { Rocks } from '../world/nature/Rocks'
import { BushesAndFlowers } from '../world/nature/BushesAndFlowers'
import { RiverReeds } from '../world/nature/RiverReeds'

export class Game {
  private static instance: Game
  static getInstance() {
    return Game.instance ??= new Game()
  }

  climate?: {offset:number; since:number; previous:Game['settings']['weather']; mode:Game['settings']['weather']}
  get islandSeconds(){
    return this.climate ? performance.now()/1000+this.climate.offset : undefined
  }
  readonly settings = {
    quality: 'High' as 'High' | 'Low',
    hour: 16.55, autoCycle: true,
    season: 'Auto' as 'Auto'|'Spring'|'Summer'|'Autumn'|'Winter', autoWeather: true, weather: 'Clear' as 'Clear' | 'Breezy' | 'Rain' | 'Snow',
    windSpeed: 1, windDirection: 30, snowAmount: 0, wireframe: false,
    grassAmplitude: 1, foamScale: 1, cutout: true
  }
  readonly uniforms = {
    uBoat:{value:new Vector4(0,0,0,0)},
    uAutumn:{value:0}, uWetness:{value:0},
    uRevealRadius:{value:160},
    uTime: { value: 0 },
    uFocusPosition: { value: new Vector3() },
    uCameraPos: { value: new Vector3() },
    uWindDirection: { value: new Vector2(1,0) },
    uWindStrength: { value: .52 },
    uSnowAmount: { value: 0 },
    uRain: { value: 0 },
    uSnow: { value: 0 },
    uAurora: { value: 0 },
    uCloudCover: { value: 0 },
    uDaylight: { value: 1 },
    uSunDirection: { value: new Vector3() },
    uHorizon: { value: new Color() },
    uZenith: { value: new Color() },
    uSunColor: { value: new Color() },
    uWaterTint: { value: new Color() },
    uGrassAmplitude: { value: 1 },
    uFoamScale: { value: 1 },
    uCutout: { value: 1 }
  }
  readonly bus=new EventBus()
  readonly achievements=new AchievementsManager(this)
  readonly race:RaceCircuit
  readonly bowling:BowlingAlley
  readonly crates:ExplosiveCrates
  readonly social=new SocialClient()
  readonly quality:QualityManager
  readonly gate?:StartGate
  readonly visual:VisualVehicle
  readonly audio:AudioManager
  readonly events=new EventTarget()
  readonly props:DynamicPropsManager
  readonly points:InteractivePoints
  readonly zones:ZoneManager
  readonly inputs:Inputs
  readonly car:PhysicalVehicle
  readonly time = new Time()
  readonly ticker = new Ticker(this.time)
  readonly viewport = new Viewport()
  readonly scene = Object.assign(new Scene(), {fog: new Fog(0xc6e8ef,120,360)})
  readonly renderer = new Renderer(this)
  readonly physics = new Physics(this)
  readonly camera: Camera
  get focus(){return this.car}
  readonly terrain: Terrain
  readonly cloudShadows=new CloudShadows()
  readonly lighting: Lighting
  readonly foam: WaterFoam
  readonly trees: Trees
  readonly rocks: Rocks

  private constructor() {
    this.ticker.add(0, () => {
      this.time.update()
      this.uniforms.uTime.value = this.time.elapsed
    })
    this.inputs=new Inputs(this)
    this.quality=new QualityManager(this)
    this.terrain = new Terrain(this)
    new DayCycle(this)
    new Weather(this)
    this.lighting = new Lighting(this)
    new Sky(this)
    new Clouds(this)
    this.foam = new WaterFoam(this)
    new Water(this)

    new Bridge(this)
    starlightBridge(this)
    new CoastalPier(this)
    new Harbor(this)
    shorelineReflections(this)
    new PathProps(this)
    new Mills(this)
    new Grass(this)
    this.trees = new Trees(this)
    new AmbientParticles(this)
    this.rocks = new Rocks(this)
    const gardens=new BushesAndFlowers(this)
    new RiverReeds(this)
    this.ticker.add(8, () => {
      this.uniforms.uGrassAmplitude.value = this.settings.grassAmplitude
      this.uniforms.uFoamScale.value = this.settings.foamScale
      this.uniforms.uCutout.value = Number(this.settings.cutout)
    })
    this.car=new PhysicalVehicle(this)
    this.car.recovery.reset(8)
    this.camera=new Camera(this)
    this.visual=new VisualVehicle(this)
    new VehicleSkins(this,this.visual)
    new TireTracks(this)
    new VehicleParticles(this)
    this.props=new DynamicPropsManager(this)
    this.points=new InteractivePoints(this)
    this.zones=new ZoneManager(this)
    new MinimalHud(this)
    new ZoneToast(this)
    new InspectOverlay(this)
    new WorldMapModal(this)
    new StuntTracker(this)
    this.crates=new ExplosiveCrates(this)
    this.bowling=new BowlingAlley(this)
    this.race=new RaceCircuit(this)
    new StuntRamps(this)
    new RaceHud(this)
    new AchievementToast(this)
    new AchievementsModal(this)
    this.audio=new AudioManager(this)
    wildlife(this,gardens.bases)
    new Lightning(this)
    environment(this)
    telescope(this)
    this.audio.save()
    document.querySelector<HTMLButtonElement>('#sound')!.onclick=()=>this.audio.toggle()
    new WhispersManager(this)
    const options = new OptionsModal(this)
    controlsStop(this, options.showControls)
    new WhispersModal(this)
    guidedTour(this)
    const multiplayer=new Multiplayer(this)
    if(document.querySelector('#start'))this.gate=new StartGate(this,multiplayer.ready)
    else this.inputs.mode='drive'
    new Debug(this)
    this.renderer.instance.setAnimationLoop(this.ticker.tick)
  }
}
