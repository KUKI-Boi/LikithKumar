import { DataTexture, LinearFilter, RedFormat, UnsignedByteType } from 'three'
import type { Game } from '../../engine/Game'
import { SIZE } from '../terrain/TerrainMath'

const resolution = 2048
const density = resolution / SIZE

/** A one-metre distance field around submerged pilings, rocks and hulls. */
export class WaterFoam {
  private readonly distances = new Uint8Array(resolution * resolution).fill(255)
  private dirty = true
  readonly texture = new DataTexture(this.distances, resolution, resolution, RedFormat, UnsignedByteType)

  constructor(game: Game) {
    this.texture.minFilter = this.texture.magFilter = LinearFilter
    game.ticker.add(10, () => {
      if (!this.dirty) return
      this.dirty = false
      this.texture.needsUpdate = true
    })
  }

  /** Only rasterize the box around each object. All objects share a single GPU lookup. */
  add(x: number, z: number, radius: number) {
    const i = (x + SIZE / 2) * density - .5
    const j = (z + SIZE / 2) * density - .5
    const reach = (radius + 1) * density
    const x0 = Math.max(0, Math.ceil(i - reach))
    const x1 = Math.min(resolution - 1, Math.floor(i + reach))
    const z0 = Math.max(0, Math.ceil(j - reach))
    const z1 = Math.min(resolution - 1, Math.floor(j + reach))
    for (let row = z0; row <= z1; row++) {
      for (let col = x0; col <= x1; col++) {
        const distance = Math.hypot(col - i, row - j) / density - radius
        const index = col + row * resolution
        this.distances[index] = Math.min(this.distances[index], Math.max(0, Math.round(255 * distance)))
      }
    }
    this.dirty = true
  }
}
