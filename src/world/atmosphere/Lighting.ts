import { Color, DirectionalLight, HemisphereLight, MathUtils, Vector3 } from 'three'
import type { Game } from '../../engine/Game'

const radius = 45

export class Lighting {
  readonly key = new DirectionalLight()
  readonly fill = new HemisphereLight()

  constructor(game: Game) {
    const { key, fill } = this
    const { uniforms: u } = game
    game.scene.add(key, key.target, fill)
    key.castShadow = true
    const shadow = key.shadow
    Object.assign(shadow.camera, {
      left: -radius, right: radius, top: radius, bottom: -radius, near: .5, far: 195,
    })
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias = .033
    shadow.bias = -.00024
    shadow.radius = 2
    const sky = new Color(0xfffcf4)
    const sunset = new Color(0xffa45e)
    const moon = new Color(0x95c5ff)
    const ground = new Color(0xe5b989)
    const direction = new Vector3()
    const right = new Vector3()
    const up = new Vector3()

    game.ticker.add(8, () => {
      const size = game.settings.quality === 'High' ? 2048 : 1024
      if (shadow.mapSize.x !== size) {
        shadow.map?.dispose()
        shadow.map = null
        shadow.mapSize.set(size, size)
        shadow.needsUpdate = true
      }
      const day = u.uDaylight.value
      const cover = u.uCloudCover.value
      const sun = u.uSunDirection.value
      const elevation = MathUtils.smoothstep(Math.abs(sun.y), 0, .55)
      key.color.copy(sun.y >= 0 ? u.uSunColor.value : moon)
      const warmth=1-MathUtils.smoothstep(game.time.elapsed-game.camera.startTime,0,1.8)
      key.color.lerp(sunset,warmth)
      key.intensity = MathUtils.lerp(sun.y>=0?2.25:.47,4.6,warmth) * elevation * (1 - cover * .80)
      // The fill also supplies the short interval between the sun and moon shadows.
      fill.color.copy(u.uHorizon.value).lerp(sky, .62 * day)
      fill.groundColor.setHex(0x897dae).lerp(ground, day)
      fill.intensity = (1.6 + .39 * day + (1 - elevation) * .43) * (1 - cover * .18)
      fill.groundColor.lerp(moon,warmth*.46)
      direction.copy(sun)
      if (sun.y < 0) direction.negate()
      direction.y = Math.max(direction.y, .18)
      direction.normalize()

      // Quantize the two coordinates in light space, not world X and Z.
      right.crossVectors(shadow.camera.up, direction).normalize()
      up.crossVectors(direction, right)
      const snap = 2 * radius / size
      const target = key.target.position.copy(u.uFocusPosition.value)
      for (const axis of [right, up]) {
        const offset = target.dot(axis)
        target.addScaledVector(axis, Math.round(offset / snap) * snap - offset)
      }
      key.position.copy(target).addScaledVector(direction, 95)
    })
  }
}
