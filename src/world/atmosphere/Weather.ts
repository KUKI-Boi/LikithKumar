import { Color, Fog, MathUtils } from 'three'
import type { Game } from '../../engine/Game'

const presets = {
  Clear:  { wind: .52, cover: 0 },
  Breezy: { wind: 1.78, cover: .14 },
  Rain:   { wind: 1.44, cover: .94 },
  Snow:   { wind: .68, cover: .73 },
}

const modes = Object.keys(presets) as (keyof typeof presets)[]
const duration = () => 45 + Math.random() * 55

export class Weather {
  constructor(game: Game) {
    const { settings, uniforms: u } = game
    const horizon = new Color()
    const zenith = new Color()
    const water = new Color()
    let previous = settings.weather
    let remaining = duration()
    let elapsed = 12
    let windFactor = presets[previous].wind
    let from = { wind: presets[previous].wind, cover: presets[previous].cover, rain: 0, snow: 0 }
    let autoSnow = true
    let snowLevel = settings.snowAmount
    game.ticker.add(8, (dt) => {
      // Preserve the welcome scene and give manual choices a full interval too.
      const shared=settings.autoWeather?game.climate:undefined
      if(shared) settings.weather=shared.mode
      else if (settings.autoWeather && !game.camera.welcoming && settings.weather === previous) {
        remaining -= dt
        if (remaining <= 0) {
          const choices = modes.filter(mode => mode !== previous)
          settings.weather = choices[Math.floor(Math.random() * choices.length)]
        }
      }
      const mode = settings.weather
      if (mode !== previous) {
        // A new forecast can interrupt a blend. Start at the visible conditions.
        from = { wind: windFactor, cover: u.uCloudCover.value, rain: u.uRain.value, snow: u.uSnow.value }
        elapsed = 0
        remaining = duration()
        autoSnow = true
        game.bus.emit('weatherWitnessed', mode)
      } else if (settings.snowAmount !== snowLevel) {
        // Dragging the buildup slider holds that level until the next preset.
        autoSnow = false
      }
      const preset = presets[mode]
      const age=shared?Math.max(0,game.islandSeconds!-shared.since):0
      if(shared){
        const prior=shared.previous
        from={...presets[prior],rain:Number(prior==='Rain'),snow:Number(prior==='Snow')}
        elapsed=age
      }else elapsed = Math.min(12, elapsed + dt)
      // Clouds lead incoming showers and linger after the last drops.
      const clearing = preset.cover < from.cover
      const coverMix = MathUtils.smoothstep(elapsed, clearing ? 3 : 0, clearing ? 12 : 9)
      const wet = mode === 'Rain' || mode === 'Snow'
      const precipitation = MathUtils.smoothstep(elapsed, wet ? 3 : 0, wet ? 12 : 8)
      windFactor = MathUtils.lerp(from.wind, preset.wind, MathUtils.smoothstep(elapsed, 0, 10))
      const angle = MathUtils.degToRad(settings.windDirection)
      u.uWindDirection.value.set(Math.cos(angle), Math.sin(angle))
      u.uWindStrength.value = MathUtils.damp(u.uWindStrength.value, settings.windSpeed * windFactor, 2, dt)
      u.uRain.value = MathUtils.lerp(from.rain, Number(mode === 'Rain'), precipitation)
      u.uSnow.value = MathUtils.lerp(from.snow, Number(mode === 'Snow'), precipitation)
      u.uCloudCover.value = MathUtils.lerp(from.cover, preset.cover, coverMix)

      previous = mode
      if(shared){
        // Each forecast outlasts the complete buildup and melt.
        settings.snowAmount=mode==='Snow'?MathUtils.smoothstep(age,7,19):
          shared.previous==='Snow'?1-MathUtils.smoothstep(age,5,23):0
      }else if (autoSnow) {
        const rate = .11 * u.uSnow.value - .065 * (1 - u.uSnow.value)
        settings.snowAmount = MathUtils.clamp(settings.snowAmount + dt * rate, 0, 1)
      }
      snowLevel = settings.snowAmount
      u.uSnowAmount.value = snowLevel

      const cover = u.uCloudCover.value
      const daylight = u.uDaylight.value
      horizon.setHex(0xc7d7e3).multiplyScalar(.18 + daylight * .82)
      zenith.setHex(0x758ea2).multiplyScalar(.07 + daylight * .93)
      water.setHex(0xacc3cc).multiplyScalar(.25 + daylight * .75)
      u.uHorizon.value.lerp(horizon, cover)
      u.uZenith.value.lerp(zenith, cover)
      u.uWaterTint.value.lerp(water, cover)
      const fog = game.scene.fog
      if (fog instanceof Fog) {
        fog.color.copy(u.uHorizon.value)
        // Pull the fog behind the orbit target as the camera rises. Keeping
        // the storm haze at sea-level distances would hide the entire island.
        const camera = u.uCameraPos.value
        const distance = camera.distanceTo(game.camera.controls.target)
        const aerial = MathUtils.smoothstep(camera.y, 24, 45)
        fog.near = MathUtils.lerp(28 - cover * 15, distance + 90, aerial)
        fog.far = MathUtils.lerp(205 - cover * 95, distance + 340, aerial)
      }
    })
  }
}
