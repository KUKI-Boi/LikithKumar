export class Time {
  now = 0
  dt = 0
  elapsed = 0
  private previous = 0

  update() {
    this.dt = Math.min(.05,Math.max(0,(this.now-this.previous)/1000))
    this.previous = this.now
    this.elapsed += this.dt
  }
}
