import type {Time} from './Time'

type Step = (dt:number) => void
type Stage = 0 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 14

export class Ticker {
  private readonly steps: Step[][] = Array.from({length:15},()=>[])
  constructor(private time:Time) {}

  add(stage:Stage, fn:Step) {
    this.steps[stage].push(fn)
  }

  tick = (now:number) => {
    this.time.now = now
    for (const stage of this.steps) {
      for (const step of stage) step(this.time.dt)
    }
  }
}
