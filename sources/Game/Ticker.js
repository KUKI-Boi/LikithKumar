import { Events } from './Events.js'



export class Ticker
{
    constructor()
    {
        

        this.elapsed = 0
        this.delta = 1 / 60
        this.maxDelta = 1 / 15
        this.scale = 1
        this.deltaScaled = this.delta * this.scale
        this.elapsedScaled = 0
        this.waits = []
        this.lastDeltas = []

        this.events = new Events()
    }

    update(elapsed)
    {
        const elapsedSeconds = elapsed / 1000
        this.delta = Math.max(0, Math.min(elapsedSeconds - this.elapsed, this.maxDelta))
        this.elapsed = elapsedSeconds
        this.deltaScaled = this.delta * this.scale
        this.elapsedScaled += this.deltaScaled

        this.lastDeltas.unshift(this.delta)
        const arrayLength = this.lastDeltas.length
        const count = 30
        if(arrayLength > count)
        {
            this.lastDeltas.splice(count, arrayLength - count)
        }
        this.deltaAverage = this.lastDeltas.reduce((total, value) => total + value) / this.lastDeltas.length


        for(let i = 0; i < this.waits.length; i++)
        {
            const wait = this.waits[i]
            wait[0]--

            if(wait[0] === 0)
            {
                wait[1]()
                this.waits.splice(i, 1)
                i--
            }
        }
        
        this.events.trigger('tick')
    }

    wait(frames, callback)
    {
        this.waits.push([ frames, callback ])
    }
}
