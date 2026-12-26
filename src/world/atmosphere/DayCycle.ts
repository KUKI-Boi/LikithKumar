import { Color, MathUtils } from 'three'
import type { Game } from '../../engine/Game'

const night = {
  horizon: new Color(0x788eb5), zenith: new Color(0x111830),
  sun: new Color(0xa9cbff), water: new Color(0x495d8d),
}
const twilight = {
  horizon: new Color(0xffba86), zenith: new Color(0x776ca4),
  sun: new Color(0xff984c), water: new Color(0xd2b7bd),
}
const noon = {
  horizon: new Color(0xd2f0ee), zenith: new Color(0x3484d1),
  sun: new Color(0xffefd6), water: new Color(0xffffff),
}

export class DayCycle {
  constructor(game: Game) {
    const { settings, uniforms: u } = game
    game.ticker.add(8, (dt) => {
      // A full day takes eight minutes. Six and eighteen are the two horizons.
      const shared=game.islandSeconds
      if(shared!==undefined && settings.autoCycle) settings.hour=(16.55+shared/20)%24
      else if (settings.autoCycle && !game.camera.welcoming) settings.hour = (settings.hour + dt / 20) % 24
      const phase = (settings.hour / 24 - .25) * Math.PI * 2
      const altitude = Math.sin(phase)
      u.uSunDirection.value.set(Math.cos(phase), altitude * .89, altitude * .456).normalize()
      const dawn = MathUtils.smoothstep(altitude, -.32, .01)
      const sunlight = MathUtils.smoothstep(altitude, -.15, .32)
      const day = MathUtils.smoothstep(altitude, .02, .58)
      u.uDaylight.value = sunlight

      function palette(color: Color, key: keyof typeof noon) {
        color.lerpColors(night[key], twilight[key], dawn).lerp(noon[key], day)
      }
      palette(u.uHorizon.value, 'horizon')
      palette(u.uZenith.value, 'zenith')
      palette(u.uWaterTint.value, 'water')
      palette(u.uSunColor.value, 'sun')
    })
  }
}
