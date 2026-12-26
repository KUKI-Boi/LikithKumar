import type {Game} from '../engine/Game'

// Compatibility accessor for tools that used the Phase 1 focus marker.
// No second input handler or simulation runs alongside the driver.
export class FocusProxy {
  constructor(private readonly game:Game){}
  get position(){return this.game.car.position}
}
